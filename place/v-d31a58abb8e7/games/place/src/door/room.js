// Who is in the house. One of them is the keeper: everybody is connected to him, he puts what happens in order and passes it on. When he goes, the next
// one in line (by who came first) opens the next name ("slot") made from the same link and the rest find him there; every house keeps a full copy of
// what is shared, so nothing is lost. Pure code: no window, no timers of its own (tick() is called some 30 times a second), so the check runs it in Node.
//
// keeper -> friend (sendCtl)  iam {v, gen, n, who: [names]} on every new line · welcome {you, gen, now, n, people, facts, state} · p {people} · sat {q, ok, why} ·
//                             act {use, msg, id, n, t} · sign {id, g} · fact {key, v, by} · ev {id, name, data} · sync {c, h} · over {} (he leaves: the next one takes over now) ·
//                             no {why: 'full' | 'version'}
// friend -> keeper            hello {v, id, name, person (one of the twelve or ~a whole face~: face/record.js personOf), use, facts} · sit {use, q} · stand · act {use, msg} · sign {g} · fact {key, v, tie} · ev {name, data} · sync {c, rtt} · away {on} · bye
// quick line, strings         ["p", n, ts, x, y, z, yaw, pitch, go, hold] mine · ["P", [[slot, n, ts, ...], ...]] everybody's · ["s", key, n, ts, ...v] / ["S", slot, key, n, ts, ...v] a moving thing
// quick line, bytes           a piece of a small picture: [7, from slot, to (a bit a slot, two bytes), number, piece, pieces, jpeg...]
import { HandTrack, mix, glide, WRAP } from '../../../mau-mau/src/net/smooth.js';
import { personOf } from '../face/record.js';

export const V = 7;                  // the house's own version: another one is told to refresh (7: ten more bodies to wear: 31 Dec; 6: `go` says on hands and knees too (16), and state.drops, what lies on the floor: 28 Dec; 5: `go` in a place says a crouch and a hop too, and state.falls; 4: a person may be a made face, the whole record in his id, and `iam` says who is inside: 27 Dec)
export const MAX = 11, NAMES = 6;   // so many people (ten play, one watches); so many fixed names the house is looked for under
export const T = {
  POSE: 0.05, STILL: 0.7,            // s between two places of somebody who moves, and who stands still
  SYNC: 1,                           // s: how often a friend asks the keeper's clock (also what tells each the other is there)
  QUIET: 9,                          // s without a word from the other end: the line counts as dead (lines.quiet: longer where the line itself tells when it breaks, so a page that stands
                                     // still while a game's shaders are built isn't taken for gone)
  STAY: 8,                           // s: somebody whose line broke stands where he was, before he is gone
  GHOST: 20,                         // s: what somebody tied to himself (the table he runs) waits for him after he has gone (a refresh)
  TURN: 3,                           // s: how long each next one in line gives the one before him to open the house again
  AGAIN: 1.2,                        // s between two knocks
};
const clean = (s, d, n = 16) => { const t = String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n); return t || d; };
const okId = (s) => typeof s === 'string' && s.length >= 8 && s.length <= 24;
const parse = (d) => { try { return typeof d === 'string' ? JSON.parse(d) : null; } catch { return null; } };
const fin = (v, m = 1e6) => (Number.isFinite(v) ? Math.max(-m, Math.min(m, v)) : 0);
const size = (v) => { try { return JSON.stringify(v === undefined ? null : v).length; } catch { return 1e9; } };
const turn = (a, b, u) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * u; };

const ownTag = (build) => (build ? 'b' + Math.floor(build).toString(36) : 'v' + V), namesOf = (code, g) => [...Array(NAMES).keys()].map((k) => `place-${code}-${g ? g + '-' : ''}${k}`);
// who is in the house under this link, asked at the door without going in: [names] (none, or no way there: an empty list)
export async function peek({ lines, code, build = 0, ms = 5000 }) {
  let L = []; const told = []; try { L = await lines.find([...namesOf(code, ''), ...namesOf(code, ownTag(build))], { ms, light: true, hi: () => ({ peek: 1 }), onHi: (h) => told.push(h) }); } catch { return []; }
  const said = await Promise.all(L.map(({ link }) => new Promise((res) => { const t = setTimeout(() => res(null), 2500); link.onClose = () => res(null); link.onCtl = (m) => { if (m && m.t === 'iam') { clearTimeout(t); res(m); } }; })));
  for (const { link } of L) { link.onClose = null; link.onCtl = () => {}; try { link.close(); } catch { /* gone */ } }
  const B = [...said, ...told].filter((m) => m && m.v === V && (m.b || 0) === build && Array.isArray(m.who)).sort((a, b) => b.who.length - a.who.length)[0]; return B ? B.who.slice(0, MAX).map((n) => clean(n, 'Neko')) : [];
}

