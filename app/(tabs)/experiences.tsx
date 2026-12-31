import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useScrollToTop } from 'expo-router';
import { Feather, Ionicons } from '@expo/vector-icons';
import { BorderRadius, Spacing, Typography } from '@/src/constants/Theme';
import { useAppTheme, ThemePalette } from '@/src/hooks/useAppTheme';
import { useApp } from '@/src/context/AppContext';
import { Header } from '@/src/components/common/Header';
import { SearchBar } from '@/src/components/common/SearchBar';
import { CategoryPills } from '@/src/components/common/CategoryPills';
import {
  CatalogFilterModal,
  type FilterPillOption,
} from '@/src/components/common/CatalogFilterModal';
import { ExperienceCard } from '@/src/components/experiences/ExperienceCard';
import { BookingModal } from '@/src/components/experiences/BookingModal';
import {
  LoadingView,
  ErrorView,
  EmptyView,
} from '@/src/components/common/ApiStateView';
import { useTabBarBottomOffset } from '@/src/components/navigation/CustomTabBar';
import { Experience } from '@/src/types';

type ExperiencePriceRange = 'all' | 'under200' | 'mid' | 'above250';
type ExperienceSortOption = 'popular' | 'rating' | 'priceLow' | 'priceHigh';

const CATEGORIES = [
  'Semua',
  'Workshop Seni',
  'Wisata Adat',
  'Kuliner Tradisi',
  'Alam & Petualangan',
];

const PRICE_OPTIONS: FilterPillOption<ExperiencePriceRange>[] = [
  { label: 'Semua Harga', value: 'all' },
  { label: '< Rp 200rb', value: 'under200' },
  { label: 'Rp 200rb – 250rb', value: 'mid' },
  { label: '> Rp 250rb', value: 'above250' },
];

const SORT_OPTIONS: FilterPillOption<ExperienceSortOption>[] = [
  { label: 'Paling Populer', value: 'popular', icon: 'flame' },
  { label: 'Rating Tertinggi', value: 'rating', icon: 'star' },
  { label: 'Harga Terendah', value: 'priceLow', icon: 'arrow-down' },
  { label: 'Harga Tertinggi', value: 'priceHigh', icon: 'arrow-up' },
];

function matchesPriceRange(price: number, range: ExperiencePriceRange): boolean {
  if (range === 'under200') return price < 200000;
  if (range === 'mid') return price >= 200000 && price <= 250000;
  if (range === 'above250') return price > 250000;
  return true;
}

function filterExperiences(
  items: Experience[],
  category: string,
  priceRange: ExperiencePriceRange,
  query: string
): Experience[] {
  const q = query.trim().toLowerCase();
  return (items || []).filter((exp) => {
    if (!exp) return false;
    if (category !== 'Semua' && exp.category !== category) return false;
    if (!matchesPriceRange(exp.price, priceRange)) return false;
    if (!q) return true;
    const fields = [
      exp.title,
      exp.location,
      exp.city,
      exp.province,
      exp.category,
      exp.guide?.name,
    ];
    return fields.some((field) => (field || '').toLowerCase().includes(q));
  });
}

function sortExperiences(items: Experience[], sortBy: ExperienceSortOption): Experience[] {
  const list = [...items];
  if (sortBy === 'rating') return list.sort((a, b) => b.rating - a.rating);
  if (sortBy === 'priceLow') return list.sort((a, b) => a.price - b.price);
  if (sortBy === 'priceHigh') return list.sort((a, b) => b.price - a.price);
  return list.sort((a, b) => b.reviewCount - a.reviewCount);
}

