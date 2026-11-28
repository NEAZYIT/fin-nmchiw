import type { ActivityEvent } from "@/entities/outing";
import type { Locale } from "@/shared/i18n";

export type PipelineStageId =
  | "orchestrator"
  | "discovery"
  | "geo"
  | "budget"
  | "planner"
  | "openui";

export type StageStatus = "idle" | "running" | "done" | "failed";

export interface PipelineStageState {
  id: PipelineStageId;
  status: StageStatus;
  eventCount: number;
  lastLabel?: string;
  durationMs?: number;
}

export const PIPELINE_STAGE_ORDER: PipelineStageId[] = [
  "orchestrator",
  "discovery",
  "geo",
  "budget",
  "planner",
  "openui",
];

function resolveStageFromEvent(event: ActivityEvent): PipelineStageId | null {
  const taskId = event.taskId ?? "";
  const agent = event.agent ?? "";
  const label = (event.label ?? "").toLowerCase();

  if (event.type === "openui.delta" || event.type === "text.delta" || event.type === "text.done") {
    return "openui";
  }
  if (event.type === "plan.committed") {
    return "openui";
  }
  if (event.type === "search.sources" || agent === "Discovery" || taskId === "discovery" || label.includes("search")) {
    return "discovery";
  }
  if (agent === "Geo" || taskId === "route" || taskId === "geocode" || taskId === "geo") {
    return "geo";
  }
  if (agent === "Budget" || taskId === "budget") {
    return "budget";
  }
  if (
    agent === "Planner" ||
    taskId === "repair" ||
    taskId === "itinerary" ||
    event.type === "plan.preview"
  ) {
    return "planner";
  }
  if (agent === "Orchestrator" || event.type === "run.started" || taskId === "understand" || taskId === "orchestrator") {
    return "orchestrator";
  }
  return null;
}

export function derivePipelineStages(
  events: ActivityEvent[],
  isRunning: boolean
): PipelineStageState[] {
  const stageMap = new Map<
    PipelineStageId,
    {
      status: StageStatus;
      eventCount: number;
      lastLabel?: string;
      firstMs?: number;
      lastMs?: number;
    }
  >();

  for (const id of PIPELINE_STAGE_ORDER) {
    stageMap.set(id, { status: "idle", eventCount: 0 });
  }

  let runCompleted = false;
  let runFailed = false;

  for (const event of events) {
    if (event.type === "run.completed" || event.type === "plan.committed") {
      runCompleted = true;
    }
    if (event.type === "run.failed") {
      runFailed = true;
    }

    const stageId = resolveStageFromEvent(event);
    if (!stageId) continue;

    const entry = stageMap.get(stageId)!;
    entry.eventCount += 1;
    if (event.label) {
      entry.lastLabel = event.label;
    }

    const ts = Date.parse(event.timestamp);
    if (Number.isFinite(ts)) {
      entry.firstMs = entry.firstMs ?? ts;
      entry.lastMs = ts;
    }

    if (event.type === "task.failed" || event.type === "tool.failed" || event.type === "run.failed") {
      entry.status = "failed";
    } else if (
      event.type === "task.completed" ||
      event.type === "tool.completed" ||
      event.type === "text.done" ||
      event.type === "plan.committed"
    ) {
      if (entry.status !== "failed") {
        entry.status = "done";
      }
    } else if (entry.status === "idle") {
      entry.status = "running";
    }
  }

  // If the overall run completed, mark any still-running stages as done
  if (!isRunning && (runCompleted || runFailed)) {
    for (const id of PIPELINE_STAGE_ORDER) {
      const entry = stageMap.get(id)!;
      if (entry.status === "running") {
        entry.status = runFailed ? "failed" : "done";
      }
      // If budget/geo/planner ran implicitly during a completed run, reflect completion when later stages completed
      if (runCompleted && entry.status === "idle" && entry.eventCount > 0) {
        entry.status = "done";
      }
    }
  }

  return PIPELINE_STAGE_ORDER.map((id) => {
    const entry = stageMap.get(id)!;
    const durationMs =
      entry.firstMs !== undefined && entry.lastMs !== undefined && entry.lastMs >= entry.firstMs
        ? entry.lastMs - entry.firstMs
        : undefined;
    return {
      id,
      status: entry.status,
      eventCount: entry.eventCount,
      lastLabel: entry.lastLabel,
      durationMs,
    };
  });
}

