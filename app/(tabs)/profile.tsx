import { showCoursework } from '@/src/constants/coursework';
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Platform,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams, useScrollToTop } from 'expo-router';
import { useColorScheme } from '@/components/useColorScheme';
import { getThemeColors, isDarkTheme } from '@/src/constants/Theme';
import type { ThemePalette } from '@/src/hooks/useAppTheme';
import { useApp } from '@/src/context/AppContext';
import { useAuth } from '@/src/context/AuthContext';
import { useTabBarBottomOffset } from '@/src/components/navigation/CustomTabBar';
import { Header } from '@/src/components/common/Header';
import { getSupabaseStatus } from '@/src/services/supabaseClient';
import { GemCard } from '@/src/components/map/GemCard';
import { StorageManagerView } from '@/src/components/profile/StorageManagerView';
import { DeviceNotificationView } from '@/src/components/profile/DeviceNotificationView';
import { AdminCuratorPanel } from '@/src/components/profile/AdminCuratorPanel';
import { ETicketView, getBookingStatusMeta } from '@/src/components/profile/ETicketView';
import { getRoleMetadata } from '@/src/utils/rbac';
import { PaymentOrdersView } from '@/src/components/payment/PaymentOrdersView';
import { getRemoteImageSource } from '@/src/utils/imageSource';
import { imagePickerService, ImagePickerResult } from '@/src/services/imagePickerService';
import { hybridStorageService } from '@/src/services/hybridStorageService';
import { ImageSourcePickerModal } from '@/src/components/common/ImageSourcePickerModal';
import {
  scheduleDelayedNotification,
  cancelScheduledNotification,
  getScheduledNotifications,
} from '@/src/services/pushNotificationService';

