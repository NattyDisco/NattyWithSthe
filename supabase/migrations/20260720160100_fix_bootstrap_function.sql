-- Fix bootstrap_global_owner function to handle NULL company_id correctly
-- PostgreSQL treats NULL != NULL in unique constraints, so ON CONFLICT (user_id, company_id)
-- won't work when company_id is NULL. Use ON CONFLICT (user_id, role) instead.

CREATE OR REPLACE FUNCTION public.bootstrap_global_owner(p_user_id uuid, p_email text, p_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Insert or update profile
  INSERT INTO public.profiles (user_id, company_id, email, display_name)
  VALUES (p_user_id, NULL, p_email, p_name)
  ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    display_name = EXCLUDED.display_name,
    updated_at = now();

  -- Insert super_admin role with NULL company_id, using (user_id, role) conflict target
  INSERT INTO public.user_roles (user_id, company_id, role)
  VALUES (p_user_id, NULL, 'super_admin')
  ON CONFLICT (user_id, role) DO UPDATE SET
    company_id = NULL,
    role = 'super_admin';
END;
$$;
