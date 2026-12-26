-- CALENDO Supabase PostgreSQL Administration, Protected Publishing & Audit Trail (Phase 8)

CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.holiday_years (
  year INTEGER PRIMARY KEY,
  label TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.holiday_categories (
  key TEXT PRIMARY KEY,
  label_en TEXT NOT NULL,
  label_ta TEXT NOT NULL,
  color_hex TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.holiday_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('holiday', 'dataset', 'state', 'year', 'category')),
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('create', 'update', 'delete', 'verify', 'import', 'state_upsert', 'year_upsert', 'category_upsert')),
  actor_id UUID NOT NULL,
  actor_email TEXT,
  reason TEXT NOT NULL,
  before_json JSONB,
  after_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pg_audit_created
  ON public.holiday_audit_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_pg_audit_entity
  ON public.holiday_audit_logs(entity_type, entity_id);

-- Security-definer helper verifying current authenticated user is an authorized Calendo admin
CREATE OR REPLACE FUNCTION public.is_calendo_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.user_id = auth.uid()
      AND au.is_active = TRUE
  )
  OR COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', FALSE);
$$;

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holiday_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holiday_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holiday_audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read-only access for reference years & categories (supports Guest browsing)
CREATE POLICY "Public read holiday years"
  ON public.holiday_years FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY "Public read holiday categories"
  ON public.holiday_categories FOR SELECT
  TO anon, authenticated
  USING (TRUE);

-- Admin-only write access across all official holiday catalog tables
CREATE POLICY "Admin insert holidays"
  ON public.holidays FOR INSERT
  TO authenticated
  WITH CHECK (public.is_calendo_admin());

CREATE POLICY "Admin update holidays"
  ON public.holidays FOR UPDATE
  TO authenticated
  USING (public.is_calendo_admin())
  WITH CHECK (public.is_calendo_admin());

CREATE POLICY "Admin delete holidays"
  ON public.holidays FOR DELETE
  TO authenticated
  USING (public.is_calendo_admin());

CREATE POLICY "Admin manage states"
  ON public.states FOR ALL
  TO authenticated
  USING (public.is_calendo_admin())
  WITH CHECK (public.is_calendo_admin());

CREATE POLICY "Admin manage years"
  ON public.holiday_years FOR ALL
  TO authenticated
  USING (public.is_calendo_admin())
  WITH CHECK (public.is_calendo_admin());

CREATE POLICY "Admin manage categories"
  ON public.holiday_categories FOR ALL
  TO authenticated
  USING (public.is_calendo_admin())
  WITH CHECK (public.is_calendo_admin());

CREATE POLICY "Admin manage dataset releases"
  ON public.holiday_dataset_releases FOR ALL
  TO authenticated
  USING (public.is_calendo_admin())
  WITH CHECK (public.is_calendo_admin());

-- Immutable audit trail: only authorized admins can view or append; updates/deletes denied
CREATE POLICY "Admin read audit logs"
  ON public.holiday_audit_logs FOR SELECT
  TO authenticated
  USING (public.is_calendo_admin());

CREATE POLICY "Admin append audit logs"
  ON public.holiday_audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_calendo_admin());

CREATE POLICY "Admin read self admin_users"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_calendo_admin());
