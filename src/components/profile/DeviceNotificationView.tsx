import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  Linking,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useColorScheme } from '@/components/useColorScheme';
import { Colors, getThemeColors } from '../../constants/Theme';
import { useApp } from '../../context/AppContext';
import { usePushNotification } from '../../hooks/usePushNotification';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_ANDROID_CHANNEL_ID } from '../../services/pushNotificationService';

export interface DeviceNotificationViewProps {
  hideHubShortcut?: boolean;
  onTokenRegistered?: (token: string) => void;
}

const SAMPLE_PUSH_PAYLOAD = JSON.stringify(
  { screen: '/gem/gem-1', gemId: 'gem-1' },
  null,
  0
);

export const DeviceNotificationView: React.FC<DeviceNotificationViewProps> = ({
  hideHubShortcut = false,
  onTokenRegistered,
}) => {
  const systemScheme = useColorScheme();
  const { userPreferences } = useApp();
  const themeColors = getThemeColors(userPreferences.theme, systemScheme);
  const { user } = useAuth();
  const {
    pushToken,
    permission,
    isRegistered,
    isLoading,
    isPhysical,
    projectId,
    error,
    deviceInfo,
    requestPermissionAndRegister,
    refreshStatus,
    resetRegistration,
  } = usePushNotification();

  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedPayload, setCopiedPayload] = useState(false);

  const handleCopyToken = async () => {
    if (!pushToken) return;
    try {
      await Clipboard.setStringAsync(pushToken);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2500);
      Alert.alert(
        'Token Disalin ke Clipboard',
        `ExponentPushToken berhasil disalin:\n\n${pushToken}\n\nTempelkan ke https://expo.dev/notifications atau tab Push Remote untuk pengujian.`
      );
    } catch {
      Alert.alert('Info Token', pushToken);
    }
  };

  const handleCopySamplePayload = async () => {
    try {
      await Clipboard.setStringAsync(SAMPLE_PUSH_PAYLOAD);
      setCopiedPayload(true);
      setTimeout(() => setCopiedPayload(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleRegister = async () => {
    const result = await requestPermissionAndRegister();
    if (result?.pushToken && onTokenRegistered) {
      onTokenRegistered(result.pushToken);
    }
  };

  const getPermissionLabel = () => {
    if (!permission) {
      return { text: 'Belum Diperiksa', color: themeColors.warning, bg: themeColors.warningLight };
    }
    if (permission.granted) {
      return { text: 'Diizinkan (Granted)', color: themeColors.success, bg: themeColors.successLight };
    }
    return { text: 'Ditolak (Denied)', color: themeColors.danger, bg: themeColors.dangerLight };
  };

  const permLabel = getPermissionLabel();

  return (
    <View style={styles.container}>
      {/* 1. Kartu Utama Pendaftaran Token Push */}
      <View
        style={[
          styles.mainCard,
          { backgroundColor: themeColors.surface, borderColor: themeColors.border },
        ]}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconCircle, { backgroundColor: themeColors.primaryLight }]}>
            <Ionicons name="notifications" size={24} color={themeColors.primary} />
          </View>
          <View style={styles.cardHeaderTexts}>
            <Text style={[styles.mainTitle, { color: themeColors.text }]}>
              Pendaftaran Token Push Perangkat
            </Text>
            <Text style={[styles.mainSubtitle, { color: themeColors.textSecondary }]}>
              Validasi perangkat fisik, saluran Android, izin OS, dan pengambilan ExponentPushToken unik.
            </Text>
          </View>
        </View>

        {/* 2. Checklist 4 Tahap Handshake */}
        <View style={[styles.pipelineCard, { backgroundColor: themeColors.surfaceSubtle }]}>
          <Text style={[styles.pipelineTitle, { color: themeColors.text }]}>
            Tahapan Registrasi Push Notification:
          </Text>
          <View style={styles.pipelineFlow}>
            <View style={styles.stepItem}>
              <View
                style={[
                  styles.stepCircle,
                  { backgroundColor: isPhysical ? themeColors.success : themeColors.warning },
                ]}>
                <Ionicons name="phone-portrait" size={14} color="#FFF" />
              </View>
              <Text style={[styles.stepText, { color: themeColors.textSecondary }]}>1. Fisik</Text>
            </View>
            <View style={[styles.stepLine, { backgroundColor: themeColors.border }]} />

            <View style={styles.stepItem}>
              <View
                style={[
                  styles.stepCircle,
                  { backgroundColor: themeColors.primary },
                ]}>
                <Ionicons name="radio" size={14} color="#FFF" />
              </View>
              <Text style={[styles.stepText, { color: themeColors.textSecondary }]}>2. Channel</Text>
            </View>
            <View style={[styles.stepLine, { backgroundColor: themeColors.border }]} />

            <View style={styles.stepItem}>
              <View
                style={[
                  styles.stepCircle,
                  {
                    backgroundColor: permission?.granted
                      ? themeColors.success
                      : themeColors.textMuted,
                  },
                ]}>
                <Ionicons name="shield-checkmark" size={14} color="#FFF" />
              </View>
              <Text style={[styles.stepText, { color: themeColors.textSecondary }]}>3. Izin</Text>
            </View>
            <View style={[styles.stepLine, { backgroundColor: themeColors.border }]} />

            <View style={styles.stepItem}>
              <View
                style={[
                  styles.stepCircle,
                  { backgroundColor: pushToken ? themeColors.success : themeColors.textMuted },
                ]}>
                <MaterialCommunityIcons name="key-variant" size={14} color="#FFF" />
              </View>
              <Text style={[styles.stepText, { color: themeColors.textSecondary }]}>4. Token</Text>
            </View>
          </View>
        </View>

        {/* 3. Status Perangkat & Konfigurasi */}
        <View style={[styles.statusBox, { backgroundColor: themeColors.surfaceSubtle }]}>
          <View style={styles.statusRow}>
            <View style={styles.statusLabelGroup}>
              <Ionicons name="hardware-chip-outline" size={16} color={themeColors.textSecondary} />
              <Text style={[styles.statusLabel, { color: themeColors.textSecondary }]}>
                Perangkat Fisik:
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: isPhysical
                    ? themeColors.successLight
                    : themeColors.warningLight,
                },
              ]}>
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: isPhysical ? themeColors.success : themeColors.warning },
                ]}>
                {isPhysical ? 'Perangkat Asli' : 'Emulator / Web'}
              </Text>
            </View>
          </View>

          <View style={styles.statusRow}>
            <View style={styles.statusLabelGroup}>
              <Ionicons name="notifications-circle-outline" size={16} color={themeColors.textSecondary} />
              <Text style={[styles.statusLabel, { color: themeColors.textSecondary }]}>
                Izin Notifikasi OS:
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: permLabel.bg }]}>
              <Text style={[styles.statusBadgeText, { color: permLabel.color }]}>
                {permLabel.text}
              </Text>
            </View>
          </View>

          <View style={styles.statusRow}>
            <View style={styles.statusLabelGroup}>
              <Ionicons name="layers-outline" size={16} color={themeColors.textSecondary} />
              <Text style={[styles.statusLabel, { color: themeColors.textSecondary }]}>
                Channel Android:
              </Text>
            </View>
            <Text style={[styles.statusValue, { color: themeColors.text }]}>
              {DEFAULT_ANDROID_CHANNEL_ID} (MAX)
            </Text>
          </View>

          <View style={styles.statusRow}>
            <View style={styles.statusLabelGroup}>
              <Ionicons name="cloud-done-outline" size={16} color={themeColors.textSecondary} />
              <Text style={[styles.statusLabel, { color: themeColors.textSecondary }]}>
                Sinkronisasi:
              </Text>
            </View>
            <Text style={[styles.statusValue, { color: themeColors.text }]}>
              {deviceInfo?.syncedWithServer
                ? 'Supabase user_devices'
                : isRegistered
                  ? 'Tersimpan di Lokal'
                  : 'Belum Terdaftar'}
            </Text>
          </View>

          <View style={styles.statusRow}>
            <View style={styles.statusLabelGroup}>
              <Feather name="user" size={15} color={themeColors.textSecondary} />
              <Text style={[styles.statusLabel, { color: themeColors.textSecondary }]}>
                Akun Aktif:
              </Text>
            </View>
            <Text style={[styles.statusValue, { color: themeColors.text }]} numberOfLines={1}>
              {user ? user.name : 'Tamu'}
            </Text>
          </View>

          {projectId ? (
            <View style={styles.statusRow}>
              <View style={styles.statusLabelGroup}>
                <Feather name="hash" size={14} color={themeColors.textSecondary} />
                <Text style={[styles.statusLabel, { color: themeColors.textSecondary }]}>
                  EAS Project ID:
                </Text>
              </View>
              <Text style={[styles.statusValueMono, { color: themeColors.text }]} numberOfLines={1}>
                {projectId.slice(0, 14)}...
              </Text>
            </View>
          ) : null}
        </View>

        {/* Peringatan jika berjalan di emulator / web */}
        {!isPhysical && (
          <View style={[styles.warningBox, { backgroundColor: themeColors.warningLight }]}>
            <Ionicons name="warning-outline" size={18} color={themeColors.warning} />
            <Text style={[styles.warningText, { color: themeColors.warning }]}>
              Emulator/Web tidak memiliki ExponentPushToken asli. Jalankan di ponsel fisik (Expo Go atau Development Build) untuk mendaftar token push jarak jauh. Notifikasi lokal tetap dapat diuji di tab Lokal & Jadwal.
            </Text>
          </View>
        )}

        {/* 4. Kotak Tampilan ExponentPushToken + Salin Clipboard */}
        {pushToken ? (
          <View style={styles.tokenContainer}>
            <View style={styles.tokenHeader}>
              <View style={styles.tokenTitleGroup}>
                <MaterialCommunityIcons name="key" size={15} color="#38BDF8" />
                <Text style={styles.tokenTitle}>ExponentPushToken Perangkat</Text>
              </View>
              <TouchableOpacity
                style={styles.copyButton}
                onPress={handleCopyToken}
                activeOpacity={0.75}
                hitSlop={6}>
                <Feather name={copiedToken ? 'check' : 'copy'} size={13} color="#FFF" />
                <Text style={styles.copyButtonText}>
                  {copiedToken ? 'Tersalin!' : 'Salin Token'}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.tokenBox}>
              <Text style={styles.tokenText} selectable={true}>
                {pushToken}
              </Text>
            </View>
          </View>
        ) : (
          <View style={[styles.noTokenBox, { backgroundColor: themeColors.oceanLight }]}>
            <Ionicons name="information-circle-outline" size={20} color={themeColors.ocean} />
            <Text style={[styles.noTokenText, { color: themeColors.ocean }]}>
              Tekan tombol di bawah untuk meminta izin OS, membuat channel Android, dan mengambil ExponentPushToken perangkat Anda.
            </Text>
          </View>
        )}

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: themeColors.dangerLight }]}>
            <Ionicons name="alert-circle" size={18} color={themeColors.danger} />
            <Text style={[styles.errorText, { color: themeColors.danger }]}>{error}</Text>
          </View>
        ) : null}

        {/* 5. Tombol Aksi */}
        <View style={styles.actionButtonsCol}>
          <TouchableOpacity
            style={[
              styles.primaryBtn,
              { backgroundColor: themeColors.primary },
              isLoading && { opacity: 0.7 },
            ]}
            onPress={handleRegister}
            disabled={isLoading}
            activeOpacity={0.85}>
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <>
                <MaterialCommunityIcons name="cellphone-check" size={18} color="#FFF" />
                <Text style={styles.primaryBtnText}>
                  {isRegistered ? 'Perbarui Token Push Perangkat' : 'Daftarkan & Ambil Token Push'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.secondaryButtonsRow}>
            <TouchableOpacity
              style={[
                styles.secondaryBtn,
                { backgroundColor: themeColors.surface, borderColor: themeColors.border },
              ]}
              onPress={() => void refreshStatus()}
              disabled={isLoading}
              activeOpacity={0.75}>
              <Feather name="refresh-cw" size={14} color={themeColors.text} />
              <Text style={[styles.secondaryBtnText, { color: themeColors.text }]}>Refresh</Text>
            </TouchableOpacity>

            {pushToken ? (
              <TouchableOpacity
                style={[styles.dangerBtn, { backgroundColor: themeColors.dangerLight }]}
                onPress={resetRegistration}
                disabled={isLoading}
                activeOpacity={0.75}>
                <Feather name="trash-2" size={14} color={themeColors.danger} />
                <Text style={[styles.dangerBtnText, { color: themeColors.danger }]}>Reset Token</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>

      {/* 6. Panduan Cepat Uji via Expo Push Tool */}
      <View
        style={[
          styles.guideCard,
          { backgroundColor: themeColors.surface, borderColor: themeColors.border },
        ]}>
        <View style={styles.guideHeader}>
          <Ionicons name="cloud-upload-outline" size={18} color={themeColors.primary} />
          <Text style={[styles.guideTitle, { color: themeColors.text }]}>
            Uji via Expo Push Notification Tool
          </Text>
        </View>
        <Text style={[styles.guideDesc, { color: themeColors.textSecondary }]}>
          1. Salin ExponentPushToken di atas lalu buka expo.dev/notifications.{'\n'}
          2. Isi Judul & Pesan, lalu tempelkan contoh JSON Data di bawah agar ketukan langsung membuka halaman destinasi LokalTrip:
        </Text>

        <View style={[styles.payloadPreviewRow, { backgroundColor: themeColors.surfaceSubtle, borderColor: themeColors.border }]}>
          <Text style={[styles.payloadPreviewText, { color: themeColors.text }]} numberOfLines={1}>
            {SAMPLE_PUSH_PAYLOAD}
          </Text>
          <TouchableOpacity onPress={handleCopySamplePayload} style={styles.miniCopyBtn}>
            <Feather
              name={copiedPayload ? 'check' : 'copy'}
              size={13}
              color={themeColors.primary}
            />
            <Text style={[styles.miniCopyText, { color: themeColors.primary }]}>
              {copiedPayload ? 'Disalin' : 'Salin JSON'}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.linkBtn, { borderColor: themeColors.primary }]}
          onPress={() => void Linking.openURL('https://expo.dev/notifications')}
          activeOpacity={0.8}>
          <Feather name="external-link" size={15} color={themeColors.primary} />
          <Text style={[styles.linkBtnText, { color: themeColors.primary }]}>
            Buka expo.dev/notifications
          </Text>
        </TouchableOpacity>

        {!hideHubShortcut && (
          <TouchableOpacity
            style={[styles.openHubBtn, { backgroundColor: themeColors.primary }]}
            onPress={() => router.push('/notifications')}
            activeOpacity={0.85}>
            <Ionicons name="notifications-outline" size={16} color="#FFF" />
            <Text style={styles.openHubBtnText}>Buka Pusat Notifikasi Lengkap</Text>
            <Feather name="arrow-right" size={16} color="#FFF" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  mainCard: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderTexts: {
    flex: 1,
  },
  mainTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 2,
  },
  mainSubtitle: {
    fontSize: 12,
    lineHeight: 17,
  },
  pipelineCard: {
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  pipelineTitle: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 10,
  },
  pipelineFlow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepItem: {
    alignItems: 'center',
    gap: 4,
  },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLine: {
    flex: 1,
    height: 2,
    marginHorizontal: 4,
    marginBottom: 14,
  },
  stepText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statusBox: {
    borderRadius: 14,
    padding: 12,
    gap: 8,
    marginBottom: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusValue: {
    fontSize: 12,
    fontWeight: '700',
    maxWidth: '52%',
    textAlign: 'right',
  },
  statusValueMono: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  warningText: {
    fontSize: 11,
    lineHeight: 16,
    flex: 1,
    fontWeight: '500',
  },
  tokenContainer: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  tokenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tokenTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tokenTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  copyButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFF',
  },
  tokenBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 8,
    padding: 10,
  },
  tokenText: {
    fontSize: 11,
    color: '#38BDF8',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    lineHeight: 16,
  },
  noTokenBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  noTokenText: {
    fontSize: 12,
    lineHeight: 17,
    flex: 1,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 11,
    lineHeight: 16,
    flex: 1,
    fontWeight: '600',
  },
  actionButtonsCol: {
    gap: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFF',
  },
  secondaryButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    paddingVertical: 9,
    borderRadius: 10,
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dangerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  dangerBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  guideCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    gap: 10,
  },
  guideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  guideTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  guideDesc: {
    fontSize: 12,
    lineHeight: 18,
  },
  payloadPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  payloadPreviewText: {
    flex: 1,
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  miniCopyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  miniCopyText: {
    fontSize: 11,
    fontWeight: '700',
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  linkBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  openHubBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  openHubBtnText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
});
