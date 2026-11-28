"use client";

import {
  AlertCircle,
  Brain,
  Calculator,
  Check,
  ChevronDown,
  Globe,
  LayoutGrid,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type ComponentType } from "react";
import { dictionaries, type Locale } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import type { PipelineStageId, PipelineStageState, StageStatus } from "../model/pipeline";

const STAGE_ICONS: Record<PipelineStageId, ComponentType<{ className?: string }>> = {
  orchestrator: Brain,
  discovery: Globe,
  geo: MapPin,
  budget: Calculator,
  planner: ShieldCheck,
  openui: LayoutGrid,
};

const STAGE_ACCENTS: Record<PipelineStageId, string> = {
  orchestrator: "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/25",
  discovery: "text-violet-600 dark:text-violet-400 bg-violet-500/10 border-violet-500/25",
  geo: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25",
  budget: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25",
  planner: "text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/25",
  openui: "text-accent bg-selected border-accent/30",
};

function StatusPill({
  status,
  locale,
}: {
  status: StageStatus;
  locale: Locale;
}) {
  const dict = dictionaries[locale].debugMode.status;
  const reducedMotion = useReducedMotion();

  if (status === "running") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-selected px-2.5 py-0.5 text-[11px] font-semibold text-accent">
        <span className="relative flex size-2">
          {!reducedMotion && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
          )}
          <span className="relative inline-flex size-2 rounded-full bg-accent" />
        </span>
        {dict.running}
      </span>
    );
  }

  if (status === "done") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
        <Check className="size-3" />
        {dict.done}
      </span>
    );
  }

  if (status === "failed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 dark:text-red-300">
        <AlertCircle className="size-3" />
        {dict.failed}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted">
      {dict.idle}
    </span>
  );
}

export function PipelineVisualizer({
  stages,
  locale,
}: {
  stages: PipelineStageState[];
  locale: Locale;
}) {
  const dict = dictionaries[locale].debugMode;
  const reducedMotion = useReducedMotion();
  const [expandedStage, setExpandedStage] = useState<PipelineStageId | null>("orchestrator");

  return (
    <div className="space-y-4">
      <p className="rounded-2xl border border-border bg-surface/80 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
        {dict.pipelineIntro}
      </p>

      <div className="relative space-y-2">
        {stages.map((stage, index) => {
          const Icon = STAGE_ICONS[stage.id];
          const copy = dict.stages[stage.id];
          const isLast = index === stages.length - 1;
          const isExpanded = expandedStage === stage.id || stage.status === "running";
          const isActive = stage.status === "running";
          const isDone = stage.status === "done";

          return (
            <div key={stage.id} className="relative">
              <motion.div
                layout={!reducedMotion}
                initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: reducedMotion ? 0 : index * 0.03 }}
                className={cn(
                  "relative overflow-hidden rounded-2xl border transition-colors",
                  isActive
                    ? "border-accent/60 bg-selected/45 shadow-sm"
                    : isDone
                      ? "border-emerald-500/30 bg-background"
                      : stage.status === "failed"
                        ? "border-red-500/40 bg-red-500/5"
                        : "border-border bg-background hover:border-border-strong"
                )}
              >
                {/* Subtle animated progress shimmer when running */}
                {isActive && !reducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-accent/15 to-transparent"
                    initial={{ x: "-100%" }}
                    animate={{ x: "400%" }}
                    transition={{
                      repeat: Infinity,
                      duration: 1.5,
                      ease: "linear",
                    }}
                  />
                )}

                <button
                  type="button"
                  onClick={() =>
                    setExpandedStage((prev) => (prev === stage.id ? null : stage.id))
                  }
                  aria-expanded={isExpanded}
                  className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={cn(
                        "relative flex size-9 shrink-0 items-center justify-center rounded-xl border transition-transform",
                        STAGE_ACCENTS[stage.id],
                        isActive && "scale-105"
                      )}
                    >
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {copy.name}
                        </span>
                      </div>
                      <p className="truncate text-xs text-muted">{copy.role}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {stage.durationMs !== undefined && stage.durationMs > 0 && (
                      <span className="hidden font-mono text-[11px] text-muted sm:inline">
                        {(stage.durationMs / 1000).toFixed(1)}s
                      </span>
                    )}
                    <StatusPill status={stage.status} locale={locale} />
                    <ChevronDown
                      className={cn(
                        "size-4 text-muted transition-transform duration-200",
                        isExpanded && "rotate-180"
                      )}
                    />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={reducedMotion ? false : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-border/60 px-3.5 pb-3 pt-2.5 text-xs leading-relaxed text-muted">
                        <p>{copy.desc}</p>
                        {stage.lastLabel && (
                          <div className="mt-2 flex items-center gap-2 rounded-xl bg-surface px-2.5 py-1.5 text-[11px] font-medium text-foreground">
                            <span className="size-1.5 shrink-0 rounded-full bg-accent" />
                            <span className="truncate">{stage.lastLabel}</span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* Animated data-flow connector to next stage */}
              {!isLast && (
                <div className="relative flex h-4 items-center justify-start ps-7">
                  <div
                    className={cn(
                      "h-full w-0.5 rounded-full transition-colors",
                      isDone
                        ? "bg-emerald-500/45"
                        : isActive
                          ? "bg-accent/50"
                          : "bg-border"
                    )}
                  />
                  {isActive && !reducedMotion && (
                    <motion.span
                      aria-hidden="true"
                      className="absolute start-[25px] size-2 rounded-full bg-accent shadow-[0_0_8px_var(--accent)]"
                      initial={{ y: -6, opacity: 0 }}
                      animate={{ y: 6, opacity: [0, 1, 0] }}
                      transition={{
                        repeat: Infinity,
                        duration: 0.9,
                        ease: "easeInOut",
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
