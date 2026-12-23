import { useState, useEffect, useRef, useCallback } from 'react';
import { Platform } from 'react-native';
import type * as Notifications from 'expo-notifications';
import { getNotificationsModule } from '@/src/utils/safeNotifications';
import {
  ExpoPushTicket,
  ReceivedNotificationItem,
  NotificationPipelineStage,
  NotificationLogEntry,
  ScheduledNotificationItem,
} from '@/src/types/notifications';
import {
  configureForegroundNotificationHandler,
  sendPushNotificationFromServer,
  triggerLocalNotification,
  scheduleDelayedNotification,
  scheduleDailyNotification,
  cancelScheduledNotification,
  cancelAllScheduledNotifications,
  getScheduledNotifications,
  getStoredPushToken,
  saveStoredPushToken,
  getNotificationHistory,
  clearNotificationHistory,
  subscribeNotificationHistory,
  isExpoPushToken,
} from '@/src/services/pushNotificationService';

export type NotificationPresetKey =
  | 'lokaltrip_gem'
  | 'lokaltrip_experience'
  | 'lokaltrip_product'
  | 'lokaltrip_promo';

export interface UseSendNotificationReturn {
  // Input Form & Token States
  pushToken: string;
  setPushToken: (token: string) => void;
  title: string;
  setTitle: (title: string) => void;
  body: string;
  setBody: (body: string) => void;
  targetScreen: string;
  setTargetScreen: (screen: string) => void;

  // Pipeline & Status States
  isSending: boolean;
  pipelineStage: NotificationPipelineStage;
  logs: NotificationLogEntry[];
  lastTicket: ExpoPushTicket | null;

  // Scheduled Notifications (Modul 6 Bab 2 & Codelab 1-2)
  scheduledList: ScheduledNotificationItem[];
  lastScheduledId: string | null;
  isScheduling: boolean;

  // Notification Display & History States
  currentBannerNotification: ReceivedNotificationItem | null;
  history: ReceivedNotificationItem[];

  // Actions
  sendViaServerApi: () => Promise<boolean>;
  sendLocalSimulation: () => Promise<string | null>;
  scheduleDelayedLocal: (seconds: number, repeats?: boolean) => Promise<ScheduledNotificationItem | null>;
  scheduleDailyLocal: (hour: number, minute: number) => Promise<ScheduledNotificationItem | null>;
  cancelScheduledById: (notificationId: string) => Promise<void>;
  cancelAllScheduled: () => Promise<void>;
  refreshScheduledList: () => Promise<void>;
  dismissBanner: () => void;
  clearHistory: () => Promise<void>;
  applyPreset: (presetKey: NotificationPresetKey) => void;
  saveCustomToken: (newToken: string) => Promise<void>;
  reloadTokenFromDevice: () => Promise<string>;
}

