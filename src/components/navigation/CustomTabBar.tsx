import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from '@/components/useColorScheme';
import { Spacing, getThemeColors, isDarkTheme } from '@/src/constants/Theme';
import { useApp } from '@/src/context/AppContext';
import { triggerHaptic } from '@/src/utils/haptics';

export const TAB_BAR_DOCK_HEIGHT = 68; // 58 row + 8 paddingVertical + 2 border

export function getTabBarBottomOffset(insetsBottom: number): number {
  const bottomPadding = Math.max(insetsBottom, Platform.OS === 'ios' ? 10 : 12);
  return TAB_BAR_DOCK_HEIGHT + bottomPadding;
}

export function useTabBarBottomOffset(): number {
  const insets = useSafeAreaInsets();
  return getTabBarBottomOffset(insets.bottom);
}

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

interface TabIconConfig {
  active: IoniconName;
  inactive: IoniconName;
  size: number;
}

const TAB_ICONS: Record<string, TabIconConfig> = {
  index: { active: 'home', inactive: 'home-outline', size: 21 },
  experiences: { active: 'ticket', inactive: 'ticket-outline', size: 21 },
  map: { active: 'map', inactive: 'map-outline', size: 21 },
  store: { active: 'bag-handle', inactive: 'bag-handle-outline', size: 20 },
  profile: { active: 'person', inactive: 'person-outline', size: 20 },
  todos: { active: 'checkbox', inactive: 'checkbox-outline', size: 20 },
};

const INDICATOR_INSET_X = 6;
const INDICATOR_INSET_Y = 6;

function triggerTabHaptic(): void {
  triggerHaptic('selection');
}

