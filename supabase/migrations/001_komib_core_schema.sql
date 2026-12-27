-- ============================================================================
-- 001_komib_core_schema.sql
-- KOMIB — Cooperative Multi-Tenant Core Schema (PostgreSQL / Supabase)
-- Run in: Supabase SQL Editor (as the project owner / postgres role).
-- Order:   001 (this) -> 002_rls_and_storage_policies.sql -> seed.sql
--
-- SECURITY INVARIANT: ZERO IC numbers, bank-account numbers, passwords, or
-- service-role keys are stored in this schema or any seed data.
-- Idempotent: safe to re-run (IF NOT EXISTS / ON CONFLICT guards).
-- ============================================================================

-- 1. coop_tenants ------------------------------------------------------------
-- One row per cooperative (enables KOMIB to resell the system white-label).
CREATE TABLE IF NOT EXISTS coop_tenants (
  tenant_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_code TEXT UNIQUE NOT NULL,            -- e.g. 'KOMIB'
  coop_name   TEXT NOT NULL,
  skm_reg_no  TEXT,                            -- [Belum Disahkan] placeholder only
  primary_hex TEXT NOT NULL DEFAULT '#130f36',
  accent_hex  TEXT NOT NULL DEFAULT '#6d28d9',
  tagline     TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. coop_board_roles --------------------------------------------------------
-- Lembaga 7-ALK membership, bound to a Supabase Auth user (auth.users.id).
-- NOTE: no FK to auth.users so seeding/invites never fail on missing rows.
CREATE TABLE IF NOT EXISTS coop_board_roles (
  user_id         UUID PRIMARY KEY,            -- = auth.users.id once linked
  tenant_id       UUID NOT NULL REFERENCES coop_tenants(tenant_id) ON DELETE CASCADE,
  display_name    TEXT NOT NULL,
  board_role      TEXT NOT NULL CHECK (board_role IN (
    'CHAIRMAN','DEPUTY_CHAIRMAN','SECRETARY','TREASURER',
    'ALK_BUSINESS','ALK_ICT','ALK_EDUCATION')),
  portfolio_title TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, board_role)               -- exactly one person per ALK seat
);

-- 3. coop_members ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS coop_members (
  member_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        UUID NOT NULL REFERENCES coop_tenants(tenant_id) ON DELETE CASCADE,
  membership_no    TEXT NOT NULL,
  full_name        TEXT NOT NULL,
  department_or_unit TEXT,
  member_status    TEXT NOT NULL DEFAULT 'PENDING_REVIEW' CHECK (
    member_status IN ('PENDING_REVIEW','ACTIVE','SUSPENDED','REJECTED')),
  approved_by      UUID,
  joined_date      DATE,
  auth_user_id     UUID UNIQUE,                -- = auth.users.id once linked
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, membership_no)
);

