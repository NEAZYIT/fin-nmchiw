"use client";

import { Check, ChevronDown, Compass, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { MockTaskItem } from "@/shared/api/fixtures/mock-outing";
import { cn } from "@/shared/lib/cn";

export interface BoardTaskListProps {
  title: string;
  tasks: Array<MockTaskItem & { detail?: string }>;
  activeIndex: number;
  labels: {
    done: string;
    running: string;
    pending: string;
  };
}

/**
 * BoardUI-pattern TaskList with progressive reveal, running shimmer,
 * expandable task details, and real backend activity summaries.
 */
export function BoardTaskList({
  title,
  tasks,
  activeIndex,
  labels,
}: BoardTaskListProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const progressPercent = Math.min(
    100,
    Math.round((activeIndex / Math.max(1, tasks.length)) * 100)
  );

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="rounded-[22px] border border-border bg-background/90 p-5 sm:p-6 shadow-xs backdrop-blur-md">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Compass className="h-5 w-5 text-accent" />
          <h2 className="text-[18px] font-bold tracking-tight text-foreground">
            {title}
          </h2>
        </div>
        <span className="text-xs font-semibold tabular-nums text-accent">
          {progressPercent}%
        </span>
      </div>

      {/* BoardUI Progress */}
      <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-border">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="h-full rounded-full bg-accent"
        />
      </div>

      {/* Vertical Task Trail */}
      <div className="relative space-y-2.5">
        <div
          aria-hidden="true"
          className="absolute left-[15px] top-4 bottom-4 w-px bg-border rtl:left-auto rtl:right-[15px]"
        />

        {tasks.map((task, idx) => {
          const isDone = idx < activeIndex;
          const isRunning = idx === activeIndex;
          const isExpanded = Boolean(expandedIds[task.id]);
          const statusLabel = isDone
            ? labels.done
            : isRunning
              ? labels.running
              : labels.pending;

          return (
            <motion.div
              key={task.id}
              initial={{ opacity: 0, filter: "blur(6px)", y: 6 }}
              animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.04 }}
              className={cn(
                "relative overflow-hidden rounded-2xl transition-colors duration-200",
                isRunning
                  ? "bg-selected/85 border border-accent/30"
                  : "border border-transparent hover:bg-surface/60"
              )}
            >
              {/* Subtle shimmer on running task */}
              {isRunning && (
                <motion.div
                  aria-hidden="true"
                  initial={{ x: "-100%" }}
                  animate={{ x: "100%" }}
                  transition={{
                    repeat: Infinity,
                    duration: 1.6,
                    ease: "linear",
                  }}
                  className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-accent/10 to-transparent"
                />
              )}

              <button
                type="button"
                onClick={() => toggleExpand(task.id)}
                aria-expanded={isExpanded}
                className="relative flex w-full items-start justify-between gap-3 px-3 py-3 text-left cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={cn(
                      "relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors",
                      isDone
                        ? "border-accent bg-accent text-white"
                        : isRunning
                          ? "border-accent bg-background text-accent"
                          : "border-border bg-background text-muted"
                    )}
                  >
                    {isDone ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    ) : isRunning ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-border-strong" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p
                      className={cn(
                        "text-[15px] font-semibold leading-snug",
                        isDone || isRunning ? "text-foreground" : "text-muted"
                      )}
                    >
                      {task.title}
                    </p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
                      {task.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                      isDone
                        ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                        : isRunning
                          ? "bg-accent/15 text-accent"
                          : "bg-surface text-muted"
                    )}
                  >
                    {statusLabel}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 text-muted transition-transform duration-150",
                      isExpanded && "rotate-180"
                    )}
                  />
                </div>
              </button>

              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-border/60 px-12 py-2.5 text-xs text-muted">
                      {task.detail ?? task.description}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
