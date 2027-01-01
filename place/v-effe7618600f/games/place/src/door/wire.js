// The house's own server (server/server.js, 1 Jan 2027). The socket itself is mau-mau/src/net/wire.js; here is what room.js asks for (wireLines: open, find, as lines.js) and the house's lines made of it.
import { wire, wireTransport, ofWire, serverAt, TALK } from '../../../mau-mau/src/net/wire.js';
import { rtcOver } from './wire-rtc.js';
export { wire, wireTransport, ofWire };
// what room.js asks for. W: a wire
export function wireLines(W) {
  return {
    kind: 'wire', quiet: 20, W,
    open: (id, o) => W.open(id, o),
    async find(ids, { ms = 6000, light = false, hi = null, onHi = null, same = () => true, other = true } = {}) {
      if (!await W.ready(ms)) throw new Error('signal'); const { w } = await W.ask({ w: ids.filter((x) => !W.held.has(x)), hi: hi && hi() }); if (onHi) for (const [id, h] of w) if (h) onHi(h, id); if (light) return [];
      const L = w.filter(([, h]) => !h || same(h)), out = []; for (const [id] of (L.length || !other ? L : w).sort(([, a], [, b]) => ((b && b.n) || 0) - ((a && a.n) || 0))) try { out.push({ id, link: await W.dial(id, hi && hi()) }); } catch (e) { if (e.message === 'signal') throw e; }
      return out;
    },
  };
}
// (six folders up: .../place/v-<hash>/games/place/src/door/)
let asked = null;
export const address = () => asked || (asked = serverAt(new URL('../../../../../../server/address.json', import.meta.url)));

// THE HOUSE'S LINES: the own server where there is one, and the old way (lines.js peerLines, or null where this browser has no WebRTC) as a spare. Who keeps a house is findable both ways; who looks for one asks the server, and the
// old way only while the server doesn't answer. So one of them being down never splits a house whose keeper stands on the other
export function houseLines(spare, urls = address, o = {}) {
  const W = wire(urls, o).start(), own = wireLines(W); let has = null, was = false; const there = () => has || (has = Promise.resolve(urls()).then((u) => { me.server = !!u.length; return me.server; }, () => false));
  const up = async () => { if (!await there()) return false; const ok = await W.ready(was ? 1500 : TALK.UP); was = true; return ok; }, calm = (e) => { throw me.server && /browser/.test(e && e.message) ? new Error('signal') : e; };   // (a browser without WebRTC: no reason to give up where there is a server)
  const none = () => { throw new Error(me.server ? 'signal' : 'browser'); };
  const me = {
    kind: 'peer', quiet: 45, W, server: null,
    get via() { return me.server && W.up ? 'server' : 'old'; }, get relay() { return me.server && W.up ? null : spare ? spare.relay : null; }, get wait() { return me.server && W.up ? 0 : spare ? spare.wait : 0; }, get how() { return me.server && W.up ? 0 : spare ? spare.how : 0; }, get ping() { return W.up ? W.ping : null; },
    diag: () => [`own server ${me.server == null ? 'not known yet' : !me.server ? 'none' : W.up ? `up, ${W.ping} ms` : 'does not answer'}, lost ${W.cuts} times`, ...(spare && spare.diag ? spare.diag() : [])],
    async open(id, q) {
      const L = []; let closed = false, mine = null; const add = (h) => { if (closed) h.close(); else L.push(h); }, all = { id, free() { if (mine) mine.close(); }, close() { closed = true; for (const h of L.splice(0)) h.close(); } };
      if (await up()) { add(mine = await own.open(id, q)); if (spare) spare.open(id, q).then(add, () => {}); return all; }
      if (!spare) none(); try { add(await spare.open(id, q)); } catch (e) { calm(e); }
      if (me.server) (async () => { while (!closed) { if (await W.ready(20000)) try { add(mine = await own.open(id, q)); return; } catch (e) { if (e.message === 'taken' && q.taken) q.taken(); } await new Promise((r) => setTimeout(r, 3000)); } })();   // (the server is back: findable there too)
      return all;
    },
    async find(ids, q) { if (await up()) return own.find(ids, q); if (!spare) none(); try { return await spare.find(ids, q); } catch (e) { return calm(e); } },
    // what the house remembers (records): { key: value }, or null where there is no server
    async load(code) { if (!await up()) return null; try { return (await W.ask({ s: code })).s || {}; } catch { return null; } },
    save(code, key, v) { W.text({ p: [code, key, v] }); },
    // a game with lines of its own (Midlane): its frame gets a socket of its own and the server in place of WebRTC (wire-rtc.js). Nothing where the server isn't up: then it connects its old way
    give(win) { if (!me.server || !W.up) return false; const w = wire(urls, o).start(); win.addEventListener('pagehide', () => w.end()); rtcOver(win, w); return true; },
    table: async () => (await up() ? wireTransport(wire(urls, o).start()) : null),   // (a game's table: a socket of its own, which goes with it)
  };
  return me;
}
