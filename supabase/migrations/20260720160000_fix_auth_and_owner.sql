-- Fix: make is_global_owner() work by including auth schema in search_path
-- Also simplify bootstrap and fix handle_new_user for global owner

-- Fix is_global_owner function
CREATE OR REPLACE FUNCTION public.is_global_owner()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = auth.uid() AND lower(email) = 'ndabanattyhlojeng@gmail.com'
  );
$$;

-- Fix get_current_company_id to return null for global owner
CREATE OR REPLACE FUNCTION public.get_current_company_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT company_id FROM public.user_roles
  WHERE user_id = auth.uid()
    AND company_id IS NOT NULL
    AND role IN ('super_admin', 'admin', 'manager')
  LIMIT 1;
$$;

-- Fix handle_new_user to handle global owner
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  default_company_id uuid;
  is_owner boolean;
BEGIN
  is_owner := lower(NEW.email) = 'ndabanattyhlojeng@gmail.com';
  
  IF NOT is_owner THEN
    SELECT id INTO default_company_id FROM public.companies WHERE registration_number = 'DEFAULT-001';
    
    IF default_company_id IS NULL THEN
      INSERT INTO public.companies (company_name, registration_number, country, city, currency, timezone, subscription_plan)
      VALUES ('Default Company', 'DEFAULT-001', 'Lesotho', 'Maseru', 'LSL', 'Africa/Maseru', 'trial')
      RETURNING id INTO default_company_id;
    END IF;
  END IF;

  INSERT INTO public.profiles (user_id, company_id, email, display_name)
  VALUES (NEW.id, CASE WHEN is_owner THEN NULL ELSE default_company_id END, NEW.email, COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)))
  ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    display_name = EXCLUDED.display_name;

  IF is_owner THEN
    INSERT INTO public.user_roles (user_id, company_id, role)
    VALUES (NEW.id, NULL, 'super_admin')
    ON CONFLICT (user_id, company_id) DO UPDATE SET role = 'super_admin';
  ELSE
    INSERT INTO public.user_roles (user_id, company_id, role)
    VALUES (NEW.id, default_company_id, 'employee')
    ON CONFLICT (user_id, company_id) DO UPDATE SET role = 'employee';
  END IF;

  RETURN NEW;
END;
$$;

-- Recreate trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
