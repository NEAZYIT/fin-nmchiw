import "server-only";
import { z } from "zod";
import { OUTING_CONFIG } from "@/shared/config/outing-config";

export interface PlaceResolvedImage {
  url: string;
  attribution: string | null;
  placeName: string;
  city: string;
}

export interface PlaceImageResult {
  imageUrl: string | null;
  attribution: string | null;
  images: PlaceResolvedImage[];
}

const MAX_IMAGES_PER_PLACE = OUTING_CONFIG.images.maxPerPlace;
const MAX_SOURCE_URLS_TO_SCAN = OUTING_CONFIG.images.maxSourceUrlsToScan;
const MIN_IMAGE_DIMENSION_PX = OUTING_CONFIG.images.minDimensionPx;
const MIN_COMMONS_WIDTH_PX = OUTING_CONFIG.images.minCommonsWidthPx;
const MIN_COMMONS_HEIGHT_PX = OUTING_CONFIG.images.minCommonsHeightPx;
const MAX_HTML_BYTES = OUTING_CONFIG.images.maxHtmlBytes;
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

const BLOCKED_IMAGE_HOSTS = [
  "kupi.com",
  "shutterstock.com",
  "istockphoto.com",
  "gettyimages.com",
  "alamy.com",
  "dreamstime.com",
  "123rf.com",
  "depositphotos.com",
  "vecteezy.com",
  "freepik.com",
  "stockcake.com",
  "canva.com",
  "pinterest.com",
  "facebook.com",
  "fbcdn.net",
  "fbsbx.com",
  "instagram.com",
  "tiktok.com",
  "twitter.com",
  "x.com",
  "linkedin.com",
  "craiyon.com",
  "lexica.art",
  "midjourney.com",
];

const BLOCKED_FILE_EXT_PATTERN = /\.(svg|ico|pdf|webm|ogv|ogg|mp4|tif|tiff|djvu)(?:$|\?)/i;

const NON_PHOTO_URL_OR_ALT_PATTERN =
  /(?:^|[\s\/._-])(logo|logos|favicon|apple-touch-icon|avatar|default-avatar|icon|icons|banner|flag|flags|map|maps|coat_of_arms|coat-of-arms|locator_map|location_map|blank_map|emblem|seal_of|placeholder|default|sprite|spacer|pixel|tracking|badge|1x1|banknote|banknotes|billet|billets|currency|monnaie|dirham|dirhams|coin|coins|stamp|stamps|passport|watermark|shutterstock|istock|getty|alamy|dreamstime|freepik|vecteezy|kupi|ai-generated|aigenerated|selfie|headshot|profile-pic|user-avatar)(?:$|[\s\/._-])/i;

const WIKIMEDIA_NON_PHOTO_PATTERN =
  /(flag_of_|coat_of_arms|map_of_|locator_map|location_map|emblem_of_|seal_of_|blank_map|diagram|silhouette|schematic|blason|armoiries|drapeau|banknote|bank_note|dirham|currency|coin|stamp|timbre|billet_de)/i;

const MARITIME_PLACE_PATTERN =
  /\b(port|marina|boat|bateau|ferry|yacht|ship|navire|croisiere|cruise|voilier|kayak|catamaran|embarcadere|quai)\b/i;

const MARITIME_REJECT_PATTERN =
  /(?:^|[\s\/._-])(cruise|cruiseship|ferry|ferryboat|ship|ships|boat|boats|yacht|vessel|cargo|liner)(?:$|[\s\/._-])/i;

const STOP_WORDS = new Set([
  "cafe",
  "cafes",
  "coffee",
  "restaurant",
  "restaurants",
  "resto",
  "bistro",
  "brasserie",
  "riad",
  "riads",
  "hotel",
  "hotels",
  "hostel",
  "auberge",
  "parc",
  "park",
  "de",
  "du",
  "des",
  "la",
  "le",
  "les",
  "l",
  "d",
  "au",
  "aux",
  "et",
  "en",
  "a",
  "in",
  "at",
  "on",
  "of",
  "the",
  "and",
  "for",
  "with",
  "al",
  "el",
  "ou",
  "morocco",
  "maroc",
  "marocaine",
  "moroccan",
  "المغرب",
]);

