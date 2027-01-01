// How the browsers in the house reach each other. A house is found under a few fixed names ("slots") made from its link, so the link never changes
// while the keeper does. Both kinds have the same two calls:
//   open(id, { onLink, hi, onHi })  be findable under id -> { close }. Throws 'taken' (somebody holds that name) or 'signal' (no way out just now)
//   find(ids, { ms, hi, onHi })     knock on all of them at once -> [{ id, link }], every one that opened (soon after the first)
// WHO KNOCKS IS KNOWN BEFORE THE LINE STANDS (31 Dec: "very fuzzy whos playing on what version"). The server that introduces two browsers carries a few words with the knock, so two homes that can't get a line to each
// other still learn each other's names: hi() -> what one says of himself (small), onHi(what the other said, id | null). Whoever holds the name answers the same way, by a message PeerJS throws away where nobody waits for it.
// A link is Mau Mau's: sendCtl(obj) in order and sure, sendRt(string | ArrayBuffer) quick and lossy, onCtl, onRt, onClose, congested(), close().
import { peerLib, wrapPeer, ICE, bcTransport, peerTransport } from '../../../mau-mau/src/net/transports.js';
import { packLink } from '../../../mau-mau/src/net/pack.js';

const rand = (n) => { let s = ''; while (s.length < n) s += Math.random().toString(36).slice(2); return s.slice(0, n); };
const SETTLE = 450; // ms after the first answer: another keeper may answer too
// ASK QUIETLY (1 Jan 01:44, him and D2 apart a whole night; both pages' own notes: five offers of D2's came, not one message after them, and no answer reached him). The free server that introduces two browsers hangs up on a page
// that sends too much at once. A knock used to be 24 offers in one go (twelve names, two lines each) and every address of each behind them, and on every failure again after a second. Mau Mau, two offers, got through between
// the same two homes. So: first one short word to each name ("ask", a message of PeerJS's own kind that it puts aside where nobody knows it), GAP apart; who keeps a house answers with his few words (hi); only to him lines are
// begun, two, and the relay is in them from the start (it is small too, 24 Dec: two lines a friend, never more). Everything a page says to that server goes through pace().
// A KNOCK GOES ON LISTENING: the answers may take seconds. find() gives back [] after its time, so he has a house to play in, and the knock stays on behind it for LATE more; a line that opens then comes through onLate.
const GAP = 130, NEXT = 2500, TRIES = 3, THERE = 12000, SIGNAL = 45000, LATE = 120000; // ms between two messages; before a line that failed is tried again, so many times
const clock = { at: 0 };   // (one for everything this page says to the server: the house's calls and the casino town's)
export function pace(peer, gap = () => GAP) { // -> { drop(f) }: what is still waiting and fits f is not said any more
  const S = peer.socket, send = S.send.bind(S), Q = []; let t = 0;
  const run = () => { t = 0; if (peer.destroyed || !Q.length) return; const now = Date.now(); if (peer.disconnected || now < clock.at) { t = setTimeout(run, peer.disconnected ? 500 : clock.at - now); return; } clock.at = now + gap(); send(Q.shift()); t = setTimeout(run, gap()); };
  S.send = (m) => { const c = m && m.payload && m.payload.candidate; if (c && /tcptype/.test(c.candidate || '')) return; Q.push(m); if (!t) run(); };   // (an address over TCP straight into a home: never of use, and every second message)
  return { drop(f) { for (let k = Q.length; k--;) if (f(Q[k])) Q.splice(k, 1); } };
}

