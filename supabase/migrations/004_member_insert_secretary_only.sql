-- 004_member_insert_secretary_only.sql
-- Limit board-managed member creation to the tenant Secretary.
-- Self-registration remains limited to the caller's own PENDING_REVIEW row.
-- Idempotent: safe to re-run.

DROP POLICY IF EXISTS secretary_insert_member ON public.coop_members;
CREATE POLICY secretary_insert_member
  ON public.coop_members
  FOR INSERT
  TO authenticated
  WITH CHECK (public.komib_user_has_role(tenant_id, 'SECRETARY'));

-- Keep the self-registration policy explicitly scoped to the caller.
DROP POLICY IF EXISTS member_register ON public.coop_members;
CREATE POLICY member_register
  ON public.coop_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = auth_user_id
    AND member_status = 'PENDING_REVIEW'
  );
