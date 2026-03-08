-- ============================================================
-- MALUTI BUSINESS MANAGEMENT SYSTEM
-- Full Database Schema, RLS, Functions & Triggers
-- Currency: Lesotho Maloti (LSL / M)
-- ============================================================

-- ============================================
-- 1. ENABLE EXTENSIONS
-- ============================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;


-- ============================================
-- 2. TABLES
-- ============================================

-- Profiles (auto-created on signup)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  display_name text,
  email text,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Employees
CREATE TABLE IF NOT EXISTS public.employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  department text NOT NULL,
  position text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  salary numeric NOT NULL DEFAULT 0,
  join_date date NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Attendance
CREATE TABLE IF NOT EXISTS public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL,
  status text NOT NULL DEFAULT 'P',
  created_at timestamptz DEFAULT now()
);

-- Leave Requests
CREATE TABLE IF NOT EXISTS public.leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL,
  employee_name text NOT NULL,
  type text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  reason text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

-- Documents
CREATE TABLE IF NOT EXISTS public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  type text NOT NULL,
  registered_date date NOT NULL,
  expiry_date date NOT NULL,
  file_url text,
  created_at timestamptz DEFAULT now()
);

-- Tasks
CREATE TABLE IF NOT EXISTS public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'general',
  priority text NOT NULL DEFAULT 'medium',
  completed boolean NOT NULL DEFAULT false,
  assigned_to text,
  due_date date,
  created_at timestamptz DEFAULT now()
);

-- Products (POS)
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  sku text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT '',
  price numeric NOT NULL DEFAULT 0,
  stock integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  content text NOT NULL,
  priority text NOT NULL DEFAULT 'normal',
  created_at timestamptz DEFAULT now()
);

-- User Settings
CREATE TABLE IF NOT EXISTS public.user_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  company_name text DEFAULT 'My Company',
  company_email text DEFAULT 'info@company.com',
  company_phone text DEFAULT '',
  currency text DEFAULT 'LSL',
  language text DEFAULT 'en',
  tax_rate numeric DEFAULT 15,
  email_notifications boolean DEFAULT true,
  doc_expiry_alerts boolean DEFAULT true,
  leave_notifications boolean DEFAULT true,
  dark_mode boolean DEFAULT false,
  receipt_footer text DEFAULT 'Thank you for your purchase!',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);


-- ============================================
-- 3. VIEWS
-- ============================================

-- Attendance Summary View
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


-- ============================================
-- 4. ROW-LEVEL SECURITY (RLS)
-- ============================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- Employees
CREATE POLICY "Users manage own employees" ON public.employees
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Attendance
CREATE POLICY "Users manage own attendance" ON public.attendance
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Leave Requests
CREATE POLICY "Users manage own leave requests" ON public.leave_requests
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Documents
CREATE POLICY "Users manage own documents" ON public.documents
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Tasks
CREATE POLICY "Users manage own tasks" ON public.tasks
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Products
CREATE POLICY "Users manage own products" ON public.products
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Announcements
CREATE POLICY "Users manage own announcements" ON public.announcements
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- User Settings
CREATE POLICY "Users manage own settings" ON public.user_settings
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);


-- ============================================
-- 5. FUNCTIONS
-- ============================================

-- 5.1 Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;

-- 5.2 Auto-create user settings on signup
CREATE OR REPLACE FUNCTION public.handle_new_user_settings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- 5.3 Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'public'
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 5.4 Attendance Report Function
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

-- 5.5 Expiring Documents Function (default 10-day lookahead)
CREATE OR REPLACE FUNCTION public.get_expiring_documents(days_ahead integer DEFAULT 10)
RETURNS TABLE (id uuid, name text, type text, expiry_date date, user_id uuid)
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


-- ============================================
-- 6. TRIGGERS
-- ============================================

-- Auto-create profile on new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Auto-create settings on new user signup
DROP TRIGGER IF EXISTS on_auth_user_created_settings ON auth.users;
CREATE TRIGGER on_auth_user_created_settings
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_settings();

-- Auto-update updated_at on profiles
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-update updated_at on user_settings
DROP TRIGGER IF EXISTS update_user_settings_updated_at ON public.user_settings;
CREATE TRIGGER update_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


-- ============================================
-- 7. STORAGE BUCKETS
-- ============================================

