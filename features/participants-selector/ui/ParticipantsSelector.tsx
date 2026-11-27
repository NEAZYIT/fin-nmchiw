"use client";

import { Check, Minus, Plus, User, UserPlus, Users, UsersRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { Preferences } from "@/entities/outing";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { useOutingStore } from "@/shared/store";
import { BeamSurface, RollingNumber } from "@/shared/ui";
import { OpenUIHeading } from "@/shared/ui/openui";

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
  const group = useOutingStore((s) => s.draft.group);
  const people = useOutingStore((s) => s.draft.people);
  const updateDraft = useOutingStore((s) => s.updateDraft);

  const dict = dictionaries[locale];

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

  const showStepper = group === "friends" || group === "family";

  return (
    <div className="space-y-6">
      <OpenUIHeading
        prefix={dict.participantsStep.titlePrefix}
        highlight={dict.participantsStep.titleHighlight}
        subtitle={dict.participantsStep.subtitle}
      />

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
                delay: 0.1 + idx * 0.045,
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

      {/* Apple-style Floating Number Switcher (Hidden for solo & couple) */}
      <AnimatePresence initial={false}>
        {showStepper && (
          <motion.div
            key="group-stepper"
            initial={{ opacity: 0, height: 0, filter: "blur(8px)", y: 8 }}
            animate={{ opacity: 1, height: "auto", filter: "blur(0px)", y: 0 }}
            exit={{ opacity: 0, height: 0, filter: "blur(6px)", y: -6 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <span className="text-[15px] font-medium text-muted">
                {dict.participantsStep.peopleCountLabel}
              </span>

              <div className="flex items-center gap-4">
                {/* Floating big Apple-style rolling number */}
                <div className="flex h-12 min-w-[3.2rem] items-center justify-center rounded-2xl bg-selected/80 px-3 text-[26px] font-bold text-accent shadow-xs">
                  <RollingNumber value={people} />
                </div>

                <BeamSurface rounded="full" className="w-auto">
                  <div className="flex items-center gap-1.5 px-2 py-1">
                    <button
                      type="button"
                      aria-label="Decrease participants"
                      disabled={people <= 2}
                      onClick={() => updateDraft({ people: Math.max(2, people - 1) })}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Minus className="h-4 w-4" />
                    </button>

                    <input
                      type="number"
                      min={2}
                      max={99}
                      value={people}
                      onChange={(e) => {
                        const parsed = Number.parseInt(e.target.value, 10);
                        if (!Number.isNaN(parsed)) {
                          updateDraft({ people: Math.min(99, Math.max(2, parsed)) });
                        }
                      }}
                      aria-label={dict.participantsStep.peopleCountLabel}
                      className="w-12 bg-transparent text-center text-[17px] font-bold tabular-nums text-foreground focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />

                    <button
                      type="button"
                      aria-label="Increase participants"
                      disabled={people >= 99}
                      onClick={() => updateDraft({ people: Math.min(99, people + 1) })}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </BeamSurface>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
