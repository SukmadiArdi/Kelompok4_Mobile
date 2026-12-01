import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  Platform,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { HiddenGem } from '../../types';
import { Colors } from '../../constants/Theme';
import { MapLeaflet, MapLeafletHandle } from './MapLeaflet';
import { openDirections, formatCoordinatesDMS } from '../../utils/mapUtils';

interface InteractiveMapProps {
  gems: HiddenGem[];
  selectedGem: HiddenGem | null;
  onSelectGem: (gem: HiddenGem) => void;
  onTouchStart?: () => void;
  onTouchEnd?: () => void;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  gems,
  selectedGem,
  onSelectGem,
  onTouchStart,
  onTouchEnd,
}) => {
  const mapLeafletRef = useRef<MapLeafletHandle | null>(null);

  const [tileLayer, setTileLayer] = useState<'streets' | 'satellite'>('streets');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const handleResetCenter = () => {
    if (selectedGem?.mapCoords) {
      // Pusatkan ke destinasi terpilih yang sedang aktif dengan zoom optimal & popup
      mapLeafletRef.current?.resetView({
        lat: selectedGem.mapCoords.lat,
        lng: selectedGem.mapCoords.lng,
        id: selectedGem.id,
        zoom: 10,
      });
    } else {
      // Jika tidak ada destinasi spesifik, rentangkan peta mencakup semua marker
      mapLeafletRef.current?.resetView();
    }
  };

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
        onResponderGrant={onTouchStart}
        onResponderRelease={onTouchEnd}>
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
                onPress={handleResetCenter}
                style={({ pressed }) => [
                  styles.recenterBtn,
                  pressed && styles.recenterBtnPressed,
                ]}
                hitSlop={8}
                accessibilityLabel="Pusatkan Peta ke Destinasi">
                <Ionicons name="locate" size={14} color={Colors.primary} />
                <Text style={styles.recenterBtnText}>Pusatkan</Text>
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
              source={{ uri: selectedGem.image }}
              style={styles.previewImage}
              resizeMode="cover"
            />
          </Pressable>

          <View style={styles.previewContent}>
            <View style={styles.previewHeader}>
              <View style={styles.previewCategory}>
                <Text style={styles.previewCategoryText}>
                  {selectedGem.category}
                </Text>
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
              </Text>
            </View>

            {/* GPS Coordinates Badge */}
            <Text style={styles.coordsText}>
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

const styles = StyleSheet.create({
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
    backgroundColor: '#E2E8F0',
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
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  spotCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  spotCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  rightFloatingActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recenterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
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
    backgroundColor: '#FEE2E2',
    transform: [{ scale: 0.96 }],
  },
  layerSwitcher: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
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
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 3,
    gap: 12,
  },
  previewImageContainer: {
    width: 95,
    height: 105,
    borderRadius: 12,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewCategory: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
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
  },
  previewLocationText: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  coordsText: {
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
