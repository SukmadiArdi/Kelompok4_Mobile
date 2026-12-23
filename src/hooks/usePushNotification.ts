import { useState, useEffect, useCallback, useRef } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import {
  checkNotificationPermission,
  requestNotificationPermission,
  getExpoPushToken,
  registerDeviceToServer,
  getCachedDeviceRegistration,
  clearDeviceRegistration,
  isPhysicalDevice,
  getExpoProjectId,
  DeviceRegistrationData,
  NotificationPermissionState,
} from '../services/notificationService';

export interface UsePushNotificationReturn {
  pushToken: string | null;
  permission: NotificationPermissionState | null;
  isRegistered: boolean;
  isLoading: boolean;
  isPhysical: boolean;
  projectId: string | undefined;
  error: string | null;
  deviceInfo: DeviceRegistrationData | null;
  requestPermissionAndRegister: () => Promise<DeviceRegistrationData | null>;
  refreshStatus: () => Promise<void>;
  resetRegistration: () => Promise<void>;
}

export function usePushNotification(): UsePushNotificationReturn {
  const { user } = useAuth();
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [permission, setPermission] = useState<NotificationPermissionState | null>(null);
  const [isRegistered, setIsRegistered] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [deviceInfo, setDeviceInfo] = useState<DeviceRegistrationData | null>(null);

  const isMountedRef = useRef<boolean>(true);
  const isPhysical = isPhysicalDevice();
  const projectId = getExpoProjectId();

  const refreshStatus = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const permState = await checkNotificationPermission();
      if (isMountedRef.current) {
        setPermission(permState);
      }

      const cached = await getCachedDeviceRegistration();
      if (isMountedRef.current) {
        if (cached && cached.pushToken) {
          setPushToken(cached.pushToken);
          setDeviceInfo(cached);
          setIsRegistered(true);
        } else {
          setPushToken(null);
          setDeviceInfo(null);
          setIsRegistered(false);
        }
      }
    } catch (err: any) {
      console.warn('[usePushNotification] Error saat refresh status:', err);
      if (isMountedRef.current) {
        setError(err?.message || 'Gagal memeriksa status notifikasi.');
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshStatus();
    return () => {
      isMountedRef.current = false;
    };
  }, [refreshStatus]);

  /**
   * Alur pendaftaran ExponentPushToken (Modul 6 Bab 3):
   * 1. Cek perangkat fisik (Device.isDevice)
   * 2. Setup Saluran Notifikasi Android
   * 3. Minta izin OS (requestPermissionsAsync)
   * 4. Ambil ExponentPushToken (getExpoPushTokenAsync)
   * 5. Simpan ke Local Storage & Supabase user_devices
   */
  const requestPermissionAndRegister = useCallback(async (): Promise<DeviceRegistrationData | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const reqPerm = await requestNotificationPermission();
      if (isMountedRef.current) {
        setPermission(reqPerm);
      }

      if (!reqPerm.granted) {
        const msg = 'Izin notifikasi tidak diberikan. Harap aktifkan izin di pengaturan perangkat.';
        if (isMountedRef.current) {
          setError(msg);
        }
        Alert.alert('Izin Ditolak', msg);
        return null;
      }

      const token = await getExpoPushToken();
      if (isMountedRef.current) {
        setPushToken(token);
      }

      const result = await registerDeviceToServer(token, user);
      if (isMountedRef.current) {
        setDeviceInfo(result.data);
        setIsRegistered(true);
      }

      Alert.alert(
        'Token Push Berhasil Diperoleh!',
        `Perangkat berhasil didaftarkan.\n\nExponentPushToken:\n${token}`
      );

      return result.data;
    } catch (err: any) {
      const errMsg = err?.message || 'Gagal mendaftarkan perangkat untuk push notification.';
      console.warn('[usePushNotification] Error registrasi:', errMsg);
      if (isMountedRef.current) {
        setError(errMsg);
      }
      Alert.alert('Registrasi Token Gagal', errMsg);
      return null;
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [user]);

  const resetRegistration = useCallback(async () => {
    setIsLoading(true);
    try {
      await clearDeviceRegistration();
      if (isMountedRef.current) {
        setPushToken(null);
        setDeviceInfo(null);
        setIsRegistered(false);
        setError(null);
      }
      Alert.alert('Direset', 'Data token push perangkat telah dibersihkan.');
    } catch (err: any) {
      Alert.alert('Gagal', err?.message || 'Gagal mereset data token.');
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  return {
    pushToken,
    permission,
    isRegistered,
    isLoading,
    isPhysical,
    projectId,
    error,
    deviceInfo,
    requestPermissionAndRegister,
    refreshStatus,
    resetRegistration,
  };
}

export default usePushNotification;
