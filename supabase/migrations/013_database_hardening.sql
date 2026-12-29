-- 013_database_hardening.sql  (Fasa B audit 29 Disember 2026)
--   KMB-01 Peranan lembaga tidak boleh diubah melalui API portal; SQL Editor sahaja.
--   KMB-09 Fungsi peranan menetapkan pg_temp di hujung search_path dan nama jadual penuh.
--   KMB-10 Fail laporan AGM dalam bucket peribadi; awam hanya membaca laporan yang diluluskan.
--   KMB-11 No. ahli pendaftar dijana pelayan.
--   KMB-12 Jejak audit penuh untuk ahli, AGM, galeri, katalog dan pertanyaan, dengan bacaan terhad.
--   KMB-13 Setiausaha tidak boleh menukar pautan akaun atau memproses keahlian sendiri.
--   KMB-14 Ahli digantung/ditolak hilang kuasa lembaga; pemegang jawatan tidak boleh digantung melalui portal.
--   KMB-15 Rujukan resit yang sama tidak boleh dihantar dua kali.
--   KMB-32 Pertanyaan: tarikh pelayan, had kadar, kandungan kekal, padam terhad.
--
-- Depends on: 001-012. Idempotent. Jalankan SEBELUM frontend Fasa B di-deploy.
-- Jalankan supabase/checks/013_precheck.sql dahulu. Jangan jalankan semula 002, 008 atau 009 selepas ini.

BEGIN;

-- ---------------------------------------------------------------------------
-- KMB-09 + KMB-14) Semakan peranan
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.komib_user_has_role(p_tenant UUID, p_role TEXT DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.coop_board_roles r
    WHERE r.user_id = auth.uid()
      AND r.tenant_id = p_tenant
      AND (p_role IS NULL OR r.board_role = p_role)
      AND NOT EXISTS (
        SELECT 1 FROM public.coop_members m
        WHERE m.auth_user_id = r.user_id
          AND m.tenant_id = r.tenant_id
          AND m.member_status IN ('SUSPENDED', 'REJECTED'))
  );
$$;

CREATE OR REPLACE FUNCTION public.komib_path_tenant_role(p_name TEXT, p_role TEXT DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN public.komib_user_has_role((split_part(p_name, '/', 2))::UUID, p_role);
EXCEPTION WHEN invalid_text_representation THEN
  RETURN FALSE;
END;
$$;
REVOKE ALL ON FUNCTION public.komib_user_has_role(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.komib_path_tenant_role(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.komib_user_has_role(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.komib_path_tenant_role(text, text) TO authenticated;

-- ---------------------------------------------------------------------------
-- KMB-01) Peranan lembaga: baca sahaja melalui API
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS board_roles_sysadmin_manage ON public.coop_board_roles;
DROP POLICY IF EXISTS board_roles_board_manage ON public.coop_board_roles;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.coop_board_roles FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- KMB-11 + KMB-13) Rekod ahli
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.komib_guard_member()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN                       -- SQL Editor / service role
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF OLD.member_status NOT IN ('PENDING_REVIEW', 'REJECTED') THEN
      RAISE EXCEPTION 'Rekod ahli yang pernah aktif tidak boleh dipadam.' USING ERRCODE = '42501';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.created_at := now();
    NEW.full_name := btrim(NEW.full_name);
    IF char_length(NEW.full_name) NOT BETWEEN 2 AND 120 THEN
      RAISE EXCEPTION 'Nama penuh mesti antara 2 hingga 120 aksara.' USING ERRCODE = '23514';
    END IF;
    IF NEW.auth_user_id = v_uid THEN          -- daftar sendiri
      IF NEW.member_status <> 'PENDING_REVIEW' THEN
        RAISE EXCEPTION 'Anda tidak boleh mengesahkan keahlian sendiri.' USING ERRCODE = '42501';
      END IF;
      LOOP
        NEW.membership_no := 'KMB-' || upper(substr(md5(gen_random_uuid()::text), 1, 8));
        EXIT WHEN NOT EXISTS (
          SELECT 1 FROM public.coop_members m
          WHERE m.tenant_id = NEW.tenant_id AND m.membership_no = NEW.membership_no);
      END LOOP;
    END IF;
  ELSE
    IF (NEW.member_id, NEW.tenant_id, NEW.auth_user_id, NEW.created_at)
       IS DISTINCT FROM (OLD.member_id, OLD.tenant_id, OLD.auth_user_id, OLD.created_at) THEN
      RAISE EXCEPTION 'Pautan akaun ahli tidak boleh diubah melalui portal.' USING ERRCODE = '42501';
    END IF;
    IF NEW.member_status IS DISTINCT FROM OLD.member_status THEN
      IF OLD.auth_user_id = v_uid THEN
        RAISE EXCEPTION 'Anda tidak boleh memproses keahlian sendiri.' USING ERRCODE = '42501';
      END IF;
      IF NEW.member_status IN ('SUSPENDED', 'REJECTED') AND EXISTS (
           SELECT 1 FROM public.coop_board_roles r
           WHERE r.user_id = OLD.auth_user_id AND r.tenant_id = OLD.tenant_id) THEN
        RAISE EXCEPTION 'Tamatkan jawatan Lembaga dahulu sebelum menggantung ahli ini.' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  -- Metadata kelulusan ditetapkan pelayan, bukan pelayar.
  IF NEW.member_status = 'ACTIVE' AND (TG_OP = 'INSERT' OR OLD.member_status <> 'ACTIVE') THEN
    NEW.approved_by := v_uid;
    NEW.joined_date := COALESCE(CASE WHEN TG_OP = 'UPDATE' THEN OLD.joined_date END,
                                (now() AT TIME ZONE 'Asia/Kuala_Lumpur')::date);
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.approved_by := OLD.approved_by;
    NEW.joined_date := OLD.joined_date;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.komib_guard_member() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_member ON public.coop_members;
CREATE TRIGGER trg_guard_member
  BEFORE INSERT OR UPDATE OR DELETE ON public.coop_members
  FOR EACH ROW EXECUTE FUNCTION public.komib_guard_member();

-- ---------------------------------------------------------------------------
-- KMB-15) Rujukan resit unik bagi setiap ahli dan jenis entri. Resit yang ditolak
--         boleh dihantar semula. Satu resit boleh meliputi syer DAN yuran.
-- ---------------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS uq_ledger_member_receipt
  ON public.coop_financial_ledger (member_id, entry_type, lower(btrim(receipt_ref)))
  WHERE verification_status <> 'REJECTED';

-- ---------------------------------------------------------------------------
-- KMB-10) Fail AGM: bucket peribadi komib-agm, laluan agm/{tenant_id}/{fail}
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('komib-agm', 'komib-agm', false, 10485760, ARRAY['application/pdf'])
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public, file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE OR REPLACE FUNCTION public.komib_agm_file_is_public(p_name TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.coop_agm_reports a
    WHERE a.file_storage_path = p_name
      AND a.approval_status IN ('BOARD_APPROVED', 'AGM_ADOPTED')
      AND a.tenant_id::text = split_part(p_name, '/', 2));
