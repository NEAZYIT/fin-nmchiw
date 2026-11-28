"use client";

import {
  ArrowDown,
  Brain,
  Calculator,
  Check,
  Cpu,
  Globe,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type ComponentType } from "react";
import type { PipelineStageState, StageStatus } from "@/features/ai-debug";
import { dictionaries, type Locale } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";

export type SchemaNodeId =
  | "user"
  | "orchestrator"
  | "discovery"
  | "geo"
  | "budget"
  | "images"
  | "planner"
  | "openui";

interface NodeSpec {
  id: SchemaNodeId;
  stageId?: PipelineStageState["id"];
  icon: ComponentType<{ className?: string }>;
  accentClass: string;
  titleFr: string;
  titleDarija: string;
  subtitleFr: string;
  subtitleDarija: string;
  explainFr: string;
  explainDarija: string;
  inputFr: string;
  inputDarija: string;
  tools: string[];
  outputFr: string;
  outputDarija: string;
}

const NODE_SPECS: Record<SchemaNodeId, NodeSpec> = {
  user: {
    id: "user",
    icon: User,
    accentClass: "bg-surface text-foreground border-border-strong",
    titleFr: "Demande Utilisateur",
    titleDarija: "طلب المستخدم",
    subtitleFr: "Préférences + Chat en direct",
    subtitleDarija: "التفضيلات + الدردشة المباشرة",
    explainFr:
      "Tout commence ici : vos choix d'onboarding (ville, budget, horaire, groupe) ou vos messages dans le chat sont regroupés en une requête claire.",
    explainDarija:
      "كلشي كيبدا من هنا: الاختيارات ديالك (المدينة، الميزانية، التوقيت، المجموعة) ولا الرسائل ديالك فالدردشة كيتجمعو فطلب واضح.",
    inputFr: "Ville, personnes, horaire, budget en MAD et envies.",
    inputDarija: "المدينة، عدد الأشخاص، التوقيت، الميزانية والاهتمامات.",
    tools: ["Onboarding", "LiveComposer", "Zustand"],
    outputFr: "Requête JSON envoyée en streaming vers /api/outing.",
    outputDarija: "طلب منظم كيتصيفط مباشرة لـ /api/outing.",
  },
  orchestrator: {
    id: "orchestrator",
    stageId: "orchestrator",
    icon: Brain,
    accentClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30",
    titleFr: "Orchestrateur Principal",
    titleDarija: "المايسترو الرئيسي",
    subtitleFr: "Gemini • Chef d'orchestre",
    subtitleDarija: "Gemini • منسق الوكلاء",
    explainFr:
      "Le cerveau central ! Il comprend votre intention, garde en mémoire vos préférences et orchestre tous les sous-agents spécialisés en parallèle.",
    explainDarija:
      "هذا هو العقل الرئيسي! كيفهم شنو بغيتي، كيعقل على التفضيلات ديالك، وكينسّق بين جميع الوكلاء الفرعيين.",
    inputFr: "Contexte complet, historique chat et plan actuel.",
    inputDarija: "السياق الكامل، تاريخ المحادثة والبرنامج الحالي.",
    tools: ["Gemini AI SDK", "Structured Output", "Tool Calling"],
    outputFr: "Planifie la stratégie : réponse directe ou appel des sous-agents.",
    outputDarija: "كيقرر واش يجاوب نيشان ولا يخدم الوكلاء الفرعيين.",
  },
  discovery: {
    id: "discovery",
    stageId: "discovery",
    icon: Globe,
    accentClass: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/30",
    titleFr: "Agent Découverte",
    titleDarija: "وكيل البحث",
    subtitleFr: "TinyFish Web Search",
    subtitleDarija: "البحث في الويب",
    explainFr:
      "Il explore le web en direct pour trouver de vrais cafés, restos et activités ouverts au Maroc, avec leurs vrais tarifs et horaires.",
    explainDarija:
      "كيقلب فالويب مباشرة باش يلقى قهاوي ومطاعم وأنشطة حقيقية ومفتوحة فالمغرب بالأثمنة والأوقات ديالها.",
    inputFr: "Ville marocaine, ambiance, créneau et budget.",
    inputDarija: "المدينة المغربية، الأجواء، التوقيت والميزانية.",
    tools: ["search_web", "fetch_page"],
    outputFr: "Lieux vérifiés, descriptions et liens sources.",
    outputDarija: "بلايص موثوقة، الأوصاف والمصادر ديالها.",
  },
  geo: {
    id: "geo",
    stageId: "geo",
    icon: MapPin,
    accentClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
    titleFr: "Agent Géo & Trajets",
    titleDarija: "وكيل الخرائط",
    subtitleFr: "Nominatim + OpenRouteService",
    subtitleDarija: "تحديد المواقع والمسار",
    explainFr:
      "Il place chaque lieu sur la carte du Maroc, choisit le meilleur mode (à pied ou en voiture) et calcule les vrais temps de trajet.",
    explainDarija:
      "كيحط كل بلاصة فالخريطة ديال المغرب، كيختار واش على الرجلين ولا بالطموبيل، وكيحسب الوقت الحقيقي ديال الطريق.",
    inputFr: "Adresses et quartiers des lieux sélectionnés.",
    inputDarija: "العناوين والأحياء ديال البلايص المختارة.",
    tools: ["geocodeMorocco", "getRouteMorocco"],
    outputFr: "Coordonnées GPS, tracé sur carte, distance & durée.",
    outputDarija: "الإحداثيات، مسار الخريطة، المسافة والمدة.",
  },
  budget: {
    id: "budget",
    stageId: "budget",
    icon: Calculator,
    accentClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",
    titleFr: "Moteur Budget",
    titleDarija: "محرك الميزانية",
    subtitleFr: "TypeScript Déterministe",
    subtitleDarija: "حساب دقيق بالكود",
    explainFr:
      "L'IA ne fait jamais de calcul mental : notre moteur TypeScript calcule chaque dépense au centime près pour tout le groupe.",
    explainDarija:
      "الذكاء الاصطناعي ما كيخمنش الحساب: الكود ديالنا كيحسب كل درهم وسنتيم بدقة للمجموعة كاملة.",
    inputFr: "Fourchettes de prix + transport + nombre de personnes.",
    inputDarija: "الأثمنة التقديرية + التنقل + عدد الأشخاص.",
    tools: ["calculateGroupBudgetCentimes", "madToCentimes"],
    outputFr: "Total exact par personne, total groupe et statut budget.",
    outputDarija: "المجموع بالضبط للفرد، للمجموعة وحالة الميزانية.",
  },
  images: {
    id: "images",
    stageId: "discovery",
    icon: ImageIcon,
    accentClass: "bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/30",
    titleFr: "Résolveur Photos",
    titleDarija: "باحث الصور",
    subtitleFr: "Place Image Server",
    subtitleDarija: "صور الأماكن",
    explainFr:
      "Il récupère automatiquement des photos réelles et leurs crédits pour illustrer chaque étape de votre sortie.",
    explainDarija:
      "كيجيب صور حقيقية مع المصدر ديالها باش يزيّن كل محطة فالبرنامج ديالك.",
    inputFr: "Nom du lieu, catégorie et ville.",
    inputDarija: "اسم المكان، الفئة والمدينة.",
    tools: ["resolvePlaceImage", "Wikimedia / Web"],
    outputFr: "URLs d'images vérifiées pour les cartes et carrousel.",
    outputDarija: "روابط صور حقيقية للبطاقات والمعرض.",
  },
  planner: {
    id: "planner",
    stageId: "planner",
    icon: ShieldCheck,
    accentClass: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/30",
    titleFr: "Vérification & Réparation",
    titleDarija: "المراقبة والتصحيح",
    subtitleFr: "Planner + Zod Validation",
    subtitleDarija: "مراقبة الجودة",
    explainFr:
      "Le contrôleur qualité : il vérifie les horaires d'ouverture, supprime les doublons et corrige tout conflit avant l'affichage.",
    explainDarija:
      "مراقب الجودة: كيتأكد من أوقات العمل، كيحيد التكرار وكيصلح أي تعارض قبل ما يبان البرنامج.",
    inputFr: "Itinéraire candidat + fuseau Africa/Casablanca.",
    inputDarija: "البرنامج المقترح + توقيت المغرب.",
    tools: ["PlanSchema (Zod)", "Time Slot Repair"],
    outputFr: "Programme 100% cohérent et validé.",
    outputDarija: "برنامج منسجم ومصادق عليه 100%.",
  },
  openui: {
    id: "openui",
    stageId: "openui",
    icon: LayoutGrid,
    accentClass: "bg-selected text-accent border-accent/35",
    titleFr: "Interface Interactive",
    titleDarija: "الواجهة التفاعلية",
    subtitleFr: "OpenUI + MapLibre + Zustand",
    subtitleDarija: "عرض مباشر + خريطة",
    explainFr:
      "Il transforme le résultat en cartes visuelles, résumé budget, trajet sur carte MapLibre et boutons de suivi en streaming.",
    explainDarija:
      "كيحول النتيجة لبطاقات زوينة، ملخص الميزانية، مسار فالخريطة وأزرار تفاعلية مباشرة.",
    inputFr: "Flux NDJSON : text.delta, openui.delta, plan.committed.",
    inputDarija: "بث مباشر: النصوص، البطاقات والخريطة.",
    tools: ["PlaceCard", "BudgetSummary", "MapLibre"],
    outputFr: "Votre sortie interactive prête à vivre !",
    outputDarija: "خرجتك التفاعلية واجدة قدامك!",
  },
};

