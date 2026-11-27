"use client";

import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import type { Place, Plan } from "@/entities/outing";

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
    Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement }>
  >(new Map());

  const validPlaces = plan.places.filter(
    (p): p is Place & { latitude: number; longitude: number } =>
      typeof p.latitude === "number" && typeof p.longitude === "number"
  );

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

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
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = String(idx + 1);
      btn.className =
        "flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#1265D8] text-xs font-bold text-white shadow-md transition-transform duration-150 hover:scale-115 cursor-pointer";
      btn.setAttribute("aria-label", place.name);
      btn.addEventListener("click", () => onSelectPlace(place.id));
      btn.addEventListener("mouseenter", () => onHoverPlace?.(place.id));
      btn.addEventListener("mouseleave", () => onHoverPlace?.(null));

      const marker = new maplibregl.Marker({ element: btn })
        .setLngLat([place.longitude, place.latitude])
        .addTo(map);

      markerMap.set(place.id, { marker, el: btn });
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

  // Sync active/hovered marker highlight & smooth pan
  useEffect(() => {
    const map = mapRef.current;
    const focusId = hoveredPlaceId ?? selectedPlaceId;

    for (const [id, { el }] of markersRef.current.entries()) {
      const isSelected = id === selectedPlaceId;
      const isHovered = id === hoveredPlaceId;
      el.style.transform = isHovered
        ? "scale(1.28)"
        : isSelected
          ? "scale(1.18)"
          : "scale(1)";
      el.style.backgroundColor = isHovered
        ? "#0f4fb3"
        : isSelected
          ? "#151515"
          : "#1265D8";
      el.style.zIndex = isHovered || isSelected ? "20" : "10";
    }

    if (map && focusId) {
      const target = validPlaces.find((p) => p.id === focusId);
      if (target) {
        map.easeTo({
          center: [target.longitude, target.latitude],
          duration: 320,
        });
      }
    }
  }, [hoveredPlaceId, selectedPlaceId, validPlaces]);

  return (
    <div
      ref={containerRef}
      className="h-full min-h-[340px] w-full rounded-[18px] overflow-hidden"
    />
  );
}
