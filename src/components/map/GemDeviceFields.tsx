import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { UseLokaltripLocationReturn } from '@/hooks/useLokaltripLocation';
import { useAppTheme, ThemePalette } from '@/src/hooks/useAppTheme';
import { imagePickerService } from '@/src/services/imagePickerService';

interface Props {
  gps: UseLokaltripLocationReturn;
  region: string;
  useGps: boolean;
  onUseGpsChange: (selected: boolean) => void;
  photoUri: string | null;
  onPhotoChange: (uri: string | null) => void;
}

export function GemDeviceFields({ gps, region, useGps, onUseGpsChange, photoUri, onPhotoChange }: Props) {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const [photoError, setPhotoError] = useState('');
  const photoRequest = useRef<symbol | null>(null);

  useEffect(() => {
    return () => { photoRequest.current = null; };
  }, []);

  async function pickPhoto() {
    const request = Symbol();
    photoRequest.current = request;
    setPhotoError('');
    const result = await imagePickerService.pickImageFromGallery({
      allowsEditing: false,
      includeBase64: false,
    });
    if (request !== photoRequest.current) return;
    if (result.errorMessage) setPhotoError(result.errorMessage);
    if (!result.canceled && result.uri) onPhotoChange(result.uri);
  }

  let pinDescription = `Pin memakai perkiraan tengah wilayah ${region}.`;
  if (useGps) {
    if (gps.loading) pinDescription = 'Sedang mengambil lokasi perangkat…';
    else if (gps.error) pinDescription = gps.error;
    else if (gps.location) {
      pinDescription = `Titik GPS: ${gps.location.latitude.toFixed(6)}, ${gps.location.longitude.toFixed(6)}`;
      if (gps.accuracy !== null) pinDescription += ` (±${Math.round(gps.accuracy)} m)`;
    }
  }

  return (
    <View style={styles.fields}>
      <Text style={styles.label}>Titik pada peta</Text>
      <Text accessibilityLiveRegion="polite" style={styles.hint}>{pinDescription}</Text>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          disabled={useGps && gps.loading}
          onPress={() => {
            onUseGpsChange(true);
            void gps.refreshLocation();
          }}
          style={styles.action}>
          <Text style={styles.actionText}>{useGps ? 'Perbarui titik GPS' : 'Gunakan GPS perangkat'}</Text>
        </Pressable>
        {useGps && (
          <Pressable accessibilityRole="button" onPress={() => onUseGpsChange(false)} style={styles.action}>
            <Text style={styles.actionText}>Pakai perkiraan wilayah</Text>
          </Pressable>
        )}
      </View>

      <Text style={styles.label}>Foto destinasi (opsional)</Text>
      {photoUri && <Image source={{ uri: photoUri }} accessibilityLabel="Pratinjau foto destinasi" style={styles.photo} />}
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={pickPhoto} style={styles.action}>
          <Text style={styles.actionText}>{photoUri ? 'Ganti foto' : 'Pilih dari galeri'}</Text>
        </Pressable>
        {photoUri && (
          <Pressable accessibilityRole="button" style={styles.action} onPress={() => {
            photoRequest.current = null;
            setPhotoError('');
            onPhotoChange(null);
          }}>
            <Text style={styles.actionText}>Hapus foto</Text>
          </Pressable>
        )}
      </View>
      {!!photoError && <Text accessibilityRole="alert" style={styles.hint}>{photoError}</Text>}
    </View>
  );
}

const createStyles = (Colors: ThemePalette) => StyleSheet.create({
  fields: { gap: 8 },
  label: { fontSize: 12, fontWeight: '700', color: Colors.text },
  hint: { fontSize: 13, lineHeight: 19, color: Colors.textSecondary },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  action: {
    minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10,
    borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surfaceSubtle,
  },
  actionText: { color: Colors.primary, fontWeight: '600', fontSize: 13 },
  photo: { width: '100%', height: 150, borderRadius: 10 },
});
