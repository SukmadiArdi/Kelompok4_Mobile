import React, { useMemo } from 'react';
import { View, TextInput, StyleSheet, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BorderRadius, Spacing, TouchTarget, Typography } from '../../constants/Theme';
import { useAppTheme, ThemePalette } from '../../hooks/useAppTheme';
import { TactilePressable } from './TactilePressable';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onFilterPress?: () => void;
  showFilter?: boolean;
  filterBadgeCount?: number;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChangeText,
  placeholder = 'Cari tur budaya, hidden gem, kerajinan...',
  onFilterPress,
  showFilter = true,
  filterBadgeCount = 0,
}) => {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);

  return (
    <View style={styles.container}>
      <View style={styles.inputContainer}>
        <Feather name="search" size={18} color={Colors.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.textMuted}
        />
        {value.length > 0 && (
          <TactilePressable
            onPress={() => onChangeText('')}
            haptic="selection"
            scaleTo={0.9}
            hitSlop={TouchTarget.hitSlopMedium}
            accessibilityRole="button"
            accessibilityLabel="Hapus kata kunci pencarian"
            style={styles.clearButton}>
            <Feather name="x-circle" size={18} color={Colors.textMuted} />
          </TactilePressable>
        )}
      </View>

      {showFilter && (
        <TactilePressable
          onPress={onFilterPress}
          haptic="selection"
          scaleTo={0.94}
          accessibilityRole="button"
          accessibilityLabel={
            filterBadgeCount > 0 ? `Buka filter (${filterBadgeCount} aktif)` : 'Buka filter'
          }
          style={[
            styles.filterButton,
            filterBadgeCount > 0 && styles.filterButtonActive,
          ]}>
          <Feather
            name="sliders"
            size={18}
            color={filterBadgeCount > 0 ? Colors.onPrimary : Colors.primary}
          />
          {filterBadgeCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{filterBadgeCount}</Text>
            </View>
          )}
        </TactilePressable>
      )}
    </View>
  );
};

const createStyles = (Colors: ThemePalette) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.ms,
    paddingHorizontal: Spacing.screenGutter,
    marginBottom: Spacing.md,
  },
  inputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    height: TouchTarget.comfortable,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: Typography.sizes.base,
    color: Colors.text,
    paddingVertical: 0,
  },
  clearButton: {
    padding: Spacing.xs,
  },
  filterButton: {
    width: TouchTarget.comfortable,
    height: TouchTarget.comfortable,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    position: 'relative',
  },
  filterButtonActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: Colors.secondary,
    minWidth: 18,
    height: 18,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xs,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  filterBadgeText: {
    color: Colors.onSecondary,
    fontSize: Typography.sizes.badge,
    fontWeight: Typography.weights.extraBold,
  },
});

export default SearchBar;
