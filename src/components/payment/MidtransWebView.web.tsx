import React, { useMemo } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { BorderRadius, Spacing, TouchTarget, Typography } from '../../constants/Theme';
import { useAppTheme, ThemePalette } from '../../hooks/useAppTheme';
import { TactilePressable } from '../common/TactilePressable';

export interface MidtransWebViewProps {
  redirectUrl: string;
  onFinishCallback: () => void;
}

/**
 * Web fallback for Midtrans Snap Hosted Payment Page (safe for Expo Web / GitKarya preview).
 */
export const MidtransWebView: React.FC<MidtransWebViewProps> = ({
  redirectUrl,
  onFinishCallback,
}) => {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);

  const handleOpenSnapPage = () => {
    if (typeof window !== 'undefined' && typeof window.open === 'function') {
      window.open(redirectUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    Linking.openURL(redirectUrl).catch(() => {});
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield-checkmark" size={34} color={Colors.primary} />
        </View>
        <Text style={styles.title}>Halaman Pembayaran Midtrans Siap</Text>
        <Text style={styles.desc}>
          Klik tombol di bawah untuk membuka halaman pembayaran resmi Midtrans Snap
          (QRIS, GoPay, Virtual Account, Kartu Kredit) di tab browser baru. Setelah
          selesai membayar, kembali ke tab ini dan tekan Cek Status Pembayaran.
        </Text>

        <TactilePressable
          onPress={handleOpenSnapPage}
          haptic="medium"
          scaleTo={0.97}
          style={styles.openBtn}>
          <Feather name="external-link" size={18} color={Colors.onPrimary} />
          <Text style={styles.openBtnText}>Buka Halaman Bayar Midtrans</Text>
        </TactilePressable>

        <TactilePressable
          onPress={onFinishCallback}
          haptic="selection"
          scaleTo={0.97}
          style={styles.checkInlineBtn}>
          <Ionicons name="checkmark-done-outline" size={18} color={Colors.primary} />
          <Text style={styles.checkInlineText}>Saya Sudah Membayar</Text>
        </TactilePressable>
      </View>
    </View>
  );
};

const createStyles = (Colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: Spacing.lg,
      backgroundColor: Colors.background,
    },
    card: {
      width: '100%',
      maxWidth: 440,
      backgroundColor: Colors.surface,
      borderRadius: BorderRadius.xl,
      padding: Spacing.lg,
      borderWidth: 1,
      borderColor: Colors.border,
      alignItems: 'center',
      gap: Spacing.ms,
    },
    iconCircle: {
      width: 68,
      height: 68,
      borderRadius: BorderRadius.full,
      backgroundColor: Colors.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontSize: Typography.sizes.lg,
      lineHeight: Typography.lineHeights.lg,
      fontWeight: Typography.weights.extraBold,
      color: Colors.text,
      textAlign: 'center',
    },
    desc: {
      fontSize: Typography.sizes.sm,
      lineHeight: Typography.lineHeights.base,
      color: Colors.textSecondary,
      textAlign: 'center',
      marginBottom: Spacing.sm,
    },
    openBtn: {
      width: '100%',
      minHeight: TouchTarget.primaryCta,
      backgroundColor: Colors.primary,
      borderRadius: BorderRadius.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.sm,
      paddingHorizontal: Spacing.md,
    },
    openBtnText: {
      color: Colors.onPrimary,
      fontSize: Typography.sizes.base,
      fontWeight: Typography.weights.bold,
    },
    checkInlineBtn: {
      width: '100%',
      minHeight: TouchTarget.comfortable,
      backgroundColor: Colors.primaryLight,
      borderWidth: 1,
      borderColor: Colors.primaryBorder,
      borderRadius: BorderRadius.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.sm,
      paddingHorizontal: Spacing.md,
    },
    checkInlineText: {
      color: Colors.primary,
      fontSize: Typography.sizes.sm,
      fontWeight: Typography.weights.bold,
    },
  });

export default MidtransWebView;
