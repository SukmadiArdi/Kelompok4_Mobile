import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useColorScheme } from '@/components/useColorScheme';
import { useApp } from '@/src/context/AppContext';
import { Colors, getThemeColors } from '@/src/constants/Theme';

export interface FilterPillOption<T extends string = string> {
  label: string;
  value: T;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
}

interface CatalogFilterModalProps<TSort extends string = string, TPrice extends string = string> {
  visible: boolean;
  title: string;
  subtitle: string;
  resultUnit: string;
  previewCount: number;
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  priceOptions: FilterPillOption<TPrice>[];
  selectedPrice: TPrice;
  onSelectPrice: (price: TPrice) => void;
  sortOptions: FilterPillOption<TSort>[];
  selectedSort: TSort;
  onSelectSort: (sort: TSort) => void;
  onReset: () => void;
  onApply: () => void;
  onClose: () => void;
}

export function CatalogFilterModal<TSort extends string, TPrice extends string>({
  visible,
  title,
  subtitle,
  resultUnit,
  previewCount,
  categories,
  selectedCategory,
  onSelectCategory,
  priceOptions,
  selectedPrice,
  onSelectPrice,
  sortOptions,
  selectedSort,
  onSelectSort,
  onReset,
  onApply,
  onClose,
}: CatalogFilterModalProps<TSort, TPrice>) {
  const systemScheme = useColorScheme();
  const { userPreferences } = useApp();
  const themeColors = getThemeColors(userPreferences.theme, systemScheme);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Tutup filter"
        />
        <View style={[styles.sheet, { backgroundColor: themeColors.surface }]}>
          <View style={[styles.handle, { backgroundColor: themeColors.border }]} />

          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: themeColors.text }]}>{title}</Text>
              <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>{subtitle}</Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Tutup modal filter"
              style={[styles.closeBtn, { backgroundColor: themeColors.surfaceSubtle }]}>
              <Feather name="x" size={18} color={themeColors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}>
            {/* Kategori */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="grid" size={16} color={Colors.primary} />
                <Text style={styles.sectionTitle}>Kategori</Text>
              </View>
              <View style={styles.pillsRow}>
                {categories.map((cat) => {
                  const isSel = selectedCategory === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => onSelectCategory(cat)}
                      style={[
                        styles.optionPill,
                        isSel && styles.optionPillActive,
                      ]}>
                      <Text
                        style={[
                          styles.optionText,
                          isSel && styles.optionTextActive,
                        ]}>
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Rentang Harga */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="pricetag" size={16} color={Colors.primary} />
                <Text style={styles.sectionTitle}>Rentang Harga</Text>
              </View>
              <View style={styles.pillsRow}>
                {priceOptions.map((opt) => {
                  const isSel = selectedPrice === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => onSelectPrice(opt.value)}
                      style={[
                        styles.optionPill,
                        isSel && styles.optionPillActive,
                      ]}>
                      <Text
                        style={[
                          styles.optionText,
                          isSel && styles.optionTextActive,
                        ]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Urutkan */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="swap-vertical" size={16} color={Colors.primary} />
                <Text style={styles.sectionTitle}>Urutkan Berdasarkan</Text>
              </View>
              <View style={styles.pillsRow}>
                {sortOptions.map((opt) => {
                  const isSel = selectedSort === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => onSelectSort(opt.value)}
                      style={[
                        styles.optionPill,
                        isSel && styles.optionPillActive,
                      ]}>
                      {opt.icon && (
                        <Ionicons
                          name={opt.icon}
                          size={13}
                          color={isSel ? '#FFFFFF' : Colors.textSecondary}
                        />
                      )}
                      <Text
                        style={[
                          styles.optionText,
                          isSel && styles.optionTextActive,
                        ]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={onReset}
              accessibilityRole="button"
              accessibilityLabel="Reset filter"
              style={styles.resetBtn}>
              <Text style={styles.resetBtnText}>Reset</Text>
            </Pressable>

            <Pressable
              onPress={onApply}
              accessibilityRole="button"
              accessibilityLabel={`Terapkan filter ${previewCount} ${resultUnit}`}
              style={styles.applyBtn}>
              <Text style={styles.applyBtnText}>
                Terapkan Filter ({previewCount} {resultUnit})
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
    paddingBottom: 28,
    maxHeight: '82%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 16,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  headerText: {
    flex: 1,
    paddingRight: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  optionPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  optionText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  optionTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  resetBtn: {
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  applyBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  applyBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default CatalogFilterModal;
