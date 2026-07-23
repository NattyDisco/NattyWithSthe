CREATE OR REPLACE FUNCTION public.has_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE role IN ('admin', 'super_admin'))
$$;

GRANT EXECUTE ON FUNCTION public.has_admin() TO authenticated, anon;
