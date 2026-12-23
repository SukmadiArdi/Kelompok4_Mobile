import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAppTheme, ThemePalette } from '@/src/hooks/useAppTheme';
import { searchWeatherLocations } from '@/src/services/weatherService';
import type { NusantaraDestinationPoint } from '@/src/types';

export function WeatherLocationSearch({ onSelect }: { onSelect: (place: NusantaraDestinationPoint) => void }) {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<NusantaraDestinationPoint[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  function changeQuery(value: string) {
    request.current?.abort();
    setQuery(value);
    setPlaces([]);
    setMessage('');
    setLoading(false);
  }

  async function search() {
    const name = query.trim();
    if (name.length < 2 || loading) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setMessage('');
    setPlaces([]);
    Keyboard.dismiss();
    try {
      const results = await searchWeatherLocations(name, controller.signal);
      if (!controller.signal.aborted) {
        setPlaces(results);
        if (!results.length) setMessage('Daerah belum ditemukan. Coba nama kota atau kecamatan terdekat.');
      }
    } catch {
      if (!controller.signal.aborted) setMessage('Pencarian gagal. Periksa koneksi lalu coba lagi.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          accessibilityLabel="Cari daerah untuk melihat cuaca"
          placeholder="Cari daerah di Indonesia"
          placeholderTextColor={Colors.textMuted}
          value={query}
          onChangeText={changeQuery}
          returnKeyType="search"
          onSubmitEditing={search}
        />
        <Pressable
          style={styles.button}
          accessibilityRole="button"
          accessibilityLabel="Cari daerah"
          disabled={loading || query.trim().length < 2}
          onPress={search}>
          {loading ? <ActivityIndicator color={Colors.ocean} /> : <Text style={styles.label}>Cari</Text>}
        </Pressable>
      </View>
      {message ? <Text accessibilityLiveRegion="polite" style={styles.detail}>{message}</Text> : null}
      {places.map((place) => (
        <Pressable
          key={place.id}
          style={styles.result}
          accessibilityRole="button"
          onPress={() => {
            onSelect(place);
            changeQuery('');
          }}>
          <Text style={styles.label}>{place.name}</Text>
          {place.region ? <Text style={styles.detail}>{place.region}</Text> : null}
        </Pressable>
      ))}
    </View>
  );
}

const createStyles = (Colors: ThemePalette) => StyleSheet.create({
  container: { gap: 6, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    color: Colors.text,
  },
  button: { minWidth: 48, alignItems: 'center', justifyContent: 'center' },
  result: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  label: { color: Colors.ocean, fontWeight: '700' },
  detail: { color: Colors.textSecondary, fontSize: 12 },
});
