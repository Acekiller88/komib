-- ============================================================================
-- 002_rls_and_storage_policies.sql
-- Row Level Security + Storage bucket policies for KOMIB multi-tenant.
-- Depends on: 001_komib_core_schema.sql
--
-- RBAC MATRIX (3-tier access)
--   PUBLIC (anon)    -> active tenant info, published gallery, adopted AGM, submit inquiries
--   MEMBER (auth)    -> own profile, own ledger rows, upload own receipts
--   SECRETARY        -> verify new members (PENDING_REVIEW -> ACTIVE),
--                       publish AGM (AGM_ADOPTED)
--   TREASURER        -> verify/reject receipts (PENDING_TREASURER -> VERIFIED/REJECTED)
--   Any board role   -> read / manage tenant-scoped admin data
--
-- SECURITY INVARIANT: the anon key is safe client-side; the service_role key
-- is NEVER used in the browser. RLS below assumes authenticated writes use the
-- anon-key client (RLS enforced) — never the service_role key from the frontend.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Helper: does the current auth user hold a board role in a tenant?
-- SECURITY DEFINER + fixed search_path avoids RLS recursion and privilege leaks.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.komib_user_has_role(p_tenant UUID, p_role TEXT DEFAULT NULL)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM coop_board_roles r
    WHERE r.user_id = auth.uid()
      AND r.tenant_id = p_tenant
      AND (p_role IS NULL OR r.board_role = p_role)
  );
$$;

-- Safe path parser: extract tenant UUID from a storage object path; false on error.
CREATE OR REPLACE FUNCTION public.komib_path_tenant_role(p_name TEXT, p_role TEXT DEFAULT NULL)
RETURNS BOOLEAN LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tenant UUID;
BEGIN
  BEGIN
    v_tenant := (split_part(p_name, '/', 2))::UUID;
  EXCEPTION WHEN OTHERS THEN
    RETURN FALSE;
  END;
  RETURN komib_user_has_role(v_tenant, p_role);
END;
$$;

