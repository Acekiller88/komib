-- Semakan BACA SAHAJA sebelum migrasi 010. Jalankan dalam SQL Editor dan simpan hasilnya.

-- A) Polisi sebenar (repo dan pangkalan data mungkin berbeza).
SELECT schemaname, tablename, policyname, cmd, qual, with_check
FROM pg_policies
WHERE (schemaname = 'public' AND tablename IN ('coop_financial_ledger','coop_agm_reports'))
   OR (schemaname = 'storage' AND tablename = 'objects')
ORDER BY tablename, policyname;

-- B) Transaksi yang disahkan oleh pemiliknya sendiri. Jangkaan: 0 baris.
SELECT l.ledger_id, l.entry_type, l.amount_myr, l.recorded_at
FROM public.coop_financial_ledger l
JOIN public.coop_members m USING (member_id)
WHERE l.verification_status = 'VERIFIED' AND l.verified_by = m.auth_user_id;

-- C) Jumlah semasa berbeza daripada salinan audit terakhir (petanda diubah tanpa jejak). Jangkaan: 0 baris.
SELECT l.ledger_id, (a.new_payload->>'amount_myr')::numeric AS jumlah_audit, l.amount_myr AS jumlah_semasa
FROM public.coop_financial_ledger l
JOIN LATERAL (
  SELECT new_payload FROM public.coop_audit_log
  WHERE entity_type = 'coop_financial_ledger' AND entity_id = l.ledger_id AND new_payload IS NOT NULL
  ORDER BY created_at DESC LIMIT 1) a ON TRUE
WHERE (a.new_payload->>'amount_myr')::numeric IS DISTINCT FROM l.amount_myr;

-- D) Lejar yang merujuk fail resit yang sudah tiada. Jangkaan: 0 baris.
SELECT l.ledger_id, l.verification_status
FROM public.coop_financial_ledger l
LEFT JOIN storage.objects o ON o.bucket_id = 'komib-receipts' AND o.name = l.receipt_storage_path
WHERE l.receipt_storage_path IS NOT NULL AND o.name IS NULL;
