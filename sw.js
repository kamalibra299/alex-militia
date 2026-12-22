// App shell cache. Network first, so a new build is never hidden behind a stale
// cache - the whole point is that he opens it and gets the current game. The
// cache only answers when the network does not.
/* THE CACHE NAME IS A BUILD MARKER AND ONLY EVER CLIMBS. It went from v33 back
   to v2 because a zip carried an older copy of this file, which made the marker
   meaningless next to the history. If you are reading this in a build that is
   going out, the number here must be higher than the last one published. */
var CACHE = 'alexmilitia-shell-v35';
var SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
  }));
});

// Caches on this origin are shared with everything else published there - the
// kart game keeps its own, on the same host. So this only ever deletes OUR old
// shells, matched by prefix. Deleting "everything that is not my current cache
// name" looked harmless while this was the only app on the origin; with two, it
// meant each game wiped the other's offline copy the first time the player
// opened it, and whichever he opened last was the only one that still worked
// offline.
var PREFIX = 'alexmilitia-shell-';

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) {
      return k !== CACHE && k.indexOf(PREFIX) === 0;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(function (r) {
      var copy = r.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); }).catch(function () {});
      return r;
    }).catch(function () {
      return caches.match(e.request).then(function (m) {
        return m || caches.match('./index.html') || caches.match('./');
      });
    })
  );
});