-- Documents bucket (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- Avatars bucket (public)
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Users upload own documents" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users read own documents" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users delete own documents" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Anyone can read avatars" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'avatars');

CREATE POLICY "Users upload own avatar" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);


-- ============================================
-- 8. SAMPLE QUERIES REFERENCE
-- ============================================

-- 8.1 Dashboard KPIs
-- SELECT
--   (SELECT COUNT(*) FROM employees WHERE user_id = auth.uid()) AS total_employees,
--   (SELECT SUM(salary) FROM employees WHERE user_id = auth.uid()) AS monthly_payroll_maloti,
--   (SELECT COUNT(*) FROM tasks WHERE user_id = auth.uid() AND completed = false) AS pending_tasks,
--   (SELECT COUNT(*) FROM documents WHERE user_id = auth.uid() AND expiry_date < CURRENT_DATE) AS expired_documents,
--   (SELECT COUNT(*) FROM leave_requests WHERE user_id = auth.uid() AND status = 'pending') AS pending_leaves;

-- 8.2 Employee Summary by Department
-- SELECT department, COUNT(*) AS headcount, SUM(salary) AS dept_payroll_maloti, ROUND(AVG(salary), 2) AS avg_salary
-- FROM employees WHERE user_id = auth.uid()
-- GROUP BY department ORDER BY dept_payroll_maloti DESC;

-- 8.3 Salary Distribution Ranges (Maloti)
-- SELECT
--   CASE
--     WHEN salary < 5000 THEN 'Under M5,000'
--     WHEN salary BETWEEN 5000 AND 10000 THEN 'M5,000 - M10,000'
--     WHEN salary BETWEEN 10001 AND 20000 THEN 'M10,001 - M20,000'
--     WHEN salary BETWEEN 20001 AND 50000 THEN 'M20,001 - M50,000'
--     ELSE 'Over M50,000'
--   END AS salary_range,
--   COUNT(*) AS employee_count
-- FROM employees WHERE user_id = auth.uid()
-- GROUP BY salary_range ORDER BY MIN(salary);

-- 8.4 Monthly Attendance Overview
-- SELECT e.name, COUNT(*) FILTER (WHERE a.status = 'P') AS present,
--   COUNT(*) FILTER (WHERE a.status = 'A') AS absent,
--   COUNT(*) AS total,
--   ROUND((COUNT(*) FILTER (WHERE a.status = 'P')::numeric / NULLIF(COUNT(*), 0)) * 100, 1) AS rate_pct
-- FROM attendance a JOIN employees e ON e.id = a.employee_id
-- WHERE a.user_id = auth.uid() AND a.date >= '2024-01-01' AND a.date <= '2024-01-31'
-- GROUP BY e.name ORDER BY rate_pct DESC;

-- 8.5 Leave Summary per Employee
-- SELECT employee_name, type, COUNT(*) AS requests,
--   SUM(end_date - start_date + 1) AS total_days
-- FROM leave_requests WHERE user_id = auth.uid() AND status = 'approved'
-- GROUP BY employee_name, type ORDER BY employee_name;

-- 8.6 Product Inventory Value (Maloti)
-- SELECT COUNT(*) AS total_products, SUM(stock) AS total_units,
--   SUM(price * stock) AS inventory_value_maloti,
--   COUNT(*) FILTER (WHERE stock = 0) AS out_of_stock,
--   COUNT(*) FILTER (WHERE stock > 0 AND stock <= 10) AS low_stock
-- FROM products WHERE user_id = auth.uid();

-- 8.7 Document Expiry Status
-- SELECT
--   COUNT(*) FILTER (WHERE expiry_date > CURRENT_DATE + INTERVAL '30 days') AS valid,
--   COUNT(*) FILTER (WHERE expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days') AS expiring_soon,
--   COUNT(*) FILTER (WHERE expiry_date < CURRENT_DATE) AS expired
-- FROM documents WHERE user_id = auth.uid();

-- 8.8 Task Completion Stats
-- SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE completed) AS done,
--   COUNT(*) FILTER (WHERE NOT completed AND due_date < CURRENT_DATE) AS overdue,
--   ROUND((COUNT(*) FILTER (WHERE completed)::numeric / NULLIF(COUNT(*), 0)) * 100, 1) AS completion_pct
-- FROM tasks WHERE user_id = auth.uid();


-- ============================================================
-- END OF SCHEMA
-- ============================================================
