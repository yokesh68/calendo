# Changelog

All notable commit-by-commit progressions for this project are documented in this file (most recent first).

---

## [81d13f6] - 2026-12-26 15:47:28 IST

- **Progression**: `9643742` --> `f45a41b` --> `81d13f6`
- **Old Commit Hash**: `9643742` (changelog commit: `f45a41b`)
- **New Commit Hash**: `81d13f6`
- **Timestamp (IST)**: `2026-12-26 15:47:28 IST`
- **Commit Message**: `feat(phase-13): build Smart Holiday Planner with templates, tasks, milestones, reminders, timeline and calendar views`

### Progression Summary
Added SQLite migration 006 and plannerRepository for holiday plans, tasks, milestones, reminders, and automatic completion percentage tracking.
Created SmartPlannerService with 5 built-in templates (Pongal, Summer Vacation, Family Holiday, Festival Preparation, Personal Holiday) plus PlanTemplatesBar, PlanFormSheet, PlanDetailWorkspace, PlanTimelineView, and PlanCalendarView.
Wired SmartHolidayPlanner into My Plans tab and integrated active plan spans into calendarEngineService and InteractiveCalendar (21/21 suites, 52/52 tests passing).

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-26__15-03-50.log.
Log captures typing the Phase 13 Smart Holiday Planner requirements, 5 plan templates, calendar and timeline views, and commit.

---

## [9643742] - 2026-12-26 15:26:56 IST

- **Progression**: `3c67566` --> `686e463` --> `9643742`
- **Old Commit Hash**: `3c67566` (changelog commit: `686e463`)
- **New Commit Hash**: `9643742`
- **Timestamp (IST)**: `2026-12-26 15:26:56 IST`
- **Commit Message**: `feat(phase-12): implement 11-field Personal Events CRUD, recurrence, search, and calendar management`

### Progression Summary
Added SQLite migration 005 and updated PersonalEventRecord types and eventRepository for all 11 event fields, soft delete, and duplication.
Built EventFormSheet, EventDetailSheet, and PersonalEventsManager in My Plans with search, category filter, and InteractiveCalendar integration.
Enforced strict separation from official holiday records across schema, services, and UI, verified with 19/19 suites and 48/48 tests passing.

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-26__15-03-50.log.
Log captures typing the Phase 12 personal events and calendar management prompt with all 11 event fields, CRUD actions, holiday separation, and commit.

---

## [3c67566] - 2026-12-26 15:10:05 IST

- **Progression**: `9f3dc24` --> `f9280dd` --> `3c67566`
- **Old Commit Hash**: `9f3dc24` (changelog commit: `f9280dd`)
- **New Commit Hash**: `3c67566`
- **Timestamp (IST)**: `2026-12-26 15:10:05 IST`
- **Commit Message**: `feat(phase-11): build timezone-safe Interactive Calendar Engine with Month/Week/Day/Year views`

### Progression Summary
Built timezone-safe civil date utilities (calendarDateUtils.ts) and calendarEngineService.ts for Month, Week, Day, and Year views.
Upgraded DayCell and CalendarLegend with holiday dots, multi-event colors, and task indicator badges.
Built InteractiveCalendar with Today jump, date selection, multi-color event/task creation, Event Detail Preview, and tests (45/45 passing).

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-26__15-03-50.log and 2026-12-26__14-39-09.log.
Logs capture typing the Phase 11 detail preview, timezone-safe date calculation requirements, cont, and commit.

---

## [9f3dc24] - 2026-12-26 12:24:31 IST

- **Progression**: `eeb3681` --> `b8a1aa5` --> `9f3dc24`
- **Old Commit Hash**: `eeb3681` (changelog commit: `b8a1aa5`)
- **New Commit Hash**: `9f3dc24`
- **Timestamp (IST)**: `2026-12-26 12:24:31 IST`
- **Commit Message**: `feat(phase-10): add Holiday Details page with favorites, plans, reminders, share, and calendar view`

