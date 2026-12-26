import React from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProfileScreenContent } from '../../features/profile/ProfileScreenContent';
import { useTheme } from '../../hooks/useTheme';

export default function ProfileTabScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ProfileScreenContent
        onOpenLogin={() => router.push('/auth/login')}
        onOpenRegister={() => router.push('/auth/register')}
        onOpenAdmin={() => router.push('/admin/holidays')}
        onReplayOnboarding={async () => {
          router.replace('/welcome');
        }}
      />
    </SafeAreaView>
  );
}