const CONNECTOR_ONLY_WORDS = new Set([
  "de",
  "du",
  "des",
  "la",
  "le",
  "les",
  "l",
  "d",
  "au",
  "aux",
  "et",
  "en",
  "a",
  "in",
  "at",
  "on",
  "of",
  "the",
  "and",
  "for",
  "al",
  "el",
]);

const GENERIC_VENUE_TOKENS = new Set([
  "jardin",
  "garden",
  "musee",
  "museum",
  "plage",
  "beach",
  "port",
  "marina",
  "kasbah",
  "palais",
  "palace",
  "mosquee",
  "mosque",
  "grotte",
  "grottes",
  "caves",
  "cave",
  "corniche",
  "tour",
  "tower",
  "porte",
  "gate",
  "place",
  "square",
  "club",
  "lounge",
  "rooftop",
  "terrasse",
  "terrace",
  "galerie",
  "gallery",
  "centre",
  "center",
  "mall",
  "souk",
  "marche",
  "market",
  "maison",
  "dar",
  "bab",
  "sidi",
  "medina",
  "ville",
  "city",
  "town",
  "commune",
]);

const CITY_TOKEN_ALIASES: Record<string, string[]> = {
  tanger: ["tanger", "tangier", "tanja"],
  fes: ["fes", "fez"],
  marrakech: ["marrakech", "marrakesh"],
  casablanca: ["casablanca", "casa"],
  tetouan: ["tetouan", "tetuan"],
  essaouira: ["essaouira", "mogador"],
  chefchaouen: ["chefchaouen", "chaouen"],
  assilah: ["assilah", "asilah"],
  hoceima: ["hoceima", "alhucemas"],
  laayoune: ["laayoune", "aaiun"],
  jadida: ["jadida", "mazagan"],
};

const DISAMBIGUATION_PATTERN = /\b(disambiguation|homonymie|may refer to|peut designer)\b/i;
const LISTICLE_TITLE_PATTERN =
  /\b(top\s*\d+|best\s*\d+|\d+\s+best|meilleurs|les\s+\d+\s+meilleurs|incontournables|things\s+to\s+do|que\s+faire)\b/i;

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, " ")
    .trim();
}

