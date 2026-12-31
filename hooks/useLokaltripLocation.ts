import { useState, useEffect, useRef, useCallback } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { calculateDistanceHaversine } from '@/utils/geofencing';

export interface LokaltripCoordinates {
  latitude: number;
  longitude: number;
}

export interface UseLokaltripLocationReturn {
  location: LokaltripCoordinates | null;
  accuracy: number | null;
  address: string | null;
  loading: boolean;
  error: string | null;
  isTracking: boolean;
  lastUpdatedAt: number | null;
  refreshLocation: () => Promise<void>;
}

const WATCH_TIME_INTERVAL_MS = 5000;
const WATCH_DISTANCE_INTERVAL_M = 15;
const REGEOCODE_MIN_DISTANCE_M = 150;

/**
 * Format objek hasil reverse geocode menjadi string alamat yang mudah dibaca (jalan, kecamatan, kota, provinsi).
 */
export function formatGeocodedAddress(geo: Location.LocationGeocodedAddress): string {
  const streetName = geo.street || geo.name || '';
  const streetNo = geo.streetNumber ? ` No. ${geo.streetNumber}` : '';
  const road = streetName ? `${streetName}${streetNo}` : '';
  const district = geo.district || geo.subregion || '';
  const city = geo.city || '';
  const region = geo.region || '';

  const addressComponents = [road, district, city, region].filter(Boolean);

  if (addressComponents.length > 0) {
    return addressComponents.join(', ');
  }

  if (geo.formattedAddress) {
    return geo.formattedAddress;
  }

  return 'Alamat tidak teridentifikasi';
}

/**
 * Custom Hook untuk pelacakan GPS Real-Time (`watchPositionAsync`) dan Reverse Geocoding aplikasi LokalTrip.
 *
 * Fitur:
 * - Meminta izin lokasi foreground (`requestForegroundPermissionsAsync`) & menangani penolakan (Deny).
 * - Mengambil posisi awal secepat mungkin (`getLastKnownPositionAsync` + `getCurrentPositionAsync`).
 * - Melacak pergerakan posisi secara live (`watchPositionAsync`) dengan interval hemat baterai
 *   (update setiap pindah >= 15 meter atau tiap 5 detik) dan otomatis unsubscribe saat unmount.
 * - Reverse geocoding di-throttle (hanya dipanggil ulang bila berpindah >= 150 m atau saat refresh manual).
 */
export interface UseLokaltripLocationOptions {
  /** Whether tracking is currently enabled (e.g. tied to screen focus). Defaults to true. */
  enabled?: boolean;
  /** Whether to maintain a continuous watchPositionAsync subscription. Defaults to true. */
  watch?: boolean;
}

