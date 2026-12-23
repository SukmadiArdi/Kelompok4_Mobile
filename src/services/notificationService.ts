import { Platform } from 'react-native';
import type * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { User } from '../types';
import { getNotificationsModule } from '../utils/safeNotifications';
import {
  configureForegroundNotificationHandler,
  ensureAndroidNotificationChannel,
  triggerLocalNotification as triggerLocalNotif,
} from './pushNotificationService';

// =========================================================================
// [MODUL 6: REGISTRASI PERANGKAT & PENDAFTARAN TOKEN PUSH LOKALTRIP]
// =========================================================================

export interface DeviceRegistrationData {
  id: string;
  userId?: string | null;
  userEmail?: string | null;
  pushToken: string;
  platform: 'android' | 'ios' | 'web' | 'unknown';
  deviceName: string;
  modelName: string;
  osVersion: string;
  isPhysical: boolean;
  registeredAt: string;
  syncedWithServer: boolean;
}

export interface NotificationPermissionState {
  status: Notifications.PermissionStatus;
  granted: boolean;
  canAskAgain: boolean;
}

const STORAGE_KEYS = {
  PUSH_TOKEN: '@lokaltrip_push_token',
  DEVICE_REGISTRATION: '@lokaltrip_device_registration',
};

export function isPhysicalDevice(): boolean {
  return Platform.OS !== 'web' && Device.isDevice;
}

export function getExpoProjectId(): string | undefined {
  return (
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId
  );
}

/**
 * Konfigurasi Saluran Pemberitahuan Android (Android 8.0+ / API 26+)
 */
export async function setupAndroidNotificationChannel(): Promise<void> {
  configureForegroundNotificationHandler();
  await ensureAndroidNotificationChannel();
}

/**
 * Memeriksa status izin notifikasi sistem operasi saat ini.
 */
export async function checkNotificationPermission(): Promise<NotificationPermissionState> {
  const Notifications = await getNotificationsModule();
  if (!Notifications || Platform.OS === 'web') {
    return {
      status: 'undetermined' as Notifications.PermissionStatus,
      granted: false,
      canAskAgain: true,
    };
  }
  try {
    configureForegroundNotificationHandler();
    const settings = await Notifications.getPermissionsAsync();
    return {
      status: settings.status,
      granted: settings.granted,
      canAskAgain: settings.canAskAgain,
    };
  } catch (err) {
    console.error('[NotificationService] Error memeriksa permission:', err);
    return {
      status: Notifications.PermissionStatus.UNDETERMINED,
      granted: false,
      canAskAgain: true,
    };
  }
}

/**
 * Meminta izin notifikasi runtime kepada pengguna (Android 13+ & iOS).
 */
export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  const Notifications = await getNotificationsModule();
  if (!Notifications || Platform.OS === 'web') {
    return {
      status: 'denied' as Notifications.PermissionStatus,
      granted: false,
      canAskAgain: false,
    };
  }
  try {
    await setupAndroidNotificationChannel();
    const settings = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });

    return {
      status: settings.status,
      granted: settings.granted,
      canAskAgain: settings.canAskAgain,
    };
  } catch (err) {
    console.error('[NotificationService] Error meminta permission:', err);
    return {
      status: Notifications.PermissionStatus.DENIED,
      granted: false,
      canAskAgain: false,
    };
  }
}

/**
 * Mengambil ExponentPushToken unik perangkat mengikuti 4 langkah Modul 6:
 * 1. Validasi perangkat fisik (Device.isDevice)
 * 2. Setup Saluran Pemberitahuan Android (AndroidImportance.MAX)
 * 3. Memeriksa / meminta izin notifikasi
 * 4. Mengambil token dengan `Notifications.getExpoPushTokenAsync({ projectId })`
 */
export async function getExpoPushToken(): Promise<string> {
  // 1. Validasi Perangkat Fisik
  if (!isPhysicalDevice()) {
    throw new Error(
      'Push Notification jarak jauh memerlukan perangkat fisik (Android/iOS). Emulator/Simulator atau Web tidak memiliki ExponentPushToken asli.'
    );
  }

  // 2. Setup Android Notification Channel (Wajib Android 8.0+)
  await setupAndroidNotificationChannel();

  // 3. Cek & Minta Izin OS
  const perm = await checkNotificationPermission();
  if (!perm.granted) {
    const req = await requestNotificationPermission();
    if (!req.granted) {
      throw new Error('Izin notifikasi ditolak oleh pengguna. Aktifkan izin notifikasi di pengaturan perangkat.');
    }
  }

  // 4. Ekstrak EAS projectId dari app.json via expo-constants
  const projectId = getExpoProjectId();
  if (!projectId) {
    throw new Error('EAS projectId tidak ditemukan di app.json (extra.eas.projectId).');
  }

  const Notifications = await getNotificationsModule();
  if (!Notifications) {
    throw new Error('Modul native expo-notifications tidak tersedia pada runtime ini.');
  }

  try {
    const tokenResult = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenResult.data;
    console.log('[NotificationService] ExponentPushToken berhasil diperoleh:', token);
    return token;
  } catch (error: any) {
    const detail = error?.message || 'Gagal menghubungi Expo Push Service.';
    throw new Error(
      `Gagal mengambil ExponentPushToken: ${detail}. Pastikan koneksi internet aktif dan kredensial FCM/EAS telah dikonfigurasi.`
    );
  }
}

