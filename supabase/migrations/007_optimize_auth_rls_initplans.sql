-- 007_optimize_auth_rls_initplans.sql
-- Wrap auth.uid() in scalar SELECTs so Postgres can evaluate it as an initplan.
-- This preserves the original row-level access rules.

DROP POLICY IF EXISTS ledger_member_delete_own ON public.coop_financial_ledger;
CREATE POLICY ledger_member_delete_own
  ON public.coop_financial_ledger
  FOR DELETE
  TO authenticated
  USING (
    verification_status = 'PENDING_TREASURER'
    AND EXISTS (
      SELECT 1
      FROM public.coop_members m
      WHERE m.member_id = coop_financial_ledger.member_id
        AND m.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS ledger_member_insert_own ON public.coop_financial_ledger;
CREATE POLICY ledger_member_insert_own
  ON public.coop_financial_ledger
  FOR INSERT
  TO authenticated
  WITH CHECK (
    verification_status = 'PENDING_TREASURER'
    AND EXISTS (
      SELECT 1
      FROM public.coop_members m
      WHERE m.member_id = coop_financial_ledger.member_id
        AND m.tenant_id = coop_financial_ledger.tenant_id
        AND m.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS ledger_member_read_own ON public.coop_financial_ledger;
CREATE POLICY ledger_member_read_own
  ON public.coop_financial_ledger
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.coop_members m
      WHERE m.member_id = coop_financial_ledger.member_id
        AND m.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS member_read_own_profile ON public.coop_members;
CREATE POLICY member_read_own_profile
  ON public.coop_members
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = auth_user_id);

DROP POLICY IF EXISTS member_register ON public.coop_members;
CREATE POLICY member_register
  ON public.coop_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = auth_user_id
    AND member_status = 'PENDING_REVIEW'
  );
