# Senarai semak deployment

Merge ke `main` terus menerbitkan komib.vercel.app.

## Sebelum merge
- [ ] Semua semakan GitHub lulus.
- [ ] Preview Vercel dibuka: tiada banner Mod Demo, log masuk berfungsi, konsol pelayar tiada ralat CSP.
- [ ] Jika ada migrasi: backup, jalankan `supabase/checks/NNN_precheck.sql` jika ada, kemudian migrasi dalam SQL Editor. Jangan jalankan semula 002, 008 atau 009 selepas 013.
- [ ] `CACHE` dalam `sw.js` dinaikkan jika fail portal berubah.

## Selepas merge
- [ ] `/HANDOFF_DEPLOY.md` dan `/docs/KOMIB_GOVERNANCE_TOOLKIT.md` memaparkan 404.
- [ ] Halaman awam, log masuk dan konsol dibuka.
- [ ] Carta dipaparkan dalam konsol.

## Undur
- Frontend: Instant Rollback dalam Vercel, atau revert PR. Deployment sebelum Fasa E masih mengandungi dokumen dalaman; selepas mengundur ke versi itu, dokumen tersebut terbuka semula.
- Pangkalan data: tulis migrasi baharu. Jangan padam rekod.

## Sebelum pelancaran umum
- [ ] SMTP sendiri, Site URL dan Redirect URL dalam Supabase Auth.
- [ ] Notis privasi diluluskan.
- [ ] Ujian dengan akaun sebenar bagi setiap peranan.
- [ ] Kutipan kekal tertutup sehingga SKM memberi kebenaran.
