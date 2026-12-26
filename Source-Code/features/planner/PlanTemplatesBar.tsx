import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Badge, Button, Card } from '../../components';
import { useTheme } from '../../hooks/useTheme';
import { HOLIDAY_PLAN_TEMPLATES } from '../../services/planner/smartPlannerService';
import type { PlanTemplateDefinition, PlanTemplateId } from '../../types/calendar';

export interface PlanTemplatesBarProps {
  onSelectTemplate: (template: PlanTemplateDefinition) => void;
  onCreateCustom: () => void;
}

export function PlanTemplatesBar({ onSelectTemplate, onCreateCustom }: PlanTemplatesBarProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  const getTemplateIconLabel = (id: PlanTemplateId): string => {
    switch (id) {
      case 'pongal':
        return 'Festival';
      case 'summer_vacation':
        return 'Vacation';
      case 'family_holiday':
        return 'Family';
      case 'festival_prep':
        return 'Prep';
      case 'personal_holiday':
        return 'Personal';
    }
  };

  return (
    <View style={{ gap: spacing.xs }}>
      <View style={styles.headerRow}>
        <AppText variant="h3">Smart Plan Templates</AppText>
        <Button title="+ Custom Plan" size="sm" variant="outline" onPress={onCreateCustom} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.xs }}
      >
        {HOLIDAY_PLAN_TEMPLATES.map((tpl) => (
          <Pressable
            key={tpl.id}
            onPress={() => onSelectTemplate(tpl)}
            accessibilityRole="button"
            accessibilityLabel={`Use template ${tpl.name}`}
          >
            <Card
              variant="outlined"
              style={[
                styles.templateCard,
                {
                  borderColor: colors.border,
                  borderLeftColor: tpl.colorHex,
                  borderLeftWidth: 4,
                  borderRadius: radius.lg,
                  gap: spacing.xs,
                },
              ]}
            >
              <View style={styles.cardTop}>
                <Badge label={getTemplateIconLabel(tpl.id)} tone="neutral" dotColor={tpl.colorHex} />
                <AppText variant="caption" color="textMuted">
                  {tpl.durationDays}d
                </AppText>
              </View>
              <AppText variant="bodyStrong" numberOfLines={2}>
                {tpl.name}
              </AppText>
              <AppText variant="caption" color="textSecondary" numberOfLines={2}>
                {tpl.tagline}
              </AppText>
              <AppText variant="label" color="primary">
                {tpl.starterItems.length} starter items
              </AppText>
            </Card>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  templateCard: {
    width: 210,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
