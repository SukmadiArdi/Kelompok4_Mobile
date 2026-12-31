import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Experience } from '../../types';
import { BorderRadius, Spacing, TouchTarget, Typography } from '../../constants/Theme';
import { useAppTheme, ThemePalette } from '../../hooks/useAppTheme';
import { RatingStars } from '../common/RatingStars';
import { TactilePressable } from '../common/TactilePressable';
import { getRemoteImageSource } from '../../utils/imageSource';

interface ExperienceCardProps {
  experience: Experience;
  onBookPress?: (experience: Experience) => void;
  horizontal?: boolean;
}

const FALLBACK_EXP_IMAGE =
  'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop&q=80';
const FALLBACK_GUIDE_AVATAR =
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80';

const ExperienceCardComponent: React.FC<ExperienceCardProps> = ({
  experience,
  onBookPress,
  horizontal = false,
}) => {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const [imageError, setImageError] = React.useState(false);

  const formatPrice = (price?: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(price ?? 0);
  };

  const handleCardPress = () => {
    router.push(`/experience/${experience.id}`);
  };

  const displayImage = !imageError && experience.image ? experience.image : FALLBACK_EXP_IMAGE;
  const expTitle = experience.title || 'Pengalaman Budaya';
  const expCategory = experience.category || 'Workshop Seni';
  const expDuration = experience.duration || '2 Jam';
  const expLocation = experience.location || `${experience.city || 'Yogyakarta'}, ${experience.province || 'Indonesia'}`;
  const expRating = experience.rating ?? 4.8;
  const expReviewCount = experience.reviewCount ?? 0;
  const guideName = experience.guide?.name || 'Pemandu Lokal';
  const guideAvatar = experience.guide?.avatar || FALLBACK_GUIDE_AVATAR;
  const guideBadge = experience.guide?.badge || 'Pemandu Berlisensi';

  if (horizontal) {
    return (
      <TactilePressable
        onPress={handleCardPress}
        scaleTo={0.98}
        haptic="light"
        style={styles.horizontalCard}>
        <View style={styles.horizontalImageContainer}>
          <Image
            source={getRemoteImageSource(displayImage)}
            style={styles.horizontalImage}
            onError={() => setImageError(true)}
          />
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>{expCategory}</Text>
          </View>
        </View>

        <View style={styles.horizontalContent}>
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={13} color={Colors.primary} />
            <Text style={styles.locationText} numberOfLines={1}>
              {experience.city || 'Yogyakarta'}, {experience.province || 'Indonesia'}
            </Text>
          </View>

          <Text style={styles.horizontalTitle} numberOfLines={2}>
            {expTitle}
          </Text>

          {experience.guide && (
            <View style={styles.guideMiniRow}>
              <Image source={{ uri: guideAvatar }} style={styles.guideMiniAvatar} />
              <Text style={styles.guideMiniName} numberOfLines={1}>
                {guideName}
              </Text>
              {experience.guide.verified && (
                <MaterialCommunityIcons name="check-decagram" size={14} color={Colors.ocean} />
              )}
            </View>
          )}

          <View style={styles.horizontalFooter}>
            <RatingStars rating={expRating} count={expReviewCount} />
            <Text style={styles.priceHighlight}>
              {formatPrice(experience.price)}
            </Text>
          </View>
        </View>
      </TactilePressable>
    );
  }

  return (
    <TactilePressable
      onPress={handleCardPress}
      scaleTo={0.985}
      haptic="light"
      style={styles.card}>
      <View style={styles.imageContainer}>
        <Image
          source={getRemoteImageSource(displayImage)}
          style={styles.image}
          onError={() => setImageError(true)}
        />
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>{expCategory}</Text>
        </View>
        <View style={styles.durationBadge}>
          <Feather name="clock" size={12} color={Colors.onOverlay} />
          <Text style={styles.durationBadgeText}>{expDuration}</Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.metaRow}>
          <View style={styles.locationRow}>
            <Ionicons name="location-sharp" size={14} color={Colors.primary} />
            <Text style={styles.locationText} numberOfLines={1}>
              {expLocation}
            </Text>
          </View>
          <RatingStars rating={expRating} count={expReviewCount} />
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {expTitle}
        </Text>

        {experience.guide && (
          <View style={styles.guideBox}>
            <Image source={{ uri: guideAvatar }} style={styles.guideAvatar} />
            <View style={styles.guideInfo}>
              <View style={styles.guideNameRow}>
                <Text style={styles.guideName} numberOfLines={1}>
                  {guideName}
                </Text>
                {experience.guide.verified && (
                  <MaterialCommunityIcons name="check-decagram" size={14} color={Colors.ocean} />
                )}
              </View>
              <Text style={styles.guideBadge} numberOfLines={1}>
                {guideBadge}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.footerRow}>
          <View>
            <Text style={styles.priceLabel}>Mulai dari</Text>
            <Text style={styles.priceValue}>
              {formatPrice(experience.price)}
              <Text style={styles.pricePer}> /org</Text>
            </Text>
          </View>

          <TactilePressable
            onPress={(e) => {
              e.stopPropagation();
              if (onBookPress) {
                onBookPress(experience);
              } else {
                handleCardPress();
              }
            }}
            scaleTo={0.95}
            haptic="medium"
            style={styles.bookBtn}>
            <Text style={styles.bookBtnText}>Booking</Text>
            <Feather name="arrow-right" size={15} color={Colors.onPrimary} />
          </TactilePressable>
        </View>
      </View>
    </TactilePressable>
  );
};

