-- CALENDO Supabase PostgreSQL Schema (Phase 7)
-- Authoritative Holiday Data Model, Verification Provenance, and Annual Dataset Releases

CREATE TYPE holiday_category_enum AS ENUM (
  'national',
  'state',
  'regional',
  'restricted',
  'optional',
  'public',
  'gazetted',
  'bank',
  'observance',
  'festival'
);

CREATE TYPE holiday_scope_enum AS ENUM ('national', 'state', 'regional');

CREATE TYPE verification_status_enum AS ENUM ('verified', 'provisional', 'unverified');

CREATE TABLE IF NOT EXISTS public.states (
  code TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ta TEXT NOT NULL,
  country_code TEXT NOT NULL DEFAULT 'IN',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.holidays (
  id TEXT PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_ta TEXT NOT NULL,
  holiday_date DATE NOT NULL,
  year INTEGER NOT NULL CHECK (year = EXTRACT(YEAR FROM holiday_date)::INTEGER),
  country_code TEXT NOT NULL DEFAULT 'IN',
  state_code TEXT NOT NULL REFERENCES public.states(code),
  district TEXT,
  category holiday_category_enum NOT NULL,
  scope holiday_scope_enum NOT NULL,
  description_en TEXT NOT NULL,
  description_ta TEXT NOT NULL,
  official_notification_url TEXT,
  source_organization TEXT,
  publication_date DATE,
  verification_status verification_status_enum NOT NULL DEFAULT 'unverified',
  is_gazetted BOOLEAN NOT NULL DEFAULT FALSE,
  is_restricted BOOLEAN NOT NULL DEFAULT FALSE,
  is_optional BOOLEAN NOT NULL DEFAULT FALSE,
  is_bank_holiday BOOLEAN NOT NULL DEFAULT FALSE,
  go_reference TEXT,
  dataset_version TEXT NOT NULL DEFAULT '2026.1',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.holiday_dataset_releases (
  id TEXT PRIMARY KEY,
  year INTEGER NOT NULL,
  state_code TEXT NOT NULL REFERENCES public.states(code),
  version TEXT NOT NULL,
  source_organization TEXT NOT NULL,
  official_notification_url TEXT NOT NULL,
  publication_date DATE NOT NULL,
  record_count INTEGER NOT NULL DEFAULT 0,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pg_holidays_year_state_date
  ON public.holidays(year, state_code, holiday_date);

CREATE INDEX IF NOT EXISTS idx_pg_holidays_verification
  ON public.holidays(verification_status, category);

-- Public read-only access for guest browsing (no login required)
ALTER TABLE public.states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holiday_dataset_releases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read states"
  ON public.states FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY "Public read holidays"
  ON public.holidays FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY "Public read dataset releases"
  ON public.holiday_dataset_releases FOR SELECT
  TO anon, authenticated
  USING (TRUE);
