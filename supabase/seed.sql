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
-- Keep the approved placeholder until an official SKM record is supplied.
-- The UI displays “Belum Disahkan” rather than treating it as a real number.
-- ============================================================================

INSERT INTO public.coop_tenants
  (tenant_code, coop_name, skm_reg_no, primary_hex, accent_hex, tagline, is_active)
VALUES
  ('KOMIB',
   'Koperasi MIMOS Berhad',
   'SKM-XXXX-XX',
   '#13165C',
   '#00A389',
   'Koperasi perkhidmatan untuk ilmu, bakat dan kerjasama warga MIMOS.',
   TRUE)
ON CONFLICT (tenant_code) DO NOTHING;

-- Intentionally no further seed rows.
-- Add verified members/office-bearers only through an audited, Auth-ID-linked
-- migration after their organisational records have been confirmed.
