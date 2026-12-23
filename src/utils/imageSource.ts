import type { ImageSourcePropType } from 'react-native';

/**
 * Standard User-Agent header so Wikimedia Commons CDN thumbnails load reliably
 * on Android (OkHttp/Fresco) without triggering Wikimedia's bare okhttp 403 block.
 */
export const REMOTE_IMAGE_HEADERS: Record<string, string> = {
  'User-Agent': 'LokalTrip/1.0 (https://lokaltrip.app; mobile-app)',
};

export function getRemoteImageSource(uri: string): ImageSourcePropType {
  if (uri && /^https?:\/\//i.test(uri)) {
    return { uri, headers: REMOTE_IMAGE_HEADERS };
  }
  return { uri };
}
