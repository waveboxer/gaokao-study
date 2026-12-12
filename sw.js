/* Service Worker: cache-first 离线可用
 * 版本递增：发版时改 CACHE 名，ASSETS 必须包含全部本地资源
 */
var CACHE = 'gaokao-study-v5';
var ASSETS = [
  './', './index.html', './manifest.webmanifest',
  './assets/css/style.css',
  './assets/js/data-bio.js', './assets/js/data-phy.js',
  './assets/js/data-lab.js', './assets/js/lab-svg.js', './assets/js/lab-svg-phy.js',
  './assets/js/data-quiz.js',
  './assets/js/core.js', './assets/js/store.js', './assets/js/study.js',
  './assets/js/quiz-engine.js', './assets/js/ai-engine.js', './assets/js/export.js',
  './assets/js/ui.js', './assets/js/app.js',
  './assets/icon-192.png', './assets/icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { return k !== CACHE ? caches.delete(k) : null; }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  // 只缓存同源 GET 请求；CDN（KaTeX）走网络，失败时页面已有降级
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      return hit || fetch(e.request).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return res;
      }).catch(function () { return caches.match('./index.html'); });
    })
  );
});