-- Can the current user READ a receipt at path: receipts/{tenant_id}/{member_id}/{file}
CREATE OR REPLACE FUNCTION public.komib_can_read_receipt(p_name TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tenant UUID; v_member UUID; v_uid UUID;
BEGIN
  BEGIN
    v_tenant := (split_part(p_name, '/', 2))::UUID;
    v_member := (split_part(p_name, '/', 3))::UUID;
  EXCEPTION WHEN OTHERS THEN
    RETURN FALSE;
  END;
  SELECT auth_user_id INTO v_uid
    FROM coop_members WHERE member_id = v_member AND tenant_id = v_tenant;
  IF v_uid = auth.uid() THEN RETURN TRUE; END IF;
  RETURN komib_user_has_role(v_tenant, 'TREASURER');
END;
$$;

-- Can the current user UPLOAD a receipt (must own the member_id in the path)?
CREATE OR REPLACE FUNCTION public.komib_can_insert_receipt(p_name TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tenant UUID; v_member UUID; v_uid UUID;
BEGIN
  BEGIN
    v_tenant := (split_part(p_name, '/', 2))::UUID;
    v_member := (split_part(p_name, '/', 3))::UUID;
  EXCEPTION WHEN OTHERS THEN
    RETURN FALSE;
  END;
  SELECT auth_user_id INTO v_uid
    FROM coop_members WHERE member_id = v_member AND tenant_id = v_tenant;
  RETURN v_uid = auth.uid();
END;
$$;

-- ---------------------------------------------------------------------------
-- Enable RLS on all application tables
-- ---------------------------------------------------------------------------
ALTER TABLE coop_tenants          ENABLE ROW LEVEL SECURITY;
ALTER TABLE coop_board_roles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE coop_members          ENABLE ROW LEVEL SECURITY;
ALTER TABLE coop_financial_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE coop_gallery_items    ENABLE ROW LEVEL SECURITY;
ALTER TABLE coop_agm_reports      ENABLE ROW LEVEL SECURITY;
ALTER TABLE coop_service_inquiries ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- GRANTS (so RLS policies — not raw table ACLs — govern access)
-- ---------------------------------------------------------------------------
GRANT SELECT ON coop_tenants           TO anon, authenticated;
GRANT SELECT ON coop_gallery_items     TO anon, authenticated;
GRANT SELECT ON coop_agm_reports       TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON coop_members           TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON coop_financial_ledger  TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON coop_gallery_items     TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON coop_agm_reports       TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON coop_board_roles       TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON coop_service_inquiries TO authenticated;

GRANT INSERT ON coop_service_inquiries TO anon;   -- public lead form (no SELECT for anon)

-- ===========================================================================
-- POLICIES  (DROP/CREATE is version-safe & idempotent)
-- ===========================================================================

-- ---- coop_tenants ---------------------------------------------------------
DROP POLICY IF EXISTS tenants_public_select ON coop_tenants;
CREATE POLICY tenants_public_select ON coop_tenants
  FOR SELECT TO anon, authenticated
  USING (is_active = TRUE);

DROP POLICY IF EXISTS tenants_board_manage ON coop_tenants;
CREATE POLICY tenants_board_manage ON coop_tenants
  FOR ALL TO authenticated
  USING (komib_user_has_role(tenant_id))
  WITH CHECK (komib_user_has_role(tenant_id));

-- ---- coop_board_roles -----------------------------------------------------
DROP POLICY IF EXISTS board_roles_board_read ON coop_board_roles;
CREATE POLICY board_roles_board_read ON coop_board_roles
  FOR SELECT TO authenticated
  USING (komib_user_has_role(tenant_id));

DROP POLICY IF EXISTS board_roles_board_manage ON coop_board_roles;
CREATE POLICY board_roles_board_manage ON coop_board_roles
  FOR ALL TO authenticated
  USING (komib_user_has_role(tenant_id))
  WITH CHECK (komib_user_has_role(tenant_id));

-- ---- coop_members ---------------------------------------------------------
DROP POLICY IF EXISTS member_read_own_profile ON coop_members;
CREATE POLICY member_read_own_profile ON coop_members
  FOR SELECT TO authenticated
  USING (auth.uid() = auth_user_id);

DROP POLICY IF EXISTS member_register ON coop_members;
CREATE POLICY member_register ON coop_members
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = auth_user_id AND member_status = 'PENDING_REVIEW');

DROP POLICY IF EXISTS board_read_members ON coop_members;
CREATE POLICY board_read_members ON coop_members
  FOR SELECT TO authenticated
  USING (komib_user_has_role(tenant_id));

DROP POLICY IF EXISTS board_insert_member ON coop_members;
CREATE POLICY board_insert_member ON coop_members
  FOR INSERT TO authenticated
  WITH CHECK (komib_user_has_role(tenant_id));

-- SECRETARY-only: verify / activate / manage member records
DROP POLICY IF EXISTS secretary_manage_members ON coop_members;
CREATE POLICY secretary_manage_members ON coop_members
  FOR UPDATE TO authenticated
  USING (komib_user_has_role(tenant_id, 'SECRETARY'))
  WITH CHECK (komib_user_has_role(tenant_id, 'SECRETARY'));

DROP POLICY IF EXISTS secretary_delete_members ON coop_members;
CREATE POLICY secretary_delete_members ON coop_members
  FOR DELETE TO authenticated
  USING (komib_user_has_role(tenant_id, 'SECRETARY'));

-- ---- coop_financial_ledger ------------------------------------------------
DROP POLICY IF EXISTS ledger_board_read ON coop_financial_ledger;
CREATE POLICY ledger_board_read ON coop_financial_ledger
  FOR SELECT TO authenticated
  USING (komib_user_has_role(tenant_id));

DROP POLICY IF EXISTS ledger_member_read_own ON coop_financial_ledger;
CREATE POLICY ledger_member_read_own ON coop_financial_ledger
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM coop_members m
    WHERE m.member_id = coop_financial_ledger.member_id
      AND m.auth_user_id = auth.uid()));

DROP POLICY IF EXISTS ledger_member_insert_own ON coop_financial_ledger;
CREATE POLICY ledger_member_insert_own ON coop_financial_ledger
  FOR INSERT TO authenticated
  WITH CHECK (
    verification_status = 'PENDING_TREASURER'
    AND EXISTS (
      SELECT 1 FROM coop_members m
      WHERE m.member_id = coop_financial_ledger.member_id
        AND m.tenant_id = coop_financial_ledger.tenant_id
        AND m.auth_user_id = auth.uid()));

-- Board may also post manual entries (e.g. dividends) for the tenant.
DROP POLICY IF EXISTS ledger_board_insert ON coop_financial_ledger;
CREATE POLICY ledger_board_insert ON coop_financial_ledger
  FOR INSERT TO authenticated
  WITH CHECK (komib_user_has_role(tenant_id));

-- TREASURER-only: verify / reject receipts.
DROP POLICY IF EXISTS ledger_treasurer_verify ON coop_financial_ledger;
CREATE POLICY ledger_treasurer_verify ON coop_financial_ledger
  FOR UPDATE TO authenticated
  USING (komib_user_has_role(tenant_id, 'TREASURER'))
  WITH CHECK (komib_user_has_role(tenant_id, 'TREASURER'));

-- Member may withdraw their own still-pending receipt.
DROP POLICY IF EXISTS ledger_member_delete_own ON coop_financial_ledger;
CREATE POLICY ledger_member_delete_own ON coop_financial_ledger
  FOR DELETE TO authenticated
  USING (verification_status = 'PENDING_TREASURER'
    AND EXISTS (
      SELECT 1 FROM coop_members m
      WHERE m.member_id = coop_financial_ledger.member_id
        AND m.auth_user_id = auth.uid()));

