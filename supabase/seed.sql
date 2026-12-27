-- ============================================================================
-- seed.sql — KOMIB production bootstrap (non-destructive)
--
-- Run AFTER migrations 001–009. This file deliberately creates NO demo Auth
-- accounts, board-role placeholders, member financials, AGM resolutions,
-- gallery events, service inquiries, or unverified fee figures.
--
-- The live KOMIB roster is reconciled separately against verified organisational
-- records and Supabase Auth IDs. Never use email address alone as proof of an
-- office appointment or membership. Do not put real passwords, IC numbers,
-- bank accounts, Auth IDs, or service-role keys in this file.
--
-- The SKM registration number is unknown until an official record is supplied;
-- NULL is intentional. The UI displays “Belum Disahkan” rather than inventing
-- a registration number.
-- ============================================================================

INSERT INTO public.coop_tenants
  (tenant_code, coop_name, skm_reg_no, primary_hex, accent_hex, tagline, is_active)
VALUES
  ('KOMIB',
   'Koperasi MIMOS Berhad',
   NULL,
   '#13165C',
   '#00A389',
   'Koperasi untuk warga MIMOS — Saham, Yuran & Tadbir Urus 7-ALK.',
   TRUE)
ON CONFLICT (tenant_code) DO NOTHING;

-- Intentionally no further seed rows.
-- Add verified members/office-bearers only through an audited, Auth-ID-linked
-- migration after their organisational records have been confirmed.
