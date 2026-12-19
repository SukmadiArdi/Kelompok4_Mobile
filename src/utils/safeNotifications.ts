import type * as NotificationsTypes from 'expo-notifications';

export type NotificationsModule = typeof NotificationsTypes;

let cachedModule: NotificationsModule | null | undefined;
let loadingPromise: Promise<NotificationsModule | null> | null = null;

/**
 * Memuat `expo-notifications` secara lazy dan aman.
 * Mencegah crash startup ketika native module (seperti `ExpoApplication`)
 * tidak tersedia pada runtime saat ini (mis. Expo Go, Web, atau dev build lama).
 */
export async function getNotificationsModule(): Promise<NotificationsModule | null> {
  if (cachedModule !== undefined) {
    return cachedModule;
  }
  if (!loadingPromise) {
    loadingPromise = import('expo-notifications')
      .then((mod) => {
        cachedModule = mod;
        return mod;
      })
      .catch((err) => {
        console.warn(
          '[Notifications] Modul native expo-notifications tidak tersedia di runtime ini:',
          err instanceof Error ? err.message : err
        );
        cachedModule = null;
        return null;
      });
  }
  return loadingPromise;
}
