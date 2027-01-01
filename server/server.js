'use strict';
// THE HOUSE'S OWN SERVER (1 Jan 2027, "should i give up and find server hosting for 5-10$ and call it a day"). One small machine that everybody in a house is connected to, each by one ordinary secure web socket, like any
// website: it knows who holds which name, and carries what two pages say to each other. No WebRTC, no introducing, no relay. What a house is, room.js still decides, in the page of whoever keeps it.
//   words (text, JSON)      page -> server                                                        server -> page
//     {o: name, q, hi}      I am findable under this name (hi: who is inside, a few words)         {q, ok} | {q, no: 'taken' | 'busy'}
//     {u: name, hi}         those words have changed        {c: name}  not any more
//     {w: [names], q, hi}   who of these is there? (hi: who asks; the holders are told)            {q, w: [[name, hi], ...]}      to a holder: {k: name, hi}
//     {d: name, q, hi}      a line to him                                                          {q, n: line} | {q, no: 'gone'}  to him: {in: line, id: name, hi}
//     {h: line}             hung up                                                                {h: line}
//     {s: house, q}         what the house remembers (records)                                     {q, s: {key: value}}            {p: [house, key, value]}  remember this
//     {t: number}           still there?                                                           {t: number}
//   a line (bytes): [kind, line as four bytes, ...]  kind 0 in order and sure (JSON), 1 quick (text), 2 quick (bytes). A quick one is thrown away where his own connection is already full: the next place follows anyway.
// It listens on this machine only; Caddy stands before it with the certificate. It fetches its own new version (UPDATE) and starts it when nobody is connected (run.sh: a version that doesn't stand up is put away).
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process'), { WebSocketServer } = require('ws');
const VERSION = 1, E = process.env, PORT = +E.PORT || 8080, DATA = E.DATA || '', FROM = (E.ORIGINS || 'https://akibaki123.github.io').split(','), UPDATE = E.UPDATE || '';
const M = { PAGES: 120, HERE: 24, NAMES: 24, LINES: 60, WORD: 65536, MSG: 512 * 1024, RATE: 900, BYTES: 6e6, FULL: 48 * 1024, STUCK: 4e6, HOUSE: 200 * 1024, HOUSES: 400, PING: 5000 };   // pages at all, from one address; names, lines a page; letters a word, bytes a message; messages and bytes a second; bytes waiting for him: quick ones are dropped, he is given up; bytes a house remembers
const pages = new Set(), names = new Map(), lines = new Map(), okName = (s) => typeof s === 'string' && /^[\w~-]{3,80}$/.test(s), okKey = (s) => typeof s === 'string' && /^[\w.\/-]{2,80}$/.test(s), okHi = (h) => h == null || (typeof h === 'object' && JSON.stringify(h).length < 2000);
let lineN = 1, lastAt = Date.now();

// what the houses remember: { house: { at, k: { key: value } } }, one file, written a little after a change and when it stops
let kept = {}, dirty = false; const file = DATA && path.join(DATA, 'houses.json');
if (file) try { kept = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { try { kept = JSON.parse(fs.readFileSync(file + '.old', 'utf8')); } catch { kept = {}; } }
function write() { if (!dirty || !file) return; dirty = false; try { fs.writeFileSync(file + '.new', JSON.stringify(kept)); if (fs.existsSync(file)) fs.renameSync(file, file + '.old'); fs.renameSync(file + '.new', file); } catch (e) { console.error('not written', e.message); } }
setInterval(write, 5000).unref();
function remember(house, key, v) {
  const had = kept[house]; if (!had && Object.keys(kept).length >= M.HOUSES) { const old = Object.keys(kept).sort((a, b) => kept[a].at - kept[b].at)[0]; delete kept[old]; }
  const H = had || { at: 0, k: {} }, was = H.k[key]; H.k[key] = v; if (JSON.stringify(H.k).length > M.HOUSE) { if (was === undefined) delete H.k[key]; else H.k[key] = was; return; } H.at = Date.now(); kept[house] = H; dirty = true;
}

const web = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'no-store' }); r.end(`Igraonica: server radi (${VERSION}).\nU igri: ${pages.size}\n`); });
const wss = new WebSocketServer({ server: web, maxPayload: M.MSG, perMessageDeflate: false, verifyClient: ({ origin, req }) => pages.size < M.PAGES && (FROM.includes(origin) || FROM.includes('*')) && [...pages].filter((p) => p.ip === ipOf(req)).length < M.HERE });
const ipOf = (q) => String(q.headers['x-forwarded-for'] || q.socket.remoteAddress).split(',').pop().trim();
const say = (p, m) => { if (p.s.readyState === 1) p.s.send(JSON.stringify(m)); };
const other = (L, p) => (L.a === p ? L.b : L.b === p ? L.a : null);
function hang(n, by) { const L = lines.get(n); if (!L) return; lines.delete(n); for (const p of [L.a, L.b]) { p.lines.delete(n); if (p !== by) say(p, { h: n }); } }

