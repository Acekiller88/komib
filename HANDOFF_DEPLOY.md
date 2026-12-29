# HANDOFF — KOMIB Portal & 7-ALK

> Ringkasan serahan kerja untuk audit, migrasi, dan deployment. Dokumen terperinci:
> [docs/PRODUCTION_RECONCILIATION.md](docs/PRODUCTION_RECONCILIATION.md).

## 1. Status semasa

| Komponen | Status |
|---|---|
| Skema inti + RLS + RBAC | Migrasi `001`–`008` telah digunakan |
| Audit, archive, dan guard ahli aktif | Migrasi `009_audit_and_active_member_guard.sql` telah digunakan |
| Lembaga 7-ALK + SYSTEM_ADMIN | Dipadankan dengan ID Auth yang disahkan |
| Ahli biasa yang disahkan pengguna | 10 akaun diaktifkan; `approved_by`/`joined_date` kekal `NULL` |
| Data demo produksi | Lejar/galeri/AGM/pertanyaan demo telah diarkib dan dikeluarkan |
| Seed produksi | `supabase/seed.sql` kini non-destructive dan tidak mencipta data demo |
| UI Bahasa Melayu | Status permohonan, SKM belum disahkan, dan borang resit dikemas kini |
| QA automatik | `npm test` — 109 ujian demo + 108 ujian akses RLS lulus |

**Jangan anggap deployment produksi selesai hanya kerana build berjaya.** Keputusan
pengguna untuk sepuluh akaun biasa telah direkodkan. No. SKM, struktur yuran,
AGM, dan kandungan galeri masih memerlukan rekod rasmi sebelum diterbitkan;
UAT produksi masih perlu diselesaikan.

## 2. Peraturan keras

1. Gunakan projek Supabase dan repositori KOMIB yang berasingan daripada MIMOS
   Academy Sdn. Bhd.
2. Frontend hanya menerima URL Supabase dan anon/publishable key. Service-role
   key, kata laluan, IC, dan akaun bank dilarang dalam repo/frontend.
3. Jangan lemahkan RLS untuk memudahkan log masuk. Gunakan ID Auth yang telah
   disahkan, bukan emel sahaja, untuk pemetaan peranan.
4. Jangan cipta jumlah kewangan, resolusi AGM, tarikh pelantikan, atau nama
   pelulus tanpa bukti.
5. Akaun demo dan `demo1234` hanya untuk UAT tempatan; jangan tunjukkan ia
   sebagai log masuk produksi.

## 3. Urutan migrasi Supabase

```text
001_komib_core_schema.sql
002_rls_and_storage_policies.sql
003_content_and_system_admin.sql
004_member_insert_secretary_only.sql
005_restrict_helper_function_execution.sql
006_restrict_trigger_function_execution.sql
007_optimize_auth_rls_initplans.sql
008_rbac_hardening.sql
009_audit_and_active_member_guard.sql
010_ledger_receipt_agm_integrity.sql
011_collections_gate.sql
012_inquiry_contact.sql
013_database_hardening.sql
014_agm_edit_reapproval.sql
seed.sql
```

Urutan di atas untuk environment baharu. Dalam projek KOMIB ini, migrasi
`001`–`009` telah digunakan; jangan jalankan semula. Migrasi `010`
telah digunakan secara manual pada 29 Disember 2026; pelulus kedua (Pengerusi/Timbalan) masih
perlu disahkan Lembaga. `011` dan `012` telah digunakan pada
29 Disember 2026. Untuk `013`, jalankan
`supabase/checks/013_precheck.sql` dahulu, kemudian migrasi, kemudian deploy frontend Fasa B.
**`014` BELUM digunakan pada produksi**: boleh dijalankan sebelum atau selepas frontend Fasa C. Kutipan kekal tertutup sehingga SKM memberi kebenaran.

`seed.sql` hanya mencipta tenant shell jika belum wujud. Ia tidak menimpa tetapan
sedia ada dan tidak mencipta ahli, peranan, lejar, AGM, galeri, atau pertanyaan.

## 4. GitHub dan Vercel

1. Semak `git status`, jalankan `npm test`, dan pastikan `.env*` serta
   `js/runtime-env.js` tidak di-commit.
2. Commit/push hanya pada branch sesi yang sedang aktif.
3. Dalam Vercel, guna projek sedia ada KOMIB dan tetapkan Production + Preview:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Build command tetap `node scripts/build-config.mjs`; output directory `dist`
   (fail awam sahaja). Ikut [docs/DEPLOYMENT_CHECKLIST.md](docs/DEPLOYMENT_CHECKLIST.md).
5. Selepas deploy, pastikan tiada banner **Mod Demo**. Banner **Disambung ke Supabase**
   hanya dipaparkan kepada Pentadbir Sistem.
   Jangan kongsi atau cipta kata laluan pengguna untuk ujian.

## 5. UAT minimum

- Setiap pemegang peranan board log masuk menggunakan akaun sendiri dan sampai
  ke dashboard yang betul tanpa kelulusan Setiausaha berulang.
- Profil ujian `PENDING_REVIEW` (bukan akaun yang baru diaktifkan) tidak dapat
  memuat naik resit; API dan RLS menolak.
- Ahli `ACTIVE` boleh memuat naik resit; Bendahari sahaja boleh mengesahkan/
  menolak dan eksport CSV.
- Setiausaha sahaja boleh mengesahkan permohonan baharu dan menerbitkan AGM.
- Pentadbir Sistem sahaja boleh mengubah tetapan portal dan katalog.
- Galeri/AGM awam kekal kosong sehingga kandungan rasmi diterbitkan.

Butiran dan langkah pemulihan archive ada dalam
[docs/PRODUCTION_RECONCILIATION.md](docs/PRODUCTION_RECONCILIATION.md).
