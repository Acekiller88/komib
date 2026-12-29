# KOMIB — Portal & Pengurusan 7-ALK (Koperasi MIMOS Berhad)

Portal rasmi **Koperasi MIMOS Berhad (KOMIB)** — penanda aras produk **White-Label Cooperative SaaS (multi-tenant)**, dibina dengan **Static/Vanilla JS + Supabase** dan sedia deploy ke **Vercel** tanpa langkah build framework.

> ⚖️ **Tadbir Urus:** KOMIB ialah entiti perundangan berasingan daripada MIMOS Academy Sdn. Bhd. Repositori ini (cth. `komib-portal`) mesti digandingkan dengan **projek Supabase berasingan** (`komib-production`) — jangan kongsi projek dengan mana-mana entiti lain.

---

## 🚀 Mula Pantas (3 minit)

1. **Buka `index.html`** terus dalam pelayar untuk **Mod Demo tempatan sahaja** — data contoh disimpan dalam pelayar dan tidak mewakili rekod organisasi. Akaun ujian dan kata laluan demo hanya dipaparkan dalam hint UAT; **jangan gunakan akaun demo sebagai log masuk produksi**.

2. Untuk **mod Live**: `cp .env.example .env.local`, isikan kunci, kemudian jalankan:
   ```bash
   node scripts/build-config.mjs   # jana js/runtime-env.js
   ```
   Buka semula `index.html` — banner bertukar kepada **Disambung ke Supabase**.

---

## 🗂️ Struktur Repositori

```
komib-portal/
├── index.html                        # Aplikasi 3-tingkat (Awam / Ahli / Konsol 7-ALK)
├── manifest.webmanifest + sw.js + icons/  # PWA — installable di skrin utama telefon + offline shell
├── css/komib-theme.css               # Identiti terkunci + micro-interactions + tema white-label
├── js/
│   ├── supabase-client.js            # Teras: env, API bersepadu Live/Demo, helpers selamat JSON
│   ├── auth-guard.js                 # Routing 3-tingkat, borang awam/ahli, muat naik resit
│   ├── admin-7alk.js                 # Konsol 7-ALK: RBAC actions + Eksport CSV
│   └── white-label.js                # Penukar tema Indigo / Emerald / Royal Blue
├── scripts/build-config.mjs          # env -> js/runtime-env.js, vendor/ dan dist/ (fail awam sahaja)
├── supabase/
│   ├── migrations/001_komib_core_schema.sql     # 7 jadual multi-tenant + indeks + trigger
│   ├── migrations/002_rls_and_storage_policies.sql  # RLS + RBAC + 2 bucket storage
│   ├── migrations/003_content_and_system_admin.sql  # Peranan SYSTEM_ADMIN + katalog coop_services
│   ├── migrations/004…009*.sql               # RBAC, audit trail, archive & guard ahli aktif
│   └── seed.sql                      # Bootstrap produksi non-destructive (tiada data demo)
├── docs/ARCHITECTURE.md, ROLE_PERMISSION_MATRIX.md, SECURITY_AUDIT.md, TEST_REPORT.md, IMPROVEMENT_ROADMAP.md, DEPLOYMENT_CHECKLIST.md
├── docs/PHASE_C_IMPORT_AND_UAT.md    # Panduan langkah-demi-langkah import & smoke test
├── docs/PRODUCTION_RECONCILIATION.md # Rekod rekonsiliasi, audit/archive & UAT produksi
├── .github/workflows/security-check.yml  # Imbasan rahsia + sintaks sebelum merge
├── vercel.json                       # Build command + header keselamatan
├── .env.example                      # Placeholder SAHAJA (zero secrets)
└── .gitignore                        # .env*, js/runtime-env.js, node_modules
```

---

## 🎨 Identiti Visual Terkunci (Korporat — berasaskan Logo Rasmi 2026)

