import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  BorderRadius,
  Spacing,
  TouchTarget,
  Typography,
} from '@/src/constants/Theme';
import { useAppTheme, ThemePalette } from '@/src/hooks/useAppTheme';
import { useApp } from '@/src/context/AppContext';
import { RatingStars } from '@/src/components/common/RatingStars';
import { TactilePressable } from '@/src/components/common/TactilePressable';
import { BookingModal } from '@/src/components/experiences/BookingModal';
import {
  getDestinationCrafts,
  calculateBookingCostBreakdown,
} from '@/src/utils/destinationCraftCatalog';
import { getRemoteImageSource } from '@/src/utils/imageSource';

export default function ExperienceDetailScreen() {
  const { colors: Colors, darkMode } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, darkMode), [Colors, darkMode]);
  const { id } = useLocalSearchParams();
  const { experiences, products } = useApp();
  const [showBookingModal, setShowBookingModal] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const timer = setTimeout(() => {
      if (isMounted) {
      }
    }, 50);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [id]);

  // Navigasi kembali dengan canGoBack
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/experiences');
    }
  };

  const experience = experiences.find((e) => e.id === id) || experiences[0];

  const destinationCrafts = useMemo(
    () => (experience ? getDestinationCrafts(experience, products) : []),
    [experience, products]
  );

  const singleGuestEstimate = useMemo(
    () => (experience ? calculateBookingCostBreakdown(experience, 1, []) : null),
    [experience]
  );

  const craftPriceRange = useMemo(() => {
    if (destinationCrafts.length === 0) return null;
    const prices = destinationCrafts.map((c) => c.price);
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
    };
  }, [destinationCrafts]);

  if (!experience) {
    return null;
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Hero Image Container */}
        <View style={styles.heroContainer}>
          <Image source={getRemoteImageSource(experience.image)} style={styles.heroImage} />
          
          {/* Top Bar Floating Actions */}
          <View style={styles.topActionRow}>
            {/* Tombol kembali */}
            <Pressable
              onPress={handleBack}
              style={styles.iconCircle}
              hitSlop={8}>
              <Feather name="arrow-left" size={20} color={Colors.text} />
            </Pressable>

            <View style={styles.rightActions}>
              <Pressable style={styles.iconCircle} hitSlop={8}>
                <Feather name="share-2" size={18} color={Colors.text} />
              </Pressable>
              <Pressable style={styles.iconCircle} hitSlop={8}>
                <Ionicons name="heart-outline" size={20} color={Colors.primary} />
              </Pressable>
            </View>
          </View>

          {/* Category Chip */}
          <View style={styles.categoryChip}>
            <Text style={styles.categoryChipText}>{experience.category}</Text>
          </View>
        </View>

        {/* Content Container */}
        <View style={styles.contentBody}>
          {/* Location & Rating */}
          <View style={styles.metaRow}>
            <View style={styles.locationPill}>
              <Ionicons name="location-sharp" size={14} color={Colors.primary} />
              <Text style={styles.locationText}>
                {experience.location}, {experience.province}
              </Text>
            </View>
            <RatingStars rating={experience.rating} count={experience.reviewCount} />
          </View>

          <Text style={styles.title}>{experience.title}</Text>

          {/* Quick Metrics Bar */}
          <View style={styles.metricsBar}>
            <View style={styles.metricItem}>
              <Feather name="clock" size={16} color={Colors.primary} />
              <Text style={styles.metricVal}>{experience.duration}</Text>
              <Text style={styles.metricLbl}>Durasi</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricItem}>
              <Ionicons name="people-outline" size={18} color={Colors.secondary} />
              <Text style={styles.metricVal}>Maks. {experience.maxParticipants} Org</Text>
              <Text style={styles.metricLbl}>Ukuran Grup</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricItem}>
              <MaterialCommunityIcons name="translate" size={18} color={Colors.accent} />
              <Text style={styles.metricVal}>ID / EN</Text>
              <Text style={styles.metricLbl}>Bahasa</Text>
            </View>
          </View>

          {/* Guide Card */}
          <View style={styles.guideCard}>
            <Image source={{ uri: experience.guide.avatar }} style={styles.guideAvatar} />
            <View style={styles.guideInfo}>
              <View style={styles.guideNameRow}>
                <Text style={styles.guideName}>{experience.guide.name}</Text>
                {experience.guide.verified && (
                  <MaterialCommunityIcons name="check-decagram" size={16} color={Colors.ocean} />
                )}
              </View>
              <Text style={styles.guideBadge}>{experience.guide.badge}</Text>
              <Text style={styles.guideBio}>{experience.guide.bio}</Text>
              <View style={styles.guideTripsRow}>
                <Ionicons name="star" size={12} color={Colors.accent} />
                <Text style={styles.guideRating}>{experience.guide.rating}</Text>
                <Text style={styles.guideTrips}>• {experience.guide.tripsCount} tur selesai</Text>
              </View>
            </View>
          </View>

          {/* Deskripsi */}
          <Text style={styles.sectionHeader}>Tentang Pengalaman Ini</Text>
          <Text style={styles.descriptionText}>{experience.description}</Text>

          {/* Highlights */}
          <Text style={styles.sectionHeader}>Sorotan Aktivitas</Text>
          <View style={styles.highlightsBox}>
            {experience.highlights.map((hl, idx) => (
              <View key={idx} style={styles.highlightItem}>
                <Ionicons name="sparkles" size={14} color={Colors.primary} />
                <Text style={styles.highlightText}>{hl}</Text>
              </View>
            ))}
          </View>

          {/* Itinerary Schedule */}
          <Text style={styles.sectionHeader}>Jadwal Rangkaian Acara</Text>
          <View style={styles.scheduleBox}>
            {experience.schedule.map((item, idx) => (
              <View key={idx} style={styles.scheduleItem}>
                <View style={styles.timePill}>
                  <Text style={styles.timeText}>{item.time}</Text>
                </View>
                <View style={styles.timelineDot} />
                <Text style={styles.activityText}>{item.activity}</Text>
              </View>
            ))}
          </View>

          {/* What's Included */}
          <Text style={styles.sectionHeader}>Fasilitas Termasuk</Text>
          <View style={styles.includedGrid}>
            {experience.included.map((inc, idx) => (
              <View key={idx} style={styles.includedItem}>
                <Ionicons name="checkmark-circle" size={16} color={Colors.secondary} />
                <Text style={styles.includedText}>{inc}</Text>
              </View>
            ))}
          </View>

          {/* Kerajinan Khas di Wisata Ini */}
          <View style={styles.craftSectionHeaderRow}>
            <Text style={styles.sectionHeader}>Kerajinan Khas di Wisata Ini</Text>
            <View style={styles.craftCountPill}>
              <Text style={styles.craftCountPillText}>
                {destinationCrafts.length} Kerajinan
              </Text>
            </View>
          </View>
          <Text style={styles.craftSectionSub}>
            Temui karya asli pengrajin sekitar {experience.city}, {experience.province}. Anda dapat memilih kerajinan yang ingin dibeli langsung saat booking.
          </Text>
          <View style={styles.craftsList}>
            {destinationCrafts.map((craft) => (
              <Pressable
                key={craft.id}
                onPress={() => {
                  if (craft.productId) {
                    router.push(`/product/${craft.productId}` as any);
                  } else {
                    setShowBookingModal(true);
                  }
                }}
                style={styles.craftCard}>
                <Image source={getRemoteImageSource(craft.image)} style={styles.craftImage} />
                <View style={styles.craftInfo}>
                  <View style={styles.craftBadgeRow}>
                    <View style={styles.craftCategoryChip}>
                      <Text style={styles.craftCategoryText}>{craft.category}</Text>
                    </View>
                    {craft.isFromStore && (
                      <Text style={styles.storeTag}>Tersedia di Toko</Text>
                    )}
                  </View>
                  <Text style={styles.craftName} numberOfLines={2}>
                    {craft.name}
                  </Text>
                  <Text style={styles.craftArtisan} numberOfLines={1}>
                    {craft.artisanName} • {craft.village}
                  </Text>
                  <Text style={styles.craftDesc} numberOfLines={2}>
                    {craft.description}
                  </Text>
                  <View style={styles.craftPriceRow}>
                    <Text style={styles.craftPrice}>{formatPrice(craft.price)}</Text>
                    <Text style={styles.craftActionHint}>
                      {craft.productId ? 'Detail Produk →' : 'Pilih di Booking →'}
                    </Text>
                  </View>
                </View>
              </Pressable>
            ))}
          </View>

          {/* Estimasi Biaya ke Wisata Ini */}
          {singleGuestEstimate && (
            <View style={styles.estimateCard}>
              <View style={styles.estimateHeaderRow}>
                <Ionicons name="calculator-outline" size={18} color={Colors.primary} />
                <Text style={styles.estimateTitle}>
                  Estimasi Biaya ke Wisata Ini (1 Orang)
                </Text>
              </View>

              <View style={styles.estimateRow}>
                <Text style={styles.estimateLabel}>Paket Pengalaman Wisata</Text>
                <Text style={styles.estimateValue}>
                  {formatPrice(singleGuestEstimate.experienceSubtotal)}
                </Text>
              </View>

              <View style={styles.estimateRow}>
                <View style={styles.estimateLabelCol}>
                  <Text style={styles.estimateLabel}>Estimasi Transportasi ke Lokasi</Text>
                  <Text style={styles.estimateSubLabel}>
                    {singleGuestEstimate.transportLabel}
                  </Text>
                </View>
                <Text style={styles.estimateValue}>
                  {formatPrice(singleGuestEstimate.transportEstimate)}
                </Text>
              </View>

              <View style={styles.estimateRow}>
                <View style={styles.estimateLabelCol}>
                  <Text style={styles.estimateLabel}>Estimasi Retribusi & Konsumsi</Text>
                  <Text style={styles.estimateSubLabel}>
                    {singleGuestEstimate.additionalLabel}
                  </Text>
                </View>
                <Text style={styles.estimateValue}>
                  {formatPrice(singleGuestEstimate.additionalEstimate)}
                </Text>
              </View>

              {craftPriceRange && (
                <View style={styles.estimateRow}>
                  <View style={styles.estimateLabelCol}>
                    <Text style={styles.estimateLabel}>Kisaran Harga Kerajinan Lokal</Text>
                    <Text style={styles.estimateSubLabel}>
                      Opsional, pilih item kerajinan saat konfirmasi booking
                    </Text>
                  </View>
                  <Text style={styles.estimateValueSecondary}>
                    {craftPriceRange.min === craftPriceRange.max
                      ? formatPrice(craftPriceRange.min)
                      : `${formatPrice(craftPriceRange.min)} - ${formatPrice(craftPriceRange.max)}`}
                  </Text>
                </View>
              )}

              <View style={styles.estimateDivider} />
              <View style={styles.estimateTotalRow}>
                <View>
                  <Text style={styles.estimateTotalLabel}>Estimasi Dasar ke Wisata</Text>
                  <Text style={styles.estimateSubLabel}>Belum termasuk kerajinan pilihan</Text>
                </View>
                <Text style={styles.estimateTotalVal}>
                  {formatPrice(singleGuestEstimate.tripEstimatedCost)}
                </Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Sticky Bottom Booking Bar */}
      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomPriceLbl}>Harga per orang</Text>
          <Text style={styles.bottomPriceVal}>
            {formatPrice(experience.price)}
          </Text>
        </View>

        <TactilePressable
          onPress={() => setShowBookingModal(true)}
          haptic="medium"
          scaleTo={0.96}
          style={styles.bottomBookBtn}>
          <Text style={styles.bottomBookBtnText}>Booking Sekarang</Text>
          <Feather name="arrow-right" size={16} color={Colors.onPrimary} />
        </TactilePressable>
      </View>

      {/* Booking Modal */}
      <BookingModal
        visible={showBookingModal}
        experience={experience}
        onClose={() => setShowBookingModal(false)}
      />
    </SafeAreaView>
  );
}