export function peerLines({ sig = 0 } = {}) {
  const held = new Map();   // names asked for but not given yet: id -> { p, take }. The server may answer long after he stopped waiting: then the name is his all the same, and the next open() takes it (it used to stand there as somebody else's)
  const drop = (id) => { const h = held.get(id); if (!h) return; held.delete(id); h.p.then((x) => x.close(), () => {}); };
  const T = peerTransport({ sig }), opts = { config: sig ? { iceServers: [] } : ICE, debug: 0, ...(sig ? { host: 'localhost', port: sig, path: '/', secure: false } : {}) };
  // DOES THE RELAY ANSWER AT ALL? Known 5 s after a line was begun: his own page has an address there, or it hasn't. relay: null not known yet, true, false (who.js says it where a line doesn't open)
  const sniff = (c) => { if (!sig) setTimeout(() => { try { const q = c.peerConnection, d = q && q.signalingState !== 'closed' && q.localDescription; if (d && d.sdp) me.relay = /typ relay/.test(d.sdp); } catch { /* closed meanwhile */ } }, 5000); };
  // THE LAST TRIES, in a few words with no address in it, for a picture or a copied text (who.js): who knocked, s since it began, which kinds of way each side named, how far it got
  const kinds = (d) => { const L = d && d.sdp ? ['host', 'srflx', 'relay'].filter((k) => d.sdp.includes('typ ' + k)) : []; return d ? L.join('+') || 'none' : 'no answer'; }, log = [];
  const watch = (c, who) => { if (sig) return; const t0 = Date.now(), L = { who, c, t0, end: '' }; log.push(L); if (log.length > 6) log.shift(); c.on('iceStateChanged', (s) => { L.end += ` ${s}@${Math.round((Date.now() - t0) / 1000)}`; snap(L); }); c.on('open', () => { L.end += ` open@${Math.round((Date.now() - t0) / 1000)}`; }); for (const s of [3, 8, 20, 45, 90]) setTimeout(() => snap(L), s * 1000); };
  const snap = (L) => { try { const q = L.c.peerConnection; if (q && q.signalingState !== 'closed') L.say = `mine ${kinds(q.localDescription)}, his ${kinds(q.remoteDescription)}, ice ${q.iceConnectionState}`; } catch { /* closed */ } };
  let gap = GAP; const cut = () => { me.cut++; gap = Math.min(700, gap * 1.7); };   // (it hung up all the same: from now on slower)
  const far = new Set();   // knocks that go on behind him and know somebody is there
  const word = (m, kind) => { const p = m && m.payload; return p && p.hi && typeof p.hi === 'object' && typeof p.connectionId === 'string' && p.connectionId.startsWith(kind) ? p.hi : null; };
  const me = {
    kind: 'peer', quiet: 45, relay: null, wait: null, how: 0, cut: 0, diag: () => [`server cut ${me.cut} times`, ...log.map((L) => { snap(L); return `${L.who} ${Math.round((Date.now() - L.t0) / 1000)} s ago: ${L.say || 'nothing yet'};${L.end}`; })],   // (wait: s till somebody's answer came back through the server; how the last line ended: 1 no answer to it, 2 an answer but no line, 3 the line failed; cut: how often the server hung up)
    async open(id, { onLink, hi = null, onHi = null }) {
      const onPeer = (peer) => { if (!peer.socket || !peer.socket.on) return; pace(peer, () => gap); let was = false; peer.on('open', () => { was = true; }); peer.on('disconnected', () => { if (was && !peer.destroyed) cut(); }); peer.socket.on('message', (m) => { const h = word(m, 'ask-'); if (!h) return; if (hi) peer.socket.send({ type: 'CANDIDATE', dst: m.src, payload: { connectionId: 'hi-' + id, hi: hi() } }); if (onHi) onHi(h, null); }); };
      const onKnock = (c) => { if (c.label !== 'ctl') return; sniff(c); watch(c, 'he knocked'); };
      for (const k of [...held.keys()]) if (k !== id) drop(k);
      let h = held.get(id), t = 0; if (!h) { const wait = []; h = { onLink: null, take(f) { h.onLink = f; for (const L of wait.splice(0)) f(L); } }; h.p = T.host({ id, onPeer, onKnock, patience: LATE, onLink: (L) => { if (h.onLink) h.onLink(L); else wait.push(L); } }); held.set(id, h); h.p.catch(() => { if (held.get(id) === h) held.delete(id); }); }
      const slow = new Promise((_, no) => { t = setTimeout(() => no(new Error('signal')), 8000); });
      try { const x = await Promise.race([h.p, slow]); held.delete(id); setTimeout(() => h.take(onLink), 0); return x; }   // (the house stands first, then those who already wait come in)
      catch (err) { throw new Error(err && err.type === 'unavailable-id' ? 'taken' : 'signal'); } finally { clearTimeout(t); }
    },
    // light: only a look at who is there (onHi), no line is begun · same(h): may I go in with him? Somebody of another version is gone to only if nobody else answers, and not at all with other = false
    async find(ids, { ms = 9000, light = false, hi = () => ({}), onHi = () => {}, onLate = null, same = () => true, other = true } = {}) {
      const may = !!onLate && !light; if (may && far.size) return []; const Peer = await peerLib(); ids = ids.filter((id) => !held.has(id)); if (!ids.length) return [];   // (not at my own door)
      return new Promise((resolve, reject) => {
        const peer = new Peer(opts), P = pace(peer, () => gap), wait = new Set(ids), there = new Map(), key = {}, out = []; let over = false, away = false, kept = 0, going = null, tries = 0, pick = 0, rest = 0, back = 0, again = null, at = 0, lastC = null;
        const look = () => { const q = lastC && lastC.peerConnection; if (q) me.how = !q.remoteDescription ? 1 : q.iceConnectionState === 'failed' ? 3 : 2; };
        const bye = () => { if (--kept <= 0) try { peer.destroy(); } catch { /* gone */ } };
        const done = (err) => {
          if (over) return; if (!out.length) look(); if (may && !err && !away && !out.length && wait.size) { away = true; if (going) far.add(key); clearTimeout(timer); timer = setTimeout(() => done(), going ? LATE : LATE / 4); resolve([]); return; }
          over = true; far.delete(key); for (const t of [timer, pick, rest]) clearTimeout(t); if (!out.length) { try { peer.destroy(); } catch { /* gone */ } } if (away) { if (out.length) onLate(out.splice(0)); return; }
          if (err && !out.length) reject(err); else { if (out.length) for (const k of [...held.keys()]) drop(k); resolve(out); }
        };
        let timer = setTimeout(() => done(new Error('signal')), ms < 5000 ? ms : SIGNAL);
        const miss = (id) => { wait.delete(id); there.delete(id); if (going === id) { going = null; far.delete(key); } if (!wait.size) done(); else choose(false); };
        peer.on('error', (e) => {
          if (over) return; if (e.type === 'peer-unavailable') { const id = [...wait].find((x) => String(e.message).endsWith(x)); if (id) miss(id); return; }
          if (e.type === 'browser-incompatible') { done(new Error('browser')); return; }
          if (!['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) return; if (at) cut();
          if (!at || ++back > 4) { done(new Error('signal')); return; } setTimeout(() => { try { if (!over && peer.disconnected && !peer.destroyed) peer.reconnect(); } catch { done(new Error('signal')); } }, 1500 * back);   // (it hung up in the middle: the lines begun live on, he calls again)
        });
        const knock = (id) => {
          const token = rand(16), ctl = peer.connect(id, { label: 'ctl', reliable: true, serialization: 'json', metadata: { token } }), rt = peer.connect(id, { label: 'rt', reliable: false, serialization: 'raw', metadata: { token } });
          if (!ctl || !rt) { miss(id); return; } sniff(ctl); watch(ctl, 'I knocked'); lastC = ctl; tries++; let dead = false;
          const first = [], keep = (d) => first.push(d); ctl.on('data', keep);   // (his first word may come before the second line stands: it was lost, and both waited for nothing)
          const check = () => {
            if (dead || over || !ctl.open || !rt.open) return; dead = true; wait.delete(id); kept++; const link = packLink(wrapPeer(ctl, rt, bye)); ctl.off('data', keep); for (const d of first.splice(0)) ctl.emit('data', d); out.push({ id, link }); done();
          };
          const no = () => { if (dead || over) return; dead = true; look(); try { ctl.close(); rt.close(); } catch { /* gone */ } if (tries >= TRIES) miss(id); else setTimeout(() => { if (!over && going === id) knock(id); }, wait_); };
          again = () => { if (dead || over || (ctl.peerConnection && ctl.peerConnection.iceConnectionState === 'connected')) return; tries--; wait_ = 50; no(); }; let wait_ = NEXT;   // (the server hung up while the two were being introduced: what was on its way is lost, so once more at once)
          setTimeout(no, 30000); for (const c of [ctl, rt]) { c.on('open', check); c.on('error', no); c.on('close', no); c.on('iceStateChanged', (s) => { if (s === 'failed') no(); }); }
        };
        // of those who answered, the fullest house of my own version; somebody of another one only when nobody else is left to answer (last)
        const choose = (last) => {
          if (over || going || light) return; const L = [...there].filter(([, h]) => same(h) || (other && (last || there.size >= wait.size))).sort(([, a], [, b]) => same(b) - same(a) || (b.n || 0) - (a.n || 0)); if (!L.length) return;
          going = L[0][0]; tries = 0; P.drop((m) => String(m.payload && m.payload.connectionId).startsWith('ask-')); if (away) far.add(key); clearTimeout(timer); timer = setTimeout(() => done(), away ? LATE : THERE); knock(going);
        };
        if (peer.socket && peer.socket.on) peer.socket.on('message', (m) => {
          const h = word(m, 'hi-'); if (!h || over || !wait.has(m.src) || there.has(m.src)) return; if (h.id && h.id === hi().id) { miss(m.src); return; }   // (my own name, given late)
          me.wait = Math.round((Date.now() - at) / 100) / 10; onHi(h, m.src); there.set(m.src, h); if (light) { miss(m.src); return; } clearTimeout(pick); pick = setTimeout(() => choose(false), 300);
        });
        peer.on('open', () => {
          const ask = () => { for (const id of wait) if (!there.has(id)) peer.socket.send({ type: 'CANDIDATE', dst: id, payload: { connectionId: 'ask-' + peer.id, hi: hi() } }); };
          if (over) return; if (at) { if (!going) ask(); else if (again) again(); return; } at = Date.now(); clearTimeout(timer); timer = setTimeout(() => done(), ms); ask();
          rest = setTimeout(() => choose(true), Math.min(4500, ms / 2));
        });
      });
    },
  }; return me;
}

// tabs of one browser (tests: ?net=bc&delay=<ms>). A name is held by a browser lock, which goes with the tab however it ends
export function bcLines(o = {}) {
  const T = bcTransport(o), L = navigator.locks;
  return {
    kind: 'bc', quiet: 45,
    open(id, { onLink, hi = null, onHi = null }) {
      return new Promise((resolve, reject) => {
        L.request('place-line-' + id, { ifAvailable: true }, (lock) => {
          if (!lock) { reject(new Error('taken')); return; }
          return new Promise((free) => { const C = new BroadcastChannel('place-hi-' + id); C.onmessage = (e) => { const m = e.data; if (!m || !m.ask) return; if (hi) C.postMessage({ to: m.ask, hi: hi() }); if (onHi) onHi(m.hi, null); }; T.host({ id, onLink }).then((h) => resolve({ id, close() { h.close(); C.close(); free(); } }), (e) => { free(); reject(e); }); });
        }).catch(reject);
      });
    },
    async find(ids, { ms = 15000, hi = null, onHi = null } = {}) {
      const q = await L.query(), there = new Set(q.held.map((x) => x.name)), out = [];
      await Promise.all(ids.filter((id) => there.has('place-line-' + id)).map(async (id) => { if (hi) { const C = new BroadcastChannel('place-hi-' + id), me = rand(8); C.onmessage = (e) => { if (e.data && e.data.to === me && onHi) onHi(e.data.hi, id); }; C.postMessage({ ask: me, hi: hi() }); setTimeout(() => C.close(), 1500); } if (o.shut && o.shut()) return; try { out.push({ id, link: await T.join(id, { timeoutMs: ms }) }); } catch { /* it went meanwhile */ } }));
      return out;
    },
  };
}
// nobody else can come (the private test page, or ?solo): the house works, alone
export const noLines = () => ({ kind: 'none', async open(id) { return { id, close() {} }; }, async find() { return []; } });
