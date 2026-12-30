import React, { useState } from 'react';
import {
  Animated,
  Pressable,
  PressableProps,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { HapticKind, triggerHaptic } from '../../utils/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface TactilePressableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Scale target while pressed (default 0.96 for buttons, use 0.985 for cards) */
  scaleTo?: number;
  /** Optional haptic feedback fired on press */
  haptic?: HapticKind;
  /** Opacity while pressed (default 0.92) */
  pressedOpacity?: number;
  children: React.ReactNode;
}

/**
 * TactilePressable — reusable micro-interaction pressable with native-driver
 * spring physics and optional haptic feedback (safe on Web, Android, and iOS).
 * Uses Animated.createAnimatedComponent(Pressable) directly so layout styles
 * (position: 'absolute', flex, width, margin) apply cleanly to a single node.
 */
export const TactilePressable: React.FC<TactilePressableProps> = ({
  style,
  scaleTo = 0.96,
  haptic = 'light',
  pressedOpacity = 0.92,
  disabled,
  onPress,
  onPressIn,
  onPressOut,
  children,
  ...rest
}) => {
  const [scaleAnim] = useState(() => new Animated.Value(1));
  const [opacityAnim] = useState(() => new Animated.Value(1));

  const handlePressIn: PressableProps['onPressIn'] = (e) => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: scaleTo,
        friction: 7,
        tension: 260,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: pressedOpacity,
        duration: 90,
        useNativeDriver: true,
      }),
    ]).start();
    onPressIn?.(e);
  };

  const handlePressOut: PressableProps['onPressOut'] = (e) => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 180,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 130,
        useNativeDriver: true,
      }),
    ]).start();
    onPressOut?.(e);
  };

  const handlePress: PressableProps['onPress'] = (e) => {
    if (!disabled && haptic !== 'none') {
      triggerHaptic(haptic);
    }
    onPress?.(e);
  };

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        style,
        {
          transform: [{ scale: scaleAnim }],
          opacity: opacityAnim,
        },
      ]}>
      {children}
    </AnimatedPressable>
  );
};

export default TactilePressable;
