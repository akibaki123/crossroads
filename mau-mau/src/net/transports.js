// The ways a host and friends reach each other (copied from air hockey's src/net/transports.js, 16 Dec;
// only the table ids and channel names changed). See session.js.
// - peer:     WebRTC data channels through PeerJS (browser; vendored, loaded only when used)
// - bc:       a BroadcastChannel between tabs of one browser (local test: ?net=bc&delay=<ms>)
// Every link is given out through packLink (pack.js): a state goes over the wire as what changed since the last one.
// - loopback: in-memory, on a clock the caller steps (the check, in Node)
// Only the loopback may be touched in Node: the others reach for window only when called.

import { packLink } from './pack.js';
import { wire, wireTransport, serverAt } from './wire.js';

const rand = (n = 10) => { let s = ''; while (s.length < n) s += Math.random().toString(36).slice(2); return s.slice(0, n); };

// ---------------------------------------------------------------------------------------------
// PeerJS. Its free public signalling server (0.peerjs.com) only introduces the two browsers;
// the game itself goes browser to browser. For getting through home routers PeerJS 1.5.5 brings
// one STUN server (Google's) and the PeerJS project's free TURN relay (eu-0 / us-0.turn.peerjs.com,
// shared credentials): written out here so it's plain what is used.
export const ICE = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    // ExpressTURN's free relay (Akiman's free account, 1 TB a month; 16 Dec): the one that gets a
    // friend in when the two home networks block a direct connection. Checked in his Chrome: it
    // hands out relay addresses; PeerJS's own free relay (below, kept as a spare) gave none.
    { urls: ['turn:free.expressturn.com:3478?transport=udp', 'turn:free.expressturn.com:3478?transport=tcp'], username: '000000002112794221', credential: 'RoDuZvXZ9n6cl0Vbk/5s3T9QEC8=' },
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
  ],
  sdpSemantics: 'unified-plan',
};
export async function peerLib() {
  if (!globalThis.peerjs) await import('peerjs'); // the import map points this at vendor/peerjs/peerjs.min.js
  if (!globalThis.peerjs) throw new Error('PeerJS did not load');
  return globalThis.peerjs.Peer;
}
// A BIG WORD GOES IN PIECES (24 Dec, him and a friend: "samo malo · MAU MAU" for ever on whoever sat down second). PeerJS refuses a message of 16300 bytes or more on this channel and calls it an error of the
// line, which ended it: a picture of his own in a frame (up to 120 KB), or the whole table deep into a long deal. The channel keeps the order, so the pieces are simply put together again.
export const PIECE = 7000; // letters, all plain ones (the rest written as \uXXXX); inside a message of their own a quote or a backslash takes two, so a piece is at most 14 KB
export function cut(m) {
  const s = JSON.stringify(m); if (s === undefined || s.length < 5000) return [m]; const a = s.replace(/[^\x20-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); if (a.length <= PIECE * 2) return [m];
  const n = Math.ceil(a.length / PIECE); return Array.from({ length: n }, (_, i) => ({ t: '~', i, n, d: a.slice(i * PIECE, (i + 1) * PIECE) }));
}
export function joiner() { // -> a function: a piece in, null out until the last one; anything else goes straight through
  let got = [];
  return (m) => {
    if (!m || m.t !== '~') return m; if (m.i === 0) got = []; if (m.i !== got.length || !(m.n <= 400) || typeof m.d !== 'string') { got = []; return null; }
    got.push(m.d); if (got.length < m.n) return null; const s = got.join(''); got = []; try { return JSON.parse(s); } catch { return null; }
  };
}
export function wrapPeer(ctl, rt, after = null) {
  const whole = joiner();
  const L = {
    onCtl: null, onRt: null, onClose: null, closed: false,
    sendCtl(m) { if (!L.closed && ctl.open) try { for (const p of cut(m)) ctl.send(p); } catch { gone(); } },
    sendRt(b) { if (!L.closed && rt.open) try { rt.send(b); } catch { gone(); } },
    congested() { const dc = rt.dataChannel; return !!dc && dc.bufferedAmount > 64 * 1024; },
    close() { if (L.closed) return; L.closed = true; tell(); setTimeout(() => { try { ctl.close(); rt.close(); } catch { /* gone */ } if (after) after(); }, 500); }, // (a goodbye still on its way gets out first: closing at once drops it)
  };
  let told = false, dTimer = 0;
  const tell = () => { if (told) return; told = true; if (L.onClose) L.onClose(); };
  const gone = () => { L.closed = true; tell(); if (after) setTimeout(after, 0); };
  ctl.on('data', (d) => { const m = whole(d); if (m != null && L.onCtl) L.onCtl(m); });
  rt.on('data', (d) => { if (L.onRt) L.onRt(d); });
  for (const c of [ctl, rt]) {
    c.on('close', gone); c.on('error', gone);
    // the network went quiet: 4 s without coming back counts as gone (a bot takes the seat)
    c.on('iceStateChanged', (s) => {
      if (s === 'failed' || s === 'closed') gone();
      else if (s === 'disconnected') { clearTimeout(dTimer); dTimer = setTimeout(() => { const pc = c.peerConnection; if (!pc || pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed') gone(); }, 4000); }
    });
  }
  return L;
}
// (sig: a test's own signalling server on this machine, ?sig=<port>: test/peer-line.mjs plays the real WebRTC way without the internet)
export function peerTransport({ sig = 0 } = {}) {
  const opts = { config: sig ? { iceServers: [] } : ICE, debug: 1, ...(sig ? { host: 'localhost', port: sig, path: '/', secure: false } : {}) };
  return {
    kind: 'peer',
    // Opens the table: resolves with its id once the signalling server has it.
    async host({ onLink, onStatus, onKnock = null, onPeer = null, patience = 30000, id = 'maumau-' + rand(12) }) { // (id: the same table opened again after the host's page was refreshed)
      const Peer = await peerLib();
      return new Promise((resolve, reject) => {
        const peer = new Peer(id, opts); if (onPeer) onPeer(peer);
        const pend = new Map();
        let opened = false;
        peer.on('open', () => { opened = true; if (onStatus) onStatus('open'); resolve({ id, close: () => peer.destroy() }); });
        peer.on('connection', (c) => {
          if (onKnock) onKnock(c, peer); // (somebody knocks; whether his line will open isn't known yet: the house's door/lines.js)
          const tok = c.metadata && c.metadata.token;
          if (typeof tok !== 'string') { c.close(); return; }
          let p = pend.get(tok);
          if (!p) { p = { done: false }; pend.set(tok, p); setTimeout(() => { if (!p.done) { pend.delete(tok); try { p.ctl && p.ctl.close(); p.rt && p.rt.close(); } catch { /* */ } } }, patience); }
          p[c.label === 'rt' ? 'rt' : 'ctl'] = c;
          c.on('open', () => { if (!p.done && p.ctl && p.rt && p.ctl.open && p.rt.open) { p.done = true; pend.delete(tok); onLink(packLink(wrapPeer(p.ctl, p.rt))); } });
        });
        // lost the signalling server: friends already in keep playing; new ones can't join until it's back
        peer.on('disconnected', () => { if (onStatus) onStatus('signal-lost'); setTimeout(() => { if (!peer.destroyed) peer.reconnect(); }, 2000); });
        peer.on('error', (e) => { if (!opened) reject(e); else if (onStatus) onStatus(e.type || 'error'); });
      });
    },
    // Joins a table: resolves with the link once both channels are open; rejects with a plain reason.
    async join(hostId, { timeoutMs = 15000 } = {}) {
      const Peer = await peerLib();
      return new Promise((resolve, reject) => {
        const peer = new Peer(opts);
        let done = false;
        const fail = (why) => { if (done) return; done = true; try { peer.destroy(); } catch { /* */ } reject(new Error(why)); };
        const timer = setTimeout(() => fail('timeout'), timeoutMs);
        peer.on('error', (e) => fail(e.type === 'peer-unavailable' ? 'gone' : e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' || e.type === 'socket-closed' ? 'signal' : e.type === 'browser-incompatible' ? 'browser' : 'webrtc'));
        peer.on('open', () => {
          const token = rand(16);
          const ctl = peer.connect(hostId, { label: 'ctl', reliable: true, serialization: 'json', metadata: { token } });
          const rt = peer.connect(hostId, { label: 'rt', reliable: false, serialization: 'raw', metadata: { token } });
          const check = () => { if (!done && ctl.open && rt.open) { done = true; clearTimeout(timer); resolve(packLink(wrapPeer(ctl, rt, () => { try { peer.destroy(); } catch { /* gone */ } }))); } };
          for (const c of [ctl, rt]) { c.on('open', check); c.on('error', () => fail('webrtc')); c.on('iceStateChanged', (s) => { if (s === 'failed') fail('ice'); }); }
        });
      });
    },
  };
}

// A table inside the house (games/place): the house gives the way, its own server, where there is one (wire.js); a table there is called w-... Alone in a page (`alone`: Mau Mau's own link), the page asks the server itself.
// Where there is none, or it doesn't answer: `old`.
let T = null, W = null;
export function inHouse(old, alone = false) {
  let H = null; try { H = window.parent !== window && window.parent.placeTable; } catch { /* another site's frame */ }
  if (typeof H !== 'function') { if (!alone || window.parent !== window) return old; H = async () => { const urls = await serverAt(new URL('../../../server/address.json', import.meta.url)); if (!urls.length) return null; const w = wire(urls).start(); if (!await w.ready(6000)) { w.end(); return null; } W = w; return wireTransport(w); }; }
  const own = async () => { const t = T || (T = Promise.resolve(H()).then((x) => { if (x) addEventListener('pagehide', () => x.end()); return x; })); let x = null; try { x = await t; } catch { /* none */ } if (!x && T === t) T = null; return x; }, other = (o) => old.host(/^w-/.test(o.id || '') ? { ...o, id: undefined } : o);
  return { kind: old.kind, async host(o) { const t = await own(); if (!t) return other(o); try { return await t.host(o); } catch (e) { if (!alone) throw e; return other(o); } }, async join(id, o) { if (!/^w-/.test(String(id))) return old.join(id, o); const t = await own(); if (!t) throw new Error('signal'); return t.join(id, o); } };
}
export const ownLine = () => (W ? { up: W.up, ping: W.ping, cuts: W.cuts } : null);   // (this page's own socket to the server, for the list on Tab)

// ---------------------------------------------------------------------------------------------
// BroadcastChannel: host and friends as tabs of one browser (the local test). delayMs is one way.
export function bcTransport({ delayMs = 0, jitterMs = 0, loss = 0 } = {}) {
  function mkLink(ch, me, other) {
    const L = {
      onCtl: null, onRt: null, onClose: null, closed: false,
      sendCtl(m) { send({ k: 'ctl', d: m }); }, sendRt(b) { send({ k: 'rt', d: b }); },
      close() { if (L.closed) return; send({ k: 'close' }); L.closed = true; },
    };
    // posted at once (a page that's closing still gets its goodbye out); the delay is on the receiving side
    function send(o) { if (L.closed || L.dead) return; o.to = other; o.from = me; ch.postMessage(o); }
    return L;
  }
  // the line: a delay with a tail of late ones (jitterMs), and messages lost. On the ordered channel a lost one comes a round trip later and holds the
  // ones behind it (as the real one does); on the hands' channel it never comes and nothing waits for it
  const lag = () => delayMs + jitterMs * Math.min(3, -Math.log(1 - Math.random()) * 0.6);
  function deliver(L, m) {
    if (!(delayMs > 0 || jitterMs > 0 || loss > 0)) return deliverNow(L, m);
    if (L.dead) return; // (tests: window.__mm cuts a line without a word)
    if (m.k === 'rt') { if (Math.random() >= loss) setTimeout(() => deliverNow(L, m), lag()); return; }
    let d = lag(); while (Math.random() < loss) d += 2 * delayMs + 100;
    const q = L.q || (L.q = []); L.due = Math.max(L.due || 0, performance.now() + d); q.push(m);
    setTimeout(() => { if (q.length) deliverNow(L, q.shift()); }, L.due - performance.now());
  }
  function deliverNow(L, m) {
    if (L.dead) return;
    if (m.k === 'ctl') { if (L.onCtl) L.onCtl(m.d); }
    else if (m.k === 'rt') { if (L.onRt) L.onRt(m.d); }
    else if (m.k === 'close' && !L.closed) { L.closed = true; if (L.onClose) L.onClose(); }
  }
  return {
    kind: 'bc',
    async host({ onLink, id = 'local-' + rand(8) }) {
      const ch = new BroadcastChannel('maumau-' + id), links = new Map();
      ch.onmessage = (ev) => {
        const m = ev.data; if (!m || m.to !== 'host') return;
        let L = links.get(m.from);
        if (m.k === 'open') { if (!L) { L = mkLink(ch, 'host', m.from); links.set(m.from, L); ch.postMessage({ to: m.from, from: 'host', k: 'ok' }); onLink(packLink(L)); } return; }
        if (L) deliver(L, m);
      };
      return { id, close: () => ch.close() };
    },
    async join(id, { timeoutMs = 15000 } = {}) { // (15 s as PeerJS: a loaded 2-core test machine stalls a 3D page 2 s at a time, measured 20 Dec)
      const me = 'f' + rand(8), ch = new BroadcastChannel('maumau-' + id), L = mkLink(ch, me, 'host');
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('gone')), timeoutMs);
        ch.onmessage = (ev) => { const m = ev.data; if (!m || m.to !== me) return; if (m.k === 'ok') { clearTimeout(timer); resolve(packLink(L)); } else deliver(L, m); };
        ch.postMessage({ to: 'host', from: me, k: 'open' });
      });
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Loopback: in memory, on a clock the caller provides ({ now(), later(ms, fn) }). One-way delay
// delayMs; messages sent at the same moment arrive in the order sent. Counts what it carries.
export function loopTransport({ clock, delayMs = 0 }) {
  const tables = new Map();
  function pair() {
    const mk = () => ({ onCtl: null, onRt: null, onClose: null, closed: false, peer: null, bytes: 0, rtSent: 0 });
    const A = mk(), B = mk(); A.peer = B; B.peer = A;
    for (const L of [A, B]) {
      L.sendCtl = (m) => { if (L.closed) return; const d = JSON.parse(JSON.stringify(m)); clock.later(delayMs, () => { if (!L.peer.closed && L.peer.onCtl) L.peer.onCtl(d); }); };
      L.sendRt = (b) => { if (L.closed) return; const d = b.slice(0); L.bytes += d.byteLength; L.rtSent++; clock.later(delayMs, () => { if (!L.peer.closed && L.peer.onRt) L.peer.onRt(d); }); };
      L.close = () => { if (L.closed) return; L.closed = true; clock.later(delayMs, () => { if (!L.peer.closed) { L.peer.closed = true; if (L.peer.onClose) L.peer.onClose(); } }); };
    }
    return [A, B];
  }
  return {
    kind: 'loop',
    hostNow({ onLink }) { const id = 'loop-' + rand(6); tables.set(id, onLink); return { id, close: () => tables.delete(id) }; },
    async host(o) { return this.hostNow(o); },
    joinNow(id) { const onLink = tables.get(id); if (!onLink) throw new Error('gone'); const [a, b] = pair().map(packLink); onLink(a); return b; },
    async join(id) { return this.joinNow(id); },
  };
}
// A clock the check steps by hand.
export function manualClock() {
  let t = 0, n = 0;
  const q = [];
  return {
    now: () => t,
    later(ms, fn) {
      const e = { at: t + ms, n: n++, fn };
      let lo = 0, hi = q.length; // keep q sorted by (at, n)
      while (lo < hi) { const mid = (lo + hi) >> 1; if (q[mid].at < e.at || (q[mid].at === e.at && q[mid].n < e.n)) lo = mid + 1; else hi = mid; }
      q.splice(lo, 0, e);
    },
    advance(to) { while (q.length && q[0].at <= to) { const e = q.shift(); t = Math.max(t, e.at); e.fn(); } t = Math.max(t, to); },
    pending: () => q.length,
  };
}
