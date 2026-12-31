import React, { useCallback, useState, useEffect, useMemo, useRef } from 'react';
import {
  FlatList,
  Platform,
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import { router, useScrollToTop } from 'expo-router';
import {
  BorderRadius,
  Spacing,
  TouchTarget,
  Typography,
} from '@/src/constants/Theme';
import { useAppTheme, ThemePalette } from '@/src/hooks/useAppTheme';
import { useApp } from '@/src/context/AppContext';
import { useTabBarBottomOffset } from '@/src/components/navigation/CustomTabBar';
import { Header } from '@/src/components/common/Header';
import { SearchBar } from '@/src/components/common/SearchBar';
import { CategoryPills } from '@/src/components/common/CategoryPills';
import { TactilePressable } from '@/src/components/common/TactilePressable';
import {
  CatalogFilterModal,
  type FilterPillOption,
} from '@/src/components/common/CatalogFilterModal';
import { ProductCard } from '@/src/components/store/ProductCard';
import { ArtisanSpotlight } from '@/src/components/store/ArtisanSpotlight';
import {
  LoadingView,
  ErrorView,
  EmptyView,
} from '@/src/components/common/ApiStateView';
import { ArtisanProduct } from '@/src/types';

type ProductPriceRange = 'all' | 'under200' | 'mid' | 'above500';
type ProductSortOption = 'popular' | 'rating' | 'priceLow' | 'priceHigh';

const CATEGORIES = [
  'Semua',
  'Wastra & Batik',
  'Gerabah & Keramik',
  'Anyaman Bambu',
  'Ukiran Kayu',
];

const PRICE_OPTIONS: FilterPillOption<ProductPriceRange>[] = [
  { label: 'Semua Harga', value: 'all' },
  { label: '< Rp 200rb', value: 'under200' },
  { label: 'Rp 200rb – 500rb', value: 'mid' },
  { label: '> Rp 500rb', value: 'above500' },
];

const SORT_OPTIONS: FilterPillOption<ProductSortOption>[] = [
  { label: 'Terlaris', value: 'popular', icon: 'flame' },
  { label: 'Rating Tertinggi', value: 'rating', icon: 'star' },
  { label: 'Harga Terendah', value: 'priceLow', icon: 'arrow-down' },
  { label: 'Harga Tertinggi', value: 'priceHigh', icon: 'arrow-up' },
];

function matchesPriceRange(price: number, range: ProductPriceRange): boolean {
  if (range === 'under200') return price < 200000;
  if (range === 'mid') return price >= 200000 && price <= 500000;
  if (range === 'above500') return price > 500000;
  return true;
}

function filterProducts(
  items: ArtisanProduct[],
  category: string,
  priceRange: ProductPriceRange,
  query: string
): ArtisanProduct[] {
  const q = query.trim().toLowerCase();
  return (items || []).filter((p) => {
    if (!p) return false;
    if (category !== 'Semua' && p.category !== category) return false;
    if (!matchesPriceRange(p.price, priceRange)) return false;
    if (!q) return true;
    const fields = [
      p.name,
      p.category,
      p.artisan?.name,
      p.artisan?.village,
      p.artisan?.city,
      p.artisan?.province,
    ];
    return fields.some((field) => (field || '').toLowerCase().includes(q));
  });
}

function sortProducts(items: ArtisanProduct[], sortBy: ProductSortOption): ArtisanProduct[] {
  const list = [...items];
  if (sortBy === 'rating') return list.sort((a, b) => b.rating - a.rating);
  if (sortBy === 'priceLow') return list.sort((a, b) => a.price - b.price);
  if (sortBy === 'priceHigh') return list.sort((a, b) => b.price - a.price);
  return list.sort((a, b) => b.salesCount - a.salesCount);
}

export default function StoreScreen() {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const {
    products,
    cartCount,
    cartSubtotal,
    isLoading,
    apiError,
    refreshApiData,
  } = useApp();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [priceRange, setPriceRange] = useState<ProductPriceRange>('all');
  const [sortBy, setSortBy] = useState<ProductSortOption>('popular');

  const [showFilterModal, setShowFilterModal] = useState(false);
  const [tempCategory, setTempCategory] = useState('Semua');
  const [tempPriceRange, setTempPriceRange] = useState<ProductPriceRange>('all');
  const [tempSortBy, setTempSortBy] = useState<ProductSortOption>('popular');

  const tabBarOffset = useTabBarBottomOffset();
  const listRef = useRef<FlatList<ArtisanProduct> | null>(null);
  useScrollToTop(listRef);

  useEffect(() => {
    if (!products || products.length === 0) {
      refreshApiData();
    }
  }, [products, refreshApiData]);

  const filteredProducts = useMemo(() => {
    const matched = filterProducts(products, selectedCategory, priceRange, search);
    return sortProducts(matched, sortBy);
  }, [products, selectedCategory, priceRange, search, sortBy]);

  const tempFilteredCount = useMemo(
    () => filterProducts(products, tempCategory, tempPriceRange, search).length,
    [products, tempCategory, tempPriceRange, search]
  );

  const activeFiltersCount = useMemo(
    () =>
      [
        selectedCategory !== 'Semua',
        priceRange !== 'all',
        sortBy !== 'popular',
      ].filter(Boolean).length,
    [selectedCategory, priceRange, sortBy]
  );

  const handleOpenFilterModal = () => {
    setTempCategory(selectedCategory);
    setTempPriceRange(priceRange);
    setTempSortBy(sortBy);
    setShowFilterModal(true);
  };

  const handleApplyFilterModal = () => {
    setSelectedCategory(tempCategory);
    setPriceRange(tempPriceRange);
    setSortBy(tempSortBy);
    setShowFilterModal(false);
  };

  const handleResetAll = () => {
    setSearch('');
    setSelectedCategory('Semua');
    setPriceRange('all');
    setSortBy('popular');
  };

  const activePriceLabel = PRICE_OPTIONS.find((opt) => opt.value === priceRange)?.label;
  const activeSortLabel = SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const isBlockingState =
    (isLoading && (!products || products.length === 0)) ||
    (!!apiError && (!products || products.length === 0)) ||
    !products ||
    products.length === 0;

  const listData = isBlockingState ? [] : filteredProducts;

  const renderProductItem = useCallback(
    ({ item }: { item: ArtisanProduct }) => <ProductCard product={item} />,
    []
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <Header />

      <FlatList
        ref={listRef}
        data={listData}
        keyExtractor={(item) => item.id}
        renderItem={renderProductItem}
        showsVerticalScrollIndicator={false}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refreshApiData}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: cartCount > 0 ? tabBarOffset + 88 : tabBarOffset + 24 },
        ]}
        ListHeaderComponent={
          <>
            {/* Title Header */}
            <View style={styles.titleSection}>
              <View style={styles.badge}>
                <Ionicons name="sparkles" size={12} color={Colors.accent} />
                <Text style={styles.badgeText}>Kerajinan Autentik 100% Asli</Text>
              </View>
              <Text style={styles.pageTitle}>Artisan Store</Text>
              <Text style={styles.pageSubtitle}>
                Marketplace kerajinan tangan lokal. Beli karya langsung dari tangan
                pengrajin nusantara tanpa perantara.
              </Text>
            </View>

            {/* Search & Filter */}
            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder="Cari kain tenun, gerabah, pengrajin, kota..."
              onFilterPress={handleOpenFilterModal}
              filterBadgeCount={activeFiltersCount}
            />

            {/* Category Pills */}
            <CategoryPills
              categories={CATEGORIES}
              activeCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />

            {/* Active Filter Chips Strip */}
            {activeFiltersCount > 0 && (
              <View style={styles.activeFiltersBar}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.activeFiltersScroll}>
                  {selectedCategory !== 'Semua' && (
                    <Pressable
                      onPress={() => setSelectedCategory('Semua')}
                      style={styles.activeFilterChip}>
                      <Text style={styles.activeFilterChipText}>{selectedCategory}</Text>
                      <Feather name="x" size={12} color={Colors.primary} />
                    </Pressable>
                  )}

                  {priceRange !== 'all' && activePriceLabel && (
                    <Pressable
                      onPress={() => setPriceRange('all')}
                      style={styles.activeFilterChip}>
                      <Text style={styles.activeFilterChipText}>{activePriceLabel}</Text>
                      <Feather name="x" size={12} color={Colors.primary} />
                    </Pressable>
                  )}

                  {sortBy !== 'popular' && activeSortLabel && (
                    <Pressable
                      onPress={() => setSortBy('popular')}
                      style={styles.activeFilterChip}>
                      <Text style={styles.activeFilterChipText}>{activeSortLabel}</Text>
                      <Feather name="x" size={12} color={Colors.primary} />
                    </Pressable>
                  )}

                  <Pressable onPress={handleResetAll} style={styles.clearAllBtn}>
                    <Text style={styles.clearAllBtnText}>Reset Semua</Text>
                  </Pressable>
                </ScrollView>
              </View>
            )}

            {/* Maestro Artisan Spotlight */}
            <ArtisanSpotlight products={products} />

            {/* Product Catalog Section Header */}
            <View style={styles.catalogSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Etalase Kerajinan Pilihan</Text>
                <Text style={styles.sectionCount}>
                  {filteredProducts.length} Produk Tersedia
                </Text>
              </View>
            </View>
          </>
        }
        ListEmptyComponent={
          isLoading && (!products || products.length === 0) ? (
            <LoadingView message="Memuat data produk kerajinan..." />
          ) : apiError && (!products || products.length === 0) ? (
            <ErrorView
              title="Gagal Mengambil Katalog Produk"
              message={apiError}
              onRetry={refreshApiData}
            />
          ) : !products || products.length === 0 ? (
            <EmptyView
              title="Belum Ada Produk Kerajinan"
              subtitle="Katalog kerajinan tangan dari server belum tersedia saat ini."
              onRefresh={refreshApiData}
            />
          ) : (
            <EmptyView
              icon="search-outline"
              title="Produk Tidak Ditemukan"
              subtitle="Coba gunakan kata kunci pencarian lain atau atur ulang filter."
              onRefresh={handleResetAll}
            />
          )
        }
      />

      {/* Filter & Sort Modal */}
      <CatalogFilterModal
        visible={showFilterModal}
        title="Filter Produk Kerajinan"
        subtitle="Saring berdasarkan kategori, harga, dan urutan"
        resultUnit="Produk"
        previewCount={tempFilteredCount}
        categories={CATEGORIES}
        selectedCategory={tempCategory}
        onSelectCategory={setTempCategory}
        priceOptions={PRICE_OPTIONS}
        selectedPrice={tempPriceRange}
        onSelectPrice={setTempPriceRange}
        sortOptions={SORT_OPTIONS}
        selectedSort={tempSortBy}
        onSelectSort={setTempSortBy}
        onReset={() => {
          setTempCategory('Semua');
          setTempPriceRange('all');
          setTempSortBy('popular');
        }}
        onApply={handleApplyFilterModal}
        onClose={() => setShowFilterModal(false)}
      />

      {/* Floating Bottom Cart Bar */}
      {cartCount > 0 && (
        <View style={[styles.floatingCartBar, { bottom: tabBarOffset + Spacing.ms }]}>
          <View style={styles.cartBarInfo}>
            <View style={styles.cartCountPill}>
              <Text style={styles.cartCountText}>{cartCount} Barang</Text>
            </View>
            <View>
              <Text style={styles.cartSubtotalLabel}>Total Keranjang</Text>
              <Text style={styles.cartSubtotalVal}>
                {formatPrice(cartSubtotal)}
              </Text>
            </View>
          </View>

          <TactilePressable
            onPress={() => router.push('/cart')}
            haptic="medium"
            scaleTo={0.95}
            style={styles.checkoutBtn}>
            <Text style={styles.checkoutBtnText}>Buka Keranjang</Text>
            <Feather name="arrow-right" size={16} color={Colors.onPrimary} />
          </TactilePressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const createStyles = (Colors: ThemePalette) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 90,
  },
  titleSection: {
    paddingHorizontal: Spacing.screenGutter,
    paddingTop: Spacing.xs,
    marginBottom: Spacing.md,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.accentLight,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    paddingHorizontal: Spacing.ms,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    alignSelf: 'flex-start',
    marginBottom: Spacing.sm,
  },
  badgeText: {
    color: Colors.accentText,
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
  },
  pageTitle: {
    fontSize: Typography.sizes.xl,
    lineHeight: Typography.lineHeights.xl,
    fontWeight: Typography.weights.extraBold,
    color: Colors.text,
    letterSpacing: Typography.letterSpacing.tight,
  },
  pageSubtitle: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
    lineHeight: Typography.lineHeights.sm,
  },
  activeFiltersBar: {
    marginBottom: Spacing.ms,
  },
  activeFiltersScroll: {
    paddingHorizontal: Spacing.screenGutter,
    gap: Spacing.sm,
    alignItems: 'center',
  },
  activeFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.primaryLight,
    minHeight: 36,
    paddingHorizontal: Spacing.ms,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  activeFilterChipText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semiBold,
    color: Colors.primary,
  },
  clearAllBtn: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
  clearAllBtnText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.textSecondary,
    textDecorationLine: 'underline',
  },
  catalogSection: {
    marginTop: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screenGutter,
    marginBottom: Spacing.ms,
  },
  sectionTitle: {
    fontSize: Typography.sizes.md,
    lineHeight: Typography.lineHeights.md,
    fontWeight: Typography.weights.extraBold,
    color: Colors.text,
  },
  sectionCount: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  floatingCartBar: {
    position: 'absolute',
    bottom: Spacing.md,
    left: Spacing.screenGutter,
    right: Spacing.screenGutter,
    backgroundColor: Colors.floatingBarBg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.ms,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 6,
  },
  cartBarInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.ms,
  },
  cartCountPill: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  cartCountText: {
    color: Colors.onPrimary,
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
  },
  cartSubtotalLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.floatingBarSubtext,
  },
  cartSubtotalVal: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.extraBold,
    color: Colors.floatingBarText,
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    minHeight: TouchTarget.min,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  checkoutBtnText: {
    color: Colors.onPrimary,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
  },
});