### Progression Summary
Built HolidayDetailView (/holiday/[id]) displaying name, date, weekday, category, applicable state, description, official source, verification status, last updated date, and non-government disclaimer.
Added SQLite migration 004 and holidayActionsRepository for Favorites, Create Personal Plan, and Add Reminder, plus Share and View in Calendar actions.
Wired deep calendar highlighting and holiday detail links from Home and Directory (15/15 suites, 41/41 tests passing).

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-26__12-05-31.log (last updated 12:10:20 IST, covering Phase 9).
No new keylogger log entries were recorded after 12:10:20 IST for this Phase 10 session.

---

## [eeb3681] - 2026-12-26 12:13:39 IST

- **Progression**: `c746676` --> `eae9fe5` --> `eeb3681`
- **Old Commit Hash**: `c746676` (changelog commit: `eae9fe5`)
- **New Commit Hash**: `eeb3681`
- **Timestamp (IST)**: `2026-12-26 12:13:39 IST`
- **Commit Message**: `feat(phase-9): build complete government holiday directory with multi-filters, sorting, and grouped views`

### Progression Summary
Built HolidayDirectoryService supporting search, year, state, month, category (national/state/public/regional/restricted/optional/bank), and 4 sort modes.
Upgraded HolidaysDirectory UI with Live View vs Grouped Monthly View and full cards (date, bilingual name, category, applicable region, verification status).
Verified all 13 Jest suites (38/38 tests passing) and tsc --noEmit (0 errors).

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-26__12-05-31.log.
Log records typing the Phase 9 holiday directory requirements (filters, sorting, live/grouped monthly views, card fields, verification status) and commit.

---

## [c746676] - 2026-12-26 12:03:29 IST

- **Progression**: `f49b1c3` --> `0ed9b25` --> `c746676`
- **Old Commit Hash**: `f49b1c3` (changelog commit: `0ed9b25`)
- **New Commit Hash**: `c746676`
- **Timestamp (IST)**: `2026-12-26 12:03:29 IST`
- **Commit Message**: `feat(phase-8): add protected holiday admin backend, imports, verification, and audit history`

### Progression Summary
Built protected holiday administration backend and Supabase RLS (is_calendo_admin) restricting official holiday writes to authorized admins.
Implemented holiday CRUD, duplicate detection, source verification, year/state/category management, JSON/CSV import, and immutable audit logs.
Added protected HolidayAdminConsole UI (403 gate for non-admins) and verified all 12 test suites (34/34 passing).

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-26__11-00-00.log (665 bytes).
Log records typing the Phase 8 holiday administration prompt (creation, editing, deletion, year management) in VS Code.

---

## [f49b1c3] - 2026-12-26 11:50:26 IST

- **Progression**: `5fc0eec` --> `162f9b2` --> `f49b1c3`
- **Old Commit Hash**: `5fc0eec` (changelog commit: `162f9b2`)
- **New Commit Hash**: `f49b1c3`
- **Timestamp (IST)**: `2026-12-26 11:50:26 IST`
- **Commit Message**: `feat(phase-7): add authoritative holiday provenance model, annual updates, and directory`

### Progression Summary
Upgraded HolidayRecord with source org, official notification URL, publication date, verification status, and dataset versioning.
Added strict date/provenance guards (holidayAsserts.ts), SQLite migration 002, Supabase Postgres schema, and annual dataset update service.
Built SQLite-backed HolidaysDirectory UI distinguishing verified, provisional, and unverified holidays (29/29 tests passing).

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-26__11-00-00.log.
Log records typing the Phase 7 authoritative source, date-safety, verification distinction, annual update requirements, and commit command.

---

## [5fc0eec] - 2026-12-26 10:48:33 IST

- **Progression**: `56260fd` --> `92ee49d` --> `5fc0eec`
- **Old Commit Hash**: `56260fd` (changelog commit: `92ee49d`)
- **New Commit Hash**: `5fc0eec`
- **Timestamp (IST)**: `2026-12-26 10:48:33 IST`
- **Commit Message**: `feat(phase-6): build real-data Home Dashboard backed by Expo SQLite`

