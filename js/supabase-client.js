/* ==========================================================================
   KOMIB — supabase-client.js  (teras: env, API bersepadu, helpers selamat)
   --------------------------------------------------------------------------
   - Env dibaca dari js/runtime-env.js (dijana scripts/build-config.mjs).
     Jika fail/kunci tiada  ->  MOD DEMO (stor dalam pelayar, tiada pelayan).
   - Mod LIVE menggunakan @supabase/supabase-js v2 dengan ANON KEY sahaja;
     keselamatan dikuatkuasakan oleh RLS di Supabase (tiada service_role key).
   - Semua render UI mesti melalui helper di bawah (tiada innerHTML data mentah)
     supaya tiada ralat [object Object] dan tiada XSS.
   ========================================================================== */
(function () {
  'use strict';
  var KOMIB = (window.KOMIB = window.KOMIB || {});
  if (KOMIB.coreReady) return; // elak muat berganda

  /* ======================= 1. Helpers selamat ============================ */

  function safeText(value, fallback) {
    if (fallback === undefined) fallback = '';
    if (value === null || value === undefined) return fallback;
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    if (value instanceof Error) return value.message;
    try { return JSON.stringify(value); } catch (e) { return fallback; }
  }

  function safeNum(value, fallback) {
    var n = Number(value);
    return Number.isFinite(n) ? n : (fallback === undefined ? 0 : fallback);
  }

  function fmtMYR(value) {
    return 'RM ' + safeNum(value, 0).toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtDate(value) {
    if (!value) return '—';
    var d = new Date(value);
    if (isNaN(d.getTime())) return safeText(value, '—');
    return d.toLocaleDateString('ms-MY', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function fmtDateTime(value) {
    if (!value) return '—';
    var d = new Date(value);
    if (isNaN(d.getTime())) return safeText(value, '—');
    return d.toLocaleString('ms-MY', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  /* Pembina DOM — textContent sahaja (anti-XSS & anti [object Object]). */
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') node.className = String(v);
        else if (k === 'text') node.textContent = safeText(v);
        else if (k === 'html') throw new Error('[KOMIB] innerHTML dilarang — guna children el()');
        else if (k.indexOf('on') === 0 && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, String(v));
      });
    }
    if (children) {
      children.forEach(function (c) {
        if (c === null || c === undefined || c === false) return;
        node.append(c.nodeType ? c : document.createTextNode(safeText(c)));
      });
    }
    return node;
  }

  var TOAST_ICONS = { ok: '\u2713', err: '!', info: 'i' };
  function toast(message, type) {
    type = type || 'info';
    var host = document.getElementById('toast-host');
    if (!host) { host = el('div', { id: 'toast-host', class: 'toast-host', 'aria-live': 'polite' }); document.body.appendChild(host); }
    // Had 3 toast serentak: buang yang tertua.
    while (host.children.length >= 3) host.firstChild.remove();
    var t = el('div', { class: 'toast toast-' + type, role: type === 'err' ? 'alert' : 'status' }, [
      el('span', { class: 't-icon', 'aria-hidden': 'true', text: TOAST_ICONS[type] || 'i' }),
      el('span', { class: 't-msg', text: safeText(message) })
    ]);
    var timer = null;
    function dismiss() { clearTimeout(timer); t.classList.remove('show'); setTimeout(function () { t.remove(); }, 300); }
    function arm() { clearTimeout(timer); timer = setTimeout(dismiss, type === 'err' ? 7000 : 4500); }
    t.append(el('button', { class: 't-close', type: 'button', 'aria-label': 'Tutup notifikasi', text: '\u00d7', onclick: dismiss }));
    t.addEventListener('mouseenter', function () { clearTimeout(timer); });
    t.addEventListener('mouseleave', arm);
    host.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('show'); });
    arm();
  }

  /* Empty state: ikon + tajuk + teks + tindakan pilihan. */
  function emptyState(title, text, action) {
    return el('div', { class: 'empty-state' }, [
      el('span', { class: 'es-title', text: title }),
      text ? el('span', { text: text }) : null,
      action ? el('div', {}, [el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: action.label, onclick: action.onclick })]) : null
    ]);
  }

  /* Butang sibuk (spinner + aria-busy). */
  function setBusy(btn, busy) {
    if (!btn) return;
    btn.disabled = Boolean(busy);
    if (busy) btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy');
  }

  /* Label sel jadual daripada <thead> (untuk kad bertindan di mobile). */
  function labelTable(table) {
    var heads = Array.prototype.map.call(table.querySelectorAll('thead th'), function (th) { return th.textContent.trim(); });
    Array.prototype.forEach.call(table.querySelectorAll('tbody tr'), function (tr) {
      Array.prototype.forEach.call(tr.children, function (td, i) {
        if (td.hasAttribute('colspan')) { td.classList.add('empty-cell'); return; }
        if (heads[i] && td.getAttribute('data-label') !== heads[i]) td.setAttribute('data-label', heads[i]);
      });
    });
  }
  function watchTables() {
    Array.prototype.forEach.call(document.querySelectorAll('table.table'), function (table) {
      var body = table.tBodies[0];
      if (!body || table.dataset.labelled) return;
      table.dataset.labelled = '1';
      var busy = false;
      new MutationObserver(function () {
        if (busy) return; busy = true;
        labelTable(table);
        setTimeout(function () { busy = false; }, 0);
      }).observe(body, { childList: true });
      labelTable(table);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchTables);
  else watchTables();

  /* Buka fail yang pautannya dijana secara async. Tetingkap dibuka serta-merta (dalam klik)
     supaya Safari/Chrome tidak menganggapnya pop-up. */
  function openFile(getUrl) {
    var w = window.open('', '_blank');
    if (w) w.opener = null;
    return Promise.resolve().then(getUrl).then(function (url) {
      if (!url) throw new Error(KOMIB.mode === 'demo' ? 'Fail tidak tersedia dalam Mod Demo.' : 'Fail tidak dijumpai.');
      if (w) w.location.href = url; else window.location.assign(url);
    }).catch(function (err) {
      if (w) w.close();
      toast('Fail tidak dapat dibuka: ' + errText(err), KOMIB.mode === 'demo' ? 'info' : 'err');
    });
  }

  var STATUS_META = {
    PENDING_REVIEW:   { label: 'Menunggu Semakan',        cls: 'badge-warn' },
    ACTIVE:           { label: 'Aktif',                   cls: 'badge-ok' },
    SUSPENDED:        { label: 'Digantung',               cls: 'badge-mute' },
    REJECTED:         { label: 'Ditolak',                 cls: 'badge-err' },
    PENDING_TREASURER:{ label: 'Menunggu Bendahari',      cls: 'badge-warn' },
    VERIFIED:         { label: 'Disahkan',                cls: 'badge-ok' },
    DRAFT:            { label: 'Draf',                    cls: 'badge-mute' },
    BOARD_APPROVED:   { label: 'Diluluskan Lembaga',      cls: 'badge-info' },
    AGM_ADOPTED:      { label: 'Diterima Pakai (AGM)',    cls: 'badge-ok' },
    NEW:              { label: 'Baru',                    cls: 'badge-info' },
    IN_REVIEW:        { label: 'Dalam Semakan',           cls: 'badge-warn' },
    PROPOSAL_SENT:    { label: 'Cadangan Dihantar',       cls: 'badge-info' },
    CLOSED:           { label: 'Ditutup',                 cls: 'badge-mute' }
  };
  function statusMeta(status) {
    return STATUS_META[status] || { label: safeText(status, '—'), cls: 'badge-mute' };
  }
  function badge(status) {
    var m = statusMeta(status);
    return el('span', { class: 'badge ' + m.cls, text: m.label });
  }

  var ENTRY_LABELS = {
    ENTRANCE_FEE: 'Yuran Masuk',
    SHARE_CAPITAL: 'Modal Syer',
    SUBSCRIPTION_FEE: 'Yuran Bulanan',
    DIVIDEND_PAYOUT: 'Dividen'
  };
  var ROLE_LABELS = {
    CHAIRMAN: 'Pengerusi',
    DEPUTY_CHAIRMAN: 'Timbalan Pengerusi',
    SECRETARY: 'Setiausaha',
    TREASURER: 'Bendahari',
    ALK_BUSINESS: 'ALK Perniagaan & Perundingan',
    ALK_ICT: 'ALK Teknologi, ICT & Inovasi',
    ALK_EDUCATION: 'ALK Pendidikan, Latihan & Pembangunan Bakat',
    SYSTEM_ADMIN: 'Pentadbir Sistem'
  };

  var CATEGORY_LABELS = { GOVERNANCE: 'Tadbir urus', TRAINING: 'Latihan', COMMUNITY: 'Komuniti', EVENTS: 'Acara' };

  function errText(err) {
    if (err && typeof err === 'object') return safeText(err.message || err.details || err.hint || err.error_description, 'Ralat tidak diketahui');
    return safeText(err, 'Ralat tidak diketahui');
  }

  var ui = {
    safeText: safeText, safeNum: safeNum, fmtMYR: fmtMYR, fmtDate: fmtDate, fmtDateTime: fmtDateTime,
    el: el, toast: toast, openFile: openFile, errText: errText, emptyState: emptyState, setBusy: setBusy, statusMeta: statusMeta, badge: badge,
    ENTRY_LABELS: ENTRY_LABELS, ROLE_LABELS: ROLE_LABELS, CATEGORY_LABELS: CATEGORY_LABELS
  };
  KOMIB.ui = ui;

  /* ======================= 2. Env & klien Supabase ======================= */

  /* Ralat Supabase Auth dalam bahasa pengguna. Mesej lain dipaparkan seadanya. */
  var AUTH_ERRORS = [
    [/invalid login credentials/i, 'Emel atau kata laluan tidak tepat.'],
    [/email not confirmed/i, 'Emel anda belum disahkan. Buka pautan dalam emel pengesahan, kemudian log masuk semula.'],
    [/already registered|already been registered/i, 'Emel ini sudah berdaftar. Log masuk, atau tetapkan semula kata laluan.'],
    [/rate limit|only request this after|too many requests/i, 'Terlalu banyak cubaan. Tunggu beberapa minit sebelum mencuba lagi.'],
    [/not authorized/i, 'Sistem belum boleh menghantar emel ke alamat ini. Hubungi Pentadbir Sistem.'], // SMTP sendiri belum ditetapkan
    [/different from the old/i, 'Kata laluan baharu mesti berbeza daripada yang lama.'],
    [/reauthentication/i, 'Atas sebab keselamatan, log keluar dan guna "Lupa kata laluan?" untuk menukar kata laluan.'],
    [/password should|weak password|pwned/i, 'Kata laluan terlalu lemah. Guna kata laluan yang lebih panjang dan unik.'],
    [/session missing|jwt expired|invalid refresh token/i, 'Sesi anda telah tamat. Log masuk semula, atau minta pautan baharu.'],
    [/failed to fetch|networkerror|load failed/i, 'Tiada sambungan ke pelayan. Semak internet anda dan cuba lagi.']
  ];
  ui.authErrText = function (err) {
    var raw = errText(err);
    var hit = AUTH_ERRORS.filter(function (p) { return p[0].test(raw); })[0];
    return hit ? hit[1] : raw;
  };

  /* Pautan pemulihan dalam emel. Dibaca SEBELUM klien dicipta kerana supabase-js membuang hash URL,
     dan peristiwa PASSWORD_RECOVERY boleh berlaku sebelum UI melanggan. */
  var urlHash = window.location.hash || '';
  KOMIB.authLink = {
    recovery: /[#&]type=recovery(&|$)/.test(urlHash),
    error: /[#&]error(_code)?=/.test(urlHash) ? (/otp_expired/.test(urlHash) ? 'expired' : 'invalid') : null
  };

  var PLACEHOLDER_RE = /YOUR-|YOUR_|PLACEHOLDER|CHANGE_ME|CONTOH|EXAMPLE|XXXXXXXX/i;
  function envValue(v) {
    if (typeof v !== 'string') return null;
    v = v.trim();
    if (!v || PLACEHOLDER_RE.test(v)) return null;
    return v;
  }

  var ENV = (typeof window.KOMIB_ENV === 'object' && window.KOMIB_ENV) || {};
  var supabaseUrl = envValue(ENV.NEXT_PUBLIC_SUPABASE_URL);
  var supabaseKey = envValue(ENV.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  function waitForSdk(timeoutMs) {
    return new Promise(function (resolve) {
      var t0 = Date.now();
      (function poll() {
        if (window.supabase && typeof window.supabase.createClient === 'function') return resolve(true);
        if (Date.now() - t0 > timeoutMs) return resolve(false);
        setTimeout(poll, 60);
      })();
    });
  }

  function injectSdkFallback() {
    return new Promise(function (resolve) {
      if (KOMIB._sdkFallback) return resolve();
      KOMIB._sdkFallback = true;
      var s = document.createElement('script');
      // Untuk pembangunan lokal tanpa vendor/ sahaja; CSP menyekatnya di produksi.
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js';
      s.defer = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { resolve(); };
      document.head.appendChild(s);
      setTimeout(resolve, 6000);
    });
  }

  /* ======================= 3. Stor demo (localStorage) =================== */

  var DEMO_DB_KEY = 'komib-demo-db-v1';
  var DEMO_SESSION_KEY = 'komib-demo-session-v1';
  var DEMO_PASSWORD = 'demo1234';

  function demoSeed() {
    var T = 'demo-tenant-uuid';
    function M(id, no, name, dept, status, joined, authId) {
      return { member_id: id, tenant_id: T, membership_no: no, full_name: name,
        department_or_unit: dept, member_status: status, joined_date: joined || null,
        auth_user_id: authId || null, created_at: (joined || '2024-01-15') + 'T09:00:00Z' };
    }
    function L(id, memberId, type, amount, ref, status, at) {
      return { ledger_id: id, tenant_id: T, member_id: memberId, entry_type: type,
        amount_myr: amount, receipt_ref: ref, receipt_storage_path: null,
        verification_status: status, verified_by: null, recorded_at: at + 'T10:00:00Z' };
    }
    return {
      tenant: {
        tenant_id: T, tenant_code: 'KOMIB', coop_name: 'Koperasi MIMOS Berhad',
        skm_reg_no: 'SKM-XXXX-XX', primary_hex: '#13165C', accent_hex: '#00A389',
        tagline: 'Koperasi perkhidmatan untuk ilmu, bakat dan kerjasama warga MIMOS.', is_active: true,
        collections_open: true // demo: aliran resit boleh diuji; produksi lalai FALSE (migrasi 011)
      },
      members: [
        M('m-alk1', 'KMB-ALK-01', 'Ir. Dr. Nizar', 'Lembaga', 'ACTIVE', '2024-01-15', 'demo-user-chairman'),
        M('m-alk2', 'KMB-ALK-02', 'Siti Sarah', 'Lembaga', 'ACTIVE', '2024-01-15'),
        M('m-alk3', 'KMB-ALK-03', 'Saidatul Farah', 'Lembaga', 'ACTIVE', '2024-01-15', 'demo-user-secretary'),
        M('m-alk4', 'KMB-ALK-04', 'Zalina', 'Lembaga', 'ACTIVE', '2024-01-15', 'demo-user-treasurer'),
        M('m-alk5', 'KMB-ALK-05', "Mohd Abu Sa'id", 'Lembaga', 'ACTIVE', '2024-01-15'),
        M('m-alk6', 'KMB-ALK-06', 'Suhairi', 'Lembaga', 'ACTIVE', '2024-01-15'),
        M('m-alk7', 'KMB-ALK-07', 'Adilah', 'Lembaga', 'ACTIVE', '2024-01-15'),
        M('m-0001', 'KMB-0001', 'Ahmad Faizal', 'Unit Teknologi', 'ACTIVE', '2024-03-01', 'demo-user-ahli'),
        M('m-0002', 'KMB-0002', 'Nurul Aisyah', 'Unit Kewangan', 'ACTIVE', '2024-03-02'),
        M('m-0003', 'KMB-0003', 'Lim Wei Jie', 'Unit Penyelidikan', 'PENDING_REVIEW'),
        M('m-0004', 'KMB-0004', 'Siti Aminah', 'Unit Operasi', 'ACTIVE', '2024-04-10'),
        M('m-0005', 'KMB-0005', 'Ravindran a/l Kumar', 'Unit Sumber Manusia', 'SUSPENDED', '2024-02-20')
      ],
      boardRoles: [
        { user_id: 'demo-user-chairman', tenant_id: T, display_name: 'Ir. Dr. Nizar', board_role: 'CHAIRMAN', portfolio_title: 'Pengerusi' },
        { user_id: 'demo-user-seat2', tenant_id: T, display_name: 'Siti Sarah', board_role: 'DEPUTY_CHAIRMAN', portfolio_title: 'Timbalan Pengerusi' },
        { user_id: 'demo-user-secretary', tenant_id: T, display_name: 'Saidatul Farah', board_role: 'SECRETARY', portfolio_title: 'Setiausaha' },
        { user_id: 'demo-user-treasurer', tenant_id: T, display_name: 'Zalina', board_role: 'TREASURER', portfolio_title: 'Bendahari' },
        { user_id: 'demo-user-seat5', tenant_id: T, display_name: "Mohd Abu Sa'id", board_role: 'ALK_BUSINESS', portfolio_title: 'ALK Pembangunan Perniagaan & Perundingan' },
        { user_id: 'demo-user-seat6', tenant_id: T, display_name: 'Suhairi', board_role: 'ALK_ICT', portfolio_title: 'ALK Teknologi, ICT & Inovasi' },
        { user_id: 'demo-user-seat7', tenant_id: T, display_name: 'Adilah', board_role: 'ALK_EDUCATION', portfolio_title: 'ALK Pendidikan, Latihan & Pembangunan Bakat' },
        { user_id: 'demo-user-sysadmin', tenant_id: T, display_name: 'SysAdmin KOMIB', board_role: 'SYSTEM_ADMIN', portfolio_title: 'Pentadbir Sistem' }
      ],
      services: [
        { service_id: 's-1', tenant_id: T, title: 'Modal Syer', description: 'Syer RM200.00 / unit — teras penyertaan ahli. Resit disahkan oleh Bendahari.', icon: '💰', sort_order: 1, is_active: true },
        { service_id: 's-2', tenant_id: T, title: 'Yuran Masuk & Bulanan', description: 'Yuran masuk RM50.00; yuran bulanan RM30.00 — direkod dalam lejar peribadi.', icon: '🧾', sort_order: 2, is_active: true },
        { service_id: 's-3', tenant_id: T, title: 'Dividen Tahunan', description: 'Dividen diisytiharkan pada AGM dan direkodkan oleh Bendahari.', icon: '📈', sort_order: 3, is_active: true },
        { service_id: 's-4', tenant_id: T, title: 'Pendidikan Koperasi', description: 'Bengkel literasi koperasi & latihan tadbir urus untuk ahli.', icon: '🎓', sort_order: 4, is_active: true }
      ],
      ledger: [
        L('l-1', 'm-0001', 'SHARE_CAPITAL', 200, 'RCP-KMB0001-SYER', 'PENDING_TREASURER', '2024-03-05'),
        L('l-2', 'm-0001', 'ENTRANCE_FEE', 50, 'RCP-KMB0001-FEE', 'VERIFIED', '2024-03-05'),
        L('l-3', 'm-0002', 'SHARE_CAPITAL', 200, 'RCP-KMB0002-SYER', 'PENDING_TREASURER', '2024-03-06'),
        L('l-4', 'm-0003', 'SUBSCRIPTION_FEE', 30, 'RCP-KMB0003-SUB', 'PENDING_TREASURER', '2024-03-08'),
        L('l-5', 'm-0004', 'DIVIDEND_PAYOUT', 15, 'RCP-KMB0004-DIV', 'VERIFIED', '2024-04-11')
      ],
      gallery: [
        { gallery_id: 'g-1', tenant_id: T, title: 'Mesyuarat Agung Tahunan 2025', category: 'GOVERNANCE',
          image_url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="100%" height="100%" fill="%2313165C"/><text x="50%" y="50%" fill="%23ffffff" font-family="sans-serif" font-size="30" text-anchor="middle" dominant-baseline="middle">KOMIB AGM 2025</text></svg>',
          caption: 'Sidang Mesyuarat Agung Tahunan KOMIB.', event_date: '2025-06-28', is_published: true },
        { gallery_id: 'g-2', tenant_id: T, title: 'Bengkel Literasi Koperasi', category: 'TRAINING',
          image_url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="100%" height="100%" fill="%2300A389"/><text x="50%" y="50%" fill="%23ffffff" font-family="sans-serif" font-size="30" text-anchor="middle" dominant-baseline="middle">KOMIB Training</text></svg>',
          caption: 'Bengkel untuk ahli baharu.', event_date: '2025-03-12', is_published: true },
        { gallery_id: 'g-3', tenant_id: T, title: 'Program Komuniti MIMOS', category: 'COMMUNITY',
          image_url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="100%" height="100%" fill="%2313165C"/><text x="50%" y="50%" fill="%23ffffff" font-family="sans-serif" font-size="30" text-anchor="middle" dominant-baseline="middle">KOMIB Community</text></svg>',
          caption: 'Aktiviti khidmat komuniti.', event_date: '2025-08-19', is_published: true },
        { gallery_id: 'g-4', tenant_id: T, title: 'Hari Keluarga KOMIB', category: 'EVENTS',
          image_url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="100%" height="100%" fill="%2300A389"/><text x="50%" y="50%" fill="%23ffffff" font-family="sans-serif" font-size="30" text-anchor="middle" dominant-baseline="middle">KOMIB Family Day</text></svg>',
          caption: 'Hari keluarga ahli KOMIB.', event_date: '2025-09-07', is_published: false }
      ],
      agm: [
        { report_id: 'a-1', tenant_id: T, session_year: 2023, title: 'Laporan Tahunan AGM 2023',
          summary: 'Laporan rasmi Mesyuarat Agung Tahunan 2023 yang telah diterima pakai.',
          file_storage_path: null, approval_status: 'AGM_ADOPTED', published_at: '2024-02-01T09:00:00Z' },
        { report_id: 'a-2', tenant_id: T, session_year: 2024, title: 'Laporan Tahunan AGM 2024',
          summary: 'Draf laporan AGM 2024 untuk semakan lembaga.',
          file_storage_path: null, approval_status: 'DRAFT', published_at: null },
        { report_id: 'a-3', tenant_id: T, session_year: 2025, title: 'Laporan Tahunan AGM 2025',
          summary: 'Laporan AGM 2025 telah diluluskan oleh lembaga.',
          file_storage_path: null, approval_status: 'BOARD_APPROVED', published_at: null }
      ],
      inquiries: [
        { inquiry_id: 'i-1', tenant_id: T, organization_name: 'Koperasi Maju Jaya', contact_person: 'Encik Rahman', contact_email: 'hubungi1@contoh.com',
          service_interest: 'White-Label Portal', notes: 'Tertarik dengan sistem portal ahli.', status: 'NEW', created_at: '2025-09-01T09:00:00Z' },
        { inquiry_id: 'i-2', tenant_id: T, organization_name: 'Koperasi Sinar AB', contact_person: 'Puan Hafizah', contact_email: 'hubungi2@contoh.com',
          service_interest: 'Sistem Keahlian', notes: 'Perlu sistem pendaftaran ahli digital.', status: 'NEW', created_at: '2025-09-10T09:00:00Z' },
        { inquiry_id: 'i-3', tenant_id: T, organization_name: 'Koperasi NRE', contact_person: 'Dr. Tan', contact_email: 'hubungi3@contoh.com',
          service_interest: 'Laporan AGM Digital', notes: 'Ingin automasi laporan AGM.', status: 'IN_REVIEW', created_at: '2025-09-18T09:00:00Z' }
      ],
      receiptFiles: {},
      publicFiles: {}
    };
  }

  function demoLoad() {
    try {
      var raw = localStorage.getItem(DEMO_DB_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.tenant) {
          // Naik taraf stor lama (sebelum v1.1): tambah medan baharu.
          if (!Array.isArray(parsed.services)) parsed.services = demoSeed().services;
          if (parsed.tenant.primary_hex === '#13165C' && parsed.tenant.accent_hex === '#00A389') {
            // sudah palet baharu
          } else if (parsed.tenant.primary_hex === '#130f36') {
            parsed.tenant.primary_hex = '#13165C';
            parsed.tenant.accent_hex = '#00A389';
          }
          if (!parsed.publicFiles) parsed.publicFiles = {};
          if (parsed.tenant.collections_open === undefined) parsed.tenant.collections_open = true;
          if (!parsed.boardRoles.some(function (r) { return r.board_role === 'SYSTEM_ADMIN'; })) {
            parsed.boardRoles.push({ user_id: 'demo-user-sysadmin', tenant_id: parsed.tenant.tenant_id,
              display_name: 'SysAdmin KOMIB', board_role: 'SYSTEM_ADMIN', portfolio_title: 'Pentadbir Sistem' });
          }
          return parsed;
        }
      }
    } catch (e) { /* stor rosak -> seed semula */ }
    return demoSeed();
  }
  function demoSave() {
    try { localStorage.setItem(DEMO_DB_KEY, JSON.stringify(demoDb)); } catch (e) { /* aba */ }
  }
  function demoGetSession() {
    try {
      var raw = localStorage.getItem(DEMO_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function demoSetSession(session) {
    try {
      if (session) localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(DEMO_SESSION_KEY);
    } catch (e) { /* aba */ }
    demoListeners.forEach(function (cb) { try { cb(session); } catch (e) { console.error(e); } });
  }
  var demoDb = demoLoad();
  var demoListeners = [];

  var DEMO_ACCOUNTS = {
    'treasurer@komib.local': { userId: 'demo-user-treasurer', memberId: 'm-alk4', name: 'Zalina' },
    'secretary@komib.local': { userId: 'demo-user-secretary', memberId: 'm-alk3', name: 'Saidatul Farah' },
    'chairman@komib.local':  { userId: 'demo-user-chairman',  memberId: 'm-alk1', name: 'Ir. Dr. Nizar' },
    'sysadmin@komib.local':  { userId: 'demo-user-sysadmin',  memberId: null,     name: 'SysAdmin KOMIB' },
    'ahli@komib.local':      { userId: 'demo-user-ahli',      memberId: 'm-0001', name: 'Ahmad Faizal' }
  };

  function genMembershipNo() {
    var rnd = (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(new Uint32Array(1))[0] : Math.floor(Math.random() * 4294967295);
    return 'KMB-' + (Date.now().toString(36).slice(-3) + rnd.toString(36).slice(0, 3)).toUpperCase();
  }

  /* Demo cermin polisi RLS: tetapan portal & katalog perkhidmatan — SYSTEM_ADMIN sahaja. */
  function demoRequireSysAdmin() {
    var session = demoGetSession();
    var ok = session && demoDb.boardRoles.some(function (r) {
      return r.user_id === session.user.id && r.board_role === 'SYSTEM_ADMIN';
    });
    if (!ok) throw new Error('RLS: hanya Pentadbir Sistem (SYSTEM_ADMIN) boleh mengubah tetapan portal & katalog perkhidmatan.');
  }
  /* Demo cermin RLS: peranan tertentu (atau mana-mana peranan lembaga bila role kosong). */
  function demoRequireRole(role, msg) {
    var session = demoGetSession();
    var ok = session && demoDb.boardRoles.some(function (r) {
      return r.user_id === session.user.id && (!role || r.board_role === role);
    });
    if (!ok) throw new Error(msg);
  }
  function demoAudit(entity, action, before, after) {
    demoDb.audit = demoDb.audit || [];
    demoDb.audit.unshift({ audit_id: 'au-' + Date.now() + '-' + demoDb.audit.length, entity_type: entity, action: action,
      actor_auth_user_id: demoUid(), old_payload: before, new_payload: Object.assign({}, after), created_at: new Date().toISOString() });
    demoDb.audit.length = Math.min(demoDb.audit.length, 200);
  }
  function demoUid() { var s = demoGetSession(); return s ? s.user.id : null; }
  function safeFileName(name) {
    return safeText(name, 'resit').replace(/[^A-Za-z0-9._-]+/g, '-').slice(-80) || 'resit';
  }

  /* Placeholder SVG terbina-dalam (galeri tanpa fail) — selamat & tanpa rangkaian. */
  function placeholderSvg(title, hex) {
    var bg = /^#[0-9a-fA-F]{6}$/.test(hex || '') ? hex : '#13165C';
    var t = safeText(title, 'KOMIB').replace(/[<>&"]/g, '').slice(0, 40);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450">' +
      '<rect width="100%" height="100%" fill="' + bg + '"/>' +
      '<text x="50%" y="50%" fill="#ffffff" font-family="sans-serif" font-size="30" ' +
      'text-anchor="middle" dominant-baseline="middle">' + t + '</text></svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }

  var MAX_PUBLIC_BYTES = 10 * 1024 * 1024; // 10 MB (bucket komib-public-assets)
  var PUBLIC_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'application/pdf'];

  function validatePublicAssetFile(file) {
    if (!file) return null; // fail pilihan (fallback placeholder SVG)
    if (file.size > MAX_PUBLIC_BYTES) return 'Fail melebihi 10 MB — had bucket komib-public-assets.';
    var type = (file.type || '').toLowerCase();
    var name = safeText(file.name).toLowerCase();
    var okType = PUBLIC_MIMES.indexOf(type) !== -1;
    var okExt = /\.(jpe?g|png|webp|svg|pdf)$/.test(name);
    if (!okType && !okExt) return 'Format mesti JPG / PNG / WEBP / SVG / PDF.';
    return null;
  }

  function validateAgmFile(file) {
    if (!file) return null;
    if (file.size > MAX_PUBLIC_BYTES) return 'Fail melebihi 10 MB.';
    if ((file.type || '').toLowerCase() !== 'application/pdf' && !/\.pdf$/i.test(safeText(file.name))) return 'Laporan mesti dalam format PDF.';
    return null;
  }
  var AUDIT_LIMIT = 200;

  /* ======================= 4. API bersepadu ============================== */

  var EXT_MIME = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml' };
  function mimeFor(file) {
    var t = (file.type || '').toLowerCase();
    if (t) return t;
    var m = /\.([a-z0-9]+)$/i.exec(safeText(file.name));
    return (m && EXT_MIME[m[1].toLowerCase()]) || 'application/octet-stream';
  }

  var MAX_RECEIPT_BYTES = 5 * 1024 * 1024; // 5 MB (sepadan bucket komib-receipts)
  var RECEIPT_MIMES = ['application/pdf', 'image/jpeg', 'image/png'];

  function validateReceiptFile(file) {
    if (!file) return 'Fail resit diperlukan (PDF / JPG / PNG).';
    if (file.size > MAX_RECEIPT_BYTES) return 'Fail melebihi 5 MB — had bucket komib-receipts.';
    var type = (file.type || '').toLowerCase();
    var name = safeText(file.name).toLowerCase();
    var okType = RECEIPT_MIMES.indexOf(type) !== -1;
    var okExt = /\.(pdf|jpe?g|png)$/.test(name);
    if (!okType && !okExt) return 'Format mesti PDF / JPG / PNG.';
    return null;
  }

  /* ---------- Implementasi LIVE (Supabase) ---------- */
  var live = {};
  var clientRef = null; // ditetapkan semasa boot

  /* PostgREST memulangkan 0 baris TANPA ralat bila RLS menapis semua baris.
     Mutasi mesti `.select()` dan disahkan di sini supaya UI tidak melaporkan
     "berjaya" untuk tindakan yang sebenarnya ditolak. */
  function assertRows(r, msg) {
    if (r.error) throw r.error;
    if (!r.data || !r.data.length) {
      throw new Error(msg || 'Tiada rekod dikemas kini — tindakan ditolak oleh RLS atau rekod tidak wujud.');
    }
    return true;
  }

  /* API Supabase memotong hasil pada max_rows (lalai 1,000) TANPA ralat. Ambil halaman demi halaman
     sehingga bilangan sebenar dicapai. build() mesti memberi susunan yang tetap (kunci unik di hujung). */
  var PAGE = 1000;
  function fetchAll(build) {
    var rows = [];
    function next() {
      return build().range(rows.length, rows.length + PAGE - 1).then(function (r) {
        if (r.error) throw r.error;
        var data = r.data || [];
        rows = rows.concat(data);
        if (typeof r.count !== 'number' || rows.length >= r.count) return rows;
        if (!data.length) throw new Error('Senarai tidak lengkap (' + rows.length + ' daripada ' + r.count + '). Cuba lagi.');
        return next();
      });
    }
    return next();
  }

  live.getSession = function () { return clientRef.auth.getSession().then(function (r) { return r.data ? r.data.session : null; }); };

  live.signIn = function (email, password) {
    return clientRef.auth.signInWithPassword({ email: email, password: password }).then(function (r) {
      if (r.error) throw r.error;
      return r.data.session;
    });
  };

  live.signUp = function (email, password, fullName, department) {
    return clientRef.auth.signUp({ email: email, password: password,
      options: { data: { full_name: fullName, department_or_unit: department || null } }
    }).then(function (r) {
      if (r.error) throw r.error;
      var session = r.data ? r.data.session : null;
      if (!session) return { needsEmailConfirm: true };
      return live._insertMemberRow(session.user, fullName, department).then(function () {
        return { needsEmailConfirm: false };
      });
    });
  };

  live._insertMemberRow = function (user, fullName, department) {
    return live.getTenant().then(function (tenant) {
      if (!tenant || !user) return null;
      var meta = (user.user_metadata || {});
      var row = {
        tenant_id: tenant.tenant_id,
        membership_no: genMembershipNo(), // diganti oleh pelayan (migrasi 013)
        full_name: safeText(fullName || meta.full_name, safeText(user.email, 'Ahli Baharu')),
        department_or_unit: safeText(department || meta.department_or_unit) || null,
        member_status: 'PENDING_REVIEW',
        auth_user_id: user.id
      };
      // .select(): tanpa baris yang dipulangkan, log masuk pertama kelihatan 'belum dikaitkan'.
      return clientRef.from('coop_members').insert(row).select('*').maybeSingle().then(function (r) {
        if (r.error) {
          console.warn('[KOMIB] Baris ahli gagal dicipta:', r.error.message);
          throw new Error('Akaun dicipta tetapi rekod ahli gagal disimpan (' + safeText(r.error.message) + '). Log masuk semula atau hubungi Setiausaha.');
        }
        return r.data;
      });
    });
  };

  /* Auto-provizyen profil pada log masuk pertama (cth. selepas sahkan emel). */
  live.ensureProfile = function () {
    return clientRef.auth.getUser().then(function (r) {
      var user = r.data ? r.data.user : null;
      if (!user) return null;
      return clientRef.from('coop_members').select('*').eq('auth_user_id', user.id).maybeSingle().then(function (m) {
        if (m.error) throw m.error;
        if (m.data) return m.data;
        return live._insertMemberRow(user, null, null).catch(function (err) {
          // Mungkin tab lain sudah menciptanya: baca semula sebelum melaporkan kegagalan.
          return live.getMyProfile({ user: user }).then(function (p) { if (p) return p; throw err; });
        });
      });
    });
  };

  /* Pautan kembali ke laman ini; URL mesti disenaraikan dalam Supabase > Auth > URL Configuration. */
  live.requestPasswordReset = function (email) {
    return clientRef.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/' })
      .then(function (r) { if (r.error) throw r.error; return true; });
  };
  live.updatePassword = function (password) {
    return clientRef.auth.updateUser({ password: password }).then(function (r) { if (r.error) throw r.error; return true; });
  };

  live.signOut = function () { return clientRef.auth.signOut().then(function (r) { if (r.error) throw r.error; return true; }); };

  var tenantCache = null;
  live.getTenant = function () {
    // Cache 30s: dipanggil berulang oleh banyak operasi tulis; tetapan baharu dilihat selepas invalidate.
    if (tenantCache && Date.now() - tenantCache.at < 30000) return Promise.resolve(tenantCache.row);
    return clientRef.from('coop_tenants').select('*').eq('is_active', true).limit(1).then(function (r) {
      if (r.error) throw r.error;
      var row = (r.data && r.data[0]) || null;
      tenantCache = row ? { row: row, at: Date.now() } : null;
      return row;
    });
  };

  live.listGalleryAll = function () {
    return clientRef.from('coop_gallery_items').select('*')
      .order('event_date', { ascending: false }).then(function (r) { if (r.error) throw r.error; return r.data || []; });
  };

  live.listAgmPublic = function () {
    return clientRef.from('coop_agm_reports').select('*')
      .in('approval_status', ['BOARD_APPROVED', 'AGM_ADOPTED'])
      .order('session_year', { ascending: false }).then(function (r) { if (r.error) throw r.error; return r.data || []; });
  };

  live.listAgmBoard = function () {
    return clientRef.from('coop_agm_reports').select('*')
      .order('session_year', { ascending: false }).then(function (r) { if (r.error) throw r.error; return r.data || []; });
  };

  live.createInquiry = function (payload) {
    return live.getTenant().then(function (tenant) {
      return clientRef.from('coop_service_inquiries').insert({
        tenant_id: tenant ? tenant.tenant_id : null,
        organization_name: payload.organization_name,
        contact_person: payload.contact_person,
        contact_email: payload.contact_email,
        contact_phone: payload.contact_phone || null,
        service_interest: payload.service_interest,
        notes: payload.notes || null
      }).then(function (r) { if (r.error) throw r.error; return r.data; });
    });
  };

  live.getMyProfile = function (session) {
    if (!session) return Promise.resolve(null);
    return clientRef.from('coop_members').select('*').eq('auth_user_id', session.user.id).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      return r.data || null;
    });
  };

  live.getMyLedger = function (profile) {
    if (!profile) return Promise.resolve([]);
    return fetchAll(function () {
      return clientRef.from('coop_financial_ledger').select('*', { count: 'exact' }).eq('member_id', profile.member_id)
        .order('recorded_at', { ascending: false }).order('ledger_id');
    });
  };

  live.uploadReceipt = function (profile, entry, file) {
    var err = validateReceiptFile(file);
    if (err) return Promise.reject(new Error(err));
    if (!profile) return Promise.reject(new Error('Profil ahli tidak dijumpai.'));
    if (profile.member_status !== 'ACTIVE') {
      return Promise.reject(new Error('Muat naik resit hanya tersedia selepas keahlian disahkan.'));
    }
    var path = 'receipts/' + profile.tenant_id + '/' + profile.member_id + '/' + Date.now() + '-' + safeFileName(file.name);
    // Penguatkuasa sebenar ialah polisi migrasi 011; semakan ini memberi mesej yang jelas.
    return live.getTenant().then(function (tenant) {
      if (!collectionsOpen(tenant)) throw new Error(COLLECTIONS_CLOSED_MSG);
      return clientRef.storage.from('komib-receipts').upload(path, file, {
        contentType: mimeFor(file), cacheControl: '3600', upsert: false
      }).then(function (r) {
        if (r.error) throw r.error;
        return clientRef.from('coop_financial_ledger').insert({
          tenant_id: profile.tenant_id,
          member_id: profile.member_id,
          entry_type: entry.entry_type,
          amount_myr: entry.amount_myr,
          receipt_ref: entry.receipt_ref,
          receipt_storage_path: path,
          verification_status: 'PENDING_TREASURER'
        }).then(function (r2) {
          if (r2.error) {
            // Jangan tinggalkan fail yatim jika baris lejar gagal dicipta.
            var fail = r2.error.code === '23505' ? new Error(DUPLICATE_RECEIPT_MSG) : r2.error;
            return clientRef.storage.from('komib-receipts').remove([path]).then(
              function () { throw fail; }, function () { throw fail; });
          }
          return r2.data;
        });
      });
    });
  };

  live.getReceiptUrl = function (path) {
    if (!path) return Promise.resolve(null);
    return clientRef.storage.from('komib-receipts').createSignedUrl(path, 300).then(function (r) {
      if (r.error) throw r.error;
      return (r.data && (r.data.signedUrl || (r.data.data && r.data.data.signedUrl))) || null;
    });
  };

  live.deleteMyLedgerRow = function (profile, ledgerId) {
    if (!profile || profile.member_status !== 'ACTIVE') {
      return Promise.reject(new Error('Tindakan hanya tersedia untuk ahli yang aktif.'));
    }
    // RLS ledger_member_delete_own: hanya baris PENDING_TREASURER milik sendiri.
    return clientRef.from('coop_financial_ledger').delete().eq('ledger_id', ledgerId).eq('member_id', profile.member_id)
      .eq('verification_status', 'PENDING_TREASURER').select('ledger_id, receipt_storage_path').then(function (r) {
        assertRows(r, 'Resit tidak dapat ditarik balik (bukan status menunggu atau bukan milik anda).');
        var path = r.data[0].receipt_storage_path;
        if (!path) return true;
        // Bersihkan fail yatim; kegagalan di sini tidak membatalkan penarikan balik.
        return clientRef.storage.from('komib-receipts').remove([path]).then(function () { return true; }, function () { return true; });
      });
  };

  live.getMyBoardRole = function (session) {
    if (!session) return Promise.resolve(null);
    return clientRef.from('coop_board_roles').select('*').eq('user_id', session.user.id).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      return r.data || null;
    });
  };

  live.listBoardRoles = function () {
    return clientRef.from('coop_board_roles').select('*').then(function (r) { if (r.error) throw r.error; return r.data || []; });
  };

  live.listMembers = function () {
    return fetchAll(function () { return clientRef.from('coop_members').select('*', { count: 'exact' }).order('created_at', { ascending: false }).order('member_id'); });
  };

  live.updateMemberStatus = function (memberId, status) {
    // approved_by dan joined_date ditetapkan oleh trigger komib_guard_member (migrasi 013).
    return clientRef.from('coop_members').update({ member_status: status }).eq('member_id', memberId).select('member_id').then(function (r) {
      return assertRows(r, 'Status ahli tidak berubah — hanya Setiausaha boleh mengesahkan/menolak ahli.');
    });
  };

  live.listLedger = function () {
    return fetchAll(function () { return clientRef.from('coop_financial_ledger').select('*', { count: 'exact' }).order('recorded_at', { ascending: false }).order('ledger_id'); });
  };

  live.setLedgerStatus = function (ledgerId, status, userId) {
    return clientRef.from('coop_financial_ledger').update({
      verification_status: status, verified_by: userId || null, updated_at: new Date().toISOString()
    }).eq('ledger_id', ledgerId).select('ledger_id').then(function (r) {
      return assertRows(r, 'Status resit tidak berubah — rekod sudah diproses atau anda bukan pelulus yang dibenarkan.');
    });
  };

  live.setAgmStatus = function (reportId, status) {
    var patch = { approval_status: status, updated_at: new Date().toISOString() };
    if (status === 'AGM_ADOPTED') patch.published_at = new Date().toISOString();
    return clientRef.from('coop_agm_reports').update(patch).eq('report_id', reportId).select('report_id')
      .then(function (r) { return assertRows(r, 'Status AGM tidak berubah — tindakan ditolak oleh RLS.'); });
  };

  live.listInquiries = function () {
    return fetchAll(function () { return clientRef.from('coop_service_inquiries').select('*', { count: 'exact' }).order('created_at', { ascending: false }).order('inquiry_id'); });
  };

  live.setInquiryStatus = function (inquiryId, status) {
    return clientRef.from('coop_service_inquiries').update({ status: status, updated_at: new Date().toISOString() })
      .eq('inquiry_id', inquiryId).select('inquiry_id').then(function (r) { return assertRows(r); });
  };

  live.getPublicAssetUrl = function (path) {
    if (!path) return null;
    var data = clientRef.storage.from('komib-public-assets').getPublicUrl(path);
    return (data && data.data && data.data.publicUrl) || null;
  };

  /* Fail AGM: bucket peribadi komib-agm (pautan bertandatangan 5 minit). Laporan sebelum
     migrasi 013 kekal dalam bucket awam (laluan assets/...). */
  live.getAgmFileUrl = function (path) {
    if (!path) return Promise.resolve(null);
    if (path.indexOf('agm/') !== 0) return Promise.resolve(live.getPublicAssetUrl(path));
    return clientRef.storage.from('komib-agm').createSignedUrl(path, 300).then(function (r) {
      if (r.error) throw r.error;
      return (r.data && r.data.signedUrl) || null;
    });
  };
  live.uploadAgmFile = function (file) {
    var err = validateAgmFile(file);
    if (err) return Promise.reject(new Error(err));
    return live.getTenant().then(function (tenant) {
      if (!tenant) throw new Error('Tetapan koperasi tidak dijumpai.');
      var path = 'agm/' + tenant.tenant_id + '/' + Date.now() + '-' + safeFileName(file.name);
      return clientRef.storage.from('komib-agm').upload(path, file, {
        contentType: 'application/pdf', cacheControl: '3600', upsert: false
      }).then(function (r) { if (r.error) throw r.error; return path; });
    });
  };

  /* Jejak audit: RLS menghadkan kepada Pengerusi, Timbalan dan Pentadbir Sistem. */
  live.listAudit = function () {
    return clientRef.from('coop_audit_log')
      .select('audit_id, entity_type, action, actor_auth_user_id, old_payload, new_payload, created_at')
      .order('created_at', { ascending: false }).limit(AUDIT_LIMIT)
      .then(function (r) { if (r.error) throw r.error; return r.data || []; });
  };

  /* ---------- Kandungan & Tetapan (Pentadbir Sistem / 7-ALK) ---------- */

  live.listServices = function () {
    return clientRef.from('coop_services').select('*')
      .order('sort_order', { ascending: true }).then(function (r) { if (r.error) throw r.error; return r.data || []; });
  };

  live.saveService = function (svc) {
    return live.getTenant().then(function (tenant) {
      if (!tenant) throw new Error('Tenant tidak dijumpai.');
      var row = {
        tenant_id: tenant.tenant_id,
        title: safeText(svc.title).trim(),
        description: safeText(svc.description).trim() || null,
        icon: safeText(svc.icon, '✨').trim() || '✨',
        sort_order: Math.max(0, Math.round(safeNum(svc.sort_order, 0))),
        is_active: Boolean(svc.is_active)
      };
      if (!row.title) throw new Error('Tajuk perkhidmatan diperlukan.');
      if (svc.service_id) {
        return clientRef.from('coop_services').update(row).eq('service_id', svc.service_id).select('service_id')
          .then(function (r) { return assertRows(r, 'Perkhidmatan tidak dikemas kini — hanya Pentadbir Sistem dibenarkan.'); });
      }
      return clientRef.from('coop_services').insert(row).then(function (r) { if (r.error) throw r.error; return true; });
    });
  };

  live.deleteService = function (serviceId) {
    return clientRef.from('coop_services').delete().eq('service_id', serviceId).select('service_id')
      .then(function (r) { return assertRows(r, 'Perkhidmatan tidak dipadam — hanya Pentadbir Sistem dibenarkan.'); });
  };

  live.updateTenantSettings = function (patch) {
    return live.getTenant().then(function (tenant) {
      if (!tenant) throw new Error('Tenant tidak dijumpai.');
      var clean = {};
      ['coop_name', 'tagline', 'skm_reg_no', 'primary_hex', 'accent_hex'].forEach(function (k) {
        if (patch[k] !== undefined && patch[k] !== null) clean[k] = safeText(patch[k]).trim();
        if ((k === 'tagline' || k === 'skm_reg_no') && clean[k] === '') clean[k] = null;
      });
      if (typeof patch.collections_open === 'boolean') clean.collections_open = patch.collections_open;
      if (clean.primary_hex && !/^#[0-9a-fA-F]{6}$/.test(clean.primary_hex)) throw new Error('Warna utama mesti format #RRGGBB.');
      if (clean.accent_hex && !/^#[0-9a-fA-F]{6}$/.test(clean.accent_hex)) throw new Error('Warna aksen mesti format #RRGGBB.');
      return clientRef.from('coop_tenants').update(clean).eq('tenant_id', tenant.tenant_id).select('tenant_id')
        .then(function (r) { tenantCache = null; return assertRows(r, 'Tetapan tidak disimpan — hanya Pentadbir Sistem dibenarkan.'); });
    });
  };

  live.uploadPublicAsset = function (file, folder) {
    var err = validatePublicAssetFile(file);
    if (err) return Promise.reject(new Error(err));
    return live.getTenant().then(function (tenant) {
      if (!tenant) throw new Error('Tenant tidak dijumpai.');
      var path = 'assets/' + tenant.tenant_id + '/' + safeText(folder, 'misc') + '/' + Date.now() + '-' + safeFileName(file.name);
      return clientRef.storage.from('komib-public-assets').upload(path, file, {
        contentType: mimeFor(file), cacheControl: '3600', upsert: false
      }).then(function (r) { if (r.error) throw r.error; return path; });
    });
  };

  live.createGalleryItem = function (item, file) {
    return live.getTenant().then(function (tenant) {
      if (!tenant) throw new Error('Tenant tidak dijumpai.');
      var proceed = function (imageUrl) {
        return clientRef.from('coop_gallery_items').insert({
          tenant_id: tenant.tenant_id,
          title: safeText(item.title).trim(),
          category: safeText(item.category, 'EVENTS'),
          image_url: imageUrl,
          caption: safeText(item.caption).trim() || null,
          event_date: item.event_date || null,
          is_published: false // sentiasa mula sebagai draf — board terbitkan selepas semak
        }).then(function (r) { if (r.error) throw r.error; return true; });
      };
      if (file) {
        return live.uploadPublicAsset(file, 'gallery').then(function (path) {
          return proceed(live.getPublicAssetUrl(path));
        });
      }
      return proceed(placeholderSvg(item.title, tenant.primary_hex));
    });
  };

  /* Buang fail lama selepas gantian berjaya. Kegagalan hanya meninggalkan fail yatim. */
  function removeQuietly(bucket, path) {
    if (!path) return Promise.resolve();
    return clientRef.storage.from(bucket).remove([path]).then(function () {}, function () {});
  }
  function publicPathFromUrl(url) {
    var m = /\/komib-public-assets\/(assets\/[^?#]+)/.exec(safeText(url));
    return m ? decodeURIComponent(m[1]) : null;
  }

  live.updateGalleryItem = function (galleryId, patch, file, oldUrl) {
    if (file) {
      return live.uploadPublicAsset(file, 'gallery').then(function (path) {
        return live.updateGalleryItem(galleryId, Object.assign({}, patch, { image_url: live.getPublicAssetUrl(path) })).then(
          function () { return removeQuietly('komib-public-assets', publicPathFromUrl(oldUrl)).then(function () { return true; }); },
          function (err) { return removeQuietly('komib-public-assets', path).then(function () { throw err; }); });
      });
    }
    var clean = {};
    ['title', 'category', 'caption', 'event_date'].forEach(function (k) {
      if (patch[k] !== undefined) clean[k] = safeText(patch[k]).trim() || null;
    });
    if (patch.is_published !== undefined) clean.is_published = Boolean(patch.is_published);
    if (patch.image_url) clean.image_url = patch.image_url;
    return clientRef.from('coop_gallery_items').update(clean).eq('gallery_id', galleryId).select('gallery_id')
      .then(function (r) { return assertRows(r); });
  };

  live.deleteGalleryItem = function (galleryId) {
    return clientRef.from('coop_gallery_items').delete().eq('gallery_id', galleryId).select('gallery_id')
      .then(function (r) { return assertRows(r); });
  };

  live.createAgmReport = function (rep, file) {
    return live.getTenant().then(function (tenant) {
      if (!tenant) throw new Error('Tenant tidak dijumpai.');
      var proceed = function (storagePath) {
        return clientRef.from('coop_agm_reports').insert({
          tenant_id: tenant.tenant_id,
          session_year: Math.round(safeNum(rep.session_year, new Date().getFullYear())),
          title: safeText(rep.title).trim(),
          summary: safeText(rep.summary).trim() || null,
          file_storage_path: storagePath,
          approval_status: 'DRAFT'
        }).then(function (r) { if (r.error) throw r.error; return true; });
      };
      if (file) {
        return live.uploadAgmFile(file).then(proceed);
      }
      return proceed(null);
    });
  };

  live.updateAgmMeta = function (reportId, patch, file, oldPath) {
    if (file) {
      return live.uploadAgmFile(file).then(function (path) {
        return live.updateAgmMeta(reportId, Object.assign({}, patch, { file_storage_path: path })).then(
          function () {
            var old = oldPath && oldPath.indexOf('agm/') === 0 ? ['komib-agm', oldPath] : ['komib-public-assets', oldPath];
            return removeQuietly(old[0], old[1]).then(function () { return true; });
          },
          function (err) { return removeQuietly('komib-agm', path).then(function () { throw err; }); });
      });
    }
    var clean = {};
    if (patch.file_storage_path) clean.file_storage_path = patch.file_storage_path;
    if (patch.session_year !== undefined) clean.session_year = Math.round(safeNum(patch.session_year, new Date().getFullYear()));
    if (patch.title !== undefined) clean.title = safeText(patch.title).trim();
    if (patch.summary !== undefined) clean.summary = safeText(patch.summary).trim() || null;
    return clientRef.from('coop_agm_reports').update(clean).eq('report_id', reportId).select('report_id')
      .then(function (r) { return assertRows(r, 'Laporan tidak dikemas kini (laporan yang diterima pakai dikunci).'); });
  };

  live.deleteAgmReport = function (reportId) {
    return clientRef.from('coop_agm_reports').delete().eq('report_id', reportId).select('report_id')
      .then(function (r) { return assertRows(r, 'Laporan tidak dipadam (laporan AGM_ADOPTED dikunci).'); });
  };

  live.onChange = function (cb) {
    // Abaikan TOKEN_REFRESHED / USER_UPDATED / INITIAL_SESSION: elak muat semula konsol & skrol ke atas.
    clientRef.auth.onAuthStateChange(function (event) {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'PASSWORD_RECOVERY') cb(event);
    });
  };

  var DUPLICATE_RECEIPT_MSG = 'Rujukan resit ini sudah dihantar untuk jenis bayaran yang sama. Semak lejar anda.';
  function receiptKey(row) { return [row.member_id, row.entry_type, safeText(row.receipt_ref).trim().toLowerCase()].join('|'); }

  /* Suis kutipan (coop_tenants.collections_open, migrasi 011). Tiada nilai = tertutup. */
  var COLLECTIONS_CLOSED_MSG = 'Kutipan belum dibuka. Koperasi masih dalam proses pendaftaran, jadi jangan buat sebarang bayaran.';
  function collectionsOpen(tenant) {
    return Boolean(tenant && tenant.collections_open === true);
  }

  function canReadAudit(role) {
    return Boolean(role) && ['CHAIRMAN', 'DEPUTY_CHAIRMAN', 'SYSTEM_ADMIN'].indexOf(role.board_role) !== -1;
  }

  /* Siapa boleh memproses baris lejar (cermin polisi & trigger migrasi 010; dipakai oleh UI dan demo).
     Bendahari: semua kecuali rekod milik/ciptaan sendiri. Pengerusi/Timbalan: rekod Bendahari sahaja. */
  function ledgerApprovable(row, owner, myRole, roles) {
    if (!row || !myRole || row.verification_status !== 'PENDING_TREASURER') return false;
    var me = myRole.user_id;
    var ownerUid = (owner && owner.auth_user_id) || null;
    if (ownerUid === me || row.created_by === me) return false;
    if (myRole.board_role === 'TREASURER') return true;
    if (myRole.board_role !== 'CHAIRMAN' && myRole.board_role !== 'DEPUTY_CHAIRMAN') return false;
    return roles.some(function (r) {
      return r.board_role === 'TREASURER' && (r.user_id === ownerUid || r.user_id === row.created_by);
    });
  }

  /* ---------- Implementasi DEMO (cermin RLS dalam pelayar) ---------- */
  var demo = {};

  demo.getSession = function () { return Promise.resolve(demoGetSession()); };

  demo.signIn = function (email, password) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        var key = safeText(email).trim().toLowerCase();
        var acct = DEMO_ACCOUNTS[key];
        if (!acct) return reject(new Error('Akaun demo tidak wujud. Guna emel dalam senarai akaun ujian.'));
        if (safeText(password) !== DEMO_PASSWORD) return reject(new Error('Kata laluan demo salah (demo1234).'));
        var session = { user: { id: acct.userId, email: key, user_metadata: { full_name: acct.name } }, demo: true };
        demoSetSession(session);
        resolve(session);
      }, 250);
    });
  };

  demo.signUp = function (email, password, fullName, department) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        var key = safeText(email).trim().toLowerCase();
        if (!key || key.indexOf('@') === -1) return reject(new Error('Emel tidak sah.'));
        if (safeText(password).length < 8) return reject(new Error('Kata laluan mesti sekurang-kurangnya 8 aksara.'));
        if (DEMO_ACCOUNTS[key]) return reject(new Error('Emel sudah berdaftar.'));
        var userId = 'demo-user-' + Date.now().toString(36);
        DEMO_ACCOUNTS[key] = { userId: userId, memberId: null, name: safeText(fullName, 'Ahli Baharu') };
        demoDb.members.push({
          member_id: 'm-' + Date.now().toString(36), tenant_id: demoDb.tenant.tenant_id,
          membership_no: genMembershipNo(), full_name: safeText(fullName, 'Ahli Baharu'),
          department_or_unit: safeText(department) || null, member_status: 'PENDING_REVIEW',
          joined_date: null, auth_user_id: userId, created_at: new Date().toISOString()
        });
        demoSave();
        var session = { user: { id: userId, email: key, user_metadata: { full_name: fullName } }, demo: true };
        demoSetSession(session);
        resolve({ needsEmailConfirm: false });
      }, 250);
    });
  };

  demo.ensureProfile = function () {
    var session = demoGetSession();
    if (!session) return Promise.resolve(null);
    var found = demoDb.members.filter(function (m) { return m.auth_user_id === session.user.id; })[0];
    return Promise.resolve(found || null);
  };

  demo.requestPasswordReset = function () { return Promise.reject(new Error('Mod Demo tidak menghantar emel.')); };
  demo.updatePassword = function () { return Promise.reject(new Error('Mod Demo tidak menyimpan kata laluan.')); };

  demo.signOut = function () { demoSetSession(null); return Promise.resolve(true); };

  demo.getTenant = function () { return Promise.resolve(demoDb.tenant); };

  demo.listGalleryAll = function () { return Promise.resolve(demoDb.gallery.slice()); };

  demo.listAgmPublic = function () {
    return Promise.resolve(demoDb.agm.filter(function (a) {
      return a.approval_status === 'BOARD_APPROVED' || a.approval_status === 'AGM_ADOPTED';
    }));
  };
  demo.listAgmBoard = function () { return Promise.resolve(demoDb.agm.slice()); };

  demo.createInquiry = function (payload) {
    demoDb.inquiries.unshift({
      inquiry_id: 'i-' + Date.now().toString(36), tenant_id: demoDb.tenant.tenant_id,
      organization_name: payload.organization_name, contact_person: payload.contact_person,
      contact_email: payload.contact_email, contact_phone: payload.contact_phone || null,
      service_interest: payload.service_interest, notes: payload.notes || null,
      status: 'NEW', created_at: new Date().toISOString()
    });
    demoSave();
    return Promise.resolve(true);
  };

  demo.getMyProfile = function () { return demo.ensureProfile(); };

  demo.getMyLedger = function (profile) {
    if (!profile || profile.member_status !== 'ACTIVE') return Promise.resolve([]);
    return Promise.resolve(demoDb.ledger.filter(function (l) { return l.member_id === profile.member_id; })
      .sort(function (a, b) { return b.recorded_at.localeCompare(a.recorded_at); }));
  };

  demo.uploadReceipt = function (profile, entry, file) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        var err = validateReceiptFile(file);
        if (err) return reject(new Error(err));
        if (!profile) return reject(new Error('Profil ahli tidak dijumpai.'));
        if (profile.member_status !== 'ACTIVE') return reject(new Error('Muat naik resit hanya tersedia selepas keahlian disahkan.'));
        if (!collectionsOpen(demoDb.tenant)) return reject(new Error('RLS: ' + COLLECTIONS_CLOSED_MSG));
        var key = receiptKey({ member_id: profile.member_id, entry_type: entry.entry_type, receipt_ref: entry.receipt_ref });
        if (demoDb.ledger.some(function (l) { return l.verification_status !== 'REJECTED' && receiptKey(l) === key; })) return reject(new Error(DUPLICATE_RECEIPT_MSG));
        var path = 'receipts/' + profile.tenant_id + '/' + profile.member_id + '/' + Date.now() + '-' + safeFileName(file.name);
        demoDb.receiptFiles[path] = { name: file.name, size: file.size, type: file.type || 'application/octet-stream' };
        demoDb.ledger.unshift({
          ledger_id: 'l-' + Date.now().toString(36), tenant_id: profile.tenant_id, member_id: profile.member_id,
          entry_type: entry.entry_type, amount_myr: entry.amount_myr, receipt_ref: entry.receipt_ref,
          receipt_storage_path: path, verification_status: 'PENDING_TREASURER',
          verified_by: null, created_by: demoUid(), recorded_at: new Date().toISOString()
        });
        demoSave();
        resolve(true);
      }, 350);
    });
  };

  demo.getReceiptUrl = function (path) {
    var meta = path && demoDb.receiptFiles[path];
    return Promise.resolve(meta ? meta.name : null); // demo: pulangkan nama fail sahaja
  };

  demo.deleteMyLedgerRow = function (profile, ledgerId) {
    if (!profile || profile.member_status !== 'ACTIVE') {
      return Promise.reject(new Error('Tindakan hanya tersedia untuk ahli yang aktif.'));
    }
    var idx = -1;
    demoDb.ledger.forEach(function (l, i) {
      if (l.ledger_id === ledgerId && l.member_id === profile.member_id && l.verification_status === 'PENDING_TREASURER') idx = i;
    });
    if (idx === -1) return Promise.reject(new Error('Baris tidak dijumpai / bukan status menunggu.'));
    demoDb.ledger.splice(idx, 1);
    demoSave();
    return Promise.resolve(true);
  };

  demo.getMyBoardRole = function () {
    var session = demoGetSession();
    if (!session) return Promise.resolve(null);
    var role = demoDb.boardRoles.filter(function (r) { return r.user_id === session.user.id; })[0];
    return Promise.resolve(role || null);
  };

  demo.listBoardRoles = function () { return Promise.resolve(demoDb.boardRoles.slice()); };

  demo.listMembers = function () {
    return Promise.resolve(demoDb.members.slice().sort(function (a, b) { return b.created_at.localeCompare(a.created_at); }));
  };

  demo.updateMemberStatus = function (memberId, status) {
    try { demoRequireRole('SECRETARY', 'RLS: hanya Setiausaha boleh mengesahkan/menolak ahli.'); } catch (e) { return Promise.reject(e); }
    var m = demoDb.members.filter(function (x) { return x.member_id === memberId; })[0];
    if (!m) return Promise.reject(new Error('Ahli tidak dijumpai.'));
    if (m.auth_user_id && m.auth_user_id === demoUid()) return Promise.reject(new Error('RLS: anda tidak boleh memproses keahlian sendiri.'));
    if ((status === 'SUSPENDED' || status === 'REJECTED') && demoDb.boardRoles.some(function (r) { return r.user_id === m.auth_user_id; })) {
      return Promise.reject(new Error('RLS: tamatkan jawatan Lembaga dahulu.'));
    }
    var before = Object.assign({}, m);
    m.member_status = status;
    if (status === 'ACTIVE') { m.approved_by = demoUid(); m.joined_date = m.joined_date || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' }); }
    demoAudit('coop_members', 'member_updated', before, m);
    demoSave();
    return Promise.resolve(true);
  };

  demo.listLedger = function () {
    return Promise.resolve(demoDb.ledger.slice()
      .sort(function (a, b) { return b.recorded_at.localeCompare(a.recorded_at); }));
  };

  demo.setLedgerStatus = function (ledgerId, status) {
    var l = demoDb.ledger.filter(function (x) { return x.ledger_id === ledgerId; })[0];
    if (!l) return Promise.reject(new Error('Baris lejar tidak dijumpai.'));
    // Cermin migrasi 010: sekali proses sahaja, tiada kelulusan sendiri, pelulus kedua untuk rekod Bendahari.
    var myRole = demoDb.boardRoles.filter(function (r) { return r.user_id === demoUid(); })[0];
    var owner = demoDb.members.filter(function (m) { return m.member_id === l.member_id; })[0];
    if (!ledgerApprovable(l, owner, myRole, demoDb.boardRoles)) {
      return Promise.reject(new Error('RLS: anda bukan pelulus yang dibenarkan untuk rekod ini, atau rekod sudah diproses.'));
    }
    var before = Object.assign({}, l);
    l.verification_status = status;
    l.verified_by = demoUid();
    demoAudit('coop_financial_ledger', 'ledger_' + status.toLowerCase(), before, l);
    demoSave();
    return Promise.resolve(true);
  };

  demo.setAgmStatus = function (reportId, status) {
    try {
      if (status === 'AGM_ADOPTED') demoRequireRole('SECRETARY', 'RLS: hanya Setiausaha boleh menerbitkan AGM.');
      else demoRequireRole(null, 'RLS: hanya ahli lembaga boleh mengubah status AGM.');
    } catch (e) { return Promise.reject(e); }
    var a = demoDb.agm.filter(function (x) { return x.report_id === reportId; })[0];
    if (!a) return Promise.reject(new Error('Laporan AGM tidak dijumpai.'));
    if (a.approval_status === 'AGM_ADOPTED') return Promise.reject(new Error('RLS: laporan AGM_ADOPTED dikunci.'));
    if (status === 'AGM_ADOPTED' && a.approval_status !== 'BOARD_APPROVED') {
      return Promise.reject(new Error('RLS: laporan mesti diluluskan Lembaga sebelum diterbitkan.'));
    }
    a.approval_status = status;
    if (status === 'AGM_ADOPTED') a.published_at = new Date().toISOString();
    demoSave();
    return Promise.resolve(true);
  };

  demo.listInquiries = function () { return Promise.resolve(demoDb.inquiries.slice()); };

  demo.setInquiryStatus = function (inquiryId, status) {
    var i = demoDb.inquiries.filter(function (x) { return x.inquiry_id === inquiryId; })[0];
    if (!i) return Promise.reject(new Error('Pertanyaan tidak dijumpai.'));
    i.status = status;
    demoSave();
    return Promise.resolve(true);
  };

  demo.getPublicAssetUrl = function () { return null; };
  demo.getAgmFileUrl = function () { return Promise.resolve(null); };
  demo.listAudit = function () {
    var role = demoDb.boardRoles.filter(function (r) { return r.user_id === demoUid(); })[0];
    if (!canReadAudit(role)) return Promise.reject(new Error('RLS: jejak audit terhad kepada Pengerusi, Timbalan dan Pentadbir Sistem.'));
    return Promise.resolve((demoDb.audit || []).slice());
  };

  /* ---------- Kandungan & Tetapan (demo — cermin polisi RLS) ---------- */

  demo.listServices = function () {
    return Promise.resolve(demoDb.services.slice()
      .sort(function (a, b) { return a.sort_order - b.sort_order; }));
  };

  demo.saveService = function (svc) {
    try { demoRequireSysAdmin(); } catch (e) { return Promise.reject(e); }
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        if (!safeText(svc.title).trim()) return reject(new Error('Tajuk perkhidmatan diperlukan.'));
        if (svc.service_id) {
          var found = demoDb.services.filter(function (s) { return s.service_id === svc.service_id; })[0];
          if (!found) return reject(new Error('Perkhidmatan tidak dijumpai.'));
          found.title = safeText(svc.title).trim();
          found.description = safeText(svc.description).trim() || null;
          found.icon = safeText(svc.icon, '✨').trim() || '✨';
          found.sort_order = Math.max(0, Math.round(safeNum(svc.sort_order, 0)));
          found.is_active = Boolean(svc.is_active);
        } else {
          demoDb.services.push({
            service_id: 's-' + Date.now().toString(36), tenant_id: demoDb.tenant.tenant_id,
            title: safeText(svc.title).trim(), description: safeText(svc.description).trim() || null,
            icon: safeText(svc.icon, '✨').trim() || '✨',
            sort_order: Math.max(0, Math.round(safeNum(svc.sort_order, 0))),
            is_active: Boolean(svc.is_active)
          });
        }
        demoSave();
        resolve(true);
      }, 150);
    });
  };

  demo.deleteService = function (serviceId) {
    try { demoRequireSysAdmin(); } catch (e) { return Promise.reject(e); }
    demoDb.services = demoDb.services.filter(function (s) { return s.service_id !== serviceId; });
    demoSave();
    return Promise.resolve(true);
  };

  demo.updateTenantSettings = function (patch) {
    try { demoRequireSysAdmin(); } catch (e) { return Promise.reject(e); }
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        var HEX = /^#[0-9a-fA-F]{6}$/;
        if (patch.primary_hex && !HEX.test(patch.primary_hex)) return reject(new Error('Warna utama mesti format #RRGGBB.'));
        if (patch.accent_hex && !HEX.test(patch.accent_hex)) return reject(new Error('Warna aksen mesti format #RRGGBB.'));
        ['coop_name', 'tagline', 'skm_reg_no', 'primary_hex', 'accent_hex'].forEach(function (k) {
          if (patch[k] !== undefined && patch[k] !== null) demoDb.tenant[k] = safeText(patch[k]).trim() || ((k === 'tagline' || k === 'skm_reg_no') ? null : demoDb.tenant[k]);
        });
        if (typeof patch.collections_open === 'boolean') demoDb.tenant.collections_open = patch.collections_open;
        demoSave();
        resolve(demoDb.tenant);
      }, 150);
    });
  };

  demo.uploadPublicAsset = function (file, folder) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        var err = validatePublicAssetFile(file);
        if (err) return reject(new Error(err));
        var path = 'assets/' + demoDb.tenant.tenant_id + '/' + safeText(folder, 'misc') + '/' +
          Date.now() + '-' + safeFileName(file ? file.name : 'fail');
        demoDb.publicFiles[path] = { name: file ? file.name : '', size: file ? file.size : 0, type: file ? file.type : '' };
        demoSave();
        resolve(path);
      }, 250);
    });
  };

  demo.createGalleryItem = function (item, file) {
    return (file ? demo.uploadPublicAsset(file, 'gallery') : Promise.resolve(null)).then(function () {
      demoDb.gallery.unshift({
        gallery_id: 'g-' + Date.now().toString(36), tenant_id: demoDb.tenant.tenant_id,
        title: safeText(item.title).trim(), category: safeText(item.category, 'EVENTS'),
        image_url: placeholderSvg(item.title, demoDb.tenant.accent_hex),
        caption: safeText(item.caption).trim() || null,
        event_date: item.event_date || null, is_published: false
      });
      demoSave();
      return true;
    });
  };

  demo.updateGalleryItem = function (galleryId, patch, file) {
    if (file) return demo.uploadPublicAsset(file, 'gallery').then(function () { return demo.updateGalleryItem(galleryId, patch); });
    var g = demoDb.gallery.filter(function (x) { return x.gallery_id === galleryId; })[0];
    if (!g) return Promise.reject(new Error('Item galeri tidak dijumpai.'));
    ['title', 'category', 'caption', 'event_date'].forEach(function (k) {
      if (patch[k] !== undefined) g[k] = safeText(patch[k]).trim() || null;
    });
    if (patch.is_published !== undefined) g.is_published = Boolean(patch.is_published);
    demoSave();
    return Promise.resolve(true);
  };

  demo.deleteGalleryItem = function (galleryId) {
    demoDb.gallery = demoDb.gallery.filter(function (x) { return x.gallery_id !== galleryId; });
    demoSave();
    return Promise.resolve(true);
  };

  demo.createAgmReport = function (rep, file) {
    return (file ? demo.uploadPublicAsset(file, 'agm') : Promise.resolve(null)).then(function (path) {
      demoDb.agm.unshift({
        report_id: 'a-' + Date.now().toString(36), tenant_id: demoDb.tenant.tenant_id,
        session_year: Math.round(safeNum(rep.session_year, new Date().getFullYear())),
        title: safeText(rep.title).trim(), summary: safeText(rep.summary).trim() || null,
        file_storage_path: path, approval_status: 'DRAFT', published_at: null
      });
      demoSave();
      return true;
    });
  };

  demo.updateAgmMeta = function (reportId, patch, file) {
    if (file) return demo.uploadPublicAsset(file, 'agm').then(function (path) { return demo.updateAgmMeta(reportId, Object.assign({}, patch, { file_storage_path: path })); });
    try { demoRequireRole(null, 'RLS: hanya ahli lembaga.'); } catch (e) { return Promise.reject(e); }
    var a = demoDb.agm.filter(function (x) { return x.report_id === reportId; })[0];
    if (!a) return Promise.reject(new Error('Laporan AGM tidak dijumpai.'));
    if (a.approval_status === 'AGM_ADOPTED') return Promise.reject(new Error('RLS: laporan AGM_ADOPTED dikunci.'));
    var was = JSON.stringify([a.session_year, a.title, a.summary, a.file_storage_path]);
    if (patch.session_year !== undefined) a.session_year = Math.round(safeNum(patch.session_year, a.session_year));
    if (patch.title !== undefined) a.title = safeText(patch.title).trim();
    if (patch.summary !== undefined) a.summary = safeText(patch.summary).trim() || null;
    if (patch.file_storage_path) a.file_storage_path = patch.file_storage_path;
    if (was !== JSON.stringify([a.session_year, a.title, a.summary, a.file_storage_path])) a.approval_status = 'DRAFT'; // cermin 014
    demoSave();
    return Promise.resolve(true);
  };

  demo.deleteAgmReport = function (reportId) {
    try { demoRequireRole(null, 'RLS: hanya ahli lembaga.'); } catch (e) { return Promise.reject(e); }
    var cur = demoDb.agm.filter(function (x) { return x.report_id === reportId; })[0];
    if (cur && cur.approval_status === 'AGM_ADOPTED') return Promise.reject(new Error('RLS: laporan AGM_ADOPTED dikunci.'));
    demoDb.agm = demoDb.agm.filter(function (x) { return x.report_id !== reportId; });
    demoSave();
    return Promise.resolve(true);
  };

  demo.onChange = function (cb) { demoListeners.push(cb); };

  /* ---------- Perkhidmatan tidak tersedia ----------
     Bacaan awam kosong; semua tindakan lain ditolak dengan jelas. */
  function downApi() {
    var api = {};
    Object.keys(live).forEach(function (k) {
      api[k] = function () { return Promise.reject(new Error('Perkhidmatan tidak dapat dihubungi. Data anda tidak dihantar. Muat semula halaman untuk mencuba lagi.')); };
    });
    ['listServices', 'listGalleryAll', 'listAgmPublic'].forEach(function (k) { api[k] = function () { return Promise.resolve([]); }; });
    ['getSession', 'getTenant', 'getMyProfile', 'getMyBoardRole'].forEach(function (k) { api[k] = function () { return Promise.resolve(null); }; });
    api.getPublicAssetUrl = function () { return null; };
    api.onChange = function () {};
    return api;
  }

  /* ---------- CSV (eksport lejar — Bendahari) ---------- */

  function csvEscape(value) {
    var s = safeText(value);
    // Excel/Sheets menjalankan sel yang bermula dengan aksara ini sebagai formula.
    if (/^[\s]*[=+\-@]/.test(s) || /^[\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function buildLedgerCsv(rows, membersById) {
    var head = ['No Ahli', 'Nama Ahli', 'Jenis Entri', 'Jumlah (RM)', 'No Resit', 'Status Pengesahan', 'Tarikh Rekod', 'Lulus?'];
    var lines = rows.map(function (r) {
      var m = membersById[r.member_id] || {};
      return [
        m.membership_no || '—', m.full_name || '—',
        ENTRY_LABELS[r.entry_type] || safeText(r.entry_type),
        safeNum(r.amount_myr, 0).toFixed(2),
        r.receipt_ref || '—',
        statusMeta(r.verification_status).label,
        fmtDate(r.recorded_at),
        r.verification_status === 'VERIFIED' ? 'YA' : 'TIDAK'
      ].map(csvEscape).join(',');
    });
    return '\uFEFF' + [head.map(csvEscape).join(',')].concat(lines).join('\r\n');
  }

  function downloadCsv(filename, content) {
    var blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
    var a = el('a', { href: URL.createObjectURL(blob), download: filename });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  }

  /* ======================= 5. Boot ======================================= */

  KOMIB.coreReady = (function boot() {
    var chain = Promise.resolve();
    if (!window.supabase && (supabaseUrl && supabaseKey)) {
      // Mod LIVE diminta tetapi SDK CDN belum sampai — cuba CDN sandaran.
      chain = waitForSdk(2200).then(function (ok) { return ok ? null : injectSdkFallback(); })
        .then(function () { return waitForSdk(4000); });
    } else {
      chain = waitForSdk(1200);
    }
    return chain.then(function () {
      var canLive = Boolean(supabaseUrl && supabaseKey &&
        window.supabase && typeof window.supabase.createClient === 'function');
      if (canLive) {
        try {
          clientRef = window.supabase.createClient(supabaseUrl, supabaseKey, {
            auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
          });
        } catch (err) {
          console.error('[KOMIB] createClient gagal:', err);
          clientRef = null;
        }
      }
      // Env ada tetapi klien gagal: JANGAN jatuh ke Mod Demo, kerana data pengguna akan hilang.
      KOMIB.mode = clientRef ? 'live' : (supabaseUrl && supabaseKey) ? 'down' : 'demo';
      KOMIB.client = clientRef;
      KOMIB.envConfigured = Boolean(supabaseUrl && supabaseKey);

      var impl = clientRef ? live : KOMIB.mode === 'down' ? downApi() : demo;
      KOMIB.api = {
        mode: KOMIB.mode,
        getSession: impl.getSession,
        signIn: impl.signIn,
        signUp: impl.signUp,
        ensureProfile: impl.ensureProfile,
        signOut: impl.signOut,
        requestPasswordReset: impl.requestPasswordReset,
        updatePassword: impl.updatePassword,
        getTenant: impl.getTenant,
        listGalleryAll: impl.listGalleryAll,
        listAgmPublic: impl.listAgmPublic,
        listAgmBoard: impl.listAgmBoard,
        createInquiry: impl.createInquiry,
        getMyProfile: impl.getMyProfile,
        getMyLedger: impl.getMyLedger,
        uploadReceipt: impl.uploadReceipt,
        getReceiptUrl: impl.getReceiptUrl,
        deleteMyLedgerRow: impl.deleteMyLedgerRow,
        getMyBoardRole: impl.getMyBoardRole,
        listBoardRoles: impl.listBoardRoles,
        listMembers: impl.listMembers,
        updateMemberStatus: impl.updateMemberStatus,
        listLedger: impl.listLedger,
        setLedgerStatus: impl.setLedgerStatus,
        ledgerApprovable: ledgerApprovable,
        collectionsOpen: collectionsOpen,
        setAgmStatus: impl.setAgmStatus,
        listInquiries: impl.listInquiries,
        setInquiryStatus: impl.setInquiryStatus,
        getPublicAssetUrl: impl.getPublicAssetUrl,
        getAgmFileUrl: impl.getAgmFileUrl,
        listAudit: impl.listAudit,
        canReadAudit: canReadAudit,
        receiptKey: receiptKey,
        validateAgmFile: validateAgmFile,
        onChange: impl.onChange,
        listServices: impl.listServices,
        saveService: impl.saveService,
        deleteService: impl.deleteService,
        updateTenantSettings: impl.updateTenantSettings,
        uploadPublicAsset: impl.uploadPublicAsset,
        createGalleryItem: impl.createGalleryItem,
        updateGalleryItem: impl.updateGalleryItem,
        deleteGalleryItem: impl.deleteGalleryItem,
        createAgmReport: impl.createAgmReport,
        updateAgmMeta: impl.updateAgmMeta,
        deleteAgmReport: impl.deleteAgmReport,
        buildLedgerCsv: buildLedgerCsv,
        downloadCsv: downloadCsv,
        validateReceiptFile: validateReceiptFile,
        validatePublicAssetFile: validatePublicAssetFile
      };
      console.info('[KOMIB] Mod sambungan: ' + KOMIB.mode.toUpperCase());
      return true;
    });
  })();
})();
