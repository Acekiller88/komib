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

  var state = { session: null, profile: null, boardRole: null, tenant: null, busy: false,
    loadError: null, // ralat rangkaian semasa memuat akaun (bukan "tiada rekod")
    password: null }; // null | 'recovery' (pautan emel) | 'change' (pengguna log masuk)
  var publicRendered = false;
  var warnedUnlinked = null;
  KOMIB.guard = { state: state, refresh: refreshAndRoute };

  function $(sel) { return document.querySelector(sel); }

  /* ------------------------------ Routing ------------------------------- */

  function setView(name) {
    var changed = document.body.dataset.activeView !== name;
    ['public', 'member', 'admin', 'password', 'error'].forEach(function (v) {
      var node = document.getElementById('view-' + v);
      if (node) node.hidden = v !== name;
    });
    document.body.dataset.activeView = name;
    closeMenu();
    // Nav awam (anchor ke seksyen awam) tidak relevan dalam portal ahli / konsol admin.
    var pubNav = document.querySelector('.site-header .nav');
    if (pubNav) pubNav.hidden = name !== 'public';
    // Skrol ke atas hanya bila paparan benar-benar bertukar (bukan setiap muat semula data).
    if (changed) {
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    }
    return changed;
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
        : state.profile && state.profile.member_status !== 'ACTIVE'
          ? 'Menunggu Semakan'
          : 'Ahli Koperasi';
      host.append(
        el('span', { class: 'nav-user' }, [
          el('span', { class: 'name', text: displayName() }),
          state.loadError ? null : el('span', { class: 'badge badge-info', text: roleLabel })
        ]),
        state.password ? '' : el('button', { class: 'btn btn-ghost btn-sm btn-tactile', type: 'button', text: 'Tukar kata laluan', onclick: function () { state.password = 'change'; route(); $('#new-password').focus(); } }),
        el('button', { class: 'btn btn-ghost btn-sm btn-tactile', type: 'button', text: 'Log keluar', onclick: doSignOut })
      );
    } else {
      host.append(
        el('a', { class: 'btn btn-ghost btn-sm btn-tactile', href: '#login', text: 'Log masuk' }),
        el('a', { class: 'btn btn-primary btn-sm btn-tactile', href: '#register', text: KOMIB.api.collectionsOpen(state.tenant) ? 'Daftar Ahli' : 'Daftar Minat' })
      );
    }
  }

  async function doSignOut() {
    state.password = null;
    try {
      await KOMIB.api.signOut();
      toast('Anda telah log keluar.', 'info');
    } catch (err) {
      toast('Log keluar gagal: ' + ui.errText(err), 'err');
    }
    await refreshAndRoute();
  }

  /* --------------------------- Portal Ahli ------------------------------ */

  function renderMemberView() {
    var p = state.profile;
    var isActive = Boolean(p && p.member_status === 'ACTIVE');
    var accessBanner = $('#member-pending-banner');
    if (accessBanner) {
      accessBanner.hidden = isActive || !p;
      if (p && !isActive) {
        var accessMessage = p.member_status === 'PENDING_REVIEW'
          ? 'Permohonan keahlian anda sedang Menunggu Semakan oleh Setiausaha. Anda belum boleh memuat naik resit sehingga keahlian disahkan.'
          : p.member_status === 'SUSPENDED'
            ? 'Keahlian anda sedang digantung. Hubungi Setiausaha untuk semakan.'
            : p.member_status === 'REJECTED'
              ? 'Permohonan keahlian anda ditolak. Hubungi Setiausaha untuk semakan.'
              : 'Portal ahli tersedia selepas keahlian disahkan.';
        accessBanner.textContent = accessMessage;
      }
    }

    var open = KOMIB.api.collectionsOpen(state.tenant);
    var closedNote = $('#receipt-closed');
    if (closedNote) closedNote.hidden = open;
    var receiptHelp = $('#receipt-help');
    if (receiptHelp) receiptHelp.hidden = !open;
    var receiptForm = $('#receipt-form');
    if (receiptForm) {
      receiptForm.hidden = !isActive || !open;
      Array.prototype.forEach.call(receiptForm.querySelectorAll('input, select, button'), function (field) {
        field.disabled = !isActive || !open;
      });
    }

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
    var rows;
    try { rows = await KOMIB.api.getMyLedger(state.profile); } catch (err) {
      tbody.textContent = '';
      tbody.append(el('tr', {}, [el('td', { colspan: '6', class: 'empty-cell' }, [
        el('p', { class: 'load-error', role: 'alert', text: 'Lejar tidak dapat dimuatkan: ' + ui.authErrText(err) }),
        el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Cuba lagi', onclick: renderMemberLedger })
      ])]));
      return;
    }
    tbody.textContent = '';
    if (!rows.length) {
      var isActive = Boolean(state.profile && state.profile.member_status === 'ACTIVE');
      var canUpload = isActive && KOMIB.api.collectionsOpen(state.tenant);
      tbody.append(el('tr', {}, [el('td', { colspan: '6', class: 'empty-cell' }, [ui.emptyState(
        isActive ? 'Tiada rekod lejar' : 'Lejar belum tersedia',
        canUpload ? 'Muat naik resit pertama anda untuk bermula.'
          : isActive ? 'Kutipan belum dibuka. Tiada bayaran diperlukan buat masa ini.' : 'Lejar akan tersedia selepas keahlian disahkan.',
        canUpload ? { label: 'Pergi ke borang resit', onclick: function () { var f = $('#receipt-ref'); if (f) { f.scrollIntoView({ behavior: 'smooth', block: 'center' }); f.focus(); } } } : null
      )])]));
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
            } catch (err) { toast('Gagal menarik resit: ' + ui.errText(err), 'err'); }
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
      toast('Gagal buka resit: ' + ui.errText(err), 'err');
    }
  }

  /* ------------------------------ Refresh ------------------------------- */

  async function refresh() {
    var api = KOMIB.api;
    state.session = null; state.profile = null; state.boardRole = null; state.loadError = null;
    try { state.session = await api.getSession(); } catch (err) { console.warn('[KOMIB] sesi:', err); }
    try { state.tenant = await api.getTenant(); } catch (err) { console.warn('[KOMIB] tenant:', err); }
    if (state.session) {
      try { state.profile = await api.getMyProfile(state.session); } catch (err) { console.warn('[KOMIB] profil:', err); state.loadError = err; }
      // Auto-provizyen profil (log masuk pertama selepas sahkan emel)
      if (!state.profile && !state.loadError && typeof api.ensureProfile === 'function') {
        try { state.profile = await api.ensureProfile(); } catch (err) { console.warn('[KOMIB] cipta profil:', err); state.loadError = err; }
      }
      try { state.boardRole = await api.getMyBoardRole(state.session); } catch (err) { console.warn('[KOMIB] board:', err); state.loadError = err; }
    }
  }

  function route() {
    if (state.password && state.session) {
      setView('password');
      $('#password-user').value = ui.safeText(state.session.user.email);
      $('#password-cancel').hidden = state.password === 'recovery';
    } else if (state.session && state.loadError) {
      // Jangan turunkan ahli Lembaga ke portal ahli hanya kerana rangkaian terputus.
      setView('error');
      $('#error-detail').textContent = ui.authErrText(state.loadError);
    } else if (state.boardRole) {
      setView('admin');
      if (KOMIB.admin && KOMIB.admin.render) KOMIB.admin.render(state);
    } else if (state.profile) {
      setView('member');
      renderMemberView();
    } else {
      if (!state.session) state.password = null; // pautan pemulihan tanpa sesi: jangan paksa borang selepas log masuk kemudian
      if (state.session && warnedUnlinked !== state.session.user.id) {
        warnedUnlinked = state.session.user.id;
        toast('Akaun anda belum dikaitkan dengan rekod ahli atau 7-ALK. Hubungi Setiausaha.', 'err');
      }
      // Segar semula kandungan awam (galeri/AGM/katalog) bila kembali ke paparan awam.
      if (setView('public') && publicRendered) { renderPublicSections(); renderServices(); }
    }
    renderNavAuth();
    renderRegistrationMode();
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
    if (KOMIB.mode === 'down') {
      banner.hidden = false;
      banner.className = 'banner banner-down';
      banner.setAttribute('role', 'alert');
      banner.textContent = '';
      banner.append(el('div', { class: 'container banner-row' }, [
        el('span', { text: 'Perkhidmatan tidak dapat dihubungi. Log masuk dan borang ditutup buat sementara. Semak sambungan internet anda, kemudian cuba lagi.' }),
        el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Cuba lagi', onclick: function () { window.location.reload(); } })
      ]));
      ['#register-form', '#login-form', '#inquiry-form'].forEach(function (sel) {
        var f = $(sel);
        if (f) Array.prototype.forEach.call(f.elements, function (field) { field.disabled = true; });
      });
    } else if (KOMIB.mode === 'demo') {
      banner.hidden = false;
      banner.className = 'banner banner-demo';
      banner.textContent = 'Mod Demo — data contoh disimpan dalam pelayar ini sahaja. Isi NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY (lihat .env.example) untuk menyambung ke Supabase.';
    } else if (!state.boardRole || state.boardRole.board_role !== 'SYSTEM_ADMIN') {
      banner.hidden = true; // status sambungan hanya berguna kepada Pentadbir Sistem
    } else {
      var dismissed = false;
      try { dismissed = sessionStorage.getItem('komib-live-banner') === '1'; } catch (e) { /* aba */ }
      banner.className = 'banner banner-live';
      banner.hidden = dismissed;
      banner.textContent = '';
      banner.append(el('div', { class: 'container banner-row' }, [
        el('span', { text: 'Disambung ke Supabase.' }),
        el('button', { class: 'banner-close', type: 'button', 'aria-label': 'Tutup banner', text: '\u00d7', onclick: function () {
          banner.hidden = true;
          try { sessionStorage.setItem('komib-live-banner', '1'); } catch (e) { /* aba */ }
        } })
      ]));
    }
  }

  function renderBrandFromTenant() {
    var t = state.tenant;
    if (!t) return;
    var nameEl = $('#brand-name');
    var taglineEl = $('#brand-tagline');
    var heroTag = $('#hero-tagline');
    var skmValue = ui.safeText(t.skm_reg_no).trim();
    var skmVerified = skmValue && !/(XXXX|PLACEHOLDER|CHANGE_ME|CONTOH|EXAMPLE)/i.test(skmValue);
    var skm = 'No. pendaftaran SKM: ' + (skmVerified ? skmValue : 'Belum disahkan');
    renderFormation(t, skmVerified);
    var skmEl = $('#brand-skm');
    var footerEl = $('#footer-reg');
    if (nameEl && t.coop_name) nameEl.textContent = t.coop_name;
    if (taglineEl && t.tenant_code) taglineEl.textContent = t.tenant_code;
    if (heroTag && t.tagline) heroTag.textContent = t.tagline;
    if (skmEl) skmEl.textContent = skm;
    if (footerEl) footerEl.textContent = skm + '. Entiti berasingan daripada MIMOS Academy Sdn. Bhd.';
  }

  /* Panel status penubuhan: ikut no. SKM dan suis kutipan. Hilang selepas pendaftaran dibuka. */
  function renderFormation(tenant, skmVerified) {
    var open = KOMIB.api.collectionsOpen(tenant);
    var panel = $('#formation'), skm = $('#step-skm'), next = $('#step-open');
    if (panel) panel.hidden = open;
    if (skm) { skm.classList.toggle('is-done', Boolean(skmVerified)); skm.classList.toggle('is-now', !skmVerified); }
    if ($('#step-skm-state')) $('#step-skm-state').textContent = skmVerified ? 'Selesai' : 'Dalam proses';
    if (next) next.classList.toggle('is-now', Boolean(skmVerified));
    if (skmVerified && $('#faq-skm')) $('#faq-skm').textContent = 'Ya. KOMIB telah berdaftar dengan Suruhanjaya Koperasi Malaysia (SKM). Penerimaan ahli dan kutipan akan dibuka kemudian.';
  }

  /* Seksyen awam (dan pautan navnya) hanya muncul apabila ada kandungan atau ralat untuk ditunjukkan. */
  function showSection(name, visible) {
    var sec = document.getElementById(name), link = document.getElementById('nav-' + name);
    if (sec) sec.hidden = !visible;
    if (link) link.hidden = !visible;
  }
  function sectionError(name, host, text) {
    host.textContent = '';
    host.append(el('p', { class: 'load-error', role: 'alert', text: text + ' Muat semula halaman untuk mencuba lagi.' }));
    showSection(name, true);
  }

  function closeMenu() {
    var header = $('#site-header'), btn = $('#menu-toggle');
    if (header) header.classList.remove('menu-open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }
  function bindMenu() {
    var header = $('#site-header'), btn = $('#menu-toggle');
    if (!header || !btn) return;
    btn.addEventListener('click', function () {
      btn.setAttribute('aria-expanded', String(header.classList.toggle('menu-open')));
    });
    header.addEventListener('click', function (ev) { if (ev.target.closest('a[href^="#"]')) closeMenu(); });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && header.classList.contains('menu-open')) { closeMenu(); btn.focus(); }
    });
  }

  /* "Daftar Minat" selagi kutipan tertutup; "Daftar Ahli" selepas dibuka.
     HTML statik memaparkan versi tertutup, jadi kegagalan memuat tenant kekal selamat. */
  function renderRegistrationMode() {
    var open = KOMIB.api.collectionsOpen(state.tenant);
    var text = {
      '#hero-register': open ? 'Daftar Ahli' : 'Daftar Minat',
      '#register-title': open ? 'Pendaftaran Ahli' : 'Daftar Minat Keahlian',
      '#register-submit': open ? 'Hantar Permohonan' : 'Hantar Minat'
    };
    Object.keys(text).forEach(function (sel) { var n = $(sel); if (n) n.textContent = text[sel]; });
    var subOpen = $('#register-sub-open'), subClosed = $('#register-sub-closed');
    if (subOpen) subOpen.hidden = !open;
    if (subClosed) subClosed.hidden = open;
    if ($('#faq-open')) $('#faq-open').hidden = !open;
    if ($('#faq-closed')) $('#faq-closed').hidden = open;
  }

  /* Paparan awam: katalog perkhidmatan dinamik (coop_services.is_active) */
  function renderServices() {
    var grid = $('#services-grid');
    if (!grid) return;
    KOMIB.api.listServices().then(function (rows) {
      grid.textContent = '';
      publicRendered = true;
      var active = rows.filter(function (s) { return s.is_active !== false; })
        .sort(function (a, b) { return ui.safeNum(a.sort_order) - ui.safeNum(b.sort_order); });
      showSection('services', active.length > 0);
      active.forEach(function (s) {
        grid.append(el('article', { class: 'card card-elevate' }, [
          el('div', { class: 'icon-badge', text: ui.safeText(s.icon, '✨') }),
          el('h3', { text: s.title }),
          el('p', { class: 'small muted', text: ui.safeText(s.description) })
        ]));
      });
    }).catch(function (err) {
      console.warn('[KOMIB] services:', err);
      sectionError('services', grid, 'Perkhidmatan tidak dapat dimuatkan.');
    });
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
      ui.setBusy(btn, true);
      try {
        var email = $('#login-email').value.trim();
        var password = $('#login-password').value;
        var session = await KOMIB.api.signIn(email, password);
        await refreshAndRoute();
        toast('Selamat datang, ' + displayName() + '!', 'ok');
      } catch (err) {
        toast('Log masuk gagal: ' + ui.authErrText(err), 'err');
      } finally {
        state.busy = false;
        ui.setBusy(btn, false);
      }
    });
  }

  /* Lupa kata laluan, tetapkan kata laluan baharu, dan pautan emel yang tamat tempoh. */
  function bindPassword() {
    var login = $('#login-form'), forgot = $('#forgot-form'), sent = $('#forgot-sent');
    function toggle(showForgot) {
      login.hidden = showForgot; forgot.hidden = !showForgot; sent.hidden = true;
      if (showForgot) $('#forgot-email').value = $('#login-email').value;
      $(showForgot ? '#forgot-email' : '#login-email').focus();
    }
    $('#show-forgot').addEventListener('click', function () { toggle(true); });
    $('#hide-forgot').addEventListener('click', function () { toggle(false); });

    forgot.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var input = $('#forgot-email'), email = input.value.trim();
      if (!input.checkValidity() || !email) { fieldError(input, 'Masukkan alamat emel yang sah.'); return; }
      fieldError(input, '');
      var btn = forgot.querySelector('button[type="submit"]');
      ui.setBusy(btn, true);
      try {
        await KOMIB.api.requestPasswordReset(email);
        // Mesej sama untuk semua emel: jangan dedahkan akaun yang wujud.
        sent.textContent = 'Jika ' + email + ' mempunyai akaun, pautan telah dihantar. Semak peti masuk dan folder spam.';
        sent.hidden = false;
      } catch (err) {
        toast('Pautan tidak dihantar: ' + ui.authErrText(err), 'err');
      } finally { ui.setBusy(btn, false); }
    });

    var form = $('#password-form'), p1 = $('#new-password'), p2 = $('#new-password-2');
    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      fieldError(p1, p1.value.length < 8 ? 'Kata laluan mesti sekurang-kurangnya 8 aksara.' : '');
      fieldError(p2, p1.value !== p2.value ? 'Kedua-dua kata laluan tidak sama.' : '');
      if (p1.value.length < 8 || p1.value !== p2.value) return;
      var btn = form.querySelector('button[type="submit"]');
      ui.setBusy(btn, true);
      try {
        await KOMIB.api.updatePassword(p1.value);
        form.reset();
        state.password = null;
        toast('Kata laluan baharu disimpan.', 'ok');
        await refreshAndRoute();
      } catch (err) {
        toast('Kata laluan tidak disimpan: ' + ui.authErrText(err), 'err');
      } finally { ui.setBusy(btn, false); }
    });
    $('#password-cancel').addEventListener('click', function () { form.reset(); state.password = null; route(); });

    if (KOMIB.authLink.error) {
      toggle(true);
      sent.textContent = KOMIB.authLink.error === 'expired'
        ? 'Pautan itu telah tamat tempoh atau sudah digunakan. Minta pautan baharu di bawah.'
        : 'Pautan itu tidak sah. Minta pautan baharu di bawah.';
      sent.hidden = false;
      window.history.replaceState(null, '', window.location.pathname);
    }
  }

  function bindRegister() {
    var form = $('#register-form');
    if (!form) return;
    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      if (state.busy) return;
      var fullName = $('#reg-name').value.trim();
      var dept = $('#reg-dept').value.trim();
      var email = $('#reg-email').value.trim();
      var password = $('#reg-password').value;
      if (fullName.length < 2) { toast('Nama penuh diperlukan.', 'err'); return; }
      if (password.length < 8) { toast('Kata laluan mesti sekurang-kurangnya 8 aksara.', 'err'); return; }
      var btn = form.querySelector('button[type="submit"]');
      ui.setBusy(btn, true);
      state.busy = true;
      try {
        var result = await KOMIB.api.signUp(email, password, fullName, dept);
        if (result && result.needsEmailConfirm) {
          toast('Pendaftaran dihantar — sila sahkan emel anda, kemudian log masuk.', 'info');
        } else {
          toast(KOMIB.api.collectionsOpen(state.tenant) ? 'Pendaftaran berjaya — status Menunggu Semakan oleh Setiausaha.'
            : 'Minat anda direkodkan. Tiada bayaran diperlukan; kami akan maklumkan apabila pendaftaran dibuka.', 'ok');
        }
        form.reset();
        await refreshAndRoute();
      } catch (err) {
        toast('Pendaftaran gagal: ' + ui.authErrText(err), 'err');
      } finally {
        state.busy = false;
        ui.setBusy(btn, false);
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
        contact_email: $('#inquiry-email').value.trim(),
        contact_phone: $('#inquiry-phone').value.trim(),
        service_interest: $('#inquiry-interest').value,
        notes: $('#inquiry-notes').value.trim()
      };
      if (!payload.organization_name || !payload.contact_person) {
        toast('Isi nama organisasi dan orang hubungan.', 'err');
        return;
      }
      // Peraturan sama dengan polisi inquiries_public_insert (migrasi 012).
      var badEmail = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(payload.contact_email);
      var badPhone = Boolean(payload.contact_phone) && !/^[0-9+() -]{6,30}$/.test(payload.contact_phone);
      fieldError($('#inquiry-email'), badEmail ? 'Masukkan emel yang sah supaya kami boleh membalas.' : '');
      fieldError($('#inquiry-phone'), badPhone ? 'Guna nombor, ruang, +, - atau kurungan sahaja.' : '');
      if (badEmail || badPhone) { $(badEmail ? '#inquiry-email' : '#inquiry-phone').focus(); return; }
      var btn = form.querySelector('button[type="submit"]');
      ui.setBusy(btn, true);
      try {
        await KOMIB.api.createInquiry(payload);
        toast('Pertanyaan dihantar. Lembaga akan membalas melalui emel.', 'ok');
        form.reset();
      } catch (err) {
        toast('Gagal menghantar pertanyaan: ' + ui.errText(err), 'err');
      } finally {
        ui.setBusy(btn, false);
      }
    });
  }

  function bindReceiptUpload() {
    var form = $('#receipt-form');
    if (!form) return;
    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      if (!state.profile) { toast('Log masuk sebagai ahli dahulu.', 'err'); return; }
      if (state.profile.member_status !== 'ACTIVE') {
        toast('Muat naik resit hanya tersedia selepas keahlian disahkan.', 'err');
        return;
      }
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
      ui.setBusy(btn, true);
      try {
        await KOMIB.api.uploadReceipt(state.profile, entry, file);
        toast('Resit dimuat naik — menunggu kelulusan Bendahari.', 'ok');
        form.reset();
        renderMemberLedger();
      } catch (err2) {
        toast('Muat naik gagal: ' + ui.errText(err2), 'err');
      } finally {
        ui.setBusy(btn, false);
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
        showSection('gallery', published.length > 0);
        published.forEach(function (g) {
          var img = el('img', { class: 'gallery-img', src: ui.safeText(g.image_url), alt: ui.safeText(g.title), loading: 'lazy' });
          img.addEventListener('error', function () { img.style.display = 'none'; });
          grid.append(el('article', { class: 'card card-elevate gallery-item' }, [
            img,
            el('div', { class: 'gallery-body' }, [
              el('div', { class: 'gallery-meta' }, [
                el('span', { class: 'badge badge-info', text: ui.CATEGORY_LABELS[g.category] || ui.safeText(g.category) }),
                el('span', { class: 'small muted', text: ui.fmtDate(g.event_date) })
              ]),
              el('h3', { text: g.title }),
              el('p', { class: 'small muted', text: ui.safeText(g.caption) })
            ])
          ]));
        });
      }).catch(function (err) {
        console.warn('[KOMIB] galeri:', err);
        sectionError('gallery', grid, 'Galeri tidak dapat dimuatkan.');
      });
    }

    // Laporan AGM awam (BOARD_APPROVED + AGM_ADOPTED — sepadan polisi RLS)
    var agmHost = $('#agm-list');
    if (agmHost) {
      KOMIB.api.listAgmPublic().then(function (reports) {
        agmHost.textContent = '';
        showSection('agm', reports.length > 0);
        reports.forEach(function (r) {
          var fileBtn = null;
          if (r.file_storage_path) {
            fileBtn = el('button', { class: 'btn btn-ghost btn-sm btn-tactile', type: 'button', text: 'Buka PDF', 'aria-label': 'Buka PDF: ' + ui.safeText(r.title),
              onclick: function () { ui.openFile(function () { return KOMIB.api.getAgmFileUrl(r.file_storage_path); }); } });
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
      }).catch(function (err) {
        console.warn('[KOMIB] agm:', err);
        sectionError('agm', agmHost, 'Laporan tidak dapat dimuatkan.');
      });
    }
  }

  /* ------------------------------- Init --------------------------------- */

  /* Tandakan pautan nav bahagian semasa (aria-current) mengikut skrol. */
  function bindNavSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) {
          if (a.getAttribute('href') === '#' + e.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    links.forEach(function (a) {
      var t = document.getElementById(a.getAttribute('href').slice(1));
      if (t) io.observe(t);
    });
  }

  /* Ralat inline di bawah medan (aria-describedby) selain toast. */
  function fieldError(input, message) {
    if (!input) return;
    var id = input.id + '-err';
    var node = document.getElementById(id);
    if (!message) {
      if (node) node.remove();
      input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby');
      return;
    }
    if (!node) { node = el('div', { id: id, class: 'field-error', role: 'alert' }); input.parentNode.append(node); }
    node.textContent = message;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', id);
  }
  function bindInlineValidation() {
    var rules = [['#reg-name', function (v) { return v.trim().length < 2 ? 'Nama penuh diperlukan.' : ''; }],
      ['#reg-password', function (v) { return v.length < 8 ? 'Kata laluan mesti sekurang-kurangnya 8 aksara (' + v.length + '/8).' : ''; }]];
    rules.forEach(function (r) {
      var input = $(r[0]);
      if (!input) return;
      input.addEventListener('blur', function () { fieldError(input, r[1](input.value)); });
      input.addEventListener('input', function () { if (input.getAttribute('aria-invalid')) fieldError(input, r[1](input.value)); });
    });
  }

  bindMenu(); // sebelum coreReady: menu mesti berfungsi walaupun rangkaian perlahan
  KOMIB.coreReady.then(function () {
    bindNavSpy();
    bindInlineValidation();
    bindLogin();
    $('#error-retry').addEventListener('click', async function () {
      ui.setBusy(this, true);
      try { await refreshAndRoute(); } finally { ui.setBusy($('#error-retry'), false); }
    });
    bindPassword();
    bindRegister();
    bindInquiry();
    bindReceiptUpload();
    bindDemoHint();
    renderPublicSections();
    renderServices();
    if (KOMIB.authLink.recovery) state.password = 'recovery';
    KOMIB.api.onChange(function (event) {
      if (event === 'PASSWORD_RECOVERY') { state.password = 'recovery'; refreshAndRoute(); return; }
      // Supabase boleh menembak SIGNED_IN semula bila tab difokus; abaikan jika pengguna sama.
      KOMIB.api.getSession().then(function (s) {
        var uid = s && s.user ? s.user.id : null;
        var cur = state.session && state.session.user ? state.session.user.id : null;
        if (uid !== cur) refreshAndRoute();
      }).catch(function () { refreshAndRoute(); });
    });
    refreshAndRoute();
  }).catch(function (err) {
    console.error('[KOMIB] coreReady gagal:', err);
    toast('Ralat permulaan aplikasi: ' + ui.errText(err), 'err');
  });
})();
