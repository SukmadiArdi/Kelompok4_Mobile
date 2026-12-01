import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Switch,
  Alert,
  Platform,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Colors } from '@/src/constants/Theme';
import { Header } from '@/src/components/common/Header';
import { useAuth } from '@/src/context/AuthContext';
import { useApp } from '@/src/context/AppContext';

export default function SettingsScreen() {
  const { user, isAuthenticated, isLoading: isAuthLoading, updateProfile, logout } = useAuth();
  const { userPreferences, updateUserPreferences } = useApp();

  const [isNameModalOpen, setIsNameModalOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleOpenQuickRename = () => {
    if (!user) return;
    setDraftName(user.name);
    setIsNameModalOpen(true);
  };

  const handleSaveQuickRename = async () => {
    const trimmed = draftName.trim();
    if (!trimmed) {
      Alert.alert('Peringatan', 'Nama tidak boleh kosong.');
      return;
    }
    setIsSaving(true);
    try {
      const res = await updateProfile({ name: trimmed });
      if (res.success) {
        setIsNameModalOpen(false);
        Alert.alert('Berhasil', 'Nama pengguna diperbarui di Global State (Home, Profile, & Settings).');
      } else {
        Alert.alert('Gagal', res.message || 'Gagal memperbarui nama.');
      }
    } catch {
      Alert.alert('Gagal', 'Terjadi kesalahan saat memperbarui nama.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined' && window.confirm
          ? window.confirm('Apakah Anda yakin ingin keluar dari akun Anda?')
          : true;
      if (confirmed) {
        void logout();
      }
      return;
    }

    Alert.alert('Konfirmasi Keluar', 'Apakah Anda yakin ingin keluar dari akun Anda?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Ya, Keluar',
        style: 'destructive',
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header
        title="Pengaturan"
        subtitle="Profil & preferensi global"
        showBack={true}
        showCart={false}
        showNotification={false}
        showProfile={false}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Bagian 1: Data Pengguna dari Global State (AuthContext) */}
        <Text style={styles.sectionLabel}>AKUN & DATA PENGGUNA (GLOBAL STATE)</Text>
        <View style={styles.card}>
          {isAuthenticated && user ? (
            <>
              <View style={styles.userRow}>
                <Image
                  source={{
                    uri:
                      user.avatar ||
                      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80',
                  }}
                  style={styles.avatar}
                />
                <View style={styles.userInfo}>
                  <View style={styles.nameRow}>
                    <Text style={styles.userName} numberOfLines={1}>
                      {user.name}
                    </Text>
                    <MaterialCommunityIcons
                      name="shield-check"
                      size={16}
                      color={Colors.primary}
                    />
                  </View>
                  <Text style={styles.userEmail} numberOfLines={1}>
                    {user.email}
                  </Text>
                  <View style={styles.badgePill}>
                    <Ionicons name="compass" size={11} color={Colors.secondary} />
                    <Text style={styles.badgeText} numberOfLines={1}>
                      {user.badge || 'Penjelajah Budaya Nusantara'}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.infoDivider} />

              <View style={styles.metaList}>
                <View style={styles.metaItem}>
                  <Text style={styles.metaKey}>Telepon</Text>
                  <Text style={styles.metaVal} numberOfLines={1}>
                    {user.phone || '-'}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <Text style={styles.metaKey}>Bio</Text>
                  <Text style={styles.metaVal} numberOfLines={2}>
                    {user.bio || '-'}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <Text style={styles.metaKey}>Provider Sesi</Text>
                  <Text style={styles.metaVal}>{user.provider.toUpperCase()}</Text>
                </View>
              </View>

              <View style={styles.quickNavRow}>
                <TouchableOpacity
                  style={styles.quickBtnPrimary}
                  onPress={handleOpenQuickRename}
                  activeOpacity={0.8}>
                  <Feather name="edit-2" size={14} color="#FFF" />
                  <Text style={styles.quickBtnPrimaryText}>Ubah Nama</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.quickBtnSecondary}
                  onPress={() => router.push('/(tabs)/profile')}
                  activeOpacity={0.8}>
                  <Ionicons name="person-outline" size={14} color={Colors.text} />
                  <Text style={styles.quickBtnSecondaryText}>Ke Profil</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.quickBtnSecondary}
                  onPress={() => router.push('/(tabs)')}
                  activeOpacity={0.8}>
                  <Ionicons name="home-outline" size={14} color={Colors.text} />
                  <Text style={styles.quickBtnSecondaryText}>Ke Home</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <View style={styles.guestBox}>
              <Ionicons name="person-circle-outline" size={40} color={Colors.textMuted} />
              <Text style={styles.guestTitle}>Belum Masuk Akun</Text>
              <Text style={styles.guestSub}>
                Masuk untuk menyinkronkan data pengguna ke halaman Home, Profile, dan Settings.
              </Text>
              <TouchableOpacity
                style={styles.loginBtn}
                onPress={() => router.push('/auth/login' as any)}
                activeOpacity={0.85}>
                <Feather name="log-in" size={15} color="#FFF" />
                <Text style={styles.loginBtnText}>Masuk Akun</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Bagian 2: Preferensi Aplikasi (AppContext) */}
        <Text style={styles.sectionLabel}>PREFERENSI APLIKASI</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingTitle}>Mode Tampilan Gelap</Text>
              <Text style={styles.settingSub}>
                Tema aktif: {userPreferences.theme === 'dark' ? 'Gelap' : 'Terang'}
              </Text>
            </View>
            <Switch
              value={userPreferences.theme === 'dark'}
              onValueChange={(val) =>
                void updateUserPreferences({ theme: val ? 'dark' : 'light' })
              }
              trackColor={{ false: Colors.border, true: Colors.primaryLight }}
              thumbColor={userPreferences.theme === 'dark' ? Colors.primary : '#fff'}
            />
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.settingRow}>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingTitle}>Notifikasi Perjalanan & Promo</Text>
              <Text style={styles.settingSub}>
                {userPreferences.notificationsEnabled ? 'Aktif' : 'Nonaktif'}
              </Text>
            </View>
            <Switch
              value={userPreferences.notificationsEnabled}
              onValueChange={(val) =>
                void updateUserPreferences({ notificationsEnabled: val })
              }
              trackColor={{ false: Colors.border, true: Colors.primaryLight }}
              thumbColor={userPreferences.notificationsEnabled ? Colors.primary : '#fff'}
            />
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.settingRow}>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingTitle}>Mode Hemat Data / Offline</Text>
              <Text style={styles.settingSub}>
                {userPreferences.offlineMode ? 'Aktif' : 'Nonaktif'}
              </Text>
            </View>
            <Switch
              value={userPreferences.offlineMode}
              onValueChange={(val) => void updateUserPreferences({ offlineMode: val })}
              trackColor={{ false: Colors.border, true: Colors.primaryLight }}
              thumbColor={userPreferences.offlineMode ? Colors.primary : '#fff'}
            />
          </View>

          <View style={styles.rowDivider} />

          <TouchableOpacity
            style={styles.settingRow}
            onPress={() =>
              void updateUserPreferences({
                language: userPreferences.language === 'id' ? 'en' : 'id',
              })
            }
            activeOpacity={0.75}>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingTitle}>Bahasa Aplikasi</Text>
              <Text style={styles.settingSub}>Ketuk untuk mengganti bahasa</Text>
            </View>
            <View style={styles.langPill}>
              <Text style={styles.langPillText}>
                {userPreferences.language === 'id' ? 'Indonesia' : 'English'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Bagian 3: Aksi Sesi */}
        {isAuthenticated && (
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={handleLogout}
            disabled={isAuthLoading}
            activeOpacity={0.8}>
            {isAuthLoading ? (
              <ActivityIndicator size="small" color={Colors.danger} />
            ) : (
              <>
                <Feather name="log-out" size={16} color={Colors.danger} />
                <Text style={styles.logoutBtnText}>Keluar dari Akun</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Modal Ubah Nama Cepat */}
      <Modal
        visible={isNameModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsNameModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Ubah Nama Pengguna</Text>
            <Text style={styles.modalSub}>
              Perubahan akan langsung tersinkron ke halaman Home, Profile, dan Settings.
            </Text>
            <TextInput
              style={styles.modalInput}
              value={draftName}
              onChangeText={setDraftName}
              placeholder="Masukkan nama lengkap"
              autoFocus={true}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsNameModalOpen(false)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, isSaving && { opacity: 0.7 }]}
                onPress={handleSaveQuickRename}
                disabled={isSaving}>
                {isSaving ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={styles.modalSaveText}>Simpan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: Colors.textSecondary,
    marginTop: 8,
    marginBottom: 8,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 18,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: Colors.primaryLight,
  },
  userInfo: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  userName: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    flexShrink: 1,
  },
  userEmail: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.secondaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 5,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.secondary,
  },
  infoDivider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: 14,
  },
  metaList: {
    gap: 8,
    marginBottom: 14,
  },
  metaItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  metaKey: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    minWidth: 92,
  },
  metaVal: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'right',
  },
  quickNavRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickBtnPrimary: {
    flex: 1.1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    borderRadius: 11,
  },
  quickBtnPrimaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFF',
  },
  quickBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 10,
    borderRadius: 11,
  },
  quickBtnSecondaryText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
  guestBox: {
    alignItems: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  guestTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  guestSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 6,
  },
  loginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 11,
  },
  loginBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFF',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
  },
  settingTextCol: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  settingSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  rowDivider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: 10,
  },
  langPill: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
  },
  langPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 13,
    borderRadius: 14,
  },
  logoutBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.danger,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
    marginBottom: 14,
    lineHeight: 17,
  },
  modalInput: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.text,
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  modalSaveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFF',
  },
});
