import type {
  PlanCompletionStats,
  PlanItemRecord,
  PlanItemType,
  PlanReminderRecord,
  PlanTemplateDefinition,
  PlanTemplateId,
  PlanTimelineNode,
  SmartHolidayPlanBundle,
  TaskPriority,
} from '../../types/calendar';
import { addDaysCivil } from '../../utils/calendarDateUtils';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const PLAN_COLORS = [
  { hex: '#2563EB', label: 'Calendo Blue' },
  { hex: '#16A34A', label: 'Emerald' },
  { hex: '#D97706', label: 'Amber' },
  { hex: '#7C3AED', label: 'Violet' },
  { hex: '#DC2626', label: 'Crimson' },
  { hex: '#0891B2', label: 'Cyan' },
] as const;

export const HOLIDAY_PLAN_TEMPLATES: PlanTemplateDefinition[] = [
  {
    id: 'pongal',
    name: 'Pongal Holiday Plan',
    tagline: '4-Day Tamil Harvest Festival Blueprint',
    description:
      'Organize Bhogi, Thai Pongal, Mattu Pongal, and Kaanum Pongal travel, puja essentials, and family visits.',
    suggestedStartDate: '2026-01-14',
    durationDays: 4,
    defaultPriority: 'high',
    colorHex: '#D97706',
    starterItems: [
      {
        itemType: 'milestone',
        title: 'Bhogi & House Decor Ready',
        dayOffset: 0,
        priority: 'medium',
      },
      {
        itemType: 'task',
        title: 'Buy sugarcane, fresh turmeric, earthen pot & jaggery',
        dayOffset: 0,
        priority: 'high',
      },
      {
        itemType: 'milestone',
        title: 'Thai Pongal Sunrise Pooja',
        dayOffset: 1,
        priority: 'high',
      },
      {
        itemType: 'task',
        title: 'Confirm village travel tickets and pack festive attire',
        dayOffset: 1,
        priority: 'high',
      },
      {
        itemType: 'milestone',
        title: 'Kaanum Pongal Family Outing',
        dayOffset: 3,
        priority: 'medium',
      },
    ],
    defaultReminderLeadDays: 3,
    defaultReminderLabel: 'Pongal prep & ticket check reminder',
  },
  {
    id: 'summer_vacation',
    name: 'Summer Vacation Plan',
    tagline: 'School & Family Hill Station / Trip Planner',
    description:
      'Coordinate bookings, packing checklists, transit milestones, and return buffer days for summer break.',
    suggestedStartDate: '2026-05-01',
    durationDays: 7,
    defaultPriority: 'high',
    colorHex: '#0891B2',
    starterItems: [
      {
        itemType: 'milestone',
        title: 'Itinerary & Stay Bookings Confirmed',
        dayOffset: 0,
        priority: 'high',
      },
      {
        itemType: 'task',
        title: 'Book train/flight tickets & hill-station accommodation',
        dayOffset: 0,
        priority: 'high',
      },
      {
        itemType: 'task',
        title: 'Pack summer essentials, first-aid kit, and ID documents',
        dayOffset: 1,
        priority: 'medium',
      },
      {
        itemType: 'milestone',
        title: 'Mid-Trip Sightseeing Highlight',
        dayOffset: 3,
        priority: 'medium',
      },
      {
        itemType: 'milestone',
        title: 'Safe Return & Home Reset',
        dayOffset: 6,
        priority: 'low',
      },
    ],
    defaultReminderLeadDays: 5,
    defaultReminderLabel: 'Final packing & ticket check',
  },
  {
    id: 'family_holiday',
    name: 'Family Holiday Plan',
    tagline: 'Multi-Generation Gathering & Shared Days',
    description:
      'Align leave dates with family members, plan shared meals, elders assistance, and memorable outings.',
    durationDays: 3,
    defaultPriority: 'high',
    colorHex: '#7C3AED',
    starterItems: [
      {
        itemType: 'milestone',
        title: 'All Family Dates Finalized',
        dayOffset: 0,
        priority: 'high',
      },
      {
        itemType: 'task',
        title: 'Coordinate elders transport & dietary preferences',
        dayOffset: 0,
        priority: 'high',
      },
      {
        itemType: 'task',
        title: 'Plan special family lunch & outdoor outing',
        dayOffset: 1,
        priority: 'medium',
      },
      {
        itemType: 'milestone',
        title: 'Family Dinner & Group Photos',
        dayOffset: 2,
        priority: 'medium',
      },
    ],
    defaultReminderLeadDays: 2,
    defaultReminderLabel: 'Confirm family arrivals & groceries',
  },
  {
    id: 'festival_prep',
    name: 'Festival Preparation Plan',
    tagline: 'Deep Cleaning, Sweets, Attire & Pooja Timeline',
    description:
      'Stay ahead of festival week stress with ordered cleaning tasks, shopping milestones, and invite reminders.',
    durationDays: 4,
    defaultPriority: 'medium',
    colorHex: '#DC2626',
    starterItems: [
      {
        itemType: 'task',
        title: 'Home cleaning, lamps & festive decor setup',
        dayOffset: 0,
        priority: 'medium',
      },
      {
        itemType: 'milestone',
        title: 'Sweets, Puja Samagri & Gifts Ready',
        dayOffset: 1,
        priority: 'high',
      },
      {
        itemType: 'task',
        title: 'Send greetings and invite neighbors & relatives',
        dayOffset: 2,
        priority: 'medium',
      },
      {
        itemType: 'milestone',
        title: 'Festival Celebration Day',
        dayOffset: 3,
        priority: 'high',
      },
    ],
    defaultReminderLeadDays: 2,
    defaultReminderLabel: 'Complete festival shopping & pooja items',
  },
  {
    id: 'personal_holiday',
    name: 'Personal Holiday Plan',
    tagline: 'Solo Recharge, Wellness & Hobby Days',
    description:
      'Protect your personal rest days with clean work handover, wellness routines, and unplugged hobby goals.',
    durationDays: 2,
    defaultPriority: 'low',
    colorHex: '#16A34A',
    starterItems: [
      {
        itemType: 'task',
        title: 'Send out-of-office handover note before leave',
        dayOffset: 0,
        priority: 'high',
      },
      {
        itemType: 'milestone',
        title: 'Digital Detox & Slow Morning',
        dayOffset: 0,
        priority: 'medium',
      },
      {
        itemType: 'task',
        title: 'Book quiet cafe visit, reading block, or evening walk',
        dayOffset: 1,
        priority: 'low',
      },
    ],
    defaultReminderLeadDays: 1,
    defaultReminderLabel: 'Wrap up work handover before break',
  },
];

