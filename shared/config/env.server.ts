import "server-only";
import { z } from "zod";
import { OUTING_CONFIG } from "./outing-config";

const cleanEnvValue = (value: unknown) =>
  typeof value === "string"
    ? value.trim().replace(/^["']|["']$/g, "")
    : value;

const cleanRequiredString = (message: string) =>
  z.preprocess(cleanEnvValue, z.string().min(1, message));

const cleanModelString = (fallback: string) =>
  z.preprocess(cleanEnvValue, z.string().min(1).default(fallback));

const ServerEnvSchema = z.object({
  GOOGLE_GENERATIVE_AI_API_KEY: cleanRequiredString(
    "GOOGLE_GENERATIVE_AI_API_KEY is required"
  ),
  GEMINI_FALLBACK_MODEL: cleanModelString("gemini-3.1-flash-lite"),
  GEMINI_MODEL: cleanModelString("gemini-2.5-flash-lite"),
  TINYFISH_API_KEY: cleanRequiredString("TINYFISH_API_KEY is required"),
  TINYFISH_SEARCH_URL: z.string().url().default("https://api.search.tinyfish.ai"),
  TINYFISH_FETCH_URL: z.string().url().default("https://api.fetch.tinyfish.ai"),
  OPENROUTESERVICE_API_KEY: cleanRequiredString(
    "OPENROUTESERVICE_API_KEY is required"
  ),
  OPENROUTESERVICE_BASE_URL: z
    .string()
    .url()
    .default("https://api.heigit.org/openrouteservice/v2"),
  GEOCODING_BASE_URL: z.string().url().default("https://api.heigit.org/pelias/v1"),
  MAX_AGENT_STEPS: z.coerce.number().int().positive().default(OUTING_CONFIG.limits.maxAgentSteps),
  MAX_SEARCH_CALLS_PER_RUN: z.coerce.number().int().positive().default(OUTING_CONFIG.limits.maxSearchCallsPerRun),
  MAX_GEOCODE_CALLS_PER_RUN: z.coerce.number().int().positive().default(OUTING_CONFIG.limits.maxGeocodeCallsPerRun),
  MAX_ROUTE_CALLS_PER_RUN: z.coerce.number().int().positive().default(OUTING_CONFIG.limits.maxRouteCallsPerRun),
  RUN_TIMEOUT_MS: z.coerce.number().int().positive().default(OUTING_CONFIG.limits.runTimeoutMs),
});

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

let cachedEnv: ServerEnv | null = null;

/**
 * Parses and caches server-only environment variables.
 * Never includes secret values in error messages.
 */
export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = ServerEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const missingKeys = parsed.error.issues.map((issue) => issue.path.join("."));
    throw new Error(
      `Invalid or missing server environment configuration: ${missingKeys.join(", ")}`
    );
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

/**
 * Returns non-secret capability flags for diagnostics.
 */
export function getEnvCapabilities() {
  return {
    hasGeminiKey: Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY),
    geminiModel: process.env.GEMINI_MODEL ?? "gemini-2.5-flash-lite",
    hasTinyFishKey: Boolean(process.env.TINYFISH_API_KEY),
    hasOrsKey: Boolean(process.env.OPENROUTESERVICE_API_KEY),
    orsBaseUrl:
      process.env.OPENROUTESERVICE_BASE_URL ??
      "https://api.heigit.org/openrouteservice/v2",
    geocodingBaseUrl:
      process.env.GEOCODING_BASE_URL ?? "https://api.heigit.org/pelias/v1",
  };
}
