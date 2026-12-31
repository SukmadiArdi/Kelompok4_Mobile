import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  BorderRadius,
  Spacing,
  TouchTarget,
  Typography,
} from '../../constants/Theme';
import { useAppTheme, ThemePalette } from '../../hooks/useAppTheme';
import { useApp } from '../../context/AppContext';
import { PaymentOrder } from '../../types';
import {
  MidtransSnapSession,
  MidtransStatusResult,
  checkMidtransTransactionStatus,
  formatMidtransPaymentMethod,
  formatMidtransStatusLabel,
} from '../../services/midtransService';
import { triggerLocalNotification } from '../../services/pushNotificationService';
import { triggerHaptic } from '../../utils/haptics';
import { TactilePressable } from '../common/TactilePressable';
import { MidtransPaymentModal } from './MidtransPaymentModal';
import {
  PaymentDialogTone,
  PaymentStatusDialog,
  PaymentStatusDialogRow,
} from './PaymentStatusDialog';

type FilterTab = 'pending' | 'all' | 'paid';

interface StatusDialogState {
  tone: PaymentDialogTone;
  title: string;
  message: string;
  rows?: PaymentStatusDialogRow[];
  primaryLabel?: string;
  onPrimary?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export const PaymentOrdersView: React.FC = () => {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const {
    paymentOrders,
    pendingPaymentCount,
    updatePaymentOrderStatus,
    isOnline,
  } = useApp();

  const [filter, setFilter] = useState<FilterTab>(() =>
    pendingPaymentCount > 0 ? 'pending' : 'all'
  );
  const [activeOrder, setActiveOrder] = useState<PaymentOrder | null>(null);
  const [checkingOrderId, setCheckingOrderId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<StatusDialogState | null>(null);

  const filteredOrders = useMemo(() => {
    if (filter === 'pending') {
      return paymentOrders.filter((o) => o.status === 'pending');
    }
    if (filter === 'paid') {
      return paymentOrders.filter((o) => o.status === 'paid' || o.status === 'challenge');
    }
    return paymentOrders;
  }, [paymentOrders, filter]);

  const paidCount = useMemo(
    () => paymentOrders.filter((o) => o.status === 'paid' || o.status === 'challenge').length,
    [paymentOrders]
  );

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(price);

  const formatDateTime = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const getStatusBadge = (status: PaymentOrder['status']) => {
    switch (status) {
      case 'paid':
        return {
          bg: Colors.successLight,
          border: Colors.successBorder,
          text: Colors.successText,
          icon: 'checkmark-circle' as const,
        };
      case 'pending':
      case 'challenge':
        return {
          bg: Colors.warningLight,
          border: Colors.warningBorder,
          text: Colors.warningText,
          icon: 'time' as const,
        };
      default:
        return {
          bg: Colors.dangerLight,
          border: Colors.dangerBorder,
          text: Colors.dangerText,
          icon: 'close-circle' as const,
        };
    }
  };

  const handleContinuePay = (order: PaymentOrder) => {
    if (!isOnline) {
      triggerHaptic('warning');
      setDialog({
        tone: 'warning',
        title: 'Perangkat Sedang Offline',
        message: 'Koneksi internet diperlukan untuk membuka halaman pembayaran Midtrans.',
        primaryLabel: 'Mengerti',
      });
      return;
    }
    setActiveOrder(order);
  };

  const applyStatusUpdate = (
    order: PaymentOrder,
    result: MidtransStatusResult,
    showFeedbackModal: boolean
  ) => {
    updatePaymentOrderStatus(order.orderId, {
      status: result.status,
      paymentMethod: result.paymentMethod,
      paidAt: result.paidAt ?? order.paidAt,
      referenceId: order.referenceId,
    });

    const methodLabel = formatMidtransPaymentMethod(result.paymentMethod);
    const statusLabel = formatMidtransStatusLabel(result.status);
    const summaryRows: PaymentStatusDialogRow[] = [
      { label: 'Order ID', value: order.orderId },
      { label: 'Status', value: statusLabel },
      { label: 'Metode', value: methodLabel },
      { label: 'Total Tagihan', value: formatPrice(order.grossAmount), highlight: true },
    ];

    if (result.status === 'paid') {
      triggerHaptic('success');
      triggerLocalNotification(
        'Pembayaran Lunas (Midtrans)! ✅',
        `${order.title} (${order.orderId}) berhasil dibayar via ${methodLabel}.`,
        {
          screen: '/(tabs)/profile?tab=payments',
          type: order.paymentType === 'booking' ? 'experience' : 'order',
          orderId: order.orderId,
        }
      ).catch(() => {});

      if (showFeedbackModal) {
        setDialog({
          tone: 'success',
          title: 'Pembayaran Lunas!',
          message:
            order.paymentType === 'booking'
              ? 'Pembayaran Midtrans terverifikasi. Status booking Anda telah otomatis dikonfirmasi!'
              : 'Pembayaran Midtrans terverifikasi. Pesanan kriya Anda segera diproses pengrajin lokal.',
          rows: summaryRows,
          primaryLabel: 'Selesai',
        });
      }
      return;
    }

    if (showFeedbackModal) {
      const isPending = result.status === 'pending' || result.status === 'challenge';
      triggerHaptic(isPending ? 'selection' : 'warning');
      setDialog({
        tone: isPending ? 'warning' : 'danger',
        title: `Status: ${statusLabel}`,
        message:
          result.message ||
          (isPending
            ? 'Pembayaran Anda belum selesai di Midtrans. Lanjutkan pembayaran sekarang untuk menyelesaikan transaksi.'
            : 'Transaksi tidak dapat dilanjutkan. Anda dapat membuat pesanan baru.'),
        rows: summaryRows,
        primaryLabel: isPending ? 'Lanjutkan Bayar' : 'Tutup',
        onPrimary: isPending
          ? () => {
              setDialog(null);
              setActiveOrder(order);
            }
          : () => setDialog(null),
        secondaryLabel: isPending ? 'Nanti Saja' : undefined,
        onSecondary: isPending ? () => setDialog(null) : undefined,
      });
    }
  };

  const handleCheckStatus = async (order: PaymentOrder) => {
    if (!isOnline) {
      triggerHaptic('warning');
      setDialog({
        tone: 'warning',
        title: 'Perangkat Sedang Offline',
        message: 'Hubungkan internet untuk memeriksa status pembayaran terbaru di Midtrans.',
        primaryLabel: 'Mengerti',
      });
      return;
    }
    if (checkingOrderId) return;
    setCheckingOrderId(order.orderId);
    try {
      const result = await checkMidtransTransactionStatus(order.orderId);
      applyStatusUpdate(order, result, true);
    } catch (err) {
      triggerHaptic('warning');
      setDialog({
        tone: 'danger',
        title: 'Gagal Memeriksa Status',
        message:
          err instanceof Error
            ? err.message
            : 'Tidak dapat terhubung ke server Midtrans. Silakan coba lagi.',
        rows: [{ label: 'Order ID', value: order.orderId }],
        primaryLabel: 'Coba Lagi',
        onPrimary: () => {
          setDialog(null);
          void handleCheckStatus(order);
        },
        secondaryLabel: 'Tutup',
        onSecondary: () => setDialog(null),
      });
    } finally {
      setCheckingOrderId(null);
    }
  };

  const activeSession: MidtransSnapSession | null = activeOrder
    ? {
        orderId: activeOrder.orderId,
        token: activeOrder.token,
        redirectUrl: activeOrder.redirectUrl,
        grossAmount: activeOrder.grossAmount,
        environment: activeOrder.environment,
        status: activeOrder.status,
      }
    : null;

  return (
    <View style={styles.container}>
      {/* Sub-filter Pills */}
      <View style={styles.filterRow}>
        {(
          [
            { key: 'pending', label: 'Belum Dibayar', count: pendingPaymentCount },
            { key: 'all', label: 'Semua', count: paymentOrders.length },
            { key: 'paid', label: 'Lunas', count: paidCount },
          ] as { key: FilterTab; label: string; count: number }[]
        ).map((tab) => {
          const active = filter === tab.key;
          return (
            <TactilePressable
              key={tab.key}
              onPress={() => setFilter(tab.key)}
              haptic="selection"
              scaleTo={0.95}
              style={[
                styles.filterPill,
                active && styles.filterPillActive,
              ]}>
              <Text
                style={[
                  styles.filterPillText,
                  active && styles.filterPillTextActive,
                ]}>
                {tab.label}
              </Text>
              <View
                style={[
                  styles.filterCountBadge,
                  active && styles.filterCountBadgeActive,
                ]}>
                <Text
                  style={[
                    styles.filterCountText,
                    active && styles.filterCountTextActive,
                  ]}>
                  {tab.count}
                </Text>
              </View>
            </TactilePressable>
          );
        })}
      </View>

      {filteredOrders.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconCircle}>
            <Ionicons
              name={filter === 'pending' ? 'checkmark-done-circle-outline' : 'receipt-outline'}
              size={34}
              color={Colors.primary}
            />
          </View>
          <Text style={styles.emptyTitle}>
            {filter === 'pending'
              ? 'Tidak Ada Tagihan Tertunda'
              : filter === 'paid'
                ? 'Belum Ada Transaksi Lunas'
                : 'Belum Ada Riwayat Pembayaran'}
          </Text>
          <Text style={styles.emptyDesc}>
            {filter === 'pending'
              ? 'Semua pesanan & booking Anda sudah beres. Jika ada pembayaran Midtrans yang belum selesai, tagihan akan muncul di sini.'
              : 'Transaksi pembayaran dari Artisan Store dan Booking Wisata via Midtrans akan tersimpan otomatis di sini.'}
          </Text>

          <View style={styles.emptyActionsRow}>
            <TactilePressable
              onPress={() => router.push('/(tabs)/store')}
              haptic="light"
              scaleTo={0.96}
              style={styles.emptyPrimaryBtn}>
              <Feather name="shopping-bag" size={15} color={Colors.onPrimary} />
              <Text style={styles.emptyPrimaryText}>Ke Artisan Store</Text>
            </TactilePressable>

            <TactilePressable
              onPress={() => router.push('/(tabs)/experiences')}
              haptic="light"
              scaleTo={0.96}
              style={styles.emptySecondaryBtn}>
              <Ionicons name="ticket-outline" size={16} color={Colors.primary} />
              <Text style={styles.emptySecondaryText}>Cari Wisata</Text>
            </TactilePressable>
          </View>
        </View>
      ) : (
        filteredOrders.map((order) => {
          const badge = getStatusBadge(order.status);
          const isCheckingThis = checkingOrderId === order.orderId;
          const isPending = order.status === 'pending';

          return (
            <View key={order.orderId} style={styles.orderCard}>
              {/* Header: Type + Status Badge */}
              <View style={styles.cardHeader}>
                <View style={styles.typePill}>
                  <Ionicons
                    name={order.paymentType === 'booking' ? 'ticket-outline' : 'bag-handle-outline'}
                    size={13}
                    color={Colors.primary}
                  />
                  <Text style={styles.typePillText}>
                    {order.paymentType === 'booking' ? 'Booking Wisata' : 'Artisan Store'}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: badge.bg,
                      borderColor: badge.border,
                    },
                  ]}>
                  <Ionicons name={badge.icon} size={13} color={badge.text} />
                  <Text style={[styles.statusPillText, { color: badge.text }]}>
                    {formatMidtransStatusLabel(order.status)}
                  </Text>
                </View>
              </View>

              {/* Title & Meta */}
              <Text style={styles.orderTitle} numberOfLines={2}>
                {order.title}
              </Text>
              {order.subtitle ? (
                <Text style={styles.orderSubtitle} numberOfLines={1}>
                  {order.subtitle}
                </Text>
              ) : null}

              <View style={styles.metaLine}>
                <Text style={styles.orderIdText} numberOfLines={1}>
                  {order.orderId}
                </Text>
                <Text style={styles.orderDateText}>
                  {formatDateTime(order.createdAt)}
                </Text>
              </View>

              {/* Item Summary */}
              {order.itemsSummary.length > 0 && (
                <View style={styles.itemsBox}>
                  {order.itemsSummary.slice(0, 3).map((it, idx) => (
                    <View key={`${order.orderId}-it-${idx}`} style={styles.itemRow}>
                      <Text style={styles.itemName} numberOfLines={1}>
                        {it.quantity}× {it.name}
                      </Text>
                      <Text style={styles.itemPrice}>
                        {formatPrice(it.price * it.quantity)}
                      </Text>
                    </View>
                  ))}
                  {order.itemsSummary.length > 3 && (
                    <Text style={styles.moreItemsText}>
                      +{order.itemsSummary.length - 3} item lainnya
                    </Text>
                  )}
                </View>
              )}

              {/* Total & Payment Method */}
              <View style={styles.amountRow}>
                <View>
                  <Text style={styles.amountLabel}>
                    {order.paymentMethod
                      ? `Metode: ${formatMidtransPaymentMethod(order.paymentMethod)}`
                      : 'Gateway: Midtrans Snap'}
                  </Text>
                  <Text style={styles.amountVal}>
                    {formatPrice(order.grossAmount)}
                  </Text>
                </View>
                {order.environment === 'sandbox' && (
                  <View style={styles.sandboxPill}>
                    <Text style={styles.sandboxText}>SANDBOX</Text>
                  </View>
                )}
              </View>

              {/* Action Buttons for Pending Orders */}
              {isPending && (
                <View style={styles.actionsRow}>
                  <TactilePressable
                    onPress={() => handleContinuePay(order)}
                    haptic="medium"
                    scaleTo={0.96}
                    style={styles.payNowBtn}>
                    <Ionicons name="card-outline" size={17} color={Colors.onPrimary} />
                    <Text style={styles.payNowBtnText}>Lanjutkan Bayar</Text>
                    <Feather name="arrow-right" size={15} color={Colors.onPrimary} />
                  </TactilePressable>

                  <TactilePressable
                    onPress={() => {
                      void handleCheckStatus(order);
                    }}
                    disabled={isCheckingThis}
                    haptic="selection"
                    scaleTo={0.96}
                    style={styles.checkBtn}>
                    {isCheckingThis ? (
                      <ActivityIndicator size="small" color={Colors.primary} />
                    ) : (
                      <Ionicons name="refresh" size={16} color={Colors.primary} />
                    )}
                    <Text style={styles.checkBtnText}>
                      {isCheckingThis ? 'Cek...' : 'Cek Status'}
                    </Text>
                  </TactilePressable>
                </View>
              )}
            </View>
          );
        })
      )}

      {/* Re-open Midtrans Snap Modal for selected pending order */}
      <MidtransPaymentModal
        visible={!!activeSession}
        session={activeSession}
        title={
          activeOrder?.paymentType === 'booking'
            ? 'Lanjutkan Bayar Booking'
            : 'Lanjutkan Bayar Pesanan'
        }
        onPaymentComplete={(result) => {
          if (activeOrder) {
            applyStatusUpdate(activeOrder, result, true);
          }
          setActiveOrder(null);
        }}
        onClose={() => setActiveOrder(null)}
      />

      {/* Custom In-App Payment Status Dialog */}
      <PaymentStatusDialog
        visible={!!dialog}
        tone={dialog?.tone ?? 'info'}
        title={dialog?.title ?? ''}
        message={dialog?.message ?? ''}
        rows={dialog?.rows}
        primaryActionLabel={dialog?.primaryLabel ?? 'Mengerti'}
        onPrimaryAction={dialog?.onPrimary ?? (() => setDialog(null))}
        secondaryActionLabel={dialog?.secondaryLabel}
        onSecondaryAction={dialog?.onSecondary}
        onClose={() => setDialog(null)}
      />
    </View>
  );
};

