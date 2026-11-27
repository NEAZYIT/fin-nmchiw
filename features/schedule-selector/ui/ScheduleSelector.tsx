"use client";

import {
  Calendar,
  CalendarDays,
  CalendarRange,
  Check,
  Clock,
  Moon,
  Sun,
  Sunrise,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo } from "react";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import {
  isSlotInPastForDate,
  resolveDayPresetDate,
  SLOT_START_TIMES,
  type DayPreset,
  type SlotPreset,
} from "@/shared/lib/time";
import { useOutingStore } from "@/shared/store";
import { BeamSurface } from "@/shared/ui";
import { OpenUIAIPrompt } from "@/shared/ui/openui";

const DAY_OPTIONS: Array<{ id: DayPreset; icon: typeof Calendar }> = [
  { id: "today", icon: Calendar },
  { id: "tomorrow", icon: CalendarDays },
  { id: "weekend", icon: CalendarRange },
];

const SLOT_OPTIONS: Array<{ id: SlotPreset; icon: typeof Sun }> = [
  { id: "morning", icon: Sunrise },
  { id: "afternoon", icon: Sun },
  { id: "evening", icon: Moon },
];

const DURATION_OPTIONS: Array<{
  minutes: number;
  key: "h2" | "h4" | "halfDay" | "fullDay";
}> = [
  { minutes: 120, key: "h2" },
  { minutes: 240, key: "h4" },
  { minutes: 360, key: "halfDay" },
  { minutes: 480, key: "fullDay" },
];