-- ---- coop_gallery_items ---------------------------------------------------
DROP POLICY IF EXISTS gallery_public_read ON coop_gallery_items;
CREATE POLICY gallery_public_read ON coop_gallery_items
  FOR SELECT TO anon, authenticated
  USING (is_published = TRUE);

DROP POLICY IF EXISTS gallery_board_manage ON coop_gallery_items;
CREATE POLICY gallery_board_manage ON coop_gallery_items
  FOR ALL TO authenticated
  USING (komib_user_has_role(tenant_id))
  WITH CHECK (komib_user_has_role(tenant_id));

-- ---- coop_agm_reports -----------------------------------------------------
DROP POLICY IF EXISTS agm_public_read ON coop_agm_reports;
CREATE POLICY agm_public_read ON coop_agm_reports
  FOR SELECT TO anon, authenticated
  USING (approval_status IN ('BOARD_APPROVED', 'AGM_ADOPTED'));

DROP POLICY IF EXISTS agm_board_read ON coop_agm_reports;
CREATE POLICY agm_board_read ON coop_agm_reports
  FOR SELECT TO authenticated
  USING (komib_user_has_role(tenant_id));

-- Board may create/edit/delete AGM reports, but NOT promote to AGM_ADOPTED
-- (that transition is gated to the SECRETARY below).
DROP POLICY IF EXISTS agm_board_manage ON coop_agm_reports;
CREATE POLICY agm_board_manage ON coop_agm_reports
  FOR ALL TO authenticated
  USING (komib_user_has_role(tenant_id))
  WITH CHECK (komib_user_has_role(tenant_id)
    AND approval_status IN ('DRAFT', 'BOARD_APPROVED'));

-- SECRETARY-only: publish (AGM_ADOPTED).
DROP POLICY IF EXISTS agm_secretary_publish ON coop_agm_reports;
CREATE POLICY agm_secretary_publish ON coop_agm_reports
  FOR UPDATE TO authenticated
  USING (komib_user_has_role(tenant_id, 'SECRETARY'))
  WITH CHECK (komib_user_has_role(tenant_id, 'SECRETARY'));

-- ---- coop_service_inquiries -----------------------------------------------
DROP POLICY IF EXISTS inquiries_public_insert ON coop_service_inquiries;
CREATE POLICY inquiries_public_insert ON coop_service_inquiries
  FOR INSERT TO anon, authenticated
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS inquiries_board_manage ON coop_service_inquiries;
CREATE POLICY inquiries_board_manage ON coop_service_inquiries
  FOR ALL TO authenticated
  USING (komib_user_has_role(tenant_id))
  WITH CHECK (komib_user_has_role(tenant_id));

-- ===========================================================================
-- STORAGE BUCKETS
-- ===========================================================================
-- Private receipts bucket: PDF / JPG / PNG, max 5 MB.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('komib-receipts', 'komib-receipts', false, 5242880,
        ARRAY['application/pdf','image/jpeg','image/png'])
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public assets bucket (gallery / AGM files): images + svg, max 10 MB.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('komib-public-assets', 'komib-public-assets', true, 10485760,
        ARRAY['image/jpeg','image/png','image/webp','image/svg+xml','application/pdf'])
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON storage.objects TO anon, authenticated;

-- receipts: private — owner (member) or TREASURER may read
DROP POLICY IF EXISTS receipts_select ON storage.objects;
CREATE POLICY receipts_select ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'komib-receipts' AND public.komib_can_read_receipt(name));

-- receipts: only the owning member may upload into their own folder
DROP POLICY IF EXISTS receipts_insert ON storage.objects;
CREATE POLICY receipts_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'komib-receipts' AND public.komib_can_insert_receipt(name));

-- receipts: owner or TREASURER may delete
DROP POLICY IF EXISTS receipts_delete ON storage.objects;
CREATE POLICY receipts_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'komib-receipts' AND public.komib_can_read_receipt(name));

-- public-assets: anyone (incl. anon) may read
DROP POLICY IF EXISTS public_assets_select ON storage.objects;
CREATE POLICY public_assets_select ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'komib-public-assets');

-- public-assets: only board members may upload/manage (path: assets/{tenant_id}/...)
DROP POLICY IF EXISTS public_assets_insert ON storage.objects;
CREATE POLICY public_assets_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'komib-public-assets'
    AND public.komib_path_tenant_role(name));

DROP POLICY IF EXISTS public_assets_delete ON storage.objects;
CREATE POLICY public_assets_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'komib-public-assets'
    AND public.komib_path_tenant_role(name));
