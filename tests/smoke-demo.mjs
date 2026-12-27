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

console.log('\n== WHITE-LABEL & HELPERS ==');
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

console.log('\n== UAT-1: PENDAFTARAN AHLI (DEMO) ==');
await window.KOMIB.api.signOut();
const reg = await window.KOMIB.api.signUp('uat-baru@komib.local', 'katalaluan8', 'Ahli UAT', 'Unit UAT');
check('signUp berjaya', !reg.needsEmailConfirm);
const baru = (await window.KOMIB.api.listMembers()).find((m) => m.full_name === 'Ahli UAT');
check('Ahli baru berstatus PENDING_REVIEW', Boolean(baru) && baru.member_status === 'PENDING_REVIEW');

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

console.log(`\n=== KEPUTUSAN: ${pass} LULUS / ${fail} GAGAL ===`);
process.exit(fail ? 1 : 0);