### Progression Summary
Installed expo-sqlite, created calendo.db schema/repositories, and seeded verified 2026-2027 Tamil Nadu and Central Govt holidays.
Built DashboardService and HomeDashboard showing real KPIs, holiday countdown, monthly overview, events, task progress, and recommendations.
Added Quick-Add Event and Quick-Add Task BottomSheets plus unit/integration tests (24/24 passing).

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-26__10-08-56.log.
Log records typing the Phase 6 Home Dashboard specification (real-data stats, countdown, monthly overview, quick actions, recommendations) and commit.

---

## [56260fd] - 2026-12-26 10:12:33 IST

- **Progression**: `3db88d9` --> `a35e7d6` --> `56260fd`
- **Old Commit Hash**: `3db88d9` (changelog commit: `a35e7d6`)
- **New Commit Hash**: `56260fd`
- **Timestamp (IST)**: `2026-12-26 10:12:33 IST`
- **Commit Message**: `feat(phase-5): add 5-tab navigation, guest mode, optional auth, and profile`

### Progression Summary
Implemented 5-tab Expo Router navigation (Home, Calendar, Holidays, My Plans, Profile) with open Guest Mode holiday browsing.
Added SecureStore-backed Supabase Auth service (optional login, register, forgot password, logout) and AuthContext session management.
Built editable Profile preferences, optional account synchronization toggle, and unit/integration tests (21/21 passing).

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-26__10-08-56.log (records typing commit) and 2026-12-26__09-42-42.log.
Logs capture the Phase 5 prompt for 5-tab navigation, guest mode, optional auth, profile, and sync requirements in VS Code.

---

## [3db88d9] - 2026-12-24 23:30:19 IST

- **Progression**: `7dc9035` --> `81ceb45` --> `3db88d9`
- **Old Commit Hash**: `7dc9035` (changelog commit: `81ceb45`)
- **New Commit Hash**: `3db88d9`
- **Timestamp (IST)**: `2026-12-24 23:30:19 IST`
- **Commit Message**: `feat(phase-4): add Calendo logo, splash screen, welcome, and 3-step onboarding`

### Progression Summary
Generated original Calendo app icons and built CalendoLogo plus animated CalendoSplash screen with expo-splash-screen.
Implemented WelcomeScreen and 3-step OnboardingFlow with Skip, Previous, Next, and Get Started navigation.
Added AsyncStorage onboarding persistence, Expo Router entry/tab wiring, and unit/integration tests (15/15 passing).

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-24__23-09-27.log (1,111 bytes).
Log records typing the Phase 4 splash/onboarding requirements and commit command in VS Code, matching the committed deliverables.

---

## [7dc9035] - 2026-12-24 23:18:16 IST

- **Progression**: `172ddb2` --> `a84cbe2` --> `7dc9035`
- **Old Commit Hash**: `172ddb2` (changelog commit: `a84cbe2`)
- **New Commit Hash**: `7dc9035`
- **Timestamp (IST)**: `2026-12-24 23:18:16 IST`
- **Commit Message**: `feat(phase-3): implement Calendo design system, themes, and UI components`

### Progression Summary
Initialized Expo 58 + TypeScript base and configured Light/Dark themes with exact Calendo brand tokens.
Built typography, spacing, radius tokens plus reusable Card, Button, Input, Modal, BottomSheet, Calendar, and Navigation components.
Added unit and RNTL component tests (tsc --noEmit 0 errors; 9/9 Jest tests passing) and updated DEVELOPMENT_PROGRESS.md.

### Keylogger Report
Newest log 2026-12-24__23-09-27.log records typing commit in VS Code on DEVELOPMENT_PROGRESS.md.
Prior session log 2026-12-24__22-15-55.log (4.15 KB) records the Phase 3 prompt specifying the exact Calendo brand palette and component list.

---

## [172ddb2] - 2026-12-24 22:38:37 IST

- **Progression**: `3e8b28d` --> `d1e3e90` --> `172ddb2`
- **Old Commit Hash**: `3e8b28d` (changelog commit: `d1e3e90`)
- **New Commit Hash**: `172ddb2`
- **Timestamp (IST)**: `2026-12-24 22:38:37 IST`
- **Commit Message**: `docs(phase-2): design system architecture, ERD, and scalable folder structure`

