import { useCallback, useEffect, useRef, useState } from 'react';
import { DestinationWeather } from '../types';
import {
  fetchDestinationWeather,
  fetchWeatherWithPromise,
  validateCoordinatesPromise,
} from '../services/weatherService';

/**
 * Custom Hook untuk mengambil data cuaca destinasi dari External API:
 * - Menggunakan Promise.resolve() & .then()/.catch()/.finally() di useEffect
 * - Menggunakan custom async function (async/await) pada fungsi refresh()
 */
export function useDestinationWeather(
  lat: number,
  lng: number,
  destinationName: string
) {
  const [weather, setWeather] = useState<DestinationWeather | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    activeRequest.current = controller;
    const { signal } = controller;

    void Promise.resolve()
      .then(() => {
        if (!signal.aborted) {
          setLoading(true);
          setError(null);
        }
        return validateCoordinatesPromise(lat, lng);
      })
      .then((coords) =>
        fetchWeatherWithPromise(coords.lat, coords.lng, destinationName, signal)
      )
      .then((weatherObject) => {
        if (!signal.aborted) {
          setWeather(weatherObject);
        }
      })
      .catch((err: unknown) => {
        if (!signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Gagal memuat data cuaca dari External API.'
          );
        }
      })
      .finally(() => {
        if (!signal.aborted) {
          setLoading(false);
          activeRequest.current = null;
        }
      });

    return () => {
      activeRequest.current?.abort();
      activeRequest.current = null;
    };
  }, [lat, lng, destinationName]);

  const refresh = useCallback(async () => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);
    setError(null);
    const result = await fetchDestinationWeather(lat, lng, destinationName, controller.signal);
    if (controller.signal.aborted) return;
    activeRequest.current = null;
    if (result.success && result.data) {
      setWeather(result.data);
    } else {
      setError(result.message);
    }
    setLoading(false);
  }, [lat, lng, destinationName]);

  return { weather, loading, error, refresh };
}
