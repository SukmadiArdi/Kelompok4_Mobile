import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform, Image, Modal, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useColorScheme } from '@/components/useColorScheme';
import { Colors, getThemeColors } from '../../constants/Theme';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { DeviceNotificationView } from '../profile/DeviceNotificationView';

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

  return (
    <View style={[styles.headerContainer, { backgroundColor: themeColors.background }]}>
      <View style={styles.leftRow}>
        {showBack ? (
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.iconButton,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
              pressed && styles.buttonPressed,
            ]}
            hitSlop={8}>
            <Feather name="arrow-left" size={22} color={themeColors.text} />
          </Pressable>
        ) : (
          <Pressable
            onPress={() => router.push('/modal')}
            style={({ pressed }) => [styles.brandBox, pressed && styles.buttonPressed]}>
            <View style={[styles.logoBadge, { backgroundColor: themeColors.primaryLight }]}>
              <Ionicons name="compass" size={20} color={themeColors.primary} />
            </View>
            <View>
              <Text style={[styles.brandName, { color: themeColors.text }]}>
                Lokal<Text style={[styles.brandHighlight, { color: themeColors.primary }]}>Trip</Text>
              </Text>
              <View style={styles.locationPill}>
                <Ionicons name="location-sharp" size={12} color={themeColors.primary} />
                <Text style={[styles.locationText, { color: themeColors.textSecondary }]}>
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

        {showNotification && (
          <Pressable
            onPress={() => setIsNotificationModalOpen(true)}
            style={({ pressed }) => [
              styles.notificationButton,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
              pressed && styles.buttonPressed,
            ]}>
            <Ionicons name="notifications-outline" size={20} color={themeColors.text} />
            <View style={[styles.notificationDot, { backgroundColor: themeColors.primary }]} />
          </Pressable>
        )}

        {showCart && (
          <Pressable
            onPress={() => router.push('/cart')}
            style={({ pressed }) => [
              styles.cartButton,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
              pressed && styles.buttonPressed,
            ]}>
            <Feather name="shopping-bag" size={20} color={themeColors.text} />
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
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
            style={({ pressed }) => [
              styles.profileButton,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
              pressed && styles.buttonPressed,
            ]}>
            {isAuthenticated && user?.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.profileAvatarImg} />
            ) : (
              <Feather
                name={isAuthenticated ? 'user-check' : 'user'}
                size={18}
                color={isAuthenticated ? Colors.secondary : Colors.textSecondary}
              />
            )}
          </Pressable>
        )}
      </View>

      {/* Modal Push Notification & Device Registration (Week 11 Task 01) */}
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
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 12 : 16,
    paddingBottom: 14,
    backgroundColor: Colors.background,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.5,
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
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cartButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    position: 'relative',
  },
  buttonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
  cartBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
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
    fontSize: 10,
    fontWeight: '700',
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
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  profileAvatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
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
