# Matriks peranan dan kebenaran

Sumber: polisi dan trigger selepas migrasi 001 hingga 014, disemak melalui `pg_policies` dan `tests/rls` pada Postgres ujian. Ini menerangkan apa yang **sistem benarkan**, bukan kuasa rasmi menurut UUK.

| Tindakan | Awam | Menunggu / digantung | Ahli aktif | ALK lain | Pengerusi / Timbalan | Bendahari | Setiausaha | Pentadbir Sistem |
|---|---|---|---|---|---|---|---|---|
| Baca data ahli | Tidak | Sendiri | Sendiri | Ya | Ya | Ya | Ya | Ya |
| Sahkan, tolak atau gantung ahli | Tidak | Tidak | Tidak | Tidak | Tidak | Tidak | Ya, kecuali diri sendiri | Tidak |
| Baca lejar | Tidak | Tidak | Sendiri | Ya | Ya | Ya | Ya | Ya |
| Hantar resit (kutipan dibuka) | Tidak | Tidak | Sendiri | Jika ahli aktif | Jika ahli aktif | Jika ahli aktif | Jika ahli aktif | Jika ahli aktif |
| Lulus atau tolak transaksi | Tidak | Tidak | Tidak | Tidak | Rekod Bendahari sahaja | Ya, kecuali rekod sendiri | Tidak | Tidak |
| Urus draf AGM; lulus sebagai Lembaga | Tidak | Tidak | Tidak | Ya | Ya | Ya | Ya | Ya |
| Terbitkan AGM | Tidak | Tidak | Tidak | Tidak | Tidak | Tidak | Ya | Tidak |
| Urus galeri | Tidak | Tidak | Tidak | Ya | Ya | Ya | Ya | Ya |
| Baca dan kemas kini pertanyaan | Tidak | Tidak | Tidak | Ya | Ya | Ya | Ya | Ya |
| Padam pertanyaan | Tidak | Tidak | Tidak | Tidak | Tidak | Tidak | Ya | Tidak |
| Tetapan portal, kutipan, katalog | Tidak | Tidak | Tidak | Tidak | Tidak | Tidak | Tidak | Ya |
| Baca jejak audit | Tidak | Tidak | Tidak | Tidak | Ya | Tidak | Tidak | Ya |
| Lantik atau buang jawatan | Tidak | Tidak | Tidak | Tidak | Tidak | Tidak | Tidak | SQL Editor sahaja |

## Peraturan yang dikuatkuasakan trigger

- Transaksi yang sudah diproses dikunci. Tiada sesiapa memproses rekod sendiri.
- Laporan yang diterima pakai AGM dikunci. Mengubah laporan yang sudah diluluskan mengembalikannya ke draf.
- Ahli yang memegang jawatan Lembaga tidak boleh digantung sebelum jawatannya ditamatkan.
- `approved_by`, `joined_date`, `membership_no` (pendaftaran sendiri), `created_by` dan `verified_by` ditetapkan pelayan.

SQL Editor dan service role melepasi RLS dan trigger ini. Hadkan akses ke dashboard Supabase.

## Menunggu keputusan Lembaga

- Pengerusi atau Timbalan sebagai pelulus kedua rekod Bendahari.
- Pembaca jejak audit, termasuk Jawatankuasa Audit Dalaman.
- Sama ada semua ALK dan Pentadbir Sistem perlu membaca lejar penuh.
