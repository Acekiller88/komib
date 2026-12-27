# 🚀 HANDOFF — Sedia Deploy (KOMIB Portal & 7-ALK)

> Dokumen ini ialah ringkasan serahan kerja. Salin/tampal kandungannya kepada ChatGPT
> untuk meneruskan langkah deployment, atau ikut sendiri langkah demi langkah.

---

## 1. STATUS PROJEK (SIAP 100% — tiada kod lagi perlu ditulis)

| Komponen | Fail | Status |
|---|---|---|
| Skema DB (7 jadual + trigger + indeks) | `supabase/migrations/001_komib_core_schema.sql` | ✅ |
| RLS + RBAC + 2 bucket storage | `supabase/migrations/002_rls_and_storage_policies.sql` | ✅ |
| Peranan SYSTEM_ADMIN + katalog `coop_services` | `supabase/migrations/003_content_and_system_admin.sql` | ✅ |
| Seed Zero-PII (tenant + 8 kerusi ALK + katalog + data UAT) | `supabase/seed.sql` | ✅ |
| Aplikasi statik (awam/ahli/konsol 7-ALK) | `index.html`, `css/`, `js/` | ✅ |
| PWA (installable telefon + offline shell) | `manifest.webmanifest`, `sw.js`, `icons/` | ✅ |
| Konfigurasi Vercel + CI keselamatan | `vercel.json`, `.github/workflows/security-check.yml` | ✅ |
| QA automatik | `tests/smoke-demo.mjs` — **63/63 lulus** | ✅ |
| Panduan penuh UAT | `docs/PHASE_C_IMPORT_AND_UAT.md` | ✅ |
| Logo rasmi KOMIB | `icons/` — sudah terintegrasi (navbar, login/daftar, sidebar admin, footer, favicon, PWA). **Tiada tindakan diperlukan.** | ✅ |

Stack: **Static/Vanilla JS + `@supabase/supabase-js` v2.121.0 (CDN, versi pin)** — sifar build framework.

## 2. PERATURAN KERAS (jangan langgar semasa deploy)

1. Repo GitHub baharu mesti **berasingan**: nama `komib-portal` (jangan campur dengan MIMOS Academy).
2. Projek Supabase mesti **berasingan**: `komib-production`.
3. **ZERO SECRETS**: hanya `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   (anon/publishable key). `SUPABASE_SERVICE_ROLE_KEY`, `sb_secret_…`, connection string
   berkata laluan — **DILARANG** dalam repo/env frontend. CI akan menyekat merge jika bocor.
4. **ZERO PII**: jangan tambah IC/bank/kata laluan dalam seed atau borang.

## 3. LANGKAH DEPLOY

### Langkah 1 — Supabase (SQL Editor, ikut turutan; semuanya idempotent)
```
001_komib_core_schema.sql
002_rls_and_storage_policies.sql
003_content_and_system_admin.sql
seed.sql
```
Cipta akaun Auth (Authentication → Users → Add user, **matikan "Confirm email" semasa UAT**):

> 💡 Jika "Confirm email" dibiarkan AKTIF (produksi): tetapkan **Site URL** & **Redirect URLs**
> di **Authentication → URL Configuration** ke domain Vercel anda supaya pautan pengesahan emel berfungsi.

| Emel | Peranan |
|---|---|
| `treasurer@komib.local` | TREASURER (Bendahari — Zalina) |
| `secretary@komib.local` | SECRETARY (Setiausaha — Saidatul Farah) |
| `sysadmin@komib.local` *(pilihan)* | SYSTEM_ADMIN (Pentadbir Sistem) |
| *(pilihan)* `chairman@komib.local` | CHAIRMAN |
| *(pilihan)* `ahli@komib.local` | Ahli biasa |

Kemudian **jalankan semula `seed.sql`** — ia auto-hubung `user_id`/`auth_user_id`
(tanpa perlu edit SQL secara manual).

### Langkah 2 — GitHub
1. Cipta repo baharu **`komib-portal`** (Private disyorkan).
2. Salin SEMUA fail repo ini (KECUALI `js/runtime-env.js` — sudah di-gitignore).
3. Sahkan tab **Actions** → workflow `security-check` hijau.

### Langkah 3 — Vercel
1. Import `komib-portal` → Framework Preset: **Other**
   (`vercel.json` sudah tetapkan Build Command `node scripts/build-config.mjs`, Output `.`).
2. Environment Variables (Production + Preview):

   | Key | Nilai |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | kunci anon/publishable |

3. Deploy → banner atas mesti **hijau "Disambung ke Supabase"**.
   (Jika env kosong, app kekal berjalan dalam Mod Demo — bukan ralat.)

### Langkah 4 — Smoke Test (tick semua; rujuk `docs/PHASE_C_IMPORT_AND_UAT.md`)
- [ ] UAT-1 Pendaftaran Ahli → status `PENDING_REVIEW`
- [ ] UAT-2 Muat Naik Resit (PDF/JPG/PNG ≤ 5 MB) → `PENDING_TREASURER`, fail di `komib-receipts`
- [ ] UAT-3 Kelulusan Bendahari → `VERIFIED`; Setiausaha **gagal** jika cuba (RLS)
- [ ] UAT-4 Eksport CSV (Bendahari) → Excel OK
- [ ] UAT-5 Setiausaha: sahkan ahli → `ACTIVE`; terbitkan AGM → `AGM_ADOPTED` (muncul di halaman awam)
- [ ] UAT-7 Pentadbir Sistem: tetapan portal & katalog perkhidmatan berubah serta-merta;
      peranan lain **ditolak** (RLS)

## 4. AKAUN DEMO (Mod Demo sahaja — kata laluan `demo1234`)
`treasurer@` · `secretary@` · `chairman@` · `sysadmin@` · `ahli@komib.local`

## 5. MASALAH BIASA
| Gejala | Punca | Penyelesaian |
|---|---|---|
| Banner kuning "Mod Demo" di Vercel | Env belum diisi / build lama | Isi env → Redeploy |
| `new row violates row-level security policy` | Akaun Auth belum di-link | Jalankan semula `seed.sql` |
| Gagal upload 5 MB / format lain | Had bucket | Gunakan PDF/JPG/PNG ≤ 5 MB |
| Actions merah | Pola rahsia / sintaks | Baca log workflow, jangan commit `.env` |
