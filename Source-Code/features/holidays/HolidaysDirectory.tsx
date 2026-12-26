import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { listManagedYears } from '../../database/repositories/adminRepository';
import {
  listAllCatalogHolidays,
  listAvailableStates,
  listDatasetReleases,
} from '../../database/repositories/holidayRepository';
import { useAuth } from '../../hooks/useAuth';
import { useDatabase } from '../../hooks/useDatabase';
import { useTheme } from '../../hooks/useTheme';
import { syncAnnualHolidayDatasetFromCloud } from '../../services/holidays/datasetUpdateService';
import {
  filterAndSortHolidays,
  formatCategoryDisplay,
  formatHolidayDateWithDay,
  getApplicableRegionLabel,
  groupHolidaysByMonth,
  type DirectoryCategoryFilter,
  type DirectorySortBy,
  type DirectoryViewMode,
} from '../../services/holidays/holidayDirectoryService';
import type { ManagedYear } from '../../types/admin';
import type {
  HolidayDatasetRelease,
  HolidayRecord,
  IndianStateInfo,
  VerificationStatus,
} from '../../types/calendar';

const VIEW_MODE_OPTIONS: { value: DirectoryViewMode; label: string }[] = [
  { value: 'live_list', label: 'Live View' },
  { value: 'monthly_grouped', label: 'Grouped Monthly' },
];

const MONTH_CHIPS: { value: number | 'all'; label: string }[] = [
  { value: 'all', label: 'All Months' },
  { value: 1, label: 'Jan' },
  { value: 2, label: 'Feb' },
  { value: 3, label: 'Mar' },
  { value: 4, label: 'Apr' },
  { value: 5, label: 'May' },
  { value: 6, label: 'Jun' },
  { value: 7, label: 'Jul' },
  { value: 8, label: 'Aug' },
  { value: 9, label: 'Sep' },
  { value: 10, label: 'Oct' },
  { value: 11, label: 'Nov' },
  { value: 12, label: 'Dec' },
];

const CATEGORY_CHIPS: { value: DirectoryCategoryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'national', label: 'National' },
  { value: 'state', label: 'State' },
  { value: 'public', label: 'Public' },
  { value: 'regional', label: 'Regional' },
  { value: 'restricted', label: 'Restricted' },
  { value: 'optional', label: 'Optional' },
  { value: 'bank', label: 'Bank' },
];

