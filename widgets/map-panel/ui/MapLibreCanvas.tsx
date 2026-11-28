"use client";

import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Layers, MapPinOff, Minus, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Place, Plan } from "@/entities/outing";
import { resolveMoroccanCityCenter } from "@/shared/config/cities";
import { OUTING_CONFIG } from "@/shared/config/outing-config";
import { centimesToMad } from "@/shared/lib/money";
import { useOutingStore } from "@/shared/store";

interface MapLibreCanvasProps {
  plan: Plan;
  selectedPlaceId: string | null;
  hoveredPlaceId?: string | null;
  isUpdating?: boolean;
  onSelectPlace: (placeId: string) => void;
  onHoverPlace?: (placeId: string | null) => void;
}

interface OrderedMapStop {
  place: Place & { latitude: number; longitude: number };
  stopNumber: number;
  displayLongitude: number;
  displayLatitude: number;
}

const POPUP_WIDTH_PX = OUTING_CONFIG.map.popupWidthPx;
const POPUP_ESTIMATED_HEIGHT_PX = OUTING_CONFIG.map.popupEstimatedHeightPx;
const POPUP_EDGE_PADDING_PX = OUTING_CONFIG.map.popupEdgePaddingPx;
const POPUP_TOP_SAFE_PX = OUTING_CONFIG.map.popupTopSafePx;
const MARKER_PILL_CLEARANCE_PX = OUTING_CONFIG.map.markerPillClearancePx;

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

function fitMapToStops(
  map: maplibregl.Map,
  stops: Array<{ displayLongitude: number; displayLatitude: number }>,
  durationMs: number
) {
  if (stops.length > 1) {
    const bounds = new maplibregl.LngLatBounds();
    for (const stop of stops) {
      bounds.extend([stop.displayLongitude, stop.displayLatitude]);
    }
    map.fitBounds(bounds, {
      padding: OUTING_CONFIG.map.fitBoundsPadding,
      maxZoom: OUTING_CONFIG.map.fitBoundsMaxZoom,
      duration: durationMs,
    });
  } else if (stops.length === 1) {
    map.easeTo({
      center: [stops[0].displayLongitude, stops[0].displayLatitude],
      zoom: OUTING_CONFIG.map.defaultZoomWithPlaces,
      duration: durationMs,
    });
  }
}

/**
 * Separates circular marker badges in projected screen pixels so numbers never stack or overlap at any zoom.
 */
function resolveMarkerPixelOffsets(
  map: maplibregl.Map,
  entries: Array<{ marker: maplibregl.Marker; lngLat: [number, number] }>
) {
  if (entries.length < 2) {
    entries.forEach((entry) => entry.marker.setOffset([0, 0]));
    return;
  }

  const minGap = OUTING_CONFIG.map.markerMinPixelGapPx;
  const projected = entries.map((entry) => map.project(entry.lngLat));
  const offsets = entries.map(() => ({ x: 0, y: 0 }));

  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < projected.length; i++) {
      for (let j = i + 1; j < projected.length; j++) {
        const ax = projected[i].x + offsets[i].x;
        const ay = projected[i].y + offsets[i].y;
        const bx = projected[j].x + offsets[j].x;
        const by = projected[j].y + offsets[j].y;
        const dx = bx - ax;
        const dy = by - ay;
        const dist = Math.hypot(dx, dy);

        if (dist < minGap) {
          const push = (minGap - dist) / 2 + 1;
          const ux = dist > 0.01 ? dx / dist : j % 2 === 0 ? 1 : -1;
          const uy = dist > 0.01 ? dy / dist : j % 2 === 0 ? -0.35 : 0.35;
          offsets[i].x -= ux * push;
          offsets[i].y -= uy * push;
          offsets[j].x += ux * push;
          offsets[j].y += uy * push;
        }
      }
    }
  }

  entries.forEach((entry, idx) => {
    entry.marker.setOffset([
      Math.round(offsets[idx].x),
      Math.round(offsets[idx].y),
    ]);
  });
}

