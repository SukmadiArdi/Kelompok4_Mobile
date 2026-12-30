import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ArtisanProduct } from '../../types';
import { BorderRadius, Spacing, TouchTarget, Typography } from '../../constants/Theme';
import { useAppTheme, ThemePalette } from '../../hooks/useAppTheme';
import { useApp } from '../../context/AppContext';
import { TactilePressable } from '../common/TactilePressable';
import { getRemoteImageSource } from '../../utils/imageSource';

interface ProductCardProps {
  product: ArtisanProduct;
  horizontal?: boolean;
}

const FALLBACK_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1606744824163-985d376605aa?w=800&auto=format&fit=crop&q=80';
const FALLBACK_ARTISAN_AVATAR =
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80';

const ProductCardComponent: React.FC<ProductCardProps> = ({
  product,
  horizontal = false,
}) => {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const { addToCart, favoriteProductIds, toggleFavoriteProduct } = useApp();
  const [imageError, setImageError] = React.useState(false);
  const isFavorite = favoriteProductIds.includes(product.id);

  const formatPrice = (price?: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(price ?? 0);
  };

  const handleCardPress = () => {
    router.push(`/product/${product.id}`);
  };

  const handleAddToCart = (e: any) => {
    e.stopPropagation();
    addToCart(product, 1);
  };

  const displayImage = !imageError && product.image ? product.image : FALLBACK_PRODUCT_IMAGE;
  const prodName = product.name || 'Produk Kerajinan Nusantara';
  const prodCategory = product.category || 'Kerajinan';
  const prodRating = (product.rating ?? 4.8).toFixed(1);
  const prodSales = product.salesCount ?? 0;
  const artisanName = product.artisan?.name || 'Pengrajin Lokal';
  const artisanVillage = product.artisan?.village || 'Desa Tradisi';
  const artisanCity = product.artisan?.city || 'Nusantara';
  const artisanCraft = product.artisan?.craft || 'Kriya Budaya';
  const artisanAvatar = product.artisan?.avatar || FALLBACK_ARTISAN_AVATAR;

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
          {product.artisan?.city && (
            <View style={styles.villageBadge}>
              <Text style={styles.villageText} numberOfLines={1}>
                {artisanCity}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.horizontalContent}>
          <Text style={styles.horizontalTitle} numberOfLines={2}>
            {prodName}
          </Text>

          {product.artisan?.name && (
            <View style={styles.artisanRow}>
              <Text style={styles.artisanName} numberOfLines={1}>
                oleh {artisanName}
              </Text>
            </View>
          )}

          <View style={styles.horizontalFooter}>
            <Text style={[styles.priceText, { flex: 1, paddingRight: Spacing.sm }]} numberOfLines={1}>
              {formatPrice(product.price)}
            </Text>
            <TactilePressable
              onPress={handleAddToCart}
              scaleTo={0.88}
              haptic="success"
              accessibilityRole="button"
              accessibilityLabel={`Tambah ${prodName} ke keranjang`}
              style={styles.addMiniBtn}
              hitSlop={TouchTarget.hitSlopMedium}>
              <Feather name="plus" size={16} color={Colors.onPrimary} />
            </TactilePressable>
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

        {/* Village & Artisan origin badge */}
        {product.artisan && (
          <View style={styles.villageBadge}>
            <Ionicons name="location-sharp" size={12} color={Colors.onOverlay} />
            <Text style={styles.villageText} numberOfLines={1}>
              {artisanVillage}, {artisanCity}
            </Text>
          </View>
        )}

        {/* Favorite Button */}
        <TactilePressable
          onPress={(e) => {
            e.stopPropagation();
            toggleFavoriteProduct(product.id);
          }}
          scaleTo={0.86}
          haptic="selection"
          accessibilityRole="button"
          accessibilityLabel={isFavorite ? 'Hapus dari favorit' : 'Simpan ke favorit'}
          style={styles.favBtn}
          hitSlop={TouchTarget.hitSlopMedium}>
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={20}
            color={isFavorite ? Colors.primary : Colors.text}
          />
        </TactilePressable>
      </View>

      <View style={styles.content}>
        <View style={styles.categoryRow}>
          <Text style={styles.categoryText} numberOfLines={1}>
            {prodCategory}
          </Text>
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={12} color={Colors.accent} />
            <Text style={styles.ratingText}>{prodRating}</Text>
            <Text style={styles.salesText}>({prodSales} terjual)</Text>
          </View>
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {prodName}
        </Text>

        {/* Artisan Story Snippet */}
        {product.artisan && (
          <View style={styles.artisanCard}>
            <Image source={{ uri: artisanAvatar }} style={styles.artisanAvatar} />
            <View style={styles.artisanInfo}>
              <View style={styles.artisanTitleRow}>
                <Text style={styles.artisanName} numberOfLines={1}>
                  {artisanName}
                </Text>
                {product.artisan.verified && (
                  <MaterialCommunityIcons name="check-decagram" size={14} color={Colors.ocean} />
                )}
              </View>
              <Text style={styles.artisanCraft} numberOfLines={1}>
                {artisanCraft}
              </Text>
            </View>
          </View>
        )}

        {/* Price & Add to Cart */}
        <View style={styles.footerRow}>
          <View>
            {product.originalPrice && (
              <Text style={styles.originalPrice}>
                {formatPrice(product.originalPrice)}
              </Text>
            )}
            <Text style={styles.priceText}>{formatPrice(product.price)}</Text>
          </View>

          <TactilePressable
            onPress={handleAddToCart}
            scaleTo={0.95}
            haptic="success"
            style={styles.addBtn}>
            <Feather name="shopping-bag" size={15} color={Colors.onPrimary} />
            <Text style={styles.addBtnText}>Beli</Text>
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
  villageBadge: {
    position: 'absolute',
    bottom: Spacing.ms,
    left: Spacing.ms,
    maxWidth: '88%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.overlayDark,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  villageText: {
    color: Colors.onOverlay,
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semiBold,
    flexShrink: 1,
  },
  favBtn: {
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
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  categoryText: {
    fontSize: Typography.sizes.xs,
    color: Colors.primary,
    fontWeight: Typography.weights.bold,
    flex: 1,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  ratingText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  salesText: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  title: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    lineHeight: Typography.lineHeights.md,
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: Spacing.ms,
  },
  artisanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.ms,
    gap: Spacing.sm,
  },
  artisanAvatar: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.full,
  },
  artisanInfo: {
    flex: 1,
  },
  artisanTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  artisanName: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    flexShrink: 1,
  },
  artisanCraft: {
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
  originalPrice: {
    fontSize: Typography.sizes.xs,
    color: Colors.textMuted,
    textDecorationLine: 'line-through',
  },
  priceText: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.extraBold,
    color: Colors.text,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    minHeight: TouchTarget.min,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  addBtnText: {
    color: Colors.onPrimary,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
  },

  // Horizontal Card
  horizontalCard: {
    width: 212,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: Spacing.ms,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  horizontalImageContainer: {
    width: '100%',
    height: 128,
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
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    lineHeight: Typography.lineHeights.sm,
    marginBottom: Spacing.xs,
  },
  artisanRow: {
    marginBottom: Spacing.sm,
  },
  horizontalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  addMiniBtn: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export const ProductCard = React.memo(ProductCardComponent);
ProductCard.displayName = 'ProductCard';

export default ProductCard;
