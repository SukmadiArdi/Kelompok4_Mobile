import { calculateDistanceHaversine, formatDistance } from '@/utils/geofencing';

export interface RoadRouteResult {
  /** Pasangan [lat, lng] untuk Leaflet L.polyline */
  coordinates: [number, number][];
  /** Jarak dalam meter */
  distanceMeters: number;
  /** Label jarak ramah pengguna (mis. "42.6 km" / "850 m") */
  distanceText: string;
  /** Estimasi durasi berkendara dalam detik (null jika fallback garis lurus) */
  durationSeconds: number | null;
  /** Label estimasi waktu tempuh (mis. "1 jam 15 mnt" / "24 mnt") */
  durationText: string | null;
  /** true = rute jalan raya asli OSRM, false = fallback garis lurus (antar-pulau / offline) */
  isRoadRoute: boolean;
}

const routeCache = new Map<string, RoadRouteResult>();
const OSRM_BASE_URL = 'https://router.project-osrm.org/route/v1/driving';

export function formatRouteDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '1 mnt';
  const totalMinutes = Math.max(1, Math.round(seconds / 60));
  if (totalMinutes < 60) {
    return `${totalMinutes} mnt`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0 ? `${days} hari ${remHours} jam` : `${days} hari`;
  }
  return mins > 0 ? `${hours} jam ${mins} mnt` : `${hours} jam`;
}

function buildFallbackRoute(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): RoadRouteResult {
  const straightMeters = calculateDistanceHaversine(originLat, originLng, destLat, destLng);
  return {
    coordinates: [
      [originLat, originLng],
      [destLat, destLng],
    ],
    distanceMeters: straightMeters,
    distanceText: formatDistance(straightMeters),
    durationSeconds: null,
    durationText: null,
    isRoadRoute: false,
  };
}

/**
 * Mengambil rute jalan raya & estimasi waktu tempuh (ETA) gratis dari OSRM (OpenStreetMap Routing).
 * - Menggunakan cache berbasis grid ~100 m agar pergerakan GPS kecil tidak spam request.
 * - Jika destinasi berada di pulau terpisah tanpa jalur darat atau perangkat offline,
 *   otomatis fallback ke garis lurus Haversine tanpa error.
 */
export async function fetchRoadRoute(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  signal?: AbortSignal
): Promise<RoadRouteResult> {
  // Grid 3 desimal (~110 m) untuk efisiensi cache
  const cacheKey = `${originLat.toFixed(3)},${originLng.toFixed(3)}->${destLat.toFixed(4)},${destLng.toFixed(4)}`;
  const cached = routeCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort);

  try {
    const url = `${OSRM_BASE_URL}/${originLng},${originLat};${destLng},${destLat}?overview=simplified&geometries=geojson`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return buildFallbackRoute(originLat, originLng, destLat, destLng);
    }

    const json = (await response.json()) as {
      code?: string;
      routes?: {
        distance: number;
        duration: number;
        geometry?: { coordinates?: [number, number][] };
      }[];
    };

    const route = json?.routes?.[0];
    const geoCoords = route?.geometry?.coordinates;

    if (json?.code !== 'Ok' || !route || !Array.isArray(geoCoords) || geoCoords.length < 2) {
      const fallback = buildFallbackRoute(originLat, originLng, destLat, destLng);
      routeCache.set(cacheKey, fallback);
      return fallback;
    }

    // GeoJSON berformat [lng, lat] -> ubah menjadi [lat, lng] untuk Leaflet
    const latLngCoords: [number, number][] = geoCoords.map(([lng, lat]) => [lat, lng]);

    const result: RoadRouteResult = {
      coordinates: latLngCoords,
      distanceMeters: route.distance,
      distanceText: formatDistance(route.distance),
      durationSeconds: route.duration,
      durationText: formatRouteDuration(route.duration),
      isRoadRoute: true,
    };

    // Batasi ukuran cache agar memori tetap ringan
    if (routeCache.size > 40) {
      const firstKey = routeCache.keys().next().value;
      if (firstKey) routeCache.delete(firstKey);
    }
    routeCache.set(cacheKey, result);
    return result;
  } catch {
    return buildFallbackRoute(originLat, originLng, destLat, destLng);
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}
