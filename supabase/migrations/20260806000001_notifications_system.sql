-- ============================================================
-- NOTIFICATIONS SYSTEM
-- ============================================================

-- ============================================================
-- 1. NOTIFICATIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'system_announcement',
  channel text NOT NULL DEFAULT 'in_app',
  title text NOT NULL,
  message text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  sent_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications(user_id, is_read) WHERE is_read = false;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS read_policy ON public.notifications;
DROP POLICY IF EXISTS write_policy ON public.notifications;

CREATE POLICY read_policy ON public.notifications
  FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id());

CREATE POLICY write_policy ON public.notifications
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

-- ============================================================
-- 2. NOTIFICATION PREFERENCES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email_enabled boolean NOT NULL DEFAULT true,
  sms_enabled boolean NOT NULL DEFAULT false,
  whatsapp_enabled boolean NOT NULL DEFAULT false,
  in_app_enabled boolean NOT NULL DEFAULT true,
  leave_submitted boolean NOT NULL DEFAULT true,
  leave_approved boolean NOT NULL DEFAULT true,
  leave_rejected boolean NOT NULL DEFAULT true,
  leave_cancelled boolean NOT NULL DEFAULT true,
  policy_updated boolean NOT NULL DEFAULT true,
  balance_expiring boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(company_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_notification_preferences_user ON public.notification_preferences(company_id, user_id);

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS read_policy ON public.notification_preferences;
DROP POLICY IF EXISTS write_policy ON public.notification_preferences;

CREATE POLICY read_policy ON public.notification_preferences
  FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id());

CREATE POLICY write_policy ON public.notification_preferences
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

-- ============================================================
-- 3. TRIGGERS
-- ============================================================
CREATE TRIGGER update_notification_preferences_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- 4. GRANTS
-- ============================================================
GRANT ALL ON public.notifications TO service_role;
GRANT ALL ON public.notification_preferences TO service_role;
