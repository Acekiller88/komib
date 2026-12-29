# Status audit keselamatan

Audit asal 29 Disember 2026: 39 penemuan, tiada P0. "Dibaiki" bermaksud kod dan ujian tempatan lulus. **Tingkah laku pada Supabase produksi belum diuji dengan akaun sebenar.**

| ID | Penemuan | Status |
|---|---|---|
| KMB-01 | Pentadbir Sistem boleh melantik peranan sendiri | Dibaiki (013) |
| KMB-02 | API menerima resit sebelum pendaftaran | Dibaiki (011) |
| KMB-03, 04, 05 | Reset kata laluan; jatuh ke Demo; pertanyaan tanpa hubungan | Dibaiki; emel sebenar perlu SMTP |
| KMB-06 | CI tidak berjalan | Selesai |
| KMB-07 | Branch `main` tidak dilindungi | **Terbuka: pemilik** |
| KMB-08 | Sejarah migrasi Supabase tidak sepadan dengan repo | **Terbuka** |
| KMB-09 hingga 15, 32 | Pengerasan pangkalan data dan audit | Dibaiki (013). Borang awam ada had kadar, tiada CAPTCHA |
| KMB-16, 18 hingga 21, 28, 38 | CSV, fail gantian, had 1,000 baris, carta, tarikh | Dibaiki (Fasa C, 014) |
| KMB-17 | Tiada CSP; pustaka daripada CDN | Dibaiki (Fasa E). Fon masih daripada Google |
| KMB-22 | Tiada skrin dividen, penggantungan, pembetulan | **Terbuka: peraturan Lembaga** |
| KMB-23 | Tiada notis privasi | **Terbuka: teks rasmi** |
| KMB-24 | Yuran belum disahkan dengan UUK | **Terbuka: Bendahari** |
| KMB-25 hingga 27, 29, 33 hingga 37 | Bahasa, aksesibiliti, prestasi, kod lama | Dibaiki |
| KMB-30 | Ujian meliputi Demo sahaja | Dibaiki (Fasa E) |
| KMB-31 | Multi-tenant belum lengkap | **Terbuka: satu tenant sahaja** |
| KMB-39 | Ejaan nama Setiausaha | **Terbuka: empunya nama** |
| KMB-40 | Seluruh repo, termasuk `docs/` dan `supabase/`, boleh dibaca di laman awam | Dibaiki (Fasa E) |

## Content-Security-Policy

Ditetapkan dalam `vercel.json`. Skrip hanya dari laman sendiri; sambungan data hanya ke `*.supabase.co`. `style-src` masih membenarkan `unsafe-inline` kerana HTML menggunakan atribut `style`. Sumber luar baharu mesti ditambah dengan sengaja, dan `tests/e2e` akan menunjukkan pelanggaran.

## Belum diperiksa

Tetapan Supabase Auth, backup, log, environment variables Vercel, Lighthouse dan pembaca skrin sebenar.