const createStyles = (Colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: Spacing.screenGutter,
      gap: Spacing.ms,
    },
    filterRow: {
      flexDirection: 'row',
      gap: Spacing.sm,
      marginBottom: Spacing.xs,
    },
    filterPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      minHeight: 38,
      paddingHorizontal: Spacing.ms,
      borderRadius: BorderRadius.full,
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    filterPillActive: {
      backgroundColor: Colors.primary,
      borderColor: Colors.primary,
    },
    filterPillText: {
      fontSize: Typography.sizes.xs,
      fontWeight: Typography.weights.semiBold,
      color: Colors.textSecondary,
    },
    filterPillTextActive: {
      color: Colors.onPrimary,
      fontWeight: Typography.weights.bold,
    },
    filterCountBadge: {
      minWidth: 20,
      height: 20,
      borderRadius: BorderRadius.full,
      paddingHorizontal: 5,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.surfaceSubtle,
    },
    filterCountBadgeActive: {
      backgroundColor: 'rgba(255, 255, 255, 0.22)',
    },
    filterCountText: {
      fontSize: Typography.sizes.badge,
      fontWeight: Typography.weights.extraBold,
      color: Colors.textSecondary,
    },
    filterCountTextActive: {
      color: Colors.onPrimary,
    },
    emptyCard: {
      backgroundColor: Colors.surface,
      borderRadius: BorderRadius.xl,
      padding: Spacing.lg,
      borderWidth: 1,
      borderColor: Colors.border,
      alignItems: 'center',
      gap: Spacing.sm,
    },
    emptyIconCircle: {
      width: 64,
      height: 64,
      borderRadius: BorderRadius.full,
      backgroundColor: Colors.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Spacing.xs,
    },
    emptyTitle: {
      fontSize: Typography.sizes.md,
      fontWeight: Typography.weights.extraBold,
      color: Colors.text,
      textAlign: 'center',
    },
    emptyDesc: {
      fontSize: Typography.sizes.sm,
      lineHeight: Typography.lineHeights.sm,
      color: Colors.textSecondary,
      textAlign: 'center',
      marginBottom: Spacing.sm,
    },
    emptyActionsRow: {
      flexDirection: 'row',
      gap: Spacing.sm,
      width: '100%',
    },
    emptyPrimaryBtn: {
      flex: 1,
      minHeight: TouchTarget.min,
      backgroundColor: Colors.primary,
      borderRadius: BorderRadius.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.ms,
    },
    emptyPrimaryText: {
      color: Colors.onPrimary,
      fontSize: Typography.sizes.xs,
      fontWeight: Typography.weights.bold,
    },
    emptySecondaryBtn: {
      flex: 1,
      minHeight: TouchTarget.min,
      backgroundColor: Colors.primaryLight,
      borderWidth: 1,
      borderColor: Colors.primaryBorder,
      borderRadius: BorderRadius.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.ms,
    },
    emptySecondaryText: {
      color: Colors.primary,
      fontSize: Typography.sizes.xs,
      fontWeight: Typography.weights.bold,
    },
    orderCard: {
      backgroundColor: Colors.surface,
      borderRadius: BorderRadius.xl,
      padding: Spacing.cardPadding,
      borderWidth: 1,
      borderColor: Colors.border,
      gap: Spacing.sm,
      shadowColor: Colors.shadowColor,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
    },
    typePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      backgroundColor: Colors.primaryLight,
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xs,
      borderRadius: BorderRadius.sm,
    },
    typePillText: {
      fontSize: Typography.sizes.xs,
      fontWeight: Typography.weights.bold,
      color: Colors.primary,
    },
    statusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xs,
      borderRadius: BorderRadius.full,
      borderWidth: 1,
    },
    statusPillText: {
      fontSize: Typography.sizes.xs,
      fontWeight: Typography.weights.bold,
    },
    orderTitle: {
      fontSize: Typography.sizes.base,
      lineHeight: Typography.lineHeights.base,
      fontWeight: Typography.weights.extraBold,
      color: Colors.text,
    },
    orderSubtitle: {
      fontSize: Typography.sizes.xs,
      color: Colors.textSecondary,
    },
    metaLine: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
    },
    orderIdText: {
      fontSize: Typography.sizes.xs,
      fontWeight: Typography.weights.semiBold,
      color: Colors.textMuted,
      flex: 1,
    },
    orderDateText: {
      fontSize: Typography.sizes.xs,
      color: Colors.textMuted,
    },
    itemsBox: {
      backgroundColor: Colors.surfaceSubtle,
      borderRadius: BorderRadius.md,
      padding: Spacing.ms,
      gap: Spacing.xs,
    },
    itemRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
    },
    itemName: {
      flex: 1,
      fontSize: Typography.sizes.xs,
      color: Colors.text,
      fontWeight: Typography.weights.medium,
    },
    itemPrice: {
      fontSize: Typography.sizes.xs,
      color: Colors.textSecondary,
      fontWeight: Typography.weights.semiBold,
    },
    moreItemsText: {
      fontSize: Typography.sizes.xs,
      color: Colors.textMuted,
      fontStyle: 'italic',
      marginTop: Spacing.xxs,
    },
    amountRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: Spacing.sm,
      borderTopWidth: 1,
      borderTopColor: Colors.borderLight,
    },
    amountLabel: {
      fontSize: Typography.sizes.xs,
      color: Colors.textSecondary,
    },
    amountVal: {
      fontSize: Typography.sizes.md,
      fontWeight: Typography.weights.extraBold,
      color: Colors.primary,
      marginTop: Spacing.xxs,
    },
    sandboxPill: {
      backgroundColor: Colors.accentLight,
      borderWidth: 1,
      borderColor: Colors.accentBorder,
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xxs,
      borderRadius: BorderRadius.sm,
    },
    sandboxText: {
      fontSize: Typography.sizes.badge,
      fontWeight: Typography.weights.extraBold,
      color: Colors.accentText,
    },
    actionsRow: {
      flexDirection: 'row',
      gap: Spacing.sm,
      marginTop: Spacing.xs,
    },
    payNowBtn: {
      flex: 1.4,
      minHeight: TouchTarget.min,
      backgroundColor: Colors.primary,
      borderRadius: BorderRadius.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.sm,
      paddingHorizontal: Spacing.ms,
    },
    payNowBtnText: {
      color: Colors.onPrimary,
      fontSize: Typography.sizes.sm,
      fontWeight: Typography.weights.bold,
    },
    checkBtn: {
      flex: 1,
      minHeight: TouchTarget.min,
      backgroundColor: Colors.primaryLight,
      borderWidth: 1,
      borderColor: Colors.primaryBorder,
      borderRadius: BorderRadius.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.ms,
    },
    checkBtnText: {
      color: Colors.primary,
      fontSize: Typography.sizes.xs,
      fontWeight: Typography.weights.bold,
    },
  });

export default PaymentOrdersView;
