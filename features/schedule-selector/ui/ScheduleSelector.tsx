"use client";

import {
  Calendar,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  Moon,
  Pencil,
  Plus,
  SlidersHorizontal,
  Sun,
  Sunrise,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { OUTING_CONFIG } from "@/shared/config/outing-config";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import {
  getCasablancaNow,
  isSlotInPastForDate,
  resolveDayPresetDate,
  type DayPreset,
  type SlotPreset,
} from "@/shared/lib/time";
import { useOutingStore } from "@/shared/store";
import { BeamSurface, RollingNumber } from "@/shared/ui";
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

const DURATION_OPTIONS = OUTING_CONFIG.duration.presets;
const MAX_DURATION_MINUTES = OUTING_CONFIG.duration.maxMinutes;
const SLOT_CONFIG = OUTING_CONFIG.schedule.slots;

const WEEKDAYS_FR = ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"] as const;
const WEEKDAYS_DARIJA = ["إث", "ثل", "أر", "خم", "جم", "سب", "أح"] as const;

const MIN_TIMER_MINUTES = OUTING_CONFIG.schedule.minHourMinutes;
const MAX_TIMER_MINUTES = OUTING_CONFIG.schedule.maxHourMinutes;
const MIN_TIMER_HOUR = Math.floor(MIN_TIMER_MINUTES / 60);
const MAX_TIMER_HOUR = Math.floor(MAX_TIMER_MINUTES / 60);
const TIMER_HOURS = Array.from(
  { length: MAX_TIMER_HOUR - MIN_TIMER_HOUR + 1 },
  (_, idx) => idx + MIN_TIMER_HOUR
);
const TIMER_MINUTES = [0, 15, 30, 45] as const;

function parseIsoYearMonth(iso: string, fallbackIso: string): {
  year: number;
  month: number;
} {
  const source = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : fallbackIso;
  const [y, m] = source.split("-").map(Number);
  return { year: y, month: m - 1 };
}

function formatDayLabel(iso: string, locale: "fr" | "darija"): string {
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return iso;
  const [y, m, d] = parts;
  return new Intl.DateTimeFormat(locale === "darija" ? "ar-MA" : "fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function formatMonthHeading(
  year: number,
  month: number,
  locale: "fr" | "darija"
): string {
  const formatted = new Intl.DateTimeFormat(
    locale === "darija" ? "ar-MA" : "fr-FR",
    { month: "long", year: "numeric", timeZone: "UTC" }
  ).format(new Date(Date.UTC(year, month, 1)));
  if (locale === "fr" && formatted.length > 0) {
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  }
  return formatted;
}

function buildCalendarCells(
  year: number,
  month: number
): Array<{ iso: string; day: number } | null> {
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const leadingBlanks = (firstWeekday + 6) % 7; // Monday = 0 ... Sunday = 6
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  const cells: Array<{ iso: string; day: number } | null> = Array.from(
    { length: leadingBlanks },
    () => null
  );
  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
    cells.push({ iso, day });
  }
  return cells;
}

function parseStartTime(value: string): {
  hour: number;
  minute: number;
  totalMinutes: number;
} | null {
  if (!/^\d{2}:\d{2}$/.test(value)) {
    return null;
  }
  const [hStr, mStr] = value.split(":");
  const h = Number.parseInt(hStr ?? "", 10);
  const m = Number.parseInt(mStr ?? "", 10);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  const clamped = Math.min(
    MAX_TIMER_MINUTES,
    Math.max(MIN_TIMER_MINUTES, h * 60 + m)
  );
  return {
    hour: Math.floor(clamped / 60),
    minute: clamped % 60,
    totalMinutes: clamped,
  };
}

function formatTimeHHMM(totalMinutes: number): string {
  const clamped = Math.min(
    MAX_TIMER_MINUTES,
    Math.max(MIN_TIMER_MINUTES, totalMinutes)
  );
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function formatDurationSummary(minutes: number): string {
  if (minutes <= 0) return "—";
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, "0")}`;
}

export function ScheduleSelector() {
  const locale = useOutingStore((s) => s.locale);
  const date = useOutingStore((s) => s.draft.date);
  const startTime = useOutingStore((s) => s.draft.startTime);
  const durationMinutes = useOutingStore((s) => s.draft.durationMinutes);
  const updateDraft = useOutingStore((s) => s.updateDraft);

  const [mode, setMode] = useState<"auto" | "manual">("auto");
  const [selectedPreset, setSelectedPreset] = useState<DayPreset | null>(null);
  const [dayPickerOpen, setDayPickerOpen] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);
  const [editingDuration, setEditingDuration] = useState(false);
  const [durationDraft, setDurationDraft] = useState("");
  const durationInputRef = useRef<HTMLInputElement>(null);

  const dict = dictionaries[locale];

  const todayDate = useMemo(() => resolveDayPresetDate("today"), []);
  const tomorrowDate = useMemo(() => resolveDayPresetDate("tomorrow"), []);
  const weekendDate = useMemo(() => resolveDayPresetDate("weekend"), []);
  const minDate = useMemo(() => getCasablancaNow().date, []);

  const dayDateMap = useMemo<Record<DayPreset, string>>(
    () => ({
      today: todayDate,
      tomorrow: tomorrowDate,
      weekend: weekendDate,
    }),
    [todayDate, tomorrowDate, weekendDate]
  );

  const activePreset: DayPreset | null = useMemo(() => {
    if (!date) return null;
    if (selectedPreset && dayDateMap[selectedPreset] === date) {
      return selectedPreset;
    }
    return DAY_OPTIONS.find((opt) => dayDateMap[opt.id] === date)?.id ?? null;
  }, [date, selectedPreset, dayDateMap]);

  const activeDate = date || "";
  const [calendarMonth, setCalendarMonth] = useState<{
    year: number;
    month: number;
  }>(() => parseIsoYearMonth(activeDate || minDate, minDate));

  const activeDayLabel = useMemo(
    () =>
      activeDate
        ? formatDayLabel(activeDate, locale)
        : locale === "darija"
          ? "ختار النهار"
          : "Choisir",
    [activeDate, locale]
  );
  const hasDuration = durationMinutes > 0;
  const currentHours = hasDuration
    ? Math.max(1, Math.round(durationMinutes / 60))
    : null;

  const minYearMonth = useMemo(
    () => parseIsoYearMonth(minDate, minDate),
    [minDate]
  );
  const canGoPrevMonth =
    calendarMonth.year > minYearMonth.year ||
    (calendarMonth.year === minYearMonth.year &&
      calendarMonth.month > minYearMonth.month);

  const calendarCells = useMemo(
    () => buildCalendarCells(calendarMonth.year, calendarMonth.month),
    [calendarMonth.year, calendarMonth.month]
  );
  const weekdayHeaders = locale === "darija" ? WEEKDAYS_DARIJA : WEEKDAYS_FR;
  const parsedTime = useMemo(() => parseStartTime(startTime), [startTime]);

  useEffect(() => {
    if (editingDuration && durationInputRef.current) {
      durationInputRef.current.focus();
      durationInputRef.current.select();
    }
  }, [editingDuration]);

  const selectDateWithTimeCheck = (nextDate: string) => {
    if (!startTime) {
      updateDraft({ date: nextDate });
      return;
    }
    const currentSlot = (Object.keys(SLOT_CONFIG) as SlotPreset[]).find(
      (k) => SLOT_CONFIG[k].time === startTime
    );
    if (currentSlot && isSlotInPastForDate(nextDate, currentSlot)) {
      updateDraft({ date: nextDate, startTime: "" });
      return;
    }
    const parsed = parseStartTime(startTime);
    if (parsed && nextDate === todayDate) {
      const now = getCasablancaNow();
      if (
        parsed.totalMinutes <=
        now.minutesSinceMidnight + OUTING_CONFIG.schedule.slotLeadBufferMinutes
      ) {
        updateDraft({ date: nextDate, startTime: "" });
        return;
      }
    }
    updateDraft({ date: nextDate });
  };

  const handleSelectDay = (preset: DayPreset) => {
    setSelectedPreset(preset);
    selectDateWithTimeCheck(dayDateMap[preset]);
  };

  const shiftCalendarMonth = (delta: number) => {
    setCalendarMonth((prev) => {
      const shifted = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return {
        year: shifted.getUTCFullYear(),
        month: shifted.getUTCMonth(),
      };
    });
  };

  const commitDurationDraft = () => {
    const hrs = Number.parseInt(durationDraft, 10);
    if (!Number.isNaN(hrs)) {
      updateDraft({
        durationMinutes: Math.min(MAX_DURATION_MINUTES, Math.max(60, hrs * 60)),
      });
    }
    setEditingDuration(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <OpenUIHeading
          prefix={dict.scheduleStep.titlePrefix}
          highlight={dict.scheduleStep.titleHighlight}
          subtitle={dict.scheduleStep.subtitle}
        />

        {/* Smooth Sliding Blue Rapide / Manuel Toggle */}
        <div className="relative inline-flex rounded-full border border-border bg-surface p-1 text-xs font-semibold">
          {(["auto", "manual"] as const).map((item) => {
            const active = mode === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setMode(item)}
                className={cn(
                  "relative z-10 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 transition-colors cursor-pointer",
                  active ? "text-white" : "text-muted hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="schedule-mode-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-accent shadow-xs"
                  />
                )}
                {item === "manual" && <SlidersHorizontal className="h-3 w-3" />}
                <span>
                  {item === "auto"
                    ? locale === "darija"
                      ? "سريع"
                      : "Rapide"
                    : locale === "darija"
                      ? "يدوي"
                      : "Manuel"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {mode === "auto" ? (
          <motion.div
            key="auto"
            initial={{ opacity: 0, filter: "blur(6px)", y: 6 }}
            animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
            exit={{ opacity: 0, filter: "blur(6px)", y: -6 }}
            transition={{ duration: 0.24 }}
            className="space-y-3"
          >
            {/* Row 1: Day presets */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {DAY_OPTIONS.map((item) => {
                const Icon = item.icon;
                const active = Boolean(date) && activePreset === item.id;
                return (
                  <BeamSurface key={item.id} active={active} rounded="2xl" className="group">
                    <button
                      type="button"
                      onClick={() => handleSelectDay(item.id)}
                      aria-pressed={active}
                      className="relative flex min-h-[54px] w-full items-center gap-2.5 rounded-[15px] px-3.5 py-2 text-start cursor-pointer"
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
                        <span className="absolute -end-2 -top-2 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  </BeamSurface>
                );
              })}
            </div>

            {/* Row 2: Time of day */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {SLOT_OPTIONS.map((item) => {
                const Icon = item.icon;
                const slotTime = SLOT_CONFIG[item.id].time;
                const disabled = Boolean(date) && isSlotInPastForDate(date, item.id);
                const active = Boolean(startTime) && startTime === slotTime && !disabled;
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
                      className="relative flex min-h-[54px] w-full items-center gap-2.5 rounded-[15px] px-3.5 py-2 text-start cursor-pointer disabled:cursor-not-allowed"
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
                        <span className="absolute -end-2 -top-2 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  </BeamSurface>
                );
              })}
            </div>

            {/* Row 3: Duration */}
            <div className="grid grid-cols-2 gap-3">
              {DURATION_OPTIONS.map((item) => {
                const active = durationMinutes > 0 && durationMinutes === item.minutes;
                return (
                  <BeamSurface key={item.key} active={active} rounded="2xl" className="group">
                    <button
                      type="button"
                      onClick={() => updateDraft({ durationMinutes: item.minutes })}
                      aria-pressed={active}
                      className="relative flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[15px] px-4 py-2 text-center cursor-pointer"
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
                        <span className="absolute -end-2 -top-2 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  </BeamSurface>
                );
              })}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="manual"
            initial={{ opacity: 0, filter: "blur(6px)", y: 6 }}
            animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
            exit={{ opacity: 0, filter: "blur(6px)", y: -6 }}
            transition={{ duration: 0.24 }}
            className="space-y-3.5"
          >
            {/* 1. Morphing DayPicker with Custom Interactive Month Grid Calendar */}
            <BeamSurface rounded="2xl" active={dayPickerOpen}>
              <div className="p-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setDayPickerOpen((prev) => {
                      const next = !prev;
                      if (next) {
                        setCalendarMonth(parseIsoYearMonth(activeDate || minDate, minDate));
                      }
                      return next;
                    });
                    setTimerOpen(false);
                  }}
                  aria-expanded={dayPickerOpen}
                  className="flex w-full items-center justify-between gap-3 text-start cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Calendar className="h-4.5 w-4.5 text-accent" />
                    <span className="text-xs font-medium text-muted">
                      {locale === "darija" ? "النهار" : "Date"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-selected px-3 py-1 text-sm font-bold text-accent">
                      {activeDayLabel}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-muted transition-transform duration-200",
                        dayPickerOpen && "rotate-180"
                      )}
                    />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {dayPickerOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, filter: "blur(6px)" }}
                      animate={{ opacity: 1, height: "auto", filter: "blur(0px)" }}
                      exit={{ opacity: 0, height: 0, filter: "blur(6px)" }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 border-t border-border/70 pt-3">
                        <div className="rounded-2xl border border-border/80 bg-surface/80 p-3 dark:bg-[#141412]/90">
                          {/* Month Header */}
                          <div className="mb-2.5 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              disabled={!canGoPrevMonth}
                              onClick={() => shiftCalendarMonth(-1)}
                              aria-label={
                                locale === "darija" ? "الشهر السابق" : "Mois précédent"
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-selected hover:text-accent disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer dark:bg-[#1d1d1a]"
                            >
                              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
                            </button>

                            <span className="text-sm font-bold tracking-tight text-foreground">
                              {formatMonthHeading(
                                calendarMonth.year,
                                calendarMonth.month,
                                locale
                              )}
                            </span>

                            <button
                              type="button"
                              onClick={() => shiftCalendarMonth(1)}
                              aria-label={
                                locale === "darija" ? "الشهر الجاي" : "Mois suivant"
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-selected hover:text-accent cursor-pointer dark:bg-[#1d1d1a]"
                            >
                              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                            </button>
                          </div>

                          {/* Weekday Headers (Lu..Di / إث..أح) */}
                          <div className="mb-1 grid grid-cols-7 gap-1">
                            {weekdayHeaders.map((dayName) => (
                              <span
                                key={dayName}
                                className="py-1 text-center text-[11px] font-semibold text-muted select-none"
                              >
                                {dayName}
                              </span>
                            ))}
                          </div>

                          {/* Tappable Day Grid */}
                          <div className="grid grid-cols-7 gap-1">
                            {calendarCells.map((cell, idx) => {
                              if (!cell) {
                                return (
                                  <div
                                    key={`blank-${idx}`}
                                    aria-hidden="true"
                                    className="h-9"
                                  />
                                );
                              }

                              const isPast = cell.iso < minDate;
                              const isToday = cell.iso === minDate;
                              const isSelected = Boolean(date) && cell.iso === date;

                              return (
                                <button
                                  key={cell.iso}
                                  type="button"
                                  disabled={isPast}
                                  aria-pressed={isSelected}
                                  aria-current={isToday ? "date" : undefined}
                                  aria-label={formatDayLabel(cell.iso, locale)}
                                  onClick={() => {
                                    setSelectedPreset(null);
                                    selectDateWithTimeCheck(cell.iso);
                                    setDayPickerOpen(false);
                                  }}
                                  className={cn(
                                    "relative flex h-9 w-full items-center justify-center rounded-xl text-xs font-semibold tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                                    isPast
                                      ? "text-muted/40 opacity-35 cursor-not-allowed"
                                      : isSelected
                                        ? cn(
                                            "bg-accent text-white font-bold shadow-xs cursor-pointer",
                                            isToday &&
                                              "ring-2 ring-accent/40 ring-offset-2 ring-offset-background dark:ring-offset-[#141412]"
                                          )
                                        : isToday
                                          ? "ring-[1.5px] ring-accent/75 bg-selected/55 text-accent font-bold hover:bg-selected cursor-pointer"
                                          : "text-foreground hover:bg-selected hover:text-accent cursor-pointer"
                                  )}
                                >
                                  {cell.day}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </BeamSurface>

            {/* 2. Morphing SetTimer (Custom Hour + Minute Picker + -15m / +15m) & Durée */}
            <div className="grid grid-cols-1 items-start gap-3.5 sm:grid-cols-2">
              <BeamSurface rounded="2xl" active={timerOpen}>
                <div className="p-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      setTimerOpen((prev) => !prev);
                      setDayPickerOpen(false);
                    }}
                    aria-expanded={timerOpen}
                    className="flex w-full items-center justify-between gap-3 text-start cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Clock className="h-4.5 w-4.5 text-accent" />
                      <span className="text-xs font-medium text-muted">
                        {locale === "darija" ? "الوقت" : "Heure"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-selected px-3 py-1 text-sm font-bold tabular-nums text-accent">
                        {startTime || (locale === "darija" ? "ختار الوقت" : "Choisir")}
                      </span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 text-muted transition-transform duration-200",
                          timerOpen && "rotate-180"
                        )}
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {timerOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, filter: "blur(6px)" }}
                        animate={{ opacity: 1, height: "auto", filter: "blur(0px)" }}
                        exit={{ opacity: 0, height: 0, filter: "blur(6px)" }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="mt-3 space-y-3 border-t border-border/70 pt-3">
                          {/* -15m / Live Time / +15m Bar */}
                          <div className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-surface/80 p-1.5 dark:bg-[#141412]/90">
                            <button
                              type="button"
                              disabled={!parsedTime || parsedTime.totalMinutes <= MIN_TIMER_MINUTES}
                              onClick={() =>
                                parsedTime &&
                                updateDraft({
                                  startTime: formatTimeHHMM(
                                    parsedTime.totalMinutes - 15
                                  ),
                                })
                              }
                              aria-label="-15 minutes"
                              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums text-foreground transition-colors hover:bg-selected hover:text-accent disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                            >
                              -15m
                            </button>

                            <span className="text-sm font-bold tabular-nums text-accent">
                              {parsedTime ? formatTimeHHMM(parsedTime.totalMinutes) : "—"}
                            </span>

                            <button
                              type="button"
                              disabled={!parsedTime || parsedTime.totalMinutes >= MAX_TIMER_MINUTES}
                              onClick={() =>
                                parsedTime &&
                                updateDraft({
                                  startTime: formatTimeHHMM(
                                    parsedTime.totalMinutes + 15
                                  ),
                                })
                              }
                              aria-label="+15 minutes"
                              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums text-foreground transition-colors hover:bg-selected hover:text-accent disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                            >
                              +15m
                            </button>
                          </div>

                          {/* Hours (08..23) */}
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-medium text-muted">
                              {locale === "darija" ? "الساعة" : "Heures"}
                            </p>
                            <div className="grid grid-cols-4 gap-1.5">
                              {TIMER_HOURS.map((hour) => {
                                const active = parsedTime !== null && parsedTime.hour === hour;
                                return (
                                  <button
                                    key={hour}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => {
                                      const baseMinute = parsedTime?.minute ?? 0;
                                      const maxLastHourMinute = MAX_TIMER_MINUTES % 60;
                                      const clampedMinute =
                                        hour === MAX_TIMER_HOUR &&
                                        baseMinute > maxLastHourMinute
                                          ? maxLastHourMinute
                                          : baseMinute;
                                      updateDraft({
                                        startTime: formatTimeHHMM(
                                          hour * 60 + clampedMinute
                                        ),
                                      });
                                    }}
                                    className={cn(
                                      "h-8 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                                      active
                                        ? "bg-accent text-white shadow-xs"
                                        : "bg-surface text-foreground hover:bg-selected hover:text-accent dark:bg-[#141412]/90"
                                    )}
                                  >
                                    {String(hour).padStart(2, "0")}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Minutes (:00, :15, :30, :45) */}
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-medium text-muted">
                              {locale === "darija" ? "الدقائق" : "Minutes"}
                            </p>
                            <div className="grid grid-cols-4 gap-1.5">
                              {TIMER_MINUTES.map((minute) => {
                                const candidateTotal =
                                  (parsedTime?.hour ?? MIN_TIMER_HOUR) * 60 + minute;
                                const disabled =
                                  parsedTime === null ||
                                  candidateTotal < MIN_TIMER_MINUTES ||
                                  candidateTotal > MAX_TIMER_MINUTES;
                                const active =
                                  parsedTime !== null &&
                                  parsedTime.minute === minute &&
                                  !disabled;

                                return (
                                  <button
                                    key={minute}
                                    type="button"
                                    disabled={disabled}
                                    aria-pressed={active}
                                    onClick={() =>
                                      updateDraft({
                                        startTime: formatTimeHHMM(candidateTotal),
                                      })
                                    }
                                    className={cn(
                                      "h-8 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed",
                                      active
                                        ? "bg-accent text-white shadow-xs"
                                        : "bg-surface text-foreground hover:bg-selected hover:text-accent dark:bg-[#141412]/90"
                                    )}
                                  >
                                    :{String(minute).padStart(2, "0")}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </BeamSurface>

              {/* 3. Single-Number Durée Card (Double-click edit + >4px drag threshold) */}
              <BeamSurface rounded="2xl">
                <div
                  onWheel={(e) => {
                    if (editingDuration) return;
                    e.preventDefault();
                    const base = durationMinutes > 0 ? durationMinutes : 0;
                    const delta = e.deltaY < 0 ? 60 : -60;
                    updateDraft({
                      durationMinutes: Math.min(
                        MAX_DURATION_MINUTES,
                        Math.max(60, base + delta)
                      ),
                    });
                  }}
                  onPointerDown={(e) => {
                    if (
                      editingDuration ||
                      e.button !== 0 ||
                      (e.target as HTMLElement).closest("button, input")
                    ) {
                      return;
                    }
                    const target = e.currentTarget;
                    const pointerId = e.pointerId;
                    const startY = e.clientY;
                    const startX = e.clientX;
                    const initial = durationMinutes > 0 ? durationMinutes : 60;
                    let isDragging = false;
                    let lastApplied = durationMinutes;

                    const onMove = (ev: PointerEvent) => {
                      if (ev.pointerId !== pointerId) return;
                      const dx = ev.clientX - startX;
                      const dy = startY - ev.clientY;
                      if (!isDragging) {
                        if (Math.hypot(dx, dy) <= 4) return;
                        isDragging = true;
                        try {
                          target.setPointerCapture(pointerId);
                        } catch {
                          // Pointer already released
                        }
                      }
                      const deltaPx = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
                      const steps = Math.round(deltaPx / 24);
                      if (steps === 0 && durationMinutes <= 0) return;
                      const nextMinutes = Math.min(
                        MAX_DURATION_MINUTES,
                        Math.max(60, initial + steps * 60)
                      );
                      if (nextMinutes !== lastApplied) {
                        lastApplied = nextMinutes;
                        updateDraft({ durationMinutes: nextMinutes });
                      }
                    };

                    const cleanup = (ev: PointerEvent) => {
                      if (ev.pointerId !== pointerId) return;
                      if (isDragging && target.hasPointerCapture(pointerId)) {
                        try {
                          target.releasePointerCapture(pointerId);
                        } catch {
                          // Ignore if already released
                        }
                      }
                      window.removeEventListener("pointermove", onMove);
                      window.removeEventListener("pointerup", cleanup);
                      window.removeEventListener("pointercancel", cleanup);
                    };

                    window.addEventListener("pointermove", onMove);
                    window.addEventListener("pointerup", cleanup);
                    window.addEventListener("pointercancel", cleanup);
                  }}
                  className="flex min-h-[60px] items-center justify-between gap-2 px-3.5 py-2.5 select-none"
                >
                  <span className="text-xs font-medium text-muted">
                    {locale === "darija" ? "المدة" : "Durée"}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Moins"
                      disabled={currentHours === null || currentHours <= 1}
                      onClick={() =>
                        updateDraft({
                          durationMinutes: Math.max(60, durationMinutes - 60),
                        })
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-foreground hover:bg-selected disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>

                    <div
                      onDoubleClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setDurationDraft(currentHours !== null ? String(currentHours) : "");
                        setEditingDuration(true);
                      }}
                      title={
                        locale === "darija"
                          ? "كليكي جوج مرات باش تكتب السوايع"
                          : "Double-cliquez pour saisir"
                      }
                      className="group flex items-baseline gap-1 rounded-xl px-2 py-0.5 hover:bg-selected/60 touch-none cursor-grab active:cursor-grabbing"
                    >
                      {editingDuration ? (
                        <input
                          ref={durationInputRef}
                          type="number"
                          min={1}
                          max={MAX_DURATION_MINUTES / 60}
                          autoFocus
                          value={durationDraft}
                          onChange={(e) => setDurationDraft(e.target.value)}
                          onBlur={commitDurationDraft}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              commitDurationDraft();
                            }
                            if (e.key === "Escape") {
                              setEditingDuration(false);
                            }
                          }}
                          aria-label="Durée en heures"
                          className="w-12 select-text rounded-lg border border-accent bg-background text-center text-[18px] font-bold text-accent focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />
                      ) : (
                        <span className="inline-flex items-baseline gap-1 text-[20px] font-bold text-accent border-b border-dashed border-transparent group-hover:border-accent/45">
                          {currentHours !== null ? <RollingNumber value={currentHours} /> : <span>—</span>}
                          <Pencil className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-80 self-center" />
                        </span>
                      )}
                      <span className="text-xs font-semibold text-muted">h</span>
                    </div>

                    <button
                      type="button"
                      aria-label="Plus"
                      disabled={currentHours !== null && currentHours >= MAX_DURATION_MINUTES / 60}
                      onClick={() =>
                        updateDraft({
                          durationMinutes: Math.min(
                            MAX_DURATION_MINUTES,
                            (durationMinutes > 0 ? durationMinutes : 0) + 60
                          ),
                        })
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-foreground hover:bg-selected disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </BeamSurface>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {Boolean(date && startTime && durationMinutes > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-selected px-4 py-3 text-sm">
          <span className="text-xs font-medium text-muted">
            {dict.scheduleStep.resolvedLabel}
          </span>
          <span className="font-semibold text-foreground">
            {formatDayLabel(date, locale)} · {startTime} · {formatDurationSummary(durationMinutes)}
          </span>
        </div>
      )}
    </div>
  );
}
