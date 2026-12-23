import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  NotificationDataPayload,
  ResolvedRouteInfo,
  NotificationResponseLog,
} from '@/src/types/notificationResponse';

const STORAGE_KEY_RESPONSE_HISTORY = '@lokaltrip_response_history';

type ResponseSubscriber = (logs: NotificationResponseLog[], latestRoute?: ResolvedRouteInfo) => void;
const responseSubscribers = new Set<ResponseSubscriber>();

export function subscribeResponseUpdates(listener: ResponseSubscriber): () => void {
  responseSubscribers.add(listener);
  return () => {
    responseSubscribers.delete(listener);
  };
}

function notifyResponseSubscribers(
  logs: NotificationResponseLog[],
  latestRoute?: ResolvedRouteInfo
): void {
  responseSubscribers.forEach((cb) => {
    try {
      cb(logs, latestRoute);
    } catch {
      // ignore subscriber errors
    }
  });
}

/**
 * Membaca payload data notifikasi (baik lokal maupun push jarak jauh)
 * dan menentukan layar tujuan Expo Router di aplikasi LokalTrip.
 * Jika tujuan tidak ditentukan, fallback aman ke Beranda `/(tabs)`.
 */
export function resolveTargetRoute(data?: NotificationDataPayload): ResolvedRouteInfo {
  if (!data) {
    return {
      route: '/(tabs)',
      label: 'Beranda Utama LokalTrip',
      type: 'custom',
      description: 'Payload kosong, diarahkan ke Beranda Utama',
    };
  }

  // 1. Cek rute eksplisit via `screen`, `url`, atau `targetRoute`
  const explicitRoute = data.screen || data.url || data.targetRoute;
  if (explicitRoute && typeof explicitRoute === 'string' && explicitRoute.trim().length > 0) {
    const cleanRoute = explicitRoute.trim();

    if (cleanRoute === '/push' || cleanRoute === '/notifications' || cleanRoute === '/local') {
      return {
        route: '/notifications',
        label: 'Pusat Notifikasi LokalTrip',
        type: 'notifications',
        description: `Membuka pusat notifikasi (dari payload: ${cleanRoute})`,
      };
    }

    if (cleanRoute.startsWith('/gem/')) {
      return {
        route: cleanRoute,
        label: 'Detail Hidden Gem',
        type: 'gem',
        description: `Membuka destinasi tersembunyi: ${cleanRoute}`,
      };
    }

    if (cleanRoute.startsWith('/experience/')) {
      return {
        route: cleanRoute,
        label: 'Detail Pengalaman Budaya',
        type: 'experience',
        description: `Membuka aktivitas budaya: ${cleanRoute}`,
      };
    }

    if (cleanRoute.startsWith('/product/')) {
      return {
        route: cleanRoute,
        label: 'Detail Produk Kriya Lokal',
        type: 'product',
        description: `Membuka katalog pengrajin: ${cleanRoute}`,
      };
    }

    if (cleanRoute.startsWith('/(tabs)/profile')) {
      return {
        route: cleanRoute,
        label: 'Profil & E-Tiket LokalTrip',
        type: 'custom',
        description: `Membuka halaman profil / tiket: ${cleanRoute}`,
      };
    }

    if (cleanRoute === '/(tabs)/store' || cleanRoute === '/store') {
      return {
        route: '/(tabs)/store',
        label: 'Toko Kriya LokalTrip',
        type: 'product',
        description: 'Membuka etalase kriya pengrajin nusantara',
      };
    }

    if (cleanRoute === '/(tabs)/map' || cleanRoute === '/map') {
      return {
        route: '/(tabs)/map',
        label: 'Peta Jelajah Hidden Gems',
        type: 'gem',
        description: 'Membuka peta interaktif destinasi lokal',
      };
    }

    if (cleanRoute === '/(tabs)/experiences' || cleanRoute === '/experiences') {
      return {
        route: '/(tabs)/experiences',
        label: 'Daftar Pengalaman Budaya',
        type: 'experience',
        description: 'Membuka halaman booking pengalaman budaya',
      };
    }

    if (cleanRoute === '/cart' || cleanRoute === '/settings') {
      return {
        route: cleanRoute,
        label: cleanRoute === '/cart' ? 'Keranjang Belanja' : 'Pengaturan LokalTrip',
        type: 'custom',
        description: `Membuka layar: ${cleanRoute}`,
      };
    }

    if (cleanRoute.startsWith('/')) {
      return {
        route: cleanRoute,
        label: 'Halaman Tujuan LokalTrip',
        type: 'custom',
        description: `Navigasi langsung ke rute: ${cleanRoute}`,
      };
    }
  }

  // 2. Cek berdasarkan bookingId / orderId / entity ID spesifik
  if (data.bookingId) {
    return {
      route: `/(tabs)/profile?ticketId=${encodeURIComponent(String(data.bookingId))}`,
      label: 'E-Tiket Booking Pengalaman',
      type: 'experience',
      description: `Membuka E-Tiket dengan ID booking: ${data.bookingId}`,
    };
  }

  if (data.gemId || data.type === 'gem') {
    const id = data.gemId || data.id || 'gem-1';
    return {
      route: `/gem/${id}`,
      label: 'Detail Hidden Gem',
      type: 'gem',
      description: `Membuka Hidden Gem dengan ID: ${id}`,
    };
  }

  if (data.experienceId || data.type === 'experience') {
    const id = data.experienceId || data.id || 'exp-1';
    return {
      route: `/experience/${id}`,
      label: 'Detail Pengalaman Budaya',
      type: 'experience',
      description: `Membuka Pengalaman Budaya dengan ID: ${id}`,
    };
  }

  if (data.productId || data.type === 'product') {
    const id = data.productId || data.id || 'prod-1';
    return {
      route: `/product/${id}`,
      label: 'Detail Produk Kriya',
      type: 'product',
      description: `Membuka Produk Kriya dengan ID: ${id}`,
    };
  }

  if (data.orderId || data.type === 'order') {
    return {
      route: '/(tabs)/store',
      label: 'Toko & Pesanan Kriya',
      type: 'product',
      description: `Membuka Toko Kriya (Pesanan: ${data.orderId || '-'})`,
    };
  }

  if (data.type === 'announcement' || data.action === 'announcement') {
    return {
      route: '/notifications',
      label: 'Pusat Notifikasi LokalTrip',
      type: 'announcement',
      description: 'Membuka pengumuman dan pusat notifikasi',
    };
  }

  // 3. Fallback aman ke Beranda jika payload tidak menentukan layar tujuan
  return {
    route: '/(tabs)',
    label: 'Beranda Utama LokalTrip',
    type: 'custom',
    description: 'Payload tanpa rute spesifik, diarahkan ke Beranda',
  };
}