$$;
REVOKE ALL ON FUNCTION public.komib_agm_file_is_public(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.komib_agm_file_is_public(text) TO anon, authenticated;

DROP POLICY IF EXISTS agm_files_public_select ON storage.objects;
CREATE POLICY agm_files_public_select ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'komib-agm' AND public.komib_agm_file_is_public(name));

DROP POLICY IF EXISTS agm_files_board_select ON storage.objects;
CREATE POLICY agm_files_board_select ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'komib-agm' AND public.komib_path_tenant_role(name));

DROP POLICY IF EXISTS agm_files_insert ON storage.objects;
CREATE POLICY agm_files_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'komib-agm' AND split_part(name, '/', 1) = 'agm'
    AND public.komib_path_tenant_role(name));

DROP POLICY IF EXISTS agm_files_delete ON storage.objects;
CREATE POLICY agm_files_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'komib-agm' AND public.komib_path_tenant_role(name)
    AND NOT public.komib_asset_is_adopted_agm(name));

-- Bucket awam: muat turun melalui URL tidak memerlukan polisi SELECT. Senarai fail kini untuk Lembaga sahaja.
DROP POLICY IF EXISTS public_assets_select ON storage.objects;
CREATE POLICY public_assets_select ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'komib-public-assets' AND public.komib_path_tenant_role(name));

-- ---------------------------------------------------------------------------
-- KMB-32) Pertanyaan awam
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_inquiries_created ON public.coop_service_inquiries (tenant_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.komib_guard_inquiry()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := now();
    -- Had kasar terhadap spam: 3 sejam bagi setiap emel, 60 sejam keseluruhan.
    IF (SELECT count(*) FROM public.coop_service_inquiries i
        WHERE i.tenant_id = NEW.tenant_id AND i.created_at > now() - interval '1 hour'
          AND lower(i.contact_email) = lower(NEW.contact_email)) >= 3
       OR (SELECT count(*) FROM public.coop_service_inquiries i
           WHERE i.tenant_id = NEW.tenant_id AND i.created_at > now() - interval '1 hour') >= 60 THEN
      RAISE EXCEPTION 'Terlalu banyak pertanyaan dihantar. Cuba lagi dalam masa sejam.' USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
  END IF;
  IF auth.uid() IS NOT NULL AND
     (to_jsonb(NEW) - ARRAY['status','updated_at']) IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['status','updated_at']) THEN
    RAISE EXCEPTION 'Kandungan pertanyaan tidak boleh diubah.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.komib_guard_inquiry() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_inquiry ON public.coop_service_inquiries;
