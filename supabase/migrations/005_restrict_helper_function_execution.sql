-- 005_restrict_helper_function_execution.sql
-- Keep SECURITY DEFINER helper functions unavailable to anonymous callers.
-- Authenticated callers require EXECUTE for RLS and Storage policy evaluation.

REVOKE ALL ON FUNCTION public.komib_user_has_role(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.komib_can_insert_receipt(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.komib_can_read_receipt(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.komib_path_tenant_role(text, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.komib_user_has_role(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.komib_can_insert_receipt(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.komib_can_read_receipt(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.komib_path_tenant_role(text, text) TO authenticated;
