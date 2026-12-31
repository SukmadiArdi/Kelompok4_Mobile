import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useColorScheme } from '@/components/useColorScheme';
import {
  BorderRadius,
  Colors,
  Spacing,
  TouchTarget,
  Typography,
  getThemeColors,
  isDarkTheme,
} from '../../constants/Theme';
import { useApp } from '../../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { TactilePressable } from './TactilePressable';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  showCart?: boolean;
  showNotification?: boolean;
  rightAction?: React.ReactNode;
}

const HeaderComponent: React.FC<HeaderProps> = ({
  title,
  subtitle,
  showBack = false,
  showCart = true,
  showNotification = true,
  rightAction,
}) => {
  const systemScheme = useColorScheme();
  const { cartCount, userPreferences } = useApp();
  const themeColors = getThemeColors(userPreferences.theme, systemScheme);
  const darkMode = isDarkTheme(userPreferences.theme, systemScheme);

  const actionButtonSurface = [
    {
      backgroundColor: themeColors.surface,
      borderColor: darkMode ? themeColors.border : themeColors.border,
      shadowColor: themeColors.shadowColor,
      shadowOpacity: darkMode ? 0.25 : 0.06,
    },
  ];

  return (
    <View
      style={[
        styles.headerContainer,
        {
          backgroundColor: themeColors.background,
          borderBottomColor: themeColors.borderLight,
        },
      ]}>
      <View style={styles.leftRow}>
        {showBack ? (
          <TactilePressable
            onPress={() => router.back()}
            haptic="light"
            scaleTo={0.93}
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            style={[styles.iconButton, actionButtonSurface]}
            hitSlop={TouchTarget.hitSlopSmall}>
            <Feather name="arrow-left" size={20} color={themeColors.text} />
          </TactilePressable>
        ) : (
          <TactilePressable
            onPress={() => router.push('/modal')}
            haptic="light"
            scaleTo={0.97}
            accessibilityRole="button"
            accessibilityLabel="Tentang LokalTrip"
            style={styles.brandBox}>
            <BrandLogo
              size={40}
              borderRadius={BorderRadius.md}
              style={{ borderWidth: 1, borderColor: themeColors.border }}
            />
            <View style={styles.brandTextCol}>
              <Text style={[styles.brandName, { color: themeColors.text }]} numberOfLines={1}>
                Lokal<Text style={[styles.brandHighlight, { color: themeColors.primary }]}>Trip</Text>
              </Text>
              <View style={styles.locationPill}>
                <Ionicons name="location-sharp" size={12} color={themeColors.primary} />
                <Text
                  style={[styles.locationText, { color: themeColors.textSecondary }]}
                  numberOfLines={1}>
                  Nusantara, Indonesia
                </Text>
              </View>
            </View>
          </TactilePressable>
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
          <TactilePressable
            onPress={() => router.push('/notifications')}
            haptic="light"
            scaleTo={0.93}
            hitSlop={TouchTarget.hitSlopSmall}
            accessibilityRole="button"
            accessibilityLabel="Pusat Notifikasi"
            style={[styles.actionButton, actionButtonSurface]}>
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
          </TactilePressable>
        )}

        {showCart && (
          <TactilePressable
            onPress={() => router.push('/cart')}
            haptic="light"
            scaleTo={0.93}
            hitSlop={TouchTarget.hitSlopSmall}
            accessibilityRole="button"
            accessibilityLabel="Keranjang belanja"
            style={[styles.actionButton, actionButtonSurface]}>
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
                <Text style={[styles.cartBadgeText, { color: themeColors.onPrimary }]}>
                  {cartCount > 9 ? '9+' : cartCount}
                </Text>
              </View>
            )}
          </TactilePressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screenGutter,
    paddingTop: Platform.OS === 'ios' ? Spacing.sm : Spacing.ms,
    paddingBottom: Spacing.ms,
    backgroundColor: Colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: Spacing.ms,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  brandBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.ms,
    flexShrink: 1,
  },
  brandTextCol: {
    flexShrink: 1,
  },
  brandName: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.extraBold,
    color: Colors.text,
    letterSpacing: Typography.letterSpacing.tight,
    lineHeight: 24,
  },
  brandHighlight: {
    color: Colors.primary,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xxs,
  },
  locationText: {
    fontSize: Typography.sizes.xs,
    lineHeight: Typography.lineHeights.xs,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
    flexShrink: 1,
  },
  iconButton: {
    width: TouchTarget.min,
    height: TouchTarget.min,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.ms,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  actionButton: {
    width: TouchTarget.min,
    height: TouchTarget.min,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    position: 'relative',
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.full,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xs,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  cartBadgeText: {
    color: Colors.onPrimary,
    fontSize: Typography.sizes.badge,
    fontWeight: Typography.weights.extraBold,
  },
  titleWrapper: {
    flex: 1,
  },
  titleText: {
    fontSize: Typography.sizes.md,
    lineHeight: Typography.lineHeights.md,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  subtitleText: {
    fontSize: Typography.sizes.xs,
    lineHeight: Typography.lineHeights.xs,
    color: Colors.textSecondary,
    marginTop: Spacing.xxs,
  },
  notificationDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Colors.primary,
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
});

export const Header = React.memo(HeaderComponent);
Header.displayName = 'Header';

export default Header;
