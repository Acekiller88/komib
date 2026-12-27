-- 009_audit_and_active_member_guard.sql
-- Production safeguards for KOMIB.
--
-- 1. Private audit trail for member activation and board-role changes.
-- 2. Private reconciliation archive for migration-safe restoration.
-- 3. Receipt access requires an ACTIVE member (email confirmation alone is not
--    cooperative membership verification).
--
-- Idempotent: safe to re-run after 001–008. No passwords, IC numbers, bank
-- accounts, service-role keys, or elevated grants to anon are introduced.

-- ---------------------------------------------------------------------------
-- 1) Private audit log
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.coop_audit_log (
  audit_id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id          UUID REFERENCES public.coop_tenants(tenant_id) ON DELETE CASCADE,
  entity_type        TEXT NOT NULL,
  entity_id          UUID,
  action             TEXT NOT NULL,
  actor_auth_user_id UUID,
  old_payload        JSONB,
  new_payload        JSONB,
  reason             TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_tenant_created
  ON public.coop_audit_log (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_entity
  ON public.coop_audit_log (entity_type, entity_id, created_at DESC);

ALTER TABLE public.coop_audit_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.coop_audit_log FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.coop_audit_log TO service_role;

-- ---------------------------------------------------------------------------
-- 2) Private, row-level restoration archive used by reconciliation migrations
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.coop_reconciliation_archive (
  archive_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_table TEXT NOT NULL,
  source_id    UUID NOT NULL,
  payload      JSONB NOT NULL,
  reason       TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source_table, source_id, reason)
);

CREATE INDEX IF NOT EXISTS idx_reconciliation_archive_source
  ON public.coop_reconciliation_archive (source_table, source_id);

ALTER TABLE public.coop_reconciliation_archive ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.coop_reconciliation_archive FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.coop_reconciliation_archive TO service_role;

-- ---------------------------------------------------------------------------
-- 3) Audit triggers (AFTER triggers record only successful database changes)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.komib_audit_member_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.coop_audit_log
      (tenant_id, entity_type, entity_id, action, actor_auth_user_id, new_payload, reason)
    VALUES
      (NEW.tenant_id, 'coop_members', NEW.member_id, 'member_created', auth.uid(), row_to_json(NEW), 'Audit trigger');
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.member_status IS DISTINCT FROM NEW.member_status
       OR OLD.auth_user_id IS DISTINCT FROM NEW.auth_user_id
       OR OLD.approved_by IS DISTINCT FROM NEW.approved_by
       OR OLD.joined_date IS DISTINCT FROM NEW.joined_date THEN
      INSERT INTO public.coop_audit_log
        (tenant_id, entity_type, entity_id, action, actor_auth_user_id, old_payload, new_payload, reason)
      VALUES
        (NEW.tenant_id, 'coop_members', NEW.member_id, 'member_updated', auth.uid(), row_to_json(OLD), row_to_json(NEW), 'Audit trigger');
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.coop_audit_log
      (tenant_id, entity_type, entity_id, action, actor_auth_user_id, old_payload, reason)
    VALUES
      (OLD.tenant_id, 'coop_members', OLD.member_id, 'member_deleted', auth.uid(), row_to_json(OLD), 'Audit trigger');
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.komib_audit_board_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.coop_audit_log
      (tenant_id, entity_type, entity_id, action, actor_auth_user_id, new_payload, reason)
    VALUES
      (NEW.tenant_id, 'coop_board_roles', NEW.user_id, 'board_role_created', auth.uid(), row_to_json(NEW), 'Audit trigger');
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.user_id IS DISTINCT FROM NEW.user_id
       OR OLD.board_role IS DISTINCT FROM NEW.board_role
       OR OLD.display_name IS DISTINCT FROM NEW.display_name
       OR OLD.portfolio_title IS DISTINCT FROM NEW.portfolio_title THEN
      INSERT INTO public.coop_audit_log
        (tenant_id, entity_type, entity_id, action, actor_auth_user_id, old_payload, new_payload, reason)
      VALUES
        (NEW.tenant_id, 'coop_board_roles', NEW.user_id, 'board_role_updated', auth.uid(), row_to_json(OLD), row_to_json(NEW), 'Audit trigger');
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.coop_audit_log
      (tenant_id, entity_type, entity_id, action, actor_auth_user_id, old_payload, reason)
    VALUES
      (OLD.tenant_id, 'coop_board_roles', OLD.user_id, 'board_role_deleted', auth.uid(), row_to_json(OLD), 'Audit trigger');
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.komib_audit_ledger_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.coop_audit_log
      (tenant_id, entity_type, entity_id, action, actor_auth_user_id, new_payload, reason)
    VALUES
      (NEW.tenant_id, 'coop_financial_ledger', NEW.ledger_id, 'ledger_created', auth.uid(), row_to_json(NEW), 'Audit trigger');
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.verification_status IS DISTINCT FROM NEW.verification_status
       OR OLD.verified_by IS DISTINCT FROM NEW.verified_by THEN
      INSERT INTO public.coop_audit_log
        (tenant_id, entity_type, entity_id, action, actor_auth_user_id, old_payload, new_payload, reason)
      VALUES
        (NEW.tenant_id, 'coop_financial_ledger', NEW.ledger_id, 'ledger_verified', auth.uid(), row_to_json(OLD), row_to_json(NEW), 'Audit trigger');
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.coop_audit_log
      (tenant_id, entity_type, entity_id, action, actor_auth_user_id, old_payload, reason)
    VALUES
      (OLD.tenant_id, 'coop_financial_ledger', OLD.ledger_id, 'ledger_deleted', auth.uid(), row_to_json(OLD), 'Audit trigger');
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_member_change ON public.coop_members;
CREATE TRIGGER trg_audit_member_change
  AFTER INSERT OR UPDATE OR DELETE ON public.coop_members
  FOR EACH ROW EXECUTE FUNCTION public.komib_audit_member_change();