wss.on('connection', (s, q) => {
  const p = { s, ip: ipOf(q), names: new Set(), lines: new Set(), alive: true, n: 0, b: 0 }; pages.add(p); s._socket.setNoDelay(true);
  s.on('pong', () => { p.alive = true; }); s.on('error', () => {});
  s.on('close', () => { pages.delete(p); lastAt = Date.now(); for (const n of p.names) if (names.get(n) && names.get(n).p === p) names.delete(n); for (const n of [...p.lines]) hang(n, p); });
  s.on('message', (d, bytes) => {
    p.alive = true; p.b += d.length; if (++p.n > M.RATE || p.b > M.BYTES) { s.close(1008, 'too much'); return; }
    if (bytes) {
      if (d.length < 5) return; const n = d.readUInt32BE(1), L = lines.get(n), o = L && other(L, p); if (!o || o.s.readyState !== 1) return; const w = o.s.bufferedAmount;
      if (d[0] && w > M.FULL) return; if (w > M.STUCK) { o.s.terminate(); return; } o.s.send(d, { binary: true }); return;
    }
    if (d.length > M.WORD * 4) return; let m; try { m = JSON.parse(d.toString()); } catch { return; } if (!m || typeof m !== 'object' || !okHi(m.hi)) return;
    if (m.t !== undefined) say(p, { t: m.t });
    else if (m.o !== undefined) { const h = names.get(m.o); if (!okName(m.o) || (h && h.p !== p)) say(p, { q: m.q, no: 'taken' }); else if (p.names.size >= M.NAMES) say(p, { q: m.q, no: 'busy' }); else { names.set(m.o, { p, hi: m.hi || null }); p.names.add(m.o); say(p, { q: m.q, ok: 1 }); } }
    else if (m.u !== undefined) { const h = names.get(m.u); if (h && h.p === p) h.hi = m.hi || null; }
    else if (m.c !== undefined) { const h = names.get(m.c); if (h && h.p === p) { names.delete(m.c); p.names.delete(m.c); } }
    else if (Array.isArray(m.w)) { const out = []; for (const id of m.w.slice(0, 40)) { const h = names.get(id); if (!h || h.p === p) continue; out.push([id, h.hi]); if (m.hi) say(h.p, { k: id, hi: m.hi }); } say(p, { q: m.q, w: out }); }
    else if (m.d !== undefined) { const h = names.get(m.d); if (!h || h.p === p || p.lines.size >= M.LINES || h.p.lines.size >= M.LINES) { say(p, { q: m.q, no: 'gone' }); return; } const n = lineN = (lineN % 0xfffffff0) + 1; lines.set(n, { a: p, b: h.p }); p.lines.add(n); h.p.lines.add(n); say(h.p, { in: n, id: m.d, hi: m.hi || null }); say(p, { q: m.q, n }); }
    else if (m.h !== undefined) { const L = lines.get(m.h); if (L && other(L, p)) hang(m.h, p); }
    else if (m.s !== undefined) say(p, { q: m.q, s: okName(m.s) && Object.hasOwn(kept, m.s) ? kept[m.s].k : {} });
    else if (Array.isArray(m.p)) { const [h, k, v] = m.p; if (okName(h) && okKey(k) && h !== '__proto__' && k !== '__proto__' && v !== undefined && d.length < M.WORD) remember(h, k, v); }
  });
});
setInterval(() => { for (const p of pages) { p.n = p.b = 0; } }, 1000).unref();
setInterval(() => { for (const p of pages) { if (!p.alive) { p.s.terminate(); continue; } p.alive = false; try { p.s.ping(); } catch { /* going */ } } }, M.PING).unref();   // (the browser itself answers a ping, a page behind another window too. Two without an answer: gone)

// a new version of this file: fetched, looked over, put beside it; it starts when nobody is here
const here = __filename, dir = path.dirname(here), next = path.join(dir, 'next.js'), bad = path.join(dir, 'bad.js'), read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
async function update() {
  if (!UPDATE) return; try {
    const r = await fetch(UPDATE, { cache: 'no-store', signal: AbortSignal.timeout(20000) }); if (!r.ok) return; const t = await r.text(); if (t.length < 1000 || t.length > 300000 || !t.startsWith("'use strict';") || t === read(here) || t === read(next) || t === read(bad)) return;
    const f = path.join(dir, 'check.js'); fs.writeFileSync(f, t); cp.execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); fs.renameSync(f, next); console.log('a new version is here; it starts when nobody is connected');
  } catch (e) { console.error('update:', e.message); }
}
let isNext = here === next; setTimeout(() => { if (isNext) try { fs.copyFileSync(next, path.join(dir, 'server.js')); fs.rmSync(path.join(dir, 'tried'), { force: true }); fs.rmSync(next); isNext = false; console.log('the new version stands'); } catch (e) { console.error(e.message); } }, +E.STAND || 30000).unref();
setInterval(update, +E.EVERY || 600000).unref(); setTimeout(update, 40000).unref();
setInterval(() => { if (!isNext && fs.existsSync(next) && !pages.size && Date.now() - lastAt > (+E.EMPTY || 60000)) { write(); process.exit(0); } }, 5000).unref();
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { write(); process.exit(0); });
web.listen(PORT, E.BIND || '127.0.0.1', () => console.log(`server ${VERSION} on ${web.address().port}`));
