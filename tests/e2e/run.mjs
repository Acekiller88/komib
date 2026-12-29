/* KOMIB — ujian pelayar (Playwright) ke atas dist/ dengan pengepala sebenar daripada vercel.json.
 *   node scripts/build-config.mjs && node tests/e2e/run.mjs
 * Perlu pakej playwright (CI memasangnya). CHROME_PATH: guna Chrome sedia ada.
 * Tiada panggilan ke Supabase: mod Live menggunakan stub-supabase.js. */
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = join(ROOT, 'dist');
const STUB = readFileSync(join(ROOT, 'tests/e2e/stub-supabase.js'), 'utf8');
const HEADERS = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8')).headers;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const LIVE = "window.KOMIB_ENV={NEXT_PUBLIC_SUPABASE_URL:'https://abcdefghijabcdefghij.supabase.co',NEXT_PUBLIC_SUPABASE_ANON_KEY:'k'}";

let pass = 0, fail = 0, skip = 0;
function check(name, ok, extra) {
  if (ok) { pass++; console.log('  ✅', name); }
  else { fail++; console.log('  ❌', name, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); }
}

let env = '', down = false;
const server = createServer((req, res) => {
  if (down) return req.socket.destroy();
  const path = req.url.split('?')[0];
  for (const h of HEADERS) if (new RegExp('^' + h.source + '$').test(path)) h.headers.forEach((x) => res.setHeader(x.key, x.value));
  const file = join(DIST, path === '/' ? 'index.html' : path);
  if (path !== '/js/runtime-env.js' && (!existsSync(file) || !extname(file))) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', MIME[extname(file)] || 'application/octet-stream');
  res.end(path === '/js/runtime-env.js' ? env : readFileSync(file));
});
await new Promise((r) => server.listen(0, r));
const BASE = 'http://localhost:' + server.address().port;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : {});
const problems = [];

/* cfg: tetapan stub; null = Mod Demo. realSdk: guna pustaka dalam vendor/. */
async function open(cfg, { realSdk = false, sw = 'block', width = 1280 } = {}) {
  env = cfg ? LIVE : '';
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: sw });
  await ctx.addInitScript((c) => {
    window.__cfg = c || {}; window.__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI));
  }, cfg);
  await ctx.route((u) => u.origin !== BASE, (r) => r.abort());
  if (cfg && !realSdk) await ctx.route('**/vendor/supabase-*.js', (r) => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept());
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto(BASE + '/');
  await page.waitForFunction(() => window.KOMIB && window.KOMIB.mode, null, { timeout: 30000 });
  await page.waitForTimeout(900);
  return page;
}
const view = (p) => p.evaluate(() => document.body.dataset.activeView);
const toast = (p) => p.evaluate(() => [...document.querySelectorAll('.toast .t-msg')].map((x) => x.textContent).pop() || '');
const text = (p, id) => p.evaluate((i) => document.getElementById(i).textContent, id);
const csp = (p) => p.evaluate(() => window.__csp);
const exportRows = (p) => p.evaluate(async () => {
  let rows = null; const real = KOMIB.api.downloadCsv;
  KOMIB.api.downloadCsv = (n, c) => { rows = c.split('\r\n').length - 1; };
  document.getElementById('btn-export-csv').click();
  await new Promise((r) => setTimeout(r, 700));
  KOMIB.api.downloadCsv = real; return rows;
});

console.log('\n== FAIL YANG DITERBITKAN ==');
const allowed = ['css', 'icons', 'index.html', 'js', 'manifest.webmanifest', 'sw.js', 'vendor'];
check('dist/ hanya mengandungi fail awam', JSON.stringify(readdirSync(DIST).sort()) === JSON.stringify(allowed), readdirSync(DIST));
for (const f of ['/HANDOFF_DEPLOY.md', '/docs/KOMIB_GOVERNANCE_TOOLKIT.md', '/supabase/seed.sql', '/package.json']) {
  check('Tidak boleh dibaca umum: ' + f, (await fetch(BASE + f)).status === 404);
}

