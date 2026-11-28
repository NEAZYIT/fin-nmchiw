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

function mapNominatimLayer(item: {
  class?: string;
  type?: string;
  addresstype?: string;
}): string {
  const cls = (item.class ?? "").toLowerCase();
  const type = (item.type ?? "").toLowerCase();
  const addr = (item.addresstype ?? "").toLowerCase();
  if (
    cls === "amenity" ||
    cls === "tourism" ||
    cls === "leisure" ||
    cls === "shop" ||
    cls === "historic" ||
    cls === "natural" ||
    type === "beach" ||
    type === "bay" ||
    type === "coastline" ||
    type === "marina" ||
    type === "park" ||
    type === "garden" ||
    type === "recreation_ground" ||
    type === "attraction" ||
    type === "cafe" ||
    type === "restaurant"
  ) {
    return "venue";
  }
  if (cls === "highway" || addr === "road") return "street";
  if (addr === "suburb" || addr === "neighbourhood" || addr === "quarter") {
    return "neighbourhood";
  }
  if (addr === "city" || addr === "town" || addr === "village" || addr === "municipality") {
    return "locality";
  }
  if (cls === "place" || cls === "boundary") return "locality";
  return "address";
}

async function geocodeNominatimMorocco(params: {
  text: string;
  size: number;
  focusPoint?: [number, number];
  boundaryRadiusKm?: number;
  signal?: AbortSignal;
}): Promise<GeocodeCandidate[]> {
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("countrycodes", "ma");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", String(params.size));
    url.searchParams.set("q", params.text);
    if (params.focusPoint && params.boundaryRadiusKm && params.boundaryRadiusKm > 0) {
      const [lon, lat] = params.focusPoint;
      const dLat = params.boundaryRadiusKm / 111;
      const dLon = params.boundaryRadiusKm / (111 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
      url.searchParams.set(
        "viewbox",
        `${(lon - dLon).toFixed(4)},${(lat + dLat).toFixed(4)},${(lon + dLon).toFixed(4)},${(lat - dLat).toFixed(4)}`
      );
      url.searchParams.set("bounded", "1");
    }

    const timeoutSignal = AbortSignal.timeout(Math.min(3500, OUTING_CONFIG.timeouts.geocodeMs));
    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "FinNmchiw/1.0 (https://fin-nmchiw.vercel.app)",
      },
      signal: params.signal ? AbortSignal.any([params.signal, timeoutSignal]) : timeoutSignal,
    });
    if (!response.ok) return [];

    const items = (await response.json()) as Array<{
      place_id?: number;
      name?: string;
      display_name?: string;
      lat?: string;
      lon?: string;
      class?: string;
      type?: string;
      addresstype?: string;
      address?: {
        city?: string;
        town?: string;
        village?: string;
        municipality?: string;
        road?: string;
        suburb?: string;
      };
    }>;

    if (!Array.isArray(items)) return [];

    const results: GeocodeCandidate[] = [];
    for (let idx = 0; idx < items.length; idx += 1) {
      const item = items[idx];
      const lat = Number(item.lat);
      const lon = Number(item.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      const locality =
        item.address?.city ??
        item.address?.town ??
        item.address?.village ??
        item.address?.municipality ??
        null;
      const shortLabel = [
        item.name || item.address?.road || item.address?.suburb,
        item.address?.road && item.address.road !== item.name ? item.address.road : null,
        locality,
        "Maroc",
      ]
        .filter(Boolean)
        .join(", ");
      results.push({
        id: `osm-${item.place_id ?? idx}`,
        name: item.name || item.display_name?.split(",")[0]?.trim() || params.text,
        label: shortLabel || item.display_name || params.text,
        latitude: lat,
        longitude: lon,
        locality,
        countryCode: "MAR",
        layer: mapNominatimLayer(item),
      });
    }
    return results;
  } catch {
    return [];
  }
}

