# Fasa C — Import, Migrasi & UAT KOMIB

Panduan ini untuk projek Supabase KOMIB yang berasingan dan deployment Vercel.
Butiran rekonsiliasi data dan archive: [PRODUCTION_RECONCILIATION.md](PRODUCTION_RECONCILIATION.md).

> Status projek ini: migrasi `001`–`009` telah digunakan; jangan jalankan semula.
> Sepuluh akaun biasa telah diaktifkan berdasarkan keputusan pengguna pada
> 27 Disember 2026; metadata pelulus/tarikh tidak diisi. UAT sebenar masih diperlukan.

## 1. Supabase — migrasi

Jalankan dalam SQL Editor mengikut turutan. Setiap migrasi direka idempotent;
jangan jalankan seed demo lama pada pangkalan data produksi.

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
seed.sql
```

`seed.sql` mencipta tenant shell sahaja jika belum wujud. Ia tidak mencipta akaun
Auth, jawatan placeholder, ahli, lejar, AGM, galeri, pertanyaan, atau angka yuran.

### Auth dan pemetaan peranan

1. Pastikan provider Email diaktifkan dan **Confirm email tidak dimatikan untuk
   produksi**. Tetapkan Site URL dan Redirect URLs kepada domain Vercel rasmi.
2. Gunakan ID Auth yang telah disahkan daripada rekod organisasi untuk memadankan
   `coop_board_roles.user_id` dan `coop_members.auth_user_id`.
3. Jangan padankan jawatan hanya berdasarkan emel. Simpan perubahan dalam audit
   log dan archive sebelum migrasi data.
4. Akaun yang belum mempunyai bukti keahlian kekal `PENDING_REVIEW`; pengesahan
   emel sahaja tidak mengaktifkan keahlian.

## 2. GitHub

1. Gunakan repositori KOMIB yang berasingan.
2. Pastikan `.env*`, `js/runtime-env.js`, `node_modules`, dan sebarang kunci
   service-role tidak di-commit.
3. Jalankan:

```bash
npm install
npm test
```

4. Semak workflow `security-check` dan sintaks JavaScript sebelum push.

## 3. Vercel

Gunakan projek Vercel KOMIB sedia ada. Tetapkan Production dan Preview:

| Key | Nilai |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL projek Supabase KOMIB |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon/publishable key sahaja |

Build command: `node scripts/build-config.mjs`; output directory: `dist`.
Selepas deploy, banner mesti menunjukkan **Disambung ke Supabase**. Mod Demo
bukan bukti sambungan produksi.

## 4. UAT aliran wajib

Gunakan akaun ujian yang dikawal oleh pemilik sistem. Jangan kongsikan kata
laluan dalam dokumen, issue, chat, atau repositori.

### UAT-1 — Pendaftaran ahli

1. Buka borang pendaftaran awam dan isi nama, unit (jika diketahui), emel, dan
   kata laluan yang kuat.
2. Jangkaan: profil `PENDING_REVIEW`, tiada `approved_by`/`joined_date` palsu.
3. Log masuk semula: banner **Menunggu Semakan** dipaparkan dan borang resit
   disembunyikan.
4. Uji negatif: panggilan muat naik resit oleh profil bukan `ACTIVE` mesti
   ditolak oleh API dan RLS.

### UAT-2 — Muat naik resit oleh ahli ACTIVE

1. Gunakan akaun ahli yang telah disahkan.
2. Muat naik PDF/JPG/PNG ≤ 5 MB dengan jenis entri dan rujukan resit yang sah.
3. Jangkaan: baris `PENDING_TREASURER`, fail dalam bucket peribadi
   `komib-receipts` di bawah `receipts/{tenant}/{member}/…`.
4. Uji fail melebihi had dan format `.docx`; kedua-duanya mesti ditolak.

### UAT-3 — Kelulusan Bendahari

1. Log masuk sebagai Bendahari menggunakan akaun sendiri.
2. Lulus/tolak resit dalam tab **Lejar & Resit**; `verified_by` direkodkan.
3. Uji negatif: Setiausaha atau ahli biasa tidak boleh mengesahkan resit.

### UAT-4 — Eksport CSV

1. Masih sebagai Bendahari, eksport lejar.
2. Jangkaan: CSV UTF-8 dengan BOM dan lajur No Ahli, Nama, Jenis, Jumlah,
   Rujukan, Status, Tarikh, serta tanda kelulusan.
3. Jangan sertakan data peribadi sensitif dalam fail ujian yang dikongsi.

### UAT-5 — Setiausaha

1. Sahkan permohonan `PENDING_REVIEW` yang telah disahkan oleh rekod organisasi.
2. Terbitkan laporan AGM hanya jika dokumen rasmi telah disediakan; status
   `AGM_ADOPTED` kekal eksklusif kepada Setiausaha.
3. Jangan menerbitkan laporan AGM demo.

### UAT-6 — Penguatkuasaan tiga peringkat

1. Pelawat awam hanya melihat tenant, galeri/AGM yang diterbitkan, dan katalog
   aktif; tiada lejar atau konsol.
2. Ahli `ACTIVE` hanya melihat lejar sendiri; RLS menolak capaian ahli lain.
3. Ahli biasa tidak mempunyai Konsol 7-ALK.
4. Semua perubahan status ahli/peranan disemak dalam `coop_audit_log` oleh
   pentadbir pangkalan data.

### UAT-7 — Pentadbir Sistem

1. Pentadbir Sistem sahaja boleh mengubah tetapan portal dan katalog.
2. No. SKM kekal **Belum Disahkan** sehingga nombor rasmi disediakan.
3. Perkhidmatan dengan angka yuran yang belum disahkan kekal tidak aktif.
4. Uji negatif: peranan lain tidak boleh mengubah tetapan/katalog melalui API.

## 5. Kriteria siap

UAT hanya boleh disahkan apabila aliran positif dan negatif lulus, audit
berfungsi, workflow GitHub hijau, dan Vercel disambungkan ke projek Supabase
yang betul. Deployment dengan SKM placeholder dan kandungan kosong/tidak aktif
masih memerlukan UAT sebenar. Penerbitan kandungan atau angka rasmi memerlukan
rekod yang sepadan.
