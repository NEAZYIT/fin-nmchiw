"use client";

import { AlertCircle, Check, ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import type {
  ActivityEvent,
  ReplyLanguage,
  WebSearchStepPayload,
} from "@/entities/outing";
import {
  dictionaries,
  localeToReplyLanguage,
  type Locale,
} from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { InteractiveOrb } from "@/shared/ui/ai-presence";
import { AnimatedShinyText } from "@/shared/ui/animated-shiny-text";
import {
  BoardWebSearch,
  TrailBranchConnector,
  type WebSearchStepItem,
} from "./BoardWebSearch";

export interface BoardTaskListProps {
  events: ActivityEvent[];
  running: boolean;
  waiting: boolean;
  locale: Locale;
  replyLanguage?: ReplyLanguage;
  startedAt?: number;
}

const WORKING_LABELS: Record<ReplyLanguage, string> = {
  en: "Working",
  fr: "En cours",
  darija_arabic: "خدام",
  darija_latin: "Kheddam",
  ar: "جاري العمل",
};

function WorkingDotsIndicator() {
  return (
    <span
      aria-hidden="true"
      className="grid size-4 shrink-0 grid-cols-2 grid-rows-2 place-items-center gap-0.5 p-0.5"
    >
      {[0, 1, 2, 3].map((idx) => (
        <span
          key={idx}
          style={{ animationDelay: `${idx * 160}ms` }}
          className="animate-working-dot size-1 rounded-full bg-accent"
        />
      ))}
    </span>
  );
}

export function BoardTaskList({
  events,
  running,
  waiting,
  locale,
  replyLanguage,
  startedAt,
}: BoardTaskListProps) {
  const reducedMotion = useReducedMotion();
  const dict = dictionaries[locale];
  const effectiveLang = replyLanguage ?? localeToReplyLanguage(locale);
  const workingLabel = WORKING_LABELS[effectiveLang];

  const thinkingActive = running && waiting;
  const runKey = events[0]?.runId ?? "pending";
  const [expandedForKey, setExpandedForKey] = useState<string | null>(null);
  const expanded = !thinkingActive && expandedForKey === runKey;
  const visible = thinkingActive || expanded;

  const firstEventTimestamp = events[0]?.timestamp;
  const firstEventMs = useMemo(() => {
    if (!firstEventTimestamp) return null;
    const parsed = Date.parse(firstEventTimestamp);
    return Number.isFinite(parsed) ? parsed : null;
  }, [firstEventTimestamp]);

  const [timerState, setTimerState] = useState<{
    runKey: string;
    fallbackStartMs: number;
    nowMs: number;
  } | null>(null);

  useEffect(() => {
    if (!thinkingActive) return;

    const tick = () => {
      const now = Date.now();
      setTimerState((prev) => ({
        runKey,
        fallbackStartMs:
          prev && prev.runKey === runKey ? prev.fallbackStartMs : now,
        nowMs: now,
      }));
    };

    const initId = window.setTimeout(tick, 0);
    const intervalId = window.setInterval(tick, 100);
    return () => {
      window.clearTimeout(initId);
      window.clearInterval(intervalId);
    };
  }, [thinkingActive, runKey]);

  const originMs =
    typeof startedAt === "number" && Number.isFinite(startedAt)
      ? startedAt
      : firstEventMs ??
        (timerState?.runKey === runKey ? timerState.fallbackStartMs : null);
  const activeNowMs = timerState?.runKey === runKey ? timerState.nowMs : null;
  const elapsedSeconds =
    originMs !== null && activeNowMs !== null
      ? Math.max(0, (activeNowMs - originMs) / 1000).toFixed(1)
      : "0.0";

  const { failed, tasks, sources, toolStatus } = useMemo(() => {
    const taskMap = new Map<
      string,
      {
        name: string;
        status: "running" | "done" | "failed";
        tools: Map<string, ActivityEvent>;
      }
    >();
    const sourceMap = new Map<string, WebSearchStepPayload>();
    const statusMap = new Map<string, "running" | "done" | "failed">();
    let hasRunFailure = false;

    for (const event of events) {
      if (event.type === "run.failed") {
        hasRunFailure = true;
      }
      const { taskId, toolCallId, type } = event;
      if (!taskId) continue;
      if (type === "task.started") {
        taskMap.set(taskId, {
          name: event.label ?? taskId,
          status: "running",
          tools: taskMap.get(taskId)?.tools ?? new Map(),
        });
      }
      const task = taskMap.get(taskId);
      if (!task) continue;
      if (type === "task.completed") task.status = "done";
      if (type === "task.failed") task.status = "failed";
      if (toolCallId && type === "tool.started") {
        task.tools.set(toolCallId, event);
        statusMap.set(toolCallId, "running");
      }
      if (toolCallId && type === "tool.completed") {
        statusMap.set(toolCallId, "done");
      }
      if (toolCallId && type === "tool.failed") {
        statusMap.set(toolCallId, "failed");
      }
      if (toolCallId && type === "search.sources") {
        sourceMap.set(toolCallId, event.payload as WebSearchStepPayload);
      }
    }

    return {
      failed: hasRunFailure,
      tasks: [...taskMap.entries()],
      sources: sourceMap,
      toolStatus: statusMap,
    };
  }, [events]);

  const title = thinkingActive
    ? locale === "darija"
      ? "كنوجدو ليك الخرجة"
      : "Préparation de la réponse"
    : failed
      ? dict.preparingPage.thinkingFailedLabel
      : dict.preparingPage.thinkingDoneLabel;

  return (
    <section
      aria-label={title}
      className="rounded-2xl border border-border bg-surface/35 px-3 sm:px-4"
    >
      {thinkingActive ? (
        <div
          role="status"
          className="flex min-h-11 items-center gap-2.5 text-sm font-medium text-foreground"
        >
          <InteractiveOrb size={22} active={running} ariaLabel={title} />
          <span className="min-w-0 truncate">{title}</span>
        </div>
      ) : (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpandedForKey(expanded ? null : runKey)}
          className="flex min-h-11 w-full items-center gap-2 text-start text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {failed ? (
            <AlertCircle
              aria-hidden="true"
              className="size-4 shrink-0 text-red-500"
            />
          ) : (
            <Check
              aria-hidden="true"
              className="size-4 shrink-0 text-accent"
            />
          )}
          <span className="min-w-0 truncate">{title}</span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "ms-auto size-4 shrink-0 transition-transform duration-200",
              expanded && "rotate-180"
            )}
          />
        </button>
      )}

      <AnimatePresence initial={false}>
        {visible && (tasks.length > 0 || thinkingActive) && (
          <motion.div
            key="thinking-trail"
            initial={reducedMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <ol className="pb-2 text-sm">
              {tasks.map(([id, task], index) => {
                const active = running && task.status === "running";
                const isTaskFailed =
                  task.status === "failed" ||
                  (!running && failed && task.status === "running");
                const isLastRow = !thinkingActive && index === tasks.length - 1;

                const steps: WebSearchStepItem[] = [...task.tools].map(
                  ([toolId, item]) => {
                    const payload = sources.get(toolId);
                    const dedupedSources = [
                      ...new Map(
                        (payload?.sources ?? []).map((source) => [
                          source.url,
                          source,
                        ])
                      ).values(),
                    ];
                    const status = toolStatus.get(toolId) ?? "running";
                    const isFetch =
                      toolId.startsWith("fetch") && !sources.has(toolId);

                    return {
                      id: toolId,
                      label: item.label ?? payload?.label ?? "",
                      query: payload?.query ?? item.label,
                      resultsCount: payload?.resultsCount,
                      hasSourcesPayload: Boolean(payload),
                      sources: dedupedSources,
                      pending: running && status === "running",
                      failed:
                        status === "failed" ||
                        (!running && failed && status === "running"),
                      kind: isFetch ? "fetch" : "search",
                    };
                  }
                );

                return (
                  <motion.li
                    key={id}
                    initial={
                      reducedMotion
                        ? false
                        : { opacity: 0, filter: "blur(5px)", y: 4 }
                    }
                    animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                    transition={{ duration: 0.24 }}
                    className="relative ps-6 pb-0.5"
                  >
                    <TrailBranchConnector isLast={isLastRow} />

                    <details
                      open={active || steps.length > 0 || undefined}
                      className="group/task"
                    >
                      <summary className="flex min-h-7 cursor-pointer list-none items-center gap-2 rounded-lg text-start text-muted transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
                        {task.status === "done" ? (
                          <Check
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-accent"
                          />
                        ) : isTaskFailed ? (
                          <AlertCircle
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-red-500"
                          />
                        ) : active ? (
                          <span
                            aria-hidden="true"
                            className="relative flex size-3.5 shrink-0 items-center justify-center"
                          >
                            <span className="absolute size-3 rounded-full bg-accent/25 motion-safe:animate-ping" />
                            <span className="relative size-2 rounded-full bg-accent" />
                          </span>
                        ) : (
                          <span
                            aria-hidden="true"
                            className="mx-1 size-1.5 shrink-0 rounded-full bg-muted"
                          />
                        )}

                        {active ? (
                          <AnimatedShinyText
                            dir="auto"
                            className="min-w-0 flex-1 break-words font-medium"
                          >
                            {task.name}
                          </AnimatedShinyText>
                        ) : (
                          <span
                            dir="auto"
                            className={cn(
                              "min-w-0 flex-1 break-words",
                              isTaskFailed
                                ? "text-red-500"
                                : "text-foreground/85"
                            )}
                          >
                            {task.name}
                          </span>
                        )}

                        <ChevronDown
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-muted transition-transform duration-150 group-open/task:rotate-180"
                        />
                      </summary>

                      {steps.length > 0 ? (
                        <BoardWebSearch
                          locale={locale}
                          replyLanguage={replyLanguage}
                          steps={steps}
                        />
                      ) : (
                        <p className="pb-1 ps-5 text-xs text-muted">
                          {active
                            ? dict.preparingPage.statusRunning
                            : task.status === "done"
                              ? dict.preparingPage.statusDone
                              : dict.preparingPage.thinkingFailedLabel}
                        </p>
                      )}
                    </details>
                  </motion.li>
                );
              })}

              <AnimatePresence initial={false}>
                {thinkingActive && (
                  <motion.li
                    key="working-status"
                    initial={
                      reducedMotion
                        ? false
                        : { opacity: 0, filter: "blur(5px)", y: 4 }
                    }
                    animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                    exit={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, height: 0 }
                    }
                    transition={{ duration: 0.18 }}
                    className="relative overflow-hidden ps-6"
                  >
                    <TrailBranchConnector isLast />
                    <div
                      role="status"
                      aria-live="off"
                      className="flex min-h-7 items-center gap-2 text-xs text-muted"
                    >
                      <WorkingDotsIndicator />
                      <span className="font-medium text-foreground/85">
                        {workingLabel}
                      </span>
                      <span
                        dir="ltr"
                        className="font-mono text-[11px] tabular-nums text-muted"
                      >
                        {elapsedSeconds}s
                      </span>
                    </div>
                  </motion.li>
                )}
              </AnimatePresence>
            </ol>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
