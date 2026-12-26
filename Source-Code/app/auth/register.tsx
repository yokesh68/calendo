import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Input } from '../../components';
import { AuthFormShell } from '../../features/auth/AuthFormShell';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { validateDisplayName, validateEmail, validatePassword } from '../../utils/validators';

export default function RegisterScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { register, continueAsGuest } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nameErr, setNameErr] = useState<string | undefined>();
  const [emailErr, setEmailErr] = useState<string | undefined>();
  const [passErr, setPassErr] = useState<string | undefined>();
  const [serverErr, setServerErr] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    const nErr = validateDisplayName(displayName);
    const eErr = validateEmail(email);
    const pErr = validatePassword(password);
    setNameErr(nErr ?? undefined);
    setEmailErr(eErr ?? undefined);
    setPassErr(pErr ?? undefined);
    setServerErr(null);
    setInfoMsg(null);
    if (nErr || eErr || pErr) return;

    setLoading(true);
    try {
      const res = await register({ displayName, email, password });
      if (!res.ok) {
        setServerErr(res.error ?? 'Registration failed.');
        return;
      }
      if (res.requiresEmailConfirmation) {
        setInfoMsg(res.message ?? 'Check your email to confirm your account.');
        return;
      }
      router.replace('/(tabs)/profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AuthFormShell
        title="Create Account"
        subtitle="Optional registration to back up your plans and preferences across devices."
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
          <Button
            title="Already have an account? Sign In"
            variant="outline"
            fullWidth
            onPress={() => router.replace('/auth/login')}
          />
        }
      >
        <Input
          label="Full Name"
          value={displayName}
          onChangeText={setDisplayName}
          errorText={nameErr}
          placeholder="Your name"
        />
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
          placeholder="Minimum 6 characters"
        />
        <Button
          title="Create Optional Account"
          variant="primary"
          size="lg"
          fullWidth
          loading={loading}
          onPress={() => void handleRegister()}
        />
      </AuthFormShell>
    </SafeAreaView>
  );
}
