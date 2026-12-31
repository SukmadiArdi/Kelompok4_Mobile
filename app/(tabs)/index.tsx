import React, { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useScrollToTop } from 'expo-router';
import { useColorScheme } from '@/components/useColorScheme';
import {
  BorderRadius,
  Spacing,
  TouchTarget,
  Typography,
  getThemeColors,
  isDarkTheme,
} from '@/src/constants/Theme';
import type { ThemePalette } from '@/src/hooks/useAppTheme';
import { useApp } from '@/src/context/AppContext';
import { useAuth } from '@/src/context/AuthContext';
import { Header } from '@/src/components/common/Header';
import { SearchBar } from '@/src/components/common/SearchBar';
import { TactilePressable } from '@/src/components/common/TactilePressable';
import { ExperienceCard } from '@/src/components/experiences/ExperienceCard';
import { GemCard } from '@/src/components/map/GemCard';
import { ProductCard } from '@/src/components/store/ProductCard';
import { BookingModal } from '@/src/components/experiences/BookingModal';
import {
  LoadingView,
  ErrorView,
  EmptyView,
} from '@/src/components/common/ApiStateView';
import { DestinationWeatherCard } from '@/src/components/weather/DestinationWeatherCard';
import { getWeatherDestinations } from '@/src/services/weatherService';
import { useTabBarBottomOffset } from '@/src/components/navigation/CustomTabBar';
import { useLokaltripLocation } from '@/hooks/useLokaltripLocation';
import { Experience, NusantaraDestinationPoint } from '@/src/types';
import { externalStyles } from '@/src/constants/styles';

// =========================================================================
// [MODUL 1 - 5.5. TYPE & INTERFACE]
// =========================================================================
interface QuickStatItem {
  id: string;
  label: string;
  count: number;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}

