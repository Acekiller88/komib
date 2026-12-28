-- 010_ledger_receipt_agm_integrity.sql
-- Menutup empat jurang integriti yang disahkan melalui ujian akses:
--   1. Lejar: kandungan transaksi tidak boleh diubah; status bergerak sekali
--      sahaja (PENDING_TREASURER -> VERIFIED/REJECTED); semua perubahan diaudit.
--   2. Lejar: tiada sesiapa boleh mengesahkan rekod sendiri atau rekod yang
--      diciptanya. Rekod Bendahari disahkan oleh Pengerusi/Timbalan Pengerusi.
--   3. Resit: fail yang dirujuk oleh lejar tidak boleh dipadam.
--   4. AGM: laporan AGM_ADOPTED (dan failnya) dikunci; penerbitan mesti
--      melalui BOARD_APPROVED tanpa mengubah kandungan.
--
-- Depends on: 001-009. Idempotent: selamat re-run. Jangan jalankan semula 009
-- selepas fail ini (009 menggantikan fungsi audit lejar dengan versi lama).
-- Trigger pengawal hanya mengikat panggilan API (auth.uid() wujud). Pembetulan
-- melalui SQL Editor masih boleh dibuat dan tetap direkod dalam audit.

BEGIN;

-- ---------------------------------------------------------------------------
-- 1 + 2) Lejar
-- ---------------------------------------------------------------------------
ALTER TABLE public.coop_financial_ledger ADD COLUMN IF NOT EXISTS created_by UUID;
COMMENT ON COLUMN public.coop_financial_ledger.created_by IS
  'auth.uid() pencipta baris; ditetapkan oleh trigger. NULL = baris sebelum migrasi 010 atau dicipta melalui SQL.';

-- Adakah baris ini milik, atau dicipta oleh, Bendahari semasa?
CREATE OR REPLACE FUNCTION public.komib_ledger_is_treasurers(p_tenant UUID, p_member UUID, p_created_by UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.coop_board_roles r
    WHERE r.tenant_id = p_tenant
      AND r.board_role = 'TREASURER'
      AND (r.user_id = p_created_by
        OR r.user_id = (SELECT m.auth_user_id FROM public.coop_members m WHERE m.member_id = p_member))
  );