// WHO IS NOT HERE THOUGH HE SHOULD BE (31 Dec, "me and friend are playing on what seems to be not the same game"): R.apart, key -> { key, why, names, b, id, since, at }, kept true by whoever keeps the house:
//   why 'build'  people under this same link on another version (b; u: their page goes over by itself, update.js; a page from before 1 Jan 2027 needs F5): looked for again every AWAY.LOOK s, gone from the list when they are found no more, or in here
//       'line'   somebody whose knock is known (lines.js, hi) but whose line hasn't opened
//       'full'   he knocks, but there is no place left
export const AWAY = { LOOK: 20, KEEP: 70, MISS: 2 };   // s between two looks; s a knock counts; looks without him till he is gone
export function createRoom({ lines, code, me, now, snapshot = () => null, emit = () => {}, log = () => {}, build = 0 }) {
  const R = { me: { id: me.id, slot: 0, name: clean(me.name, 'Neko'), person: me.person, use: null, away: false, n: 1 }, mode: 'off', gen: 0, people: new Map(), facts: new Map(), clock: 0, stats: { up: 0 } };
  R.people.set(me.id, R.me);
  // THE NAMES a house is found under. Pages of another build can't share a house: whoever is refused by one opens a house of his own build under names of its own (tag), instead of standing in a dead room
  // (Akiman, 23 Dec 19:07: "nothing works in that link", an older page of his was still open). Everybody who comes looks under both, so those of one build always meet. Refused because it is full: alone, under his own.
  const own = ownTag(build); let tag = '', solo = false;
  const names = (g) => namesOf(code, g), idOf = (gen) => names(tag)[((gen % NAMES) + NAMES) % NAMES], all = () => (solo ? names(tag) : build || tag ? [...names(''), ...names(own)] : names(''));
  const same = (iam) => iam.v === V && (iam.b || 0) === build;
  let order = 1, actN = 0;           // the keeper's counts: who came when, what happened when
  let door = null;                   // the keeper's open name
  let friends = [];                  // the keeper's: { link, id | null, seen, gone }
  let up = null;                     // a friend's: { link, seen, rtt, samples }
  const absent = new Map();          // the keeper's: id -> since (his line broke: he still stands there)
  const ghosts = new Map();          // key -> since: a fact whose owner is gone
  let q = 0; const asks = new Map(); // my sit() waiting for an answer
  let later = [];                    // what I did while nobody kept the house
  const tracks = new Map(), streams = new Map(); // how the others move
  R.apart = new Map(); const hi = () => ({ v: V, b: build, u: 1, id: R.me.id, name: R.me.name, n: R.people.size, who: R.list().map((P) => P.name), d: [lines.relay == null ? 2 : lines.relay ? 1 : 0, lines.wait || 0, lines.how || 0] });
  const namesIn = (L, d) => (Array.isArray(L) ? L.slice(0, MAX).map((n) => clean(n, 'Neko')) : d ? [clean(d, 'Neko')] : []);
  function seen(key, o) { const was = R.apart.get(key); if (R.apart.size > 12 && !was) return; R.apart.set(key, { since: now(), ...was, key, miss: 0, ...o, at: now() }); }
  function onHi(h, slot) { // a knock's few words, or the answer to mine: known before any line stands
    if (!h || typeof h !== 'object' || !okId(h.id) || h.id === R.me.id || R.mode === 'off') return; const b = Number(h.b) || 0;
    if (b !== build || h.v !== V) { seen('b' + b, { why: 'build', b, u: !!h.u, names: namesIn(h.who, h.name) }); return; }
    if (R.people.has(h.id) && !absent.has(h.id)) return; seen(slot ? 'line' : 'l:' + h.id, { why: !slot && R.people.size >= MAX ? 'full' : 'line', id: h.id, names: slot ? namesIn(h.who, h.name).filter((n, i, L) => n !== R.me.name || L.length < 2) : namesIn(null, h.name), d: Array.isArray(h.d) ? h.d.slice(0, 3).map((x) => fin(x, 999)) : null });
  }
  const said = { hi, onHi, same: (h) => h.v === V && (Number(h.b) || 0) === build }, met = (id, name) => { R.apart.delete('l:' + id); if (name) for (const [k, x] of R.apart) if (x.why === 'build' && x.names.includes(name)) { x.names = x.names.filter((n) => n !== name); if (!x.names.length) R.apart.delete(k); } };   // (he is in: refreshed)
  let mine = null, sentAt = -9, sentKey = '', poseN = 0, still = false;
  Object.defineProperty(R, 'solo', { get: () => solo });
  R.now = () => now() + R.clock;
  R.list = () => [...R.people.values()].sort((a, b) => a.n - b.n);
  R.keeper = () => (R.mode === 'keeper' ? R.me.id : R.mode === 'guest' ? R.list()[0] && R.keeperId : null);
  const bySlot = (s) => { for (const P of R.people.values()) if (P.slot === s) return P; return null; };
  const row = (P) => ({ id: P.id, slot: P.slot, name: P.name, person: P.person, use: P.use, away: !!P.away, n: P.n, lost: absent.has(P.id), ms: P.ms | 0 });
  const say = (m, but = null) => { for (const f of friends) if (f.id && f !== but) f.link.sendCtl(m); };
  const tell = (m) => { if (up && !up.link.closed) up.link.sendCtl(m); };

  // ---- the people as everybody has them; what changed is told to the house
  function setPeople(rows) {
    const had = new Map(R.people), seen = new Set();
    for (const r0 of rows) {
      if (!r0 || !okId(r0.id)) continue; const r = { ...r0, name: clean(r0.name, 'Neko'), person: personOf(r0.person, r0.id) }; seen.add(r.id); let P = R.people.get(r.id);
      if (!P) { P = { ...r }; R.people.set(r.id, P); emit('join', { id: r.id }); }
      const was = P.use; Object.assign(P, r); if (was !== P.use) emit('use', { id: P.id, use: P.use, was });
    }
    for (const [id, P] of had) if (!seen.has(id) && id !== R.me.id) { R.people.delete(id); tracks.delete(id); if (P.use) emit('use', { id, use: null, was: P.use }); emit('leave', { id, name: P.name }); }
  }
  const spread = () => say({ t: 'p', people: R.list().map(row) });
  const setUse = (P, use) => { if (P.use === use) return; const was = P.use; P.use = use; emit('use', { id: P.id, use, was }); spread(); };
  function setFact(key, v, by, tie) {
    ghosts.delete(key); if (v == null) R.facts.delete(key); else R.facts.set(key, { v, by, tie: !!tie });
    emit('fact', { key, v: v ?? null, by });
  }
  function takeSeat(P, use) { for (const o of R.people.values()) if (o !== P && o.use === use) return 'taken'; setUse(P, use); return null; }

  // ---- the keeper
  function keep(gen, h) {
    const was = R.mode; R.mode = 'keeper'; R.second = false; R.gen = gen; R.keeperId = R.me.id; door = h; R.stats.up++; friends = []; if (up) { up.link.onClose = null; try { up.link.close(); } catch { /* gone */ } up = null; }
    order = Math.max(...R.list().map((P) => P.n), order); for (const P of R.people.values()) if (P !== R.me) absent.set(P.id, now());
    { const A = R.get('apart'); if (Array.isArray(A)) for (const x of A) if (x && x.why === 'build' && !R.apart.has(x.key)) seen(String(x.key), { why: 'build', b: Number(x.b) || 0, u: !!x.u, names: namesIn(x.names) }); }   // (what the keeper before me knew)
    if (absent.size) R.probeAt = [now() + 4, now() + 14, now() + 35]; else R.probeAt = [];
    for (const m of later.splice(0)) doIt(R.me, m);
    for (const [k, r] of asks) { asks.delete(k); const why = takeSeat(R.me, r.use); r.done({ ok: !why, why }); }
    if (absent.size) probed = now(); log('keeper', gen, was); emit('keeper', { id: R.me.id }); emit('line', { on: true });
  }
  function hear(link) { // somebody knocks at my door
    if (R.mode === 'off') { link.close(); return; }   // (my page is closing: whoever came in now would stand in a house that goes the next moment. 1 Jan: over the quick server one time in five the next keeper did, and the rest waited for him)
    const f = { link, id: null, quiet: 0, gone: false }; friends.push(f);
    link.onCtl = (m) => { f.quiet = 0; if (!f.gone && R.mode === 'keeper' && m && typeof m === 'object') fromFriend(f, m); };
    link.onRt = (d) => { f.quiet = 0; if (!f.gone && f.id && R.mode === 'keeper') quickFrom(f, d); };
    link.onClose = () => part(f, false);
    link.sendCtl({ t: 'iam', v: V, b: build, u: 1, gen: R.gen, n: R.people.size, s: tag, who: R.list().map((P) => P.name) });
  }
  function part(f, said) { // a line of the keeper's is gone; said: he said goodbye himself
    if (f.gone) return; f.gone = true; friends = friends.filter((x) => x !== f); if (!f.id || R.mode !== 'keeper') return;
    if (friends.some((x) => x.id === f.id)) return; // (he is already here again on another line)
    if (said) goneFor(f.id); else { absent.set(f.id, now()); const P = R.people.get(f.id); if (P) { P.away = true; P.ms = 0; spread(); } R.probeAt = [now() + 5, now() + 16]; }
  }
  function goneFor(id) {
    const since = absent.get(id) ?? now(); absent.delete(id); const P = R.people.get(id); if (!P || P === R.me) return;
    if (P.use) setUse(P, null);
    R.people.delete(id); tracks.delete(id); for (const [key, F] of R.facts) if (F.by === id && F.tie) ghosts.set(key, since);
    emit('leave', { id, name: P.name }); spread();
  }
  // what anybody may do, done by the keeper in the order it comes
  function doIt(P, m) {
    if (m.t === 'act') { if (size(m.msg) > 4000) return; const a = { t: 'act', use: clean(m.use, '', 60), msg: m.msg, id: P.id, n: ++actN, at: R.now() }; emit('act', { use: a.use, msg: a.msg, id: a.id, n: a.n, t: a.at }); say(a); }
    else if (m.t === 'sign') { const g = clean(m.g, '', 12); if (P !== R.me) emit('sign', { id: P.id, g }); for (const f of friends) if (f.id && f.id !== P.id) f.link.sendCtl({ t: 'sign', id: P.id, g }); }
    else if (m.t === 'ev') { if (size(m.data) > 4000) return; const e = { t: 'ev', id: P.id, name: clean(m.name, '', 20), data: m.data }; if (P !== R.me) emit('ev', e); for (const f of friends) if (f.id && f.id !== P.id) f.link.sendCtl(e); }
    else if (m.t === 'fact') {
      const key = clean(m.key, '', 60), F = R.facts.get(key); if (!key || size(m.v) > 6000 || (R.facts.size > 200 && !F)) return;
      if (m.free && F && F.by !== P.id && (R.people.has(F.by) || ghosts.has(key))) { if (P !== R.me) { const f = friends.find((x) => x.id === P.id); if (f) f.link.sendCtl({ t: 'fact', key, v: F.v, by: F.by }); } else emit('fact', { key, v: F.v, by: F.by }); return; } // (somebody was first)
      if (m.v == null && F && F.by !== P.id && F.tie) return;
      setFact(key, m.v, P.id, m.tie); say({ t: 'fact', key, v: m.v ?? null, by: P.id, tie: !!m.tie });
    }
  }
  function fromFriend(f, m) {
    if (m.t === 'hello' && !f.id) {
      if (m.v !== V || (m.b || 0) !== build) { seen('b' + (Number(m.b) || 0), { why: 'build', b: Number(m.b) || 0, u: !!m.u, names: namesIn(null, m.name) }); f.link.sendCtl({ t: 'no', why: 'version', b: build }); f.gone = true; const L = f.link, t0 = now(); friends = friends.filter((x) => x !== f); (R.waits = R.waits || []).push(() => now() - t0 > 1 && (L.close(), true)); if (R.toldOld !== m.b) { R.toldOld = m.b; emit('no', { why: 'version', old: (m.b || 0) < build ? 'him' : 'me' }); } return; }
      if (!okId(m.id) || m.id === R.me.id) { f.link.close(); return; }
      const old = friends.find((x) => x.id === m.id); if (old) { old.gone = true; friends = friends.filter((x) => x !== old); try { old.link.close(); } catch { /* gone */ } }
      let P = R.people.get(m.id);
      if (!P && R.people.size >= MAX) { const free = [...absent.keys()][0]; if (free) goneFor(free); else { f.link.sendCtl({ t: 'no', why: 'full' }); f.link.close(); return; } }
      const fresh = !P; f.id = m.id; absent.delete(m.id); met(m.id, clean(m.name, 'Neko'));
      if (!P) { let s = 0; while (bySlot(s)) s++; P = { id: m.id, slot: s, use: null, n: ++order }; R.people.set(m.id, P); }
      P.name = clean(m.name, 'Neko'); P.person = personOf(m.person, m.id); P.away = false;
      const use = typeof m.use === 'string' ? m.use.slice(0, 60) : null; let lost = false;
      if (use !== P.use) { if (!use) P.use = null; else if (takeSeat(P, use)) lost = true; }
      for (const [key, F] of R.facts) if (F.by === m.id) ghosts.delete(key);
      for (const x of Array.isArray(m.facts) ? m.facts.slice(0, 20) : []) if (Array.isArray(x) && !(R.facts.get(x[0]) && R.facts.get(x[0]).by !== m.id && !ghosts.has(x[0]))) doIt(P, { t: 'fact', key: x[0], v: x[1], tie: true });
      f.link.sendCtl({ t: 'welcome', you: m.id, gen: R.gen, now: R.now(), n: actN, keeper: R.me.id, people: R.list().map(row), facts: [...R.facts].map(([k, F]) => [k, F.v, F.by, F.tie]), state: snapshot() });
      if (lost) f.link.sendCtl({ t: 'sat', q: -1, ok: false, why: 'taken' });
      if (fresh) emit('join', { id: P.id }); spread(); return;
    }
    if (m.t === 'sees' && !f.id) { met(String(m.id)); return; }   // (he looked in from the other half of this house: his line is all right)
    const P = f.id && R.people.get(f.id); if (!P) return;
    if (m.t === 'sync') { P.ms = Math.max(0, Math.round(Math.min(9, Number(m.rtt) || 0) * 1000)); f.link.sendCtl({ t: 'sync', c: m.c, h: R.now() }); if (P.away && !f.away) { P.away = false; spread(); } }
    else if (m.t === 'sit') { const use = clean(m.use, '', 60), why = takeSeat(P, use); f.link.sendCtl({ t: 'sat', q: m.q, ok: !why, why }); }
    else if (m.t === 'stand') setUse(P, null);
    else if (m.t === 'away') { f.away = !!m.on; if (P.away !== f.away) { P.away = f.away; spread(); } }
    else if (m.t === 'bye') { part(f, true); f.link.close(); }
    else doIt(P, m);
  }
  function quickFrom(f, d) {
    const P = R.people.get(f.id); if (!P) return;
    if (d instanceof ArrayBuffer || ArrayBuffer.isView(d)) {
      const b = d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength); if (b[0] !== 7 || b.length > 16000 || b[1] !== P.slot) return;
      const to = b[2] | b[3] << 8; if (to >> R.me.slot & 1) emit('pic', { id: P.id, b });
      const buf = b.buffer.byteLength === b.length ? b.buffer : b.slice().buffer;
      for (const o of friends) if (o.id && o !== f) { const Q = R.people.get(o.id); if (Q && to >> Q.slot & 1 && !o.link.congested()) o.link.sendRt(buf); } return;
    }
    const m = parse(d); if (!Array.isArray(m)) return;
    if (m[0] === 'p') { const r = [P.slot, ...m.slice(1, 10).map((x) => fin(x))]; place(P.id, r, d); (R.rows || (R.rows = [])).push(r); }
    else if (m[0] === 's' && typeof m[1] === 'string' && m.length < 40) { const r = ['S', P.slot, m[1].slice(0, 60), ...m.slice(2).map((x) => fin(x))]; moved(P.id, r); const s = JSON.stringify(r); for (const o of friends) if (o.id && o !== f) o.link.sendRt(s); }
  }

  // ---- a friend
  function follow(link, iam) {
    const U = up = { link, quiet: 0, rtt: -1, samples: [], syncAt: -9, in: false, who: namesIn(iam.who), u: !!iam.u }; R.gen = iam.gen;
    link.onClose = () => { if (up === U) lost('line'); };
    link.onRt = (d) => { if (up !== U) return; U.quiet = 0; quickIn(d); };
    link.onCtl = (m) => { if (up !== U || !m || typeof m !== 'object') return; U.quiet = 0; fromKeeper(U, m); };
    link.sendCtl({ t: 'hello', v: V, b: build, u: 1, id: R.me.id, name: R.me.name, person: R.me.person, use: R.me.use, facts: [...R.facts].filter(([, F]) => F.by === R.me.id && F.tie).map(([k, F]) => [k, F.v]) });
  }
  function fromKeeper(U, m) {
    if (m.t === 'no' && m.why === 'version') seen('b' + (Number(m.b) || 0), { why: 'build', b: Number(m.b) || 0, u: U.u, names: U.who });
    if (m.t === 'welcome') {
      U.in = true; R.mode = 'guest'; R.apart.clear(); solo = false; R.gen = m.gen; R.keeperId = m.keeper; actN = m.n; U.samples = []; R.clock = m.now - now();
      const facts = new Map(m.facts.map(([k, v, by, tie]) => [k, { v, by, tie }]));
      for (const k of [...R.facts.keys()]) if (!facts.has(k)) { R.facts.delete(k); emit('fact', { key: k, v: null, by: null }); }
      const mineWas = R.me.use; setPeople(m.people); void mineWas;
      for (const [k, F] of facts) { const o = R.facts.get(k); R.facts.set(k, F); if (!o || JSON.stringify(o.v) !== JSON.stringify(F.v) || o.by !== F.by) emit('fact', { key: k, v: F.v, by: F.by }); }
      if (m.state != null) emit('state', m.state);
      for (const x of later.splice(0)) tell(x); for (const [k, r] of asks) tell({ t: 'sit', use: r.use, q: k });
      sentAt = -9; log('guest', m.gen); emit('keeper', { id: m.keeper }); emit('line', { on: true });
    } else if (m.t === 'no') { link0(U); if (m.why === 'full') { solo = true; R.full = now(); tag = 'f' + me.id.toLowerCase().replace(/[^a-z0-9]/g, ''); } else tag = own; R.gen = 0; look(); emit('no', { why: m.why, ...(m.why === 'version' ? { old: (m.b || 0) < build ? 'him' : 'me' } : {}) }); }
    else if (!U.in) return;
    else if (m.t === 'p') setPeople(m.people);
    else if (m.t === 'sat') { const r = asks.get(m.q); if (r) { asks.delete(m.q); r.done({ ok: m.ok, why: m.why }); } else if (!m.ok) { emit('unseated', {}); } }
    else if (m.t === 'act') { actN = m.n; emit('act', { use: m.use, msg: m.msg, id: m.id, n: m.n, t: m.at }); }
    else if (m.t === 'sign') emit('sign', { id: m.id, g: m.g });
    else if (m.t === 'ev') emit('ev', m);
    else if (m.t === 'fact') { const F = R.facts.get(m.key); if (!(m.by === R.me.id && F && F.by === m.by)) setFact(m.key, m.v, m.by, m.tie); } // (my own coming back: I have it, maybe a newer one)
    else if (m.t === 'sync') { const t = now(), rtt = t - m.c; U.samples.push({ rtt, off: m.h + rtt / 2 - t }); if (U.samples.length > 8) U.samples.shift(); const b = U.samples.reduce((x, y) => (y.rtt < x.rtt ? y : x)); R.clock = b.off; U.rtt = b.rtt; }
    else if (m.t === 'over') lost(m.go ? 'go' : 'over');
  }
  const link0 = (U) => { U.link.onClose = null; try { U.link.close(); } catch { /* gone */ } if (up === U) up = null; };
  function quickIn(d) {
    if (typeof d !== 'string') { const b = d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength), P = b[0] === 7 && bySlot(b[1]); if (P && P !== R.me) emit('pic', { id: P.id, b }); return; }
    const m = parse(d); if (!Array.isArray(m)) return;
    if (m[0] === 'P' && Array.isArray(m[1])) { for (const r of m[1]) { const P = Array.isArray(r) && bySlot(r[0]); if (P && P !== R.me) place(P.id, r); } }
    else if (m[0] === 'S') { const P = bySlot(m[1]); if (P && P !== R.me) moved(P.id, m); }
  }

  // ---- the keeper is gone: the line of those left, by who came first; the first opens the next name at once, each next one waits his turn, knocking
  function lost(why) { // 'over': he said he leaves · 'go': he moved to the other house under this link · 'line', 'quiet': no word
    if (R.mode !== 'guest') { if (up) link0(up); if (R.mode !== 'off') look(); return; }
    const kid = R.keeperId; if (up) link0(up);
    const L = R.list().filter((P) => P.id !== kid && (!P.away || P === R.me)), rank = Math.max(0, L.findIndex((P) => P === R.me));
    log('lost', why, 'rank', rank);
    if (why === 'over') { const P = R.people.get(kid); if (P) { if (P.use) emit('use', { id: kid, use: null, was: P.use }); R.people.delete(kid); tracks.delete(kid); for (const [k, F] of R.facts) if (F.by === kid && F.tie) ghosts.set(k, now()); emit('leave', { id: kid, name: P.name }); } }
    R.mode = 'lost'; emit('line', { on: false });
    // (a line that broke may be only mine: the old keeper is asked for once more before a new one stands up)
    R.lost = { t0: now(), claimAt: now() + (why === 'over' ? 0 : why === 'go' ? 5 : 2.5) + rank * T.TURN, tries: 0, minGen: why === 'over' ? R.gen + 1 : R.gen, rank, wide: why !== 'over' };
    knockAt = now() + (rank ? 0.25 : why === 'over' ? 9 : 0);
  }
  let busy = 0, fails = 0, knockAt = 0, taken = 0, probed = -99;
  function look() { R.mode = 'looking'; taken = 0; knockAt = now(); }
  // the best answer among the keepers found: the fullest house, then the newest
  function best(found, minGen) { return new Promise((resolve) => {
    if (!found.length) { resolve(null); return; }
    const L = []; let left = found.length; const t0 = now(); let done = false;
    const end = () => { if (done) return; done = true; L.sort((a, b) => same(b.iam) - same(a.iam) || b.iam.n - a.iam.n || b.iam.gen - a.iam.gen); const B = L[0] || null; for (const x of found) if (!B || x.link !== B.link) { x.link.onClose = null; x.link.onCtl = () => {}; x.link.close(); } resolve(B); };
    R.waits = (R.waits || []).filter((w) => !w()); R.waits.push(() => { if (done) return true; if (now() - t0 > 4) { end(); return true; } return false; });
    for (const x of found) { x.link.onClose = () => { if (--left <= 0) end(); }; x.link.onCtl = (m) => { if (m && m.t === 'iam') { if (m.v !== V || m.gen >= minGen) L.push({ link: x.link, iam: m }); if (--left <= 0) end(); } }; }
  }); }
  const gifts = [];   // (lines that opened after the knock had given up waiting: lines.js, LATE)
  async function knock(ids, minGen, ms = 6000) { const L = await lines.find(ids, { ms, ...said, other: R.mode !== 'keeper', onLate: ms < 5000 ? null : (l) => best(l, 0).then((B) => { if (B) gifts.push(B); }) }); if (L.length) R.apart.delete('line'); return best(L, minGen); }
  // are those of another version still there? Asked by whoever keeps the house, never through the relay, nobody goes in
  let asking = false, askedAt = -99;
  async function askAway() {
    const L = [...R.apart.values()].filter((x) => x.why === 'build'); if (asking || !L.length) return; asking = true; askedAt = now(); const t0 = now(), mineId = idOf(R.gen);
    try {
      const ids = new Set(tag ? names('') : []); for (const x of L) for (const n of [...(tag ? [] : names('')), ...namesOf(code, ownTag(x.b))]) ids.add(n); ids.delete(mineId); const found = await lines.find([...ids], { ms: 6000, light: true, ...said });
      await Promise.all(found.map(({ link }) => new Promise((res) => { const w = now(), end = () => { link.onClose = null; link.onCtl = () => {}; try { link.close(); } catch { /* gone */ } res(); }; let over = false; (R.waits = R.waits || []).push(() => { if (over) return true; if (now() - w > 3) { over = true; end(); return true; } return false; }); link.onClose = () => { over = true; res(); }; link.onCtl = (m) => { if (over || !m || m.t !== 'iam') return; over = true; const b = Number(m.b) || 0; if (b !== build) seen('b' + b, { why: 'build', b, u: !!m.u, names: namesIn(m.who) }); end(); }; })));
    } catch { asking = false; return; } // (no way out just now: nothing is known)
    asking = false; for (const x of L) { const y = R.apart.get(x.key); if (y && y.at <= t0 && ++y.miss >= AWAY.MISS) R.apart.delete(x.key); }
  }
  async function step() {
    if (busy) return; busy = now() || 1e-9; let bad = false; const mode = R.mode, g = gifts.splice(0).filter((B) => !B.link.closed); for (const B of g.splice(1)) B.link.close(); const open = (id) => lines.open(id, { onLink: hear, ...said, taken: () => { if (R.mode === 'keeper' && door && door.id === id && !R.second) { R.second = true; R.probeAt = [now() + 0.5, now() + 6, now() + 15]; } } });   // (taken: my line to the server was away and somebody else has my name now: two houses, and mine goes over)
    try {
      if (mode === 'looking') {
        let B = g[0] || await knock(all(), 0, 9000); if (R.mode !== mode) { if (B) B.link.close(); return; }
        if (B && tag && !same(B.iam)) { B.link.onClose = null; B.link.close(); B = null; }   // (the old one again: he has been there)
        if (B) { if (same(B.iam)) tag = B.iam.s || ''; follow(B.link, B.iam); await settled(); return; }
        const gen = taken > 1 ? R.gen + taken : Math.max(1, R.gen); // (a name held by a page that died without a word: the next one)
        try { const h = await open(idOf(gen)); if (R.mode !== mode) { h.close(); return; } keep(gen, h); } catch (err) { if (err.message === 'taken') taken++; else throw err; }
      } else if (mode === 'lost') {
        const L = R.lost, claim = now() >= L.claimAt; if (g[0]) { if (same(g[0].iam)) { follow(g[0].link, g[0].iam); await settled(); return; } g[0].link.close(); }
        if (!claim || L.tries % 2) { const ids = []; for (let k = L.wide ? 0 : 1; k < NAMES; k++) ids.push(idOf(R.gen + k)); const B = await knock(ids, now() - L.t0 > 1.5 ? 0 : L.minGen, 2500);   /* (the one who left is gone by now: whoever answers keeps the house, whatever its number) */ if (R.mode !== mode) { if (B) B.link.close(); return; } if (B) { follow(B.link, B.iam); await settled(); return; } }
        if (now() >= L.claimAt) { L.tries++; const gen = R.gen + 1 + L.rank + (L.tries > 3 ? L.tries - 3 : 0); try { const h = await open(idOf(gen)); if (R.mode !== mode) { h.close(); return; } keep(gen, h); } catch (err) { if (err.message !== 'taken') throw err; } }
      } else if (mode === 'keeper') { // is there another house under this link? (two halves of a broken line): the smaller one goes over; of two who are alone the later one (the first name's keeper never knocks, so he can't be the one to go)
        const ids = (solo ? [...names(''), ...names(own)] : all()).filter((x) => R.second || x !== idOf(R.gen)), B = g[0] || await knock(ids, 0); if (!B) return; const n = R.people.size - absent.size;
        if (solo) { if (R.mode === 'keeper' && same(B.iam) && B.iam.n < MAX && n === 1) { if (door) door.close(); door = null; tag = B.iam.s || ''; R.mode = 'looking'; follow(B.link, B.iam); await settled(); } else B.link.close(); return; }   // (it was full; now there is a place)
        if (R.mode === 'keeper' && same(B.iam) && (R.second || B.iam.n > n || (B.iam.n === n && (n === 1 ? B.iam.gen < R.gen : B.iam.gen > R.gen)))) { log('two houses: I go over'); for (const f of friends) { f.gone = true; f.link.sendCtl({ t: 'over', go: true }); } const d = door, fs = friends, t0 = now(); friends = []; absent.clear(); door = null; R.waits.push(() => { if (now() - t0 < 0.8) return false; for (const f of fs) f.link.close(); d.close(); return true; }); R.mode = 'looking'; follow(B.link, B.iam); await settled(); } else { B.link.sendCtl({ t: 'sees', id: R.me.id }); B.link.onClose = null; B.link.close(); }
      }
    } catch (err) { log('net', err && err.message); R.stats.err = err && err.message; bad = R.stats.err === 'signal'; if (/browser/.test(R.stats.err)) { lines = NONE; } }
    finally { busy = 0; fails = bad ? fails + 1 : 0; knockAt = now() + Math.min(20, T.AGAIN * 2 ** fails); }   // (no way out: each time he waits twice as long, for a server that is fed up with him)
  }
  const NONE = { async open(id) { return { id, close() {} }; }, async find() { return []; } };
  // after hello: until he says welcome (or 6 s)
  const settled = () => new Promise((res) => { const t0 = now(), U = up; R.waits = R.waits || []; R.waits.push(() => { if (!U || up !== U || U.in || R.mode === 'off') { res(); return true; } if (now() - t0 > 6) { link0(U); res(); return true; } return false; }); });

  // ---- how they move
  function place(id, r) { const t = tracks.get(id) || tracks.set(id, new HandTrack()).get(id); t.push({ n: r[1], ts: r[2], x: r[3] / 100, y: r[4] / 100, z: r[5] / 100, yaw: r[6] / 1000, pitch: r[7] / 1000, go: r[8], hold: r[9] || 0 }, now()); }
  function moved(id, r) { const key = r[2], s = streams.get(key); let S = s; if (!S || S.id !== id) { S = { id, T: new HandTrack() }; streams.set(key, S); } S.T.push({ n: r[3], ts: r[4], v: r.slice(5) }, now()); S.at = now(); }
  const at3 = (h, o) => { o.x = h.x; o.y = h.y; o.z = h.z; };
  R.at = (id) => {
    const t = tracks.get(id), r = t && t.at(now()); if (!r) return null; const o = {}; mix(r, at3, o); { const n = now(), G = t.G || (t.G = { at: n }); glide(G, o, r.bump, Math.min(0.2, n - G.at)); G.at = n; } // (after a hole in the line the gap closes over a tenth of a second)
    const a = r.a.h, b = r.b ? r.b.h : a, u = r.b ? r.u : 0; o.yaw = turn(a.yaw, b.yaw, u); o.pitch = a.pitch + (b.pitch - a.pitch) * u; o.go = u > 0 || !r.b ? b.go : a.go; o.hold = u > 0.5 ? b.hold : a.hold; return o;
  };
  R.follow = (key) => { const S = streams.get(key), r = S && S.T.at(now()); if (!r) return null; const a = r.a.h.v, b = r.b ? r.b.h.v : a; return { id: S.id, v: a.map((x, i) => x + ((b[i] ?? x) - x) * (r.b ? r.u : 0)), age: now() - S.at }; };
  const online = () => (R.mode === 'keeper' ? friends.some((f) => f.id) : R.mode === 'guest');
  R.pose = (p) => { mine = p; };
  const sOut = new Map();
  R.stream = (key, v) => { const o = sOut.get(key) || sOut.set(key, { n: 0, at: -9 }).get(key); o.v = v; o.dirty = true; };
  function sendMoves() {
    const t = now(), ts = Math.round(t * 1000) % WRAP;
    if (mine && t - sentAt >= T.POSE - 0.004) {
      const p = [Math.round(mine.x * 100), Math.round((mine.y || 0) * 100), Math.round(mine.z * 100), Math.round((mine.yaw || 0) * 1000), Math.round((mine.pitch || 0) * 1000), mine.go | 0, mine.hold | 0], key = p.join();
      const same = key === sentKey; if (!same || !still || t - sentAt > T.STILL) { still = same; sentKey = key; sentAt = t; const r = [++poseN, ts, ...p]; if (R.mode === 'guest') up.link.sendRt(JSON.stringify(['p', ...r])); else (R.rows || (R.rows = [])).push([R.me.slot, ...r]); }
    }
    for (const [key, o] of sOut) if (o.dirty && t - o.at >= T.POSE - 0.004) { o.dirty = false; o.at = t; const r = [++o.n, ts, ...o.v.map((x) => Math.round(x * 1000) / 1000)]; if (R.mode === 'guest') up.link.sendRt(JSON.stringify(['s', key, ...r])); else for (const f of friends) if (f.id) f.link.sendRt(JSON.stringify(['S', R.me.slot, key, ...r])); }
    if (R.mode === 'keeper' && R.rows && R.rows.length) { const L = R.rows; R.rows = []; for (const f of friends) { if (!f.id) continue; const P = R.people.get(f.id), M = L.filter((r) => r[0] !== P.slot); if (M.length) f.link.sendRt(JSON.stringify(['P', M])); } }
  }

  // ---- the house calls these
  function act(m) { if (R.mode === 'keeper') doIt(R.me, m); else if (R.mode === 'guest') tell(m); else if (R.mode === 'lost' || R.mode === 'looking') { if (R.mode === 'looking' && !R.stats.up) { doIt(R.me, m); return; } later.push(m); if (later.length > 40) later.shift(); } }
  R.act = (use, msg) => act({ t: 'act', use, msg });
  R.whisper = (id, name, data) => { const f = R.mode === 'keeper' && friends.find((x) => x.id === id && !x.gone); if (f) f.link.sendCtl({ t: 'ev', id: R.me.id, name, data }); return !!f; };   // (the keeper, to one friend alone: his own cards)
  R.sign = (g) => { if (R.mode !== 'lost') act({ t: 'sign', g }); };
  R.ev = (name, data) => { if (online()) act({ t: 'ev', name, data }); };
  R.fact = (key, v, { tie = false, free = false } = {}) => { if (v !== undefined && !free && R.mode !== 'keeper') { const F = R.facts.get(key); if (!F || F.by === R.me.id || !F.tie) setFact(key, v, R.me.id, tie); } act({ t: 'fact', key, v, tie, free }); };
  R.get = (key) => { const F = R.facts.get(key); return F ? F.v : null; };
  R.factBy = (key) => { const F = R.facts.get(key); return F ? F.by : null; };
  R.sit = (use) => new Promise((done) => {
    if (R.mode === 'keeper' || (R.mode === 'looking' && !R.stats.up)) { const why = takeSeat(R.me, use); done({ ok: !why, why }); return; }
    const k = ++q; asks.set(k, { use, at: now(), done: (r) => { if (r.ok) { const was = R.me.use; if (was !== use) { R.me.use = use; emit('use', { id: R.me.id, use, was }); } } done(r); } }); if (R.mode === 'guest') tell({ t: 'sit', use, q: k });
  });
  R.stand = () => { if (R.mode === 'keeper' || R.mode === 'looking') setUse(R.me, null); else { const was = R.me.use; if (was) { R.me.use = null; emit('use', { id: R.me.id, use: null, was }); } tell({ t: 'stand' }); } };
  R.away = (on) => { R.me.away = !!on; if (R.mode === 'keeper') spread(); else tell({ t: 'away', on: !!on }); };
  // a small picture to whoever is asked for (a bit a slot), in pieces a line can take
  let picN = 0; const PIECE = 12000;
  R.picture = (mask, buf) => {
    if (!online() || !mask) return false; const src = new Uint8Array(buf), parts = Math.ceil(src.length / PIECE), n = picN = (picN + 1) & 255; if (parts > 8) return false;
    if (R.mode === 'guest' && up.link.congested()) return false; const L = R.mode === 'keeper' ? friends.filter((f) => f.id && R.people.get(f.id) && mask >> R.people.get(f.id).slot & 1 && !f.link.congested()) : null;
    for (let k = 0; k < parts; k++) { const p = src.subarray(k * PIECE, (k + 1) * PIECE), b = new Uint8Array(7 + p.length); b.set([7, R.me.slot, mask & 255, mask >> 8, n, k, parts]); b.set(p, 7); if (L) for (const f of L) f.link.sendRt(b.buffer.slice(0)); else up.link.sendRt(b.buffer); }
    return true;
  };
  R.start = () => { if (R.mode === 'off') look(); };
  // the page goes (closed or refreshed): said at once, so nobody waits for a line to die
  R.leave = () => { if (R.mode === 'keeper') { for (const f of friends) f.link.sendCtl({ t: 'over' }); if (door && lines.kind !== 'peer') door.close(); } else if (up) tell({ t: 'bye' }); if (R.mode === 'keeper' && door && door.free) door.free(); R.mode = 'off'; }; // (the lines themselves go with the page: closing them here could drop the last word)
  let last = null;
  R.tick = () => {
    const t = now(), dt = last == null ? 0 : Math.min(0.25, t - last); last = t; // (silence is counted in this page's own steps: one that stands still, or barely gets a turn while a game is being built, blames nobody)
    if (R.waits && R.waits.length) R.waits = R.waits.filter((w) => !w());
    if (R.mode === 'guest' || R.mode === 'off') { for (const B of gifts.splice(0)) B.link.close(); } else if (gifts.length && !busy) step();
    if (R.mode === 'off') return; for (const [k, x] of R.apart) if (x.why !== 'build' && t - x.at > AWAY.KEEP) R.apart.delete(k);
    if (R.mode === 'keeper') { if (t - askedAt > AWAY.LOOK) askAway(); if (t - (R.msAt || 0) > 5) { R.msAt = t; const k = R.list().map((P) => Math.round((P.ms | 0) / 25)).join(); if (k !== R.msK) { R.msK = k; spread(); } } }
    if (up) up.quiet += dt; for (const f of friends) f.quiet += dt;
    if (online()) sendMoves();
    if (R.mode === 'guest') { if (t - up.syncAt >= (up.samples.length < 4 ? 0.2 : T.SYNC)) { up.syncAt = t; tell({ t: 'sync', c: t, rtt: up.rtt }); } if (up.quiet > (lines.quiet || T.QUIET)) lost('quiet'); }
    for (const [k, r] of asks) if ((r.wait = (r.wait || 0) + dt) > 12) { asks.delete(k); r.done({ ok: false, why: 'line' }); }
    if (R.mode === 'keeper') {
      for (const f of [...friends]) { if (f.id && f.quiet > (lines.quiet || T.QUIET)) { part(f, false); f.link.close(); } else if (!f.id && f.quiet > 20) { f.gone = true; friends = friends.filter((x) => x !== f); f.link.close(); } }
      for (const [id, s] of absent) if (t - s > T.STAY) goneFor(id);
      for (const [key, s] of ghosts) if (t - s > T.GHOST) { ghosts.delete(key); setFact(key, null, null); say({ t: 'fact', key, v: null, by: null }); }
      const P = R.probeAt || (R.probeAt = []); if (P.length && t >= P[0]) { P.shift(); step(); probed = t; } else if ((R.second || (!friends.length && (R.gen > 1 || tag))) && t - probed > 25) { probed = t; step(); }
    } else if ((R.mode === 'looking' || R.mode === 'lost') && !busy && (t >= knockAt || (R.mode === 'lost' && t >= R.lost.claimAt && R.lost.tries === 0))) step();
  };
  R.debug = () => ({ mode: R.mode, gen: R.gen, people: R.list().map(row), friends: friends.length, facts: [...R.facts].map(([k, F]) => [k, F.v, F.by]), err: R.stats.err, rtt: up ? up.rtt : 0, late: Object.fromEntries([...tracks].map(([k, t]) => [k, t.C.late])) });
  return R;
}