function stripHtml(value: string): string {
  return decodeBasicHtmlEntities(value.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function extractRawWords(value: string): string[] {
  return normalizeText(value).match(/[a-z0-9\u0600-\u06ff]+/g) ?? [];
}

function tokenizeMeaningful(value: string): string[] {
  const words = extractRawWords(value);
  const filtered = words.filter((word) => word.length >= 2 && !STOP_WORDS.has(word));
  if (filtered.length > 0) return Array.from(new Set(filtered));
  return Array.from(
    new Set(words.filter((word) => word.length >= 2 && !CONNECTOR_ONLY_WORDS.has(word)))
  );
}

function expandCityTokens(city: string): string[] {
  const base = tokenizeMeaningful(city);
  const expanded = new Set(base);
  for (const token of base) {
    const aliases = CITY_TOKEN_ALIASES[token];
    if (aliases) {
      for (const alias of aliases) expanded.add(alias);
    }
  }
  return Array.from(expanded);
}

function isMaritimePlace(placeName: string): boolean {
  return MARITIME_PLACE_PATTERN.test(normalizeText(placeName));
}

function hasRejectedPattern(
  text: string,
  options: { allowMaritime: boolean }
): boolean {
  const normalized = normalizeText(text);
  if (!normalized) return false;
  if (NON_PHOTO_URL_OR_ALT_PATTERN.test(normalized)) return true;
  if (WIKIMEDIA_NON_PHOTO_PATTERN.test(normalized)) return true;
  if (!options.allowMaritime && MARITIME_REJECT_PATTERN.test(normalized)) return true;
  return false;
}

function getPlaceMatchTokens(placeName: string, city: string): string[] {
  const citySet = new Set(expandCityTokens(city));
  const primarySegment = placeName.split(/\s*(?:&|\/|\||—|–|\+)\s*/)[0]?.trim() || placeName;
  const rawTokens = tokenizeMeaningful(primarySegment);
  const distinctive = rawTokens.filter((token) => !citySet.has(token));
  if (distinctive.length > 0) return distinctive;
  const fullTokens = tokenizeMeaningful(placeName).filter((token) => !citySet.has(token));
  return fullTokens.length > 0 ? fullTokens : rawTokens;
}

function hasStrongTokenMatch(
  haystackText: string,
  targetTokens: string[],
  options?: { requireCityOrMoroccoInText?: boolean; city?: string; region?: string }
): boolean {
  if (targetTokens.length === 0) return false;

  const haystackWords = new Set(extractRawWords(haystackText));
  const normalizedHaystack = normalizeText(haystackText);

  let matchedCount = 0;
  let matchedDistinctiveNonGeneric = 0;

  for (const token of targetTokens) {
    const tokenWithAliases = CITY_TOKEN_ALIASES[token] ?? [token];
    const matched = tokenWithAliases.some(
      (candidate) =>
        haystackWords.has(candidate) ||
        (candidate.length >= 5 && normalizedHaystack.includes(candidate))
    );
    if (matched) {
      matchedCount += 1;
      if (!GENERIC_VENUE_TOKENS.has(token)) {
        matchedDistinctiveNonGeneric += 1;
      }
    }
  }

  const hasNonGenericTokens = targetTokens.some((t) => !GENERIC_VENUE_TOKENS.has(t));
  let isMatch = false;

  if (targetTokens.length === 1) {
    isMatch = matchedCount === 1;
  } else if (hasNonGenericTokens) {
    const required = targetTokens.length >= 3 ? 2 : 1;
    isMatch = matchedDistinctiveNonGeneric >= 1 && matchedCount >= required;
  } else {
    isMatch = matchedCount >= Math.min(2, targetTokens.length);
  }

  if (!isMatch) return false;

  if (options?.requireCityOrMoroccoInText) {
    return hasLocationContextMatch(haystackText, options.city ?? "", options.region, true);
  }

  return true;
}

const OTHER_MAJOR_MOROCCAN_CITIES = [
  "tanger",
  "tangier",
  "rabat",
  "casablanca",
  "marrakech",
  "marrakesh",
  "fes",
  "fez",
  "agadir",
  "chefchaouen",
  "essaouira",
  "tetouan",
  "meknes",
  "ouarzazate",
  "oujda",
  "dakhla",
  "ifrane",
  "el jadida",
  "assilah",
];

function hasLocationContextMatch(
  haystackText: string,
  city: string,
  region?: string,
  allowCountryFallback = false
): boolean {
  const haystackWords = new Set(extractRawWords(haystackText));
  const normalized = normalizeText(haystackText);

  const cityTokens = expandCityTokens(city);
  const matchesCity = cityTokens.some(
    (token) =>
      haystackWords.has(token) || (token.length >= 4 && normalized.includes(token))
  );
  if (matchesCity) return true;

  if (region) {
    const regionTokens = tokenizeMeaningful(region);
    const matchesRegion = regionTokens.some(
      (token) =>
        haystackWords.has(token) || (token.length >= 5 && normalized.includes(token))
    );
    if (matchesRegion) return true;
  }

  if (!city.trim() || allowCountryFallback) {
    return (
      haystackWords.has("morocco") ||
      haystackWords.has("maroc") ||
      haystackWords.has("moroccan") ||
      haystackWords.has("marocain") ||
      haystackWords.has("marocaine") ||
      normalized.includes("المغرب")
    );
  }

  return false;
}

function mentionsConflictingCity(haystackText: string, targetCity: string): boolean {
  if (!targetCity.trim()) return false;
  const targetTokens = new Set(expandCityTokens(targetCity));
  const normalized = normalizeText(haystackText);
  const words = new Set(extractRawWords(haystackText));
  const hasTarget = Array.from(targetTokens).some(
    (t) => words.has(t) || (t.length >= 4 && normalized.includes(t))
  );
  if (hasTarget) return false;
  return OTHER_MAJOR_MOROCCAN_CITIES.some(
    (other) => !targetTokens.has(other) && (words.has(other) || normalized.includes(other))
  );
}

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
      return false;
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

function isValidPlaceImageUrl(
  rawUrl: string,
  options: { baseUrl?: string; allowMaritime: boolean }
): string | null {
  try {
    const trimmed = rawUrl.trim();
    if (!trimmed || /^data:/i.test(trimmed) || /^javascript:/i.test(trimmed)) {
      return null;
    }

    const resolved = options.baseUrl
      ? new URL(trimmed, options.baseUrl).toString()
      : trimmed;
    if (!isSafePublicHttpsUrl(resolved)) return null;

    const parsed = new URL(resolved);
    const host = parsed.hostname.toLowerCase();
    if (
      BLOCKED_IMAGE_HOSTS.some(
        (blocked) => host === blocked || host.endsWith(`.${blocked}`)
      )
    ) {
      return null;
    }
    if (BLOCKED_FILE_EXT_PATTERN.test(parsed.pathname)) return null;
    if (hasRejectedPattern(parsed.pathname, { allowMaritime: options.allowMaritime })) {
      return null;
    }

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
    .replace(/&gt;|&#62;|&#x3e;/gi, ">")
    .replace(/&nbsp;/gi, " ");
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

interface ExtractedHtmlMeta {
  pageTitle: string;
  ogTitle: string;
  ogDescription: string;
  candidates: Array<{
    url: string;
    alt: string;
    width: number | null;
    height: number | null;
    priority: number;
  }>;
}

function extractPageMetadataFromHtml(
  html: string,
  pageUrl: string,
  allowMaritime: boolean
): ExtractedHtmlMeta {
  const headSliceMatch = html.match(/^[\s\S]*?<\/head>/i);
  const scanTarget = headSliceMatch ? headSliceMatch[0] : html;

  const titleMatch = scanTarget.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const pageTitle = titleMatch ? decodeBasicHtmlEntities(titleMatch[1].trim()) : "";

  let ogTitle = "";
  let ogDescription = "";
  const rawCandidates: Array<{
    rawUrl: string;
    alt: string;
    width: number | null;
    height: number | null;
    priority: number;
  }> = [];

  const metaTagPattern = /<meta\b[^>]*>/gi;
  let match: RegExpExecArray | null;

  while ((match = metaTagPattern.exec(scanTarget)) !== null) {
    const attrs = parseTagAttributes(match[0]);
    const key = (attrs.property ?? attrs.name ?? "").toLowerCase();
    const content = attrs.content;
    if (!key || !content) continue;

    if (key === "og:title" || key === "twitter:title") {
      if (!ogTitle || key === "og:title") ogTitle = content;
      continue;
    }

    if (
      key === "og:description" ||
      key === "description" ||
      key === "twitter:description"
    ) {
      if (!ogDescription || key === "og:description") ogDescription = content;
      continue;
    }

    if (
      key === "og:image:secure_url" ||
      key === "og:image" ||
      key === "twitter:image" ||
      key === "twitter:image:src"
    ) {
      const priority =
        key === "og:image:secure_url"
          ? 0
          : key === "og:image"
            ? 1
            : key === "twitter:image"
              ? 2
              : 3;
      rawCandidates.push({
        rawUrl: content,
        alt: "",
        width: null,
        height: null,
        priority,
      });
      continue;
    }

    const latest = rawCandidates[rawCandidates.length - 1];
    if (!latest) continue;

    if (key === "og:image:alt" || key === "twitter:image:alt") {
      if (!latest.alt) latest.alt = content;
    } else if (key === "og:image:width") {
      const w = Number.parseInt(content, 10);
      if (Number.isFinite(w) && w > 0) latest.width = w;
    } else if (key === "og:image:height") {
      const h = Number.parseInt(content, 10);
      if (Number.isFinite(h) && h > 0) latest.height = h;
    }
  }

  // Also scan JSON-LD blocks in <head> for schema.org Place/Restaurant/Hotel image URLs
  const ldJsonPattern = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let ldMatch: RegExpExecArray | null;
  while ((ldMatch = ldJsonPattern.exec(scanTarget)) !== null) {
    try {
      const parsed = JSON.parse(ldMatch[1]) as Record<string, unknown>;
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (!item || typeof item !== "object") continue;
        const img = (item as { image?: unknown }).image;
        const urls =
          typeof img === "string"
            ? [img]
            : Array.isArray(img)
              ? img.filter((u): u is string => typeof u === "string")
              : img && typeof img === "object" && typeof (img as { url?: unknown }).url === "string"
                ? [(img as { url: string }).url]
                : [];
        for (const u of urls) {
          rawCandidates.push({
            rawUrl: u,
            alt: typeof (item as { name?: unknown }).name === "string" ? (item as { name: string }).name : "",
            width: null,
            height: null,
            priority: 4,
          });
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  const validCandidates = rawCandidates
    .sort((a, b) => a.priority - b.priority)
    .map((item) => {
      if (
        (item.width !== null && item.width < MIN_IMAGE_DIMENSION_PX) ||
        (item.height !== null && item.height < MIN_IMAGE_DIMENSION_PX)
      ) {
        return null;
      }
      if (item.alt && hasRejectedPattern(item.alt, { allowMaritime })) {
        return null;
      }
      const validUrl = isValidPlaceImageUrl(item.rawUrl, {
        baseUrl: pageUrl,
        allowMaritime,
      });
      if (!validUrl) return null;

      return {
        url: validUrl,
        alt: item.alt,
        width: item.width,
        height: item.height,
        priority: item.priority,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return {
    pageTitle,
    ogTitle,
    ogDescription,
    candidates: validCandidates,
  };
}

interface ResolveContext {
  name: string;
  city: string;
  kind: "place" | "city";
  region?: string;
  allowMaritime: boolean;
  targetTokens: string[];
}

async function resolveFromSingleSourceUrl(
  sourceUrl: string,
  context: ResolveContext,
  signal?: AbortSignal
): Promise<PlaceResolvedImage[]> {
  if (!isSafePublicHttpsUrl(sourceUrl) || signal?.aborted) return [];
  try {
    const host = new URL(sourceUrl).hostname.toLowerCase();
    if (
      BLOCKED_IMAGE_HOSTS.some(
        (blocked) => host === blocked || host.endsWith(`.${blocked}`)
      )
    ) {
      return [];
    }
  } catch {
    return [];
  }

  const fetched = await fetchSafeHttps(sourceUrl, {
    timeoutMs: OUTING_CONFIG.timeouts.ogImageMs,
    accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
    signal,
  });
  if (!fetched) return [];

  const contentType =
    fetched.response.headers.get("content-type")?.toLowerCase() ?? "";
  if (
    contentType &&
    !contentType.includes("text/html") &&
    !contentType.includes("application/xhtml+xml")
  ) {
    fetched.response.body?.cancel().catch(() => {});
    return [];
  }

  const html = await readBoundedHtmlPrefix(fetched.response);
  const meta = extractPageMetadataFromHtml(
    html,
    fetched.finalUrl,
    context.allowMaritime
  );
  if (meta.candidates.length === 0) return [];

  const titleContext = `${meta.ogTitle} ${meta.pageTitle}`.trim();
  const pageContextText = `${titleContext} ${meta.ogDescription}`.trim();
  if (!pageContextText) return [];

  // Reject generic listicle/guide articles unless the page title itself is specifically for this place
  if (
    context.kind === "place" &&
    LISTICLE_TITLE_PATTERN.test(titleContext) &&
    !hasStrongTokenMatch(titleContext, context.targetTokens)
  ) {
    return [];
  }

  const matchesPage =
    !mentionsConflictingCity(pageContextText, context.city) &&
    hasStrongTokenMatch(pageContextText, context.targetTokens, {
      requireCityOrMoroccoInText: true,
      city: context.city,
      region: context.region,
    });
  if (!matchesPage) return [];

  const domain = new URL(fetched.finalUrl).hostname.replace(/^www\./, "");
  return meta.candidates.map((candidate) => ({
    url: candidate.url,
    attribution: domain,
    placeName: context.name,
    city: context.city,
  }));
}

async function resolveFromSourceUrls(
  sourceUrls: string[] | undefined,
  context: ResolveContext,
  signal?: AbortSignal
): Promise<PlaceResolvedImage[]> {
  if (!sourceUrls || sourceUrls.length === 0 || signal?.aborted) return [];

  const uniqueSafeUrls = Array.from(
    new Set(
      sourceUrls
        .map((u) => u.trim())
        .filter((u) => isSafePublicHttpsUrl(u))
    )
  ).slice(0, MAX_SOURCE_URLS_TO_SCAN);

  if (uniqueSafeUrls.length === 0) return [];

  const settled = await Promise.allSettled(
    uniqueSafeUrls.map((url) => resolveFromSingleSourceUrl(url, context, signal))
  );

  const collected: PlaceResolvedImage[] = [];
  for (const result of settled) {
    if (result.status === "fulfilled") {
      collected.push(...result.value);
    }
  }
  return collected;
}

interface WikipediaQueryResponse {
  query?: {
    pages?: Record<
      string,
      {
        index?: number;
        title?: string;
        description?: string;
        extract?: string;
        thumbnail?: {
          source?: string;
          width?: number;
          height?: number;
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
          width?: number;
          height?: number;
          thumbwidth?: number;
          thumbheight?: number;
          extmetadata?: {
            ImageDescription?: { value?: string };
            ObjectName?: { value?: string };
            Categories?: { value?: string };
          };
        }>;
      }
    >;
  };
}

async function resolveFromWikipediaHost(
  host: "en.wikipedia.org" | "fr.wikipedia.org",
  searchQuery: string,
  context: ResolveContext,
  signal?: AbortSignal
): Promise<PlaceResolvedImage[]> {
  const url = new URL(`https://${host}/w/api.php`);
  url.searchParams.set("action", "query");
  url.searchParams.set("generator", "search");
  url.searchParams.set("gsrsearch", searchQuery);
  url.searchParams.set("gsrlimit", "5");
  url.searchParams.set("prop", "pageimages|description|extracts");
  url.searchParams.set("piprop", "thumbnail");
  url.searchParams.set("pithumbsize", "800");
  url.searchParams.set("exintro", "1");
  url.searchParams.set("explaintext", "1");
  url.searchParams.set("exchars", "400");
  url.searchParams.set("format", "json");

  const fetched = await fetchSafeHttps(url.toString(), {
    timeoutMs: OUTING_CONFIG.timeouts.wikimediaMs,
    accept: "application/json",
    signal,
  });
  if (!fetched) return [];

  let data: WikipediaQueryResponse;
  try {
    data = (await fetched.response.json()) as WikipediaQueryResponse;
  } catch {
    return [];
  }

  const pages = Object.values(data.query?.pages ?? {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );

  const results: PlaceResolvedImage[] = [];

  for (const page of pages) {
    const title = page.title ?? "";
    const description = page.description ?? "";
    const extract = page.extract ?? "";
    const source = page.thumbnail?.source;
    if (!source) continue;

    if (
      typeof page.thumbnail?.width === "number" &&
      page.thumbnail.width < MIN_IMAGE_DIMENSION_PX
    ) {
      continue;
    }
    if (
      typeof page.thumbnail?.height === "number" &&
      page.thumbnail.height < 160
    ) {
      continue;
    }

    if (DISAMBIGUATION_PATTERN.test(`${title} ${description} ${extract}`)) {
      continue;
    }

    if (
      hasRejectedPattern(source, { allowMaritime: context.allowMaritime }) ||
      hasRejectedPattern(`${title} ${description}`, {
        allowMaritime: context.allowMaritime,
      })
    ) {
      continue;
    }

    const fullContext = `${title} ${description} ${extract}`.trim();

    if (
      mentionsConflictingCity(fullContext, context.city) ||
      !hasStrongTokenMatch(title, context.targetTokens) ||
      !hasLocationContextMatch(fullContext, context.city, context.region, context.kind === "city")
    ) {
      continue;
    }

    const validUrl = isValidPlaceImageUrl(source, {
      allowMaritime: context.allowMaritime,
    });
    if (!validUrl) continue;

    results.push({
      url: validUrl,
      attribution: title ? `Wikipedia · ${title}` : "Wikipedia",
      placeName: context.name,
      city: context.city,
    });

    if (results.length >= MAX_IMAGES_PER_PLACE) break;
  }

  return results;
}

async function resolveFromWikipedia(
  searchQueries: string[],
  context: ResolveContext,
  signal?: AbortSignal
): Promise<PlaceResolvedImage[]> {
  if (signal?.aborted) return [];

  const tasks: Promise<PlaceResolvedImage[]>[] = [];
  if (searchQueries[0]) {
    tasks.push(
      resolveFromWikipediaHost("en.wikipedia.org", searchQueries[0], context, signal)
    );
  }
  const frQuery = searchQueries[1] ?? searchQueries[0];
  if (frQuery) {
    tasks.push(
      resolveFromWikipediaHost("fr.wikipedia.org", frQuery, context, signal)
    );
  }

  const settled = await Promise.allSettled(tasks);
  const collected: PlaceResolvedImage[] = [];
  for (const res of settled) {
    if (res.status === "fulfilled") {
      collected.push(...res.value);
    }
  }
  return collected;
}

async function resolveFromWikimediaCommons(
  searchQuery: string,
  context: ResolveContext,
  signal?: AbortSignal
): Promise<PlaceResolvedImage[]> {
  if (signal?.aborted) return [];

  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("generator", "search");
  url.searchParams.set("gsrnamespace", "6");
  url.searchParams.set("gsrsearch", searchQuery);
  url.searchParams.set("gsrlimit", "8");
  url.searchParams.set("prop", "imageinfo");
  url.searchParams.set("iiprop", "url|extmetadata|size");
  url.searchParams.set("iiurlwidth", "800");
  url.searchParams.set("format", "json");

  const fetched = await fetchSafeHttps(url.toString(), {
    timeoutMs: OUTING_CONFIG.timeouts.wikimediaMs,
    accept: "application/json",
    signal,
  });
  if (!fetched) return [];

  let data: CommonsQueryResponse;
  try {
    data = (await fetched.response.json()) as CommonsQueryResponse;
  } catch {
    return [];
  }

  const pages = Object.values(data.query?.pages ?? {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );

  const results: PlaceResolvedImage[] = [];

  for (const page of pages) {
    const rawTitle = page.title ?? "";
    const cleanTitle = rawTitle.replace(/^File:/i, "").trim();
    const info = page.imageinfo?.[0];
    if (!info) continue;

    if (
      typeof info.width === "number" &&
      typeof info.height === "number" &&
      (info.width < MIN_COMMONS_WIDTH_PX || info.height < MIN_COMMONS_HEIGHT_PX)
    ) {
      continue;
    }

    const description = stripHtml(info.extmetadata?.ImageDescription?.value ?? "");
    const objectName = stripHtml(info.extmetadata?.ObjectName?.value ?? "");
    const categories = stripHtml(info.extmetadata?.Categories?.value ?? "");
    const metadataText = `${cleanTitle} ${objectName} ${description} ${categories}`.trim();

    if (
      hasRejectedPattern(cleanTitle, { allowMaritime: context.allowMaritime }) ||
      hasRejectedPattern(`${objectName} ${description} ${categories}`, {
        allowMaritime: context.allowMaritime,
      })
    ) {
      continue;
    }

    const filePrimaryText = `${cleanTitle} ${objectName}`.trim();
    const isGenericCameraFilename = /^(?:img|dsc|dscn|pxl|photo|image)[_-]?\d+/i.test(cleanTitle);
    const subjectText = isGenericCameraFilename
      ? `${filePrimaryText} ${description}`.trim()
      : filePrimaryText;

    if (
      mentionsConflictingCity(metadataText, context.city) ||
      !hasStrongTokenMatch(subjectText, context.targetTokens) ||
      !hasLocationContextMatch(metadataText, context.city, context.region, context.kind === "city")
    ) {
      continue;
    }

    const candidates = [info.thumburl, info.url].filter(
      (candidate): candidate is string => typeof candidate === "string"
    );

    for (const candidate of candidates) {
      if (hasRejectedPattern(candidate, { allowMaritime: context.allowMaritime })) {
        continue;
      }
      const validUrl = isValidPlaceImageUrl(candidate, {
        allowMaritime: context.allowMaritime,
      });
      if (validUrl) {
        results.push({
          url: validUrl,
          attribution: cleanTitle
            ? `Wikimedia Commons · ${cleanTitle}`
            : "Wikimedia Commons",
          placeName: context.name,
          city: context.city,
        });
        break;
      }
    }

    if (results.length >= MAX_IMAGES_PER_PLACE) break;
  }

  return results;
}

function getCanonicalMediaKey(imageUrl: string): string {
  try {
    const parsed = new URL(imageUrl);
    if (parsed.hostname.includes("wikimedia.org")) {
      const parts = parsed.pathname.split("/");
      const last = decodeURIComponent(parts[parts.length - 1] ?? "");
      const thumbStripped = last.replace(/^\d+px-/, "");
      return `wikimedia:${thumbStripped.toLowerCase()}`;
    }
    return parsed.toString();
  } catch {
    return imageUrl;
  }
}

function dedupeAndCapImages(
  batches: PlaceResolvedImage[][]
): PlaceResolvedImage[] {
  const seenKeys = new Set<string>();
  const finalImages: PlaceResolvedImage[] = [];

  for (const batch of batches) {
    for (const item of batch) {
      const key = getCanonicalMediaKey(item.url);
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      finalImages.push(item);
      if (finalImages.length >= MAX_IMAGES_PER_PLACE) {
        return finalImages;
      }
    }
  }

  return finalImages;
}

function emptyResult(): PlaceImageResult {
  return { imageUrl: null, attribution: null, images: [] };
}

/**
 * Resolves up to 4 verified public HTTPS photos for a Moroccan city.
 * Queries Wikipedia ("<City>, Morocco" / "<City> Maroc") and Wikimedia Commons
 * while verifying the article/image actually depicts that Moroccan city.
 */
export async function resolveCityImage(params: {
  name: string;
  region?: string;
  signal?: AbortSignal;
}): Promise<PlaceImageResult> {
  if (params.signal?.aborted) return emptyResult();

  const cityName = params.name.trim();
  const region = params.region?.trim() ?? "";
  if (!cityName) return emptyResult();

  const targetTokens = tokenizeMeaningful(cityName);
  const context: ResolveContext = {
    name: cityName,
    city: cityName,
    kind: "city",
    region,
    allowMaritime: false,
    targetTokens,
  };

  try {
    const wikiImages = await resolveFromWikipedia(
      [`${cityName}, Morocco`, `${cityName} Maroc`],
      context,
      params.signal
    );

    let commonsImages: PlaceResolvedImage[] = [];
    if (wikiImages.length < MAX_IMAGES_PER_PLACE && !params.signal?.aborted) {
      commonsImages = await resolveFromWikimediaCommons(
        `${cityName} Morocco`,
        context,
        params.signal
      );
    }

    const images = dedupeAndCapImages([wikiImages, commonsImages]);
    return {
      imageUrl: images[0]?.url ?? null,
      attribution: images[0]?.attribution ?? null,
      images,
    };
  } catch {
    return emptyResult();
  }
}

/**
 * Dynamically resolves up to 4 verified public HTTPS photos for a Moroccan place or city.
 * Scans all safe source URLs for verified OpenGraph/Twitter meta images and queries
 * Wikipedia and Wikimedia Commons with strict token and dimension verification.
 */
export async function resolvePlaceImage(params: {
  name: string;
  city: string;
  sourceUrls?: string[];
  signal?: AbortSignal;
  kind?: "place" | "city";
  region?: string;
}): Promise<PlaceImageResult> {
  if (params.signal?.aborted) return emptyResult();

  if (params.kind === "city") {
    return resolveCityImage({
      name: params.name,
      region: params.region ?? params.city,
      signal: params.signal,
    });
  }

  const placeName = params.name.trim();
  const cityName = params.city.trim();
  if (!placeName && !cityName) return emptyResult();

  const context: ResolveContext = {
    name: placeName,
    city: cityName,
    kind: "place",
    region: params.region,
    allowMaritime: isMaritimePlace(placeName),
    targetTokens: getPlaceMatchTokens(placeName, cityName),
  };

  try {
    const searchQuery = `${placeName} ${cityName} Morocco`.trim();
    const frSearchQuery = `${placeName} ${cityName} Maroc`.trim();

    const [ogResult, wikiResult, commonsResult] = await Promise.allSettled([
      resolveFromSourceUrls(params.sourceUrls, context, params.signal),
      searchQuery
        ? resolveFromWikipedia([searchQuery, frSearchQuery], context, params.signal)
        : Promise.resolve([]),
      searchQuery
        ? resolveFromWikimediaCommons(searchQuery, context, params.signal)
        : Promise.resolve([]),
    ]);

    const images = dedupeAndCapImages([
      ogResult.status === "fulfilled" ? ogResult.value : [],
      wikiResult.status === "fulfilled" ? wikiResult.value : [],
      commonsResult.status === "fulfilled" ? commonsResult.value : [],
    ]);

    return {
      imageUrl: images[0]?.url ?? null,
      attribution: images[0]?.attribution ?? null,
      images,
    };
  } catch {
    return emptyResult();
  }
}
