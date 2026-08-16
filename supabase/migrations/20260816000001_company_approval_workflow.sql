-- ============================================================
-- COMPANY APPROVAL WORKFLOW
-- ============================================================

-- 1. Add approval tracking columns to companies
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS rejection_reason text;

-- 2. Update register_company to create pending companies
CREATE OR REPLACE FUNCTION public.register_company(
  p_company_name text,
  p_registration_number text,
  p_admin_email text,
  p_admin_name text,
  p_admin_password text,
  p_admin_phone text,
  p_admin_job_title text DEFAULT 'Super Administrator',
  p_country text DEFAULT 'Lesotho',
  p_city text DEFAULT 'Maseru',
  p_currency text DEFAULT 'LSL',
  p_timezone text DEFAULT 'Africa/Maseru',
  p_subscription_plan text DEFAULT 'trial',
  p_max_employees integer DEFAULT 50
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  new_company_id uuid;
  new_user_id uuid;
BEGIN
  -- Create the company with pending_approval status
  INSERT INTO public.companies (
    company_name, registration_number, country, city,
    currency, timezone, subscription_plan, max_employees,
    status
  ) VALUES (
    p_company_name, p_registration_number, p_country, p_city,
    p_currency, p_timezone, p_subscription_plan, p_max_employees,
    'pending_approval'
  )
  RETURNING id INTO new_company_id;

  -- Get the user_id from the email
  SELECT id INTO new_user_id FROM auth.users WHERE lower(email) = lower(p_admin_email);

  IF new_user_id IS NULL THEN
    RAISE EXCEPTION 'User not found. Please sign up first.';
  END IF;

  -- Create profile
  INSERT INTO public.profiles (user_id, company_id, email, display_name, phone, job_title)
  VALUES (new_user_id, new_company_id, p_admin_email, p_admin_name, p_admin_phone, p_admin_job_title)
  ON CONFLICT (user_id) DO UPDATE SET
    company_id = new_company_id,
    display_name = EXCLUDED.display_name,
    phone = EXCLUDED.phone,
    job_title = EXCLUDED.job_title;

  -- Assign super_admin role for this company
  INSERT INTO public.user_roles (user_id, company_id, role)
  VALUES (new_user_id, new_company_id, 'super_admin')
  ON CONFLICT (user_id, company_id) DO UPDATE SET role = 'super_admin';

  RETURN new_company_id;
END;
$$;

-- 3. Create approve_company function
CREATE OR REPLACE FUNCTION public.approve_company(
  p_company_id uuid,
  p_approved_by uuid,
  p_rejection_reason text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  UPDATE public.companies
  SET 
    status = 'active',
    approved_by = p_approved_by,
    approved_at = now(),
    rejection_reason = p_rejection_reason,
    updated_at = now()
  WHERE id = p_company_id;
END;
$$;

-- 4. Create reject_company function
CREATE OR REPLACE FUNCTION public.reject_company(
  p_company_id uuid,
  p_rejected_by uuid,
  p_rejection_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  UPDATE public.companies
  SET 
    status = 'rejected',
    approved_by = p_rejected_by,
    approved_at = now(),
    rejection_reason = p_rejection_reason,
    updated_at = now()
  WHERE id = p_company_id;
END;
$$;

-- 5. Grant permissions
GRANT EXECUTE ON FUNCTION public.register_company TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.approve_company TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_company TO authenticated;
