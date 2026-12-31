import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import {
  BorderRadius,
  Spacing,
  TouchTarget,
  Typography,
} from '../../constants/Theme';
import { useAppTheme, ThemePalette } from '../../hooks/useAppTheme';
import {
  MidtransSnapSession,
  MidtransStatusResult,
  checkMidtransTransactionStatus,
  formatMidtransPaymentMethod,
  formatMidtransStatusLabel,
} from '../../services/midtransService';
import { triggerHaptic } from '../../utils/haptics';
import { TactilePressable } from '../common/TactilePressable';
import { MidtransWebView } from './MidtransWebView';
import { PaymentStatusDialog } from './PaymentStatusDialog';

export interface MidtransPaymentModalProps {
  visible: boolean;
  session: MidtransSnapSession | null;
  title?: string;
  onPaymentComplete: (result: MidtransStatusResult) => void;
  onClose: () => void;
}

export const MidtransPaymentModal: React.FC<MidtransPaymentModalProps> = ({
  visible,
  session,
  title = 'Pembayaran Midtrans',
  onPaymentComplete,
  onClose,
}) => {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);

  const [checking, setChecking] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    tone: 'info' | 'warning' | 'danger' | 'success';
    text: string;
  } | null>(null);

  if (!session) return null;

  const formatPrice = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);

  const handleCheckStatus = async (autoTriggered = false) => {
    if (checking) return;
    setChecking(true);
    setStatusBanner(null);

    try {
      const result = await checkMidtransTransactionStatus(session.orderId);

      if (result.status === 'paid' || result.status === 'challenge') {
        triggerHaptic('success');
        setStatusBanner({
          tone: 'success',
          text: `Pembayaran ${formatMidtransStatusLabel(result.status)} via ${formatMidtransPaymentMethod(result.paymentMethod)}.`,
        });
        onPaymentComplete(result);
        return;
      }

      if (result.status === 'pending') {
        if (result.midtransStatus === 'pending' && autoTriggered) {
          // User selected VA / Convenience Store and finished Snap flow
          triggerHaptic('light');
          onPaymentComplete(result);
          return;
        }
        triggerHaptic('selection');
        setStatusBanner({
          tone: 'warning',
          text:
            result.message ||
            `Status: ${formatMidtransStatusLabel(result.status)} (${formatMidtransPaymentMethod(result.paymentMethod)}). Selesaikan pembayaran lalu cek kembali.`,
        });
        return;
      }

      triggerHaptic('warning');
      setStatusBanner({
        tone: 'danger',
        text: `Transaksi ${formatMidtransStatusLabel(result.status)}. Anda dapat menutup dan mencoba pembayaran ulang.`,
      });
    } catch (err) {
      triggerHaptic('warning');
      setStatusBanner({
        tone: 'danger',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal memeriksa status pembayaran. Coba lagi.',
      });
    } finally {
      setChecking(false);
    }
  };

  const handleConfirmClose = () => {
    setShowCloseConfirm(true);
  };

  const bannerStyle = statusBanner
    ? statusBanner.tone === 'success'
      ? {
          bg: Colors.successLight,
          border: Colors.successBorder,
          text: Colors.successText,
        }
      : statusBanner.tone === 'danger'
        ? {
            bg: Colors.dangerLight,
            border: Colors.dangerBorder,
            text: Colors.dangerText,
          }
        : {
            bg: Colors.warningLight,
            border: Colors.warningBorder,
            text: Colors.warningText,
          }
    : null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleConfirmClose}>
      <SafeAreaView style={styles.safeArea}>
        {/* Top Bar */}
        <View style={styles.header}>
          <TactilePressable
            onPress={handleConfirmClose}
            haptic="light"
            scaleTo={0.93}
            hitSlop={TouchTarget.hitSlopSmall}
            accessibilityRole="button"
            accessibilityLabel="Tutup pembayaran"
            style={styles.closeBtn}>
            <Feather name="x" size={20} color={Colors.text} />
          </TactilePressable>

          <View style={styles.headerCenter}>
            <View style={styles.titleRow}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {title}
              </Text>
              <View
                style={[
                  styles.envBadge,
                  {
                    backgroundColor:
                      session.environment === 'sandbox'
                        ? Colors.accentLight
                        : Colors.successLight,
                    borderColor:
                      session.environment === 'sandbox'
                        ? Colors.accentBorder
                        : Colors.successBorder,
                  },
                ]}>
                <Text
                  style={[
                    styles.envBadgeText,
                    {
                      color:
                        session.environment === 'sandbox'
                          ? Colors.accentText
                          : Colors.successText,
                    },
                  ]}>
                  {session.environment === 'sandbox' ? 'SANDBOX' : 'LIVE'}
                </Text>
              </View>
            </View>
            <Text style={styles.headerSub} numberOfLines={1}>
              {session.orderId} • {formatPrice(session.grossAmount)}
            </Text>
          </View>
        </View>

        {/* Status Feedback Banner */}
        {statusBanner && bannerStyle && (
          <View
            style={[
              styles.statusBanner,
              {
                backgroundColor: bannerStyle.bg,
                borderBottomColor: bannerStyle.border,
              },
            ]}>
            <Ionicons
              name={
                statusBanner.tone === 'success'
                  ? 'checkmark-circle'
                  : statusBanner.tone === 'danger'
                    ? 'alert-circle'
                    : 'time'
              }
              size={18}
              color={bannerStyle.text}
            />
            <Text style={[styles.statusBannerText, { color: bannerStyle.text }]}>
              {statusBanner.text}
            </Text>
          </View>
        )}

        {/* Snap Hosted WebView (Native) / Hosted Card (Web) */}
        <View style={styles.body}>
          <MidtransWebView
            redirectUrl={session.redirectUrl}
            onFinishCallback={() => {
              void handleCheckStatus(true);
            }}
          />
        </View>

        {/* Thumb-Zone Bottom Status Verification Bar */}
        <View style={styles.bottomBar}>
          <View style={styles.bottomLeft}>
            <Text style={styles.bottomLabel}>Total Tagihan</Text>
            <Text style={styles.bottomAmount}>{formatPrice(session.grossAmount)}</Text>
          </View>

          <TactilePressable
            onPress={() => {
              void handleCheckStatus(false);
            }}
            disabled={checking}
            haptic="medium"
            scaleTo={0.96}
            style={[styles.verifyBtn, checking && styles.verifyBtnDisabled]}>
            {checking ? (
              <ActivityIndicator size="small" color={Colors.onPrimary} />
            ) : (
              <Ionicons name="refresh" size={17} color={Colors.onPrimary} />
            )}
            <Text style={styles.verifyBtnText}>
              {checking ? 'Memeriksa...' : 'Cek Status Bayar'}
            </Text>
          </TactilePressable>
        </View>

        {/* Custom Close Confirmation Dialog */}
        <PaymentStatusDialog
          visible={showCloseConfirm}
          inline={true}
          tone="warning"
          title="Tutup Halaman Pembayaran?"
          message="Jika Anda sudah menyelesaikan pembayaran, cek status dulu agar langsung terkonfirmasi. Anda juga bisa melanjutkan bayar nanti di Profil → Pembayaran."
          rows={[
            { label: 'Order ID', value: session.orderId },
            { label: 'Total Tagihan', value: formatPrice(session.grossAmount), highlight: true },
          ]}
          primaryActionLabel="Lanjut Bayar"
          onPrimaryAction={() => setShowCloseConfirm(false)}
          secondaryActionLabel="Cek Status Bayar"
          onSecondaryAction={() => {
            setShowCloseConfirm(false);
            void handleCheckStatus(false);
          }}
          destructiveActionLabel="Tutup & Bayar Nanti"
          onDestructiveAction={() => {
            setShowCloseConfirm(false);
            setStatusBanner(null);
            onClose();
          }}
          onClose={() => setShowCloseConfirm(false)}
        />
      </SafeAreaView>
    </Modal>
  );
};

