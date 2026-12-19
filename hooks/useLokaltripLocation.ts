import { useState, useEffect, useRef, useCallback } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';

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
  refreshLocation: () => Promise<void>;
}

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
 * Custom Hook untuk mendapatkan lokasi GPS dan Reverse Geocoding aplikasi LokalTrip.
 * 
 * Fitur:
 * - Meminta izin lokasi foreground (requestForegroundPermissionsAsync) & menangani penolakan (Deny).
 * - Mengambil koordinat GPS (getCurrentPositionAsync): latitude, longitude, dan accuracy (meter).
 * - Melakukan Reverse Geocoding (reverseGeocodeAsync) menjadi alamat ramah pengguna.
 * - Optimasi Baterai: Location.Accuracy.Balanced secara default, Location.Accuracy.High hanya saat refresh.
 * - Abaikan hasil lama jika permintaan baru dimulai atau layar ditutup.
 */
export function useLokaltripLocation(): UseLokaltripLocationReturn {
  const [location, setLocation] = useState<LokaltripCoordinates | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const latestRequest = useRef(0);

  /**
   * Mengambil posisi lokasi perangkat dengan akurasi yang dapat disesuaikan.
   */
  const getLocationData = useCallback(async (accuracyLevel: Location.Accuracy) => {
    const request = ++latestRequest.current;
    setLoading(true);
    setError(null);

    try {
      // 1. Cek apakah layanan GPS aktif di perangkat
      const hasServices = await Location.hasServicesEnabledAsync();
      if (request !== latestRequest.current) return;
      if (!hasServices) {
        throw new Error('Layanan lokasi tidak aktif. Aktifkan lokasi di pengaturan perangkat.');
      }

      // 2. Minta izin akses lokasi foreground
      const permission = await Location.requestForegroundPermissionsAsync();
      if (request !== latestRequest.current) return;
      if (permission.status !== 'granted') {
        throw new Error('Izin lokasi ditolak. Izinkan akses lokasi di pengaturan untuk menggunakan GPS.');
      }

      // 3. Ambil posisi GPS dengan akurasi yang dioptimasi
      const position = await Location.getCurrentPositionAsync({
        accuracy: accuracyLevel,
      });

      if (request !== latestRequest.current) return;

      const coords: LokaltripCoordinates = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };

      setLocation(coords);
      setAccuracy(position.coords.accuracy);

      // 4. Reverse Geocoding: ubah koordinat menjadi alamat lengkap
      if (Platform.OS === 'web') {
        setAddress('Alamat otomatis hanya tersedia di aplikasi seluler.');
        return;
      }
      setAddress(null);
      try {
        const [place] = await Location.reverseGeocodeAsync(coords);
        if (request !== latestRequest.current) return;
        setAddress(place ? formatGeocodedAddress(place) : 'Alamat tidak ditemukan untuk titik ini.');
      } catch {
        if (request !== latestRequest.current) return;
        setAddress('Gagal menerjemahkan koordinat menjadi alamat.');
      }
    } catch (err) {
      if (request === latestRequest.current) {
        setLocation(null);
        setAccuracy(null);
        setAddress(null);
        setError(err instanceof Error ? err.message : 'Gagal membaca lokasi perangkat.');
      }
    } finally {
      if (request === latestRequest.current) {
        setLoading(false);
      }
    }
  }, []);

  /**
   * Mengambil lokasi awal saat komponen pertama kali dimuat.
   * Optimasi Baterai: Default menggunakan Accuracy.Balanced untuk menghemat daya.
   */
  useEffect(() => {
    // Default: Balanced Accuracy (Hemat Baterai)
    getLocationData(Location.Accuracy.Balanced);

    return () => {
      latestRequest.current++;
    };
  }, [getLocationData]);

  /**
   * Fungsi refresh manual saat pengguna menekan tombol "Ambil Lokasi".
   * Optimasi Baterai: Menggunakan Accuracy.High hanya atas permintaan pengguna (on-demand).
   */
  const refreshLocation = useCallback(() => getLocationData(Location.Accuracy.High), [getLocationData]);

  return {
    location,
    accuracy,
    address,
    loading,
    error,
    refreshLocation,
  };
}

export default useLokaltripLocation;

