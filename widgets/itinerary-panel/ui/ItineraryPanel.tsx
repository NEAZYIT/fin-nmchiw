"use client";

import {
  ChevronRight,
  Clock,
  Coffee,
  Landmark,
  MapPin,
  RotateCcw,
  Tag,
  Utensils,
} from "lucide-react";
import { motion } from "motion/react";
import type { Place, Plan } from "@/entities/outing";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { centimesToMad } from "@/shared/lib/money";
import { useOutingStore } from "@/shared/store";
import { BeamSurface, Button } from "@/shared/ui";

interface ItineraryPanelProps {
  plan: Plan;
  selectedPlaceId: string | null;
  onSelectPlace: (placeId: string) => void;
  onReset: () => void;
}

function getPlaceIcon(category: string) {
  const lower = category.toLowerCase();
  if (lower.includes("restaurant") || lower.includes("مطعم")) return Utensils;
  if (lower.includes("café") || lower.includes("قهوة")) return Coffee;
  if (lower.includes("historique") || lower.includes("ثقافة")) return Landmark;
  return MapPin;
}

function formatCost(place: Place, freeLabel: string): string {
  const min = place.cost.minCentimes;
  const max = place.cost.maxCentimes;
  if (min === 0 && (max === 0 || max === null)) return freeLabel;
  if (min !== null && max !== null && min !== max) {
    return `${centimesToMad(min)}–${centimesToMad(max)} DH`;
  }
  if (max !== null) return `${centimesToMad(max)} DH`;
  if (min !== null) return `${centimesToMad(min)} DH`;
  return "~";
}

export function ItineraryPanel({
  plan,
  selectedPlaceId,
  onSelectPlace,
  onReset,
}: ItineraryPanelProps) {
  const locale = useOutingStore((s) => s.locale);
  const dict = dictionaries[locale];

  const durationHours = Math.round(plan.preferences.durationMinutes / 60);
  const maxPerPersonMad = centimesToMad(plan.budget.maxPerPersonCentimes ?? 0);

  return (
    <section className="flex h-full flex-col rounded-[22px] border border-border bg-background/95 p-4 sm:p-5 shadow-xs">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] leading-tight font-bold tracking-tight text-foreground sm:text-[32px]">
            {dict.workspacePage.itineraryTitlePrefix}{" "}
            <span className="text-accent">{plan.preferences.city.name}</span>
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted">
            <span>{dict.workspacePage.stopsLabel(plan.stops.length)}</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {durationHours} h
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 font-semibold text-foreground">
              <Tag className="h-3.5 w-3.5 text-accent" />
              {maxPerPersonMad} DH / pers.
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onReset}
          className="rounded-full"
        >
          <RotateCcw className="h-3.5 w-3.5 text-muted" />
          <span>{dict.common.reset}</span>
        </Button>
      </div>

      {plan.mode === "fixture" && (
        <div className="mb-4 rounded-xl border border-border bg-surface px-3 py-1.5 text-[11px] font-medium text-muted">
          {dict.workspacePage.fixtureBadge}
        </div>
      )}

      {/* Timeline Stops */}
      <div className="relative flex-1 space-y-3.5 overflow-y-auto pr-1">
        {plan.stops.map((stop, idx) => {
          const place = plan.places.find((p) => p.id === stop.placeId);
          if (!place) return null;
          const selected = selectedPlaceId === place.id;
          const Icon = getPlaceIcon(place.category);

          return (
            <motion.div
              key={stop.id}
              initial={{ opacity: 0, filter: "blur(6px)", y: 8 }}
              animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.06 }}
              className="flex items-stretch gap-3"
            >
              {/* Time Pill */}
              <div className="flex flex-col items-center pt-3">
                <span className="rounded-full bg-selected px-2.5 py-1 text-[11px] font-bold tabular-nums text-accent">
                  {stop.startsAt}
                </span>
                {idx < plan.stops.length - 1 && (
                  <span className="mt-2 w-px flex-1 border-l border-dashed border-border" />
                )}
              </div>

              {/* Stop Card */}
              <div className="flex-1 min-w-0">
                <BeamSurface active={selected} rounded="2xl" className="group">
                  <button
                    type="button"
                    onClick={() => onSelectPlace(place.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-[15px] p-3.5 text-left cursor-pointer"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={cn(
                          "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                          selected
                            ? "border-accent/40 bg-accent text-white"
                            : "border-border bg-surface text-accent"
                        )}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-accent">
                            #{idx + 1}
                          </span>
                          <p className="truncate text-[15px] font-bold text-foreground">
                            {place.name}
                          </p>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-muted">
                          {place.description}
                        </p>
                        <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                          <Tag className="h-3 w-3 text-accent" />
                          <span>
                            {formatCost(place, dict.workspacePage.freeLabel)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
                  </button>
                </BeamSurface>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Footer Summary */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5 text-xs">
        <span className="text-muted">{dict.workspacePage.transportSummary}</span>
        <div className="flex items-center gap-2">
          <span className="text-muted">{dict.workspacePage.totalLabel}</span>
          <span className="rounded-full bg-selected px-3 py-1 text-sm font-bold text-accent">
            {maxPerPersonMad} DH / pers.
          </span>
        </div>
      </div>
    </section>
  );
}
