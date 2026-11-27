import "server-only";
import { generateText, Output, stepCountIs, streamText, tool } from "ai";
import { z } from "zod";
import {
  PlanSchema,
  type ActivityEvent,
  type Place,
  type Plan,
  type Preferences,
  type Source,
  type Stop,
} from "@/entities/outing";
import {
  fetchTinyFish,
  geocodeMorocco,
  getGeminiModel,
  getRouteMorocco,
  searchTinyFish,
} from "@/shared/api/providers";
import { resolvePlaceImage } from "@/shared/api/providers/place-image.server";
import { MOROCCAN_CITIES } from "@/shared/config/cities";
import { getServerEnv } from "@/shared/config/env.server";
import type { Locale } from "@/shared/i18n";
import { calculateGroupBudgetCentimes } from "@/shared/lib/money";

const CandidateStopSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  searchQueryForAddress: z
    .string()
    .min(1)
    .describe(
      "Detailed street address, neighborhood, or landmark query in Morocco (e.g. 'Avenue Mohammed VI, Guéliz, Marrakech') for accurate geocoding and display."
    ),
  description: z
    .string()
    .min(1)
    .describe(
      "Detailed 1-2 sentence description of the place, atmosphere, and signature highlights based on verified web details."
    ),
  reason: z
    .string()
    .min(1)
    .describe(
      "Personalized explanation of why this stop fits the group, budget, schedule, and interests."
    ),
  estimatedMinMad: z.number().int().nonnegative(),
  estimatedMaxMad: z.number().int().nonnegative(),
  openingHours: z
    .string()
    .nullable()
    .describe(
      "Real opening hours when known or found via search_web/fetch_page (e.g. '09:00 - 23:00' or 'Mar-Dim 10:00 - 18:00'); null only if genuinely unknown."
    ),
  startsAt: z.string().regex(/^\d{2}:\d{2}$/),
  endsAt: z.string().regex(/^\d{2}:\d{2}$/),
  sourceUrls: z
    .array(z.string())
    .default([])
    .describe("Exact public URLs returned by search_web or fetch_page for this stop."),
});

const CandidateItinerarySchema = z.object({
  summary: z.string().min(1),
  stops: z.array(CandidateStopSchema).min(2).max(5),
});

interface RunOptions {
  runId: string;
  mode: "generate" | "revise";
  preferences: Preferences;
  currentPlan?: Plan | null;
  instruction?: string;
  locale: Locale;
  signal: AbortSignal;
  emit: (event: Omit<ActivityEvent, "runId" | "sequence" | "timestamp">) => void;
}

async function runWithModelFallback<T>(
  fn: (modelId: string) => Promise<T>,
  primary: string,
  fallback: string
): Promise<T> {
  try {
    return await fn(primary);
  } catch (err) {
    if (fallback && fallback !== primary) {
      return await fn(fallback);
    }
    throw err;
  }
}

