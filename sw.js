/* 熊猫: offline copy for the login-free web version (not used inside Claude).
   App files: network first (so updates arrive), the saved copy when the network is slow or down.
   Audio: saved on first play; each file carries a content version (?v=…), so an old copy is never mixed with a new index. */
const SHELL = "xm-shell-v2", AUDIO_CACHE = "xm-audio-v1";
const FILES = ["./", "index.html", "css/style.css", "js/lexicon.js", "js/practice-data.js", "js/practice-core.js", "js/core.js", "js/audio-index.js", "js/app.js",
  "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== SHELL && k !== AUDIO_CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function audio(req) {
  const c = await caches.open(AUDIO_CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) {
    const path = new URL(req.url).pathname;
    for (const k of await c.keys()) if (new URL(k.url).pathname === path) await c.delete(k);   // drop older versions
    await c.put(req, res.clone());
  }
  return res;
}

async function shell(req) {
  const c = await caches.open(SHELL);
  const key = new URL(req.url); key.search = "";
  const net = fetch(req).then((res) => { if (res.ok) c.put(key.href, res.clone()); return res; });
  const timeout = new Promise((r) => setTimeout(r, 4000));
  try {
    const res = await Promise.race([net, timeout]);
    if (res) return res;
  } catch (e) { /* offline */ }
  const saved = await c.match(key.href) || (req.mode === "navigate" ? await c.match("index.html") : null);
  return saved || net;
}

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(u.pathname.includes("/audio/") ? audio(e.request) : shell(e.request));
});
