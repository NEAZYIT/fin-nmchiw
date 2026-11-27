"use client";

import {
  Check,
  Compass,
  Landmark,
  MapPin,
  ShoppingBag,
  Sparkles,
  Sun,
  Trees,
  Utensils,
} from "lucide-react";
import { motion } from "motion/react";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { centimesToMad } from "@/shared/lib/money";
import { useOutingStore } from "@/shared/store";
import { BeamSurface } from "@/shared/ui";
import { OpenUIHeading } from "@/shared/ui/openui";

const INTEREST_OPTIONS = [
  { id: "restaurants", icon: Utensils },
  { id: "walks", icon: MapPin },
  { id: "sunset", icon: Sun },
  { id: "culture", icon: Landmark },
  { id: "nature", icon: Trees },
  { id: "shopping", icon: ShoppingBag },
  { id: "activities", icon: Compass },
] as const;

export function InterestsSelector() {
  const locale = useOutingStore((s) => s.locale);
  const draft = useOutingStore((s) => s.draft);
  const updateDraft = useOutingStore((s) => s.updateDraft);

  const dict = dictionaries[locale];

  const toggleInterest = (id: string) => {
    const exists = draft.interests.includes(id);
    const next = exists
      ? draft.interests.filter((item) => item !== id)
      : [...draft.interests, id];
    updateDraft({ interests: next });
  };

  const handleSurprise = () => {
    updateDraft({ interests: ["restaurants", "walks", "sunset"] });
  };

  const durationHours = Math.round(draft.durationMinutes / 60);
  const perPersonMad = centimesToMad(draft.budgetPerPersonCentimes);

  return (
    <div className="space-y-6">
      <OpenUIHeading
        prefix={dict.interestsStep.titlePrefix}
        highlight={dict.interestsStep.titleHighlight}
        subtitle={dict.interestsStep.subtitle}
      />

      <div className="flex flex-wrap gap-3">
        {INTEREST_OPTIONS.map((item, idx) => {
          const Icon = item.icon;
          const active = draft.interests.includes(item.id);
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, filter: "blur(8px)", x: 14 }}
              animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
              transition={{
                duration: 0.28,
                delay: 0.08 + idx * 0.035,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex-1 min-w-[165px]"
            >
              <BeamSurface active={active} rounded="2xl" className="group">
                <button
                  type="button"
                  onClick={() => toggleInterest(item.id)}
                  aria-pressed={active}
                  className="relative flex min-h-[60px] w-full items-center gap-3 rounded-[15px] px-3.5 py-2.5 text-left cursor-pointer"
                >
                  <Icon
                    className={cn(
                      "h-4.5 w-4.5 shrink-0 transition-colors",
                      active ? "text-accent" : "text-muted group-hover:text-foreground"
                    )}
                  />
                  <span className="text-[14px] font-semibold leading-snug text-foreground">
                    {dict.interestsStep.options[item.id]}
                  </span>
                  {active && (
                    <span className="absolute -right-2 -top-2 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                  )}
                </button>
              </BeamSurface>
            </motion.div>
          );
        })}

        <motion.div
          initial={{ opacity: 0, filter: "blur(8px)", x: 14 }}
          animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
          transition={{ duration: 0.28, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 min-w-[165px]"
        >
          <BeamSurface rounded="2xl" className="group">
            <button
              type="button"
              onClick={handleSurprise}
              className="flex min-h-[60px] w-full items-center justify-center gap-2 rounded-[15px] px-3.5 py-2.5 text-[14px] font-semibold text-accent cursor-pointer"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>{dict.interestsStep.surpriseCta}</span>
            </button>
          </BeamSurface>
        </motion.div>
      </div>

      {/* Compact Recap Bar */}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-2xl bg-selected px-4 py-3 text-[13px] font-medium text-foreground">
        <span>{draft.city?.name ?? "Maroc"}</span>
        <span className="text-muted">•</span>
        <span>{dict.participantsStep.groups[draft.group]}</span>
        <span className="text-muted">•</span>
        <span>{draft.people} pers.</span>
        <span className="text-muted">•</span>
        <span>{durationHours}h</span>
        <span className="text-muted">•</span>
        <span className="font-semibold text-accent">{perPersonMad} DH / pers.</span>
      </div>
    </div>
  );
}
