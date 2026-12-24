# CALENDO — Database Relationship Diagrams & Schema Specification

Calendo maintains structural parity between **Supabase PostgreSQL** (cloud source of truth) and **Expo SQLite (`calendo.db`)** (offline-first runtime database).

---

## 1. Entity-Relationship Diagram (Cloud PostgreSQL & Local SQLite)

```mermaid
erDiagram
    STATES ||--o{ HOLIDAYS : "has_state_holidays"
    STATES ||--o{ REGIONAL_FESTIVALS : "hosts_festivals"
    STATES ||--o{ USER_PROFILES : "default_state"

    HOLIDAYS ||--o{ HOLIDAY_BOOKMARKS : "bookmarked_by"
    HOLIDAYS ||--o{ LEAVE_PLANS : "anchored_to"
    HOLIDAYS ||--o{ PERSONAL_EVENTS : "linked_holiday"
    HOLIDAYS ||--o{ TASKS : "related_holiday"

    USER_PROFILES ||--o{ PERSONAL_EVENTS : "owns"
    USER_PROFILES ||--o{ TASKS : "owns"
    USER_PROFILES ||--o{ MILESTONES : "owns"
    USER_PROFILES ||--o{ LEAVE_PLANS : "owns"
    USER_PROFILES ||--o{ HOLIDAY_BOOKMARKS : "owns"
    USER_PROFILES ||--o{ REMINDER_PREFERENCES : "configures"

    MILESTONES ||--o{ MILESTONE_ITEMS : "contains"
    MILESTONES ||--o{ TASKS : "tracks"
    PERSONAL_EVENTS ||--o{ TASKS : "spawns_tasks"

    SYNC_OUTBOX {
        text id PK
        text entity_type
        text entity_id
        text operation
        text payload_json
        integer retry_count
        text last_error
        text created_at
    }

    STATES {
        text code PK
        text name_en
        text name_ta
        text country_code
        boolean is_active
        text updated_at
    }

    HOLIDAYS {
        text id PK
        text state_code FK
        text holiday_date
        integer year
        text title_en
        text title_ta
        text description_en
        text description_ta
        text category
        text scope
        boolean is_gazetted
        boolean is_restricted
        boolean is_bank_holiday
        text go_reference
        text tamil_month_en
        text tamil_month_ta
        integer tamil_day
        text source_url
        text updated_at
    }

    REGIONAL_FESTIVALS {
        text id PK
        text state_code FK
        text district_en
        text district_ta
        text start_date
        text end_date
        text title_en
        text title_ta
        text significance_en
        text significance_ta
        text traditions_en
        text traditions_ta
        text updated_at
    }

    PANCHANG_DAILY {
        text date PK
        text tamil_year_en
        text tamil_year_ta
        text tamil_month_en
        text tamil_month_ta
        integer tamil_day
        text weekday_ta
        text tithi_en
        text tithi_ta
        text nakshatra_en
        text nakshatra_ta
        text rahu_kalam
        text yamagandam
        text kuligai
        text sunrise
        text sunset
        text special_day_tag
        text updated_at
    }

    USER_PROFILES {
        text id PK
        text display_name
        text email
        text preferred_language
        text theme_mode
        text state_code FK
        text district
        text weekend_policy
        integer annual_cl_quota
        integer annual_el_quota
        integer annual_rl_quota
        boolean is_guest
        text sync_status
        integer version
        text updated_at
    }

    PERSONAL_EVENTS {
        text id PK
        text user_id FK
        text linked_holiday_id FK
        text title
        text notes
        text location
        text category
        text color_hex
        text start_at
        text end_at
        boolean is_all_day
        text recurrence_rule
        integer reminder_minutes
        text sync_status
        integer version
        text deleted_at
        text created_at
        text updated_at
    }

    MILESTONES {
        text id PK
        text user_id FK
        text title
        text description
        text target_date
        text category
        text status
        text sync_status
        integer version
        text deleted_at
        text created_at
        text updated_at
    }

    MILESTONE_ITEMS {
        text id PK
        text milestone_id FK
        text user_id FK
        text title
        boolean is_completed
        integer sort_order
        text sync_status
        integer version
        text deleted_at
        text updated_at
    }

    TASKS {
        text id PK
        text user_id FK
        text milestone_id FK
        text linked_event_id FK
        text linked_holiday_id FK
        text title
        text notes
        text priority
        text due_date
        text due_time
        boolean is_completed
        text completed_at
        boolean rollover_enabled
        integer reminder_minutes
        text sync_status
        integer version
        text deleted_at
        text created_at
        text updated_at
    }

    LEAVE_PLANS {
        text id PK
        text user_id FK
        text anchor_holiday_id FK
        text title
        text leave_type
        text start_date
        text end_date
        integer leave_days_used
        integer total_days_off
        text status
        text notes
        text sync_status
        integer version
        text deleted_at
        text created_at
        text updated_at
    }

    HOLIDAY_BOOKMARKS {
        text id PK
        text user_id FK
        text holiday_id FK
        text note
        text sync_status
        text deleted_at
        text created_at
        text updated_at
    }

    REMINDER_PREFERENCES {
        text id PK
        text user_id FK
        boolean holidays_enabled
        integer holiday_lead_days
        text holiday_notify_time
        boolean events_enabled
        boolean tasks_enabled
        boolean quiet_hours_enabled
        text quiet_start
        text quiet_end
        text sync_status
        text updated_at
    }

    SCHEDULED_NOTIFICATIONS {
        text id PK
        text entity_type
        text entity_id
        text expo_notification_id
        text scheduled_for
        text locale
        text created_at
    }
```

