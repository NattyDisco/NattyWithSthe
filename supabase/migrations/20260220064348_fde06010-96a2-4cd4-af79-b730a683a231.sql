
-- ============================================
-- COMPREHENSIVE SQL FOR HR/POS APPLICATION
-- ============================================

-- 1. ENABLE REQUIRED EXTENSIONS
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- 2. INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_documents_expiry ON public.documents (expiry_date);
CREATE INDEX IF NOT EXISTS idx_documents_user ON public.documents (user_id);
CREATE INDEX IF NOT EXISTS idx_attendance_employee ON public.attendance (employee_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON public.attendance (date);
CREATE INDEX IF NOT EXISTS idx_attendance_user_date ON public.attendance (user_id, date);
CREATE INDEX IF NOT EXISTS idx_leave_requests_employee ON public.leave_requests (employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_dates ON public.leave_requests (start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON public.leave_requests (status);
CREATE INDEX IF NOT EXISTS idx_tasks_user ON public.tasks (user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_due ON public.tasks (due_date);
CREATE INDEX IF NOT EXISTS idx_employees_user ON public.employees (user_id);
CREATE INDEX IF NOT EXISTS idx_announcements_user ON public.announcements (user_id);
CREATE INDEX IF NOT EXISTS idx_products_user ON public.products (user_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);

-- 3. STORAGE BUCKET & POLICIES (idempotent)
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- Drop existing storage policies if they exist, then recreate
DO $$
BEGIN
  DROP POLICY IF EXISTS "Users upload own docs" ON storage.objects;
  DROP POLICY IF EXISTS "Users view own docs" ON storage.objects;
  DROP POLICY IF EXISTS "Users delete own docs" ON storage.objects;
END $$;

CREATE POLICY "Users upload own docs" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users view own docs" ON storage.objects
FOR SELECT USING (
  bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users delete own docs" ON storage.objects
FOR DELETE USING (
  bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]
);

-- 4. CRON JOB: Check document expiry daily and invoke edge function
SELECT cron.schedule(
  'check-document-expiry',
  '0 8 * * *',
  $$
  SELECT net.http_post(
    url := 'https://rxltmoqzvqcwchrmzgaf.supabase.co/functions/v1/check-document-expiry',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ4bHRtb3F6dnFjd2Nocm16Z2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE0MDI4MjMsImV4cCI6MjA4Njk3ODgyM30.QFtNxu3TCfYGlObZiwUe-V7-2fDldKocytA_a8IT_gk'
    ),
    body := '{}'::jsonb
  );
  $$
);

-- 5. HELPER VIEW: Attendance summary per employee (useful for reports)
CREATE OR REPLACE VIEW public.attendance_summary AS
SELECT
  a.user_id,
  a.employee_id,
  e.name AS employee_name,
  COUNT(*) FILTER (WHERE a.status = 'P') AS days_present,
  COUNT(*) FILTER (WHERE a.status = 'A') AS days_absent,
  COUNT(*) FILTER (WHERE a.status = 'L') AS days_leave,
  COUNT(*) FILTER (WHERE a.status = 'H') AS days_holiday,
  COUNT(*) FILTER (WHERE a.status = 'HD') AS days_half_day,
  COUNT(*) AS total_records,
  MIN(a.date) AS first_record,
  MAX(a.date) AS last_record
FROM public.attendance a
JOIN public.employees e ON e.id = a.employee_id
GROUP BY a.user_id, a.employee_id, e.name;

-- RLS on the view (views inherit from base table RLS, but explicit policy helps)
-- Views don't need RLS directly; they use the underlying table's RLS.

-- 6. FUNCTION: Get attendance report for date range
CREATE OR REPLACE FUNCTION public.get_attendance_report(
  p_user_id uuid,
  p_employee_id uuid,
  p_start_date date,
  p_end_date date
)
RETURNS TABLE (
  days_present bigint,
  days_absent bigint,
  days_leave bigint,
  days_holiday bigint,
  days_half_day bigint,
  total_records bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COUNT(*) FILTER (WHERE status = 'P'),
    COUNT(*) FILTER (WHERE status = 'A'),
    COUNT(*) FILTER (WHERE status = 'L'),
    COUNT(*) FILTER (WHERE status = 'H'),
    COUNT(*) FILTER (WHERE status = 'HD'),
    COUNT(*)
  FROM public.attendance
  WHERE user_id = p_user_id
    AND employee_id = p_employee_id
    AND date BETWEEN p_start_date AND p_end_date;
$$;

-- 7. FUNCTION: Get expiring documents (for edge function use)
CREATE OR REPLACE FUNCTION public.get_expiring_documents(days_ahead int DEFAULT 10)
RETURNS TABLE (
  id uuid,
  name text,
  type text,
  expiry_date date,
  user_id uuid
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT d.id, d.name, d.type, d.expiry_date, d.user_id
  FROM public.documents d
  WHERE d.expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + (days_ahead || ' days')::interval)
  ORDER BY d.expiry_date ASC;
$$;