export function getPlanTemplateById(templateId: PlanTemplateId): PlanTemplateDefinition {
  const found = HOLIDAY_PLAN_TEMPLATES.find((t) => t.id === templateId);
  if (!found) {
    throw new Error(`Unknown plan template: ${templateId}`);
  }
  return found;
}

export interface PlanTemplateDraft {
  templateId: PlanTemplateId;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  priority: TaskPriority;
  colorHex: string;
  starterItems: Array<{
    itemType: PlanItemType;
    title: string;
    targetDate: string;
    priority: TaskPriority;
  }>;
  starterReminder: {
    label: string;
    remindDate: string;
    remindTime: string;
    leadDays: number;
  };
}

export function buildTemplateFormDraft(
  templateId: PlanTemplateId,
  preferredStartDate?: string,
): PlanTemplateDraft {
  const tpl = getPlanTemplateById(templateId);
  const startDate =
    preferredStartDate && ISO_DATE_RE.test(preferredStartDate)
      ? preferredStartDate
      : tpl.suggestedStartDate ?? '2026-01-14';
  const spanDays = Math.max(0, tpl.durationDays - 1);
  const endDate = addDaysCivil(startDate, spanDays);
  const remindDate = addDaysCivil(startDate, -tpl.defaultReminderLeadDays);

  return {
    templateId: tpl.id,
    title: tpl.name,
    description: tpl.description,
    startDate,
    endDate,
    priority: tpl.defaultPriority,
    colorHex: tpl.colorHex,
    starterItems: tpl.starterItems.map((item) => {
      const target = addDaysCivil(startDate, item.dayOffset);
      return {
        itemType: item.itemType,
        title: item.title,
        targetDate: target > endDate ? endDate : target,
        priority: item.priority,
      };
    }),
    starterReminder: {
      label: tpl.defaultReminderLabel,
      remindDate,
      remindTime: '09:00',
      leadDays: tpl.defaultReminderLeadDays,
    },
  };
}

