import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { CalendoSplash } from '../../components';
import { ThemeProvider } from '../../contexts/ThemeContext';
import { OnboardingFlow } from '../../features/onboarding/OnboardingFlow';
import { WelcomeScreen } from '../../features/onboarding/WelcomeScreen';

jest.setTimeout(15000);

function renderThemed(ui: React.ReactElement) {
  return render(<ThemeProvider initialMode="light">{ui}</ThemeProvider>);
}

describe('Calendo Splash Screen & Onboarding Flow', () => {
  test('renders CalendoSplash with brand logo, title, and tagline', async () => {
    const { getByText, getByLabelText, getByTestId } = await renderThemed(
      <CalendoSplash statusLabel="Loading local data..." />,
    );
    expect(getByTestId('calendo-splash-screen')).toBeTruthy();
    expect(getByLabelText('CALENDO logo')).toBeTruthy();
    expect(getByText('CALENDO')).toBeTruthy();
    expect(getByText('Plan Your Holidays, Organize Your Days.')).toBeTruthy();
    expect(getByText('Loading local data...')).toBeTruthy();
  });

  test('renders WelcomeScreen and handles Explore Features and Skip', async () => {
    const onContinue = jest.fn();
    const onSkip = jest.fn();
    const { getByText, getByLabelText } = await renderThemed(
      <WelcomeScreen onContinue={onContinue} onSkip={onSkip} />,
    );
    expect(getByText('CALENDO')).toBeTruthy();
    await fireEvent.press(getByText('Explore Features'));
    expect(onContinue).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByLabelText('Skip onboarding'));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  test('navigates all 3 onboarding screens via Next, Previous, Skip, and Get Started', async () => {
    const onComplete = jest.fn();
    const onSkip = jest.fn();
    const onBackToWelcome = jest.fn();

    const { getByText, getByLabelText } = await renderThemed(
      <OnboardingFlow
        onComplete={onComplete}
        onSkip={onSkip}
        onBackToWelcome={onBackToWelcome}
      />,
    );

    // Slide 1
    expect(getByText('Discover Government Holidays')).toBeTruthy();
    expect(getByText('Step 1 of 3')).toBeTruthy();

    // Back from slide 1 returns to Welcome
    await fireEvent.press(getByText('Previous'));
    expect(onBackToWelcome).toHaveBeenCalledTimes(1);

    // Advance to Slide 2
    await fireEvent.press(getByText('Next'));
    expect(getByText('Organize Your Important Days')).toBeTruthy();
    expect(getByText('Step 2 of 3')).toBeTruthy();

    // Previous returns to Slide 1, then Next back to 2, then Next to 3
    await fireEvent.press(getByText('Previous'));
    expect(getByText('Discover Government Holidays')).toBeTruthy();
    await fireEvent.press(getByText('Next'));
    await fireEvent.press(getByText('Next'));

    // Slide 3
    expect(getByText('Plan Ahead with Smart Reminders')).toBeTruthy();
    expect(getByText('Step 3 of 3')).toBeTruthy();

    // Get Started finishes onboarding
    await fireEvent.press(getByText('Get Started'));
    expect(onComplete).toHaveBeenCalledTimes(1);

    // Verify Skip on Slide 1
    const secondRender = await renderThemed(
      <OnboardingFlow onComplete={onComplete} onSkip={onSkip} />,
    );
    await fireEvent.press(secondRender.getByLabelText('Skip onboarding'));
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(getByLabelText('Onboarding step 3 of 3')).toBeTruthy();
  });
});
