export const MIGRATION_004_SQL = `
CREATE TABLE IF NOT EXISTS holiday_bookmarks (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  holiday_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  deleted_at TEXT,
  UNIQUE(user_id, holiday_id)
);

CREATE TABLE IF NOT EXISTS leave_plans (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  anchor_holiday_id TEXT,
  title TEXT NOT NULL,
  leave_type TEXT NOT NULL DEFAULT 'PERSONAL',
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS holiday_reminders (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  holiday_id TEXT NOT NULL,
  lead_days INTEGER NOT NULL,
  remind_date TEXT NOT NULL,
  remind_time TEXT NOT NULL DEFAULT '08:00',
  label TEXT NOT NULL,
  is_enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user_holiday
  ON holiday_bookmarks(user_id, holiday_id, deleted_at);

CREATE INDEX IF NOT EXISTS idx_leave_plans_anchor
  ON leave_plans(user_id, anchor_holiday_id, deleted_at);

CREATE INDEX IF NOT EXISTS idx_holiday_reminders_user
  ON holiday_reminders(user_id, holiday_id);
`;
