import { showCoursework } from '@/src/constants/coursework';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { AppProvider, useApp } from '@/src/context/AppContext';
import { AuthProvider, useAuth } from '@/src/context/AuthContext';
import { getThemeColors, isDarkTheme } from '@/src/constants/Theme';
import { useNotificationResponse } from '@/hooks/useNotificationResponse';
import { BrandLogo } from '@/src/components/common/BrandLogo';
import { configureForegroundNotificationHandler } from '@/src/services/pushNotificationService';

export {
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();
// Konfigurasi handler notifikasi foreground di tingkat atas (Modul 6 Bab 2.1)
configureForegroundNotificationHandler();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  return (
    <AuthProvider>
      <AppProvider>
        <RootLayoutNav fontsLoaded={loaded} />
      </AppProvider>
    </AuthProvider>
  );
}

/**
 * Isolated route guard component so `useSegments()` changes on navigation
 * NEVER trigger a full re-render of `RootLayoutNav`, `ThemeProvider`, or `Stack`.
 */
function AuthRouteGuard({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { isAuthenticated, isInitializing } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();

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

  return null;
}

function RootLayoutNav({ fontsLoaded }: { fontsLoaded: boolean }) {
  const systemColorScheme = useColorScheme();
  const { userPreferences } = useApp();
  const { isAuthenticated, isInitializing } = useAuth();
  const rootNavigationState = useRootNavigationState();

  const darkMode = isDarkTheme(userPreferences.theme, systemColorScheme);
  const themeColors = getThemeColors(userPreferences.theme, systemColorScheme);

  const isNavigationReady =
    fontsLoaded && !isInitializing && Boolean(rootNavigationState?.key) && isAuthenticated;

  // [MODUL 6: GLOBAL NOTIFICATION LIFECYCLE & DEEP LINK ROUTING]
  useNotificationResponse({
    enableListeners: true,
    isNavigationReady,
  });

  useEffect(() => {
    configureForegroundNotificationHandler();
  }, []);

  // Sembunyikan native splash screen setelah font & sesi auth siap dimuat
  useEffect(() => {
    if (fontsLoaded && !isInitializing) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, isInitializing]);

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
      <AuthRouteGuard fontsLoaded={fontsLoaded} />
      <Stack
        screenOptions={{
          headerShown: false,
          freezeOnBlur: true,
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
        <Stack.Screen
          name="notifications"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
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
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
