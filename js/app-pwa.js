/* ==========================================================================
   KOMIB — app-pwa.js
   Pendaftaran Service Worker (offline shell + installable PWA).
   Berjalan pada HTTPS (Vercel) atau localhost; dilangkau senyap untuk file://.
   ========================================================================== */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  var secure = location.protocol === 'https:' ||
    location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!secure) return;

  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function (err) {
      console.warn('[KOMIB] Service Worker tidak didaftarkan:', err && err.message);
    });
  });
})();
