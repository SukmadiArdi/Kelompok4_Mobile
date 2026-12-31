import { showCoursework } from '@/src/constants/coursework';
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  BorderRadius,
  Spacing,
  TouchTarget,
  Typography,
} from '@/src/constants/Theme';
import { useAppTheme, ThemePalette } from '@/src/hooks/useAppTheme';
import { BrandLogo } from '@/src/components/common/BrandLogo';
import { TactilePressable } from '@/src/components/common/TactilePressable';
import { useAuth } from '@/src/context/AuthContext';
import { getSupabaseStatus } from '@/src/services/supabaseClient';
import { triggerHaptic } from '@/src/utils/haptics';

export default function LoginScreen() {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const { login, loginDemo, loginDemoAdmin, isLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const supabaseStatus = getSupabaseStatus();

  const handleLogin = async () => {
    setErrorMessage('');
    if (!email.trim() || !password.trim()) {
      setErrorMessage('Harap isi alamat email dan kata sandi.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await login(email, password);
      if (res.success) {
        triggerHaptic('success');
        router.replace('/(tabs)');
      } else {
        triggerHaptic('warning');
        setErrorMessage(res.message || 'Gagal masuk. Periksa data Anda.');
      }
    } catch {
      triggerHaptic('warning');
      setErrorMessage('Terjadi kesalahan saat masuk. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setErrorMessage('');
    setSubmitting(true);
    try {
      await loginDemo();
      triggerHaptic('success');
      router.replace('/(tabs)');
    } catch {
      triggerHaptic('warning');
      setErrorMessage('Gagal menggunakan akun demo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoAdminLogin = async () => {
    setErrorMessage('');
    setSubmitting(true);
    try {
      await loginDemoAdmin();
      triggerHaptic('success');
      router.replace('/(tabs)');
    } catch {
      triggerHaptic('warning');
      setErrorMessage('Gagal menggunakan akun demo Admin.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}>
        {/* Header bar */}
        {showCoursework && (
          <View style={styles.topBar}>
            <View style={styles.guardBadge}>
              <Ionicons name="lock-closed" size={14} color={Colors.primary} />
              <Text style={styles.guardBadgeText}>Protected Access</Text>
            </View>
            <View style={styles.providerBadge}>
              <Ionicons
                name={supabaseStatus.isLive ? 'cloud-done' : 'shield-checkmark'}
                size={14}
                color={supabaseStatus.isLive ? Colors.ocean : Colors.secondary}
              />
              <Text style={styles.providerBadgeText}>
                {supabaseStatus.isLive ? 'Supabase Auth' : 'Mode Demo & Lokal'}
              </Text>
            </View>
          </View>
        )}

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          {/* Logo & Headline */}
          <View style={styles.brandHero}>
            <BrandLogo size={76} borderRadius={22} style={styles.logoCircle} />
            <Text style={styles.appTitle}>LokalTrip</Text>
            <Text style={styles.tagline}>Jelajahi Cerita, Rasa, dan Jiwa Nusantara</Text>
          </View>

          {/* Form Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Masuk ke Akun</Text>
            <Text style={styles.cardSubtitle}>
              Akses reservasi tur adat, workshop seni, dan koleksi kriya lokal Anda.
            </Text>

            {/* Error Banner */}
            {errorMessage ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color={Colors.danger} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            {/* Email Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <View style={styles.inputContainer}>
                <Feather name="mail" size={18} color={Colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="nama@email.com"
                  placeholderTextColor={Colors.textMuted}
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    if (errorMessage) setErrorMessage('');
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!(submitting || isLoading)}
                />
              </View>
            </View>

            {/* Password Input */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Kata Sandi</Text>
                <TouchableOpacity
                  onPress={() => router.push('/auth/forgot-password' as any)}
                  activeOpacity={0.7}>
                  <Text style={styles.forgotLink}>Lupa Sandi?</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.inputContainer}>
                <Feather name="lock" size={18} color={Colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Masukkan kata sandi"
                  placeholderTextColor={Colors.textMuted}
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    if (errorMessage) setErrorMessage('');
                  }}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!(submitting || isLoading)}
                />
                <TouchableOpacity
                  onPress={() => {
                    triggerHaptic('selection');
                    setShowPassword(!showPassword);
                  }}
                  hitSlop={TouchTarget.hitSlopSmall}
                  style={styles.eyeBtn}>
                  <Feather
                    name={showPassword ? 'eye-off' : 'eye'}
                    size={18}
                    color={Colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Primary Submit Button */}
            <TactilePressable
              style={[styles.primaryBtn, (submitting || isLoading) && styles.btnDisabled]}
              onPress={handleLogin}
              haptic="medium"
              scaleTo={0.97}
              disabled={submitting || isLoading}>
              {submitting ? (
                <ActivityIndicator color={Colors.onPrimary} size="small" />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>Masuk Sekarang</Text>
                  <Ionicons name="arrow-forward" size={18} color={Colors.onPrimary} />
                </>
              )}
            </TactilePressable>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>ATAU</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Quick Demo Login Buttons (RBAC: Traveler vs Admin) */}
            <View style={styles.demoRow}>
              <TactilePressable
                style={[styles.demoBtn, styles.demoBtnHalf]}
                onPress={handleDemoLogin}
                haptic="medium"
                scaleTo={0.97}
                disabled={submitting || isLoading}>
                <MaterialCommunityIcons name="lightning-bolt" size={18} color={Colors.accent} />
                <Text style={styles.demoBtnText}>Demo Traveler</Text>
              </TactilePressable>

              <TactilePressable
                style={[styles.demoAdminBtn, styles.demoBtnHalf]}
                onPress={handleDemoAdminLogin}
                haptic="medium"
                scaleTo={0.97}
                disabled={submitting || isLoading}>
                <Ionicons name="shield-checkmark" size={17} color={Colors.primary} />
                <Text style={styles.demoAdminBtnText}>Demo Admin</Text>
              </TactilePressable>
            </View>
            <Text style={styles.demoHint}>
              Traveler: arya.wibowo@lokaltrip.id / password123{'\n'}
              Admin Kurator: admin@lokaltrip.id / Demo1234!
            </Text>
          </View>

          {/* Footer Register Link */}
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Belum memiliki akun?</Text>
            <TouchableOpacity
              onPress={() => router.push('/auth/register' as any)}
              activeOpacity={0.7}>
              <Text style={styles.registerLink}>Daftar Sekarang</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (Colors: ThemePalette) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  guardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  guardBadgeText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semiBold,
    color: Colors.primary,
  },
  providerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.secondaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  providerBadgeText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semiBold,
    color: Colors.secondary,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  brandHero: {
    alignItems: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  logoCircle: {
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.text,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
  appTitle: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    shadowColor: Colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  cardTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
    lineHeight: 20,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.dangerLight,
    padding: Spacing.ms,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  errorText: {
    flex: 1,
    fontSize: Typography.sizes.xs,
    color: Colors.danger,
    fontWeight: Typography.weights.medium,
  },
  inputGroup: {
    marginBottom: Spacing.md,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.medium,
    color: Colors.text,
    marginBottom: 6,
  },
  forgotLink: {
    fontSize: Typography.sizes.xs,
    color: Colors.primary,
    fontWeight: Typography.weights.semiBold,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    height: 48,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: Typography.sizes.base,
    color: Colors.text,
    height: '100%',
  },
  eyeBtn: {
    padding: 6,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    height: TouchTarget.primaryCta,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.xs,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  btnDisabled: {
    opacity: 0.65,
  },
  primaryBtnText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.onPrimary,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.borderLight,
  },
  dividerText: {
    paddingHorizontal: Spacing.ms,
    fontSize: Typography.sizes.xs,
    color: Colors.textMuted,
    fontWeight: Typography.weights.semiBold,
  },
  demoRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  demoBtnHalf: {
    flex: 1,
    paddingHorizontal: Spacing.sm,
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.accentLight,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    height: TouchTarget.comfortable,
    borderRadius: BorderRadius.md,
  },
  demoBtnText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.accentText,
  },
  demoAdminBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    height: TouchTarget.comfortable,
    borderRadius: BorderRadius.md,
  },
  demoAdminBtnText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  demoHint: {
    fontSize: Typography.sizes.xs,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.sm,
    lineHeight: 18,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.lg,
  },
  footerText: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
  },
  registerLink: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  guestBtn: {
    alignItems: 'center',
    marginTop: Spacing.md,
    paddingVertical: 8,
  },
  guestBtnText: {
    fontSize: Typography.sizes.xs,
    color: Colors.textMuted,
    textDecorationLine: 'underline',
  },
});
