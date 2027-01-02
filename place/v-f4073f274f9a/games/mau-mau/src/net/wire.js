// The house's own server (server/server.js, 1 Jan 2027): one secure web socket a page, everything goes through it. Here: the socket, and the table made of it (transports.js: host, join). What a house makes of it: place/src/door/wire.js.
// A link is the same as everywhere: sendCtl, sendRt, onCtl, onRt, onClose, congested, close.
import { packLink } from './pack.js';
export const TALK = { UP: 7000, ASK: 6000, BEAT: 4000, DEAD: 12000, HI: 1500 };   // ms: the socket opens; one answer; "still there?"; without a word: it is dead; my few words looked at again
const bytesOf = (s) => new TextEncoder().encode(s), textOf = (b) => new TextDecoder().decode(b);

// one page's socket: it comes back by itself, to the first of its addresses that answers. urls: [] or a function that gives them
export function wire(urls, { WS = globalThis.WebSocket } = {}) {
  let s = null, up = false, q = 0, k = 0, back = 500, beat = 0, heardAt = 0, closed = false, wait = []; const asks = new Map(), links = new Map(), held = new Map(), W = { ping: null, cuts: 0, get up() { return up; } };
  const text = (m) => { if (up) s.send(JSON.stringify(m)); };
  const ask = (m) => new Promise((res, rej) => { if (!up) { rej(new Error('signal')); return; } const n = ++q, t = setTimeout(() => { asks.delete(n); rej(new Error('signal')); }, TALK.ASK); asks.set(n, { res(a) { clearTimeout(t); res(a); }, rej(e) { clearTimeout(t); rej(e); } }); text({ ...m, q: n }); });
  const ready = (ms = TALK.UP) => (up ? Promise.resolve(true) : new Promise((res) => { const f = (v) => { clearTimeout(t); res(v); }, t = setTimeout(() => { wait = wait.filter((x) => x !== f); res(false); }, ms); wait.push(f); }));
  function link(n) {
    const send = (kind, b) => { const u = new Uint8Array(5 + b.length); u[0] = kind; new DataView(u.buffer).setUint32(1, n); u.set(b, 5); s.send(u); };
    const L = { onCtl: null, onRt: null, onClose: null, closed: false,
      sendCtl(m) { if (!L.closed && up) { const t = JSON.stringify(m); if (t !== undefined) send(0, bytesOf(t)); } },
      sendRt(b) { if (L.closed || !up || s.bufferedAmount > 48 * 1024) return; if (typeof b === 'string') send(1, bytesOf(b)); else if (ArrayBuffer.isView(b)) send(2, new Uint8Array(b.buffer, b.byteOffset, b.byteLength)); else if (Object.prototype.toString.call(b) === '[object ArrayBuffer]') send(2, new Uint8Array(b)); },   // (a table's page is another window: its ArrayBuffer is not mine),
      congested: () => !up || s.bufferedAmount > 32 * 1024,
      close() { if (L.closed) return; L.closed = true; links.delete(n); text({ h: n }); if (L.onClose) L.onClose(); } };
    L.gone = () => { if (L.closed) return; L.closed = true; links.delete(n); if (L.onClose) L.onClose(); }; links.set(n, L); return packLink(L);
  }
  function down() {
    if (!s) return; const o = s; s = null; o.onopen = o.onmessage = o.onclose = o.onerror = null; try { o.close(); } catch { /* gone */ } clearInterval(beat); if (up) W.cuts++; else k++; up = false; for (const a of asks.values()) a.rej(new Error('signal')); asks.clear(); for (const L of [...links.values()]) L.gone();
    if (!closed) { setTimeout(go, back * (0.7 + Math.random() * 0.6)); back = Math.min(5000, back * 2); }
  }
  async function claim(id, h) { // a name of mine, said again after the socket was away
    try { const a = await ask({ o: id, hi: h.say() }); h.on = !!a.ok; if (!a.ok && held.get(id) === h) { if (h.taken) h.taken(); setTimeout(() => { if (held.get(id) === h && !h.on) claim(id, h); }, 3000); } } catch { /* the next time it is up */ }
  }
  async function go() {
    if (s || closed) return; let U = []; try { U = typeof urls === 'function' ? await urls() : urls; } catch { /* asked again */ } if (!U || !U.length || s || closed) return;
    try { s = new WS(U[k % U.length]); } catch { k++; setTimeout(go, back); back = Math.min(5000, back * 2); return; } s.binaryType = 'arraybuffer'; const mine = s, late = setTimeout(() => { if (s === mine && !up) down(); }, TALK.UP);
    s.onclose = s.onerror = () => { clearTimeout(late); if (s === mine) down(); };
    s.onopen = () => { clearTimeout(late); up = true; back = 500; heardAt = Date.now(); for (const [id, h] of held) claim(id, h); for (const f of wait.splice(0)) f(true); let n = 0, was = Date.now();
      beat = setInterval(() => { const t = Date.now(); if (t - was > 9000) heardAt = t; was = t; if (t - heardAt > TALK.DEAD) { down(); return; } text({ t }); n++; }, TALK.BEAT); text({ t: Date.now() }); };   // (a page behind another window gets a turn once a minute: that silence is its own)
    s.onmessage = (e) => {
      heardAt = Date.now(); if (typeof e.data !== 'string') { const b = new Uint8Array(e.data), L = b.length > 4 && links.get(new DataView(e.data).getUint32(1)); if (!L) return; const d = e.data.slice(5); if (b[0] === 0) { let m; try { m = JSON.parse(textOf(d)); } catch { return; } if (L.onCtl) L.onCtl(m); } else if (L.onRt) L.onRt(b[0] === 1 ? textOf(d) : d); return; }
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t !== undefined) { const r = Date.now() - m.t; W.ping = W.ping == null ? r : Math.round(W.ping * 0.7 + r * 0.3); }
      else if (m.q !== undefined) { const a = asks.get(m.q); if (!a) { if (m.n) text({ h: m.n }); return; } asks.delete(m.q); if (m.n) m.link = link(m.n); a.res(m); }
      else if (m.in !== undefined) { const h = held.get(m.id); if (!h) { text({ h: m.in }); return; } const L = link(m.in); if (h.onHi && m.hi) h.onHi(m.hi); h.onLink(L); }
      else if (m.k !== undefined) { const h = held.get(m.k); if (h && h.onHi) h.onHi(m.hi); }
      else if (m.h !== undefined) { const L = links.get(m.h); if (L) L.gone(); }
    };
  }
  const look = setInterval(() => { for (const [id, h] of held) if (h.on) h.say(true); }, TALK.HI); if (look.unref) look.unref();
  return Object.assign(W, {
    start() { go(); return W; }, ready, ask, text, held,
    async open(id, { onLink, hi = null, onHi = null, taken = null }) {
      if (!await ready()) throw new Error('signal'); let was = ''; const h = { onLink, onHi, taken, on: false, say(tell) { const v = hi ? hi() : null, j = JSON.stringify(v); if (tell && j !== was) text({ u: id, hi: v }); was = j; return v; } }; held.set(id, h);
      let a; try { a = await ask({ o: id, hi: h.say() }); } catch (e) { held.delete(id); text({ c: id }); throw e; } if (!a.ok) { held.delete(id); throw new Error('taken'); } h.on = true;
      return { id, close() { if (held.get(id) !== h) return; held.delete(id); text({ c: id }); } };
    },
    async dial(id, hi = null) { const a = await ask({ d: id, hi }); if (!a.link) throw new Error('gone'); return a.link; },
    end() { closed = true; clearInterval(look); down(); },
  });
}

