-- 012_inquiry_contact.sql
-- Pertanyaan awam mesti mempunyai emel supaya Lembaga boleh membalas.
-- Telefon adalah pilihan. Rekod lama kekal (contact_email NULL).
-- Jalankan SEBELUM frontend yang menghantar contact_email di-deploy.
-- Depends on: 001-011. Idempotent: selamat re-run.

BEGIN;

ALTER TABLE public.coop_service_inquiries
  ADD COLUMN IF NOT EXISTS contact_email TEXT,
  ADD COLUMN IF NOT EXISTS contact_phone TEXT;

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
    AND contact_email IS NOT NULL
    AND char_length(contact_email) <= 254
    AND contact_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    AND (contact_phone IS NULL OR contact_phone ~ '^[0-9+() -]{6,30}$')
    AND EXISTS (
      SELECT 1 FROM public.coop_tenants t
      WHERE t.tenant_id = coop_service_inquiries.tenant_id AND t.is_active = TRUE
    )
  );

COMMIT;
