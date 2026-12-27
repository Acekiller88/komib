/* ==========================================================================
   KOMIB — auth-guard.js
   Routing 3-tingkat: Awam (tanpa log masuk) · Ahli (portal peribadi) ·
   Konsol 7-ALK (peranan board). Juga mengikat borang awam/ahli:
   pendaftaran ahli, pertanyaan perkhidmatan, log masuk, muat naik resit.
   ========================================================================== */
(function () {
  'use strict';
  var KOMIB = window.KOMIB;
  var ui = KOMIB.ui;
  var el = ui.el, toast = ui.toast;

  var state = { session: null, profile: null, boardRole: null, tenant: null, busy: false };
  KOMIB.guard = { state: state, refresh: refreshAndRoute };

  function $(sel) { return document.querySelector(sel); }

  /* ------------------------------ Routing ------------------------------- */

  function setView(name) {
    ['public', 'member', 'admin'].forEach(function (v) {
      var node = document.getElementById('view-' + v);
      if (node) node.hidden = v !== name;
    });
    document.body.dataset.activeView = name;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function displayName() {
    if (state.boardRole && state.boardRole.display_name) return state.boardRole.display_name;
    if (state.profile && state.profile.full_name) return state.profile.full_name;
    if (state.session && state.session.user) return ui.safeText(state.session.user.email, 'Pengguna');
    return '';
  }

  function renderNavAuth() {
    var host = $('#nav-auth');
    if (!host) return;
    host.textContent = '';
    if (state.session) {
      var roleLabel = state.boardRole
        ? (ui.ROLE_LABELS[state.boardRole.board_role] || state.boardRole.board_role)
        : 'Ahli Koperasi';
      host.append(
        el('span', { class: 'nav-user' }, [
          el('span', { class: 'name', text: displayName() }),
          el('span', { class: 'badge badge-info', text: roleLabel })
        ]),
        el('button', { class: 'btn btn-ghost btn-sm btn-tactile', type: 'button', text: 'Log Keluar', onclick: doSignOut })
      );
    } else {
      host.append(
        el('a', { class: 'btn btn-ghost btn-sm btn-tactile', href: '#login', text: 'Log Masuk' }),
        el('a', { class: 'btn btn-primary btn-sm btn-tactile', href: '#register', text: 'Daftar Ahli' })
      );
    }
  }

  async function doSignOut() {
    try {
      await KOMIB.api.signOut();
      toast('Anda telah log keluar.', 'info');
    } catch (err) {
      toast('Log keluar gagal: ' + ui.safeText(err.message || err), 'err');
    }
    await refreshAndRoute();
  }

  /* --------------------------- Portal Ahli ------------------------------ */

  function renderMemberView() {
    var p = state.profile;
    var pending = $('#member-pending-banner');
    if (pending) pending.hidden = !(p && p.member_status === 'PENDING_REVIEW');

    var host = $('#member-profile');
    if (host && p) {
      host.textContent = '';
      host.append(
        el('h3', { text: 'Profil Ahli' }),
        el('div', { class: 'kv' }, [
          kvRow('Nama', p.full_name),
          kvRow('No. Keahlian', el('span', { class: 'mono', text: ui.safeText(p.membership_no) })),
          kvRow('Unit / Jabatan', ui.safeText(p.department_or_unit, '—')),
          kvRow('Status', ui.badge(p.member_status)),
          kvRow('Tarikh Masuk', ui.fmtDate(p.joined_date))
        ])
      );
    }
    renderMemberLedger();
  }

  function kvRow(k, vNode) {
    return el('div', { class: 'kv-row' }, [
      el('span', { class: 'k', text: k }),
      el('span', { class: 'v' }, [typeof vNode === 'object' && vNode && vNode.nodeType ? vNode : ui.safeText(vNode, '—')])
    ]);
  }

  async function renderMemberLedger() {
    var tbody = $('#member-ledger-body');
    if (!tbody) return;
    tbody.textContent = '';
    var rows = [];
    try { rows = await KOMIB.api.getMyLedger(state.profile); } catch (err) {
      toast('Gagal memuatkan lejar: ' + ui.safeText(err.message || err), 'err');
    }
    if (!rows.length) {
      tbody.append(el('tr', {}, [el('td', { colspan: '6', class: 'muted', text: 'Tiada rekod lejar. Muat naik resit pertama anda di borang di sebelah.' })]));
      return;
    }
    rows.forEach(function (r) {
      var receiptBtn = null;
      if (r.receipt_storage_path) {
        receiptBtn = el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Resit', onclick: function () { openReceipt(r.receipt_storage_path); } });
      }
      var actions = el('div', { class: 'table-actions' }, [receiptBtn]);
      if (r.verification_status === 'PENDING_TREASURER') {
        actions.append(el('button', {
          class: 'btn btn-danger btn-sm', type: 'button', text: 'Tarik',
          onclick: async function () {
            if (!window.confirm('Tarik balik resit ' + ui.safeText(r.receipt_ref) + '?')) return;
            try {
              await KOMIB.api.deleteMyLedgerRow(state.profile, r.ledger_id);
              toast('Resit ditarik balik.', 'ok');
              renderMemberLedger();
            } catch (err) { toast('Gagal menarik resit: ' + ui.safeText(err.message || err), 'err'); }
          }
        }));
      }
      tbody.append(el('tr', {}, [
        el('td', { text: ui.ENTRY_LABELS[r.entry_type] || r.entry_type }),
        el('td', { class: 'mono', text: ui.fmtMYR(r.amount_myr) }),
        el('td', { class: 'mono', text: ui.safeText(r.receipt_ref, '—') }),
        el('td', {}, [ui.badge(r.verification_status)]),
        el('td', { text: ui.fmtDate(r.recorded_at) }),
        el('td', {}, [actions])
      ]));
    });
  }

  async function openReceipt(path) {
    try {
      var res = await KOMIB.api.getReceiptUrl(path);
      if (typeof res === 'string' && res.indexOf('http') === 0) {
        window.open(res, '_blank', 'noopener');
      } else if (KOMIB.mode === 'demo') {
        toast('Muat turun resit hanya tersedia dalam mod Live (bucket komib-receipts).', 'info');
      } else if (res) {
        toast('Resit: ' + ui.safeText(res), 'info');
      } else {
        toast('Pautan resit tidak dijumpai.', 'err');
      }
    } catch (err) {
      toast('Gagal buka resit: ' + ui.safeText(err.message || err), 'err');
    }
  }

  /* ------------------------------ Refresh ------------------------------- */

  async function refresh() {
    var api = KOMIB.api;
    state.session = null; state.profile = null; state.boardRole = null;
    try { state.session = await api.getSession(); } catch (err) { console.warn('[KOMIB] sesi:', err); }
    try { state.tenant = await api.getTenant(); } catch (err) { console.warn('[KOMIB] tenant:', err); }
    if (state.session) {
      try { state.profile = await api.getMyProfile(state.session); } catch (err) { console.warn('[KOMIB] profil:', err); }
      // Auto-provizyen profil (log masuk pertama selepas sahkan emel)
      if (!state.profile && typeof api.ensureProfile === 'function') {
        try { state.profile = await api.ensureProfile(); } catch (err) { /* diam */ }
      }
      try { state.boardRole = await api.getMyBoardRole(state.session); } catch (err) { console.warn('[KOMIB] board:', err); }
    }
  }

  function route() {
    if (state.boardRole) {
      setView('admin');
      if (KOMIB.admin && KOMIB.admin.render) KOMIB.admin.render(state);
    } else if (state.profile) {
      setView('member');
      renderMemberView();
    } else {
      setView('public');
    }
    renderNavAuth();
    renderModeBanner();
    renderBrandFromTenant();
  }

  async function refreshAndRoute() {
    await refresh();
    route();
  }
  KOMIB.guard.refreshAndRoute = refreshAndRoute;

  function renderModeBanner() {
    var banner = $('#mode-banner');
    if (!banner) return;
    if (KOMIB.mode === 'demo') {
      banner.hidden = false;
      banner.className = 'banner banner-demo';
      banner.textContent = 'Mod Demo — data contoh disimpan dalam pelayar ini sahaja. Isi NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY (lihat .env.example) untuk menyambung ke Supabase.';
    } else {
      banner.hidden = false;
      banner.className = 'banner banner-live';
      banner.textContent = 'Disambung ke Supabase — keselamatan data dikuatkuasakan oleh RLS.';
    }
  }

  function renderBrandFromTenant() {
    var t = state.tenant;
    if (!t) return;
    var nameEl = $('#brand-name');
    var taglineEl = $('#brand-tagline');
    var heroTag = $('#hero-tagline');
    var skm = 'Reg. SKM: ' + (t.skm_reg_no || '[Belum Disahkan]');
    var skmEl = $('#brand-skm');
    var footerEl = $('#footer-reg');
    if (nameEl && t.coop_name) nameEl.textContent = t.coop_name;
    if (taglineEl && t.tenant_code) taglineEl.textContent = t.tenant_code;
    if (heroTag && t.tagline) heroTag.textContent = t.tagline;
    if (skmEl) skmEl.textContent = skm;
    if (footerEl) footerEl.textContent = skm + ' · Entiti berasingan daripada MIMOS Academy Sdn. Bhd.';
  }

  /* Paparan awam: katalog perkhidmatan dinamik (coop_services.is_active) */
  function renderServices() {
    var grid = $('#services-grid');
    if (!grid) return;
    KOMIB.api.listServices().then(function (rows) {
      grid.textContent = '';
      var active = rows.filter(function (s) { return s.is_active !== false; })
        .sort(function (a, b) { return ui.safeNum(a.sort_order) - ui.safeNum(b.sort_order); });
      if (!active.length) {
        grid.append(el('div', { class: 'empty-state', text: 'Katalog perkhidmatan akan diumumkan tidak lama lagi.' }));
        return;
      }
      active.forEach(function (s) {
        grid.append(el('article', { class: 'card card-elevate' }, [
          el('div', { class: 'icon-badge', text: ui.safeText(s.icon, '✨') }),
          el('h3', { text: s.title }),
          el('p', { class: 'small muted', text: ui.safeText(s.description) })
        ]));
      });
    }).catch(function (err) { console.warn('[KOMIB] services:', err); });
  }

  /* ------------------------- Pengikatan borang --------------------------- */

  function bindLogin() {
    var form = $('#login-form');
    if (!form) return;
    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      if (state.busy) return;
      state.busy = true;
      var btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        var email = $('#login-email').value.trim();
        var password = $('#login-password').value;
        var session = await KOMIB.api.signIn(email, password);
        toast('Selamat datang, ' + displayName() + '!', 'ok');
        await refreshAndRoute();
        if (session && !state.profile && !state.boardRole) {
          toast('Akaun anda belum dikaitkan dengan rekod ahli/7-ALK. Hubungi Setiausaha.', 'err');
        }
      } catch (err) {
        toast('Log masuk gagal: ' + ui.safeText(err.message || err), 'err');
      } finally {
        state.busy = false;
        if (btn) btn.disabled = false;
      }
    });
  }

  function bindRegister() {
    var form = $('#register-form');
    if (!form) return;
    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var fullName = $('#reg-name').value.trim();
      var dept = $('#reg-dept').value.trim();
      var email = $('#reg-email').value.trim();
      var password = $('#reg-password').value;
      if (fullName.length < 2) { toast('Nama penuh diperlukan.', 'err'); return; }
      if (password.length < 8) { toast('Kata laluan mesti sekurang-kurangnya 8 aksara.', 'err'); return; }
      var btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        var result = await KOMIB.api.signUp(email, password, fullName, dept);
        if (result && result.needsEmailConfirm) {
          toast('Pendaftaran dihantar — sila sahkan emel anda, kemudian log masuk.', 'info');
        } else {
          toast('Pendaftaran berjaya — status Menunggu Semakan oleh Setiausaha.', 'ok');
        }
        form.reset();
        await refreshAndRoute();
      } catch (err) {
        toast('Pendaftaran gagal: ' + ui.safeText(err.message || err), 'err');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  function bindInquiry() {
    var form = $('#inquiry-form');
    if (!form) return;
    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var payload = {
        organization_name: $('#inquiry-org').value.trim(),
        contact_person: $('#inquiry-person').value.trim(),
        service_interest: $('#inquiry-interest').value,
        notes: $('#inquiry-notes').value.trim()
      };
      if (!payload.organization_name || !payload.contact_person) {
        toast('Nama organisasi & orang hubungan diperlukan.', 'err');
        return;
      }
      var btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        await KOMIB.api.createInquiry(payload);
        toast('Pertanyaan dihantar. Pasukan 7-ALK akan menghubungi anda.', 'ok');
        form.reset();
      } catch (err) {
        toast('Gagal menghantar pertanyaan: ' + ui.safeText(err.message || err), 'err');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  function bindReceiptUpload() {
    var form = $('#receipt-form');
    if (!form) return;
    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      if (!state.profile) { toast('Log masuk sebagai ahli dahulu.', 'err'); return; }
      var fileInput = $('#receipt-file');
      var file = fileInput && fileInput.files && fileInput.files[0];
      var err = KOMIB.api.validateReceiptFile(file);
      if (err) { toast(err, 'err'); return; }
      var entry = {
        entry_type: $('#receipt-type').value,
        amount_myr: Number($('#receipt-amount').value),
        receipt_ref: $('#receipt-ref').value.trim()
      };
      if (!entry.receipt_ref) { toast('No. rujukan resit diperlukan.', 'err'); return; }
      if (!Number.isFinite(entry.amount_myr) || entry.amount_myr <= 0) { toast('Jumlah mesti melebihi RM 0.', 'err'); return; }
      var btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        await KOMIB.api.uploadReceipt(state.profile, entry, file);
        toast('Resit dimuat naik — menunggu kelulusan Bendahari.', 'ok');
        form.reset();
        renderMemberLedger();
      } catch (err2) {
        toast('Muat naik gagal: ' + ui.safeText(err2.message || err2), 'err');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  function bindDemoHint() {
    var hint = $('#login-demo-hint');
    if (!hint) return;
    if (KOMIB.mode !== 'demo') { hint.hidden = true; return; }
    hint.hidden = false;
    hint.textContent = '';
    hint.append(
      el('strong', { text: 'Akaun ujian demo (kata laluan: demo1234)' }),
      el('div', { class: 'demo-cred' }, [
        el('div', {}, [el('code', { text: 'treasurer@komib.local' }), ' — Bendahari (lulus/tolak resit, eksport CSV)']),
        el('div', {}, [el('code', { text: 'secretary@komib.local' }), ' — Setiausaha (sahkan ahli, terbitkan AGM)']),
        el('div', {}, [el('code', { text: 'chairman@komib.local' }), ' — Pengerusi (paparan board)']),
        el('div', {}, [el('code', { text: 'sysadmin@komib.local' }), ' — Pentadbir Sistem (tetapan & katalog)']),
        el('div', {}, [el('code', { text: 'ahli@komib.local' }), ' — Ahli biasa (portal & lejar peribadi)'])
      ])
    );
  }

  function renderPublicSections() {
    // Galeri awam (item diterbitkan sahaja)
    var grid = $('#gallery-grid');
    if (grid) {
      KOMIB.api.listGalleryAll().then(function (items) {
        grid.textContent = '';
        var published = items.filter(function (i) { return i.is_published; });
        if (!published.length) {
          grid.append(el('div', { class: 'empty-state', text: 'Galeri akan diisi tidak lama lagi.' }));
          return;
        }
        published.forEach(function (g) {
          var img = el('img', { class: 'gallery-img', src: ui.safeText(g.image_url), alt: ui.safeText(g.title) });
          img.addEventListener('error', function () { img.style.display = 'none'; });
          grid.append(el('article', { class: 'card card-elevate gallery-item' }, [
            img,
            el('div', { class: 'gallery-body' }, [
              el('div', { class: 'gallery-meta' }, [
                el('span', { class: 'badge badge-info', text: ui.safeText(g.category) }),
                el('span', { class: 'small muted', text: ui.fmtDate(g.event_date) })
              ]),
              el('h3', { text: g.title }),
              el('p', { class: 'small muted', text: ui.safeText(g.caption) })
            ])
          ]));
        });
      }).catch(function (err) {
        console.warn('[KOMIB] galeri:', err);
      });
    }

    // Laporan AGM awam (BOARD_APPROVED + AGM_ADOPTED — sepadan polisi RLS)
    var agmHost = $('#agm-list');
    if (agmHost) {
      KOMIB.api.listAgmPublic().then(function (reports) {
        agmHost.textContent = '';
        if (!reports.length) {
          agmHost.append(el('div', { class: 'empty-state', text: 'Tiada laporan AGM diterbitkan lagi.' }));
          return;
        }
        reports.forEach(function (r) {
          var fileBtn = null;
          if (r.file_storage_path) {
            var url = KOMIB.api.getPublicAssetUrl(r.file_storage_path);
            if (url) fileBtn = el('a', { class: 'btn btn-ghost btn-sm btn-tactile', href: url, target: '_blank', rel: 'noopener', text: 'Muat turun' });
          }
          agmHost.append(el('div', { class: 'card card-elevate agm-item' }, [
            el('span', { class: 'year', text: 'AGM ' + ui.safeNum(r.session_year) }),
            el('div', { style: 'flex:1;min-width:220px' }, [
              el('h3', { text: r.title }),
              el('p', { class: 'small muted', text: ui.safeText(r.summary) })
            ]),
            ui.badge(r.approval_status),
            fileBtn
          ]));
        });
      }).catch(function (err) { console.warn('[KOMIB] agm:', err); });
    }
  }

  /* ------------------------------- Init --------------------------------- */

  KOMIB.coreReady.then(function () {
    bindLogin();
    bindRegister();
    bindInquiry();
    bindReceiptUpload();
    bindDemoHint();
    renderPublicSections();
    renderServices();
    KOMIB.api.onChange(function () { refreshAndRoute(); });
    refreshAndRoute();
  }).catch(function (err) {
    console.error('[KOMIB] coreReady gagal:', err);
    toast('Ralat permulaan aplikasi: ' + ui.safeText(err.message || err), 'err');
  });
})();
