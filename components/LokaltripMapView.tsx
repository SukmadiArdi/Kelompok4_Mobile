import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Switch,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useColorScheme } from '@/components/useColorScheme';
import { useApp } from '@/src/context/AppContext';
import { getThemeColors, isDarkTheme } from '@/src/constants/Theme';
import { triggerLocalNotification } from '@/src/services/pushNotificationService';
import {
  GeofenceZone,
  GEOFENCE_ZONES,
  DEFAULT_MAP_COORDINATES,
  checkGeofenceStatus,
  formatDistance,
} from '../utils/geofencing';

export interface LokaltripMapViewProps {
  userLatitude?: number | null;
  userLongitude?: number | null;
  onEnterGeofence?: (zone: GeofenceZone) => void;
  onExitGeofence?: (zone: GeofenceZone) => void;
  customZones?: GeofenceZone[];
  style?: StyleProp<ViewStyle>;
}

const RADIUS_OPTIONS = [
  { label: '500 m', value: 500 },
  { label: '1 km', value: 1000 },
  { label: '5 km', value: 5000 },
  { label: '50 km', value: 50000 },
];

export const LokaltripMapView: React.FC<LokaltripMapViewProps> = ({
  userLatitude,
  userLongitude,
  onEnterGeofence,
  onExitGeofence,
  customZones = GEOFENCE_ZONES,
  style,
}) => {
  const systemScheme = useColorScheme();
  const { userPreferences } = useApp();
  const themeColors = getThemeColors(userPreferences.theme, systemScheme);
  const darkMode = isDarkTheme(userPreferences.theme, systemScheme);

  const [isMonitoring, setIsMonitoring] = useState<boolean>(true);
  const [selectedRadius, setSelectedRadius] = useState<number>(500);
  const [simulatedLat, setSimulatedLat] = useState<number | null>(null);
  const [simulatedLng, setSimulatedLng] = useState<number | null>(null);
  const [selectedZoneIndex, setSelectedZoneIndex] = useState<number>(0);
  const [isBannerVisible, setIsBannerVisible] = useState<boolean>(true);

  // Terapkan radius pilihan ke seluruh zona geofence
  const activeZones = useMemo(
    () =>
      customZones.map((z) => ({
        ...z,
        radius: selectedRadius,
      })),
    [customZones, selectedRadius]
  );

  const targetZone = activeZones[selectedZoneIndex] || activeZones[0];

  const effectiveLat = simulatedLat ?? userLatitude ?? DEFAULT_MAP_COORDINATES.latitude;
  const effectiveLng = simulatedLng ?? userLongitude ?? DEFAULT_MAP_COORDINATES.longitude;
  const isSimulated = simulatedLat !== null && simulatedLng !== null;

  const geofenceResult = useMemo(() => {
    return checkGeofenceStatus(effectiveLat, effectiveLng, activeZones);
  }, [effectiveLat, effectiveLng, activeZones]);

  const prevInsideZoneIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isMonitoring) return;

    const currentZone = geofenceResult.activeZone;
    const currentZoneId = currentZone ? currentZone.id : null;
    const prevZoneId = prevInsideZoneIdRef.current;

    if (currentZone && currentZoneId !== prevZoneId) {
      setIsBannerVisible(true);
      onEnterGeofence?.(currentZone);
      void triggerLocalNotification(
        `Masuk Zona Wisata: ${currentZone.name}! 📍`,
        `Anda berada dalam radius ${formatDistance(currentZone.radius)} dari ${currentZone.name} (${currentZone.city}). Selamat menjelajah!`,
        { screen: '/(tabs)/map', type: 'geofence', zoneId: currentZone.id }
      ).catch(() => {});
    } else if (!currentZone && prevZoneId) {
      const previousZone = activeZones.find((z) => z.id === prevZoneId);
      if (previousZone) {
        onExitGeofence?.(previousZone);
      }
    }

    prevInsideZoneIdRef.current = currentZoneId;
  }, [isMonitoring, geofenceResult.activeZone, activeZones, onEnterGeofence, onExitGeofence]);

  const handleSimulateEnter = () => {
    if (!targetZone) return;
    setIsMonitoring(true);
    setSimulatedLat(targetZone.latitude + 0.0005);
    setSimulatedLng(targetZone.longitude + 0.0005);
    setIsBannerVisible(true);
  };

  const handleSimulateExit = () => {
    if (!targetZone) return;
    setSimulatedLat(targetZone.latitude + 0.02);
    setSimulatedLng(targetZone.longitude + 0.02);
  };

  const handleResetToGps = () => {
    setSimulatedLat(null);
    setSimulatedLng(null);
  };

  const handleNextZone = () => {
    if (activeZones.length === 0) return;
    setSelectedZoneIndex((prev) => (prev + 1) % activeZones.length);
  };

  const insideCount = geofenceResult.allDistances.filter((item) => item.isInside).length;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: themeColors.surface,
          borderColor: themeColors.border,
        },
        style,
      ]}>
      {/* Header & Toggle Pantauan Geofence */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <View
            style={[
              styles.radarIconBox,
              {
                backgroundColor: isMonitoring
                  ? darkMode
                    ? '#123328'
                    : '#D1FAE5'
                  : themeColors.surfaceSubtle,
              },
            ]}>
            <Ionicons
              name="radio"
              size={20}
              color={isMonitoring ? themeColors.success : themeColors.textMuted}
            />
          </View>
          <View style={styles.headerTextCol}>
            <Text style={[styles.title, { color: themeColors.text }]}>
              Radar Geofence Wisata
            </Text>
            <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>
              {isMonitoring
                ? `Aktif • Radius ${formatDistance(selectedRadius)} • ${insideCount} zona masuk`
                : 'Pantauan geofence sedang dijeda'}
            </Text>
          </View>
        </View>

        <Switch
          value={isMonitoring}
          onValueChange={setIsMonitoring}
          trackColor={{ false: themeColors.border, true: themeColors.success }}
          thumbColor="#FFFFFF"
        />
      </View>

      {/* Visual Radar Status Box */}
      <View
        style={[
          styles.radarCanvas,
          {
            backgroundColor: darkMode ? '#0F172A' : '#F0FDF4',
            borderColor: geofenceResult.isInsideGeofence
              ? themeColors.success
              : themeColors.border,
          },
        ]}>
        <View
          style={[
            styles.radarRingOuter,
            {
              borderColor: geofenceResult.isInsideGeofence
                ? 'rgba(16, 185, 129, 0.35)'
                : 'rgba(59, 130, 246, 0.25)',
            },
          ]}>
          <View
            style={[
              styles.radarRingInner,
              {
                borderColor: geofenceResult.isInsideGeofence
                  ? 'rgba(16, 185, 129, 0.6)'
                  : 'rgba(59, 130, 246, 0.45)',
              },
            ]}>
            <View
              style={[
                styles.radarCoreDot,
                {
                  backgroundColor: geofenceResult.isInsideGeofence
                    ? themeColors.success
                    : '#2563EB',
                },
              ]}>
              <Ionicons name="navigate" size={16} color="#FFFFFF" />
            </View>
          </View>
        </View>

        <View style={styles.radarInfoCol}>
          <View style={styles.statusPillRow}>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: geofenceResult.isInsideGeofence
                    ? themeColors.successLight
                    : themeColors.oceanLight,
                },
              ]}>
              <Text
                style={[
                  styles.statusBadgeText,
                  {
                    color: geofenceResult.isInsideGeofence
                      ? themeColors.success
                      : themeColors.ocean,
                  },
                ]}>
                {geofenceResult.isInsideGeofence ? 'DALAM ZONA WISATA' : 'DI LUAR ZONA'}
              </Text>
            </View>
            {isSimulated && (
              <View style={[styles.statusBadge, { backgroundColor: themeColors.warningLight }]}>
                <Text style={[styles.statusBadgeText, { color: themeColors.warning }]}>
                  SIMULASI
                </Text>
              </View>
            )}
          </View>

          <Text style={[styles.coordLabel, { color: themeColors.text }]}>
            {effectiveLat.toFixed(5)}, {effectiveLng.toFixed(5)}
          </Text>
          <Text style={[styles.nearestHint, { color: themeColors.textSecondary }]} numberOfLines={2}>
            {geofenceResult.nearestZone
              ? `Terdekat: ${geofenceResult.nearestZone.zone.name} (${formatDistance(geofenceResult.nearestZone.distance)})`
              : 'Mencari koordinat GPS...'}
          </Text>
        </View>
      </View>

      {/* Banner Enter Event Aktif */}
      {isMonitoring && geofenceResult.isInsideGeofence && geofenceResult.activeZone && isBannerVisible && (
        <View
          style={[
            styles.enterBanner,
            {
              backgroundColor: themeColors.successLight,
              borderColor: themeColors.success,
            },
          ]}>
          <Ionicons name="sparkles" size={18} color={themeColors.success} />
          <View style={styles.enterBannerTextCol}>
            <Text style={[styles.enterBannerTitle, { color: themeColors.text }]}>
              Anda masuk zona {geofenceResult.activeZone.name}!
            </Text>
            <Text style={[styles.enterBannerSub, { color: themeColors.textSecondary }]}>
              Jarak ke titik pusat: {formatDistance(geofenceResult.distanceToActiveZone)} • Notifikasi masuk zona aktif.
            </Text>
          </View>
          <Pressable onPress={() => setIsBannerVisible(false)} hitSlop={8}>
            <Feather name="x" size={16} color={themeColors.textSecondary} />
          </Pressable>
        </View>
      )}

      {/* Pilih Radius Radar */}
      <View style={styles.sectionBlock}>
        <Text style={[styles.sectionLabel, { color: themeColors.textSecondary }]}>
          Radius Deteksi Geofence
        </Text>
        <View style={styles.radiusRow}>
          {RADIUS_OPTIONS.map((opt) => {
            const active = selectedRadius === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setSelectedRadius(opt.value)}
                style={[
                  styles.radiusPill,
                  {
                    backgroundColor: active ? themeColors.primary : themeColors.surfaceSubtle,
                    borderColor: active ? themeColors.primary : themeColors.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.radiusPillText,
                    { color: active ? '#FFFFFF' : themeColors.text },
                  ]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Kontrol Simulasi / Uji Notifikasi Masuk Zona */}
      <View
        style={[
          styles.simBox,
          {
            backgroundColor: themeColors.surfaceSubtle,
            borderColor: themeColors.border,
          },
        ]}>
        <View style={styles.simHeaderRow}>
          <Text style={[styles.simTitle, { color: themeColors.text }]}>
            Uji Simulasi Geofence ({targetZone?.name})
          </Text>
          <Pressable onPress={handleNextZone} hitSlop={6}>
            <Text style={[styles.switchZoneText, { color: themeColors.primary }]}>
              Ganti Target →
            </Text>
          </Pressable>
        </View>

        <View style={styles.simButtonsRow}>
          <Pressable
            onPress={handleSimulateEnter}
            style={[styles.simBtn, { backgroundColor: themeColors.success }]}>
            <Ionicons name="enter-outline" size={14} color="#FFFFFF" />
            <Text style={styles.simBtnText}>Uji Masuk Zona</Text>
          </Pressable>

          <Pressable
            onPress={handleSimulateExit}
            style={[styles.simBtn, { backgroundColor: themeColors.accent }]}>
            <Ionicons name="exit-outline" size={14} color="#FFFFFF" />
            <Text style={styles.simBtnText}>Uji Keluar</Text>
          </Pressable>

          {isSimulated && (
            <Pressable
              onPress={handleResetToGps}
              style={[
                styles.simBtnOutline,
                { borderColor: themeColors.border, backgroundColor: themeColors.surface },
              ]}>
              <Ionicons name="locate" size={14} color={themeColors.primary} />
              <Text style={[styles.simBtnOutlineText, { color: themeColors.text }]}>GPS Asli</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Daftar Destinasi Terdekat Berdasarkan Jarak Radar */}
      <View style={styles.sectionBlock}>
        <Text style={[styles.sectionLabel, { color: themeColors.textSecondary }]}>
          Destinasi Terdekat dari Radar ({geofenceResult.allDistances.length} Zona)
        </Text>
        <View style={styles.zoneList}>
          {geofenceResult.allDistances.slice(0, 6).map((item) => (
            <View
              key={item.zone.id}
              style={[
                styles.zoneRow,
                {
                  backgroundColor: item.isInside
                    ? themeColors.successLight
                    : themeColors.surfaceSubtle,
                  borderColor: item.isInside ? themeColors.success : themeColors.border,
                },
              ]}>
              <View style={styles.zoneRowLeft}>
                <Ionicons
                  name={item.isInside ? 'checkmark-circle' : 'location-outline'}
                  size={16}
                  color={item.isInside ? themeColors.success : themeColors.primary}
                />
                <View style={styles.zoneTextCol}>
                  <Text style={[styles.zoneName, { color: themeColors.text }]} numberOfLines={1}>
                    {item.zone.name}
                  </Text>
                  <Text style={[styles.zoneCity, { color: themeColors.textSecondary }]} numberOfLines={1}>
                    {item.zone.city}, {item.zone.province}
                  </Text>
                </View>
              </View>

              <View style={styles.zoneRowRight}>
                <Text
                  style={[
                    styles.zoneDistance,
                    { color: item.isInside ? themeColors.success : themeColors.text },
                  ]}>
                  {formatDistance(item.distance)}
                </Text>
                <Text
                  style={[
                    styles.zoneStatus,
                    { color: item.isInside ? themeColors.success : themeColors.textMuted },
                  ]}>
                  {item.isInside ? 'Dalam Radius' : 'Di Luar'}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  radarIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextCol: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11.5,
    marginTop: 1,
  },
  radarCanvas: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  radarRingOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarRingInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarCoreDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarInfoCol: {
    flex: 1,
    gap: 4,
  },
  statusPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  coordLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  nearestHint: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  enterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  enterBannerTextCol: {
    flex: 1,
  },
  enterBannerTitle: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  enterBannerSub: {
    fontSize: 11,
    marginTop: 2,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  radiusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  radiusPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  radiusPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  simBox: {
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  simHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  simTitle: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  switchZoneText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  simButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  simBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
  },
  simBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  simBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  simBtnOutlineText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  zoneList: {
    gap: 7,
  },
  zoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  zoneRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  zoneTextCol: {
    flex: 1,
  },
  zoneName: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  zoneCity: {
    fontSize: 10.5,
    marginTop: 1,
  },
  zoneRowRight: {
    alignItems: 'flex-end',
  },
  zoneDistance: {
    fontSize: 12,
    fontWeight: '800',
  },
  zoneStatus: {
    fontSize: 10,
    fontWeight: '600',
  },
});

export default LokaltripMapView;
