-- 006_restrict_trigger_function_execution.sql
-- Trigger functions are invoked by PostgreSQL triggers; direct client execution
-- is not required.

REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
