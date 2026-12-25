/* minyo-radar Service Worker — offline-first for static assets + spot data */
const VERSION = "v2";
const CACHE = `minyo-radar-${VERSION}`;

// 起動時に precache する静的資産（データセットは ?data= 切替分も含める）
const PRECACHE = [
  "./",
  "./index.html",
  "./app.html",
  "./scouter.html",
  "./cm.html",
  "./demo.html",
  "./manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "data/minyo-3pref.geojson",
  "data/scouter-nearby.json",
  "data/wakayama-50.geojson",
  "data/wakayama-poc.geojson",
  "data/wakayama-mvp.geojson",
  "./cm/narration.mp3",
  "./cm/radar-narration-15s.mp4",
  "./cm/scouter-promo-30s.mp4",
  "./css/tokens.css",
  "./css/layout.css",
  "./css/radar.css",
  "./css/collection.css",
  "./css/sheet.css",
  "./css/controls.css"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // 同一オリジンのみ対象
  if (url.origin !== self.location.origin) return;

  // ナビゲーション: cache-first（?data= 等のクエリは pathname で正規化）
  if (req.mode === "navigate") {
    e.respondWith(
      caches.match(url.pathname).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(url.pathname, copy));
        return res;
      }).catch(() => caches.match("./app.html")))
    );
    return;
  }

  // 静的資産・geojson: cache-first → network fallback（成功時キャッシュ）
  e.respondWith(
    caches.match(url.pathname).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(url.pathname, copy));
        }
        return res;
      }).catch(() => caches.match(url.pathname));
    })
  );
});
