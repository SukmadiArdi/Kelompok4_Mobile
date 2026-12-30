import React, { useMemo } from 'react';
import { Pressable, ScrollView, Text, StyleSheet } from 'react-native';
import { BorderRadius, Spacing, Typography } from '../../constants/Theme';
import { useAppTheme, ThemePalette } from '../../hooks/useAppTheme';
import { triggerHaptic } from '../../utils/haptics';

interface CategoryPillsProps {
  categories: string[];
  activeCategory: string;
  onSelectCategory: (cat: string) => void;
  icons?: Record<string, string>;
}

export const CategoryPills: React.FC<CategoryPillsProps> = ({
  categories,
  activeCategory,
  onSelectCategory,
}) => {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scrollView}
      contentContainerStyle={styles.container}>
      {categories.map((cat, index) => {
        const isActive = activeCategory === cat;
        const isLast = index === categories.length - 1;
        return (
          <Pressable
            key={cat}
            onPress={() => {
              triggerHaptic('selection');
              onSelectCategory(cat);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            style={({ pressed }) => [
              styles.pill,
              !isLast && styles.pillSpacing,
              isActive ? styles.pillActive : styles.pillInactive,
              pressed && styles.pillPressed,
            ]}>
            <Text
              maxFontSizeMultiplier={1.2}
              style={[
                styles.pillText,
                isActive ? styles.pillTextActive : styles.pillTextInactive,
              ]}>
              {cat}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const createStyles = (Colors: ThemePalette) => StyleSheet.create({
  scrollView: {
    flexGrow: 0,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.screenGutter,
    paddingBottom: Spacing.ms,
  },
  pill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  pillSpacing: {
    marginRight: Spacing.sm,
  },
  pillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  pillInactive: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
  },
  pillPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  pillText: {
    fontSize: Typography.sizes.sm,
    lineHeight: Typography.lineHeights.sm,
    fontWeight: Typography.weights.semiBold,
    paddingHorizontal: 2,
  },
  pillTextActive: {
    color: Colors.onPrimary,
  },
  pillTextInactive: {
    color: Colors.textSecondary,
  },
});

export default CategoryPills;
