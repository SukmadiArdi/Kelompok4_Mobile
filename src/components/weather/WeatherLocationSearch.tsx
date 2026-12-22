import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from '@/components/useColorScheme';
import { useApp } from '@/src/context/AppContext';
import { getThemeColors } from '@/src/constants/Theme';
import { searchWeatherLocations } from '@/src/services/weatherService';
import type { NusantaraDestinationPoint } from '@/src/types';

export function WeatherLocationSearch({
  onSelect,
}: {
  onSelect: (place: NusantaraDestinationPoint) => void;
}) {
  const systemScheme = useColorScheme();
  const { userPreferences } = useApp();
  const themeColors = getThemeColors(userPreferences.theme, systemScheme);

  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<NusantaraDestinationPoint[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  async function runSearch(rawName: string, dismissKeyboard: boolean) {
    const name = rawName.trim();
    if (name.length < 2) {
      setPlaces([]);
      setMessage('');
      setLoading(false);
      return;
    }
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setMessage('');
    if (dismissKeyboard) Keyboard.dismiss();
    try {
      const results = await searchWeatherLocations(name, controller.signal);
      if (!controller.signal.aborted) {
        setPlaces(results);
        if (!results.length) {
          setMessage('Daerah belum ditemukan. Coba nama kota atau kecamatan lain.');
        }
      }
    } catch {
      if (!controller.signal.aborted) {
        setMessage('Pencarian gagal. Periksa koneksi lalu coba lagi.');
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  // Autocomplete debounce saat user mengetik kota/kecamatan se-Indonesia
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }
    const timer = setTimeout(() => {
      void runSearch(trimmed, false);
    }, 450);
    return () => clearTimeout(timer);
  }, [query]);

  function changeQuery(value: string) {
    request.current?.abort();
    setQuery(value);
    if (value.trim().length < 2) {
      setPlaces([]);
      setMessage('');
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View
          style={[
            styles.inputWrap,
            {
              backgroundColor: themeColors.surfaceSubtle,
              borderColor: themeColors.border,
            },
          ]}>
          <Ionicons name="search" size={16} color={themeColors.textMuted} />
          <TextInput
            style={[styles.input, { color: themeColors.text }]}
            accessibilityLabel="Cari kota atau kecamatan di Indonesia"
            placeholder="Cari kota/kecamatan (mis. Lowokwaru, Malang, Ubud)..."
            placeholderTextColor={themeColors.textMuted}
            value={query}
            onChangeText={changeQuery}
            returnKeyType="search"
            onSubmitEditing={() => void runSearch(query, true)}
          />
          {query.length > 0 && (
            <Pressable onPress={() => changeQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={16} color={themeColors.textMuted} />
            </Pressable>
          )}
        </View>

        <Pressable
          style={[
            styles.button,
            {
              backgroundColor: themeColors.ocean,
              opacity: query.trim().length < 2 ? 0.5 : 1,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Cari daerah"
          disabled={loading || query.trim().length < 2}
          onPress={() => void runSearch(query, true)}>
          {loading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Cari</Text>
          )}
        </Pressable>
      </View>

      {message ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.detail, { color: themeColors.textSecondary }]}>
          {message}
        </Text>
      ) : null}

      {places.length > 0 && (
        <View
          style={[
            styles.resultsBox,
            {
              backgroundColor: themeColors.surfaceSubtle,
              borderColor: themeColors.border,
            },
          ]}>
          {places.map((place) => (
            <Pressable
              key={place.id}
              style={[styles.result, { borderBottomColor: themeColors.border }]}
              accessibilityRole="button"
              onPress={() => {
                onSelect(place);
                changeQuery('');
              }}>
              <Ionicons name="location-outline" size={15} color={themeColors.ocean} />
              <View style={styles.resultTextCol}>
                <Text style={[styles.label, { color: themeColors.text }]}>{place.name}</Text>
                {place.region ? (
                  <Text style={[styles.detail, { color: themeColors.textSecondary }]}>
                    {place.region}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6, marginBottom: 10 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 42,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderRadius: 12,
  },
  input: { flex: 1, fontSize: 13, paddingVertical: 8 },
  button: {
    minWidth: 58,
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12.5 },
  resultsBox: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  resultTextCol: { flex: 1 },
  label: { fontWeight: '700', fontSize: 13 },
  detail: { fontSize: 11.5 },
});
