import "server-only";
import { getServerEnv } from "@/shared/config/env.server";
import { OUTING_CONFIG } from "@/shared/config/outing-config";

export interface GeocodeCandidate {
  id: string;
  name: string;
  label: string;
  latitude: number;
  longitude: number;
  locality: string | null;
  countryCode: string | null;
  layer: string | null;
}

export interface RouteResult {
  mode: "driving-car" | "foot-walking";
  distanceMeters: number;
  durationSeconds: number;
  segmentSeconds: number[];
  geometry: {
    type: "LineString";
    coordinates: [number, number][];
  };
}

/**
 * Geocodes a place query scoped to Morocco (MA) using HeiGIT Pelias v1.
 */
export async function geocodeMorocco(params: {
  text: string;
  size?: number;
  focusPoint?: [number, number];
  boundaryRadiusKm?: number;
  signal?: AbortSignal;
}): Promise<GeocodeCandidate[]> {
  const env = getServerEnv();
  const url = new URL(`${env.GEOCODING_BASE_URL.replace(/\/$/, "")}/search`);
  url.searchParams.set("text", params.text);
  url.searchParams.set("boundary.country", "MA");
  if (params.focusPoint) {
    url.searchParams.set("focus.point.lon", String(params.focusPoint[0]));
    url.searchParams.set("focus.point.lat", String(params.focusPoint[1]));
    if (params.boundaryRadiusKm && params.boundaryRadiusKm > 0) {
      url.searchParams.set("boundary.circle.lon", String(params.focusPoint[0]));
      url.searchParams.set("boundary.circle.lat", String(params.focusPoint[1]));
      url.searchParams.set("boundary.circle.radius", String(params.boundaryRadiusKm));
    }
  }
  url.searchParams.set("size", String(params.size ?? 5));

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Authorization: env.OPENROUTESERVICE_API_KEY,
      Accept: "application/json",
    },
    signal: params.signal ?? AbortSignal.timeout(OUTING_CONFIG.timeouts.geocodeMs),
  });

  if (!response.ok) {
    throw new Error(`HeiGIT Pelias geocoding failed with HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    features?: Array<{
      geometry?: { coordinates?: [number, number] };
      properties?: {
        id?: string;
        name?: string;
        label?: string;
        locality?: string;
        country_a?: string;
        layer?: string;
      };
    }>;
  };

  return (data.features ?? [])
    .filter((f) => Array.isArray(f.geometry?.coordinates) && f.geometry.coordinates.length >= 2)
    .map((f, index) => {
      const [lon, lat] = f.geometry!.coordinates!;
      return {
        id: f.properties?.id ?? `pelias-${index}`,
        name: f.properties?.name ?? params.text,
        label: f.properties?.label ?? params.text,
        longitude: lon,
        latitude: lat,
        locality: f.properties?.locality ?? null,
        countryCode: f.properties?.country_a ?? null,
        layer: f.properties?.layer ?? null,
      };
    });
}

/**
 * Computes a route between [longitude, latitude] waypoints using HeiGIT OpenRouteService v2.
 */
export async function getRouteMorocco(params: {
  coordinates: [number, number][];
  profile?: "driving-car" | "foot-walking";
  signal?: AbortSignal;
}): Promise<RouteResult> {
  if (params.coordinates.length < 2) {
    throw new Error("At least 2 coordinates are required to compute a route");
  }

  const env = getServerEnv();
  const profile = params.profile ?? "driving-car";
  const endpoint = `${env.OPENROUTESERVICE_BASE_URL.replace(/\/$/, "")}/directions/${profile}/geojson`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: env.OPENROUTESERVICE_API_KEY,
      "Content-Type": "application/json",
      Accept: "application/json, application/geo+json",
    },
    body: JSON.stringify({ coordinates: params.coordinates }),
    signal: params.signal ?? AbortSignal.timeout(OUTING_CONFIG.timeouts.routeMs),
  });

  if (!response.ok) {
    throw new Error(`HeiGIT ORS routing failed with HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    features?: Array<{
      geometry?: { type: "LineString"; coordinates: [number, number][] };
      properties?: { summary?: { distance?: number; duration?: number }; segments?: { duration: number }[] };
    }>;
  };

  const feature = data.features?.[0];
  if (!feature?.geometry || !feature.properties?.summary) {
    throw new Error("HeiGIT ORS returned no route geometry");
  }

  return {
    mode: profile,
    distanceMeters: Math.round(feature.properties.summary.distance ?? 0),
    durationSeconds: Math.round(feature.properties.summary.duration ?? 0),
    segmentSeconds: feature.properties.segments?.map((segment) => segment.duration) ?? [],
    geometry: feature.geometry,
  };
}
