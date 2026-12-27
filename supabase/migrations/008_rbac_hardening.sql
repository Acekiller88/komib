-- 008_rbac_hardening.sql
-- Pengerasan RBAC hasil audit:
--   1. coop_board_roles: tulis hanya SYSTEM_ADMIN (sebelum ini mana-mana ahli lembaga boleh ubah/padam peranan)
--   2. coop_members: buang board_insert_member (004 tidak menggugurkannya; memintas Setiausaha)
--   3. coop_financial_ledger: insert oleh lembaga -> TREASURER sahaja; insert ahli dihadkan
--   4. coop_agm_reports: lembaga tidak boleh ubah/padam laporan AGM_ADOPTED
--   5. coop_tenants: GRANT UPDATE (polisi SYSTEM_ADMIN sedia ada memerlukan grant jadual)
--   6. coop_service_inquiries: insert awam dihadkan (status NEW, tenant aktif, had panjang)
-- Idempotent: selamat re-run.

-- 1) coop_board_roles ---------------------------------------------------------
DROP POLICY IF EXISTS board_roles_board_manage ON public.coop_board_roles;
DROP POLICY IF EXISTS board_roles_sysadmin_manage ON public.coop_board_roles;
CREATE POLICY board_roles_sysadmin_manage ON public.coop_board_roles
  FOR ALL TO authenticated
  USING (public.komib_user_has_role(tenant_id, 'SYSTEM_ADMIN'))
  WITH CHECK (public.komib_user_has_role(tenant_id, 'SYSTEM_ADMIN'));

-- 2) coop_members -------------------------------------------------------------
DROP POLICY IF EXISTS board_insert_member ON public.coop_members;

-- 3) coop_financial_ledger ----------------------------------------------------
DROP POLICY IF EXISTS ledger_board_insert ON public.coop_financial_ledger;
DROP POLICY IF EXISTS ledger_treasurer_insert ON public.coop_financial_ledger;
CREATE POLICY ledger_treasurer_insert ON public.coop_financial_ledger
  FOR INSERT TO authenticated
  WITH CHECK (public.komib_user_has_role(tenant_id, 'TREASURER'));

DROP POLICY IF EXISTS ledger_member_insert_own ON public.coop_financial_ledger;
CREATE POLICY ledger_member_insert_own
  ON public.coop_financial_ledger
  FOR INSERT
  TO authenticated
  WITH CHECK (
    verification_status = 'PENDING_TREASURER'
    AND verified_by IS NULL
    AND entry_type IN ('ENTRANCE_FEE', 'SHARE_CAPITAL', 'SUBSCRIPTION_FEE')
    AND EXISTS (
      SELECT 1
      FROM public.coop_members m
      WHERE m.member_id = coop_financial_ledger.member_id
        AND m.tenant_id = coop_financial_ledger.tenant_id
        AND m.auth_user_id = (SELECT auth.uid())
    )
  );

-- 4) coop_agm_reports ---------------------------------------------------------
DROP POLICY IF EXISTS agm_board_manage ON public.coop_agm_reports;
CREATE POLICY agm_board_manage ON public.coop_agm_reports
  FOR ALL TO authenticated
  USING (public.komib_user_has_role(tenant_id) AND approval_status <> 'AGM_ADOPTED')
  WITH CHECK (public.komib_user_has_role(tenant_id)
    AND approval_status IN ('DRAFT', 'BOARD_APPROVED'));

-- 5) coop_tenants -------------------------------------------------------------
GRANT UPDATE ON public.coop_tenants TO authenticated;

-- 6) coop_service_inquiries ---------------------------------------------------
DROP POLICY IF EXISTS inquiries_public_insert ON public.coop_service_inquiries;
CREATE POLICY inquiries_public_insert ON public.coop_service_inquiries
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'NEW'
    AND char_length(organization_name) BETWEEN 1 AND 120
    AND char_length(contact_person) BETWEEN 1 AND 120
    AND char_length(service_interest) BETWEEN 1 AND 120
    AND (notes IS NULL OR char_length(notes) <= 500)
    AND EXISTS (SELECT 1 FROM public.coop_tenants t
                WHERE t.tenant_id = coop_service_inquiries.tenant_id AND t.is_active)
  );
