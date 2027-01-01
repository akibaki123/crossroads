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
// THE RELAY IS SMALL (24 Dec, him and a friend each alone in one house): the free one carries only so many lines at once for the whole game, and a line that is dropped before it stands may stay counted for minutes. A knock
// asks up to twelve names, two lines each, again every 25 s while somebody is alone: with the relay in every one of them the game used it up by itself, and two homes that need it could never meet. So: a knock goes
// without the relay, and only a name that is there but hasn't opened by itself after RELAY gets a second try through it. (Who keeps the house answers with the relay anyway: there is one of him.)
// ONLY WHO IS THERE (1 Jan, him and D2: "D2 je tu, ali veza ne prolazi"): that second try went to every name nobody had said no for yet, and the server says no only after some 5 s, so it was 22 to 24 lines for one friend.
// Now it goes to those who answered with their few words (hi): 2 lines a friend. And the time is counted from when the introducing server has let him in (on a bad day it takes many seconds, and the knock was over before it
// began), and somebody who is there gets THERE for his line to open.
// A KNOCK GOES ON LISTENING (1 Jan 01:07, D2's page said nothing while mine said "D2 je tu"): with a server that takes seconds for every message the answer came back after the one who knocked had hung up, every time. Now find()
// gives back [] after its time as before, so he has a house to play in, and the knock stays on behind it for LATE more; a line that opens then comes through onLate. While somebody is known to be there no new knock is begun.
const RELAY = 1300, THERE = 12000, SIGNAL = 45000, LATE = 120000; // ms
export const DIRECT = { ...ICE, iceServers: ICE.iceServers.filter((s) => ![].concat(s.urls).some((u) => /^turns?:/.test(u))) };

