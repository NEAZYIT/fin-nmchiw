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
  getCasablancaNow,
  isSlotInPastForDate,
  resolveDayPresetDate,
  SLOT_START_TIMES,
  type DayPreset,
  type SlotPreset,
} from "@/shared/lib/time";
import { useOutingStore } from "@/shared/store";
import { BeamSurface } from "@/shared/ui";
import { OpenUIHeading } from "@/shared/ui/openui";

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
  const date = useOutingStore((s) => s.draft.date);
  const startTime = useOutingStore((s) => s.draft.startTime);
  const durationMinutes = useOutingStore((s) => s.draft.durationMinutes);
  const updateDraft = useOutingStore((s) => s.updateDraft);

  const dict = dictionaries[locale];

  const todayDate = useMemo(() => resolveDayPresetDate("today"), []);
  const tomorrowDate = useMemo(() => resolveDayPresetDate("tomorrow"), []);
  const weekendDate = useMemo(() => resolveDayPresetDate("weekend"), []);
  const minDate = useMemo(() => getCasablancaNow().date, []);

  const activeDate = date || todayDate;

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
      <OpenUIHeading
        prefix={dict.scheduleStep.titlePrefix}
        highlight={dict.scheduleStep.titleHighlight}
        subtitle={dict.scheduleStep.subtitle}
      />

      <motion.div
        initial={{ opacity: 0, filter: "blur(8px)", x: 14 }}
        animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
        transition={{ duration: 0.34, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-3.5"
      >
        {/* Row 1: Day presets */}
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
                  <span className="whitespace-nowrap text-[15px] font-semibold text-foreground">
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
                  <span className="whitespace-nowrap text-[15px] font-semibold text-foreground">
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

        {/* Row 3: Duration (never truncates) */}
        <div className="flex flex-wrap gap-3">
          {DURATION_OPTIONS.map((item) => {
            const active = durationMinutes === item.minutes;
            return (
              <BeamSurface
                key={item.key}
                active={active}
                rounded="2xl"
                className="group flex-1 min-w-[130px]"
              >
                <button
                  type="button"
                  onClick={() => updateDraft({ durationMinutes: item.minutes })}
                  aria-pressed={active}
                  className="relative flex min-h-[56px] w-full items-center justify-center gap-2 rounded-[15px] px-4 py-2.5 text-center cursor-pointer"
                >
                  <Clock
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-accent" : "text-muted"
                    )}
                  />
                  <span className="whitespace-nowrap text-[14px] font-semibold text-foreground">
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

        {/* Free Custom Date & Time Picker */}
        <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
          <BeamSurface rounded="2xl">
            <label className="flex min-h-[50px] items-center justify-between gap-3 px-4 py-2 text-xs font-medium text-muted">
              <span className="whitespace-nowrap">Date</span>
              <input
                type="date"
                min={minDate}
                value={activeDate}
                onChange={(e) => {
                  if (e.target.value) updateDraft({ date: e.target.value });
                }}
                className="bg-transparent text-sm font-semibold text-foreground focus:outline-none cursor-pointer"
              />
            </label>
          </BeamSurface>

          <BeamSurface rounded="2xl">
            <label className="flex min-h-[50px] items-center justify-between gap-3 px-4 py-2 text-xs font-medium text-muted">
              <span className="whitespace-nowrap">Heure</span>
              <input
                type="time"
                value={startTime}
                onChange={(e) => {
                  if (e.target.value) updateDraft({ startTime: e.target.value });
                }}
                className="bg-transparent text-sm font-semibold text-foreground focus:outline-none cursor-pointer"
              />
            </label>
          </BeamSurface>
        </div>
      </motion.div>
    </div>
  );
}
