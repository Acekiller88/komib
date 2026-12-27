-- ============================================================================
-- 003_content_and_system_admin.sql
-- Kuasa Pentadbir Sistem (SYSTEM_ADMIN) + kandungan boleh ubahsuai:
--   1. Peranan baru SYSTEM_ADMIN (Pentadbir Sistem) dalam coop_board_roles
--   2. Jadual baru coop_services — katalog perkhidmatan dinamik (paparan awam)
--   3. Tetapan portal (coop_tenants): kemas kini DIS Darkatkan kepada
--      SYSTEM_ADMIN sahaja (nama, tagline, no. SKM, warna white-label)
--   4. Galeri & AGM: CRUD kandungan kekal untuk semua 7-ALK (RLS sedia ada);
--      penerbitan AGM (AGM_ADOPTED) kekal eksklusif SECRETARY (002).
-- Depends on: 001_komib_core_schema.sql, 002_rls_and_storage_policies.sql
-- Idempotent: selamat re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) Peranan baru: SYSTEM_ADMIN
--    (0001 CHECK lama dilucut & diganti — bukti kuasa 8 peranan)
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  c TEXT;
BEGIN
  SELECT conname INTO c
    FROM pg_constraint
   WHERE conrelid = 'coop_board_roles'::regclass
     AND contype = 'c'
     AND pg_get_constraintdef(oid) LIKE '%board_role%'
     AND pg_get_constraintdef(oid) NOT LIKE '%SYSTEM_ADMIN%'
   LIMIT 1;
  IF c IS NOT NULL THEN
    EXECUTE 'ALTER TABLE coop_board_roles DROP CONSTRAINT ' || c;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'coop_board_roles'::regclass
       AND contype = 'c'
       AND pg_get_constraintdef(oid) LIKE '%SYSTEM_ADMIN%'
  ) THEN
    ALTER TABLE coop_board_roles
      ADD CONSTRAINT coop_board_roles_board_role_check CHECK (board_role IN (
        'CHAIRMAN','DEPUTY_CHAIRMAN','SECRETARY','TREASURER',
        'ALK_BUSINESS','ALK_ICT','ALK_EDUCATION','SYSTEM_ADMIN'));
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 2) Jadual katalog perkhidmatan (dinamik — diguna oleh seksyen awam)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS coop_services (
  service_id  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID NOT NULL REFERENCES coop_tenants(tenant_id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT,
  icon        TEXT NOT NULL DEFAULT '✨',
  sort_order  INT  NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_services_tenant      ON coop_services (tenant_id);
CREATE INDEX IF NOT EXISTS idx_services_active_sort ON coop_services (is_active, sort_order);

DROP TRIGGER IF EXISTS trg_services_updated_at ON coop_services;
CREATE TRIGGER trg_services_updated_at
  BEFORE UPDATE ON coop_services
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE coop_services ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON coop_services TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON coop_services TO authenticated;

DROP POLICY IF EXISTS services_public_select ON coop_services;
CREATE POLICY services_public_select ON coop_services
  FOR SELECT TO anon, authenticated
  USING (is_active = TRUE);

-- Board boleh melihat katalog penuh (termasuk item tidak aktif) — baca sahaja.
DROP POLICY IF EXISTS services_board_read ON coop_services;
CREATE POLICY services_board_read ON coop_services
  FOR SELECT TO authenticated
  USING (komib_user_has_role(tenant_id));

-- Pentadbir Sistem SAHAJA boleh tambah/edit/padam katalog perkhidmatan.
DROP POLICY IF EXISTS services_system_admin_write ON coop_services;
CREATE POLICY services_system_admin_write ON coop_services
  FOR ALL TO authenticated
  USING (komib_user_has_role(tenant_id, 'SYSTEM_ADMIN'))
  WITH CHECK (komib_user_has_role(tenant_id, 'SYSTEM_ADMIN'));

-- ---------------------------------------------------------------------------
-- 3) Tetapan portal (coop_tenants): kemas kini -> SYSTEM_ADMIN sahaja.
--    (menggantikan tenants_board_manage yang memberi kuasa ALL kepada board)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS tenants_board_manage ON coop_tenants;

-- Board masih boleh membaca tenant walaupun tidak aktif (untuk re-aktivasi).
DROP POLICY IF EXISTS tenants_board_read ON coop_tenants;
CREATE POLICY tenants_board_read ON coop_tenants
  FOR SELECT TO authenticated
  USING (komib_user_has_role(tenant_id));

DROP POLICY IF EXISTS tenants_system_admin_manage ON coop_tenants;
CREATE POLICY tenants_system_admin_manage ON coop_tenants
  FOR ALL TO authenticated
  USING (komib_user_has_role(tenant_id, 'SYSTEM_ADMIN'))
  WITH CHECK (komib_user_has_role(tenant_id, 'SYSTEM_ADMIN'));

-- Galeri & AGM: tiada pindaan polisi — CRUD kandungan sudah diliputi
-- gallery_board_manage / agm_board_manage (semua 7-ALK), penerbitan AGM
-- kekal agm_secretary_publish (SECRETARY sahaja).
