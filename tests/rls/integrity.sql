-- Ujian akses migrasi 010 hingga 012. Setiap kes: peranan, SQL, hasil dijangka (bilangan baris, atau DENY).
\set ON_ERROR_STOP 1
\set T '''00000000-0000-0000-0000-0000000000aa'''
CREATE TABLE public.t_result(n serial, name text, ok boolean, got text);
CREATE FUNCTION public.t_uid(p text) RETURNS text LANGUAGE sql AS $$
  SELECT '00000000-0000-0000-0000-0000000000' || CASE p WHEN 'treasurer' THEN '01' WHEN 'secretary' THEN '02'
    WHEN 'chairman' THEN '03' WHEN 'ict' THEN '04' WHEN 'ahli' THEN '11' WHEN 'deputy' THEN '05' WHEN 'sysadmin' THEN '06' END $$;
CREATE FUNCTION public.t(p_name text, p_who text, p_sql text, p_want text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE n int; got text;
BEGIN
  PERFORM set_config('request.uid', CASE WHEN p_who = 'sql' THEN '' ELSE public.t_uid(p_who) END, true);
  IF p_who = 'anon' THEN SET LOCAL ROLE anon; ELSIF p_who <> 'sql' THEN SET LOCAL ROLE authenticated; END IF;
  BEGIN EXECUTE p_sql; GET DIAGNOSTICS n = ROW_COUNT; got := n::text;
  EXCEPTION WHEN insufficient_privilege THEN got := 'DENY'; END;
  RESET ROLE; PERFORM set_config('request.uid', '', true);
  INSERT INTO public.t_result(name, ok, got) VALUES (p_name, got = p_want OR (p_want = 'DENY' AND got = '0'), got);
END $$;

INSERT INTO coop_tenants(tenant_id, tenant_code, coop_name) VALUES (:T, 'T', 'T'); -- collections_open lalai FALSE
INSERT INTO coop_board_roles(user_id, tenant_id, display_name, board_role, portfolio_title)
  SELECT t_uid(w)::uuid, :T, w, r, r FROM (VALUES ('treasurer','TREASURER'),('secretary','SECRETARY'),
    ('chairman','CHAIRMAN'),('deputy','DEPUTY_CHAIRMAN'),('ict','ALK_ICT'),('sysadmin','SYSTEM_ADMIN')) v(w, r);
INSERT INTO coop_members(member_id, tenant_id, membership_no, full_name, member_status, auth_user_id)
  SELECT ('00000000-0000-0000-0000-0000000000' || s)::uuid, :T, s, w, 'ACTIVE', t_uid(w)::uuid
  FROM (VALUES ('b1','ahli'),('b2','treasurer'),('b3','chairman')) v(s, w);
INSERT INTO storage.objects(bucket_id, name)
  SELECT 'komib-receipts', 'receipts/00000000-0000-0000-0000-0000000000aa/00000000-0000-0000-0000-0000000000b1/' || f
  FROM unnest(ARRAY['a.pdf','b.pdf','yatim.pdf']) f;
INSERT INTO storage.objects(bucket_id, name) VALUES
  ('komib-public-assets', 'assets/00000000-0000-0000-0000-0000000000aa/agm/adopted.pdf'),
  ('komib-public-assets', 'assets/00000000-0000-0000-0000-0000000000aa/agm/draf.pdf');
INSERT INTO coop_agm_reports(tenant_id, session_year, title, approval_status, file_storage_path) VALUES
  (:T, 2024, 'adopted', 'AGM_ADOPTED', 'assets/00000000-0000-0000-0000-0000000000aa/agm/adopted.pdf'),
  (:T, 2025, 'approved', 'BOARD_APPROVED', NULL), (:T, 2026, 'draf', 'DRAFT', NULL);

\set INS 'INSERT INTO coop_financial_ledger(tenant_id,member_id,entry_type,amount_myr,receipt_ref,receipt_storage_path,verification_status) VALUES (''00000000-0000-0000-0000-0000000000aa'',''00000000-0000-0000-0000-0000000000'
\set P 'receipts/00000000-0000-0000-0000-0000000000aa/00000000-0000-0000-0000-0000000000b1/'
\o /dev/null
-- Suis kutipan (011)
SELECT t('Lalai: kutipan tertutup', 'sql', $$UPDATE coop_tenants SET tagline=tagline WHERE collections_open=false$$, '1');
SELECT t('TOLAK: ahli hantar resit semasa tertutup', 'ahli', :'INS' || 'b1'',''SHARE_CAPITAL'',100,''G'',NULL,''PENDING_TREASURER'')', 'DENY');
SELECT t('TOLAK: ahli muat naik fail semasa tertutup', 'ahli', 'INSERT INTO storage.objects(bucket_id,name) VALUES (''komib-receipts'',''' || :'P' || 'g.pdf'')', 'DENY');
SELECT t('TOLAK: Bendahari buka kutipan', 'treasurer', $$UPDATE coop_tenants SET collections_open=true$$, 'DENY');
SELECT t('TOLAK: Setiausaha buka kutipan', 'secretary', $$UPDATE coop_tenants SET collections_open=true$$, 'DENY');
SELECT t('TOLAK: ahli buka kutipan', 'ahli', $$UPDATE coop_tenants SET collections_open=true$$, 'DENY');
SELECT t('Pentadbir Sistem buka kutipan', 'sysadmin', $$UPDATE coop_tenants SET collections_open=true$$, '1');
SELECT t('Pembukaan diaudit dengan pelaku', 'sql', $$UPDATE coop_audit_log SET reason=reason WHERE action='collections_opened' AND actor_auth_user_id=t_uid('sysadmin')::uuid$$, '1');
SELECT t('Ahli muat naik fail selepas dibuka', 'ahli', 'INSERT INTO storage.objects(bucket_id,name) VALUES (''komib-receipts'',''' || :'P' || 'g.pdf'')', '1');
SELECT t('TOLAK: laluan fail tidak sah', 'ahli', $$INSERT INTO storage.objects(bucket_id,name) VALUES ('komib-receipts','receipts/x/y/z.pdf')$$, 'DENY');
-- Lejar
SELECT t('Ahli hantar resit A', 'ahli', :'INS' || 'b1'',''SHARE_CAPITAL'',100,''A'',''' || :'P' || 'a.pdf'',''PENDING_TREASURER'')', '1');
SELECT t('Ahli hantar resit B', 'ahli', :'INS' || 'b1'',''SHARE_CAPITAL'',100,''B'',''' || :'P' || 'b.pdf'',''PENDING_TREASURER'')', '1');
SELECT t('Bendahari hantar resit sendiri', 'treasurer', :'INS' || 'b2'',''SHARE_CAPITAL'',100,''TR'',NULL,''PENDING_TREASURER'')', '1');
SELECT t('Bendahari cipta dividen ahli', 'treasurer', :'INS' || 'b1'',''DIVIDEND_PAYOUT'',5,''DV'',NULL,''PENDING_TREASURER'')', '1');
SELECT t('Pengerusi hantar resit sendiri', 'chairman', :'INS' || 'b3'',''SHARE_CAPITAL'',100,''CH'',NULL,''PENDING_TREASURER'')', '1');
SELECT t('TOLAK: Bendahari cipta terus VERIFIED', 'treasurer', :'INS' || 'b2'',''DIVIDEND_PAYOUT'',5000,''X'',NULL,''VERIFIED'')', 'DENY');
SELECT t('TOLAK: Bendahari ubah jumlah menunggu', 'treasurer', $$UPDATE coop_financial_ledger SET amount_myr=9999 WHERE receipt_ref='A'$$, 'DENY');
SELECT t('TOLAK: ubah jumlah semasa meluluskan', 'treasurer', $$UPDATE coop_financial_ledger SET amount_myr=9999, verification_status='VERIFIED' WHERE receipt_ref='A'$$, 'DENY');
SELECT t('Bendahari luluskan resit ahli', 'treasurer', $$UPDATE coop_financial_ledger SET verification_status='VERIFIED', verified_by='00000000-0000-0000-0000-000000000099' WHERE receipt_ref='A'$$, '1');
SELECT t('verified_by palsu diganti ID sebenar', 'sql', $$UPDATE coop_financial_ledger SET updated_at=now() WHERE receipt_ref='A' AND verified_by=t_uid('treasurer')::uuid$$, '1');
SELECT t('TOLAK: ubah jumlah selepas VERIFIED', 'treasurer', $$UPDATE coop_financial_ledger SET amount_myr=9999 WHERE receipt_ref='A'$$, 'DENY');
SELECT t('TOLAK: batalkan VERIFIED', 'treasurer', $$UPDATE coop_financial_ledger SET verification_status='PENDING_TREASURER' WHERE receipt_ref='A'$$, 'DENY');
SELECT t('TOLAK: Bendahari lulus resit sendiri', 'treasurer', $$UPDATE coop_financial_ledger SET verification_status='VERIFIED' WHERE receipt_ref='TR'$$, 'DENY');
SELECT t('TOLAK: Bendahari lulus entri ciptaan sendiri', 'treasurer', $$UPDATE coop_financial_ledger SET verification_status='VERIFIED' WHERE receipt_ref='DV'$$, 'DENY');
SELECT t('TOLAK: Pengerusi lulus resit ahli biasa', 'chairman', $$UPDATE coop_financial_ledger SET verification_status='VERIFIED' WHERE receipt_ref='B'$$, 'DENY');
SELECT t('TOLAK: ALK lain lulus rekod Bendahari', 'ict', $$UPDATE coop_financial_ledger SET verification_status='VERIFIED' WHERE receipt_ref='TR'$$, 'DENY');
SELECT t('Pengerusi lulus resit Bendahari', 'chairman', $$UPDATE coop_financial_ledger SET verification_status='VERIFIED' WHERE receipt_ref='TR'$$, '1');
SELECT t('Timbalan lulus dividen ciptaan Bendahari', 'deputy', $$UPDATE coop_financial_ledger SET verification_status='VERIFIED' WHERE receipt_ref='DV'$$, '1');
SELECT t('TOLAK: Pengerusi lulus resit sendiri', 'chairman', $$UPDATE coop_financial_ledger SET verification_status='VERIFIED' WHERE receipt_ref='CH'$$, 'DENY');
SELECT t('Bendahari lulus resit Pengerusi', 'treasurer', $$UPDATE coop_financial_ledger SET verification_status='VERIFIED' WHERE receipt_ref='CH'$$, '1');
SELECT t('Pembetulan melalui SQL Editor', 'sql', $$UPDATE coop_financial_ledger SET amount_myr=101 WHERE receipt_ref='A'$$, '1');
SELECT t('Pembetulan itu diaudit', 'sql', $$UPDATE coop_audit_log SET reason=reason WHERE action='ledger_updated' AND old_payload->>'amount_myr'='100.00' AND new_payload->>'amount_myr'='101.00'$$, '1');
-- Resit (tarik balik dan pembersihan mesti berfungsi walaupun kutipan ditutup semula)
SELECT t('Pentadbir Sistem tutup kutipan', 'sysadmin', $$UPDATE coop_tenants SET collections_open=false$$, '1');
SELECT t('TOLAK: ahli padam resit VERIFIED', 'ahli', 'DELETE FROM storage.objects WHERE name=''' || :'P' || 'a.pdf''', 'DENY');
SELECT t('TOLAK: Bendahari padam resit', 'treasurer', 'DELETE FROM storage.objects WHERE name=''' || :'P' || 'a.pdf''', 'DENY');
SELECT t('Ahli tarik balik resit menunggu', 'ahli', $$DELETE FROM coop_financial_ledger WHERE receipt_ref='B'$$, '1');
SELECT t('Ahli padam fail selepas tarik balik', 'ahli', 'DELETE FROM storage.objects WHERE name=''' || :'P' || 'b.pdf''', '1');
SELECT t('Ahli bersihkan fail yatim', 'ahli', 'DELETE FROM storage.objects WHERE name=''' || :'P' || 'yatim.pdf''', '1');
-- AGM
SELECT t('TOLAK: Setiausaha ubah tajuk adopted', 'secretary', $$UPDATE coop_agm_reports SET title='x' WHERE session_year=2024$$, 'DENY');
SELECT t('TOLAK: Setiausaha turunkan adopted ke draf', 'secretary', $$UPDATE coop_agm_reports SET approval_status='DRAFT' WHERE session_year=2024$$, 'DENY');
SELECT t('TOLAK: Setiausaha padam adopted', 'secretary', $$DELETE FROM coop_agm_reports WHERE session_year=2024$$, 'DENY');
SELECT t('TOLAK: terbit terus daripada draf', 'secretary', $$UPDATE coop_agm_reports SET approval_status='AGM_ADOPTED' WHERE session_year=2026$$, 'DENY');
SELECT t('TOLAK: ubah kandungan semasa terbit', 'secretary', $$UPDATE coop_agm_reports SET approval_status='AGM_ADOPTED', title='x' WHERE session_year=2025$$, 'DENY');
SELECT t('TOLAK: Pengerusi terbitkan', 'chairman', $$UPDATE coop_agm_reports SET approval_status='AGM_ADOPTED' WHERE session_year=2025$$, 'DENY');
SELECT t('Setiausaha terbitkan BOARD_APPROVED', 'secretary', $$UPDATE coop_agm_reports SET approval_status='AGM_ADOPTED', published_at=now() WHERE session_year=2025$$, '1');
SELECT t('ALK luluskan draf', 'ict', $$UPDATE coop_agm_reports SET approval_status='BOARD_APPROVED' WHERE session_year=2026$$, '1');
SELECT t('TOLAK: padam fail adopted', 'ict', $$DELETE FROM storage.objects WHERE name LIKE '%adopted.pdf'$$, 'DENY');
SELECT t('ALK padam fail draf', 'ict', $$DELETE FROM storage.objects WHERE name LIKE '%draf.pdf'$$, '1');
-- Pertanyaan awam (012)
\set Q 'INSERT INTO coop_service_inquiries(tenant_id,organization_name,contact_person,service_interest,contact_email,contact_phone) VALUES (''00000000-0000-0000-0000-0000000000aa'',''o'',''p'',''s'','
SELECT t('Awam hantar pertanyaan dengan emel', 'anon', :'Q' || '''a@b.my'',''+60 3-1234'')', '1');
SELECT t('Awam hantar tanpa telefon', 'anon', :'Q' || '''a@b.my'',NULL)', '1');
SELECT t('TOLAK: tanpa emel', 'anon', :'Q' || 'NULL,NULL)', 'DENY');
SELECT t('TOLAK: emel tidak sah', 'anon', :'Q' || '''bukan-emel'',NULL)', 'DENY');
SELECT t('TOLAK: telefon mengandungi teks', 'anon', :'Q' || '''a@b.my'',''<script>'')', 'DENY');
SELECT t('TOLAK: awam membaca pertanyaan', 'anon', 'SELECT * FROM coop_service_inquiries', 'DENY');
SELECT t('Lembaga membaca emel pertanyaan', 'ict', $$SELECT * FROM coop_service_inquiries WHERE contact_email='a@b.my'$$, '2');
\o
\pset tuples_only on
\pset format unaligned
SELECT CASE WHEN ok THEN 'LULUS ' ELSE 'GAGAL ' END || name || CASE WHEN ok THEN '' ELSE ' -> ' || got END FROM t_result ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || ' lulus / ' || count(*) FILTER (WHERE NOT ok) || ' gagal' FROM t_result;
DO $$ BEGIN IF EXISTS (SELECT 1 FROM t_result WHERE NOT ok) THEN RAISE EXCEPTION 'Ujian akses gagal'; END IF; END $$;