function FlowConnector({
  active,
  done,
}: {
  active: boolean;
  done: boolean;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <div aria-hidden="true" className="relative flex h-8 items-center justify-center">
      <div
        className={cn(
          "h-full w-0.5 rounded-full transition-colors duration-300",
          done ? "bg-emerald-500/55" : active ? "bg-accent/65" : "bg-border"
        )}
      />
      {active && !reducedMotion && (
        <motion.span
          className="absolute size-2.5 rounded-full bg-accent shadow-[0_0_12px_var(--accent)]"
          initial={{ y: -12, opacity: 0 }}
          animate={{ y: 12, opacity: [0, 1, 0] }}
          transition={{ repeat: Infinity, duration: 0.85, ease: "easeInOut" }}
        />
      )}
      <ArrowDown
        className={cn(
          "absolute -bottom-1 size-3.5 transition-colors",
          done ? "text-emerald-500" : active ? "text-accent" : "text-border-strong"
        )}
      />
    </div>
  );
}

function NodeStatusBadge({
  status,
  locale,
}: {
  status: StageStatus;
  locale: Locale;
}) {
  const labels = dictionaries[locale].debugMode.status;
  const reducedMotion = useReducedMotion();

  if (status === "running") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-selected px-2 py-0.5 text-[10px] font-semibold text-accent">
        <span className="relative flex size-1.5">
          {!reducedMotion && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
          )}
          <span className="relative inline-flex size-1.5 rounded-full bg-accent" />
        </span>
        {labels.running}
      </span>
    );
  }
  if (status === "done") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
        <Check className="size-2.5" />
        {labels.done}
      </span>
    );
  }
  return null;
}