const SORT_OPTIONS: { value: DirectorySortBy; label: string }[] = [
  { value: 'date_asc', label: 'Date ↑' },
  { value: 'date_desc', label: 'Date ↓' },
  { value: 'name_asc', label: 'Name A–Z' },
  { value: 'category', label: 'Category' },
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

export interface HolidaysDirectoryProps {
  onOpenHoliday?: (holiday: HolidayRecord) => void;
}

export function HolidaysDirectory({ onOpenHoliday }: HolidaysDirectoryProps = {}) {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const { db, isReady, error: dbError, retry: retryDb } = useDatabase();
  const { profile } = useAuth();

  const [viewMode, setViewMode] = useState<DirectoryViewMode>('live_list');
  const [selectedYear, setSelectedYear] = useState<number | 'all'>(2026);
  const [selectedMonth, setSelectedMonth] = useState<number | 'all'>('all');
  const [selectedState, setSelectedState] = useState<string | 'all'>(profile.stateCode);
  const [category, setCategory] = useState<DirectoryCategoryFilter>('all');
  const [verificationFilter, setVerificationFilter] = useState<'all' | 'confirmed' | 'unverified'>('all');
  const [sortBy, setSortBy] = useState<DirectorySortBy>('date_asc');
  const [searchQuery, setSearchQuery] = useState('');

  const [allHolidays, setAllHolidays] = useState<HolidayRecord[]>([]);
  const [availableYears, setAvailableYears] = useState<ManagedYear[]>([]);
  const [availableStates, setAvailableStates] = useState<IndianStateInfo[]>([]);
  const [releases, setReleases] = useState<HolidayDatasetRelease[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedHoliday, setSelectedHoliday] = useState<HolidayRecord | null>(null);
  const [releasesModalOpen, setReleasesModalOpen] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    if (!db || !isReady) return;
    setLoading(true);
    setError(null);
    try {
      const [rows, yrs, sts, rels] = await Promise.all([
        listAllCatalogHolidays(db),
        listManagedYears(db),
        listAvailableStates(db),
        listDatasetReleases(db),
      ]);
      setAllHolidays(rows);
      setAvailableYears(yrs.filter((y) => y.isActive));
      setAvailableStates(sts);
      setReleases(rels);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load holiday directory.');
    } finally {
      setLoading(false);
    }
  }, [db, isReady]);

  useEffect(() => {
    if (dbError) {
      setError(dbError);
      setLoading(false);
      return;
    }
    if (db && isReady) {
      void loadCatalog();
    }
  }, [db, isReady, dbError, loadCatalog]);

  const filteredHolidays = useMemo(
    () =>
      filterAndSortHolidays(allHolidays, {
        searchQuery,
        year: selectedYear,
        month: selectedMonth,
        stateCode: selectedState,
        category,
        verificationFilter,
        sortBy,
      }),
    [allHolidays, searchQuery, selectedYear, selectedMonth, selectedState, category, verificationFilter, sortBy],
  );

  const monthlyGroups = useMemo(
    () => groupHolidaysByMonth(filteredHolidays),
    [filteredHolidays],
  );

  const yearTabs = useMemo(() => {
    const years =
      availableYears.length > 0
        ? availableYears.map((y) => y.year)
        : Array.from(new Set(allHolidays.map((h) => h.year))).sort();
    const list = years.length > 0 ? years : [2026, 2027];
    return [
      { value: 'all', label: 'All Years' },
      ...list.map((y) => ({ value: String(y), label: String(y) })),
    ];
  }, [availableYears, allHolidays]);

  const handleResetFilters = () => {
    setSelectedYear('all');
    setSelectedMonth('all');
    setSelectedState('all');
    setCategory('all');
    setVerificationFilter('all');
    setSortBy('date_asc');
    setSearchQuery('');
  };

  const handleCheckUpdates = async () => {
    if (!db) return;
    const res = await syncAnnualHolidayDatasetFromCloud(db, profile.stateCode);
    setSyncNotice(res.message);
    if (res.synced) {
      await loadCatalog();
    }
  };

  const renderHolidayCard = (item: HolidayRecord) => {
    const vBadge = verificationBadgeProps(item.verificationStatus);
    const regionLabel = getApplicableRegionLabel(item);
    const categoryLabel = formatCategoryDisplay(item.category);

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
                : item.category === 'regional'
                  ? colors.festival
                  : colors.publicHoliday
        }
        onPress={() => {
          if (onOpenHoliday) {
            onOpenHoliday(item);
          } else {
            setSelectedHoliday(item);
          }
        }}
        style={{ gap: spacing.xs }}
      >
        <View style={styles.spaceBetween}>
          <AppText variant="label" color="primary">
            {formatHolidayDateWithDay(item.holidayDate)}
          </AppText>
          <Badge label={vBadge.label} tone={vBadge.tone} />
        </View>

        <View>
          <AppText variant="bodyStrong">{item.titleEn}</AppText>
          <AppText variant="caption" color="primary">
            {item.titleTa}
          </AppText>
        </View>

        <View style={styles.chipWrap}>
          <Badge label={categoryLabel} tone="secondary" />
          <Badge label={regionLabel} tone="neutral" />
        </View>
      </Card>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <HeaderBar
        title="Holiday Directory"
        subtitle="National, State, Regional, Restricted & Optional"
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
        {/* View Mode Switcher: Live View vs Grouped Monthly View */}
        <SegmentedTabs
          options={VIEW_MODE_OPTIONS}
          value={viewMode}
          onChange={setViewMode}
        />

        {/* Instant Search */}
        <Input
          label="Search Holidays"
          placeholder="Search Pongal, Republic Day, பொங்கல்..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          clearable
          onClear={() => setSearchQuery('')}
        />

        {/* Year Filter */}
        <SegmentedTabs
          options={yearTabs}
          value={selectedYear === 'all' ? 'all' : String(selectedYear)}
          onChange={(val) => setSelectedYear(val === 'all' ? 'all' : Number(val))}
        />

        {/* State Filter */}
        <View style={{ gap: spacing.xs }}>
          <AppText variant="label" color="textSecondary">
            State / Jurisdiction
          </AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            <Chip
              label="All States"
              selected={selectedState === 'all'}
              onPress={() => setSelectedState('all')}
            />
            {availableStates.map((st) => (
              <Chip
                key={st.code}
                label={`${st.nameEn} (${st.code})`}
                selected={selectedState === st.code}
                onPress={() => setSelectedState(st.code)}
              />
            ))}
          </ScrollView>
        </View>

        {/* Month Filter */}
        <View style={{ gap: spacing.xs }}>
          <AppText variant="label" color="textSecondary">
            Month
          </AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {MONTH_CHIPS.map((m) => (
              <Chip
                key={String(m.value)}
                label={m.label}
                selected={selectedMonth === m.value}
                onPress={() => setSelectedMonth(m.value)}
              />
            ))}
          </ScrollView>
        </View>

        {/* Category Filter */}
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

        {/* Sorting & Verification Controls */}
        <View style={{ gap: spacing.xs }}>
          <AppText variant="label" color="textSecondary">
            Sort & Verification
          </AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {SORT_OPTIONS.map((s) => (
              <Chip
                key={s.value}
                label={s.label}
                selected={sortBy === s.value}
                onPress={() => setSortBy(s.value)}
              />
            ))}
          </ScrollView>
          <View style={[styles.chipWrap, { marginTop: 4 }]}>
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

        {/* Results Section */}
        {loading && allHolidays.length === 0 ? (
          <LoadingState label="Loading government holiday directory..." />
        ) : error ? (
          <ErrorState
            title="Unable to Load Holidays"
            description={error}
            actionLabel="Retry"
            onAction={() => {
              if (dbError) retryDb();
              else void loadCatalog();
            }}
          />
        ) : filteredHolidays.length === 0 ? (
          <EmptyState
            title="No Matching Holidays"
            description="No holidays match the selected year, month, state, category, or search filters."
            actionLabel="Reset Filters"
            onAction={handleResetFilters}
          />
        ) : viewMode === 'monthly_grouped' ? (
          <View style={{ gap: spacing.md }} testID="directory-monthly-grouped-view">
            <AppText variant="caption" color="textMuted">
              {filteredHolidays.length} holiday{filteredHolidays.length === 1 ? '' : 's'} across{' '}
              {monthlyGroups.length} month{monthlyGroups.length === 1 ? '' : 's'}
            </AppText>
            {monthlyGroups.map((group) => (
              <View key={group.monthKey} style={{ gap: spacing.sm }}>
                <View style={styles.spaceBetween}>
                  <AppText variant="h3">{group.monthLabel}</AppText>
                  <Badge label={`${group.holidays.length}`} tone="primary" />
                </View>
                {group.holidays.map(renderHolidayCard)}
              </View>
            ))}
          </View>
        ) : (
          <View style={{ gap: spacing.sm }} testID="directory-live-view">
            <AppText variant="caption" color="textMuted">
              Showing {filteredHolidays.length} holiday{filteredHolidays.length === 1 ? '' : 's'}
            </AppText>
            {filteredHolidays.map(renderHolidayCard)}
          </View>
        )}
      </ScrollView>

      {/* Authoritative Holiday Provenance Detail Sheet */}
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
              <Badge label={formatCategoryDisplay(selectedHoliday.category)} tone="primary" />
              <Badge label={getApplicableRegionLabel(selectedHoliday)} tone="neutral" />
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
                Date / Year: {formatHolidayDateWithDay(selectedHoliday.holidayDate)} ({selectedHoliday.year})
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
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
