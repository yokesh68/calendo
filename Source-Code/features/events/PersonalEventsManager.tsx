import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  Button,
  Card,
  Chip,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  HeaderBar,
  Input,
  LoadingState,
} from '../../components';
import {
  createPersonalEvent,
  deletePersonalEvent,
  duplicatePersonalEvent,
  listAllPersonalEvents,
  updatePersonalEvent,
} from '../../database/repositories/eventRepository';
import { useAuth } from '../../hooks/useAuth';
import { useDatabase } from '../../hooks/useDatabase';
import { useTheme } from '../../hooks/useTheme';
import {
  formatReminderMinutesLabel,
  formatRepeatFrequencyLabel,
  searchPersonalEventsList,
} from '../../services/events/personalEventService';
import type { PersonalEventRecord } from '../../types/calendar';
import { toLocalCivilIsoDate } from '../../utils/calendarDateUtils';
import { EventDetailSheet } from './EventDetailSheet';
import { EVENT_CATEGORIES, EventFormSheet, type EventFormSubmitPayload } from './EventFormSheet';

export function PersonalEventsManager() {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const { db, isReady, error: dbError, retry: retryDb } = useDatabase();
  const { profile, isAuthenticated } = useAuth();

  const [events, setEvents] = useState<PersonalEventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<PersonalEventRecord | null>(null);
  const [detailEvent, setDetailEvent] = useState<PersonalEventRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PersonalEventRecord | null>(null);

  const todayIso = useMemo(() => toLocalCivilIsoDate(new Date()), []);

  const loadEvents = useCallback(async () => {
    if (!db || !isReady) return;
    setLoading(true);
    setError(null);
    try {
      const rows = await listAllPersonalEvents(db, profile.id);
      setEvents(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load personal events.');
    } finally {
      setLoading(false);
    }
  }, [db, isReady, profile.id]);

  useEffect(() => {
    if (dbError) {
      setError(dbError);
      setLoading(false);
      return;
    }
    if (db && isReady) {
      void loadEvents();
    }
  }, [db, isReady, dbError, loadEvents]);

  const filteredEvents = useMemo(
    () => searchPersonalEventsList(events, searchQuery, categoryFilter),
    [events, searchQuery, categoryFilter],
  );

  const handleSaveForm = async (payload: EventFormSubmitPayload) => {
    if (!db) return;
    if (editingEvent) {
      await updatePersonalEvent(db, editingEvent.id, payload);
      setStatusMessage(`Updated "${payload.title}".`);
    } else {
      await createPersonalEvent(db, { userId: profile.id, ...payload });
      setStatusMessage(`Created personal event "${payload.title}".`);
    }
    setEditingEvent(null);
    await loadEvents();
  };

  const handleDuplicate = async (event: PersonalEventRecord) => {
    if (!db) return;
    const cloned = await duplicatePersonalEvent(db, event.id);
    setDetailEvent(null);
    setStatusMessage(`Duplicated as "${cloned.title}".`);
    await loadEvents();
  };

  const handleDeleteConfirmed = async () => {
    if (!db || !deleteTarget) return;
    await deletePersonalEvent(db, deleteTarget.id);
    setStatusMessage(`Deleted "${deleteTarget.title}".`);
    setDeleteTarget(null);
    setDetailEvent(null);
    await loadEvents();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <HeaderBar
        title="My Plans"
        subtitle="Personal Events (Separate from Official Holidays)"
        rightSlot={
          <Button
            title="+ New Event"
            variant="primary"
            size="sm"
            onPress={() => {
              setEditingEvent(null);
              setFormOpen(true);
            }}
          />
        }
      />

      <ScrollView
        contentContainerStyle={{ padding: spacing.screenPadding, gap: spacing.md, paddingBottom: spacing.xxxl }}
        showsVerticalScrollIndicator={false}
      >
        {statusMessage ? (
          <Card variant="outlined" style={{ borderColor: colors.success, backgroundColor: colors.successSoft }}>
            <AppText variant="caption" color="success">
              {statusMessage}
            </AppText>
          </Card>
        ) : null}

        <Card variant="filled" style={{ gap: spacing.xs }}>
          <View style={styles.spaceBetween}>
            <AppText variant="bodyStrong">Leave Allowances & Privacy</AppText>
            <Badge
              label={profile.syncEnabled && isAuthenticated ? 'Sync On' : 'Local Private'}
              tone={profile.syncEnabled && isAuthenticated ? 'success' : 'neutral'}
            />
          </View>
          <AppText variant="caption" color="textSecondary">
            CL: {profile.annualClQuota} · EL: {profile.annualElQuota} · RL: {profile.annualRlQuota} days. Personal events stay strictly separate from official government holiday records.
          </AppText>
        </Card>

        <Input
          label="Search Personal Events"
          placeholder="Search by title, description, location..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          clearable
          onClear={() => setSearchQuery('')}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <Chip
            label="All Categories"
            selected={categoryFilter === 'all'}
            onPress={() => setCategoryFilter('all')}
          />
          {EVENT_CATEGORIES.map((c) => (
            <Chip
              key={c.value}
              label={c.label}
              selected={categoryFilter === c.value}
              onPress={() => setCategoryFilter(c.value)}
            />
          ))}
        </ScrollView>

        {loading && events.length === 0 ? (
          <LoadingState label="Loading personal events..." />
        ) : error ? (
          <ErrorState
            title="Unable to Load Events"
            description={error}
            actionLabel="Retry"
            onAction={() => {
              if (dbError) retryDb();
              else void loadEvents();
            }}
          />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            title={events.length === 0 ? 'No Personal Events Yet' : 'No Matching Events'}
            description={
              events.length === 0
                ? 'Tap + New Event to create your first personal event with custom colors, reminders, and repeat rules.'
                : 'Try adjusting your search query or category filter.'
            }
            actionLabel={events.length === 0 ? '+ New Event' : 'Reset Search'}
            onAction={() => {
              if (events.length === 0) {
                setEditingEvent(null);
                setFormOpen(true);
              } else {
                setSearchQuery('');
                setCategoryFilter('all');
              }
            }}
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            <AppText variant="caption" color="textMuted">
              {filteredEvents.length} personal event{filteredEvents.length === 1 ? '' : 's'}
            </AppText>
            {filteredEvents.map((evt) => (
              <Card
                key={evt.id}
                variant="accent"
                accentColor={evt.colorHex}
                onPress={() => setDetailEvent(evt)}
                style={{ gap: spacing.xs }}
              >
                <View style={styles.spaceBetween}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                    <View style={[styles.swatch, { backgroundColor: evt.colorHex }]} />
                    <AppText variant="bodyStrong" numberOfLines={1}>
                      {evt.title}
                    </AppText>
                  </View>
                  <Badge label={evt.category.toUpperCase()} tone="secondary" />
                </View>

                <AppText variant="caption" color="textSecondary">
                  {evt.startDate}
                  {evt.endDate !== evt.startDate ? ` → ${evt.endDate}` : ''} ·{' '}
                  {evt.isAllDay ? 'All Day' : `${evt.startTime ?? ''}${evt.endTime ? `–${evt.endTime}` : ''}`}
                </AppText>

                {evt.notes ? (
                  <AppText variant="caption" color="textMuted" numberOfLines={2}>
                    {evt.notes}
                  </AppText>
                ) : null}

                <View style={styles.chipWrap}>
                  <Badge label={formatReminderMinutesLabel(evt.reminderMinutes)} tone="neutral" />
                  {evt.repeatFrequency !== 'none' ? (
                    <Badge label={formatRepeatFrequencyLabel(evt.repeatFrequency)} tone="primary" />
                  ) : null}
                </View>

                <View style={styles.chipWrap}>
                  <Button
                    title="View"
                    variant="ghost"
                    size="sm"
                    onPress={() => setDetailEvent(evt)}
                  />
                  <Button
                    title="Edit"
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      setEditingEvent(evt);
                      setFormOpen(true);
                    }}
                  />
                  <Button
                    title="Duplicate"
                    variant="secondary"
                    size="sm"
                    onPress={() => void handleDuplicate(evt)}
                  />
                  <Button
                    title="Delete"
                    variant="danger"
                    size="sm"
                    onPress={() => setDeleteTarget(evt)}
                  />
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      <EventFormSheet
        visible={formOpen}
        editingEvent={editingEvent}
        defaultDateIso={todayIso}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSaveForm}
      />

      <EventDetailSheet
        visible={Boolean(detailEvent)}
        event={detailEvent}
        onClose={() => setDetailEvent(null)}
        onEdit={(evt) => {
          setDetailEvent(null);
          setEditingEvent(evt);
          setFormOpen(true);
        }}
        onDuplicate={(evt) => void handleDuplicate(evt)}
        onDelete={(evt) => setDeleteTarget(evt)}
      />

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete Personal Event?"
        message={`Delete "${deleteTarget?.title ?? ''}"? Official holiday records are unaffected.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteConfirmed()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
});
