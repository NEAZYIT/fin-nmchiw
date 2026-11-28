"use client";

import { AlertCircle, ArrowRight, RotateCcw } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ActivityEvent,
  PlanCommittedPayload,
  Preferences,
  ReplyLanguage,
} from "@/entities/outing";
import { BoardTaskList } from "@/features/ai-activity";
import { streamOutingRun } from "@/shared/api/outing-stream";
import { OUTING_CONFIG } from "@/shared/config/outing-config";
import { dictionaries } from "@/shared/i18n";
import { centimesToMad, madToCentimes } from "@/shared/lib/money";
import { type OutingDraft, useOutingStore } from "@/shared/store";
import { Button } from "@/shared/ui";
import { OpenUIHeading, OutingOpenUIRenderer } from "@/shared/ui/openui";
import { StreamingText } from "@/shared/ui/streaming-text";
import { Header } from "@/widgets/header";

function getMissingOnboardingStep(draft: OutingDraft): number | null {
  if (!draft.city?.id || !draft.city?.name) return 1;
  if (
    !draft.date ||
    !draft.startTime ||
    draft.durationMinutes <= 0 ||
    draft.durationMinutes < OUTING_CONFIG.duration.minMinutes ||
    draft.durationMinutes > OUTING_CONFIG.duration.maxMinutes
  ) {
    return 3;
  }
  if (
    draft.budgetPerPersonCentimes === null ||
    draft.budgetPerPersonCentimes < madToCentimes(OUTING_CONFIG.budget.minMad)
  ) {
    return 4;
  }
  if (draft.interests.length === 0) return 5;
  return null;
}

function buildValidatedPreferences(draft: OutingDraft): Preferences | null {
  if (getMissingOnboardingStep(draft) !== null || !draft.city || draft.budgetPerPersonCentimes === null) {
    return null;
  }
  return {
    city: draft.city,
    group: draft.group,
    people: Math.max(1, draft.people),
    date: draft.date,
    startTime: draft.startTime,
    timeZone: "Africa/Casablanca",
    durationMinutes: draft.durationMinutes,
    budgetPerPersonCentimes: draft.budgetPerPersonCentimes,
    currency: "MAD",
    interests: draft.interests,
  };
}