CREATE TRIGGER trg_guard_inquiry
  BEFORE INSERT OR UPDATE ON public.coop_service_inquiries
  FOR EACH ROW EXECUTE FUNCTION public.komib_guard_inquiry();

DROP POLICY IF EXISTS inquiries_board_manage ON public.coop_service_inquiries;
DROP POLICY IF EXISTS inquiries_board_read ON public.coop_service_inquiries;
CREATE POLICY inquiries_board_read ON public.coop_service_inquiries
  FOR SELECT TO authenticated USING (public.komib_user_has_role(tenant_id));
DROP POLICY IF EXISTS inquiries_board_update ON public.coop_service_inquiries;
CREATE POLICY inquiries_board_update ON public.coop_service_inquiries
  FOR UPDATE TO authenticated
  USING (public.komib_user_has_role(tenant_id)) WITH CHECK (public.komib_user_has_role(tenant_id));
DROP POLICY IF EXISTS inquiries_secretary_delete ON public.coop_service_inquiries;
CREATE POLICY inquiries_secretary_delete ON public.coop_service_inquiries
  FOR DELETE TO authenticated USING (public.komib_user_has_role(tenant_id, 'SECRETARY'));

-- ---------------------------------------------------------------------------
-- KMB-12) Audit umum. Argumen trigger: lajur kunci utama, awalan tindakan.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.komib_audit_row()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_old JSONB := CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END;
  v_new JSONB := CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END;
  v_row JSONB := COALESCE(v_new, v_old);
BEGIN
  IF TG_OP = 'UPDATE' AND (v_old - 'updated_at') IS NOT DISTINCT FROM (v_new - 'updated_at') THEN
    RETURN NULL;
  END IF;
  INSERT INTO public.coop_audit_log
    (tenant_id, entity_type, entity_id, action, actor_auth_user_id, old_payload, new_payload, reason)
  VALUES
    ((v_row->>'tenant_id')::uuid, TG_TABLE_NAME, (v_row->>TG_ARGV[0])::uuid,
     TG_ARGV[1] || CASE TG_OP WHEN 'INSERT' THEN '_created' WHEN 'UPDATE' THEN '_updated' ELSE '_deleted' END,
     auth.uid(), v_old, v_new, 'Audit trigger');
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.komib_audit_row() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_audit_member_change ON public.coop_members;
CREATE TRIGGER trg_audit_member_change AFTER INSERT OR UPDATE OR DELETE ON public.coop_members
  FOR EACH ROW EXECUTE FUNCTION public.komib_audit_row('member_id', 'member');
DROP TRIGGER IF EXISTS trg_audit_agm_change ON public.coop_agm_reports;
CREATE TRIGGER trg_audit_agm_change AFTER INSERT OR UPDATE OR DELETE ON public.coop_agm_reports
  FOR EACH ROW EXECUTE FUNCTION public.komib_audit_row('report_id', 'agm');
DROP TRIGGER IF EXISTS trg_audit_gallery_change ON public.coop_gallery_items;
CREATE TRIGGER trg_audit_gallery_change AFTER INSERT OR UPDATE OR DELETE ON public.coop_gallery_items
  FOR EACH ROW EXECUTE FUNCTION public.komib_audit_row('gallery_id', 'gallery');
DROP TRIGGER IF EXISTS trg_audit_service_change ON public.coop_services;
CREATE TRIGGER trg_audit_service_change AFTER INSERT OR UPDATE OR DELETE ON public.coop_services
  FOR EACH ROW EXECUTE FUNCTION public.komib_audit_row('service_id', 'service');
-- Pertanyaan: penciptaan tidak diaudit supaya data peribadi pelawat tidak disalin dua kali.
DROP TRIGGER IF EXISTS trg_audit_inquiry_change ON public.coop_service_inquiries;
CREATE TRIGGER trg_audit_inquiry_change AFTER UPDATE OR DELETE ON public.coop_service_inquiries
  FOR EACH ROW EXECUTE FUNCTION public.komib_audit_row('inquiry_id', 'inquiry');

-- Bacaan audit: Pengerusi, Timbalan dan Pentadbir Sistem. Tiada sesiapa boleh mengubahnya melalui API.
GRANT SELECT ON public.coop_audit_log TO authenticated;
DROP POLICY IF EXISTS audit_oversight_read ON public.coop_audit_log;
CREATE POLICY audit_oversight_read ON public.coop_audit_log
  FOR SELECT TO authenticated
  USING (public.komib_user_has_role(tenant_id, 'CHAIRMAN')
    OR public.komib_user_has_role(tenant_id, 'DEPUTY_CHAIRMAN')
    OR public.komib_user_has_role(tenant_id, 'SYSTEM_ADMIN'));

COMMIT;
