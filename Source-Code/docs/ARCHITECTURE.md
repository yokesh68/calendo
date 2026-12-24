# CALENDO — Complete System Architecture

> **Tagline:** *Plan Your Holidays, Organize Your Days.*  
> **Platform:** Android (Primary) · **Primary Country:** India · **Initial State:** Tamil Nadu  
> **Languages:** English (`en`) & Tamil (`ta`)  
> **Stack:** React Native + Expo + TypeScript · Supabase (PostgreSQL) · Expo SQLite · Expo EAS Build

---

## 1. Application Architecture

Calendo follows a **Layered, Offline-First Modular Architecture** designed for strict separation of concerns, testability, and zero network dependency for daily calendar operations.

```mermaid
flowchart TB
    subgraph Presentation["Presentation Layer (app/, components/, features/)"]
        Screens["Expo Router Screens (app/)"]
        FeatureUI["Feature Modules (features/)"]
        SharedUI["Reusable Design System (components/)"]
    end

    subgraph State["Application State & Localization (contexts/, hooks/, localization/)"]
        Contexts["Theme, Auth, Locale & Network Contexts"]
        Hooks["Feature & Query Hooks"]
        I18n["i18next Bilingual Engine (en / ta)"]
    end

    subgraph Domain["Domain & Platform Services (services/, utils/, asserts/, constants/, types/)"]
        HolidaySvc["Holiday & Long-Weekend Engine"]
        TamilCalSvc["Tamil Solar & Cultural Engine"]
        PlannerSvc["Leave Budget & Conflict Engine"]
        NotifSvc["Local Notification Scheduler"]
        SyncSvc["Outbox & Delta Sync Engine"]
        Guards["Domain Invariants & Assertions (asserts/)"]
    end

    subgraph Data["Data & Persistence Layer (database/, supabase/)"]
        SQLite[("Expo SQLite (calendo.db)")]
        Outbox[("sync_outbox Queue")]
        SecureStore[("Expo SecureStore (Tokens)")]
        Supabase[("Supabase PostgreSQL + Auth + RLS")]
    end

    Screens --> FeatureUI --> SharedUI
    Screens --> Hooks --> Contexts
    FeatureUI --> Hooks
    Hooks --> HolidaySvc & TamilCalSvc & PlannerSvc & NotifSvc
    Contexts --> SyncSvc & I18n
    HolidaySvc & TamilCalSvc & PlannerSvc --> Guards
    HolidaySvc & PlannerSvc & NotifSvc --> SQLite
    SyncSvc <--> SQLite
    SyncSvc <--> Outbox
    SyncSvc <--> Supabase
    Contexts <--> SecureStore
```

### Architectural Principles
1. **Unidirectional Dependencies**: UI components never import raw SQLite or Supabase SDK calls directly. All data flows through `hooks/` → `services/` → `database/`.
2. **Pure Domain Logic**: Long-weekend clustering, bridge-day scoring, Tamil solar calendar mapping, and conflict detection are pure TypeScript functions in `services/` and `utils/`, verified independently in `tests/`.
3. **Offline-First Source of Truth**: `expo-sqlite` is the single runtime read/write source for the UI. Supabase PostgreSQL acts as the authoritative holiday catalog upstream and multi-device encrypted user backup.
4. **Explicit UI State Contract**: Every async view implements `loading`, `error`, `empty`, and `success` states cleanly.

---

## 2. Frontend Architecture

### 2.1 Navigation & Information Architecture (`app/`)
Using **Expo Router** (typed file-based routing over React Navigation):
- **Root Stack (`app/_layout.tsx`)**: Wraps `ThemeProvider`, `LocalizationProvider`, `DatabaseProvider`, `AuthProvider`, `SyncProvider`, and `NotificationProvider`.
- **Bottom Tab Navigator (`app/(tabs)/`)**:
  1. **Calendar (`index.tsx`)**: Month grid, Week timeline, Schedule/Agenda, Year overview, and Tamil solar date sub-labels.
  2. **Holidays (`holidays.tsx`)**: Government of India + Tamil Nadu holiday directory (`Gazetted`, `Public`, `Restricted RL`, `Bank`, `Observance`), state/type filters, and instant bilingual search.
  3. **Planner (`planner.tsx`)**: Long Weekend Finder, 1–2 day bridge-leave recommendations, leave quota tracker, and trip/leave plans.
  4. **Tasks (`tasks.tsx`)**: Personal tasks, priorities, overdue rollover, and holiday/event preparation milestones.
  5. **Insights (`insights.tsx`)**: Calendar analytics (monthly off-days, leave efficiency, task completion) + quick access to Regional Festivals, Daily Cultural Info, and Settings.
