"use client";

import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Place, Plan } from "@/entities/outing";
import { centimesToMad } from "@/shared/lib/money";

interface MapLibreCanvasProps {
  plan: Plan;
  selectedPlaceId: string | null;
  hoveredPlaceId?: string | null;
  onSelectPlace: (placeId: string) => void;
  onHoverPlace?: (placeId: string | null) => void;
}

const DEFAULT_STYLE_URL =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL ||
  "https://tiles.openfreemap.org/styles/liberty";

export function MapLibreCanvas({
  plan,
  selectedPlaceId,
  hoveredPlaceId = null,
  onSelectPlace,
  onHoverPlace,
}: MapLibreCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<
    Map<string, { marker: maplibregl.Marker; pill: HTMLSpanElement }>
  >(new Map());
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(
    null
  );

  const validPlaces = useMemo(
    () =>
      plan.places.filter(
        (p): p is Place & { latitude: number; longitude: number } =>
          typeof p.latitude === "number" && typeof p.longitude === "number"
      ),
    [plan.places]
  );

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Point MapLibre to classic .js static worker in /public
    maplibregl.setWorkerUrl("/maplibre-gl-worker.js");

    const firstCenter: [number, number] = validPlaces[0]
      ? [validPlaces[0].longitude, validPlaces[0].latitude]
      : [-5.813, 35.767];

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: DEFAULT_STYLE_URL,
      center: firstCenter,
      zoom: 13,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "top-left"
    );
    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      "bottom-right"
    );

    map.on("load", () => {
      if (plan.route.status === "verified" && plan.route.geometry) {
        map.addSource("outing-route", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: plan.route.geometry as GeoJSON.Geometry,
          },
        });

        map.addLayer({
          id: "outing-route-line",
          type: "line",
          source: "outing-route",
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": "#1265d8",
            "line-width": 4,
            "line-dasharray": [2, 1.5],
          },
        });
      }

      if (validPlaces.length > 1) {
        const bounds = new maplibregl.LngLatBounds();
        for (const p of validPlaces) {
          bounds.extend([p.longitude, p.latitude]);
        }
        map.fitBounds(bounds, { padding: 56, maxZoom: 15, duration: 500 });
      }
    });

    const markerMap = markersRef.current;
    validPlaces.forEach((place, idx) => {
      // Outer wrapper owned by MapLibre (never mutate its transform!)
      const wrapper = document.createElement("button");
      wrapper.type = "button";
      wrapper.className = "cursor-pointer bg-transparent border-0 p-0";
      wrapper.setAttribute("aria-label", place.name);

      // Inner pill that we safely scale & style on hover/select
      const pill = document.createElement("span");
      pill.textContent = String(idx + 1);
      pill.className =
        "flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#1265D8] text-xs font-bold text-white shadow-md transition-all duration-150";
      wrapper.appendChild(pill);

      wrapper.addEventListener("click", () => onSelectPlace(place.id));
      wrapper.addEventListener("mouseenter", () => onHoverPlace?.(place.id));
      wrapper.addEventListener("mouseleave", () => onHoverPlace?.(null));

      const marker = new maplibregl.Marker({ element: wrapper })
        .setLngLat([place.longitude, place.latitude])
        .addTo(map);

      markerMap.set(place.id, { marker, pill });
    });

    mapRef.current = map;

    return () => {
      for (const { marker } of markerMap.values()) {
        marker.remove();
      }
      markerMap.clear();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan.id]);

  // Sync active/hovered inner pill style, smooth pan & floating marker tooltip position
  useEffect(() => {
    const map = mapRef.current;
    const focusId = hoveredPlaceId ?? selectedPlaceId;

    for (const [id, { marker, pill }] of markersRef.current.entries()) {
      const isSelected = id === selectedPlaceId;
      const isHovered = id === hoveredPlaceId;
      pill.style.transform = isHovered
        ? "scale(1.25)"
        : isSelected
          ? "scale(1.15)"
          : "scale(1)";
      pill.style.backgroundColor = isHovered
        ? "#0f4fb3"
        : isSelected
          ? "#151515"
          : "#1265D8";
      marker.getElement().style.zIndex = isHovered || isSelected ? "20" : "10";
    }

    if (!map) return;

    const updateHoverCoords = () => {
      if (!hoveredPlaceId) {
        setHoverPoint((prev) => (prev === null ? prev : null));
        return;
      }
      const hoveredTarget = validPlaces.find((p) => p.id === hoveredPlaceId);
      if (!hoveredTarget) {
        setHoverPoint((prev) => (prev === null ? prev : null));
        return;
      }
      const pt = map.project([hoveredTarget.longitude, hoveredTarget.latitude]);
      setHoverPoint((prev) =>
        prev && Math.abs(prev.x - pt.x) < 0.5 && Math.abs(prev.y - pt.y) < 0.5
          ? prev
          : { x: pt.x, y: pt.y }
      );
    };

    if (focusId) {
      const target = validPlaces.find((p) => p.id === focusId);
      if (target) {
        map.easeTo({
          center: [target.longitude, target.latitude],
          duration: 320,
        });
      }
    }

    updateHoverCoords();
    map.on("move", updateHoverCoords);
    return () => {
      map.off("move", updateHoverCoords);
    };
  }, [hoveredPlaceId, selectedPlaceId, validPlaces]);

  const hoveredPlace = hoveredPlaceId
    ? validPlaces.find((p) => p.id === hoveredPlaceId) ?? null
    : null;

  return (
    <div className="relative h-full min-h-[340px] w-full rounded-[18px] overflow-hidden">
      <div ref={containerRef} className="h-full w-full" />

      {/* Floating Hover Preview Card anchored above the hovered marker */}
      <AnimatePresence>
        {hoveredPlace && hoverPoint && (
          <motion.div
            key={hoveredPlace.id}
            initial={{ opacity: 0, filter: "blur(6px)", y: 6, scale: 0.96 }}
            animate={{ opacity: 1, filter: "blur(0px)", y: 0, scale: 1 }}
            exit={{ opacity: 0, filter: "blur(4px)", y: 4, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            style={{
              left: hoverPoint.x,
              top: hoverPoint.y,
            }}
            className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-[calc(100%+18px)] w-56 rounded-2xl border border-border bg-background/95 p-3 shadow-xl backdrop-blur-md"
          >
            <p className="text-[10px] font-semibold uppercase tracking-wider text-accent">
              {hoveredPlace.category}
            </p>
            <p className="mt-0.5 truncate text-xs font-bold text-foreground">
              {hoveredPlace.name}
            </p>
            <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted">
              {hoveredPlace.description}
            </p>
            {hoveredPlace.cost.maxCentimes !== null && (
              <p className="mt-1.5 text-[11px] font-semibold text-foreground">
                {hoveredPlace.cost.maxCentimes === 0
                  ? "Gratuit"
                  : `${centimesToMad(hoveredPlace.cost.maxCentimes)} DH / pers.`}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
