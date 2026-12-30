import React, { useMemo } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import {
  BorderRadius,
  Spacing,
  TouchTarget,
  Typography,
} from '../../constants/Theme';
import { useAppTheme, ThemePalette } from '../../hooks/useAppTheme';
import { TactilePressable } from '../common/TactilePressable';

export type PaymentDialogTone = 'success' | 'warning' | 'danger' | 'info';

export interface PaymentStatusDialogRow {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface PaymentStatusDialogProps {
  visible: boolean;
  tone: PaymentDialogTone;
  title: string;
  message: string;
  rows?: PaymentStatusDialogRow[];
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  destructiveActionLabel?: string;
  onDestructiveAction?: () => void;
  /** Render as absolute overlay instead of a nested <Modal> (safe inside an already-open Modal on iOS) */
  inline?: boolean;
  onClose: () => void;
}

export const PaymentStatusDialog: React.FC<PaymentStatusDialogProps> = ({
  visible,
  tone,
  title,
  message,
  rows = [],
  primaryActionLabel = 'Mengerti',
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
  destructiveActionLabel,
  onDestructiveAction,
  inline = false,
  onClose,
}) => {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);

  const toneConfig = useMemo(() => {
    switch (tone) {
      case 'success':
        return {
          bg: Colors.successLight,
          border: Colors.successBorder,
          color: Colors.success,
          icon: 'checkmark-circle' as const,
        };
      case 'danger':
        return {
          bg: Colors.dangerLight,
          border: Colors.dangerBorder,
          color: Colors.danger,
          icon: 'alert-circle' as const,
        };
      case 'warning':
        return {
          bg: Colors.warningLight,
          border: Colors.warningBorder,
          color: Colors.warning,
          icon: 'time' as const,
        };
      default:
        return {
          bg: Colors.oceanLight,
          border: Colors.oceanBorder,
          color: Colors.ocean,
          icon: 'information-circle' as const,
        };
    }
  }, [tone, Colors]);

  if (!visible) return null;

  const dialogBody = (
    <Pressable style={[styles.backdrop, inline && styles.inlineOverlay]} onPress={onClose}>
      <Pressable style={styles.card} onPress={() => {}}>
        {/* Top close button */}
        <TactilePressable
          onPress={onClose}
          haptic="light"
          scaleTo={0.92}
          hitSlop={TouchTarget.hitSlopSmall}
          accessibilityRole="button"
          accessibilityLabel="Tutup"
          style={styles.closeIconBtn}>
          <Feather name="x" size={18} color={Colors.textSecondary} />
        </TactilePressable>

        {/* Status Icon Badge */}
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: toneConfig.bg,
              borderColor: toneConfig.border,
            },
          ]}>
          <Ionicons name={toneConfig.icon} size={36} color={toneConfig.color} />
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>

        {/* Structured Order Info Rows */}
        {rows.length > 0 && (
          <View style={styles.infoBox}>
            {rows.map((row, idx) => (
              <View
                key={`${row.label}-${idx}`}
                style={[
                  styles.infoRow,
                  idx > 0 && styles.infoRowDivider,
                ]}>
                <Text style={styles.infoLabel}>{row.label}</Text>
                <Text
                  style={[
                    styles.infoValue,
                    row.highlight && { color: Colors.primary, fontWeight: Typography.weights.extraBold },
                  ]}
                  numberOfLines={1}>
                  {row.value}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionsCol}>
          <TactilePressable
            onPress={onPrimaryAction ?? onClose}
            haptic={tone === 'success' ? 'success' : 'medium'}
            scaleTo={0.97}
            style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>{primaryActionLabel}</Text>
          </TactilePressable>

          {secondaryActionLabel && onSecondaryAction && (
            <TactilePressable
              onPress={onSecondaryAction}
              haptic="selection"
              scaleTo={0.97}
              style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>{secondaryActionLabel}</Text>
            </TactilePressable>
          )}

          {destructiveActionLabel && onDestructiveAction && (
            <TactilePressable
              onPress={onDestructiveAction}
              haptic="light"
              scaleTo={0.97}
              style={styles.destructiveBtn}>
              <Text style={styles.destructiveBtnText}>{destructiveActionLabel}</Text>
            </TactilePressable>
          )}
        </View>
      </Pressable>
    </Pressable>
  );

  if (inline) {
    return dialogBody;
  }

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}>
      {dialogBody}
    </Modal>
  );
};