console.log('\n== MOD DEMO DI BAWAH CSP ==');
let p = await open(null);
check('Mod Demo aktif', await p.evaluate(() => KOMIB.mode) === 'demo');
check('CSP benar-benar dikuatkuasakan', await p.evaluate(() => new Promise((r) => {
  const s = document.createElement('script'); s.textContent = 'window.__inline=1'; document.head.append(s);
  setTimeout(() => { const ok = !window.__inline && window.__csp.length > 0; window.__csp = []; r(ok); }, 100);
})));
for (const width of [390, 1280]) {
  const q = await open(null, { width });
  check(`Tiada limpahan mendatar pada ${width}px`, await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await q.evaluate(() => KOMIB.api.signIn('treasurer@komib.local', 'demo1234').then(() => KOMIB.guard.refreshAndRoute()));
  await q.waitForTimeout(700);
  check(`Konsol Bendahari dibuka pada ${width}px`, await view(q) === 'admin');
  check(`Tiada pelanggaran CSP pada ${width}px`, (await csp(q)).length === 0, await csp(q));
}

console.log('\n== MOD LIVE (SUPABASE TIRUAN) ==');
p = await open({ role: 'TREASURER', n: 2500 });
check('Mod Live aktif', await p.evaluate(() => KOMIB.mode) === 'live');
check('Eksport 2,500 baris lengkap', await exportRows(p) === 2500);
check('Tiada pelanggaran CSP dalam konsol', (await csp(p)).length === 0, await csp(p));
await p.evaluate(() => { __S.fail = { coop_financial_ledger: true }; });
check('Eksport dibatalkan apabila rangkaian gagal', await exportRows(p) === null);
p = await open({ role: 'TREASURER', n: 2500, cap: 300 });
check('Eksport lengkap walaupun had pelayan 300', await exportRows(p) === 2500);
p = await open({ role: 'TREASURER', n: 5, fail: { coop_board_roles: true } });
check('Jawatan gagal dimuat: halaman ralat', await view(p) === 'error', await view(p));
await p.evaluate(() => { __S.fail = {}; });
await p.click('#error-retry'); await p.waitForTimeout(800);
check('Cuba lagi membuka konsol', await view(p) === 'admin', await view(p));
p = await open({ role: null, n: 5, fail: { coop_members: true } });
check('Profil gagal dimuat: halaman ralat', await view(p) === 'error', await view(p));
p = await open({ role: 'TREASURER', n: 5, fail: { coop_financial_ledger: true } });
check('Jadual menunjukkan ralat, bukan kosong', /tidak dapat dimuatkan|gagal/i.test(await text(p, 'ledger-body')), await text(p, 'ledger-body'));
p = await open({ role: null, open: false });
check('Kutipan tertutup: borang resit tersembunyi', await p.evaluate(() => document.getElementById('receipt-form').hidden));
p = await open({ role: null, open: true, delay: 150, n: 1 });
await p.fill('#receipt-amount', '10'); await p.fill('#receipt-ref', 'R');
await p.setInputFiles('#receipt-file', { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('x') });
await p.evaluate(() => { const b = document.querySelector('#receipt-form [type=submit]'); b.click(); b.click(); });
await p.waitForTimeout(1500);
const inserts = await p.evaluate(() => __S.log.filter((x) => x[0] === 'coop_financial_ledger' && x[1] === 'insert').length);
check('Klik dua kali menghantar satu resit', inserts === 1, inserts);
p = await open({ role: 'SECRETARY', n: 2 });
await p.click('[data-tab=agm]'); await p.click('#agm-body button:has-text("Edit")');
await p.setInputFiles('#agm-file', { name: 'b.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') });
await p.click('#agm-submit'); await p.waitForTimeout(600);
check('Ganti fail AGM memuat naik fail baharu', await p.evaluate(() => __S.log.some((x) => x.includes('upload'))), await toast(p));

console.log('\n== PUSTAKA SEBENAR (vendor/) ==');
const vendored = existsSync(join(DIST, 'vendor')) ? readdirSync(join(DIST, 'vendor')) : [];
if (vendored.length < 2 && !process.env.CI) {
  skip++; console.log('  ⚠ DILANGKAU: vendor/ tiada. Jalankan build dengan akses ke cdn.jsdelivr.net.');
} else {
  p = await open({}, { realSdk: true });
  check('supabase-js sebenar dimuat: Mod Live', await p.evaluate(() => KOMIB.mode) === 'live', await p.evaluate(() => KOMIB.mode));
  check('Tiada pelanggaran CSP dengan supabase-js', (await csp(p)).filter((x) => !/fonts/.test(x)).length === 0, await csp(p));
  p = await open(null);
  await p.evaluate(() => KOMIB.api.signIn('treasurer@komib.local', 'demo1234').then(() => KOMIB.guard.refreshAndRoute()));
  await p.waitForFunction(() => window.Chart, null, { timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(900);
  check('Chart.js melukis carta', await p.evaluate(() => Boolean(window.Chart && window.Chart.getChart('chart-status'))));
  check('Tiada pelanggaran CSP dengan Chart.js', (await csp(p)).length === 0, await csp(p));
}

console.log('\n== LUAR TALIAN ==');
p = await open(null, { sw: 'allow' });
await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1200);
await p.reload(); await p.waitForTimeout(1500);
check('Service worker mengawal halaman', await p.evaluate(() => Boolean(navigator.serviceWorker.controller)));
check('Tiada pelanggaran CSP dengan service worker', (await csp(p)).length === 0, await csp(p));
down = true;
await p.reload().catch(() => {}); await p.waitForTimeout(2500);
check('Portal dibuka semasa luar talian', await p.evaluate(() => Boolean(window.KOMIB && KOMIB.mode)).catch(() => false));

check('Tiada ralat JavaScript', problems.length === 0, problems);
console.log(`\n=== KEPUTUSAN: ${pass} LULUS / ${fail} GAGAL / ${skip} DILANGKAU ===`);
await browser.close(); server.close();
process.exit(fail ? 1 : 0);
