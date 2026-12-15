/* ALEX MILITIA - offline shell.
   The whole game is one HTML file, so the cache is one entry. Bump CACHE when
   the build changes and the new one takes over on the next open. */
var CACHE = 'alex-militia-0.9.19-rollback';
var SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  // cache:'reload' so the shell comes from the server, not from the browser's
  // HTTP cache: addAll() was happy to store the previous build's index.html
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) {
      return fetch(new Request(u, { cache: 'reload' })).then(function (r) {
        if (r && r.status === 200) return c.put(u, r);
      }).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  // A page open must be able to pick up a new build: navigations go to the
  // network first and only fall back to the cached copy when offline. The old
  // cache-first rule kept an installed copy on the old version until the
  // service worker itself happened to update.
  var isPage = e.request.mode === 'navigate';
  e.respondWith(
    (isPage ? fetch(new Request(e.request.url, { cache: 'no-store', credentials: 'same-origin' })).then(function (res) {
      if (res && res.status === 200) {
        var c2 = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', c2); });
      }
      return res;
    }).catch(function () { return caches.match('./index.html'); })
    : caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(e.request).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match('./index.html');
      });
    }))
  );
});
