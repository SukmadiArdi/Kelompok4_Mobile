import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { useAppTheme, ThemePalette } from '@/src/hooks/useAppTheme';
import {
  GeofenceZone,
  GEOFENCE_ZONES,
  DEFAULT_MAP_COORDINATES,
  checkGeofenceStatus,
  formatDistance,
} from '../utils/geofencing';

export interface LokaltripMapViewProps {
  /**
   * Latitude posisi pengguna saat ini (dari hook GPS / device).
   * Jika null/undefined, akan menggunakan koordinat default destinasi wisata.
   */
  userLatitude?: number | null;
  /**
   * Longitude posisi pengguna saat ini (dari hook GPS / device).
   * Jika null/undefined, akan menggunakan koordinat default destinasi wisata.
   */
  userLongitude?: number | null;
  /**
   * Callback ketika pengguna memasuki batas radius geofence (Enter Event).
   */
  onEnterGeofence?: (zone: GeofenceZone) => void;
  /**
   * Callback ketika pengguna keluar dari batas radius geofence (Exit Event).
   */
  onExitGeofence?: (zone: GeofenceZone) => void;
  /**
   * Daftar area geofence kustom (opsional, default: GEOFENCE_ZONES).
   */
  customZones?: GeofenceZone[];
  /**
   * Style container kustom untuk peta.
   */
  style?: StyleProp<ViewStyle>;
}

