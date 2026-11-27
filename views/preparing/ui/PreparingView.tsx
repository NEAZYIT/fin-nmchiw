"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { BoardTaskList, BoardWebSearch } from "@/features/ai-activity";
import {
  buildMockPlan,
  getMockPrepTasks,
  getMockSearchSteps,
} from "@/shared/api/fixtures/mock-outing";
import { dictionaries } from "@/shared/i18n";
import { centimesToMad } from "@/shared/lib/money";
import { useOutingStore } from "@/shared/store";
import { Button } from "@/shared/ui";
import { OpenUIHeading } from "@/shared/ui/openui";
import { Header } from "@/widgets/header";

export function PreparingView() {
  const router = useRouter();
  const locale = useOutingStore((s) => s.locale);
  const draft = useOutingStore((s) => s.draft);
  const setPlan = useOutingStore((s) => s.setPlan);

  const dict = dictionaries[locale];
  const cityName = draft.city?.name ?? "Tanger";
  const tasks = useMemo(() => getMockPrepTasks(locale, cityName), [locale, cityName]);
  const searchSteps = useMemo(
    () => getMockSearchSteps(locale, cityName),
    [locale, cityName]
  );

  const [activeTaskIndex, setActiveTaskIndex] = useState(0);

  const mockResults = useMemo(
    () => [
      {
        id: "r1",
        domain: "ousortir.ma",
        title: `Les meilleurs cafés et tables à ${cityName}`,
        snippet: `Sélection d'adresses locales à ${cityName} avec terrasses, prix moyens et avis vérifiés.`,
        url: "https://ousortir.ma/",
      },
      {
        id: "r2",
        domain: "visitmorocco.com",
        title: `Que faire à ${cityName} cet après-midi ?`,
        snippet: `Idées de balades, monuments historiques et parcours piétons à ${cityName}.`,
        url: "https://www.visitmorocco.com/",
      },
      {
        id: "r3",
        domain: "barcelo.com",
        title: `Les plus beaux spots pour le coucher de soleil à ${cityName}`,
        snippet: `Points de vue panoramiques et cafés en bord de mer pour profiter de la fin de journée.`,
        url: "https://www.barcelo.com/",
      },
    ],
    [cityName]
  );

  useEffect(() => {
    router.prefetch("/plan");
    const timer = window.setInterval(() => {
      setActiveTaskIndex((prev) => {
        if (prev >= tasks.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, 650);

    return () => window.clearInterval(timer);
  }, [router, tasks.length]);

  useEffect(() => {
    if (activeTaskIndex < tasks.length) return;
    const plan = buildMockPlan(draft, locale);
    setPlan(plan);
    const navTimeout = window.setTimeout(() => {
      router.push("/plan");
    }, 450);
    return () => window.clearTimeout(navTimeout);
  }, [activeTaskIndex, draft, locale, router, setPlan, tasks.length]);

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
              revealedCount={Math.min(searchSteps.length, activeTaskIndex + 1)}
              results={mockResults}
              isThinking={activeTaskIndex < tasks.length}
            />
          </div>
        </div>

        <div className="mt-6 flex justify-start">
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push("/onboarding")}
          >
            {dict.common.cancel}
          </Button>
        </div>
      </main>
    </div>
  );
}
