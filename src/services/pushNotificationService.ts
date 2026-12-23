import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getNotificationsModule } from '@/src/utils/safeNotifications';
import {
  ExpoPushMessage,
  ExpoPushTicket,
  ReceivedNotificationItem,
  ScheduledNotificationItem,
} from '@/src/types/notifications';

const EXPO_PUSH_API_URL = 'https://exp.host/--/api/v2/push/send';
const STORAGE_KEY_TOKEN = '@lokaltrip_push_token';
const STORAGE_KEY_HISTORY = '@lokaltrip_notification_history';
const STORAGE_KEY_SCHEDULED = '@lokaltrip_scheduled_notifications';
export const DEFAULT_ANDROID_CHANNEL_ID = 'default';

let foregroundHandlerConfigured = false;
type HistorySubscriber = (items: ReceivedNotificationItem[]) => void;
const historySubscribers = new Set<HistorySubscriber>();

export function subscribeNotificationHistory(listener: HistorySubscriber): () => void {
  historySubscribers.add(listener);
  return () => {
    historySubscribers.delete(listener);
  };
}

function notifyHistorySubscribers(items: ReceivedNotificationItem[]): void {
  historySubscribers.forEach((cb) => {
    try {
      cb(items);
    } catch {
      // ignore subscriber errors
    }
  });
}

/**
 * Konfigurasi penanganan notifikasi saat aplikasi berada di latar depan (Foreground).
 * Menggunakan API Expo SDK 58 (`shouldShowBanner` & `shouldShowList`).
 */
export function configureForegroundNotificationHandler(): void {
  if (foregroundHandlerConfigured) return;
  void getNotificationsModule().then((Notifications) => {
    if (!Notifications || foregroundHandlerConfigured) return;
    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
        }),
      });
      foregroundHandlerConfigured = true;
    } catch (error) {
      console.warn('[PushNotificationService] Gagal mengatur notification handler:', error);
    }
  });
}

/**
 * Menyiapkan Saluran Pemberitahuan Android (Android 8.0+ / API 26+)
 * dengan AndroidImportance.MAX agar banner heads-up, suara, dan getaran aktif.
 */
export async function ensureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const Notifications = await getNotificationsModule();
  if (!Notifications) return;

  try {
    await Notifications.setNotificationChannelAsync(DEFAULT_ANDROID_CHANNEL_ID, {
      name: 'Notifikasi LokalTrip',
      description: 'Pengingat jadwal wisata budaya, status booking, pesanan kriya, dan promo destinasi.',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF6B00',
      enableLights: true,
      enableVibrate: true,
      showBadge: true,
    });
  } catch (err) {
    console.warn('[PushNotificationService] Gagal setup channel Android:', err);
  }
}

/**
 * Memastikan izin notifikasi telah diberikan sebelum menjadwalkan notifikasi lokal.
 */
async function ensureLocalNotificationReady() {
  const Notifications = await getNotificationsModule();
  if (!Notifications) {
    throw new Error('Modul native expo-notifications tidak tersedia di runtime ini.');
  }

  configureForegroundNotificationHandler();
  await ensureAndroidNotificationChannel();

  const existing = await Notifications.getPermissionsAsync();
  let granted = existing.granted;
  if (!granted) {
    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });
    granted = requested.granted;
  }

  if (!granted) {
    throw new Error('Izin notifikasi belum diberikan. Aktifkan izin notifikasi di pengaturan perangkat.');
  }

  return Notifications;
}

/**
 * Validasi format Expo Push Token yang sah
 */
export function isExpoPushToken(token: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const trimmed = token.trim();
  return (
    (trimmed.startsWith('ExponentPushToken[') || trimmed.startsWith('ExpoPushToken[')) &&
    trimmed.endsWith(']') &&
    trimmed.length > 22
  );
}

/**
 * Mengirim Push Notification jarak jauh melalui Expo Push API
 * Endpoint: POST https://exp.host/--/api/v2/push/send
 */