export function useLokaltripLocation(
  options: UseLokaltripLocationOptions = {}
): UseLokaltripLocationReturn {
  const { enabled = true, watch = true } = options;
  const [location, setLocation] = useState<LokaltripCoordinates | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isTracking, setIsTracking] = useState<boolean>(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);

  const latestRequest = useRef(0);
  const mountedRef = useRef(true);
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const lastGeocodedCoordsRef = useRef<LokaltripCoordinates | null>(null);

  const resolveAddress = useCallback(async (coords: LokaltripCoordinates, force = false) => {
    if (Platform.OS === 'web') {
      if (mountedRef.current) {
        setAddress('Alamat otomatis hanya tersedia di aplikasi seluler.');
      }
      return;
    }

    const prev = lastGeocodedCoordsRef.current;
    if (!force && prev) {
      const movedMeters = calculateDistanceHaversine(
        prev.latitude,
        prev.longitude,
        coords.latitude,
        coords.longitude
      );
      if (movedMeters < REGEOCODE_MIN_DISTANCE_M) {
        return;
      }
    }

    lastGeocodedCoordsRef.current = coords;
    try {
      const [place] = await Location.reverseGeocodeAsync(coords);
      if (!mountedRef.current) return;
      setAddress(place ? formatGeocodedAddress(place) : 'Alamat tidak ditemukan untuk titik ini.');
    } catch {
      if (!mountedRef.current) return;
      if (force) {
        setAddress('Gagal menerjemahkan koordinat menjadi alamat.');
      }
    }
  }, []);

  const applyPosition = useCallback(
    (position: Location.LocationObject, forceGeocode = false) => {
      if (!mountedRef.current) return;
      const coords: LokaltripCoordinates = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      setLocation(coords);
      setAccuracy(position.coords.accuracy);
      setLastUpdatedAt(position.timestamp || Date.now());
      setError(null);
      setLoading(false);
      void resolveAddress(coords, forceGeocode);
    },
    [resolveAddress]
  );

  const startLiveTracking = useCallback(async () => {
    const request = ++latestRequest.current;
    setLoading(true);
    setError(null);

    try {
      // 1. Cek apakah layanan GPS aktif di perangkat
      const hasServices = await Location.hasServicesEnabledAsync();
      if (request !== latestRequest.current || !mountedRef.current) return;
      if (!hasServices) {
        throw new Error('Layanan lokasi tidak aktif. Aktifkan lokasi di pengaturan perangkat.');
      }

      // 2. Minta izin akses lokasi foreground
      const permission = await Location.requestForegroundPermissionsAsync();
      if (request !== latestRequest.current || !mountedRef.current) return;
      if (permission.status !== 'granted') {
        throw new Error('Izin lokasi ditolak. Izinkan akses lokasi di pengaturan untuk menggunakan GPS.');
      }

      // 3. Tampilkan posisi terakhir yang diketahui agar UI langsung responsif
      if (Platform.OS !== 'web') {
        try {
          const lastKnown = await Location.getLastKnownPositionAsync();
          const isRecent =
            lastKnown && Date.now() - (lastKnown.timestamp ?? 0) <= 60000;
          if (isRecent && request === latestRequest.current && mountedRef.current) {
            applyPosition(lastKnown, false);
          }
        } catch {
          // Lanjutkan ke fix GPS aktual
        }
      }

      // 4. Ambil fix awal (Balanced agar cepat dan hemat daya)
      try {
        const initialPos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (request === latestRequest.current && mountedRef.current) {
          applyPosition(initialPos, true);
        }
      } catch {
        // Jika fix awal timeout, watchPositionAsync tetap akan mengirimkan update
      }

      // 5. Hentikan watcher sebelumnya bila ada lalu mulai Live GPS Tracking hanya jika watch aktif
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;

      if (!watch) {
        setIsTracking(false);
        return;
      }

      const sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: WATCH_TIME_INTERVAL_MS,
          distanceInterval: WATCH_DISTANCE_INTERVAL_M,
        },
        (pos) => {
          if (!mountedRef.current) return;
          applyPosition(pos, false);
        }
      );

      if (!mountedRef.current || request !== latestRequest.current) {
        sub.remove();
        return;
      }

      subscriptionRef.current = sub;
      setIsTracking(true);
    } catch (err) {
      if (request === latestRequest.current && mountedRef.current) {
        setLocation(null);
        setAccuracy(null);
        setAddress(null);
        setIsTracking(false);
        setError(err instanceof Error ? err.message : 'Gagal membaca lokasi perangkat.');
        setLoading(false);
      }
    }
  }, [applyPosition, watch]);

  useEffect(() => {
    mountedRef.current = true;
    if (!enabled) {
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
      setIsTracking(false);
      return () => {
        mountedRef.current = false;
      };
    }

    void startLiveTracking();

    return () => {
      mountedRef.current = false;
      latestRequest.current++;
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
    };
  }, [startLiveTracking, enabled]);

  /**
   * Fungsi refresh manual saat pengguna menekan tombol "Ambil Lokasi".
   * Meminta satu fix High Accuracy sekaligus memastikan live watcher aktif.
   */
  const refreshLocation = useCallback(async () => {
    const request = ++latestRequest.current;
    setLoading(true);
    setError(null);

    try {
      const hasServices = await Location.hasServicesEnabledAsync();
      if (request !== latestRequest.current || !mountedRef.current) return;
      if (!hasServices) {
        throw new Error('Layanan lokasi tidak aktif. Aktifkan lokasi di pengaturan perangkat.');
      }

      const permission = await Location.requestForegroundPermissionsAsync();
      if (request !== latestRequest.current || !mountedRef.current) return;
      if (permission.status !== 'granted') {
        throw new Error('Izin lokasi ditolak. Izinkan akses lokasi di pengaturan untuk menggunakan GPS.');
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      if (request !== latestRequest.current || !mountedRef.current) return;
      applyPosition(position, true);

      if (watch && enabled && !subscriptionRef.current) {
        const sub = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: WATCH_TIME_INTERVAL_MS,
            distanceInterval: WATCH_DISTANCE_INTERVAL_M,
          },
          (pos) => {
            if (!mountedRef.current) return;
            applyPosition(pos, false);
          }
        );
        if (!mountedRef.current) {
          sub.remove();
          return;
        }
        subscriptionRef.current = sub;
        setIsTracking(true);
      }
    } catch (err) {
      if (request === latestRequest.current && mountedRef.current) {
        setError(err instanceof Error ? err.message : 'Gagal memperbarui lokasi perangkat.');
        setLoading(false);
      }
    }
  }, [applyPosition, watch, enabled]);

  return {
    location,
    accuracy,
    address,
    loading,
    error,
    isTracking,
    lastUpdatedAt,
    refreshLocation,
  };
}

export default useLokaltripLocation;
