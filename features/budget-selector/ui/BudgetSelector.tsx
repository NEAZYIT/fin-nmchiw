"use client";

import { Check, Coins, Gem, Scale, Users } from "lucide-react";
import { motion } from "motion/react";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import {
  calculateGroupBudgetCentimes,
  centimesToMad,
  madToCentimes,
} from "@/shared/lib/money";
import { useOutingStore } from "@/shared/store";
import { BeamSurface } from "@/shared/ui";
import { OpenUIAIPrompt } from "@/shared/ui/openui";

const PRESETS = [
  { id: "eco" as const, mad: 100, icon: Coins },
  { id: "balanced" as const, mad: 200, icon: Scale },
  { id: "comfort" as const, mad: 350, icon: Gem },
];

const MIN_MAD = 50;
const MAX_MAD = 500;

export function BudgetSelector() {
  const locale = useOutingStore((s) => s.locale);
  const city = useOutingStore((s) => s.draft.city);
  const people = useOutingStore((s) => s.draft.people);
  const budgetPerPersonCentimes = useOutingStore(
    (s) => s.draft.budgetPerPersonCentimes
  );
  const updateDraft = useOutingStore((s) => s.updateDraft);

  const dict = dictionaries[locale];
  const cityName = city?.name ?? "Maroc";

  const currentMad = centimesToMad(budgetPerPersonCentimes);
  const totalGroupMad = centimesToMad(
    calculateGroupBudgetCentimes(budgetPerPersonCentimes, people)
  );
  const sliderPercent = Math.min(
    100,
    Math.max(0, ((currentMad - MIN_MAD) / (MAX_MAD - MIN_MAD)) * 100)
  );

  const handleMadChange = (mad: number) => {
    const clamped = Math.min(2000, Math.max(MIN_MAD, Math.round(mad)));
    updateDraft({ budgetPerPersonCentimes: madToCentimes(clamped) });
  };

  return (
    <div className="space-y-6">
      <OpenUIAIPrompt text={dict.budgetStep.aiHint(cityName)} />

      <motion.div
        initial={{ opacity: 0, filter: "blur(10px)", x: 18 }}
        animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
        transition={{ duration: 0.36, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-2.5"
      >
        <h1 className="text-[36px] leading-[1.06] font-bold tracking-[-0.025em] text-foreground sm:text-[48px] lg:text-[54px]">
          {dict.budgetStep.titlePrefix}{" "}
          <span className="text-accent">{dict.budgetStep.titleHighlight}</span>
        </h1>
        <p className="text-[16px] leading-relaxed text-muted sm:text-[18px]">
          {dict.budgetStep.subtitle}
        </p>
      </motion.div>

      {/* Main Slider Card */}
      <BeamSurface rounded="2xl">
        <div className="space-y-5 px-5 py-6">
          <div className="flex items-center justify-between gap-3 text-xs font-medium text-muted">
            <span>{MIN_MAD} DH</span>
            <span className="rounded-full bg-selected px-3 py-1 text-xs font-bold text-accent">
              {currentMad} DH
            </span>
            <span>{MAX_MAD} DH</span>
          </div>

          <div className="relative flex items-center">
            <input
              type="range"
              min={MIN_MAD}
              max={MAX_MAD}
              step={10}
              value={Math.min(MAX_MAD, currentMad)}
              onChange={(e) => handleMadChange(Number(e.target.value))}
              aria-label="Budget par personne en dirhams"
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-border accent-accent"
              style={{
                background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${sliderPercent}%, var(--border) ${sliderPercent}%, var(--border) 100%)`,
              }}
            />
          </div>

          <div className="flex items-baseline justify-center gap-2">
            <span className="text-[34px] font-bold tabular-nums tracking-tight text-foreground">
              {currentMad} DH
            </span>
            <span className="text-sm font-medium text-muted">
              {dict.budgetStep.perPersonSuffix}
            </span>
          </div>
        </div>
      </BeamSurface>

      {/* Presets */}
      <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-3">
        {PRESETS.map((preset) => {
          const Icon = preset.icon;
          const active = currentMad === preset.mad;
          return (
            <BeamSurface key={preset.id} active={active} rounded="2xl" className="group">
              <button
                type="button"
                onClick={() => handleMadChange(preset.mad)}
                aria-pressed={active}
                className="relative flex min-h-[56px] w-full items-center justify-center gap-2 rounded-[15px] px-3 py-2.5 cursor-pointer"
              >
                <Icon
                  className={cn(
                    "h-4.5 w-4.5 shrink-0",
                    active ? "text-accent" : "text-muted"
                  )}
                />
                <span className="text-[15px] font-semibold text-foreground">
                  {dict.budgetStep.presets[preset.id]}
                </span>
                {active && (
                  <span className="absolute -right-2 -top-2 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                )}
              </button>
            </BeamSurface>
          );
        })}
      </div>

      {/* Deterministic Group Total Summary */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2.5 rounded-2xl bg-selected px-4 py-3 text-[15px] font-semibold text-foreground">
          <Users className="h-4.5 w-4.5 shrink-0 text-accent" />
          <span>{dict.budgetStep.totalSummary(people, totalGroupMad)}</span>
        </div>
        <p className="text-xs text-muted">{dict.budgetStep.estimateNote}</p>
      </div>
    </div>
  );
}