### Progression Summary
Designed all 8 Calendo architecture layers in Source-Code/docs/ARCHITECTURE.md.
Created relational database ERDs and table/sync specs in Source-Code/docs/DATABASE_ERD.md.
Scaffolded the 13-module folder structure and updated Source-Code/DEVELOPMENT_PROGRESS.md for Phase 2.

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-24__22-15-55.log (0 bytes, empty).
No keystrokes were recorded in the keylog for this session.

---

## [3e8b28d] - 2026-12-24 22:27:32 IST

- **Progression**: `0bc95d4` --> `3e8b28d`
- **Old Commit Hash**: `0bc95d4`
- **New Commit Hash**: `3e8b28d`
- **Timestamp (IST)**: `2026-12-24 22:27:32 IST`
- **Commit Message**: `docs(phase-1): add project audit, product spec, and 25-phase plan`

### Progression Summary
Completed Phase 1 project audit of the Common-Template repository, host toolchain, and Git configuration.
Researched Google Calendar, GoI/Tamil Nadu calendars, timeanddate, Drik Panchang, and Utsav patterns.
Added Source-Code/DEVELOPMENT_PROGRESS.md with Calendo product specification, tech decisions, and 25-phase checklist.

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-24__22-15-55.log (0 bytes, empty).
No keystrokes were recorded in the keylog for this session.

---

## [a2b4a70] - 2026-12-10 23:51:22 IST

- **Progression**: `a46535e` --> `57bde24` --> `a2b4a70`
- **Old Commit Hash**: `a46535e`
- **New Commit Hash**: `a2b4a70`
- **Timestamp (IST)**: `2026-12-10 23:51:22 IST`
- **Commit Message**: `chore(template): single-copy agent layout and 5-step build prompt`

### Progression Summary
Removed the duplicate root .agents/, keylogger/ and .opencode/commands copies so setup/ is the single home for the agent.
Added a root opencode.json that registers the nested skill, loads setup/AGENTS.md and defines /commit from setup/COMMIT_COMMAND.md.
Renamed the app folder SRC/ to Source-Code/ and rewrote PROMPT.md as a five-step build plan with commit checkpoints, screenshots, APK and AAB output.
Deleted the 53.63 MB apk/app-release.apk artifact and repointed setup docs, SKILL.md and update_changelog.py to setup/ paths.

### Keylogger Report
setup/keylogger/Windows/logs/2026-12-10__22-20-26.log (6.8 KB) covers this session in VS Code on application-02.
It records the OpenCode chat asking which files matter, the request to stop duplicating the agent, and the SRC to Source-Code rename.
It also shows edits to PROMPT.md, README.md and COMMIT_COMMAND.md, plus typing /commit.
A newer log, 2026-12-10__23-00-00.log, is empty, and no root keylogger/ logs exist because that folder was removed.

---

## [a46535e] - 2026-12-10 22:34:40 IST

- **Progression**: `None (Initial Commit)` --> `a46535e`
- **Old Commit Hash**: `None (Initial Commit)`
- **New Commit Hash**: `a46535e`
- **Timestamp (IST)**: `2026-12-10 22:34:40 IST`
- **Commit Message**: `first commit on the opencode`

### Progression Summary
Added the commit-progression-changelog-builder skill and the /commit slash command.
Documented the mandatory two-commit changelog workflow in AGENTS.md and PROMPT.md.
Promoted the keylogger to keylogger/ with logs/.gitkeep tracked and binaries/logs ignored.
Captured the initial project template (docs, assets, APK) in the repository's first commit.

### Keylogger Report
keylogger/Windows/logs/ contains only .gitkeep; no promoted-keylogger .log exists for this session.
The active keylogger is klog_main.exe (pid 11636) running from setup/keylogger/Windows/, writing to setup logs.
Its newest log, 2026-12-10__22-20-26.log, records the VS Code edits and git add/commit typing behind this commit.
No root-path keylog matched this commit; start the promoted keylogger/Windows copy to populate that folder.

---
