"use client";

import { ArrowLeft, Play, RotateCcw, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ActivityEvent } from "@/entities/outing";
import {
  buildDemoSimulationSteps,
  derivePipelineStages,
} from "@/features/ai-debug";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import {
  readDebugRunSnapshot,
  subscribeToDebugRunSync,
} from "@/shared/lib/debug-broadcast";
import { useOutingStore } from "@/shared/store";
import { Header } from "@/widgets/header";
import { OrchestrationSchema } from "./OrchestrationSchema";

const emptySubscribe = () => () => {};

export function HowItWorksView() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const locale = useOutingStore((s) => s.locale);
  const liveDebugRun = useOutingStore((s) => s.liveDebugRun);
  const syncLiveDebugRun = useOutingStore((s) => s.syncLiveDebugRun);
  const messages = useOutingStore((s) => s.messages);

  const dict = dictionaries[locale];
  const hiw = dict.howItWorks;
  const debugDict = dict.debugMode;

  const [demoEvents, setDemoEvents] = useState<ActivityEvent[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    const snapshot = readDebugRunSnapshot();
    if (snapshot) {
      syncLiveDebugRun(snapshot);
    }
    const unsubscribe = subscribeToDebugRunSync((run) => {
      syncLiveDebugRun(run);
    });
    return () => {
      unsubscribe();
      clearTimers();
    };
  }, [syncLiveDebugRun]);

  const startDemo = () => {
    clearTimers();
    setDemoEvents([]);
    setIsSimulating(true);
    const steps = buildDemoSimulationSteps(locale);
    steps.forEach((step, idx) => {
      const id = window.setTimeout(() => {
        setDemoEvents((prev) => [...prev, step.event]);
        if (idx === steps.length - 1) {
          setIsSimulating(false);
        }
      }, step.delayMs);
      timersRef.current.push(id);
    });
  };

  const resetDemo = () => {
    clearTimers();
    setIsSimulating(false);
    setDemoEvents([]);
  };

  const latestMessageActivity = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const activity = messages[i]?.activity;
      if (activity && activity.length > 0) return activity;
    }
    return [];
  }, [messages]);

  const usingLive = liveDebugRun.events.length > 0 || liveDebugRun.active;
  const usingDemo = !usingLive && demoEvents.length > 0;
  const activeEvents = usingLive
    ? liveDebugRun.events
    : usingDemo
      ? demoEvents
      : latestMessageActivity;
  const isRunning = usingLive ? liveDebugRun.active : isSimulating;

  const stages = useMemo(
    () => derivePipelineStages(activeEvents, isRunning),
    [activeEvents, isRunning]
  );

  const latestLiveLabel = useMemo(() => {
    for (let i = activeEvents.length - 1; i >= 0; i--) {
      if (activeEvents[i]?.label) return activeEvents[i].label;
    }
    return null;
  }, [activeEvents]);

  if (!mounted) {
    return (
      <div dir={dict.dir} className="flex min-h-dvh flex-col bg-background text-foreground">
        <Header />
        <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 pb-16 pt-2 sm:px-8">
          <div className="h-40 animate-pulse rounded-3xl bg-surface" />
          <div className="h-[520px] animate-pulse rounded-3xl bg-surface" />
        </main>
      </div>
    );
  }

  return (
    <div dir={dict.dir} className="flex min-h-dvh flex-col bg-background text-foreground">
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 pb-16 pt-2 sm:px-8">
        {/* Hero */}
        <section className="rounded-3xl border border-border bg-surface/60 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              prefetch={true}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <ArrowLeft className={cn("size-3.5", dict.dir === "rtl" && "rotate-180")} />
              {hiw.backToApp}
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-selected px-3 py-1 text-xs font-semibold text-accent">
              <Sparkles className="size-3.5" />
              {hiw.badge}
            </span>
          </div>

          <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
                {hiw.titlePrefix}{" "}
                <span className="text-accent">{hiw.titleHighlight}</span>
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-muted sm:text-base">
                {hiw.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {usingLive && (
                <div
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold",
                    liveDebugRun.active
                      ? "border-accent/40 bg-selected text-accent"
                      : "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  )}
                >
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      liveDebugRun.active ? "animate-pulse bg-accent" : "bg-emerald-500"
                    )}
                  />
                  <span>
                    {liveDebugRun.active ? debugDict.liveBadge : debugDict.status.done}
                    {latestLiveLabel ? ` · ${latestLiveLabel}` : ""}
                  </span>
                </div>
              )}

              {!liveDebugRun.active && (
                <button
                  type="button"
                  onClick={startDemo}
                  disabled={isSimulating}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm",
                    isSimulating
                      ? "bg-selected text-accent opacity-85"
                      : "bg-accent text-white shadow-sm hover:opacity-90"
                  )}
                >
                  <Play className="size-4 fill-current" />
                  {isSimulating ? debugDict.simulatingBtn : debugDict.simulateBtn}
                </button>
              )}

              {demoEvents.length > 0 && (
                <button
                  type="button"
                  onClick={resetDemo}
                  aria-label={debugDict.resetDemoBtn}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2.5 text-xs font-semibold text-muted transition-colors hover:text-foreground"
                >
                  <RotateCcw className="size-3.5" />
                  {debugDict.resetDemoBtn}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Centered Interactive Orchestration & Sub-Agents Schema */}
        <section>
          <OrchestrationSchema
            stages={stages}
            locale={locale}
            isRunning={isRunning}
          />
        </section>
      </main>
    </div>
  );
}