export async function runOutingOrchestrator(options: RunOptions): Promise<void> {
  const {
    mode,
    preferences,
    currentPlan,
    instruction,
    locale,
    signal,
    emit,
  } = options;
  const env = getServerEnv();
  const fallbackModel =
    process.env.GEMINI_FALLBACK_MODEL ?? "gemini-3.1-flash-lite";

  const cityName = preferences.city.name;
  const isDarija = locale === "darija";
  const collectedSources = new Map<string, Source>();
  let sourceCounter = 0;
  let searchCallCount = 0;
  let geocodeCallCount = 0;

  emit({
    type: "run.started",
    label: isDarija ? `بدا التخطيط في ${cityName}` : `Démarrage pour ${cityName}`,
  });

  // Task 1: Analyze preferences
  emit({
    type: "task.started",
    taskId: "analyze",
    agent: "Orchestrator",
    label: isDarija ? "تحليل الاختيارات" : "Analyse des préférences",
  });
  emit({
    type: "task.completed",
    taskId: "analyze",
    agent: "Orchestrator",
  });

  // Task 2: Discovery Agent (Gemini + TinyFish Search & Fetch)
  emit({
    type: "task.started",
    taskId: "search",
    agent: "Discovery",
    label: isDarija ? "البحث في الويب على البلايص" : "Recherche web des activités",
  });

  const discoveryTools = {
    search_web: tool({
      description:
        "Search the web for real places, cafés, restaurants, activities, prices and reviews in Morocco.",
      inputSchema: z.object({
        query: z.string().min(2),
      }),
      execute: async ({ query }) => {
        if (searchCallCount >= env.MAX_SEARCH_CALLS_PER_RUN) {
          return { results: [], note: "Search budget reached" };
        }
        searchCallCount += 1;
        const toolCallId = `search-${searchCallCount}`;
        emit({
          type: "tool.started",
          taskId: "search",
          toolCallId,
          agent: "Discovery",
          label: query,
        });

        try {
          const results = await searchTinyFish({
            query,
            location: "MA",
            language: "fr",
            limit: 4,
          });

          const nowIso = new Date().toISOString();
          const stepSources = results.map((r) => {
            const existing = collectedSources.get(r.url);
            if (existing) {
              return {
                id: existing.id,
                title: existing.title,
                domain: existing.domain,
                url: existing.url,
                snippet: r.snippet,
              };
            }
            sourceCounter += 1;
            const id = `src-${sourceCounter}`;
            const source: Source = {
              id,
              title: r.title,
              url: r.url,
              domain: r.domain,
              retrievedAt: nowIso,
              provider: "tinyfish",
            };
            collectedSources.set(r.url, source);
            return {
              id,
              title: r.title,
              domain: r.domain,
              url: r.url,
              snippet: r.snippet,
            };
          });

          emit({
            type: "search.sources",
            taskId: "search",
            toolCallId,
            agent: "Discovery",
            payload: {
              id: toolCallId,
              label: isDarija ? "بحث في الويب" : "Recherche web",
              query,
              brand: stepSources[0]?.domain ?? "web",
              meta: `${stepSources.length} résultats`,
              agent: "Discovery",
              sources: stepSources,
            },
          });

          emit({
            type: "tool.completed",
            taskId: "search",
            toolCallId,
            agent: "Discovery",
          });

          return { results };
        } catch (err) {
          emit({
            type: "tool.failed",
            taskId: "search",
            toolCallId,
            agent: "Discovery",
            label: err instanceof Error ? err.message : "Search failed",
          });
          return { results: [] };
        }
      },
    }),
    fetch_page: tool({
      description: "Fetch details/hours/prices from a specific public URL found in search.",
      inputSchema: z.object({
        url: z.string().url(),
      }),
      execute: async ({ url }) => {
        const toolCallId = `fetch-${Date.now()}`;
        emit({
          type: "tool.started",
          taskId: "search",
          toolCallId,
          agent: "Discovery",
          label: `Fetch ${new URL(url).hostname}`,
        });
        try {
          const fetched = await fetchTinyFish([url]);
          emit({
            type: "tool.completed",
            taskId: "search",
            toolCallId,
            agent: "Discovery",
          });
          return { content: fetched[0]?.content.slice(0, 1500) ?? "" };
        } catch {
          emit({
            type: "tool.failed",
            taskId: "search",
            toolCallId,
            agent: "Discovery",
          });
          return { content: "" };
        }
      },
    }),
  };

  const budgetMad = Math.round(preferences.budgetPerPersonCentimes / 100);
  const durationHours = Math.round(preferences.durationMinutes / 60);

  const systemPrompt = isDarija
    ? `You are Fin Nmchiw?, a Moroccan outing planner. Respond in natural, clear Moroccan Darija (العربية المغربية الساهلة).
Use search_web (and fetch_page when helpful) to find REAL places in ${cityName}, Morocco. Do not invent fake URLs.
For every stop, provide a detailed description, accurate neighborhood/street searchQueryForAddress, real openingHours when known or found, and exact sourceUrls from search results.
After searching, output a structured itinerary matching the user's budget (${budgetMad} MAD/person), duration (${durationHours}h starting at ${preferences.startTime}), group (${preferences.group}, ${preferences.people} people), and interests (${preferences.interests.join(", ")}).`
    : `You are Fin Nmchiw?, a Moroccan outing planner. Respond in clear, natural French.
Use search_web (and fetch_page when helpful) to find REAL places in ${cityName}, Morocco. Do not invent fake URLs.
For every stop, provide a detailed description, accurate street/neighborhood searchQueryForAddress, real openingHours when known or found, and exact sourceUrls from search results.
After searching, output a structured itinerary matching the user's budget (${budgetMad} MAD/person), duration (${durationHours}h starting at ${preferences.startTime}), group (${preferences.group}, ${preferences.people} people), and interests (${preferences.interests.join(", ")}).`;

  const userPrompt =
    mode === "revise" && currentPlan && instruction
      ? `Current itinerary in ${cityName} has ${currentPlan.stops.length} stops: ${currentPlan.places
          .map((p) => p.name)
          .join(", ")}.
User revision request: "${instruction}".
Search if needed, then return the updated itinerary preserving ${cityName} and ${preferences.people} people.`
      : `Plan a ${durationHours}-hour outing in ${cityName} for ${preferences.people} people (${preferences.group}) on ${preferences.date} starting at ${preferences.startTime} with a budget of ${budgetMad} MAD per person. Interests: ${preferences.interests.join(", ")}.`;

  const aiResult = await runWithModelFallback(
    async (modelId) =>
      generateText({
        model: getGeminiModel(modelId),
        maxRetries: 0,
        abortSignal: signal,
        system: systemPrompt,
        prompt: userPrompt,
        tools: discoveryTools,
        output: Output.object({ schema: CandidateItinerarySchema }),
        stopWhen: stepCountIs(env.MAX_AGENT_STEPS),
      }),
    env.GEMINI_MODEL,
    fallbackModel
  );

  emit({
    type: "task.completed",
    taskId: "search",
    agent: "Discovery",
  });

  const candidate = aiResult.output;
  if (!candidate || candidate.stops.length === 0) {
    throw new Error("AI did not return a valid structured itinerary");
  }

  // Task 3: Geocoding & Verification (HeiGIT Pelias v1)
  emit({
    type: "task.started",
    taskId: "hours",
    agent: "Geo",
    label: isDarija ? "تحديد المواقع في الخريطة" : "Géolocalisation des lieux",
  });

  const cityMeta =
    MOROCCAN_CITIES.find((c) => c.id === preferences.city.id) ?? MOROCCAN_CITIES[0];
  const nowIso = new Date().toISOString();
  const sourcesList = Array.from(collectedSources.values());

  const places: Place[] = [];
  const stops: Stop[] = [];

  const IMAGE_BATCH_TIMEOUT_MS = 6000;
  const imageAbortController = new AbortController();
  const onSignalAbort = () => imageAbortController.abort(signal.reason);
  if (signal.aborted) {
    imageAbortController.abort(signal.reason);
  } else {
    signal.addEventListener("abort", onSignalAbort, { once: true });
  }
  const imageTimeoutId = setTimeout(() => {
    imageAbortController.abort(new Error("Place image resolution timed out"));
  }, IMAGE_BATCH_TIMEOUT_MS);

  const resolvedImagesPromise = Promise.all(
    candidate.stops.map((item) =>
      resolvePlaceImage({
        name: item.name,
        city: cityName,
        sourceUrls: item.sourceUrls,
        signal: imageAbortController.signal,
      }).catch(() => ({ imageUrl: null, attribution: null }))
    )
  );

  try {
    for (let i = 0; i < candidate.stops.length; i++) {
      const item = candidate.stops[i];
      const placeId = `place-${i + 1}`;
      let lat: number | null = null;
      let lon: number | null = null;
      let address: string | null = `${cityName}, Maroc`;

      if (geocodeCallCount < env.MAX_GEOCODE_CALLS_PER_RUN) {
        geocodeCallCount += 1;
        try {
          const matches = await geocodeMorocco({
            text: `${item.searchQueryForAddress}, ${cityName}`,
            size: 1,
          });
          if (matches[0]) {
            lat = matches[0].latitude;
            lon = matches[0].longitude;
            address = matches[0].label;
          }
        } catch {
          // Leave coordinates null if geocoder fails rather than fabricating
        }
      }

      // Fallback to city-qualified query only if Pelias had no match
      if (lat === null || lon === null) {
        address = item.searchQueryForAddress
          .toLowerCase()
          .includes(cityName.toLowerCase())
          ? item.searchQueryForAddress
          : `${item.searchQueryForAddress}, ${cityName}`;
      }

      const matchedSourceIds = sourcesList
        .filter((s) => item.sourceUrls.includes(s.url))
        .map((s) => s.id);
      const finalSourceIds =
        matchedSourceIds.length > 0
          ? matchedSourceIds
          : sourcesList[i]
            ? [sourcesList[i].id]
            : [];

      places.push({
        id: placeId,
        name: item.name,
        category: item.category,
        address,
        latitude: lat,
        longitude: lon,
        description: item.description,
        reason: item.reason,
        imageUrl: null,
        imageAttribution: null,
        openingHours: item.openingHours,
        checkedAt: nowIso,
        cost: {
          minCentimes: item.estimatedMinMad * 100,
          maxCentimes: Math.max(item.estimatedMinMad, item.estimatedMaxMad) * 100,
          basis: "per_person",
          status: finalSourceIds.length > 0 ? "estimated" : "unknown",
          sourceIds: finalSourceIds,
        },
        sourceIds: finalSourceIds,
      });

      stops.push({
        id: `stop-${i + 1}`,
        placeId,
        startsAt: item.startsAt,
        endsAt: item.endsAt,
        travelFromPreviousMinutes: i === 0 ? 0 : 10,
      });
    }

    const resolvedImages = await resolvedImagesPromise;
    for (let i = 0; i < places.length; i++) {
      places[i] = {
        ...places[i],
        imageUrl: resolvedImages[i]?.imageUrl ?? null,
        imageAttribution: resolvedImages[i]?.attribution ?? null,
      };
    }
  } finally {
    clearTimeout(imageTimeoutId);
    signal.removeEventListener("abort", onSignalAbort);
  }

  emit({
    type: "task.completed",
    taskId: "hours",
    agent: "Geo",
  });

  // Task 4: Deterministic Budget Calculation
  emit({
    type: "task.started",
    taskId: "budget",
    agent: "Budget",
    label: isDarija ? "حساب الميزانية" : "Calcul du budget",
  });

  const minPerPersonCentimes = places.reduce(
    (sum, p) => sum + (p.cost.minCentimes ?? 0),
    0
  );
  const maxPerPersonCentimes = places.reduce(
    (sum, p) => sum + (p.cost.maxCentimes ?? p.cost.minCentimes ?? 0),
    0
  );

  emit({
    type: "task.completed",
    taskId: "budget",
    agent: "Budget",
  });

  // Task 5: Route Construction (HeiGIT OpenRouteService v2)
  emit({
    type: "task.started",
    taskId: "route",
    agent: "Planner",
    label: isDarija ? "رسم المسار على الخريطة" : "Construction de l'itinéraire",
  });

  const resolvedCoords: [number, number][] = places
    .filter((p) => p.longitude !== null && p.latitude !== null)
    .map((p) => [p.longitude!, p.latitude!]);

  let route: Plan["route"] = {
    status: "unavailable",
    geometry: null,
    distanceMeters: null,
    durationSeconds: null,
  };

  if (resolvedCoords.length >= 2) {
    try {
      const orsRoute = await getRouteMorocco({
        coordinates: resolvedCoords,
        profile: "driving-car",
      });
      route = {
        status: "verified",
        geometry: orsRoute.geometry,
        distanceMeters: orsRoute.distanceMeters,
        durationSeconds: orsRoute.durationSeconds,
      };
    } catch {
      // Keep route unavailable rather than fabricating
    }
  } else if (cityMeta) {
    route = {
      status: "unavailable",
      geometry: null,
      distanceMeters: null,
      durationSeconds: null,
    };
  }

  emit({
    type: "task.completed",
    taskId: "route",
    agent: "Planner",
  });

  const plan: Plan = PlanSchema.parse({
    id: currentPlan?.id ?? `plan-${Date.now()}`,
    revision: currentPlan ? currentPlan.revision + 1 : 1,
    preferences,
    places,
    stops,
    sources: sourcesList,
    transport: [
      {
        minCentimes: 0,
        maxCentimes: 2000,
        basis: "per_person",
        status: "estimated",
        sourceIds: [],
      },
    ],
    budget: {
      minPerPersonCentimes,
      maxPerPersonCentimes,
      minGroupCentimes: calculateGroupBudgetCentimes(
        minPerPersonCentimes,
        preferences.people
      ),
      maxGroupCentimes: calculateGroupBudgetCentimes(
        maxPerPersonCentimes,
        preferences.people
      ),
      status:
        maxPerPersonCentimes <= preferences.budgetPerPersonCentimes
          ? "within_estimate"
          : "over_estimate",
    },
    route,
    mode: "live",
    warnings:
      resolvedCoords.length < places.length
        ? [
            isDarija
              ? "بعض البلايص ما تقدرناش نحددو الإحداثيات ديالها بدقة."
              : "Certains lieux n'ont pas pu être géolocalisés avec précision.",
          ]
        : [],
    generatedAt: nowIso,
  });

  // Build validated OpenUI Lang program from canonical Plan
  const openUILines = [
    `root = OutingSummary(${JSON.stringify(
      isDarija ? `ملخص الخرجة في ${cityName}` : `Aperçu à ${cityName}`
    )}, [budget, ${places.map((_, idx) => `p${idx}`).join(", ")}${
      sourcesList.length > 0 ? ", sources" : ""
    }, actions])`,
    `budget = BudgetSummary(${Math.round(maxPerPersonCentimes / 100)}, ${Math.round(
      (plan.budget.maxGroupCentimes ?? 0) / 100
    )}, ${preferences.people}, ${JSON.stringify(
      plan.budget.status === "within_estimate"
        ? isDarija
          ? "في الميزانية"
          : "Dans le budget"
        : isDarija
          ? "فوق الميزانية"
          : "Au-dessus du budget"
    )})`,
    ...places.map((p, idx) => {
      const costStr =
        p.cost.maxCentimes === 0
          ? isDarija
            ? "فابور"
            : "Gratuit"
          : `${Math.round((p.cost.maxCentimes ?? 0) / 100)} DH`;
      const imageArg = p.imageUrl ? `, ${JSON.stringify(p.imageUrl)}` : "";
      return `p${idx} = PlaceCard(${JSON.stringify(p.name)}, ${JSON.stringify(
        p.category
      )}, ${JSON.stringify(p.address ?? cityName)}, ${JSON.stringify(costStr)}, ${JSON.stringify(
        p.reason
      )}${imageArg})`;
    }),
    ...(sourcesList.length > 0
      ? [
          `sources = SourceGroup(${JSON.stringify(
            sourcesList.slice(0, 4).map((s) => ({
              title: s.title,
              domain: s.domain,
              url: s.url,
            }))
          )})`,
        ]
      : []),
    `actions = ActionChips(${JSON.stringify(
      isDarija
        ? [
            { label: "أرخص شوية", prompt: "أرخص شوية (100 درهم)" },
            { label: "زيد نشاط", prompt: "زيد نشاط آخر" },
          ]
        : [
            { label: "Moins cher", prompt: "Moins cher (100 DH)" },
            { label: "Ajouter une activité", prompt: "Ajouter une activité" },
          ]
    )})`,
  ];

  emit({
    type: "openui.delta",
    payload: { openui: openUILines.join("\n") },
  });

  // Stream real Gemini text deltas for the user-facing response
  let streamedSummary = "";
  try {
    const textStream = streamText({
      model: getGeminiModel(env.GEMINI_MODEL),
      maxRetries: 0,
      abortSignal: signal,
      system: isDarija
        ? "Write 2 concise, warm sentences in Moroccan Darija summarizing the validated itinerary. Mention only the provided places."
        : "Write 2 concise, natural sentences in French summarizing the validated itinerary. Mention only the provided places.",
      prompt: `City: ${cityName}. Places: ${places.map((p) => p.name).join(", ")}. Total max per person: ${Math.round(maxPerPersonCentimes / 100)} MAD. Base summary: ${candidate.summary}`,
    });

    for await (const delta of textStream.textStream) {
      streamedSummary += delta;
      emit({
        type: "text.delta",
        payload: { delta },
      });
    }
  } catch {
    // Fall back to candidate.summary if secondary stream fails
  }

  const finalSummary = streamedSummary.trim() || candidate.summary;

  emit({
    type: "plan.committed",
    payload: {
      plan,
      summary: finalSummary,
      sources: sourcesList,
    },
  });

  emit({
    type: "run.completed",
    label: finalSummary,
  });
}
