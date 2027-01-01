// OUR OWN GEOGUESSR, the rule (Akiman, 27 Dec: "a big world in the middle, you can play GeoGuessr there for free, our version"; "we only ever do the no move challenge"). Pure: no three.js, no page (the check reads it).
// Every page runs it on the same acts in the same order; what only the clock does (a place that runs out, the answer that ends) is worked out from the clock, never sent: `at(G, t)` is how the game stands at t.
// WHERE A PLACE IS IS NEVER SENT: only its number (list.js); each page finds the photo and the spot in its own copy of the list. A pin travels (so it counts even if its owner's page dies), the screen shows it only with the answer.
export const PLAY = {
  PLACES: 20, MOST: 50,   // places in a game, unless he picks another number (Akiman, 28 Dec: "we usually play like 20"), and at most
  ASK: 1.3,        // s: how long whoever begins waits for what the others have seen
  OPEN: 2.9,       // s: the photo comes up over what was there
  LEAD: 1.9,       // s of that before the clock runs
  TIME: 60,        // s a place
  LAST: 15,        // s the others have once somebody has locked
  WAIT: 7,         // s at most for everybody's photo
  ANSWER: 12, READ: 3.2,   // s the answer stands; so long at least when everybody presses on
  END: 24,         // s the result stands and E begins the next game
};
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, n), ID = /^[0-9a-f-]{36}$/, NO = (p) => Number.isInteger(p) && p > 0 && p < 2e5, hex = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#ffc040');
// colours nobody mixes up on the globe; a person has his own unless somebody before him has nearly the same
const SPARES = ['#ffd23f', '#3fd0ff', '#ff5a4a', '#6be36b', '#d78bff', '#ff9a3c', '#ffffff', '#5a86ff', '#ff7ac0', '#22c9a5'], rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), apart = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
export function colour(want, taken) { want = hex(want); for (const c of [want, ...SPARES]) if (taken.every((q) => apart(c, q) > 90)) return c; return want; }

const newRound = (p, from) => ({ p, from, t: 0, end: 0, until: 0, pins: {}, lock: {}, next: {} });
// who is waited for in round i: is here, was here when it began, and didn't let a whole place go by without a pin
export const waited = (G, i) => G.L.filter((p) => !p.out && p.from <= i && !p.idle);
const top = (o) => Math.max(...Object.values(o));

// brings G to what it is at t. Only ever called on the shared state when an act comes (every page then at the same t), else on a copy
export function settle(G, t) {
  for (let n = 0; n < 400; n++) {
    if (G.over) return G; const i = G.R.length - 1, r = G.R[i], W = waited(G, i);
    if (!r.t) { const has = G.rdy[r.p] || {}, all = W.length && W.every((p) => has[p.id]); if (all && t >= r.from) r.t = Math.max(r.from, ...W.map((p) => has[p.id])); else if (t >= r.from + PLAY.WAIT) r.t = r.from + PLAY.WAIT; else return G; }
    if (!r.end) { let e = r.t + PLAY.LEAD + PLAY.TIME; const L = Object.values(r.lock); if (L.length) { e = Math.min(e, Math.min(...L) + PLAY.LAST); if (W.every((p) => r.lock[p.id])) e = Math.min(e, Math.max(top(r.lock), r.gone || 0)); } if (t < e) return G; r.end = e; r.until = e + PLAY.ANSWER; for (const p of G.L) if (p.from <= i && !p.out && !r.pins[p.id]) p.idle = true; }
    { const N = W.length ? W : G.L.filter((p) => !p.out && p.from <= i); if (N.length && N.every((p) => r.next[p.id])) r.until = Math.min(r.until, Math.max(r.end + PLAY.READ, top(r.next))); }
    if (t < r.until) return G; if (G.R.length >= G.P.length) { G.over = r.until; return G; } G.R.push(newRound(G.P[G.R.length], r.until));
  }
  return G;
}
// the moment something changes by itself next (so a page needn't work it out in every picture)
export function until(G) { if (!G || G.over) return Infinity; const r = G.R[G.R.length - 1]; if (!r.t) return r.from + (Object.keys(G.rdy[r.p] || {}).length ? 0 : PLAY.WAIT); if (!r.end) { const L = Object.values(r.lock); return Math.min(r.t + PLAY.LEAD + PLAY.TIME, L.length ? Math.min(...L) + PLAY.LAST : Infinity); } return r.until; }
export const spares = (n) => Math.min(40, 8 + n);   // others kept ready, for photos that fail: none of them from Mapillary, so that a game goes on to its end if they stop answering in the middle of it
export function at(G, t) { return G && settle(JSON.parse(JSON.stringify(G)), t); }
export const running = (G, t) => !!G && !at(G, t).over;

