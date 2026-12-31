import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import {
  ActivityIndicator,
  Platform,
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  Pressable,
  Image,
  Modal,
  TextInput,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useScrollToTop } from 'expo-router';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useAppTheme, ThemePalette } from '@/src/hooks/useAppTheme';
import { useApp } from '@/src/context/AppContext';
import { useTabBarBottomOffset } from '@/src/components/navigation/CustomTabBar';
import { Header } from '@/src/components/common/Header';
import { SearchBar } from '@/src/components/common/SearchBar';
import { CategoryPills } from '@/src/components/common/CategoryPills';
import { InteractiveMap } from '@/src/components/map/InteractiveMap';
import { LokaltripMapView } from '@/components/LokaltripMapView';
import { GemCard } from '@/src/components/map/GemCard';
import { GemDeviceFields } from '@/src/components/map/GemDeviceFields';
import { LocationInfoCard } from '@/components/LocationInfoCard';
import { useLokaltripLocation } from '@/hooks/useLokaltripLocation';
import { calculateDistanceHaversine, formatDistance } from '@/utils/geofencing';
import { HiddenGem, GemCategory, GemDifficulty } from '@/src/types';
import { getRemoteImageSource } from '@/src/utils/imageSource';

export type GemSortOption = 'popular' | 'rating' | 'nearest' | 'name';
export type MapViewMode = 'map' | 'geofence' | 'list';
export type DiscoveryTab = 'nearest' | 'recommended';

const DEFAULT_GEM_IMAGE = 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80';

const REGION_COORDINATES: Record<string, { lat: number; lng: number }> = {
  Sumatera: { lat: 0.5, lng: 101.5 },
  'Bali & Lombok': { lat: -8.5, lng: 115.5 },
  'Nusa Tenggara': { lat: -9.6, lng: 120.0 },
  Sulawesi: { lat: -3.2, lng: 120.0 },
  Jawa: { lat: -7.5, lng: 110.5 },
};

function getDefaultRegionCoordinates(region: string): { lat: number; lng: number } {
  return REGION_COORDINATES[region] ?? { lat: -7.5, lng: 110.5 };
}

function matchesGemQuery(gem: HiddenGem, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  const searchFields = [
    gem.name,
    gem.location,
    gem.city,
    gem.province,
    gem.category,
    gem.bestTime,
    ...(gem.activities || []),
  ];
  return searchFields.some((field) => (field || '').toLowerCase().includes(q));
}

function filterGems(
  gems: HiddenGem[],
  category: string,
  region: string,
  difficulty: string,
  activity: string,
  search: string
): HiddenGem[] {
  const q = search.trim();
  const actLower = activity.toLowerCase();
  return gems.filter((gem) => {
    if (category !== 'Semua' && gem.category !== category) return false;
    if (region !== 'Semua' && gem.region !== region) return false;
    if (difficulty !== 'Semua' && gem.difficulty !== difficulty) return false;
    if (activity !== 'Semua') {
      const hasActivity = (gem.activities || []).some((a) =>
        a.toLowerCase().includes(actLower)
      );
      if (!hasActivity) return false;
    }
    return matchesGemQuery(gem, q);
  });
}

function sortGems(
  gems: HiddenGem[],
  sortBy: GemSortOption,
  distanceMetersMap: Record<string, number>
): HiddenGem[] {
  const list = [...gems];
  if (sortBy === 'nearest') {
    return list.sort((a, b) => {
      const distA = distanceMetersMap[a.id] ?? Number.MAX_SAFE_INTEGER;
      const distB = distanceMetersMap[b.id] ?? Number.MAX_SAFE_INTEGER;
      return distA - distB;
    });
  }
  if (sortBy === 'rating') {
    return list.sort((a, b) => b.rating - a.rating);
  }
  if (sortBy === 'name') {
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }
  return list.sort((a, b) => (b.reviewsCount + b.likesCount) - (a.reviewsCount + a.likesCount));
}

