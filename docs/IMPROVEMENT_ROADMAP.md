# Pelan penambahbaikan

| Fasa | Kandungan | Status |
|---|---|---|
| UI/UX | Halaman awam, aksesibiliti, prestasi | Merged (PR #9) |
| A | Kata laluan, mod `down`, hubungan pertanyaan | Merged (PR #10) |
| B | Pengerasan pangkalan data (013) | Merged (PR #11) |
| C | Ketepatan data (014) | Merged (PR #12) |
| E | Output awam sahaja, CSP, pustaka sendiri, ujian pelayar, dokumentasi | PR semasa |
| F | Bergantung pada keputusan di bawah | Menunggu |

## Keputusan yang membuka Fasa F

| Keputusan | Pemilik | Membuka |
|---|---|---|
| Yuran dan syer menurut UUK akhir | Bendahari | Borang resit yang betul (KMB-24) |
| Teks notis privasi | Lembaga, dengan semakan PDPA | Persetujuan pendaftaran (KMB-23) |
| Prosedur pembetulan transaksi, dividen, penggantungan | Lembaga | Skrin operasi (KMB-22) |
| Kebenaran mengutip bayaran | SKM | Membuka suis kutipan |
| Menjual sistem kepada koperasi lain | Lembaga | Reka bentuk multi-tenant (KMB-31) |

## Teknikal, tanpa keputusan Lembaga

1. Lindungi branch `main`: wajib PR dan CI lulus (KMB-07).
2. Selaraskan sejarah migrasi Supabase, dicuba pada projek ujian dahulu (KMB-08).
3. CAPTCHA pada borang pertanyaan jika spam berlaku.
4. Hos fon sendiri dan ukur Lighthouse.