export default function ProfileScreen() {
  const systemScheme = useColorScheme();
  const {
    bookings,
    paymentOrders,
    pendingPaymentCount,
    gems,
    savedGemIds,
    isOnline,
    userPreferences,
  } = useApp();
  const {
    user,
    session,
    isAdmin,
    can,
    isAuthenticated,
    isLoading: isAuthLoading,
    logout,
    loginDemo,
    updateProfile,
  } = useAuth();
  const roleMeta = getRoleMetadata(user);
  const canAccessAdminPanel = can('access_admin_panel');
  const canInspectDiagnostics = can('inspect_storage_cloud') || showCoursework;
  const darkMode = isDarkTheme(userPreferences.theme, systemScheme);
  const themeColors = useMemo(
    () => getThemeColors(userPreferences.theme, systemScheme),
    [userPreferences.theme, systemScheme]
  );
  const Colors = themeColors;
  const styles = useMemo(() => createStyles(themeColors), [themeColors]);
  const tabBarOffset = useTabBarBottomOffset();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useScrollToTop(scrollRef);
  const { ticketId, tab } = useLocalSearchParams<{ ticketId?: string; tab?: string }>();
  const ticket = bookings.find((booking) => booking.id === ticketId);

  const [activeTab, setActiveTab] = useState<
    'admin' | 'bookings' | 'payments' | 'saved' | 'storage' | 'cloud' | 'notifications'
  >(() => (tab === 'payments' ? 'payments' : 'bookings'));
  const [handledRouteParam, setHandledRouteParam] = useState<string | undefined>(() =>
    tab === 'payments' ? 'payments' : ticketId ? `ticket:${ticketId}` : undefined
  );

  const incomingRouteParam =
    tab === 'payments' ? 'payments' : ticketId ? `ticket:${ticketId}` : undefined;

  if (incomingRouteParam && incomingRouteParam !== handledRouteParam) {
    setHandledRouteParam(incomingRouteParam);
    setActiveTab(tab === 'payments' ? 'payments' : 'bookings');
  }

  const effectiveTab =
    (activeTab === 'admin' && !canAccessAdminPanel) ||
    ((activeTab === 'storage' || activeTab === 'cloud') && !canInspectDiagnostics)
      ? 'bookings'
      : activeTab;
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editBio, setEditBio] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isPhotoPickerOpen, setIsPhotoPickerOpen] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [bookingReminders, setBookingReminders] = useState<Record<string, string>>({});

  const syncBookingReminders = useCallback(async () => {
    const scheduled = await getScheduledNotifications();
    const map: Record<string, string> = {};
    for (const item of scheduled) {
      const bId = item.bookingId || (item.data?.bookingId as string | undefined);
      if (bId) {
        map[bId] = item.id;
      }
    }
    setBookingReminders(map);
  }, []);

  useEffect(() => {
    let active = true;
    getScheduledNotifications()
      .then((scheduled) => {
        if (!active) return;
        const map: Record<string, string> = {};
        for (const item of scheduled) {
          const bId = item.bookingId || (item.data?.bookingId as string | undefined);
          if (bId) {
            map[bId] = item.id;
          }
        }
        setBookingReminders(map);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [bookings.length]);

  const handleToggleBookingReminder = async (booking: (typeof bookings)[number]) => {
    const existingId = bookingReminders[booking.id];
    if (existingId) {
      try {
        await cancelScheduledNotification(existingId);
        await syncBookingReminders();
        Alert.alert('Pengingat Dibatalkan', `Pengingat untuk "${booking.experienceTitle}" telah dibatalkan.`);
      } catch (err: any) {
        Alert.alert('Gagal', err?.message || 'Gagal membatalkan pengingat.');
      }
      return;
    }

    try {
      const scheduled = await scheduleDelayedNotification({
        title: `Pengingat Jadwal: ${booking.experienceTitle} ⏰`,
        body: `Sesi Anda pada ${booking.date} (${booking.timeSlot}) bersama ${booking.guideName}. Ketuk untuk membuka E-Tiket!`,
        seconds: 10,
        repeats: false,
        bookingId: booking.id,
        triggerKind: 'booking_reminder',
        data: {
          screen: `/(tabs)/profile?ticketId=${booking.id}`,
          type: 'experience',
          bookingId: booking.id,
        },
      });
      setBookingReminders((prev) => ({ ...prev, [booking.id]: scheduled.id }));
      Alert.alert(
        'Pengingat Dijadwalkan',
        `Notifikasi pengingat akan muncul dalam 10 detik.\nID: ${scheduled.id}`
      );
    } catch (err: any) {
      Alert.alert('Gagal', err?.message || 'Gagal menjadwalkan pengingat.');
    }
  };

  const handleUploadAvatar = async (pickerResult: ImagePickerResult) => {
    if (pickerResult.canceled || !pickerResult.uri) return;
    setIsUploadingAvatar(true);
    try {
      const uploadRes = await hybridStorageService.uploadImage({
        uri: pickerResult.uri,
        base64: pickerResult.base64,
        folder: 'avatars',
        fileName: `avatar_${user?.id || 'demo'}_${Date.now()}.jpg`,
      });

      if (uploadRes.success && uploadRes.url) {
        await updateProfile({ avatar: uploadRes.url });

        if (isOnline && uploadRes.provider === 'supabase') {
          Alert.alert(
            'Profil Diperbarui',
            'Foto profil Anda berhasil disimpan.'
          );
        } else {
          Alert.alert(
            'Mode Offline 📱',
            'Mode Offline: Perubahan profil & foto disimpan secara lokal di perangkat dan akan disinkronkan saat online.'
          );
        }
      } else {
        Alert.alert('Gagal', 'Gagal memproses unggahan foto profil.');
      }
    } catch (err: any) {
      console.error('Error saat update avatar:', err);
      Alert.alert('Gagal', 'Terjadi kesalahan sistem saat memperbarui foto.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handlePickAvatarFromCamera = async () => {
    const res = await imagePickerService.takePhotoFromCamera({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
      includeBase64: true,
    });
    await handleUploadAvatar(res);
  };

  const handlePickAvatarFromGallery = async () => {
    const res = await imagePickerService.pickImageFromGallery({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
      includeBase64: true,
    });
    await handleUploadAvatar(res);
  };

  const savedGems = gems.filter((g) => savedGemIds.includes(g.id));
  const supabaseStatus = getSupabaseStatus();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const handleOpenEdit = () => {
    if (user) {
      setEditName(user.name);
      setEditPhone(user.phone || '');
      setEditBio(user.bio || '');
      setIsEditModalOpen(true);
    }
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('Peringatan', 'Nama tidak boleh kosong.');
      return;
    }
    setIsSavingProfile(true);
    try {
      const res = await updateProfile({
        name: editName.trim(),
        phone: editPhone.trim(),
        bio: editBio.trim(),
      });
      if (res.success) {
        setIsEditModalOpen(false);
        if (isOnline) {
          Alert.alert('Berhasil', 'Profil berhasil diperbarui ke Server.');
        } else {
          Alert.alert(
            'Mode Offline 📱',
            'Mode Offline: Perubahan profil & foto disimpan secara lokal di perangkat dan akan disinkronkan saat online.'
          );
        }
      } else {
        Alert.alert('Gagal', res.message || 'Gagal menyimpan perubahan.');
      }
    } catch {
      Alert.alert('Gagal', 'Terjadi kesalahan sistem.');
    } finally {
      setIsSavingProfile(false);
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

    Alert.alert(
      'Konfirmasi Keluar',
      'Apakah Anda yakin ingin keluar dari akun Anda?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Ya, Keluar',
          style: 'destructive',
          onPress: async () => {
            await logout();
          },
        },
      ]
    );
  };

  if (ticket) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safeArea, { backgroundColor: themeColors.background }]}>
        <ETicketView
          ticket={ticket}
          themeColors={themeColors}
          darkMode={darkMode}
          onBack={() => {
            setActiveTab('bookings');
            router.setParams({ ticketId: '' });
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: themeColors.background }]}>
      <Header title="Profil Saya" showBack={false} />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: tabBarOffset + 24 },
        ]}>
        
        {/* State 1: Authenticated User */}
        {isAuthenticated && user ? (
          <>
            <View
              style={[
                styles.userCard,
                { backgroundColor: themeColors.surface, borderColor: themeColors.border },
              ]}>
              <View style={styles.avatarWrapper}>
                <Image
                  source={{
                    uri:
                      user.avatar ||
                      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80',
                  }}
                  style={styles.userAvatar}
                />
                {isUploadingAvatar && (
                  <View style={styles.avatarLoadingOverlay}>
                    <ActivityIndicator size="small" color="#FFF" />
                  </View>
                )}
                <TouchableOpacity
                  style={styles.avatarCameraBadge}
                  onPress={() => setIsPhotoPickerOpen(true)}
                  disabled={isUploadingAvatar}
                  activeOpacity={0.8}
                  hitSlop={6}
                  accessibilityLabel="Ganti Foto Profil">
                  <Ionicons name="camera" size={13} color="#FFF" />
                </TouchableOpacity>
              </View>
              <View style={styles.userInfo}>
                <View style={styles.userNameRow}>
                  <Text style={[styles.userName, { color: themeColors.text }]} numberOfLines={1}>
                    {user.name}
                  </Text>
                  <MaterialCommunityIcons name="shield-check" size={16} color={themeColors.primary} />
                </View>
                <Text style={[styles.userEmail, { color: themeColors.textSecondary }]} numberOfLines={1}>
                  {user.email}
                </Text>
                {user.phone ? (
                  <Text style={[styles.userPhone, { color: themeColors.textSecondary }]} numberOfLines={1}>
                    {user.phone}
                  </Text>
                ) : null}
                {user.bio ? (
                  <Text style={styles.userBio} numberOfLines={2}>
                    {user.bio}
                  </Text>
                ) : null}
                <View style={styles.badgeRow}>
                  <View
                    style={[
                      styles.roleBadgePill,
                      isAdmin
                        ? {
                            backgroundColor: themeColors.primaryLight,
                            borderColor: themeColors.primaryBorder,
                          }
                        : {
                            backgroundColor: themeColors.secondaryLight,
                            borderColor: themeColors.secondaryBorder,
                          },
                    ]}>
                    <Ionicons
                      name={roleMeta.icon}
                      size={11}
                      color={isAdmin ? themeColors.primary : themeColors.secondary}
                    />
                    <Text
                      style={[
                        styles.roleBadgeText,
                        { color: isAdmin ? themeColors.primary : themeColors.secondary },
                      ]}
                      numberOfLines={1}>
                      {roleMeta.shortLabel}
                    </Text>
                  </View>
                  <View style={styles.badgePill}>
                    <Ionicons name="compass" size={12} color={Colors.secondary} />
                    <Text style={styles.badgePillText} numberOfLines={1}>
                      {user.badge || 'Penjelajah Budaya Nusantara'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* User Action Buttons (Edit Profile, Pengaturan & Logout) */}
            <View style={styles.userActionsRow}>
              <TouchableOpacity
                style={[
                  styles.actionBtnSecondary,
                  { backgroundColor: themeColors.surface, borderColor: themeColors.border },
                ]}
                onPress={handleOpenEdit}
                activeOpacity={0.8}>
                <Feather name="edit-3" size={15} color={themeColors.text} />
                <Text style={[styles.actionBtnSecondaryText, { color: themeColors.text }]}>
                  Edit Profil
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.actionBtnSecondary,
                  { backgroundColor: themeColors.surface, borderColor: themeColors.border },
                ]}
                onPress={() => router.push('/settings' as any)}
                activeOpacity={0.8}>
                <Ionicons name="settings-outline" size={15} color={themeColors.primary} />
                <Text style={[styles.actionBtnSecondaryText, { color: themeColors.text }]}>
                  Pengaturan
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtnDanger}
                onPress={handleLogout}
                disabled={isAuthLoading}
                activeOpacity={0.8}>
                {isAuthLoading ? (
                  <ActivityIndicator size="small" color={Colors.danger} />
                ) : (
                  <>
                    <Feather name="log-out" size={15} color={Colors.danger} />
                    <Text style={styles.actionBtnDangerText}>Keluar</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* User Stats Row */}
            <View
              style={[
                styles.statsCard,
                { backgroundColor: themeColors.surface, borderColor: themeColors.border },
              ]}>
              <View style={styles.statCol}>
                <Text style={[styles.statVal, { color: themeColors.text }]}>{bookings.length}</Text>
                <Text style={[styles.statLbl, { color: themeColors.textSecondary }]}>Booking Aktif</Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: themeColors.border }]} />
              <View style={styles.statCol}>
                <Text style={[styles.statVal, { color: themeColors.text }]}>{savedGemIds.length}</Text>
                <Text style={[styles.statLbl, { color: themeColors.textSecondary }]}>Gems Disimpan</Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: themeColors.border }]} />
              <TouchableOpacity
                style={styles.statCol}
                onPress={() => setActiveTab('payments')}
                activeOpacity={0.75}>
                <Text
                  style={[
                    styles.statVal,
                    { color: pendingPaymentCount > 0 ? themeColors.primary : themeColors.text },
                  ]}>
                  {pendingPaymentCount}
                </Text>
                <Text style={[styles.statLbl, { color: themeColors.textSecondary }]}>
                  Belum Dibayar
                </Text>
              </TouchableOpacity>
              {showCoursework && (
                <>
                  <View style={[styles.statDivider, { backgroundColor: themeColors.border }]} />
                  <View style={styles.statCol}>
                    <Text style={[styles.statVal, { color: themeColors.text }]}>{user.provider === 'supabase' || user.provider === 'firebase' ? 'Cloud' : 'Lokal'}</Text>
                    <Text style={[styles.statLbl, { color: themeColors.textSecondary }]}>Sesi Auth</Text>
                  </View>
                </>
              )}
            </View>
          </>
        ) : (
          /* State 2: Guest / Logged Out */
          <View style={styles.guestCard}>
            <View style={styles.guestIconCircle}>
              <Ionicons name="person-outline" size={32} color={Colors.primary} />
            </View>
            <Text style={styles.guestTitle}>Selamat Datang di LokalTrip</Text>
            <Text style={styles.guestSubtitle}>
              Masuk atau buat akun untuk menyimpan destinasi rahasia favorit, reservasi lokakarya budaya, dan mengelola pesanan kriya Anda.
            </Text>

            <View style={styles.guestButtonsRow}>
              <TouchableOpacity
                style={styles.loginPrimaryBtn}
                onPress={() => router.push('/auth/login' as any)}
                activeOpacity={0.85}>
                <Feather name="log-in" size={15} color={Colors.surface} />
                <Text style={styles.loginPrimaryBtnText} numberOfLines={1}>
                  Masuk Akun
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.registerSecondaryBtn}
                onPress={() => router.push('/auth/register' as any)}
                activeOpacity={0.85}>
                <Feather name="user-plus" size={15} color={Colors.primary} />
                <Text style={styles.registerSecondaryBtnText} numberOfLines={1}>
                  Daftar Baru
                </Text>
              </TouchableOpacity>
            </View>

            {showCoursework && (
              <TouchableOpacity
                style={styles.guestDemoBtn}
                onPress={async () => {
                  await loginDemo();
                }}
                activeOpacity={0.8}>
                <MaterialCommunityIcons name="lightning-bolt" size={16} color={Colors.accent} />
                <Text style={styles.guestDemoBtnText}>Masuk Cepat sebagai Demo (Arya Wibowo)</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Pending Payment Alert Banner */}
        {pendingPaymentCount > 0 && effectiveTab !== 'payments' && (
          <TouchableOpacity
            onPress={() => setActiveTab('payments')}
            activeOpacity={0.82}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginHorizontal: 20,
              marginBottom: 14,
              paddingHorizontal: 14,
              paddingVertical: 12,
              borderRadius: 14,
              backgroundColor: themeColors.warningLight,
              borderWidth: 1,
              borderColor: themeColors.warningBorder,
            }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <Ionicons name="time" size={20} color={themeColors.warningText} />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '800',
                    color: themeColors.warningText,
                  }}>
                  {pendingPaymentCount} Pesanan Menunggu Pembayaran
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: themeColors.warningText,
                    marginTop: 2,
                  }}>
                  Ketuk di sini untuk melanjutkan bayar via Midtrans.
                </Text>
              </View>
            </View>
            <Feather name="chevron-right" size={18} color={themeColors.warningText} />
          </TouchableOpacity>
        )}

        {/* Horizontal Scrollable Responsive Tab Switcher */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabScrollContent}
          style={styles.tabScrollView}>
          {canAccessAdminPanel && (
            <TouchableOpacity
              onPress={() => setActiveTab('admin')}
              accessibilityRole="tab"
              accessibilityState={{ selected: effectiveTab === 'admin' }}
              style={[
                styles.tabPill,
                {
                  backgroundColor: darkMode ? themeColors.surfaceSubtle : '#F1F5F9',
                  borderColor: darkMode ? themeColors.border : '#E2E8F0',
                },
                effectiveTab === 'admin' && [
                  styles.tabPillActive,
                  {
                    backgroundColor: themeColors.surface,
                    borderColor: themeColors.primary,
                  },
                ],
              ]}
              activeOpacity={0.78}>
              <Ionicons
                name={effectiveTab === 'admin' ? 'shield-checkmark' : 'shield-checkmark-outline'}
                size={15}
                color={effectiveTab === 'admin' ? themeColors.primary : themeColors.textSecondary}
              />
              <Text
                style={[
                  styles.tabPillText,
                  { color: themeColors.textSecondary },
                  effectiveTab === 'admin' && { color: themeColors.primary, fontWeight: '700' },
                ]}>
                Kurasi Admin
              </Text>
              <View
                style={[
                  styles.tabCountBadge,
                  { backgroundColor: themeColors.primaryLight },
                  effectiveTab === 'admin' && { backgroundColor: themeColors.primary },
                ]}>
                <Text
                  style={[
                    styles.tabCountText,
                    { color: themeColors.primary },
                    effectiveTab === 'admin' && styles.tabCountTextActive,
                  ]}>
                  {gems.length}
                </Text>
              </View>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={() => setActiveTab('payments')}
            accessibilityRole="tab"
            accessibilityState={{ selected: effectiveTab === 'payments' }}
            style={[
              styles.tabPill,
              {
                backgroundColor: darkMode ? themeColors.surfaceSubtle : '#F1F5F9',
                borderColor: darkMode ? themeColors.border : '#E2E8F0',
              },
              effectiveTab === 'payments' && [
                styles.tabPillActive,
                {
                  backgroundColor: themeColors.surface,
                  borderColor: themeColors.primary,
                },
              ],
            ]}
            activeOpacity={0.78}>
            <Ionicons
              name={effectiveTab === 'payments' ? 'card' : 'card-outline'}
              size={15}
              color={effectiveTab === 'payments' ? themeColors.primary : themeColors.textSecondary}
            />
            <Text
              style={[
                styles.tabPillText,
                { color: themeColors.textSecondary },
                effectiveTab === 'payments' && { color: themeColors.primary, fontWeight: '700' },
              ]}>
              Pembayaran
            </Text>
            <View
              style={[
                styles.tabCountBadge,
                {
                  backgroundColor:
                    pendingPaymentCount > 0
                      ? themeColors.primary
                      : darkMode
                        ? themeColors.border
                        : '#E2E8F0',
                },
                effectiveTab === 'payments' && { backgroundColor: themeColors.primary },
              ]}>
              <Text
                style={[
                  styles.tabCountText,
                  { color: pendingPaymentCount > 0 ? themeColors.onPrimary : themeColors.textSecondary },
                  effectiveTab === 'payments' && styles.tabCountTextActive,
                ]}>
                {pendingPaymentCount > 0 ? pendingPaymentCount : paymentOrders.length}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('bookings')}
            accessibilityRole="tab"
            accessibilityState={{ selected: effectiveTab === 'bookings' }}
            style={[
              styles.tabPill,
              {
                backgroundColor: darkMode ? themeColors.surfaceSubtle : '#F1F5F9',
                borderColor: darkMode ? themeColors.border : '#E2E8F0',
              },
              effectiveTab === 'bookings' && [
                styles.tabPillActive,
                {
                  backgroundColor: themeColors.surface,
                  borderColor: themeColors.primary,
                },
              ],
            ]}
            activeOpacity={0.78}>
            <Ionicons
              name={effectiveTab === 'bookings' ? 'ticket' : 'ticket-outline'}
              size={15}
              color={effectiveTab === 'bookings' ? themeColors.primary : themeColors.textSecondary}
            />
            <Text
              style={[
                styles.tabPillText,
                { color: themeColors.textSecondary },
                effectiveTab === 'bookings' && { color: themeColors.primary, fontWeight: '700' },
              ]}>
              Booking
            </Text>
            <View
              style={[
                styles.tabCountBadge,
                { backgroundColor: darkMode ? themeColors.border : '#E2E8F0' },
                effectiveTab === 'bookings' && { backgroundColor: themeColors.primary },
              ]}>
              <Text
                style={[
                  styles.tabCountText,
                  { color: themeColors.textSecondary },
                  effectiveTab === 'bookings' && styles.tabCountTextActive,
                ]}>
                {bookings.length}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('saved')}
            accessibilityRole="tab"
            accessibilityState={{ selected: effectiveTab === 'saved' }}
            style={[
              styles.tabPill,
              {
                backgroundColor: darkMode ? themeColors.surfaceSubtle : '#F1F5F9',
                borderColor: darkMode ? themeColors.border : '#E2E8F0',
              },
              effectiveTab === 'saved' && [
                styles.tabPillActive,
                {
                  backgroundColor: themeColors.surface,
                  borderColor: themeColors.primary,
                },
              ],
            ]}
            activeOpacity={0.78}>
            <Ionicons
              name={effectiveTab === 'saved' ? 'bookmark' : 'bookmark-outline'}
              size={15}
              color={effectiveTab === 'saved' ? themeColors.primary : themeColors.textSecondary}
            />
            <Text
              style={[
                styles.tabPillText,
                { color: themeColors.textSecondary },
                effectiveTab === 'saved' && { color: themeColors.primary, fontWeight: '700' },
              ]}>
              Tersimpan
            </Text>
            <View
              style={[
                styles.tabCountBadge,
                { backgroundColor: darkMode ? themeColors.border : '#E2E8F0' },
                effectiveTab === 'saved' && { backgroundColor: themeColors.primary },
              ]}>
              <Text
                style={[
                  styles.tabCountText,
                  { color: themeColors.textSecondary },
                  effectiveTab === 'saved' && styles.tabCountTextActive,
                ]}>
                {savedGems.length}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('notifications')}
            accessibilityRole="tab"
            accessibilityState={{ selected: effectiveTab === 'notifications' }}
            style={[
              styles.tabPill,
              {
                backgroundColor: darkMode ? themeColors.surfaceSubtle : '#F1F5F9',
                borderColor: darkMode ? themeColors.border : '#E2E8F0',
              },
              effectiveTab === 'notifications' && [
                styles.tabPillActive,
                {
                  backgroundColor: themeColors.surface,
                  borderColor: themeColors.primary,
                },
              ],
            ]}
            activeOpacity={0.78}>
            <Ionicons
              name={effectiveTab === 'notifications' ? 'notifications' : 'notifications-outline'}
              size={15}
              color={effectiveTab === 'notifications' ? themeColors.primary : themeColors.textSecondary}
            />
            <Text
              style={[
                styles.tabPillText,
                { color: themeColors.textSecondary },
                effectiveTab === 'notifications' && { color: themeColors.primary, fontWeight: '700' },
              ]}>
              Notifikasi
            </Text>
          </TouchableOpacity>

          {canInspectDiagnostics && (
            <>
              <TouchableOpacity
                onPress={() => setActiveTab('storage')}
                accessibilityRole="tab"
                accessibilityState={{ selected: effectiveTab === 'storage' }}
                style={[
                  styles.tabPill,
                  {
                    backgroundColor: darkMode ? themeColors.surfaceSubtle : '#F1F5F9',
                    borderColor: darkMode ? themeColors.border : '#E2E8F0',
                  },
                  effectiveTab === 'storage' && [
                    styles.tabPillActive,
                    {
                      backgroundColor: themeColors.surface,
                      borderColor: themeColors.primary,
                    },
                  ],
                ]}
                activeOpacity={0.78}>
                <Ionicons
                  name={effectiveTab === 'storage' ? 'server' : 'server-outline'}
                  size={15}
                  color={effectiveTab === 'storage' ? themeColors.primary : themeColors.textSecondary}
                />
                <Text
                  style={[
                    styles.tabPillText,
                    { color: themeColors.textSecondary },
                    effectiveTab === 'storage' && { color: themeColors.primary, fontWeight: '700' },
                  ]}>
                  Penyimpanan
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveTab('cloud')}
                accessibilityRole="tab"
                accessibilityState={{ selected: effectiveTab === 'cloud' }}
                style={[
                  styles.tabPill,
                  {
                    backgroundColor: darkMode ? themeColors.surfaceSubtle : '#F1F5F9',
                    borderColor: darkMode ? themeColors.border : '#E2E8F0',
                  },
                  effectiveTab === 'cloud' && [
                    styles.tabPillActive,
                    {
                      backgroundColor: themeColors.surface,
                      borderColor: themeColors.primary,
                    },
                  ],
                ]}
                activeOpacity={0.78}>
                <Ionicons
                  name={effectiveTab === 'cloud' ? 'cloud-done' : 'cloud-done-outline'}
                  size={15}
                  color={effectiveTab === 'cloud' ? themeColors.primary : themeColors.textSecondary}
                />
                <Text
                  style={[
                    styles.tabPillText,
                    { color: themeColors.textSecondary },
                    effectiveTab === 'cloud' && { color: themeColors.primary, fontWeight: '700' },
                  ]}>
                  Status Cloud & Auth
                </Text>
                <View
                  style={[
                    styles.liveStatusDot,
                    { backgroundColor: supabaseStatus.isLive ? '#10B981' : '#F59E0B' },
                  ]}
                />
              </TouchableOpacity>
            </>
          )}
        </ScrollView>

        {/* Tab Admin (RBAC Protected): Kurasi & Moderasi */}
        {canAccessAdminPanel && effectiveTab === 'admin' && <AdminCuratorPanel />}

        {/* Tab 0: Pembayaran & Menunggu Dibayar (Midtrans) */}
        {effectiveTab === 'payments' && <PaymentOrdersView />}

        {/* Tab 1: Bookings */}
        {effectiveTab === 'bookings' && (
          <View style={styles.sectionBody}>
            {bookings.length > 0 ? (
              bookings.map((b) => {
                const statusMeta = getBookingStatusMeta(b.status, themeColors);
                return (
                  <View
                    key={b.id}
                    style={[
                      styles.bookingCard,
                      {
                        backgroundColor: themeColors.surface,
                        borderColor: themeColors.border,
                      },
                    ]}>
                    <View
                      style={[
                        styles.bookingHeader,
                        { borderBottomColor: themeColors.borderLight },
                      ]}>
                      <View style={styles.bookingIdCol}>
                        <Text
                          style={[styles.bookingId, { color: themeColors.text }]}
                          numberOfLines={1}
                          ellipsizeMode="middle">
                          ID: {b.id.toUpperCase()}
                        </Text>
                        <Text
                          style={[
                            styles.bookingDate,
                            { color: themeColors.textSecondary },
                          ]}
                          numberOfLines={1}>
                          Dipesan pada {b.createdAt}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: statusMeta.bgColor },
                        ]}>
                        <Ionicons
                          name={statusMeta.icon}
                          size={12}
                          color={statusMeta.textColor}
                        />
                        <Text
                          style={[
                            styles.statusText,
                            { color: statusMeta.textColor },
                          ]}>
                          {statusMeta.label}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.bookingMain}>
                      <Image
                        source={getRemoteImageSource(b.experienceImage)}
                        style={[
                          styles.bookingImg,
                          { backgroundColor: themeColors.surfaceSubtle },
                        ]}
                      />
                      <View style={styles.bookingInfo}>
                        <Text
                          style={[styles.bookingTitle, { color: themeColors.text }]}
                          numberOfLines={2}>
                          {b.experienceTitle}
                        </Text>
                        <View style={styles.bookingMetaRow}>
                          <Ionicons
                            name="calendar-outline"
                            size={13}
                            color={themeColors.primary}
                          />
                          <Text
                            style={[
                              styles.bookingMetaText,
                              { color: themeColors.textSecondary },
                            ]}
                            numberOfLines={1}>
                            {b.date} · {b.timeSlot}
                          </Text>
                        </View>
                        <View style={styles.bookingMetaRow}>
                          <Ionicons
                            name="location-outline"
                            size={13}
                            color={themeColors.textSecondary}
                          />
                          <Text
                            style={[
                              styles.bookingMetaText,
                              { color: themeColors.textSecondary },
                            ]}
                            numberOfLines={1}>
                            {b.location}
                          </Text>
                        </View>
                        <View style={styles.bookingMetaRow}>
                          <Ionicons
                            name="people-outline"
                            size={13}
                            color={themeColors.textSecondary}
                          />
                          <Text
                            style={[
                              styles.bookingMetaText,
                              { color: themeColors.textSecondary },
                            ]}
                            numberOfLines={1}>
                            {b.guestsCount} Peserta · {b.guideName}
                          </Text>
                        </View>
                        {b.selectedCrafts && b.selectedCrafts.length > 0 && (
                          <View style={styles.bookingMetaRow}>
                            <Ionicons
                              name="bag-handle-outline"
                              size={13}
                              color={themeColors.secondary}
                            />
                            <Text
                              style={[
                                styles.bookingMetaText,
                                { color: themeColors.secondary, fontWeight: '700' },
                              ]}
                              numberOfLines={1}>
                              {b.selectedCrafts.reduce((s, c) => s + c.quantity, 0)} Kerajinan lokal dipilih
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>

                    <View
                      style={[
                        styles.bookingFooter,
                        { borderTopColor: themeColors.borderLight },
                      ]}>
                      <View style={styles.bookingPriceRow}>
                        <Text
                          style={[
                            styles.totalPriceLabel,
                            { color: themeColors.textSecondary },
                          ]}>
                          {b.costBreakdown ? 'Total Estimasi' : 'Total Pembayaran'}
                        </Text>
                        <Text
                          style={[
                            styles.totalPriceVal,
                            { color: themeColors.primary },
                          ]}>
                          {formatPrice(b.totalPrice)}
                        </Text>
                      </View>

                      <View style={styles.bookingActionsRow}>
                        <TouchableOpacity
                          accessibilityRole="button"
                          onPress={() => void handleToggleBookingReminder(b)}
                          activeOpacity={0.8}
                          style={[
                            styles.bookingActionBtn,
                            {
                              backgroundColor: bookingReminders[b.id]
                                ? themeColors.dangerLight
                                : themeColors.surfaceSubtle,
                              borderColor: bookingReminders[b.id]
                                ? themeColors.danger
                                : themeColors.border,
                            },
                          ]}>
                          <Ionicons
                            name={bookingReminders[b.id] ? 'notifications-off-outline' : 'alarm-outline'}
                            size={14}
                            color={bookingReminders[b.id] ? themeColors.danger : themeColors.text}
                          />
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.qrText,
                              {
                                color: bookingReminders[b.id]
                                  ? themeColors.danger
                                  : themeColors.text,
                              },
                            ]}>
                            {bookingReminders[b.id] ? 'Batalkan' : 'Ingatkan'}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          accessibilityRole="button"
                          onPress={() => router.setParams({ ticketId: b.id })}
                          activeOpacity={0.8}
                          style={[
                            styles.bookingActionBtn,
                            {
                              backgroundColor: themeColors.primaryLight,
                              borderColor: darkMode
                                ? themeColors.primaryDark
                                : '#FFD5CB',
                            },
                          ]}>
                          <Ionicons
                            name="ticket-outline"
                            size={15}
                            color={themeColors.primary}
                          />
                          <Text
                            numberOfLines={1}
                            style={[styles.qrText, { color: themeColors.primary }]}>
                            Lihat E-Tiket
                          </Text>
                          <Ionicons
                            name="chevron-forward"
                            size={14}
                            color={themeColors.primary}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                );
              })
            ) : (
              <View
                style={[
                  styles.emptyState,
                  {
                    backgroundColor: themeColors.surface,
                    borderColor: themeColors.border,
                  },
                ]}>
                <Ionicons
                  name="calendar-outline"
                  size={48}
                  color={themeColors.textMuted}
                />
                <Text style={[styles.emptyTitle, { color: themeColors.text }]}>
                  Belum ada riwayat booking
                </Text>
                <Text
                  style={[
                    styles.emptySubtitle,
                    { color: themeColors.textSecondary },
                  ]}>
                  Jelajahi tur dan lokakarya budaya di tab Booking.
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Tab 2: Saved Hidden Gems */}
        {effectiveTab === 'saved' && (
          <View style={styles.sectionBody}>
            {savedGems.length > 0 ? (
              savedGems.map((gem) => <GemCard key={gem.id} gem={gem} />)
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="bookmark-outline" size={48} color={Colors.textMuted} />
                <Text style={styles.emptyTitle}>Belum ada permata tersimpan</Text>
                <Text style={styles.emptySubtitle}>
                  Klik ikon bookmark pada destinasi rahasia untuk menyimpannya di sini.
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Tab 3: Storage Persistence Manager (Admin / Coursework) */}
        {canInspectDiagnostics && effectiveTab === 'storage' && <StorageManagerView />}

        {/* Tab 4: Auth & Supabase Integration Status (Admin / Coursework) */}
        {canInspectDiagnostics && effectiveTab === 'cloud' && (
          <View style={styles.sectionBody}>
            <View style={styles.firebaseCard}>
              <View style={styles.firebaseHeader}>
                <Ionicons name="cloud-done" size={32} color="#3ECF8E" />
                <View style={styles.firebaseTitleCol}>
                  <Text style={styles.firebaseTitle}>Sistem Otentikasi & Supabase</Text>
                  <Text
                    style={[
                      styles.firebaseStatusPill,
                      { color: supabaseStatus.isLive ? '#059669' : '#D97706' },
                    ]}>
                    {supabaseStatus.status}
                  </Text>
                </View>
              </View>

              <Text style={styles.firebaseDesc}>
                LokalTrip menggunakan Supabase Auth (JWT + onAuthStateChange) serta penyimpanan token terenkripsi hardware melalui Expo SecureStore dan Route Protection Guards.
              </Text>

              {/* Current Auth Session Info */}
              <View style={styles.configInfoBox}>
                <Text style={styles.configInfoTitle}>Status Sesi Pengguna:</Text>
                <Text style={styles.configRow}>
                  • Status Login: <Text style={styles.codeText}>{isAuthenticated ? 'Sudah Masuk (Terotentikasi)' : 'Tamu / Belum Masuk'}</Text>
                </Text>
                <Text style={styles.configRow}>
                  • Real-time Session: <Text style={styles.codeText}>{session ? 'Aktif (Supabase JWT)' : 'Lokal / Demo'}</Text>
                </Text>
                {user ? (
                  <>
                    <Text style={styles.configRow}>
                      • Nama Akun: <Text style={styles.codeText}>{user.name}</Text>
                    </Text>
                    <Text style={styles.configRow}>
                      • Peran (RBAC): <Text style={styles.codeText}>{roleMeta.label} ({roleMeta.shortLabel})</Text>
                    </Text>
                    <Text style={styles.configRow}>
                      • Email: <Text style={styles.codeText}>{user.email}</Text>
                    </Text>
                    <Text style={styles.configRow}>
                      • Provider: <Text style={styles.codeText}>{user.provider.toUpperCase()}</Text>
                    </Text>
                    <Text style={styles.configRow}>
                      • User ID: <Text style={styles.codeText}>{user.id}</Text>
                    </Text>
                  </>
                ) : null}
              </View>

              <View style={styles.configInfoBox}>
                <Text style={styles.configInfoTitle}>Konfigurasi Lingkungan (.env):</Text>
                <Text style={styles.configRow}>
                  • Supabase URL: <Text style={styles.codeText}>{supabaseStatus.projectUrl || 'EXPO_PUBLIC_SUPABASE_URL'}</Text>
                </Text>
                <Text style={styles.configRow}>
                  • Supabase Anon Key: <Text style={styles.codeText}>{supabaseStatus.hasSecretKeyWarning ? 'PERINGATAN: Masih memakai sb_secret_!' : 'EXPO_PUBLIC_SUPABASE_ANON_KEY'}</Text>
                </Text>
                <Text style={styles.configRow}>
                  • Penyimpanan Token: <Text style={styles.codeText}>Expo SecureStore (Keychain / Keystore)</Text>
                </Text>
              </View>

              <View style={styles.firebaseTipBox}>
                <Feather name="info" size={16} color={Colors.ocean} />
                <Text style={styles.firebaseTipText}>
                  {supabaseStatus.hasSecretKeyWarning
                    ? 'Peringatan: Key di .env berawalan sb_secret_. Ganti EXPO_PUBLIC_SUPABASE_ANON_KEY dengan Publishable/Anon key (sb_publishable_... atau eyJ...) agar Supabase Auth berfungsi aman di semua platform.'
                    : 'Sesi JWT disinkronkan secara real-time melalui supabase.auth.onAuthStateChange() dan disimpan terenkripsi di Expo SecureStore.'}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Tab 5: Push Notification & Device Registration */}
        {effectiveTab === 'notifications' && (
          <View style={styles.sectionBody}>
            <DeviceNotificationView />
          </View>
        )}
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={isEditModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsEditModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profil</Text>
              <TouchableOpacity
                onPress={() => setIsEditModalOpen(false)}
                style={styles.modalCloseBtn}
                hitSlop={8}>
                <Ionicons name="close" size={20} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled">
              <View style={styles.modalBody}>
                {/* Quick Change Avatar in Modal */}
                <View style={styles.modalAvatarRow}>
                  <View style={styles.avatarWrapper}>
                    <Image
                      source={{
                        uri:
                          user?.avatar ||
                          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80',
                      }}
                      style={styles.modalAvatarThumb}
                    />
                    {isUploadingAvatar && (
                      <View style={styles.avatarLoadingOverlay}>
                        <ActivityIndicator size="small" color="#FFF" />
                      </View>
                    )}
                  </View>
                  <TouchableOpacity
                    style={styles.modalChangeAvatarBtn}
                    onPress={() => setIsPhotoPickerOpen(true)}
                    disabled={isUploadingAvatar}
                    activeOpacity={0.8}>
                    <Ionicons name="camera-outline" size={16} color={Colors.primary} />
                    <Text style={styles.modalChangeAvatarBtnText}>
                      {isUploadingAvatar ? 'Mengunggah...' : 'Ganti Foto Profil'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.modalInputGroup}>
                  <Text style={styles.modalLabel}>Nama Lengkap</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="Nama Lengkap"
                  />
                </View>

                <View style={styles.modalInputGroup}>
                  <Text style={styles.modalLabel}>Nomor Telepon / WhatsApp</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={editPhone}
                    onChangeText={setEditPhone}
                    placeholder="0812-xxxx-xxxx"
                    keyboardType="phone-pad"
                  />
                </View>

                <View style={styles.modalInputGroup}>
                  <Text style={styles.modalLabel}>Bio Singkat</Text>
                  <TextInput
                    style={[styles.modalInput, styles.modalTextArea]}
                    value={editBio}
                    onChangeText={setEditBio}
                    placeholder="Ceritakan tentang kecintaanmu pada budaya lokal"
                    multiline
                    numberOfLines={3}
                  />
                </View>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setIsEditModalOpen(false)}>
                  <Text style={styles.modalCancelBtnText}>Batal</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalSaveBtn, isSavingProfile && { opacity: 0.7 }]}
                  onPress={handleSaveProfile}
                  disabled={isSavingProfile}>
                  {isSavingProfile ? (
                    <ActivityIndicator size="small" color={Colors.surface} />
                  ) : (
                    <Text style={styles.modalSaveBtnText}>Simpan</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
      {/* Photo Source Selector Modal (Camera vs Gallery) */}
      <ImageSourcePickerModal
        visible={isPhotoPickerOpen}
        onClose={() => setIsPhotoPickerOpen(false)}
        onSelectCamera={handlePickAvatarFromCamera}
        onSelectGallery={handlePickAvatarFromGallery}
        title="Ubah Foto Profil"
        subtitle="Ambil foto langsung dengan kamera atau pilih dari galeri perangkat Anda"
      />
    </SafeAreaView>
  );
}

const createStyles = (Colors: ThemePalette) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  userCard: {
    marginHorizontal: 20,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 10,
  },
  userAvatar: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 2,
    borderColor: Colors.primaryLight,
  },
  userInfo: {
    flex: 1,
    minWidth: 0,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  userName: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
    flexShrink: 1,
  },
  userEmail: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  userPhone: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
    marginBottom: 2,
  },
  userBio: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 15,
    marginTop: 2,
    marginBottom: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 5,
  },
  roleBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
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
  },
  badgePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.secondary,
  },
  userActionsRow: {
    marginHorizontal: 20,
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  actionBtnSecondary: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 10,
    borderRadius: 12,
  },
  actionBtnSecondaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  actionBtnDanger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  actionBtnDangerText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.danger,
  },
  guestCard: {
    marginHorizontal: 20,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 16,
  },
  guestIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  guestTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 6,
  },
  guestSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  guestButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  loginPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
  },
  loginPrimaryBtnText: {
    color: Colors.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  registerSecondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primaryLight,
    paddingVertical: 12,
    borderRadius: 12,
  },
  registerSecondaryBtnText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  guestDemoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 8,
  },
  guestDemoBtnText: {
    fontSize: 12,
    color: Colors.earth,
    fontWeight: '600',
  },
  statsCard: {
    marginHorizontal: 20,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  statLbl: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.border,
  },
  tabScrollView: {
    marginBottom: 16,
  },
  tabScrollContent: {
    paddingHorizontal: 20,
    gap: 8,
    alignItems: 'center',
    paddingVertical: 2,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceSubtle,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabPillActive: {
    backgroundColor: Colors.surface,
    borderColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  tabPillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  tabPillTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  tabCountBadge: {
    backgroundColor: Colors.border,
    minWidth: 20,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabCountBadgeActive: {
    backgroundColor: Colors.primary,
  },
  tabCountText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  tabCountTextActive: {
    color: '#FFFFFF',
  },
  liveStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginLeft: 2,
  },
  sectionBody: {
    marginHorizontal: 20,
    gap: 12,
  },
  bookingCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  bookingIdCol: {
    flex: 1,
    minWidth: 0,
  },
  bookingId: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.text,
  },
  bookingDate: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.successLight,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    flexShrink: 0,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.success,
  },
  bookingMain: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  bookingImg: {
    width: 76,
    height: 76,
    borderRadius: 12,
    flexShrink: 0,
  },
  bookingInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  bookingTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    lineHeight: 19,
    marginBottom: 2,
  },
  bookingMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 0,
  },
  bookingMetaText: {
    flex: 1,
    fontSize: 11.5,
    color: Colors.textSecondary,
  },
  bookingFooter: {
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  bookingPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  bookingActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bookingActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  totalPriceLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  totalPriceVal: {
    fontSize: 15.5,
    fontWeight: '800',
    color: Colors.primary,
  },
  qrSimulator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: '#FFD5CB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  qrText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  emptyState: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  firebaseCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  firebaseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  firebaseTitleCol: {
    flex: 1,
  },
  firebaseTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  firebaseStatusPill: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D97706',
    marginTop: 2,
  },
  firebaseDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: 14,
  },
  configInfoBox: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  configInfoTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
  },
  configRow: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 3,
  },
  codeText: {
    fontWeight: '700',
    color: Colors.text,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  firebaseTipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.oceanLight,
    padding: 12,
    borderRadius: 12,
  },
  firebaseTipText: {
    fontSize: 11,
    color: '#0369A1',
    lineHeight: 16,
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxHeight: '85%',
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalBody: {
    gap: 12,
    marginBottom: 20,
  },
  modalInputGroup: {},
  modalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 6,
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
  },
  modalTextArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  modalCancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modalSaveBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalSaveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.surface,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarCameraBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: Colors.primary,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.surface,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  avatarLoadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 32,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalAvatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.surfaceSubtle,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 14,
  },
  modalAvatarThumb: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: Colors.primaryLight,
  },
  modalChangeAvatarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primaryLight,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  modalChangeAvatarBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
});
