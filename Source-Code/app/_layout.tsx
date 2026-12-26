import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '../contexts/AuthContext';
import { DatabaseProvider } from '../contexts/DatabaseContext';
import { OnboardingProvider } from '../contexts/OnboardingContext';
import { ThemeProvider } from '../contexts/ThemeContext';
import { useAuth } from '../hooks/useAuth';
import { useOnboarding } from '../hooks/useOnboarding';
import { useTheme } from '../hooks/useTheme';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootNavigator() {
  const { isDark } = useTheme();
  const { isHydrated: onboardingReady } = useOnboarding();
  const { isHydrated: authReady } = useAuth();

  useEffect(() => {
    if (onboardingReady && authReady) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [onboardingReady, authReady]);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <DatabaseProvider>
          <OnboardingProvider>
            <AuthProvider>
              <RootNavigator />
            </AuthProvider>
          </OnboardingProvider>
        </DatabaseProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
