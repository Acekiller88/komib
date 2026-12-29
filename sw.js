/* ==========================================================================
   KOMIB — sw.js  (Service Worker: offline shell + cache pantas)
   --------------------------------------------------------------------------
   Strategi:
   - Navigasi (pemuatan halaman): network-first, fallback ke shell cache (offline).
   - Aset statik sama-origin (ikon, vendor/): stale-while-revalidate.
   - Panggilan API Supabase & Storage: TIDAK di-cache (data sentiasa segar;
     RLS + sesi dikendalikan supabase-js) — dibiarkan melalui rangkaian.
   Versi cache dinaikkan (komib-shell-v13) apabila shell berubah.
   ========================================================================== */
var CACHE = 'komib-shell-v13';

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
  './icons/logo-komib-480.webp',
  './icons/emblem-komib-112.webp',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './vendor/supabase-2.121.0.js'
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

  // Asal lain (data Supabase, fon) terus ke rangkaian: tiada cache, dan CSP halaman yang menentukannya.
  if (url.origin !== self.location.origin) return;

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
  if (/\.(js|css)$/.test(url.pathname) && !url.pathname.startsWith('/vendor/')) {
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
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || fetchUpdate;
    })
  );
});
