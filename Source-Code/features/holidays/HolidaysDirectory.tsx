import React, { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  BottomSheet,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  HeaderBar,
  Input,
  LoadingState,
  SegmentedTabs,
} from '../../components';
import {
  listDatasetReleases,
  queryHolidays,
} from '../../database/repositories/holidayRepository';
import { useAuth } from '../../hooks/useAuth';
import { useDatabase } from '../../hooks/useDatabase';
import { useTheme } from '../../hooks/useTheme';
import { syncAnnualHolidayDatasetFromCloud } from '../../services/holidays/datasetUpdateService';
import type {
  HolidayCategory,
  HolidayDatasetRelease,
  HolidayRecord,
  VerificationStatus,
} from '../../types/calendar';

const YEAR_OPTIONS = [
  { value: '2026', label: '2026' },
  { value: '2027', label: '2027' },
];

const CATEGORY_CHIPS: { value: HolidayCategory | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'national', label: 'National' },
  { value: 'state', label: 'State (TN)' },
  { value: 'regional', label: 'Regional' },
  { value: 'restricted', label: 'Restricted (RH)' },
  { value: 'optional', label: 'Optional' },
  { value: 'bank', label: 'Bank' },
];

const VERIFICATION_CHIPS: { value: 'all' | 'confirmed' | 'unverified'; label: string }[] = [
  { value: 'all', label: 'All Sources' },
  { value: 'confirmed', label: 'Confirmed Govt' },
  { value: 'unverified', label: 'Unverified / Cultural' },
];

function verificationBadgeProps(status: VerificationStatus): {
  label: string;
  tone: 'success' | 'warning' | 'neutral';
} {
  switch (status) {
    case 'verified':
      return { label: 'Verified Govt', tone: 'success' };
    case 'provisional':
      return { label: 'Provisional (Lunar)', tone: 'warning' };
    case 'unverified':
    default:
      return { label: 'Unverified Observance', tone: 'neutral' };
  }
}

