import "server-only";
import { z } from "zod";

export interface PlaceImageResult {
  imageUrl: string | null;
  attribution: string | null;
}

const OG_IMAGE_TIMEOUT_MS = 2500;
const WIKIMEDIA_TIMEOUT_MS = 3000;
const MAX_HTML_BYTES = 200_000;
const USER_AGENT = "FinNmchiw/1.0 (https://fin-nmchiw.vercel.app)";

const UrlValidator = z.string().url();

const BLOCKED_HOST_SUFFIXES = [
  ".local",
  ".internal",
  ".localhost",
  ".arpa",
  ".lan",
  ".home",
];

const NON_PHOTO_PATH_PATTERN =
  /(?:^|[\/._-])(favicon|apple-touch-icon|logo|logos|icon|icons|sprite|spacer|pixel|tracking|placeholder|default-avatar|badge|1x1)(?:[\/._-]|$)/i;

const BLOCKED_FILE_EXT_PATTERN = /\.(svg|ico|pdf|webm|ogv|ogg|mp4|tif|tiff|djvu)(?:$|\?)/i;

const WIKIMEDIA_NON_PHOTO_TITLE_PATTERN =
  /(flag_of_|coat_of_arms_|map_of_|locator_map|location_map|emblem_of_|seal_of_|blank_map)/i;

function isPrivateOrReservedIpv4(host: string): boolean {
  const parts = host.split(".");
  if (parts.length !== 4) return false;
  if (!parts.every((part) => /^\d{1,3}$/.test(part))) return false;

  const nums = parts.map((part) => Number(part));
  if (nums.some((n) => n < 0 || n > 255)) return true;

  const [a, b] = nums;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function isSafePublicHttpsUrl(rawUrl: string): boolean {
  try {
    const trimmed = rawUrl.trim();
    if (!trimmed || /\s/.test(trimmed)) return false;

    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;

    const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
    if (host.startsWith("[") && host.endsWith("]")) {
      return false; // Reject raw IPv6 literals (covers ::1, fe80::, fc00::, ::ffff:...)
    }
    if (!host || !host.includes(".")) return false;
    if (host === "localhost" || host === "localhost.localdomain") return false;
    if (BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
      return false;
    }
    if (/^(?:0\d+|0x[0-9a-f]+)\./i.test(host)) return false;
    if (isPrivateOrReservedIpv4(host)) return false;

    return UrlValidator.safeParse(parsed.toString()).success;
  } catch {
    return false;
  }
}

function isValidPlaceImageUrl(rawUrl: string, baseUrl?: string): string | null {
  try {
    const trimmed = rawUrl.trim();
    if (!trimmed || /^data:/i.test(trimmed) || /^javascript:/i.test(trimmed)) {
      return null;
    }

    const resolved = baseUrl ? new URL(trimmed, baseUrl).toString() : trimmed;
    if (!isSafePublicHttpsUrl(resolved)) return null;

    const parsed = new URL(resolved);
    if (BLOCKED_FILE_EXT_PATTERN.test(parsed.pathname)) return null;
    if (NON_PHOTO_PATH_PATTERN.test(parsed.pathname)) return null;

    return parsed.toString();
  } catch {
    return null;
  }
}

function createTimeoutSignal(
  timeoutMs: number,
  parentSignal?: AbortSignal
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();

  if (parentSignal?.aborted) {
    controller.abort(parentSignal.reason);
    return { signal: controller.signal, cleanup: () => {} };
  }

  const onParentAbort = () => controller.abort(parentSignal?.reason);
  parentSignal?.addEventListener("abort", onParentAbort, { once: true });

  const timer = setTimeout(() => {
    controller.abort(new Error(`Timed out after ${timeoutMs}ms`));
  }, timeoutMs);

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      parentSignal?.removeEventListener("abort", onParentAbort);
    },
  };
}

async function fetchSafeHttps(
  url: string,
  options: {
    timeoutMs: number;
    accept: string;
    signal?: AbortSignal;
    maxRedirects?: number;
  }
): Promise<{ response: Response; finalUrl: string } | null> {
  const maxRedirects = options.maxRedirects ?? 2;
  let currentUrl = url;
  const { signal, cleanup } = createTimeoutSignal(
    options.timeoutMs,
    options.signal
  );

  try {
    for (let hop = 0; hop <= maxRedirects; hop += 1) {
      if (!isSafePublicHttpsUrl(currentUrl)) return null;

      const response = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        headers: {
          Accept: options.accept,
          "User-Agent": USER_AGENT,
        },
        signal,
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        response.body?.cancel().catch(() => {});
        if (!location || hop === maxRedirects) return null;
        currentUrl = new URL(location, currentUrl).toString();
        continue;
      }

      if (!response.ok) {
        response.body?.cancel().catch(() => {});
        return null;
      }
      return { response, finalUrl: currentUrl };
    }

    return null;
  } catch {
    return null;
  } finally {
    cleanup();
  }
}