-- 4. coop_financial_ledger ---------------------------------------------------
-- Share capital, fees, dividends + receipt verification workflow.
CREATE TABLE IF NOT EXISTS coop_financial_ledger (
  ledger_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            UUID NOT NULL REFERENCES coop_tenants(tenant_id) ON DELETE CASCADE,
  member_id            UUID NOT NULL REFERENCES coop_members(member_id) ON DELETE RESTRICT,
  entry_type           TEXT NOT NULL CHECK (entry_type IN (
    'ENTRANCE_FEE','SHARE_CAPITAL','SUBSCRIPTION_FEE','DIVIDEND_PAYOUT')),
  amount_myr           NUMERIC(12,2) NOT NULL CHECK (amount_myr >= 0),
  receipt_ref          TEXT NOT NULL,
  receipt_storage_path TEXT,                   -- path in private 'komib-receipts' bucket
  verification_status  TEXT NOT NULL DEFAULT 'PENDING_TREASURER' CHECK (
    verification_status IN ('PENDING_TREASURER','VERIFIED','REJECTED')),
  verified_by          UUID,
  recorded_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. coop_gallery_items ------------------------------------------------------
CREATE TABLE IF NOT EXISTS coop_gallery_items (
  gallery_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    UUID NOT NULL REFERENCES coop_tenants(tenant_id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  category     TEXT NOT NULL CHECK (category IN ('GOVERNANCE','TRAINING','COMMUNITY','EVENTS')),
  image_url    TEXT NOT NULL,
  caption      TEXT,
  event_date   DATE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. coop_agm_reports --------------------------------------------------------
CREATE TABLE IF NOT EXISTS coop_agm_reports (
  report_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        UUID NOT NULL REFERENCES coop_tenants(tenant_id) ON DELETE CASCADE,
  session_year     INT NOT NULL,
  title            TEXT NOT NULL,
  summary          TEXT,
  file_storage_path TEXT,                      -- path in public 'komib-public-assets'
  approval_status  TEXT NOT NULL DEFAULT 'DRAFT' CHECK (
    approval_status IN ('DRAFT','BOARD_APPROVED','AGM_ADOPTED')),
  published_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. coop_service_inquiries --------------------------------------------------
-- White-label lead capture / service requests.
CREATE TABLE IF NOT EXISTS coop_service_inquiries (
  inquiry_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES coop_tenants(tenant_id) ON DELETE CASCADE,
  organization_name TEXT NOT NULL,
  contact_person    TEXT NOT NULL,
  service_interest  TEXT NOT NULL,
  notes             TEXT,
  status            TEXT NOT NULL DEFAULT 'NEW' CHECK (
    status IN ('NEW','IN_REVIEW','PROPOSAL_SENT','CLOSED')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Performance indexes
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_tenants_active        ON coop_tenants (is_active);
CREATE INDEX IF NOT EXISTS idx_board_roles_tenant    ON coop_board_roles (tenant_id);
CREATE INDEX IF NOT EXISTS idx_board_roles_user      ON coop_board_roles (user_id);
CREATE INDEX IF NOT EXISTS idx_members_tenant        ON coop_members (tenant_id);
CREATE INDEX IF NOT EXISTS idx_members_status        ON coop_members (member_status);
CREATE INDEX IF NOT EXISTS idx_members_auth          ON coop_members (auth_user_id);
CREATE INDEX IF NOT EXISTS idx_ledger_tenant         ON coop_financial_ledger (tenant_id);
CREATE INDEX IF NOT EXISTS idx_ledger_member         ON coop_financial_ledger (member_id);
CREATE INDEX IF NOT EXISTS idx_ledger_status         ON coop_financial_ledger (verification_status);
CREATE INDEX IF NOT EXISTS idx_ledger_recorded       ON coop_financial_ledger (recorded_at);
CREATE INDEX IF NOT EXISTS idx_gallery_tenant        ON coop_gallery_items (tenant_id);
CREATE INDEX IF NOT EXISTS idx_gallery_category      ON coop_gallery_items (category);
CREATE INDEX IF NOT EXISTS idx_gallery_published     ON coop_gallery_items (is_published);
CREATE INDEX IF NOT EXISTS idx_agm_tenant            ON coop_agm_reports (tenant_id);
CREATE INDEX IF NOT EXISTS idx_agm_status            ON coop_agm_reports (approval_status);
CREATE INDEX IF NOT EXISTS idx_agm_year              ON coop_agm_reports (session_year);
CREATE INDEX IF NOT EXISTS idx_inquiries_tenant      ON coop_service_inquiries (tenant_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_status      ON coop_service_inquiries (status);

-- ============================================================================
-- updated_at trigger (applied to every table)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tenants_updated ON coop_tenants;
CREATE TRIGGER trg_tenants_updated BEFORE UPDATE ON coop_tenants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_board_roles_updated ON coop_board_roles;
CREATE TRIGGER trg_board_roles_updated BEFORE UPDATE ON coop_board_roles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_members_updated ON coop_members;
CREATE TRIGGER trg_members_updated BEFORE UPDATE ON coop_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_ledger_updated ON coop_financial_ledger;
CREATE TRIGGER trg_ledger_updated BEFORE UPDATE ON coop_financial_ledger
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_gallery_updated ON coop_gallery_items;
CREATE TRIGGER trg_gallery_updated BEFORE UPDATE ON coop_gallery_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_agm_updated ON coop_agm_reports;
CREATE TRIGGER trg_agm_updated BEFORE UPDATE ON coop_agm_reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_inquiries_updated ON coop_service_inquiries;
CREATE TRIGGER trg_inquiries_updated BEFORE UPDATE ON coop_service_inquiries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
