import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { generateText, stepCountIs, tool } from "ai";
import { z } from "zod";
import {
  fetchTinyFish,
  geocodeMorocco,
  getGeminiModel,
  getRouteMorocco,
  searchTinyFish,
} from "../shared/api/providers";
import { getEnvCapabilities } from "../shared/config/env.server";

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  const raw = readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

async function testGemini() {
  console.log("\n=== 1. Testing Gemini Text Generation & Tool Calling ===");
  const candidates = [
    process.env.GEMINI_MODEL,
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-2.0-flash",
  ].filter((m): m is string => Boolean(m));

  let lastError: unknown = null;

  for (const modelId of candidates) {
    try {
      const start = performance.now();
      const result = await generateText({
        model: getGeminiModel(modelId),
        prompt:
          "Je veux sortir à Tanger cet après-midi. Appelle l'outil lookupCityInfo pour Tanger puis réponds en une phrase courte en français.",
        tools: {
          lookupCityInfo: tool({
            description: "Retourne des informations de base sur une ville marocaine.",
            inputSchema: z.object({
              city: z.string(),
            }),
            execute: async ({ city }) => ({
              city,
              country: "MA",
              timezone: "Africa/Casablanca",
              highlights: ["Kasbah", "Café Hafa", "Cap Spartel"],
            }),
          }),
        },
        stopWhen: stepCountIs(3),
      });

      const ms = Math.round(performance.now() - start);
      const toolCallsCount = result.steps.reduce(
        (acc, s) => acc + (s.toolCalls?.length ?? 0),
        0
      );
      console.log(`PASS (${ms}ms) | Model: ${modelId}`);
      console.log(`Tool calls executed: ${toolCallsCount}`);
      console.log(`Response: ${result.text}`);
      return { ok: true, modelId, ms, toolCallsCount };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`Model ${modelId} failed: ${msg}`);
    }
  }

  return {
    ok: false,
    error: lastError instanceof Error ? lastError.message : String(lastError),
  };
}

async function testTinyFish() {
  console.log("\n=== 2. Testing TinyFish Search & Fetch ===");
  try {
    const startSearch = performance.now();
    const searchResults = await searchTinyFish({
      query: "Café Hafa Tanger horaires vue mer",
      location: "MA",
      language: "fr",
      limit: 3,
    });
    const searchMs = Math.round(performance.now() - startSearch);
    console.log(`Search PASS (${searchMs}ms) | Results: ${searchResults.length}`);
    for (const r of searchResults) {
      console.log(`  - [${r.domain}] ${r.title} (${r.url})`);
    }

    if (searchResults.length === 0) {
      return { ok: false, error: "TinyFish Search returned 0 results" };
    }

    const startFetch = performance.now();
    const fetched = await fetchTinyFish([searchResults[0].url]);
    const fetchMs = Math.round(performance.now() - startFetch);
    const first = fetched[0];
    console.log(
      `Fetch PASS (${fetchMs}ms) | URL: ${first?.url} | Content length: ${first?.content.length ?? 0} chars`
    );

    return {
      ok: true,
      searchMs,
      fetchMs,
      searchCount: searchResults.length,
      fetchedChars: first?.content.length ?? 0,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`TinyFish FAIL: ${msg}`);
    return { ok: false, error: msg };
  }
}

async function testHeiGit() {
  console.log("\n=== 3. Testing HeiGIT Pelias Geocoding & ORS Routing (Morocco) ===");
  try {
    const startGeo = performance.now();
    const originMatches = await geocodeMorocco({ text: "Café Hafa, Tanger", size: 2 });
    const destMatches = await geocodeMorocco({ text: "Cap Spartel, Tanger", size: 2 });
    const geoMs = Math.round(performance.now() - startGeo);

    console.log(`Geocode PASS (${geoMs}ms)`);
    if (originMatches[0]) {
      console.log(
        `  Origin: ${originMatches[0].label} (${originMatches[0].latitude}, ${originMatches[0].longitude})`
      );
    }
    if (destMatches[0]) {
      console.log(
        `  Dest:   ${destMatches[0].label} (${destMatches[0].latitude}, ${destMatches[0].longitude})`
      );
    }

    if (!originMatches[0] || !destMatches[0]) {
      return { ok: false, error: "Geocoding did not return both Tanger coordinates" };
    }

    const startRoute = performance.now();
    const route = await getRouteMorocco({
      coordinates: [
        [originMatches[0].longitude, originMatches[0].latitude],
        [destMatches[0].longitude, destMatches[0].latitude],
      ],
      profile: "driving-car",
    });
    const routeMs = Math.round(performance.now() - startRoute);

    console.log(
      `Route PASS (${routeMs}ms) | Distance: ${route.distanceMeters}m | Duration: ${route.durationSeconds}s | Points: ${route.geometry.coordinates.length}`
    );

    return {
      ok: true,
      geoMs,
      routeMs,
      distanceMeters: route.distanceMeters,
      durationSeconds: route.durationSeconds,
      points: route.geometry.coordinates.length,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`HeiGIT FAIL: ${msg}`);
    return { ok: false, error: msg };
  }
}

async function main() {
  loadEnvLocal();
  console.log("Capabilities:", JSON.stringify(getEnvCapabilities(), null, 2));

  const gemini = await testGemini();
  const tinyfish = await testTinyFish();
  const heigit = await testHeiGit();

  console.log("\n=== Summary ===");
  console.log(JSON.stringify({ gemini, tinyfish, heigit }, null, 2));

  if (!gemini.ok || !tinyfish.ok || !heigit.ok) {
    process.exitCode = 1;
  }
}

main();