---

## 2. Table Ownership, Sync & Security Matrix

| Table | Stored In | Ownership / RLS | Sync Direction | Conflict Policy |
| :--- | :--- | :--- | :--- | :--- |
| `states` | Postgres + SQLite | Public read-only | Server → Client | Server-Wins |
| `holidays` | Postgres + SQLite | Public read-only | Server → Client | Server-Wins |
| `regional_festivals` | Postgres + SQLite | Public read-only | Server → Client | Server-Wins |
| `panchang_daily` | Postgres + SQLite | Public read-only | Server → Client | Server-Wins |
| `user_profiles` | Postgres + SQLite | `auth.uid() = id` | Bidirectional | Version + Last-Write-Wins |
| `personal_events` | Postgres + SQLite | `auth.uid() = user_id` | Bidirectional | Version + Last-Write-Wins |
| `tasks` | Postgres + SQLite | `auth.uid() = user_id` | Bidirectional | Version + Last-Write-Wins |
| `milestones` | Postgres + SQLite | `auth.uid() = user_id` | Bidirectional | Version + Last-Write-Wins |
| `milestone_items` | Postgres + SQLite | `auth.uid() = user_id` | Bidirectional | Version + Last-Write-Wins |
| `leave_plans` | Postgres + SQLite | `auth.uid() = user_id` | Bidirectional | Version + Last-Write-Wins |
| `holiday_bookmarks` | Postgres + SQLite | `auth.uid() = user_id` | Bidirectional | Version + Last-Write-Wins |
| `reminder_preferences` | Postgres + SQLite | `auth.uid() = user_id` | Bidirectional | Version + Last-Write-Wins |
| `sync_outbox` | SQLite only | Local device only | Local queue | FIFO Drain |
| `scheduled_notifications` | SQLite only | Local device only | Local OS index | Reconciled locally |
| `sync_state` | SQLite only | Local device only | Local watermarks | Timestamp cursor |

---

## 3. Key Indexes & Enumerations

### Core Enumerations
- `holiday_category`: `'public' | 'gazetted' | 'restricted' | 'bank' | 'observance' | 'festival'`
- `holiday_scope`: `'national' | 'state' | 'regional'`
- `weekend_policy`: `'sat_sun' | 'second_fourth_sat_sun' | 'sun_only'`
- `leave_type`: `'CL' | 'EL' | 'RL' | 'SL' | 'COMP_OFF' | 'UNPAID'`
- `task_priority`: `'low' | 'medium' | 'high'`
- `sync_status`: `'synced' | 'pending' | 'failed'`

### Critical Indexes
- `idx_holidays_year_state_date` ON `holidays(year, state_code, holiday_date)`
- `idx_holidays_category` ON `holidays(category, scope)`
- `idx_events_user_range` ON `personal_events(user_id, start_at, end_at, deleted_at)`
- `idx_tasks_user_due` ON `tasks(user_id, is_completed, due_date, deleted_at)`
- `idx_leave_plans_user_dates` ON `leave_plans(user_id, start_date, end_date, deleted_at)`
- `idx_outbox_created` ON `sync_outbox(created_at)`
