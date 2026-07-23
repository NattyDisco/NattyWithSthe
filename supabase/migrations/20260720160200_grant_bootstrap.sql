-- Grant execute permission on bootstrap_global_owner function
GRANT EXECUTE ON FUNCTION public.bootstrap_global_owner(uuid, text, text) TO authenticated, anon;
