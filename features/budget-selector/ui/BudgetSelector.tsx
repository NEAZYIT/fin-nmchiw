"use client";

import { Check, Coins, Gem, Minus, Pencil, Plus, Scale, Sparkles, Users } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { OUTING_CONFIG } from "@/shared/config/outing-config";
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

const MIN_MAD = OUTING_CONFIG.budget.minMad;
const MAX_MAD = OUTING_CONFIG.budget.sliderMaxMad;
const MAX_EDITABLE_MAD = OUTING_CONFIG.budget.maxEditableMad;
const STEP_MAD = OUTING_CONFIG.budget.stepMad;

const PRESET_ICONS = {
  eco: Coins,
  balanced: Scale,
  comfort: Gem,
} as const;

const PRESETS = OUTING_CONFIG.budget.presets.map((preset) => ({
  ...preset,
  icon: PRESET_ICONS[preset.id],
}));

export function BudgetSelector() {
  const locale = useOutingStore((s) => s.locale);
  const people = useOutingStore((s) => s.draft.people);
  const budgetPerPersonCentimes = useOutingStore(
    (s) => s.draft.budgetPerPersonCentimes
  );
  const updateDraft = useOutingStore((s) => s.updateDraft);

  const [isEditing, setIsEditing] = useState(false);
  const [draftInput, setDraftInput] = useState("");
  const dict = dictionaries[locale];
  const isRtl = locale === "darija";

  const hasBudget = budgetPerPersonCentimes !== null;
  const currentMad = hasBudget ? centimesToMad(budgetPerPersonCentimes) : null;
  const totalGroupMad = hasBudget
    ? centimesToMad(calculateGroupBudgetCentimes(budgetPerPersonCentimes, people))
    : null;
  const sliderValue = currentMad !== null ? Math.min(MAX_MAD, currentMad) : MIN_MAD;
  const sliderPercent = Math.min(
    100,
    Math.max(0, ((sliderValue - MIN_MAD) / (MAX_MAD - MIN_MAD)) * 100)
  );

  const handleMadChange = (mad: number) => {
    const clamped = Math.min(MAX_EDITABLE_MAD, Math.max(MIN_MAD, Math.round(mad)));
    updateDraft({ budgetPerPersonCentimes: madToCentimes(clamped) });
  };

  const startEditing = () => {
    setDraftInput(currentMad !== null ? String(currentMad) : "");
    setIsEditing(true);
  };

  const commitEditing = () => {
    const parsed = Number.parseInt(draftInput, 10);
    if (!Number.isNaN(parsed)) {
      handleMadChange(parsed);
    }
    setIsEditing(false);
  };

  const freeLabel = isRtl ? "0 درهم (فابور)" : "0 DH (Gratuit)";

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
                {currentMad !== null
                  ? currentMad === 0
                    ? freeLabel
                    : `${currentMad} DH`
                  : isRtl
                    ? "ختار الميزانية"
                    : "Choisir un budget"}
              </span>
              <span>{MAX_MAD}+ DH</span>
            </div>

            <div className="relative flex items-center">
              <input
                type="range"
                min={MIN_MAD}
                max={MAX_MAD}
                step={STEP_MAD}
                value={sliderValue}
                onChange={(e) => handleMadChange(Number(e.target.value))}
                aria-label="Budget par personne en dirhams"
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-border accent-accent"
                style={{
                  background: `linear-gradient(${isRtl ? "to left" : "to right"}, var(--accent) 0%, var(--accent) ${sliderPercent}%, var(--border) ${sliderPercent}%, var(--border) 100%)`,
                }}
              />
            </div>

            {/* Single Blue RollingNumber with Hover Edit Cue + Double-Click Direct Edit */}
            <div className="flex items-center justify-center gap-4 select-none">
              <button
                type="button"
                aria-label={`Diminuer de ${STEP_MAD} DH`}
                disabled={currentMad === null || currentMad <= MIN_MAD}
                onClick={() => handleMadChange((currentMad ?? MIN_MAD) - STEP_MAD)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-selected disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>

              <div
                onDoubleClick={startEditing}
                onWheel={(e) => {
                  if (isEditing) return;
                  e.preventDefault();
                  const base = currentMad ?? MIN_MAD;
                  const delta = e.deltaY < 0 ? STEP_MAD : -STEP_MAD;
                  handleMadChange(base + delta);
                }}
                onPointerDown={(e) => {
                  if (isEditing || (e.target as HTMLElement).tagName === "INPUT") return;
                  const target = e.currentTarget;
                  target.setPointerCapture(e.pointerId);
                  const startY = e.clientY;
                  const initial = currentMad ?? MIN_MAD;
                  const onMove = (ev: PointerEvent) => {
                    const steps = Math.round((startY - ev.clientY) / 26);
                    if (steps !== 0 || currentMad !== null) {
                      handleMadChange(initial + steps * STEP_MAD);
                    }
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
                title={
                  isRtl
                    ? "كليكي جوج مرات باش تكتب الثمن"
                    : "Double-cliquez pour saisir un montant"
                }
                className="group relative flex items-baseline justify-center gap-2 rounded-2xl px-3 py-1 transition-colors hover:bg-selected/50 cursor-ns-resize"
              >
                {isEditing ? (
                  <input
                    type="number"
                    min={MIN_MAD}
                    max={MAX_EDITABLE_MAD}
                    autoFocus
                    value={draftInput}
                    onChange={(e) => setDraftInput(e.target.value)}
                    onBlur={commitEditing}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitEditing();
                      if (e.key === "Escape") setIsEditing(false);
                    }}
                    aria-label="Montant en DH"
                    className="w-28 rounded-xl border border-accent bg-background px-2 py-0.5 text-center text-[34px] font-bold tabular-nums text-accent focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                ) : (
                  <span className="inline-flex items-baseline gap-1.5 text-[42px] font-bold tracking-tight text-accent border-b-2 border-dashed border-transparent transition-colors group-hover:border-accent/45">
                    {currentMad !== null ? <RollingNumber value={currentMad} /> : <span>—</span>}
                    <Pencil className="h-3.5 w-3.5 text-accent/70 opacity-0 transition-opacity group-hover:opacity-100 self-center" />
                  </span>
                )}

                <span className="text-sm font-semibold text-muted">
                  DH {dict.budgetStep.perPersonSuffix}
                </span>
              </div>

              <button
                type="button"
                aria-label={`Augmenter de ${STEP_MAD} DH`}
                disabled={currentMad !== null && currentMad >= MAX_EDITABLE_MAD}
                onClick={() => handleMadChange((currentMad ?? MIN_MAD) + STEP_MAD)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-selected disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </BeamSurface>
      </motion.div>

      {/* Presets including 0 DH (Gratuit) */}
      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:grid-cols-4">
        <BeamSurface
          active={currentMad !== null && currentMad === 0}
          rounded="2xl"
          className="group"
        >
          <button
            type="button"
            onClick={() => handleMadChange(0)}
            aria-pressed={currentMad !== null && currentMad === 0}
            className="relative flex min-h-[56px] w-full items-center justify-center gap-2 rounded-[15px] px-3 py-2.5 cursor-pointer"
          >
            <Sparkles
              className={cn(
                "h-4.5 w-4.5 shrink-0",
                currentMad === 0 ? "text-accent" : "text-muted"
              )}
            />
            <span className="whitespace-nowrap text-[14px] font-semibold text-foreground">
              {freeLabel}
            </span>
            {currentMad === 0 && (
              <span className="absolute -end-2 -top-2 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
            )}
          </button>
        </BeamSurface>

        {PRESETS.map((preset) => {
          const Icon = preset.icon;
          const active = currentMad !== null && currentMad === preset.mad;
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
                <span className="whitespace-nowrap text-[14px] font-semibold text-foreground">
                  {dict.budgetStep.presets[preset.id]}
                </span>
                {active && (
                  <span className="absolute -end-2 -top-2 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-accent text-white shadow-sm">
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
          <span>
            {totalGroupMad !== null
              ? dict.budgetStep.totalSummary(people, totalGroupMad)
              : isRtl
                ? "ختار الميزانية ديالك باش تشوف المجموع"
                : "Choisissez un budget par personne pour voir l'estimation du groupe"}
          </span>
        </div>
        <p className="text-xs text-muted">{dict.budgetStep.estimateNote}</p>
      </div>
    </div>
  );
}
