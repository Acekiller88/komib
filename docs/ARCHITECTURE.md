# Seni bina portal KOMIB

Dikemas kini 29 Disember 2026 (Fasa E).

## Gambaran keseluruhan

```
Pelayar (HTML, CSS, Vanilla JS, PWA)
   │  anon key + sesi pengguna
   ▼
Supabase: Auth · Postgres + RLS · Storage
```

Vercel menghantar fail statik sahaja. Tiada pelayan aplikasi, jadi **RLS dan trigger Postgres ialah satu-satunya lapisan kuasa sebenar**. Kawalan yang disembunyikan dalam UI hanyalah kemudahan.

## Build dan penerbitan

`node scripts/build-config.mjs` melakukan tiga perkara:

1. Menjana `js/runtime-env.js` daripada environment variables.
2. Memuat turun supabase-js dan Chart.js ke `vendor/`, kemudian mengesahkan SHA-256. Pada Vercel dan CI, muat turun yang gagal menghentikan build. Hash yang salah menghentikan build di mana-mana.
3. Membina `dist/` daripada senarai `PUBLIC`. Vercel menerbitkan `dist/` sahaja. **Fail di luar senarai itu tidak boleh dibaca umum.**

## Modul (dimuat mengikut turutan)

| Fail | Tugas |
|---|---|
| `js/runtime-env.js` | URL Supabase dan anon key (dijana, tidak di-commit) |
| `js/supabase-client.js` | Satu API dengan pelaksanaan Live dan Demo; helper selamat |
| `js/white-label.js` | Warna dan tema tenant |
| `js/auth-guard.js` | Laluan awam, ahli, konsol dan ralat; borang |
| `js/admin-7alk.js` | Konsol Lembaga, carta, CSV |
| `js/app-pwa.js`, `sw.js` | Pemasangan dan paparan luar talian |
| `js/knowledge-hub.js` | Pusat Ilmu AI (kandungan statik) |

## Mod

| Mod | Bila | Kesan |
|---|---|---|
| `live` | Kunci ada dan SDK dimuat | Data Supabase |
| `down` | Kunci ada tetapi SDK gagal | Semua simpanan ditolak; borang dimatikan |
| `demo` | Tiada kunci | Data contoh dalam pelayar |

## Storan

| Bucket | Akses | Laluan |
|---|---|---|
| `komib-receipts` | Peribadi | `receipts/{tenant_id}/{member_id}/{fail}` |
| `komib-agm` | Peribadi; umum hanya selepas diluluskan Lembaga | `agm/{tenant_id}/{fail}` |
| `komib-public-assets` | Awam | Galeri |

## Had yang diketahui

- Satu koperasi sahaja. Struktur jadual menyokong beberapa tenant, tetapi portal awam memilih tenant aktif pertama (KMB-31).
- Fon masih dimuat dari Google Fonts. Jika disekat, fon sistem digunakan.
