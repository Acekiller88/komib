-- Semakan BACA SAHAJA sebelum migrasi 013. Tiada nama atau emel dipaparkan.
SELECT 'Pemegang jawatan berstatus digantung/ditolak (jangkaan 0; mereka akan hilang akses)' AS semakan, count(*)::text AS hasil
FROM public.coop_board_roles r
JOIN public.coop_members m ON m.auth_user_id = r.user_id AND m.tenant_id = r.tenant_id
WHERE m.member_status IN ('SUSPENDED', 'REJECTED')
UNION ALL
SELECT 'Rujukan resit berulang (jangkaan 0; 013 akan gagal jika ada)', count(*)::text FROM (
  SELECT 1 FROM public.coop_financial_ledger WHERE verification_status <> 'REJECTED'
  GROUP BY member_id, entry_type, lower(btrim(receipt_ref)) HAVING count(*) > 1) d
UNION ALL
SELECT 'Fail AGM lama dalam bucket awam (kekal boleh dibaca umum)', count(*)::text
FROM public.coop_agm_reports WHERE file_storage_path LIKE 'assets/%'
UNION ALL
SELECT 'Migrasi 011 dan 012 sudah ada (jangkaan 2)', count(*)::text
FROM information_schema.columns
WHERE table_schema = 'public' AND column_name IN ('collections_open', 'contact_email');
