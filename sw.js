const C = "chitieu-v24";
const FILES = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;

  const isDoc =
    e.request.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith("/index.html");

  if (isDoc) {
    e.respondWith(
      fetch(e.request, { cache: "no-store" })
        .then(r => {
          if (r && r.ok) {
            const copy = r.clone();
            caches.open(C).then(c => c.put(e.request, copy));
          }
          return r;
        })
        .catch(() => caches.open(C).then(c => c.match(e.request, { ignoreSearch: true }) || c.match("./index.html")))
    );
    return;
  }

  e.respondWith(
    caches.open(C).then(async c => {
      const hit = await c.match(e.request, { ignoreSearch: true });
      const net = fetch(e.request)
        .then(r => { if (r && r.ok) c.put(e.request, r.clone()); return r; })
        .catch(() => hit);
      return hit || net;
    })
  );
});