// WHERE THE SERVER IS: <public folder>/server/address.json, { "urls": ["wss://..."] }, outside every build, so a new address needs no new version. No such file, or an empty list: no server, everything as it was before it. On this machine: ?srv=ws://localhost:<port>
export async function serverAt(url) {
  if (/^(localhost|127\.)/.test(location.hostname)) { const u = new URLSearchParams(location.search).get('srv'); return u && /^ws:\/\/(localhost|127\.0\.0\.1):\d+\/?$/.test(u) ? [u] : []; }
  for (let n = 0; n < 3; n++) try { const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) }); if (r.status === 404) return []; if (r.ok) { const j = await r.json(); return (Array.isArray(j.urls) ? j.urls : []).filter((u) => /^wss:\/\/[a-z0-9.-]+\/?$/.test(u)).slice(0, 4); } } catch { /* once more */ }
  return [];
}

// what a game's table asks for (host, join). A table on the server is called w-..., so nobody knocks at the wrong door
const rand = (n) => { let s = ''; while (s.length < n) s += Math.random().toString(36).slice(2); return s.slice(0, n); };
export const ofWire = (id) => /^w-/.test(String(id));
export function wireTransport(W) {
  return {
    kind: 'wire', end: () => W.end(),
    async host({ onLink, onStatus = null, id = null }) { const name = ofWire(id) ? id : 'w-' + rand(14); let a = null; for (let n = 0; !a; n++) try { a = await W.open(name, { onLink }); } catch (e) { if (e.message !== 'taken' || n > 6) throw e; await new Promise((r) => setTimeout(r, 700)); } if (onStatus) onStatus('open'); return a; },   // (taken: his own page before the refresh, a moment ago)
    async join(id, { timeoutMs = 15000 } = {}) { const end = Date.now() + timeoutMs; if (!await W.ready(timeoutMs)) throw new Error('signal'); for (;;) try { return await W.dial(id); } catch (e) { if (Date.now() + 800 > end) throw e; await new Promise((r) => setTimeout(r, 700)); } },
  };
}
