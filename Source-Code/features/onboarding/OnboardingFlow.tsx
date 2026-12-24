import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ONBOARDING_SLIDES, type OnboardingSlide } from '../../constants/onboarding';
import { useTheme } from '../../hooks/useTheme';
import { AppText } from '../../components/ui/AppText';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export interface OnboardingFlowProps {
  onComplete: () => void | Promise<void>;
  onSkip: () => void | Promise<void>;
  onBackToWelcome?: () => void;
  initialStep?: number;
}

function SlideIllustration({ slide }: { slide: OnboardingSlide }) {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  const accentColor =
    slide.accentTone === 'success'
      ? colors.success
      : slide.accentTone === 'warning'
        ? colors.warning
        : colors.primary;

  if (slide.stepNumber === 1) {
    return (
      <Card variant="accent" accentColor={colors.primary} style={{ gap: spacing.sm }}>
        <View style={styles.previewHeader}>
          <AppText variant="label" color="primary">
            JANUARY · தை 2026
          </AppText>
          <Badge label="TN Public" tone="success" />
        </View>
        <View style={[styles.previewRow, { backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: spacing.md }]}>
          <View style={[styles.dateBox, { backgroundColor: colors.primary, borderRadius: radius.sm }]}>
            <AppText variant="h3" color="textOnPrimary">
              15
            </AppText>
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong">Thai Pongal · தைப் பொங்கல்</AppText>
            <AppText variant="caption" color="textSecondary">
              Tamil Nadu State Public Holiday
            </AppText>
          </View>
        </View>
      </Card>
    );
  }

  if (slide.stepNumber === 2) {
    return (
      <Card variant="accent" accentColor={colors.success} style={{ gap: spacing.sm }}>
        <View style={styles.previewHeader}>
          <AppText variant="label" color="success">
            TODAY&apos;S PLAN
          </AppText>
          <Badge label="2 Tasks" tone="secondary" />
        </View>
        <View style={[styles.taskPreview, { borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs }]}>
          <AppText variant="bodyStrong">Family Pongal Travel Prep</AppText>
          <AppText variant="caption" color="textSecondary">
            ✓ Train tickets booked · Book return cab
          </AppText>
        </View>
      </Card>
    );
  }

  return (
    <Card variant="accent" accentColor={accentColor} style={{ gap: spacing.sm }}>
      <View style={styles.previewHeader}>
        <AppText variant="label" color="warning">
          4-DAY LONG WEEKEND
        </AppText>
        <Badge label="1 Leave = 4 Days" tone="warning" />
      </View>
      <View style={[styles.taskPreview, { borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs }]}>
        <AppText variant="bodyStrong">Smart Reminder · 08:00 AM</AppText>
        <AppText variant="caption" color="textSecondary">
          Thu Public Holiday + Fri Leave + Sat & Sun Off
        </AppText>
      </View>
    </Card>
  );
}

/**
 * 3-step onboarding walkthrough with Skip, Previous, Next, and Get Started actions.
 */
export function OnboardingFlow({
  onComplete,
  onSkip,
  onBackToWelcome,
  initialStep = 0,
}: OnboardingFlowProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;
  const [stepIndex, setStepIndex] = useState(
    Math.min(Math.max(initialStep, 0), ONBOARDING_SLIDES.length - 1),
  );
  const [submitting, setSubmitting] = useState(false);

  const slide = ONBOARDING_SLIDES[stepIndex] ?? ONBOARDING_SLIDES[0]!;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === ONBOARDING_SLIDES.length - 1;

  const handlePrevious = () => {
    if (isFirst) {
      onBackToWelcome?.();
      return;
    }
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    if (!isLast) {
      setStepIndex((prev) => Math.min(ONBOARDING_SLIDES.length - 1, prev + 1));
    }
  };

  const handleFinish = async (action: () => void | Promise<void>) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await action();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.topBar, { paddingHorizontal: spacing.xl, paddingTop: spacing.xl }]}>
        <Badge label={`Step ${slide.stepNumber} of ${ONBOARDING_SLIDES.length}`} tone="neutral" />
        {!isLast ? (
          <Button
            title="Skip"
            variant="ghost"
            size="sm"
            disabled={submitting}
            onPress={() => void handleFinish(onSkip)}
            accessibilityLabel="Skip onboarding"
          />
        ) : (
          <View style={{ width: 64 }} />
        )}
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, gap: spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <SlideIllustration slide={slide} />

        <View style={{ gap: spacing.sm }}>
          <Badge label={slide.badge} tone={slide.accentTone} />
          <AppText variant="h1">{slide.title}</AppText>
          <AppText variant="bodyStrong" color="primary">
            {slide.subtitleTa}
          </AppText>
          <AppText variant="body" color="textSecondary">
            {slide.description}
          </AppText>
        </View>

        <Card variant="outlined" padding="md" style={{ gap: spacing.sm }}>
          {slide.highlights.map((item) => (
            <View key={item} style={[styles.bulletRow, { gap: spacing.sm }]}>
              <View style={[styles.bulletDot, { backgroundColor: colors.primary }]} />
              <AppText variant="body" color="text" style={{ flex: 1 }}>
                {item}
              </AppText>
            </View>
          ))}
        </Card>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingHorizontal: spacing.xl,
            paddingBottom: spacing.xxl,
            paddingTop: spacing.md,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.background,
            gap: spacing.md,
          },
        ]}
      >
        <View style={styles.dotsRow} accessibilityLabel={`Onboarding step ${slide.stepNumber} of 3`}>
          {ONBOARDING_SLIDES.map((s, idx) => {
            const active = idx === stepIndex;
            return (
              <View
                key={s.id}
                style={{
                  width: active ? 24 : 8,
                  height: 8,
                  borderRadius: radius.pill,
                  backgroundColor: active ? colors.primary : colors.borderStrong,
                }}
              />
            );
          })}
        </View>

        <View style={[styles.actionsRow, { gap: spacing.md }]}>
          <Button
            title="Previous"
            variant="outline"
            size="md"
            disabled={submitting || (isFirst && !onBackToWelcome)}
            onPress={handlePrevious}
            style={{ flex: 1 }}
          />
          {isLast ? (
            <Button
              title="Get Started"
              variant="primary"
              size="md"
              loading={submitting}
              onPress={() => void handleFinish(onComplete)}
              style={{ flex: 1.4 }}
            />
          ) : (
            <Button
              title="Next"
              variant="primary"
              size="md"
              disabled={submitting}
              onPress={handleNext}
              style={{ flex: 1.4 }}
            />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dateBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskPreview: {
    borderWidth: 1,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  bulletDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
    marginTop: 7,
  },
  footer: {
    width: '100%',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
