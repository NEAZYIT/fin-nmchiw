"use client";

import { Check, Coins, Gem, Minus, Plus, Scale, Users } from "lucide-react";
import { motion } from "motion/react";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import {
  calculateGroupBudgetCentimes,
  centimesToMad,
  madToCentimes,
} from "@/shared/lib/money";
import { useOutingStore } from "@/shared/store";
import { BeamSurface, RollingNumber } from "@/shared/ui";
import { OpenUIHeading } from "@/shared/ui/openui";

const PRESETS = [
  { id: "eco" as const, mad: 100, icon: Coins },
  { id: "balanced" as const, mad: 200, icon: Scale },
  { id: "comfort" as const, mad: 350, icon: Gem },
];

const MIN_MAD = 50;
const MAX_MAD = 500;

export function BudgetSelector() {
  const locale = useOutingStore((s) => s.locale);
  const people = useOutingStore((s) => s.draft.people);
  const budgetPerPersonCentimes = useOutingStore(
    (s) => s.draft.budgetPerPersonCentimes
  );
  const updateDraft = useOutingStore((s) => s.updateDraft);

  const dict = dictionaries[locale];

  const currentMad = centimesToMad(budgetPerPersonCentimes);
  const totalGroupMad = centimesToMad(
    calculateGroupBudgetCentimes(budgetPerPersonCentimes, people)
  );
  const sliderPercent = Math.min(
    100,
    Math.max(0, ((currentMad - MIN_MAD) / (MAX_MAD - MIN_MAD)) * 100)
  );

  const handleMadChange = (mad: number) => {
    const clamped = Math.min(5000, Math.max(MIN_MAD, Math.round(mad)));
    updateDraft({ budgetPerPersonCentimes: madToCentimes(clamped) });
  };

  return (
    <div className="space-y-6">
      <OpenUIHeading
        prefix={dict.budgetStep.titlePrefix}
        highlight={dict.budgetStep.titleHighlight}
        subtitle={dict.budgetStep.subtitle}
      />

      {/* Main Slider Card */}
      <motion.div
        initial={{ opacity: 0, filter: "blur(8px)", x: 14 }}
        animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
        transition={{ duration: 0.34, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
      >
        <BeamSurface rounded="2xl">
          <div className="space-y-5 px-5 py-6">
            <div className="flex items-center justify-between gap-3 text-xs font-medium text-muted">
              <span>{MIN_MAD} DH</span>
              <span className="rounded-full bg-selected px-3 py-1 text-xs font-bold text-accent">
                {currentMad} DH
              </span>
              <span>{MAX_MAD}+ DH</span>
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

            <div className="flex items-center justify-center gap-3 select-none">
              <button
                type="button"
                aria-label="Diminuer de 10 DH"
                disabled={currentMad <= MIN_MAD}
                onClick={() => handleMadChange(currentMad - 10)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-selected disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>

              <div
                onWheel={(e) => {
                  e.preventDefault();
                  const delta = e.deltaY < 0 ? 10 : -10;
                  handleMadChange(currentMad + delta);
                }}
                onPointerDown={(e) => {
                  if ((e.target as HTMLElement).tagName === "INPUT") return;
                  const target = e.currentTarget;
                  target.setPointerCapture(e.pointerId);
                  const startY = e.clientY;
                  const initial = currentMad;
                  const onMove = (ev: PointerEvent) => {
                    const steps = Math.round((startY - ev.clientY) / 26);
                    handleMadChange(initial + steps * 10);
                  };
                  const onUp = (ev: PointerEvent) => {
                    if (target.hasPointerCapture(ev.pointerId)) {
                      target.releasePointerCapture(ev.pointerId);
                    }
                    target.removeEventListener("pointermove", onMove);
                    target.removeEventListener("pointerup", onUp);
                  };
                  target.addEventListener("pointermove", onMove);
                  target.addEventListener("pointerup", onUp);
                }}
                className="flex items-baseline justify-center gap-2 cursor-ns-resize px-2"
              >
                <span className="text-[36px] font-bold tabular-nums tracking-tight text-foreground">
                  <RollingNumber value={currentMad} />
                </span>
                <input
                  type="number"
                  min={MIN_MAD}
                  max={5000}
                  step={10}
                  value={currentMad}
                  onChange={(e) => {
                    const val = Number.parseInt(e.target.value, 10);
                    if (!Number.isNaN(val)) handleMadChange(val);
                  }}
                  aria-label="Montant en DH"
                  className="w-20 rounded-xl border border-border bg-surface/60 px-2 py-0.5 text-center text-[18px] font-bold tabular-nums text-accent focus:border-accent focus:outline-none"
                />
                <span className="text-sm font-medium text-muted">
                  DH {dict.budgetStep.perPersonSuffix}
                </span>
              </div>

              <button
                type="button"
                aria-label="Augmenter de 10 DH"
                disabled={currentMad >= 5000}
                onClick={() => handleMadChange(currentMad + 10)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-selected disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </BeamSurface>
      </motion.div>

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
                <span className="whitespace-nowrap text-[15px] font-semibold text-foreground">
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