| Token | Nilai |
|---|---|
| `--brand-primary` | `#13165C` (Deep Royal Navy — header, sidebar aktif, tajuk, butang primer) |
| `--brand-accent` | `#00A389` (Teal — badges, highlight, ikon interaktif, hover, aksen) |
| `--brand-tint` | `#E6F6F3` (Soft Teal Surface — kad sorotan, alert info, baris jadual terpilih) |
| Neutral | `#F8FAFC` (latar halaman) · `#FFFFFF` (kad/modal) · border `#E2E8F0` |
| Status | Lulus `#00A389` · Menunggu `#D97706` · Ditolak `#DC2626` (badge guna shade gelap untuk kontras AA) |
| Tipografi | Plus Jakarta Sans (tajuk) · Inter (badan) · JetBrains Mono (kod/angka) |
| Logo | `icons/logo-komib-480.webp` (log masuk, footer) · `icons/emblem-komib-112.webp` (pengepala) · fail asal PNG disimpan dalam `icons/` |
| Micro-interactions | `.btn-tactile` · `.card-elevate` |
| Carta kewangan | Chart.js 4.6.4 (pin), dimuat hanya apabila konsol dibuka |
| Tema white-label | KOMIB Korporat · Emerald · Royal Blue (pratonton dalam Tetapan, Pentadbir Sistem) |

Mod LIVE mengambil warna tenant dari `coop_tenants.primary_hex / accent_hex` (default seed = palet korporat) — koperasi lain boleh meniru portal ini tanpa menyentuh kod.

## 📱 PWA — Mesra Semua Device

Aplikasi ialah **Progressive Web App**: pengguna telefon boleh **"Add to Home Screen"** (iOS Safari / Chrome Android) — KOMIB terpasang seperti aplikasi asli dengan ikon sendiri, skrin penuh (`standalone`), dan **offline shell** (halaman & aset statik kekal dibuka walaupun tanpa internet; data Supabase sentiasa segar dari rangkaian).

---

## 🗄️ Supabase — Setup

Jalankan dalam **SQL Editor** mengikut turutan (setiap satu idempotent):

1. `supabase/migrations/001_komib_core_schema.sql` — 7 jadual: `coop_tenants`, `coop_board_roles`, `coop_members`, `coop_financial_ledger`, `coop_gallery_items`, `coop_agm_reports`, `coop_service_inquiries`.
2. `supabase/migrations/002_rls_and_storage_policies.sql` — RLS + polisi RBAC + bucket `komib-receipts` (peribadi, 5 MB, PDF/JPG/PNG) & `komib-public-assets` (awam, 10 MB).
3. `supabase/migrations/003_content_and_system_admin.sql` — peranan `SYSTEM_ADMIN` (Pentadbir Sistem) + jadual katalog `coop_services` + tetapan portal dikawal Pentadbir Sistem.
4. Migrasi `004`–`014` — sekatan INSERT, keselamatan helper, RBAC hardening, audit/archive, syarat ahli `ACTIVE` untuk resit, kunci integriti lejar/resit/AGM, suis kutipan (`collections_open`, lalai tertutup), emel wajib pada pertanyaan awam, dan pengerasan pangkalan data.
   Dalam **Auth → URL Configuration**, tetapkan Site URL dan Redirect URL kepada alamat laman (`https://komib.vercel.app/`) supaya pautan kata laluan berfungsi.
5. `supabase/seed.sql` — **bootstrap produksi non-destructive** sahaja: tenant shell, tanpa akaun demo, peranan placeholder, lejar, AGM, galeri, atau pertanyaan.

**Pemetaan akaun Auth:** padankan ID Auth yang telah disahkan dengan rekod organisasi melalui migrasi/audit yang terkawal. Jangan gunakan emel sahaja sebagai bukti jawatan atau keahlian. Proses, archive, dan UAT produksi dijelaskan dalam [docs/PRODUCTION_RECONCILIATION.md](docs/PRODUCTION_RECONCILIATION.md).