export function ScheduleSelector() {
  const locale = useOutingStore((s) => s.locale);
  const city = useOutingStore((s) => s.draft.city);
  const people = useOutingStore((s) => s.draft.people);
  const date = useOutingStore((s) => s.draft.date);
  const startTime = useOutingStore((s) => s.draft.startTime);
  const durationMinutes = useOutingStore((s) => s.draft.durationMinutes);
  const updateDraft = useOutingStore((s) => s.updateDraft);

  const dict = dictionaries[locale];
  const cityName = city?.name ?? "Maroc";

  const todayDate = useMemo(() => resolveDayPresetDate("today"), []);
  const tomorrowDate = useMemo(() => resolveDayPresetDate("tomorrow"), []);
  const weekendDate = useMemo(() => resolveDayPresetDate("weekend"), []);

  const activeDate = date || todayDate;

  // Initialize default valid date/slot on first mount
  useEffect(() => {
    if (!date) {
      const defaultDate = isSlotInPastForDate(todayDate, "afternoon")
        ? tomorrowDate
        : todayDate;
      updateDraft({ date: defaultDate, startTime: SLOT_START_TIMES.afternoon.time });
    }
  }, [date, todayDate, tomorrowDate, updateDraft]);

  const dayDateMap: Record<DayPreset, string> = {
    today: todayDate,
    tomorrow: tomorrowDate,
    weekend: weekendDate,
  };

  const handleSelectDay = (preset: DayPreset) => {
    const nextDate = dayDateMap[preset];
    // If current slot is in the past for the chosen day, pick first available slot
    const currentSlot =
      (Object.keys(SLOT_START_TIMES) as SlotPreset[]).find(
        (k) => SLOT_START_TIMES[k].time === startTime
      ) ?? "afternoon";

    if (isSlotInPastForDate(nextDate, currentSlot)) {
      const nextValidSlot = (Object.keys(SLOT_START_TIMES) as SlotPreset[]).find(
        (k) => !isSlotInPastForDate(nextDate, k)
      );
      if (nextValidSlot) {
        updateDraft({
          date: nextDate,
          startTime: SLOT_START_TIMES[nextValidSlot].time,
        });
        return;
      }
      // All slots passed today -> fall back to tomorrow
      updateDraft({
        date: tomorrowDate,
        startTime: SLOT_START_TIMES.afternoon.time,
      });
      return;
    }

    updateDraft({ date: nextDate });
  };

  return (
    <div className="space-y-6">
      <OpenUIAIPrompt text={dict.scheduleStep.aiHint(cityName, people)} />

      <motion.div
        initial={{ opacity: 0, filter: "blur(10px)", x: 18 }}
        animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
        transition={{ duration: 0.36, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-2.5"
      >
        <h1 className="text-[36px] leading-[1.06] font-bold tracking-[-0.025em] text-foreground sm:text-[48px] lg:text-[54px]">
          {dict.scheduleStep.titlePrefix}{" "}
          <span className="text-accent">{dict.scheduleStep.titleHighlight}</span>
        </h1>
        <p className="text-[16px] leading-relaxed text-muted sm:text-[18px]">
          {dict.scheduleStep.subtitle}
        </p>
      </motion.div>

      <div className="space-y-3.5">
        {/* Row 1: Day */}
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3">
          {DAY_OPTIONS.map((item) => {
            const Icon = item.icon;
            const targetDate = dayDateMap[item.id];
            const active = activeDate === targetDate;
            return (
              <BeamSurface key={item.id} active={active} rounded="2xl" className="group">
                <button
                  type="button"
                  onClick={() => handleSelectDay(item.id)}
                  aria-pressed={active}
                  className="relative flex min-h-[58px] w-full items-center gap-2.5 rounded-[15px] px-3.5 py-2.5 text-left cursor-pointer"
                >
                  <Icon
                    className={cn(
                      "h-4.5 w-4.5 shrink-0",
                      active ? "text-accent" : "text-muted"
                    )}
                  />
                  <span className="truncate text-[15px] font-semibold text-foreground">
                    {dict.scheduleStep.days[item.id]}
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

        {/* Row 2: Time of day */}
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3">
          {SLOT_OPTIONS.map((item) => {
            const Icon = item.icon;
            const slotTime = SLOT_START_TIMES[item.id].time;
            const disabled = isSlotInPastForDate(activeDate, item.id);
            const active = startTime === slotTime && !disabled;
            return (
              <BeamSurface
                key={item.id}
                active={active}
                rounded="2xl"
                className={cn("group", disabled && "opacity-45")}
              >
                <button
                  type="button"
                  disabled={disabled}
                  title={disabled ? dict.scheduleStep.pastSlotHint : undefined}
                  onClick={() => updateDraft({ startTime: slotTime })}
                  aria-pressed={active}
                  className="relative flex min-h-[58px] w-full items-center gap-2.5 rounded-[15px] px-3.5 py-2.5 text-left cursor-pointer disabled:cursor-not-allowed"
                >
                  <Icon
                    className={cn(
                      "h-4.5 w-4.5 shrink-0",
                      active ? "text-accent" : "text-muted"
                    )}
                  />
                  <span className="truncate text-[15px] font-semibold text-foreground">
                    {dict.scheduleStep.slots[item.id]}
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

        {/* Row 3: Duration */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {DURATION_OPTIONS.map((item) => {
            const active = durationMinutes === item.minutes;
            return (
              <BeamSurface key={item.key} active={active} rounded="2xl" className="group">
                <button
                  type="button"
                  onClick={() => updateDraft({ durationMinutes: item.minutes })}
                  aria-pressed={active}
                  className="relative flex min-h-[56px] w-full items-center justify-center gap-2 rounded-[15px] px-3 py-2 text-center cursor-pointer"
                >
                  <Clock
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-accent" : "text-muted"
                    )}
                  />
                  <span className="truncate text-[14px] font-semibold text-foreground">
                    {dict.scheduleStep.durations[item.key]}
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
      </div>

      <p className="text-xs font-medium text-muted">
        {dict.scheduleStep.resolvedLabel}:{" "}
        <span className="font-semibold text-foreground">
          {activeDate} · {startTime}
        </span>
      </p>
    </div>
  );
}