function TabItem({
  routeName,
  label,
  focused,
  badgeCount,
  showDot,
  activeColor,
  inactiveColor,
  badgeBorderColor,
  badgeBgColor,
  accessibilityLabel,
  testID,
  onPress,
  onLongPress,
}: {
  routeName: string;
  label: string;
  focused: boolean;
  badgeCount: number;
  showDot: boolean;
  activeColor: string;
  inactiveColor: string;
  badgeBorderColor: string;
  badgeBgColor: string;
  accessibilityLabel: string;
  testID?: string;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const [focusAnim] = useState(() => new Animated.Value(focused ? 1 : 0));
  const [pressAnim] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.spring(focusAnim, {
      toValue: focused ? 1 : 0,
      friction: 7,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [focused, focusAnim]);

  const iconConfig = TAB_ICONS[routeName] ?? {
    active: 'ellipse',
    inactive: 'ellipse-outline',
    size: 20,
  };

  const iconScale = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });

  const handlePressIn = () => {
    Animated.spring(pressAnim, {
      toValue: 0.92,
      friction: 8,
      tension: 200,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 1,
      friction: 6,
      tension: 160,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tabButton}>
      <Animated.View
        style={[
          styles.tabInner,
          { transform: [{ scale: pressAnim }] },
        ]}>
        <Animated.View
          style={[
            styles.iconWrapper,
            {
              transform: [{ scale: iconScale }],
            },
          ]}>
          <Ionicons
            name={focused ? iconConfig.active : iconConfig.inactive}
            size={iconConfig.size}
            color={focused ? activeColor : inactiveColor}
          />
          {badgeCount > 0 ? (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: badgeBgColor,
                  borderColor: badgeBorderColor,
                },
              ]}>
              <Text style={styles.badgeText} maxFontSizeMultiplier={1.1}>
                {badgeCount > 9 ? '9+' : badgeCount}
              </Text>
            </View>
          ) : showDot ? (
            <View
              style={[
                styles.dotBadge,
                {
                  backgroundColor: badgeBgColor,
                  borderColor: badgeBorderColor,
                },
              ]}
            />
          ) : null}
        </Animated.View>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
          style={[
            styles.label,
            {
              color: focused ? activeColor : inactiveColor,
              fontWeight: focused ? '700' : '500',
            },
          ]}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export function CustomTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const systemScheme = useColorScheme();
  const { userPreferences, cartCount, bookings, pendingPaymentCount } = useApp();
  const darkMode = isDarkTheme(userPreferences.theme, systemScheme);
  const themeColors = getThemeColors(userPreferences.theme, systemScheme);

  const [barWidth, setBarWidth] = useState(0);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const hasActiveBookings = useMemo(
    () =>
      bookings.some(
        (b) => b.status === 'Dikonfirmasi' || b.status === 'Menunggu'
      ),
    [bookings]
  );

  const visibleRoutes = useMemo(
    () =>
      state.routes.filter((route) => {
        const options = descriptors[route.key]?.options as
          | { hidden?: boolean }
          | undefined;
        return !options?.hidden;
      }),
    [state.routes, descriptors]
  );

  const activeRouteKey = state.routes[state.index]?.key;
  const activeVisibleIndex = Math.max(
    0,
    visibleRoutes.findIndex((route) => route.key === activeRouteKey)
  );

  const [translateX] = useState(() => new Animated.Value(0));
  const hasInitializedIndicator = useRef(false);

  const tabCount = visibleRoutes.length;
  const itemWidth = tabCount > 0 && barWidth > 0 ? barWidth / tabCount : 0;

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (itemWidth <= 0) return;
    const targetX = activeVisibleIndex * itemWidth;

    if (!hasInitializedIndicator.current) {
      hasInitializedIndicator.current = true;
      translateX.setValue(targetX);
      return;
    }

    Animated.spring(translateX, {
      toValue: targetX,
      damping: 20,
      stiffness: 220,
      mass: 0.9,
      useNativeDriver: true,
    }).start();
  }, [activeVisibleIndex, itemWidth, translateX]);

  const handleRowLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    if (width > 0 && Math.abs(width - barWidth) > 0.5) {
      setBarWidth(width);
    }
  };

  if (keyboardVisible || visibleRoutes.length === 0) {
    return null;
  }

  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 10 : 12);
  const pillBg = darkMode ? 'rgba(240, 106, 78, 0.16)' : themeColors.primaryLight;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outerContainer,
        {
          paddingBottom: bottomPadding,
        },
      ]}>
      <View
        style={[
          styles.dock,
          {
            backgroundColor: themeColors.surface,
            borderColor: darkMode ? themeColors.border : 'rgba(15, 23, 42, 0.08)',
            shadowOpacity: darkMode ? 0.38 : 0.1,
            elevation: darkMode ? 4 : 12,
          },
        ]}>
        <View
          role="tablist"
          onLayout={handleRowLayout}
          style={styles.tabRow}>
          {itemWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.indicatorSlot,
                {
                  width: itemWidth,
                  transform: [{ translateX }],
                },
              ]}>
              <View style={[styles.indicatorPill, { backgroundColor: pillBg }]} />
            </Animated.View>
          )}

          {visibleRoutes.map((route) => {
            const focused = route.key === activeRouteKey;
            const descriptor = descriptors[route.key];
            const options = descriptor?.options;
            const rawLabel = options?.title ?? route.name;
            const label =
              typeof options?.tabBarLabel === 'string'
                ? options.tabBarLabel
                : rawLabel;

            const onPress = () => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              triggerTabHaptic();
              if (!focused && !event.defaultPrevented) {
                navigateToTab(route.key);
              }
            };

            const onLongPress = () => {
              emitter.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <TabItem
                key={route.key}
                routeName={route.name}
                label={label}
                focused={focused}
                badgeCount={
                  route.name === 'store'
                    ? cartCount
                    : route.name === 'profile'
                      ? pendingPaymentCount
                      : 0
                }
                showDot={route.name === 'profile' && pendingPaymentCount === 0 && hasActiveBookings}
                activeColor={themeColors.primary}
                inactiveColor={themeColors.textSecondary}
                badgeBgColor={themeColors.primary}
                badgeBorderColor={focused ? pillBg : themeColors.surface}
                accessibilityLabel={options?.tabBarAccessibilityLabel ?? label}
                testID={options?.tabBarButtonTestID}
                onPress={onPress}
                onLongPress={onLongPress}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
  },
  dock: {
    borderRadius: 26,
    borderWidth: 1,
    paddingVertical: 4,
    paddingHorizontal: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    height: 58,
  },
  indicatorSlot: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    paddingHorizontal: INDICATOR_INSET_X / 2,
    paddingVertical: INDICATOR_INSET_Y / 2,
  },
  indicatorPill: {
    flex: 1,
    borderRadius: 20,
  },
  tabButton: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconWrapper: {
    position: 'relative',
    width: 28,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  dotBadge: {
    position: 'absolute',
    top: 0,
    right: 1,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    borderWidth: 1.5,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
    lineHeight: 11,
  },
  label: {
    fontSize: 10.5,
    lineHeight: 13,
    letterSpacing: 0.1,
  },
});

export default CustomTabBar;
