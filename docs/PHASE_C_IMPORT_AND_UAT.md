# 📋 Fasa C — Panduan Import & Ujian UAT (Langkah demi Langkah)

Sasaran: dari sifar → sistem berjalan di Vercel dengan aliran UAT
**Pendaftaran Ahli → Muat Naik Resit → Kelulusan Bendahari → Eksport CSV** lengkap.

---

## Bahagian 1 — Supabase (projek `komib-production`)

> Guna **projek Supabase yang berasingan** untuk KOMIB (pengasingan entiti mutlak).

### 1.1 Jalankan skrip SQL
1. Buka **SQL Editor** di dashboard Supabase.
2. Jalankan mengikut turutan (semuanya idempotent — selamat re-run):
   1. `supabase/migrations/001_komib_core_schema.sql`
   2. `supabase/migrations/002_rls_and_storage_policies.sql`
   3. `supabase/migrations/003_content_and_system_admin.sql`
   4. `supabase/seed.sql`
3. Semak: **Table Editor** → 7 jadual `coop_*` + `coop_services` wujud; **Storage** → bucket `komib-receipts` (peribadi) & `komib-public-assets` (awam).

### 1.2 Konfigurasi Auth untuk UAT
1. **Authentication → Providers → Email**: pastikan **Enable** ✔.
2. **Authentication → Policies (Sign In / Up)**: matikan "Confirm email" **untuk fasa UAT sahaja** (supaya akaun ujian aktif serta-merta).
3. *(Produksi, jika "Confirm email" AKTIF)* — **Authentication → URL Configuration**: tetapkan **Site URL** ke domain Vercel (cth. `https://komib-portal.vercel.app`) dan tambah domain itu dalam **Redirect URLs** — supaya pautan pengesahan emel kembali ke portal, bukan localhost.
4. Cipta **2 akaun Auth (peranan wajib)** — gunakan **Add user → Create new user** (Authentication → Users):
   | Emel | Kata laluan ujian | Peranan |
   |---|---|---|
   | `treasurer@komib.local` | (kata laluan kuat anda) | Bendahari — **TREASURER** |
   | `secretary@komib.local` | (kata laluan kuat anda) | Setiausaha — **SECRETARY** |
   | `sysadmin@komib.local` | (kata laluan kuat anda) | Pentadbir Sistem — **SYSTEM_ADMIN** *(pilihan, untuk urus tetapan & katalog)* |
4. **Jalankan semula `seed.sql`** — skrip akan auto-hubung `user_id` → `coop_board_roles` (Zalina = TREASURER, Saidatul Farah = SECRETARY, SysAdmin KOMIB = SYSTEM_ADMIN) dan `auth_user_id` → `coop_members`. Tiada PII diminta.
5. *(Pilihan)* Uji RLS dengan SQL: log masuk sebagai Bendahari via app kemudian cuba sahkan ahli — mesti gagal (`42501` RLS).

---

## Bahagian 2 — Import ke GitHub (repo baharu `komib-portal`)

1. Cipta repositori baharu **`komib-portal`** di GitHub (Private disyorkan untuk produksi).
2. Salin keseluruhan struktur repositori ini (kecuali `js/runtime-env.js` — di-gitignore):

   ```bash
   git init
   git add .
   git commit -m "KOMIB portal: fasa A (SQL) + fasa B (app statik) + fasa C (dokumen)"
   git branch -M main
   git remote add origin https://github.com/<ORG-KOMIB>/komib-portal.git
   git push -u origin main
   ```
   atau drag-and-drop fail melalui web GitHub (pastikan `.gitignore` ikut serta supaya `.env` dan `js/runtime-env.js` tidak termuat naik).
3. Semak tab **Actions** — workflow `security-check` mesti **lulus (hijau)**. Jika merah, baca log: pola rahsia atau sintaks JS tidak sah.

---

## Bahagian 3 — Sambung Vercel

1. **Vercel → Add New → Project → Import** repositori `komib-portal`.
2. Framework Preset: **Other** (`vercel.json` sudah menetapkan Build Command `node scripts/build-config.mjs`, Output `.`).
3. **Environment Variables** (tick Production & Preview):

   | Key | Nilai |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | kunci **anon/publishable** dari Supabase → Settings → API |

4. **Deploy** → buka URL Vercel. Banner atas mesti **"Disambung ke Supabase"** (hijau).
5. *(Pilihan)* Domain rasmi: Settings → Domains → tambah domain KOMIB.

---

## Bahagian 4 — Smoke Test UAT (4 aliran wajib)

> Tick setiap langkah. Semua tindakan NEGATIF mesti GAGAL dengan ralat RLS — itu bukti keselamatan berfungsi.

