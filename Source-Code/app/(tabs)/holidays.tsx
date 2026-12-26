import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Badge, Card, Chip, EmptyState, HeaderBar, Input } from '../../components';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';

const HOLIDAY_FILTERS = ['All', 'Gazetted', 'TN Public', 'Restricted (RL)', 'Bank'] as const;

export default function HolidaysTabScreen() {
  const { theme } = useTheme();
  const { profile, isGuest } = useAuth();
  const [query, setQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<(typeof HOLIDAY_FILTERS)[number]>('All');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <HeaderBar
        title="Holidays"
        subtitle={`${profile.stateCode} & Central Government`}
        rightSlot={<Badge label={isGuest ? 'Open Access' : 'Synced'} tone="success" />}
      />

      <ScrollView
        contentContainerStyle={{ padding: theme.spacing.screenPadding, gap: theme.spacing.md }}
        showsVerticalScrollIndicator={false}
      >
        <Card variant="filled" style={{ gap: theme.spacing.xs }}>
          <AppText variant="bodyStrong">Public Directory — No Login Required</AppText>
          <AppText variant="caption" color="textSecondary">
            Government of India and Tamil Nadu holiday information is always available in Guest
            Mode without an account.
          </AppText>
        </Card>

        <Input
          label="Search Holidays"
          placeholder="Search Pongal, Republic Day, Deepavali..."
          value={query}
          onChangeText={setQuery}
          clearable
          onClear={() => setQuery('')}
        />

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
          {HOLIDAY_FILTERS.map((filter) => (
            <Chip
              key={filter}
              label={filter}
              selected={selectedFilter === filter}
              onPress={() => setSelectedFilter(filter)}
            />
          ))}
        </View>

        <EmptyState
          title="Holiday Database Ready for Phase 6+"
          description={`Showing ${selectedFilter} filter${query ? ` for "${query}"` : ''} in ${profile.stateCode}. Verified bilingual government holiday records will load from Expo SQLite in the database & holiday directory phases.`}
          actionLabel={query || selectedFilter !== 'All' ? 'Reset Filters' : undefined}
          onAction={
            query || selectedFilter !== 'All'
              ? () => {
                  setQuery('');
                  setSelectedFilter('All');
                }
              : undefined
          }
        />
      </ScrollView>
    </SafeAreaView>
  );
}
