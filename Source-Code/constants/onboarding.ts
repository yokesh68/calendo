export interface OnboardingSlide {
  id: string;
  stepNumber: 1 | 2 | 3;
  badge: string;
  title: string;
  subtitleTa: string;
  description: string;
  highlights: string[];
  accentTone: 'primary' | 'success' | 'warning';
}

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    id: 'discover-holidays',
    stepNumber: 1,
    badge: 'Tamil Nadu & Central Govt',
    title: 'Discover Government Holidays',
    subtitleTa: 'அரசு விடுமுறைகளை உடனுக்குடன் அறியுங்கள்',
    description:
      'Access verified Gazetted, Tamil Nadu Public, Restricted (RL), and Bank holidays completely offline in English and Tamil.',
    highlights: [
      'Official Gazetted, State Public & RL classifications',
      'Instant search by festival name, month, or type',
      'Works 100% offline with Tamil solar calendar overlay',
    ],
    accentTone: 'primary',
  },
  {
    id: 'organize-days',
    stepNumber: 2,
    badge: 'Unified Schedule & Tasks',
    title: 'Organize Your Important Days',
    subtitleTa: 'உங்கள் முக்கிய நாட்களை ஒழுங்கமைக்கவும்',
    description:
      'Keep personal events, priority tasks, and holiday preparation milestones neatly organized alongside public holidays.',
    highlights: [
      'Month, Week, Schedule, and Year calendar views',
      'Automatic alerts when events fall on public holidays',
      'Task rollover and milestone checklists for key dates',
    ],
    accentTone: 'success',
  },
  {
    id: 'smart-reminders',
    stepNumber: 3,
    badge: 'Long Weekends & Alerts',
    title: 'Plan Ahead with Smart Reminders',
    subtitleTa: 'முன்கூட்டியே திட்டமிட்டு நினைவூட்டல்கள் பெறுங்கள்',
    description:
      'Spot long weekends early, make the most of your leave allowance, and get timely local reminders before important days.',
    highlights: [
      'Automatic Long Weekend & 1-day bridge-leave finder',
      'Customizable advance reminders with quiet hours',
      'Optional cloud sync with guest-first offline privacy',
    ],
    accentTone: 'warning',
  },
];
