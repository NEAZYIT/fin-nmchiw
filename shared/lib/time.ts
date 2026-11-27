const CASABLANCA_TZ = "Africa/Casablanca";

export type DayPreset = "today" | "tomorrow" | "weekend";
export type SlotPreset = "morning" | "afternoon" | "evening";

export interface CasablancaNow {
  date: string; // YYYY-MM-DD
  minutesSinceMidnight: number;
  dayOfWeek: number; // 0 = Sun ... 6 = Sat
}

export function getCasablancaNow(): CasablancaNow {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CASABLANCA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    weekday: "short",
  }).formatToParts(now);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const year = get("year");
  const month = get("month");
  const day = get("day");
  const hour = Number(get("hour")) % 24;
  const minute = Number(get("minute"));
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  return {
    date: `${year}-${month}-${day}`,
    minutesSinceMidnight: hour * 60 + minute,
    dayOfWeek: weekdayMap[get("weekday")] ?? now.getDay(),
  };
}

function addDaysToIsoDate(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  return utc.toISOString().slice(0, 10);
}

export function resolveDayPresetDate(preset: DayPreset): string {
  const { date, dayOfWeek } = getCasablancaNow();
  if (preset === "today") return date;
  if (preset === "tomorrow") return addDaysToIsoDate(date, 1);
  // Weekend: upcoming Saturday (or today if Saturday/Sunday)
  if (dayOfWeek === 6 || dayOfWeek === 0) return date;
  const daysUntilSaturday = (6 - dayOfWeek + 7) % 7;
  return addDaysToIsoDate(date, daysUntilSaturday);
}

export const SLOT_START_TIMES: Record<SlotPreset, { time: string; minutes: number }> = {
  morning: { time: "09:30", minutes: 9 * 60 + 30 },
  afternoon: { time: "15:00", minutes: 15 * 60 },
  evening: { time: "19:30", minutes: 19 * 60 + 30 },
};

export function isSlotInPastForDate(date: string, slot: SlotPreset): boolean {
  const now = getCasablancaNow();
  if (date > now.date) return false;
  if (date < now.date) return true;
  return SLOT_START_TIMES[slot].minutes <= now.minutesSinceMidnight + 15;
}
