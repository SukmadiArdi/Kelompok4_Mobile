import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export type HapticKind = 'none' | 'selection' | 'light' | 'medium' | 'success' | 'warning';

/**
 * Safe cross-platform haptic feedback helper.
 * Gracefully no-ops on Web or unsupported hardware so UI never throws.
 */
export function triggerHaptic(kind: HapticKind = 'light'): void {
  if (kind === 'none' || Platform.OS === 'web') return;
  try {
    switch (kind) {
      case 'selection':
        void Haptics.selectionAsync().catch(() => {});
        break;
      case 'light':
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        break;
      case 'medium':
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        break;
      case 'success':
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        break;
      case 'warning':
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        break;
    }
  } catch {
    // Ignore when native haptics module is unavailable
  }
}
