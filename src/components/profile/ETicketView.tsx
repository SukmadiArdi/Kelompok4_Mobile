import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Share,
  Platform,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { Booking } from '@/src/types';
import { Colors } from '@/src/constants/Theme';
import { BrandLogo } from '@/src/components/common/BrandLogo';
import { getRemoteImageSource } from '@/src/utils/imageSource';

type ThemeColors = typeof Colors;
type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

export interface BookingStatusMeta {
  label: string;
  textColor: string;
  bgColor: string;
  icon: IoniconName;
  paymentLabel: string;
}

export function getBookingStatusMeta(
  status: Booking['status'],
  themeColors: ThemeColors
): BookingStatusMeta {
  switch (status) {
    case 'Selesai':
      return {
        label: 'Selesai',
        textColor: themeColors.ocean,
        bgColor: themeColors.oceanLight,
        icon: 'ribbon',
        paymentLabel: 'Lunas',
      };
    case 'Menunggu':
      return {
        label: 'Menunggu',
        textColor: themeColors.warning,
        bgColor: themeColors.warningLight,
        icon: 'time',
        paymentLabel: 'Menunggu',
      };
    case 'Dikonfirmasi':
    default:
      return {
        label: 'Dikonfirmasi',
        textColor: themeColors.success,
        bgColor: themeColors.successLight,
        icon: 'checkmark-circle',
        paymentLabel: 'Lunas',
      };
  }
}

interface ETicketViewProps {
  ticket: Booking;
  themeColors: ThemeColors;
  darkMode: boolean;
  onBack: () => void;
}

function buildBarcodePattern(code: string): number[] {
  const source = code.toUpperCase() || 'LOKALTRIP';
  const widths: number[] = [];
  for (let i = 0; i < 34; i++) {
    const charCode = source.codePointAt(i % source.length) ?? 0;
    const value = (charCode + i * 7) % 4;
    if (value === 0) widths.push(1.5);
    else if (value === 1) widths.push(2.5);
    else if (value === 2) widths.push(4);
    else widths.push(2);
  }
  return widths;
}

function formatIDR(price: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(price);
}

