import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { getServerEnv } from "@/shared/config/env.server";

/**
 * Returns a configured Google Gemini language model instance via Vercel AI SDK.
 */
export function getGeminiModel(modelOverride?: string) {
  const env = getServerEnv();
  const google = createGoogleGenerativeAI({
    apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY,
  });

  return google(modelOverride ?? env.GEMINI_MODEL);
}
