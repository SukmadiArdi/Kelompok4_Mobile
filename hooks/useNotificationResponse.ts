import { useState, useEffect, useCallback, useRef } from 'react';
import { Platform } from 'react-native';
import type * as Notifications from 'expo-notifications';
import { getNotificationsModule } from '@/src/utils/safeNotifications';
import {
  NotificationDataPayload,
  ResolvedRouteInfo,
  NotificationResponseLog,
  ResponsePipelineStep,
} from '@/src/types/notificationResponse';
import {
  resolveTargetRoute,
  executeNotificationNavigation,
  getResponseHistory,
  clearResponseHistory,
  subscribeResponseUpdates,
} from '@/src/services/notificationResponseService';
import { saveNotificationToHistory } from '@/src/services/pushNotificationService';

export interface UseNotificationResponseOptions {
  /**
   * Hanya aktifkan `true` di root layout (`app/_layout.tsx`)
   * agar OS listener tidak terdaftar ganda.
   */
  enableListeners?: boolean;
  /**
   * Menunda pemrosesan Cold-Start sampai Expo Router & Auth Guard siap.
   */
  isNavigationReady?: boolean;
}

export interface UseNotificationResponseReturn {
  responseStep: ResponsePipelineStep;
  lastResolvedRoute: ResolvedRouteInfo | null;
  responseLogs: NotificationResponseLog[];
  lastLifecycleSource: 'foreground' | 'background' | 'cold-start' | 'simulation' | null;
  simulateTapOnNotification: (
    payload: NotificationDataPayload,
    title?: string
  ) => Promise<ResolvedRouteInfo>;
  refreshResponseLogs: () => Promise<void>;
  resetLogs: () => Promise<void>;
  resetStep: () => void;
}

// Deduplikasi lintas re-render / re-mount agar cold-start & tap tidak diproses ganda
const handledResponseIds = new Set<string>();

