# KOMIB — Portal & Pengurusan 7-ALK (Koperasi MIMOS Berhad)

Portal rasmi **Koperasi MIMOS Berhad (KOMIB)** — penanda aras produk **White-Label Cooperative SaaS (multi-tenant)**, dibina dengan **Static/Vanilla JS + Supabase** dan sedia deploy ke **Vercel** tanpa langkah build framework.

> ⚖️ **Tadbir Urus:** KOMIB ialah entiti perundangan berasingan daripada MIMOS Academy Sdn. Bhd. Repositori ini (cth. `komib-portal`) mesti digandingkan dengan **projek Supabase berasingan** (`komib-production`) — jangan kongsi projek dengan mana-mana entiti lain.

---

## 🚀 Mula Pantas (3 minit)

1. **Buka `index.html`** terus dalam pelayar — aplikasi berjalan dalam **Mod Demo** (data contoh dalam pelayar, tiada pelayan diperlukan). Akaun ujian demo (kata laluan `demo1234`):
   | Emel | Peranan |
   |---|---|
   | `treasurer@komib.local` | Bendahari — lulus/tolak resit, eksport CSV |
   | `secretary@komib.local` | Setiausaha — sahkan ahli, terbitkan AGM |
   | `chairman@komib.local` | Pengerusi — paparan board |
   | `sysadmin@komib.local` | Pentadbir Sistem — tetapan portal, katalog perkhidmatan |
   | `ahli@komib.local` | Ahli — portal & lejar peribadi |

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
├── scripts/build-config.mjs          # env -> js/runtime-env.js (tiada dependency)
├── supabase/
│   ├── migrations/001_komib_core_schema.sql     # 7 jadual multi-tenant + indeks + trigger
│   ├── migrations/002_rls_and_storage_policies.sql  # RLS + RBAC + 2 bucket storage
│   ├── migrations/003_content_and_system_admin.sql  # Peranan SYSTEM_ADMIN + katalog coop_services
│   └── seed.sql                      # Data benih Zero-PII (tenant KOMIB + 8 ALK + katalog + UAT)
├── docs/PHASE_C_IMPORT_AND_UAT.md    # Panduan langkah-demi-langkah import & smoke test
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
| Logo | `icons/Logo_Rasmi_KOMIB_2026.png` (navbar, login/daftar, sidebar admin, footer — permukaan cerah, aspect-ratio terkunci) · `icons/emblem-komib.png` (favicon + header mobile) |
| Micro-interactions | `.btn-tactile` · `.card-elevate` |
| Carta kewangan | Chart.js 4.6.4 (pin) — palet Navy/Teal/Amber/Merah dalam tab Ringkasan |
| Tema white-label | KOMIB Korporat · Emerald · Royal Blue (penukar dalam header) |

Mod LIVE mengambil warna tenant dari `coop_tenants.primary_hex / accent_hex` (default seed = palet korporat) — koperasi lain boleh meniru portal ini tanpa menyentuh kod.

## 📱 PWA — Mesra Semua Device

Aplikasi ialah **Progressive Web App**: pengguna telefon boleh **"Add to Home Screen"** (iOS Safari / Chrome Android) — KOMIB terpasang seperti aplikasi asli dengan ikon sendiri, skrin penuh (`standalone`), dan **offline shell** (halaman & aset statik kekal dibuka walaupun tanpa internet; data Supabase sentiasa segar dari rangkaian).

---

## 🗄️ Supabase — Setup

Jalankan dalam **SQL Editor** mengikut turutan (setiap satu idempotent):

1. `supabase/migrations/001_komib_core_schema.sql` — 7 jadual: `coop_tenants`, `coop_board_roles`, `coop_members`, `coop_financial_ledger`, `coop_gallery_items`, `coop_agm_reports`, `coop_service_inquiries`.
2. `supabase/migrations/002_rls_and_storage_policies.sql` — RLS + polisi RBAC + bucket `komib-receipts` (peribadi, 5 MB, PDF/JPG/PNG) & `komib-public-assets` (awam, 10 MB).
3. `supabase/migrations/003_content_and_system_admin.sql` — peranan `SYSTEM_ADMIN` (Pentadbir Sistem) + jadual katalog `coop_services` + tetapan portal dikawal Pentadbir Sistem.
4. `supabase/seed.sql` — tenant KOMIB, roster 7-ALK + Pentadbir Sistem, katalog perkhidmatan, contoh ahli/lejar/AGM/pertanyaan (**Zero-PII**).

**Pemetaan akaun Auth:** cipta pengguna Auth (cth. `treasurer@komib.local`, `secretary@komib.local`, `sysadmin@komib.local`), kemudian **jalankan semula `seed.sql`** — `user_id`/`auth_user_id` akan dihubungkan automatik. Langkah penuh di [docs/PHASE_C_IMPORT_AND_UAT.md](docs/PHASE_C_IMPORT_AND_UAT.md).

### Matriks RBAC (RLS ialah penguatkuasa sebenar)

| Peranan | Kuasa eksklusif |
|---|---|
| **TREASURER** (Bendahari) | `PENDING_TREASURER → VERIFIED / REJECTED` (resit syer/yuran) · Eksport CSV lejar |
| **SECRETARY** (Setiausaha) | `PENDING_REVIEW → ACTIVE` (sahkan ahli) · `AGM_ADOPTED` (terbitkan AGM) |
| **SYSTEM_ADMIN** (Pentadbir Sistem) | Tetapan portal: nama, tagline, no. SKM, warna white-label · Katalog Perkhidmatan (tambah/edit/aktif/padam) |
| Semua 7-ALK | Baca/urus kandungan tenant: galeri & laporan AGM (belum AGM_ADOPTED); AGM `DRAFT → BOARD_APPROVED` |
| Ahli (auth) | Profil & lejar sendiri; muat naik resit sendiri; tarik balik resit menunggu |
| Awam (anon) | Info tenant aktif, galeri diterbitkan, AGM diluluskan/diterima pakai, hantar pertanyaan |

---

## ▲ Vercel — Deploy

1. Import repositori ke Vercel (**Framework Preset: Other** — `vercel.json` sudah menetapkan Build Command `node scripts/build-config.mjs` dan Output Directory `.`).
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

Panduan penuh langkah-demi-langkah (SQL → akaun Auth → GitHub → Vercel → smoke test **Pendaftaran Ahli → Muat Naik Resit → Kelulusan Bendahari → Eksport CSV**): **[docs/PHASE_C_IMPORT_AND_UAT.md](docs/PHASE_C_IMPORT_AND_UAT.md)**

### QA Automatik (pilihan, dev-only)

```bash
npm install jsdom           # dependency ujian sahaja — tiada build untuk aplikasi
node tests/smoke-demo.mjs   # 63 ujian: RBAC 7-ALK + Pentadbir Sistem, kelulusan resit, CSV, AGM, katalog, galeri, tetapan portal, tema, keselamatan
```