export default function HomeScreen() {
  const systemScheme = useColorScheme();
  const {
    experiences,
    gems,
    products,
    isLoading,
    apiError,
    refreshApiData,
    userPreferences,
  } = useApp();
  const { user, isAuthenticated } = useAuth();
  const gps = useLokaltripLocation({ watch: false });
  const weatherDestinations = useMemo(() => getWeatherDestinations(gems), [gems]);

  // Titik cuaca lokasi terkini (dibulatkan ke 2 desimal ~1,1 km agar tidak spam API saat GPS bergeser kecil)
  const currentWeatherLocation = useMemo<NusantaraDestinationPoint | null>(() => {
    if (!gps.location) return null;
    const roundedLat = Number(gps.location.latitude.toFixed(2));
    const roundedLng = Number(gps.location.longitude.toFixed(2));
    let label = 'Lokasi Saya';
    if (
      gps.address &&
      !gps.address.startsWith('Alamat ') &&
      !gps.address.startsWith('Gagal ')
    ) {
      const parts = gps.address
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      // Ambil nama kota / kecamatan paling informatif (biasanya komponen ke-2 dari belakang)
      label = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
    }
    return {
      id: 'current-gps-location',
      name: label,
      region: 'Lokasi Terkini',
      lat: roundedLat,
      lng: roundedLng,
    };
  }, [gps.location, gps.address]);

  const themeColors = useMemo(
    () => getThemeColors(userPreferences.theme, systemScheme),
    [userPreferences.theme, systemScheme]
  );
  const Colors = themeColors;
  const darkMode = isDarkTheme(userPreferences.theme, systemScheme);
  const styles = useMemo(() => createStyles(themeColors, darkMode), [themeColors, darkMode]);
  const tabBarOffset = useTabBarBottomOffset();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useScrollToTop(scrollRef);

  const [search, setSearch] = useState('');
  const [selectedExpForBooking, setSelectedExpForBooking] = useState<Experience | null>(null);

  const handleRefresh = async () => {
    await Promise.all([refreshApiData(), gps.refreshLocation()]);
  };

  const quickStats: QuickStatItem[] = [
    { id: 'stat-exp', label: 'Pengalaman', count: experiences.length, icon: 'compass', color: Colors.primary },
    { id: 'stat-gem', label: 'Hidden Gems', count: gems.length, icon: 'map', color: Colors.secondary },
    { id: 'stat-prod', label: 'Karya Budaya', count: products.length, icon: 'basket', color: Colors.accent },
  ];

  
  const renderStatPill = (item: QuickStatItem) => {
    return (
      <View
        key={item.id}
        style={[
          externalStyles.badge,
          {
            backgroundColor: Colors.surface,
            borderWidth: 1,
            borderColor: Colors.border,
            paddingVertical: 6,
            paddingHorizontal: 12,
            marginRight: 8,
          },
        ]}>
        <Ionicons name={item.icon} size={14} color={item.color} />
        <Text
          style={[
            externalStyles.badgeText, // External Style
            { color: Colors.text, marginLeft: 6, fontSize: 12 }, // Inline Style
          ]}>
          {item.label}:{' '}
          <Text style={{ fontWeight: '700', color: item.color }}>{item.count}</Text>
        </Text>
      </View>
    );
  };

  // Filter based on trimmed search query across key fields (memoized to avoid recomputation on scroll/focus)
  const searchQuery = search.trim().toLowerCase();

  const filteredExperiences = useMemo(() => {
    return (experiences || []).filter((e) => {
      if (!e) return false;
      if (!searchQuery) return true;
      const fields = [e.title, e.location, e.city, e.province, e.category, e.guide?.name];
      return fields.some((field) => (field || '').toLowerCase().includes(searchQuery));
    });
  }, [experiences, searchQuery]);

  const filteredGems = useMemo(() => {
    return (gems || []).filter((g) => {
      if (!g) return false;
      if (!searchQuery) return true;
      const fields = [g.name, g.location, g.city, g.province, g.category];
      return fields.some((field) => (field || '').toLowerCase().includes(searchQuery));
    });
  }, [gems, searchQuery]);

  // Show top 10 highlight gems on Home carousel when not searching (all 36 live in Jelajah Map)
  const homePreviewGems = useMemo(
    () => (searchQuery ? filteredGems : filteredGems.slice(0, 10)),
    [filteredGems, searchQuery]
  );

  const filteredProducts = useMemo(() => {
    return (products || []).filter((p) => {
      if (!p) return false;
      if (!searchQuery) return true;
      const fields = [
        p.name,
        p.category,
        p.artisan?.name,
        p.artisan?.village,
        p.artisan?.city,
        p.artisan?.province,
      ];
      return fields.some((field) => (field || '').toLowerCase().includes(searchQuery));
    });
  }, [products, searchQuery]);

  const totalSearchMatches =
    filteredExperiences.length + filteredGems.length + filteredProducts.length;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: themeColors.background }]}>
      <Header />
      
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={handleRefresh}
            colors={[themeColors.primary]}
            tintColor={themeColors.primary}
          />
        }
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: tabBarOffset + 24 },
        ]}>
        {/* Global User State Sync Card (Home <-> Profile <-> Settings) */}
        <View
          style={[
            styles.userSyncCard,
            { backgroundColor: themeColors.surface, borderColor: themeColors.border },
          ]}>
          <Pressable
            onPress={() => router.push('/(tabs)/profile')}
            style={({ pressed }) => [styles.userSyncMain, pressed && { opacity: 0.8 }]}
            accessibilityLabel="Buka Profil Saya">
            {isAuthenticated && user?.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.userSyncAvatar} />
            ) : (
              <View
                style={[
                  styles.userSyncAvatarFallback,
                  { backgroundColor: themeColors.primaryLight },
                ]}>
                <Ionicons
                  name={isAuthenticated ? 'person' : 'person-outline'}
                  size={20}
                  color={themeColors.primary}
                />
              </View>
            )}
            <View style={styles.userSyncInfo}>
              <View style={styles.userSyncNameRow}>
                <Text
                  style={[styles.userSyncGreeting, { color: themeColors.text }]}
                  numberOfLines={1}>
                  Halo, {isAuthenticated && user ? user.name : 'Penjelajah Tamu'}!
                </Text>
                <View style={styles.userSyncStatusPill}>
                  <Text style={styles.userSyncStatusText}>
                    {isAuthenticated ? 'Aktif' : 'Tamu'}
                  </Text>
                </View>
              </View>
              <Text
                style={[styles.userSyncMeta, { color: themeColors.textSecondary }]}
                numberOfLines={1}>
                {isAuthenticated && user
                  ? `${user.email} · Tema: ${darkMode ? 'Gelap' : 'Terang'}`
                  : 'Ketuk untuk masuk atau kelola profil'}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={themeColors.textMuted}
            />
          </Pressable>
        </View>

        {/* Hero Banner */}
        <View style={styles.heroCard}>
          <View style={styles.heroTextContent}>
            <View style={styles.heroBadge}>
              <Ionicons name="sparkles" size={12} color={Colors.accent} />
              <Text style={styles.heroBadgeText}>Otentik & Berkelanjutan</Text>
            </View>
            <Text style={styles.heroTitle}>
              Jelajahi Jiwa{' '}
              <Text style={{ color: Colors.accent }}>Nusantara</Text>
            </Text>
            <Text style={styles.heroSubtitle}>
              Tur budaya dengan pemandu lokal, temukan permata tersembunyi, dan
              dukung langsung pengrajin tradisi.
            </Text>
          </View>
          <Image
            source={{
              uri: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=500&auto=format&fit=crop&q=80',
            }}
            style={styles.heroImage}
          />
        </View>

        {/* Search Bar (pencarian cepat lintas-katalog tanpa tombol filter duplikat) */}
        <View style={styles.searchWrapper}>
          <SearchBar
            value={search}
            onChangeText={setSearch}
            placeholder="Cari kelas batik, air terjun rahasia, tenun..."
            showFilter={false}
          />
          {searchQuery.length > 0 && (
            <View style={styles.searchSummaryRow}>
              <Text style={styles.searchSummaryText}>
                Ditemukan{' '}
                <Text style={styles.searchSummaryCount}>{totalSearchMatches}</Text> hasil
                untuk &ldquo;{search.trim()}&rdquo;
              </Text>
              <Pressable onPress={() => setSearch('')} hitSlop={8}>
                <Text style={styles.searchClearLink}>Hapus</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* API Error Feedback Banner if initial load failed */}
        {apiError && experiences.length === 0 && gems.length === 0 && products.length === 0 && (
          <ErrorView
            title="Data belum bisa diperbarui"
            message={apiError}
            onRetry={handleRefresh}
          />
        )}

        {/* Quick Stats Pill Carousel */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statsScrollContent}>
          {quickStats.map((stat) => renderStatPill(stat))}
        </ScrollView>

        {/* 3 Main Features Access Hub */}
        <View style={styles.featuresHub}>
          <Text style={styles.hubTitle}>Jelajahi LokalTrip</Text>

          <View style={styles.featureCardsRow}>
            {/* Feature 1: Booking Experience */}
            <TactilePressable
              onPress={() => router.push('/experiences')}
              scaleTo={0.98}
              haptic="light"
              style={[
                styles.featureCard,
                {
                  backgroundColor: Colors.primaryLight,
                  borderColor: Colors.primaryBorder,
                },
              ]}>
              <View style={[styles.featureIconBox, { backgroundColor: Colors.primary }]}>
                <Ionicons name="calendar" size={20} color={Colors.onPrimary} />
              </View>
              <Text style={styles.featureCardTitle}>Booking Experience</Text>
              <Text style={styles.featureCardDesc}>
                Wisata budaya & workshop dengan pemandu lokal
              </Text>
              <View style={styles.featureBadgeRow}>
                <Text style={[styles.featureLink, { color: Colors.primary }]}>
                  Pesan Tur
                </Text>
                <Feather name="arrow-right" size={14} color={Colors.primary} />
              </View>
            </TactilePressable>

            {/* Feature 2: Hidden Gems Map */}
            <TactilePressable
              onPress={() => router.push('/map')}
              scaleTo={0.98}
              haptic="light"
              style={[
                styles.featureCard,
                {
                  backgroundColor: Colors.secondaryLight,
                  borderColor: Colors.secondaryBorder,
                },
              ]}>
              <View style={[styles.featureIconBox, { backgroundColor: Colors.secondary }]}>
                <Ionicons name="map" size={20} color={Colors.onSecondary} />
              </View>
              <Text style={styles.featureCardTitle}>Hidden Gems Map</Text>
              <Text style={styles.featureCardDesc}>
                Peta lokasi rahasia, tips, dan foto penjelajah
              </Text>
              <View style={styles.featureBadgeRow}>
                <Text style={[styles.featureLink, { color: Colors.secondary }]}>
                  Buka Peta
                </Text>
                <Feather name="arrow-right" size={14} color={Colors.secondary} />
              </View>
            </TactilePressable>

            {/* Feature 3: Artisan Store */}
            <TactilePressable
              onPress={() => router.push('/store')}
              scaleTo={0.98}
              haptic="light"
              style={[
                styles.featureCard,
                {
                  backgroundColor: Colors.accentLight,
                  borderColor: Colors.accentBorder,
                },
              ]}>
              <View style={[styles.featureIconBox, { backgroundColor: Colors.accent }]}>
                <Feather name="shopping-bag" size={20} color={Colors.onAccent} />
              </View>
              <Text style={styles.featureCardTitle}>Artisan Store</Text>
              <Text style={styles.featureCardDesc}>
                Marketplace kerajinan & cerita maestro pengrajin
              </Text>
              <View style={styles.featureBadgeRow}>
                <Text style={[styles.featureLink, { color: Colors.accentText }]}>
                  Belanja Karya
                </Text>
                <Feather name="arrow-right" size={14} color={Colors.accentText} />
              </View>
            </TactilePressable>
          </View>
        </View>

        {/* Live Weather Widget (Modul 3: External API + GPS Lokasi Terkini) */}
        <DestinationWeatherCard
          destinations={weatherDestinations}
          currentLocation={currentWeatherLocation}
          onRequestCurrentLocation={gps.refreshLocation}
        />

        {/* Section 1: Booking Experience Highlights */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.sectionTitle}>Wisata Budaya & Workshop</Text>
              <Text style={styles.sectionSubtitle}>
                Pengalaman otentik didampingi pemandu berlisensi
              </Text>
            </View>
            <TactilePressable
              onPress={() => router.push('/experiences')}
              haptic="selection"
              hitSlop={TouchTarget.hitSlopMedium}>
              <Text style={styles.seeAllText}>Lihat Semua</Text>
            </TactilePressable>
          </View>

          {isLoading && experiences.length === 0 ? (
            <LoadingView message="Memuat pengalaman budaya..." />
          ) : filteredExperiences.length === 0 ? (
            searchQuery.length > 0 ? (
              <EmptyView
                icon="search-outline"
                title="Pengalaman Tidak Ditemukan"
                subtitle={`Tidak ada hasil untuk "${search.trim()}".`}
                onRefresh={() => setSearch('')}
              />
            ) : (
              <EmptyView
                title="Belum Ada Pengalaman"
                subtitle="Data pengalaman belum tersedia dari server."
                onRefresh={handleRefresh}
              />
            )
          ) : (
            <FlatList
              data={filteredExperiences}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
              initialNumToRender={3}
              maxToRenderPerBatch={3}
              windowSize={3}
              removeClippedSubviews={Platform.OS === 'android'}
              renderItem={({ item }) => (
                <ExperienceCard
                  experience={item}
                  horizontal={true}
                  onBookPress={setSelectedExpForBooking}
                />
              )}
            />
          )}
        </View>

        {/* Section 2: Hidden Gems Highlights */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.sectionTitle}>Permata Tersembunyi</Text>
              <Text style={styles.sectionSubtitle}>
                Spot magis nusantara dengan review komunitas
              </Text>
            </View>
            <TactilePressable
              onPress={() => router.push('/map')}
              haptic="selection"
              hitSlop={TouchTarget.hitSlopMedium}>
              <Text style={styles.seeAllText}>Buka Peta</Text>
            </TactilePressable>
          </View>

          {isLoading && gems.length === 0 ? (
            <LoadingView message="Memuat hidden gems..." />
          ) : filteredGems.length === 0 ? (
            searchQuery.length > 0 ? (
              <EmptyView
                icon="search-outline"
                title="Hidden Gems Tidak Ditemukan"
                subtitle={`Tidak ada hasil untuk "${search.trim()}".`}
                onRefresh={() => setSearch('')}
              />
            ) : (
              <EmptyView
                title="Belum Ada Hidden Gems"
                subtitle="Data lokasi tersembunyi belum tersedia dari server."
                onRefresh={handleRefresh}
              />
            )
          ) : (
            <FlatList
              data={homePreviewGems}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
              initialNumToRender={3}
              maxToRenderPerBatch={3}
              windowSize={3}
              removeClippedSubviews={Platform.OS === 'android'}
              renderItem={({ item }) => <GemCard gem={item} horizontal={true} />}
            />
          )}
        </View>

        {/* Section 3: Artisan Store Highlights */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.sectionTitle}>Karya Seni Pengrajin Lokal</Text>
              <Text style={styles.sectionSubtitle}>
                Kerajinan otentik langsung dari desa budaya
              </Text>
            </View>
            <TactilePressable
              onPress={() => router.push('/store')}
              haptic="selection"
              hitSlop={TouchTarget.hitSlopMedium}>
              <Text style={styles.seeAllText}>Ke Store</Text>
            </TactilePressable>
          </View>

          {isLoading && products.length === 0 ? (
            <LoadingView message="Memuat produk kerajinan..." />
          ) : filteredProducts.length === 0 ? (
            searchQuery.length > 0 ? (
              <EmptyView
                icon="search-outline"
                title="Karya Budaya Tidak Ditemukan"
                subtitle={`Tidak ada hasil untuk "${search.trim()}".`}
                onRefresh={() => setSearch('')}
              />
            ) : (
              <EmptyView
                title="Belum Ada Karya Budaya"
                subtitle="Data produk kerajinan belum tersedia dari server."
                onRefresh={handleRefresh}
              />
            )
          ) : (
            <FlatList
              data={filteredProducts}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
              initialNumToRender={3}
              maxToRenderPerBatch={3}
              windowSize={3}
              removeClippedSubviews={Platform.OS === 'android'}
              renderItem={({ item }) => <ProductCard product={item} horizontal={true} />}
            />
          )}
        </View>

        {/* Community & Impact Mission Banner */}
        <View style={styles.impactCard}>
          <View style={styles.impactIconCircle}>
            <MaterialCommunityIcons name="hand-heart" size={32} color={Colors.primary} />
          </View>
          <Text style={styles.impactTitle}>Dampak Nyata Setiap Perjalanan</Text>
          <Text style={styles.impactDesc}>
            100% pemesanan tur dan pembelian kerajinan di LokalTrip mengalir langsung
            untuk memperkuat ekonomi komunitas adat dan melestarikan budaya adiluhung Indonesia.
          </Text>
        </View>

      </ScrollView>

      {/* Booking Modal */}
      <BookingModal
        visible={!!selectedExpForBooking}
        experience={selectedExpForBooking}
        onClose={() => setSelectedExpForBooking(null)}
      />
    </SafeAreaView>
  );
}

