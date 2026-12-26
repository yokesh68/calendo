import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Input } from '../../components';
import { AuthFormShell } from '../../features/auth/AuthFormShell';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { validateEmail, validatePassword } from '../../utils/validators';

export default function LoginScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { signIn, continueAsGuest } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailErr, setEmailErr] = useState<string | undefined>();
  const [passErr, setPassErr] = useState<string | undefined>();
  const [serverErr, setServerErr] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const eErr = validateEmail(email);
    const pErr = validatePassword(password);
    setEmailErr(eErr ?? undefined);
    setPassErr(pErr ?? undefined);
    setServerErr(null);
    setInfoMsg(null);
    if (eErr || pErr) return;

    setLoading(true);
    try {
      const res = await signIn(email, password);
      if (!res.ok) {
        setServerErr(res.error ?? 'Sign in failed.');
        return;
      }
      setInfoMsg(res.message ?? 'Signed in.');
      router.replace('/(tabs)/profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AuthFormShell
        title="Sign In"
        subtitle="Optional sign-in enables multi-device sync for personal events, tasks, and leave plans."
        onBack={() => router.back()}
        onContinueAsGuest={() =>
          void (async () => {
            await continueAsGuest();
            router.replace('/(tabs)');
          })()
        }
        errorBanner={serverErr}
        infoBanner={infoMsg}
        footer={
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
            <Button
              title="Forgot Password?"
              variant="ghost"
              size="sm"
              onPress={() => router.push('/auth/forgot-password')}
            />
            <Button
              title="Create Account"
              variant="outline"
              size="sm"
              onPress={() => router.push('/auth/register')}
            />
          </View>
        }
      >
        <Input
          label="Email"
          value={email}
          onChangeText={setEmail}
          errorText={emailErr}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="you@example.com"
        />
        <Input
          label="Password"
          value={password}
          onChangeText={setPassword}
          errorText={passErr}
          secureTextEntry
          placeholder="At least 6 characters"
        />
        <Button
          title="Sign In"
          variant="primary"
          size="lg"
          fullWidth
          loading={loading}
          onPress={() => void handleSubmit()}
        />
      </AuthFormShell>
    </SafeAreaView>
  );
}
