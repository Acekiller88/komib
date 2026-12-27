-- 008_rbac_hardening.sql
-- RBAC hardening based on Claude Code PR #2, reconciled with live KOMIB schema.
--   1. coop_board_roles: writes restricted to SYSTEM_ADMIN.
--   2. coop_members: remove legacy broad board_insert_member policy.
--   3. coop_financial_ledger: Treasurer-only board inserts; member inserts are self-scoped.
--   4. coop_agm_reports: board cannot alter/delete AGM_ADOPTED; Secretary has one-way publish.
--   5. coop_tenants: explicit UPDATE grant for authenticated (RLS remains SYSTEM_ADMIN-only).
--   6. coop_service_inquiries: validate nonblank fields, lengths and active tenant.
--   7. anon SQL grants reduced to public reads and public inquiry INSERT.
-- Idempotent: safe to re-run.

-- 1) coop_board_roles ---------------------------------------------------------
DROP POLICY IF EXISTS board_roles_board_manage ON public.coop_board_roles;
DROP POLICY IF EXISTS board_roles_sysadmin_manage ON public.coop_board_roles;
CREATE POLICY board_roles_sysadmin_manage
  ON public.coop_board_roles
  FOR ALL TO authenticated
  USING (public.komib_user_has_role(tenant_id, 'SYSTEM_ADMIN'))
  WITH CHECK (public.komib_user_has_role(tenant_id, 'SYSTEM_ADMIN'));

-- 2) coop_members -------------------------------------------------------------
DROP POLICY IF EXISTS board_insert_member ON public.coop_members;
-- Keep secretary_insert_member and member_register: these are the intended paths.

-- 3) coop_financial_ledger ----------------------------------------------------
DROP POLICY IF EXISTS ledger_board_insert ON public.coop_financial_ledger;
DROP POLICY IF EXISTS ledger_treasurer_insert ON public.coop_financial_ledger;
CREATE POLICY ledger_treasurer_insert
  ON public.coop_financial_ledger
  FOR INSERT TO authenticated
  WITH CHECK (
    public.komib_user_has_role(tenant_id, 'TREASURER')
    AND EXISTS (
      SELECT 1
      FROM public.coop_members m
      WHERE m.member_id = coop_financial_ledger.member_id
        AND m.tenant_id = coop_financial_ledger.tenant_id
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
      SELECT 1
      FROM public.coop_members m
      WHERE m.member_id = coop_financial_ledger.member_id
        AND m.tenant_id = coop_financial_ledger.tenant_id
        AND m.auth_user_id = (SELECT auth.uid())
    )
  );

-- 4) coop_agm_reports ---------------------------------------------------------
DROP POLICY IF EXISTS agm_board_manage ON public.coop_agm_reports;
CREATE POLICY agm_board_manage
  ON public.coop_agm_reports
  FOR ALL TO authenticated
  USING (
    public.komib_user_has_role(tenant_id)
    AND approval_status IN ('DRAFT', 'BOARD_APPROVED')
  )
  WITH CHECK (
    public.komib_user_has_role(tenant_id)
    AND approval_status IN ('DRAFT', 'BOARD_APPROVED')
  );

-- agm_secretary_publish remains intentionally one-way:
-- USING BOARD_APPROVED; WITH CHECK AGM_ADOPTED. It locks adopted reports.

-- 5) coop_tenants -------------------------------------------------------------
GRANT UPDATE ON public.coop_tenants TO authenticated;

-- 6) coop_service_inquiries ---------------------------------------------------
DROP POLICY IF EXISTS inquiries_public_insert ON public.coop_service_inquiries;
CREATE POLICY inquiries_public_insert
  ON public.coop_service_inquiries
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'NEW'
    AND char_length(btrim(organization_name)) BETWEEN 1 AND 120
    AND char_length(btrim(contact_person)) BETWEEN 1 AND 120
    AND char_length(btrim(service_interest)) BETWEEN 1 AND 120
    AND (notes IS NULL OR char_length(notes) <= 500)
    AND EXISTS (
      SELECT 1
      FROM public.coop_tenants t
      WHERE t.tenant_id = coop_service_inquiries.tenant_id
        AND t.is_active = TRUE
    )
  );

-- 7) Least-privilege grants for the public API role ---------------------------
REVOKE ALL PRIVILEGES ON TABLE
  public.coop_tenants,
  public.coop_board_roles,
  public.coop_members,
  public.coop_financial_ledger,
  public.coop_gallery_items,
  public.coop_agm_reports,
  public.coop_service_inquiries,
  public.coop_services
FROM anon;

GRANT SELECT ON TABLE
  public.coop_tenants,
  public.coop_gallery_items,
  public.coop_agm_reports,
  public.coop_services
TO anon;

GRANT INSERT ON TABLE public.coop_service_inquiries TO anon;
