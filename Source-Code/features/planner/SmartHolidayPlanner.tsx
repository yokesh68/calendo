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
  SegmentedTabs,
} from '../../components';
import {
  addPlanItem,
  addPlanReminder,
  createHolidayPlan,
  deleteHolidayPlan,
  deletePlanItem,
  deletePlanReminder,
  listAllPlanBundles,
  togglePlanItemCompleted,
  togglePlanReminder,
  updateHolidayPlan,
} from '../../database/repositories/plannerRepository';
import { useAuth } from '../../hooks/useAuth';
import { useDatabase } from '../../hooks/useDatabase';
import { useTheme } from '../../hooks/useTheme';
import {
  buildTemplateFormDraft,
  searchHolidayPlanBundles,
  type PlanTemplateDraft,
} from '../../services/planner/smartPlannerService';
import type {
  PlanItemType,
  PlanTemplateDefinition,
  SmartHolidayPlanBundle,
  TaskPriority,
} from '../../types/calendar';
import { toLocalCivilIsoDate } from '../../utils/calendarDateUtils';
import { PersonalEventsManager } from '../events/PersonalEventsManager';
import { PlanCalendarView } from './PlanCalendarView';
import { PlanDetailWorkspace } from './PlanDetailWorkspace';
import { PlanFormSheet, type PlanFormSubmitPayload } from './PlanFormSheet';
import { PlanTemplatesBar } from './PlanTemplatesBar';
import { PlanTimelineView } from './PlanTimelineView';

export type PlannerSectionTab = 'plans' | 'timeline' | 'calendar' | 'events';

export interface SmartHolidayPlannerProps {
  onOpenMainCalendar?: (dateIso: string) => void;
  initialSection?: PlannerSectionTab;
}

const SECTION_TABS: Array<{ value: PlannerSectionTab; label: string }> = [
  { value: 'plans', label: 'Plans' },
  { value: 'timeline', label: 'Timeline' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'events', label: 'Events' },
];

