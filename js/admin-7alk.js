/* ==========================================================================
   KOMIB — admin-7alk.js  (Konsol Admin 7-ALK)
   RBAC dipandu polisi RLS:
   - SECRETARY  : sahkan ahli (PENDING_REVIEW -> ACTIVE / REJECTED), terbitkan AGM (AGM_ADOPTED)
   - TREASURER  : lulus/tolak resit (PENDING_TREASURER -> VERIFIED / REJECTED), eksport CSV
   - Semua 7-ALK: baca data tenant, lulus Draf AGM ke BOARD_APPROVED, urus pertanyaan
   Butang UI disembunyikan mengikut peranan; RLS kekal sebagai penguatkuasa sebenar.
   ========================================================================== */
(function () {
  'use strict';
  var KOMIB = window.KOMIB;
  var ui = KOMIB.ui;
  var el = ui.el, toast = ui.toast;

  var caches = { members: [], ledger: [], agm: [], gallery: [], inquiries: [], roles: [] };
  var current = null; // guard.state semasa render terakhir

  function $(sel) { return document.querySelector(sel); }

  function role() { return current ? current.boardRole : null; }
  function userId() { return current && current.session ? current.session.user.id : null; }
  function hasRole(name) {
    var r = role();
    return Boolean(r) && r.board_role === name;
  }
  function roleLabel() {
    var r = role();
    if (!r) return '';
    return ui.ROLE_LABELS[r.board_role] || r.board_role;
  }

  /* ------------------------------ Data ---------------------------------- */

  async function loadAll() {
    var api = KOMIB.api;
    var results = await Promise.all([
      api.listMembers(), api.listLedger(), api.listAgmBoard(),
      api.listGalleryAll(), api.listInquiries(), api.listBoardRoles()
    ]);
    caches.members = results[0];
    caches.ledger = results[1];
    caches.agm = results[2];
    caches.gallery = results[3];
    caches.inquiries = results[4];
    caches.roles = results[5];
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
    var portfolio = r && r.portfolio_title && r.portfolio_title !== roleLabel() ? ' · ' + r.portfolio_title : '';
    host.append(
      el('div', { class: 'nav-user' }, [
        el('span', { class: 'stat-num', text: ui.safeText(r ? r.display_name : '') }),
        el('span', { class: 'badge badge-info', text: roleLabel() + portfolio })
      ]),
      el('p', { class: 'small muted', text: 'Konsol 7-ALK · ' + ui.safeText((current.tenant && current.tenant.coop_name) || '') + ' — tindakan anda direkodkan (approved_by / verified_by).' })
    );
  }

  function bindTabsOnce() {
    var tabs = $('#admin-tabs');
    if (!tabs || tabs.dataset.bound === '1') return;
    tabs.dataset.bound = '1';
    tabs.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-tab]');
      if (!btn) return;
      var name = btn.getAttribute('data-tab');
      tabs.querySelectorAll('[data-tab]').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      document.querySelectorAll('#view-admin .tab-panel').forEach(function (p) {
        p.hidden = p.id !== 'tab-' + name;
      });
    });
  }

  /* ----------------------------- Ringkasan ------------------------------- */

  function count(list, fn) { return list.filter(fn).length; }

  function renderSummary() {
    var host = $('#admin-summary');
    if (!host) return;
    host.textContent = '';
    var stats = [
      { num: count(caches.members, function (m) { return m.member_status === 'ACTIVE'; }), label: 'Ahli Aktif' },
      { num: count(caches.members, function (m) { return m.member_status === 'PENDING_REVIEW'; }), label: 'Menunggu Semakan (SU)' },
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
        { ok: hasRole('SECRETARY'), text: 'Sahkan ahli baharu (PENDING_REVIEW → ACTIVE) — Setiausaha sahaja' },
        { ok: hasRole('TREASURER'), text: 'Lulus / tolak resit (PENDING_TREASURER → VERIFIED / REJECTED) — Bendahari sahaja' },
        { ok: hasRole('SECRETARY'), text: 'Terbitkan laporan AGM (AGM_ADOPTED) — Setiausaha sahaja' },
        { ok: hasRole('TREASURER'), text: 'Eksport CSV lejar kewangan — Bendahari sahaja' },
        { ok: Boolean(role()), text: 'Baca & urus data tenant (galeri, AGM draf, pertanyaan) — semua 7-ALK' }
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
      tbody.append(el('tr', {}, [el('td', { colspan: '6', class: 'muted', text: 'Tiada ahli berdaftar.' })]));
      return;
    }
    caches.members.forEach(function (m) {
      var actions = el('div', { class: 'table-actions' });
      if (m.member_status === 'PENDING_REVIEW' && hasRole('SECRETARY')) {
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
  }

  async function setMemberStatus(member, status) {
    try {
      await KOMIB.api.updateMemberStatus(member.member_id, status, userId());
      toast(ui.safeText(member.full_name) + ' → ' + ui.statusMeta(status).label, 'ok');
      await reloadTab(renderMembers, renderSummary);
    } catch (err) {
      toast('Gagal mengemas kini ahli: ' + ui.safeText(err.message || err) +
        (hasRole('SECRETARY') ? '' : ' (RLS: hanya Setiausaha boleh sahkan ahli)'), 'err');
    }
  }

  /* ------------------------------- Lejar --------------------------------- */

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
      tbody.append(el('tr', {}, [el('td', { colspan: '7', class: 'muted', text: 'Tiada rekod lejar untuk penapis ini.' })]));
      return;
    }
    rows.forEach(function (l) {
      var m = map[l.member_id] || {};
      var actions = el('div', { class: 'table-actions' });
      if (l.receipt_storage_path) {
        actions.append(el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Resit',
          onclick: function () { viewReceipt(l.receipt_storage_path); } }));
      }
      if (l.verification_status === 'PENDING_TREASURER' && hasRole('TREASURER')) {
        actions.append(
          el('button', { class: 'btn btn-ok btn-sm btn-tactile', type: 'button', text: 'Lulus',
            onclick: function () { setLedgerStatus(l, 'VERIFIED'); } }),
          el('button', { class: 'btn btn-danger btn-sm btn-tactile', type: 'button', text: 'Tolak',
            onclick: function () {
              if (window.confirm('Tolak resit ' + ui.safeText(l.receipt_ref) + '?')) setLedgerStatus(l, 'REJECTED');
            } })
        );
      } else if (l.verification_status === 'PENDING_TREASURER') {
        actions.append(el('span', { class: 'muted small', text: 'Bendahari sahaja' }));
      }
      tbody.append(el('tr', {}, [
        el('td', { class: 'mono', text: ui.safeText(m.membership_no, '—') }),
        el('td', { text: ui.safeText(m.full_name, '—') }),
        el('td', { text: ui.ENTRY_LABELS[l.entry_type] || l.entry_type }),
        el('td', { class: 'mono text-right', text: ui.fmtMYR(l.amount_myr) }),
        el('td', { class: 'mono', text: ui.safeText(l.receipt_ref, '—') }),
        el('td', {}, [ui.badge(l.verification_status)]),
        el('td', {}, [actions])
      ]));
    });
  }

  async function setLedgerStatus(row, status) {
    try {
      await KOMIB.api.setLedgerStatus(row.ledger_id, status, userId());
      toast('Resit ' + ui.safeText(row.receipt_ref) + ' → ' + ui.statusMeta(status).label, 'ok');
      await reloadTab(renderLedger, renderSummary);
    } catch (err) {
      toast('Gagal mengemas kini resit: ' + ui.safeText(err.message || err) +
        (hasRole('TREASURER') ? '' : ' (RLS: hanya Bendahari boleh lulus/tolak resit)'), 'err');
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
      toast('Gagal buka resit: ' + ui.safeText(err.message || err), 'err');
    }
  }

  function exportCsv() {
    if (!hasRole('TREASURER')) {
      toast('Eksport CSV terhad kepada Bendahari.', 'err');
      return;
    }
    var api = KOMIB.api;
    var rows = caches.ledger.slice().sort(function (a, b) { return ui.safeText(a.recorded_at).localeCompare(ui.safeText(b.recorded_at)); });
    var csv = api.buildLedgerCsv(rows, membersById());
    api.downloadCsv('komib-ledger-' + new Date().toISOString().slice(0, 10) + '.csv', csv);
    toast('CSV lejar dieksport (' + rows.length + ' baris).', 'ok');
  }

  /* -------------------------------- AGM ---------------------------------- */

  function renderAgm() {
    var tbody = $('#agm-body');
    if (!tbody) return;
    tbody.textContent = '';
    if (!caches.agm.length) {
      tbody.append(el('tr', {}, [el('td', { colspan: '5', class: 'muted', text: 'Tiada laporan AGM.' })]));
      return;
    }
    caches.agm.forEach(function (a) {
      var actions = el('div', { class: 'table-actions' });
      if (a.approval_status === 'DRAFT') {
        actions.append(el('button', { class: 'btn btn-ghost btn-sm btn-tactile', type: 'button', text: 'Lulus Lembaga',
          onclick: function () { setAgmStatus(a, 'BOARD_APPROVED'); } }));
      }
      if (a.approval_status !== 'AGM_ADOPTED' && hasRole('SECRETARY')) {
        actions.append(el('button', { class: 'btn btn-ok btn-sm btn-tactile', type: 'button', text: 'Terbitkan (AGM)',
          onclick: function () {
            if (window.confirm('Terbitkan "' + ui.safeText(a.title) + '" sebagai AGM_ADOPTED?')) setAgmStatus(a, 'AGM_ADOPTED');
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
      await reloadTab(renderAgm, renderSummary);
    } catch (err) {
      toast('Gagal kemas kini AGM: ' + ui.safeText(err.message || err) +
        (status === 'AGM_ADOPTED' && !hasRole('SECRETARY') ? ' (RLS: hanya Setiausaha boleh terbitkan AGM)' : ''), 'err');
    }
  }

  /* ------------------------------ Galeri --------------------------------- */

  function renderGalleryAdmin() {
    var host = $('#gallery-admin');
    if (!host) return;
    host.textContent = '';
    if (!caches.gallery.length) {
      host.append(el('div', { class: 'empty-state', text: 'Tiada item galeri. Muat naik imej ke bucket komib-public-assets di Supabase Studio.' }));
      return;
    }
    caches.gallery.forEach(function (g) {
      var img = el('img', { class: 'gallery-img', src: ui.safeText(g.image_url), alt: ui.safeText(g.title) });
      img.addEventListener('error', function () { img.style.display = 'none'; });
      host.append(el('article', { class: 'card card-elevate gallery-item' }, [
        img,
        el('div', { class: 'gallery-body' }, [
          el('div', { class: 'gallery-meta' }, [
            ui.badge(g.is_published ? 'VERIFIED' : 'DRAFT'),
            el('span', { class: 'badge badge-info', text: ui.safeText(g.category) }),
            el('span', { class: 'small muted', text: ui.fmtDate(g.event_date) })
          ]),
          el('h3', { text: g.title }),
          el('p', { class: 'small muted', text: ui.safeText(g.caption) })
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
      tbody.append(el('tr', {}, [el('td', { colspan: '5', class: 'muted', text: 'Tiada pertanyaan perkhidmatan.' })]));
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
          toast('Gagal: ' + ui.safeText(err.message || err), 'err');
          renderInquiries();
        }
      });
      tbody.append(el('tr', {}, [
        el('td', {}, [
          el('div', { text: i.organization_name }),
          el('div', { class: 'small muted', text: ui.safeText(i.contact_person) })
        ]),
        el('td', { text: ui.safeText(i.service_interest) }),
        el('td', { class: 'small muted', text: ui.safeText(i.notes, '—') }),
        el('td', { text: ui.fmtDate(i.created_at) }),
        el('td', {}, [select])
      ]));
    });
  }

  /* ------------------------------ Render --------------------------------- */

  async function reloadTab() {
    var fns = Array.prototype.slice.call(arguments);
    try {
      await loadAll();
      fns.forEach(function (fn) { fn(); });
    } catch (err) {
      toast('Gagal memuatkan data: ' + ui.safeText(err.message || err), 'err');
    }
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
    try {
      await loadAll();
    } catch (err) {
      toast('Gagal memuatkan data konsol: ' + ui.safeText(err.message || err), 'err');
    }
    renderSummary();
    renderMembers();
    renderLedger();
    renderAgm();
    renderGalleryAdmin();
    renderInquiries();
  }

  KOMIB.coreReady.then(function () {
    var filter = $('#ledger-filter');
    if (filter) filter.addEventListener('change', renderLedger);
    var btnExport = $('#btn-export-csv');
    if (btnExport) btnExport.addEventListener('click', exportCsv);
  });

  KOMIB.admin = { render: render, reload: reloadTab };
})();
