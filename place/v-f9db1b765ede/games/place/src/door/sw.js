// The place's file keeper (a service worker; the public bundle puts it beside index.html). It answers only for files inside a build's own folder (…/v-<hash>/…): the folder's name is made from its contents,
// so a file under it never changes and may be kept for good. index.html, build.json and everything else it never touches: a new publish is seen at the next refresh, with or without this.
const NAME = (id) => 'place-' + id, V = /\/v-([0-9a-f]{12})\//;
// A kept answer remembers the address it was fetched from, and a page's own imports go by that one: a file copied from the build before sent the page on into that build's folder, which is gone two publishes later
// (24 Dec: High Tide and Overwound stood at "samo malo" for ever). So whatever is copied or was fetched under another address is made anew, with none: then the address it was asked for counts.
const anew = (r) => new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers }), own = (r, url) => (!r.url || r.url.split(/[?#]/)[0] === url ? r : anew(r));
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const m = e.request.method === 'GET' && !e.request.headers.has('range') && new URL(e.request.url).origin === location.origin && V.exec(new URL(e.request.url).pathname); if (!m) return;
  const url = e.request.url.split(/[?#]/)[0];
  e.respondWith((async () => {
    let C = null; try { C = await caches.open(NAME(m[1])); const hit = await C.match(url); if (hit) return own(hit, url); } catch { C = null; }
    const r = await fetch(e.request); if (C && r.ok && r.status === 200 && r.type === 'basic') { const copy = r.clone(); e.waitUntil(C.put(url, copy).catch(() => {})); } return r;
  })());
});
// the page that runs says which build it is, once it has settled: what is missing of it is fetched, one file after another (files.json; not the PCs' games: those come when somebody opens them), or copied from the build before
// where it is the same (sums.json; those games too, if he had them); builds older than the last two go
self.addEventListener('message', (e) => { const id = e.data && e.data.keep; if (!/^[0-9a-f]{12}$/.test(id || '')) return; e.waitUntil((async () => {
  const at = (i, f) => new URL(`v-${i}/${f}`, self.registration.scope).href, json = async (i, f) => { try { const r = await fetch(at(i, f)); return r.ok ? await r.json() : null; } catch { return null; } }, olds = async () => (await caches.keys()).filter((k) => k.startsWith('place-') && k !== NAME(id));
  const C = await caches.open(NAME(id)), L = await json(id, 'files.json'); if (!L) return; const was = (await olds()).pop(), W = was && await caches.open(was), a = W && await json(id, 'sums.json'), b = a && await json(was.slice(6), 'sums.json');
  for (const f of new Set([...L, ...(b ? Object.keys(a) : [])])) { const u = at(id, f); if (await C.match(u)) continue; const same = b && a[f] && a[f] === b[f] && await W.match(at(was.slice(6), f)); try { if (same) await C.put(u, anew(same)); else if (L.includes(f)) { const r = await fetch(u); if (r.ok) await C.put(u, r); } } catch { return; } }
  for (const k of (await olds()).slice(0, -1)) await caches.delete(k);
})()); });