function hasValidRouteGeometry(geometry: unknown): geometry is GeoJSON.Geometry {
  if (!geometry || typeof geometry !== "object") return false;
  const geo = geometry as { type?: string; coordinates?: unknown };
  if (!Array.isArray(geo.coordinates)) return false;

  if (geo.type === "MultiLineString") {
    return geo.coordinates.some(
      (line) => Array.isArray(line) && line.length >= 2
    );
  }
  return geo.coordinates.length >= 2;
}

function addRouteLayers(
  map: maplibregl.Map,
  geometry: GeoJSON.Geometry | null,
  routeMode: Plan["route"]["mode"] = null
) {
  // Always render a vivid, crisp dotted path ("• • • •") with round dots rather than a solid line
  const dashArray: [number, number] =
    routeMode === "driving-car" ? [0.45, 1.9] : [0.35, 1.75];
  const featureData: GeoJSON.GeoJSON = geometry
    ? { type: "Feature", properties: {}, geometry }
    : { type: "FeatureCollection", features: [] };

  if (map.getSource("outing-route")) {
    (map.getSource("outing-route") as maplibregl.GeoJSONSource).setData(featureData);
    if (map.getLayer("outing-route-line")) {
      map.setPaintProperty("outing-route-line", "line-dasharray", dashArray);
    }
    return;
  }

  if (!geometry) return;

  map.addSource("outing-route", {
    type: "geojson",
    data: featureData,
  });

  // Subtle translucent white halo beneath the dots so dots pop clearly on both Satellite and Street maps
  map.addLayer({
    id: "outing-route-casing",
    type: "line",
    source: "outing-route",
    layout: { "line-join": "round", "line-cap": "round" },
    paint: {
      "line-color": OUTING_CONFIG.map.colors.routeCasing,
      "line-width": 7,
      "line-opacity": 0.42,
    },
  });

  map.addLayer({
    id: "outing-route-line",
    type: "line",
    source: "outing-route",
    layout: { "line-join": "round", "line-cap": "round" },
    paint: {
      "line-color": OUTING_CONFIG.map.colors.routeLine,
      "line-width": 5,
      "line-opacity": 0.96,
      "line-dasharray": dashArray,
    },
  });
}

function buildPartialLineString(
  coords: [number, number][],
  fraction: number
): GeoJSON.LineString {
  if (fraction >= 1 || coords.length <= 2) {
    return { type: "LineString", coordinates: coords };
  }
  const scaled = Math.max(1, fraction * (coords.length - 1));
  const fullCount = Math.floor(scaled);
  const remainder = scaled - fullCount;
  const slice = coords.slice(0, fullCount + 1);
  if (fullCount < coords.length - 1 && remainder > 0) {
    const [x1, y1] = coords[fullCount];
    const [x2, y2] = coords[fullCount + 1];
    slice.push([x1 + (x2 - x1) * remainder, y1 + (y2 - y1) * remainder]);
  }
  if (slice.length < 2) {
    return { type: "LineString", coordinates: coords.slice(0, 2) };
  }
  return { type: "LineString", coordinates: slice };
}