export function peerLines({ sig = 0 } = {}) {
  const held = new Map();   // names asked for but not given yet: id -> { p, take }. The server may answer long after he stopped waiting: then the name is his all the same, and the next open() takes it (it used to stand there as somebody else's)
  const drop = (id) => { const h = held.get(id); if (!h) return; held.delete(id); h.p.then((x) => x.close(), () => {}); };
  const T = peerTransport({ sig }), opts = { config: sig ? { iceServers: [] } : ICE, debug: 0, ...(sig ? { host: 'localhost', port: sig, path: '/', secure: false } : {}) };
  // DOES THE RELAY ANSWER AT ALL? Known 5 s after a line that may use it was begun: his own page has an address there, or it hasn't. relay: null not known yet, true, false (who.js says it where a line doesn't open)
  const sniff = (c) => { if (!sig) setTimeout(() => { try { const q = c.peerConnection, d = q && q.signalingState !== 'closed' && q.localDescription; if (d && d.sdp) me.relay = /typ relay/.test(d.sdp); } catch { /* closed meanwhile */ } }, 5000); };
  // THE LAST TRY, in a few words with no address in it, for a picture or a copied text (who.js): who knocked, s since it began, which kinds of way each side named, how far it got
  const kinds = (d) => { const L = d && d.sdp ? ['host', 'srflx', 'relay'].filter((k) => d.sdp.includes('typ ' + k)) : []; return d ? L.join('+') || 'none' : 'no answer'; }, log = [];
  const watch = (c, who) => { if (sig) return; const t0 = Date.now(), L = { who, c, t0, end: '' }; log.push(L); if (log.length > 6) log.shift(); c.on('iceStateChanged', (s) => { L.end += ` ${s}@${Math.round((Date.now() - t0) / 1000)}`; snap(L); }); c.on('open', () => { L.end += ` open@${Math.round((Date.now() - t0) / 1000)}`; }); for (const s of [3, 8, 20, 45, 90]) setTimeout(() => snap(L), s * 1000); };
  const snap = (L) => { try { const q = L.c.peerConnection; if (q && q.signalingState !== 'closed') L.say = `mine ${kinds(q.localDescription)}, his ${kinds(q.remoteDescription)}, ice ${q.iceConnectionState}`; } catch { /* closed */ } };
  const far = new Set();   // knocks that go on behind him and know somebody is there
  const me = {
    kind: 'peer', quiet: 45, relay: null, wait: null, how: 0, diag: () => log.map((L) => { snap(L); return `${L.who} ${Math.round((Date.now() - L.t0) / 1000)} s ago: ${L.say || 'nothing yet'};${L.end}`; }),   // (wait: s till somebody's answer came back through the server; how the last try through the relay ended: 1 no answer to it, 2 an answer but no line, 3 the line failed)
    async open(id, { onLink, hi = null, onHi = null }) {
      const onKnock = (c, peer) => { const m = c.metadata; if (!m || c.label !== 'ctl' || !m.hi) return; if (hi) try { peer.socket.send({ type: 'CANDIDATE', dst: c.peer, payload: { connectionId: 'hi-' + m.token, hi: hi() } }); } catch { /* he learns it once he is in */ } if (onHi) onHi(m.hi, null); sniff(c); watch(c, 'he knocked'); };
      for (const k of [...held.keys()]) if (k !== id) drop(k);
      let h = held.get(id), t = 0; if (!h) { const wait = []; h = { onLink: null, take(f) { h.onLink = f; for (const L of wait.splice(0)) f(L); } }; h.p = T.host({ id, onKnock, patience: LATE, onLink: (L) => { if (h.onLink) h.onLink(L); else wait.push(L); } }); held.set(id, h); h.p.catch(() => { if (held.get(id) === h) held.delete(id); }); }
      const slow = new Promise((_, no) => { t = setTimeout(() => no(new Error('signal')), 8000); });
      try { const x = await Promise.race([h.p, slow]); held.delete(id); setTimeout(() => h.take(onLink), 0); return x; }   // (the house stands first, then those who already wait come in)
      catch (err) { throw new Error(err && err.type === 'unavailable-id' ? 'taken' : 'signal'); } finally { clearTimeout(t); }
    },
    async find(ids, { ms = 9000, light = false, hi = null, onHi = null, onLate = null } = {}) { // (light: only a look at who is there, never through the relay)
      const may = !!onLate && !light && !sig; if (may && far.size) return []; const Peer = await peerLib(); ids = ids.filter((id) => !held.has(id)); if (!ids.length) return [];   // (not at my own door)
      return new Promise((resolve, reject) => {
        const there = new Set(), tried = new Set(), peer = new Peer({ ...opts, config: sig ? opts.config : DIRECT }), out = [], wait = new Set(ids); let over = false, away = false, kept = 0, soon = 0, more = 0, at = 0, lastC = null; const key = {};
        const look = () => { const q = lastC && lastC.peerConnection; if (q) me.how = !q.remoteDescription ? 1 : q.iceConnectionState === 'failed' ? 3 : 2; };
        const bye = () => { if (--kept <= 0) try { peer.destroy(); } catch { /* gone */ } };
        const done = (err) => {
          if (over) return; if (!out.length) look(); if (may && !err && !away && !out.length && wait.size) { away = true; if (there.size) far.add(key); clearTimeout(timer); timer = setTimeout(() => done(), LATE); resolve([]); return; }
          over = true; far.delete(key); clearTimeout(timer); clearTimeout(soon); clearTimeout(more); if (!out.length) { try { peer.destroy(); } catch { /* gone */ } } if (err && !out.length) reject(err); else { if (out.length) for (const k of [...held.keys()]) drop(k); resolve(out); }
        };
        let timer = setTimeout(() => done(new Error('signal')), ms < 5000 ? ms : SIGNAL);
        const miss = (id) => { wait.delete(id); if (!wait.size) done(); };
        peer.on('error', (e) => {
          if (e.type === 'peer-unavailable') { const id = [...wait].find((x) => String(e.message).includes(x)); if (id) miss(id); return; }
          if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) done(new Error('signal'));
          else if (e.type === 'browser-incompatible') done(new Error('browser'));
        });
        const knock = (id, last) => {
          const token = rand(16), ctl = peer.connect(id, { label: 'ctl', reliable: true, serialization: 'json', metadata: { token, ...(hi ? { hi: hi() } : {}) } }), rt = peer.connect(id, { label: 'rt', reliable: false, serialization: 'raw', metadata: { token } });
          if (!ctl || !rt) { miss(id); return; } if (last && !light) { sniff(ctl); watch(ctl, 'I knocked'); lastC = ctl; }
          const shut = () => { try { ctl.close(); rt.close(); } catch { /* gone */ } }; let mine = false; const first = [], keep = (d) => first.push(d); ctl.on('data', keep);   // (his first word may come before the second line stands: it was lost, and both waited for nothing)
          const check = () => {
            if (mine || !ctl.open || !rt.open) return; if (!wait.has(id)) { shut(); return; } wait.delete(id); // (the other try was first)
            if (over) { shut(); return; } // (too late: somebody else was taken)
            mine = true; kept++; const link = packLink(wrapPeer(ctl, rt, bye)); ctl.off('data', keep); for (const d of first.splice(0)) ctl.emit('data', d); out.push({ id, link }); if (away) { over = true; far.delete(key); clearTimeout(timer); clearTimeout(more); onLate(out.splice(0)); } else if (!wait.size) done(); else if (!soon) soon = setTimeout(() => done(), SETTLE);
          };
          const no = () => { if (last) { if (lastC === ctl) look(); miss(id); } }; // (the straight way failed: the relay is still to come)
          for (const c of [ctl, rt]) { c.on('open', check); c.on('error', no); c.on('iceStateChanged', (s) => { if (s === 'failed') no(); }); }
        };
        let asked = false, relay = false;
        const again = (L) => { if (over || out.length) return; peer.options.config = ICE; for (const id of L) if (wait.has(id) && !tried.has(id)) { tried.add(id); knock(id, true); } };
        if (onHi && peer.socket && peer.socket.on) peer.socket.on('message', (m) => {
          const p = m && m.payload; if (!p || !p.hi || typeof p.connectionId !== 'string' || !p.connectionId.startsWith('hi-')) return; if (hi && p.hi.id === hi().id) { miss(m.src); return; } onHi(p.hi, m.src); if (at) me.wait = Math.round((Date.now() - at) / 100) / 10;   // (my own name, given late)
          if (over || sig || light || there.has(m.src) || !wait.has(m.src)) return; there.add(m.src); clearTimeout(timer); timer = setTimeout(() => done(), away ? LATE : THERE); if (away) far.add(key); if (relay) again([m.src]);
        });
        peer.on('open', () => {
          if (asked || over) return; asked = true; at = Date.now(); clearTimeout(timer); timer = setTimeout(() => done(), ms); for (const id of ids) knock(id, !!sig || light); if (sig || light) return;
          more = setTimeout(() => { relay = true; again(hi ? [...there] : [...wait]); }, RELAY);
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
