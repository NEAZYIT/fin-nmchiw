import "server-only";
import { z } from "zod";
import { getServerEnv } from "@/shared/config/env.server";
import { OUTING_CONFIG } from "@/shared/config/outing-config";

const TinyFishSearchItemSchema = z.object({
  title: z.string().default(""),
  url: z.string().url(),
  snippet: z.string().optional(),
  content: z.string().optional(),
  description: z.string().optional(),
});

export interface TinyFishSearchResult {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  retrievedAt: string;
}

export interface TinyFishFetchResult {
  url: string;
  title: string;
  content: string;
  retrievedAt: string;
}

function isSafePublicUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.endsWith(".local")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Runs a web search via TinyFish Search API.
 */
export async function searchTinyFish(params: {
  query: string;
  location?: string;
  language?: string;
  limit?: number;
  signal?: AbortSignal;
}): Promise<TinyFishSearchResult[]> {
  const env = getServerEnv();
  const url = new URL(env.TINYFISH_SEARCH_URL);
  url.searchParams.set("query", params.query);
  if (params.location) url.searchParams.set("location", params.location);
  if (params.language) url.searchParams.set("language", params.language);

  const timeoutSignal = AbortSignal.timeout(OUTING_CONFIG.timeouts.searchMs);
  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      "X-API-Key": env.TINYFISH_API_KEY,
      Accept: "application/json",
    },
    signal: params.signal
      ? AbortSignal.any([params.signal, timeoutSignal])
      : timeoutSignal,
  });

  if (!response.ok) {
    throw new Error(`TinyFish Search failed with HTTP ${response.status}`);
  }

  const data: unknown = await response.json();
  const rawResults = Array.isArray(data)
    ? data
    : typeof data === "object" && data !== null && "results" in data
      ? (data as { results: unknown[] }).results
      : typeof data === "object" && data !== null && "data" in data
        ? (data as { data: unknown[] }).data
        : [];

  const retrievedAt = new Date().toISOString();
  const limit = params.limit ?? 5;
  const parsed: TinyFishSearchResult[] = [];

  for (const item of rawResults) {
    if (parsed.length >= limit) break;
    const result = TinyFishSearchItemSchema.safeParse(item);
    if (!result.success) continue;

    const domain = new URL(result.data.url).hostname.replace(/^www\./, "");
    parsed.push({
      title: result.data.title || domain,
      url: result.data.url,
      domain,
      snippet:
        result.data.snippet ??
        result.data.description ??
        result.data.content ??
        "",
      retrievedAt,
    });
  }

  return parsed;
}

/**
 * Fetches and extracts clean content from public URLs via TinyFish Fetch API.
 */
export async function fetchTinyFish(
  urls: string[],
  signal?: AbortSignal
): Promise<TinyFishFetchResult[]> {
  const env = getServerEnv();
  const safeUrls = urls.filter(isSafePublicUrl).slice(0, 5);
  if (safeUrls.length === 0) {
    throw new Error("No valid public URLs provided for TinyFish Fetch");
  }

  const timeoutSignal = AbortSignal.timeout(OUTING_CONFIG.timeouts.fetchMs);
  const response = await fetch(env.TINYFISH_FETCH_URL, {
    method: "POST",
    headers: {
      "X-API-Key": env.TINYFISH_API_KEY,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ urls: safeUrls }),
    signal: signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal,
  });

  if (!response.ok) {
    throw new Error(`TinyFish Fetch failed with HTTP ${response.status}`);
  }

  const data: unknown = await response.json();
  const rawItems = Array.isArray(data)
    ? data
    : typeof data === "object" && data !== null && "results" in data
      ? (data as { results: unknown[] }).results
      : typeof data === "object" && data !== null && "data" in data
        ? (data as { data: unknown[] }).data
        : [data];

  const retrievedAt = new Date().toISOString();
  const results: TinyFishFetchResult[] = [];

  for (const item of rawItems) {
    if (typeof item !== "object" || item === null) continue;
    const record = item as Record<string, unknown>;
    const url = typeof record.url === "string" ? record.url : safeUrls[0];
    const title = typeof record.title === "string" ? record.title : "";
    const content =
      typeof record.markdown === "string"
        ? record.markdown
        : typeof record.content === "string"
          ? record.content
          : typeof record.text === "string"
            ? record.text
            : "";

    results.push({
      url,
      title,
      content: content.slice(0, 4000),
      retrievedAt,
    });
  }

  return results;
}
