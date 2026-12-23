import { Platform } from 'react-native';
import * as Network from 'expo-network';

export interface NetworkStatus {
  isConnected: boolean;
  isInternetReachable: boolean;
  isOnline: boolean;
}

/**
 * Service untuk memantau status koneksi internet secara real-time.
 * Mengombinasikan modul native expo-network dengan ping verifikasi ke cloud.
 */
class NetworkService {
  private listeners: ((status: NetworkStatus) => void)[] = [];
  private currentStatus: NetworkStatus = {
    isConnected: true,
    isInternetReachable: true,
    isOnline: true,
  };
  private lastCheckAt = 0;
  private inflightCheck: Promise<NetworkStatus> | null = null;

  /**
   * Memeriksa konektivitas internet secara aktual (dengan deduplikasi & cache singkat 2 detik)
   */
  async checkConnection(force = false): Promise<NetworkStatus> {
    const now = Date.now();
    if (!force && this.inflightCheck) {
      return this.inflightCheck;
    }
    if (!force && now - this.lastCheckAt < 2000) {
      return this.currentStatus;
    }

    const run = (async (): Promise<NetworkStatus> => {
      try {
        if (Platform.OS === 'web') {
          const webOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
          const webStatus: NetworkStatus = {
            isConnected: webOnline,
            isInternetReachable: webOnline,
            isOnline: webOnline,
          };
          this.currentStatus = webStatus;
          this.lastCheckAt = Date.now();
          return webStatus;
        }

        const state = await Network.getNetworkStateAsync();
        const isConnected = !!state.isConnected;
        const isReachable = state.isInternetReachable !== false;

        if (!isConnected || !isReachable || state.type === Network.NetworkStateType.NONE) {
          const offlineStatus: NetworkStatus = {
            isConnected: false,
            isInternetReachable: false,
            isOnline: false,
          };
          this.currentStatus = offlineStatus;
          this.lastCheckAt = Date.now();
          return offlineStatus;
        }

        let isReallyOnline = true;
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 2500);

          const pingResp = await fetch('https://clients3.google.com/generate_204', {
            method: 'HEAD',
            signal: controller.signal,
          });
          clearTimeout(timeout);
          isReallyOnline = pingResp.status >= 200 && pingResp.status < 400;
        } catch {
          const sbBase = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '');
          if (sbBase) {
            try {
              const controller2 = new AbortController();
              const timeout2 = setTimeout(() => controller2.abort(), 2000);
              const sbResp = await fetch(`${sbBase}/auth/v1/health`, {
                method: 'GET',
                signal: controller2.signal,
              });
              clearTimeout(timeout2);
              isReallyOnline = sbResp.status < 500;
            } catch {
              isReallyOnline = false;
            }
          } else {
            isReallyOnline = false;
          }
        }

        const status: NetworkStatus = {
          isConnected: true,
          isInternetReachable: isReallyOnline,
          isOnline: isReallyOnline,
        };

        this.currentStatus = status;
        this.lastCheckAt = Date.now();
        return status;
      } catch (e) {
        console.warn('[NetworkService] Gagal memeriksa status jaringan:', e);
        return this.currentStatus;
      } finally {
        this.inflightCheck = null;
      }
    })();

    this.inflightCheck = run;
    return run;
  }

  /**
   * Mengambil status jaringan terakhir yang tersimpan di memori
   */
  getStatus(): NetworkStatus {
    return this.currentStatus;
  }

  /**
   * Mendaftarkan listener untuk pembaruan status jaringan
   */
  subscribe(listener: (status: NetworkStatus) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  /**
   * Mempublikasikan status baru ke seluruh listener
   */
  notify(status: NetworkStatus): void {
    this.currentStatus = status;
    this.listeners.forEach((listener) => {
      try {
        listener(status);
      } catch (err) {
        console.warn('[NetworkService] Error in listener callback:', err);
      }
    });
  }
}

export const networkService = new NetworkService();
export default networkService;
