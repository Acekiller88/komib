-- 011_collections_gate.sql
-- Suis kutipan koperasi. Lalai TERTUTUP: ahli tidak boleh menghantar resit atau
-- transaksi, dan portal memaparkan "Daftar Minat" menggantikan "Daftar Ahli".
-- Hanya SYSTEM_ADMIN boleh membukanya (polisi tenants_system_admin_manage),
-- selepas SKM memberi kebenaran. Setiap perubahan tetapan koperasi diaudit.
--
-- Tarik balik resit, bacaan lejar dan entri Bendahari tidak berubah.
-- Depends on: 001-010. Idempotent: selamat re-run (tidak menutup semula suis).

BEGIN;

ALTER TABLE public.coop_tenants
  ADD COLUMN IF NOT EXISTS collections_open BOOLEAN NOT NULL DEFAULT FALSE;
COMMENT ON COLUMN public.coop_tenants.collections_open IS
  'TRUE hanya selepas SKM membenarkan kutipan. Mengawal resit ahli dan label pendaftaran.';

CREATE OR REPLACE FUNCTION public.komib_collections_open(p_tenant UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT COALESCE((SELECT t.collections_open FROM public.coop_tenants t WHERE t.tenant_id = p_tenant), FALSE);
$$;

-- Versi laluan storan: receipts/{tenant_id}/{member_id}/{fail}; FALSE jika laluan tidak sah.
CREATE OR REPLACE FUNCTION public.komib_path_collections_open(p_name TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN public.komib_collections_open((split_part(p_name, '/', 2))::UUID);
EXCEPTION WHEN invalid_text_representation THEN
  RETURN FALSE;
END;
$$;
REVOKE ALL ON FUNCTION public.komib_collections_open(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.komib_path_collections_open(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.komib_collections_open(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.komib_path_collections_open(text) TO authenticated;

DROP POLICY IF EXISTS ledger_member_insert_own ON public.coop_financial_ledger;
CREATE POLICY ledger_member_insert_own
  ON public.coop_financial_ledger
  FOR INSERT TO authenticated
  WITH CHECK (
    public.komib_collections_open(tenant_id)
    AND verification_status = 'PENDING_TREASURER'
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

DROP POLICY IF EXISTS receipts_insert ON storage.objects;
CREATE POLICY receipts_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'komib-receipts'
    AND public.komib_can_insert_receipt(name)
    AND public.komib_path_collections_open(name));

-- Audit tetapan koperasi, termasuk siapa membuka atau menutup kutipan.
CREATE OR REPLACE FUNCTION public.komib_audit_tenant_change()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  IF (to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at') THEN
    INSERT INTO public.coop_audit_log
      (tenant_id, entity_type, entity_id, action, actor_auth_user_id, old_payload, new_payload, reason)
    VALUES
      (NEW.tenant_id, 'coop_tenants', NEW.tenant_id,
       CASE WHEN OLD.collections_open IS DISTINCT FROM NEW.collections_open
            THEN CASE WHEN NEW.collections_open THEN 'collections_opened' ELSE 'collections_closed' END
            ELSE 'tenant_updated' END,
       auth.uid(), to_jsonb(OLD), to_jsonb(NEW), 'Audit trigger');
  END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.komib_audit_tenant_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_audit_tenant_change ON public.coop_tenants;
CREATE TRIGGER trg_audit_tenant_change
  AFTER UPDATE ON public.coop_tenants
  FOR EACH ROW EXECUTE FUNCTION public.komib_audit_tenant_change();

COMMIT;