function buildGeofenceLeafletHtml(
  zones: GeofenceZone[],
  initialLat: number,
  initialLng: number,
  initialActiveZoneId: string | null
): string {
  const zonesJson = JSON.stringify(zones);
  const activeIdJson = JSON.stringify(initialActiveZoneId);

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; overflow: hidden; background: #E2E8F0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .leaflet-control-attribution { font-size: 9px !important; opacity: 0.7; }
    .dest-pin {
      width: 30px; height: 30px; border-radius: 15px;
      background: #EA580C; border: 2.5px solid #FFFFFF;
      display: flex; align-items: center; justify-content: center;
      color: #FFFFFF; font-size: 13px; font-weight: 800;
      box-shadow: 0 2px 6px rgba(0,0,0,0.28);
      transition: transform 0.2s ease, background 0.2s ease;
    }
    .dest-pin.active {
      background: #10B981;
      transform: scale(1.18);
    }
    .user-wrap {
      position: relative; width: 40px; height: 40px;
      display: flex; align-items: center; justify-content: center;
    }
    .user-pulse {
      position: absolute; width: 36px; height: 36px; border-radius: 18px;
      background: rgba(29, 78, 216, 0.28);
      animation: pulse 1.8s infinite;
    }
    .user-pulse.active { background: rgba(16, 185, 129, 0.35); }
    .user-dot {
      position: relative; z-index: 2;
      width: 20px; height: 20px; border-radius: 10px;
      background: #1D4ED8; border: 3px solid #FFFFFF;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    }
    .user-dot.active { background: #10B981; }
    @keyframes pulse {
      0% { transform: scale(0.75); opacity: 0.9; }
      70% { transform: scale(1.3); opacity: 0.1; }
      100% { transform: scale(0.75); opacity: 0; }
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const zones = ${zonesJson};
    let activeZoneId = ${activeIdJson};
    let userLat = ${initialLat};
    let userLng = ${initialLng};

    const map = L.map('map', {
      center: [userLat, userLng],
      zoom: 14,
      zoomControl: false,
      attributionControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    const circleMap = {};
    const destMarkerMap = {};

    function createDestIcon(isActive) {
      return L.divIcon({
        className: '',
        html: '<div class="dest-pin ' + (isActive ? 'active' : '') + '">' + (isActive ? '✓' : '★') + '</div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -16]
      });
    }

    function createUserIcon(isInside) {
      return L.divIcon({
        className: '',
        html: '<div class="user-wrap"><div class="user-pulse ' + (isInside ? 'active' : '') + '"></div><div class="user-dot ' + (isInside ? 'active' : '') + '"></div></div>',
        iconSize: [40, 40],
        iconAnchor: [20, 20],
        popupAnchor: [0, -18]
      });
    }

    zones.forEach(function(zone) {
      const isActive = activeZoneId === zone.id;
      const circle = L.circle([zone.latitude, zone.longitude], {
        radius: zone.radius,
        weight: isActive ? 3 : 2,
        color: isActive ? '#10B981' : '#1D4ED8',
        fillColor: isActive ? '#10B981' : '#1D4ED8',
        fillOpacity: isActive ? 0.24 : 0.12
      }).addTo(map);
      circleMap[zone.id] = circle;

      const marker = L.marker([zone.latitude, zone.longitude], {
        icon: createDestIcon(isActive)
      }).addTo(map);
      marker.bindPopup('<b>' + zone.name + '</b><br/>' + zone.category + ' &bull; Radius ' + zone.radius + 'm');
      destMarkerMap[zone.id] = marker;
    });

    const userMarker = L.marker([userLat, userLng], {
      icon: createUserIcon(Boolean(activeZoneId)),
      zIndexOffset: 1000
    }).addTo(map);
    userMarker.bindPopup('<b>Lokasi Anda</b>');

    window.updateGeofenceState = function(lat, lng, newActiveId, shouldFly, zoomLevel) {
      userLat = lat;
      userLng = lng;
      activeZoneId = newActiveId || null;

      userMarker.setLatLng([userLat, userLng]);
      userMarker.setIcon(createUserIcon(Boolean(activeZoneId)));

      zones.forEach(function(zone) {
        const isActive = activeZoneId === zone.id;
        if (circleMap[zone.id]) {
          circleMap[zone.id].setStyle({
            weight: isActive ? 3 : 2,
            color: isActive ? '#10B981' : '#1D4ED8',
            fillColor: isActive ? '#10B981' : '#1D4ED8',
            fillOpacity: isActive ? 0.24 : 0.12
          });
        }
        if (destMarkerMap[zone.id]) {
          destMarkerMap[zone.id].setIcon(createDestIcon(isActive));
        }
      });

      if (shouldFly) {
        map.flyTo([userLat, userLng], zoomLevel || 15, { duration: 0.65 });
      }
    };

    window.flyToCoordinates = function(lat, lng, zoomLevel) {
      map.flyTo([lat, lng], zoomLevel || 14, { duration: 0.65 });
    };
  </script>
</body>
</html>`;
}

export const LokaltripMapView: React.FC<LokaltripMapViewProps> = ({
  userLatitude,
  userLongitude,
  onEnterGeofence,
  onExitGeofence,
  customZones = GEOFENCE_ZONES,
  style,
}) => {
  const { colors: Colors, darkMode } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, darkMode), [Colors, darkMode]);
  const webViewRef = useRef<WebView | null>(null);
  const [initialCoords] = useState(() => ({
    lat: userLatitude ?? DEFAULT_MAP_COORDINATES.latitude,
    lng: userLongitude ?? DEFAULT_MAP_COORDINATES.longitude,
  }));

  // Responsivitas tinggi layar & toggle expand
  const { height: screenHeight } = useWindowDimensions();
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const dynamicMapHeight = isExpanded
    ? Math.min(screenHeight * 0.65, 540)
    : Math.min(Math.max(screenHeight * 0.44, 320), 440);

  // State simulasi koordinat (untuk pengujian demo tanpa berpindah lokasi fisik)
  const [simulatedLat, setSimulatedLat] = useState<number | null>(null);
  const [simulatedLng, setSimulatedLng] = useState<number | null>(null);
  const [selectedZoneIndex, setSelectedZoneIndex] = useState<number>(0);
  const [isBannerVisible, setIsBannerVisible] = useState<boolean>(true);
  const [isMapReady, setIsMapReady] = useState<boolean>(false);

  // Target destinasi untuk simulasi masuk/keluar
  const targetZone = customZones[selectedZoneIndex] || customZones[0];

  // Koordinat efektif yang sedang digunakan (prioritas: Simulasi > Props GPS > Default)
  const effectiveLat = simulatedLat ?? userLatitude ?? DEFAULT_MAP_COORDINATES.latitude;
  const effectiveLng = simulatedLng ?? userLongitude ?? DEFAULT_MAP_COORDINATES.longitude;

  // Evaluasi status geofence menggunakan rumus Haversine
  const geofenceResult = useMemo(() => {
    return checkGeofenceStatus(effectiveLat, effectiveLng, customZones);
  }, [effectiveLat, effectiveLng, customZones]);

  const activeZoneId = geofenceResult.activeZone?.id ?? null;

  // Bangun HTML Leaflet sekali per perubahan daftar zona agar WebView tidak reload terus-menerus
  const leafletHtml = useMemo(
    () =>
      buildGeofenceLeafletHtml(
        customZones,
        initialCoords.lat,
        initialCoords.lng,
        null
      ),
    [customZones, initialCoords.lat, initialCoords.lng]
  );

  const pushStateToMap = useCallback(
    (lat: number, lng: number, zoneId: string | null, shouldFly = false, zoom = 15) => {
      const wv = webViewRef.current as { injectJavaScript?: (script: string) => void } | null;
      if (!wv?.injectJavaScript) return;
      const js = `
        if (typeof window.updateGeofenceState === 'function') {
          window.updateGeofenceState(${lat}, ${lng}, ${JSON.stringify(zoneId)}, ${shouldFly}, ${zoom});
        }
        true;
      `;
      wv.injectJavaScript(js);
    },
    []
  );

  const flyCameraTo = useCallback((lat: number, lng: number, zoom = 14) => {
    const wv = webViewRef.current as { injectJavaScript?: (script: string) => void } | null;
    if (!wv?.injectJavaScript) return;
    const js = `
      if (typeof window.flyToCoordinates === 'function') {
        window.flyToCoordinates(${lat}, ${lng}, ${zoom});
      }
      true;
    `;
    wv.injectJavaScript(js);
  }, []);

  // Sinkronkan posisi marker & warna lingkaran geofence ke Leaflet setiap koordinat berubah
  useEffect(() => {
    if (!isMapReady) return;
    pushStateToMap(effectiveLat, effectiveLng, activeZoneId, false);
  }, [isMapReady, effectiveLat, effectiveLng, activeZoneId, pushStateToMap]);

  // Ref untuk melacak perubahan status enter/exit geofence
  const prevInsideZoneIdRef = useRef<string | null>(null);

  useEffect(() => {
    const currentZone = geofenceResult.activeZone;
    const currentZoneId = currentZone ? currentZone.id : null;
    const prevZoneId = prevInsideZoneIdRef.current;

    if (currentZone && currentZoneId !== prevZoneId) {
      // Enter Event terpicu!
      if (onEnterGeofence) {
        onEnterGeofence(currentZone);
      }
    } else if (!currentZone && prevZoneId) {
      // Exit Event terpicu!
      const previousZone = customZones.find((z) => z.id === prevZoneId);
      if (previousZone && onExitGeofence) {
        onExitGeofence(previousZone);
      }
    }

    prevInsideZoneIdRef.current = currentZoneId;
  }, [geofenceResult.activeZone, customZones, onEnterGeofence, onExitGeofence]);

  // Handler: Pusatkan kamera peta ke posisi pengguna saat ini
  const handleCenterToUser = () => {
    flyCameraTo(effectiveLat, effectiveLng, 15);
  };

  // Handler: Simulasi masuk ke dalam radius area destinasi (Enter Event demo)
  const handleSimulateEnterArea = () => {
    const insideLat = targetZone.latitude + 0.0006;
    const insideLng = targetZone.longitude + 0.0006;

    setSimulatedLat(insideLat);
    setSimulatedLng(insideLng);
    setIsBannerVisible(true);
    pushStateToMap(insideLat, insideLng, targetZone.id, true, 16);
  };

  // Handler: Simulasi keluar dari radius area destinasi (Exit Event demo)
  const handleSimulateExitArea = () => {
    const outsideLat = targetZone.latitude + 0.016;
    const outsideLng = targetZone.longitude + 0.016;

    setSimulatedLat(outsideLat);
    setSimulatedLng(outsideLng);
    pushStateToMap(outsideLat, outsideLng, null, true, 13);
  };

  // Handler: Reset koordinat simulasi kembali ke GPS asli
  const handleResetSimulation = () => {
    setSimulatedLat(null);
    setSimulatedLng(null);
    const realLat = userLatitude ?? DEFAULT_MAP_COORDINATES.latitude;
    const realLng = userLongitude ?? DEFAULT_MAP_COORDINATES.longitude;
    const realResult = checkGeofenceStatus(realLat, realLng, customZones);
    pushStateToMap(realLat, realLng, realResult.activeZone?.id ?? null, true, 14);
  };

  // Ganti destinasi target untuk pengujian simulasi
  const handleNextTargetZone = () => {
    const nextIdx = (selectedZoneIndex + 1) % customZones.length;
    setSelectedZoneIndex(nextIdx);
    const nextZone = customZones[nextIdx];
    if (nextZone) {
      flyCameraTo(nextZone.latitude, nextZone.longitude, 14);
    }
  };

  return (
    <View style={[styles.container, { height: dynamicMapHeight }, style]}>
      {/* =================================================================== */}
      {/* 1. PETA LEAFLET (OPENSTREETMAP) DENGAN MARKER & LINGKARAN GEOFENCE  */}
      {/* =================================================================== */}
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: leafletHtml }}
        style={styles.map}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        nestedScrollEnabled={true}
        overScrollMode="never"
        onLoadEnd={() => {
          setIsMapReady(true);
          pushStateToMap(effectiveLat, effectiveLng, activeZoneId, true, 14);
        }}
      />

      {/* =================================================================== */}
      {/* 2. FEEDBACK BANNER INTERAKTIF (ENTER GEOFENCE EVENT)                */}
      {/* =================================================================== */}
      {geofenceResult.isInsideGeofence &&
        geofenceResult.activeZone &&
        isBannerVisible && (
          <View style={styles.enterBannerWrapper}>
            <View style={styles.enterBanner}>
              <View style={styles.bannerIconBox}>
                <Ionicons name="sparkles" size={22} color="#10B981" />
              </View>

              <View style={styles.bannerContent}>
                <View style={styles.bannerHeaderRow}>
                  <Text style={styles.bannerTagText}>ENTER EVENT AKTIF</Text>
                  <Text style={styles.bannerRadiusText}>
                    Radius {geofenceResult.activeZone.radius}m
                  </Text>
                </View>

                <Text style={styles.bannerTitleText} numberOfLines={1}>
                  Anda masuk area wisata {geofenceResult.activeZone.name}!
                </Text>

                <Text style={styles.bannerDescText} numberOfLines={1}>
                  {geofenceResult.activeZone.location},{' '}
                  {geofenceResult.activeZone.city}
                </Text>

                <View style={styles.bannerDistanceRow}>
                  <Feather name="navigation" size={12} color="#059669" />
                  <Text style={styles.bannerDistanceText}>
                    Jarak ke titik sentral:{' '}
                    {formatDistance(geofenceResult.distanceToActiveZone)}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.bannerCloseBtn}
                onPress={() => setIsBannerVisible(false)}
                hitSlop={8}
                accessibilityLabel="Tutup notifikasi"
              >
                <Ionicons name="close" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>
          </View>
        )}

      {/* =================================================================== */}
      {/* 3. STATUS BAR GEOFENCE (DI LUAR AREA)                               */}
      {/* =================================================================== */}
      {!geofenceResult.isInsideGeofence && (
        <View style={styles.outsideStatusBadge}>
          <Ionicons name="radio-outline" size={14} color="#64748B" />
          <Text style={styles.outsideStatusText}>
            Di luar area wisata • Terdekat:{' '}
            <Text style={{ fontWeight: '700', color: '#1E293B' }}>
              {geofenceResult.nearestZone?.zone.name || 'Destinasi'}
            </Text>{' '}
            ({formatDistance(geofenceResult.nearestZone?.distance)})
          </Text>
        </View>
      )}

      {/* =================================================================== */}
      {/* 4. FLOATING MAP CONTROLS (EXPAND/COLLAPSE & LOKASI SAYA)            */}
      {/* =================================================================== */}
      <View style={styles.mapControlsColumn}>
        <TouchableOpacity
          style={styles.mapToolBtn}
          activeOpacity={0.8}
          onPress={() => setIsExpanded((prev) => !prev)}
          accessibilityLabel={isExpanded ? 'Perkecil tampilan peta' : 'Perbesar tampilan peta'}
        >
          <Ionicons
            name={isExpanded ? 'contract-outline' : 'expand-outline'}
            size={18}
            color="#1E293B"
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.mapToolBtn}
          activeOpacity={0.8}
          onPress={handleCenterToUser}
          accessibilityLabel="Pusatkan kembali kamera ke pengguna"
        >
          <Ionicons name="locate" size={20} color="#1D4ED8" />
        </TouchableOpacity>
      </View>

      {/* =================================================================== */}
      {/* 5. TOOLBAR KONTROL SIMULASI GEOFENCE                                */}
      {/* =================================================================== */}
      <View style={styles.simulationControlCard}>
        <View style={styles.simHeaderRow}>
          <View style={styles.simTitleGroup}>
            <Ionicons name="hardware-chip-outline" size={16} color="#1D4ED8" />
            <Text style={styles.simTitleText} numberOfLines={1}>
              Simulasi Geofence: {targetZone.name}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.switchTargetBtn}
            onPress={handleNextTargetZone}
            activeOpacity={0.7}
          >
            <Text style={styles.switchTargetText}>Ganti Target ❯</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.simButtonRow}>
          <TouchableOpacity
            style={[
              styles.simActionBtn,
              styles.simEnterBtn,
              geofenceResult.isInsideGeofence && styles.simBtnDisabled,
            ]}
            onPress={handleSimulateEnterArea}
            activeOpacity={0.8}
          >
            <Ionicons name="enter-outline" size={16} color="#FFFFFF" />
            <Text style={styles.simEnterBtnText}>Simulasi Masuk Area</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.simActionBtn, styles.simExitBtn]}
            onPress={handleSimulateExitArea}
            activeOpacity={0.8}
          >
            <Ionicons name="exit-outline" size={16} color="#1E293B" />
            <Text style={styles.simExitBtnText}>Keluar Area</Text>
          </TouchableOpacity>

          {simulatedLat !== null && (
            <TouchableOpacity
              style={styles.simResetBtn}
              onPress={handleResetSimulation}
              activeOpacity={0.7}
              accessibilityLabel="Reset ke posisi GPS"
            >
              <Ionicons name="refresh" size={16} color="#EF4444" />
            </TouchableOpacity>
          )}
        </View>

        {simulatedLat !== null && (
          <Text style={styles.simStatusIndicator}>
            Mode Simulasi Aktif ({effectiveLat.toFixed(4)}, {effectiveLng.toFixed(4)})
          </Text>
        )}
      </View>
    </View>
  );
};

export default LokaltripMapView;

const createStyles = (Colors: ThemePalette, darkMode: boolean) => StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: Colors.surfaceSubtle,
  },
  map: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.surfaceSubtle,
  },
  enterBannerWrapper: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    zIndex: 10,
  },
  enterBanner: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1.5,
    borderColor: Colors.success,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 6,
  },
  bannerIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  bannerContent: {
    flex: 1,
  },
  bannerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  bannerTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.success,
    backgroundColor: Colors.successLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    letterSpacing: 0.5,
  },
  bannerRadiusText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  bannerTitleText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
  },
  bannerDescText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  bannerDistanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bannerDistanceText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.success,
  },
  bannerCloseBtn: {
    padding: 4,
    marginLeft: 6,
  },
  outsideStatusBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    backgroundColor: darkMode ? 'rgba(30, 41, 59, 0.94)' : 'rgba(255, 255, 255, 0.94)',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
    zIndex: 9,
  },
  outsideStatusText: {
    fontSize: 12,
    color: Colors.textSecondary,
    flex: 1,
  },
  mapControlsColumn: {
    position: 'absolute',
    right: 14,
    bottom: 126,
    gap: 8,
    zIndex: 10,
  },
  mapToolBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  simulationControlCard: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
    zIndex: 10,
  },
  simHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  simTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  simTitleText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    flex: 1,
  },
  switchTargetBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: Colors.oceanLight,
    borderRadius: 6,
  },
  switchTargetText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.ocean,
  },
  simButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  simActionBtn: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  simEnterBtn: {
    backgroundColor: '#10B981',
  },
  simEnterBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  simExitBtn: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  simExitBtnText: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  simBtnDisabled: {
    opacity: 0.6,
  },
  simResetBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: Colors.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  simStatusIndicator: {
    marginTop: 6,
    fontSize: 10,
    color: Colors.success,
    textAlign: 'center',
    fontWeight: '600',
  },
});
