import React from 'react';
import { View, Image, StyleSheet, StyleProp, ViewStyle } from 'react-native';

const LOKALTRIP_LOGO = require('@/assets/images/icon.png');

interface BrandLogoProps {
  size?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Displays the official LokalTrip emblem from assets/images/icon.png,
 * cropped tightly so the mark fills its container without the outer icon shadow.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 38,
  borderRadius,
  style,
}) => {
  const radius = borderRadius ?? Math.round(size * 0.28);
  const innerSize = size * 1.72;
  const offsetY = -size * 0.02;

  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: radius,
        },
        style,
      ]}>
      <Image
        source={LOKALTRIP_LOGO}
        style={{
          width: innerSize,
          height: innerSize,
          transform: [{ translateY: offsetY }],
        }}
        resizeMode="contain"
        accessibilityLabel="Logo LokalTrip"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  frame: {
    backgroundColor: '#FDFBEF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});

export default BrandLogo;
