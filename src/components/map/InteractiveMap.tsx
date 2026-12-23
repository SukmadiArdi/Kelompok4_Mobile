import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { HiddenGem } from '../../types';
import { useAppTheme, ThemePalette } from '../../hooks/useAppTheme';
import { MapLeaflet, MapLeafletHandle } from './MapLeaflet';
import type { LeafletUserLocation } from './leafletHtml';
import { openDirections, formatCoordinatesDMS } from '../../utils/mapUtils';
import { getRemoteImageSource } from '../../utils/imageSource';
import { fetchRoadRoute, RoadRouteResult } from '../../services/routingService';

interface InteractiveMapProps {
  gems: HiddenGem[];
  selectedGem: HiddenGem | null;
  onSelectGem: (gem: HiddenGem) => void;
  userLocation?: LeafletUserLocation | null;
  nearestGemId?: string | null;
  recommendedGemIds?: string[];
  distanceMap?: Record<string, string>;
  onRequestUserLocation?: () => void;
  onTouchStart?: () => void;
  onTouchEnd?: () => void;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  gems,
  selectedGem,
  onSelectGem,
  userLocation = null,
  nearestGemId = null,
  recommendedGemIds = [],
  distanceMap = {},
  onRequestUserLocation,
  onTouchStart,
  onTouchEnd,
}) => {
  const { colors: Colors, darkMode } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, darkMode), [Colors, darkMode]);
  const mapLeafletRef = useRef<MapLeafletHandle | null>(null);

  const [tileLayer, setTileLayer] = useState<'streets' | 'satellite'>('streets');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [routeData, setRouteData] = useState<RoadRouteResult | null>(null);
  const [routeLoading, setRouteLoading] = useState<boolean>(false);

  const userLat = userLocation?.latitude ?? null;
  const userLng = userLocation?.longitude ?? null;
  const destLat = selectedGem?.mapCoords?.lat ?? null;
  const destLng = selectedGem?.mapCoords?.lng ?? null;

  // Hitung rute jalan raya & ETA real-time (OSRM gratis) setiap posisi GPS / destinasi berubah
  useEffect(() => {
    if (userLat === null || userLng === null || destLat === null || destLng === null) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    Promise.resolve().then(() => {
      if (active) setRouteLoading(true);
    });

    fetchRoadRoute(userLat, userLng, destLat, destLng, controller.signal)
      .then((res) => {
        if (active) {
          setRouteData(res);
          setRouteLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setRouteLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [userLat, userLng, destLat, destLng]);

  const activeRoute =
    userLat !== null && userLng !== null && destLat !== null && destLng !== null
      ? routeData
      : null;

  const handleFitAll = () => {
    mapLeafletRef.current?.fitAll();
  };

  const handleFitRoute = () => {
    if (activeRoute) {
      mapLeafletRef.current?.fitRoute();
    } else if (onRequestUserLocation) {
      onRequestUserLocation();
    }
  };

  const handleCenterToUser = () => {
    if (userLocation) {
      mapLeafletRef.current?.centerToUser();
    } else if (onRequestUserLocation) {
      onRequestUserLocation();
    }
  };

  const selectedDistance = selectedGem ? distanceMap[selectedGem.id] : undefined;
  const isSelectedNearest = !!selectedGem && selectedGem.id === nearestGemId;
  const isSelectedRecommended =
    !!selectedGem && recommendedGemIds.includes(selectedGem.id);

  const currentMapHeight = isExpanded ? 500 : 340;

  return (
    <View style={styles.container}>
      {/* Top Map Label & Expand Toggle */}
      <View style={styles.topControlRow}>
        <View style={styles.engineBadge}>
          <Ionicons name="earth" size={13} color={Colors.primary} />
          <Text style={styles.engineBadgeText}>Peta Satelit / OSM</Text>
        </View>

        <Pressable
          onPress={() => setIsExpanded((prev) => !prev)}
          style={[
            styles.engineBtn,
            isExpanded && styles.expandBtnActive,
          ]}>
          <Feather
            name={isExpanded ? 'minimize-2' : 'maximize-2'}
            size={12}
            color={isExpanded ? '#FFF' : Colors.textSecondary}
          />
          <Text
            style={[
              styles.engineBtnText,
              isExpanded && styles.engineBtnTextActive,
            ]}>
            {isExpanded ? 'Normal' : 'Perbesar'}
          </Text>
        </Pressable>
      </View>

      {/* Map View Area */}
      <View
        style={[styles.mapFrame, { height: currentMapHeight }]}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        onResponderGrant={onTouchStart}
        onResponderRelease={onTouchEnd}
        onResponderTerminate={onTouchEnd}>
        <View style={styles.osmContainer}>
          {/* Top Floating Overlay: Count Badge, Recenter Button, & Layer Switcher */}
          <View style={styles.mapTopOverlay}>
            <View style={styles.spotCountBadge}>
              <Ionicons name="location" size={13} color={Colors.primary} />
              <Text style={styles.spotCountText}>
                {gems.length} Spot Terlihat
              </Text>
            </View>

            <View style={styles.rightFloatingActions}>
              <Pressable
                onPress={handleCenterToUser}
                style={({ pressed }) => [
                  styles.userLocBtn,
                  !userLocation && styles.userLocBtnIdle,
                  pressed && styles.recenterBtnPressed,
                ]}
                hitSlop={6}
                accessibilityLabel="Fokus ke Lokasi Pengguna">
                <Ionicons
                  name="navigate"
                  size={13}
                  color={userLocation ? '#FFFFFF' : '#2563EB'}
                />
                <Text
                  style={[
                    styles.userLocBtnText,
                    !userLocation && styles.userLocBtnTextIdle,
                  ]}>
                  Saya
                </Text>
              </Pressable>

              <Pressable
                onPress={handleFitAll}
                style={({ pressed }) => [
                  styles.recenterBtn,
                  pressed && styles.recenterBtnPressed,
                ]}
                hitSlop={6}
                accessibilityLabel="Tampilkan Semua Spot di Peta">
                <Ionicons name="scan-outline" size={13} color={Colors.primary} />
                <Text style={styles.recenterBtnText}>Semua</Text>
              </Pressable>

              <View style={styles.layerSwitcher}>
                <Pressable
                  onPress={() => setTileLayer('streets')}
                  style={[
                    styles.layerBtn,
                    tileLayer === 'streets' && styles.layerBtnActive,
                  ]}>
                  <Ionicons
                    name="map"
                    size={11}
                    color={tileLayer === 'streets' ? '#FFF' : Colors.text}
                  />
                  <Text
                    style={[
                      styles.layerBtnText,
                      tileLayer === 'streets' && styles.layerBtnTextActive,
                    ]}>
                    Jalan
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setTileLayer('satellite')}
                  style={[
                    styles.layerBtn,
                    tileLayer === 'satellite' && styles.layerBtnActive,
                  ]}>
                  <Ionicons
                    name="globe-outline"
                    size={11}
                    color={tileLayer === 'satellite' ? '#FFF' : Colors.text}
                  />
                  <Text
                    style={[
                      styles.layerBtnText,
                      tileLayer === 'satellite' && styles.layerBtnTextActive,
                    ]}>
                    Satelit
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          <MapLeaflet
            ref={mapLeafletRef}
            gems={gems}
            selectedGem={selectedGem}
            onSelectGem={onSelectGem}
            userLocation={userLocation}
            route={activeRoute}
            nearestGemId={nearestGemId}
            recommendedGemIds={recommendedGemIds}
            distanceMap={distanceMap}
            mapType={tileLayer}
            height={currentMapHeight}
          />
        </View>
      </View>

      {/* Selected Gem Floating Preview Card with Directions Button */}
      {selectedGem && (
        <View style={styles.previewCard}>
          <Pressable
            onPress={() => router.push(`/gem/${selectedGem.id}`)}
            style={styles.previewImageContainer}>
            <Image
              source={getRemoteImageSource(selectedGem.image)}
              style={styles.previewImage}
              resizeMode="cover"
            />
          </Pressable>

          <View style={styles.previewContent}>
            <View style={styles.previewHeader}>
              <View style={styles.previewBadgeGroup}>
                <View style={styles.previewCategory}>
                  <Text style={styles.previewCategoryText}>
                    {selectedGem.category}
                  </Text>
                </View>
                {isSelectedNearest && (
                  <View style={styles.nearestMiniBadge}>
                    <Text style={styles.nearestMiniBadgeText}>Terdekat</Text>
                  </View>
                )}
                {!isSelectedNearest && isSelectedRecommended && (
                  <View style={styles.recMiniBadge}>
                    <Text style={styles.recMiniBadgeText}>Rekomendasi</Text>
                  </View>
                )}
              </View>
              <View style={styles.previewRating}>
                <Ionicons name="star" size={12} color={Colors.accent} />
                <Text style={styles.previewRatingText}>
                  {selectedGem.rating.toFixed(2)}
                </Text>
              </View>
            </View>

            <Text
              style={styles.previewTitle}
              numberOfLines={1}
              onPress={() => router.push(`/gem/${selectedGem.id}`)}>
              {selectedGem.name}
            </Text>

            <View style={styles.previewLocationRow}>
              <Ionicons name="location-sharp" size={12} color={Colors.primary} />
              <Text style={styles.previewLocationText} numberOfLines={1}>
                {selectedGem.city}, {selectedGem.province}
                {selectedDistance ? ` • ${selectedDistance}` : ''}
              </Text>
            </View>

            {/* Activity Tags (Cocok Sunrise, Sunset, Camp, dll.) */}
            {selectedGem.activities && selectedGem.activities.length > 0 && (
              <View style={styles.activityTagsRow}>
                {selectedGem.activities.slice(0, 3).map((act) => (
                  <View key={act} style={styles.activityTagPill}>
                    <Text style={styles.activityTagText}>{act}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Live Road Route & ETA Strip (OSRM) */}
            {userLocation && (
              <Pressable
                onPress={handleFitRoute}
                style={styles.routeEtaStrip}>
                {routeLoading && !activeRoute ? (
                  <>
                    <ActivityIndicator size="small" color="#2563EB" />
                    <Text style={styles.routeEtaText}>Menghitung rute jalan raya...</Text>
                  </>
                ) : activeRoute?.isRoadRoute ? (
                  <>
                    <Ionicons name="car-outline" size={13} color="#1D4ED8" />
                    <Text style={styles.routeEtaText} numberOfLines={1}>
                      {activeRoute.distanceText} • ~{activeRoute.durationText}
                    </Text>
                    <Text style={styles.routeFitHint}>Lihat Rute</Text>
                  </>
                ) : activeRoute ? (
                  <>
                    <Ionicons name="compass-outline" size={13} color="#475569" />
                    <Text style={styles.routeFallbackText} numberOfLines={1}>
                      {activeRoute.distanceText} (jarak lurus / antar-pulau)
                    </Text>
                  </>
                ) : null}
              </Pressable>
            )}

            {/* GPS Coordinates Badge */}
            <Text style={styles.coordsText} numberOfLines={1}>
              🌐 {formatCoordinatesDMS(selectedGem.mapCoords.lat, selectedGem.mapCoords.lng)}
            </Text>

            {/* Action Buttons Row */}
            <View style={styles.actionButtonsRow}>
              <Pressable
                onPress={() =>
                  openDirections(
                    selectedGem.mapCoords.lat,
                    selectedGem.mapCoords.lng,
                    selectedGem.name
                  )
                }
                style={styles.directionsBtn}>
                <Ionicons name="navigate" size={12} color="#FFF" />
                <Text style={styles.directionsBtnText}>Petunjuk Arah</Text>
              </Pressable>

              <Pressable
                onPress={() => router.push(`/gem/${selectedGem.id}`)}
                style={styles.detailBtn}>
                <Text style={styles.detailBtnText}>Lihat Detail</Text>
                <Feather name="arrow-right" size={12} color={Colors.primary} />
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const createStyles = (Colors: ThemePalette, darkMode: boolean) => StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  topControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  engineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  engineBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  engineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  expandBtnActive: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  engineBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  engineBtnTextActive: {
    color: '#FFF',
  },
  mapFrame: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
    position: 'relative',
  },
  osmContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  mapTopOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    zIndex: 99,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  spotCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: darkMode ? 'rgba(30, 41, 59, 0.94)' : 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  spotCountText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.text,
  },
  rightFloatingActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
  },
  userLocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563EB',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
  },
  userLocBtnIdle: {
    backgroundColor: darkMode ? 'rgba(30, 41, 59, 0.94)' : 'rgba(255, 255, 255, 0.95)',
    borderWidth: 1,
    borderColor: darkMode ? Colors.border : '#93C5FD',
  },
  userLocBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  userLocBtnTextIdle: {
    color: darkMode ? Colors.ocean : '#2563EB',
  },
  recenterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: darkMode ? 'rgba(30, 41, 59, 0.94)' : 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  recenterBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  recenterBtnPressed: {
    backgroundColor: Colors.primaryLight,
    transform: [{ scale: 0.96 }],
  },
  layerSwitcher: {
    flexDirection: 'row',
    backgroundColor: darkMode ? 'rgba(30, 41, 59, 0.94)' : 'rgba(255, 255, 255, 0.95)',
    borderRadius: 8,
    padding: 2,
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  layerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  layerBtnActive: {
    backgroundColor: Colors.primary,
  },
  layerBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.text,
  },
  layerBtnTextActive: {
    color: '#FFF',
  },

  // Preview Card
  previewCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 3,
    gap: 10,
  },
  previewImageContainer: {
    width: 84,
    height: 102,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceSubtle,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewContent: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 6,
  },
  previewBadgeGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 4,
    flex: 1,
    minWidth: 0,
  },
  previewCategory: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  nearestMiniBadge: {
    backgroundColor: Colors.successLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  nearestMiniBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: darkMode ? Colors.success : '#065F46',
  },
  recMiniBadge: {
    backgroundColor: Colors.warningLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  recMiniBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: darkMode ? Colors.warning : '#92400E',
  },
  previewCategoryText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  previewRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  previewRatingText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  previewLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 0,
  },
  previewLocationText: {
    fontSize: 11,
    color: Colors.textSecondary,
    flex: 1,
  },
  coordsText: {
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  activityTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 2,
    marginBottom: 2,
  },
  activityTagPill: {
    backgroundColor: Colors.oceanLight,
    borderWidth: 1,
    borderColor: darkMode ? '#1E3A5F' : '#BFDBFE',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  activityTagText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: Colors.ocean,
  },
  routeEtaStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.oceanLight,
    borderWidth: 1,
    borderColor: darkMode ? '#1E3A5F' : '#BFDBFE',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginTop: 2,
  },
  routeEtaText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: darkMode ? Colors.ocean : '#1E40AF',
  },
  routeFitHint: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.ocean,
  },
  routeFallbackText: {
    flex: 1,
    fontSize: 10.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  directionsBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  directionsBtnText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
  },
  detailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  detailBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
});

export default InteractiveMap;