// what the clock on the screen says: 1 .. 0 of a whole minute, and seconds left; null: no clock now
export function clock(G, t) { const r = G && !G.over && G.R[G.R.length - 1]; if (!r || !r.t || r.end) return null; const L = Object.values(r.lock), e = Math.min(r.t + PLAY.LEAD + PLAY.TIME, L.length ? Math.min(...L) + PLAY.LAST : Infinity), left = Math.max(0, Math.min(PLAY.TIME, e - t)); return { left, k: left / PLAY.TIME, hurry: L.length > 0 }; }

// G: null or { n, by, t0, P: its photos, S: spares, L: who is in it, R: the rounds so far, rdy: whose photo is there since when, over }
// home: how long the room needs to come back to the Earth first (the lever stands further out)
export function rule(s, m, who, t, home = 0) {
  let G = s.geo; if (G) settle(G, t);
  if (m.k === 'start') {
    if (G && !G.over) return; const P = m.P, S = m.S; if (!Array.isArray(P) || !P.length || P.length > PLAY.MOST || !P.every(NO) || new Set(P).size !== P.length || !Array.isArray(S)) return;
    const L = [], ids = new Set(); for (const p of Array.isArray(m.L) ? m.L.slice(0, 24) : []) { const id = clean(p && p.id, 80); if (!id || ids.has(id)) continue; ids.add(id); L.push({ id, n: clean(p.n, 14), c: colour(p.c, L.map((q) => q.c)), from: 0 }); } if (!ids.has(who)) return;
    s.geo = { n: (G ? G.n : 0) + 1, by: who, t0: t, P: [...P], S: S.filter((p) => NO(p) && !P.includes(p)).slice(0, 40), L, R: [newRound(P[0], t + home)], rdy: {}, over: 0 }; s.see = null; return;
  }
  // nobody plays: somebody has clicked on the globe, and everybody in the room stands there (index.js `visit`); home: back in the room
  if (m.k === 'go') { if ((G && !G.over) || home || !ID.test(m.id) || ![m.soft, m.sharp].every((u) => typeof u === 'string' && /^https:\/\/[^\s"'<>]{5,300}$/.test(u)) || ![m.lat, m.lon, ...(m.from || [0])].every(Number.isFinite)) return; s.see = { id: m.id, soft: m.soft, sharp: m.sharp, w: +m.w || 0, lat: +m.lat, lon: +m.lon, from: [+m.from[0], +m.from[1]], n: clean(m.n, 60), c: clean(m.c, 2), near: Math.max(0, +m.near || 0), f: clean(m.f, 60), km: Math.max(0, +m.km || 0), there: !!m.there, author: clean(m.author, 60), date: clean(m.date, 10), licence: clean(m.licence, 20), who, t }; if (G) s.geo = null; return; }
  if (m.k === 'home') { s.see = null; return; }
  if (!G) return; if (m.k === 'close') { if (m.n !== G.n) return; if (G.over) { s.geo = null; return; } /* (ended early: what they have so far counts) */ if (!G.R[G.R.length - 1].end) G.R.pop(); if (!G.R.some((r) => Object.keys(r.pins).length)) s.geo = null; else G.over = t; return; } if (G.over) return;
  const i = G.R.length - 1, r = G.R[i], me = G.L.find((p) => p.id === who);
  // whoever comes back after his page was gone has another id: known by his key (this window's own), or by his name if the one he was has gone, he goes on with what he had
  if (m.k === 'in' && !me) { const u = clean(m.u, 24), n = clean(m.n, 14), was = G.L.find((p) => u && p.u === u) || G.L.find((p) => p.out && p.n === n); if (was) { const id = was.id; for (const q of G.R) for (const o of [q.pins, q.lock, q.next]) if (id in o) { o[who] = o[id]; delete o[id]; } for (const p in G.rdy) delete G.rdy[p][id]; was.id = who; was.u = u; was.out = 0; was.idle = false; if (G.by === id) G.by = who; settle(G, t); return; } }
  if (m.k === 'in') { if (me) { if (me.out) { me.out = 0; me.idle = false; me.from = Math.max(me.from, i + (r.t ? 1 : 0)); } } else if (G.L.length < 24) G.L.push({ id: who, u: clean(m.u, 24), n: clean(m.n, 14), c: colour(m.c, G.L.map((q) => q.c)), from: i + (r.t ? 1 : 0) }); }
  // somebody is gone (his page says so, or the first of those still here): nobody waits for him
  else if (m.k === 'out') { const p = G.L.find((q) => q.id === (m.id || who)); if (p && !p.out) { p.out = t; r.gone = t; if (!G.L.some((q) => !q.out)) { s.geo = null; return; } } }
  else if (m.k === 'ready') { if (G.P.includes(m.p)) { (G.rdy[m.p] = G.rdy[m.p] || {})[who] = t; if (me && m.u) me.u = clean(m.u, 24); } }
  // a photo that didn't come (to anybody): the next spare takes its place, also while it runs
  else if (m.k === 'swap') { const j = G.P.indexOf(m.p); if (j < i || !G.S.length || !me || (j === i && r.end)) return; if (!m.m) me.miss = (me.miss || 0) + 1; if (me.miss > 6) return; /* (whose own line is dead doesn't use up everybody's) */ const p = G.S.shift(); delete G.rdy[m.p]; G.P[j] = p; if (j === i) G.R[i] = newRound(p, Math.max(t, r.from)); }
  else if (m.k === 'pin') { if (!me || me.from > i || !r.t || r.end || r.lock[who] || m.p !== r.p || !Number.isFinite(m.lat) || !Number.isFinite(m.lon)) return; r.pins[who] = [Math.max(-90, Math.min(90, +m.lat)), ((+m.lon + 540) % 360) - 180]; me.idle = false; me.out = 0; }
  else if (m.k === 'lock') { if (me && r.pins[who] && !r.lock[who] && !r.end && m.p === r.p) r.lock[who] = t; }
  else if (m.k === 'next') { if (me && r.end && m.p === r.p) r.next[who] = t; }
  else return; settle(G, t);
}

// --- points: as the real one's map of the world
const RAD = Math.PI / 180;
export function km(a, b, c, d) { const x = Math.sin((c - a) * RAD / 2), y = Math.sin((d - b) * RAD / 2); return 12742 * Math.asin(Math.min(1, Math.sqrt(x * x + Math.cos(a * RAD) * Math.cos(c * RAD) * y * y))); }
export const HIT = 5;   // km: so near is a hit
export const points = (d) => (d == null ? 0 : d <= HIT ? 5000 : Math.round(5000 * Math.exp(-d / 2000)));
// what everybody has made of round i, best first. where(id) -> [lat, lon] | null
export function score(G, i, where) { const r = G.R[i], w = r && where(r.p); return G.L.filter((p) => r.pins[p.id] || (p.from <= i && G.R.some((q) => q.pins[p.id]))).map((p) => { const q = r.pins[p.id], d = q && w ? km(q[0], q[1], w[0], w[1]) : null; return { ...p, pin: q || null, km: d, pts: points(d) }; }).sort((a, b) => b.pts - a.pts || (a.km ?? 1e9) - (b.km ?? 1e9)); }
export function table(G, where, upto = G.R.length - 1) { const T = new Map(G.L.map((p) => [p.id, { ...p, sum: 0, each: [] }])); for (let i = 0; i <= upto; i++) for (const q of score(G, i, where)) { const e = T.get(q.id); e.sum += q.pts; e.each[i] = q.pts; } return [...T.values()].filter((p) => G.R.some((r) => r.pins[p.id])).sort((a, b) => b.sum - a.sum); }

// --- WHICH PLACES (list.js Places; Akiman, 28 Dec 11:36: in the real one "every other round you're gonna meet something from the Albania ... something with their random is very much off"). FIRST THE COUNTRY, by its land and its people (tools/geo-weights.py), never
// by how many photos there are of it; then a place in it, as hard as it should be by now: easier first, over the whole game. No country twice in LANDS places, no two places within APART km. What somebody here has seen comes only when nothing else is left; bad ones never
export const LANDS = 10, APART = 25, FEW = 5, CAP = 0.04;
export const hard = (i, n) => { const k = (i + 0.5) / n; return k < 0.4 ? 1 : k < 0.8 ? 2 : 3; };
// how often each country comes, together 1. A country with fewer than FEW places comes that much more rarely, so that its two photos don't wear out
export function often(I) { let W = I.lands.map((_, c) => (I.held[c] > 0 ? I.often[c] * Math.min(1, I.held[c] / FEW) : 0)), s = W.reduce((a, b) => a + b, 0); W = W.map((w) => w / s); if (W.filter((w) => w > 0).length * CAP > 1) for (let k = 0; k < 40; k++) { const top = W.map((w) => w >= CAP - 1e-12), rest = W.reduce((a, w, c) => a + (top[c] ? 0 : w), 0), f = (1 - CAP * top.filter(Boolean).length) / rest; W = W.map((w, c) => (top[c] ? CAP : w * f)); } return W; }
export function draw(W, rnd, can = () => true) { let s = 0; for (let c = 0; c < W.length; c++) if (W[c] > 0 && can(c)) s += W[c]; if (!s) return -1; let x = rnd() * s, last = -1; for (let c = 0; c < W.length; c++) if (W[c] > 0 && can(c)) { last = c; if ((x -= W[c]) < 0) return c; } return last; }
export function pick(list, n, { seen = () => false, bad = () => false, spare = () => true, rnd = Math.random } = {}) {
  const N = list.I.lands.length, W = often(list.I), have = { new: Array.from({ length: N }, () => [[], [], [], []]), old: Array.from({ length: N }, () => [[], [], [], []]) }, P = [], S = [], used = []; for (let i = 0; i < list.n; i++) if (list.h[i] && !bad(i + 1)) have[seen(i + 1) ? 'old' : 'new'][list.c[i]][list.h[i]].push(i + 1);
  const free = (no) => { const a = list.where(no); return !used.some((q) => { const b = list.where(q); return Math.abs(a[0] - b[0]) < 0.3 && km(a[0], a[1], b[0], b[1]) < APART; }); };
  const from = (A, d) => { for (const h of [d, d - 1, d + 1, d - 2, d + 2]) { const L = A[h]; if (!L || h < 1) continue; while (L.length) { const i = (rnd() * L.length) | 0, no = L[i]; L[i] = L[L.length - 1]; L.pop(); if (free(no)) return no; } } return 0; };
  const one = (d, not) => { for (const age of ['new', 'old']) for (const strict of [true, false]) { const A = have[age]; for (;;) { const c = draw(W, rnd, (q) => !(strict && not.includes(q)) && (A[q][1].length || A[q][2].length || A[q][3].length)); if (c < 0) break; const no = from(A[c], d); if (no) { used.push(no); return no; } } } return 0; };
  for (let i = 0; i < n; i++) { const no = one(hard(i, n), P.slice(1 - LANDS).map((p) => list.c[p - 1])); if (!no) return null; P.push(no); }
  for (const A of [have.new, have.old]) for (const c of A) for (const h of [1, 2, 3]) c[h] = c[h].filter(spare);
  for (let i = 0; i < spares(n); i++) { const no = one(1 + (i % 2), n > 25 ? S.map((p) => list.c[p - 1]) : [...P, ...S].map((p) => list.c[p - 1])); if (!no) break; S.push(no); } return { P, S };
}
