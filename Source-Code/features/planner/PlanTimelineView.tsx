import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Badge, Card, EmptyState } from '../../components';
import { useTheme } from '../../hooks/useTheme';
import { buildPlanTimelineNodes } from '../../services/planner/smartPlannerService';
import type { PlanTimelineNode, SmartHolidayPlanBundle } from '../../types/calendar';
import { formatCivilDisplayDate } from '../../utils/calendarDateUtils';

export interface PlanTimelineViewProps {
  bundles: SmartHolidayPlanBundle[];
  onToggleItem?: (itemId: string) => Promise<void>;
  onSelectPlan?: (planId: string) => void;
}

const KIND_BADGE: Record<PlanTimelineNode['kind'], { label: string; tone: 'primary' | 'warning' | 'success' | 'neutral' | 'secondary' }> = {
  plan_start: { label: 'Plan Start', tone: 'primary' },
  reminder: { label: 'Reminder', tone: 'secondary' },
  milestone: { label: 'Milestone', tone: 'warning' },
  task: { label: 'Task', tone: 'neutral' },
  plan_end: { label: 'Plan End', tone: 'success' },
};

export function PlanTimelineView({
  bundles,
  onToggleItem,
  onSelectPlan,
}: PlanTimelineViewProps) {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const nodes = useMemo(() => buildPlanTimelineNodes(bundles), [bundles]);

  if (nodes.length === 0) {
    return (
      <EmptyState
        title="Timeline Is Empty"
        description="Create a holiday plan from a template or custom dates to view its chronological timeline."
      />
    );
  }

  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="bodyStrong">Chronological Plan Timeline ({nodes.length} steps)</AppText>
      {nodes.map((node, index) => {
        const badge = KIND_BADGE[node.kind];
        const isLast = index === nodes.length - 1;

        return (
          <View key={node.id} style={styles.timelineRow}>
            <View style={styles.railColumn}>
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: node.isCompleted ? colors.success : node.colorHex,
                    borderColor: colors.surface,
                  },
                ]}
              />
              {!isLast ? <View style={[styles.line, { backgroundColor: colors.border }]} /> : null}
            </View>

            <Card
              variant="outlined"
              style={[
                styles.nodeCard,
                { borderLeftColor: node.colorHex, borderLeftWidth: 3, gap: 4 },
              ]}
            >
              <View style={styles.rowBetween}>
                <Badge label={badge.label} tone={badge.tone} />
                <AppText variant="caption" color="textMuted">
                  {formatCivilDisplayDate(node.date)}
                </AppText>
              </View>

              <Pressable onPress={() => onSelectPlan?.(node.planId)}>
                <AppText
                  variant="bodyStrong"
                  style={node.isCompleted ? styles.strikethrough : undefined}
                >
                  {node.title}
                </AppText>
              </Pressable>

              <AppText variant="caption" color="primary">
                {node.planTitle}
              </AppText>

              {node.subtitle ? (
                <AppText variant="caption" color="textSecondary">
                  {node.subtitle}
                </AppText>
              ) : null}

              {node.itemId && onToggleItem ? (
                <Pressable
                  onPress={() => void onToggleItem(node.itemId!)}
                  accessibilityRole="button"
                  accessibilityLabel={`Toggle timeline item ${node.title}`}
                  style={styles.toggleRow}
                >
                  <Badge
                    label={node.isCompleted ? 'Completed ✓' : 'Mark Complete'}
                    tone={node.isCompleted ? 'success' : 'neutral'}
                  />
                </Pressable>
              ) : null}
            </Card>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  railColumn: {
    width: 18,
    alignItems: 'center',
    paddingTop: 12,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 999,
    borderWidth: 2,
  },
  line: {
    flex: 1,
    width: 2,
    marginTop: 4,
  },
  nodeCard: {
    flex: 1,
    marginBottom: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  strikethrough: {
    textDecorationLine: 'line-through',
    opacity: 0.65,
  },
  toggleRow: {
    alignSelf: 'flex-start',
    marginTop: 2,
  },
});