export default function MapScreen() {
  const { colors: Colors, darkMode } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, darkMode), [Colors, darkMode]);
  const { gems, addHiddenGem, isLoading, isOnline, refreshApiData } = useApp();
  const [isFocused, setIsFocused] = useState(true);
  const [isMapReady, setIsMapReady] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => setIsFocused(false);
    }, [])
  );

  // Tunda mount WebView peta 2 frame setelah animasi perpindahan tab dimulai agar transisi tetap mulus
  useEffect(() => {
    if (isMapReady) return;
    let frame2: number | null = null;
    const frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => {
        setIsMapReady(true);
      });
    });
    return () => {
      cancelAnimationFrame(frame1);
      if (frame2 !== null) cancelAnimationFrame(frame2);
    };
  }, [isMapReady]);

  const gps = useLokaltripLocation({ enabled: isFocused });
  const tabBarOffset = useTabBarBottomOffset();
  const listRef = useRef<FlatList<HiddenGem> | null>(null);
  useScrollToTop(listRef);

  const [viewMode, setViewMode] = useState<MapViewMode>('map');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedActivity, setSelectedActivity] = useState('Semua');
  const [selectedRegion, setSelectedRegion] = useState<string>('Semua');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('Semua');
  const [sortBy, setSortBy] = useState<GemSortOption>('popular');
  const [selectedGemId, setSelectedGemId] = useState<string | null>(gems[0]?.id || null);
  const [discoveryTab, setDiscoveryTab] = useState<DiscoveryTab>('nearest');

  // Filter Modal state
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [tempCategory, setTempCategory] = useState('Semua');
  const [tempRegion, setTempRegion] = useState('Semua');
  const [tempDifficulty, setTempDifficulty] = useState('Semua');
  const [tempSort, setTempSort] = useState<GemSortOption>('popular');

  // Form states for contribution
  const [showContributeModal, setShowContributeModal] = useState(false);
  const [contributeSuccess, setContributeSuccess] = useState(false);
  const [newSpotName, setNewSpotName] = useState('');
  const [newSpotCategory, setNewSpotCategory] = useState<GemCategory>('Air Terjun');
  const [newSpotRegion, setNewSpotRegion] = useState<'Jawa' | 'Bali & Lombok' | 'Nusa Tenggara' | 'Sumatera' | 'Sulawesi'>('Jawa');
  const [newSpotLocation, setNewSpotLocation] = useState('');
  const [newSpotCity, setNewSpotCity] = useState('');
  const [newSpotProvince, setNewSpotProvince] = useState('');
  const [newSpotDifficulty, setNewSpotDifficulty] = useState<GemDifficulty>('Sedang');
  const [newSpotTips, setNewSpotTips] = useState('');
  const [useGpsForSpot, setUseGpsForSpot] = useState(false);
  const [spotPhotoUri, setSpotPhotoUri] = useState<string | null>(null);
  const needsGpsFix = useGpsForSpot && (gps.loading || !gps.location || !!gps.error);
  const canSubmit = isOnline && !!newSpotName.trim() && !needsGpsFix;

  const categories = [
    'Semua',
    'Pantai',
    'Pegunungan',
    'Bukit',
    'Air Terjun',
    'Kampung Adat',
    'Hutan & Lembah',
  ];

  const activityFilters: { label: string; value: string; emoji: string }[] = [
    { label: 'Semua Aktivitas', value: 'Semua', emoji: '✨' },
    { label: 'Sunrise', value: 'Sunrise', emoji: '🌅' },
    { label: 'Sunset', value: 'Sunset', emoji: '🌇' },
    { label: 'Camp', value: 'Camp', emoji: '⛺' },
    { label: 'Trekking', value: 'Trekking', emoji: '🥾' },
    { label: 'Snorkeling', value: 'Snorkeling', emoji: '🤿' },
    { label: 'Budaya', value: 'Budaya', emoji: '🏛️' },
  ];

  const regions = [
    'Semua',
    'Jawa',
    'Bali & Lombok',
    'Sumatera',
    'Nusa Tenggara',
    'Sulawesi',
  ];

  const difficulties: { label: string; value: string; hint: string; color: string }[] = [
    { label: 'Semua Tingkat', value: 'Semua', hint: 'Semua jalur akses', color: Colors.textSecondary },
    { label: 'Mudah', value: 'Mudah', hint: 'Jalur santai & ramah pemula', color: '#10B981' },
    { label: 'Sedang', value: 'Sedang', hint: 'Trekking ringan 30-60 menit', color: '#F59E0B' },
    { label: 'Menantang', value: 'Menantang', hint: 'Jalur curam / stamina prima', color: Colors.primary },
  ];

  const sortOptions: { label: string; value: GemSortOption; icon: string }[] = [
    { label: 'Paling Populer', value: 'popular', icon: 'flame' },
    { label: 'Terdekat dari Saya', value: 'nearest', icon: 'navigate' },
    { label: 'Rating Tertinggi', value: 'rating', icon: 'star' },
    { label: 'Nama (A - Z)', value: 'name', icon: 'text' },
  ];

  // Lokasi pengguna untuk ditampilkan sebagai titik biru di peta
  const userMapLocation = useMemo(() => {
    if (!gps.location) return null;
    return {
      latitude: gps.location.latitude,
      longitude: gps.location.longitude,
      accuracy: gps.accuracy,
      address: gps.address,
    };
  }, [gps.location, gps.accuracy, gps.address]);

  // Hitung jarak real-time (meter & label) dari lokasi pengguna ke setiap spot wisata
  const { distanceMetersMap, distanceLabelMap } = useMemo(() => {
    const meters: Record<string, number> = {};
    const labels: Record<string, string> = {};
    if (!gps.location) {
      return { distanceMetersMap: meters, distanceLabelMap: labels };
    }
    gems.forEach((gem) => {
      if (gem.mapCoords) {
        const d = calculateDistanceHaversine(
          gps.location!.latitude,
          gps.location!.longitude,
          gem.mapCoords.lat,
          gem.mapCoords.lng
        );
        meters[gem.id] = d;
        labels[gem.id] = formatDistance(d);
      }
    });
    return { distanceMetersMap: meters, distanceLabelMap: labels };
  }, [gems, gps.location]);

  const filteredGems = useMemo(() => {
    const list = filterGems(
      gems,
      selectedCategory,
      selectedRegion,
      selectedDifficulty,
      selectedActivity,
      search
    );
    return sortGems(list, sortBy, distanceMetersMap);
  }, [
    gems,
    selectedCategory,
    selectedRegion,
    selectedDifficulty,
    selectedActivity,
    search,
    sortBy,
    distanceMetersMap,
  ]);

  // Wisata Terdekat (diurutkan dari jarak GPS terdekat berdasarkan jenis wisata yang dicari)
  const nearestGems = useMemo(() => {
    if (!gps.location) return filteredGems.slice(0, 5);
    return [...filteredGems]
      .sort((a, b) => {
        const distA = distanceMetersMap[a.id] ?? Number.MAX_SAFE_INTEGER;
        const distB = distanceMetersMap[b.id] ?? Number.MAX_SAFE_INTEGER;
        return distA - distB;
      })
      .slice(0, 5);
  }, [filteredGems, gps.location, distanceMetersMap]);

  const nearestGemId = gps.location && nearestGems.length > 0 ? nearestGems[0].id : null;

  // Spot Wisata Rekomendasi (rating & popularitas tertinggi dari jenis wisata yang dicari)
  const recommendedGems = useMemo(() => {
    return [...filteredGems]
      .sort((a, b) => {
        const scoreA = a.rating * 100 + (a.likesCount + a.reviewsCount) * 0.1;
        const scoreB = b.rating * 100 + (b.likesCount + b.reviewsCount) * 0.1;
        return scoreB - scoreA;
      })
      .slice(0, 5);
  }, [filteredGems]);

  const recommendedGemIds = useMemo(
    () => recommendedGems.slice(0, 3).map((g) => g.id),
    [recommendedGems]
  );

  const discoveryItems = discoveryTab === 'nearest' ? nearestGems : recommendedGems;

  // Hitung jumlah spot yang cocok untuk live preview di dalam modal
  const tempFilteredCount = useMemo(() => {
    return filterGems(gems, tempCategory, tempRegion, tempDifficulty, selectedActivity, search).length;
  }, [gems, tempCategory, tempRegion, tempDifficulty, selectedActivity, search]);

  const activeFiltersCount = useMemo(() => {
    return [
      selectedRegion !== 'Semua',
      selectedDifficulty !== 'Semua',
      sortBy !== 'popular',
      selectedCategory !== 'Semua',
      selectedActivity !== 'Semua',
    ].filter(Boolean).length;
  }, [selectedRegion, selectedDifficulty, sortBy, selectedCategory, selectedActivity]);

  const handleOpenFilterModal = () => {
    setTempCategory(selectedCategory);
    setTempRegion(selectedRegion);
    setTempDifficulty(selectedDifficulty);
    setTempSort(sortBy);
    setShowFilterModal(true);
  };

  const handleApplyFilterModal = () => {
    setSelectedCategory(tempCategory);
    setSelectedRegion(tempRegion);
    setSelectedDifficulty(tempDifficulty);
    setSortBy(tempSort);
    setShowFilterModal(false);
  };

  const handleResetAllFilters = () => {
    setSelectedCategory('Semua');
    setSelectedActivity('Semua');
    setSelectedRegion('Semua');
    setSelectedDifficulty('Semua');
    setSortBy('popular');
    setSearch('');
  };

  // Gem aktif yang terpilih: bila ada yang cocok di list filtered, gunakan itu, jika tidak fallback ke item pertama
  const activeGem =
    filteredGems.find((g) => g.id === selectedGemId) ||
    filteredGems[0] ||
    null;

  const handleSelectGemAndScroll = useCallback((gem: HiddenGem) => {
    setSelectedGemId(gem.id);
    setViewMode('map');
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, []);

  const renderGemItem = useCallback(
    ({ item }: { item: HiddenGem }) => (
      <GemCard gem={item} onViewOnMap={handleSelectGemAndScroll} />
    ),
    [handleSelectGemAndScroll]
  );

  const keyExtractor = useCallback((item: HiddenGem) => item.id, []);

  const handleContributeSubmit = () => {
    if (!isOnline) {
      Alert.alert(
        'Perangkat Offline',
        'Koneksi internet diperlukan untuk memproses kontribusi Hidden Gem baru. Silakan hubungkan kembali internet Anda.'
      );
      return;
    }

    if (!canSubmit || contributeSuccess) {
      return;
    }

    const pin = useGpsForSpot && gps.location
      ? { lat: gps.location.latitude, lng: gps.location.longitude }
      : getDefaultRegionCoordinates(newSpotRegion);
    const cover = spotPhotoUri ?? DEFAULT_GEM_IMAGE;

    const createdGem = addHiddenGem({
      name: newSpotName.trim(),
      category: newSpotCategory === 'Semua' ? 'Air Terjun' : newSpotCategory,
      region: newSpotRegion,
      location: newSpotLocation.trim() || 'Lokasi Tersembunyi',
      city: newSpotCity.trim() || 'Nusantara',
      province: newSpotProvince.trim() || 'Indonesia',
      difficulty: newSpotDifficulty,
      bestTime: 'Pagi hari (07:00 - 10:00 WITA)',
      tips: [
        newSpotTips.trim() || 'Gunakan pakaian dan alas kaki yang nyaman.',
        'Selalu bawa kembali sampah Anda ke kota.',
      ],
      etiquette: [
        'Hormati warga desa dan adat istiadat setempat.',
        'Jaga keasrian flora dan fauna sekitar.',
      ],
      mapCoords: {
        ...pin,
        xPercent: 50,
        yPercent: 50,
      },
      image: cover,
      gallery: [cover],
      contributor: {
        name: 'Penjelajah LokalTrip',
        avatar:
          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80',
        badge: 'Kontributor Komunitas',
        date: 'Hari ini',
      },
      description: `Destinasi indah nan tersembunyi di ${newSpotLocation.trim() || 'Indonesia'}. Rekomendasi otentik dari penjelajah komunitas LokalTrip.`,
    });

    setContributeSuccess(true);
    setTimeout(() => {
      setContributeSuccess(false);
      setShowContributeModal(false);
      setNewSpotName('');
      setNewSpotLocation('');
      setNewSpotCity('');
      setNewSpotProvince('');
      setNewSpotTips('');
      setUseGpsForSpot(false);
      setSpotPhotoUri(null);
      if (!filterGems([createdGem], selectedCategory, selectedRegion, selectedDifficulty, selectedActivity, search).length) {
        handleResetAllFilters();
      }
      setSelectedGemId(createdGem.id);
      setViewMode('map');
      listRef.current?.scrollToOffset({ offset: 0, animated: true });
    }, 1200);
  };

  const getSectionTitle = () => {
    if (viewMode === 'geofence') {
      return 'Area Geofence Wisata (Radius 500m)';
    }
    if (viewMode === 'map') {
      return 'Daftar Destinasi Terpilih';
    }
    return 'Semua Hidden Gems';
  };

  // Pada mode Peta & Geofence, tampilkan maksimal 5 kartu destinasi di bawah peta agar scroll tetap ringkas
  const isCompactListMode = viewMode === 'map' || viewMode === 'geofence';
  const displayedGems = useMemo(
    () => (isCompactListMode ? filteredGems.slice(0, 5) : filteredGems),
    [isCompactListMode, filteredGems]
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <Header />

      <FlatList
        ref={listRef}
        data={displayedGems}
        keyExtractor={keyExtractor}
        renderItem={renderGemItem}
        nestedScrollEnabled={true}
        keyboardShouldPersistTaps="handled"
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
        {/* Title & Badge */}
        <View style={styles.titleSection}>
          <View style={styles.headerTopRow}>
            <View style={styles.badge}>
              <Ionicons name="sparkles" size={12} color={Colors.secondary} />
              <Text style={styles.badgeText}>Eksplorasi Komunitas</Text>
            </View>
            <View style={styles.spotCountPill}>
              <Ionicons name="compass-outline" size={13} color={Colors.primary} />
              <Text style={styles.spotCountPillText}>
                {gems.length} Spot Terdaftar
              </Text>
            </View>
          </View>

          <Text style={styles.pageTitle}>Hidden Gems Map</Text>
          <Text style={styles.pageSubtitle}>
            Temukan lokasi rahasia nusantara dengan review, koordinat GPS akurat, dan rute navigasi Google Maps.
          </Text>

          {/* Dedicated Full-Width Responsive Segmented Control */}
          <View style={styles.segmentedControl}>
            <Pressable
              onPress={() => setViewMode('map')}
              style={[
                styles.segmentBtn,
                viewMode === 'map' && styles.segmentBtnActive,
              ]}>
              <Ionicons
                name="map"
                size={14}
                color={viewMode === 'map' ? Colors.primary : Colors.textSecondary}
              />
              <Text
                style={[
                  styles.segmentText,
                  viewMode === 'map' && styles.segmentTextActive,
                ]}>
                Peta
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setViewMode('geofence')}
              style={[
                styles.segmentBtn,
                viewMode === 'geofence' && styles.segmentBtnActive,
              ]}>
              <Ionicons
                name="navigate"
                size={14}
                color={viewMode === 'geofence' ? Colors.primary : Colors.textSecondary}
              />
              <Text
                style={[
                  styles.segmentText,
                  viewMode === 'geofence' && styles.segmentTextActive,
                ]}>
                Geofence
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setViewMode('list')}
              style={[
                styles.segmentBtn,
                viewMode === 'list' && styles.segmentBtnActive,
              ]}>
              <Ionicons
                name="grid"
                size={14}
                color={viewMode === 'list' ? Colors.primary : Colors.textSecondary}
              />
              <Text
                style={[
                  styles.segmentText,
                  viewMode === 'list' && styles.segmentTextActive,
                ]}>
                Daftar
              </Text>
            </Pressable>
          </View>
        </View>

        {/* GPS Geocoding Info Card (Branch: feat/gps-geocoding) */}
        <LocationInfoCard gps={gps} />

        {/* Search Bar with Filter Button and Active Badge */}
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Cari pantai, gunung, sunrise, camp, air terjun..."
          onFilterPress={handleOpenFilterModal}
          filterBadgeCount={activeFiltersCount}
        />

        {/* Category Horizontal Pills */}
        <CategoryPills
          categories={categories}
          activeCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        {/* Quick Activity Filter Strip (Sunrise, Sunset, Camp, Trekking, dll.) */}
        <View style={styles.activityFilterBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.activityFilterScroll}>
            {activityFilters.map((item) => {
              const isActive = selectedActivity === item.value;
              return (
                <Pressable
                  key={item.value}
                  onPress={() => setSelectedActivity(item.value)}
                  style={[
                    styles.activityPill,
                    isActive && styles.activityPillActive,
                  ]}>
                  <Text style={styles.activityPillEmoji}>{item.emoji}</Text>
                  <Text
                    style={[
                      styles.activityPillText,
                      isActive && styles.activityPillTextActive,
                    ]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Active Filter Chips Strip */}
        {activeFiltersCount > 0 && (
          <View style={styles.activeFiltersBar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.activeFiltersScroll}>
              <View style={styles.filterCountIndicator}>
                <Ionicons name="funnel" size={11} color={Colors.primary} />
                <Text style={styles.filterCountIndicatorText}>
                  {filteredGems.length} Spot Cocok
                </Text>
              </View>

              {selectedRegion !== 'Semua' && (
                <Pressable
                  onPress={() => setSelectedRegion('Semua')}
                  style={styles.activeFilterChip}>
                  <Text style={styles.activeFilterChipText}>📍 {selectedRegion}</Text>
                  <Feather name="x" size={12} color={Colors.primary} />
                </Pressable>
              )}

              {selectedDifficulty !== 'Semua' && (
                <Pressable
                  onPress={() => setSelectedDifficulty('Semua')}
                  style={styles.activeFilterChip}>
                  <Text style={styles.activeFilterChipText}>🥾 {selectedDifficulty}</Text>
                  <Feather name="x" size={12} color={Colors.primary} />
                </Pressable>
              )}

              {sortBy !== 'popular' && (
                <Pressable
                  onPress={() => setSortBy('popular')}
                  style={styles.activeFilterChip}>
                  <Text style={styles.activeFilterChipText}>
                    {sortBy === 'nearest'
                      ? '📍 Terdekat dari Saya'
                      : sortBy === 'rating'
                        ? '⭐ Rating Tertinggi'
                        : '🔤 Nama A-Z'}
                  </Text>
                  <Feather name="x" size={12} color={Colors.primary} />
                </Pressable>
              )}

              {selectedCategory !== 'Semua' && (
                <Pressable
                  onPress={() => setSelectedCategory('Semua')}
                  style={styles.activeFilterChip}>
                  <Text style={styles.activeFilterChipText}>🏷️ {selectedCategory}</Text>
                  <Feather name="x" size={12} color={Colors.primary} />
                </Pressable>
              )}

              {selectedActivity !== 'Semua' && (
                <Pressable
                  onPress={() => setSelectedActivity('Semua')}
                  style={styles.activeFilterChip}>
                  <Text style={styles.activeFilterChipText}>✨ Cocok {selectedActivity}</Text>
                  <Feather name="x" size={12} color={Colors.primary} />
                </Pressable>
              )}

              <Pressable
                onPress={handleResetAllFilters}
                style={styles.clearAllBtn}>
                <Text style={styles.clearAllBtnText}>Reset Semua</Text>
              </Pressable>
            </ScrollView>
          </View>
        )}

        {/* Map View Mode */}
        {viewMode === 'map' && (
          <>
            {isMapReady ? (
              <InteractiveMap
                gems={filteredGems}
                selectedGem={activeGem}
                onSelectGem={(gem) => setSelectedGemId(gem.id)}
                userLocation={userMapLocation}
                nearestGemId={nearestGemId}
                recommendedGemIds={recommendedGemIds}
                distanceMap={distanceLabelMap}
                onRequestUserLocation={gps.refreshLocation}
              />
            ) : (
              <View
                style={{
                  height: 300,
                  marginHorizontal: 20,
                  marginBottom: 14,
                  borderRadius: 18,
                  backgroundColor: Colors.surface,
                  borderWidth: 1,
                  borderColor: Colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                }}>
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                  Menyiapkan peta interaktif...
                </Text>
              </View>
            )}

            {/* Highlight Strip: Wisata Terdekat & Spot Rekomendasi */}
            {filteredGems.length > 0 && (
              <View style={styles.discoverySection}>
                <View style={styles.discoveryHeaderRow}>
                  <View style={styles.discoveryTabs}>
                    <Pressable
                      onPress={() => setDiscoveryTab('nearest')}
                      style={[
                        styles.discoveryTabBtn,
                        discoveryTab === 'nearest' && styles.discoveryTabBtnNearest,
                      ]}>
                      <Ionicons
                        name="navigate"
                        size={12}
                        color={discoveryTab === 'nearest' ? '#FFFFFF' : '#059669'}
                      />
                      <Text
                        style={[
                          styles.discoveryTabText,
                          discoveryTab === 'nearest' && styles.discoveryTabTextActive,
                        ]}>
                        Wisata Terdekat
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => setDiscoveryTab('recommended')}
                      style={[
                        styles.discoveryTabBtn,
                        discoveryTab === 'recommended' && styles.discoveryTabBtnRec,
                      ]}>
                      <Ionicons
                        name="star"
                        size={12}
                        color={discoveryTab === 'recommended' ? '#FFFFFF' : '#D97706'}
                      />
                      <Text
                        style={[
                          styles.discoveryTabText,
                          discoveryTab === 'recommended' && styles.discoveryTabTextActive,
                        ]}>
                        Spot Rekomendasi
                      </Text>
                    </Pressable>
                  </View>

                  <Text style={styles.discoveryHint}>
                    {selectedCategory === 'Semua' ? 'Semua jenis' : selectedCategory}
                  </Text>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.discoveryScroll}>
                  {discoveryItems.map((gem, idx) => {
                    const isFocused = activeGem?.id === gem.id;
                    const distLabel = distanceLabelMap[gem.id];
                    return (
                      <Pressable
                        key={`disc-${discoveryTab}-${gem.id}`}
                        onPress={() => setSelectedGemId(gem.id)}
                        style={[
                          styles.discoveryCard,
                          isFocused && styles.discoveryCardActive,
                        ]}>
                        <View style={styles.discoveryImgWrap}>
                          <Image
                            source={getRemoteImageSource(gem.image)}
                            style={styles.discoveryImg}
                            resizeMode="cover"
                          />
                          <View
                            style={[
                              styles.discoveryRankPill,
                              discoveryTab === 'nearest'
                                ? styles.discoveryRankNearest
                                : styles.discoveryRankRec,
                            ]}>
                            <Text style={styles.discoveryRankText}>
                              {discoveryTab === 'nearest'
                                ? idx === 0
                                  ? 'Terdekat'
                                  : `#${idx + 1}`
                                : `★ ${gem.rating.toFixed(1)}`}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.discoveryCardBody}>
                          <Text style={styles.discoveryCategory} numberOfLines={1}>
                            {gem.category}
                          </Text>
                          <Text style={styles.discoveryTitle} numberOfLines={1}>
                            {gem.name}
                          </Text>
                          <View style={styles.discoveryMetaRow}>
                            <Ionicons
                              name={distLabel ? 'navigate-outline' : 'location-outline'}
                              size={11}
                              color={distLabel ? '#059669' : Colors.textSecondary}
                            />
                            <Text
                              style={[
                                styles.discoveryMetaText,
                                distLabel && styles.discoveryDistText,
                              ]}
                              numberOfLines={1}>
                              {distLabel || gem.city}
                            </Text>
                          </View>
                        </View>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            )}
          </>
        )}

        {/* Geofence Map View Mode (Task 02 & Task 03B) */}
        {viewMode === 'geofence' && (
          <View style={styles.geofenceContainer}>
            <LokaltripMapView
              userLatitude={gps.location?.latitude ?? null}
              userLongitude={gps.location?.longitude ?? null}
              onEnterGeofence={(zone) => {
                console.log('[Geofence] Pengguna MASUK ke area wisata:', zone.name);
              }}
              onExitGeofence={(zone) => {
                console.log('[Geofence] Pengguna KELUAR dari area wisata:', zone.name);
              }}
            />
          </View>
        )}

        {/* List Section Header */}
        <View style={styles.listSection}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleWrapper}>
              <Text style={styles.sectionTitle} numberOfLines={1}>
                {getSectionTitle()}
              </Text>
              <Text style={styles.sectionCount}>
                Menampilkan {displayedGems.length} dari {gems.length} destinasi
              </Text>
            </View>
            {isCompactListMode && filteredGems.length > 5 && (
              <Pressable onPress={() => setViewMode('list')} hitSlop={8}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.primary }}>
                  Lihat Semua →
                </Text>
              </Pressable>
            )}
          </View>
        </View>
          </>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="search-outline" size={30} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>Tidak ada destinasi ditemukan</Text>
            <Text style={styles.emptySubtitle}>
              Tidak ditemukan spot dengan kriteria filter saat ini. Coba sesuaikan wilayah atau atur ulang filter.
            </Text>
            <Pressable
              onPress={handleResetAllFilters}
              style={styles.emptyResetBtn}>
              <Ionicons name="refresh" size={13} color="#FFF" />
              <Text style={styles.emptyResetBtnText}>Reset Semua Filter</Text>
            </Pressable>
          </View>
        }
        ListFooterComponent={
          <View style={styles.contributeCard}>
            <View style={styles.contributeIconCircle}>
              <Ionicons name="camera" size={28} color="#FFF" />
            </View>
            <View style={styles.contributeTextCol}>
              <Text style={styles.contributeTitle}>
                Punya Rekomendasi Spot Rahasia?
              </Text>
              <Text style={styles.contributeDesc}>
                Bagikan destinasi tersembunyi yang Anda temukan untuk langsung disematkan di peta komunitas penjelajah.
              </Text>
              <Pressable
                onPress={() => setShowContributeModal(true)}
                style={({ pressed }) => [
                  styles.contributeBtn,
                  pressed && styles.btnPressed,
                ]}>
                <Feather name="plus" size={14} color="#FFF" />
                <Text style={styles.contributeBtnText}>Bagikan Hidden Gem</Text>
              </Pressable>
            </View>
          </View>
        }
      />

      {/* Contribution Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showContributeModal}
        onRequestClose={() => setShowContributeModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Bagikan Hidden Gem</Text>
              <Pressable
                onPress={() => setShowContributeModal(false)}
                hitSlop={8}>
                <Feather name="x" size={20} color={Colors.textSecondary} />
              </Pressable>
            </View>

            {contributeSuccess ? (
              <View style={styles.modalSuccessBox}>
                <Ionicons
                  name="checkmark-circle"
                  size={54}
                  color={Colors.success}
                />
                <Text style={styles.modalSuccessTitle}>
                  Berhasil Ditambahkan!
                </Text>
                <Text style={styles.modalSuccessDesc}>
                  Destinasi Anda sudah ditambahkan ke peta LokalTrip untuk sesi ini.
                </Text>
              </View>
            ) : (
              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={styles.modalScroll}>
                <View style={styles.modalForm}>
                  <Text style={styles.inputLabel}>Nama Destinasi Rahasia *</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="Contoh: Danau Toska Lembah Napu"
                    value={newSpotName}
                    onChangeText={setNewSpotName}
                  />

                  <Text style={styles.inputLabel}>Kategori</Text>
                  <View style={styles.chipRow}>
                    {(['Pantai', 'Pegunungan', 'Bukit', 'Air Terjun', 'Kampung Adat', 'Hutan & Lembah'] as GemCategory[]).map((cat) => (
                      <Pressable
                        key={cat}
                        onPress={() => setNewSpotCategory(cat)}
                        style={[
                          styles.chip,
                          newSpotCategory === cat && styles.chipActive,
                        ]}>
                        <Text
                          style={[
                            styles.chipText,
                            newSpotCategory === cat && styles.chipTextActive,
                          ]}>
                          {cat}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Text style={styles.inputLabel}>Wilayah Kepulauan</Text>
                  <View style={styles.chipRow}>
                    {(['Jawa', 'Sumatera', 'Bali & Lombok', 'Nusa Tenggara', 'Sulawesi'] as const).map((reg) => (
                      <Pressable
                        key={reg}
                        onPress={() => setNewSpotRegion(reg)}
                        style={[
                          styles.chip,
                          newSpotRegion === reg && styles.chipActive,
                        ]}>
                        <Text
                          style={[
                            styles.chipText,
                            newSpotRegion === reg && styles.chipTextActive,
                          ]}>
                          {reg}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  {showContributeModal && (
                    <GemDeviceFields
                      gps={gps}
                      region={newSpotRegion}
                      useGps={useGpsForSpot}
                      onUseGpsChange={setUseGpsForSpot}
                      photoUri={spotPhotoUri}
                      onPhotoChange={setSpotPhotoUri}
                    />
                  )}
                  <Text style={styles.inputLabel}>Lokasi (Kecamatan / Tempat)</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="Contoh: Desa Tanggedu, Kanatang"
                    value={newSpotLocation}
                    onChangeText={setNewSpotLocation}
                  />

                  <View style={styles.modalRowInputs}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.inputLabel}>Kabupaten / Kota</Text>
                      <TextInput
                        style={styles.modalInput}
                        placeholder="Contoh: Sumba Timur"
                        value={newSpotCity}
                        onChangeText={setNewSpotCity}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.inputLabel}>Provinsi</Text>
                      <TextInput
                        style={styles.modalInput}
                        placeholder="Contoh: NTT"
                        value={newSpotProvince}
                        onChangeText={setNewSpotProvince}
                      />
                    </View>
                  </View>

                  <Text style={styles.inputLabel}>Tingkat Kesulitan Trek</Text>
                  <View style={styles.chipRow}>
                    {(['Mudah', 'Sedang', 'Menantang'] as GemDifficulty[]).map((diff) => (
                      <Pressable
                        key={diff}
                        onPress={() => setNewSpotDifficulty(diff)}
                        style={[
                          styles.chip,
                          newSpotDifficulty === diff && styles.chipActive,
                        ]}>
                        <Text
                          style={[
                            styles.chipText,
                            newSpotDifficulty === diff && styles.chipTextActive,
                          ]}>
                          {diff}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Text style={styles.inputLabel}>Tips & Waktu Terbaik Berkunjung</Text>
                  <TextInput
                    style={[styles.modalInput, styles.modalInputArea]}
                    placeholder="Contoh: Datang saat musim kemarau jam 7 pagi..."
                    multiline
                    numberOfLines={3}
                    value={newSpotTips}
                    onChangeText={setNewSpotTips}
                  />

                  <Pressable
                    onPress={handleContributeSubmit}
                    accessibilityRole="button"
                    disabled={!canSubmit}
                    style={[
                      styles.submitContributeBtn,
                      !canSubmit && styles.submitContributeBtnDisabled,
                    ]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons
                        name={isOnline ? 'earth' : 'cloud-offline-outline'}
                        size={16}
                        color="#FFF"
                      />
                      <Text style={styles.submitContributeText}>
                        {isOnline ? 'Semayamkan di Peta' : 'Offline - Butuh Koneksi Internet'}
                      </Text>
                    </View>
                  </Pressable>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Dedicated Filter Bottom Sheet / Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showFilterModal}
        onRequestClose={() => setShowFilterModal(false)}>
        <View style={styles.filterModalOverlay}>
          <Pressable
            style={styles.filterModalBackdropDismiss}
            onPress={() => setShowFilterModal(false)}
          />
          <View style={styles.filterModalSheet}>
            {/* Modal Drag Handle */}
            <View style={styles.filterModalHandle} />

            {/* Modal Header */}
            <View style={styles.filterModalHeader}>
              <View>
                <Text style={styles.filterModalTitle}>Filter Hidden Gems</Text>
                <Text style={styles.filterModalSubtitle}>
                  Sesuaikan preferensi penjelajahan destinasi
                </Text>
              </View>
              <Pressable
                onPress={() => setShowFilterModal(false)}
                hitSlop={8}
                style={styles.filterModalCloseBtn}>
                <Feather name="x" size={18} color={Colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.filterModalScrollContent}>
              {/* Section 1: Wilayah / Pulau */}
              <View style={styles.filterSection}>
                <View style={styles.filterSectionHeader}>
                  <Ionicons name="earth" size={16} color={Colors.primary} />
                  <Text style={styles.filterSectionTitle}>Wilayah / Pulau</Text>
                </View>
                <View style={styles.filterPillsRow}>
                  {regions.map((reg) => {
                    const isSel = tempRegion === reg;
                    return (
                      <Pressable
                        key={reg}
                        onPress={() => setTempRegion(reg)}
                        style={[
                          styles.filterOptionPill,
                          isSel && styles.filterOptionPillActive,
                        ]}>
                        <Text
                          style={[
                            styles.filterOptionText,
                            isSel && styles.filterOptionTextActive,
                          ]}>
                          {reg}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Section 2: Tingkat Akses / Trekking */}
              <View style={styles.filterSection}>
                <View style={styles.filterSectionHeader}>
                  <Ionicons name="trail-sign" size={16} color={Colors.primary} />
                  <Text style={styles.filterSectionTitle}>Tingkat Akses & Jalur</Text>
                </View>
                <View style={styles.difficultyGrid}>
                  {difficulties.map((diff) => {
                    const isSel = tempDifficulty === diff.value;
                    return (
                      <Pressable
                        key={diff.value}
                        onPress={() => setTempDifficulty(diff.value)}
                        style={[
                          styles.difficultyCard,
                          isSel && styles.difficultyCardActive,
                        ]}>
                        <View style={styles.difficultyCardTop}>
                          <View
                            style={[
                              styles.diffDot,
                              { backgroundColor: diff.color },
                            ]}
                          />
                          <Text
                            style={[
                              styles.difficultyCardTitle,
                              isSel && styles.difficultyCardTitleActive,
                            ]}>
                            {diff.label}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.difficultyCardHint,
                            isSel && styles.difficultyCardHintActive,
                          ]}>
                          {diff.hint}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Section 3: Kategori Destinasi */}
              <View style={styles.filterSection}>
                <View style={styles.filterSectionHeader}>
                  <Ionicons name="grid" size={16} color={Colors.primary} />
                  <Text style={styles.filterSectionTitle}>Kategori Wisata</Text>
                </View>
                <View style={styles.filterPillsRow}>
                  {categories.map((cat) => {
                    const isSel = tempCategory === cat;
                    return (
                      <Pressable
                        key={cat}
                        onPress={() => setTempCategory(cat)}
                        style={[
                          styles.filterOptionPill,
                          isSel && styles.filterOptionPillActive,
                        ]}>
                        <Text
                          style={[
                            styles.filterOptionText,
                            isSel && styles.filterOptionTextActive,
                          ]}>
                          {cat}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Section 4: Urutkan Hasil */}
              <View style={styles.filterSection}>
                <View style={styles.filterSectionHeader}>
                  <Ionicons name="swap-vertical" size={16} color={Colors.primary} />
                  <Text style={styles.filterSectionTitle}>Urutkan Berdasarkan</Text>
                </View>
                <View style={styles.filterPillsRow}>
                  {sortOptions.map((s) => {
                    const isSel = tempSort === s.value;
                    return (
                      <Pressable
                        key={s.value}
                        onPress={() => setTempSort(s.value)}
                        style={[
                          styles.filterOptionPill,
                          isSel && styles.filterOptionPillActive,
                        ]}>
                        <Ionicons
                          name={s.icon as any}
                          size={13}
                          color={isSel ? '#FFF' : Colors.textSecondary}
                        />
                        <Text
                          style={[
                            styles.filterOptionText,
                            isSel && styles.filterOptionTextActive,
                          ]}>
                          {s.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </ScrollView>

            {/* Modal Bottom Action Bar */}
            <View style={styles.filterModalFooter}>
              <Pressable
                onPress={() => {
                  setTempCategory('Semua');
                  setTempRegion('Semua');
                  setTempDifficulty('Semua');
                  setTempSort('popular');
                }}
                style={styles.filterResetBtn}>
                <Text style={styles.filterResetBtnText}>Reset</Text>
              </Pressable>

              <Pressable
                onPress={handleApplyFilterModal}
                style={styles.filterApplyBtn}>
                <Text style={styles.filterApplyBtnText}>
                  Terapkan Filter ({tempFilteredCount} Spot)
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (Colors: ThemePalette, darkMode: boolean) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  titleSection: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.secondaryLight,
    borderWidth: 1,
    borderColor: Colors.secondaryBorder,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    color: Colors.secondary,
    fontSize: 12,
    fontWeight: '700',
  },
  spotCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.oceanLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.oceanBorder,
  },
  spotCountPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.ocean,
  },
  pageTitle: {
    fontSize: 24,
    lineHeight: 32,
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
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 3,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 9,
  },
  segmentBtnActive: {
    backgroundColor: Colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  segmentTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  listSection: {
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  sectionTitleWrapper: {
    flex: 1,
    minWidth: 0,
    marginRight: 10,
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
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 10,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  contributeCard: {
    marginHorizontal: 20,
    marginTop: 14,
    marginBottom: 24,
    backgroundColor: Colors.secondary,
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  contributeIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contributeTextCol: {
    flex: 1,
  },
  contributeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFF',
    marginBottom: 4,
  },
  contributeDesc: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 16,
    marginBottom: 10,
  },
  contributeBtn: {
    backgroundColor: Colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  btnPressed: {
    opacity: 0.8,
  },
  contributeBtnText: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '700',
  },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: 22,
    padding: 18,
    maxHeight: '85%',
  },
  modalScroll: {
    maxHeight: 460,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  modalForm: {
    gap: 10,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 2,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: Colors.text,
    backgroundColor: Colors.surfaceSubtle,
  },
  modalRowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFF',
    fontWeight: '700',
  },
  modalInputArea: {
    height: 65,
    textAlignVertical: 'top',
  },
  submitContributeBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitContributeBtnDisabled: {
    backgroundColor: '#9CA3AF',
  },
  submitContributeText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  modalSuccessBox: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  modalSuccessTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 12,
    marginBottom: 6,
  },
  modalSuccessDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },

  // Active Filter Strip
  activeFiltersBar: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  activeFiltersScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterCountIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterCountIndicatorText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  activeFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: darkMode ? Colors.border : '#FCA5A5',
  },
  activeFilterChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  clearAllBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: Colors.surfaceSubtle,
  },
  clearAllBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },

  // Empty State
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  emptyResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  emptyResetBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },

  // Filter Sheet Modal
  filterModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  filterModalBackdropDismiss: {
    flex: 1,
  },
  filterModalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 10,
    paddingBottom: 24,
    paddingHorizontal: 20,
    maxHeight: '82%',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  filterModalHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 12,
  },
  filterModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  filterModalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  filterModalSubtitle: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  filterModalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterModalScrollContent: {
    paddingBottom: 16,
    gap: 18,
  },
  filterSection: {
    gap: 8,
  },
  filterSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  filterSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  filterPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  filterOptionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterOptionPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterOptionText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterOptionTextActive: {
    color: '#FFF',
    fontWeight: '700',
  },
  difficultyGrid: {
    gap: 6,
  },
  difficultyCard: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  difficultyCardActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  difficultyCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  diffDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  difficultyCardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  difficultyCardTitleActive: {
    color: Colors.primary,
  },
  difficultyCardHint: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginLeft: 16,
  },
  difficultyCardHintActive: {
    color: Colors.text,
  },
  filterModalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  filterResetBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterResetBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  filterApplyBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
  },
  filterApplyBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFF',
  },
  geofenceContainer: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },

  // Wisata Terdekat & Spot Rekomendasi Strip
  discoverySection: {
    marginBottom: 20,
  },
  discoveryHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 10,
    gap: 8,
  },
  discoveryTabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  discoveryTabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  discoveryTabBtnNearest: {
    backgroundColor: '#059669',
    borderColor: '#059669',
  },
  discoveryTabBtnRec: {
    backgroundColor: '#D97706',
    borderColor: '#D97706',
  },
  discoveryTabText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.text,
  },
  discoveryTabTextActive: {
    color: '#FFFFFF',
  },
  discoveryHint: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  discoveryScroll: {
    paddingHorizontal: 20,
    gap: 10,
  },
  discoveryCard: {
    width: 162,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  discoveryCardActive: {
    borderColor: Colors.primary,
    backgroundColor: darkMode ? Colors.surfaceSubtle : '#FFFBF9',
  },
  discoveryImgWrap: {
    width: '100%',
    height: 82,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: Colors.surfaceSubtle,
  },
  discoveryImg: {
    width: '100%',
    height: '100%',
  },
  discoveryRankPill: {
    position: 'absolute',
    top: 6,
    left: 6,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 10,
  },
  discoveryRankNearest: {
    backgroundColor: 'rgba(5, 150, 105, 0.92)',
  },
  discoveryRankRec: {
    backgroundColor: 'rgba(217, 119, 6, 0.92)',
  },
  discoveryRankText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  discoveryCardBody: {
    padding: 9,
  },
  discoveryCategory: {
    fontSize: 9.5,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: 2,
  },
  discoveryTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 4,
  },
  discoveryMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  discoveryMetaText: {
    fontSize: 10.5,
    color: Colors.textSecondary,
    flex: 1,
  },
  discoveryDistText: {
    color: '#059669',
    fontWeight: '700',
  },

  // Quick Activity Filter Strip
  activityFilterBar: {
    marginBottom: 12,
    marginTop: -4,
  },
  activityFilterScroll: {
    paddingHorizontal: 20,
    gap: 8,
  },
  activityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  activityPillActive: {
    backgroundColor: Colors.oceanLight,
    borderColor: Colors.ocean,
  },
  activityPillEmoji: {
    fontSize: 12,
  },
  activityPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  activityPillTextActive: {
    color: Colors.ocean,
  },
});
