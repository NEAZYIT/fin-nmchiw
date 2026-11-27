"use client";

import { ChevronRight, MapPin } from "lucide-react";
import dynamic from "next/dynamic";
import type { Plan } from "@/entities/outing";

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
  onSelectPlace: (placeId: string) => void;
}

export function MapPanel({
  plan,
  selectedPlaceId,
  onSelectPlace,
}: MapPanelProps) {
  const activePlace =
    plan.places.find((p) => p.id === selectedPlaceId) ?? plan.places[0] ?? null;

  return (
    <section className="relative flex h-full min-h-[380px] flex-col rounded-[22px] border border-border bg-background/95 p-2 shadow-xs overflow-hidden">
      <LazyMapLibreCanvas
        plan={plan}
        selectedPlaceId={selectedPlaceId}
        onSelectPlace={onSelectPlace}
      />

      {activePlace && (
        <button
          type="button"
          onClick={() => onSelectPlace(activePlace.id)}
          className="absolute inset-x-4 bottom-4 z-10 flex items-center justify-between gap-3 rounded-2xl border border-border bg-background/95 px-3.5 py-2.5 text-left shadow-lg backdrop-blur-md transition-colors hover:border-accent/40 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-selected text-accent">
              <MapPin className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-foreground">
                {activePlace.name}
              </p>
              <p className="truncate text-xs text-muted">
                {activePlace.category} · {activePlace.address ?? plan.preferences.city.name}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
        </button>
      )}
    </section>
  );
}
