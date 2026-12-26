import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { AuthProvider } from '../../contexts/AuthContext';
import { OnboardingProvider } from '../../contexts/OnboardingContext';
import { ThemeProvider } from '../../contexts/ThemeContext';
import { AuthFormShell } from '../../features/auth/AuthFormShell';
import { ProfileScreenContent } from '../../features/profile/ProfileScreenContent';
import { createDefaultGuestProfile } from '../../services/storage/profileStorage';
import type { AuthSessionState, UserProfile } from '../../types/auth';

jest.setTimeout(15000);

const mockStore = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => mockStore.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      mockStore.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      mockStore.delete(key);
    }),
    clear: jest.fn(async () => {
      mockStore.clear();
    }),
  },
}));

jest.mock('expo-secure-store', () => ({
  isAvailableAsync: jest.fn(async () => false),
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

async function renderWithProviders(
  ui: React.ReactElement,
  session?: AuthSessionState,
  profile?: UserProfile,
) {
  return render(
    <ThemeProvider initialMode="light">
      <OnboardingProvider initialCompleted>
        <AuthProvider initialSession={session} initialProfile={profile}>
          {ui}
        </AuthProvider>
      </OnboardingProvider>
    </ThemeProvider>,
  );
}

describe('Profile, Guest Mode & Optional Auth UI', () => {
  beforeEach(() => {
    mockStore.clear();
  });

  test('renders Profile in Guest Mode with optional sign-in and editable local preferences', async () => {
    const onOpenLogin = jest.fn();
    const onOpenRegister = jest.fn();
    const onReplay = jest.fn(async () => undefined);

    const { getByText, findByText, getByDisplayValue } = await renderWithProviders(
      <ProfileScreenContent
        onOpenLogin={onOpenLogin}
        onOpenRegister={onOpenRegister}
        onReplayOnboarding={onReplay}
      />,
    );

    expect(getByText('Guest Mode')).toBeTruthy();
    expect(getByText('Account Synchronization (Optional)')).toBeTruthy();

    await fireEvent.press(getByText('Sign In (Optional)'));
    expect(onOpenLogin).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByText('Create Account'));
    expect(onOpenRegister).toHaveBeenCalledTimes(1);

    await fireEvent.changeText(getByDisplayValue('Guest Planner'), 'Ananya');
    await fireEvent.press(getByText('Save Preferences'));
    expect(await findByText('Profile preferences saved locally.')).toBeTruthy();
  });

  test('supports optional Logout flow returning authenticated user to Guest Mode', async () => {
    const authSession: AuthSessionState = {
      mode: 'authenticated',
      role: 'user',
      userId: 'user-99',
      email: 'ananya@calendo.in',
      expiresAt: null,
      lastSyncedAt: null,
    };
    const authProfile: UserProfile = {
      ...createDefaultGuestProfile(),
      id: 'user-99',
      displayName: 'Ananya',
      email: 'ananya@calendo.in',
      isGuest: false,
      syncEnabled: true,
    };

    const { getByText, findByText, getAllByText } = await renderWithProviders(
      <ProfileScreenContent
        onOpenLogin={jest.fn()}
        onOpenRegister={jest.fn()}
        onReplayOnboarding={jest.fn(async () => undefined)}
      />,
      authSession,
      authProfile,
    );

    expect(getByText('Authenticated')).toBeTruthy();
    await fireEvent.press(getByText('Log Out'));
    expect(await findByText('Log Out of Cloud Sync?')).toBeTruthy();

    const logoutButtons = getAllByText('Log Out');
    await fireEvent.press(logoutButtons[logoutButtons.length - 1]!);
    expect(await findByText('Guest Mode')).toBeTruthy();
  });

  test('AuthFormShell keeps Continue as Guest accessible without login', async () => {
    const onGuest = jest.fn();
    const { getByText } = await renderWithProviders(
      <AuthFormShell
        title="Sign In"
        subtitle="Optional sync"
        onBack={jest.fn()}
        onContinueAsGuest={onGuest}
      >
        <></>
      </AuthFormShell>,
    );

    await fireEvent.press(getByText('Continue as Guest (No Login Required)'));
    expect(onGuest).toHaveBeenCalledTimes(1);
  });
});
