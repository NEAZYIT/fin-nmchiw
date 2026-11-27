"use client";

import { AlertCircle, RotateCcw } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ActivityEvent, PlanCommittedPayload, Preferences } from "@/entities/outing";
import { BoardTaskList } from "@/features/ai-activity";
import { streamOutingRun } from "@/shared/api/outing-stream";
import { dictionaries } from "@/shared/i18n";
import { centimesToMad } from "@/shared/lib/money";
import { resolveDayPresetDate } from "@/shared/lib/time";
import { useOutingStore } from "@/shared/store";
import { Button } from "@/shared/ui";
import { StreamingText } from "@/shared/ui/streaming-text";
import { OpenUIHeading, OutingOpenUIRenderer } from "@/shared/ui/openui";
import { Header } from "@/widgets/header";

export function PreparingView() {
  const router = useRouter();
  const locale = useOutingStore((s) => s.locale);
  const draft = useOutingStore((s) => s.draft);
  const setPlan = useOutingStore((s) => s.setPlan);
  const addMessage = useOutingStore((s) => s.addMessage);

  const dict = dictionaries[locale];
  const cityName = draft.city?.name ?? "Tanger";
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [text, setText] = useState("");
  const [openui, setOpenui] = useState("");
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
    setEvents([]);
    setText("");
    setOpenui("");

    let capturedOpenUI = "";
    const trail: ActivityEvent[] = [];
    let committed: PlanCommittedPayload | undefined;
    const failure = locale === "darija" ? "ما قدرناش نوجدو الخرجة دابا." : "Impossible de préparer la sortie pour le moment.";

    try {
      await streamOutingRun({
        mode: "generate",
        preferences: buildPreferences(),
        locale,
        signal: controller.signal,
        onEvent: (event) => {
          if (event.type === "openui.delta") {
            capturedOpenUI = (event.payload as { openui: string }).openui;
            setOpenui(capturedOpenUI);
          } else if (event.type === "text.delta") {
            const { delta } = event.payload as { delta: string };
            setText((previous) => previous + delta);
          } else if (event.type === "plan.committed") {
            committed = event.payload as PlanCommittedPayload;
          } else {
            trail.push(event);
            setEvents((previous) => [...previous, event]);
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
      setText(committed.summary);
      addMessage({
        id: crypto.randomUUID(), role: "assistant", content: committed.summary,
        openui: capturedOpenUI, activity: trail,
        createdAt: new Date().toISOString(),
      });
      router.push("/plan");
    } catch {
      if (!controller.signal.aborted) setErrorMsg(failure);
    } finally {
      if (!controller.signal.aborted) setIsRunning(false);
    }
  }, [addMessage, buildPreferences, locale, router, setPlan]);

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

  const durationHours = Math.round((draft.durationMinutes || 240) / 60);
  const budgetMad = centimesToMad(draft.budgetPerPersonCentimes || 20000);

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
            </div>
          </div>
        )}

        <div className="w-full max-w-3xl space-y-4">
          <BoardTaskList events={events} running={isRunning} waiting={!text} locale={locale} />
          {text && <StreamingText text={text} isStreaming={isRunning} />}
          {openui && <OutingOpenUIRenderer response={openui} isStreaming={isRunning} />}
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
