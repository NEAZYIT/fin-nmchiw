"use client";

import { ChevronLeft, ChevronRight, MapPin, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import type { Plan } from "@/entities/outing";
import { dictionaries } from "@/shared/i18n";
import { useOutingStore } from "@/shared/store";

const LazyMapLibreCanvas = dynamic(
  () => import("./MapLibreCanvas").then((mod) => mod.MapLibreCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[340px] w-full animate-pulse items-center justify-center rounded-[18px] bg-surface text-xs text-muted">
        Chargement de la carte...
      </div>
    ),
  }
);

interface MapPanelProps {
  plan: Plan;
  selectedPlaceId: string | null;
  hoveredPlaceId?: string | null;
  isUpdating?: boolean;
  onSelectPlace: (placeId: string) => void;
  onHoverPlace?: (placeId: string | null) => void;
  onClose?: () => void;
}

export function MapPanel({
  plan,
  selectedPlaceId,
  hoveredPlaceId = null,
  isUpdating = false,
  onSelectPlace,
  onHoverPlace,
  onClose,
}: MapPanelProps) {
  const locale = useOutingStore((s) => s.locale);
  const dict = dictionaries[locale];
  const isRtl = dict.dir === "rtl";

  const [failedThumbUrls, setFailedThumbUrls] = useState<Set<string>>(
    () => new Set()
  );

  const focusId = hoveredPlaceId ?? selectedPlaceId;
  const activePlace = useMemo(() => {
    if (focusId) {
      const matched = plan.places.find((p) => p.id === focusId);
      if (matched) return matched;
    }
    const firstStopPlaceId = plan.stops[0]?.placeId;
    if (firstStopPlaceId) {
      const firstStopPlace = plan.places.find((p) => p.id === firstStopPlaceId);
      if (firstStopPlace) return firstStopPlace;
    }
    return plan.places[0] ?? null;
  }, [focusId, plan.places, plan.stops]);

  const activeStopNumber = useMemo(() => {
    if (!activePlace) return null;
    const stopIdx = plan.stops.findIndex((s) => s.placeId === activePlace.id);
    if (stopIdx >= 0) return stopIdx + 1;
    const placeIdx = plan.places.findIndex((p) => p.id === activePlace.id);
    return placeIdx >= 0 ? placeIdx + 1 : null;
  }, [activePlace, plan.places, plan.stops]);

  const activeThumbUrl = useMemo(() => {
    if (!activePlace) return null;
    if (activePlace.imageUrl && !failedThumbUrls.has(activePlace.imageUrl)) {
      return activePlace.imageUrl;
    }
    const fallback = activePlace.images?.find(
      (img) => Boolean(img.url) && !failedThumbUrls.has(img.url)
    );
    return fallback?.url ?? null;
  }, [activePlace, failedThumbUrls]);

  const ChevronIcon = isRtl ? ChevronLeft : ChevronRight;

  return (
    <section
      dir={dict.dir}
      className="relative flex h-full min-h-[420px] flex-col overflow-hidden rounded-[22px] border border-border bg-background/95 p-2 shadow-xs"
    >
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={locale === "darija" ? "سد الخريطة" : "Fermer la carte"}
          className="absolute end-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background/90 text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-surface cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      <LazyMapLibreCanvas
        plan={plan}
        selectedPlaceId={selectedPlaceId}
        hoveredPlaceId={hoveredPlaceId}
        isUpdating={isUpdating}
        onSelectPlace={onSelectPlace}
        onHoverPlace={onHoverPlace}
      />

      {activePlace && (
        <button
          type="button"
          onClick={() => onSelectPlace(activePlace.id)}
          title={activePlace.name}
          className="absolute inset-x-4 bottom-4 z-10 flex items-center justify-between gap-3 rounded-2xl border border-border bg-background/95 px-3.5 py-2.5 text-start shadow-lg backdrop-blur-md transition-colors hover:border-accent/40 cursor-pointer"
        >
          <div className="flex min-w-0 items-center gap-3">
            {activeThumbUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${activePlace.id}-${activeThumbUrl}`}
                src={activeThumbUrl}
                alt={activePlace.name}
                onError={() =>
                  setFailedThumbUrls((prev) => {
                    const next = new Set(prev);
                    next.add(activeThumbUrl);
                    return next;
                  })
                }
                className="h-10 w-10 shrink-0 rounded-xl border border-border/60 object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-selected text-accent">
                <MapPin className="h-4.5 w-4.5" />
              </div>
            )}
            <div className="min-w-0">
              <p
                title={activePlace.name}
                className="line-clamp-2 text-sm leading-snug font-bold text-foreground"
              >
                {activeStopNumber ? (
                  <span className="me-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-white align-text-top">
                    {activeStopNumber}
                  </span>
                ) : null}
                {activePlace.name}
              </p>
              <p className="truncate text-xs text-muted">
                {activePlace.category} ·{" "}
                {activePlace.address ?? plan.preferences.city.name}
              </p>
            </div>
          </div>
          <ChevronIcon className="h-4 w-4 shrink-0 text-muted" />
        </button>
      )}
    </section>
  );
}
