import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Input } from '../../components';
import { AuthFormShell } from '../../features/auth/AuthFormShell';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { validateEmail } from '../../utils/validators';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { forgotPassword, continueAsGuest } = useAuth();

  const [email, setEmail] = useState('');
  const [emailErr, setEmailErr] = useState<string | undefined>();
  const [serverErr, setServerErr] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    const eErr = validateEmail(email);
    setEmailErr(eErr ?? undefined);
    setServerErr(null);
    setInfoMsg(null);
    if (eErr) return;

    setLoading(true);
    try {
      const res = await forgotPassword(email);
      if (!res.ok) {
        setServerErr(res.error ?? 'Could not send reset email.');
        return;
      }
      setInfoMsg(res.message ?? 'Password reset link sent if account exists.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AuthFormShell
        title="Reset Password"
        subtitle="Enter your registered email to receive a password reset link."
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
            title="Back to Sign In"
            variant="outline"
            fullWidth
            onPress={() => router.replace('/auth/login')}
          />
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
        <Button
          title="Send Reset Link"
          variant="primary"
          size="lg"
          fullWidth
          loading={loading}
          onPress={() => void handleReset()}
        />
      </AuthFormShell>
    </SafeAreaView>
  );
}