export const ETicketView: React.FC<ETicketViewProps> = ({
  ticket,
  themeColors,
  darkMode,
  onBack,
}) => {
  const statusMeta = getBookingStatusMeta(ticket.status, themeColors);
  const barcodeBars = useMemo(() => buildBarcodePattern(ticket.id), [ticket.id]);
  const safeGuests = Math.max(1, ticket.guestsCount || 1);
  const breakdown = ticket.costBreakdown;
  const selectedCrafts = ticket.selectedCrafts || [];
  const baseExperienceSubtotal = breakdown?.experienceSubtotal ?? ticket.totalPrice;
  const unitPrice = Math.round(baseExperienceSubtotal / safeGuests);
  const bookingCode = ticket.id.toUpperCase();

  const handleShare = async () => {
    try {
      const craftLines =
        selectedCrafts.length > 0
          ? [
              `Kerajinan Pilihan:`,
              ...selectedCrafts.map(
                (c) => `  - ${c.quantity}x ${c.name} (${formatIDR(c.price * c.quantity)})`
              ),
            ]
          : [];
      await Share.share({
        title: `E-Tiket LokalTrip - ${ticket.experienceTitle}`,
        message: [
          `E-Tiket LokalTrip`,
          `Pengalaman: ${ticket.experienceTitle}`,
          `Kode Booking: ${bookingCode}`,
          `Status: ${statusMeta.label}`,
          `Lokasi: ${ticket.location}`,
          `Jadwal: ${ticket.date} • ${ticket.timeSlot}`,
          `Peserta: ${ticket.guestsCount} orang`,
          `Pemandu: ${ticket.guideName}`,
          ...craftLines,
          `Total Estimasi: ${formatIDR(ticket.totalPrice)}`,
        ].join('\n'),
      });
    } catch {
      // Abaikan jika pengguna membatalkan dialog bagikan
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: themeColors.background,
            borderBottomColor: themeColors.borderLight,
          },
        ]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Kembali ke riwayat booking"
          onPress={onBack}
          style={[
            styles.navIconBtn,
            {
              backgroundColor: themeColors.surface,
              borderColor: themeColors.border,
            },
          ]}
          activeOpacity={0.75}
          hitSlop={8}>
          <Ionicons name="arrow-back" size={20} color={themeColors.text} />
        </TouchableOpacity>

        <View style={styles.topBarCenter}>
          <Text style={[styles.topBarTitle, { color: themeColors.text }]}>
            E-Tiket LokalTrip
          </Text>
          <Text style={[styles.topBarSubtitle, { color: themeColors.textSecondary }]}>
            Digital Boarding Pass
          </Text>
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Bagikan e-tiket"
          onPress={handleShare}
          style={[
            styles.navIconBtn,
            {
              backgroundColor: themeColors.surface,
              borderColor: themeColors.border,
            },
          ]}
          activeOpacity={0.75}
          hitSlop={8}>
          <Ionicons name="share-outline" size={19} color={themeColors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Main Boarding Pass Card */}
        <View
          style={[
            styles.ticketCard,
            {
              backgroundColor: themeColors.surface,
              borderColor: themeColors.border,
              shadowOpacity: darkMode ? 0.35 : 0.08,
            },
          ]}>
          {/* Hero Banner */}
          <View style={[styles.heroBanner, { backgroundColor: themeColors.surfaceSubtle }]}>
            {ticket.experienceImage ? (
              <Image
                source={getRemoteImageSource(ticket.experienceImage)}
                style={styles.heroImage}
                resizeMode="cover"
              />
            ) : null}
            <View style={styles.heroOverlayTop} />
            <View style={styles.heroOverlayBottom} />

            {/* Top Badges */}
            <View style={styles.heroTopRow}>
              <View style={styles.brandChip}>
                <BrandLogo size={18} borderRadius={5} />
                <Text style={styles.brandChipText}>LokalTrip E-Pass</Text>
              </View>

              <View style={[styles.statusPill, { backgroundColor: statusMeta.bgColor }]}>
                <Ionicons name={statusMeta.icon} size={13} color={statusMeta.textColor} />
                <Text style={[styles.statusPillText, { color: statusMeta.textColor }]}>
                  {statusMeta.label}
                </Text>
              </View>
            </View>

            {/* Bottom Title & Location */}
            <View style={styles.heroBottomInfo}>
              <Text style={styles.heroTitle} numberOfLines={2}>
                {ticket.experienceTitle}
              </Text>
              <View style={styles.heroLocationRow}>
                <Ionicons name="location-sharp" size={14} color="#FDBA74" />
                <Text style={styles.heroLocationText} numberOfLines={1}>
                  {ticket.location}
                </Text>
              </View>
            </View>
          </View>

          {/* Details Grid */}
          <View style={styles.detailsSection}>
            <View style={styles.infoGrid}>
              <View
                style={[
                  styles.infoCell,
                  {
                    backgroundColor: themeColors.surfaceSubtle,
                    borderColor: themeColors.borderLight,
                  },
                ]}>
                <View style={styles.infoLabelRow}>
                  <Ionicons name="calendar-outline" size={13} color={themeColors.primary} />
                  <Text style={[styles.infoLabel, { color: themeColors.textSecondary }]}>
                    TANGGAL
                  </Text>
                </View>
                <Text style={[styles.infoValue, { color: themeColors.text }]} numberOfLines={1}>
                  {ticket.date}
                </Text>
              </View>

              <View
                style={[
                  styles.infoCell,
                  {
                    backgroundColor: themeColors.surfaceSubtle,
                    borderColor: themeColors.borderLight,
                  },
                ]}>
                <View style={styles.infoLabelRow}>
                  <Ionicons name="time-outline" size={13} color={themeColors.primary} />
                  <Text style={[styles.infoLabel, { color: themeColors.textSecondary }]}>
                    SLOT WAKTU
                  </Text>
                </View>
                <Text style={[styles.infoValue, { color: themeColors.text }]} numberOfLines={1}>
                  {ticket.timeSlot}
                </Text>
              </View>

              <View
                style={[
                  styles.infoCell,
                  {
                    backgroundColor: themeColors.surfaceSubtle,
                    borderColor: themeColors.borderLight,
                  },
                ]}>
                <View style={styles.infoLabelRow}>
                  <Ionicons name="people-outline" size={13} color={themeColors.primary} />
                  <Text style={[styles.infoLabel, { color: themeColors.textSecondary }]}>
                    PESERTA
                  </Text>
                </View>
                <Text style={[styles.infoValue, { color: themeColors.text }]} numberOfLines={1}>
                  {ticket.guestsCount} Orang
                </Text>
              </View>

              <View
                style={[
                  styles.infoCell,
                  {
                    backgroundColor: themeColors.surfaceSubtle,
                    borderColor: themeColors.borderLight,
                  },
                ]}>
                <View style={styles.infoLabelRow}>
                  <Ionicons name="person-outline" size={13} color={themeColors.primary} />
                  <Text style={[styles.infoLabel, { color: themeColors.textSecondary }]}>
                    PEMANDU
                  </Text>
                </View>
                <Text style={[styles.infoValue, { color: themeColors.text }]} numberOfLines={1}>
                  {ticket.guideName}
                </Text>
              </View>
            </View>
          </View>

          {/* Perforated Ticket Divider */}
          <View style={styles.perforationRow}>
            <View
              style={[
                styles.notchLeft,
                {
                  backgroundColor: themeColors.background,
                  borderColor: themeColors.border,
                },
              ]}
            />
            <View
              style={[
                styles.dashedLine,
                { borderColor: themeColors.border },
              ]}
            />
            <View
              style={[
                styles.notchRight,
                {
                  backgroundColor: themeColors.background,
                  borderColor: themeColors.border,
                },
              ]}
            />
          </View>

          {/* Check-in Code & Barcode Stub */}
          <View style={styles.stubSection}>
            <Text style={[styles.stubEyebrow, { color: themeColors.textSecondary }]}>
              KODE BOOKING CHECK-IN
            </Text>

            <View
              style={[
                styles.barcodeWrapper,
                {
                  backgroundColor: darkMode ? '#FFFFFF' : themeColors.surfaceSubtle,
                  borderColor: themeColors.border,
                },
              ]}>
              <View style={styles.barcodeBars}>
                {barcodeBars.map((barWidth, idx) => (
                  <View
                    key={`${idx}-${barWidth}`}
                    style={{
                      width: barWidth,
                      height: idx % 7 === 0 ? 54 : 46,
                      backgroundColor: '#0F172A',
                      borderRadius: 0.75,
                    }}
                  />
                ))}
              </View>
            </View>

            <View
              style={[
                styles.codeBadge,
                {
                  backgroundColor: themeColors.primaryLight,
                  borderColor: darkMode ? themeColors.primaryDark : '#FFD5CB',
                },
              ]}>
              <Ionicons name="ticket" size={15} color={themeColors.primary} />
              <Text
                selectable
                style={[styles.codeValue, { color: themeColors.primary }]}>
                {bookingCode}
              </Text>
            </View>

            <Text style={[styles.createdAtText, { color: themeColors.textMuted }]}>
              Dipesan pada {ticket.createdAt}
            </Text>

            <Text style={[styles.checkInHint, { color: themeColors.textSecondary }]}>
              Tunjukkan e-tiket dan kode booking ini kepada pemandu lokal saat titik temu.
            </Text>
          </View>
        </View>

        {/* Selected Local Crafts Card */}
        {selectedCrafts.length > 0 && (
          <View
            style={[
              styles.summaryCard,
              {
                backgroundColor: themeColors.surface,
                borderColor: themeColors.border,
              },
            ]}>
            <View style={styles.summaryHeader}>
              <Text style={[styles.summaryTitle, { color: themeColors.text }]}>
                Kerajinan Khas yang Akan Dibeli
              </Text>
              <View style={[styles.paymentChip, { backgroundColor: themeColors.primaryLight }]}>
                <Text style={[styles.paymentChipText, { color: themeColors.primary }]}>
                  {selectedCrafts.reduce((s, c) => s + c.quantity, 0)} Item
                </Text>
              </View>
            </View>

            {selectedCrafts.map((craft) => (
              <View
                key={craft.id}
                style={[
                  styles.craftTicketRow,
                  {
                    backgroundColor: themeColors.surfaceSubtle,
                    borderColor: themeColors.borderLight,
                  },
                ]}>
                <Image source={getRemoteImageSource(craft.image)} style={styles.craftTicketImg} />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.craftTicketName, { color: themeColors.text }]}
                    numberOfLines={2}>
                    {craft.name}
                  </Text>
                  <Text
                    style={[styles.craftTicketSub, { color: themeColors.textSecondary }]}
                    numberOfLines={1}>
                    {craft.artisanName} • {craft.village}
                  </Text>
                  <Text style={[styles.craftTicketPrice, { color: themeColors.primary }]}>
                    {craft.quantity} × {formatIDR(craft.price)} = {formatIDR(craft.price * craft.quantity)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Payment & Cost Estimation Summary Card */}
        <View
          style={[
            styles.summaryCard,
            {
              backgroundColor: themeColors.surface,
              borderColor: themeColors.border,
            },
          ]}>
          <View style={styles.summaryHeader}>
            <Text style={[styles.summaryTitle, { color: themeColors.text }]}>
              Rincian Estimasi Biaya
            </Text>
            <View style={[styles.paymentChip, { backgroundColor: statusMeta.bgColor }]}>
              <Text style={[styles.paymentChipText, { color: statusMeta.textColor }]}>
                {statusMeta.paymentLabel}
              </Text>
            </View>
          </View>

          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: themeColors.textSecondary }]}>
              Paket Wisata ({ticket.guestsCount} × {formatIDR(unitPrice)})
            </Text>
            <Text style={[styles.summaryVal, { color: themeColors.text }]}>
              {formatIDR(baseExperienceSubtotal)}
            </Text>
          </View>

          {breakdown && (
            <>
              <View style={styles.summaryRow}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={[styles.summaryLabel, { color: themeColors.textSecondary }]}>
                    Estimasi Transportasi ke Lokasi
                  </Text>
                  <Text style={[styles.summarySubHint, { color: themeColors.textMuted }]}>
                    {breakdown.transportLabel}
                  </Text>
                </View>
                <Text style={[styles.summaryVal, { color: themeColors.text }]}>
                  {formatIDR(breakdown.transportEstimate)}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={[styles.summaryLabel, { color: themeColors.textSecondary }]}>
                    Estimasi Retribusi & Konsumsi
                  </Text>
                  <Text style={[styles.summarySubHint, { color: themeColors.textMuted }]}>
                    {breakdown.additionalLabel}
                  </Text>
                </View>
                <Text style={[styles.summaryVal, { color: themeColors.text }]}>
                  {formatIDR(breakdown.additionalEstimate)}
                </Text>
              </View>

              {breakdown.craftsSubtotal > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: themeColors.textSecondary }]}>
                    Subtotal Kerajinan Pilihan
                  </Text>
                  <Text style={[styles.summaryVal, { color: themeColors.secondary }]}>
                    {formatIDR(breakdown.craftsSubtotal)}
                  </Text>
                </View>
              )}
            </>
          )}

          <View style={[styles.summaryDivider, { backgroundColor: themeColors.borderLight }]} />

          <View style={styles.summaryRow}>
            <Text style={[styles.summaryTotalLabel, { color: themeColors.text }]}>
              {breakdown ? 'Total Estimasi Keseluruhan' : 'Total Pembayaran'}
            </Text>
            <Text style={[styles.summaryTotalVal, { color: themeColors.primary }]}>
              {formatIDR(ticket.totalPrice)}
            </Text>
          </View>
        </View>

        {/* Check-in Tips */}
        <View
          style={[
            styles.tipBox,
            {
              backgroundColor: themeColors.oceanLight,
              borderColor: darkMode ? '#1E3A5F' : '#BAE6FD',
            },
          ]}>
          <Ionicons name="information-circle-outline" size={20} color={themeColors.ocean} />
          <Text
            style={[
              styles.tipText,
              { color: darkMode ? '#BAE6FD' : '#0369A1' },
            ]}>
            Harap hadir 15 menit sebelum jadwal dimulai. E-tiket ini tersimpan di perangkat sehingga tetap dapat diakses saat offline.
          </Text>
        </View>

        {/* Bottom Actions */}
        <View style={styles.actionsWrap}>
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.primaryBtn, { backgroundColor: themeColors.primary }]}
            onPress={onBack}
            activeOpacity={0.85}>
            <Ionicons name="arrow-back-circle-outline" size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Kembali ke Riwayat Booking</Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: themeColors.surface,
                borderColor: themeColors.border,
              },
            ]}
            onPress={handleShare}
            activeOpacity={0.8}>
            <Feather name="share-2" size={16} color={themeColors.text} />
            <Text style={[styles.secondaryBtnText, { color: themeColors.text }]}>
              Bagikan E-Tiket
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 8 : 12,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  navIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  topBarSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    gap: 14,
  },
  ticketCard: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    elevation: 4,
  },
  heroBanner: {
    height: 184,
    width: '100%',
    position: 'relative',
    justifyContent: 'space-between',
    padding: 16,
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  heroOverlayTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 76,
    backgroundColor: 'rgba(15, 23, 42, 0.32)',
  },
  heroOverlayBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 110,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    zIndex: 1,
  },
  brandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  brandChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  heroBottomInfo: {
    zIndex: 1,
    gap: 5,
  },
  heroTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  heroLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heroLocationText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F1F5F9',
    flex: 1,
  },
  detailsSection: {
    padding: 16,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  infoCell: {
    width: '48%',
    flexGrow: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 12,
    gap: 4,
  },
  infoLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  perforationRow: {
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  notchLeft: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    position: 'absolute',
    left: -13,
    zIndex: 2,
  },
  notchRight: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    position: 'absolute',
    right: -13,
    zIndex: 2,
  },
  dashedLine: {
    flex: 1,
    borderBottomWidth: 1.5,
    borderStyle: 'dashed',
    marginHorizontal: 20,
  },
  stubSection: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    alignItems: 'center',
  },
  stubEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginBottom: 12,
  },
  barcodeWrapper: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  barcodeBars: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3.5,
    height: 54,
  },
  codeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 8,
  },
  codeValue: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  createdAtText: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 6,
  },
  checkInHint: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
    paddingHorizontal: 8,
  },
  summaryCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  paymentChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  paymentChipText: {
    fontSize: 10,
    fontWeight: '800',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  summaryVal: {
    fontSize: 13,
    fontWeight: '600',
  },
  summaryDivider: {
    height: 1,
  },
  summaryTotalLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  summaryTotalVal: {
    fontSize: 18,
    fontWeight: '800',
  },
  summarySubHint: {
    fontSize: 10,
    marginTop: 1,
    lineHeight: 14,
  },
  craftTicketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  craftTicketImg: {
    width: 52,
    height: 52,
    borderRadius: 10,
  },
  craftTicketName: {
    fontSize: 12,
    fontWeight: '700',
  },
  craftTicketSub: {
    fontSize: 10,
    marginTop: 2,
  },
  craftTicketPrice: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
  actionsWrap: {
    gap: 10,
    marginTop: 4,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

export default ETicketView;
