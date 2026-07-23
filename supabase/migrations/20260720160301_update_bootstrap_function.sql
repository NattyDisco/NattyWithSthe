-- Update bootstrap_global_owner to use ON CONFLICT (user_id, role) instead of DELETE + INSERT
-- This fixes the duplicate key error when the trigger already created the user_roles entry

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

  -- Insert super_admin role with NULL company_id
  -- Use ON CONFLICT (user_id, role) since company_id is NULL and NULL != NULL in unique constraints
  INSERT INTO public.user_roles (user_id, company_id, role)
  VALUES (p_user_id, NULL, 'super_admin')
  ON CONFLICT (user_id, role) DO UPDATE SET
    company_id = NULL,
    role = 'super_admin';
END;
$$;