### Matriks RBAC (RLS ialah penguatkuasa sebenar)

| Peranan | Kuasa eksklusif |
|---|---|
| **TREASURER** (Bendahari) | `PENDING_TREASURER → VERIFIED / REJECTED` (resit syer/yuran, kecuali rekod sendiri) · Eksport CSV lejar |
| **CHAIRMAN / DEPUTY_CHAIRMAN** | Pelulus kedua untuk rekod milik atau ciptaan Bendahari · Baca jejak audit |
| **SECRETARY** (Setiausaha) | `PENDING_REVIEW → ACTIVE` (sahkan ahli) · `AGM_ADOPTED` (terbitkan AGM) |
| **SYSTEM_ADMIN** (Pentadbir Sistem) | Baca jejak audit · Jawatan Lembaga diubah melalui SQL Editor sahaja · Tetapan portal: nama, tagline, no. SKM, warna white-label · Katalog Perkhidmatan (tambah/edit/aktif/padam) |
| Semua 7-ALK | Baca/urus kandungan tenant: galeri & laporan AGM (belum AGM_ADOPTED); AGM `DRAFT → BOARD_APPROVED` |
| Ahli `ACTIVE` (auth) | Profil & lejar sendiri; muat naik resit sendiri; tarik balik resit menunggu |
| Ahli bukan `ACTIVE` | Lihat status permohonan sahaja; resit/lejar kewangan ditolak oleh UI + RLS |
| Awam (anon) | Info tenant aktif, galeri diterbitkan, AGM diluluskan/diterima pakai, hantar pertanyaan |

---

## ▲ Vercel — Deploy

1. Import repositori ke Vercel (**Framework Preset: Other** — `vercel.json` sudah menetapkan Build Command `node scripts/build-config.mjs` dan Output Directory `dist`).
2. **Settings → Environment Variables** (Production + Preview):

   | Nama | Contoh |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | kunci publishable/anon anda |

3. Deploy. Build akan menjana `js/runtime-env.js` (di-gitignore — tidak pernah di-commit).

⚠️ **Zero Secrets:** `SUPABASE_SERVICE_ROLE_KEY` dilarang keras dalam repo/frontend. Workflow `.github/workflows/security-check.yml` akan **menyekat merge** jika pola rahsia dikesan (`sb_secret_`, connection string berkata laluan, private key, dsb.).

---

## 🔒 Polisi Keselamatan (Non-Negotiable)

- **Zero PII** — tiada No. Kad Pengenalan / akaun bank / kata laluan dalam kod, seed atau repo.
- **Anon key sahaja** di frontend; RLS di Supabase menguatkuasakan semua kuasa.
- Resit ahli disimpan peribadi dalam `komib-receipts` di bawah laluan `receipts/{tenant_id}/{member_id}/{fail}` — capaian: pemilik (ahli) + Bendahari sahaja.
- Semua render UI melalui pembina DOM (`el()`) — tiada `innerHTML` data mentah (anti-XSS, anti `[object Object]`).

---

## 🧪 UAT

Panduan rekonsiliasi produksi dan UAT (ID Auth disahkan → audit/archive → GitHub → Vercel → smoke test): **[docs/PRODUCTION_RECONCILIATION.md](docs/PRODUCTION_RECONCILIATION.md)**. Panduan aliran UAT asal juga tersedia di [docs/PHASE_C_IMPORT_AND_UAT.md](docs/PHASE_C_IMPORT_AND_UAT.md).

### QA Automatik (pilihan, dev-only)

```bash
npm install                 # dependency ujian sahaja — tiada build untuk aplikasi
node tests/smoke-demo.mjs   # 109 ujian: RBAC 7-ALK + Pentadbir Sistem, kelulusan resit, CSV, AGM, katalog, galeri, tetapan portal, tema, keselamatan
```

Ujian pelayar dan akses pangkalan data: [docs/TEST_REPORT.md](docs/TEST_REPORT.md).
