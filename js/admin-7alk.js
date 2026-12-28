/* ==========================================================================
   KOMIB — admin-7alk.js  (Konsol Admin 7-ALK)
   RBAC dipandu polisi RLS:
   - SECRETARY    : sahkan ahli (PENDING_REVIEW -> ACTIVE / REJECTED), terbitkan AGM (AGM_ADOPTED)
   - TREASURER    : lulus/tolak resit (PENDING_TREASURER -> VERIFIED / REJECTED), eksport CSV
   - CHAIRMAN / DEPUTY_CHAIRMAN : pelulus kedua untuk rekod milik/ciptaan Bendahari
   - SYSTEM_ADMIN : tetapan portal (nama, SKM, warna white-label) + katalog perkhidmatan
   - Semua 7-ALK  : baca data tenant, lulus Draf AGM ke BOARD_APPROVED, urus pertanyaan,
                    CRUD kandungan galeri & laporan AGM (belum AGM_ADOPTED)
   Butang UI disembunyikan mengikut peranan; RLS kekal sebagai penguatkuasa sebenar.
   ========================================================================== */
(function () {
  'use strict';
  var KOMIB = window.KOMIB;
  var ui = KOMIB.ui;
  var el = ui.el, toast = ui.toast;

  var caches = { members: [], ledger: [], agm: [], gallery: [], inquiries: [], roles: [], services: [] };
  var current = null; // guard.state semasa render terakhir
  var charts = { status: null, types: null };
  var CHART_COLORS = { navy: '#13165C', teal: '#00A389', amber: '#D97706', red: '#DC2626', line: '#E2E8F0' };

  function $(sel) { return document.querySelector(sel); }

  function role() { return current ? current.boardRole : null; }
  function userId() { return current && current.session ? current.session.user.id : null; }
  function hasRole(name) {
    var r = role();
    return Boolean(r) && r.board_role === name;
  }
  function isSysAdmin() { return hasRole('SYSTEM_ADMIN'); }
  function roleLabel() {
    var r = role();
    if (!r) return '';
    return ui.ROLE_LABELS[r.board_role] || r.board_role;
  }

  /* ------------------------------ Data ---------------------------------- */

  var SOURCES = {
    members: ['ahli', 'listMembers'], ledger: ['lejar', 'listLedger'], agm: ['laporan AGM', 'listAgmBoard'],
    gallery: ['galeri', 'listGalleryAll'], inquiries: ['pertanyaan', 'listInquiries'],
    roles: ['jawatan', 'listBoardRoles'], services: ['perkhidmatan', 'listServices']
  };
  var loadFailed = {}; // key -> true; jadual memaparkan ralat, bukan "tiada rekod"

  /* Muat sumber yang diminta sahaja (semua jika tiada senarai). Satu kegagalan tidak membatalkan yang lain;
     data lama dikekalkan supaya jumlah tidak tiba-tiba menjadi kosong. */
  async function load(keys) {
    keys = keys || Object.keys(SOURCES);
    var results = await Promise.allSettled(keys.map(function (k) { return KOMIB.api[SOURCES[k][1]](); }));
    var failed = [];
    results.forEach(function (res, i) {
      var k = keys[i];
      loadFailed[k] = res.status !== 'fulfilled';
      if (!loadFailed[k]) caches[k] = res.value;
      else failed.push(SOURCES[k][0] + ' (' + ui.authErrText(res.reason) + ')');
    });
    if (failed.length) toast('Tidak dapat memuatkan ' + failed.join(', ') + '. Paparan mungkin lapuk.', 'err');
    return !failed.length;
  }

  /* Baris jadual apabila tiada rekod ATAU gagal dimuat (dua keadaan berbeza). */
  function emptyRow(key, cols, text, renderFn) {
    var body = loadFailed[key]
      ? [el('p', { class: 'load-error', role: 'alert', text: 'Data tidak dapat dimuatkan. Ini tidak bermaksud tiada rekod.' }),
        el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Cuba lagi', onclick: function () { reload([key], renderFn); } })]
      : [text];
    return el('tr', {}, [el('td', { colspan: String(cols), class: 'muted' }, body)]);
  }

  /* Papar 200 baris dahulu; senarai panjang melambatkan telefon. Jumlah dan CSV sentiasa guna semua baris. */
  var ROW_STEP = 200;
  var rowLimit = { members: ROW_STEP, ledger: ROW_STEP };
  function moreRow(key, total, cols, renderFn) {
    if (total <= rowLimit[key]) return null;
    return el('tr', {}, [el('td', { colspan: String(cols) }, [
      el('span', { class: 'muted small', text: rowLimit[key] + ' daripada ' + total + ' rekod dipaparkan. ' }),
      el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Tunjukkan ' + Math.min(ROW_STEP, total - rowLimit[key]) + ' lagi',
        onclick: function () { rowLimit[key] += ROW_STEP; renderFn(); } })
    ])]);
  }

  function membersById() {
    var map = {};
    caches.members.forEach(function (m) { map[m.member_id] = m; });
    return map;
  }

  /* --------------------------- Identiti & tabs --------------------------- */

  function renderIdentity() {
    var host = $('#admin-identity');
    if (!host) return;
    host.textContent = '';
    var r = role();
    var portfolio = r && r.portfolio_title && r.portfolio_title !== roleLabel() ? ', ' + r.portfolio_title : '';
    host.append(
      el('div', { class: 'nav-user' }, [
        el('span', { class: 'stat-num', text: ui.safeText(r ? r.display_name : '') }),
        el('span', { class: 'badge badge-info', text: roleLabel() + portfolio })
      ]),
      el('p', { class: 'small muted', text: 'Kelulusan dan perubahan penting direkodkan atas nama anda.' })
    );
  }

  function bindTabsOnce() {
    var tabs = $('#admin-tabs');
    if (!tabs || tabs.dataset.bound === '1') return;
    tabs.dataset.bound = '1';
    var btns = function () { return Array.prototype.slice.call(tabs.querySelectorAll('[data-tab]:not([hidden])')); };
    btns().forEach(function (b) {
      var on = b.classList.contains('active');
      b.setAttribute('aria-selected', String(on));
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    // Anak panah kiri/kanan/atas/bawah, Home & End menukar tab (corak ARIA tabs).
    tabs.addEventListener('keydown', function (ev) {
      var list = btns(), i = list.indexOf(document.activeElement);
      if (i === -1) return;
      var next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[ev.key];
      if (next === undefined) return;
      ev.preventDefault();
      var target = list[(next + list.length) % list.length];
      target.focus(); target.click();
    });
    tabs.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-tab]');
      if (!btn) return;
      var name = btn.getAttribute('data-tab');
      tabs.querySelectorAll('[data-tab]').forEach(function (b) {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', String(b === btn));
        b.setAttribute('tabindex', b === btn ? '0' : '-1');
      });
      document.querySelectorAll('#view-admin .tab-panel').forEach(function (p) {
        p.hidden = p.id !== 'tab-' + name;
      });
      if (name === 'audit') renderAudit();
      // Carta Chart.js perlu resize selepas bekas dipaparkan semula.
      if (name === 'ringkasan' && window.Chart) {
        Object.keys(charts).forEach(function (k) { if (charts[k]) charts[k].resize(); });
      }
    });
  }

  /* ------------------ Carta kewangan (Chart.js, palet korporat) ---------- */

  /* Chart.js dimuat hanya apabila konsol dibuka; pelawat awam tidak memuat turunnya. */
  var CHART_SRC = 'https://cdn.jsdelivr.net/npm/chart.js@4.6.4/dist/chart.umd.min.js';
  function loadChartLib() {
    if (document.querySelector('script[data-chartjs]')) return;
    var s = document.createElement('script');
    s.src = CHART_SRC; s.dataset.chartjs = '1';
    s.onload = renderCharts;
    s.onerror = function () {
      s.remove();
      document.querySelectorAll('.chart-box').forEach(function (b) {
        // Kekalkan <canvas>: cubaan berikutnya (selepas sebarang tindakan) masih boleh melukis carta.
        if (!b.querySelector('.load-error')) b.append(el('p', { class: 'load-error', text: 'Carta tidak dapat dimuatkan. Data dalam tab Lejar tidak terjejas.' }));
      });
    };
    document.head.appendChild(s);
  }

  function renderCharts() {
    if (!window.Chart) { loadChartLib(); return; }
    document.querySelectorAll('.chart-box .load-error').forEach(function (n) { n.remove(); });
    var NAVY = CHART_COLORS.navy, TEAL = CHART_COLORS.teal, AMBER = CHART_COLORS.amber, RED = CHART_COLORS.red;

    var counts = { PENDING_TREASURER: 0, VERIFIED: 0, REJECTED: 0 };
    caches.ledger.forEach(function (l) {
      if (counts[l.verification_status] !== undefined) counts[l.verification_status] += 1;
    });
    var c1 = $('#chart-status');
    if (c1) {
      if (charts.status) charts.status.destroy();
      charts.status = new window.Chart(c1, {
        type: 'doughnut',
        data: {
          labels: [ui.statusMeta('PENDING_TREASURER').label, ui.statusMeta('VERIFIED').label, ui.statusMeta('REJECTED').label],
          datasets: [{
            data: [counts.PENDING_TREASURER, counts.VERIFIED, counts.REJECTED],
            backgroundColor: [AMBER, TEAL, RED],
            borderColor: '#FFFFFF', borderWidth: 2
          }]
        },
        options: {
          responsive: true, maintainAspectRatio: false, cutout: '62%',
          plugins: { legend: { position: 'bottom', labels: { color: '#0F172A', font: { family: 'Inter', size: 11 } } } }
        }
      });
    }

    var types = ['ENTRANCE_FEE', 'SHARE_CAPITAL', 'SUBSCRIPTION_FEE', 'DIVIDEND_PAYOUT'];
    // Disahkan dan menunggu tidak pernah dijumlahkan bersama. Kira dalam sen untuk elak ralat pembundaran.
    function sumsFor(status) {
      return types.map(function (t) {
        return caches.ledger.filter(function (l) { return l.entry_type === t && l.verification_status === status; })
          .reduce(function (acc, l) { return acc + Math.round(ui.safeNum(l.amount_myr) * 100); }, 0) / 100;
      });
    }
    var c2 = $('#chart-types');
    if (c2) {
      if (charts.types) charts.types.destroy();
      charts.types = new window.Chart(c2, {
        type: 'bar',
        data: {
          labels: types.map(function (t) { return ui.ENTRY_LABELS[t] || t; }),
          datasets: [
            { label: 'Disahkan (RM)', data: sumsFor('VERIFIED'), backgroundColor: NAVY, borderRadius: 6, maxBarThickness: 46 },
            { label: 'Menunggu (RM)', data: sumsFor('PENDING_TREASURER'), backgroundColor: AMBER, borderRadius: 6, maxBarThickness: 46 }
          ]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { color: '#0F172A', font: { family: 'Inter', size: 11 } } } },
          scales: {
            x: { grid: { display: false }, ticks: { color: '#0F172A', font: { family: 'Inter', size: 11 } } },
            y: { beginAtZero: true, grid: { color: CHART_COLORS.line }, ticks: { color: '#5B6474', font: { family: 'JetBrains Mono', size: 10 },
              callback: function (v) { return 'RM' + Number(v).toLocaleString('ms-MY'); } } }
          }
        }
      });
    }
  }

  /* ----------------------------- Ringkasan ------------------------------- */

  function count(list, fn) { return list.filter(fn).length; }

  function renderSummary() {
    var host = $('#admin-summary');
    if (!host) return;
    host.textContent = '';
    var stats = [
      { num: count(caches.members, function (m) { return m.member_status === 'ACTIVE'; }), label: 'Ahli Aktif' },
      { num: count(caches.members, function (m) { return m.member_status === 'PENDING_REVIEW'; }), label: 'Menunggu semakan Setiausaha' },
      { num: count(caches.ledger, function (l) { return l.verification_status === 'PENDING_TREASURER'; }), label: 'Resit Menunggu Bendahari' },
      { num: count(caches.agm, function (a) { return a.approval_status === 'AGM_ADOPTED'; }), label: 'Laporan AGM Diterima Pakai' }
    ];
    var grid = el('div', { class: 'stat-grid' });
    stats.forEach(function (s) {
      grid.append(el('div', { class: 'card card-elevate stat-card' }, [
        el('div', { class: 'stat-num', text: String(s.num) }),
        el('div', { class: 'stat-label', text: s.label })
      ]));
    });
    host.append(grid);

    var power = $('#power-list');
    if (power) {
      power.textContent = '';
      var items = [
        { ok: hasRole('SECRETARY'), text: 'Sahkan atau tolak permohonan ahli (Setiausaha)' },
        { ok: hasRole('TREASURER'), text: 'Lulus atau tolak resit ahli, kecuali rekod sendiri (Bendahari)' },
        { ok: hasRole('CHAIRMAN') || hasRole('DEPUTY_CHAIRMAN'), text: 'Luluskan rekod milik atau ciptaan Bendahari (Pengerusi atau Timbalan)' },
        { ok: hasRole('SECRETARY'), text: 'Terbitkan laporan AGM (Setiausaha)' },
        { ok: hasRole('TREASURER'), text: 'Eksport lejar ke CSV (Bendahari)' },
        { ok: isSysAdmin(), text: 'Ubah tetapan portal dan katalog perkhidmatan (Pentadbir Sistem)' },
        { ok: KOMIB.api.canReadAudit(role()), text: 'Baca jejak audit (Pengerusi, Timbalan dan Pentadbir Sistem)' },
        { ok: Boolean(role()), text: 'Urus galeri, draf laporan AGM dan pertanyaan (semua ahli Lembaga)' }
      ];
      items.forEach(function (i) {
        power.append(el('li', {}, [
          el('span', { class: i.ok ? 'power-yes' : 'power-no', text: i.ok ? '✓' : '✗' }),
          el('span', { class: i.ok ? '' : 'muted', text: i.text })
        ]));
      });
    }
  }

  /* ------------------------------- Ahli ---------------------------------- */

  function renderMembers() {
    var tbody = $('#members-body');
    if (!tbody) return;
    tbody.textContent = '';
    var note = $('#members-note');
    if (note) note.hidden = hasRole('SECRETARY');

    if (!caches.members.length) {
      tbody.append(emptyRow('members', 6, 'Tiada ahli berdaftar.', renderMembers));
      return;
    }
    caches.members.slice(0, rowLimit.members).forEach(function (m) {
      var actions = el('div', { class: 'table-actions' });
      if (m.member_status === 'PENDING_REVIEW' && hasRole('SECRETARY') && m.auth_user_id !== userId()) {
        actions.append(
          el('button', { class: 'btn btn-ok btn-sm btn-tactile', type: 'button', text: 'Sahkan',
            onclick: function () { setMemberStatus(m, 'ACTIVE'); } }),
          el('button', { class: 'btn btn-danger btn-sm btn-tactile', type: 'button', text: 'Tolak',
            onclick: function () {
              if (window.confirm('Tolak permohonan keahlian ' + ui.safeText(m.full_name) + '?')) setMemberStatus(m, 'REJECTED');
            } })
        );
      } else {
        actions.append(el('span', { class: 'muted small', text: '—' }));
      }
      tbody.append(el('tr', {}, [
        el('td', { class: 'mono', text: ui.safeText(m.membership_no) }),
        el('td', {}, [
          el('div', { text: m.full_name }),
          el('div', { class: 'small muted', text: ui.safeText(m.department_or_unit, '') })
        ]),
        el('td', {}, [ui.badge(m.member_status)]),
        el('td', { text: ui.fmtDate(m.joined_date) }),
        el('td', { text: ui.fmtDate(m.created_at) }),
        el('td', {}, [actions])
      ]));
    });
    tbody.append(moreRow('members', caches.members.length, 6, renderMembers) || '');
  }

  async function setMemberStatus(member, status) {
    try {
      await KOMIB.api.updateMemberStatus(member.member_id, status, userId());
      toast(ui.safeText(member.full_name) + ' → ' + ui.statusMeta(status).label, 'ok');
      await reload(['members'], renderMembers, renderSummary);
    } catch (err) {
      toast('Gagal mengemas kini ahli: ' + ui.errText(err) +
        (hasRole('SECRETARY') ? '' : ' (hanya Setiausaha boleh mengesahkan ahli)'), 'err');
    }
  }

  /* ------------------------------- Lejar --------------------------------- */

  /* Rujukan yang sama digunakan oleh ahli LAIN: bukan ralat pasti, tetapi Bendahari perlu tahu. */
  function sharedRefs() {
    var owners = {};
    caches.ledger.forEach(function (l) {
      if (l.verification_status === 'REJECTED') return;
      var k = ui.safeText(l.receipt_ref).trim().toLowerCase();
      (owners[k] = owners[k] || {})[l.member_id] = true;
    });
    return owners;
  }

  function renderLedger() {
    var tbody = $('#ledger-body');
    if (!tbody) return;
    tbody.textContent = '';
    var filter = $('#ledger-filter') ? $('#ledger-filter').value : 'ALL';
    var rows = caches.ledger.filter(function (l) { return filter === 'ALL' || l.verification_status === filter; });
    var map = membersById();

    var chips = $('#ledger-chips');
    if (chips) {
      chips.textContent = '';
      [['PENDING_TREASURER', 'Menunggu Bendahari'], ['VERIFIED', 'Disahkan'], ['REJECTED', 'Ditolak']].forEach(function (pair) {
        chips.append(el('span', { class: 'badge ' + ui.statusMeta(pair[0]).cls,
          text: pair[1] + ': ' + count(caches.ledger, function (l) { return l.verification_status === pair[0]; }) }));
      });
    }

    var exportBtn = $('#btn-export-csv');
    if (exportBtn) exportBtn.hidden = !hasRole('TREASURER');

    if (!rows.length) {
      tbody.append(emptyRow('ledger', 7, 'Tiada rekod lejar untuk penapis ini.', renderLedger));
      return;
    }
    var refs = sharedRefs();
    rows.slice(0, rowLimit.ledger).forEach(function (l) {
      var m = map[l.member_id] || {};
      var shared = Object.keys(refs[ui.safeText(l.receipt_ref).trim().toLowerCase()] || {}).length > 1;
      var actions = el('div', { class: 'table-actions' });
      if (l.receipt_storage_path) {
        actions.append(el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Resit',
          onclick: function () { viewReceipt(l.receipt_storage_path); } }));
      }
      if (KOMIB.api.ledgerApprovable(l, m, role(), caches.roles)) {
        actions.append(
          el('button', { class: 'btn btn-ok btn-sm btn-tactile', type: 'button', text: 'Lulus',
            onclick: function () { setLedgerStatus(l, 'VERIFIED'); } }),
          el('button', { class: 'btn btn-danger btn-sm btn-tactile', type: 'button', text: 'Tolak',
            onclick: function () {
              if (window.confirm('Tolak resit ' + ui.safeText(l.receipt_ref) + '?')) setLedgerStatus(l, 'REJECTED');
            } })
        );
      } else if (l.verification_status === 'PENDING_TREASURER') {
        actions.append(el('span', { class: 'muted small', text: hasRole('TREASURER') ? 'Perlu Pengerusi / Timbalan' : 'Menunggu pelulus' }));
      }
      tbody.append(el('tr', {}, [
        el('td', { class: 'mono', text: ui.safeText(m.membership_no, '—') }),
        el('td', { text: ui.safeText(m.full_name, '—') }),
        el('td', { text: ui.ENTRY_LABELS[l.entry_type] || l.entry_type }),
        el('td', { class: 'mono text-right', text: ui.fmtMYR(l.amount_myr) }),
        el('td', {}, [el('span', { class: 'mono', text: ui.safeText(l.receipt_ref, '—') }),
          shared ? el('div', {}, [el('span', { class: 'badge badge-warn', text: 'Digunakan ahli lain' })]) : null]),
        el('td', {}, [ui.badge(l.verification_status)]),
        el('td', {}, [actions])
      ]));
    });
    tbody.append(moreRow('ledger', rows.length, 7, renderLedger) || '');
  }

  async function setLedgerStatus(row, status) {
    try {
      await KOMIB.api.setLedgerStatus(row.ledger_id, status, userId());
      toast('Resit ' + ui.safeText(row.receipt_ref) + ' → ' + ui.statusMeta(status).label, 'ok');
      await reload(['ledger'], renderLedger, renderSummary, renderCharts);
    } catch (err) {
      toast('Gagal mengemas kini resit: ' + ui.errText(err), 'err');
    }
  }

  async function viewReceipt(path) {
    try {
      var res = await KOMIB.api.getReceiptUrl(path);
      if (typeof res === 'string' && res.indexOf('http') === 0) {
        window.open(res, '_blank', 'noopener');
      } else if (KOMIB.mode === 'demo') {
        toast('Muat turun resit hanya tersedia dalam mod Live (bucket komib-receipts).', 'info');
      } else {
        toast('Pautan resit tidak dijumpai.', 'err');
      }
    } catch (err) {
      toast('Gagal buka resit: ' + ui.errText(err), 'err');
    }
  }

  async function exportCsv() {
    if (!hasRole('TREASURER')) {
      toast('Eksport CSV terhad kepada Bendahari.', 'err');
      return;
    }
    var btn = $('#btn-export-csv');
    ui.setBusy(btn, true);
    // Sentiasa ambil data terkini; jangan sekali-kali eksport senarai lapuk atau tidak lengkap.
    var fresh = await load(['ledger', 'members']);
    ui.setBusy(btn, false);
    if (!fresh) { toast('CSV tidak dieksport kerana data tidak lengkap. Cuba lagi.', 'err'); return; }
    renderLedger(); renderSummary(); renderCharts();
    var rows = caches.ledger.slice().sort(function (a, b) { return ui.safeText(a.recorded_at).localeCompare(ui.safeText(b.recorded_at)); });
    var day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
    KOMIB.api.downloadCsv('komib-ledger-' + day + '.csv', KOMIB.api.buildLedgerCsv(rows, membersById()));
    toast('CSV lejar dieksport (' + rows.length + ' baris).', 'ok');
  }

  /* -------------------------------- AGM ---------------------------------- */

  function renderAgm() {
    var tbody = $('#agm-body');
    if (!tbody) return;
    tbody.textContent = '';
    if (!caches.agm.length) {
      tbody.append(emptyRow('agm', 5, 'Tiada laporan AGM.', renderAgm));
      return;
    }
    caches.agm.forEach(function (a) {
      var actions = el('div', { class: 'table-actions' });
      if (a.file_storage_path) {
        actions.append(el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'PDF',
          onclick: function () { ui.openFile(function () { return KOMIB.api.getAgmFileUrl(a.file_storage_path); }); } }));
      }
      if (a.approval_status === 'DRAFT') {
        actions.append(el('button', { class: 'btn btn-ghost btn-sm btn-tactile', type: 'button', text: 'Lulus Lembaga',
          onclick: function () { setAgmStatus(a, 'BOARD_APPROVED'); } }));
      }
      if (a.approval_status === 'BOARD_APPROVED' && hasRole('SECRETARY')) {
        actions.append(el('button', { class: 'btn btn-ok btn-sm btn-tactile', type: 'button', text: 'Terbitkan (AGM)',
          onclick: function () {
            if (window.confirm('Terbitkan "' + ui.safeText(a.title) + '" sebagai laporan yang diterima pakai mesyuarat agung? Laporan akan dikunci.')) setAgmStatus(a, 'AGM_ADOPTED');
          } }));
      }
      // Kandungan: edit meta & padam hanya untuk laporan yang belum diterima pakai AGM.
      if (a.approval_status !== 'AGM_ADOPTED') {
        actions.append(el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Edit',
          onclick: function () { fillAgmForm(a); } }));
        actions.append(el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Padam',
          onclick: function () {
            if (window.confirm('Padam laporan "' + ui.safeText(a.title) + '"?')) deleteAgmConfirm(a);
          } }));
      }
      if (!actions.childNodes.length) actions.append(el('span', { class: 'muted small', text: '—' }));
      tbody.append(el('tr', {}, [
        el('td', { class: 'mono', text: ui.safeNum(a.session_year) }),
        el('td', {}, [
          el('div', { text: a.title }),
          el('div', { class: 'small muted', text: ui.safeText(a.summary) })
        ]),
        el('td', {}, [ui.badge(a.approval_status)]),
        el('td', { text: a.published_at ? ui.fmtDate(a.published_at) : '—' }),
        el('td', {}, [actions])
      ]));
    });
  }

  async function setAgmStatus(report, status) {
    try {
      await KOMIB.api.setAgmStatus(report.report_id, status);
      toast(ui.safeText(report.title) + ' → ' + ui.statusMeta(status).label, 'ok');
      await reload(['agm'], renderAgm, renderSummary);
    } catch (err) {
      toast('Gagal kemas kini AGM: ' + ui.errText(err) +
        (status === 'AGM_ADOPTED' && !hasRole('SECRETARY') ? ' (hanya Setiausaha boleh menerbitkan laporan)' : ''), 'err');
    }
  }

  /* ------------------------------ Galeri --------------------------------- */

  function renderGalleryAdmin() {
    var host = $('#gallery-admin');
    if (!host) return;
    host.textContent = '';
    if (!caches.gallery.length) {
      host.append(el('div', { class: 'empty-state', text: 'Tiada item galeri. Tambah item pertama menggunakan borang di atas.' }));
      return;
    }
    caches.gallery.forEach(function (g) {
      var img = el('img', { class: 'gallery-img', src: ui.safeText(g.image_url), alt: ui.safeText(g.title) });
      img.addEventListener('error', function () { img.style.display = 'none'; });
      var manage = el('div', { class: 'table-actions', style: 'margin-top:10px' });
      manage.append(el('button', { class: 'btn btn-ghost btn-sm btn-tactile', type: 'button',
        text: g.is_published ? 'Sorok (Draf)' : 'Terbitkan',
        onclick: function () { toggleGalleryPublish(g); } }));
      manage.append(el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Edit',
        onclick: function () { fillGalleryForm(g); } }));
      manage.append(el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Padam',
        onclick: function () {
          if (window.confirm('Padam item galeri "' + ui.safeText(g.title) + '"?')) deleteGalleryConfirm(g);
        } }));
      host.append(el('article', { class: 'card card-elevate gallery-item' }, [
        img,
        el('div', { class: 'gallery-body' }, [
          el('div', { class: 'gallery-meta' }, [
            el('span', { class: 'badge ' + (g.is_published ? 'badge-ok' : 'badge-mute'), text: g.is_published ? 'Diterbitkan' : 'Draf' }),
            el('span', { class: 'badge badge-info', text: ui.CATEGORY_LABELS[g.category] || ui.safeText(g.category) }),
            el('span', { class: 'small muted', text: ui.fmtDate(g.event_date) })
          ]),
          el('h3', { text: g.title }),
          el('p', { class: 'small muted', text: ui.safeText(g.caption) }),
          manage
        ])
      ]));
    });
  }

  /* --------------------------- Pertanyaan -------------------------------- */

  function renderInquiries() {
    var tbody = $('#inquiries-body');
    if (!tbody) return;
    tbody.textContent = '';
    if (!caches.inquiries.length) {
      tbody.append(emptyRow('inquiries', 6, 'Tiada pertanyaan.', renderInquiries));
      return;
    }
    caches.inquiries.forEach(function (i) {
      var select = el('select', { class: 'input', 'aria-label': 'Status pertanyaan' });
      ['NEW', 'IN_REVIEW', 'PROPOSAL_SENT', 'CLOSED'].forEach(function (s) {
        var opt = el('option', { value: s, text: ui.statusMeta(s).label });
        if (s === i.status) opt.selected = true;
        select.append(opt);
      });
      select.addEventListener('change', async function () {
        try {
          await KOMIB.api.setInquiryStatus(i.inquiry_id, select.value);
          toast('Status pertanyaan dikemas kini.', 'ok');
        } catch (err) {
          toast('Gagal: ' + ui.errText(err), 'err');
          renderInquiries();
        }
      });
      tbody.append(el('tr', {}, [
        el('td', {}, [
          el('div', { text: i.organization_name }),
          el('div', { class: 'small muted', text: ui.safeText(i.contact_person) })
        ]),
        el('td', {}, [
          i.contact_email ? el('a', { href: 'mailto:' + encodeURIComponent(i.contact_email).replace('%40', '@'), text: i.contact_email }) : el('span', { class: 'muted small', text: 'Tiada emel (rekod lama)' }),
          i.contact_phone ? el('div', { class: 'small muted', text: i.contact_phone }) : null
        ]),
        el('td', { text: ui.safeText(i.service_interest) }),
        el('td', { class: 'small muted', text: ui.safeText(i.notes, '—') }),
        el('td', { text: ui.fmtDate(i.created_at) }),
        el('td', {}, [select])
      ]));
    });
  }

  /* ==========================================================================
     KANDUNGAN & TETAPAN
     - Tetapan Portal (coop_tenants) + Katalog Perkhidmatan (coop_services):
       SYSTEM_ADMIN sahaja (RLS: tenants_system_admin_manage / services_system_admin_write)
     - Galeri (coop_gallery_items) & Laporan AGM (coop_agm_reports): semua 7-ALK
     ========================================================================== */

  function fillFormMode(formId, prefix, editing, titleAdd, titleEdit) {
    var title = $('#' + prefix + '-form-title');
    var submit = $('#' + prefix + '-submit');
    var cancel = $('#' + prefix + '-cancel');
    var editId = $('#' + prefix + '-edit-id');
    if (title) title.textContent = editing ? titleEdit : titleAdd;
    if (submit) submit.textContent = editing ? 'Kemas Kini' : titleAdd;
    if (cancel) cancel.hidden = !editing;
    if (editId) editId.value = editing ? String(editing) : '';
    void formId;
  }

  function clearGalleryForm() {
    var f = $('#gallery-form');
    if (!f) return;
    f.reset();
    fillFormMode('gallery-form', 'gallery', null, 'Tambah Item', 'Kemas Kini Item Galeri');
  }

  function fillGalleryForm(g) {
    $('#gallery-edit-id') && ($('#gallery-edit-id').value = g.gallery_id);
    $('#gallery-title') && ($('#gallery-title').value = ui.safeText(g.title));
    $('#gallery-category') && ($('#gallery-category').value = ui.safeText(g.category, 'EVENTS'));
    $('#gallery-date') && ($('#gallery-date').value = ui.safeText(g.event_date, ''));
    $('#gallery-caption') && ($('#gallery-caption').value = ui.safeText(g.caption, ''));
    fillFormMode('gallery-form', 'gallery', g.gallery_id, 'Tambah Item', 'Kemas Kini Item Galeri');
    $('#gallery-form') && $('#gallery-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function bindGalleryOnce() {
    var f = $('#gallery-form');
    if (!f || f.dataset.bound === '1') return;
    f.dataset.bound = '1';
    $('#gallery-cancel').addEventListener('click', clearGalleryForm);
    f.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var editId = $('#gallery-edit-id').value;
      var item = {
        title: $('#gallery-title').value.trim(),
        category: $('#gallery-category').value,
        event_date: $('#gallery-date').value || null,
        caption: $('#gallery-caption').value.trim()
      };
      if (!item.title) { toast('Tajuk galeri diperlukan.', 'err'); return; }
      var fileInput = $('#gallery-file');
      var file = fileInput && fileInput.files && fileInput.files[0];
      var err = KOMIB.api.validatePublicAssetFile(file);
      if (err) { toast(err, 'err'); return; }
      var btn = f.querySelector('button[type="submit"]');
      ui.setBusy(btn, true);
      try {
        if (editId) {
          var oldItem = caches.gallery.filter(function (g) { return g.gallery_id === editId; })[0] || {};
          await KOMIB.api.updateGalleryItem(editId, item, file, oldItem.image_url);
          toast(file ? 'Item dan imej galeri dikemas kini.' : 'Item galeri dikemas kini.', 'ok');
        } else {
          await KOMIB.api.createGalleryItem(item, file);
          toast('Item galeri ditambah (Draf) — terbitkan bila sedia.', 'ok');
        }
        clearGalleryForm();
        await reload(['gallery'], renderGalleryAdmin);
      } catch (err2) {
        toast('Gagal simpan galeri: ' + ui.errText(err2), 'err');
      } finally {
        ui.setBusy(btn, false);
      }
    });
  }

  async function toggleGalleryPublish(g) {
    try {
      await KOMIB.api.updateGalleryItem(g.gallery_id, { is_published: !g.is_published });
      toast(ui.safeText(g.title) + (g.is_published ? ' → Draf' : ' → Diterbitkan'), 'ok');
      await reload(['gallery'], renderGalleryAdmin);
    } catch (err) {
      toast('Gagal: ' + ui.errText(err), 'err');
    }
  }

  async function deleteGalleryConfirm(g) {
    try {
      await KOMIB.api.deleteGalleryItem(g.gallery_id);
      toast('Item galeri dipadam.', 'ok');
      await reload(['gallery'], renderGalleryAdmin);
    } catch (err) {
      toast('Gagal padam: ' + ui.errText(err), 'err');
    }
  }

  function clearAgmForm() {
    var f = $('#agm-form');
    if (!f) return;
    f.reset();
    fillFormMode('agm-form', 'agm', null, 'Tambah Laporan', 'Kemas Kini Laporan AGM');
  }

  function fillAgmForm(a) {
    $('#agm-edit-id') && ($('#agm-edit-id').value = a.report_id);
    $('#agm-year') && ($('#agm-year').value = ui.safeNum(a.session_year));
    $('#agm-title') && ($('#agm-title').value = ui.safeText(a.title));
    $('#agm-summary') && ($('#agm-summary').value = ui.safeText(a.summary, ''));
    fillFormMode('agm-form', 'agm', a.report_id, 'Tambah Laporan', 'Kemas Kini Laporan AGM');
    $('#agm-form') && $('#agm-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function bindAgmFormOnce() {
    var f = $('#agm-form');
    if (!f || f.dataset.bound === '1') return;
    f.dataset.bound = '1';
    $('#agm-cancel').addEventListener('click', clearAgmForm);
    f.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var editId = $('#agm-edit-id').value;
      var rep = {
        session_year: Number($('#agm-year').value),
        title: $('#agm-title').value.trim(),
        summary: $('#agm-summary').value.trim()
      };
      if (!Number.isFinite(rep.session_year) || rep.session_year < 2000) { toast('Sesi/tahun tidak sah.', 'err'); return; }
      if (!rep.title) { toast('Tajuk laporan diperlukan.', 'err'); return; }
      var fileInput = $('#agm-file');
      var file = fileInput && fileInput.files && fileInput.files[0];
      var err = KOMIB.api.validateAgmFile(file);
      if (err) { toast(err, 'err'); return; }
      var btn = f.querySelector('button[type="submit"]');
      ui.setBusy(btn, true);
      try {
        if (editId) {
          var oldRep = caches.agm.filter(function (a) { return a.report_id === editId; })[0] || {};
          var changed = file || oldRep.title !== rep.title || Number(oldRep.session_year) !== rep.session_year || ui.safeText(oldRep.summary) !== rep.summary;
          await KOMIB.api.updateAgmMeta(editId, rep, file, oldRep.file_storage_path);
          toast((file ? 'Laporan dan fail PDF dikemas kini.' : 'Laporan AGM dikemas kini.') +
            (changed && oldRep.approval_status === 'BOARD_APPROVED' ? ' Laporan kembali ke draf dan perlu diluluskan semula.' : ''), 'ok');
        } else {
          await KOMIB.api.createAgmReport(rep, file);
          toast('Laporan AGM ditambah (Draf).', 'ok');
        }
        clearAgmForm();
        await reload(['agm'], renderAgm, renderSummary);
      } catch (err2) {
        toast('Gagal simpan AGM: ' + ui.errText(err2), 'err');
      } finally {
        ui.setBusy(btn, false);
      }
    });
  }

  async function deleteAgmConfirm(a) {
    try {
      await KOMIB.api.deleteAgmReport(a.report_id);
      toast('Laporan AGM dipadam.', 'ok');
      await reload(['agm'], renderAgm, renderSummary);
    } catch (err) {
      toast('Gagal padam: ' + ui.errText(err), 'err');
    }
  }

  /* ---------- Tetapan Portal (SYSTEM_ADMIN) ---------- */

  function renderSettingsAdmin() {
    var sysOnly = $('#sysadmin-only');
    var sysNote = $('#sysadmin-note');
    if (sysOnly) sysOnly.hidden = !isSysAdmin();
    if (sysNote) sysNote.hidden = isSysAdmin();
    if (!isSysAdmin()) return;
    var t = current.tenant || {};
    $('#set-name') && ($('#set-name').value = ui.safeText(t.coop_name));
    $('#set-skm') && ($('#set-skm').value = ui.safeText(t.skm_reg_no, ''));
    $('#set-tagline') && ($('#set-tagline').value = ui.safeText(t.tagline, ''));
    // Kotak hanya aktif selepas migrasi 011 (lajur wujud pada tenant).
    var gate = $('#set-collections');
    if (gate) { gate.checked = KOMIB.api.collectionsOpen(t); gate.disabled = t.collections_open === undefined; }
    if ($('#set-primary') && /^#[0-9a-fA-F]{6}$/.test(ui.safeText(t.primary_hex))) $('#set-primary').value = t.primary_hex;
    if ($('#set-accent') && /^#[0-9a-fA-F]{6}$/.test(ui.safeText(t.accent_hex))) $('#set-accent').value = t.accent_hex;
  }

  function bindSettingsOnce() {
    var f = $('#settings-form');
    if (!f || f.dataset.bound === '1') return;
    f.dataset.bound = '1';
    f.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var patch = {
        coop_name: $('#set-name').value.trim(),
        skm_reg_no: $('#set-skm').value.trim(),
        tagline: $('#set-tagline').value.trim(),
        primary_hex: $('#set-primary').value,
        accent_hex: $('#set-accent').value
      };
      if (!patch.coop_name) { toast('Nama koperasi diperlukan.', 'err'); return; }
      var gate = $('#set-collections');
      var wasOpen = KOMIB.api.collectionsOpen(current.tenant);
      if (gate && !gate.disabled && gate.checked !== wasOpen) {
        if (gate.checked && !window.confirm('Buka kutipan? Ahli aktif akan boleh menghantar resit bayaran. Teruskan hanya jika SKM telah memberi kebenaran bertulis.')) {
          gate.checked = false;
          return;
        }
        patch.collections_open = gate.checked;
      }
      var btn = f.querySelector('button[type="submit"]');
      ui.setBusy(btn, true);
      try {
        await KOMIB.api.updateTenantSettings(patch);
        // Pakai warna tenant baru hanya jika pengguna belum pilih tema manual.
        try {
          if (KOMIB.whiteLabel && !window.localStorage.getItem(KOMIB.whiteLabel.STORAGE_KEY)) {
            KOMIB.whiteLabel.applyTenantCustom(patch.primary_hex, patch.accent_hex);
          }
        } catch (e) { /* aba */ }
        toast('Tetapan portal disimpan — dipaparkan serta-merta.', 'ok');
        await KOMIB.guard.refreshAndRoute(); // segar semula jenama/hero/footer + konsol
      } catch (err) {
        toast('Gagal simpan tetapan: ' + ui.errText(err), 'err');
      } finally {
        ui.setBusy(btn, false);
      }
    });
  }

  /* ---------- Katalog Perkhidmatan (SYSTEM_ADMIN) ---------- */

  function renderServicesAdmin() {
    var tbody = $('#services-body');
    if (!tbody || !isSysAdmin()) return;
    tbody.textContent = '';
    if (!caches.services.length) {
      tbody.append(el('tr', {}, [el('td', { colspan: '5', class: 'muted', text: 'Tiada perkhidmatan — tambah menggunakan borang di atas.' })]));
      return;
    }
    caches.services.forEach(function (s) {
      var actions = el('div', { class: 'table-actions' });
      actions.append(el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Edit',
        onclick: function () { fillSvcForm(s); } }));
      actions.append(el('button', { class: 'btn btn-ghost btn-sm btn-tactile', type: 'button',
        text: s.is_active ? 'Nyahaktif' : 'Aktifkan',
        onclick: function () { saveServiceToggle(s); } }));
      actions.append(el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Padam',
        onclick: function () {
          if (window.confirm('Padam perkhidmatan "' + ui.safeText(s.title) + '"?')) deleteServiceConfirm(s);
        } }));
      tbody.append(el('tr', {}, [
        el('td', { class: 'icon-badge', text: ui.safeText(s.icon, '✨'), style: 'width:44px' }),
        el('td', {}, [
          el('div', { text: s.title }),
          el('div', { class: 'small muted', text: ui.safeText(s.description) })
        ]),
        el('td', { class: 'mono', text: ui.safeNum(s.sort_order) }),
        el('td', {}, [el('span', { class: 'badge ' + (s.is_active ? 'badge-ok' : 'badge-mute'), text: s.is_active ? 'Dipaparkan' : 'Disembunyikan' })]),
        el('td', {}, [actions])
      ]));
    });
  }

  function clearSvcForm() {
    var f = $('#svc-form');
    if (!f) return;
    f.reset();
    $('#svc-sort').value = '0';
    $('#svc-active').checked = true;
    fillFormMode('svc-form', 'svc', null, 'Tambah', 'Kemas Kini Perkhidmatan');
  }

  function fillSvcForm(s) {
    $('#svc-edit-id') && ($('#svc-edit-id').value = s.service_id);
    $('#svc-title') && ($('#svc-title').value = ui.safeText(s.title));
    $('#svc-icon') && ($('#svc-icon').value = ui.safeText(s.icon, ''));
    $('#svc-desc') && ($('#svc-desc').value = ui.safeText(s.description, ''));
    $('#svc-sort') && ($('#svc-sort').value = ui.safeNum(s.sort_order));
    $('#svc-active') && ($('#svc-active').checked = Boolean(s.is_active));
    fillFormMode('svc-form', 'svc', s.service_id, 'Tambah', 'Kemas Kini Perkhidmatan');
    $('#svc-form') && $('#svc-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function bindServicesOnce() {
    var f = $('#svc-form');
    if (!f || f.dataset.bound === '1') return;
    f.dataset.bound = '1';
    $('#svc-cancel').addEventListener('click', clearSvcForm);
    f.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var svc = {
        service_id: $('#svc-edit-id').value || null,
        title: $('#svc-title').value.trim(),
        icon: $('#svc-icon').value.trim(),
        description: $('#svc-desc').value.trim(),
        sort_order: Number($('#svc-sort').value) || 0,
        is_active: $('#svc-active').checked
      };
      if (!svc.title) { toast('Tajuk perkhidmatan diperlukan.', 'err'); return; }
      var btn = f.querySelector('button[type="submit"]');
      ui.setBusy(btn, true);
      try {
        await KOMIB.api.saveService(svc);
        toast(svc.service_id ? 'Perkhidmatan dikemas kini.' : 'Perkhidmatan ditambah.', 'ok');
        clearSvcForm();
        await reload(['services'], renderServicesAdmin);
      } catch (err) {
        toast('Gagal simpan: ' + ui.errText(err), 'err');
      } finally {
        ui.setBusy(btn, false);
      }
    });
  }

  async function saveServiceToggle(s) {
    try {
      await KOMIB.api.saveService({
        service_id: s.service_id, title: s.title, icon: s.icon,
        description: s.description, sort_order: s.sort_order, is_active: !s.is_active
      });
      toast(ui.safeText(s.title) + (s.is_active ? ' → Tidak aktif' : ' → Aktif'), 'ok');
      await reload(['services'], renderServicesAdmin);
    } catch (err) {
      toast('Gagal: ' + ui.errText(err), 'err');
    }
  }

  async function deleteServiceConfirm(s) {
    try {
      await KOMIB.api.deleteService(s.service_id);
      toast('Perkhidmatan dipadam.', 'ok');
      await reload(['services'], renderServicesAdmin);
    } catch (err) {
      toast('Gagal padam: ' + ui.errText(err), 'err');
    }
  }

  /* ------------------------------ Audit ---------------------------------- */

  var AUDIT_VERBS = { created: 'ditambah', updated: 'dikemas kini', deleted: 'dipadam', verified: 'disahkan', rejected: 'ditolak' };
  var AUDIT_NOUNS = { member: 'Ahli', board_role: 'Jawatan Lembaga', ledger: 'Transaksi', agm: 'Laporan AGM', gallery: 'Galeri', service: 'Perkhidmatan', inquiry: 'Pertanyaan', tenant: 'Tetapan portal' };
  var AUDIT_FIELDS = { full_name: 'nama', membership_no: 'no. ahli', member_status: 'status', department_or_unit: 'unit', approved_by: 'pelulus', joined_date: 'tarikh masuk',
    verification_status: 'status', verified_by: 'pengesah', amount_myr: 'jumlah', approval_status: 'status', title: 'tajuk', summary: 'ringkasan', is_published: 'paparan', is_active: 'paparan',
    status: 'status', board_role: 'jawatan', user_id: 'akaun', coop_name: 'nama koperasi', tagline: 'tagline', skm_reg_no: 'no. SKM', collections_open: 'kutipan', caption: 'kapsyen', description: 'penerangan' };

  function auditAction(a) {
    if (a.action === 'collections_opened') return 'Kutipan dibuka';
    if (a.action === 'collections_closed') return 'Kutipan ditutup';
    var i = a.action.lastIndexOf('_');
    var noun = AUDIT_NOUNS[a.action.slice(0, i)], verb = AUDIT_VERBS[a.action.slice(i + 1)];
    return noun && verb ? noun + ' ' + verb : a.action;
  }
  function auditSubject(a) {
    var p = a.new_payload || a.old_payload || {};
    return ui.safeText(p.full_name || p.title || p.organization_name || p.display_name || p.receipt_ref || p.coop_name, '—');
  }
  function auditChanges(a) {
    if (!a.old_payload || !a.new_payload) return '';
    return Object.keys(a.new_payload).filter(function (k) {
      return k !== 'updated_at' && JSON.stringify(a.old_payload[k]) !== JSON.stringify(a.new_payload[k]);
    }).map(function (k) {
      var label = AUDIT_FIELDS[k] || k, before = a.old_payload[k], after = a.new_payload[k];
      if (k === 'approved_by' || k === 'verified_by' || k === 'user_id') return label;
      function show(v) { return v === null || v === undefined || v === '' ? 'kosong' : typeof v === 'boolean' ? (v ? 'ya' : 'tidak') : /_status$|^status$/.test(k) ? ui.statusMeta(v).label : ui.safeText(v).slice(0, 60); }
      return label + ': ' + show(before) + ' kepada ' + show(after);
    }).join('; ');
  }

  async function renderAudit() {
    var tbody = $('#audit-body');
    if (!tbody || !KOMIB.api.canReadAudit(role())) return;
    var names = {};
    caches.members.forEach(function (m) { if (m.auth_user_id) names[m.auth_user_id] = m.full_name; });
    caches.roles.forEach(function (r) { names[r.user_id] = r.display_name; });
    try {
      var rows = await KOMIB.api.listAudit();
      tbody.textContent = '';
      if (!rows.length) { tbody.append(el('tr', {}, [el('td', { colspan: '5', class: 'muted', text: 'Belum ada rekod audit.' })])); return; }
      rows.forEach(function (a) {
        tbody.append(el('tr', {}, [
          el('td', { text: ui.fmtDateTime(a.created_at) }),
          el('td', { text: a.actor_auth_user_id ? (names[a.actor_auth_user_id] || 'Akaun tidak dikenali') : 'SQL Editor / sistem' }),
          el('td', { text: auditAction(a) }),
          el('td', { text: auditSubject(a) }),
          el('td', { class: 'small muted', text: auditChanges(a) || '—' })
        ]));
      });
    } catch (err) {
      tbody.textContent = '';
      tbody.append(el('tr', {}, [el('td', { colspan: '5' }, [el('p', { class: 'load-error', role: 'alert', text: 'Jejak audit tidak dapat dimuatkan: ' + ui.errText(err) })])]));
    }
  }

  /* ------------------------------ Render --------------------------------- */

  /* Selepas sesuatu tindakan: muat semula jadual berkaitan sahaja, kemudian lukis semula. */
  async function reload(keys) {
    await load(keys);
    Array.prototype.slice.call(arguments, 1).forEach(function (fn) { fn(); });
  }

  async function render(state) {
    current = state;
    bindTabsOnce();
    var forbidden = $('#admin-forbidden');
    var consoleEl = $('#admin-console');
    if (!state || !state.boardRole) {
      if (forbidden) forbidden.hidden = false;
      if (consoleEl) consoleEl.hidden = true;
      return;
    }
    if (forbidden) forbidden.hidden = true;
    if (consoleEl) consoleEl.hidden = false;
    renderIdentity();
    var auditTab = $('#tabbtn-audit');
    if (auditTab) auditTab.hidden = !KOMIB.api.canReadAudit(state.boardRole);
    await load();
    renderSummary();
    renderMembers();
    renderLedger();
    renderAgm();
    renderGalleryAdmin();
    renderInquiries();
    renderSettingsAdmin();
    renderServicesAdmin();
    renderCharts();
    bindGalleryOnce();
    bindAgmFormOnce();
    bindSettingsOnce();
    bindServicesOnce();
  }

  KOMIB.coreReady.then(function () {
    var filter = $('#ledger-filter');
    if (filter) filter.addEventListener('change', renderLedger);
    var btnExport = $('#btn-export-csv');
    if (btnExport) btnExport.addEventListener('click', exportCsv);
  });

  KOMIB.admin = { render: render, reload: reload };
})();