export async function sendPushNotificationFromServer(
  message: ExpoPushMessage
): Promise<ExpoPushTicket> {
  const targetToken = Array.isArray(message.to) ? message.to[0] : message.to;

  if (!targetToken || targetToken.trim().length === 0) {
    throw new Error('Push Token tujuan tidak boleh kosong.');
  }

  if (!isExpoPushToken(targetToken)) {
    return {
      status: 'error',
      message: 'Format Push Token tidak valid. Harus berbentuk ExponentPushToken[...].',
    };
  }

  const payload = {
    to: targetToken.trim(),
    sound: message.sound ?? 'default',
    title: message.title,
    body: message.body,
    data: message.data || { sentAt: new Date().toISOString() },
    priority: message.priority ?? 'high',
    channelId: message.channelId ?? DEFAULT_ANDROID_CHANNEL_ID,
  };

  try {
    const response = await fetch(EXPO_PUSH_API_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const rawText = await response.text();
    let parsed: any = null;
    try {
      parsed = rawText ? JSON.parse(rawText) : null;
    } catch {
      parsed = null;
    }

    if (!response.ok) {
      const apiError =
        parsed?.errors?.[0]?.message || rawText || response.statusText || 'HTTP Error';
      return {
        status: 'error',
        message: `HTTP ${response.status}: ${apiError}`,
      };
    }

    if (parsed?.errors && Array.isArray(parsed.errors) && parsed.errors.length > 0) {
      return {
        status: 'error',
        message: parsed.errors[0]?.message || 'Permintaan ditolak oleh Expo Push API.',
      };
    }

    if (parsed?.data) {
      const ticketData = Array.isArray(parsed.data) ? parsed.data[0] : parsed.data;
      return {
        status: ticketData.status === 'ok' ? 'ok' : 'error',
        id: ticketData.id,
        message: ticketData.message,
        details: ticketData.details,
      };
    }

    return {
      status: 'ok',
      message: 'Permintaan berhasil diterima Expo Push Service.',
    };
  } catch (err: any) {
    console.error('[PushNotificationService] Gagal menghubungi Expo Push API:', err);
    return {
      status: 'error',
      message: err?.message || 'Koneksi jaringan gagal saat menghubungi Expo Push API.',
    };
  }
}

/**
 * 1. NOTIFIKASI LOKAL INSTAN (`trigger: null`)
 * Memicu notifikasi lokal seketika di perangkat.
 */
export async function triggerLocalNotification(
  title: string,
  body: string,
  data?: Record<string, any>
): Promise<string> {
  const Notifications = await ensureLocalNotificationReady();

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data: {
        source: 'local-instant',
        triggeredLocally: true,
        timestamp: Date.now(),
        ...(data || {}),
      },
      sound: true,
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: null,
  });

  return notificationId;
}

/**
 * 2. NOTIFIKASI LOKAL TERJADWAL (TIME INTERVAL / DELAYED ATAU REPEATING)
 * Menggunakan `SchedulableTriggerInputTypes.TIME_INTERVAL`.
 * Mengembalikan `notificationId` unik agar bisa dibatalkan dengan `cancelScheduledNotification`.
 */
