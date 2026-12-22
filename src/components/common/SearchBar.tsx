import React from 'react';
import { View, TextInput, StyleSheet, Pressable, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useColorScheme } from '@/components/useColorScheme';
import { useApp } from '../../context/AppContext';
import { Colors, getThemeColors } from '../../constants/Theme';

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
  const systemScheme = useColorScheme();
  const { userPreferences } = useApp();
  const themeColors = getThemeColors(userPreferences.theme, systemScheme);

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: themeColors.surface,
            borderColor: themeColors.border,
          },
        ]}>
        <Feather name="search" size={18} color={themeColors.textMuted} style={styles.searchIcon} />
        <TextInput
          style={[styles.input, { color: themeColors.text }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={themeColors.textMuted}
        />
        {value.length > 0 && (
          <Pressable
            onPress={() => onChangeText('')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Hapus kata kunci pencarian"
            style={styles.clearButton}>
            <Feather name="x-circle" size={16} color={themeColors.textMuted} />
          </Pressable>
        )}
      </View>

      {showFilter && (
        <Pressable
          onPress={onFilterPress}
          accessibilityRole="button"
          accessibilityLabel={
            filterBadgeCount > 0 ? `Buka filter (${filterBadgeCount} aktif)` : 'Buka filter'
          }
          style={({ pressed }) => [
            styles.filterButton,
            {
              backgroundColor:
                filterBadgeCount > 0 ? themeColors.primary : themeColors.primaryLight,
              borderColor: filterBadgeCount > 0 ? themeColors.primary : themeColors.border,
            },
            pressed && styles.buttonPressed,
          ]}>
          <Feather
            name="sliders"
            size={18}
            color={filterBadgeCount > 0 ? '#FFF' : themeColors.primary}
          />
          {filterBadgeCount > 0 && (
            <View
              style={[
                styles.filterBadge,
                {
                  backgroundColor: themeColors.secondary,
                  borderColor: themeColors.surface,
                },
              ]}>
              <Text style={styles.filterBadgeText}>{filterBadgeCount}</Text>
            </View>
          )}
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  inputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    paddingVertical: 0,
  },
  clearButton: {
    padding: 4,
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FED7D0',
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
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  filterBadgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '800',
  },
  buttonPressed: {
    opacity: 0.7,
  },
});

export default SearchBar;
