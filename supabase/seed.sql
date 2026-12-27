-- ============================================================================
-- seed.sql  (KOMIB — zero-PII seed data for UAT)
-- Run AFTER 001, 002 and 003. Executed as the project owner (bypasses RLS), so
-- the 7-ALK board roster and members can be inserted before Auth accounts exist.
--
-- ZERO PII: no IC numbers, no bank accounts, no passwords, no service-role key.
-- Names used are the publicly-listed 7-ALK portfolio holders (names only).
--
-- AUTO-LINKING: if you first create Supabase Auth accounts with the emails
--   treasurer@komib.local  (role TREASURER    -> Zalina)
--   secretary@komib.local  (role SECRETARY    -> Saidatul Farah)
--   sysadmin@komib.local   (role SYSTEM_ADMIN -> Pentadbir Sistem)
-- then re-run this file, the matching coop_board_roles.user_id and
-- coop_members.auth_user_id are linked automatically (idempotent).
-- ============================================================================

DO $$
DECLARE
  v_tenant    UUID;
  v_treasurer UUID;
  v_secretary UUID;
  v_sysadmin  UUID;
  v_d1 UUID; v_d2 UUID; v_d3 UUID; v_d4 UUID; v_d5 UUID;
BEGIN
  -- 1) Tenant (idempotent)
  INSERT INTO coop_tenants (tenant_code, coop_name, skm_reg_no, primary_hex, accent_hex, tagline, is_active)
  VALUES ('KOMIB', 'Koperasi MIMOS Berhad', 'SKM-XXXX-XX', '#130f36', '#6d28d9',
          'Koperasi untuk warga MIMOS — Saham, Yuran & Tadbir Urus 7-ALK.', TRUE)
  ON CONFLICT (tenant_code) DO NOTHING;

  SELECT tenant_id INTO v_tenant FROM coop_tenants WHERE tenant_code = 'KOMIB';

  -- 2) Link to real Auth accounts if they already exist
  SELECT id INTO v_treasurer FROM auth.users WHERE email = 'treasurer@komib.local';
  SELECT id INTO v_secretary FROM auth.users WHERE email = 'secretary@komib.local';
  SELECT id INTO v_sysadmin  FROM auth.users WHERE email = 'sysadmin@komib.local';

  -- 3) 7-ALK board roster (placeholder auth id until linked above)
  INSERT INTO coop_board_roles (user_id, tenant_id, display_name, board_role, portfolio_title) VALUES
    (gen_random_uuid(), v_tenant, 'Ir. Dr. Nizar',   'CHAIRMAN',        'Pengerusi'),
    (gen_random_uuid(), v_tenant, 'Siti Sarah',  'DEPUTY_CHAIRMAN', 'Timbalan Pengerusi'),
    (COALESCE(v_secretary, gen_random_uuid()), v_tenant, 'Saidatul Farah', 'SECRETARY', 'Setiausaha'),
    (COALESCE(v_treasurer, gen_random_uuid()), v_tenant, 'Zalina',     'TREASURER',       'Bendahari'),
    (gen_random_uuid(), v_tenant, 'Mohd Abu Sa''id', 'ALK_BUSINESS', 'ALK Perniagaan & Kewangan'),
    (gen_random_uuid(), v_tenant, 'Suhairi',    'ALK_ICT',         'ALK ICT & Digital'),
    (gen_random_uuid(), v_tenant, 'Adilah',     'ALK_EDUCATION',   'ALK Pendidikan & Latihan'),
    (COALESCE(v_sysadmin, gen_random_uuid()), v_tenant, 'SysAdmin KOMIB', 'SYSTEM_ADMIN', 'Pentadbir Sistem')
  ON CONFLICT (tenant_id, board_role) DO NOTHING;

  -- Ensure TREASURER / SECRETARY board roles are linked even on re-run
  IF v_treasurer IS NOT NULL THEN
    UPDATE coop_board_roles SET user_id = v_treasurer
      WHERE tenant_id = v_tenant AND board_role = 'TREASURER';
  END IF;
  IF v_secretary IS NOT NULL THEN
    UPDATE coop_board_roles SET user_id = v_secretary
      WHERE tenant_id = v_tenant AND board_role = 'SECRETARY';
  END IF;
  IF v_sysadmin IS NOT NULL THEN
    UPDATE coop_board_roles SET user_id = v_sysadmin
      WHERE tenant_id = v_tenant AND board_role = 'SYSTEM_ADMIN';
  END IF;

  -- 4) Members: 7 ALK (ACTIVE) + demo members
  INSERT INTO coop_members (tenant_id, membership_no, full_name, department_or_unit, member_status, joined_date) VALUES
    (v_tenant, 'KMB-ALK-01', 'Ir. Dr. Nizar',     'Lembaga',   'ACTIVE', '2024-01-15'),
    (v_tenant, 'KMB-ALK-02', 'Siti Sarah',        'Lembaga',   'ACTIVE', '2024-01-15'),
    (v_tenant, 'KMB-ALK-03', 'Saidatul Farah',    'Lembaga',   'ACTIVE', '2024-01-15'),
    (v_tenant, 'KMB-ALK-04', 'Zalina',            'Lembaga',   'ACTIVE', '2024-01-15'),
    (v_tenant, 'KMB-ALK-05', 'Mohd Abu Sa''id', 'Lembaga',   'ACTIVE', '2024-01-15'),
    (v_tenant, 'KMB-ALK-06', 'Suhairi',           'Lembaga',   'ACTIVE', '2024-01-15'),
    (v_tenant, 'KMB-ALK-07', 'Adilah',            'Lembaga',   'ACTIVE', '2024-01-15'),
    (v_tenant, 'KMB-0001',   'Ahmad Faizal',      'Unit Teknologi',    'ACTIVE',     '2024-03-01'),
    (v_tenant, 'KMB-0002',   'Nurul Aisyah',      'Unit Kewangan',     'ACTIVE',     '2024-03-02'),
    (v_tenant, 'KMB-0003',   'Lim Wei Jie',       'Unit Penyelidikan', 'PENDING_REVIEW', NULL),
    (v_tenant, 'KMB-0004',   'Siti Aminah',       'Unit Operasi',      'ACTIVE',     '2024-04-10'),
    (v_tenant, 'KMB-0005',   'Ravindran a/l Kumar', 'Unit Sumber Manusia', 'SUSPENDED', '2024-02-20')
  ON CONFLICT (tenant_id, membership_no) DO NOTHING;

  -- Link the two test accounts to their member rows
  IF v_treasurer IS NOT NULL THEN
    UPDATE coop_members SET auth_user_id = v_treasurer
      WHERE tenant_id = v_tenant AND membership_no = 'KMB-ALK-04';
  END IF;
  IF v_secretary IS NOT NULL THEN
    UPDATE coop_members SET auth_user_id = v_secretary
      WHERE tenant_id = v_tenant AND membership_no = 'KMB-ALK-03';
  END IF;

  -- Capture demo member ids for ledger seeding
  SELECT member_id INTO v_d1 FROM coop_members WHERE tenant_id = v_tenant AND membership_no = 'KMB-0001';
  SELECT member_id INTO v_d2 FROM coop_members WHERE tenant_id = v_tenant AND membership_no = 'KMB-0002';
  SELECT member_id INTO v_d3 FROM coop_members WHERE tenant_id = v_tenant AND membership_no = 'KMB-0003';
  SELECT member_id INTO v_d4 FROM coop_members WHERE tenant_id = v_tenant AND membership_no = 'KMB-0004';
  SELECT member_id INTO v_d5 FROM coop_members WHERE tenant_id = v_tenant AND membership_no = 'KMB-0005';

  -- 5) Financial ledger (idempotent via receipt_ref guard)
  INSERT INTO coop_financial_ledger (tenant_id, member_id, entry_type, amount_myr, receipt_ref, verification_status)
  SELECT v_tenant, v_d1, 'SHARE_CAPITAL',   200.00, 'RCP-KMB0001-SYER', 'PENDING_TREASURER'
  WHERE NOT EXISTS (SELECT 1 FROM coop_financial_ledger WHERE receipt_ref = 'RCP-KMB0001-SYER');

  INSERT INTO coop_financial_ledger (tenant_id, member_id, entry_type, amount_myr, receipt_ref, verification_status)
  SELECT v_tenant, v_d1, 'ENTRANCE_FEE',    50.00, 'RCP-KMB0001-FEE', 'VERIFIED'
  WHERE NOT EXISTS (SELECT 1 FROM coop_financial_ledger WHERE receipt_ref = 'RCP-KMB0001-FEE');

  INSERT INTO coop_financial_ledger (tenant_id, member_id, entry_type, amount_myr, receipt_ref, verification_status)
  SELECT v_tenant, v_d2, 'SHARE_CAPITAL',   200.00, 'RCP-KMB0002-SYER', 'PENDING_TREASURER'
  WHERE NOT EXISTS (SELECT 1 FROM coop_financial_ledger WHERE receipt_ref = 'RCP-KMB0002-SYER');

  INSERT INTO coop_financial_ledger (tenant_id, member_id, entry_type, amount_myr, receipt_ref, verification_status)
  SELECT v_tenant, v_d3, 'SUBSCRIPTION_FEE', 30.00, 'RCP-KMB0003-SUB', 'PENDING_TREASURER'
  WHERE NOT EXISTS (SELECT 1 FROM coop_financial_ledger WHERE receipt_ref = 'RCP-KMB0003-SUB');

  INSERT INTO coop_financial_ledger (tenant_id, member_id, entry_type, amount_myr, receipt_ref, verification_status)
  SELECT v_tenant, v_d4, 'DIVIDEND_PAYOUT',  15.00, 'RCP-KMB0004-DIV', 'VERIFIED'
  WHERE NOT EXISTS (SELECT 1 FROM coop_financial_ledger WHERE receipt_ref = 'RCP-KMB0004-DIV');

  -- 6) Gallery (published) — self-contained SVG placeholder, no external deps
  INSERT INTO coop_gallery_items (tenant_id, title, category, image_url, caption, event_date, is_published)
  SELECT v_tenant, 'Mesyuarat Agung Tahunan 2025', 'GOVERNANCE',
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="100%" height="100%" fill="%23130f36"/><text x="50%" y="50%" fill="%23ffffff" font-family="sans-serif" font-size="30" text-anchor="middle" dominant-baseline="middle">KOMIB AGM 2025</text></svg>',
    'Sidang Mesyuarat Agung Tahunan KOMIB.', '2025-06-28', TRUE
  WHERE NOT EXISTS (SELECT 1 FROM coop_gallery_items WHERE tenant_id = v_tenant AND title = 'Mesyuarat Agung Tahunan 2025');

  INSERT INTO coop_gallery_items (tenant_id, title, category, image_url, caption, event_date, is_published)
  SELECT v_tenant, 'Bengkel Literasi Koperasi', 'TRAINING',
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="100%" height="100%" fill="%236d28d9"/><text x="50%" y="50%" fill="%23ffffff" font-family="sans-serif" font-size="30" text-anchor="middle" dominant-baseline="middle">KOMIB Training</text></svg>',
    'Bengkel untuk ahli baharu.', '2025-03-12', TRUE
  WHERE NOT EXISTS (SELECT 1 FROM coop_gallery_items WHERE tenant_id = v_tenant AND title = 'Bengkel Literasi Koperasi');

  INSERT INTO coop_gallery_items (tenant_id, title, category, image_url, caption, event_date, is_published)
  SELECT v_tenant, 'Program Komuniti MIMOS', 'COMMUNITY',
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="100%" height="100%" fill="%23130f36"/><text x="50%" y="50%" fill="%23ffffff" font-family="sans-serif" font-size="30" text-anchor="middle" dominant-baseline="middle">KOMIB Community</text></svg>',
    'Aktiviti khidmat komuniti.', '2025-08-19', TRUE
  WHERE NOT EXISTS (SELECT 1 FROM coop_gallery_items WHERE tenant_id = v_tenant AND title = 'Program Komuniti MIMOS');

  INSERT INTO coop_gallery_items (tenant_id, title, category, image_url, caption, event_date, is_published)
  SELECT v_tenant, 'Hari Keluarga KOMIB', 'EVENTS',
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="100%" height="100%" fill="%236d28d9"/><text x="50%" y="50%" fill="%23ffffff" font-family="sans-serif" font-size="30" text-anchor="middle" dominant-baseline="middle">KOMIB Family Day</text></svg>',
    'Hari keluarga ahli KOMIB.', '2025-09-07', TRUE
  WHERE NOT EXISTS (SELECT 1 FROM coop_gallery_items WHERE tenant_id = v_tenant AND title = 'Hari Keluarga KOMIB');

  -- 7) AGM reports (one of each lifecycle state)
  INSERT INTO coop_agm_reports (tenant_id, session_year, title, summary, approval_status, published_at)
  SELECT v_tenant, 2023, 'Laporan Tahunan AGM 2023', 'Laporan rasmi Mesyuarat Agung Tahunan 2023 yang telah diterima pakai.', 'AGM_ADOPTED', NOW()
  WHERE NOT EXISTS (SELECT 1 FROM coop_agm_reports WHERE tenant_id = v_tenant AND session_year = 2023 AND title = 'Laporan Tahunan AGM 2023');

  INSERT INTO coop_agm_reports (tenant_id, session_year, title, summary, approval_status)
  SELECT v_tenant, 2024, 'Laporan Tahunan AGM 2024', 'Draf laporan AGM 2024 untuk semakan lembaga.', 'DRAFT'
  WHERE NOT EXISTS (SELECT 1 FROM coop_agm_reports WHERE tenant_id = v_tenant AND session_year = 2024 AND title = 'Laporan Tahunan AGM 2024');

  INSERT INTO coop_agm_reports (tenant_id, session_year, title, summary, approval_status)
  SELECT v_tenant, 2025, 'Laporan Tahunan AGM 2025', 'Laporan AGM 2025 telah diluluskan oleh lembaga.', 'BOARD_APPROVED'
  WHERE NOT EXISTS (SELECT 1 FROM coop_agm_reports WHERE tenant_id = v_tenant AND session_year = 2025 AND title = 'Laporan Tahunan AGM 2025');

  -- 8) Service inquiries (white-label leads)
  INSERT INTO coop_service_inquiries (tenant_id, organization_name, contact_person, service_interest, notes, status)
  SELECT v_tenant, 'Koperasi Maju Jaya', 'Encik Rahman', 'White-Label Portal', 'Tertarik dengan sistem portal ahli.', 'NEW'
  WHERE NOT EXISTS (SELECT 1 FROM coop_service_inquiries WHERE tenant_id = v_tenant AND organization_name = 'Koperasi Maju Jaya');

  INSERT INTO coop_service_inquiries (tenant_id, organization_name, contact_person, service_interest, notes, status)
  SELECT v_tenant, 'Koperasi Sinar AB', 'Puan Hafizah', 'Sistem Keahlian', 'Perlu sistem pendaftaran ahli digital.', 'NEW'
  WHERE NOT EXISTS (SELECT 1 FROM coop_service_inquiries WHERE tenant_id = v_tenant AND organization_name = 'Koperasi Sinar AB');

  INSERT INTO coop_service_inquiries (tenant_id, organization_name, contact_person, service_interest, notes, status)
  SELECT v_tenant, 'Koperasi NRE', 'Dr. Tan', 'Laporan AGM Digital', 'Ingin automasi laporan AGM.', 'IN_REVIEW'
  WHERE NOT EXISTS (SELECT 1 FROM coop_service_inquiries WHERE tenant_id = v_tenant AND organization_name = 'Koperasi NRE');

  -- 9) Katalog perkhidmatan (jadual coop_services — boleh diubahsuai Pentadbir Sistem)
  INSERT INTO coop_services (tenant_id, title, description, icon, sort_order, is_active)
  SELECT v_tenant, 'Modal Syer', 'Syer RM200.00 / unit — teras penyertaan ahli. Resit disahkan oleh Bendahari.', '💰', 1, TRUE
  WHERE NOT EXISTS (SELECT 1 FROM coop_services WHERE tenant_id = v_tenant AND title = 'Modal Syer');

  INSERT INTO coop_services (tenant_id, title, description, icon, sort_order, is_active)
  SELECT v_tenant, 'Yuran Masuk & Bulanan', 'Yuran masuk RM50.00; yuran bulanan RM30.00 — direkod dalam lejar peribadi.', '🧾', 2, TRUE
  WHERE NOT EXISTS (SELECT 1 FROM coop_services WHERE tenant_id = v_tenant AND title = 'Yuran Masuk & Bulanan');

  INSERT INTO coop_services (tenant_id, title, description, icon, sort_order, is_active)
  SELECT v_tenant, 'Dividen Tahunan', 'Dividen diisytiharkan pada AGM dan direkodkan oleh Bendahari.', '📈', 3, TRUE
  WHERE NOT EXISTS (SELECT 1 FROM coop_services WHERE tenant_id = v_tenant AND title = 'Dividen Tahunan');

  INSERT INTO coop_services (tenant_id, title, description, icon, sort_order, is_active)
  SELECT v_tenant, 'Pendidikan Koperasi', 'Bengkel literasi koperasi & latihan tadbir urus untuk ahli.', '🎓', 4, TRUE
  WHERE NOT EXISTS (SELECT 1 FROM coop_services WHERE tenant_id = v_tenant AND title = 'Pendidikan Koperasi');

END $$;
