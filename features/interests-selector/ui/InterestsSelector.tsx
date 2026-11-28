"use client";

import {
  Camera,
  Check,
  Compass,
  Landmark,
  MapPin,
  Palette,
  ShoppingBag,
  Shuffle,
  Sun,
  Trees,
  Utensils,
  Waves,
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
  { id: "beach", icon: Waves, labelFr: "Plage & corniche", labelDarija: "البحر والكورنيش" },
  { id: "art", icon: Palette, labelFr: "Art & galeries", labelDarija: "الفن والمعارض" },
  { id: "photo", icon: Camera, labelFr: "Spots photo", labelDarija: "بلايص التصاور" },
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
    const pool = INTEREST_OPTIONS.map((o) => o.id);
    const currentKey = [...draft.interests].sort().join(",");
    for (let attempt = 0; attempt < 6; attempt++) {
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      const pick = shuffled.slice(0, 3);
      if ([...pick].sort().join(",") !== currentKey) {
        updateDraft({ interests: pick });
        return;
      }
    }
    updateDraft({ interests: ["restaurants", "walks", "sunset"] });
  };

  const durationLabel =
    draft.durationMinutes > 0
      ? draft.durationMinutes % 60 === 0
        ? `${draft.durationMinutes / 60}h`
        : `${Math.floor(draft.durationMinutes / 60)}h${String(draft.durationMinutes % 60).padStart(2, "0")}`
      : "—";
  const perPersonMad =
    draft.budgetPerPersonCentimes !== null
      ? centimesToMad(draft.budgetPerPersonCentimes)
      : null;

  return (
    <div className="space-y-5">
      <OpenUIHeading
        prefix={dict.interestsStep.titlePrefix}
        highlight={dict.interestsStep.titleHighlight}
        subtitle={dict.interestsStep.subtitle}
      />

      <div className="flex flex-wrap gap-2.5">
        {INTEREST_OPTIONS.map((item, idx) => {
          const Icon = item.icon;
          const active = draft.interests.includes(item.id);
          const label =
            "labelFr" in item
              ? locale === "darija"
                ? item.labelDarija
                : item.labelFr
              : dict.interestsStep.options[item.id];

          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, filter: "blur(8px)", x: 12 }}
              animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
              transition={{
                duration: 0.25,
                delay: 0.06 + idx * 0.025,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex-1 min-w-[150px]"
            >
              <BeamSurface active={active} rounded="2xl" className="group">
                <button
                  type="button"
                  onClick={() => toggleInterest(item.id)}
                  aria-pressed={active}
                  className="relative flex min-h-[54px] w-full items-center gap-2.5 rounded-[15px] px-3.5 py-2 text-start cursor-pointer"
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      active ? "text-accent" : "text-muted group-hover:text-foreground"
                    )}
                  />
                  <span className="text-[14px] font-semibold leading-snug text-foreground">
                    {label}
                  </span>
                  {active && (
                    <span className="absolute -end-2 -top-2 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                  )}
                </button>
              </BeamSurface>
            </motion.div>
          );
        })}

        <motion.div
          initial={{ opacity: 0, filter: "blur(8px)", x: 12 }}
          animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
          transition={{ duration: 0.25, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 min-w-[150px]"
        >
          <BeamSurface rounded="2xl" className="group">
            <button
              type="button"
              onClick={handleSurprise}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-[15px] px-3.5 py-2 text-[14px] font-semibold text-accent cursor-pointer"
            >
              <Shuffle className="h-4 w-4 shrink-0" />
              <span>{dict.interestsStep.surpriseCta}</span>
            </button>
          </BeamSurface>
        </motion.div>
      </div>

      {/* Compact Recap Bar */}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-2xl bg-selected px-4 py-3 text-[13px] font-medium text-foreground">
        <span>{draft.city?.name ?? "—"}</span>
        <span className="text-muted">•</span>
        <span>{dict.participantsStep.groups[draft.group]}</span>
        <span className="text-muted">•</span>
        <span>{draft.people} pers.</span>
        <span className="text-muted">•</span>
        <span>{durationLabel}</span>
        <span className="text-muted">•</span>
        <span className="font-semibold text-accent">
          {perPersonMad !== null ? `${perPersonMad} DH / pers.` : "—"}
        </span>
      </div>
    </div>
  );
}