export async function scheduleDelayedNotification(options: {
  title: string;
  body: string;
  seconds: number;
  repeats?: boolean;
  data?: Record<string, any>;
  bookingId?: string;
  triggerKind?: 'time_interval' | 'booking_reminder';
}): Promise<ScheduledNotificationItem> {
  const Notifications = await ensureLocalNotificationReady();

  const repeats = Boolean(options.repeats);
  const rawSeconds = Math.max(1, Math.round(options.seconds));
  // iOS mewajibkan interval >= 60 detik jika repeats === true
  const seconds = repeats && Platform.OS === 'ios' ? Math.max(60, rawSeconds) : rawSeconds;

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: options.title,
      body: options.body,
      data: {
        source: 'local-scheduled',
        scheduledKind: options.triggerKind ?? 'time_interval',
        bookingId: options.bookingId,
        ...(options.data || {}),
      },
      sound: true,
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      repeats,
      channelId: DEFAULT_ANDROID_CHANNEL_ID,
    },
  });

  const item: ScheduledNotificationItem = {
    id: notificationId,
    title: options.title,
    body: options.body,
    triggerKind: options.triggerKind ?? 'time_interval',
    triggerSummary: repeats
      ? `Berulang setiap ${seconds} detik`
      : `Tertunda ${seconds} detik`,
    repeats,
    scheduledAt: Date.now(),
    bookingId: options.bookingId,
    data: options.data,
  };

  await saveScheduledMetadata(item);
  return item;
}

/**
 * 3. NOTIFIKASI ALARM HARIAN (DAILY TRIGGER)
 * Menggunakan `SchedulableTriggerInputTypes.DAILY` pada jam dan menit tertentu.
 */
export async function scheduleDailyNotification(options: {
  title: string;
  body: string;
  hour: number;
  minute: number;
  data?: Record<string, any>;
}): Promise<ScheduledNotificationItem> {
  const Notifications = await ensureLocalNotificationReady();

  const hour = Math.min(23, Math.max(0, Math.floor(options.hour)));
  const minute = Math.min(59, Math.max(0, Math.floor(options.minute)));
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: options.title,
      body: options.body,
      data: {
        source: 'local-scheduled',
        scheduledKind: 'daily',
        ...(options.data || {}),
      },
      sound: true,
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: DEFAULT_ANDROID_CHANNEL_ID,
    },
  });

  const item: ScheduledNotificationItem = {
    id: notificationId,
    title: options.title,
    body: options.body,
    triggerKind: 'daily',
    triggerSummary: `Harian setiap pukul ${hh}:${mm}`,
    repeats: true,
    scheduledAt: Date.now(),
    data: options.data,
  };

  await saveScheduledMetadata(item);
  return item;
}

/**
 * 4. MEMBATALKAN SATU NOTIFIKASI TERJADWAL TERTENTU BERDASARKAN `notificationId`
 * (Codelab 2: membatalkan satu peringatan tanpa menghapus jadwal lainnya)
 */
export async function cancelScheduledNotification(notificationId: string): Promise<void> {
  const Notifications = await getNotificationsModule();
  if (Notifications) {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  }
  await removeScheduledMetadata(notificationId);
}

/**
 * Membatalkan seluruh notifikasi terjadwal yang masih tertunda.
 */
export async function cancelAllScheduledNotifications(): Promise<void> {
  const Notifications = await getNotificationsModule();
  if (Notifications) {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }
  try {
    await AsyncStorage.removeItem(STORAGE_KEY_SCHEDULED);
  } catch (err) {
    console.warn('[PushNotificationService] Gagal membersihkan metadata jadwal:', err);
  }
}

/**
 * Membaca daftar notifikasi terjadwal yang masih aktif di sistem operasi,
 * disinkronkan dengan metadata lokal di AsyncStorage.
 */