function HoverExplanationCard({
  spec,
  locale,
  placement = "top",
}: {
  spec: NodeSpec;
  locale: Locale;
  placement?: "top" | "bottom";
}) {
  const reducedMotion = useReducedMotion();
  const isDarija = locale === "darija";
  const hiw = dictionaries[locale].howItWorks;
  const Icon = spec.icon;

  return (
    <motion.div
      initial={
        reducedMotion
          ? { opacity: 1 }
          : { opacity: 0, y: placement === "top" ? 8 : -8, scale: 0.96 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, y: placement === "top" ? 6 : -6, scale: 0.97 }
      }
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
      className={cn(
        "pointer-events-none absolute left-1/2 z-40 w-[min(92vw,360px)] -translate-x-1/2 rounded-2xl border border-border-strong bg-background/95 p-4 text-start shadow-2xl backdrop-blur-md",
        placement === "top" ? "bottom-full mb-3" : "top-full mt-3"
      )}
    >
      <div className="flex items-center gap-2.5">
        <div
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-xl border",
            spec.accentClass
          )}
        >
          <Icon className="size-4" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-foreground">
            {isDarija ? spec.titleDarija : spec.titleFr}
          </p>
          <p className="truncate text-[11px] text-muted">
            {isDarija ? spec.subtitleDarija : spec.subtitleFr}
          </p>
        </div>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-foreground">
        {isDarija ? spec.explainDarija : spec.explainFr}
      </p>

      <div className="mt-3 space-y-1.5 border-t border-border/70 pt-2.5 text-[11px]">
        <div className="flex items-start gap-1.5">
          <span className="shrink-0 font-semibold text-muted">{hiw.inputLabel}:</span>
          <span className="text-foreground">
            {isDarija ? spec.inputDarija : spec.inputFr}
          </span>
        </div>
        <div className="flex items-start gap-1.5">
          <span className="shrink-0 font-semibold text-muted">{hiw.outputLabel}:</span>
          <span className="text-emerald-700 dark:text-emerald-300">
            {isDarija ? spec.outputDarija : spec.outputFr}
          </span>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1">
        {spec.tools.map((toolName) => (
          <span
            key={toolName}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground"
          >
            <Sparkles className="size-2.5 text-accent" />
            {toolName}
          </span>
        ))}
      </div>
    </motion.div>
  );
}