export function buildDemoSimulationSteps(locale: Locale): Array<{
  delayMs: number;
  event: ActivityEvent;
}> {
  const runId = "demo-xray-run";
  const isDarija = locale === "darija";
  const baseTs = Date.now();
  const at = (offsetMs: number) => new Date(baseTs + offsetMs).toISOString();

  return [
    {
      delayMs: 0,
      event: {
        runId,
        sequence: 1,
        timestamp: at(0),
        type: "run.started",
        taskId: "understand",
        agent: "Orchestrator",
        label: isDarija
          ? "فهم الطلب: مراكش • 3 أصحاب • 250 درهم/واحد"
          : "Analyse : Marrakech • 3 amis • 250 DH/pers.",
      },
    },
    {
      delayMs: 700,
      event: {
        runId,
        sequence: 2,
        timestamp: at(700),
        type: "task.completed",
        taskId: "understand",
        agent: "Orchestrator",
        label: isDarija ? "تم تحديد الاستراتيجية" : "Stratégie définie",
      },
    },
    {
      delayMs: 900,
      event: {
        runId,
        sequence: 3,
        timestamp: at(900),
        type: "task.started",
        taskId: "discovery",
        agent: "Discovery",
        label: isDarija
          ? "البحث في الويب على قهاوي وأنشطة مفتوحة"
          : "Recherche web des lieux ouverts et tarifs réels",
      },
    },
    {
      delayMs: 1700,
      event: {
        runId,
        sequence: 4,
        timestamp: at(1700),
        type: "search.sources",
        taskId: "discovery",
        agent: "Discovery",
        label: isDarija ? "لقينا 3 مصادر موثوقة" : "3 sources vérifiées trouvées",
        payload: {
          id: "demo-search-1",
          label: "TinyFish Web Search",
          query: "best cafes sunset terraces Marrakech Gueliz",
          resultsCount: 3,
          sources: [
            {
              id: "s1",
              title: "Café Clock Marrakech — Menu & Horaires",
              domain: "cafeclock.com",
              url: "https://cafeclock.com",
            },
            {
              id: "s2",
              title: "Jardin Majorelle — Tarifs officiels",
              domain: "jardinmajorelle.com",
              url: "https://jardinmajorelle.com",
            },
            {
              id: "s3",
              title: "Nomad Marrakech — Rooftop Terrasse",
              domain: "nomadmarrakech.com",
              url: "https://nomadmarrakech.com",
            },
          ],
        },
      },
    },
    {
      delayMs: 2200,
      event: {
        runId,
        sequence: 5,
        timestamp: at(2200),
        type: "task.completed",
        taskId: "discovery",
        agent: "Discovery",
        label: isDarija ? "تم جمع البلايص والصور" : "Lieux et tarifs confirmés",
      },
    },
    {
      delayMs: 2500,
      event: {
        runId,
        sequence: 6,
        timestamp: at(2500),
        type: "task.started",
        taskId: "route",
        agent: "Geo",
        label: isDarija
          ? "حساب المسافة والأوقات على الخريطة"
          : "Calcul des coordonnées et temps de trajet",
      },
    },
    {
      delayMs: 3300,
      event: {
        runId,
        sequence: 7,
        timestamp: at(3300),
        type: "task.completed",
        taskId: "route",
        agent: "Geo",
        label: isDarija ? "المسار واجد: 2.4 كلم مشي" : "Trajet optimisé : 2.4 km à pied",
      },
    },
    {
      delayMs: 3500,
      event: {
        runId,
        sequence: 8,
        timestamp: at(3500),
        type: "task.started",
        taskId: "budget",
        agent: "Budget",
        label: isDarija
          ? "حساب الميزانية بالسنتيم (TypeScript)"
          : "Calcul déterministe du budget en centimes",
      },
    },
    {
      delayMs: 4100,
      event: {
        runId,
        sequence: 9,
        timestamp: at(4100),
        type: "task.completed",
        taskId: "budget",
        agent: "Budget",
        label: isDarija ? "المجموع: 215 درهم/واحد (داخل الميزانية)" : "Total : 215 DH/pers. (dans le budget)",
      },
    },
    {
      delayMs: 4300,
      event: {
        runId,
        sequence: 10,
        timestamp: at(4300),
        type: "task.started",
        taskId: "repair",
        agent: "Planner",
        label: isDarija
          ? "مراجعة الأوقات والتأكد من الجودة"
          : "Vérification des horaires et cohérence",
      },
    },
    {
      delayMs: 5000,
      event: {
        runId,
        sequence: 11,
        timestamp: at(5000),
        type: "task.completed",
        taskId: "repair",
        agent: "Planner",
        label: isDarija ? "البرنامج مصادق عليه" : "Itinéraire validé sans conflit",
      },
    },
    {
      delayMs: 5200,
      event: {
        runId,
        sequence: 12,
        timestamp: at(5200),
        type: "openui.delta",
        agent: "Planner",
        label: isDarija
          ? "عرض البطاقات والخريطة التفاعلية"
          : "Génération des cartes OpenUI interactives",
      },
    },
    {
      delayMs: 5800,
      event: {
        runId,
        sequence: 13,
        timestamp: at(5800),
        type: "run.completed",
        agent: "Orchestrator",
        label: isDarija ? "الخرجة واجدة!" : "Sortie prête !",
      },
    },
  ];
}