- **Stack & Modal Routes**:
  - `holiday/[id].tsx` — Official holiday detail, GO/notification metadata, bookmark, reminder toggle, and "Plan Leave Around This" CTA.
  - `festival/[id].tsx` — Regional Tamil Nadu festival guide & cultural details.
  - `event/form.tsx` — Create/edit personal event with holiday conflict detection.
  - `task/form.tsx` — Create/edit task or milestone checklist.
  - `cultural/daily.tsx` — Tamil calendar & daily Panchangam info (*Rahu Kalam*, *Yamagandam*, *Kuligai*, *Tithi*, *Nakshatra*).
  - `settings/index.tsx` — Language (`English` / `தமிழ்`), Theme (`Light` / `Dark` / `System`), State & District, Saturday Policy, Quiet Hours, Sync & Export (`.ics`).
  - `auth/index.tsx` — Optional Supabase sign-in / account link / guest data migration.

### 2.2 Component & Feature Separation
- `components/`: Pure, reusable UI primitives (`ui/Button`, `ui/Card`, `ui/Badge`, `ui/EmptyState`, `ui/ErrorState`, `ui/LoadingSkeleton`, `ui/SearchBar`) and shared composite widgets (`calendar/MonthGrid`, `calendar/DayCell`, `holiday/HolidayBadge`).
- `features/`: Cohesive domain vertical slices (`calendar/`, `holidays/`, `planner/`, `events/`, `tasks/`, `regional/`, `analytics/`, `notifications/`, `settings/`), each encapsulating screen views, view-models, and domain-specific cards.
- `localization/`: `i18next` + `react-i18next` with `en.json` and `ta.json`, pluralization rules, and Tamil typography line-height adjustments.

---

## 3. Backend Architecture (Supabase)

- **Supabase PostgreSQL**: Hosts both public reference catalogs and user-scoped personal planning tables.
- **Row-Level Security (RLS)**:
  - Reference tables (`states`, `holidays`, `regional_festivals`, `panchang_daily`, `catalog_metadata`) allow `SELECT` for `anon` and `authenticated` roles; writes are restricted to `service_role` / admin migrations.
  - User tables (`user_profiles`, `personal_events`, `tasks`, `milestones`, `milestone_items`, `leave_plans`, `reminder_preferences`, `holiday_bookmarks`) enforce `auth.uid() = user_id` on `SELECT`, `INSERT`, `UPDATE`, and `DELETE`.
- **Supabase Auth**: Email/Password and OAuth/Magic-link support (optional for users; never blocks offline guest mode).
- **Security Rules**:
  - Only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are exposed to the mobile client via `.env` (gitignored).
  - No `service_role` keys, database passwords, or hardcoded credentials ever enter `Source-Code/`.

---

## 4. Database Architecture

Calendo uses a **Dual-Engine Relational Schema** keeping structural parity between **Supabase PostgreSQL** and **Expo SQLite (`calendo.db`)**:
- **SQLite Optimizations**: `PRAGMA journal_mode = WAL;`, `PRAGMA foreign_keys = ON;`, versioned SQL migrations in `database/migrations/`, and composite indexes on `date`, `state_code`, `holiday_type`, `user_id`, and `sync_status`.
- **UUID Primary Keys**: Generated client-side (UUID v4) so offline-created records never collide on cloud sync.
- **Soft Deletes**: User-owned records use `deleted_at` ISO-8601 UTC timestamps instead of immediate hard deletes so deletions sync reliably across devices.

*(See [DATABASE_ERD.md](./DATABASE_ERD.md) for full Entity-Relationship Diagrams, table columns, indexes, and RLS design.)*

---

## 5. Offline Architecture

```mermaid
sequenceDiagram
    participant UI as Screen / Hook
    participant Svc as Domain Service
    participant DB as Expo SQLite
    participant Outbox as sync_outbox
    participant Net as Supabase Cloud

    Note over DB: First Launch: Bundled India + TN Holiday Seed Loaded
    UI->>Svc: Read month holidays & events
    Svc->>DB: Indexed local SQL query
    DB-->>UI: Instant offline response (<15ms)

    UI->>Svc: Create Personal Event / Task
    Svc->>DB: BEGIN TRANSACTION -> Insert record (sync_status='pending')
    Svc->>Outbox: Insert mutation payload (entity, op, payload, created_at)
    DB-->>UI: Immediate optimistic success

    alt Network Online & Authenticated
        SyncSvc->>Outbox: Read pending mutations (FIFO)
        SyncSvc->>Net: Idempotent upsert / soft-delete
        Net-->>SyncSvc: 200 OK + server updated_at
        SyncSvc->>DB: Mark sync_status='synced', delete outbox item
    else Offline or Guest Mode
        Note over Outbox: Mutations stay safely queued in SQLite
    end
```

- **Zero Empty Cold-Start**: Verified Central Government + Tamil Nadu holiday records and Tamil calendar metadata ship inside the app bundle and seed SQLite on first boot.
- **Offline Analytics & Long-Weekend Computation**: All clustering, filtering, search, and charts execute locally over SQLite without network calls.

---

## 6. Authentication Architecture