/**
 * Mengeksekusi perutean dalam aplikasi via Expo Router
 * dan mencatat log respon ke AsyncStorage.
 */
export async function executeNotificationNavigation(
  payload: NotificationDataPayload,
  sourceTitle: string = 'Notifikasi LokalTrip'
): Promise<ResolvedRouteInfo> {
  const target = resolveTargetRoute(payload);

  const logEntry: NotificationResponseLog = {
    id: `${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toLocaleTimeString('id-ID'),
    step: 'navigated',
    title: sourceTitle,
    route: target.route,
    payload,
  };

  let updatedLogs: NotificationResponseLog[] = [logEntry];
  try {
    const existingRaw = await AsyncStorage.getItem(STORAGE_KEY_RESPONSE_HISTORY);
    const existing: NotificationResponseLog[] = existingRaw ? JSON.parse(existingRaw) : [];
    updatedLogs = [logEntry, ...existing].slice(0, 20);
    await AsyncStorage.setItem(STORAGE_KEY_RESPONSE_HISTORY, JSON.stringify(updatedLogs));
  } catch (err) {
    console.warn('[NotificationResponseService] Gagal menyimpan log ketukan:', err);
  }

  notifyResponseSubscribers(updatedLogs, target);

  setTimeout(() => {
    try {
      router.push(target.route as any);
    } catch (navError) {
      console.error('[NotificationResponseService] Gagal navigasi:', navError);
    }
  }, 120);

  return target;
}

export async function getResponseHistory(): Promise<NotificationResponseLog[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_RESPONSE_HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function clearResponseHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY_RESPONSE_HISTORY);
    notifyResponseSubscribers([]);
  } catch (err) {
    console.warn('[NotificationResponseService] Gagal membersihkan riwayat respon:', err);
  }
}
