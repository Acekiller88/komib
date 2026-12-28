/* KOMIB — Smoke Test UAT (Mod Demo) dalam jsdom.
 * Melaksanakan aliran penuh: boot -> white-label -> Bendahari (lulus resit + CSV)
 * -> Setiausaha (sahkan ahli + terbitkan AGM) -> pendaftaran -> muat naik resit.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM, VirtualConsole } from 'jsdom';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(ROOT + '/index.html', 'utf8');
const FILES = ['js/supabase-client.js', 'js/white-label.js', 'js/auth-guard.js', 'js/admin-7alk.js'];

const vc = new VirtualConsole();
vc.on('jsdomError', (e) => { if (!/Not implemented/.test(String(e))) console.error('jsdomError:', e.message); });

const dom = new JSDOM(html, {
  url: 'http://localhost:3000/',
  runScripts: 'outside-only',
  pretendToBeVisual: true,
  virtualConsole: vc,
  beforeParse(window) {
    window.confirm = () => true;
    window.scrollTo = () => {};
    window.open = () => null;
  }
});
const { window } = dom;
const { document } = window;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ✅', name); }
  else { fail++; console.log('  ❌', name, extra !== undefined ? '→ ' + JSON.stringify(extra) : ''); }
}

for (const f of FILES) window.eval(readFileSync(ROOT + '/' + f, 'utf8'));
await window.KOMIB.coreReady;
await sleep(900); // biar init async selesai (white-label, seksyen awam, routing)

console.log('\n== BOOT & MOD DEMO ==');
check('Mod DEMO aktif (tiada kunci Supabase)', window.KOMIB.mode === 'demo', window.KOMIB.mode);
check('Banner demo dipaparkan', !document.getElementById('mode-banner').hidden);
check('View awam aktif secara lalai', document.body.dataset.activeView === 'public');
check('Galeri awam: 3 item diterbitkan', document.querySelectorAll('#gallery-grid .gallery-item').length === 3,
  document.querySelectorAll('#gallery-grid .gallery-item').length);
check('AGM awam: 2 laporan (2023 + 2025)', document.querySelectorAll('#agm-list .agm-item').length === 2,
  document.querySelectorAll('#agm-list .agm-item').length);
check('Nav awam: pautan Daftar Ahli', document.querySelector('#nav-auth a[href="#register"]') !== null);
check('Hint akaun demo dipaparkan', !document.getElementById('login-demo-hint').hidden);
check('SKM placeholder dipaparkan sebagai Belum Disahkan', document.getElementById('brand-skm').textContent.includes('Belum disahkan'),
  document.getElementById('brand-skm').textContent);

console.log('\n== WHITE-LABEL & HELPERS ==');
check('Perkhidmatan awam: 4 kad dinamik (coop_services)', document.querySelectorAll('#services-grid article.card').length === 4,
  document.querySelectorAll('#services-grid article.card').length);
window.KOMIB.whiteLabel.applyTheme('emerald');
check('Tema Emerald digunakan', document.documentElement.getAttribute('data-theme') === 'emerald');
window.KOMIB.whiteLabel.applyTheme('royal');
check('Tema Royal Blue digunakan', document.documentElement.getAttribute('data-theme') === 'royal');
window.KOMIB.whiteLabel.applyTheme('indigo');
check('Tema Indigo (KOMIB) dikembalikan', document.documentElement.getAttribute('data-theme') === 'indigo');
const objNode = window.KOMIB.ui.el('span', { text: { a: 1 } });
check('el(): objek → JSON (anti [object Object])', objNode.textContent === '{"a":1}', objNode.textContent);
check('fmtMYR betul', window.KOMIB.ui.fmtMYR(1234.5) === 'RM 1,234.50', window.KOMIB.ui.fmtMYR(1234.5));
const xssNode = window.KOMIB.ui.el('div', {}, ['<img src=x onerror=alert(1)>']);
check('el(): teks XSS di-escape (textContent)', xssNode.textContent === '<img src=x onerror=alert(1)>' && xssNode.children.length === 0);

console.log('\n== UAT-3: BENDAHARI (TREASURER) ==');
await window.KOMIB.api.signIn('treasurer@komib.local', 'demo1234');
await window.KOMIB.guard.refreshAndRoute();
await sleep(700);
check('View admin aktif selepas log masuk', document.body.dataset.activeView === 'admin');
check('Konsol 7-ALK dipaparkan', !document.getElementById('admin-console').hidden);
check('Identiti: Zalina · Bendahari', document.getElementById('admin-identity').textContent.includes('Zalina'));
check('Stat: 3 resit menunggu Bendahari', document.querySelectorAll('#admin-summary .stat-card')[2].textContent.includes('3'));
check('Butang Lulus dipapar untuk Bendahari (3)', document.querySelectorAll('#ledger-body .btn-ok').length === 3,
  document.querySelectorAll('#ledger-body .btn-ok').length);
check('Butang Eksport CSV kelihatan', !document.getElementById('btn-export-csv').hidden);
check('Tiada butang Sahkan Ahli (bukan SU)', document.querySelectorAll('#members-body .btn-ok').length === 0);

const ledger = await window.KOMIB.api.listLedger();
const pending = ledger.find((l) => l.verification_status === 'PENDING_TREASURER');
await window.KOMIB.api.setLedgerStatus(pending.ledger_id, 'VERIFIED');
const after = (await window.KOMIB.api.listLedger()).find((l) => l.ledger_id === pending.ledger_id);
check('Resit diluluskan → VERIFIED', after.verification_status === 'VERIFIED');

const members = await window.KOMIB.api.listMembers();
const map = {}; members.forEach((m) => { map[m.member_id] = m; });
const csv = window.KOMIB.api.buildLedgerCsv(await window.KOMIB.api.listLedger(), map);
check('CSV: header lajur betul', csv.includes('No Ahli,Nama Ahli,Jenis Entri,Jumlah (RM)'));
check('CSV: baris lulus ditanda YA', csv.includes('YA'));
check('CSV: BOM UTF-8 (Excel Melayu)', csv.charCodeAt(0) === 0xFEFF);

console.log('\n== UAT-5: SETIAUSAHA (SECRETARY) ==');
await window.KOMIB.api.signOut();
await window.KOMIB.api.signIn('secretary@komib.local', 'demo1234');
await window.KOMIB.guard.refreshAndRoute();
await sleep(700);
check('Identiti: Saidatul Farah', document.getElementById('admin-identity').textContent.includes('Saidatul Farah'));
check('Butang Sahkan Ahli dipapar untuk SU (1)', document.querySelectorAll('#members-body .btn-ok').length === 1,
  document.querySelectorAll('#members-body .btn-ok').length);
check('Bendahari actions disembunyikan dari SU (lejar)', document.querySelectorAll('#ledger-body .btn-ok').length === 0);
check('Eksport CSV disembunyikan dari SU', document.getElementById('btn-export-csv').hidden);

const pendMember = (await window.KOMIB.api.listMembers()).find((m) => m.member_status === 'PENDING_REVIEW');
await window.KOMIB.api.updateMemberStatus(pendMember.member_id, 'ACTIVE');
check('Ahli disahkan → ACTIVE', (await window.KOMIB.api.listMembers())
  .find((m) => m.member_id === pendMember.member_id).member_status === 'ACTIVE');

const draftAgm = (await window.KOMIB.api.listAgmBoard()).find((a) => a.approval_status === 'DRAFT');
await window.KOMIB.api.setAgmStatus(draftAgm.report_id, 'BOARD_APPROVED');
await window.KOMIB.api.setAgmStatus(draftAgm.report_id, 'AGM_ADOPTED');
check('AGM DRAFT → BOARD_APPROVED → AGM_ADOPTED', (await window.KOMIB.api.listAgmBoard())
  .find((a) => a.report_id === draftAgm.report_id).approval_status === 'AGM_ADOPTED');
check('AGM awam kini 3 laporan', (await window.KOMIB.api.listAgmPublic()).length === 3,
  (await window.KOMIB.api.listAgmPublic()).length);

console.log('\n== NEGATIF: TETAPAN/KATALOG BUKAN PENTADBIR SISTEM ==');
await window.KOMIB.api.signOut();
await window.KOMIB.api.signIn('secretary@komib.local', 'demo1234');
let svcDenied = false;
try { await window.KOMIB.api.saveService({ title: 'X', is_active: true }); } catch (e) { svcDenied = true; }
check('Setiausaha TIDAK boleh ubah katalog (SYSTEM_ADMIN sahaja)', svcDenied);
let setDenied = false;
try { await window.KOMIB.api.updateTenantSettings({ tagline: 'X' }); } catch (e) { setDenied = true; }
check('Setiausaha TIDAK boleh ubah tetapan portal', setDenied);

console.log('\n== PENTADBIR SISTEM (SYSTEM_ADMIN): TETAPAN & KANDUNGAN ==');
await window.KOMIB.api.signOut();
await window.KOMIB.api.signIn('sysadmin@komib.local', 'demo1234');
await window.KOMIB.guard.refreshAndRoute();
await sleep(700);
check('View admin aktif untuk Pentadbir Sistem', document.body.dataset.activeView === 'admin');
check('Identiti: SysAdmin KOMIB', document.getElementById('admin-identity').textContent.includes('SysAdmin KOMIB'));
check('Ruang Pentadbir Sistem dipapar', !document.getElementById('sysadmin-only').hidden);
check('Nota sekatan disembunyikan untuk sysadmin', document.getElementById('sysadmin-note').hidden);
check('Borang tetapan diisi nama tenant', document.getElementById('set-name').value === 'Koperasi MIMOS Berhad',
  document.getElementById('set-name').value);

await window.KOMIB.api.updateTenantSettings({ tagline: 'UAT Tagline 2026', skm_reg_no: 'SKM-UAT-001' });
const tenantNow = await window.KOMIB.api.getTenant();
check('Tetapan tersimpan (tagline + no. SKM)', tenantNow.tagline === 'UAT Tagline 2026' && tenantNow.skm_reg_no === 'SKM-UAT-001',
  tenantNow.tagline + '/' + tenantNow.skm_reg_no);
await window.KOMIB.guard.refreshAndRoute();
await sleep(400);
check('Hero memaparkan tagline baharu', document.getElementById('hero-tagline').textContent.includes('UAT Tagline 2026'));
check('Hero chip memaparkan no. SKM baharu', document.getElementById('brand-skm').textContent.includes('SKM-UAT-001'));

check('Validasi aset awam: 11 MB ditolak',
  typeof window.KOMIB.api.validatePublicAssetFile({ size: 11e6, type: 'image/png', name: 'besar.png' }) === 'string');
check('Validasi aset awam: SVG diterima',
  window.KOMIB.api.validatePublicAssetFile({ size: 100, type: 'image/svg+xml', name: 'x.svg' }) === null);

const svcCount0 = (await window.KOMIB.api.listServices()).length;
await window.KOMIB.api.saveService({ title: 'Perkhidmatan UAT', icon: '🧪', description: 'Ujian', sort_order: 9, is_active: true });
check('Perkhidmatan ditambah (' + svcCount0 + '→' + (svcCount0 + 1) + ')', (await window.KOMIB.api.listServices()).length === svcCount0 + 1);
const newSvc = (await window.KOMIB.api.listServices()).find((s) => s.title === 'Perkhidmatan UAT');
await window.KOMIB.api.saveService({ ...newSvc, is_active: false });
check('Perkhidmatan dinyahaktif', (await window.KOMIB.api.listServices()).find((s) => s.service_id === newSvc.service_id).is_active === false);
await window.KOMIB.api.deleteService(newSvc.service_id);
check('Perkhidmatan dipadam (kembali ' + svcCount0 + ')', (await window.KOMIB.api.listServices()).length === svcCount0);

const galCount0 = (await window.KOMIB.api.listGalleryAll()).length;
await window.KOMIB.api.createGalleryItem({ title: 'Galeri UAT', category: 'EVENTS', caption: 'Ujian', event_date: null });
check('Item galeri ditambah (Draf)', (await window.KOMIB.api.listGalleryAll()).length === galCount0 + 1);
const newGal = (await window.KOMIB.api.listGalleryAll()).find((g) => g.title === 'Galeri UAT');
await window.KOMIB.api.updateGalleryItem(newGal.gallery_id, { is_published: true });
check('Galeri diterbitkan', (await window.KOMIB.api.listGalleryAll()).find((g) => g.gallery_id === newGal.gallery_id).is_published === true);
await window.KOMIB.api.deleteGalleryItem(newGal.gallery_id);
check('Item galeri dipadam', (await window.KOMIB.api.listGalleryAll()).length === galCount0);

const agmCount0 = (await window.KOMIB.api.listAgmBoard()).length;
await window.KOMIB.api.createAgmReport({ session_year: 2026, title: 'Laporan UAT AGM 2026', summary: 'Ujian' });
check('Laporan AGM ditambah (Draf)', (await window.KOMIB.api.listAgmBoard()).length === agmCount0 + 1);
const newAgm = (await window.KOMIB.api.listAgmBoard()).find((a) => a.title === 'Laporan UAT AGM 2026');
await window.KOMIB.api.deleteAgmReport(newAgm.report_id);
check('Laporan AGM dipadam', (await window.KOMIB.api.listAgmBoard()).length === agmCount0);

console.log('\n== UAT-1: PENDAFTARAN AHLI (DEMO) ==');
await window.KOMIB.api.signOut();
const reg = await window.KOMIB.api.signUp('uat-baru@komib.local', 'katalaluan8', 'Ahli UAT', 'Unit UAT');
check('signUp berjaya', !reg.needsEmailConfirm);
const baru = (await window.KOMIB.api.listMembers()).find((m) => m.full_name === 'Ahli UAT');
check('Ahli baru berstatus PENDING_REVIEW', Boolean(baru) && baru.member_status === 'PENDING_REVIEW');
const pendingProfile = await window.KOMIB.api.getMyProfile();
await window.KOMIB.guard.refreshAndRoute();
check('Borang resit disembunyikan untuk PENDING_REVIEW', document.getElementById('receipt-form').hidden);
let pendingReceiptBlocked = false;
try {
  await window.KOMIB.api.uploadReceipt(pendingProfile,
    { entry_type: 'SHARE_CAPITAL', amount_myr: 200, receipt_ref: 'RCP-PENDING-DENIED' },
    { size: 1024, type: 'image/png', name: 'pending.png' });
} catch (e) { pendingReceiptBlocked = /disahkan/.test(e.message); }
check('Ahli PENDING_REVIEW tidak boleh muat naik resit', pendingReceiptBlocked);

console.log('\n== UAT-2: MUAT NAIK RESIT (DEMO) ==');
await window.KOMIB.api.signIn('ahli@komib.local', 'demo1234');
const prof = await window.KOMIB.api.getMyProfile();
check('Profil ahli: Ahmad Faizal', Boolean(prof) && prof.full_name === 'Ahmad Faizal', prof && prof.full_name);
check('Validasi: fail >5 MB ditolak', typeof window.KOMIB.api.validateReceiptFile({ size: 6e6, type: 'application/pdf', name: 'besar.pdf' }) === 'string');
check('Validasi: .docx ditolak', typeof window.KOMIB.api.validateReceiptFile({ size: 10, type: 'application/msword', name: 'a.docx' }) === 'string');
check('Validasi: PDF 1MB diterima', window.KOMIB.api.validateReceiptFile({ size: 1e6, type: 'application/pdf', name: 'ok.pdf' }) === null);
await window.KOMIB.api.uploadReceipt(prof, { entry_type: 'SHARE_CAPITAL', amount_myr: 200, receipt_ref: 'RCP-UAT-001' },
  { size: 1024, type: 'image/png', name: 'resit-uat.png' });
const myLedger = await window.KOMIB.api.getMyLedger(prof);
const uatRow = myLedger.find((l) => l.receipt_ref === 'RCP-UAT-001');
check('Resit masuk lejar sebagai PENDING_TREASURER', Boolean(uatRow));
check('Laluan storage: receipts/{tenant}/{member}/', Boolean(uatRow && uatRow.receipt_storage_path.startsWith('receipts/' + prof.tenant_id + '/' + prof.member_id + '/')),
  uatRow && uatRow.receipt_storage_path);
await window.KOMIB.api.deleteMyLedgerRow(prof, uatRow.ledger_id);
check('Tarik balik resit menunggu berfungsi', !(await window.KOMIB.api.getMyLedger(prof)).some((l) => l.receipt_ref === 'RCP-UAT-001'));

console.log('\n== NEGATIF: KATA LALUAN & AKAUN ==');
let threw = false;
try { await window.KOMIB.api.signIn('treasurer@komib.local', 'salah'); } catch (e) { threw = true; }
check('Kata laluan salah ditolak', threw);
threw = false;
try { await window.KOMIB.api.signIn('hacker@x.local', 'demo1234'); } catch (e) { threw = true; }
check('Akaun tidak wujud ditolak', threw);

console.log('\n== RBAC DEMO: PERANAN SALAH DITOLAK ==');
async function rejects(fn) { try { await fn(); return false; } catch (e) { return /RLS/.test(e.message); } }
const A = window.KOMIB.api;
await A.signIn('chairman@komib.local', 'demo1234');
check('Pengerusi tidak boleh sahkan ahli', await rejects(() => A.updateMemberStatus('m-0003', 'ACTIVE')));
check('Pengerusi tidak boleh lulus resit', await rejects(() => A.setLedgerStatus('l-3', 'VERIFIED')));
check('Pengerusi tidak boleh terbitkan AGM', await rejects(() => A.setAgmStatus('a-3', 'AGM_ADOPTED')));
check('Pengerusi tidak boleh padam AGM adopted', await rejects(() => A.deleteAgmReport('a-1')));
check('Pengerusi tidak boleh ubah tetapan portal', await rejects(() => A.updateTenantSettings({ coop_name: 'X' })));
await A.signIn('treasurer@komib.local', 'demo1234');
check('Bendahari tidak boleh sahkan ahli', await rejects(() => A.updateMemberStatus('m-0003', 'ACTIVE')));
await A.setLedgerStatus('l-3', 'VERIFIED');
check('Bendahari lulus resit: verified_by direkod', (await A.listLedger()).find((l) => l.ledger_id === 'l-3').verified_by === 'demo-user-treasurer');
await A.signIn('secretary@komib.local', 'demo1234');
await A.updateMemberStatus('m-0003', 'ACTIVE');
const mem = (await A.listMembers()).find((m) => m.member_id === 'm-0003');
check('Setiausaha sahkan ahli: approved_by + joined_date direkod', mem.approved_by === 'demo-user-secretary' && Boolean(mem.joined_date));
check('Setiausaha tidak boleh lulus resit', await rejects(() => A.setLedgerStatus('l-4', 'VERIFIED')));

console.log('\n== MIGRASI 010: INTEGRITI LEJAR & AGM (DEMO) ==');
await A.signIn('treasurer@komib.local', 'demo1234');
check('Rekod yang sudah diproses dikunci', await rejects(() => A.setLedgerStatus('l-3', 'REJECTED')));
await A.uploadReceipt(await A.getMyProfile(), { entry_type: 'SHARE_CAPITAL', amount_myr: 100, receipt_ref: 'RCP-BEND' }, { size: 10, type: 'image/png', name: 'b.png' });
const own = (await A.listLedger()).find((l) => l.receipt_ref === 'RCP-BEND');
check('Bendahari tidak boleh lulus resit sendiri', await rejects(() => A.setLedgerStatus(own.ledger_id, 'VERIFIED')));
await window.KOMIB.guard.refreshAndRoute(); await sleep(500);
const rowOf = (ref) => [...document.querySelectorAll('#ledger-body tr')].find((r) => r.textContent.includes(ref));
check('UI: tiada butang Lulus pada resit sendiri', !rowOf('RCP-BEND').querySelector('.btn-ok'));
await A.signIn('chairman@komib.local', 'demo1234');
await window.KOMIB.guard.refreshAndRoute(); await sleep(500);
check('UI: Pengerusi melihat butang Lulus untuk resit Bendahari', Boolean(rowOf('RCP-BEND').querySelector('.btn-ok')));
check('UI: Pengerusi tiada butang Lulus untuk ahli biasa', document.querySelectorAll('#ledger-body .btn-ok').length === 1);
await A.setLedgerStatus(own.ledger_id, 'VERIFIED');
check('Pengerusi meluluskan resit Bendahari', (await A.listLedger()).find((l) => l.ledger_id === own.ledger_id).verified_by === 'demo-user-chairman');
await A.createAgmReport({ session_year: 2027, title: 'Draf 010' });
const d10 = (await A.listAgmBoard()).find((a) => a.title === 'Draf 010');
await A.signIn('secretary@komib.local', 'demo1234');
check('Setiausaha tidak boleh terbit terus daripada draf', await rejects(() => A.setAgmStatus(d10.report_id, 'AGM_ADOPTED')));
check('Setiausaha tidak boleh membuka semula laporan adopted', await rejects(() => A.setAgmStatus('a-1', 'DRAFT')));

console.log('\n== MIGRASI 011: SUIS KUTIPAN (DEMO) ==');
const tx = (id) => document.getElementById(id).textContent;
await A.signIn('secretary@komib.local', 'demo1234');
check('Setiausaha tidak boleh ubah suis kutipan', await rejects(() => A.updateTenantSettings({ collections_open: false })));
await A.signIn('sysadmin@komib.local', 'demo1234');
await window.KOMIB.guard.refreshAndRoute(); await sleep(500);
check('Kotak suis mencerminkan keadaan terbuka', document.getElementById('set-collections').checked);
await A.updateTenantSettings({ collections_open: false });
await A.signIn('ahli@komib.local', 'demo1234');
await window.KOMIB.guard.refreshAndRoute(); await sleep(300);
check('Tertutup: borang resit disembunyikan untuk ahli aktif', document.getElementById('receipt-form').hidden && !document.getElementById('receipt-closed').hidden);
const p11 = await A.getMyProfile();
check('Tertutup: API menolak resit', await rejects(() => A.uploadReceipt(p11, { entry_type: 'SHARE_CAPITAL', amount_myr: 1, receipt_ref: 'X11' }, { size: 1, type: 'image/png', name: 'x.png' })));
await A.signOut(); await window.KOMIB.guard.refreshAndRoute(); await sleep(300);
check('Tertutup: label Daftar Minat', tx('hero-register') === 'Daftar Minat' && tx('register-submit') === 'Hantar Minat' && document.querySelector('#nav-auth .btn-primary').textContent === 'Daftar Minat');
await A.signIn('sysadmin@komib.local', 'demo1234');
await A.updateTenantSettings({ collections_open: true });
await A.signOut(); await window.KOMIB.guard.refreshAndRoute(); await sleep(300);
check('Terbuka: label Daftar Ahli dan borang resit kembali', tx('hero-register') === 'Daftar Ahli' && !document.getElementById('register-sub-open').hidden);

console.log('\n== UI AWAM ==');
await A.signOut(); await window.KOMIB.guard.refreshAndRoute(); await sleep(300);
check('Seksyen dengan kandungan dipaparkan bersama pautan nav', !document.getElementById('gallery').hidden && !document.getElementById('nav-gallery').hidden);
check('Panel penubuhan disembunyikan bila pendaftaran dibuka', document.getElementById('formation').hidden);
check('Tiada istilah sistem pada halaman awam', !/\bRLS\b|bucket|coop_|White-Label|7-ALK/.test(document.getElementById('view-public').textContent.replace(document.getElementById('login-demo-hint').textContent, '').replace(tx('hero-tagline'), '')));

console.log('\n== FASA A: KATA LALUAN & PERTANYAAN (DEMO) ==');
const $i = (id) => document.getElementById(id);
const submit = (id) => $i(id).dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));
$i('show-forgot').click();
check('Lupa kata laluan menggantikan borang log masuk', $i('login-form').hidden && !$i('forgot-form').hidden);
$i('hide-forgot').click();
const n0 = (await A.listInquiries()).length;
$i('inquiry-org').value = 'Org'; $i('inquiry-person').value = 'P'; $i('inquiry-email').value = 'salah'; submit('inquiry-form'); await sleep(200);
check('Pertanyaan tanpa emel sah ditahan', (await A.listInquiries()).length === n0 && $i('inquiry-email').getAttribute('aria-invalid') === 'true');
$i('inquiry-email').value = 'p@contoh.com'; submit('inquiry-form'); await sleep(300);
check('Pertanyaan merekod emel', (await A.listInquiries())[0].contact_email === 'p@contoh.com');
await A.signIn('ahli@komib.local', 'demo1234'); await window.KOMIB.guard.refreshAndRoute(); await sleep(300);
[...document.querySelectorAll('#nav-auth button')].find((b) => b.textContent === 'Tukar kata laluan').click();
check('Pengguna log masuk boleh membuka borang tukar kata laluan', document.body.dataset.activeView === 'password');
$i('new-password').value = 'abcdefgh'; $i('new-password-2').value = 'abcdefgx'; submit('password-form'); await sleep(100);
check('Kata laluan tidak sepadan ditahan', $i('new-password-2').getAttribute('aria-invalid') === 'true');
$i('password-cancel').click();
check('Batal kembali ke portal ahli', document.body.dataset.activeView === 'member');

console.log('\n== FASA B: PENGERASAN (DEMO) ==');
await A.signIn('ahli@komib.local', 'demo1234');
const pB = await A.getMyProfile(); const fB = { size: 1, type: 'image/png', name: 'x.png' };
await A.uploadReceipt(pB, { entry_type: 'SHARE_CAPITAL', amount_myr: 5, receipt_ref: 'DUP-1' }, fB);
let dup = ''; try { await A.uploadReceipt(pB, { entry_type: 'SHARE_CAPITAL', amount_myr: 5, receipt_ref: ' dup-1 ' }, fB); } catch (e) { dup = e.message; }
check('Rujukan resit berulang ditolak', /sudah dihantar/.test(dup));
await A.uploadReceipt(pB, { entry_type: 'ENTRANCE_FEE', amount_myr: 5, receipt_ref: 'DUP-1' }, fB);
check('Resit sama untuk yuran dibenarkan', (await A.getMyLedger(pB)).filter((l) => l.receipt_ref === 'DUP-1').length === 2);
await A.signIn('secretary@komib.local', 'demo1234');
check('Setiausaha tidak boleh menggantung Bendahari', await rejects(() => A.updateMemberStatus('m-alk4', 'SUSPENDED')));
check('Setiausaha tidak boleh memproses diri sendiri', await rejects(() => A.updateMemberStatus('m-alk3', 'ACTIVE')));
check('Setiausaha tidak boleh membaca audit', await rejects(() => A.listAudit()));
await window.KOMIB.guard.refreshAndRoute(); await sleep(400);
check('Tab audit tersembunyi untuk Setiausaha', document.getElementById('tabbtn-audit').hidden);
await A.signIn('chairman@komib.local', 'demo1234'); await window.KOMIB.guard.refreshAndRoute(); await sleep(400);
document.getElementById('tabbtn-audit').click(); await sleep(200);
const auditText = document.getElementById('audit-body').textContent;
check('Pengerusi membaca audit dalam bahasa biasa', /Transaksi disahkan/.test(auditText) && /Zalina/.test(auditText) && !/PENDING_TREASURER/.test(auditText));
check('Laporan AGM mesti PDF', A.validateAgmFile({ size: 1, type: 'image/png', name: 'a.png' }) !== null && A.validateAgmFile({ size: 1, type: 'application/pdf', name: 'a.pdf' }) === null);

console.log('\n== FASA C: KETEPATAN DATA (DEMO) ==');
const csvC = A.buildLedgerCsv([{ member_id: 'a', entry_type: 'SHARE_CAPITAL', amount_myr: 1, receipt_ref: '=HYPERLINK("x")', verification_status: 'VERIFIED' }], { a: { full_name: ' @SUM(1)', membership_no: '+60' } }).split('\r\n')[1];
check('CSV: formula dineutralkan', csvC.startsWith("'+60,' @SUM(1),") && csvC.includes(`"'=HYPERLINK(""x"")"`), csvC);
await A.signIn('chairman@komib.local', 'demo1234');
await A.createAgmReport({ session_year: 2028, title: 'Rap C' });
const rc = () => A.listAgmBoard().then((l) => l.find((a) => a.session_year === 2028));
await A.setAgmStatus((await rc()).report_id, 'BOARD_APPROVED');
await A.updateAgmMeta((await rc()).report_id, { title: 'Rap C' });
check('Simpan tanpa perubahan mengekalkan kelulusan', (await rc()).approval_status === 'BOARD_APPROVED');
await A.updateAgmMeta((await rc()).report_id, { title: 'Rap C' }, { size: 1, type: 'application/pdf', name: 'baru.pdf' });
check('Gantian fail AGM direkod dan kembali ke draf', /baru\.pdf$/.test((await rc()).file_storage_path) && (await rc()).approval_status === 'DRAFT');

console.log(`\n=== KEPUTUSAN: ${pass} LULUS / ${fail} GAGAL ===`);
process.exit(fail ? 1 : 0);
