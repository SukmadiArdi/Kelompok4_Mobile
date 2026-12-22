import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useColorScheme } from '@/components/useColorScheme';
import { useApp } from '@/src/context/AppContext';
import { getThemeColors } from '@/src/constants/Theme';
import { NusantaraDestinationPoint } from '@/src/types';
import { useDestinationWeather } from '@/src/hooks/useDestinationWeather';
import { WeatherLocationSearch } from './WeatherLocationSearch';

interface DestinationWeatherCardProps {
  destinations?: NusantaraDestinationPoint[];
  latitude?: number;
  longitude?: number;
  destinationName?: string;
  compact?: boolean;
}

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

function formatForecastDay(dateStr: string, index: number): string {
  if (index === 0) return 'Hari Ini';
  if (index === 1) return 'Besok';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const monthIdx = Number(parts[1]) - 1;
  const dayNum = Number(parts[2]);
  const monthName = SHORT_MONTHS[monthIdx] || parts[1];
  return `${dayNum} ${monthName}`;
}

export const DestinationWeatherCard: React.FC<DestinationWeatherCardProps> = ({
  destinations,
  latitude = -7.7956,
  longitude = 110.3695,
  destinationName = 'Yogyakarta',
  compact = false,
}) => {
  const systemScheme = useColorScheme();
  const { userPreferences } = useApp();
  const themeColors = getThemeColors(userPreferences.theme, systemScheme);

  const [selectedPlace, setSelectedPlace] = useState<NusantaraDestinationPoint | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');

  const activeDest = destinations ? selectedPlace ?? destinations[0] : selectedPlace;

  const activeLat = activeDest ? activeDest.lat : latitude;
  const activeLng = activeDest ? activeDest.lng : longitude;
  const activeName = activeDest ? activeDest.name : destinationName;

  const { weather, loading, error, refresh } = useDestinationWeather(
    activeLat,
    activeLng,
    activeName
  );

  const handleUseCurrentLocation = async () => {
    setGpsLoading(true);
    setGpsError('');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setGpsError('Izin lokasi ditolak. Aktifkan izin lokasi untuk cek cuaca sekitar Anda.');
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      let label = 'Lokasi Saya';
      let regionLabel = 'GPS Saat Ini';
      if (Platform.OS !== 'web') {
        try {
          const geo = await Location.reverseGeocodeAsync({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
          if (geo && geo.length > 0) {
            const first = geo[0];
            label = first.district || first.subregion || first.city || 'Lokasi Saya';
            regionLabel = [first.city, first.region].filter(Boolean).join(', ') || 'GPS Saat Ini';
          }
        } catch {
          // Koordinat tetap dipakai meski reverse geocode gagal
        }
      }

      setSelectedPlace({
        id: 'current-gps',
        name: label,
        region: regionLabel,
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      });
    } catch {
      setGpsError('Gagal membaca GPS perangkat. Pastikan layanan lokasi aktif.');
    } finally {
      setGpsLoading(false);
    }
  };

  return (
    <View
      style={[
        styles.card,
        compact && styles.cardCompact,
        {
          backgroundColor: themeColors.surface,
          borderColor: themeColors.border,
        },
      ]}>
      {/* Header Row */}
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <View style={styles.apiBadge}>
            <View style={[styles.liveDot, { backgroundColor: themeColors.success }]} />
            <Text style={[styles.apiBadgeText, { color: themeColors.ocean }]}>
              PREDIKSI CUACA LIVE • SE-INDONESIA
            </Text>
          </View>
          <Text style={[styles.cardTitle, { color: themeColors.text }]}>
            Cuaca {activeName}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            onPress={() => void handleUseCurrentLocation()}
            disabled={gpsLoading}
            style={({ pressed }) => [
              styles.gpsBtn,
              {
                backgroundColor:
                  activeDest?.id === 'current-gps'
                    ? themeColors.ocean
                    : themeColors.oceanLight,
              },
              pressed && styles.pressed,
            ]}>
            {gpsLoading ? (
              <ActivityIndicator size="small" color={themeColors.ocean} />
            ) : (
              <>
                <Ionicons
                  name="navigate"
                  size={13}
                  color={activeDest?.id === 'current-gps' ? '#FFFFFF' : themeColors.ocean}
                />
                <Text
                  style={[
                    styles.gpsBtnText,
                    {
                      color: activeDest?.id === 'current-gps' ? '#FFFFFF' : themeColors.ocean,
                    },
                  ]}>
                  Lokasi Saya
                </Text>
              </>
            )}
          </Pressable>

          <Pressable
            onPress={refresh}
            disabled={loading}
            hitSlop={8}
            style={({ pressed }) => [
              styles.refreshBtn,
              { backgroundColor: themeColors.oceanLight },
              pressed && styles.pressed,
            ]}>
            <Ionicons
              name="refresh"
              size={16}
              color={loading ? themeColors.textMuted : themeColors.ocean}
            />
          </Pressable>
        </View>
      </View>

      {gpsError ? (
        <Text style={[styles.gpsErrorText, { color: themeColors.danger }]}>
          {gpsError}
        </Text>
      ) : null}

      {/* Pencarian Bebas Kota / Kecamatan se-Indonesia */}
      {destinations && <WeatherLocationSearch onSelect={setSelectedPlace} />}

      {/* Pilihan Cepat Destinasi Populer */}
      {destinations && destinations.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRow}>
          {destinations.map((dest) => {
            const isSelected = dest.id === activeDest?.id;
            return (
              <Pressable
                key={dest.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => setSelectedPlace(dest)}
                style={[
                  styles.destPill,
                  {
                    backgroundColor: isSelected
                      ? themeColors.oceanLight
                      : themeColors.surfaceSubtle,
                    borderColor: isSelected ? themeColors.ocean : themeColors.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.destPillText,
                    {
                      color: isSelected ? themeColors.ocean : themeColors.textSecondary,
                      fontWeight: isSelected ? '700' : '600',
                    },
                  ]}>
                  {dest.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {/* Body States */}
      {loading ? (
        <View style={styles.stateBox}>
          <ActivityIndicator size="small" color={themeColors.ocean} />
          <Text style={[styles.stateText, { color: themeColors.textSecondary }]}>
            Mengambil data cuaca langsung untuk {activeName}...
          </Text>
        </View>
      ) : error ? (
        <View style={[styles.errorBox, { backgroundColor: themeColors.dangerLight }]}>
          <Ionicons name="cloud-offline-outline" size={24} color={themeColors.danger} />
          <Text style={[styles.errorTitle, { color: themeColors.danger }]}>
            Gagal Memuat Cuaca
          </Text>
          <Text style={[styles.errorDesc, { color: themeColors.textSecondary }]}>
            {error}
          </Text>
          <Pressable
            onPress={refresh}
            style={({ pressed }) => [
              styles.retryBtn,
              { backgroundColor: themeColors.primary },
              pressed && styles.pressed,
            ]}>
            <Ionicons name="refresh" size={14} color="#FFFFFF" />
            <Text style={styles.retryBtnText}>Coba Lagi</Text>
          </Pressable>
        </View>
      ) : weather ? (
        <>
          <View style={styles.mainWeatherRow}>
            <View style={styles.tempGroup}>
              <View
                style={[
                  styles.weatherIconCircle,
                  { backgroundColor: themeColors.accentLight },
                ]}>
                <Ionicons
                  name={weather.weatherIcon as keyof typeof Ionicons.glyphMap}
                  size={28}
                  color={themeColors.accent}
                />
              </View>
              <View>
                <Text style={[styles.tempValue, { color: themeColors.text }]}>
                  {weather.temperatureC.toFixed(1)}°C
                </Text>
                <Text style={[styles.weatherLabel, { color: themeColors.textSecondary }]}>
                  {weather.weatherLabel}
                </Text>
              </View>
            </View>

            <View style={styles.metricsCol}>
              <View style={styles.metricItem}>
                <Ionicons name="water-outline" size={14} color={themeColors.ocean} />
                <Text style={[styles.metricText, { color: themeColors.textSecondary }]}>
                  Lembap {weather.humidityPercent}%
                </Text>
              </View>
              <View style={styles.metricItem}>
                <Ionicons name="speedometer-outline" size={14} color={themeColors.primary} />
                <Text style={[styles.metricText, { color: themeColors.textSecondary }]}>
                  Angin {weather.windSpeedKmh} km/j
                </Text>
              </View>
              <View style={styles.metricItem}>
                <Ionicons name="location-outline" size={14} color={themeColors.textSecondary} />
                <Text style={[styles.metricText, { color: themeColors.textSecondary }]}>
                  {weather.elevationM} mdpl ({weather.timezone})
                </Text>
              </View>
            </View>
          </View>

          <View
            style={[
              styles.adviceBox,
              {
                backgroundColor: themeColors.oceanLight,
                borderColor: themeColors.border,
              },
            ]}>
            <Ionicons name="compass-outline" size={16} color={themeColors.ocean} />
            <Text style={[styles.adviceText, { color: themeColors.text }]}>
              {weather.travelAdvice}
            </Text>
          </View>

          {weather.dailyForecasts.length > 0 && (
            <View style={styles.forecastRow}>
              {weather.dailyForecasts.map((day, idx) => (
                <View
                  key={day.date}
                  style={[
                    styles.forecastItem,
                    {
                      backgroundColor: themeColors.surfaceSubtle,
                      borderColor: themeColors.border,
                    },
                  ]}>
                  <Text style={[styles.forecastDay, { color: themeColors.textSecondary }]}>
                    {formatForecastDay(day.date, idx)}
                  </Text>
                  <Text style={[styles.forecastTemp, { color: themeColors.text }]}>
                    {Math.round(day.tempMinC)}° – {Math.round(day.tempMaxC)}°C
                  </Text>
                  <View style={styles.rainRow}>
                    <Ionicons name="rainy-outline" size={11} color={themeColors.ocean} />
                    <Text style={[styles.rainText, { color: themeColors.ocean }]}>
                      {day.rainChancePercent}%
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 20,
    marginBottom: 18,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardCompact: {
    marginHorizontal: 0,
    marginBottom: 18,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
    gap: 8,
  },
  titleBlock: { flex: 1 },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: 16,
  },
  gpsBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  gpsErrorText: {
    fontSize: 11.5,
    marginBottom: 8,
  },
  apiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 3,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  apiBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  refreshBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.97 }],
  },
  pillsRow: {
    gap: 8,
    paddingBottom: 12,
  },
  destPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  destPillText: {
    fontSize: 12,
  },
  stateBox: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  stateText: {
    fontSize: 12,
    textAlign: 'center',
  },
  errorBox: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    gap: 6,
  },
  errorTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  errorDesc: {
    fontSize: 12,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  mainWeatherRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    gap: 10,
  },
  tempGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  weatherIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tempValue: {
    fontSize: 24,
    fontWeight: '800',
  },
  weatherLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricsCol: {
    gap: 4,
    alignItems: 'flex-end',
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricText: {
    fontSize: 11,
    fontWeight: '600',
  },
  adviceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  adviceText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '600',
  },
  forecastRow: {
    flexDirection: 'row',
    gap: 8,
  },
  forecastItem: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 9,
    alignItems: 'center',
    gap: 3,
  },
  forecastDay: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  forecastTemp: {
    fontSize: 12,
    fontWeight: '800',
  },
  rainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  rainText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
});

export default DestinationWeatherCard;
