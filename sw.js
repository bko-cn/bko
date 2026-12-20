// 网络优先，2.5 秒拿不到就用缓存；只会缓存完整 200 响应
const CACHE = 'bko-cache-v135';
const KEY = '/bko/index.html';

self.addEventListener('install', function () { self.skipWaiting(); });

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (ks) { return Promise.all(ks.map(function (k) { return k === CACHE ? null : caches.delete(k); })); })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.mode !== 'navigate') return;
  e.respondWith((function () {
    var cacheP = caches.open(CACHE);
    var netP = fetch(req, { cache: 'no-store' }).then(function (r) {
      if (r && r.status === 200) {
        cacheP.then(function (c) {
          try { c.put(KEY, r.clone()).catch(function () { }); } catch (err) { }
        });
      }
      return r;
    }).catch(function () { return null; });
    return cacheP.then(function (cache) {
      return cache.match(KEY).then(function (hit) {
        if (!hit) return netP.then(function (r) { return r || Response.error(); });
        return Promise.race([
          netP,
          new Promise(function (res) { setTimeout(function () { res(null); }, 2500); })
        ]).then(function (r) { return r || hit; });
      });
    });
  })());
});
