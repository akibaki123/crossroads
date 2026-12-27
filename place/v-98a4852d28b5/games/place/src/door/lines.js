// How the browsers in the house reach each other. A house is found under a few fixed names ("slots") made from its link, so the link never changes
// while the keeper does. Both kinds have the same two calls:
//   open(id, { onLink })            be findable under id -> { close }. Throws 'taken' (somebody holds that name) or 'signal' (no way out just now)
//   find(ids, { ms })               knock on all of them at once -> [{ id, link }], every one that opened (soon after the first)
// A link is Mau Mau's: sendCtl(obj) in order and sure, sendRt(string | ArrayBuffer) quick and lossy, onCtl, onRt, onClose, congested(), close().
import { peerLib, wrapPeer, ICE, bcTransport, peerTransport } from '../../../mau-mau/src/net/transports.js';
import { packLink } from '../../../mau-mau/src/net/pack.js';

const rand = (n) => { let s = ''; while (s.length < n) s += Math.random().toString(36).slice(2); return s.slice(0, n); };
const SETTLE = 450; // ms after the first answer: another keeper may answer too
// THE RELAY IS SMALL (24 Dec, him and a friend each alone in one house): the free one carries only so many lines at once for the whole game, and a line that is dropped before it stands may stay counted for minutes. A knock
// asks up to twelve names, two lines each, again every 25 s while somebody is alone: with the relay in every one of them the game used it up by itself, and two homes that need it could never meet. So: a knock goes
// without the relay, and only a name that is there but hasn't opened by itself after RELAY gets a second try through it. (Who keeps the house answers with the relay anyway: there is one of him.)
const RELAY = 1300; // ms
export const DIRECT = { ...ICE, iceServers: ICE.iceServers.filter((s) => ![].concat(s.urls).some((u) => /^turns?:/.test(u))) };

export function peerLines({ sig = 0 } = {}) {
  const T = peerTransport({ sig }), opts = { config: sig ? { iceServers: [] } : ICE, debug: 0, ...(sig ? { host: 'localhost', port: sig, path: '/', secure: false } : {}) };
  return {
    kind: 'peer', quiet: 45,
    async open(id, { onLink }) {
      let t = 0; const slow = new Promise((_, no) => { t = setTimeout(() => no(new Error('signal')), 8000); });
      try { return await Promise.race([T.host({ id, onLink }), slow]); }
      catch (err) { throw new Error(err && err.type === 'unavailable-id' ? 'taken' : 'signal'); } finally { clearTimeout(t); }
    },
    async find(ids, { ms = 9000, light = false } = {}) { // (light: only a look at who is there, never through the relay)
      const Peer = await peerLib();
      return new Promise((resolve, reject) => {
        const peer = new Peer({ ...opts, config: sig ? opts.config : DIRECT }), out = [], wait = new Set(ids); let over = false, kept = 0, soon = 0, more = 0;
        const bye = () => { if (--kept <= 0) try { peer.destroy(); } catch { /* gone */ } };
        const done = (err) => { if (over) return; over = true; clearTimeout(timer); clearTimeout(soon); clearTimeout(more); if (!out.length) { try { peer.destroy(); } catch { /* gone */ } } if (err && !out.length) reject(err); else resolve(out); };
        const timer = setTimeout(() => done(), ms);
        const miss = (id) => { wait.delete(id); if (!wait.size) done(); };
        peer.on('error', (e) => {
          if (e.type === 'peer-unavailable') { const id = [...wait].find((x) => String(e.message).includes(x)); if (id) miss(id); return; }
          if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) done(new Error('signal'));
          else if (e.type === 'browser-incompatible') done(new Error('browser'));
        });
        const knock = (id, last) => {
          const token = rand(16), ctl = peer.connect(id, { label: 'ctl', reliable: true, serialization: 'json', metadata: { token } }), rt = peer.connect(id, { label: 'rt', reliable: false, serialization: 'raw', metadata: { token } });
          if (!ctl || !rt) { miss(id); return; }
          const shut = () => { try { ctl.close(); rt.close(); } catch { /* gone */ } }; let mine = false;
          const check = () => {
            if (mine || !ctl.open || !rt.open) return; if (!wait.has(id)) { shut(); return; } wait.delete(id); // (the other try was first)
            if (over) { shut(); return; } // (too late: somebody else was taken)
            mine = true; kept++; out.push({ id, link: packLink(wrapPeer(ctl, rt, bye)) }); if (!wait.size) done(); else if (!soon) soon = setTimeout(() => done(), SETTLE);
          };
          const no = () => { if (last) miss(id); }; // (the straight way failed: the relay is still to come)
          for (const c of [ctl, rt]) { c.on('open', check); c.on('error', no); c.on('iceStateChanged', (s) => { if (s === 'failed') no(); }); }
        };
        let asked = false;
        peer.on('open', () => {
          if (asked || over) return; asked = true; for (const id of ids) knock(id, !!sig || light); if (sig || light) return;
          more = setTimeout(() => { if (over || out.length) return; peer.options.config = ICE; for (const id of [...wait]) knock(id, true); }, RELAY);
        });
      });
    },
  };
}

// tabs of one browser (tests: ?net=bc&delay=<ms>). A name is held by a browser lock, which goes with the tab however it ends
export function bcLines(o = {}) {
  const T = bcTransport(o), L = navigator.locks;
  return {
    kind: 'bc', quiet: 45,
    open(id, { onLink }) {
      return new Promise((resolve, reject) => {
        L.request('place-line-' + id, { ifAvailable: true }, (lock) => {
          if (!lock) { reject(new Error('taken')); return; }
          return new Promise((free) => { T.host({ id, onLink }).then((h) => resolve({ id, close() { h.close(); free(); } }), (e) => { free(); reject(e); }); });
        }).catch(reject);
      });
    },
    async find(ids, { ms = 15000 } = {}) {
      const q = await L.query(), there = new Set(q.held.map((x) => x.name)), out = [];
      await Promise.all(ids.filter((id) => there.has('place-line-' + id)).map(async (id) => { try { out.push({ id, link: await T.join(id, { timeoutMs: ms }) }); } catch { /* it went meanwhile */ } }));
      return out;
    },
  };
}
// nobody else can come (the private test page, or ?solo): the house works, alone
export const noLines = () => ({ kind: 'none', async open(id) { return { id, close() {} }; }, async find() { return []; } });
