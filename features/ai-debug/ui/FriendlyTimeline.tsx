"use client";

import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Globe,
  Play,
  Sparkles,
  Wrench,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import type { ActivityEvent, WebSearchStepPayload } from "@/entities/outing";
import { dictionaries, type Locale } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";

function getEventPresentation(event: ActivityEvent, locale: Locale) {
  const isDarija = locale === "darija";
  switch (event.type) {
    case "run.started":
      return {
        icon: Play,
        badge: isDarija ? "البداية" : "Démarrage",
        tone: "text-accent bg-selected border-accent/25",
      };
    case "task.started":
      return {
        icon: Sparkles,
        badge: event.agent ?? (isDarija ? "مهمة" : "Étape"),
        tone: "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/25",
      };
    case "task.completed":
    case "run.completed":
    case "plan.committed":
      return {
        icon: CheckCircle2,
        badge: event.agent ?? (isDarija ? "تأكد" : "Terminé"),
        tone: "text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/25",
      };
    case "task.failed":
    case "tool.failed":
    case "run.failed":
      return {
        icon: AlertCircle,
        badge: isDarija ? "خطأ" : "Erreur",
        tone: "text-red-700 dark:text-red-300 bg-red-500/10 border-red-500/25",
      };
    case "search.sources":
      return {
        icon: Globe,
        badge: "Web",
        tone: "text-violet-700 dark:text-violet-300 bg-violet-500/10 border-violet-500/25",
      };
    case "tool.started":
    case "tool.completed":
      return {
        icon: Wrench,
        badge: event.agent ?? (isDarija ? "أداة" : "Outil"),
        tone: "text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/25",
      };
    default:
      return {
        icon: Sparkles,
        badge: event.agent ?? event.type,
        tone: "text-muted bg-surface border-border",
      };
  }
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function FriendlyTimeline({
  events,
  locale,
}: {
  events: ActivityEvent[];
  locale: Locale;
}) {
  const dict = dictionaries[locale].debugMode;
  const reducedMotion = useReducedMotion();
  const [showRawIndex, setShowRawIndex] = useState<number | null>(null);

  const meaningfulEvents = events.filter(
    (e) => e.type !== "text.delta" && e.type !== "conversation.updated"
  );

  if (meaningfulEvents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface/50 px-6 py-10 text-center">
        <Sparkles className="mb-2.5 size-6 text-muted" />
        <p className="text-sm font-medium text-foreground">{dict.timelineEmpty}</p>
        <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
          {dict.timelineEmptyHint}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {meaningfulEvents.map((event, idx) => {
        const { icon: Icon, badge, tone } = getEventPresentation(event, locale);
        const searchPayload =
          event.type === "search.sources"
            ? (event.payload as WebSearchStepPayload | undefined)
            : undefined;
        const isRawOpen = showRawIndex === idx;

        return (
          <motion.div
            key={`${event.runId}-${event.sequence}-${idx}`}
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            className="rounded-2xl border border-border bg-background p-3"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex min-w-0 items-start gap-2.5">
                <div
                  className={cn(
                    "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border",
                    tone
                  )}
                >
                  <Icon className="size-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold",
                        tone
                      )}
                    >
                      {badge}
                    </span>
                    <span className="font-mono text-[10px] text-muted">
                      {event.type}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium leading-snug text-foreground">
                    {event.label ?? event.taskId ?? event.type}
                  </p>
                </div>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-muted">
                {formatTime(event.timestamp)}
              </span>
            </div>

            {searchPayload?.sources && searchPayload.sources.length > 0 && (
              <div className="mt-2.5 space-y-1 rounded-xl bg-surface p-2">
                <p className="text-[10px] font-semibold text-muted">
                  {dict.sourcesFound(searchPayload.sources.length)}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {searchPayload.sources.slice(0, 4).map((src) => (
                    <a
                      key={src.id}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-full items-center gap-1 rounded-lg border border-border bg-background px-2 py-0.5 text-[11px] text-foreground transition-colors hover:border-accent hover:text-accent"
                    >
                      <Globe className="size-3 shrink-0 text-muted" />
                      <span className="truncate">{src.domain}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowRawIndex(isRawOpen ? null : idx)}
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-muted hover:text-foreground"
            >
              <ChevronDown
                className={cn(
                  "size-3 transition-transform",
                  isRawOpen && "rotate-180"
                )}
              />
              {dict.rawJsonToggle}
            </button>

            {isRawOpen && (
              <pre className="mt-1.5 max-h-40 overflow-auto rounded-xl bg-surface p-2.5 font-mono text-[10px] leading-relaxed text-foreground">
                {JSON.stringify(event, null, 2)}
              </pre>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
