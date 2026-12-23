import { showCoursework } from '@/src/constants/coursework';
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useColorScheme } from '@/components/useColorScheme';
import { getThemeColors, isDarkTheme } from '@/src/constants/Theme';
import { useApp } from '@/src/context/AppContext';
import { Header } from '@/src/components/common/Header';

export default function SettingsScreen() {
  const systemScheme = useColorScheme();
  const {
    userPreferences,
    updateUserPreferences,
    appState,
    lifecycleLogs,
    isStorageLoaded,
  } = useApp();

  const themeColors = getThemeColors(userPreferences.theme, systemScheme);
  const darkMode = isDarkTheme(userPreferences.theme, systemScheme);

  const themeOptions: { key: 'light' | 'dark' | 'system'; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: 'light', label: 'Terang', icon: 'sunny-outline' },
    { key: 'dark', label: 'Gelap', icon: 'moon-outline' },
    { key: 'system', label: 'Sistem', icon: 'phone-portrait-outline' },
  ];

  const langOptions: { key: 'id' | 'en'; label: string }[] = [
    { key: 'id', label: 'Bahasa Indonesia' },
    { key: 'en', label: 'English' },
  ];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: themeColors.background }]}>
      <Header
        title="Pengaturan & Preferensi"
        subtitle={darkMode ? 'Tema Gelap Aktif' : 'Tema Terang Aktif'}
        showBack={true}
        showCart={false}
        showNotification={false}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* 1. Preferensi Tampilan & Bahasa (AsyncStorage Persistence) */}
        <View
          style={[
            styles.card,
            { backgroundColor: themeColors.surface, borderColor: themeColors.border },
          ]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="color-palette-outline" size={20} color={themeColors.primary} />
            <Text style={[styles.sectionTitle, { color: themeColors.text }]}>
              Tampilan dan Bahasa
            </Text>
          </View>
          {showCoursework && (
            <Text style={[styles.sectionDesc, { color: themeColors.textSecondary }]}>
              Status Hydration: {isStorageLoaded ? 'Terpulihkan dari AsyncStorage' : 'Memuat...'}
            </Text>
          )}

          <Text style={[styles.inputLabel, { color: themeColors.textSecondary }]}>
            Tema Aplikasi
          </Text>
          <View style={styles.pillRow}>
            {themeOptions.map((opt) => {
              const active = userPreferences.theme === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.optionPill,
                    {
                      backgroundColor: active
                        ? themeColors.primaryLight
                        : themeColors.surfaceSubtle,
                      borderColor: active ? themeColors.primary : themeColors.border,
                    },
                  ]}
                  onPress={() => void updateUserPreferences({ theme: opt.key })}
                  activeOpacity={0.8}>
                  <Ionicons
                    name={opt.icon}
                    size={15}
                    color={active ? themeColors.primary : themeColors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.optionPillText,
                      { color: active ? themeColors.primary : themeColors.text },
                    ]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.inputLabel, { color: themeColors.textSecondary, marginTop: 14 }]}>
            Bahasa
          </Text>
          <View style={styles.pillRow}>
            {langOptions.map((opt) => {
              const active = userPreferences.language === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.optionPill,
                    {
                      backgroundColor: active
                        ? themeColors.primaryLight
                        : themeColors.surfaceSubtle,
                      borderColor: active ? themeColors.primary : themeColors.border,
                    },
                  ]}
                  onPress={() => void updateUserPreferences({ language: opt.key })}
                  activeOpacity={0.8}>
                  <Text
                    style={[
                      styles.optionPillText,
                      { color: active ? themeColors.primary : themeColors.text },
                    ]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={[styles.switchRow, { borderTopColor: themeColors.border }]}>
            <View style={styles.switchTextCol}>
              <Text style={[styles.switchTitle, { color: themeColors.text }]}>
                Notifikasi Promo & Trip
              </Text>
              <Text style={[styles.switchSub, { color: themeColors.textSecondary }]}>
                Simpan preferensi notifikasi lokal
              </Text>
            </View>
            <Switch
              value={userPreferences.notificationsEnabled}
              onValueChange={(val) =>
                void updateUserPreferences({ notificationsEnabled: val })
              }
              trackColor={{ false: themeColors.border, true: themeColors.primaryLight }}
              thumbColor={
                userPreferences.notificationsEnabled ? themeColors.primary : '#FFF'
              }
            />
          </View>

          <TouchableOpacity
            style={[
              styles.switchRow,
              { borderTopColor: themeColors.border, paddingVertical: 14 },
            ]}
            onPress={() => router.push('/notifications')}
            activeOpacity={0.75}>
            <View style={styles.switchTextCol}>
              <Text style={[styles.switchTitle, { color: themeColors.text }]}>
                Pusat Notifikasi & Pengingat
              </Text>
              <Text style={[styles.switchSub, { color: themeColors.textSecondary }]}>
                Kelola pengingat terjadwal, Token Push, & deep link
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={themeColors.primary} />
          </TouchableOpacity>

          <View style={[styles.switchRow, { borderTopColor: themeColors.border }]}>
            <View style={styles.switchTextCol}>
              <Text style={[styles.switchTitle, { color: themeColors.text }]}>
                Mode Hemat Data / Offline Cache
              </Text>
              <Text style={[styles.switchSub, { color: themeColors.textSecondary }]}>
                Simpan preferensi mode offline
              </Text>
            </View>
            <Switch
              value={userPreferences.offlineMode}
              onValueChange={(val) => void updateUserPreferences({ offlineMode: val })}
              trackColor={{ false: themeColors.border, true: themeColors.primaryLight }}
              thumbColor={userPreferences.offlineMode ? themeColors.primary : '#FFF'}
            />
          </View>
        </View>

        {/* 3. App Lifecycle Monitor (Task 03 - AppState) */}
        {showCoursework && (
          <View
            style={[
              styles.card,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
            ]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="pulse-outline" size={20} color={themeColors.success} />
              <Text style={[styles.sectionTitle, { color: themeColors.text }]}>
                App Lifecycle (AppState)
              </Text>
              <View
                style={[
                  styles.stateBadge,
                  { backgroundColor: themeColors.successLight },
                ]}>
                <Text style={[styles.stateBadgeText, { color: themeColors.success }]}>
                  {appState.toUpperCase()}
                </Text>
              </View>
            </View>
            <Text style={[styles.sectionDesc, { color: themeColors.textSecondary }]}>
              Coba pindah ke aplikasi lain (background) lalu kembali ke LokalTrip (foreground). State & preferensi otomatis diamankan saat keluar.
            </Text>

            {lifecycleLogs.map((item, idx) => (
              <View
                key={`${item.timestamp}-${idx}`}
                style={[
                  styles.logRow,
                  {
                    backgroundColor: themeColors.surfaceSubtle,
                    borderColor: themeColors.border,
                  },
                ]}>
                <Text style={[styles.logState, { color: themeColors.primary }]}>
                  [{item.timestamp}] {item.state.toUpperCase()}
                </Text>
                <Text style={[styles.logAction, { color: themeColors.textSecondary }]}>
                  {item.action}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  sectionDesc: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 6,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  optionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  optionPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    marginTop: 12,
    borderTopWidth: 1,
  },
  switchTextCol: {
    flex: 1,
    paddingRight: 12,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  switchSub: {
    fontSize: 12,
    marginTop: 2,
  },
  stateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  stateBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  logRow: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    marginTop: 8,
  },
  logState: {
    fontSize: 12,
    fontWeight: '700',
  },
  logAction: {
    fontSize: 12,
    marginTop: 2,
  },
});
