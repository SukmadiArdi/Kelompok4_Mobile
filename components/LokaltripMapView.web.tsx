import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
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

export const LokaltripMapView: React.FC<LokaltripMapViewProps> = ({
  userLatitude,
  userLongitude,
  onEnterGeofence,
  onExitGeofence,
  customZones = GEOFENCE_ZONES,
  style,
}) => {
  const [simulatedLat, setSimulatedLat] = useState<number | null>(null);
  const [simulatedLng, setSimulatedLng] = useState<number | null>(null);
  const [selectedZoneIndex, setSelectedZoneIndex] = useState<number>(0);

  const targetZone = customZones[selectedZoneIndex] || customZones[0];
  const effectiveLat = simulatedLat ?? userLatitude ?? DEFAULT_MAP_COORDINATES.latitude;
  const effectiveLng = simulatedLng ?? userLongitude ?? DEFAULT_MAP_COORDINATES.longitude;

  const geofenceResult = useMemo(
    () => checkGeofenceStatus(effectiveLat, effectiveLng, customZones),
    [effectiveLat, effectiveLng, customZones]
  );

  const prevInsideZoneIdRef = useRef<string | null>(null);

  useEffect(() => {
    const currentZone = geofenceResult.activeZone;
    const currentZoneId = currentZone ? currentZone.id : null;
    const prevZoneId = prevInsideZoneIdRef.current;

    if (currentZone && currentZoneId !== prevZoneId) {
      onEnterGeofence?.(currentZone);
    } else if (!currentZone && prevZoneId) {
      const previousZone = customZones.find((z) => z.id === prevZoneId);
      if (previousZone) {
        onExitGeofence?.(previousZone);
      }
    }

    prevInsideZoneIdRef.current = currentZoneId;
  }, [geofenceResult.activeZone, customZones, onEnterGeofence, onExitGeofence]);

  const handleSimulateEnterArea = () => {
    if (!targetZone) return;
    setSimulatedLat(targetZone.latitude + 0.0006);
    setSimulatedLng(targetZone.longitude + 0.0006);
  };

  const handleSimulateExitArea = () => {
    if (!targetZone) return;
    setSimulatedLat(targetZone.latitude + 0.016);
    setSimulatedLng(targetZone.longitude + 0.016);
  };

  const handleResetSimulation = () => {
    setSimulatedLat(null);
    setSimulatedLng(null);
  };

  const handleNextTargetZone = () => {
    if (customZones.length === 0) return;
    setSelectedZoneIndex((prev) => (prev + 1) % customZones.length);
  };

  return (
    <View style={[styles.container, style]}>
      <View style={styles.webMapPlaceholder}>
        <Ionicons name="map-outline" size={32} color="#1D4ED8" />
        <Text style={styles.webMapTitle}>Geofence Radar (Web Preview)</Text>
        <Text style={styles.webMapSub}>
          Peta native (react-native-maps) aktif di Android/iOS. Anda tetap dapat menguji simulasi
          geofencing di bawah ini.
        </Text>
        <Text style={styles.coordText}>
          Koordinat Aktif: {effectiveLat.toFixed(4)}, {effectiveLng.toFixed(4)}
        </Text>
      </View>

      {geofenceResult.isInsideGeofence && geofenceResult.activeZone ? (
        <View style={styles.bannerInside}>
          <Ionicons name="checkmark-circle" size={18} color="#059669" />
          <View style={styles.bannerTextCol}>
            <Text style={styles.bannerTitle}>
              Anda masuk area wisata {geofenceResult.activeZone.name}!
            </Text>
            <Text style={styles.bannerSub}>
              Jarak: {formatDistance(geofenceResult.distanceToActiveZone)} (Radius{' '}
              {geofenceResult.activeZone.radius}m)
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.bannerOutside}>
          <Feather name="radio" size={15} color="#64748B" />
          <Text style={styles.outsideText}>
            Di luar area wisata • Terdekat: {geofenceResult.nearestZone?.zone.name || 'Destinasi'} (
            {formatDistance(geofenceResult.nearestZone?.distance)})
          </Text>
        </View>
      )}

      {targetZone && (
        <View style={styles.simCard}>
          <View style={styles.simHeader}>
            <Text style={styles.simTitle}>Simulasi Geofence: {targetZone.name}</Text>
            <TouchableOpacity onPress={handleNextTargetZone} activeOpacity={0.75}>
              <Text style={styles.switchText}>Ganti Target ❯</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.simBtnRow}>
            <TouchableOpacity
              style={[styles.btn, styles.btnEnter]}
              onPress={handleSimulateEnterArea}
              activeOpacity={0.8}>
              <Text style={styles.btnEnterText}>Simulasi Masuk Area</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, styles.btnExit]}
              onPress={handleSimulateExitArea}
              activeOpacity={0.8}>
              <Text style={styles.btnExitText}>Keluar Area</Text>
            </TouchableOpacity>
            {simulatedLat !== null && (
              <TouchableOpacity
                style={styles.btnReset}
                onPress={handleResetSimulation}
                activeOpacity={0.75}>
                <Ionicons name="refresh" size={16} color="#EF4444" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    </View>
  );
};

export default LokaltripMapView;

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    padding: 14,
    gap: 10,
  },
  webMapPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 6,
  },
  webMapTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1E293B',
  },
  webMapSub: {
    fontSize: 12,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 17,
  },
  coordText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  bannerInside: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
  },
  bannerTextCol: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#065F46',
  },
  bannerSub: {
    fontSize: 11,
    color: '#047857',
  },
  bannerOutside: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  outsideText: {
    fontSize: 12,
    color: '#475569',
    flex: 1,
  },
  simCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  simHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  simTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  switchText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  simBtnRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  btn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  btnEnter: {
    backgroundColor: '#1D4ED8',
  },
  btnEnterText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  btnExit: {
    backgroundColor: '#F1F5F9',
  },
  btnExitText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  btnReset: {
    padding: 8,
    borderRadius: 9,
    backgroundColor: '#FEE2E2',
  },
});