$$;
REVOKE ALL ON FUNCTION public.komib_ledger_is_treasurers(uuid, uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.komib_ledger_is_treasurers(uuid, uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.komib_guard_ledger()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RETURN NEW; END IF;   -- SQL Editor / service role

  IF TG_OP = 'INSERT' THEN
    NEW.created_by := v_uid;
    RETURN NEW;
  END IF;

  IF OLD.verification_status <> 'PENDING_TREASURER' THEN
    RAISE EXCEPTION 'Transaksi yang sudah diproses dikunci.' USING ERRCODE = '42501';
  END IF;
  IF NEW.verification_status NOT IN ('VERIFIED', 'REJECTED') THEN
    RAISE EXCEPTION 'Hanya kelulusan atau penolakan dibenarkan.' USING ERRCODE = '42501';
  END IF;
  IF (to_jsonb(NEW) - ARRAY['verification_status','verified_by','updated_at'])
     IS DISTINCT FROM
     (to_jsonb(OLD) - ARRAY['verification_status','verified_by','updated_at']) THEN
    RAISE EXCEPTION 'Kandungan transaksi tidak boleh diubah.' USING ERRCODE = '42501';
  END IF;
  IF OLD.created_by = v_uid OR EXISTS (
       SELECT 1 FROM public.coop_members m
       WHERE m.member_id = OLD.member_id AND m.auth_user_id = v_uid) THEN
    RAISE EXCEPTION 'Anda tidak boleh memproses transaksi sendiri. Pelulus kedua diperlukan.' USING ERRCODE = '42501';
  END IF;

  NEW.verified_by := v_uid;                   -- jangan percaya nilai pelayar
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.komib_guard_ledger() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_ledger ON public.coop_financial_ledger;
CREATE TRIGGER trg_guard_ledger
  BEFORE INSERT OR UPDATE ON public.coop_financial_ledger
  FOR EACH ROW EXECUTE FUNCTION public.komib_guard_ledger();

-- Entri manual Bendahari sentiasa bermula sebagai menunggu.
DROP POLICY IF EXISTS ledger_treasurer_insert ON public.coop_financial_ledger;
CREATE POLICY ledger_treasurer_insert
  ON public.coop_financial_ledger
  FOR INSERT TO authenticated
  WITH CHECK (
    public.komib_user_has_role(tenant_id, 'TREASURER')
    AND verification_status = 'PENDING_TREASURER'
    AND verified_by IS NULL
    AND EXISTS (
      SELECT 1 FROM public.coop_members m
      WHERE m.member_id = coop_financial_ledger.member_id
        AND m.tenant_id = coop_financial_ledger.tenant_id
    )
  );

-- Pelulus kedua: hanya untuk rekod milik/ciptaan Bendahari.
DROP POLICY IF EXISTS ledger_second_approver ON public.coop_financial_ledger;
CREATE POLICY ledger_second_approver
  ON public.coop_financial_ledger
  FOR UPDATE TO authenticated
  USING (
    (public.komib_user_has_role(tenant_id, 'CHAIRMAN')
      OR public.komib_user_has_role(tenant_id, 'DEPUTY_CHAIRMAN'))
    AND public.komib_ledger_is_treasurers(tenant_id, member_id, created_by)
  )
  WITH CHECK (
    public.komib_user_has_role(tenant_id, 'CHAIRMAN')
      OR public.komib_user_has_role(tenant_id, 'DEPUTY_CHAIRMAN')
  );

-- Audit SEMUA perubahan, bukan status sahaja.
CREATE OR REPLACE FUNCTION public.komib_audit_ledger_change()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.coop_audit_log
      (tenant_id, entity_type, entity_id, action, actor_auth_user_id, new_payload, reason)
    VALUES
      (NEW.tenant_id, 'coop_financial_ledger', NEW.ledger_id, 'ledger_created', auth.uid(), to_jsonb(NEW), 'Audit trigger');
  ELSIF TG_OP = 'UPDATE' THEN
    IF (to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at') THEN
      INSERT INTO public.coop_audit_log
        (tenant_id, entity_type, entity_id, action, actor_auth_user_id, old_payload, new_payload, reason)
      VALUES
        (NEW.tenant_id, 'coop_financial_ledger', NEW.ledger_id,
         CASE WHEN OLD.verification_status IS DISTINCT FROM NEW.verification_status
              THEN 'ledger_' || lower(NEW.verification_status) ELSE 'ledger_updated' END,
         auth.uid(), to_jsonb(OLD), to_jsonb(NEW), 'Audit trigger');
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.coop_audit_log
      (tenant_id, entity_type, entity_id, action, actor_auth_user_id, old_payload, reason)
    VALUES
      (OLD.tenant_id, 'coop_financial_ledger', OLD.ledger_id, 'ledger_deleted', auth.uid(), to_jsonb(OLD), 'Audit trigger');
  END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.komib_audit_ledger_change() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3) Resit: hanya pemilik boleh memadam, dan hanya fail yatim. Aliran "Tarik"
--    memadam baris lejar dahulu, kemudian failnya.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.komib_can_delete_receipt(p_name TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(public.komib_can_insert_receipt(p_name), FALSE)
     AND NOT EXISTS (
       SELECT 1 FROM public.coop_financial_ledger l WHERE l.receipt_storage_path = p_name);
$$;
REVOKE ALL ON FUNCTION public.komib_can_delete_receipt(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.komib_can_delete_receipt(text) TO authenticated;

CREATE INDEX IF NOT EXISTS idx_ledger_receipt_path
  ON public.coop_financial_ledger (receipt_storage_path);

DROP POLICY IF EXISTS receipts_delete ON storage.objects;
CREATE POLICY receipts_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'komib-receipts' AND public.komib_can_delete_receipt(name));

-- ---------------------------------------------------------------------------
-- 4) Laporan AGM
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS agm_secretary_publish ON public.coop_agm_reports;
CREATE POLICY agm_secretary_publish
  ON public.coop_agm_reports
  FOR UPDATE TO authenticated
  USING (public.komib_user_has_role(tenant_id, 'SECRETARY') AND approval_status = 'BOARD_APPROVED')
  WITH CHECK (public.komib_user_has_role(tenant_id, 'SECRETARY') AND approval_status = 'AGM_ADOPTED');

-- Polisi permissive digabung dengan OR, jadi polisi sahaja masih membenarkan
-- DRAFT -> AGM_ADOPTED. Trigger menguatkuasakan urutan sebenar.
CREATE OR REPLACE FUNCTION public.komib_guard_agm()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF OLD.approval_status = 'AGM_ADOPTED' THEN
      RAISE EXCEPTION 'Laporan yang telah diterima pakai AGM dikunci.' USING ERRCODE = '42501';
    END IF;
    IF TG_OP = 'UPDATE' AND NEW.approval_status = 'AGM_ADOPTED' THEN
      IF OLD.approval_status <> 'BOARD_APPROVED' THEN
        RAISE EXCEPTION 'Laporan mesti diluluskan Lembaga sebelum diterbitkan.' USING ERRCODE = '42501';
      END IF;
      IF (to_jsonb(NEW) - ARRAY['approval_status','published_at','updated_at'])
         IS DISTINCT FROM
         (to_jsonb(OLD) - ARRAY['approval_status','published_at','updated_at']) THEN
        RAISE EXCEPTION 'Kandungan tidak boleh diubah semasa penerbitan.' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.komib_guard_agm() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_agm ON public.coop_agm_reports;
CREATE TRIGGER trg_guard_agm
  BEFORE UPDATE OR DELETE ON public.coop_agm_reports
  FOR EACH ROW EXECUTE FUNCTION public.komib_guard_agm();

-- Fail laporan yang diterima pakai turut dikunci.
CREATE OR REPLACE FUNCTION public.komib_asset_is_adopted_agm(p_name TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.coop_agm_reports a
    WHERE a.file_storage_path = p_name AND a.approval_status = 'AGM_ADOPTED');
$$;
REVOKE ALL ON FUNCTION public.komib_asset_is_adopted_agm(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.komib_asset_is_adopted_agm(text) TO authenticated;

DROP POLICY IF EXISTS public_assets_delete ON storage.objects;
CREATE POLICY public_assets_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'komib-public-assets'
    AND public.komib_path_tenant_role(name)
    AND NOT public.komib_asset_is_adopted_agm(name));

COMMIT;