export function useSendNotification(): UseSendNotificationReturn {
  const [pushToken, setPushToken] = useState<string>('');
  const [title, setTitle] = useState<string>('Hidden Gem Baru di Sumba! 🌄');
  const [body, setBody] = useState<string>(
    'Air Terjun Tanggedu siap dijelajahi. Ketuk notifikasi untuk melihat rute dan detail lokasi.'
  );
  const [targetScreen, setTargetScreen] = useState<string>('/gem/gem-1');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [isScheduling, setIsScheduling] = useState<boolean>(false);
  const [pipelineStage, setPipelineStage] = useState<NotificationPipelineStage>('idle');
  const [lastTicket, setLastTicket] = useState<ExpoPushTicket | null>(null);
  const [logs, setLogs] = useState<NotificationLogEntry[]>([]);
  const [history, setHistory] = useState<ReceivedNotificationItem[]>([]);
  const [scheduledList, setScheduledList] = useState<ScheduledNotificationItem[]>([]);
  const [lastScheduledId, setLastScheduledId] = useState<string | null>(null);
  const [currentBannerNotification, setCurrentBannerNotification] =
    useState<ReceivedNotificationItem | null>(null);

  const notificationListenerRef = useRef<Notifications.EventSubscription | null>(null);

  const addLog = useCallback(
    (
      stage: NotificationPipelineStage,
      message: string,
      type: 'info' | 'success' | 'warning' | 'error' = 'info',
      payload?: any
    ) => {
      const entry: NotificationLogEntry = {
        id: `${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        timestamp: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        stage,
        message,
        type,
        payload,
      };
      setLogs((prev) => [entry, ...prev].slice(0, 25));
    },
    []
  );

  const refreshScheduledList = useCallback(async () => {
    const items = await getScheduledNotifications();
    setScheduledList(items);
  }, []);

  useEffect(() => {
    let isEffectActive = true;
    configureForegroundNotificationHandler();

    getStoredPushToken().then((token) => {
      if (!isEffectActive) return;
      setPushToken(token);
      if (token) {
        addLog('idle', `Push Token perangkat dimuat: ${token}`, 'info');
      } else {
        addLog('idle', 'Belum ada ExponentPushToken tersimpan. Daftar di tab Token Push.', 'warning');
      }
    });

    getNotificationHistory().then((savedHistory) => {
      if (!isEffectActive) return;
      setHistory(savedHistory);
    });

    void refreshScheduledList();

    const unsubscribeHistory = subscribeNotificationHistory((updatedHistory) => {
      if (!isEffectActive) return;
      setHistory(updatedHistory);
    });

    if (Platform.OS !== 'web') {
      void (async () => {
        const Notifications = await getNotificationsModule();
        if (!Notifications || !isEffectActive) return;

        // Listener foreground untuk menampilkan pratinjau banner & menyegarkan jadwal
        notificationListenerRef.current = Notifications.addNotificationReceivedListener(
          (notification) => {
            if (!isEffectActive) return;
            const content = notification.request.content;
            const rawData = (content.data || {}) as Record<string, any>;
            const rawSource = rawData.source;
            const source =
              rawSource === 'local-instant' ||
              rawSource === 'local-scheduled' ||
              rawSource === 'local-simulation'
                ? rawSource
                : 'expo-push-server';

            const receivedItem: ReceivedNotificationItem = {
              id: notification.request.identifier || `${Date.now()}`,
              title: content.title || 'Notifikasi LokalTrip',
              body: content.body || '',
              data: rawData,
              timestamp: Date.now(),
              read: false,
              source,
            };

            setCurrentBannerNotification(receivedItem);
            setPipelineStage('message_displayed');
            void refreshScheduledList();

            addLog(
              'device_received',
              `Notifikasi diterima di perangkat (${source}): "${receivedItem.title}"`,
              'success',
              receivedItem
            );
          }
        );
      })();
    }

    return () => {
      isEffectActive = false;
      unsubscribeHistory();
      if (notificationListenerRef.current) {
        notificationListenerRef.current.remove();
        notificationListenerRef.current = null;
      }
    };
  }, [addLog, refreshScheduledList]);

  /**
   * Mengirim Push Notification JARAK JAUH secara nyata via Expo Push API
   * (`POST https://exp.host/--/api/v2/push/send`) — tanpa memalsukan dengan notifikasi lokal.
   */
  const sendViaServerApi = useCallback(async (): Promise<boolean> => {
    const trimmedToken = pushToken.trim();
    if (!trimmedToken) {
      setPipelineStage('failed');
      addLog(
        'failed',
        'Push Token kosong. Ambil ExponentPushToken terlebih dahulu di tab Token Push.',
        'error'
      );
      return false;
    }

    if (!isExpoPushToken(trimmedToken)) {
      setPipelineStage('failed');
      addLog(
        'failed',
        'Format token tidak valid. Harus berupa ExponentPushToken[...] asli dari perangkat fisik.',
        'error'
      );
      return false;
    }

    if (!title.trim() || !body.trim()) {
      setPipelineStage('failed');
      addLog('failed', 'Judul dan isi notifikasi tidak boleh kosong.', 'warning');
      return false;
    }

    setIsSending(true);
    setPipelineStage('server_dispatch');
    addLog(
      'server_dispatch',
      `[1. HTTP POST] Mengirim payload ke Expo Push API untuk ${trimmedToken.substring(0, 28)}...`,
      'info',
      { title: title.trim(), body: body.trim(), screen: targetScreen }
    );

    try {
      setPipelineStage('provider_forwarding');
      const ticket = await sendPushNotificationFromServer({
        to: trimmedToken,
        title: title.trim(),
        body: body.trim(),
        data: {
          source: 'expo-push-server',
          screen: targetScreen.trim() || '/(tabs)',
          title: title.trim(),
          body: body.trim(),
          sentTimestamp: Date.now(),
        },
      });

      setLastTicket(ticket);

      if (ticket.status === 'ok') {
        addLog(
          'provider_forwarding',
          `[2. EXPO PUSH SERVICE] Diterima cloud! Ticket ID: ${ticket.id || 'OK'}. Menunggu perangkat menerima push dari FCM/APNs...`,
          'success',
          ticket
        );
        setPipelineStage('device_received');
        setIsSending(false);
        return true;
      }

      setPipelineStage('failed');
      const detailCode = ticket.details?.error ? ` (${ticket.details.error})` : '';
      addLog(
        'failed',
        `Expo Push API menolak permintaan${detailCode}: ${ticket.message || 'Periksa token & konfigurasi FCM.'}`,
        'error',
        ticket
      );
      setIsSending(false);
      return false;
    } catch (err: any) {
      setPipelineStage('failed');
      addLog('failed', `Gagal menghubungi Expo Push API: ${err?.message || 'Unknown error'}`, 'error');
      setIsSending(false);
      return false;
    }
  }, [pushToken, title, body, targetScreen, addLog]);

  /**
   * Notifikasi lokal instan (`trigger: null`)
   */
  const sendLocalSimulation = useCallback(async (): Promise<string | null> => {
    setIsSending(true);
    setPipelineStage('server_dispatch');
    addLog('server_dispatch', 'Memicu notifikasi lokal instan (trigger: null)...', 'info');

    try {
      const id = await triggerLocalNotification(title.trim() || 'Notifikasi LokalTrip', body.trim(), {
        source: 'local-instant',
        screen: targetScreen.trim() || '/(tabs)',
        title: title.trim(),
        body: body.trim(),
        timestamp: Date.now(),
      });
      setPipelineStage('message_displayed');
      addLog('message_displayed', `Notifikasi lokal instan terkirim (ID: ${id})`, 'success');
      return id;
    } catch (e: any) {
      addLog('failed', `Gagal memicu notifikasi lokal: ${e?.message}`, 'error');
      setPipelineStage('failed');
      return null;
    } finally {
      setIsSending(false);
    }
  }, [title, body, targetScreen, addLog]);

  /**
   * Notifikasi lokal terjadwal dengan delay detik / berulang (`TIME_INTERVAL`)
   */
  const scheduleDelayedLocal = useCallback(
    async (seconds: number, repeats: boolean = false): Promise<ScheduledNotificationItem | null> => {
      setIsScheduling(true);
      try {
        const item = await scheduleDelayedNotification({
          title: title.trim() || 'Pengingat LokalTrip',
          body: body.trim() || 'Waktunya cek destinasi dan jadwal budaya Anda!',
          seconds,
          repeats,
          data: {
            screen: targetScreen.trim() || '/(tabs)',
            title: title.trim(),
            body: body.trim(),
          },
        });
        setLastScheduledId(item.id);
        await refreshScheduledList();
        addLog(
          'idle',
          `Jadwal dibuat (${item.triggerSummary}) • ID: ${item.id}`,
          'success',
          item
        );
        return item;
      } catch (e: any) {
        addLog('failed', `Gagal menjadwalkan notifikasi: ${e?.message}`, 'error');
        return null;
      } finally {
        setIsScheduling(false);
      }
    },
    [title, body, targetScreen, refreshScheduledList, addLog]
  );

  /**
   * Alarm harian lokal (`DAILY`) pada jam & menit tertentu
   */
  const scheduleDailyLocal = useCallback(
    async (hour: number, minute: number): Promise<ScheduledNotificationItem | null> => {
      setIsScheduling(true);
      try {
        const item = await scheduleDailyNotification({
          title: title.trim() || 'Pengingat Harian LokalTrip 🌅',
          body:
            body.trim() ||
            'Temukan rekomendasi destinasi tersembunyi & agenda budaya Nusantara hari ini.',
          hour,
          minute,
          data: {
            screen: targetScreen.trim() || '/(tabs)',
            title: title.trim(),
            body: body.trim(),
          },
        });
        setLastScheduledId(item.id);
        await refreshScheduledList();
        addLog(
          'idle',
          `Alarm harian dijadwalkan (${item.triggerSummary}) • ID: ${item.id}`,
          'success',
          item
        );
        return item;
      } catch (e: any) {
        addLog('failed', `Gagal menjadwalkan alarm harian: ${e?.message}`, 'error');
        return null;
      } finally {
        setIsScheduling(false);
      }
    },
    [title, body, targetScreen, refreshScheduledList, addLog]
  );

  /**
   * Membatalkan satu notifikasi terjadwal berdasarkan `notificationId`
   */
  const cancelScheduledById = useCallback(
    async (notificationId: string) => {
      try {
        await cancelScheduledNotification(notificationId);
        if (lastScheduledId === notificationId) {
          setLastScheduledId(null);
        }
        await refreshScheduledList();
        addLog('idle', `Notifikasi terjadwal dibatalkan (ID: ${notificationId})`, 'warning');
      } catch (e: any) {
        addLog('failed', `Gagal membatalkan jadwal ${notificationId}: ${e?.message}`, 'error');
      }
    },
    [lastScheduledId, refreshScheduledList, addLog]
  );

  /**
   * Membatalkan seluruh notifikasi terjadwal
   */
  const cancelAllScheduled = useCallback(async () => {
    try {
      await cancelAllScheduledNotifications();
      setLastScheduledId(null);
      await refreshScheduledList();
      addLog('idle', 'Semua notifikasi terjadwal telah dibatalkan.', 'warning');
    } catch (e: any) {
      addLog('failed', `Gagal membatalkan semua jadwal: ${e?.message}`, 'error');
    }
  }, [refreshScheduledList, addLog]);

  const dismissBanner = useCallback(() => {
    setCurrentBannerNotification(null);
  }, []);

  const clearHistory = useCallback(async () => {
    await clearNotificationHistory();
    setHistory([]);
    addLog('idle', 'Riwayat notifikasi dibersihkan.', 'info');
  }, [addLog]);

  const applyPreset = useCallback(
    (presetKey: NotificationPresetKey) => {
      switch (presetKey) {
        case 'lokaltrip_gem':
          setTitle('Hidden Gem Baru di Sumba! 🌄');
          setBody('Air Terjun Tanggedu kini punya rute panduan baru. Ketuk untuk melihat detail spot!');
          setTargetScreen('/gem/gem-1');
          addLog('idle', 'Preset dimuat: Hidden Gem (/gem/gem-1)', 'info');
          break;
        case 'lokaltrip_experience':
          setTitle('Pengingat Lokakarya Membatik 🎟️');
          setBody('Sesi Membatik Canting Klasik & Pewarnaan Sogan segera dimulai. Ketuk untuk detail.');
          setTargetScreen('/experience/exp-1');
          addLog('idle', 'Preset dimuat: Pengalaman Budaya (/experience/exp-1)', 'info');
          break;
        case 'lokaltrip_product':
          setTitle('Kriya Tenun Ikat Ready Stock! 🛍️');
          setBody('Karya pengrajin lokal edisi terbatas tersedia di Toko LokalTrip. Ketuk untuk melihat!');
          setTargetScreen('/product/prod-1');
          addLog('idle', 'Preset dimuat: Produk Kriya (/product/prod-1)', 'info');
          break;
        case 'lokaltrip_promo':
          setTitle('Promo Jelajah Budaya Akhir Pekan ✨');
          setBody('Diskon 20% untuk semua pengalaman budaya & kriya Nusantara minggu ini!');
          setTargetScreen('/(tabs)/store');
          addLog('idle', 'Preset dimuat: Promo Toko (/(tabs)/store)', 'info');
          break;
      }
    },
    [addLog]
  );

  const saveCustomToken = useCallback(
    async (newToken: string) => {
      const trimmed = newToken.trim();
      setPushToken(trimmed);
      await saveStoredPushToken(trimmed);
      addLog('idle', `Push Token tujuan diperbarui: ${trimmed}`, 'success');
    },
    [addLog]
  );

  const reloadTokenFromDevice = useCallback(async () => {
    const token = await getStoredPushToken();
    setPushToken(token);
    if (token) {
      addLog('idle', `Token perangkat dimuat ulang: ${token}`, 'success');
    } else {
      addLog('idle', 'Belum ada token tersimpan di perangkat ini.', 'warning');
    }
    return token;
  }, [addLog]);

  return {
    pushToken,
    setPushToken,
    title,
    setTitle,
    body,
    setBody,
    targetScreen,
    setTargetScreen,
    isSending,
    pipelineStage,
    logs,
    lastTicket,
    scheduledList,
    lastScheduledId,
    isScheduling,
    currentBannerNotification,
    history,
    sendViaServerApi,
    sendLocalSimulation,
    scheduleDelayedLocal,
    scheduleDailyLocal,
    cancelScheduledById,
    cancelAllScheduled,
    refreshScheduledList,
    dismissBanner,
    clearHistory,
    applyPreset,
    saveCustomToken,
    reloadTokenFromDevice,
  };
}

export default useSendNotification;
