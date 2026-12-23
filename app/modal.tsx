import { showCoursework } from '@/src/constants/coursework';
import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAppTheme, ThemePalette } from '@/src/hooks/useAppTheme';
import { BrandLogo } from '@/src/components/common/BrandLogo';

export default function ModalScreen() {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <BrandLogo size={76} borderRadius={22} style={styles.logoBox} />

      <Text style={styles.title}>
        Lokal<Text style={{ color: Colors.primary }}>Trip</Text>
      </Text>
      <Text style={styles.version}>Versi 1.0.0</Text>

      <Text style={styles.description}>
        Platform penjelajahan budaya dan wisata lokal nusantara yang menghubungkan
        wisatawan langsung dengan pemandu desa, destinasi alam tersembunyi, dan
        maestro pengrajin tangan Indonesia.
      </Text>

      <View style={styles.featureList}>
        <View style={styles.featureItem}>
          <Ionicons name="calendar" size={20} color={Colors.primary} />
          <View style={styles.featureTextCol}>
            <Text style={styles.featureTitle}>1. Booking Experience</Text>
            <Text style={styles.featureDesc}>
              Tur budaya & kelas kerajinan bersama pemandu lokal berlisensi.
            </Text>
          </View>
        </View>

        <View style={styles.featureItem}>
          <Ionicons name="map" size={20} color={Colors.secondary} />
          <View style={styles.featureTextCol}>
            <Text style={styles.featureTitle}>2. Hidden Gems Map</Text>
            <Text style={styles.featureDesc}>
              Peta interaktif kepulauan dengan rekomendasi & ulasan penjelajah.
            </Text>
          </View>
        </View>

        <View style={styles.featureItem}>
          <MaterialCommunityIcons name="shopping" size={20} color={Colors.accent} />
          <View style={styles.featureTextCol}>
            <Text style={styles.featureTitle}>3. Artisan Store</Text>
            <Text style={styles.featureDesc}>
              Marketplace kerajinan adiluhung otentik langsung dari desa pengrajin.
            </Text>
          </View>
        </View>

        {showCoursework && (
          <View style={styles.featureItem}>
            <Ionicons name="checkbox" size={20} color="#1D4ED8" />
            <View style={styles.featureTextCol}>
              <Text style={styles.featureTitle}>4. Todo List Async (Week 8/9)</Text>
              <Text style={styles.featureDesc}>
                Simulasi CRUD tugas asinkron dengan REST API JSONPlaceholder (GET, POST, PATCH, DELETE).
              </Text>
            </View>
          </View>
        )}
      </View>

      {showCoursework && (
        <>
          <Pressable
            onPress={() => {
              if (router.canDismiss()) {
                router.dismiss();
              } else if (router.canGoBack()) {
                router.back();
              }
              setTimeout(() => {
                router.navigate('/(tabs)/todos' as any);
              }, 80);
            }}
            style={({ pressed }) => [styles.todoBtn, pressed && { opacity: 0.85 }]}>
            <Ionicons name="checkbox-outline" size={18} color="#FFF" style={{ marginRight: 8 }} />
            <Text style={styles.todoBtnText}>Buka Todo List Async (Week 8/9)</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              if (router.canDismiss()) {
                router.dismiss();
              } else if (router.canGoBack()) {
                router.back();
              }
              setTimeout(() => {
                router.push('/notifications' as any);
              }, 80);
            }}
            style={({ pressed }) => [styles.notifBtn, pressed && { opacity: 0.85 }]}>
            <Ionicons name="paper-plane-outline" size={18} color="#FFF" style={{ marginRight: 8 }} />
            <Text style={styles.notifBtnText}>Uji Kirim Notifikasi — Task 02</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/docs' as any)}
            style={styles.docsBtn}>
            <Ionicons name="book-outline" size={16} color="#FFF" style={{ marginRight: 6 }} />
            <Text style={styles.docsBtnText}>Buka Dokumentasi (Codelab-2)</Text>
          </Pressable>
        </>
      )}

      <Pressable
        onPress={() => {
          if (router.canDismiss()) {
            router.dismiss();
          } else if (router.canGoBack()) {
            router.back();
          }
        }}
        style={styles.closeBtn}>
        <Text style={styles.closeBtnText}>Tutup</Text>
      </Pressable>
    </ScrollView>
  );
}

const createStyles = (Colors: ThemePalette) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    alignItems: 'center',
    padding: 24,
  },
  logoBox: {
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.text,
  },
  version: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    marginBottom: 16,
  },
  description: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  featureList: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 16,
    marginBottom: 24,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  featureTextCol: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
  },
  featureDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  todoBtn: {
    backgroundColor: '#1D4ED8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 12,
    marginBottom: 10,
    width: '100%',
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  todoBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  notifBtn: {
    backgroundColor: '#EAB308',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 12,
    marginBottom: 10,
    width: '100%',
    shadowColor: '#CA8A04',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  notifBtnText: {
    color: '#1E293B',
    fontSize: 14,
    fontWeight: '800',
  },
  docsBtn: {
    backgroundColor: '#222222',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 12,
    width: '100%',
  },
  docsBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  closeBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
