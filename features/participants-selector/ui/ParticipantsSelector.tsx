"use client";

import { Check, Minus, Plus, User, UserPlus, Users, UsersRound } from "lucide-react";
import { motion } from "motion/react";
import type { Preferences } from "@/entities/outing";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { useOutingStore } from "@/shared/store";
import { BeamSurface } from "@/shared/ui";
import { OpenUIAIPrompt } from "@/shared/ui/openui";

type GroupType = Preferences["group"];

const GROUP_OPTIONS: Array<{
  id: GroupType;
  icon: typeof User;
  defaultPeople: number;
}> = [
  { id: "solo", icon: User, defaultPeople: 1 },
  { id: "couple", icon: Users, defaultPeople: 2 },
  { id: "friends", icon: UsersRound, defaultPeople: 3 },
  { id: "family", icon: UserPlus, defaultPeople: 4 },
];

export function ParticipantsSelector() {
  const locale = useOutingStore((s) => s.locale);
  const city = useOutingStore((s) => s.draft.city);
  const group = useOutingStore((s) => s.draft.group);
  const people = useOutingStore((s) => s.draft.people);
  const updateDraft = useOutingStore((s) => s.updateDraft);

  const dict = dictionaries[locale];
  const cityName = city?.name ?? "Maroc";

  const handleSelectGroup = (nextGroup: GroupType, defaultPeople: number) => {
    if (nextGroup === "solo") {
      updateDraft({ group: "solo", people: 1 });
      return;
    }
    if (nextGroup === "couple") {
      updateDraft({ group: "couple", people: 2 });
      return;
    }
    const clampedPeople = people < 2 ? defaultPeople : people;
    updateDraft({ group: nextGroup, people: clampedPeople });
  };

  const canAdjustPeople = group === "friends" || group === "family";

  return (
    <div className="space-y-6">
      <OpenUIAIPrompt text={dict.participantsStep.aiHint(cityName)} />

      <motion.div
        initial={{ opacity: 0, filter: "blur(10px)", x: 18 }}
        animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
        transition={{ duration: 0.36, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-2.5"
      >
        <h1 className="text-[36px] leading-[1.06] font-bold tracking-[-0.025em] text-foreground sm:text-[48px] lg:text-[54px]">
          {dict.participantsStep.titlePrefix}{" "}
          <span className="text-accent">{dict.participantsStep.titleHighlight}</span>
        </h1>
        <p className="text-[16px] leading-relaxed text-muted sm:text-[18px]">
          {dict.participantsStep.subtitle}
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {GROUP_OPTIONS.map((option, idx) => {
          const Icon = option.icon;
          const active = group === option.id;
          return (
            <motion.div
              key={option.id}
              initial={{ opacity: 0, filter: "blur(8px)", x: 16 }}
              animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
              transition={{
                duration: 0.3,
                delay: 0.14 + idx * 0.045,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <BeamSurface active={active} rounded="2xl" className="group">
                <button
                  type="button"
                  onClick={() => handleSelectGroup(option.id, option.defaultPeople)}
                  aria-pressed={active}
                  className={cn(
                    "relative flex min-h-[68px] w-full items-center gap-3.5 rounded-[15px] px-4 py-3 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5 shrink-0 transition-colors",
                      active ? "text-accent" : "text-muted group-hover:text-foreground"
                    )}
                  />
                  <span className="text-[16px] font-semibold text-foreground">
                    {dict.participantsStep.groups[option.id]}
                  </span>

                  {active && (
                    <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    </span>
                  )}
                </button>
              </BeamSurface>
            </motion.div>
          );
        })}
      </div>

      {/* Stepper */}
      <motion.div
        initial={{ opacity: 0, filter: "blur(8px)", x: 14 }}
        animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
        transition={{ duration: 0.32, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-center justify-between gap-4 pt-1"
      >
        <span className="text-[15px] font-medium text-muted">
          {dict.participantsStep.peopleCountLabel}
        </span>

        <BeamSurface rounded="full" className="w-auto">
          <div className="flex items-center gap-2 px-2 py-1">
            <button
              type="button"
              aria-label="Decrease participants"
              disabled={!canAdjustPeople || people <= 2}
              onClick={() => updateDraft({ people: Math.max(2, people - 1) })}
              className="flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>

            <span className="min-w-[2.2rem] text-center text-[17px] font-bold tabular-nums text-foreground">
              {people}
            </span>

            <button
              type="button"
              aria-label="Increase participants"
              disabled={!canAdjustPeople || people >= 10}
              onClick={() => updateDraft({ people: Math.min(10, people + 1) })}
              className="flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </BeamSurface>
      </motion.div>
    </div>
  );
}
