import { showCoursework } from '@/src/constants/coursework';
import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform, Image, Modal, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useColorScheme } from '@/components/useColorScheme';
import { Colors, getThemeColors, isDarkTheme } from '../../constants/Theme';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { DeviceNotificationView } from '../profile/DeviceNotificationView';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  showCart?: boolean;
  showNotification?: boolean;
  showProfile?: boolean;
  rightAction?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  showBack = false,
  showCart = true,
  showNotification = true,
  showProfile = true,
  rightAction,
}) => {
  const systemScheme = useColorScheme();
  const { cartCount, userPreferences } = useApp();
  const { user, isAuthenticated } = useAuth();
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);
  const themeColors = getThemeColors(userPreferences.theme, systemScheme);
  const darkMode = isDarkTheme(userPreferences.theme, systemScheme);

  const actionButtonSurface = [
    {
      backgroundColor: themeColors.surface,
      borderColor: darkMode ? themeColors.border : 'rgba(15, 23, 42, 0.08)',
      shadowOpacity: darkMode ? 0.25 : 0.06,
    },
  ];

  return (
    <View
      style={[
        styles.headerContainer,
        {
          backgroundColor: themeColors.background,
          borderBottomColor: darkMode ? themeColors.border : 'rgba(15, 23, 42, 0.06)',
        },
      ]}>
      <View style={styles.leftRow}>
        {showBack ? (
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            style={({ pressed }) => [
              styles.iconButton,
              actionButtonSurface,
              pressed && styles.buttonPressed,
            ]}
            hitSlop={8}>
            <Feather name="arrow-left" size={20} color={themeColors.text} />
          </Pressable>
        ) : (
          <Pressable
            onPress={() => router.push('/modal')}
            accessibilityRole="button"
            accessibilityLabel="Tentang LokalTrip"
            style={({ pressed }) => [styles.brandBox, pressed && styles.buttonPressed]}>
            <BrandLogo
              size={38}
              borderRadius={12}
              style={{ borderWidth: 1, borderColor: themeColors.border }}
            />
            <View style={styles.brandTextCol}>
              <Text style={[styles.brandName, { color: themeColors.text }]} numberOfLines={1}>
                Lokal<Text style={[styles.brandHighlight, { color: themeColors.primary }]}>Trip</Text>
              </Text>
              <View style={styles.locationPill}>
                <Ionicons name="location-sharp" size={11} color={themeColors.primary} />
                <Text
                  style={[styles.locationText, { color: themeColors.textSecondary }]}
                  numberOfLines={1}>
                  Nusantara, Indonesia
                </Text>
              </View>
            </View>
          </Pressable>
        )}

        {title && showBack && (
          <View style={styles.titleWrapper}>
            <Text style={[styles.titleText, { color: themeColors.text }]} numberOfLines={1}>
              {title}
            </Text>
            {subtitle && (
              <Text style={[styles.subtitleText, { color: themeColors.textSecondary }]}>
                {subtitle}
              </Text>
            )}
          </View>
        )}
      </View>

      <View style={styles.rightRow}>
        {rightAction}

        {showCoursework && showNotification && (
          <Pressable
            onPress={() => setIsNotificationModalOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Notifikasi"
            style={({ pressed }) => [
              styles.actionButton,
              actionButtonSurface,
              pressed && styles.buttonPressed,
            ]}>
            <Ionicons name="notifications-outline" size={20} color={themeColors.text} />
            <View
              style={[
                styles.notificationDot,
                {
                  backgroundColor: themeColors.primary,
                  borderColor: themeColors.surface,
                },
              ]}
            />
          </Pressable>
        )}

        {showCart && (
          <Pressable
            onPress={() => router.push('/cart')}
            accessibilityRole="button"
            accessibilityLabel="Keranjang belanja"
            style={({ pressed }) => [
              styles.actionButton,
              actionButtonSurface,
              pressed && styles.buttonPressed,
            ]}>
            <Feather name="shopping-bag" size={19} color={themeColors.text} />
            {cartCount > 0 && (
              <View
                style={[
                  styles.cartBadge,
                  {
                    backgroundColor: themeColors.primary,
                    borderColor: themeColors.surface,
                  },
                ]}>
                <Text style={styles.cartBadgeText}>
                  {cartCount > 9 ? '9+' : cartCount}
                </Text>
              </View>
            )}
          </Pressable>
        )}
        {showProfile && !showBack && (
          <Pressable
            onPress={() => {
              if (isAuthenticated) {
                router.push('/(tabs)/profile');
              } else {
                router.push('/auth/login' as any);
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={isAuthenticated ? 'Buka profil' : 'Masuk ke akun'}
            style={({ pressed }) => [
              styles.profileButton,
              actionButtonSurface,
              pressed && styles.buttonPressed,
            ]}>
            {isAuthenticated && user?.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.profileAvatarImg} />
            ) : (
              <Feather
                name={isAuthenticated ? 'user-check' : 'user'}
                size={18}
                color={isAuthenticated ? themeColors.secondary : themeColors.textSecondary}
              />
            )}
          </Pressable>
        )}
      </View>

      {/* Modal Push Notification & Device Registration (Week 11 Task 01) */}
      {showCoursework && (
        <Modal
          visible={isNotificationModalOpen}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setIsNotificationModalOpen(false)}>
          <View style={styles.modalContainer}>
            <View style={styles.modalTopBar}>
              <View style={styles.modalTitleGroup}>
                <Ionicons name="notifications" size={20} color={Colors.primary} />
                <Text style={styles.modalHeaderTitle}>Push Notification (Week 11)</Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setIsNotificationModalOpen(false)}
                hitSlop={8}>
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScrollContent}>
              <DeviceNotificationView />
            </ScrollView>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'ios' ? 10 : 12,
    paddingBottom: 12,
    backgroundColor: Colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 10,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  brandTextCol: {
    flexShrink: 1,
  },
  brandName: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.4,
    lineHeight: 22,
  },
  brandHighlight: {
    color: Colors.primary,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1,
  },
  locationText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500',
    flexShrink: 1,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    position: 'relative',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  buttonPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.95 }],
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  cartBadgeText: {
    color: '#FFF',
    fontSize: 9.5,
    fontWeight: '800',
  },
  titleWrapper: {
    flex: 1,
  },
  titleText: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  subtitleText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  profileAvatarImg: {
    width: '100%',
    height: '100%',
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Colors.primary,
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modalTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  modalTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalScrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
});

export default Header;