export function validateHolidayPlanInput(input: {
  title: string;
  startDate: string;
  endDate: string;
}): string | null {
  if (!input.title.trim()) {
    return 'Plan name is required.';
  }
  if (!ISO_DATE_RE.test(input.startDate.trim())) {
    return 'Start date must be in YYYY-MM-DD format.';
  }
  if (!ISO_DATE_RE.test(input.endDate.trim())) {
    return 'End date must be in YYYY-MM-DD format.';
  }
  if (input.endDate.trim() < input.startDate.trim()) {
    return 'End date cannot be earlier than start date.';
  }
  return null;
}

export function validatePlanReminderInput(input: {
  label: string;
  remindDate: string;
  remindTime: string;
}): string | null {
  if (!input.label.trim()) {
    return 'Reminder label is required.';
  }
  if (!ISO_DATE_RE.test(input.remindDate.trim())) {
    return 'Reminder date must be in YYYY-MM-DD format.';
  }
  if (!HHMM_RE.test(input.remindTime.trim())) {
    return 'Reminder time must be in 24-hour HH:mm format.';
  }
  return null;
}

export function computePlanCompletionStats(items: PlanItemRecord[]): PlanCompletionStats {
  const active = items.filter((i) => !i.deletedAt);
  const tasks = active.filter((i) => i.itemType === 'task');
  const milestones = active.filter((i) => i.itemType === 'milestone');
  const tasksCompleted = tasks.filter((t) => t.isCompleted).length;
  const milestonesCompleted = milestones.filter((m) => m.isCompleted).length;
  const totalItems = active.length;
  const completedItems = tasksCompleted + milestonesCompleted;
  const percent = totalItems === 0 ? 0 : Math.round((completedItems / totalItems) * 100);

  return {
    totalItems,
    completedItems,
    tasksTotal: tasks.length,
    tasksCompleted,
    milestonesTotal: milestones.length,
    milestonesCompleted,
    percent,
  };
}

const NODE_KIND_RANK: Record<PlanTimelineNode['kind'], number> = {
  reminder: 0,
  plan_start: 1,
  milestone: 2,
  task: 3,
  plan_end: 4,
};

/**
 * Builds a chronologically sorted timeline from one or more SmartHolidayPlanBundles.
 */
export function buildPlanTimelineNodes(bundles: SmartHolidayPlanBundle[]): PlanTimelineNode[] {
  const nodes: PlanTimelineNode[] = [];

  for (const bundle of bundles) {
    const { plan, items, reminders } = bundle;
    nodes.push({
      id: `${plan.id}-start`,
      kind: 'plan_start',
      date: plan.startDate,
      title: `${plan.title} Starts`,
      subtitle: plan.description ?? `Priority: ${plan.priority.toUpperCase()}`,
      priority: plan.priority,
      planId: plan.id,
      planTitle: plan.title,
      colorHex: plan.colorHex,
    });

    for (const rem of reminders) {
      if (rem.deletedAt) continue;
      nodes.push({
        id: rem.id,
        kind: 'reminder',
        date: rem.remindDate,
        title: `Reminder: ${rem.label}`,
        subtitle: `${rem.remindTime} (${rem.isEnabled ? 'Active' : 'Paused'})`,
        planId: plan.id,
        planTitle: plan.title,
        colorHex: plan.colorHex,
      });
    }

    for (const item of items) {
      if (item.deletedAt) continue;
      nodes.push({
        id: item.id,
        kind: item.itemType === 'milestone' ? 'milestone' : 'task',
        date: item.targetDate ?? plan.startDate,
        title: item.title,
        subtitle: item.notes,
        priority: item.priority,
        isCompleted: item.isCompleted,
        itemId: item.id,
        planId: plan.id,
        planTitle: plan.title,
        colorHex: plan.colorHex,
      });
    }

    if (plan.endDate !== plan.startDate) {
      nodes.push({
        id: `${plan.id}-end`,
        kind: 'plan_end',
        date: plan.endDate,
        title: `${plan.title} Ends`,
        subtitle: `${bundle.completion.completedItems}/${bundle.completion.totalItems} items done`,
        planId: plan.id,
        planTitle: plan.title,
        colorHex: plan.colorHex,
      });
    }
  }

  return nodes.sort((a, b) => {
    const d = a.date.localeCompare(b.date);
    if (d !== 0) return d;
    return NODE_KIND_RANK[a.kind] - NODE_KIND_RANK[b.kind];
  });
}