export function PreparingView() {
  const router = useRouter();
  const locale = useOutingStore((s) => s.locale);
  const hasHydrated = useOutingStore((s) => s._hasHydrated);
  const draft = useOutingStore((s) => s.draft);
  const setOnboardingStep = useOutingStore((s) => s.setOnboardingStep);
  const setPlan = useOutingStore((s) => s.setPlan);
  const addMessage = useOutingStore((s) => s.addMessage);

  const dict = dictionaries[locale];
  const missingStep = hasHydrated ? getMissingOnboardingStep(draft) : null;

  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [text, setText] = useState("");
  const [textDone, setTextDone] = useState(false);
  const [openui, setOpenui] = useState("");
  const [startedAt, setStartedAt] = useState<number | undefined>(undefined);
  const [replyLanguage, setReplyLanguage] = useState<ReplyLanguage | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(true);
  const abortRef = useRef<AbortController | null>(null);
  const bufferedOpenUIRef = useRef("");

  const startLiveRun = useCallback(async () => {
    const preferences = buildValidatedPreferences(draft);
    if (!preferences) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const runStartedAt = Date.now();
    bufferedOpenUIRef.current = "";
    setStartedAt(runStartedAt);
    setReplyLanguage(undefined);
    setErrorMsg(null);
    setIsRunning(true);
    setEvents([]);
    setText("");
    setTextDone(false);
    setOpenui("");

    let isTextComplete = false;
    let capturedOpenUI = "";
    const trail: ActivityEvent[] = [];
    let committed: PlanCommittedPayload | undefined;
    const failure =
      locale === "darija"
        ? "ما قدرناش نوجدو الخرجة دابا."
        : "Impossible de préparer la sortie pour le moment.";

    try {
      await streamOutingRun({
        mode: "generate",
        preferences,
        locale,
        signal: controller.signal,
        onEvent: (event) => {
          if (controller.signal.aborted) return;
          if (event.type === "openui.delta") {
            capturedOpenUI = (event.payload as { openui: string }).openui;
            bufferedOpenUIRef.current = capturedOpenUI;
            if (isTextComplete) {
              setOpenui(capturedOpenUI);
            }
          } else if (event.type === "text.delta") {
            const { delta } = event.payload as { delta: string };
            setText((previous) => previous + delta);
          } else if (event.type === "text.done") {
            isTextComplete = true;
            setTextDone(true);
            if (bufferedOpenUIRef.current) {
              setOpenui(bufferedOpenUIRef.current);
            }
          } else if (event.type === "plan.preview" || event.type === "conversation.updated") {
            // Non-trail state updates
          } else if (event.type === "plan.committed") {
            committed = event.payload as PlanCommittedPayload;
            if (committed.replyLanguage) {
              setReplyLanguage(committed.replyLanguage);
            }
            isTextComplete = true;
            setTextDone(true);
            if (bufferedOpenUIRef.current) {
              setOpenui(bufferedOpenUIRef.current);
            }
          } else {
            trail.push(event);
            setEvents((previous) => [...previous, event]);
            if (event.type === "run.completed") {
              isTextComplete = true;
              setTextDone(true);
              if (bufferedOpenUIRef.current) {
                setOpenui(bufferedOpenUIRef.current);
              }
            }
            if (event.type === "run.failed") setErrorMsg(event.label ?? failure);
          }
        },
      });
      if (controller.signal.aborted) return;
      if (!committed) {
        setErrorMsg((previous) => previous ?? failure);
        return;
      }
      setPlan(committed.plan);
      setText((previous) => previous || committed!.summary);
      addMessage({
        id: crypto.randomUUID(),
        role: "assistant",
        content: committed.summary,
        openui: capturedOpenUI || undefined,
        activity: trail,
        sources: committed.sources,
        replyLanguage: committed.replyLanguage,
        runStartedAt,
        textComplete: true,
        isStreaming: false,
        createdAt: new Date().toISOString(),
      });
      router.push("/plan");
    } catch {
      if (!controller.signal.aborted) setErrorMsg(failure);
    } finally {
      if (!controller.signal.aborted) setIsRunning(false);
    }
  }, [addMessage, draft, locale, router, setPlan]);

  useEffect(() => {
    if (!hasHydrated) return;
    if (missingStep !== null) {
      setOnboardingStep(missingStep);
      router.replace("/onboarding");
      return;
    }
    router.prefetch("/plan");
    const startId = window.setTimeout(() => {
      void startLiveRun();
    }, 0);
    return () => {
      window.clearTimeout(startId);
      abortRef.current?.abort();
    };
  }, [hasHydrated, missingStep, router, setOnboardingStep, startLiveRun]);

  if (!hasHydrated) {
    return (
      <div dir={dict.dir} className="flex min-h-dvh flex-col bg-background text-foreground">
        <Header />
        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-4 px-5 pb-12 pt-4 sm:px-10 lg:px-14">
          <div className="h-14 w-72 animate-pulse rounded-2xl bg-surface" />
          <div className="h-44 max-w-3xl animate-pulse rounded-3xl bg-surface" />
        </main>
      </div>
    );
  }

  if (missingStep !== null || !draft.city || draft.budgetPerPersonCentimes === null) {
    return (
      <div dir={dict.dir} className="flex min-h-dvh flex-col bg-background text-foreground">
        <Header />
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-start justify-center gap-4 px-5 py-12">
          <p className="text-base font-medium text-foreground">
            {locale === "darija"
              ? "خاصك تكمل معلومات الخرجة قبل ما نبداو التحضير."
              : "Veuillez compléter les préférences de votre sortie avant de lancer la préparation."}
          </p>
          <Button
            type="button"
            onClick={() => {
              setOnboardingStep(missingStep ?? 1);
              router.replace("/onboarding");
            }}
            className="rounded-full"
          >
            <span>{dict.common.next}</span>
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Button>
        </main>
      </div>
    );
  }

  const cityName = draft.city.name;
  const durationLabel =
    draft.durationMinutes >= 60
      ? `${Math.round((draft.durationMinutes / 60) * 10) / 10}h`
      : `${draft.durationMinutes} min`;
  const budgetMad = centimesToMad(draft.budgetPerPersonCentimes);
  const isThinking = isRunning && !text && !textDone;

  return (
    <div dir={dict.dir} className="flex min-h-dvh flex-col bg-background text-foreground">
      <Header />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-5 pb-12 pt-4 sm:px-10 lg:px-14">
        <div className="mb-8 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-4">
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
                {durationLabel}
              </span>
              <span className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground">
                {budgetMad === 0
                  ? `${budgetMad} DH (${dict.workspacePage.freeLabel})`
                  : `${budgetMad} DH / pers.`}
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
            </div>
          </div>
        )}

        <div className="w-full max-w-3xl space-y-4">
          <BoardTaskList
            events={events}
            running={isThinking}
            waiting={!text && isRunning}
            locale={locale}
            replyLanguage={replyLanguage}
            startedAt={startedAt}
          />
          {text && <StreamingText text={text} isStreaming={isRunning && !textDone} />}
          {textDone && openui && (
            <OutingOpenUIRenderer response={openui} isStreaming={isRunning} />
          )}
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
