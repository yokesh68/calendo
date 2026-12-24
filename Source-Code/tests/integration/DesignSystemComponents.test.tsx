import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';

import { ThemeProvider } from '../../contexts/ThemeContext';
import {
  AppModal,
  AppText,
  Badge,
  BottomSheet,
  BottomTabBar,
  Button,
  CalendarHeader,
  CalendarLegend,
  Card,
  Chip,
  Input,
  MonthGrid,
  SegmentedTabs,
  type CalendarDayData,
} from '../../components';

jest.setTimeout(15000);

async function renderWithTheme(ui: React.ReactElement, initialMode: 'light' | 'dark' = 'light') {
  return render(<ThemeProvider initialMode={initialMode}>{ui}</ThemeProvider>);
}

describe('Calendo Design System Components', () => {
  test('renders Button variants and triggers onPress when enabled', async () => {
    const onPress = jest.fn();
    const { getByText, rerender } = await renderWithTheme(
      <Button title="Save Event" onPress={onPress} />,
    );
    await fireEvent.press(getByText('Save Event'));
    expect(onPress).toHaveBeenCalledTimes(1);

    await rerender(
      <ThemeProvider initialMode="dark">
        <Button title="Saving" loading onPress={onPress} />
      </ThemeProvider>,
    );
    expect(() => getByText('Saving')).toThrow();
  });

  test('renders Input with label, error text, and clear action', async () => {
    const onClear = jest.fn();
    const { getByText, getByLabelText } = await renderWithTheme(
      <Input
        label="Event Title"
        value="Pongal Trip"
        clearable
        onClear={onClear}
        errorText="Required field"
      />,
    );
    expect(getByText('Event Title')).toBeTruthy();
    expect(getByText('Required field')).toBeTruthy();
    await fireEvent.press(getByLabelText('Clear input'));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  test('renders Card, Badge, and Chip cleanly', async () => {
    const { getByText } = await renderWithTheme(
      <Card variant="accent">
        <AppText variant="h3">Thai Pongal</AppText>
        <Badge label="TN Public" tone="success" />
        <Chip label="Tamil Nadu" selected />
      </Card>,
    );
    expect(getByText('Thai Pongal')).toBeTruthy();
    expect(getByText('TN Public')).toBeTruthy();
    expect(getByText('Tamil Nadu')).toBeTruthy();
  });

  test('renders AppModal and triggers close callback', async () => {
    const onCloseModal = jest.fn();
    const { getByText, getByLabelText } = await renderWithTheme(
      <AppModal visible title="Holiday Details" onClose={onCloseModal}>
        <AppText>Official State Holiday</AppText>
      </AppModal>,
    );
    expect(getByText('Holiday Details')).toBeTruthy();
    expect(getByText('Official State Holiday')).toBeTruthy();
    await fireEvent.press(getByLabelText('Close modal'));
    expect(onCloseModal).toHaveBeenCalledTimes(1);
  });

  test('renders BottomSheet and triggers close callback', async () => {
    const onCloseSheet = jest.fn();
    const { getByText, getByLabelText } = await renderWithTheme(
      <BottomSheet visible title="Quick Filter" onClose={onCloseSheet}>
        <AppText>Gazetted</AppText>
      </BottomSheet>,
    );
    expect(getByText('Quick Filter')).toBeTruthy();
    expect(getByText('Gazetted')).toBeTruthy();
    await fireEvent.press(getByLabelText('Close sheet'));
    expect(onCloseSheet).toHaveBeenCalledTimes(1);
  });

  test('renders Calendar and Navigation components interactively', async () => {
    const onSelectDay = jest.fn();
    const onSelectTab = jest.fn();
    const onChangeView = jest.fn();

    const sampleDays: CalendarDayData[] = Array.from({ length: 7 }, (_, i) => ({
      isoDate: `2026-01-${String(i + 11).padStart(2, '0')}`,
      dayNumber: 11 + i,
      inCurrentMonth: true,
      isToday: i === 3,
      isWeekend: i === 0 || i === 6,
      tamilDayNumber: 27 + i > 30 ? i - 3 : 27 + i,
      indicators: i === 3 ? ['public'] : undefined,
    }));

    const { getByText, getByLabelText } = await renderWithTheme(
      <>
        <CalendarHeader
          monthTitle="January 2026"
          tamilMonthLabel="மார்கழி - தை"
          onPrevMonth={jest.fn()}
          onNextMonth={jest.fn()}
          onTodayPress={jest.fn()}
        />
        <SegmentedTabs
          options={[
            { value: 'month', label: 'Month' },
            { value: 'agenda', label: 'Agenda' },
          ]}
          value="month"
          onChange={onChangeView}
        />
        <MonthGrid days={sampleDays} onSelectDay={onSelectDay} />
        <CalendarLegend />
        <BottomTabBar
          items={[
            { key: 'calendar', label: 'Calendar', icon: <Text>C</Text> },
            { key: 'holidays', label: 'Holidays', icon: <Text>H</Text>, badgeCount: 2 },
          ]}
          activeKey="calendar"
          onSelect={onSelectTab}
        />
      </>,
    );

    await fireEvent.press(getByLabelText('Date 2026-01-14'));
    expect(onSelectDay).toHaveBeenCalledWith('2026-01-14');

    await fireEvent.press(getByText('Agenda'));
    expect(onChangeView).toHaveBeenCalledWith('agenda');

    await fireEvent.press(getByText('Holidays'));
    expect(onSelectTab).toHaveBeenCalledWith('holidays');
  });
});