export async function getScheduledNotifications(): Promise<ScheduledNotificationItem[]> {
  let storedList: ScheduledNotificationItem[] = [];
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_SCHEDULED);
    storedList = raw ? (JSON.parse(raw) as ScheduledNotificationItem[]) : [];
  } catch {
    storedList = [];
  }

  const Notifications = await getNotificationsModule();
  if (!Notifications || Platform.OS === 'web') {
    return storedList;
  }

  try {
    const osScheduled = await Notifications.getAllScheduledNotificationsAsync();
    const osIds = new Set(osScheduled.map((req) => req.identifier));
    const storedMap = new Map(storedList.map((item) => [item.id, item]));

    // Pertahankan hanya jadwal yang masih aktif di OS + tambahkan jika ada yang belum tercatat
    const synced: ScheduledNotificationItem[] = [];
    for (const req of osScheduled) {
      const existing = storedMap.get(req.identifier);
      if (existing) {
        synced.push(existing);
      } else {
        synced.push({
          id: req.identifier,
          title: req.content.title || 'Pengingat LokalTrip',
          body: req.content.body || '',
          triggerKind: 'time_interval',
          triggerSummary: 'Terjadwal di sistem',
          repeats: false,
          scheduledAt: Date.now(),
          data: (req.content.data as Record<string, any>) || undefined,
        });
      }
    }

    // Jika ada item di AsyncStorage yang sudah kadaluarsa di OS, perbarui cache
    if (storedList.some((item) => !osIds.has(item.id)) || synced.length !== storedList.length) {
      await AsyncStorage.setItem(STORAGE_KEY_SCHEDULED, JSON.stringify(synced));
    }

    return synced.sort((a, b) => b.scheduledAt - a.scheduledAt);
  } catch (err) {
    console.warn('[PushNotificationService] Gagal sinkronisasi jadwal OS:', err);
    return storedList;
  }
}

async function saveScheduledMetadata(item: ScheduledNotificationItem): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_SCHEDULED);
    const current: ScheduledNotificationItem[] = raw ? JSON.parse(raw) : [];
    const updated = [item, ...current.filter((x) => x.id !== item.id)].slice(0, 30);
    await AsyncStorage.setItem(STORAGE_KEY_SCHEDULED, JSON.stringify(updated));
  } catch (err) {
    console.warn('[PushNotificationService] Gagal menyimpan metadata jadwal:', err);
  }
}

async function removeScheduledMetadata(notificationId: string): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_SCHEDULED);
    const current: ScheduledNotificationItem[] = raw ? JSON.parse(raw) : [];
    const updated = current.filter((x) => x.id !== notificationId);
    await AsyncStorage.setItem(STORAGE_KEY_SCHEDULED, JSON.stringify(updated));
  } catch (err) {
    console.warn('[PushNotificationService] Gagal menghapus metadata jadwal:', err);
  }
}

/**
 * Mengambil Push Token tersimpan dari registrasi perangkat (jika ada).
 */
export async function getStoredPushToken(): Promise<string> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY_TOKEN);
    if (stored && stored.trim().length > 0) {
      return stored.trim();
    }
  } catch (e) {
    console.warn('[PushNotificationService] Gagal membaca push token dari storage:', e);
  }
  return '';
}

/**
 * Menyimpan Push Token ke local storage perangkat.
 */
export async function saveStoredPushToken(token: string): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY_TOKEN, token.trim());
  } catch (e) {
    console.warn('[PushNotificationService] Gagal menyimpan push token:', e);
  }
}

/**
 * Mengambil riwayat notifikasi yang pernah diterima di perangkat.
 */
export async function getNotificationHistory(): Promise<ReceivedNotificationItem[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_HISTORY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.warn('[PushNotificationService] Gagal membaca riwayat notifikasi:', e);
  }
  return [];
}

/**
 * Menambahkan notifikasi baru ke riwayat lokal perangkat (dengan deduplikasi ID).
 */
export async function saveNotificationToHistory(
  item: ReceivedNotificationItem
): Promise<ReceivedNotificationItem[]> {
  try {
    const current = await getNotificationHistory();
    const deduped = current.filter((existing) => existing.id !== item.id);
    const updated = [item, ...deduped].slice(0, 30);
    await AsyncStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(updated));
    notifyHistorySubscribers(updated);
    return updated;
  } catch (e) {
    console.warn('[PushNotificationService] Gagal menyimpan ke riwayat:', e);
    return [];
  }
}

/**
 * Menghapus seluruh riwayat notifikasi.
 */
export async function clearNotificationHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY_HISTORY);
    notifyHistorySubscribers([]);
  } catch (e) {
    console.warn('[PushNotificationService] Gagal menghapus riwayat notifikasi:', e);
  }
}
