import { router } from 'expo-router';
import React, { useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Modal,
  View,
  Text,
  Image,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
  Alert,
} from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { BookingCraftItem, Experience } from '../../types';
import { useAppTheme, ThemePalette } from '../../hooks/useAppTheme';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { MidtransPaymentModal } from '../payment/MidtransPaymentModal';
import {
  MidtransLineItem,
  MidtransSnapSession,
  MidtransStatusResult,
  createMidtransTransaction,
  formatMidtransPaymentMethod,
  formatMidtransStatusLabel,
} from '../../services/midtransService';
import {
  triggerLocalNotification,
  scheduleDelayedNotification,
  cancelScheduledNotification,
} from '../../services/pushNotificationService';
import {
  getDestinationCrafts,
  calculateBookingCostBreakdown,
} from '../../utils/destinationCraftCatalog';
import { getRemoteImageSource } from '../../utils/imageSource';
import { triggerHaptic } from '../../utils/haptics';

interface BookingModalProps {
  visible: boolean;
  experience: Experience | null;
  onClose: () => void;
}

const ID_DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const ID_DAYS_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const ID_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function generateUpcomingDates(count = 5): { label: string; day: string; date: string }[] {
  const result: { label: string; day: string; date: string }[] = [];
  const base = new Date();
  for (let i = 1; i <= count; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const dayShort = ID_DAYS[d.getDay()];
    const dayPrefix = i === 1 ? 'Besok' : ID_DAYS_FULL[d.getDay()];
    const dayNum = String(d.getDate());
    const monthShort = ID_MONTHS[d.getMonth()];
    result.push({
      label: `${dayPrefix}, ${dayNum} ${monthShort}`,
      day: dayShort,
      date: dayNum,
    });
  }
  return result;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  visible,
  experience,
  onClose,
}) => {
  const { colors: Colors, darkMode } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, darkMode), [Colors, darkMode]);
  const {
    createBooking,
    products,
    isOnline,
    isStorageLoaded,
    addPaymentOrder,
    updatePaymentOrderStatus,
  } = useApp();
  const { user, isAuthenticated } = useAuth();

  const dates = useMemo(() => generateUpcomingDates(5), []);
  const [selectedDate, setSelectedDate] = useState<string>(() => dates[0]?.label || 'Besok');
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [guestsCount, setGuestsCount] = useState<number>(2);
  const [craftQuantities, setCraftQuantities] = useState<Record<string, number>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [paymentSession, setPaymentSession] = useState<MidtransSnapSession | null>(null);
  const [completedPayment, setCompletedPayment] = useState<MidtransStatusResult | null>(null);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [confirmedBookingId, setConfirmedBookingId] = useState<string>('');
  const [reminderNotifId, setReminderNotifId] = useState<string | null>(null);

  const destinationCrafts = useMemo(
    () => (experience ? getDestinationCrafts(experience, products) : []),
    [experience, products]
  );

  const selectedCrafts: BookingCraftItem[] = useMemo(() => {
    return destinationCrafts
      .filter((craft) => (craftQuantities[craft.id] || 0) > 0)
      .map((craft) => ({
        id: craft.id,
        productId: craft.productId,
        name: craft.name,
        category: craft.category,
        artisanName: craft.artisanName,
        village: craft.village,
        price: craft.price,
        quantity: craftQuantities[craft.id] || 0,
        image: craft.image,
      }));
  }, [destinationCrafts, craftQuantities]);

  const costBreakdown = useMemo(
    () =>
      experience
        ? calculateBookingCostBreakdown(experience, guestsCount, selectedCrafts)
        : null,
    [experience, guestsCount, selectedCrafts]
  );

  if (!experience || !costBreakdown) return null;

  const updateCraftQuantity = (craftId: string, delta: number) => {
    setCraftQuantities((prev) => {
      const next = Math.max(0, Math.min(10, (prev[craftId] || 0) + delta));
      return { ...prev, [craftId]: next };
    });
  };

  const totalSelectedCraftQty = selectedCrafts.reduce((sum, item) => sum + item.quantity, 0);

  const currentSlot = selectedSlot || experience.availableSlots[0];
  const totalPrice = costBreakdown.grandTotalEstimate;
  const onlinePayableAmount =
    costBreakdown.experienceSubtotal + costBreakdown.craftsSubtotal;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const handleConfirm = async () => {
    if (!isOnline) {
      Alert.alert(
        'Perangkat Offline',
        'Koneksi internet diperlukan untuk memproses pembayaran booking Midtrans. Silakan hubungkan kembali internet Anda.'
      );
      return;
    }

    if (isSaving) return;
    setIsSaving(true);
    setSaveError('');
    try {
      const items: MidtransLineItem[] = [
        {
          id: experience.id,
          name: experience.title,
          price: Math.round(experience.price),
          quantity: guestsCount,
          category: experience.category,
        },
        ...selectedCrafts.map((craft) => ({
          id: craft.id,
          name: craft.name,
          price: Math.round(craft.price),
          quantity: craft.quantity,
          category: craft.category,
        })),
      ];

      const session = await createMidtransTransaction({
        paymentType: 'booking',
        grossAmount: onlinePayableAmount,
        items,
        customer: {
          name: user?.name || 'Penjelajah LokalTrip',
          email: user?.email || 'guest@lokaltrip.id',
          phone: user?.phone || '081234567890',
        },
        metadata: {
          experienceId: experience.id,
          experienceTitle: experience.title,
          date: selectedDate,
          timeSlot: currentSlot,
          guestsCount,
        },
      });

      // Simpan langsung ke daftar "Belum Dibayar" agar user bisa melanjutkan bayar dari Profil -> Pembayaran
      addPaymentOrder({
        orderId: session.orderId,
        paymentType: 'booking',
        title: experience.title,
        subtitle: `${selectedDate} • ${currentSlot} • ${guestsCount} Peserta`,
        grossAmount: session.grossAmount,
        status: 'pending',
        token: session.token,
        redirectUrl: session.redirectUrl,
        environment: session.environment,
        paymentMethod: null,
        itemsSummary: [
          {
            name: experience.title,
            quantity: guestsCount,
            price: experience.price,
          },
          ...selectedCrafts.map((c) => ({
            name: c.name,
            quantity: c.quantity,
            price: c.price,
          })),
        ],
        createdAt: new Date().toISOString(),
      });

      setPaymentSession(session);
    } catch (error) {
      triggerHaptic('warning');
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Gagal memulai sesi pembayaran Midtrans.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handlePaymentComplete = async (result: MidtransStatusResult) => {
    setPaymentSession(null);
    setIsSaving(true);
    setSaveError('');
    try {
      const booking = await createBooking(
        experience,
        selectedDate,
        currentSlot,
        guestsCount,
        {
          selectedCrafts,
          costBreakdown,
          status: result.status === 'paid' ? 'Dikonfirmasi' : 'Menunggu',
          paymentOrderId: result.orderId,
        }
      );
      updatePaymentOrderStatus(result.orderId, {
        status: result.status,
        paymentMethod: result.paymentMethod,
        paidAt: result.paidAt,
        referenceId: booking.id,
      });
      setCompletedPayment(result);
      setConfirmedBookingId(booking.id);
      setIsSuccess(true);

      const craftSummaryText =
        totalSelectedCraftQty > 0
          ? ` + ${totalSelectedCraftQty} kerajinan lokal`
          : '';
      const methodLabel = formatMidtransPaymentMethod(result.paymentMethod);

      // 1. Notifikasi lokal instan saat transaksi booking berhasil dibayar
      triggerLocalNotification(
        result.status === 'paid'
          ? 'E-Tiket Booking Diterbitkan! 🎟️'
          : 'Booking Dibuat (Menunggu Pembayaran) 🎟️',
        `${experience.title} (${selectedDate} • ${currentSlot})${craftSummaryText}. Midtrans ${methodLabel}: ${formatPrice(onlinePayableAmount)}.`,
        {
          screen: `/(tabs)/profile?ticketId=${booking.id}`,
          type: 'experience',
          experienceId: experience.id,
          bookingId: booking.id,
        }
      ).catch((err) => console.warn('[BookingModal] Gagal memicu notifikasi:', err));

      // 2. Jadwalkan pengingat lokal otomatis (terjadwal) yang dapat dibatalkan per ID
      scheduleDelayedNotification({
        title: `Pengingat Wisata: ${experience.title} ⏰`,
        body: `Jangan lupa sesi Anda (${selectedDate} • ${currentSlot}) bersama ${experience.guide.name}. Ketuk untuk membuka E-Tiket!`,
        seconds: 15,
        repeats: false,
        bookingId: booking.id,
        triggerKind: 'booking_reminder',
        data: {
          screen: `/(tabs)/profile?ticketId=${booking.id}`,
          type: 'experience',
          experienceId: experience.id,
          bookingId: booking.id,
        },
      })
        .then((scheduled) => setReminderNotifId(scheduled.id))
        .catch((err) => console.warn('[BookingModal] Gagal menjadwalkan pengingat:', err));
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Booking gagal disimpan.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    if (isSaving) return;
    setSaveError('');
    setPaymentSession(null);
    setCompletedPayment(null);
    setIsSuccess(false);
    setReminderNotifId(null);
    setCraftQuantities({});
    onClose();
  };

  const handleCancelBookingReminder = async () => {
    if (!reminderNotifId) return;
    try {
      await cancelScheduledNotification(reminderNotifId);
      setReminderNotifId(null);
      Alert.alert('Pengingat Dibatalkan', 'Notifikasi pengingat terjadwal untuk booking ini telah dibatalkan.');
    } catch {
      Alert.alert('Gagal', 'Tidak dapat membatalkan pengingat.');
    }
  };

  const handleFinish = () => {
    const isPending = completedPayment?.status === 'pending';
    const bookingId = confirmedBookingId;
    handleClose();
    if (isPending) {
      router.navigate({ pathname: '/(tabs)/profile', params: { tab: 'payments' } });
    } else {
      router.navigate({ pathname: '/(tabs)/profile', params: { ticketId: bookingId } });
    }
  };

  return (
    <>
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible && !paymentSession}
      onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheetContainer}>
          <View style={styles.dragIndicator} />

          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerTextCol}>
              <Text style={styles.sheetTitle}>Booking Pengalaman</Text>
              <Text style={styles.sheetSubtitle} numberOfLines={1}>
                {experience.title}
              </Text>
            </View>
            <Pressable onPress={handleClose} style={styles.closeBtn} hitSlop={8}>
              <Feather name="x" size={20} color={Colors.textSecondary} />
            </Pressable>
          </View>

          {isSuccess ? (
            /* Success State */
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.successContainer}>
              <View style={styles.successIconCircle}>
                <Ionicons name="checkmark-circle" size={56} color={Colors.success} />
              </View>
              <Text style={styles.successTitle}>Booking Berhasil Dikonfirmasi!</Text>
              <Text style={styles.successDesc}>
                E-tiket, daftar kerajinan pilihan, dan estimasi biaya tersimpan di perangkat ini.
              </Text>

              <View style={styles.receiptCard}>
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLabel}>Kode Booking</Text>
                  <Text style={styles.receiptVal}>{confirmedBookingId}</Text>
                </View>
                {completedPayment?.orderId && (
                  <View style={styles.receiptRow}>
                    <Text style={styles.receiptLabel}>Order ID Midtrans</Text>
                    <Text style={styles.receiptVal}>{completedPayment.orderId}</Text>
                  </View>
                )}
                {completedPayment && (
                  <>
                    <View style={styles.receiptRow}>
                      <Text style={styles.receiptLabel}>Status Midtrans</Text>
                      <Text style={styles.receiptVal}>
                        {formatMidtransStatusLabel(completedPayment.status)}
                      </Text>
                    </View>
                    <View style={styles.receiptRow}>
                      <Text style={styles.receiptLabel}>Metode Bayar</Text>
                      <Text style={styles.receiptVal}>
                        {formatMidtransPaymentMethod(completedPayment.paymentMethod)}
                      </Text>
                    </View>
                  </>
                )}
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLabel}>Jadwal</Text>
                  <Text style={styles.receiptVal}>{selectedDate} • {currentSlot}</Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLabel}>Dibayar Online (Midtrans)</Text>
                  <Text style={[styles.receiptVal, { color: Colors.secondary }]}>
                    {formatPrice(onlinePayableAmount)}
                  </Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLabel}>Biaya Wisata ({guestsCount} org)</Text>
                  <Text style={styles.receiptVal}>
                    {formatPrice(costBreakdown.experienceSubtotal)}
                  </Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLabel}>Estimasi Transport & Retribusi</Text>
                  <Text style={styles.receiptVal}>
                    {formatPrice(
                      costBreakdown.transportEstimate + costBreakdown.additionalEstimate
                    )}
                  </Text>
                </View>
                {selectedCrafts.length > 0 && (
                  <>
                    <View style={styles.receiptDivider} />
                    <Text style={styles.receiptSectionHeading}>Kerajinan yang Akan Dibeli:</Text>
                    {selectedCrafts.map((craft) => (
                      <View key={craft.id} style={styles.receiptRow}>
                        <Text style={[styles.receiptLabel, { flex: 1, paddingRight: 8 }]} numberOfLines={1}>
                          {craft.quantity}× {craft.name}
                        </Text>
                        <Text style={styles.receiptVal}>
                          {formatPrice(craft.price * craft.quantity)}
                        </Text>
                      </View>
                    ))}
                  </>
                )}
                <View style={[styles.receiptRow, styles.receiptRowTotal]}>
                  <Text style={styles.receiptTotalLabel}>Total Estimasi</Text>
                  <Text style={styles.receiptTotalVal}>{formatPrice(totalPrice)}</Text>
                </View>
              </View>

              {reminderNotifId && (
                <Pressable
                  onPress={handleCancelBookingReminder}
                  style={[
                    styles.confirmBtn,
                    {
                      backgroundColor: Colors.surfaceSubtle,
                      borderWidth: 1,
                      borderColor: Colors.border,
                      marginBottom: 8,
                    },
                  ]}>
                  <Text style={[styles.confirmBtnText, { color: Colors.danger }]}>
                    Batalkan Pengingat Jadwal (15d)
                  </Text>
                </Pressable>
              )}

              <Pressable onPress={handleFinish} style={styles.confirmBtn}>
                <Text style={styles.confirmBtnText}>
                  {completedPayment?.status === 'pending'
                    ? 'Lanjutkan Bayar di Menu Pembayaran'
                    : 'Lihat E-Tiket di Profil'}
                </Text>
              </Pressable>
            </ScrollView>
          ) : (
            /* Form State */
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              {/* Guide Info Pill */}
              <View style={styles.guideSnippet}>
                <MaterialCommunityIcons name="shield-check" size={18} color={Colors.secondary} />
                <Text style={styles.guideSnippetText}>
                  Didampingi langsung oleh{' '}
                  <Text style={{ fontWeight: '700', color: Colors.text }}>
                    {experience.guide.name}
                  </Text>{' '}
                  ({experience.guide.badge})
                </Text>
              </View>

              {/* 1. Pilih Tanggal */}
              <Text style={styles.sectionLabel}>1. Pilih Tanggal Wisata</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.datesRow}>
                {dates.map((d) => {
                  const isSelected = selectedDate === d.label;
                  return (
                    <Pressable
                      key={d.label}
                      onPress={() => setSelectedDate(d.label)}
                      style={[
                        styles.dateCard,
                        isSelected && styles.dateCardSelected,
                      ]}>
                      <Text
                        style={[
                          styles.dateDay,
                          isSelected && styles.dateTextSelected,
                        ]}>
                        {d.day}
                      </Text>
                      <Text
                        style={[
                          styles.dateNum,
                          isSelected && styles.dateTextSelected,
                        ]}>
                        {d.date}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* 2. Pilih Jam / Sesi */}
              <Text style={styles.sectionLabel}>2. Pilih Slot Waktu</Text>
              <View style={styles.slotsRow}>
                {experience.availableSlots.map((slot) => {
                  const isSelected = currentSlot === slot;
                  return (
                    <Pressable
                      key={slot}
                      onPress={() => setSelectedSlot(slot)}
                      style={[
                        styles.slotPill,
                        isSelected && styles.slotPillSelected,
                      ]}>
                      <Feather
                        name="clock"
                        size={14}
                        color={isSelected ? '#FFF' : Colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.slotText,
                          isSelected && styles.slotTextSelected,
                        ]}>
                        {slot}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* 3. Jumlah Peserta */}
              <Text style={styles.sectionLabel}>3. Jumlah Peserta</Text>
              <View style={styles.guestCounterCard}>
                <View>
                  <Text style={styles.guestTitle}>Peserta Lokal / Wisatawan</Text>
                  <Text style={styles.guestSub}>
                    Maksimal {experience.maxParticipants} orang per sesi
                  </Text>
                </View>
                <View style={styles.stepperRow}>
                  <Pressable
                    disabled={guestsCount <= 1}
                    onPress={() => setGuestsCount((prev) => Math.max(1, prev - 1))}
                    style={[
                      styles.stepBtn,
                      guestsCount <= 1 && styles.stepBtnDisabled,
                    ]}>
                    <Feather
                      name="minus"
                      size={16}
                      color={guestsCount <= 1 ? Colors.textMuted : Colors.text}
                    />
                  </Pressable>

                  <Text style={styles.stepNum}>{guestsCount}</Text>

                  <Pressable
                    disabled={guestsCount >= experience.maxParticipants}
                    onPress={() =>
                      setGuestsCount((prev) =>
                        Math.min(experience.maxParticipants, prev + 1)
                      )
                    }
                    style={[
                      styles.stepBtn,
                      guestsCount >= experience.maxParticipants &&
                        styles.stepBtnDisabled,
                    ]}>
                    <Feather
                      name="plus"
                      size={16}
                      color={
                        guestsCount >= experience.maxParticipants
                          ? Colors.textMuted
                          : Colors.text
                      }
                    />
                  </Pressable>
                </View>
              </View>

              {/* 4. Kerajinan Khas di Wisata Ini (Opsional) */}
              <View style={styles.craftHeaderRow}>
                <Text style={styles.sectionLabel}>
                  4. Kerajinan Khas di Wisata Ini (Opsional)
                </Text>
                {totalSelectedCraftQty > 0 && (
                  <View style={styles.craftSelectedBadge}>
                    <Text style={styles.craftSelectedBadgeText}>
                      {totalSelectedCraftQty} dipilih
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.craftHelperText}>
                Pilih kerajinan lokal sekitar {experience.city} yang ingin Anda beli di lokasi agar masuk ke estimasi biaya perjalanan.
              </Text>

              <View style={styles.craftListWrap}>
                {destinationCrafts.map((craft) => {
                  const qty = craftQuantities[craft.id] || 0;
                  return (
                    <View
                      key={craft.id}
                      style={[
                        styles.craftItemCard,
                        qty > 0 && styles.craftItemCardActive,
                      ]}>
                      <Image source={getRemoteImageSource(craft.image)} style={styles.craftThumb} />
                      <View style={styles.craftItemBody}>
                        <Text style={styles.craftItemCat}>{craft.category}</Text>
                        <Text style={styles.craftItemName} numberOfLines={2}>
                          {craft.name}
                        </Text>
                        <Text style={styles.craftItemArtisan} numberOfLines={1}>
                          {craft.artisanName} • {craft.village}
                        </Text>
                        <View style={styles.craftItemBottomRow}>
                          <Text style={styles.craftItemPrice}>
                            {formatPrice(craft.price)}
                          </Text>
                          <View style={styles.craftStepper}>
                            <Pressable
                              disabled={qty <= 0}
                              onPress={() => updateCraftQuantity(craft.id, -1)}
                              style={[
                                styles.craftStepBtn,
                                qty <= 0 && styles.stepBtnDisabled,
                              ]}>
                              <Feather
                                name="minus"
                                size={13}
                                color={qty <= 0 ? Colors.textMuted : Colors.text}
                              />
                            </Pressable>
                            <Text style={styles.craftStepQty}>{qty}</Text>
                            <Pressable
                              onPress={() => updateCraftQuantity(craft.id, 1)}
                              style={[
                                styles.craftStepBtn,
                                { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
                              ]}>
                              <Feather name="plus" size={13} color={Colors.primary} />
                            </Pressable>
                          </View>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* 5. Rincian Estimasi Biaya ke Wisata + Kerajinan */}
              <View style={styles.costEstimateCard}>
                <View style={styles.costEstimateHeader}>
                  <Ionicons name="calculator-outline" size={16} color={Colors.primary} />
                  <Text style={styles.costEstimateTitle}>
                    Estimasi Biaya ke Wisata & Kerajinan
                  </Text>
                </View>

                <View style={styles.costRow}>
                  <Text style={styles.costLabel}>
                    Paket Wisata ({guestsCount} × {formatPrice(experience.price)})
                  </Text>
                  <Text style={styles.costVal}>
                    {formatPrice(costBreakdown.experienceSubtotal)}
                  </Text>
                </View>

                <View style={styles.costRow}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.costLabel}>Estimasi Transportasi ke Lokasi</Text>
                    <Text style={styles.costSubLabel}>{costBreakdown.transportLabel}</Text>
                  </View>
                  <Text style={styles.costVal}>
                    {formatPrice(costBreakdown.transportEstimate)}
                  </Text>
                </View>

                <View style={styles.costRow}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.costLabel}>
                      Estimasi Retribusi & Konsumsi ({guestsCount} org)
                    </Text>
                    <Text style={styles.costSubLabel}>{costBreakdown.additionalLabel}</Text>
                  </View>
                  <Text style={styles.costVal}>
                    {formatPrice(costBreakdown.additionalEstimate)}
                  </Text>
                </View>

                <View style={styles.costSubTotalRow}>
                  <Text style={styles.costSubTotalLabel}>Subtotal Estimasi ke Wisata</Text>
                  <Text style={styles.costSubTotalVal}>
                    {formatPrice(costBreakdown.tripEstimatedCost)}
                  </Text>
                </View>

                <View style={styles.costRow}>
                  <Text style={styles.costLabel}>
                    Kerajinan yang Akan Dibeli ({totalSelectedCraftQty} item)
                  </Text>
                  <Text style={[styles.costVal, { color: Colors.secondary }]}>
                    {formatPrice(costBreakdown.craftsSubtotal)}
                  </Text>
                </View>

                {selectedCrafts.map((craft) => (
                  <View key={craft.id} style={styles.costCraftDetailRow}>
                    <Text style={styles.costCraftDetailText} numberOfLines={1}>
                      • {craft.quantity}× {craft.name}
                    </Text>
                    <Text style={styles.costCraftDetailPrice}>
                      {formatPrice(craft.price * craft.quantity)}
                    </Text>
                  </View>
                ))}
              </View>

              {/* What's included preview */}
              <View style={styles.inclusionBox}>
                <Text style={styles.inclusionTitle}>Sudah Termasuk dalam Paket:</Text>
                {experience.included.slice(0, 3).map((item, idx) => (
                  <View key={idx} style={styles.inclusionItem}>
                    <Ionicons name="checkmark-circle" size={14} color={Colors.secondary} />
                    <Text style={styles.inclusionText}>{item}</Text>
                  </View>
                ))}
              </View>

              {/* Traveler Account Card */}
              <View style={styles.travelerInfoCard}>
                <Ionicons name="person-circle-outline" size={24} color={Colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.travelerNameText}>
                    {isAuthenticated && user ? user.name : 'Tamu LokalTrip'}
                  </Text>
                  <Text style={styles.travelerEmailText}>
                    {isAuthenticated && user ? user.email : 'Belum masuk akun (Mode Tamu)'}
                  </Text>
                </View>
                {isAuthenticated && (
                  <View style={styles.authVerifiedPill}>
                    <Text style={styles.authVerifiedText}>Akun Aktif</Text>
                  </View>
                )}
              </View>
              {/* Footer Summary & Action */}
              {saveError ? (
                <Text
                  accessibilityRole="alert"
                  style={{ color: Colors.danger, fontSize: 12, marginBottom: 8 }}>
                  {saveError}
                </Text>
              ) : null}
              <View style={styles.footerSummary}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={styles.summaryLabel}>Bayar Online via Midtrans</Text>
                  <Text style={styles.summaryVal}>{formatPrice(onlinePayableAmount)}</Text>
                  <Text style={styles.summaryBreakdown} numberOfLines={2}>
                    Paket + Kerajinan • Total estimasi dgn transport: {formatPrice(totalPrice)}
                  </Text>
                </View>

                <Pressable
                  disabled={isSaving || !isStorageLoaded}
                  onPress={() => {
                    void handleConfirm();
                  }}
                  style={({ pressed }) => [
                    styles.confirmBtn,
                    (!isOnline || isSaving) && styles.confirmBtnDisabled,
                    pressed && styles.btnPressed,
                  ]}>
                  {isSaving ? (
                    <ActivityIndicator size="small" color={Colors.onPrimary} />
                  ) : (
                    <Ionicons
                      name={isOnline ? 'card-outline' : 'cloud-offline-outline'}
                      size={16}
                      color={Colors.onPrimary}
                    />
                  )}
                  <Text style={styles.confirmBtnText}>
                    {isSaving
                      ? 'Menyiapkan...'
                      : isOnline
                        ? 'Bayar Midtrans'
                        : 'Offline - Butuh Koneksi Internet'}
                  </Text>
                  {isOnline && !isSaving && (
                    <Feather name="arrow-right" size={16} color={Colors.onPrimary} />
                  )}
                </Pressable>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>

      {/* Midtrans Snap Payment Modal (sibling modal to prevent iOS nested-Modal issues) */}
      <MidtransPaymentModal
        visible={!!paymentSession}
        session={paymentSession}
        title="Pembayaran Booking Wisata"
        onPaymentComplete={(result) => {
          void handlePaymentComplete(result);
        }}
        onClose={() => setPaymentSession(null)}
      />
    </>
  );
};

const createStyles = (Colors: ThemePalette, darkMode: boolean) => StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 32 : 20,
  },
  dragIndicator: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerTextCol: {
    flex: 1,
    marginRight: 10,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  sheetSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 20,
  },
  guideSnippet: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.secondaryLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 16,
    gap: 8,
  },
  guideSnippetText: {
    fontSize: 12,
    color: Colors.secondary,
    flex: 1,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
    marginTop: 6,
  },
  datesRow: {
    gap: 10,
    paddingBottom: 14,
  },
  dateCard: {
    width: 64,
    height: 68,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  dateDay: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  dateNum: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 2,
  },
  dateTextSelected: {
    color: '#FFF',
  },
  slotsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  slotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  slotPillSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  slotText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  slotTextSelected: {
    color: '#FFF',
  },
  guestCounterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    padding: 14,
    borderRadius: 14,
    marginBottom: 16,
  },
  guestTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  guestSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    opacity: 0.4,
  },
  stepNum: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    minWidth: 20,
    textAlign: 'center',
  },
  inclusionBox: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inclusionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
  },
  inclusionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  inclusionText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  travelerInfoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  travelerNameText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  travelerEmailText: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  authVerifiedPill: {
    backgroundColor: Colors.secondaryLight,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  authVerifiedText: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.secondary,
  },
  footerSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  summaryLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  summaryVal: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
  },
  summaryBreakdown: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  confirmBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
  },
  confirmBtnDisabled: {
    backgroundColor: '#9CA3AF',
  },
  btnPressed: {
    opacity: 0.85,
  },
  confirmBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },

  // Success State
  successContainer: {
    padding: 24,
    alignItems: 'center',
  },
  successIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  successDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },
  receiptCard: {
    width: '100%',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 14,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  receiptLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  receiptVal: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
  receiptRowTotal: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 8,
    marginTop: 4,
    marginBottom: 0,
  },
  receiptTotalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  receiptTotalVal: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },
  receiptDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 8,
  },
  receiptSectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
  },
  // Kerajinan & Estimasi Biaya
  craftHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  craftSelectedBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  craftSelectedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  craftHelperText: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginBottom: 10,
    marginTop: -4,
  },
  craftListWrap: {
    gap: 10,
    marginBottom: 16,
  },
  craftItemCard: {
    flexDirection: 'row',
    gap: 10,
    padding: 10,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  craftItemCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  craftThumb: {
    width: 64,
    height: 76,
    borderRadius: 10,
    backgroundColor: Colors.surfaceSubtle,
  },
  craftItemBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  craftItemCat: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  craftItemName: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    lineHeight: 16,
  },
  craftItemArtisan: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
  craftItemBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  craftItemPrice: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
  },
  craftStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  craftStepBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  craftStepQty: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    minWidth: 16,
    textAlign: 'center',
  },
  costEstimateCard: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
    marginBottom: 14,
  },
  costEstimateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  costEstimateTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  costRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  costLabel: {
    fontSize: 12,
    color: Colors.text,
    fontWeight: '500',
  },
  costSubLabel: {
    fontSize: 10,
    color: Colors.textSecondary,
    lineHeight: 14,
    marginTop: 1,
  },
  costVal: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  costSubTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  costSubTotalLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  costSubTotalVal: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
  },
  costCraftDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingLeft: 8,
    gap: 8,
  },
  costCraftDetailText: {
    fontSize: 11,
    color: Colors.textSecondary,
    flex: 1,
  },
  costCraftDetailPrice: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});

export default BookingModal;
