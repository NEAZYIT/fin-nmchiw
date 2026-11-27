"use client";

import { AlertCircle, RotateCcw } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  PlanCommittedPayload,
  Preferences,
  WebSearchStepPayload,
} from "@/entities/outing";
import {
  BoardTaskList,
  BoardWebSearch,
  type WebSearchResultItem,
} from "@/features/ai-activity";
import {
  buildMockPlan,
  getMockPrepTasks,
  type MockSearchStep,
} from "@/shared/api/fixtures/mock-outing";
import { streamOutingRun } from "@/shared/api/outing-stream";
import { dictionaries } from "@/shared/i18n";
import { centimesToMad } from "@/shared/lib/money";
import { resolveDayPresetDate } from "@/shared/lib/time";
import { useOutingStore } from "@/shared/store";
import { Button } from "@/shared/ui";
import { AIPresenceIndicator } from "@/shared/ui/ai-presence";
import { OpenUIHeading } from "@/shared/ui/openui";
import { Header } from "@/widgets/header";

export function PreparingView() {
  const router = useRouter();
  const locale = useOutingStore((s) => s.locale);
  const draft = useOutingStore((s) => s.draft);
  const setPlan = useOutingStore((s) => s.setPlan);
  const addMessage = useOutingStore((s) => s.addMessage);

  const dict = dictionaries[locale];
  const cityName = draft.city?.name ?? "Tanger";
  const tasks = useMemo(() => getMockPrepTasks(locale, cityName), [locale, cityName]);

  const [activeTaskIndex, setActiveTaskIndex] = useState(0);
  const [searchSteps, setSearchSteps] = useState<MockSearchStep[]>([]);
  const [results, setResults] = useState<WebSearchResultItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(true);
  const abortRef = useRef<AbortController | null>(null);

  const buildPreferences = useCallback((): Preferences => {
    return {
      city: draft.city ?? { id: "tanger", name: "Tanger", countryCode: "MA" },
      group: draft.group,
      people: draft.people,
      date: draft.date || resolveDayPresetDate("today"),
      startTime: draft.startTime || "15:00",
      timeZone: "Africa/Casablanca",
      durationMinutes: draft.durationMinutes || 240,
      budgetPerPersonCentimes: draft.budgetPerPersonCentimes || 20000,
      currency: "MAD",
      interests:
        draft.interests.length > 0 ? draft.interests : ["restaurants", "walks"],
    };
  }, [draft]);

  const startLiveRun = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErrorMsg(null);
    setIsRunning(true);
    setActiveTaskIndex(0);
    setSearchSteps([]);
    setResults([]);

    let capturedOpenUI: string | undefined;

    try {
      await streamOutingRun({
        mode: "generate",
        preferences: buildPreferences(),
        locale,
        signal: controller.signal,
        onEvent: (event) => {
          if (event.type === "openui.delta" && event.payload) {
            const p = event.payload as { openui?: string };
            if (p.openui) capturedOpenUI = p.openui;
          }

          if (event.type === "task.started" && event.taskId) {
            const idx = tasks.findIndex((t) => t.id === event.taskId);
            if (idx !== -1) setActiveTaskIndex(idx);
          }

          if (event.type === "task.completed" && event.taskId) {
            const idx = tasks.findIndex((t) => t.id === event.taskId);
            if (idx !== -1) setActiveTaskIndex(idx + 1);
          }

          if (event.type === "search.sources" && event.payload) {
            const step = event.payload as WebSearchStepPayload;
            setSearchSteps((prev) => [
              ...prev,
              {
                id: step.id,
                label: step.label,
                query: step.query ?? step.label,
                brand: step.brand ?? "web",
                meta: step.meta ?? "",
              },
            ]);
            if (step.sources?.length) {
              setResults((prev) => {
                const existing = new Set(prev.map((r) => r.url));
                const next = step.sources!
                  .filter((s) => !existing.has(s.url))
                  .map((s) => ({
                    id: s.id,
                    title: s.title,
                    domain: s.domain,
                    snippet: s.snippet ?? "",
                    url: s.url,
                  }));
                return [...prev, ...next];
              });
            }
          }

          if (event.type === "plan.committed" && event.payload) {
            const committed = event.payload as PlanCommittedPayload;
            setPlan(committed.plan);
            addMessage({
              id: `a-init-${Date.now()}`,
              role: "assistant",
              content: committed.summary,
              openui: capturedOpenUI,
              isStreaming: false,
              createdAt: new Date().toISOString(),
            });
            setActiveTaskIndex(tasks.length);
            setIsRunning(false);
            window.setTimeout(() => {
              router.push("/plan");
            }, 350);
          }

          if (event.type === "run.failed") {
            setErrorMsg(
              event.label ?? "Impossible de préparer la sortie pour le moment."
            );
            setIsRunning(false);
          }
        },
      });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Erreur réseau pendant la préparation."
      );
      setIsRunning(false);
    }
  }, [addMessage, buildPreferences, locale, router, setPlan, tasks]);

  useEffect(() => {
    router.prefetch("/plan");
    const startId = window.setTimeout(() => {
      void startLiveRun();
    }, 0);
    return () => {
      window.clearTimeout(startId);
      abortRef.current?.abort();
    };
  }, [router, startLiveRun]);

  const handleUseFixtureFallback = () => {
    const fallbackPlan = buildMockPlan(draft, locale);
    setPlan(fallbackPlan);
    router.push("/plan");
  };

  const durationHours = Math.round((draft.durationMinutes || 240) / 60);
  const budgetMad = centimesToMad(draft.budgetPerPersonCentimes || 20000);
  const activeTask =
    tasks[Math.min(activeTaskIndex, Math.max(0, tasks.length - 1))];
  const activeStage = isRunning ? (activeTask?.id ?? "analyze") : "ready";
  const activeStageLabel = isRunning
    ? (activeTask?.title ?? dict.preparingPage.thinkingLabel)
    : dict.preparingPage.statusDone;
  const activeStageSublabel = isRunning
    ? (activeTask?.description ?? dict.preparingPage.thinkingLabel)
    : dict.preparingPage.subtitle;

  return (
    <div dir={dict.dir} className="flex min-h-dvh flex-col bg-background text-foreground">
      <Header />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-5 pb-12 pt-4 sm:px-10 lg:px-14">
        <div className="mb-8 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-4">
            <AIPresenceIndicator
              stage={activeStage}
              label={activeStageLabel}
              sublabel={activeStageSublabel}
              isActive={isRunning}
              size={48}
            />

            <OpenUIHeading
              prefix={dict.preparingPage.titlePrefix}
              highlight={dict.preparingPage.titleHighlight}
              subtitle={dict.preparingPage.subtitle}
            />

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-selected px-3.5 py-1.5 text-xs font-semibold text-accent">
                {cityName}
              </span>
              <span className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground">
                {dict.participantsStep.groups[draft.group]}
              </span>
              <span className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground">
                {draft.people} pers.
              </span>
              <span className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground">
                {durationHours}h
              </span>
              <span className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground">
                {budgetMad} DH / pers.
              </span>
            </div>
          </div>

          <div className="hidden w-full max-w-[300px] lg:block select-none">
            <Image
              src="/images/image-page2.png"
              alt={cityName}
              width={600}
              height={440}
              className="h-auto w-full object-contain drop-shadow-[0_14px_30px_rgba(0,0,0,0.07)]"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-foreground">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-500" />
              <span>{errorMsg}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => void startLiveRun()}
                className="rounded-full"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{dict.common.retry}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleUseFixtureFallback}
                className="rounded-full"
              >
                <span>Mode démonstration</span>
              </Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <BoardTaskList
              title={dict.preparingPage.taskListTitle}
              tasks={tasks}
              activeIndex={activeTaskIndex}
              labels={{
                done: dict.preparingPage.statusDone,
                running: dict.preparingPage.statusRunning,
                pending: dict.preparingPage.statusPending,
              }}
            />
          </div>

          <div className="lg:col-span-6">
            <BoardWebSearch
              title={dict.preparingPage.webSearchTitle}
              sourcesLabel={dict.preparingPage.sourcesTitle}
              thinkingLabel={dict.preparingPage.thinkingLabel}
              steps={searchSteps}
              revealedCount={results.length}
              results={results}
              isThinking={isRunning}
            />
          </div>
        </div>

        <div className="mt-6 flex justify-start">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              abortRef.current?.abort();
              router.push("/onboarding");
            }}
          >
            {dict.common.cancel}
          </Button>
        </div>
      </main>
    </div>
  );
}
