"use client";

import {
  Activity,
  Brain,
  Database,
  Play,
  RotateCcw,
  ScanEye,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ActivityEvent } from "@/entities/outing";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { useOutingStore } from "@/shared/store";
import {
  buildDemoSimulationSteps,
  derivePipelineStages,
} from "../model/pipeline";
import { FriendlyTimeline } from "./FriendlyTimeline";
import { MemoryInspector } from "./MemoryInspector";
import { PipelineVisualizer } from "./PipelineVisualizer";

type DebugTab = "pipeline" | "timeline" | "memory";

export function AIDebugDrawer() {
  const locale = useOutingStore((s) => s.locale);
  const debugMode = useOutingStore((s) => s.debugMode);
  const debugPanelOpen = useOutingStore((s) => s.debugPanelOpen);
  const liveDebugRun = useOutingStore((s) => s.liveDebugRun);
  const messages = useOutingStore((s) => s.messages);
  const setDebugPanelOpen = useOutingStore((s) => s.setDebugPanelOpen);
  const setDebugMode = useOutingStore((s) => s.setDebugMode);
  const reducedMotion = useReducedMotion();

  const dict = dictionaries[locale];
  const debugDict = dict.debugMode;
  const isRtl = dict.dir === "rtl";
  const isOpen = debugMode && debugPanelOpen;

  const [activeTab, setActiveTab] = useState<DebugTab>("pipeline");
  const [demoEvents, setDemoEvents] = useState<ActivityEvent[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearSimulationTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearSimulationTimers();
  }, []);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDebugPanelOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, setDebugPanelOpen]);

  const startDemoSimulation = () => {
    clearSimulationTimers();
    setDemoEvents([]);
    setIsSimulating(true);
    setActiveTab("pipeline");

    const steps = buildDemoSimulationSteps(locale);
    steps.forEach((step, idx) => {
      const timerId = window.setTimeout(() => {
        setDemoEvents((prev) => [...prev, step.event]);
        if (idx === steps.length - 1) {
          setIsSimulating(false);
        }
      }, step.delayMs);
      timersRef.current.push(timerId);
    });
  };

  const resetDemo = () => {
    clearSimulationTimers();
    setIsSimulating(false);
    setDemoEvents([]);
  };

  // Priority: 1) Live active/recent run, 2) Demo simulation, 3) Latest assistant message activity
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

  const badgeLabel = usingLive
    ? liveDebugRun.active
      ? debugDict.liveBadge
      : debugDict.status.done
    : usingDemo
      ? debugDict.demoBadge
      : activeEvents.length > 0
        ? debugDict.status.done
        : debugDict.idleBadge;

  const tabs: Array<{
    id: DebugTab;
    label: string;
    icon: typeof Brain;
  }> = [
    { id: "pipeline", label: debugDict.tabs.pipeline, icon: Brain },
    { id: "timeline", label: debugDict.tabs.timeline, icon: Activity },
    { id: "memory", label: debugDict.tabs.memory, icon: Database },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          dir={dict.dir}
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={debugDict.title}
        >
          {/* Backdrop */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setDebugPanelOpen(false)}
            className="fixed inset-0 bg-black/35 backdrop-blur-[2px]"
          />

          {/* Slide-over X-Ray Panel */}
          <motion.aside
            initial={
              reducedMotion
                ? false
                : { x: isRtl ? "-100%" : "100%", opacity: 0.9 }
            }
            animate={{ x: 0, opacity: 1 }}
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { x: isRtl ? "-100%" : "100%", opacity: 0.9 }
            }
            transition={{
              type: "spring",
              stiffness: 340,
              damping: 34,
            }}
            className={cn(
              "relative z-10 flex h-full w-full max-w-md flex-col border-border bg-background shadow-2xl",
              isRtl ? "me-auto border-e" : "ms-auto border-s"
            )}
          >
            {/* Header */}
            <div className="border-b border-border bg-surface/60 px-4 pb-3.5 pt-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-selected text-accent">
                    <ScanEye className="size-4.5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-foreground">
                        {debugDict.title}
                      </h2>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                          isRunning
                            ? "bg-selected text-accent"
                            : "bg-background text-muted border border-border"
                        )}
                      >
                        {isRunning && (
                          <span className="size-1.5 animate-pulse rounded-full bg-accent" />
                        )}
                        {badgeLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-snug text-muted">
                      {debugDict.subtitle}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDebugPanelOpen(false);
                    setDebugMode(false);
                  }}
                  aria-label={dict.common.cancel}
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Action bar: Demo Simulator */}
              {!liveDebugRun.active && (
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={startDemoSimulation}
                    disabled={isSimulating}
                    className={cn(
                      "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      isSimulating
                        ? "bg-selected text-accent opacity-80"
                        : "bg-accent text-white hover:opacity-90"
                    )}
                  >
                    <Play className="size-3.5 fill-current" />
                    {isSimulating
                      ? debugDict.simulatingBtn
                      : debugDict.simulateBtn}
                  </button>
                  {demoEvents.length > 0 && (
                    <button
                      type="button"
                      onClick={resetDemo}
                      title={debugDict.resetDemoBtn}
                      aria-label={debugDict.resetDemoBtn}
                      className="inline-flex items-center justify-center rounded-xl border border-border bg-background p-2 text-muted transition-colors hover:text-foreground"
                    >
                      <RotateCcw className="size-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Segmented Tabs */}
              <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-border bg-background p-1">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "relative flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors",
                        active
                          ? "bg-selected text-accent"
                          : "text-muted hover:text-foreground"
                      )}
                    >
                      <Icon className="size-3.5 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Body */}
            <div className="scrollbar-modern flex-1 overflow-y-auto px-4 py-4">
              {activeTab === "pipeline" && (
                <PipelineVisualizer stages={stages} locale={locale} />
              )}
              {activeTab === "timeline" && (
                <FriendlyTimeline events={activeEvents} locale={locale} />
              )}
              {activeTab === "memory" && <MemoryInspector locale={locale} />}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
