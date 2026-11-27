"use client";

import { ArrowUpRight, Check, ChevronDown, MessageCircle, Search } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import type { ActivityEvent, WebSearchStepPayload } from "@/entities/outing";
import type { Locale } from "@/shared/i18n";
import { BoardWebSearch } from "./BoardWebSearch";

export function BoardTaskList({ events, running, waiting, locale }: {
  events: ActivityEvent[];
  running: boolean;
  waiting: boolean;
  locale: Locale;
}) {
  const [expanded, setExpanded] = useState(false);
  const reducedMotion = useReducedMotion();
  const rtl = locale === "darija";
  const failed = events.some((event) => event.type === "run.failed");
  const tasks = new Map<string, { name: string; status: "running" | "done" | "failed"; tools: Map<string, ActivityEvent> }>();
  const sources = new Map<string, WebSearchStepPayload>();
  for (const event of events) {
    const { taskId, toolCallId, type } = event;
    if (!taskId) continue;
    if (type === "task.started") tasks.set(taskId, { name: event.label ?? taskId, status: "running", tools: tasks.get(taskId)?.tools ?? new Map() });
    const task = tasks.get(taskId);
    if (!task) continue;
    if (type === "task.completed") task.status = "done";
    if (type === "task.failed") task.status = "failed";
    if (toolCallId && type === "tool.started") task.tools.set(toolCallId, event);
    if (toolCallId && type === "search.sources") sources.set(toolCallId, event.payload as WebSearchStepPayload);
  }
  const visible = running || expanded;
  const title = running ? (rtl ? "كنوجدو ليك الخرجة" : "Préparation de la réponse")
    : failed ? (rtl ? "توقف التخطيط" : "Réflexion interrompue")
    : (rtl ? "سالينا التفكير" : "Réflexion terminée");

  return (
    <section aria-label={title} className="rounded-2xl border border-border bg-surface/35 px-3 sm:px-4">
      {running ? <p role="status" className="flex min-h-11 items-center gap-2 text-sm font-medium text-muted">
        <Search aria-hidden="true" className="size-4" />{title}
      </p> : <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
        className="flex min-h-11 w-full items-center gap-2 text-start text-sm text-muted hover:text-foreground">
        {failed ? <MessageCircle aria-hidden="true" className="size-4" /> : <Check aria-hidden="true" className="size-4 text-accent" />}
        {title}<ChevronDown aria-hidden="true" className={`ms-auto size-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>}
      {visible && tasks.size > 0 && <ol className="ms-2 border-s border-border pb-2 ps-3 text-sm sm:ps-4">
        {[...tasks].map(([id, task]) => {
          const active = running && task.status === "running";
          return <motion.li key={id} initial={reducedMotion ? false : { opacity: 0, filter: "blur(5px)", y: 4 }}
            animate={{ opacity: 1, filter: "blur(0px)", y: 0 }} transition={{ duration: 0.24 }} className="relative py-0.5">
            <span aria-hidden="true" className="absolute -start-3 top-[1.125rem] w-2 border-t border-border sm:-start-4 sm:w-3" />
            <details open={active || undefined} className="group/task">
              <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2 rounded-lg text-start text-muted hover:text-foreground [&::-webkit-details-marker]:hidden">
                {task.status === "done" ? <Check aria-hidden="true" className="size-3.5 shrink-0 text-accent" />
                  : <span aria-hidden="true" className={`mx-1 size-1.5 shrink-0 rounded-full bg-muted ${active ? "bg-accent motion-safe:animate-pulse" : ""}`} />}
                <span className={`min-w-0 flex-1 break-words ${active ? "live-shimmer font-medium text-foreground" : ""}`}>{task.name}</span>
                <ChevronDown aria-hidden="true" className="size-3.5 shrink-0 group-open/task:rotate-180" />
              </summary>
              {task.tools.size > 0 ? <BoardWebSearch locale={locale} steps={[...task.tools].map(([toolId, item]) => ({
                id: toolId, label: item.label ?? "", sources: [...new Map((sources.get(toolId)?.sources ?? []).map((source) => [source.url, source])).values()],
                pending: running && !events.some((event) => event.toolCallId === toolId && /tool\.(completed|failed)/.test(event.type)),
              }))} /> : <p className="pb-1 ps-6 text-xs text-muted">
                {active ? (rtl ? "خدامين عليها" : "En cours") : task.status === "done" ? (rtl ? "تسالات" : "Terminé") : (rtl ? "توقفات" : "Interrompu")}
              </p>}
            </details>
          </motion.li>;
        })}
      </ol>}
      {waiting && running && <div className="group/dots relative mb-2 inline-flex h-7 w-12 items-center justify-center overflow-hidden rounded-full bg-selected text-accent" aria-hidden="true">
        <span className="live-shimmer flex items-center gap-1 group-hover/dots:opacity-0">
          {[0, 1, 2].map((index) => <span key={index} style={{ animationDelay: `${index * 130}ms` }}
            className="size-1 rounded-full bg-current motion-safe:animate-pulse" />)}
        </span>
        <ArrowUpRight className="absolute size-4 opacity-0 transition-opacity group-hover/dots:opacity-100 rtl:rotate-[-90deg]" />
      </div>}
    </section>
  );
}