const createStyles = (Colors: ThemePalette, darkMode: boolean) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  heroContainer: {
    width: '100%',
    height: 280,
    position: 'relative',
    backgroundColor: Colors.surfaceSubtle,
  },
  heroImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  topActionRow: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 12 : 20,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconCircle: {
    width: TouchTarget.min,
    height: TouchTarget.min,
    borderRadius: BorderRadius.full,
    backgroundColor: darkMode ? 'rgba(15, 23, 42, 0.86)' : 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  rightActions: {
    flexDirection: 'row',
    gap: Spacing.ms,
  },
  categoryChip: {
    position: 'absolute',
    bottom: Spacing.md,
    left: Spacing.screenGutter,
    backgroundColor: Colors.overlayDark,
    paddingHorizontal: Spacing.ms,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  categoryChipText: {
    color: Colors.onOverlay,
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
  },
  contentBody: {
    padding: 20,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
    paddingRight: 8,
    minWidth: 0,
  },
  locationText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500',
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    lineHeight: 28,
    marginBottom: 16,
  },
  metricsBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
  },
  metricItem: {
    alignItems: 'center',
  },
  metricVal: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 4,
  },
  metricLbl: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.border,
  },
  guideCard: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    gap: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  guideAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  guideInfo: {
    flex: 1,
  },
  guideNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  guideName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  guideBadge: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 1,
    marginBottom: 4,
  },
  guideBio: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginBottom: 6,
  },
  guideTripsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  guideRating: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  guideTrips: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 6,
    marginBottom: 10,
  },
  descriptionText: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 22,
    marginBottom: 20,
  },
  highlightsBox: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
    gap: 10,
  },
  highlightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  highlightText: {
    fontSize: 13,
    color: Colors.text,
    flex: 1,
    lineHeight: 18,
  },
  scheduleBox: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
    gap: 14,
  },
  scheduleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  timePill: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    minWidth: 54,
    alignItems: 'center',
  },
  timeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  timelineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.border,
  },
  activityText: {
    fontSize: 12,
    color: Colors.text,
    flex: 1,
  },
  includedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 10,
  },
  includedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  includedText: {
    fontSize: 12,
    color: Colors.text,
    fontWeight: '500',
  },
  craftSectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  craftCountPill: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  craftCountPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  craftSectionSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  craftsList: {
    gap: 10,
    marginBottom: 16,
  },
  craftCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  craftImage: {
    width: 82,
    height: 96,
    borderRadius: 10,
    backgroundColor: Colors.surfaceSubtle,
  },
  craftInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  craftBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  craftCategoryChip: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  craftCategoryText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  storeTag: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.secondary,
  },
  craftName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    lineHeight: 18,
  },
  craftArtisan: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  craftDesc: {
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 15,
    marginTop: 3,
  },
  craftPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  craftPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
  },
  craftActionHint: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.secondary,
  },
  estimateCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
    marginTop: 4,
    marginBottom: 12,
  },
  estimateHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  estimateTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  estimateRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  estimateLabelCol: {
    flex: 1,
  },
  estimateLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
  estimateSubLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
    lineHeight: 15,
  },
  estimateValue: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  estimateValueSecondary: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.secondary,
    textAlign: 'right',
  },
  estimateDivider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: 2,
  },
  estimateTotalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  estimateTotalLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  estimateTotalVal: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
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
  bottomPriceLbl: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  bottomPriceVal: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.extraBold,
    color: Colors.primary,
  },
  bottomBookBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: TouchTarget.primaryCta,
    paddingHorizontal: Spacing.ml,
    borderRadius: BorderRadius.md,
  },
  bottomBookBtnText: {
    color: Colors.onPrimary,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
  },
});