### ✅ UAT-1: Pendaftaran Ahli
1. Tanpa log masuk (pelawat awam): buka **Keahlian → Pendaftaran Ahli**.
2. Isi Nama, Unit, Emel, Kata laluan (≥8) → **Hantar Permohonan**.
3. **Jangkaan:** toast *"Menunggu Semakan oleh Setiausaha"*; profil baru dalam `coop_members` berstatus `PENDING_REVIEW`; tiada medan IC/bank dimana-mana.

### ✅ UAT-2: Muat Naik Resit
1. Log masuk sebagai **ahli** (akaun UAT-1 atau ahli sedia ada).
2. **Muat Naik Resit**: Jenis = Modal Syer, Jumlah = 200.00, Rujukan = `RCP-UAT-001`, fail PDF/JPG/PNG ≤ 5 MB.
3. **Jangkaan:** lejar peribadi menunjukkan baris **Menunggu Bendahari**; fail tersimpan di `receipts/{tenant}/{member}/…` dalam bucket `komib-receipts`.
4. Uji had: cuba fail >5 MB atau `.docx` → mesti ditolak di klien & di storage Supabase.

### ✅ UAT-3: Kelulusan Bendahari (TREASURER sahaja)
1. Log masuk **`treasurer@komib.local`** → Konsol 7-ALK → tab **Lejar & Resit**.
2. Klik **Lulus** pada resit UAT-2 → status bertukar **Disahkan** (`VERIFIED`), `verified_by` direkodkan.
3. **Ujian negatif:** log masuk `secretary@komib.local` → tiada butang Lulus/Tolak; panggilan API terus (cth. console) mesti gagal — polisi RLS `ledger_treasurer_verify`.

### ✅ UAT-4: Eksport CSV (TREASURER sahaja)
1. Masih sebagai Bendahari → klik **Eksport CSV**.
2. **Jangkaan:** fail `komib-ledger-YYYY-MM-DD.csv` turun, dibuka dalam Excel dengan lajur No Ahli / Nama / Jenis / Jumlah / No Resit / Status / Tarikh / Lulus? (BOM UTF-8 — aksara Melayu elok).

### ✅ UAT-5 (bonus): Setiausaha
1. Log masuk `secretary@komib.local` → tab **Ahli** → **Sahkan** permohonan UAT-1 → status `ACTIVE`, tarikh masuk direkod.
2. Tab **Laporan AGM** → **Terbitkan (AGM)** pada laporan `BOARD_APPROVED` → `AGM_ADOPTED` + tarikh terbitan; laporan muncul di halaman awam **AGM**.
3. Tab **Galeri/Pertanyaan** — paparan & kemas kini status (kuasa board).

### ✅ UAT-7 (bonus): Pentadbir Sistem — Tetapan & Kandungan
1. Log masuk **`sysadmin@komib.local`** → Konsol 7-ALK → tab **Tetapan & Kandungan**.
2. **Tetapan Portal**: ubah tagline & no. SKM → **Simpan** → header/hero/footer bertukar serta-merta (warna white-label turut boleh diubah di sini).
3. **Katalog Perkhidmatan**: tambah perkhidmatan baharu → kad muncul di seksyen awam **Perkhidmatan**; Nyahaktif → hilang dari paparan awam; Edit/Padam berfungsi.
4. **Galeri** (semua 7-ALK): tambah item dengan imej (≤ 10 MB) atau placeholder SVG → mula sebagai Draf → **Terbitkan** → muncul di galeri awam.
5. **Laporan AGM** (semua 7-ALK): tambah laporan + PDF → Draf → Lulus Lembaga → penerbitan `AGM_ADOPTED` kekal **Setiausaha sahaja**.
6. **Ujian negatif:** log masuk Bendahari/Setiausaha → tab Tetapan & Kandungan menunjukkan nota sekatan; panggilan API katalog/tetapan mesti gagal (RLS `services_system_admin_write` / `tenants_system_admin_manage`).

### ✅ UAT-6 (bonus): Penguatkuasaan 3-tingkat
1. Pelawat tanpa login: nampak tenant/galeri/AGM sahaja — tiada lejar, tiada konsol.
2. Ahli: nampak **lejar sendiri sahaja**; cuba akses lejar ahli lain via API → kosong (RLS `ledger_member_read_own`).
3. Ahli biasa log masuk → tiada Konsol 7-ALK (403 jika dipaksa — `coop_board_roles` tiada baris).

---

## Selesai ✔

Apabila UAT-1 → UAT-4 lulus + workflow `security-check` hijau di GitHub + banner hijau di Vercel — sistem KOMIB rasmi sedia untuk pengisytiharan produksi.
