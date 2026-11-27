"use client";

import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Layers, Minus, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Place, Plan } from "@/entities/outing";
import { centimesToMad } from "@/shared/lib/money";
import { useOutingStore } from "@/shared/store";

interface MapLibreCanvasProps {
  plan: Plan;
  selectedPlaceId: string | null;
  hoveredPlaceId?: string | null;
  onSelectPlace: (placeId: string) => void;
  onHoverPlace?: (placeId: string | null) => void;
}

const STREET_STYLE_URL =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL ||
  "https://tiles.openfreemap.org/styles/liberty";

const SATELLITE_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    "esri-satellite": {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      attribution: "Esri, Maxar, Earthstar Geographics",
    },
    "esri-labels": {
      type: "raster",
      tiles: [
        "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
    },
  },
  layers: [
    {
      id: "satellite-base",
      type: "raster",
      source: "esri-satellite",
    },
    {
      id: "satellite-labels",
      type: "raster",
      source: "esri-labels",
    },
  ],
};

function addRouteLayers(
  map: maplibregl.Map,
  geometry: GeoJSON.Geometry | null
) {
  if (!geometry) return;

  if (map.getSource("outing-route")) {
    (map.getSource("outing-route") as maplibregl.GeoJSONSource).setData({
      type: "Feature",
      properties: {},
      geometry,
    });
    return;
  }

  map.addSource("outing-route", {
    type: "geojson",
    data: {
      type: "Feature",
      properties: {},
      geometry,
    },
  });

  map.addLayer({
    id: "outing-route-casing",
    type: "line",
    source: "outing-route",
    layout: { "line-join": "round", "line-cap": "round" },
    paint: {
      "line-color": "#ffffff",
      "line-width": 7,
      "line-opacity": 0.9,
    },
  });

  map.addLayer({
    id: "outing-route-line",
    type: "line",
    source: "outing-route",
    layout: { "line-join": "round", "line-cap": "round" },
    paint: {
      "line-color": "#1265d8",
      "line-width": 4,
    },
  });
}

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

  const locale = useOutingStore((s) => s.locale);
  const [mapMode, setMapMode] = useState<"street" | "satellite">("satellite");
  const [snappedGeometry, setSnappedGeometry] = useState<GeoJSON.Geometry | null>(
    null
  );
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(
    null
  );
  const [failedThumbUrl, setFailedThumbUrl] = useState<string | null>(null);

  const rawCoords = (
    plan.route.geometry as { coordinates?: unknown[] } | null
  )?.coordinates;
  const hasRealRoute = Array.isArray(rawCoords) && rawCoords.length >= 5;
  const resolvedGeometry = hasRealRoute
    ? (plan.route.geometry as GeoJSON.Geometry)
    : (snappedGeometry ?? (plan.route.geometry as GeoJSON.Geometry) ?? null);

  const validPlaces = useMemo(
    () =>
      plan.places.filter(
        (p): p is Place & { latitude: number; longitude: number } =>
          typeof p.latitude === "number" && typeof p.longitude === "number"
      ),
    [plan.places]
  );

  // Snap sparse (<5 points) routes to real streets via HeiGIT ORS /api/route
  useEffect(() => {
    if (hasRealRoute || validPlaces.length < 2) return;
    const controller = new AbortController();

    fetch("/api/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        coordinates: validPlaces.map((p) => [p.longitude, p.latitude]),
        profile: "driving-car",
      }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { geometry?: GeoJSON.Geometry } | null) => {
        if (data?.geometry) {
          setSnappedGeometry(data.geometry);
          const map = mapRef.current;
          if (map && map.isStyleLoaded()) {
            addRouteLayers(map, data.geometry);
          }
        }
      })
      .catch(() => {
        // Keep existing geometry if route snap fails
      });

    return () => controller.abort();
  }, [hasRealRoute, plan.id, validPlaces]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl("/maplibre-gl-worker.js");

    const firstCenter: [number, number] = validPlaces[0]
      ? [validPlaces[0].longitude, validPlaces[0].latitude]
      : [-5.813, 35.767];

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: SATELLITE_STYLE,
      center: firstCenter,
      zoom: 13.5,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      "bottom-right"
    );

    map.on("load", () => {
      addRouteLayers(map, resolvedGeometry);
      if (validPlaces.length > 1) {
        const bounds = new maplibregl.LngLatBounds();
        for (const p of validPlaces) {
          bounds.extend([p.longitude, p.latitude]);
        }
        map.fitBounds(bounds, { padding: 64, maxZoom: 15.5, duration: 500 });
      }
    });

    const markerMap = markersRef.current;
    validPlaces.forEach((place, idx) => {
      const wrapper = document.createElement("button");
      wrapper.type = "button";
      wrapper.className = "cursor-pointer bg-transparent border-0 p-0";
      wrapper.setAttribute("aria-label", place.name);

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

  // Switch between Street and Satellite styles without losing route/markers
  const handleToggleStyle = () => {
    const map = mapRef.current;
    const nextMode = mapMode === "street" ? "satellite" : "street";
    setMapMode(nextMode);
    if (!map) return;

    map.once("style.load", () => {
      addRouteLayers(map, resolvedGeometry);
    });
    map.setStyle(nextMode === "satellite" ? SATELLITE_STYLE : STREET_STYLE_URL);
  };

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
  const hoveredThumbUrl =
    hoveredPlace?.imageUrl && failedThumbUrl !== hoveredPlace.imageUrl
      ? hoveredPlace.imageUrl
      : null;

  return (
    <div className="relative h-full min-h-[340px] w-full rounded-[18px] overflow-hidden">
      <div ref={containerRef} className="h-full w-full" />

      {/* iOS Glass Top-Left Controls: + / - Zoom & Street / Satellite Toggle */}
      <div className="absolute left-3.5 top-3.5 z-20 flex items-center gap-2">
        <div className="inline-flex items-center overflow-hidden rounded-full border border-border/80 bg-background/75 shadow-sm backdrop-blur-xl">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => mapRef.current?.zoomIn({ duration: 220 })}
            className="flex h-9 w-9 items-center justify-center text-foreground transition-colors hover:bg-selected/70 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
          <span className="h-4 w-px bg-border/80" />
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => mapRef.current?.zoomOut({ duration: 220 })}
            className="flex h-9 w-9 items-center justify-center text-foreground transition-colors hover:bg-selected/70 cursor-pointer"
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleToggleStyle}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border/80 bg-background/75 px-3.5 text-xs font-semibold text-foreground shadow-sm backdrop-blur-xl transition-colors hover:bg-selected/70 cursor-pointer"
        >
          <Layers className="h-3.5 w-3.5 text-accent" />
          <span>
            {mapMode === "street"
              ? locale === "darija"
                ? "القمر الصناعي"
                : "Satellite"
              : locale === "darija"
                ? "الخريطة"
                : "Carte"}
          </span>
        </button>
      </div>

      {/* Floating Hover Preview Card anchored above the hovered marker */}
      <AnimatePresence>
        {hoveredPlace && hoverPoint && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            style={{
              left: hoverPoint.x,
              top: hoverPoint.y,
            }}
            className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-[calc(100%+18px)] w-60 rounded-2xl border border-border bg-background/95 p-2.5 shadow-xl backdrop-blur-md"
          >
            <div className="flex items-center gap-2.5">
              {hoveredThumbUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={hoveredThumbUrl}
                  alt={hoveredPlace.name}
                  onError={() => setFailedThumbUrl(hoveredThumbUrl)}
                  className="h-11 w-11 shrink-0 rounded-xl border border-border/60 object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-foreground">
                  {hoveredPlace.name}
                </p>
                <p className="truncate text-[11px] text-muted">
                  {hoveredPlace.category}
                  {hoveredPlace.cost.maxCentimes
                    ? ` · ${centimesToMad(hoveredPlace.cost.maxCentimes)} DH`
                    : ""}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