export function HolidaysDirectory() {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const { db, isReady, error: dbError, retry: retryDb } = useDatabase();
  const { profile } = useAuth();

  const [selectedYear, setSelectedYear] = useState<'2026' | '2027'>('2026');
  const [category, setCategory] = useState<HolidayCategory | 'all'>('all');
  const [verificationFilter, setVerificationFilter] = useState<'all' | 'confirmed' | 'unverified'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [holidays, setHolidays] = useState<HolidayRecord[]>([]);
  const [releases, setReleases] = useState<HolidayDatasetRelease[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedHoliday, setSelectedHoliday] = useState<HolidayRecord | null>(null);
  const [releasesModalOpen, setReleasesModalOpen] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const loadHolidays = useCallback(async () => {
    if (!db || !isReady) return;
    setLoading(true);
    setError(null);
    try {
      const [rows, rels] = await Promise.all([
        queryHolidays(db, {
          year: Number(selectedYear),
          stateCode: profile.stateCode,
          category,
          verificationFilter,
          searchQuery,
        }),
        listDatasetReleases(db),
      ]);
      setHolidays(rows);
      setReleases(rels);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to query holidays.');
    } finally {
      setLoading(false);
    }
  }, [db, isReady, selectedYear, profile.stateCode, category, verificationFilter, searchQuery]);

  useEffect(() => {
    if (dbError) {
      setError(dbError);
      setLoading(false);
      return;
    }
    if (db && isReady) {
      void loadHolidays();
    }
  }, [db, isReady, dbError, loadHolidays]);

  const handleCheckUpdates = async () => {
    if (!db) return;
    const res = await syncAnnualHolidayDatasetFromCloud(db, profile.stateCode);
    setSyncNotice(res.message);
    if (res.synced) {
      await loadHolidays();
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <HeaderBar
        title="Holidays"
        subtitle={`${profile.stateCode} · Official Directory (No login required)`}
        rightSlot={
          <Button
            title="Sources"
            variant="outline"
            size="sm"
            onPress={() => setReleasesModalOpen(true)}
          />
        }
      />

      <ScrollView
        contentContainerStyle={{ padding: spacing.screenPadding, gap: spacing.md, paddingBottom: spacing.xxxl }}
        showsVerticalScrollIndicator={false}
      >
        <SegmentedTabs
          options={YEAR_OPTIONS}
          value={selectedYear}
          onChange={(val) => setSelectedYear(val as '2026' | '2027')}
        />

        <Input
          label="Search Official Holidays"
          placeholder="Search Pongal, Republic Day, பொங்கல்..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          clearable
          onClear={() => setSearchQuery('')}
        />

        <View style={{ gap: spacing.xs }}>
          <AppText variant="label" color="textSecondary">
            Category
          </AppText>
          <View style={styles.chipWrap}>
            {CATEGORY_CHIPS.map((c) => (
              <Chip
                key={c.value}
                label={c.label}
                selected={category === c.value}
                onPress={() => setCategory(c.value)}
              />
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="label" color="textSecondary">
            Verification Filter
          </AppText>
          <View style={styles.chipWrap}>
            {VERIFICATION_CHIPS.map((v) => (
              <Chip
                key={v.value}
                label={v.label}
                selected={verificationFilter === v.value}
                onPress={() => setVerificationFilter(v.value)}
              />
            ))}
          </View>
        </View>

        {loading && holidays.length === 0 ? (
          <LoadingState label="Loading verified holiday dataset..." />
        ) : error ? (
          <ErrorState
            title="Unable to Load Holidays"
            description={error}
            actionLabel="Retry"
            onAction={() => {
              if (dbError) retryDb();
              else void loadHolidays();
            }}
          />
        ) : holidays.length === 0 ? (
          <EmptyState
            title="No Matching Holidays"
            description="Try switching year, category, or clearing your search query."
            actionLabel="Reset Filters"
            onAction={() => {
              setCategory('all');
              setVerificationFilter('all');
              setSearchQuery('');
            }}
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            <AppText variant="caption" color="textMuted">
              Showing {holidays.length} record{holidays.length === 1 ? '' : 's'} for {selectedYear}
            </AppText>
            {holidays.map((item) => {
              const vBadge = verificationBadgeProps(item.verificationStatus);
              return (
                <Card
                  key={item.id}
                  variant="accent"
                  accentColor={
                    item.verificationStatus === 'unverified'
                      ? colors.textMuted
                      : item.category === 'national'
                        ? colors.gazetted
                        : item.isRestricted
                          ? colors.restrictedHoliday
                          : colors.publicHoliday
                  }
                  onPress={() => setSelectedHoliday(item)}
                  style={{ gap: spacing.xs }}
                >
                  <View style={styles.spaceBetween}>
                    <View style={{ flex: 1, paddingRight: spacing.sm }}>
                      <AppText variant="bodyStrong">{item.titleEn}</AppText>
                      <AppText variant="caption" color="primary">
                        {item.titleTa}
                      </AppText>
                    </View>
                    <Badge label={vBadge.label} tone={vBadge.tone} />
                  </View>

                  <View style={[styles.chipWrap, { marginTop: 2 }]}>
                    <Badge label={item.holidayDate} tone="neutral" />
                    <Badge label={item.category.toUpperCase()} tone="secondary" />
                    {item.district ? <Badge label={item.district} tone="neutral" /> : null}
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Official Holiday Provenance Detail Sheet */}
      <BottomSheet
        visible={Boolean(selectedHoliday)}
        title={selectedHoliday?.titleEn ?? ''}
        subtitle={selectedHoliday?.titleTa}
        onClose={() => setSelectedHoliday(null)}
        footer={
          selectedHoliday?.officialNotificationUrl ? (
            <Button
              title="Open Official Source"
              variant="primary"
              size="sm"
              onPress={() => {
                if (selectedHoliday.officialNotificationUrl) {
                  void Linking.openURL(selectedHoliday.officialNotificationUrl);
                }
              }}
            />
          ) : undefined
        }
      >
        {selectedHoliday ? (
          <View style={{ gap: spacing.sm }}>
            <View style={styles.chipWrap}>
              <Badge
                label={verificationBadgeProps(selectedHoliday.verificationStatus).label}
                tone={verificationBadgeProps(selectedHoliday.verificationStatus).tone}
              />
              <Badge label={selectedHoliday.category.toUpperCase()} tone="primary" />
              <Badge label={`${selectedHoliday.countryCode} · ${selectedHoliday.stateCode}`} tone="neutral" />
            </View>

            <AppText variant="body">{selectedHoliday.descriptionEn}</AppText>
            <AppText variant="caption" color="textSecondary">
              {selectedHoliday.descriptionTa}
            </AppText>

            <Card variant="filled" style={{ gap: spacing.xs }}>
              <AppText variant="label" color="primary">
                AUTHORITATIVE METADATA
              </AppText>
              <AppText variant="caption" color="textSecondary">
                Holiday ID: {selectedHoliday.id}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                Date / Year: {selectedHoliday.holidayDate} ({selectedHoliday.year})
              </AppText>
              <AppText variant="caption" color="textSecondary">
                Source Organization: {selectedHoliday.sourceOrganization ?? 'Not notified'}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                Notification Ref: {selectedHoliday.goReference ?? 'N/A'}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                Publication Date: {selectedHoliday.publicationDate ?? 'Unpublished cultural observance'}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                Official URL: {selectedHoliday.officialNotificationUrl ?? 'None'}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                Dataset Version: {selectedHoliday.datasetVersion} · Updated: {selectedHoliday.updatedAt.slice(0, 10)}
              </AppText>
            </Card>
          </View>
        ) : null}
      </BottomSheet>

      {/* Annual Dataset Releases & Updates Sheet */}
      <BottomSheet
        visible={releasesModalOpen}
        title="Official Sources & Annual Updates"
        subtitle="Authoritative government notifications installed locally"
        onClose={() => {
          setReleasesModalOpen(false);
          setSyncNotice(null);
        }}
        footer={
          <Button
            title="Check Cloud Updates"
            variant="primary"
            size="sm"
            onPress={() => void handleCheckUpdates()}
          />
        }
      >
        {syncNotice ? (
          <Card variant="outlined" style={{ borderColor: colors.primary }}>
            <AppText variant="caption" color="primary">
              {syncNotice}
            </AppText>
          </Card>
        ) : null}
        {releases.map((rel) => (
          <Card key={rel.id} variant="outlined" style={{ gap: spacing.xxs }}>
            <View style={styles.spaceBetween}>
              <AppText variant="bodyStrong">
                {rel.stateCode} · {rel.year} (v{rel.version})
              </AppText>
              <Badge label={`${rel.recordCount} holidays`} tone="success" />
            </View>
            <AppText variant="caption" color="textSecondary">
              {rel.sourceOrganization}
            </AppText>
            <AppText variant="caption" color="textMuted">
              Published: {rel.publicationDate} · {rel.officialNotificationUrl}
            </AppText>
          </Card>
        ))}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