1. **Guest-First Default**: App opens directly into the calendar as `local_user_id = "guest"`. Users never hit a forced login wall.
2. **Optional Cloud Sign-In**: Users can sign in or register via Supabase Auth when they want multi-device backup or cloud sync.
3. **Secure Token Storage**: Refresh/access tokens are stored in encrypted device storage (`expo-secure-store`), never `AsyncStorage`.
4. **Seamless Guest-to-User Data Migration**:
   - Upon first successful authentication (`user.id = <uuid>`), a transactional local SQLite migration updates all local records owned by `"guest"` to `<uuid>` and enqueues them in `sync_outbox` for cloud upload.
5. **Sign-Out Safety**: Signing out clears auth tokens from `SecureStore` and offers an option to keep or wipe local user data cleanly without losing bundled holidays.

---

## 7. Notification Architecture

All reminders are scheduled locally on Android using `expo-notifications` so alerts fire reliably even in airplane mode or low-connectivity areas.

- **Android Notification Channels**:
  - `calendo-holidays` — Upcoming Gazetted, Tamil Nadu Public, and Restricted Holidays (Default importance)
  - `calendo-events` — Personal Event reminders (High importance)
  - `calendo-tasks` — Task & Milestone due reminders (High importance)
  - `calendo-planner` — Long-weekend & leave planning reminders (Low/Default importance)
- **Scheduling Rules**:
  - Configurable holiday lead times: `7 days before`, `1 day before`, `morning of (08:00 local)`.
  - **Quiet Hours Guard**: Notifications falling inside `[quiet_start, quiet_end]` (e.g., `22:00`–`07:00`) are shifted to the end of quiet hours unless marked urgent.
  - **Bilingual Copy**: Notification titles and bodies render in the active app language (`en` or `ta`) and automatically reschedule whenever the user switches language or edits quiet hours.
  - **Reconciliation Table**: `scheduled_notifications` maps `(entity_type, entity_id, offset_minutes)` → `expo_notification_id` so edits/deletions cleanly cancel stale OS alarms.

---

## 8. Data Synchronization Architecture

### Two-Way Delta Sync Protocol
1. **Sync Triggers**: App foregrounding (throttled), network transition (`offline` → `online`), pull-to-refresh, and post-login migration.
2. **Upstream Push (Outbox Drain)**:
   - Reads `sync_outbox` ordered by `created_at ASC` (batches of 25).
   - Executes idempotent `UPSERT` (matching `id`) against Supabase tables protected by RLS.
   - Retries transient failures with exponential backoff (`retry_count`, `last_error`); marks records after max attempts for manual retry without blocking UI.
3. **Downstream Pull (Delta Fetch)**:
   - **Catalog Pull** (runs even in guest mode when online): Queries `holidays` & `regional_festivals` where `updated_at > sync_state.last_catalog_sync_at`.
   - **User Pull** (authenticated only): Queries user tables where `updated_at > sync_state.last_user_sync_at` (including `deleted_at IS NOT NULL` tombstones).
4. **Conflict Resolution Policy**:
   - **Official Holiday / Festival Catalog**: **Server-Wins** (authoritative government data updates local cache).
   - **User Data (Events, Tasks, Milestones, Leave Plans, Profiles)**: **Version + Last-Write-Wins (UTC `updated_at`)** — if a local record still has `sync_status = 'pending'` and is newer than the server row, local wins and pushes; otherwise newer server state updates SQLite cleanly.

---

## 9. Scalable Folder Structure (`Source-Code/`)

| Directory | Responsibility |
| :--- | :--- |
| `app/` | Expo Router file-based routes, layouts, tab bars, and modal screens |
| `components/` | Reusable UI primitives (`ui/`) and shared composite calendar/holiday components |
| `features/` | Self-contained feature slices (calendar, holidays, planner, events, tasks, regional, analytics, settings) |
| `hooks/` | Custom React hooks bridging UI components to services, database queries, and device APIs |
| `services/` | Domain engines (holiday, long-weekend, Tamil calendar, leave planner, notifications, sync, Supabase API) |
| `database/` | Expo SQLite client, schema migrations, bundled holiday seeders, and typed repositories |
| `contexts/` | React Context providers (Theme, Auth, Localization, Database readiness, Sync/Network status) |
| `constants/` | Design tokens, routes, Tamil month names, holiday category configs, weekend policies, and app defaults |
| `types/` | Shared TypeScript interfaces, union types, navigation params, and database/API DTOs |
| `utils/` | Pure stateless helpers (date math, ICS formatting, text search normalization, validation) |
| `asserts/` | Runtime invariant assertions, schema/type guards, and defensive contract validators |
| `localization/` | `i18next` initialization, English (`en`) and Tamil (`ta`) translation resources, and locale formatters |
| `tests/` | Unit, repository, integration, and component test suites (`jest-expo` + RNTL) |
| `docs/` | Architecture specification (`ARCHITECTURE.md`) and database ER diagrams (`DATABASE_ERD.md`) |
| `supabase/` | PostgreSQL migrations, RLS policies, and reference seed SQL scripts |
| `assets/` | App icons, splash artwork, and bundled Tamil/UI font files |