const createStyles = (Colors: ThemePalette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.62)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: Spacing.lg,
    },
    inlineOverlay: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      zIndex: 50,
    },
    card: {
      width: '100%',
      maxWidth: 380,
      backgroundColor: Colors.surface,
      borderRadius: BorderRadius.xxl,
      padding: Spacing.lg,
      borderWidth: 1,
      borderColor: Colors.border,
      alignItems: 'center',
      shadowColor: Colors.shadowColor,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.25,
      shadowRadius: 20,
      elevation: 10,
      position: 'relative',
    },
    closeIconBtn: {
      position: 'absolute',
      top: Spacing.md,
      right: Spacing.md,
      zIndex: 10,
      width: 36,
      height: 36,
      borderRadius: BorderRadius.full,
      backgroundColor: Colors.surfaceSubtle,
      borderWidth: 1,
      borderColor: Colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconCircle: {
      width: 68,
      height: 68,
      borderRadius: BorderRadius.full,
      borderWidth: 1.5,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: Spacing.sm,
      marginBottom: Spacing.md,
    },
    title: {
      fontSize: Typography.sizes.lg,
      lineHeight: Typography.lineHeights.lg,
      fontWeight: Typography.weights.extraBold,
      color: Colors.text,
      textAlign: 'center',
      marginBottom: Spacing.xs,
    },
    message: {
      fontSize: Typography.sizes.sm,
      lineHeight: Typography.lineHeights.base,
      color: Colors.textSecondary,
      textAlign: 'center',
      marginBottom: Spacing.md,
    },
    infoBox: {
      width: '100%',
      backgroundColor: Colors.surfaceSubtle,
      borderRadius: BorderRadius.md,
      borderWidth: 1,
      borderColor: Colors.borderLight,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      marginBottom: Spacing.md,
    },
    infoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
      paddingVertical: Spacing.xs,
    },
    infoRowDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: Colors.border,
    },
    infoLabel: {
      fontSize: Typography.sizes.xs,
      color: Colors.textSecondary,
    },
    infoValue: {
      fontSize: Typography.sizes.xs,
      fontWeight: Typography.weights.bold,
      color: Colors.text,
      flexShrink: 1,
      textAlign: 'right',
    },
    actionsCol: {
      width: '100%',
      gap: Spacing.sm,
    },
    primaryBtn: {
      width: '100%',
      minHeight: TouchTarget.comfortable,
      backgroundColor: Colors.primary,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: Spacing.md,
    },
    primaryBtnText: {
      color: Colors.onPrimary,
      fontSize: Typography.sizes.base,
      fontWeight: Typography.weights.bold,
    },
    secondaryBtn: {
      width: '100%',
      minHeight: TouchTarget.min,
      backgroundColor: Colors.primaryLight,
      borderWidth: 1,
      borderColor: Colors.primaryBorder,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: Spacing.md,
    },
    secondaryBtnText: {
      color: Colors.primary,
      fontSize: Typography.sizes.sm,
      fontWeight: Typography.weights.bold,
    },
    destructiveBtn: {
      width: '100%',
      minHeight: TouchTarget.min,
      backgroundColor: Colors.dangerLight,
      borderWidth: 1,
      borderColor: Colors.dangerBorder,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: Spacing.md,
    },
    destructiveBtnText: {
      color: Colors.dangerText,
      fontSize: Typography.sizes.sm,
      fontWeight: Typography.weights.bold,
    },
  });

export default PaymentStatusDialog;
