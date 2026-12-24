# CALENDO — Design System & Brand Identity Guide

- **Brand:** CALENDO
- **Tagline:** *Plan Your Holidays, Organize Your Days.*
- **Visual Style:** Minimal, modern, clean, and trustworthy (inspired by government clarity + modern productivity).

---

## 1. Brand Color Tokens (`constants/colors.ts`)

| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `primary` | `#2563EB` | `#3B82F6` | Primary CTAs, active tabs, selected calendar day |
| `secondary` | `#60A5FA` | `#60A5FA` | Bank holidays, secondary accents, focus highlights |
| `background` | `#F8FAFC` | `#0B1220` | Screen canvas background |
| `surface` | `#FFFFFF` | `#111A2E` | Cards, inputs, modals, bottom sheets |
| `text` | `#172554` | `#F8FAFC` | Primary headings & body copy |
| `success` | `#16A34A` | `#22C55E` | TN Public holidays, completed tasks, synced badge |
| `warning` | `#F59E0B` | `#FBBF24` | Restricted (RL) holidays, conflict alerts, offline badge |

---

## 2. Typography, Spacing & Radius
- **Typography (`constants/typography.ts`)**: `display (30/40)`, `h1 (24/34)`, `h2 (20/28)`, `h3 (17/25)`, `subtitle (15/23)`, `body (14/22)`, `bodyStrong (14/22)`, `caption (12/18)`, `label (12/17)`, `overline (11/16)`, `calendarNumber (15/20)` — tuned with generous line-heights for Tamil Unicode glyphs.
- **Spacing (`constants/spacing.ts`)**: 4pt grid (`xxs: 2` through `section: 40`), `screenPadding: 16`, `cardPadding: 16`, `minTouchTarget: 44`, `tabBarHeight: 64`.
- **Border Radius (`constants/radius.ts`)**: `xs: 4`, `sm: 8`, `md: 12`, `lg: 16`, `xl: 20`, `xxl: 24`, `pill: 9999`.

---

## 3. Component Catalog (`components/`)
- **UI Primitives (`components/ui/`)**: `AppText`, `Card` (`elevated` | `outlined` | `filled` | `accent`), `Button` (`primary` | `secondary` | `outline` | `ghost` | `success` | `danger`), `Input` (label, error, helper, clear button), `Badge`, `Chip`, `LoadingState`, `EmptyState`, `ErrorState`, `AppModal`, `ConfirmDialog`, `BottomSheet`.
- **Calendar (`components/calendar/`)**: `CalendarHeader`, `DayCell` (today ring, weekend tint, Tamil solar day, holiday dots), `MonthGrid`, `CalendarLegend`.
- **Navigation (`components/navigation/`)**: `HeaderBar`, `BottomTabBar`, `SegmentedTabs`.
