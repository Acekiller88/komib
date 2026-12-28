/* ==========================================================================
   KOMIB — sw.js  (Service Worker: offline shell + cache pantas)
   --------------------------------------------------------------------------
   Strategi:
   - Navigasi (pemuatan halaman): network-first, fallback ke shell cache (offline).
   - Aset statik sama-origin & CDN (SDK/fonts): stale-while-revalidate.
   - Panggilan API Supabase & Storage: TIDAK di-cache (data sentiasa segar;
     RLS + sesi dikendalikan supabase-js) — dibiarkan melalui rangkaian.
   Versi cache dinaikkan (komib-shell-v8) apabila shell berubah.
   ========================================================================== */
var CACHE = 'komib-shell-v8';

var SHELL = [
  './',
  './index.html',
  './css/komib-theme.css',
  './js/runtime-env.js',
  './js/supabase-client.js',
  './js/white-label.js',
  './js/auth-guard.js',
  './js/admin-7alk.js',
  './js/app-pwa.js',
  './js/knowledge-hub.js',
  './icons/Logo_Rasmi_KOMIB_2026.png',
  './icons/emblem-komib.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0',
  'https://cdn.jsdelivr.net/npm/chart.js@4.6.4/dist/chart.umd.min.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // Toleran: satu fail gagal tidak rosakkan pemasangan keseluruhan.
      return Promise.allSettled(SHELL.map(function (url) { return cache.add(url); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);

  // Panggilan data Supabase (REST/Auth/Storage) — sentiasa rangkaian, tiada cache.
  if (url.hostname.endsWith('.supabase.co')) return;

  // Navigasi halaman: network-first dengan fallback shell (offline).
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (hit) {
          return hit || new Response('<h1>Offline</h1><p>Sambungan rangkaian diperlukan untuk muat pertama.</p>',
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
        });
      })
    );
    return;
  }

  // JS/CSS sama-origin: network-first supaya deploy baharu terus dipakai (fallback cache bila luar talian).
  if (url.origin === self.location.origin && /\.(js|css)$/.test(url.pathname)) {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.status === 200) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
        return res;
      }).catch(function () { return caches.match(req); })
    );
    return;
  }

  // Aset statik: stale-while-revalidate (pantas + segar di latar belakang).
  event.respondWith(
    caches.match(req).then(function (hit) {
      var fetchUpdate = fetch(req).then(function (res) {
        if (res && (res.status === 200 || res.type === 'opaque')) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || fetchUpdate;
    })
  );
});