export interface PlanCalendarDayEntry {
  activePlans: SmartHolidayPlanBundle[];
  milestones: Array<{ plan: SmartHolidayPlanBundle; item: PlanItemRecord }>;
  tasks: Array<{ plan: SmartHolidayPlanBundle; item: PlanItemRecord }>;
  reminders: Array<{ plan: SmartHolidayPlanBundle; reminder: PlanReminderRecord }>;
}

/**
 * Indexes all plan spans, milestones, tasks, and reminders onto civil YYYY-MM-DD keys
 * for fast rendering in both Planner Calendar View and the main InteractiveCalendar.
 */
export function buildPlanCalendarDayMap(
  bundles: SmartHolidayPlanBundle[],
): Map<string, PlanCalendarDayEntry> {
  const map = new Map<string, PlanCalendarDayEntry>();

  const ensureDay = (isoDate: string): PlanCalendarDayEntry => {
    let entry = map.get(isoDate);
    if (!entry) {
      entry = { activePlans: [], milestones: [], tasks: [], reminders: [] };
      map.set(isoDate, entry);
    }
    return entry;
  };

  for (const bundle of bundles) {
    if (bundle.plan.deletedAt) continue;

    // Span every date between startDate and endDate (safety cap 62 days per plan render span)
    let cursor = bundle.plan.startDate;
    let guard = 0;
    while (cursor <= bundle.plan.endDate && guard < 62) {
      ensureDay(cursor).activePlans.push(bundle);
      cursor = addDaysCivil(cursor, 1);
      guard += 1;
    }

    for (const item of bundle.items) {
      if (item.deletedAt) continue;
      const d = item.targetDate ?? bundle.plan.startDate;
      const entry = ensureDay(d);
      if (item.itemType === 'milestone') {
        entry.milestones.push({ plan: bundle, item });
      } else {
        entry.tasks.push({ plan: bundle, item });
      }
    }

    for (const rem of bundle.reminders) {
      if (rem.deletedAt) continue;
      ensureDay(rem.remindDate).reminders.push({ plan: bundle, reminder: rem });
    }
  }

  return map;
}

export function searchHolidayPlanBundles(
  bundles: SmartHolidayPlanBundle[],
  query: string,
  priorityFilter: 'all' | TaskPriority = 'all',
  statusFilter: 'all' | 'active' | 'completed' = 'all',
): SmartHolidayPlanBundle[] {
  const q = query.trim().toLowerCase();
  return bundles.filter((b) => {
    if (priorityFilter !== 'all' && b.plan.priority !== priorityFilter) {
      return false;
    }
    if (statusFilter === 'completed' && b.completion.percent < 100 && b.plan.status !== 'completed') {
      return false;
    }
    if (statusFilter === 'active' && (b.plan.status === 'completed' || b.completion.percent === 100)) {
      if (b.completion.totalItems > 0) return false;
    }
    if (!q) return true;
    const inTitle = b.plan.title.toLowerCase().includes(q);
    const inDesc = (b.plan.description ?? '').toLowerCase().includes(q);
    const inItems = b.items.some((i) => i.title.toLowerCase().includes(q));
    return inTitle || inDesc || inItems;
  });
}
