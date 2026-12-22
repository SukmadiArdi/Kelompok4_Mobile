import { showCoursework } from '@/src/constants/coursework';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRootNavigationState, useRouter, useSegments, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { AppProvider, useApp } from '@/src/context/AppContext';
import { AuthProvider, useAuth } from '@/src/context/AuthContext';
import { getThemeColors, isDarkTheme } from '@/src/constants/Theme';
import { useNotificationResponse } from '@/hooks/useNotificationResponse';
import { BrandLogo } from '@/src/components/common/BrandLogo';
import { configureForegroundNotificationHandler } from '@/src/services/pushNotificationService';

/**
 * Custom Error Boundary agar jika terjadi runtime error JS di production APK,
 * aplikasi tidak langsung force close melainkan menampilkan layar pemulihan aman.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    try {
      SplashScreen.hideAsync().catch(() => {});
    } catch {
      // Abaikan jika splash screen sudah disembunyikan
    }
  }, []);

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#FDFBF7',
        padding: 24,
        gap: 12,
      }}>
      <Text style={{ fontSize: 20, fontWeight: '800', color: '#1E293B', textAlign: 'center' }}>
        Terjadi Kendala Sementara
      </Text>
      <Text style={{ fontSize: 13, color: '#64748B', textAlign: 'center', lineHeight: 20 }}>
        {error?.message || 'Aplikasi mengalami gangguan tak terduga. Silakan muat ulang.'}
      </Text>
      <Pressable
        onPress={retry}
        style={{
          marginTop: 8,
          backgroundColor: '#D95338',
          paddingHorizontal: 20,
          paddingVertical: 12,
          borderRadius: 12,
        }}>
        <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14 }}>
          Muat Ulang Aplikasi
        </Text>
      </Pressable>
    </View>
  );
}

export const unstable_settings = {
  anchor: '(tabs)',
};

try {
  SplashScreen.preventAutoHideAsync().catch(() => {});
} catch {
  // Aman diabaikan jika native splash screen tidak tersedia
}

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (fontError) {
      console.warn('[RootLayout] Gagal memuat font SpaceMono, menggunakan font sistem:', fontError);
    }
  }, [fontError]);

  const fontsReady = loaded || Boolean(fontError);

  return (
    <AuthProvider>
      <AppProvider>
        <RootLayoutNav fontsLoaded={fontsReady} />
      </AppProvider>
    </AuthProvider>
  );
}

function RootLayoutNav({ fontsLoaded }: { fontsLoaded: boolean }) {
  const systemColorScheme = useColorScheme();
  const { userPreferences } = useApp();
  const { isAuthenticated, isInitializing } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();

  const darkMode = isDarkTheme(userPreferences.theme, systemColorScheme);
  const themeColors = getThemeColors(userPreferences.theme, systemColorScheme);

  // [WEEK 11 - TASK 03: GLOBAL NOTIFICATION TAP & DEEP LINK LISTENER]
  useNotificationResponse();

  useEffect(() => {
    try {
      configureForegroundNotificationHandler();
    } catch (err) {
      console.warn('[RootLayout] Gagal inisialisasi notification handler:', err);
    }
  }, []);

  // Sembunyikan native splash screen setelah font & sesi auth siap dimuat
  useEffect(() => {
    if (fontsLoaded && !isInitializing) {
      try {
        SplashScreen.hideAsync().catch(() => {});
      } catch {
        // Abaikan jika sudah tertutup
      }
    }
  }, [fontsLoaded, isInitializing]);

  // [WEEK 5 / MODUL 4: ROUTE PROTECTION NAVIGATION GUARD]
  useEffect(() => {
    if (!fontsLoaded || isInitializing || !rootNavigationState?.key) {
      return;
    }

    const firstSegment = (segments[0] as string) || '';
    const inAuthGroup =
      firstSegment === 'auth' ||
      firstSegment === 'login' ||
      firstSegment === 'modal';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/auth/login');
    } else if (isAuthenticated && inAuthGroup && firstSegment !== 'modal') {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isInitializing, fontsLoaded, segments, router, rootNavigationState?.key]);

  if (!fontsLoaded) {
    return null;
  }

  if (isInitializing) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: themeColors.background,
          gap: 14,
        }}>
        <BrandLogo
          size={88}
          borderRadius={24}
          style={{ borderWidth: 1, borderColor: themeColors.border }}
        />
        <Text style={{ color: themeColors.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.5 }}>
          Lokal<Text style={{ color: themeColors.primary }}>Trip</Text>
        </Text>
        <ActivityIndicator size="small" color={themeColors.primary} />
        <Text style={{ color: themeColors.textSecondary, fontSize: 13, fontWeight: '600' }}>
          Memverifikasi sesi aman...
        </Text>
      </View>
    );
  }

  return (
    <ThemeProvider value={darkMode ? DarkTheme : DefaultTheme}>
      <StatusBar style={darkMode ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: themeColors.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="login"
          options={{
            headerShown: false,
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="auth/login"
          options={{
            headerShown: false,
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="auth/register"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="auth/forgot-password"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="experience/[id]"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="gem/[id]"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="product/[id]"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="cart"
          options={{
            headerShown: false,
            animation: 'slide_from_bottom',
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="modal"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: 'Tentang LokalTrip',
          }}
        />
        <Stack.Protected guard={showCoursework}>
          <Stack.Screen
            name="docs/index"
            options={{
              headerShown: true,
              title: 'Dokumentasi Modul 2',
            }}
          />
          <Stack.Screen
            name="docs/[...slug]"
            options={{
              headerShown: true,
              title: 'Detail Materi',
            }}
          />
          <Stack.Screen
            name="notifications"
            options={{
              headerShown: false,
              animation: 'slide_from_right',
            }}
          />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