/**
 * Menyimpan token & metadata perangkat ke AsyncStorage dan Supabase (`user_devices`).
 */
export async function registerDeviceToServer(
  token: string,
  user?: User | null
): Promise<{ success: boolean; data: DeviceRegistrationData; message: string }> {
  const deviceId = `dev_${Platform.OS}_${Date.now().toString(36)}`;
  const deviceName = Device.deviceName || `${Device.brand || 'Device'} ${Device.modelName || Platform.OS}`;
  const modelName = Device.modelName || 'Generic';
  const osVersion = Device.osVersion || `${Platform.OS}`;
  const platform = (Platform.OS as 'android' | 'ios' | 'web' | 'unknown') || 'unknown';
  const now = new Date().toISOString();

  const registrationData: DeviceRegistrationData = {
    id: deviceId,
    userId: user?.id || null,
    userEmail: user?.email || null,
    pushToken: token,
    platform,
    deviceName,
    modelName,
    osVersion,
    isPhysical: Device.isDevice,
    registeredAt: now,
    syncedWithServer: false,
  };

  try {
    await AsyncStorage.setItem(STORAGE_KEYS.PUSH_TOKEN, token);
    await AsyncStorage.setItem(
      STORAGE_KEYS.DEVICE_REGISTRATION,
      JSON.stringify(registrationData)
    );
  } catch (err) {
    console.warn('[NotificationService] Gagal menyimpan ke AsyncStorage:', err);
  }

  let serverSyncSuccess = false;
  if (isSupabaseConfigured()) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUserId = sessionData.session?.user?.id;
      if (authUserId) {
        const { error } = await supabase.from('user_devices').upsert(
          {
            id: deviceId,
            user_id: authUserId,
            push_token: token,
            device_name: deviceName,
            platform: Platform.OS,
            model_name: modelName,
            os_version: osVersion,
            is_active: true,
            registered_at: now,
            updated_at: now,
          },
          { onConflict: 'push_token' }
        );

        if (!error) {
          serverSyncSuccess = true;
          registrationData.syncedWithServer = true;
          await AsyncStorage.setItem(
            STORAGE_KEYS.DEVICE_REGISTRATION,
            JSON.stringify(registrationData)
          );
        } else {
          console.warn('[NotificationService] Gagal sync ke tabel user_devices Supabase:', error.message);
        }
      }
    } catch (err) {
      console.warn('[NotificationService] Exception saat simpan ke Supabase:', err);
    }
  }

  return {
    success: true,
    data: registrationData,
    message: serverSyncSuccess
      ? 'Perangkat LokalTrip berhasil terdaftar dan ExponentPushToken tersimpan di Supabase.'
      : 'Perangkat LokalTrip berhasil terdaftar dan ExponentPushToken tersimpan di penyimpanan lokal.',
  };
}

export async function getCachedDeviceRegistration(): Promise<DeviceRegistrationData | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.DEVICE_REGISTRATION);
    if (!raw) return null;
    return JSON.parse(raw) as DeviceRegistrationData;
  } catch {
    return null;
  }
}

export async function getCachedPushToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(STORAGE_KEYS.PUSH_TOKEN);
  } catch {
    return null;
  }
}

export async function clearDeviceRegistration(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.PUSH_TOKEN);
    await AsyncStorage.removeItem(STORAGE_KEYS.DEVICE_REGISTRATION);
  } catch (err) {
    console.error('Gagal clear device registration:', err);
  }
}

export const triggerLocalNotification = triggerLocalNotif;

export function addNotificationResponseListener(
  callback: (response: Notifications.NotificationResponse) => void
): Notifications.EventSubscription {
  let innerSub: Notifications.EventSubscription | null = null;
  let cancelled = false;
  void getNotificationsModule().then((Notifications) => {
    if (!Notifications || cancelled) return;
    innerSub = Notifications.addNotificationResponseReceivedListener(callback);
  });
  return {
    remove: () => {
      cancelled = true;
      innerSub?.remove();
    },
  };
}

export function addNotificationReceivedListener(
  callback: (notification: Notifications.Notification) => void
): Notifications.EventSubscription {
  let innerSub: Notifications.EventSubscription | null = null;
  let cancelled = false;
  void getNotificationsModule().then((Notifications) => {
    if (!Notifications || cancelled) return;
    innerSub = Notifications.addNotificationReceivedListener(callback);
  });
  return {
    remove: () => {
      cancelled = true;
      innerSub?.remove();
    },
  };
}