const createStyles = (Colors: ThemePalette) => StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    marginBottom: Spacing.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    marginHorizontal: Spacing.screenGutter,
  },
  imageContainer: {
    width: '100%',
    height: 192,
    position: 'relative',
    backgroundColor: Colors.surfaceSubtle,
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  categoryBadge: {
    position: 'absolute',
    top: Spacing.ms,
    left: Spacing.ms,
    backgroundColor: Colors.overlayDark,
    paddingHorizontal: Spacing.ms,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  categoryBadgeText: {
    color: Colors.onOverlay,
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
  },
  durationBadge: {
    position: 'absolute',
    bottom: Spacing.ms,
    right: Spacing.ms,
    backgroundColor: Colors.overlayMedium,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  durationBadgeText: {
    color: Colors.onOverlay,
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semiBold,
  },
  content: {
    padding: Spacing.cardPadding,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    flex: 1,
    minWidth: 0,
  },
  locationText: {
    fontSize: Typography.sizes.xs,
    lineHeight: Typography.lineHeights.xs,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
    flex: 1,
  },
  title: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    lineHeight: Typography.lineHeights.md,
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: Spacing.ms,
  },
  guideBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  guideAvatar: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
  },
  guideInfo: {
    flex: 1,
  },
  guideNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  guideName: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    flexShrink: 1,
  },
  guideBadge: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    marginTop: Spacing.xxs,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.ms,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  priceLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  priceValue: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.extraBold,
    color: Colors.primary,
  },
  pricePer: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.regular,
    color: Colors.textSecondary,
  },
  bookBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: TouchTarget.min,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  bookBtnText: {
    color: Colors.onPrimary,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
  },

  // Horizontal Card Variant (for Home carousel)
  horizontalCard: {
    width: 264,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: Spacing.ms,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  horizontalImageContainer: {
    width: '100%',
    height: 144,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: Colors.surfaceSubtle,
  },
  horizontalImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  horizontalContent: {
    padding: Spacing.ms,
  },
  horizontalTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    lineHeight: Typography.lineHeights.base,
    marginVertical: Spacing.sm,
  },
  guideMiniRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  guideMiniAvatar: {
    width: 22,
    height: 22,
    borderRadius: BorderRadius.full,
  },
  guideMiniName: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
    flex: 1,
  },
  horizontalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  priceHighlight: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.extraBold,
    color: Colors.primary,
  },
});

export const ExperienceCard = React.memo(ExperienceCardComponent);
ExperienceCard.displayName = 'ExperienceCard';

export default ExperienceCard;
