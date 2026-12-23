// The place's file keeper (a service worker; the public bundle puts it beside index.html). It answers only for files inside a build's own folder (…/v-<hash>/…): the folder's name is made from its contents,
// so a file under it never changes and may be kept for good. index.html, build.json and everything else it never touches: a new publish is seen at the next refresh, with or without this.
const NAME = (id) => 'place-' + id, V = /\/v-([0-9a-f]{12})\//;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const m = e.request.method === 'GET' && !e.request.headers.has('range') && new URL(e.request.url).origin === location.origin && V.exec(new URL(e.request.url).pathname); if (!m) return;
  const url = e.request.url.split(/[?#]/)[0];
  e.respondWith((async () => {
    let C = null; try { C = await caches.open(NAME(m[1])); const hit = await C.match(url); if (hit) return hit; } catch { C = null; }
    const r = await fetch(e.request); if (C && r.ok && r.status === 200 && r.type === 'basic') { const copy = r.clone(); e.waitUntil(C.put(url, copy).catch(() => {})); } return r;
  })());
});
// the page that runs says which build it is, once it has settled: what is missing of it is fetched, one file after another; builds older than the last two go
self.addEventListener('message', (e) => { const id = e.data && e.data.keep; if (!/^[0-9a-f]{12}$/.test(id || '')) return; e.waitUntil((async () => {
  const C = await caches.open(NAME(id)), base = new URL(`v-${id}/`, self.registration.scope), L = await (await fetch(new URL('files.json', base))).json();
  for (const f of L) { const u = new URL(f, base).href; if (await C.match(u)) continue; try { const r = await fetch(u); if (r.ok) await C.put(u, r); } catch { return; } }
  const mine = (await caches.keys()).filter((k) => k.startsWith('place-')), old = mine.filter((k) => k !== NAME(id)); for (const k of old.slice(0, Math.max(0, old.length - 1))) await caches.delete(k);
})()); });