export function SmartHolidayPlanner({
  onOpenMainCalendar,
  initialSection = 'plans',
}: SmartHolidayPlannerProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;
  const { db, isReady, error: dbError, retry: retryDb } = useDatabase();
  const { profile, isAuthenticated } = useAuth();

  const [section, setSection] = useState<PlannerSectionTab>(initialSection);
  const [bundles, setBundles] = useState<SmartHolidayPlanBundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SmartHolidayPlanBundle | null>(null);
  const [templateDraft, setTemplateDraft] = useState<PlanTemplateDraft | null>(null);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SmartHolidayPlanBundle | null>(null);

  const todayIso = useMemo(() => toLocalCivilIsoDate(new Date()), []);

  const loadPlans = useCallback(async () => {
    if (!db || !isReady) return;
    setLoading(true);
    setError(null);
    try {
      const data = await listAllPlanBundles(db, profile.id);
      setBundles(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load holiday plans.');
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
      void loadPlans();
    }
  }, [db, isReady, dbError, loadPlans]);

  const activeBundle = useMemo(
    () => bundles.find((b) => b.plan.id === activePlanId) ?? null,
    [bundles, activePlanId],
  );

  const filteredBundles = useMemo(
    () => searchHolidayPlanBundles(bundles, searchQuery, priorityFilter),
    [bundles, searchQuery, priorityFilter],
  );

  const overallStats = useMemo(() => {
    const totalPlans = bundles.length;
    const totalItems = bundles.reduce((sum, b) => sum + b.completion.totalItems, 0);
    const completedItems = bundles.reduce((sum, b) => sum + b.completion.completedItems, 0);
    const percent = totalItems === 0 ? 0 : Math.round((completedItems / totalItems) * 100);
    return { totalPlans, totalItems, completedItems, percent };
  }, [bundles]);

  if (section === 'events') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.xs }}>
          <SegmentedTabs options={SECTION_TABS} value={section} onChange={setSection} />
        </View>
        <PersonalEventsManager />
      </View>
    );
  }

  const handleOpenTemplate = (template: PlanTemplateDefinition) => {
    setEditingPlan(null);
    setTemplateDraft(buildTemplateFormDraft(template.id, template.suggestedStartDate ?? todayIso));
    setFormOpen(true);
  };

  const handleOpenCustomCreate = () => {
    setEditingPlan(null);
    setTemplateDraft(null);
    setFormOpen(true);
  };

  const handleSubmitForm = async (payload: PlanFormSubmitPayload) => {
    if (!db) return;
    if (editingPlan) {
      await updateHolidayPlan(db, editingPlan.plan.id, {
        title: payload.title,
        description: payload.description,
        startDate: payload.startDate,
        endDate: payload.endDate,
        priority: payload.priority,
        colorHex: payload.colorHex,
      });
      setStatusMessage(`Updated plan "${payload.title}".`);
    } else {
      const created = await createHolidayPlan(db, {
        userId: profile.id,
        title: payload.title,
        description: payload.description,
        startDate: payload.startDate,
        endDate: payload.endDate,
        priority: payload.priority,
        colorHex: payload.colorHex,
        templateId: payload.templateId,
        initialItems: payload.starterItems,
        initialReminders: payload.starterReminder ? [payload.starterReminder] : undefined,
      });
      setActivePlanId(created.plan.id);
      setStatusMessage(`Created holiday plan "${payload.title}".`);
    }
    setEditingPlan(null);
    setTemplateDraft(null);
    await loadPlans();
  };

  const handleAddItem = async (
    planId: string,
    payload: {
      itemType: PlanItemType;
      title: string;
      targetDate: string;
      priority: TaskPriority;
    },
  ) => {
    if (!db) return;
    await addPlanItem(db, { planId, userId: profile.id, ...payload });
    await loadPlans();
  };

  const handleToggleItem = async (itemId: string) => {
    if (!db) return;
    await togglePlanItemCompleted(db, itemId);
    await loadPlans();
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!db) return;
    await deletePlanItem(db, itemId);
    await loadPlans();
  };

  const handleAddReminder = async (
    planId: string,
    payload: { label: string; remindDate: string; remindTime: string },
  ) => {
    if (!db) return;
    await addPlanReminder(db, { planId, userId: profile.id, ...payload });
    await loadPlans();
  };

  const handleToggleReminder = async (reminderId: string) => {
    if (!db) return;
    await togglePlanReminder(db, reminderId);
    await loadPlans();
  };

  const handleDeleteReminder = async (reminderId: string) => {
    if (!db) return;
    await deletePlanReminder(db, reminderId);
    await loadPlans();
  };

  const handleConfirmDeletePlan = async () => {
    if (!db || !deleteTarget) return;
    await deleteHolidayPlan(db, deleteTarget.plan.id);
    setStatusMessage(`Deleted "${deleteTarget.plan.title}".`);
    if (activePlanId === deleteTarget.plan.id) {
      setActivePlanId(null);
    }
    setDeleteTarget(null);
    await loadPlans();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <HeaderBar
        title="Smart Holiday Planner"
        subtitle={`${profile.displayName} · ${bundles.length} plan${bundles.length === 1 ? '' : 's'}`}
        rightSlot={
          <Button title="+ New Plan" size="sm" onPress={handleOpenCustomCreate} />
        }
      />

      <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.xs }}>
        <SegmentedTabs options={SECTION_TABS} value={section} onChange={setSection} />
      </View>

      {loading ? (
        <LoadingState label="Loading Smart Holiday Planner..." />
      ) : error ? (
        <ErrorState
          title="Unable to Load Plans"
          description={error}
          actionLabel="Retry"
          onAction={() => {
            retryDb();
            void loadPlans();
          }}
        />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl }}
          showsVerticalScrollIndicator={false}
        >
          {statusMessage ? (
            <Card variant="outlined" style={{ borderColor: colors.success }}>
              <AppText variant="caption" color="success">
                {statusMessage}
              </AppText>
            </Card>
          ) : null}

          <Card variant="elevated" style={{ gap: spacing.xs }}>
            <View style={styles.rowBetween}>
              <View>
                <AppText variant="label" color="primary">
                  PLANNER PROGRESS
                </AppText>
                <AppText variant="h3">
                  {overallStats.completedItems}/{overallStats.totalItems} Plan Items Complete
                </AppText>
              </View>
              <Badge
                label={`${overallStats.percent}%`}
                tone={overallStats.percent === 100 && overallStats.totalItems > 0 ? 'success' : 'primary'}
              />
            </View>
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${overallStats.percent}%`,
                    backgroundColor: colors.primary,
                    borderRadius: radius.pill,
                  },
                ]}
              />
            </View>
            <AppText variant="caption" color="textSecondary">
              {isAuthenticated ? 'Synced plan storage' : 'Saved locally on device'} · Holidays stay
              official & separate.
            </AppText>
          </Card>

          {section === 'plans' ? (
            <>
              <PlanTemplatesBar
                onSelectTemplate={handleOpenTemplate}
                onCreateCustom={handleOpenCustomCreate}
              />

              <Input
                label="Search Plans"
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search plans, descriptions, tasks, or milestones..."
              />

              <View style={styles.chipWrap}>
                {(['all', 'high', 'medium', 'low'] as const).map((p) => (
                  <Chip
                    key={p}
                    label={p === 'all' ? 'All Priorities' : p.toUpperCase()}
                    selected={priorityFilter === p}
                    onPress={() => setPriorityFilter(p)}
                  />
                ))}
              </View>

              {filteredBundles.length === 0 ? (
                <EmptyState
                  title={bundles.length === 0 ? 'No Holiday Plans Yet' : 'No Matching Plans'}
                  description={
                    bundles.length === 0
                      ? 'Pick one of the 5 templates above or tap + New Plan to create your holiday plan.'
                      : 'Try clearing your search or priority filter.'
                  }
                  actionLabel="+ New Plan"
                  onAction={handleOpenCustomCreate}
                />
              ) : (
                <View style={{ gap: spacing.sm }}>
                  {filteredBundles.map((bundle) => {
                    const { plan, completion, reminders } = bundle;
                    return (
                      <Card
                        key={plan.id}
                        variant="accent"
                        accentColor={plan.colorHex}
                        onPress={() => setActivePlanId(plan.id)}
                        style={{ gap: spacing.xs }}
                      >
                        <View style={styles.rowBetween}>
                          <AppText variant="h3" style={{ flex: 1 }}>
                            {plan.title}
                          </AppText>
                          <Badge
                            label={plan.priority.toUpperCase()}
                            tone={plan.priority === 'high' ? 'warning' : 'neutral'}
                          />
                        </View>

                        <AppText variant="caption" color="textSecondary">
                          {plan.startDate} → {plan.endDate}
                        </AppText>

                        {plan.description ? (
                          <AppText variant="body" numberOfLines={2}>
                            {plan.description}
                          </AppText>
                        ) : null}

                        <View style={styles.chipWrap}>
                          <Badge
                            label={`${completion.tasksCompleted}/${completion.tasksTotal} Tasks`}
                            tone="primary"
                          />
                          <Badge
                            label={`${completion.milestonesCompleted}/${completion.milestonesTotal} Milestones`}
                            tone="warning"
                          />
                          <Badge
                            label={`${reminders.length} Reminders`}
                            tone="secondary"
                          />
                        </View>

                        <View
                          style={[
                            styles.progressTrack,
                            { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill },
                          ]}
                        >
                          <View
                            style={[
                              styles.progressFill,
                              {
                                width: `${completion.percent}%`,
                                backgroundColor:
                                  completion.percent === 100 ? colors.success : plan.colorHex,
                                borderRadius: radius.pill,
                              },
                            ]}
                          />
                        </View>

                        <View style={styles.cardActions}>
                          <Button
                            title="Open Plan"
                            size="sm"
                            variant="outline"
                            onPress={() => setActivePlanId(plan.id)}
                          />
                          {onOpenMainCalendar ? (
                            <Button
                              title="Calendar"
                              size="sm"
                              variant="outline"
                              onPress={() => onOpenMainCalendar(plan.startDate)}
                            />
                          ) : null}
                          <Button
                            title="Edit"
                            size="sm"
                            variant="ghost"
                            onPress={() => {
                              setEditingPlan(bundle);
                              setTemplateDraft(null);
                              setFormOpen(true);
                            }}
                          />
                          <Button
                            title="Delete"
                            size="sm"
                            variant="ghost"
                            onPress={() => setDeleteTarget(bundle)}
                          />
                        </View>
                      </Card>
                    );
                  })}
                </View>
              )}
            </>
          ) : null}

          {section === 'timeline' ? (
            <PlanTimelineView
              bundles={filteredBundles}
              onToggleItem={handleToggleItem}
              onSelectPlan={(planId) => setActivePlanId(planId)}
            />
          ) : null}

          {section === 'calendar' ? (
            <PlanCalendarView
              bundles={filteredBundles}
              todayIso={todayIso}
              onInspectPlan={(b) => setActivePlanId(b.plan.id)}
              onOpenMainCalendar={onOpenMainCalendar}
            />
          ) : null}
        </ScrollView>
      )}

      <PlanFormSheet
        visible={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingPlan(null);
          setTemplateDraft(null);
        }}
        defaultDateIso={todayIso}
        editingPlan={editingPlan?.plan ?? null}
        templateDraft={templateDraft}
        onSubmit={handleSubmitForm}
      />

      <PlanDetailWorkspace
        visible={Boolean(activeBundle)}
        bundle={activeBundle}
        onClose={() => setActivePlanId(null)}
        onEditPlan={(b) => {
          setEditingPlan(b);
          setTemplateDraft(null);
          setFormOpen(true);
        }}
        onDeletePlan={(b) => {
          setActivePlanId(null);
          setDeleteTarget(b);
        }}
        onOpenInCalendar={(dateIso) => onOpenMainCalendar?.(dateIso)}
        onAddItem={handleAddItem}
        onToggleItem={handleToggleItem}
        onDeleteItem={handleDeleteItem}
        onAddReminder={handleAddReminder}
        onToggleReminder={handleToggleReminder}
        onDeleteReminder={handleDeleteReminder}
      />

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete Holiday Plan?"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.plan.title}" along with its tasks, milestones, and reminders?`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => void handleConfirmDeletePlan()}
        onCancel={() => setDeleteTarget(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  progressTrack: {
    height: 8,
    width: '100%',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  cardActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
});
