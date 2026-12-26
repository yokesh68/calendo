export const INITIAL_SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS states (
  code TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ta TEXT NOT NULL,
  country_code TEXT NOT NULL DEFAULT 'IN',
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS holidays (
  id TEXT PRIMARY KEY,
  state_code TEXT NOT NULL,
  holiday_date TEXT NOT NULL,
  year INTEGER NOT NULL,
  title_en TEXT NOT NULL,
  title_ta TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_ta TEXT NOT NULL,
  category TEXT NOT NULL,
  scope TEXT NOT NULL,
  is_gazetted INTEGER NOT NULL DEFAULT 0,
  is_restricted INTEGER NOT NULL DEFAULT 0,
  is_bank_holiday INTEGER NOT NULL DEFAULT 0,
  go_reference TEXT,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (state_code) REFERENCES states(code)
);

CREATE TABLE IF NOT EXISTS personal_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  linked_holiday_id TEXT,
  title TEXT NOT NULL,
  notes TEXT,
  location TEXT,
  category TEXT NOT NULL DEFAULT 'personal',
  color_hex TEXT NOT NULL DEFAULT '#2563EB',
  start_date TEXT NOT NULL,
  start_time TEXT,
  end_time TEXT,
  is_all_day INTEGER NOT NULL DEFAULT 1,
  sync_status TEXT NOT NULL DEFAULT 'pending',
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  linked_holiday_id TEXT,
  linked_event_id TEXT,
  title TEXT NOT NULL,
  notes TEXT,
  priority TEXT NOT NULL DEFAULT 'medium',
  due_date TEXT,
  due_time TEXT,
  is_completed INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  sync_status TEXT NOT NULL DEFAULT 'pending',
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_outbox (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  retry_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_holidays_year_state_date
  ON holidays(year, state_code, holiday_date);

CREATE INDEX IF NOT EXISTS idx_events_user_date
  ON personal_events(user_id, start_date, deleted_at);

CREATE INDEX IF NOT EXISTS idx_tasks_user_completed_due
  ON tasks(user_id, is_completed, due_date, deleted_at);
`;
