/* Pone Block Service Worker: offline-fähig, online immer aktuell (network first). */
const CACHE = "poneblock-v24-live";
const SHELL = [
  "./", "index.html", "style.css", "app.sealed", "manifest.webmanifest",
  "assets/logo.svg", "assets/riso.png", "assets/intro/info.json",
  ...Array.from({ length: 154 }, (_, i) => `assets/intro/f_${String(i + 1).padStart(3, "0")}.jpg`),
  "assets/fonts/nunito.woff2", "assets/fonts/script.woff2",
  "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png",
  ...["butter-orange","bubble-gum-lychee","aqua-ocean","elderberry-butter","blue-blue","chrome","dice-game-block"].map(h => `assets/products/${h}.jpg`)
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // Video-Range-Requests (Safari) direkt aus dem Netz bzw. Cache ohne Range bedienen
  if (req.headers.has("range")) {
    e.respondWith(fetch(req).catch(() => caches.match(req.url.split("?")[0], { ignoreSearch: true })));
    return;
  }
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});