const createStyles = (Colors: ThemePalette, darkMode: boolean) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContainer: {
    paddingBottom: 36,
  },
  userSyncCard: {
    marginHorizontal: 20,
    marginBottom: 14,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  userSyncMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
  },
  userSyncAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: Colors.primaryLight,
  },
  userSyncAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userSyncInfo: {
    flex: 1,
    minWidth: 0,
  },
  userSyncNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  userSyncGreeting: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    flexShrink: 1,
  },
  userSyncStatusPill: {
    backgroundColor: Colors.secondaryLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  userSyncStatusText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.secondary,
  },
  userSyncMeta: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    marginTop: Spacing.xxs,
  },
  heroCard: {
    marginHorizontal: Spacing.screenGutter,
    backgroundColor: darkMode ? '#14392C' : Colors.secondary,
    borderRadius: BorderRadius.xl,
    padding: Spacing.ml,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
    overflow: 'hidden',
    position: 'relative',
  },
  heroTextContent: {
    flex: 1,
    paddingRight: Spacing.ms,
    zIndex: 2,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    alignSelf: 'flex-start',
    marginBottom: Spacing.sm,
  },
  heroBadgeText: {
    color: Colors.onOverlay,
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
  },
  heroTitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.extraBold,
    color: Colors.onOverlay,
    lineHeight: Typography.lineHeights.xl,
    letterSpacing: Typography.letterSpacing.tight,
    marginBottom: Spacing.sm,
  },
  heroSubtitle: {
    fontSize: Typography.sizes.xs,
    color: 'rgba(255, 255, 255, 0.88)',
    lineHeight: Typography.lineHeights.sm,
  },
  heroImage: {
    width: 96,
    height: 112,
    borderRadius: BorderRadius.md,
    opacity: 0.92,
  },
  statsScrollContent: {
    paddingHorizontal: Spacing.screenGutter,
    paddingBottom: Spacing.lg,
  },
  featuresHub: {
    paddingHorizontal: Spacing.screenGutter,
    marginBottom: Spacing.sectionGap,
  },
  hubTitle: {
    fontSize: Typography.sizes.md,
    lineHeight: Typography.lineHeights.md,
    fontWeight: Typography.weights.extraBold,
    color: Colors.text,
    marginBottom: Spacing.ms,
  },
  featureCardsRow: {
    gap: Spacing.ms,
  },
  featureCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.cardPadding,
    borderWidth: 1,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  featureIconBox: {
    width: TouchTarget.min,
    height: TouchTarget.min,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.ms,
  },
  featureCardTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  featureCardDesc: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    lineHeight: Typography.lineHeights.xs,
    marginBottom: Spacing.sm,
  },
  featureBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  featureLink: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
  },
  sectionContainer: {
    marginBottom: Spacing.sectionGap,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screenGutter,
    marginBottom: Spacing.ms,
  },
  sectionTitle: {
    fontSize: Typography.sizes.lg,
    lineHeight: Typography.lineHeights.lg,
    fontWeight: Typography.weights.extraBold,
    color: Colors.text,
    letterSpacing: Typography.letterSpacing.snug,
  },
  sectionSubtitle: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    marginTop: Spacing.xxs,
  },
  seeAllText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  horizontalList: {
    paddingHorizontal: Spacing.screenGutter,
  },
  impactCard: {
    marginHorizontal: 20,
    marginTop: 4,
    marginBottom: 16,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  impactIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  impactTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  impactDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  searchWrapper: {
    marginBottom: 10,
  },
  searchSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: -6,
    marginBottom: 6,
  },
  searchSummaryText: {
    fontSize: 12,
    color: Colors.textSecondary,
    flex: 1,
    paddingRight: 10,
  },
  searchSummaryCount: {
    fontWeight: '700',
    color: Colors.primary,
  },
  searchClearLink: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  sensorBanner: {
    marginHorizontal: 20,
    marginTop: 6,
    marginBottom: 20,
    backgroundColor: Colors.oceanLight,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: darkMode ? Colors.border : '#BAE6FD',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  sensorBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  sensorIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: darkMode ? Colors.surface : '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sensorTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  sensorTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.ocean,
    backgroundColor: darkMode ? Colors.surface : '#E0F2FE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  sensorSubTag: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.ocean,
    letterSpacing: 0.5,
  },
  sensorBannerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  sensorBannerDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  sensorBannerRight: {
    paddingLeft: 8,
  },
});