async function readBoundedHtmlPrefix(response: Response): Promise<string> {
  if (!response.body) {
    const text = await response.text();
    return text.slice(0, MAX_HTML_BYTES);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: false });
  let html = "";
  let bytesRead = 0;

  try {
    while (bytesRead < MAX_HTML_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      bytesRead += value.byteLength;
      html += decoder.decode(value, { stream: true });
      if (/<\/head>/i.test(html)) break;
    }
    html += decoder.decode();
  } catch {
    // Return partial HTML prefix if stream closes early
  } finally {
    reader.cancel().catch(() => {});
  }

  return html;
}

function decodeBasicHtmlEntities(value: string): string {
  return value
    .replace(/&amp;|&#38;|&#x26;/gi, "&")
    .replace(/&quot;|&#34;|&#x22;/gi, '"')
    .replace(/&#39;|&#x27;|&apos;/gi, "'")
    .replace(/&lt;|&#60;|&#x3c;/gi, "<")
    .replace(/&gt;|&#62;|&#x3e;/gi, ">");
}

function parseTagAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrPattern =
    /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;

  let match: RegExpExecArray | null;
  while ((match = attrPattern.exec(tag)) !== null) {
    const key = match[1].toLowerCase();
    const rawValue = match[2] ?? match[3] ?? match[4] ?? "";
    attrs[key] = decodeBasicHtmlEntities(rawValue.trim());
  }

  return attrs;
}

function extractMetaImageFromHtml(html: string, pageUrl: string): string | null {
  const headSliceMatch = html.match(/^[\s\S]*?<\/head>/i);
  const scanTarget = headSliceMatch ? headSliceMatch[0] : html;
  const metaTagPattern = /<meta\b[^>]*>/gi;

  const candidates: Record<string, string[]> = {};
  let match: RegExpExecArray | null;
  while ((match = metaTagPattern.exec(scanTarget)) !== null) {
    const attrs = parseTagAttributes(match[0]);
    const key = (attrs.property ?? attrs.name ?? "").toLowerCase();
    const content = attrs.content;
    if (!key || !content) continue;

    if (
      key === "og:image:secure_url" ||
      key === "og:image" ||
      key === "twitter:image" ||
      key === "twitter:image:src"
    ) {
      if (!candidates[key]) candidates[key] = [];
      candidates[key].push(content);
    }
  }

  const orderedKeys = [
    "og:image:secure_url",
    "og:image",
    "twitter:image",
    "twitter:image:src",
  ];

  for (const key of orderedKeys) {
    for (const candidate of candidates[key] ?? []) {
      const validUrl = isValidPlaceImageUrl(candidate, pageUrl);
      if (validUrl) return validUrl;
    }
  }

  return null;
}

async function resolveFromSourceUrl(
  sourceUrls: string[] | undefined,
  signal?: AbortSignal
): Promise<PlaceImageResult | null> {
  if (!sourceUrls || sourceUrls.length === 0 || signal?.aborted) return null;

  const firstSafeUrl = sourceUrls.find((u) => isSafePublicHttpsUrl(u));
  if (!firstSafeUrl) return null;

  const fetched = await fetchSafeHttps(firstSafeUrl, {
    timeoutMs: OG_IMAGE_TIMEOUT_MS,
    accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
    signal,
  });
  if (!fetched) return null;

  const contentType = fetched.response.headers.get("content-type")?.toLowerCase() ?? "";
  if (
    contentType &&
    !contentType.includes("text/html") &&
    !contentType.includes("application/xhtml+xml")
  ) {
    return null;
  }

  const html = await readBoundedHtmlPrefix(fetched.response);
  const imageUrl = extractMetaImageFromHtml(html, fetched.finalUrl);
  if (!imageUrl) return null;

  const domain = new URL(fetched.finalUrl).hostname.replace(/^www\./, "");
  return {
    imageUrl,
    attribution: domain,
  };
}

interface WikipediaQueryResponse {
  query?: {
    pages?: Record<
      string,
      {
        index?: number;
        title?: string;
        thumbnail?: {
          source?: string;
        };
      }
    >;
  };
}

interface CommonsQueryResponse {
  query?: {
    pages?: Record<
      string,
      {
        index?: number;
        title?: string;
        imageinfo?: Array<{
          thumburl?: string;
          url?: string;
        }>;
      }
    >;
  };
}

async function resolveFromWikipedia(
  searchQuery: string,
  signal?: AbortSignal
): Promise<PlaceImageResult | null> {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("generator", "search");
  url.searchParams.set("gsrsearch", searchQuery);
  url.searchParams.set("gsrlimit", "3");
  url.searchParams.set("prop", "pageimages");
  url.searchParams.set("piprop", "thumbnail");
  url.searchParams.set("pithumbsize", "640");
  url.searchParams.set("format", "json");

  const fetched = await fetchSafeHttps(url.toString(), {
    timeoutMs: WIKIMEDIA_TIMEOUT_MS,
    accept: "application/json",
    signal,
  });
  if (!fetched) return null;

  let data: WikipediaQueryResponse;
  try {
    data = (await fetched.response.json()) as WikipediaQueryResponse;
  } catch {
    return null;
  }
  const pages = Object.values(data.query?.pages ?? {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );

  for (const page of pages) {
    const source = page.thumbnail?.source;
    if (!source) continue;
    if (WIKIMEDIA_NON_PHOTO_TITLE_PATTERN.test(source)) continue;

    const validUrl = isValidPlaceImageUrl(source);
    if (validUrl) {
      return {
        imageUrl: validUrl,
        attribution: page.title ? `Wikipedia · ${page.title}` : "Wikipedia",
      };
    }
  }

  return null;
}

async function resolveFromWikimediaCommons(
  searchQuery: string,
  signal?: AbortSignal
): Promise<PlaceImageResult | null> {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("generator", "search");
  url.searchParams.set("gsrnamespace", "6");
  url.searchParams.set("gsrsearch", searchQuery);
  url.searchParams.set("gsrlimit", "3");
  url.searchParams.set("prop", "imageinfo");
  url.searchParams.set("iiprop", "url");
  url.searchParams.set("iiurlwidth", "640");
  url.searchParams.set("format", "json");

  const fetched = await fetchSafeHttps(url.toString(), {
    timeoutMs: WIKIMEDIA_TIMEOUT_MS,
    accept: "application/json",
    signal,
  });
  if (!fetched) return null;

  let data: CommonsQueryResponse;
  try {
    data = (await fetched.response.json()) as CommonsQueryResponse;
  } catch {
    return null;
  }
  const pages = Object.values(data.query?.pages ?? {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );

  for (const page of pages) {
    const title = page.title ?? "";
    if (WIKIMEDIA_NON_PHOTO_TITLE_PATTERN.test(title)) continue;

    const info = page.imageinfo?.[0];
    if (!info) continue;

    const candidates = [info.thumburl, info.url].filter(
      (candidate): candidate is string => typeof candidate === "string"
    );

    for (const candidate of candidates) {
      if (WIKIMEDIA_NON_PHOTO_TITLE_PATTERN.test(candidate)) continue;
      const validUrl = isValidPlaceImageUrl(candidate);
      if (validUrl) {
        const cleanTitle = title.replace(/^File:/i, "").trim();
        return {
          imageUrl: validUrl,
          attribution: cleanTitle
            ? `Wikimedia Commons · ${cleanTitle}`
            : "Wikimedia Commons",
        };
      }
    }
  }

  return null;
}

/**
 * Dynamically resolves a real public HTTPS photo for a Moroccan place.
 * First inspects OpenGraph/Twitter meta tags from the first safe source URL,
 * then falls back to Wikipedia and Wikimedia Commons search APIs.
 */
export async function resolvePlaceImage(params: {
  name: string;
  city: string;
  sourceUrls?: string[];
  signal?: AbortSignal;
}): Promise<PlaceImageResult> {
  if (params.signal?.aborted) {
    return { imageUrl: null, attribution: null };
  }

  try {
    const ogResult = await resolveFromSourceUrl(params.sourceUrls, params.signal);
    if (ogResult) return ogResult;

    if (params.signal?.aborted) {
      return { imageUrl: null, attribution: null };
    }

    const searchQuery = `${params.name.trim()} ${params.city.trim()} Morocco`.trim();
    if (!searchQuery) {
      return { imageUrl: null, attribution: null };
    }

    const [wikiResult, commonsResult] = await Promise.allSettled([
      resolveFromWikipedia(searchQuery, params.signal),
      resolveFromWikimediaCommons(searchQuery, params.signal),
    ]);

    if (wikiResult.status === "fulfilled" && wikiResult.value) {
      return wikiResult.value;
    }
    if (commonsResult.status === "fulfilled" && commonsResult.value) {
      return commonsResult.value;
    }

    return { imageUrl: null, attribution: null };
  } catch {
    return { imageUrl: null, attribution: null };
  }
}