export function MapLibreCanvas({
  plan,
  selectedPlaceId,
  hoveredPlaceId = null,
  isUpdating = false,
  onSelectPlace,
  onHoverPlace,
}: MapLibreCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<
    Map<
      string,
      {
        marker: maplibregl.Marker;
        pill: HTMLSpanElement;
        lngLat: [number, number];
      }
    >
  >(new Map());
  const onSelectPlaceRef = useRef(onSelectPlace);
  const onHoverPlaceRef = useRef(onHoverPlace);
  const lastCoordsSignatureRef = useRef<string>("");
  const prevPinStatesRef = useRef<Map<string, string>>(new Map());
  const lastRouteKeyRef = useRef<string>("");
  const prevFocusIdRef = useRef<string | null>(null);

  useEffect(() => {
    onSelectPlaceRef.current = onSelectPlace;
    onHoverPlaceRef.current = onHoverPlace;
  }, [onSelectPlace, onHoverPlace]);

  const locale = useOutingStore((s) => s.locale);
  const [mapMode, setMapMode] = useState<"street" | "satellite">("satellite");
  const [mapReady, setMapReady] = useState(false);
  const [localHoveredPlaceId, setLocalHoveredPlaceId] = useState<string | null>(
    null
  );
  const [snappedGeometry, setSnappedGeometry] = useState<{
    planId: string;
    geometry: GeoJSON.Geometry;
  } | null>(null);
  const [hoverPoint, setHoverPoint] = useState<{
    x: number;
    y: number;
    containerWidth: number;
    containerHeight: number;
  } | null>(null);
  const [popupHeight, setPopupHeight] = useState<number>(POPUP_ESTIMATED_HEIGHT_PX);
  const [failedThumbUrls, setFailedThumbUrls] = useState<Set<string>>(
    () => new Set()
  );

  const handlePopupRef = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    const measured = node.offsetHeight;
    if (measured > 0) {
      setPopupHeight((prev) => (prev === measured ? prev : measured));
    }
  }, []);

  const cityCenter = useMemo(
    () =>
      resolveMoroccanCityCenter(
        plan.preferences.city,
        OUTING_CONFIG.map.defaultCenter
      ),
    [plan.preferences.city]
  );

  const hasRealRoute = hasValidRouteGeometry(plan.route.geometry);
  const activeSnappedGeometry =
    snappedGeometry?.planId === plan.id ? snappedGeometry.geometry : null;
  const resolvedGeometry = hasRealRoute
    ? (plan.route.geometry as GeoJSON.Geometry)
    : (activeSnappedGeometry ??
      (hasValidRouteGeometry(plan.route.geometry) ? plan.route.geometry : null));

  const orderedStops = useMemo<OrderedMapStop[]>(() => {
    const byId = new Map(plan.places.map((p) => [p.id, p]));
    const raw: Array<{
      place: Place & { latitude: number; longitude: number };
      stopNumber: number;
    }> = [];
    const seenPlaceIds = new Set<string>();

    plan.stops.forEach((stop, idx) => {
      const p = byId.get(stop.placeId);
      if (
        p &&
        !seenPlaceIds.has(p.id) &&
        typeof p.latitude === "number" &&
        Number.isFinite(p.latitude) &&
        typeof p.longitude === "number" &&
        Number.isFinite(p.longitude)
      ) {
        seenPlaceIds.add(p.id);
        raw.push({
          place: p as Place & { latitude: number; longitude: number },
          stopNumber: idx + 1,
        });
      }
    });

    plan.places.forEach((p, idx) => {
      if (
        !seenPlaceIds.has(p.id) &&
        typeof p.latitude === "number" &&
        Number.isFinite(p.latitude) &&
        typeof p.longitude === "number" &&
        Number.isFinite(p.longitude)
      ) {
        seenPlaceIds.add(p.id);
        raw.push({
          place: p as Place & { latitude: number; longitude: number },
          stopNumber: idx + 1,
        });
      }
    });

    // Separate nearly-identical coordinates slightly so stacked badge numbers stay legible
    const result: OrderedMapStop[] = raw.map((entry) => ({
      ...entry,
      displayLongitude: entry.place.longitude,
      displayLatitude: entry.place.latitude,
    }));

    const visited = new Set<number>();
    for (let i = 0; i < result.length; i++) {
      if (visited.has(i)) continue;
      const cluster = [i];
      for (let j = i + 1; j < result.length; j++) {
        if (visited.has(j)) continue;
        const dLon = Math.abs(result[j].place.longitude - result[i].place.longitude);
        const dLat = Math.abs(result[j].place.latitude - result[i].place.latitude);
        if (dLon < 0.00022 && dLat < 0.00022) {
          cluster.push(j);
        }
      }
      if (cluster.length > 1) {
        const radius = 0.00026;
        cluster.forEach((memberIdx, k) => {
          visited.add(memberIdx);
          const angle = (2 * Math.PI * k) / cluster.length - Math.PI / 2;
          result[memberIdx].displayLongitude += Math.cos(angle) * radius;
          result[memberIdx].displayLatitude += Math.sin(angle) * radius;
        });
      } else {
        visited.add(i);
      }
    }

    return result;
  }, [plan.places, plan.stops]);

  const validPlaces = useMemo(
    () => orderedStops.map((s) => s.place),
    [orderedStops]
  );

  const effectiveHoveredPlaceId = onHoverPlace
    ? hoveredPlaceId
    : localHoveredPlaceId;

  // Snap missing route geometry via HeiGIT ORS /api/route when idle and needed
  useEffect(() => {
    if (hasRealRoute || isUpdating || validPlaces.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch("/api/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coordinates: validPlaces.map((p) => [p.longitude, p.latitude]),
          profile: plan.route.mode ?? "foot-walking",
        }),
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { geometry?: GeoJSON.Geometry } | null) => {
          if (data?.geometry && hasValidRouteGeometry(data.geometry)) {
            setSnappedGeometry({ planId: plan.id, geometry: data.geometry });
            const map = mapRef.current;
            if (map && map.isStyleLoaded()) {
              addRouteLayers(map, data.geometry, plan.route.mode);
            }
          }
        })
        .catch(() => {
          // Keep existing geometry if route snap fails
        });
    }, 700);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [hasRealRoute, isUpdating, plan.id, plan.route.mode, validPlaces]);

  // Initialize MapLibre instance once per plan.id
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl("/maplibre-gl-worker.js");

    const initialCenter: [number, number] = validPlaces[0]
      ? [validPlaces[0].longitude, validPlaces[0].latitude]
      : cityCenter;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: SATELLITE_STYLE,
      center: initialCenter,
      zoom: validPlaces.length > 0 ? 13.5 : 12.5,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      "bottom-right"
    );

    map.on("load", () => {
      setMapReady(true);
      if (resolvedGeometry) {
        addRouteLayers(map, resolvedGeometry, plan.route.mode);
      }
      fitMapToStops(map, orderedStops, 500);
      resolveMarkerPixelOffsets(map, Array.from(markersRef.current.values()));
    });

    const syncOffsets = () => {
      resolveMarkerPixelOffsets(map, Array.from(markersRef.current.values()));
    };
    map.on("zoom", syncOffsets);
    map.on("moveend", syncOffsets);

    mapRef.current = map;
    const markerMap = markersRef.current;

    return () => {
      setMapReady(false);
      map.off("zoom", syncOffsets);
      map.off("moveend", syncOffsets);
      for (const { marker } of markerMap.values()) {
        marker.remove();
      }
      markerMap.clear();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan.id]);

  // Sync markers only when stop numbers or coordinates change (keeps pins steady when images hydrate)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const coordsSignature = orderedStops
      .map(
        (s) =>
          `${s.place.id}#${s.stopNumber}:${s.place.name}:${s.displayLongitude.toFixed(4)},${s.displayLatitude.toFixed(4)}`
      )
      .join("|");

    if (coordsSignature === lastCoordsSignatureRef.current && markersRef.current.size > 0) {
      return;
    }

    const hadPrevious = lastCoordsSignatureRef.current !== "";
    lastCoordsSignatureRef.current = coordsSignature;

    const markerMap = markersRef.current;
    for (const { marker } of markerMap.values()) {
      marker.remove();
    }
    markerMap.clear();

    const setHovered = (placeId: string | null) => {
      setLocalHoveredPlaceId(placeId);
      onHoverPlaceRef.current?.(placeId);
    };

    const nextPinStates = new Map<string, string>();
    orderedStops.forEach((entry, idx) => {
      const { place, stopNumber, displayLongitude, displayLatitude } = entry;
      const pinState = `${stopNumber}:${displayLongitude.toFixed(4)},${displayLatitude.toFixed(4)}`;
      nextPinStates.set(place.id, pinState);
      const isNewOrUpdated =
        hadPrevious && prevPinStatesRef.current.get(place.id) !== pinState;

      const wrapper = document.createElement("button");
      wrapper.type = "button";
      wrapper.className =
        "relative cursor-pointer bg-transparent border-0 p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-full";
      wrapper.setAttribute("aria-label", `${stopNumber}. ${place.name}`);
      wrapper.title = `${stopNumber}. ${place.name}`;

      if (isNewOrUpdated) {
        const halo = document.createElement("span");
        halo.className =
          "outing-map-pin-halo pointer-events-none absolute inset-0 rounded-full bg-[#1265D8]";
        halo.style.setProperty("--pin-delay", `${idx * 70}ms`);
        wrapper.appendChild(halo);
      }

      const pill = document.createElement("span");
      pill.textContent = String(stopNumber);
      pill.className =
        `relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#1265D8] text-xs font-bold text-white shadow-md transition-all duration-150${isNewOrUpdated ? " outing-map-pin-enter" : ""}`;
      if (isNewOrUpdated) {
        pill.style.setProperty("--pin-delay", `${idx * 70}ms`);
      }
      wrapper.appendChild(pill);

      wrapper.addEventListener("click", () => onSelectPlaceRef.current(place.id));
      wrapper.addEventListener("mouseenter", () => setHovered(place.id));
      wrapper.addEventListener("mouseleave", () => setHovered(null));
      wrapper.addEventListener("focus", () => setHovered(place.id));
      wrapper.addEventListener("blur", () => setHovered(null));

      const lngLat: [number, number] = [displayLongitude, displayLatitude];
      const marker = new maplibregl.Marker({ element: wrapper })
        .setLngLat(lngLat)
        .addTo(map);

      markerMap.set(place.id, { marker, pill, lngLat });
    });
    prevPinStatesRef.current = nextPinStates;

    if (orderedStops.length === 0) {
      map.easeTo({
        center: cityCenter,
        zoom: OUTING_CONFIG.map.defaultZoomCityOnly,
        duration: 320,
      });
      return;
    }

    if (hadPrevious && mapReady) {
      fitMapToStops(map, orderedStops, OUTING_CONFIG.map.fitBoundsDurationMs);
    }
    resolveMarkerPixelOffsets(map, Array.from(markerMap.values()));
  }, [orderedStops, cityCenter, mapReady]);

  // Smoothly animate dotted route line drawing (or clear stale route) when resolvedGeometry or route.mode updates
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    let rafId = 0;
    let cancelled = false;

    const applyRoute = () => {
      if (cancelled) return;
      if (!resolvedGeometry) {
        addRouteLayers(map, null, plan.route.mode);
        return;
      }

      const routeKey = `${plan.route.mode ?? "unknown"}:${JSON.stringify(resolvedGeometry)}`;
      const shouldAnimate =
        lastRouteKeyRef.current !== "" &&
        lastRouteKeyRef.current !== routeKey &&
        resolvedGeometry.type === "LineString" &&
        Array.isArray(resolvedGeometry.coordinates) &&
        resolvedGeometry.coordinates.length >= 2 &&
        typeof window !== "undefined" &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      lastRouteKeyRef.current = routeKey;

      if (!shouldAnimate) {
        addRouteLayers(map, resolvedGeometry, plan.route.mode);
        return;
      }

      const fullCoords = (resolvedGeometry as GeoJSON.LineString).coordinates as [
        number,
        number,
      ][];
      const durationMs = OUTING_CONFIG.map.routeDrawDurationMs;
      const startTime = performance.now();

      const step = (now: number) => {
        if (cancelled) return;
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / durationMs);
        const eased = 1 - Math.pow(1 - t, 3);
        addRouteLayers(map, buildPartialLineString(fullCoords, eased), plan.route.mode);
        if (t < 1) {
          rafId = window.requestAnimationFrame(step);
        }
      };

      rafId = window.requestAnimationFrame(step);
    };

    if (map.isStyleLoaded()) {
      applyRoute();
    } else {
      map.once("idle", applyRoute);
    }

    return () => {
      cancelled = true;
      map.off("idle", applyRoute);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [mapReady, plan.route.mode, resolvedGeometry]);

  // Switch between Street and Satellite styles without losing route/markers
  const handleToggleStyle = () => {
    const map = mapRef.current;
    const nextMode = mapMode === "street" ? "satellite" : "street";
    setMapMode(nextMode);
    if (!map) return;

    map.once("style.load", () => {
      addRouteLayers(map, resolvedGeometry, plan.route.mode);
    });
    map.setStyle(nextMode === "satellite" ? SATELLITE_STYLE : STREET_STYLE_URL);
  };

  // Sync active/hovered inner pill style, smooth pan & floating marker tooltip position
  useEffect(() => {
    const map = mapRef.current;
    const focusId = effectiveHoveredPlaceId ?? selectedPlaceId;

    for (const [id, { marker, pill }] of markersRef.current.entries()) {
      const isSelected = id === selectedPlaceId;
      const isHovered = id === effectiveHoveredPlaceId;
      pill.style.transform = isHovered
        ? "scale(1.25)"
        : isSelected
          ? "scale(1.15)"
          : "scale(1)";
      pill.style.backgroundColor = isHovered
        ? OUTING_CONFIG.map.colors.markerHover
        : isSelected
          ? OUTING_CONFIG.map.colors.markerSelected
          : OUTING_CONFIG.map.colors.markerDefault;
      marker.getElement().style.zIndex = isHovered || isSelected ? "20" : "10";
    }

    if (!map) return;

    const updateHoverCoords = () => {
      if (!effectiveHoveredPlaceId) {
        setHoverPoint((prev) => (prev === null ? prev : null));
        return;
      }
      const hoveredTarget = validPlaces.find(
        (p) => p.id === effectiveHoveredPlaceId
      );
      if (!hoveredTarget) {
        setHoverPoint((prev) => (prev === null ? prev : null));
        return;
      }
      const hoveredEntry = markersRef.current.get(effectiveHoveredPlaceId);
      const basePt = map.project(
        hoveredEntry?.lngLat ?? [hoveredTarget.longitude, hoveredTarget.latitude]
      );
      const markerOffset = hoveredEntry?.marker.getOffset();
      const pt = {
        x: basePt.x + (markerOffset?.x ?? 0),
        y: basePt.y + (markerOffset?.y ?? 0),
      };
      const containerWidth = containerRef.current?.clientWidth ?? 420;
      const containerHeight = containerRef.current?.clientHeight ?? 360;
      setHoverPoint((prev) =>
        prev &&
        Math.abs(prev.x - pt.x) < 0.5 &&
        Math.abs(prev.y - pt.y) < 0.5 &&
        prev.containerWidth === containerWidth &&
        prev.containerHeight === containerHeight
          ? prev
          : { x: pt.x, y: pt.y, containerWidth, containerHeight }
      );
    };

    if (focusId && focusId !== prevFocusIdRef.current) {
      const target = validPlaces.find((p) => p.id === focusId);
      if (target) {
        map.easeTo({
          center: [target.longitude, target.latitude],
          duration: 320,
        });
      }
    }
    prevFocusIdRef.current = focusId ?? null;

    updateHoverCoords();
    map.on("move", updateHoverCoords);
    return () => {
      map.off("move", updateHoverCoords);
    };
  }, [effectiveHoveredPlaceId, selectedPlaceId, validPlaces]);

  const hoveredStop = effectiveHoveredPlaceId
    ? orderedStops.find((s) => s.place.id === effectiveHoveredPlaceId) ?? null
    : null;
  const hoveredPlace = hoveredStop?.place ?? null;
  const hoveredStopNumber = hoveredStop?.stopNumber ?? null;

  const hoveredThumbUrl = useMemo(() => {
    if (!hoveredPlace) return null;
    if (hoveredPlace.imageUrl && !failedThumbUrls.has(hoveredPlace.imageUrl)) {
      return hoveredPlace.imageUrl;
    }
    const fallback = hoveredPlace.images?.find(
      (img) => Boolean(img.url) && !failedThumbUrls.has(img.url)
    );
    return fallback?.url ?? null;
  }, [hoveredPlace, failedThumbUrls]);

  const clampedPopupPosition = useMemo(() => {
    if (!hoverPoint) return null;
    const { containerWidth, containerHeight } = hoverPoint;

    const maxLeft = Math.max(
      POPUP_EDGE_PADDING_PX,
      containerWidth - POPUP_WIDTH_PX - POPUP_EDGE_PADDING_PX
    );
    const left = Math.max(
      POPUP_EDGE_PADDING_PX,
      Math.min(maxLeft, hoverPoint.x - POPUP_WIDTH_PX / 2)
    );

    const aboveTop = hoverPoint.y - MARKER_PILL_CLEARANCE_PX - popupHeight;
    const belowTop = hoverPoint.y + MARKER_PILL_CLEARANCE_PX;
    const preferredTop =
      aboveTop >= POPUP_TOP_SAFE_PX ? aboveTop : belowTop;

    const maxTop = Math.max(
      POPUP_EDGE_PADDING_PX,
      containerHeight - popupHeight - POPUP_EDGE_PADDING_PX
    );
    const top = Math.max(
      POPUP_EDGE_PADDING_PX,
      Math.min(maxTop, preferredTop)
    );

    return { left, top };
  }, [hoverPoint, popupHeight]);

  return (
    <div className="relative h-full min-h-[340px] w-full overflow-hidden rounded-[18px]">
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

      {/* Live map update status pill when revision is in progress */}
      <AnimatePresence>
        {isUpdating && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            role="status"
            className="pointer-events-none absolute left-3.5 right-3.5 top-16 z-20 flex justify-center"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/85 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-md backdrop-blur-xl">
              <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
              <span>
                {locale === "darija"
                  ? "جاري تحديث المسار والأرقام..."
                  : "Mise à jour de l’itinéraire..."}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Status pill when no places have coordinates */}
      {!isUpdating && validPlaces.length === 0 && (
        <div
          role="status"
          className="pointer-events-none absolute left-3.5 right-3.5 top-16 z-20 flex justify-center"
        >
          <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-border/80 bg-background/85 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-md backdrop-blur-xl">
            <MapPinOff className="h-3.5 w-3.5 shrink-0 text-accent" />
            <span className="truncate">
              {locale === "darija"
                ? `الإحداثيات ما متوفراش لهاد البلايص — الخريطة مركزة على ${plan.preferences.city.name}`
                : `Coordonnées indisponibles pour ces lieux — centré sur ${plan.preferences.city.name}`}
            </span>
          </div>
        </div>
      )}

      {/* Floating Hover/Focus Preview Card clamped within map container */}
      <AnimatePresence>
        {hoveredPlace && clampedPopupPosition && (
          <motion.div
            ref={handlePopupRef}
            key={hoveredPlace.id}
            initial={{ opacity: 0, y: 4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            style={{
              left: clampedPopupPosition.left,
              top: clampedPopupPosition.top,
              width: POPUP_WIDTH_PX,
            }}
            className="pointer-events-none absolute z-30 rounded-2xl border border-border bg-background/95 p-2.5 shadow-xl backdrop-blur-md"
          >
            <div className="flex items-center gap-2.5">
              {hoveredThumbUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={hoveredThumbUrl}
                  src={hoveredThumbUrl}
                  alt={hoveredPlace.name}
                  onError={() =>
                    setFailedThumbUrls((prev) => {
                      const next = new Set(prev);
                      next.add(hoveredThumbUrl);
                      return next;
                    })
                  }
                  className="h-11 w-11 shrink-0 rounded-xl border border-border/60 object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <p
                  title={hoveredPlace.name}
                  className="line-clamp-2 text-xs leading-snug font-bold text-foreground"
                >
                  {hoveredStopNumber ? (
                    <span className="me-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white align-text-top">
                      {hoveredStopNumber}
                    </span>
                  ) : null}
                  {hoveredPlace.name}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-muted">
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
