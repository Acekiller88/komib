# KOMIB — Rekonsiliasi Produksi & UAT

**Tarikh audit:** 27 Disember 2026  
**Sasaran:** projek Supabase KOMIB dan portal statik/Vercel yang berkaitan.

## 1. Sumber kebenaran

Rekod organisasi rasmi dan ID Auth yang telah disahkan mengatasi data demo,
placeholder, dan andaian. Dokumen Drive yang digunakan termasuk
`KOMIB_MASTER_PACKAGE_v2.md`, PRD, skema/RLS, dan piagam projek.

Identiti Auth yang disahkan tidak dengan sendirinya membuktikan keahlian
koperasi. Pengesahan emel juga tidak bermaksud keahlian telah diluluskan.

## 2. Keputusan rekonsiliasi

### Lembaga 7-ALK

Nama berikut disahkan oleh dokumen organisasi dan dipadankan dengan ID Auth:

| Peranan | Nama |
|---|---|
| Pengerusi | Ir. Dr. Nizar |
| Timbalan Pengerusi | Siti Sarah |
| Setiausaha | Saidatul Farah |
| Bendahari | Zalina Sayuti |
| ALK Perniagaan & Perundingan | Mohd Abu Sa'id Bin Abdul Razak |
| ALK Teknologi, ICT & Inovasi | Mohd Suhairi |
| ALK Pendidikan, Latihan & Pembangunan Bakat | Adilah Nisman |

Lapan baris `coop_board_roles` (tujuh kerusi 7-ALK + `SYSTEM_ADMIN`) telah
dipadankan dengan ID Auth. Profil ahli yang sepadan dikemas kini mengikut
`auth_user_id`, bukan mengikut nombor keahlian atau emel sahaja.

Aktivasi automatik untuk identiti yang telah disahkan tidak memerlukan
kelulusan berulang daripada Setiausaha. `approved_by` dan `joined_date` tidak
direkacipta; rekod audit menyimpan perubahan sebenar.

### Akaun biasa MIMOS

Pada audit awal, sepuluh akaun biasa berstatus `PENDING_REVIEW`. Pada 27 Disember
2026, pengguna mengesahkan kesemuanya sebagai `ACTIVE`; perubahan itu hanya
mengubah `member_status` untuk sepuluh akaun tersebut. Snapshot asal disimpan
dengan alasan `user_confirmed_active_20261227`.

`approved_by` dan `joined_date` kekal `NULL`; tiada pelulus atau tarikh
direkacipta. Keputusan pengguna ini tidak dianggap sebagai bukti rasmi
keahlian. Akaun `ACTIVE` tanpa peranan lembaga kini menggunakan Portal Ahli;
guard untuk profil bukan `ACTIVE` kekal untuk pendaftaran baharu.

## 3. Data demo yang telah dikuarantin

Sebelum perubahan, baris asal disimpan dalam tabel peribadi
`coop_reconciliation_archive`. Tabel `coop_audit_log` merekodkan perubahan
yang berjaya.

- Lima transaksi lejar demo telah diarkib dan dipadam daripada lejar produksi.
- Empat item galeri placeholder telah diarkib dan dipadam daripada paparan.
- Tiga laporan AGM tanpa rekod rasmi telah diarkib dan dipadam; tiada status
  `BOARD_APPROVED` atau `AGM_ADOPTED` dicipta.
- Tiga pertanyaan demo telah diarkib dan dipadam.
- Empat perkhidmatan dikekalkan sebagai **tidak aktif** dengan teks neutral;
  angka yuran/modal/dividen tidak dipaparkan sehingga disahkan Lembaga.

No. pendaftaran SKM belum disahkan. `SKM-XXXX-XX` bukan nombor rasmi; UI
memaparkan **Belum Disahkan** sehingga rekod rasmi diberi.

## 4. Keselamatan & audit

Migrasi `009_audit_and_active_member_guard.sql` menambah:

- audit untuk penciptaan/pengubahan/pemadaman ahli, peranan lembaga, dan
  pengesahan lejar;
- archive peribadi untuk pemulihan migrasi;
- syarat `member_status = 'ACTIVE'` pada capaian lejar/resit milik sendiri;
- pendaftaran sendiri tidak boleh mencipta metadata `approved_by`/`joined_date`;
- tiada grant awam baharu dan tiada kelemahan RLS.

Tabel audit/archive tidak diberi polis capaian kepada `anon` atau
`authenticated`. Hanya peranan pentadbir pangkalan data/service role yang
berkuasa boleh menyemaknya melalui SQL. Jangan dedahkan kandungannya kepada
frontend.

## 5. Pemulihan archive

Archive menggunakan kunci `(source_table, source_id, reason)`. Contoh semakan
(dalam SQL Editor, bukan frontend):

```sql
SELECT source_table, source_id, reason, created_at
FROM public.coop_reconciliation_archive
ORDER BY created_at DESC;
```

Pemulihan mana-mana baris mesti dibuat dalam transaction, dengan semakan foreign
key dan tanpa menulis semula ID Auth atau metadata tanpa bukti. Simpan snapshot
sebelum pemulihan.

## 6. Laluan log masuk

- `coop_board_roles` padan → Konsol 7-ALK dengan RBAC peranan.
- Profil `ACTIVE` tanpa peranan lembaga → Portal Ahli.
- Profil `PENDING_REVIEW`, `SUSPENDED`, atau `REJECTED` → status permohonan;
  borang resit disembunyikan dan API/RLS menolak tindakan kewangan.
- Akaun tanpa profil → profil `PENDING_REVIEW` dicipta pada log masuk pertama;
  tiada aktivasi automatik.

## 7. Checklist UAT produksi

1. Migrasi `001`–`009` telah digunakan dalam projek ini; jangan jalankan semula.
   Untuk environment baharu, jalankan mengikut turutan dan gunakan `seed.sql`
   yang non-destructive, bukan seed demo lama.
2. Sahkan lapan peranan board dan profil ahli melalui SQL tanpa mendedahkan
   ID/emel dalam repositori.
3. Log masuk sebagai setiap pemegang peranan menggunakan akaun mereka sendiri;
   semak dashboard dan kuasa masing-masing. Jangan kongsikan kata laluan.
4. Gunakan profil ujian `PENDING_REVIEW` baharu untuk menguji sekatan resit;
   sepuluh akaun yang disahkan pengguna telah menjadi `ACTIVE`.
5. Uji pendaftaran baharu, muat naik resit oleh ahli `ACTIVE`, kelulusan
   Bendahari, eksport CSV, dan ujian negatif RLS.
6. Sahkan galeri/AGM/pertanyaan produksi kosong sehingga kandungan rasmi
   dimasukkan; jangan menerbitkan data demo.
7. Sahkan Vercel menggunakan URL dan anon/publishable key projek KOMIB yang
   betul. Jangan sekali-kali meletakkan service-role key dalam frontend.

## 8. Sekatan sebelum pengisytiharan produksi penuh

- Sepuluh akaun biasa telah diaktifkan berdasarkan keputusan pengguna; metadata
  pelulus/tarikh tidak diisi dan keputusan itu bukan bukti rasmi keahlian.
- No. SKM, struktur yuran/modal syer, laporan AGM, dan kandungan galeri kekal
  placeholder/kosong/tidak aktif sehingga rekod rasmi diterima.
- UAT dengan akaun sebenar, RLS/Storage, dan semakan Vercel produksi masih
  perlu diselesaikan sebelum deployment penuh.
