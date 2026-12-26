export const MIGRATION_006_SQL = `
CREATE TABLE IF NOT EXISTS holiday_plans (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  anchor_holiday_id TEXT,
  template_id TEXT,
  title TEXT NOT NULL,
  description TEXT,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'medium',
  color_hex TEXT NOT NULL DEFAULT '#2563EB',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS plan_items (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  item_type TEXT NOT NULL DEFAULT 'task',
  title TEXT NOT NULL,
  notes TEXT,
  target_date TEXT,
  priority TEXT NOT NULL DEFAULT 'medium',
  is_completed INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS plan_reminders (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  label TEXT NOT NULL,
  remind_date TEXT NOT NULL,
  remind_time TEXT NOT NULL DEFAULT '09:00',
  lead_days INTEGER NOT NULL DEFAULT 1,
  is_enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_holiday_plans_user_dates
  ON holiday_plans(user_id, start_date, deleted_at);

CREATE INDEX IF NOT EXISTS idx_plan_items_plan
  ON plan_items(plan_id, item_type, deleted_at);

CREATE INDEX IF NOT EXISTS idx_plan_reminders_plan
  ON plan_reminders(plan_id, deleted_at);
`;
