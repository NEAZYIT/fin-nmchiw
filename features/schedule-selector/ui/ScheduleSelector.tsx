"use client";

import {
  Calendar,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronDown,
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
import { useEffect, useMemo, useState } from "react";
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

const DURATION_OPTIONS: Array<{
  minutes: number;
  key: "h2" | "h4" | "halfDay" | "fullDay";
}> = [
  { minutes: 120, key: "h2" },
  { minutes: 240, key: "h4" },
  { minutes: 360, key: "halfDay" },
  { minutes: 480, key: "fullDay" },
];

const QUICK_TIMES = [
  "09:00",
  "11:00",
  "14:00",
  "15:00",
  "17:00",
  "19:30",
  "21:00",
];

function getUpcomingDays(startIso: string, locale: "fr" | "darija") {
  const [y, m, d] = startIso.split("-").map(Number);
  const formatter = new Intl.DateTimeFormat(
    locale === "darija" ? "ar-MA" : "fr-FR",
    { weekday: "short", day: "numeric", month: "short" }
  );
  return Array.from({ length: 7 }).map((_, idx) => {
    const dt = new Date(Date.UTC(y, m - 1, d + idx));
    return {
      iso: dt.toISOString().slice(0, 10),
      label: formatter.format(dt),
    };
  });
}

export function ScheduleSelector() {
  const locale = useOutingStore((s) => s.locale);
  const date = useOutingStore((s) => s.draft.date);
  const startTime = useOutingStore((s) => s.draft.startTime);
  const durationMinutes = useOutingStore((s) => s.draft.durationMinutes);
  const updateDraft = useOutingStore((s) => s.updateDraft);

  const [mode, setMode] = useState<"auto" | "manual">("auto");
  const [selectedPreset, setSelectedPreset] = useState<DayPreset>("today");
  const [dayPickerOpen, setDayPickerOpen] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);
  const [editingDuration, setEditingDuration] = useState(false);
  const [durationDraft, setDurationDraft] = useState("");

  const dict = dictionaries[locale];

  const todayDate = useMemo(() => resolveDayPresetDate("today"), []);
  const tomorrowDate = useMemo(() => resolveDayPresetDate("tomorrow"), []);
  const weekendDate = useMemo(() => resolveDayPresetDate("weekend"), []);
  const minDate = useMemo(() => getCasablancaNow().date, []);
  const upcomingDays = useMemo(
    () => getUpcomingDays(minDate, locale),
    [minDate, locale]
  );

  const activeDate = date || todayDate;
  const activeDayLabel =
    upcomingDays.find((d) => d.iso === activeDate)?.label ?? activeDate;
  const currentHours = Math.max(1, Math.round(durationMinutes / 60));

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
    setSelectedPreset(preset);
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
                const active = selectedPreset === item.id;
                return (
                  <BeamSurface key={item.id} active={active} rounded="2xl" className="group">
                    <button
                      type="button"
                      onClick={() => handleSelectDay(item.id)}
                      aria-pressed={active}
                      className="relative flex min-h-[54px] w-full items-center gap-2.5 rounded-[15px] px-3.5 py-2 text-left cursor-pointer"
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
                      className="relative flex min-h-[54px] w-full items-center gap-2.5 rounded-[15px] px-3.5 py-2 text-left cursor-pointer disabled:cursor-not-allowed"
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

            {/* Row 3: Duration */}
            <div className="grid grid-cols-2 gap-3">
              {DURATION_OPTIONS.map((item) => {
                const active = durationMinutes === item.minutes;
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
                        <span className="absolute -right-2 -top-2 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-accent text-white shadow-sm">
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
            {/* 1. Morphing DayPicker (inspired by useLayouts day-picker) */}
            <BeamSurface rounded="2xl" active={dayPickerOpen}>
              <div className="p-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setDayPickerOpen((prev) => !prev);
                    setTimerOpen(false);
                  }}
                  className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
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
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-border/70 pt-3">
                        {upcomingDays.map((day) => {
                          const active = activeDate === day.iso;
                          return (
                            <button
                              key={day.iso}
                              type="button"
                              onClick={() => {
                                updateDraft({ date: day.iso });
                                setDayPickerOpen(false);
                              }}
                              className={cn(
                                "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                                active
                                  ? "bg-accent text-white"
                                  : "bg-surface text-foreground hover:bg-selected"
                              )}
                            >
                              {day.label}
                            </button>
                          );
                        })}
                        <input
                          type="date"
                          min={minDate}
                          value={activeDate}
                          onChange={(e) => {
                            if (e.target.value) {
                              updateDraft({ date: e.target.value });
                              setDayPickerOpen(false);
                            }
                          }}
                          aria-label="Date personnalisée"
                          className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-foreground focus:border-accent focus:outline-none cursor-pointer"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </BeamSurface>

            {/* 2. Morphing SetTimer (inspired by useLayouts set-timer) & Single-Number Durée */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <BeamSurface rounded="2xl" active={timerOpen}>
                <div className="p-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      setTimerOpen((prev) => !prev);
                      setDayPickerOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Clock className="h-4.5 w-4.5 text-accent" />
                      <span className="text-xs font-medium text-muted">
                        {locale === "darija" ? "الوقت" : "Heure"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-selected px-3 py-1 text-sm font-bold tabular-nums text-accent">
                        {startTime}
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
                        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
                          {QUICK_TIMES.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => {
                                updateDraft({ startTime: t });
                                setTimerOpen(false);
                              }}
                              className={cn(
                                "rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                                startTime === t
                                  ? "bg-accent text-white"
                                  : "bg-surface text-foreground hover:bg-selected"
                              )}
                            >
                              {t}
                            </button>
                          ))}
                          <input
                            type="time"
                            value={startTime}
                            onChange={(e) => {
                              if (e.target.value) updateDraft({ startTime: e.target.value });
                            }}
                            aria-label="Heure personnalisée"
                            className="rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-foreground focus:border-accent focus:outline-none cursor-pointer"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </BeamSurface>

              {/* 3. Single-Number Durée Card (No duplication) */}
              <BeamSurface rounded="2xl">
                <div
                  onWheel={(e) => {
                    if (editingDuration) return;
                    e.preventDefault();
                    const delta = e.deltaY < 0 ? 60 : -60;
                    updateDraft({
                      durationMinutes: Math.min(
                        720,
                        Math.max(60, durationMinutes + delta)
                      ),
                    });
                  }}
                  onPointerDown={(e) => {
                    if (
                      editingDuration ||
                      (e.target as HTMLElement).closest("button, input")
                    ) {
                      return;
                    }
                    const target = e.currentTarget;
                    target.setPointerCapture(e.pointerId);
                    const startY = e.clientY;
                    const startX = e.clientX;
                    const initial = durationMinutes;
                    const onMove = (ev: PointerEvent) => {
                      const diff =
                        Math.round((startY - ev.clientY + (ev.clientX - startX)) / 28) *
                        60;
                      updateDraft({
                        durationMinutes: Math.min(720, Math.max(60, initial + diff)),
                      });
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
                  className="flex min-h-[60px] items-center justify-between gap-2 px-3.5 py-2.5 select-none"
                >
                  <span className="text-xs font-medium text-muted">
                    {locale === "darija" ? "المدة" : "Durée"}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Moins"
                      disabled={currentHours <= 1}
                      onClick={() =>
                        updateDraft({
                          durationMinutes: Math.max(60, durationMinutes - 60),
                        })
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-foreground hover:bg-selected disabled:opacity-35 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>

                    <div
                      onDoubleClick={() => {
                        setDurationDraft(String(currentHours));
                        setEditingDuration(true);
                      }}
                      title={
                        locale === "darija"
                          ? "كليكي جوج مرات باش تكتب السوايع"
                          : "Double-cliquez pour saisir"
                      }
                      className="group flex items-baseline gap-1 rounded-xl px-2 py-0.5 hover:bg-selected/60 cursor-ns-resize"
                    >
                      {editingDuration ? (
                        <input
                          type="number"
                          min={1}
                          max={12}
                          autoFocus
                          value={durationDraft}
                          onChange={(e) => setDurationDraft(e.target.value)}
                          onBlur={() => {
                            const hrs = Number.parseInt(durationDraft, 10);
                            if (!Number.isNaN(hrs)) {
                              updateDraft({
                                durationMinutes: Math.min(
                                  720,
                                  Math.max(60, hrs * 60)
                                ),
                              });
                            }
                            setEditingDuration(false);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              (e.target as HTMLInputElement).blur();
                            }
                            if (e.key === "Escape") setEditingDuration(false);
                          }}
                          aria-label="Durée en heures"
                          className="w-12 rounded-lg border border-accent bg-background text-center text-[18px] font-bold text-accent focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />
                      ) : (
                        <span className="inline-flex items-baseline gap-1 text-[20px] font-bold text-accent border-b border-dashed border-transparent group-hover:border-accent/45">
                          <RollingNumber value={currentHours} />
                          <Pencil className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-80 self-center" />
                        </span>
                      )}
                      <span className="text-xs font-semibold text-muted">h</span>
                    </div>

                    <button
                      type="button"
                      aria-label="Plus"
                      disabled={currentHours >= 12}
                      onClick={() =>
                        updateDraft({
                          durationMinutes: Math.min(720, durationMinutes + 60),
                        })
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-foreground hover:bg-selected disabled:opacity-35 cursor-pointer"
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
    </div>
  );
}