DROP TRIGGER IF EXISTS trg_audit_board_role_change ON public.coop_board_roles;
CREATE TRIGGER trg_audit_board_role_change
  AFTER INSERT OR UPDATE OR DELETE ON public.coop_board_roles
  FOR EACH ROW EXECUTE FUNCTION public.komib_audit_board_role_change();

DROP TRIGGER IF EXISTS trg_audit_ledger_change ON public.coop_financial_ledger;
CREATE TRIGGER trg_audit_ledger_change
  AFTER INSERT OR UPDATE OR DELETE ON public.coop_financial_ledger
  FOR EACH ROW EXECUTE FUNCTION public.komib_audit_ledger_change();

REVOKE ALL ON FUNCTION public.komib_audit_member_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.komib_audit_board_role_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.komib_audit_ledger_change() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4) ACTIVE-member guard for the member ledger (supersedes 007/008 policies)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS ledger_member_read_own ON public.coop_financial_ledger;
CREATE POLICY ledger_member_read_own
  ON public.coop_financial_ledger
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.coop_members m
      WHERE m.member_id = coop_financial_ledger.member_id
        AND m.tenant_id = coop_financial_ledger.tenant_id
        AND m.auth_user_id = (SELECT auth.uid())
        AND m.member_status = 'ACTIVE'
    )
  );

DROP POLICY IF EXISTS ledger_member_insert_own ON public.coop_financial_ledger;
CREATE POLICY ledger_member_insert_own
  ON public.coop_financial_ledger
  FOR INSERT TO authenticated
  WITH CHECK (
    verification_status = 'PENDING_TREASURER'
    AND verified_by IS NULL
    AND entry_type IN ('ENTRANCE_FEE', 'SHARE_CAPITAL', 'SUBSCRIPTION_FEE')
    AND EXISTS (
      SELECT 1 FROM public.coop_members m
      WHERE m.member_id = coop_financial_ledger.member_id
        AND m.tenant_id = coop_financial_ledger.tenant_id
        AND m.auth_user_id = (SELECT auth.uid())
        AND m.member_status = 'ACTIVE'
    )
  );

DROP POLICY IF EXISTS ledger_member_delete_own ON public.coop_financial_ledger;
CREATE POLICY ledger_member_delete_own
  ON public.coop_financial_ledger
  FOR DELETE TO authenticated
  USING (
    verification_status = 'PENDING_TREASURER'
    AND EXISTS (
      SELECT 1 FROM public.coop_members m
      WHERE m.member_id = coop_financial_ledger.member_id
        AND m.tenant_id = coop_financial_ledger.tenant_id
        AND m.auth_user_id = (SELECT auth.uid())
        AND m.member_status = 'ACTIVE'
    )
  );

-- Do not let self-registration manufacture approval metadata.
DROP POLICY IF EXISTS member_register ON public.coop_members;
CREATE POLICY member_register
  ON public.coop_members
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = auth_user_id
    AND member_status = 'PENDING_REVIEW'
    AND approved_by IS NULL
    AND joined_date IS NULL
  );

-- ---------------------------------------------------------------------------
-- 5) Storage helpers use the same ACTIVE-member rule.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.komib_can_read_receipt(p_name TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_tenant UUID;
  v_member UUID;
  v_uid UUID;
  v_status TEXT;
BEGIN
  BEGIN
    v_tenant := (split_part(p_name, '/', 2))::UUID;
    v_member := (split_part(p_name, '/', 3))::UUID;
  EXCEPTION WHEN OTHERS THEN
    RETURN FALSE;
  END;
  SELECT auth_user_id, member_status INTO v_uid, v_status
    FROM public.coop_members
   WHERE member_id = v_member AND tenant_id = v_tenant;
  IF v_uid = auth.uid() AND v_status = 'ACTIVE' THEN RETURN TRUE; END IF;
  RETURN public.komib_user_has_role(v_tenant, 'TREASURER');
END;
$$;

CREATE OR REPLACE FUNCTION public.komib_can_insert_receipt(p_name TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_tenant UUID;
  v_member UUID;
  v_uid UUID;
  v_status TEXT;
BEGIN
  BEGIN
    v_tenant := (split_part(p_name, '/', 2))::UUID;
    v_member := (split_part(p_name, '/', 3))::UUID;
  EXCEPTION WHEN OTHERS THEN
    RETURN FALSE;
  END;
  SELECT auth_user_id, member_status INTO v_uid, v_status
    FROM public.coop_members
   WHERE member_id = v_member AND tenant_id = v_tenant;
  RETURN v_uid = auth.uid() AND v_status = 'ACTIVE';
END;
$$;

REVOKE ALL ON FUNCTION public.komib_can_read_receipt(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.komib_can_insert_receipt(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.komib_can_read_receipt(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.komib_can_insert_receipt(text) TO authenticated;