async function geocodePhotonMorocco(params: {
  text: string;
  size: number;
  focusPoint?: [number, number];
  signal?: AbortSignal;
}): Promise<GeocodeCandidate[]> {
  try {
    const url = new URL("https://photon.komoot.io/api/");
    url.searchParams.set("q", params.text);
    url.searchParams.set("limit", String(params.size));
    if (params.focusPoint) {
      url.searchParams.set("lon", String(params.focusPoint[0]));
      url.searchParams.set("lat", String(params.focusPoint[1]));
    }

    const timeoutSignal = AbortSignal.timeout(Math.min(3000, OUTING_CONFIG.timeouts.geocodeMs));
    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "FinNmchiw/1.0 (https://fin-nmchiw.vercel.app)",
      },
      signal: params.signal ? AbortSignal.any([params.signal, timeoutSignal]) : timeoutSignal,
    });
    if (!response.ok) return [];
    const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
    if (!contentType.includes("json")) return [];

    const data = (await response.json()) as {
      features?: Array<{
        geometry?: { coordinates?: [number, number] };
        properties?: {
          osm_id?: number;
          name?: string;
          street?: string;
          city?: string;
          countrycode?: string;
          osm_key?: string;
          osm_value?: string;
          type?: string;
        };
      }>;
    };

    return (data.features ?? [])
      .filter((f) => {
        const cc = (f.properties?.countrycode ?? "").toUpperCase();
        return (
          cc === "MA" &&
          Array.isArray(f.geometry?.coordinates) &&
          f.geometry.coordinates.length >= 2
        );
      })
      .map((f, idx) => {
        const [lon, lat] = f.geometry!.coordinates!;
        const p = f.properties ?? {};
        const shortLabel = [p.name, p.street, p.city, "Maroc"]
          .filter(Boolean)
          .join(", ");
        const layer = mapNominatimLayer({
          class: p.osm_key,
          type: p.osm_value,
          addresstype: p.type,
        });
        return {
          id: `photon-${p.osm_id ?? idx}`,
          name: p.name ?? params.text,
          label: shortLabel || params.text,
          latitude: lat,
          longitude: lon,
          locality: p.city ?? null,
          countryCode: "MAR",
          layer,
        } satisfies GeocodeCandidate;
      });
  } catch {
    return [];
  }
}

/**
 * Geocodes a place query scoped to Morocco (MA) using HeiGIT Pelias v1,
 * enriched in parallel with OpenStreetMap Nominatim and Photon for accurate Moroccan POIs.
 */
export async function geocodeMorocco(params: {
  text: string;
  size?: number;
  focusPoint?: [number, number];
  boundaryRadiusKm?: number;
  signal?: AbortSignal;
}): Promise<GeocodeCandidate[]> {
  const env = getServerEnv();
  const size = params.size ?? 5;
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
  url.searchParams.set("size", String(size));

  const peliasPromise: Promise<GeocodeCandidate[]> = fetch(url.toString(), {
    method: "GET",
    headers: {
      Authorization: env.OPENROUTESERVICE_API_KEY,
      Accept: "application/json",
    },
    signal: params.signal ?? AbortSignal.timeout(OUTING_CONFIG.timeouts.geocodeMs),
  })
    .then(async (response) => {
      if (!response.ok) return [];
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
    })
    .catch(() => []);

  const nominatimPromise = geocodeNominatimMorocco({
    text: params.text,
    size,
    focusPoint: params.focusPoint,
    boundaryRadiusKm: params.boundaryRadiusKm,
    signal: params.signal,
  });

  const photonPromise = geocodePhotonMorocco({
    text: params.text,
    size,
    focusPoint: params.focusPoint,
    signal: params.signal,
  });

  const [peliasResults, nominatimResults, photonResults] = await Promise.all([
    peliasPromise,
    nominatimPromise,
    photonPromise,
  ]);

  // Prefer specific venue/street/address matches from OSM/Photon/Pelias ahead of generic locality centroids
  return [...photonResults, ...nominatimResults, ...peliasResults];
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
