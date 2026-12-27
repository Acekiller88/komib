/* ==========================================================================
   KOMIB — white-label.js
   Penukar tema white-label: Indigo (KOMIB lalai) · Emerald · Royal Blue.
   Mod LIVE: warna tenant (coop_tenants.primary_hex/accent_hex) dipakai
   selagi pengguna belum memilih tema secara jelas.
   ========================================================================== */
(function () {
  'use strict';
  var KOMIB = window.KOMIB;
  var STORAGE_KEY = 'komib-theme';
  var HEX_RE = /^#[0-9a-fA-F]{6}$/;

  var THEMES = {
    indigo:  { label: 'Indigo (KOMIB)', primary: '#130f36', accent: '#6d28d9' },
    emerald: { label: 'Emerald',        primary: '#052e16', accent: '#059669' },
    royal:   { label: 'Royal Blue',     primary: '#0b2447', accent: '#2563eb' }
  };

  function applyVars(primary, accent) {
    var rs = document.documentElement.style;
    if (HEX_RE.test(primary)) rs.setProperty('--brand-primary', primary);
    if (HEX_RE.test(accent)) rs.setProperty('--brand-accent', accent);
    rs.setProperty('--brand-primary-soft', 'rgba(19,15,54,0.06)');
    rs.setProperty('--grad-brand', 'linear-gradient(135deg, ' + primary + ' 0%, ' + accent + ' 100%)');
  }

  function markActive(name) {
    document.querySelectorAll('#theme-switcher .theme-dot').forEach(function (dot) {
      dot.setAttribute('aria-pressed', String(dot.getAttribute('data-theme-option') === name));
    });
  }

  function applyTheme(name) {
    var t = THEMES[name];
    if (!t) return false;
    document.documentElement.setAttribute('data-theme', name);
    applyVars(t.primary, t.accent);
    try { localStorage.setItem(STORAGE_KEY, name); } catch (e) { /* aba */ }
    markActive(name);
    return true;
  }

  function applyTenantCustom(primaryHex, accentHex) {
    if (!HEX_RE.test(primaryHex) || !HEX_RE.test(accentHex)) return false;
    document.documentElement.setAttribute('data-theme', 'indigo'); // struktur asas
    applyVars(primaryHex, accentHex);
    markActive('__tenant__'); // tiada butang aktif — tema custom tenant
    return true;
  }

  function init() {
    var host = document.getElementById('theme-switcher');
    if (host) {
      host.addEventListener('click', function (ev) {
        var btn = ev.target.closest('[data-theme-option]');
        if (btn) applyTheme(btn.getAttribute('data-theme-option'));
      });
    }

    var chosen = null;
    try { chosen = localStorage.getItem(STORAGE_KEY); } catch (e) { /* aba */ }
    if (chosen && THEMES[chosen]) { applyTheme(chosen); return; }

    // White-label sebenar: pakai warna tenant dari pangkalan data (mod LIVE).
    KOMIB.coreReady.then(function () {
      return KOMIB.api.getTenant().then(function (tenant) {
        if (tenant && tenant.primary_hex && tenant.accent_hex) {
          applyTenantCustom(tenant.primary_hex, tenant.accent_hex);
        } else {
          applyTheme('indigo');
        }
      }).catch(function () { applyTheme('indigo'); });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  KOMIB.whiteLabel = { applyTheme: applyTheme, applyTenantCustom: applyTenantCustom, THEMES: THEMES };
})();
