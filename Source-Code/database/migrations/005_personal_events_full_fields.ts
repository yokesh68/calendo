export const MIGRATION_005_SQL = `
ALTER TABLE personal_events ADD COLUMN end_date TEXT;
ALTER TABLE personal_events ADD COLUMN reminder_minutes INTEGER;
ALTER TABLE personal_events ADD COLUMN repeat_frequency TEXT NOT NULL DEFAULT 'none';

UPDATE personal_events
SET end_date = start_date
WHERE end_date IS NULL;

CREATE INDEX IF NOT EXISTS idx_events_user_range
  ON personal_events(user_id, start_date, end_date, deleted_at);
`;
