import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useColorScheme } from '@/components/useColorScheme';
import { Colors, getThemeColors } from '@/src/constants/Theme';
import { useApp } from '@/src/context/AppContext';
import { useTabBarBottomOffset } from '@/src/components/navigation/CustomTabBar';
import { Header } from '@/src/components/common/Header';
import { SearchBar } from '@/src/components/common/SearchBar';
import { CategoryPills } from '@/src/components/common/CategoryPills';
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
  const systemScheme = useColorScheme();
  const {
    products,
    cartCount,
    cartSubtotal,
    isLoading,
    apiError,
    refreshApiData,
    userPreferences,
  } = useApp();
  const themeColors = getThemeColors(userPreferences.theme, systemScheme);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [priceRange, setPriceRange] = useState<ProductPriceRange>('all');
  const [sortBy, setSortBy] = useState<ProductSortOption>('popular');

  const [showFilterModal, setShowFilterModal] = useState(false);
  const [tempCategory, setTempCategory] = useState('Semua');
  const [tempPriceRange, setTempPriceRange] = useState<ProductPriceRange>('all');
  const [tempSortBy, setTempSortBy] = useState<ProductSortOption>('popular');

  const tabBarOffset = useTabBarBottomOffset();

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

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: themeColors.background }]}>
      <Header />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refreshApiData}
            colors={[themeColors.primary]}
            tintColor={themeColors.primary}
          />
        }
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: cartCount > 0 ? tabBarOffset + 88 : tabBarOffset + 24 },
        ]}>
        {/* Title Header */}
        <View style={styles.titleSection}>
          <View style={[styles.badge, { backgroundColor: themeColors.accentLight }]}>
            <Ionicons name="sparkles" size={12} color={themeColors.accent} />
            <Text style={[styles.badgeText, { color: themeColors.accent }]}>
              Fitur 3: Kerajinan Autentik 100% Asli
            </Text>
          </View>
          <Text style={[styles.pageTitle, { color: themeColors.text }]}>Artisan Store</Text>
          <Text style={[styles.pageSubtitle, { color: themeColors.textSecondary }]}>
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

        {/* Product Catalog Section */}
        <View style={styles.catalogSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: themeColors.text }]}>
              Etalase Kerajinan Pilihan
            </Text>
            <Text style={[styles.sectionCount, { color: themeColors.textSecondary }]}>
              {filteredProducts.length} Produk Tersedia
            </Text>
          </View>

          {/* State-driven Content Rendering: Loading -> Error -> Empty -> List */}
          {isLoading && (!products || products.length === 0) ? (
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
          ) : filteredProducts.length === 0 ? (
            <EmptyView
              icon="search-outline"
              title="Produk Tidak Ditemukan"
              subtitle="Coba gunakan kata kunci pencarian lain atau atur ulang filter."
              onRefresh={handleResetAll}
            />
          ) : (
            filteredProducts.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))
          )}
        </View>
      </ScrollView>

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
        <View style={[styles.floatingCartBar, { bottom: tabBarOffset + 12 }]}>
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

          <Pressable
            onPress={() => router.push('/cart')}
            style={({ pressed }) => [
              styles.checkoutBtn,
              pressed && styles.btnPressed,
            ]}>
            <Text style={styles.checkoutBtnText}>Buka Keranjang</Text>
            <Feather name="arrow-right" size={16} color="#FFF" />
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 90,
  },
  titleSection: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  badgeText: {
    color: '#B45309',
    fontSize: 11,
    fontWeight: '700',
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  activeFiltersBar: {
    marginBottom: 10,
  },
  activeFiltersScroll: {
    paddingHorizontal: 20,
    gap: 8,
    alignItems: 'center',
  },
  activeFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FED7D0',
  },
  activeFilterChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.primary,
  },
  clearAllBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  clearAllBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textSecondary,
    textDecorationLine: 'underline',
  },
  catalogSection: {
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  sectionCount: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  floatingCartBar: {
    position: 'absolute',
    bottom: 16,
    left: 20,
    right: 20,
    backgroundColor: Colors.text,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  cartBarInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cartCountPill: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  cartCountText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
  },
  cartSubtotalLabel: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  cartSubtotalVal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFF',
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  btnPressed: {
    opacity: 0.85,
  },
  checkoutBtnText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
