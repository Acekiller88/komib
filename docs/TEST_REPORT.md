# Laporan ujian

| Ujian | Arahan | Meliputi |
|---|---|---|
| Akses pangkalan data | `tests/rls/run.sh` (Postgres kosong sahaja) | 108 kes: siapa boleh buat apa, migrasi idempotent |
| Demo (jsdom) | `npm test` | 109 kes: aliran setiap peranan |
| Pelayar | `node scripts/build-config.mjs && node tests/e2e/run.mjs` | `dist/` dengan pengepala `vercel.json`: fail diterbitkan, CSP, 390 dan 1280 px, laluan Live, luar talian, pustaka sebenar |

Ketiga-tiganya berjalan dalam CI pada setiap push. Keputusan terkini ada dalam tab Checks setiap PR.

## Had
- Laluan Live menggunakan Supabase tiruan (`tests/e2e/stub-supabase.js`), bukan Supabase sebenar.
- Pelayan ujian meniru pengepala Vercel, bukan Vercel sendiri.
- Tidak diuji: emel sebenar, Storage sebenar, akaun sebenar, Lighthouse, pembaca skrin, Safari dan Firefox.