export default function ExperiencesScreen() {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const {
    experiences,
    isLoading,
    apiError,
    refreshApiData,
  } = useApp();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [priceRange, setPriceRange] = useState<ExperiencePriceRange>('all');
  const [sortBy, setSortBy] = useState<ExperienceSortOption>('popular');

  const [showFilterModal, setShowFilterModal] = useState(false);
  const [tempCategory, setTempCategory] = useState('Semua');
  const [tempPriceRange, setTempPriceRange] = useState<ExperiencePriceRange>('all');
  const [tempSortBy, setTempSortBy] = useState<ExperienceSortOption>('popular');

  const [bookingExperience, setBookingExperience] = useState<Experience | null>(null);
  const tabBarOffset = useTabBarBottomOffset();
  const listRef = useRef<FlatList<Experience> | null>(null);
  useScrollToTop(listRef);

  const filtered = useMemo(() => {
    const matched = filterExperiences(experiences, selectedCategory, priceRange, search);
    return sortExperiences(matched, sortBy);
  }, [experiences, selectedCategory, priceRange, search, sortBy]);

  const tempFilteredCount = useMemo(
    () => filterExperiences(experiences, tempCategory, tempPriceRange, search).length,
    [experiences, tempCategory, tempPriceRange, search]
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

  const isBlockingState =
    (isLoading && (!experiences || experiences.length === 0)) ||
    (!!apiError && (!experiences || experiences.length === 0)) ||
    !experiences ||
    experiences.length === 0;

  const listData = isBlockingState ? [] : filtered;

  const renderExperienceItem = useCallback(
    ({ item }: { item: Experience }) => (
      <ExperienceCard experience={item} onBookPress={setBookingExperience} />
    ),
    []
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <Header />

      <FlatList
        ref={listRef}
        data={listData}
        keyExtractor={(item) => item.id}
        renderItem={renderExperienceItem}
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
          { paddingBottom: tabBarOffset + 24 },
        ]}
        ListHeaderComponent={
          <>
            {/* Title Header */}
            <View style={styles.titleSection}>
              <View style={styles.badge}>
                <Ionicons name="sparkles" size={12} color={Colors.primary} />
                <Text style={styles.badgeText}>Pemandu Lokal Terverifikasi</Text>
              </View>
              <Text style={styles.pageTitle}>Booking Experience</Text>
              <Text style={styles.pageSubtitle}>
                Ikuti lokakarya seni adiluhung dan tur tradisi langsung bersama pemandu
                lokal berlisensi.
              </Text>
            </View>

            {/* Search & Filter */}
            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder="Cari workshop, kota, atau nama pemandu..."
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

            {/* Results Counter */}
            <View style={styles.resultsInfo}>
              <Text style={styles.resultsCount}>
                Menampilkan <Text style={styles.boldText}>{filtered.length}</Text> Pengalaman Budaya
              </Text>
            </View>
          </>
        }
        ListEmptyComponent={
          isLoading && (!experiences || experiences.length === 0) ? (
            <LoadingView message="Memuat data pengalaman budaya..." />
          ) : apiError && (!experiences || experiences.length === 0) ? (
            <ErrorView
              title="Gagal Mengambil Data"
              message={apiError}
              onRetry={refreshApiData}
            />
          ) : !experiences || experiences.length === 0 ? (
            <EmptyView
              title="Belum Ada Pengalaman Budaya"
              subtitle="Katalog tur dan lokakarya budaya belum tersedia dari server."
              onRefresh={refreshApiData}
            />
          ) : (
            <EmptyView
              icon="search-outline"
              title="Tidak Ada Pengalaman Ditemukan"
              subtitle="Coba gunakan kata kunci pencarian lain atau atur ulang filter."
              onRefresh={handleResetAll}
            />
          )
        }
      />

      {/* Filter & Sort Modal */}
      <CatalogFilterModal
        visible={showFilterModal}
        title="Filter Pengalaman"
        subtitle="Saring berdasarkan kategori, harga, dan urutan"
        resultUnit="Pengalaman"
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

      {/* Booking Sheet Modal */}
      <BookingModal
        visible={!!bookingExperience}
        experience={bookingExperience}
        onClose={() => setBookingExperience(null)}
      />
    </SafeAreaView>
  );
}

const createStyles = (Colors: ThemePalette) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 30,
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
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    paddingHorizontal: Spacing.ms,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    alignSelf: 'flex-start',
    marginBottom: Spacing.sm,
  },
  badgeText: {
    color: Colors.primary,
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
  resultsInfo: {
    paddingHorizontal: Spacing.screenGutter,
    marginBottom: Spacing.ms,
  },
  resultsCount: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  boldText: {
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
});
