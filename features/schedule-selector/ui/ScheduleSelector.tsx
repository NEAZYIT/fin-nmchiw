"use client";

import {
  Calendar,
  CalendarDays,
  CalendarRange,
  Check,
  Clock,
  Minus,
  Moon,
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

export function ScheduleSelector() {
  const locale = useOutingStore((s) => s.locale);
  const date = useOutingStore((s) => s.draft.date);
  const startTime = useOutingStore((s) => s.draft.startTime);
  const durationMinutes = useOutingStore((s) => s.draft.durationMinutes);
  const updateDraft = useOutingStore((s) => s.updateDraft);

  const [mode, setMode] = useState<"auto" | "manual">("auto");
  const [selectedPreset, setSelectedPreset] = useState<DayPreset>("today");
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

        {/* Auto / Manuel Toggle */}
        <div className="inline-flex rounded-full border border-border bg-surface p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode("auto")}
            className={cn(
              "rounded-full px-3.5 py-1.5 transition-colors cursor-pointer",
              mode === "auto"
                ? "bg-foreground text-background"
                : "text-muted hover:text-foreground"
            )}
          >
            {locale === "darija" ? "سريع" : "Rapide"}
          </button>
          <button
            type="button"
            onClick={() => setMode("manual")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors cursor-pointer",
              mode === "manual"
                ? "bg-foreground text-background"
                : "text-muted hover:text-foreground"
            )}
          >
            <SlidersHorizontal className="h-3 w-3" />
            <span>{locale === "darija" ? "يدوي" : "Manuel"}</span>
          </button>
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

            {/* Row 3: Duration (2x2 on small, 2x2 or generous wrap so Toute la journée never clips) */}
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
            className="grid grid-cols-1 gap-3.5 sm:grid-cols-3"
          >
            <BeamSurface rounded="2xl">
              <label className="flex flex-col gap-1.5 px-4 py-3 text-xs font-medium text-muted">
                <span>Date</span>
                <input
                  type="date"
                  min={minDate}
                  value={activeDate}
                  onChange={(e) => {
                    if (e.target.value) updateDraft({ date: e.target.value });
                  }}
                  className="bg-transparent text-[15px] font-semibold text-foreground focus:outline-none cursor-pointer"
                />
              </label>
            </BeamSurface>

            <BeamSurface rounded="2xl">
              <label className="flex flex-col gap-1.5 px-4 py-3 text-xs font-medium text-muted">
                <span>Heure</span>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => {
                    if (e.target.value) updateDraft({ startTime: e.target.value });
                  }}
                  className="bg-transparent text-[15px] font-semibold text-foreground focus:outline-none cursor-pointer"
                />
              </label>
            </BeamSurface>

            <BeamSurface rounded="2xl">
              <div
                onWheel={(e) => {
                  e.preventDefault();
                  const delta = e.deltaY < 0 ? 60 : -60;
                  updateDraft({
                    durationMinutes: Math.min(720, Math.max(60, durationMinutes + delta)),
                  });
                }}
                onPointerDown={(e) => {
                  if ((e.target as HTMLElement).closest("button, input")) return;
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
                className="flex flex-col gap-1.5 px-4 py-2.5 select-none cursor-ns-resize"
              >
                <span className="text-xs font-medium text-muted">
                  {locale === "darija" ? "المدة (ساعات)" : "Durée (glisser / scroll)"}
                </span>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-label="Moins"
                    onClick={() =>
                      updateDraft({
                        durationMinutes: Math.max(60, durationMinutes - 60),
                      })
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-foreground hover:bg-selected cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <div className="flex items-baseline gap-1 text-[18px] font-bold text-accent">
                    <RollingNumber
                      value={Math.max(1, Math.round(durationMinutes / 60))}
                    />
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={Math.max(1, Math.round(durationMinutes / 60))}
                      onPointerDown={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        const hrs = Number.parseInt(e.target.value, 10);
                        if (!Number.isNaN(hrs)) {
                          updateDraft({
                            durationMinutes: Math.min(720, Math.max(60, hrs * 60)),
                          });
                        }
                      }}
                      aria-label="Durée en heures"
                      className="w-10 rounded-lg border border-border bg-surface/60 text-center text-sm font-bold text-foreground focus:border-accent focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <span className="text-xs text-muted">h</span>
                  </div>
                  <button
                    type="button"
                    aria-label="Plus"
                    onClick={() =>
                      updateDraft({
                        durationMinutes: Math.min(720, durationMinutes + 60),
                      })
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-foreground hover:bg-selected cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </BeamSurface>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
