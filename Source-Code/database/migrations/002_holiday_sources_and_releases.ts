export const MIGRATION_002_SQL = `
ALTER TABLE holidays ADD COLUMN country_code TEXT NOT NULL DEFAULT 'IN';
ALTER TABLE holidays ADD COLUMN district TEXT;
ALTER TABLE holidays ADD COLUMN official_notification_url TEXT;
ALTER TABLE holidays ADD COLUMN source_organization TEXT;
ALTER TABLE holidays ADD COLUMN publication_date TEXT;
ALTER TABLE holidays ADD COLUMN verification_status TEXT NOT NULL DEFAULT 'unverified';
ALTER TABLE holidays ADD COLUMN is_optional INTEGER NOT NULL DEFAULT 0;
ALTER TABLE holidays ADD COLUMN dataset_version TEXT NOT NULL DEFAULT '2026.1';

CREATE TABLE IF NOT EXISTS holiday_dataset_releases (
  id TEXT PRIMARY KEY,
  year INTEGER NOT NULL,
  state_code TEXT NOT NULL,
  version TEXT NOT NULL,
  source_organization TEXT NOT NULL,
  official_notification_url TEXT NOT NULL,
  publication_date TEXT NOT NULL,
  record_count INTEGER NOT NULL DEFAULT 0,
  applied_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_holidays_verification_category
  ON holidays(verification_status, category, year);
`;