export function OrchestrationSchema({
  stages,
  locale,
  isRunning,
}: {
  stages: PipelineStageState[];
  locale: Locale;
  isRunning: boolean;
}) {
  const [hoveredNode, setHoveredNode] = useState<SchemaNodeId | null>(null);
  const reducedMotion = useReducedMotion();
  const isDarija = locale === "darija";
  const dict = dictionaries[locale].howItWorks;

  const stageStatus = (id?: PipelineStageState["id"]): StageStatus => {
    if (!id) return "idle";
    return stages.find((s) => s.id === id)?.status ?? "idle";
  };

  const stageDuration = (id?: PipelineStageState["id"]): number | undefined => {
    if (!id) return undefined;
    return stages.find((s) => s.id === id)?.durationMs;
  };

  const orchStatus = stageStatus("orchestrator");
  const discStatus = stageStatus("discovery");
  const geoStatus = stageStatus("geo");
  const budgetStatus = stageStatus("budget");
  const plannerStatus = stageStatus("planner");
  const openuiStatus = stageStatus("openui");

  const anySubAgentActive =
    discStatus === "running" ||
    geoStatus === "running" ||
    budgetStatus === "running";
  const anySubAgentDone =
    discStatus === "done" || geoStatus === "done" || budgetStatus === "done";

  const renderNodeCard = (
    nodeId: SchemaNodeId,
    options?: {
      featured?: boolean;
      badge?: string;
      popoverPlacement?: "top" | "bottom";
      delay?: number;
    }
  ) => {
    const spec = NODE_SPECS[nodeId];
    const Icon = spec.icon;
    const status =
      nodeId === "user"
        ? isRunning || orchStatus !== "idle"
          ? "done"
          : "idle"
        : stageStatus(spec.stageId);
    const duration = stageDuration(spec.stageId);
    const isHovered = hoveredNode === nodeId;
    const isActive = status === "running";
    const isDone = status === "done";

    return (
      <div
        key={nodeId}
        className={cn("relative", isHovered && "z-30")}
        onMouseEnter={() => setHoveredNode(nodeId)}
        onMouseLeave={() => setHoveredNode((prev) => (prev === nodeId ? null : prev))}
      >
        <AnimatePresence>
          {isHovered && (
            <HoverExplanationCard
              spec={spec}
              locale={locale}
              placement={options?.popoverPlacement ?? "top"}
            />
          )}
        </AnimatePresence>

        <motion.div
          tabIndex={0}
          role="group"
          aria-label={isDarija ? spec.titleDarija : spec.titleFr}
          onFocus={() => setHoveredNode(nodeId)}
          onBlur={() => setHoveredNode((prev) => (prev === nodeId ? null : prev))}
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: reducedMotion ? 0 : options?.delay ?? 0 }}
          whileHover={reducedMotion ? undefined : { y: -3, scale: 1.01 }}
          className={cn(
            "relative cursor-default rounded-2xl border p-4 text-start transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            options?.featured && "p-4 sm:p-5",
            isHovered
              ? "border-accent bg-selected/55 shadow-lg"
              : isActive
                ? "border-accent bg-selected/45 shadow-md"
                : isDone
                  ? "border-emerald-500/40 bg-background shadow-xs"
                  : "border-border bg-background hover:border-accent/60"
          )}
        >
          {isActive && !reducedMotion && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
              <motion.div
                className="h-full w-1/3 bg-gradient-to-r from-transparent via-accent/18 to-transparent"
                initial={{ x: "-100%" }}
                animate={{ x: "400%" }}
                transition={{ repeat: Infinity, duration: 1.4, ease: "linear" }}
              />
            </div>
          )}

          <div className="relative flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={cn(
                  "flex shrink-0 items-center justify-center rounded-xl border transition-transform duration-200",
                  options?.featured ? "size-11" : "size-10",
                  spec.accentClass,
                  isHovered && "scale-105"
                )}
              >
                <Icon className={options?.featured ? "size-5" : "size-4.5"} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-sm font-bold text-foreground">
                    {isDarija ? spec.titleDarija : spec.titleFr}
                  </span>
                  {options?.badge && (
                    <span className="rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-muted">
                      {options.badge}
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-muted">
                  {isDarija ? spec.subtitleDarija : spec.subtitleFr}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-1">
              <NodeStatusBadge status={status} locale={locale} />
              {duration !== undefined && duration > 0 && (
                <span className="font-mono text-[10px] text-muted">
                  {(duration / 1000).toFixed(1)}s
                </span>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-5xl rounded-3xl border border-border bg-surface/50 p-5 sm:p-8">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">
            {dict.schemaTitle}
          </h2>
          <p className="text-xs text-muted sm:text-sm">{dict.schemaHint}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted">
          <Lock className="size-3.5 text-emerald-500" />
          {dict.securityBadge}
        </span>
      </div>

      {/* Tier 1: User Request */}
      <div className="mx-auto max-w-md">
        {renderNodeCard("user", { popoverPlacement: "bottom", delay: 0.02 })}
      </div>

      <FlowConnector active={orchStatus === "running"} done={orchStatus === "done"} />

      {/* Tier 2: Master Orchestrator */}
      <div className="mx-auto max-w-xl">
        {renderNodeCard("orchestrator", {
          featured: true,
          badge: "Master Agent",
          popoverPlacement: "bottom",
          delay: 0.06,
        })}
      </div>

      {/* Fan-out Connector to Sub-Agents */}
      <div className="relative py-2">
        <div className="mx-auto hidden h-6 w-3/4 rounded-t-2xl border-x border-t border-border-strong/60 md:block" />
        <div className="flex items-center justify-center md:hidden">
          <FlowConnector active={anySubAgentActive} done={anySubAgentDone} />
        </div>
        <div className="mt-1 mb-3 flex justify-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1 text-xs font-semibold text-muted shadow-2xs">
            <Cpu className="size-3.5 text-accent" />
            {dict.parallelBadge}
          </span>
        </div>
      </div>

      {/* Tier 3: 4 Sub-Agents & Deterministic Engines */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {renderNodeCard("discovery", { badge: "Sub-Agent", delay: 0.1 })}
        {renderNodeCard("geo", { badge: "Sub-Agent", delay: 0.14 })}
        {renderNodeCard("budget", { badge: "100% Code", delay: 0.18 })}
        {renderNodeCard("images", { badge: "Sub-Agent", delay: 0.22 })}
      </div>

      {/* Convergence Connector */}
      <div className="relative py-1">
        <div className="mx-auto hidden h-6 w-3/4 rounded-b-2xl border-x border-b border-border-strong/60 md:block" />
        <FlowConnector active={plannerStatus === "running"} done={plannerStatus === "done"} />
      </div>

      {/* Tier 4: Quality & Repair Gate */}
      <div className="mx-auto max-w-xl">
        {renderNodeCard("planner", { badge: "Quality Gate", delay: 0.26 })}
      </div>

      <FlowConnector active={openuiStatus === "running"} done={openuiStatus === "done"} />

      {/* Tier 5: Streaming UI Output */}
      <div className="mx-auto max-w-xl">
        {renderNodeCard("openui", {
          featured: true,
          badge: "Streaming UI",
          delay: 0.3,
        })}
      </div>
    </div>
  );
}
