/**
 * Definisi Tipe & Interface untuk Modul 6 — Push & Local Notification LokalTrip
 */

/**
 * Payload pengiriman notifikasi dari server ke Expo Push API
 * Endpoint: POST https://exp.host/--/api/v2/push/send
 */
export interface ExpoPushMessage {
  to: string | string[];
  title: string;
  body: string;
  data?: Record<string, any>;
  sound?: 'default' | null;
  priority?: 'default' | 'normal' | 'high';
  badge?: number;
  channelId?: string;
  subtitle?: string;
}

/**
 * Respon tiket pengiriman dari Expo Push Server
 */
export interface ExpoPushTicket {
  status: 'ok' | 'error';
  id?: string;
  message?: string;
  details?: {
    error?:
      | 'DeviceNotRegistered'
      | 'InvalidCredentials'
      | 'MessageTooBig'
      | 'MessageRateExceeded'
      | string;
  };
}

/**
 * Jenis pemicu notifikasi terjadwal lokal
 */
export type ScheduledTriggerKind = 'time_interval' | 'daily' | 'booking_reminder';

/**
 * Metadata notifikasi lokal yang telah dijadwalkan (disimpan beserta notificationId
 * agar dapat dipantau dan dibatalkan satu per satu dengan cancelScheduledNotificationAsync)
 */
export interface ScheduledNotificationItem {
  id: string;
  title: string;
  body: string;
  triggerKind: ScheduledTriggerKind;
  triggerSummary: string;
  repeats: boolean;
  scheduledAt: number;
  bookingId?: string;
  data?: Record<string, any>;
}

/**
 * Struktur data notifikasi yang diterima di perangkat (Client Device)
 */
export interface ReceivedNotificationItem {
  id: string;
  title: string;
  body: string;
  data?: Record<string, any>;
  timestamp: number;
  read: boolean;
  source: 'expo-push-server' | 'local-instant' | 'local-scheduled' | 'local-simulation';
}

/**
 * Tahapan alur pengiriman push notification:
 * 1. BACKEND SERVER -> 2. PUSH PROVIDER (Expo/FCM/APNs) -> 3. MOBILE DEVICE -> 4. RECEIVE -> 5. DISPLAY
 */
export type NotificationPipelineStage =
  | 'idle'
  | 'server_dispatch'
  | 'provider_forwarding'
  | 'device_received'
  | 'message_displayed'
  | 'failed';

export interface NotificationLogEntry {
  id: string;
  timestamp: string;
  stage: NotificationPipelineStage;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  payload?: any;
}
