// The bay among friends: the house's own room.js (one keeper, the next in line takes over) carrying what keeper.js decides. A page asks (ask), the keeper's page answers to everybody (did).
//   what only one player may know (keeper.js, `own`) goes to him alone: ev 'bay own' over his own line, never in anything the others get
//   act 'bay'  { ...ask }              from anybody to the keeper        act 'bay!' { d: [did, ...] } or { p: [id, i, of], s }   from the keeper to all (long ones in pieces)
import { createRoom } from '../../door/room.js';
import { peerLines, bcLines, noLines } from '../../door/lines.js';
import { houseLines } from '../../door/wire.js';
import { claim, left, locksOf } from '../../door/self.js';
import { granted } from './cheat.js';
const LS = 'game-review/place/', PIECE = 2400;
const get = (S, k) => { try { return JSON.parse(S.getItem(LS + k)); } catch { return null; } }, put = (S, k, v) => { try { S.setItem(LS + k, JSON.stringify(v)); } catch { /* this visit only */ } };
const rand = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
export const store = { get: (k, d) => get(localStorage, k) ?? d, set: (k, v) => put(localStorage, k, v) };

export async function openLine({ params, keeper: K, extra = { save: () => null, load: () => {} }, onDid, onNews, clock = null, saw = () => {}, onOwn = () => {}, onSpy = () => {}, house = null, held = null }) {
  const now = clock ? () => clock.t : () => performance.now() / 1000, local = /^(localhost|127\.|\[?::1\]?$)/.test(location.hostname), noRtc = typeof RTCPeerConnection === 'undefined', solo = params.has('solo');
  // (house: this page stands in the house, src/town.js: who he is, the room's name and his purse come from there. Nobody of the house in the bay: nobody is looked for, so he is in at once and no relay is asked)
  const test = { delayMs: +params.get('delay') || 0, jitterMs: +params.get('jitter') || 0 }, lines = solo ? noLines() : local && params.get('net') === 'bc' ? bcLines(test) : local && !params.has('sig') && !params.has('srv') ? noLines() : houseLines(noRtc ? null : peerLines({ sig: local ? +params.get('sig') || 0 : 0 })), find0 = lines.find; let asked = false;
  if (house) lines.find = (ids, o) => { const first = !asked; asked = true; return first && house.alone() ? Promise.resolve([]) : find0.call(lines, ids, o); };
  const code = (() => { const c = String(params.get('room') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24); if (c.length >= 3) return c; let m = get(localStorage, 'room'); if (!m) put(localStorage, 'room', m = rand(8)); return m; })();
  const SELF = { tab: { get: (k) => get(sessionStorage, k), set: (k, v) => put(sessionStorage, k, v) }, own: { get: (k) => get(localStorage, k), set: (k, v) => put(localStorage, k, v) }, lock: locksOf(navigator.locks), rand: () => rand(12), wait: (ms) => new Promise((r) => setTimeout(r, ms)), now: () => Date.now() };
  const id = house ? house.me.id : params.has('newid') ? rand(12) : await claim(SELF), me = house ? { id, name: house.me.name, person: house.me.person } : { id, name: params.get('name') || store.get('name', 'Neko'), person: params.get('person') || store.get('person', 'zoki') };
  let hiN = 0, R = null, greeted = false, eve = '', pieces = new Map(), pn = 0, savedAt = 0, saved = '', tickAt = 0;
  const SAVE = 'bay/' + code, here = () => new Set(R.people.keys());
  const tell = (ds) => { if (!ds || !ds.length) return; if (ds.some((d) => d.spy)) { for (const d of ds) if (d.spy) for (const w in d.spy) if (w === me.id) onSpy(d.spy[w]); else R.whisper(w, 'bay spy', d.spy[w]); ds = ds.filter((d) => !d.spy); if (!ds.length) return; } if (ds.some((d) => d.own)) { for (const d of ds) if (d.own) { for (const w in d.own) if (w === me.id) onOwn(d.own[w]); else R.whisper(w, 'bay own', d.own[w]); delete d.own; } ds = ds.filter((d) => d.e || d.ev); if (!ds.length) return; } const s = JSON.stringify(ds); if (s.length < PIECE) { R.act('bay!', { d: ds }); return; } const n = `${me.id}/${++pn}`, of = Math.ceil(s.length / PIECE); for (let i = 0; i < of; i++) R.act('bay!', { p: [n, i, of], s: s.slice(i * PIECE, (i + 1) * PIECE) }); };
  const took = (ds) => { for (const d of ds) { K.apply(d); if (d.e && d.e.k === 'hi' && d.e.who === me.id && (d.e.h || 0) === hiN) L.sure = true; onDid(d); } };
  const answer = (who, a) => { if (a && a.k === 'cheat') { granted(who, a).then((ok) => { if (ok && R.mode === 'keeper') tell(K.gift(who, a.n)); }); return; } try { tell(K.ask(who, a)); } catch (err) { console.error('[bay] ask', a, err); } };
  function onAct({ use, msg, id: who }) {
    if (use === 'bay') { if (R.mode === 'keeper') { if (msg && msg.k === 'crowd?') tell([{ e: { k: 'crowdsave', who, d: extra.save() } }]); else if (msg && msg.k === 'saw') saw(msg.m, msg.n, !!msg.end); else answer(who, msg); } return; }
    if (use === 'house/held') { if (held) held.tell('act', { use, msg, id: who, t: R.now() }); return; }   // (what everybody has in his hand: held/bay.js)
    if (use !== 'bay!' || !msg || (R.keeper() && who !== R.keeper())) return;      // (only the keeper's word counts)
    if (msg.d) { took(msg.d); return; }
    if (msg.p) { const [n, i, of] = msg.p; let P = pieces.get(n); if (!P) pieces.set(n, P = []); P[i] = msg.s; if (P.filter((x) => x !== undefined).length === of) { pieces.delete(n); took(JSON.parse(P.join(''))); } }
  }
  const hello = () => { if (greeted) return; greeted = true; R.act('bay', { k: 'hi', h: ++hiN, ...(house ? { had: house.gold(), own: 1, l6: house.slips ? house.slips() : [] } : {}) }); };
  const evening = () => ({ ...K.S, drops: undefined });   // (what lies on the floor is kept by drops/rule.js Kept, by the last one here)
  const L = {
    me, code, sure: false,   // (sure: the keeper has said what I have)
    now: () => (R ? R.now() : now()), get people() { return R ? R.people : new Map(); }, at: (w) => (R ? R.at(w) : null), pose: (p) => R && R.pose(p), get keeps() { return !!R && R.mode === 'keeper'; }, get ready() { return !!R && (R.mode === 'keeper' || R.mode === 'guest'); }, get mode() { return R ? R.mode : 'off'; },
    ask: (a) => R && R.act('bay', a), ev: (n, d) => R && R.ev(n, d), sign: (g) => R && R.sign(g), tell,
    link: (() => { const u = new URL(location.origin + location.pathname); u.searchParams.set('room', code); for (const k of ['net', 'sig', 'srv', 'flat']) if (params.has(k)) u.searchParams.set(k, params.get(k)); return u.href; })(),
    tick() { // some 30 times a second, from a worker's clock: a page behind another window keeps the house all the same
      R.tick(); if (R.mode !== 'keeper') return; const t = now(); if (t - tickAt > 0.1) { tickAt = t; tell(K.tick(here())); onNews({ k: 'keep' }); }
      if (t - savedAt > 2) { savedAt = t; const s = JSON.stringify(evening()); if (s !== saved) { saved = s; put(localStorage, SAVE, evening()); } }
    },
    again() { if (!greeted) return; greeted = L.sure = false; hello(); },   // (he steps out of the dark: what he has in his pocket NOW counts, not what he had when this page was made ready)
    leave() { if (R && R.mode === 'keeper') put(localStorage, SAVE, evening()); if (!house) left(SELF, id); if (R) R.leave(); },
  };
  // (build: friends of two versions don't meet in the town either: until 31 Dec they did, each with rules of his own, while in the house they were apart)
  R = createRoom({ lines, code: 'bay-' + code, me, now, build: (house && house.build) || 0, snapshot: () => ({ bay: K.save(), more: extra.save(), held: held && held.S }), log: (...a) => { if (params.has('log')) console.info('[bay]', ...a); }, emit(n, d) {
    if (n === 'act') onAct(d);
    else if (n === 'state') { K.load(d.bay); if (house && K.S.eve !== eve) { eve = K.S.eve; greeted = L.sure = false; } /* (another evening than mine: he comes in with his purse) */ extra.load(d.more); if (held) held.load(d.held); onNews({ k: 'state' }); hello(); }
    else if (n === 'keeper') { if (d.id === me.id && R.stats.up === 1 && !greeted) { // the first one in: the bay as it was left here the last time (gold, what stands in every machine), his line then being a broken one
      const old = params.has('new') ? null : get(localStorage, SAVE); if (old && old.gold) { K.load({ ...old, ev: null, cues: [] }); for (const m in K.S.m) { K.S.m[m].at = K.S.m[m].at ? now() + 5 : 0; K.S.m[m].until = 0; if (K.S.m[m].lateAt) K.S.m[m].lateAt = now() + 5; } K.wake(); onNews({ k: 'state' }); } eve = K.S.eve = rand(6); hello(); } onNews({ k: 'keeper', id: d.id }); }
    else if (n === 'ev' && d.name === 'bay own') { if (d.id === R.keeper() && R.mode === 'guest') onOwn(d.data); }
    else if (n === 'ev' && d.name === 'bay spy') { if (d.id === R.keeper() && R.mode === 'guest') onSpy(d.data); }
    else { if (n === 'leave' && held) held.tell('leave', d); onNews({ k: n, ...d }); }
  } });
  L.room = R; R.start();
  try { const w = new Worker(URL.createObjectURL(new Blob(['let t = 0; const go = () => { t = performance.now(); postMessage(0); }; onmessage = () => setTimeout(go, Math.max(4, 33 - (performance.now() - t))); go();'], { type: 'text/javascript' }))); w.onmessage = () => { try { if (!clock || R.mode !== 'keeper') L.tick(); } catch (err) { console.error('[bay]', err); } w.postMessage(0); }; } catch { setInterval(() => L.tick(), 33); }
  const away = () => R.away(document.hidden); document.addEventListener('visibilitychange', away); addEventListener('pagehide', () => L.leave());
  return L;
}