export function useNotificationResponse(
  options: UseNotificationResponseOptions = {}
): UseNotificationResponseReturn {
  const { enableListeners = false, isNavigationReady = true } = options;

  const [responseStep, setResponseStep] = useState<ResponsePipelineStep>('idle');
  const [lastResolvedRoute, setLastResolvedRoute] = useState<ResolvedRouteInfo | null>(null);
  const [responseLogs, setResponseLogs] = useState<NotificationResponseLog[]>([]);
  const [lastLifecycleSource, setLastLifecycleSource] = useState<
    'foreground' | 'background' | 'cold-start' | 'simulation' | null
  >(null);

  const isMountedRef = useRef<boolean>(true);
  const receivedSubscriptionRef = useRef<Notifications.EventSubscription | null>(null);
  const responseSubscriptionRef = useRef<Notifications.EventSubscription | null>(null);

  const refreshResponseLogs = useCallback(async () => {
    const logs = await getResponseHistory();
    if (isMountedRef.current) {
      setResponseLogs(logs);
    }
  }, []);

  /**
   * Memproses ketukan notifikasi:
   * User Taps -> Read Payload -> Identify Screen -> Navigate to Page
   */
  const processNotificationTap = useCallback(
    async (
      payload: NotificationDataPayload,
      sourceTitle: string = 'Notifikasi LokalTrip',
      lifecycleSource: 'foreground' | 'background' | 'cold-start' | 'simulation' = 'simulation'
    ): Promise<ResolvedRouteInfo> => {
      if (isMountedRef.current) {
        setLastLifecycleSource(lifecycleSource);
        setResponseStep('user_taps');
      }

      const target = resolveTargetRoute(payload);
      if (isMountedRef.current) {
        setResponseStep('read_payload');
        setLastResolvedRoute(target);
        setResponseStep('identify_screen');
        setResponseStep('navigate_to_page');
      }

      await executeNotificationNavigation(payload, sourceTitle);

      if (isMountedRef.current) {
        setResponseStep('completed');
      }
      void refreshResponseLogs();

      return target;
    },
    [refreshResponseLogs]
  );

  // Sinkronkan riwayat respon lintas komponen tanpa memasang OS listener ganda
  useEffect(() => {
    isMountedRef.current = true;
    void refreshResponseLogs();

    const unsubscribe = subscribeResponseUpdates((logs, latestRoute) => {
      if (!isMountedRef.current) return;
      setResponseLogs(logs);
      if (latestRoute) {
        setLastResolvedRoute(latestRoute);
        setResponseStep('completed');
      }
    });

    return () => {
      isMountedRef.current = false;
      unsubscribe();
    };
  }, [refreshResponseLogs]);

  // =========================================================================
  // LISTENER GLOBAL: FOREGROUND ARRIVAL & BACKGROUND/FOREGROUND TAP
  // =========================================================================
  useEffect(() => {
    if (!enableListeners || Platform.OS === 'web') return;

    let isEffectActive = true;

    void (async () => {
      const Notifications = await getNotificationsModule();
      if (!Notifications || !isEffectActive) return;

      // 1. FOREGROUND ARRIVAL LISTENER
      receivedSubscriptionRef.current = Notifications.addNotificationReceivedListener(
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

          void saveNotificationToHistory({
            id: notification.request.identifier || `${Date.now()}`,
            title: content.title || 'Notifikasi LokalTrip',
            body: content.body || '',
            data: rawData,
            timestamp: Date.now(),
            read: false,
            source,
          });
        }
      );

      // 2. BACKGROUND & FOREGROUND TAP LISTENER
      responseSubscriptionRef.current = Notifications.addNotificationResponseReceivedListener(
        (response) => {
          if (!isEffectActive) return;
          const id = response.notification.request.identifier;
          if (id && handledResponseIds.has(id)) return;
          if (id) handledResponseIds.add(id);

          const content = response.notification.request.content;
          const data = (content.data || {}) as NotificationDataPayload;
          const title = content.title || 'Notifikasi Diketuk';
          void processNotificationTap(data, title, 'background');
        }
      );
    })();

    return () => {
      isEffectActive = false;
      if (receivedSubscriptionRef.current) {
        receivedSubscriptionRef.current.remove();
        receivedSubscriptionRef.current = null;
      }
      if (responseSubscriptionRef.current) {
        responseSubscriptionRef.current.remove();
        responseSubscriptionRef.current = null;
      }
    };
  }, [enableListeners, processNotificationTap]);

  // =========================================================================
  // KONDISI 3: COLD-START HANDLER (Menunggu Router & Auth Guard Siap)
  // =========================================================================
  useEffect(() => {
    if (!enableListeners || !isNavigationReady || Platform.OS === 'web') return;

    let isEffectActive = true;

    void (async () => {
      const Notifications = await getNotificationsModule();
      if (!Notifications || !isEffectActive) return;

      try {
        const lastResponse =
          typeof Notifications.getLastNotificationResponse === 'function'
            ? Notifications.getLastNotificationResponse()
            : await Notifications.getLastNotificationResponseAsync();

        if (!isEffectActive || !lastResponse) return;

        const id = lastResponse.notification.request.identifier;
        if (id && handledResponseIds.has(id)) return;
        if (id) handledResponseIds.add(id);

        if (typeof Notifications.clearLastNotificationResponse === 'function') {
          Notifications.clearLastNotificationResponse();
        }

        const content = lastResponse.notification.request.content;
        const data = (content.data || {}) as NotificationDataPayload;
        const title = content.title || 'Notifikasi Cold-Start';
        void processNotificationTap(data, title, 'cold-start');
      } catch (err) {
        console.warn('[useNotificationResponse] Gagal memeriksa cold-start response:', err);
      }
    })();

    return () => {
      isEffectActive = false;
    };
  }, [enableListeners, isNavigationReady, processNotificationTap]);

  const simulateTapOnNotification = useCallback(
    async (payload: NotificationDataPayload, title?: string) => {
      return processNotificationTap(payload, title || 'Simulasi Ketuk Notifikasi', 'simulation');
    },
    [processNotificationTap]
  );

  const resetLogs = useCallback(async () => {
    await clearResponseHistory();
    setResponseLogs([]);
  }, []);

  const resetStep = useCallback(() => {
    setResponseStep('idle');
  }, []);

  return {
    responseStep,
    lastResolvedRoute,
    responseLogs,
    lastLifecycleSource,
    simulateTapOnNotification,
    refreshResponseLogs,
    resetLogs,
    resetStep,
  };
}

export default useNotificationResponse;