const createStyles = (Colors: ThemePalette) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: Colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.ms,
      paddingHorizontal: Spacing.screenGutter,
      paddingVertical: Spacing.ms,
      backgroundColor: Colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: Colors.border,
    },
    closeBtn: {
      width: TouchTarget.min,
      height: TouchTarget.min,
      borderRadius: BorderRadius.md,
      backgroundColor: Colors.surfaceSubtle,
      borderWidth: 1,
      borderColor: Colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerCenter: {
      flex: 1,
      minWidth: 0,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    headerTitle: {
      fontSize: Typography.sizes.base,
      fontWeight: Typography.weights.extraBold,
      color: Colors.text,
      flexShrink: 1,
    },
    envBadge: {
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xxs,
      borderRadius: BorderRadius.sm,
      borderWidth: 1,
    },
    envBadgeText: {
      fontSize: Typography.sizes.badge,
      fontWeight: Typography.weights.extraBold,
      letterSpacing: 0.4,
    },
    headerSub: {
      fontSize: Typography.sizes.xs,
      color: Colors.textSecondary,
      marginTop: Spacing.xxs,
    },
    statusBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      paddingHorizontal: Spacing.screenGutter,
      paddingVertical: Spacing.ms,
      borderBottomWidth: 1,
    },
    statusBannerText: {
      flex: 1,
      fontSize: Typography.sizes.xs,
      lineHeight: Typography.lineHeights.xs,
      fontWeight: Typography.weights.semiBold,
    },
    body: {
      flex: 1,
    },
    bottomBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.ms,
      paddingHorizontal: Spacing.screenGutter,
      paddingTop: Spacing.ms,
      paddingBottom: Platform.OS === 'ios' ? Spacing.md : Spacing.ms,
      backgroundColor: Colors.surface,
      borderTopWidth: 1,
      borderTopColor: Colors.border,
    },
    bottomLeft: {
      flex: 1,
    },
    bottomLabel: {
      fontSize: Typography.sizes.xs,
      color: Colors.textSecondary,
    },
    bottomAmount: {
      fontSize: Typography.sizes.md,
      fontWeight: Typography.weights.extraBold,
      color: Colors.primary,
    },
    verifyBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.sm,
      backgroundColor: Colors.primary,
      minHeight: TouchTarget.comfortable,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.md,
    },
    verifyBtnDisabled: {
      opacity: 0.65,
    },
    verifyBtnText: {
      color: Colors.onPrimary,
      fontSize: Typography.sizes.sm,
      fontWeight: Typography.weights.bold,
    },
  });

export default MidtransPaymentModal;
