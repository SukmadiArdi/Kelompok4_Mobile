import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { HiddenGem } from '../../types';
import { BorderRadius, Spacing, TouchTarget, Typography } from '../../constants/Theme';
import { useAppTheme, ThemePalette } from '../../hooks/useAppTheme';
import { useApp } from '../../context/AppContext';
import { TactilePressable } from '../common/TactilePressable';

import { openDirections } from '../../utils/mapUtils';
import { getRemoteImageSource } from '../../utils/imageSource';

interface GemCardProps {
  gem: HiddenGem;
  horizontal?: boolean;
  onViewOnMap?: (gem: HiddenGem) => void;
}

const FALLBACK_GEM_IMAGE =
  'https://images.unsplash.com/photo-1511556532299-8f662fc26c06?w=800&auto=format&fit=crop&q=80';
const FALLBACK_CONTRIBUTOR_AVATAR =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80';

const GemCardComponent: React.FC<GemCardProps> = ({
  gem,
  horizontal = false,
  onViewOnMap,
}) => {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const { savedGemIds, toggleBookmarkGem } = useApp();
  const [imageError, setImageError] = React.useState(false);
  const isBookmarked = savedGemIds.includes(gem.id);

  const getDifficultyColor = (diff?: string) => {
    switch (diff) {
      case 'Mudah':
        return { bg: Colors.successLight, text: Colors.successText };
      case 'Sedang':
        return { bg: Colors.warningLight, text: Colors.warningText };
      case 'Menantang':
        return { bg: Colors.dangerLight, text: Colors.dangerText };
      default:
        return { bg: Colors.surfaceSubtle, text: Colors.text };
    }
  };

  const gemDifficulty = gem.difficulty || 'Sedang';
  const diffColor = getDifficultyColor(gemDifficulty);

  const handleCardPress = () => {
    router.push(`/gem/${gem.id}`);
  };

  const displayImage = !imageError && gem.image ? gem.image : FALLBACK_GEM_IMAGE;
  const gemName = gem.name || 'Destinasi Tersembunyi';
  const gemCategory = gem.category || 'Air Terjun';
  const gemCity = gem.city || 'Indonesia';
  const gemLocation = gem.location || `${gem.city || 'Indonesia'}, ${gem.province || ''}`;
  const gemDesc = gem.description || 'Destinasi wisata tersembunyi dengan keindahan alami.';
  const gemBestTime = gem.bestTime || 'Pagi / Sore';
  const gemLikes = gem.likesCount ?? 0;
  const gemReviews = gem.reviewsCount ?? 0;
  const contributorName = gem.contributor?.name || 'Komunitas Penjelajah';
  const contributorAvatar = gem.contributor?.avatar || FALLBACK_CONTRIBUTOR_AVATAR;
  const contributorBadge = gem.contributor?.badge || 'Penjelajah Nusantara';
  const safeLat = gem.mapCoords?.lat ?? -7.8013;
  const safeLng = gem.mapCoords?.lng ?? 110.3644;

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
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
          <View
            style={[
              styles.difficultyBadge,
              styles.horizontalDifficultyBadge,
              { backgroundColor: diffColor.bg },
            ]}>
            <Text style={[styles.difficultyText, { color: diffColor.text }]}>
              {gemDifficulty}
            </Text>
          </View>
        </View>

        <View style={styles.horizontalContent}>
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={12} color={Colors.primary} />
            <Text style={styles.locationText} numberOfLines={1}>
              {gemCity}
            </Text>
          </View>

          <Text style={styles.horizontalTitle} numberOfLines={2}>
            {gemName}
          </Text>

          <View style={styles.horizontalFooter}>
            <View style={styles.metaStat}>
              <Ionicons name="heart" size={13} color={Colors.primary} />
              <Text style={styles.metaStatText}>{gemLikes}</Text>
            </View>
            <View style={styles.metaStat}>
              <Ionicons name="chatbubble-outline" size={12} color={Colors.textSecondary} />
              <Text style={styles.metaStatText}>{gemReviews}</Text>
            </View>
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
          resizeMode="cover"
          onError={() => setImageError(true)}
        />

        {/* Badges on image */}
        <View style={styles.badgeRow}>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>{gemCategory}</Text>
          </View>
          <View
            style={[
              styles.difficultyBadge,
              { backgroundColor: diffColor.bg },
            ]}>
            <Text style={[styles.difficultyText, { color: diffColor.text }]}>
              {gemDifficulty}
            </Text>
          </View>
        </View>

        {/* Bookmark Button */}
        <TactilePressable
          onPress={(e) => {
            e.stopPropagation();
            toggleBookmarkGem(gem.id);
          }}
          scaleTo={0.86}
          haptic="selection"
          accessibilityRole="button"
          accessibilityLabel={isBookmarked ? 'Hapus bookmark' : 'Simpan destinasi'}
          style={styles.bookmarkBtn}
          hitSlop={TouchTarget.hitSlopMedium}>
          <Ionicons
            name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
            size={20}
            color={isBookmarked ? Colors.primary : Colors.text}
          />
        </TactilePressable>
      </View>

      <View style={styles.content}>
        <View style={styles.locationRow}>
          <Ionicons name="location-sharp" size={14} color={Colors.primary} />
          <Text style={styles.locationText} numberOfLines={1}>
            {gemLocation}
          </Text>
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {gemName}
        </Text>

        <Text style={styles.description} numberOfLines={2}>
          {gemDesc}
        </Text>

        {gem.activities && gem.activities.length > 0 && (
          <View style={styles.activitiesRow}>
            {gem.activities.map((act) => (
              <View key={act} style={styles.activityChip}>
                <Text style={styles.activityChipText}>{act}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.metaPillsStack}>
          <View style={styles.bestTimePill}>
            <Feather name="sun" size={13} color={Colors.accent} />
            <Text style={styles.bestTimeText} numberOfLines={1}>
              {gemBestTime}
            </Text>
          </View>

          {gem.ticketPriceLabel ? (
            <View style={styles.ticketSummaryPill}>
              <Ionicons name="ticket-outline" size={13} color={Colors.secondary} />
              <Text style={styles.ticketSummaryText} numberOfLines={1}>
                Tiket: {gem.ticketPriceLabel}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Card Actions: Lihat di Peta & Petunjuk Arah */}
        <View style={styles.cardActionsRow}>
          {onViewOnMap && (
            <TactilePressable
              onPress={(e) => {
                e.stopPropagation();
                onViewOnMap(gem);
              }}
              scaleTo={0.95}
              haptic="light"
              style={styles.cardActionMapBtn}>
              <Ionicons name="map-outline" size={15} color={Colors.secondary} />
              <Text style={styles.cardActionMapText}>Lihat di Peta</Text>
            </TactilePressable>
          )}

          <TactilePressable
            onPress={(e) => {
              e.stopPropagation();
              openDirections(safeLat, safeLng, gemName);
            }}
            scaleTo={0.95}
            haptic="light"
            style={styles.cardActionGpsBtn}>
            <Ionicons name="navigate-outline" size={15} color={Colors.primary} />
            <Text style={styles.cardActionGpsText}>Petunjuk Arah</Text>
          </TactilePressable>
        </View>

        <View style={styles.footerRow}>
          {gem.contributor && (
            <View style={styles.contributorBox}>
              <Image
                source={{ uri: contributorAvatar }}
                style={styles.contributorAvatar}
                resizeMode="cover"
              />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.contributorName} numberOfLines={1}>
                  {contributorName}
                </Text>
                <Text style={styles.contributorDate} numberOfLines={1}>
                  {contributorBadge}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="heart" size={15} color={Colors.primary} />
              <Text style={styles.statNumber}>{gemLikes}</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="chatbubble-ellipses-outline" size={14} color={Colors.textSecondary} />
              <Text style={styles.statNumber}>{gemReviews}</Text>
            </View>
          </View>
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
    height: 200,
    position: 'relative',
    backgroundColor: Colors.surfaceSubtle,
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  badgeRow: {
    position: 'absolute',
    top: Spacing.ms,
    left: Spacing.ms,
    right: 60,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  categoryBadge: {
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
  difficultyBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  difficultyText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
  },
  bookmarkBtn: {
    position: 'absolute',
    top: Spacing.ms,
    right: Spacing.ms,
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 3,
  },
  content: {
    padding: Spacing.cardPadding,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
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
    marginBottom: Spacing.sm,
  },
  description: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
    lineHeight: Typography.lineHeights.sm,
    marginBottom: Spacing.ms,
  },
  activitiesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.ms,
  },
  activityChip: {
    backgroundColor: Colors.oceanLight,
    borderWidth: 1,
    borderColor: Colors.oceanBorder,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  activityChipText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semiBold,
    color: Colors.ocean,
  },
  metaPillsStack: {
    gap: Spacing.sm,
    marginBottom: Spacing.ms,
  },
  bestTimePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accentLight,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    paddingHorizontal: Spacing.ms,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  bestTimeText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semiBold,
    color: Colors.accentText,
    flexShrink: 1,
  },
  ticketSummaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.secondaryLight,
    borderWidth: 1,
    borderColor: Colors.secondaryBorder,
    paddingHorizontal: Spacing.ms,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  ticketSummaryText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.secondary,
    flexShrink: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.ms,
    paddingTop: Spacing.ms,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  contributorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
    minWidth: 0,
  },
  contributorAvatar: {
    width: 30,
    height: 30,
    borderRadius: BorderRadius.full,
  },
  contributorName: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  contributorDate: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  statNumber: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semiBold,
    color: Colors.text,
  },

  // Horizontal Variant
  horizontalCard: {
    width: 244,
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
    height: 132,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: Colors.surfaceSubtle,
  },
  horizontalDifficultyBadge: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.sm,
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
    marginVertical: Spacing.xs,
  },
  horizontalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.ms,
    marginTop: Spacing.sm,
  },
  metaStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  metaStatText: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.semiBold,
  },
  cardActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.ms,
  },
  cardActionMapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: 40,
    paddingHorizontal: Spacing.ms,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.secondaryLight,
    borderWidth: 1,
    borderColor: Colors.secondaryBorder,
  },
  cardActionMapText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.secondary,
  },
  cardActionGpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: 40,
    paddingHorizontal: Spacing.ms,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  cardActionGpsText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
});

export const GemCard = React.memo(GemCardComponent);
GemCard.displayName = 'GemCard';

export default GemCard;
