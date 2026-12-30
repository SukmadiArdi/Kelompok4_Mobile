import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  Modal,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  BorderRadius,
  Spacing,
  TouchTarget,
  Typography,
} from '@/src/constants/Theme';
import { useAppTheme, ThemePalette } from '@/src/hooks/useAppTheme';
import { useApp } from '@/src/context/AppContext';
import { useAuth } from '@/src/context/AuthContext';
import { Header } from '@/src/components/common/Header';
import { TactilePressable } from '@/src/components/common/TactilePressable';
import { MidtransPaymentModal } from '@/src/components/payment/MidtransPaymentModal';
import {
  MidtransLineItem,
  MidtransSnapSession,
  MidtransStatusResult,
  createMidtransTransaction,
  formatMidtransPaymentMethod,
  formatMidtransStatusLabel,
} from '@/src/services/midtransService';
import { triggerLocalNotification } from '@/src/services/pushNotificationService';
import { getRemoteImageSource } from '@/src/utils/imageSource';
import { triggerHaptic } from '@/src/utils/haptics';

export default function CartScreen() {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const {
    cart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    cartSubtotal,
    cartCount,
    isOnline,
    pendingPaymentCount,
    addPaymentOrder,
    updatePaymentOrderStatus,
  } = useApp();

  const { user } = useAuth();
  const [appliedPromo] = useState(true);
  const [selectedCourier, setSelectedCourier] = useState('Kurir Desa Pengrajin');
  const [isCreatingPayment, setIsCreatingPayment] = useState(false);
  const [paymentSession, setPaymentSession] = useState<MidtransSnapSession | null>(null);
  const [completedPayment, setCompletedPayment] = useState<MidtransStatusResult | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const shippingFee = cart.length > 0 ? 25000 : 0;
  const promoDiscount = appliedPromo && cart.length > 0 ? 20000 : 0;
  const grandTotal = Math.max(0, cartSubtotal + shippingFee - promoDiscount);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const handleCheckout = async () => {
    if (!isOnline) {
      Alert.alert(
        'Perangkat Offline',
        'Koneksi internet diperlukan untuk memproses checkout pembayaran Midtrans. Silakan hubungkan kembali internet Anda.'
      );
      return;
    }

    if (isCreatingPayment || grandTotal <= 0) return;

    setIsCreatingPayment(true);
    try {
      const items: MidtransLineItem[] = cart.map((item) => ({
        id: item.product.id,
        name: item.product.name,
        price: Math.round(item.product.price),
        quantity: item.quantity,
        category: item.product.category,
      }));

      if (shippingFee > 0) {
        items.push({
          id: 'shipping-fee',
          name: `Ongkir (${selectedCourier})`,
          price: shippingFee,
          quantity: 1,
          category: 'Pengiriman',
        });
      }

      if (promoDiscount > 0) {
        items.push({
          id: 'promo-nusantara',
          name: 'Voucher Promo NUSANTARA20',
          price: -promoDiscount,
          quantity: 1,
          category: 'Promo',
        });
      }

      const session = await createMidtransTransaction({
        paymentType: 'cart',
        grossAmount: grandTotal,
        items,
        customer: {
          name: user?.name || 'Penjelajah LokalTrip',
          email: user?.email || 'guest@lokaltrip.id',
          phone: user?.phone || '081234567890',
        },
        metadata: {
          courier: selectedCourier,
          itemCount: cartCount,
        },
      });

      // Simpan langsung ke daftar "Belum Dibayar" agar user bisa melanjutkan pembayaran kapan saja
      addPaymentOrder({
        orderId: session.orderId,
        paymentType: 'cart',
        title:
          cart.length === 1
            ? cart[0].product.name
            : `${cart[0].product.name} & ${cart.length - 1} produk lainnya`,
        subtitle: `Kurir: ${selectedCourier}`,
        grossAmount: session.grossAmount,
        status: 'pending',
        token: session.token,
        redirectUrl: session.redirectUrl,
        environment: session.environment,
        paymentMethod: null,
        itemsSummary: cart.map((c) => ({
          name: c.product.name,
          quantity: c.quantity,
          price: c.product.price,
        })),
        createdAt: new Date().toISOString(),
      });

      setPaymentSession(session);
    } catch (err) {
      triggerHaptic('warning');
      Alert.alert(
        'Pembayaran Midtrans Gagal Dimulai',
        err instanceof Error
          ? err.message
          : 'Tidak dapat membuat sesi pembayaran Midtrans. Silakan coba lagi.'
      );
    } finally {
      setIsCreatingPayment(false);
    }
  };

  const handlePaymentComplete = (result: MidtransStatusResult) => {
    setPaymentSession(null);
    setCompletedPayment(result);
    updatePaymentOrderStatus(result.orderId, {
      status: result.status,
      paymentMethod: result.paymentMethod,
      paidAt: result.paidAt,
    });
    setShowSuccessModal(true);

    const statusText = formatMidtransStatusLabel(result.status);
    const methodText = formatMidtransPaymentMethod(result.paymentMethod);

    // Kirim notifikasi nyata ke layar perangkat saat pembayaran Midtrans terkonfirmasi
    triggerLocalNotification(
      result.status === 'paid'
        ? 'Pembayaran Berhasil (Midtrans)! 🛍️'
        : 'Pesanan Menunggu Pembayaran 🛍️',
      `Order ${result.orderId} (${formatPrice(grandTotal)}) via ${methodText} — ${statusText}.`,
      {
        screen: '/(tabs)/store',
        type: 'order',
        orderId: result.orderId,
      }
    ).catch((err) => console.warn('[CartScreen] Gagal memicu notifikasi:', err));
  };

  const handleFinishOrder = () => {
    const goToPayments = completedPayment?.status === 'pending';
    clearCart();
    setCompletedPayment(null);
    setShowSuccessModal(false);
    if (goToPayments) {
      router.replace({ pathname: '/(tabs)/profile', params: { tab: 'payments' } });
    } else {
      router.replace('/(tabs)/store');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header title="Keranjang Belanja" showBack={true} showCart={false} />

      {pendingPaymentCount > 0 && (
        <TactilePressable
          onPress={() =>
            router.push({ pathname: '/(tabs)/profile', params: { tab: 'payments' } })
          }
          haptic="light"
          scaleTo={0.98}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: Spacing.sm,
            marginHorizontal: Spacing.screenGutter,
            marginTop: Spacing.ms,
            paddingHorizontal: Spacing.md,
            paddingVertical: Spacing.ms,
            borderRadius: BorderRadius.md,
            backgroundColor: Colors.warningLight,
            borderWidth: 1,
            borderColor: Colors.warningBorder,
          }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flex: 1 }}>
            <Ionicons name="time" size={18} color={Colors.warningText} />
            <Text
              style={{
                flex: 1,
                fontSize: Typography.sizes.xs,
                fontWeight: Typography.weights.bold,
                color: Colors.warningText,
              }}>
              {pendingPaymentCount} pesanan menunggu pembayaran — Lanjutkan Bayar
            </Text>
          </View>
          <Feather name="chevron-right" size={16} color={Colors.warningText} />
        </TactilePressable>
      )}

      {cart.length > 0 ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>
          {/* Free Shipping / Direct Support Alert */}
          <View style={styles.supportBanner}>
            <MaterialCommunityIcons name="hand-heart" size={20} color={Colors.primary} />
            <Text style={styles.supportBannerText}>
              Pembelian Anda 100% mendukung keberlangsungan hidup pengrajin lokal nusantara.
            </Text>
          </View>

          {/* Cart Items List */}
          <View style={styles.itemsSection}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Produk ({cartCount})</Text>
              <Pressable onPress={clearCart} hitSlop={8}>
                <Text style={styles.clearAllText}>Hapus Semua</Text>
              </Pressable>
            </View>

            {cart.map((item) => (
              <View key={item.product.id} style={styles.cartCard}>
                <Image source={getRemoteImageSource(item.product.image)} style={styles.productImage} />
                
                <View style={styles.cardInfo}>
                  <View style={styles.titleRow}>
                    <Text style={styles.productName} numberOfLines={2}>
                      {item.product.name}
                    </Text>
                    <Pressable
                      onPress={() => {
                        triggerHaptic('light');
                        removeFromCart(item.product.id);
                      }}
                      hitSlop={TouchTarget.hitSlopMedium}
                      accessibilityRole="button"
                      accessibilityLabel={`Hapus ${item.product.name}`}
                      style={styles.trashBtn}>
                      <Feather name="trash-2" size={16} color={Colors.textMuted} />
                    </Pressable>
                  </View>

                  <Text style={styles.artisanName}>
                    oleh {item.product.artisan.name} ({item.product.artisan.village})
                  </Text>

                  <View style={styles.priceAndStepper}>
                    <Text style={styles.unitPrice}>
                      {formatPrice(item.product.price)}
                    </Text>

                    <View style={styles.stepper}>
                      <Pressable
                        onPress={() => {
                          triggerHaptic('selection');
                          updateCartQuantity(item.product.id, item.quantity - 1);
                        }}
                        hitSlop={TouchTarget.hitSlopSmall}
                        accessibilityRole="button"
                        accessibilityLabel="Kurangi jumlah"
                        style={styles.stepBtn}>
                        <Feather name="minus" size={15} color={Colors.text} />
                      </Pressable>
                      <Text style={styles.stepCount}>{item.quantity}</Text>
                      <Pressable
                        onPress={() => {
                          triggerHaptic('selection');
                          updateCartQuantity(item.product.id, item.quantity + 1);
                        }}
                        hitSlop={TouchTarget.hitSlopSmall}
                        accessibilityRole="button"
                        accessibilityLabel="Tambah jumlah"
                        style={styles.stepBtn}>
                        <Feather name="plus" size={15} color={Colors.text} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            ))}
          </View>

          {/* Shipping Courier Selector */}
          <View style={styles.sectionBox}>
            <Text style={styles.boxTitle}>Pilihan Pengiriman Etnik</Text>
            
            <Pressable
              onPress={() => setSelectedCourier('Kurir Desa Pengrajin')}
              style={[
                styles.courierRow,
                selectedCourier === 'Kurir Desa Pengrajin' && styles.courierRowSelected,
              ]}>
              <View style={styles.radioCircle}>
                {selectedCourier === 'Kurir Desa Pengrajin' && (
                  <View style={styles.radioDot} />
                )}
              </View>
              <View style={styles.courierDetails}>
                <Text style={styles.courierName}>Kurir Desa Budaya (Packing Kayu Tradisi)</Text>
                <Text style={styles.courierEstimate}>Estimasi tiba 3-4 hari kerja</Text>
              </View>
              <Text style={styles.courierPrice}>Rp 25.000</Text>
            </Pressable>

            <Pressable
              onPress={() => setSelectedCourier('JNE Kilat Nusantara')}
              style={[
                styles.courierRow,
                selectedCourier === 'JNE Kilat Nusantara' && styles.courierRowSelected,
              ]}>
              <View style={styles.radioCircle}>
                {selectedCourier === 'JNE Kilat Nusantara' && (
                  <View style={styles.radioDot} />
                )}
              </View>
              <View style={styles.courierDetails}>
                <Text style={styles.courierName}>JNE Kilat Nusantara (Asuransi Penuh)</Text>
                <Text style={styles.courierEstimate}>Estimasi tiba 1-2 hari kerja</Text>
              </View>
              <Text style={styles.courierPrice}>Rp 35.000</Text>
            </Pressable>
          </View>

          {/* Promo Code Card */}
          <View style={styles.promoCard}>
            <Ionicons name="pricetag" size={18} color={Colors.accent} />
            <View style={styles.promoInfo}>
              <Text style={styles.promoCode}>Voucher Budaya: LOKALNUSANTARA</Text>
              <Text style={styles.promoDesc}>Hemat Rp 20.000 untuk apresiasi pengrajin</Text>
            </View>
            <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
          </View>

          {/* Price Breakdown */}
          <View style={styles.summaryBox}>
            <Text style={styles.summaryBoxTitle}>Rincian Biaya</Text>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total Harga Barang</Text>
              <Text style={styles.summaryVal}>{formatPrice(cartSubtotal)}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Ongkos Kirim ({selectedCourier})</Text>
              <Text style={styles.summaryVal}>{formatPrice(shippingFee)}</Text>
            </View>

            {promoDiscount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.promoLabel}>Potongan Promo Budaya</Text>
                <Text style={styles.promoVal}>-{formatPrice(promoDiscount)}</Text>
              </View>
            )}

            <View style={[styles.summaryRow, styles.grandTotalRow]}>
              <Text style={styles.grandTotalLabel}>Total Pembayaran</Text>
              <Text style={styles.grandTotalVal}>{formatPrice(grandTotal)}</Text>
            </View>
          </View>
        </ScrollView>
      ) : (
        /* Empty Cart State */
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Feather name="shopping-bag" size={48} color={Colors.textMuted} />
          </View>
          <Text style={styles.emptyTitle}>Keranjang Belanja Masih Kosong</Text>
          <Text style={styles.emptyDesc}>
            Temukan kain tenun ikat asli, teko gerabah kasongan, atau patung kayu
            karya pengrajin lokal nusantara.
          </Text>
          <TactilePressable
            onPress={() => router.push('/(tabs)/store')}
            haptic="medium"
            scaleTo={0.96}
            style={styles.exploreStoreBtn}>
            <Text style={styles.exploreStoreBtnText}>Jelajahi Artisan Store</Text>
            <Feather name="arrow-right" size={16} color={Colors.onPrimary} />
          </TactilePressable>
        </View>
      )}

      {/* Sticky Bottom Checkout Bar */}
      {cart.length > 0 && (
        <View style={styles.bottomBar}>
          <View>
            <Text style={styles.bottomTotalLabel}>Total Bayar</Text>
            <Text style={styles.bottomTotalVal}>{formatPrice(grandTotal)}</Text>
          </View>

          <TactilePressable
            onPress={() => {
              void handleCheckout();
            }}
            disabled={isCreatingPayment}
            haptic={isOnline ? 'medium' : 'warning'}
            scaleTo={0.96}
            style={[
              styles.checkoutBtn,
              (!isOnline || isCreatingPayment) && styles.checkoutBtnDisabled,
            ]}>
            {isCreatingPayment ? (
              <ActivityIndicator size="small" color={Colors.onPrimary} />
            ) : (
              <Ionicons
                name={isOnline ? 'card-outline' : 'cloud-offline-outline'}
                size={18}
                color={Colors.onPrimary}
              />
            )}
            <Text style={styles.checkoutBtnText}>
              {isCreatingPayment
                ? 'Menyiapkan Midtrans...'
                : isOnline
                  ? 'Bayar via Midtrans'
                  : 'Offline - Butuh Koneksi Internet'}
            </Text>
            {isOnline && !isCreatingPayment && (
              <Feather name="arrow-right" size={16} color={Colors.onPrimary} />
            )}
          </TactilePressable>
        </View>
      )}

      {/* Midtrans Snap Payment Modal */}
      <MidtransPaymentModal
        visible={!!paymentSession}
        session={paymentSession}
        title="Pembayaran Artisan Store"
        onPaymentComplete={handlePaymentComplete}
        onClose={() => setPaymentSession(null)}
      />

      {/* Checkout Success Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showSuccessModal}
        onRequestClose={() => setShowSuccessModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.successIconCircle}>
              <Ionicons
                name={
                  completedPayment?.status === 'paid'
                    ? 'checkmark-circle'
                    : 'time'
                }
                size={56}
                color={
                  completedPayment?.status === 'paid'
                    ? Colors.success
                    : Colors.accent
                }
              />
            </View>
            <Text style={styles.successModalTitle}>
              {completedPayment?.status === 'paid'
                ? 'Pembayaran Berhasil!'
                : 'Pesanan Dibuat (Menunggu Bayar)'}
            </Text>
            <Text style={styles.successModalDesc}>
              {completedPayment?.status === 'paid'
                ? 'Transaksi Midtrans terverifikasi. Karya seni Anda sedang dikemas dengan penuh kehati-hatian oleh para pengrajin lokal.'
                : 'Silakan selesaikan instruksi pembayaran Midtrans Anda. Status pesanan akan otomatis diperbarui setelah pembayaran diterima.'}
            </Text>

            <View style={styles.receiptBox}>
              {completedPayment?.orderId && (
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLbl}>Order ID Midtrans</Text>
                  <Text style={styles.receiptVal}>{completedPayment.orderId}</Text>
                </View>
              )}
              <View style={styles.receiptRow}>
                <Text style={styles.receiptLbl}>Status Pembayaran</Text>
                <Text style={styles.receiptVal}>
                  {completedPayment
                    ? formatMidtransStatusLabel(completedPayment.status)
                    : 'Lunas (Berhasil)'}
                </Text>
              </View>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptLbl}>Kurir Pengiriman</Text>
                <Text style={styles.receiptVal}>{selectedCourier}</Text>
              </View>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptLbl}>Metode Pembayaran</Text>
                <Text style={styles.receiptVal}>
                  {formatMidtransPaymentMethod(completedPayment?.paymentMethod)}
                </Text>
              </View>
              <View style={[styles.receiptRow, styles.receiptTotalRow]}>
                <Text style={styles.receiptTotalLbl}>Total Dibayar</Text>
                <Text style={styles.receiptTotalVal}>{formatPrice(grandTotal)}</Text>
              </View>
            </View>

            <Pressable onPress={handleFinishOrder} style={styles.finishBtn}>
              <Text style={styles.finishBtnText}>
                {completedPayment?.status === 'pending'
                  ? 'Lanjutkan Bayar di Menu Pembayaran'
                  : 'Selesai & Kembali Belanja'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (Colors: ThemePalette) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  supportBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.primaryLight,
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FED7D0',
  },
  supportBannerText: {
    fontSize: 12,
    color: Colors.primaryDark,
    flex: 1,
    lineHeight: 16,
    fontWeight: '500',
  },
  itemsSection: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  clearAllText: {
    fontSize: 12,
    color: Colors.danger,
    fontWeight: '600',
  },
  cartCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    resizeMode: 'cover',
  },
  cardInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  productName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    flex: 1,
    lineHeight: 18,
  },
  trashBtn: {
    padding: Spacing.xs,
  },
  artisanName: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    marginVertical: Spacing.xs,
  },
  priceAndStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unitPrice: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.extraBold,
    color: Colors.primary,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.xs,
  },
  stepBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCount: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    minWidth: 24,
    textAlign: 'center',
  },
  sectionBox: {
    marginHorizontal: 20,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  boxTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 12,
  },
  courierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginBottom: 10,
    gap: 10,
  },
  courierRowSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Colors.primary,
  },
  courierDetails: {
    flex: 1,
  },
  courierName: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  courierEstimate: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    marginTop: Spacing.xxs,
  },
  courierPrice: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  promoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.ms,
    backgroundColor: Colors.accentLight,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    marginHorizontal: Spacing.screenGutter,
    marginBottom: Spacing.md,
    padding: Spacing.ms,
    borderRadius: BorderRadius.md,
  },
  promoInfo: {
    flex: 1,
  },
  promoCode: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.extraBold,
    color: Colors.accentText,
  },
  promoDesc: {
    fontSize: Typography.sizes.xs,
    color: Colors.accentText,
    marginTop: Spacing.xxs,
  },
  summaryBox: {
    marginHorizontal: 20,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  summaryBoxTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  summaryVal: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
  promoLabel: {
    fontSize: 12,
    color: Colors.success,
    fontWeight: '600',
  },
  promoVal: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.success,
  },
  grandTotalRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
    marginTop: 4,
  },
  grandTotalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  grandTotalVal: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingTop: 80,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 24,
  },
  exploreStoreBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: TouchTarget.comfortable,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  exploreStoreBtnText: {
    color: Colors.onPrimary,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: Spacing.screenGutter,
    paddingTop: Spacing.ms,
    paddingBottom: Platform.OS === 'ios' ? 28 : Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 8,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  bottomTotalLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  bottomTotalVal: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.extraBold,
    color: Colors.primary,
  },
  checkoutBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: TouchTarget.comfortable,
    paddingHorizontal: Spacing.ml,
    paddingVertical: Spacing.ms,
    borderRadius: 14,
  },
  checkoutBtnDisabled: {
    backgroundColor: '#9CA3AF',
  },
  btnPressed: {
    opacity: 0.85,
  },
  checkoutBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
  },
  successIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  successModalDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  receiptBox: {
    width: '100%',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  receiptLbl: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  receiptVal: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
  receiptTotalRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 8,
    marginTop: 4,
    marginBottom: 0,
  },
  receiptTotalLbl: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  receiptTotalVal: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primary,
  },
  finishBtn: {
    backgroundColor: Colors.primary,
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  finishBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
