import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAppTheme, ThemePalette } from '@/src/hooks/useAppTheme';
import { useApp } from '@/src/context/AppContext';
import { useAuth } from '@/src/context/AuthContext';
import { getRoleMetadata } from '@/src/utils/rbac';
import { getRemoteImageSource } from '@/src/utils/imageSource';
import { triggerHaptic } from '@/src/utils/haptics';
import { BorderRadius, Spacing, Typography } from '@/src/constants/Theme';
import type { HiddenGem } from '@/src/types';

export function AdminCuratorPanel() {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const { user, can } = useAuth();
  const {
    gems,
    experiences,
    products,
    bookings,
    customGemIds,
    deletedGemIds,
    deleteHiddenGem,
    restoreDeletedGems,
    refreshApiData,
    isSyncing,
  } = useApp();

  const [busyGemId, setBusyGemId] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  const roleMeta = getRoleMetadata(user);
  const customGemSet = useMemo(() => new Set(customGemIds), [customGemIds]);

  // Defensive RBAC guard — menolak akses jika bukan Admin
  if (!can('access_admin_panel')) {
    return (
      <View style={styles.container}>
        <View style={styles.lockedCard}>
          <View style={styles.lockedIconCircle}>
            <Ionicons name="lock-closed" size={26} color={Colors.danger} />
          </View>
          <Text style={styles.lockedTitle}>Akses Dibatasi (RBAC)</Text>
          <Text style={styles.lockedDesc}>
            Panel Kurasi Admin hanya tersedia untuk akun dengan peran Admin & Kurator.
            Peran Anda saat ini: {roleMeta.label}.
          </Text>
        </View>
      </View>
    );
  }

  const handleConfirmDelete = (gem: HiddenGem) => {
    const isCustom = customGemSet.has(gem.id);
    Alert.alert(
      'Hapus Destinasi Hidden Gem?',
      `"${gem.name}" akan dihapus dari peta & katalog${
        isCustom
          ? ' serta penyimpanan kontribusi lokal.'
          : '. Anda masih bisa memulihkan spot katalog bawaan kapan saja.'
      }`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            setBusyGemId(gem.id);
            try {
              await deleteHiddenGem(gem.id);
              triggerHaptic('warning');
            } finally {
              setBusyGemId(null);
            }
          },
        },
      ]
    );
  };

  const handleRestore = async () => {
    setRestoring(true);
    try {
      await restoreDeletedGems();
      triggerHaptic('success');
      Alert.alert(
        'Katalog Dipulihkan',
        'Semua Hidden Gems katalog bawaan yang sebelumnya disembunyikan telah dipulihkan.'
      );
    } finally {
      setRestoring(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* RBAC Privilege Banner */}
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View style={styles.heroIconWrap}>
            <Ionicons name="shield-checkmark" size={22} color={Colors.onPrimary} />
          </View>
          <View style={styles.heroTitleCol}>
            <View style={styles.heroBadgeRow}>
              <Text style={styles.heroTitle}>Panel Kurasi Admin</Text>
              <View style={styles.rbacChip}>
                <Text style={styles.rbacChipText}>RBAC: {roleMeta.shortLabel}</Text>
              </View>
            </View>
            <Text style={styles.heroSubtitle}>{roleMeta.description}</Text>
          </View>
        </View>

        <View style={styles.permissionPills}>
          <View style={styles.permPill}>
            <Ionicons name="checkmark-circle" size={13} color={Colors.secondary} />
            <Text style={styles.permPillText}>Moderasi Hidden Gems</Text>
          </View>
          <View style={styles.permPill}>
            <Ionicons name="checkmark-circle" size={13} color={Colors.secondary} />
            <Text style={styles.permPillText}>Broadcast Notifikasi</Text>
          </View>
          <View style={styles.permPill}>
            <Ionicons name="checkmark-circle" size={13} color={Colors.secondary} />
            <Text style={styles.permPillText}>Inspeksi Storage & Cloud</Text>
          </View>
        </View>
      </View>

      {/* Platform Metrics */}
      <View style={styles.metricsGrid}>
        <View style={styles.metricCard}>
          <Text style={styles.metricVal}>{gems.length}</Text>
          <Text style={styles.metricLabel}>Hidden Gems</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricVal}>{customGemIds.length}</Text>
          <Text style={styles.metricLabel}>Kontribusi Baru</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricVal}>{experiences.length}</Text>
          <Text style={styles.metricLabel}>Wisata Budaya</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricVal}>{products.length + bookings.length}</Text>
          <Text style={styles.metricLabel}>Kriya & Booking</Text>
        </View>
      </View>

      {/* Admin Quick Actions */}
      <View style={styles.actionsCard}>
        <Text style={styles.sectionTitle}>Aksi Cepat Admin</Text>
        <View style={styles.actionButtonsRow}>
          <TouchableOpacity
            style={styles.primaryActionBtn}
            onPress={() => router.push('/notifications' as any)}
            activeOpacity={0.82}>
            <Ionicons name="megaphone-outline" size={16} color={Colors.onPrimary} />
            <Text style={styles.primaryActionText}>Broadcast Push</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryActionBtn}
            onPress={() => void refreshApiData()}
            disabled={isSyncing}
            activeOpacity={0.82}>
            {isSyncing ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Feather name="refresh-cw" size={15} color={Colors.primary} />
            )}
            <Text style={styles.secondaryActionText}>Sinkron Katalog</Text>
          </TouchableOpacity>
        </View>

        {deletedGemIds.length > 0 && (
          <TouchableOpacity
            style={styles.restoreBtn}
            onPress={handleRestore}
            disabled={restoring}
            activeOpacity={0.82}>
            {restoring ? (
              <ActivityIndicator size="small" color={Colors.ocean} />
            ) : (
              <MaterialCommunityIcons name="backup-restore" size={17} color={Colors.ocean} />
            )}
            <Text style={styles.restoreBtnText}>
              Pulihkan {deletedGemIds.length} Spot Katalog Terhapus
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Hidden Gems Moderation List */}
      <View style={styles.listSection}>
        <View style={styles.listHeaderRow}>
          <Text style={styles.sectionTitle}>Moderasi Hidden Gems ({gems.length})</Text>
          <Text style={styles.listHint}>Hanya Admin dapat menghapus spot</Text>
        </View>

        {gems.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="map-outline" size={32} color={Colors.textMuted} />
            <Text style={styles.emptyText}>Tidak ada destinasi Hidden Gem aktif.</Text>
          </View>
        ) : (
          gems.map((gem) => {
            const isCustom = customGemSet.has(gem.id);
            const isBusy = busyGemId === gem.id;
            return (
              <View key={gem.id} style={styles.gemRow}>
                <TouchableOpacity
                  style={styles.gemMainTap}
                  onPress={() => router.push(`/gem/${gem.id}` as any)}
                  activeOpacity={0.8}>
                  <Image
                    source={getRemoteImageSource(gem.image)}
                    style={styles.gemThumb}
                  />
                  <View style={styles.gemMeta}>
                    <View style={styles.gemNameRow}>
                      <Text style={styles.gemName} numberOfLines={1}>
                        {gem.name}
                      </Text>
                      {isCustom && (
                        <View style={styles.customTag}>
                          <Text style={styles.customTagText}>Komunitas</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.gemLoc} numberOfLines={1}>
                      {gem.city}, {gem.province} · {gem.category}
                    </Text>
                    <Text style={styles.gemContrib} numberOfLines={1}>
                      Oleh {gem.contributor.name} · ★ {gem.rating.toFixed(1)}
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleConfirmDelete(gem)}
                  disabled={isBusy}
                  activeOpacity={0.78}
                  accessibilityLabel={`Hapus ${gem.name}`}>
                  {isBusy ? (
                    <ActivityIndicator size="small" color={Colors.danger} />
                  ) : (
                    <Ionicons name="trash-outline" size={17} color={Colors.danger} />
                  )}
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

const createStyles = (Colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: Spacing.ml,
      gap: 14,
    },
    lockedCard: {
      backgroundColor: Colors.surface,
      borderRadius: BorderRadius.xl,
      padding: Spacing.lg,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: Colors.dangerBorder,
    },
    lockedIconCircle: {
      width: 54,
      height: 54,
      borderRadius: 27,
      backgroundColor: Colors.dangerLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Spacing.ms,
    },
    lockedTitle: {
      fontSize: Typography.sizes.md,
      fontWeight: Typography.weights.bold,
      color: Colors.text,
      marginBottom: 6,
    },
    lockedDesc: {
      fontSize: Typography.sizes.sm,
      color: Colors.textSecondary,
      textAlign: 'center',
      lineHeight: 20,
    },
    heroCard: {
      backgroundColor: Colors.surface,
      borderRadius: BorderRadius.xl,
      padding: Spacing.md,
      borderWidth: 1,
      borderColor: Colors.primaryBorder,
      gap: 12,
    },
    heroHeader: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
    },
    heroIconWrap: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: Colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    heroTitleCol: {
      flex: 1,
    },
    heroBadgeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8,
    },
    heroTitle: {
      fontSize: Typography.sizes.md,
      fontWeight: Typography.weights.extraBold,
      color: Colors.text,
    },
    rbacChip: {
      backgroundColor: Colors.primaryLight,
      borderWidth: 1,
      borderColor: Colors.primaryBorder,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: BorderRadius.full,
    },
    rbacChipText: {
      fontSize: Typography.sizes.badge,
      fontWeight: Typography.weights.extraBold,
      color: Colors.primary,
    },
    heroSubtitle: {
      fontSize: Typography.sizes.xs,
      color: Colors.textSecondary,
      marginTop: 4,
      lineHeight: 17,
    },
    permissionPills: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    permPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: Colors.secondaryLight,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: BorderRadius.sm,
    },
    permPillText: {
      fontSize: Typography.sizes.xxs,
      fontWeight: Typography.weights.semiBold,
      color: Colors.secondary,
    },
    metricsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    metricCard: {
      width: '48%',
      flexGrow: 1,
      backgroundColor: Colors.surface,
      borderRadius: BorderRadius.lg,
      padding: Spacing.ms,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    metricVal: {
      fontSize: Typography.sizes.lg,
      fontWeight: Typography.weights.extraBold,
      color: Colors.text,
    },
    metricLabel: {
      fontSize: Typography.sizes.xs,
      color: Colors.textSecondary,
      marginTop: 2,
    },
    actionsCard: {
      backgroundColor: Colors.surface,
      borderRadius: BorderRadius.xl,
      padding: Spacing.md,
      borderWidth: 1,
      borderColor: Colors.border,
      gap: 10,
    },
    sectionTitle: {
      fontSize: Typography.sizes.base,
      fontWeight: Typography.weights.bold,
      color: Colors.text,
    },
    actionButtonsRow: {
      flexDirection: 'row',
      gap: 10,
    },
    primaryActionBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: Colors.primary,
      paddingVertical: 11,
      borderRadius: BorderRadius.md,
    },
    primaryActionText: {
      fontSize: Typography.sizes.xs,
      fontWeight: Typography.weights.bold,
      color: Colors.onPrimary,
    },
    secondaryActionBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: Colors.primaryLight,
      borderWidth: 1,
      borderColor: Colors.primaryBorder,
      paddingVertical: 11,
      borderRadius: BorderRadius.md,
    },
    secondaryActionText: {
      fontSize: Typography.sizes.xs,
      fontWeight: Typography.weights.bold,
      color: Colors.primary,
    },
    restoreBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: Colors.oceanLight,
      borderWidth: 1,
      borderColor: Colors.oceanBorder,
      paddingVertical: 10,
      borderRadius: BorderRadius.md,
    },
    restoreBtnText: {
      fontSize: Typography.sizes.xs,
      fontWeight: Typography.weights.bold,
      color: Colors.ocean,
    },
    listSection: {
      gap: 10,
    },
    listHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
    },
    listHint: {
      fontSize: Typography.sizes.xxs,
      color: Colors.textMuted,
    },
    emptyBox: {
      backgroundColor: Colors.surface,
      borderRadius: BorderRadius.lg,
      padding: Spacing.lg,
      alignItems: 'center',
      gap: 8,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    emptyText: {
      fontSize: Typography.sizes.sm,
      color: Colors.textSecondary,
    },
    gemRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.surface,
      borderRadius: BorderRadius.lg,
      padding: 10,
      gap: 10,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    gemMainTap: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minWidth: 0,
    },
    gemThumb: {
      width: 54,
      height: 54,
      borderRadius: BorderRadius.md,
      backgroundColor: Colors.surfaceSubtle,
    },
    gemMeta: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    gemNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    gemName: {
      fontSize: Typography.sizes.sm,
      fontWeight: Typography.weights.bold,
      color: Colors.text,
      flexShrink: 1,
    },
    customTag: {
      backgroundColor: Colors.accentLight,
      borderWidth: 1,
      borderColor: Colors.accentBorder,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: 6,
    },
    customTagText: {
      fontSize: 9,
      fontWeight: Typography.weights.bold,
      color: Colors.accentText,
    },
    gemLoc: {
      fontSize: Typography.sizes.xs,
      color: Colors.textSecondary,
    },
    gemContrib: {
      fontSize: Typography.sizes.xxs,
      color: Colors.textMuted,
    },
    deleteBtn: {
      width: 38,
      height: 38,
      borderRadius: BorderRadius.md,
      backgroundColor: Colors.dangerLight,
      borderWidth: 1,
      borderColor: Colors.dangerBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
