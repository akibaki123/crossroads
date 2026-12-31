// WHAT HURTS PEOPLE, for sim.js: a beast that runs through them, whoever is hit, and everything until the place is as it was. Pure and stepped as the crowd is, so it goes the same way on every page. How it looks: gore.js, a beast's own body (games/cougars/cat.js).
//   { k: 'cue', what: 'hunt', at: [x, y, z], hunt: { kind: 'cougar', n, secs, prey: who | null, stand: [x, z], out: [x, y, z], pane: [x, z] } }   a beast jumps out at `at`, hurts n people in about `secs`, sits down at `out`, leaves by the walks.
//        all: what the whole bonus paid (it was his before the beast came out; here it is only shared out over the kills to be SHOWN, `pay` in the news, to the last coin at 'sit'), by: whose bonus; load: [x, z] where a cage with a new one stands behind the machine, look: [x, z] the machine
//        prey: a player it goes for first; pane: where somebody stands to put a new pane in (the word 'pane' in the news says it is done)
//   { k: 'cue', what: 'hurt', at, s }           everybody within s * 10 m is thrown off his feet and stays down (ice, an earthquake, something that treads on them)
//   { k: 'crowd', crew: { i, do: 'medic' | 'cage', at } }   the keeper: somebody is sent for (S.call)       { k: 'crowd', fell: { who, x, z } } a player on the floor has dragged himself there · fled: who   he is not here any more
//   { k: 'crowd', prey: { who, x, z } }         the keeper: a player in the room, he may be next           { k: 'crowd', staff: { i, h, at } }   somebody takes an empty place of work
// People get these besides sim.js's own:  hide (under what he sat at) | caught (he sees it coming) held (under it, in its jaws) flung down (on the floor) hauled (dragged off by the feet) | job (mops, drags, puts the pane in, comes to work)
// S.fallen: the players on the floor: [{ who, x, y, z, t: since when, up: 0 | the step he was patched up }]. Medics come in from the street when the beast is out, players first, then the others; if none comes, everybody gets up by himself (AID.ALONE): nobody stays down.
// S.news: [{ t, k, ... }] what is seen or heard at that step: burst hit bite roar own player pane sit gone blast patch jolt up healed cage loaded          S.marks: blood on the floor [x, z, y, size, step, step it was mopped or 0, how long mopping has gone on]
export const LOST = { held: 1, flung: 1, down: 1, hauled: 1, caught: 1 };   // (nobody can frighten or call these)
export const AID = { TOUCH: 7, CARE: 21, ALONE: 45, MOST: 150, LOAD: 34, CAGE: 60 };   // steps for one of the town, for a player; s after the beast has gone a player gets up without help, s at most on the floor; steps the new one takes to go in; s the machine waits for its cage
const TIMES = { work: 5, sit: 3, run: 2, player: 10 };   // (what is said of a kill, and how it weighs in the sharing)
export const HUNT = { V: 10.5, CREW: 8, MOPS: 2, STAIN: 60, SUB: 5 };         // m/s; how many drag people off, how many mop; stains at most; places of a beast kept in a step
const NONE = 0, FREE = 1, LOW = 2;

// what is free, what is low enough to jump over, what is a wall: worked out once from the place, before any game stands in it, so that every page has the same
export function navOf(place, { x0, z0, x1, z1, from }, C = 0.4) {
  const n = Math.ceil((x1 - x0) / C), m = Math.ceil((z1 - z0) / C), kind = new Uint8Array(n * m), top = new Float32Array(n * m), y = new Float32Array(n * m), X = (i) => x0 + (i + 0.5) * C, Z = (j) => z0 + (j + 0.5) * C;
  const i0 = Math.floor((from[0] - x0) / C), j0 = Math.floor((from[2] - z0) / C), Q = [j0 * n + i0], seen = new Uint8Array(n * m); y[Q[0]] = from[1]; seen[Q[0]] = 1;
  for (let q = 0; q < Q.length; q++) { const c = Q[q], i = c % n, j = (c - i) / n, f = place.floorAt(X(i), Z(j), y[c]); if (!f || f.kind === 'water' || Math.abs(f.y - y[c]) > 0.45) continue; y[c] = f.y;
    let h = 0; for (; h < 6 && place.blocked(X(i), Z(j), f.y + h * 0.15, 0.27); h++); if (h > 5) continue; kind[c] = h ? LOW : FREE; top[c] = h ? Math.min(1.03, h * 0.15 + 0.53) : 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b, d = J * n + I; if (I < 0 || J < 0 || I >= n || J >= m || seen[d]) continue; seen[d] = 1; y[d] = f.y; Q.push(d); } }
  return { x0, z0, C, n, m, kind, top, y, from };
}
const cellOf = (V, x, z) => { const i = Math.floor((x - V.x0) / V.C), j = Math.floor((z - V.z0) / V.C); return i < 0 || j < 0 || i >= V.n || j >= V.m ? -1 : j * V.n + i; };
const near = (V, x, z, low, far = 3) => { const c = cellOf(V, x, z); if (c >= 0 && (V.kind[c] === FREE || (low && V.kind[c] === LOW))) return c; let b = -1, bd = 1e9; const i = Math.floor((x - V.x0) / V.C), j = Math.floor((z - V.z0) / V.C); for (let J = j - far; J <= j + far; J++) for (let I = i - far; I <= i + far; I++) { if (I < 0 || J < 0 || I >= V.n || J >= V.m || V.kind[J * V.n + I] !== FREE) continue; const d = (I - i) * (I - i) + (J - j) * (J - j); if (d < bd) { bd = d; b = J * V.n + I; } } return b; };
const at = (V, c) => [V.x0 + (c % V.n + 0.5) * V.C, V.z0 + (Math.floor(c / V.n) + 0.5) * V.C];
const clear = (V, ax, az, bx, bz) => { const l = Math.sqrt((bx - ax) * (bx - ax) + (bz - az) * (bz - az)), k = Math.max(1, Math.ceil(l / 0.18)); for (let i = 0; i <= k; i++) { const c = cellOf(V, ax + (bx - ax) * i / k, az + (bz - az) * i / k); if (c < 0 || V.kind[c] !== FREE) return false; } return true; };
// from a to b: [[x, z, jump, height to clear]], jump: over a table to there in one leap. low: may it jump at all. null: there is no way
export function wayOf(V, ax, az, bx, bz, low) {
  const s = near(V, ax, az, true), g = near(V, bx, bz, false, 4); if (s < 0 || g < 0) return null; const N = V.n, D = new Map([[s, 0]]), P = new Map(), heap = [[0, s]], gx = g % N, gz = Math.floor(g / N), est = (c) => { const a = Math.abs(c % N - gx), b = Math.abs(Math.floor(c / N) - gz); return 10 * Math.max(a, b) + 4 * Math.min(a, b); }, done = new Set();
  const push = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] < e[0] || (heap[p][0] === e[0] && heap[p][1] <= e[1])) break; heap[i] = heap[p]; i = p; } heap[i] = e; }, pop = () => { const r = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && (heap[c + 1][0] < heap[c][0] || (heap[c + 1][0] === heap[c][0] && heap[c + 1][1] < heap[c][1]))) c++; if (e[0] < heap[c][0] || (e[0] === heap[c][0] && e[1] <= heap[c][1])) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return r; };
  while (heap.length) { const c = pop()[1]; if (c === g) break; if (done.has(c)) continue; done.add(c); const i = c % N, j = Math.floor(c / N), d0 = D.get(c);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const I = i + a, J = j + b, d = J * N + I; if (I < 0 || J < 0 || I >= N || J >= V.m || done.has(d)) continue; const k = V.kind[d]; if (k === NONE || (k === LOW && !low && d !== g)) continue; if (a && b && (V.kind[j * N + I] === NONE || V.kind[J * N + i] === NONE)) continue;
      const w = d0 + (a && b ? 14 : 10) * (k === LOW ? 1.6 : 1) + (k === LOW && V.kind[c] === FREE ? 22 : 0); if (!(w >= (D.get(d) ?? 1e9))) { D.set(d, w); P.set(d, c); push([w + est(d), d]); } } }
  if (g !== s && !P.has(g)) return null; const L = [g]; while (L[0] !== s) L.unshift(P.get(L[0])); const legs = []; let i = 0, [x, z] = [ax, az];
  while (i < L.length - 1) { if (V.kind[L[i + 1]] === LOW || V.kind[L[i]] === LOW) { let k = i + 1, h = V.top[L[i]]; while (k < L.length - 1 && V.kind[L[k]] === LOW) { h = Math.max(h, V.top[L[k]]); k++; } [x, z] = at(V, L[k]); legs.push([x, z, 1, h]); i = k; continue; } let k = i + 1; while (k + 1 < L.length && V.kind[L[k + 1]] === FREE && clear(V, x, z, ...at(V, L[k + 1]))) k++; [x, z] = at(V, L[k]); legs.push([x, z, 0, 0]); i = k; }
  if (legs.length && !legs[legs.length - 1][2] && clear(V, legs.length > 1 ? legs[legs.length - 2][0] : ax, legs.length > 1 ? legs[legs.length - 2][1] : az, bx, bz)) { legs[legs.length - 1][0] = bx; legs[legs.length - 1][1] = bz; } return legs;
}

export function hunting({ S, G, H, occ, rnd, DT, Q, len, alarm, settle, face, nav }) {
  const N = G.N, ticks = (s) => Math.max(1, Math.round(s / DT)), h1 = DT / HUNT.SUB; S.beast = null; S.marks = []; S.news = []; S.empty = []; S.clean = null; S.dead = 0; S.old = -1; S.shut = null; S.fallen = []; S.call = [];   // (shut: the machine the beast broke, till a new pane is in)
 
  const tell = (k, o) => S.news.push({ t: S.tick, k, ...o }), floor = (x, z, y) => { const c = nav ? cellOf(nav, x, z) : -1; return c >= 0 && nav.kind[c] ? nav.y[c] : y; }, lives = (p) => p.st !== 'gone' && !LOST[p.st];
  const mark = (x, z, y, s) => { S.marks.push([Q(x), Q(z), Q(y), s, S.tick, 0, 0]); if (S.marks.length > HUNT.STAIN) S.marks.shift(); };
  const free = (p) => { if (p.job && p.job.do === 'work') { occ[p.job.h] = -1; S.empty.push([p.job.h, S.tick, 0]); } if (p.home >= 0) { const h = H[p.home]; if (h.do === 'work' && occ[p.home] === p.i) S.empty.push([p.home, S.tick, 0]); if (occ[p.home] === p.i) occ[p.home] = -1; } p.home = -1; p.goal = -1; p.act = ''; p.at = p.wait = p.tell = 0; p.f = 0; p.job = null; };
  // what a kill is said to have brought: later ones more, a dealer or a player far more; what is left goes with the beast ('sit'), so it all adds up to B.all
  const kindOf = (p) => (p.home >= 0 && H[p.home].do === 'work' ? 'work' : p.st === 'sit' || p.st === 'hold' || p.st === 'hide' ? 'sit' : p.st === 'run' ? 'run' : '');
  function price(what) { const B = S.beast; if (!B || !B.all) return null; const w = (i) => 1 + i * 0.1, x = TIMES[what] || 1, i = B.no++; let rest = w(B.n) * 4; for (let k = i + 1; k <= B.n; k++) rest += w(k) * 2.4; const left = B.all - B.sum, v = Math.min(left, Math.round(left * w(i) * x / (w(i) * x + rest))); B.sum += v; return { pay: v, what, x, sum: B.sum, no: S.dead - S.dead0 }; }
  const splash = (x, z, me) => { for (const p of S.L) if (p.i !== me && lives(p)) { const d = len(p.x - x, p.z - z); if (d < 1.9) p.gore = Math.max(p.gore, d < 1.2 ? 0.55 : 0.3); } };
  function kill(p, dx, dz, far = 0) { // from here on he is done for: thrown so many m, then he lies
    if (!LOST[p.st] || p.st === 'caught') { S.dead++; tell('hit', { i: p.i, h: p.home, x: p.x, y: p.y, z: p.z, dx, dz, ...price(kindOf(p)) }); free(p); if (S.beast) S.beast.last = [p.x, p.z]; } if (far) { p.st = 'flung'; p.t = 3; p.hx = Q(dx * far / 3); p.hz = Q(dz * far / 3); p.dx = Q(-dx); p.dz = Q(-dz); } else lie(p); p.gore = 1; splash(p.x, p.z, p.i);
  }
  const lie = (p) => { p.st = 'down'; p.t = 0; p.v = 0; p.hx = S.tick; p.y = Q(floor(p.x, p.z, p.y)); mark(p.x + (rnd() - 0.5) * 0.3, p.z + (rnd() - 0.5) * 0.3, p.y, Q(0.55 + rnd() * 0.45)); };

  // ---- the beast. B: what it does (act, since `at`, for `len` steps), where it is (tr: its places in the last two steps, HUNT.SUB a step, [x, y, z, dx, dz]), whom it wants
  function start({ at: a, hunt: q }) {
    if (!nav || S.beast) return; const [x, y, z] = a, sx = q.stand[0], sz = q.stand[1], d = len(sx - x, sz - z) || 1, dx = (sx - x) / d, dz = (sz - z) / d;
    const B = S.beast = { kind: q.kind, t0: S.tick, n: q.n, secs: q.secs, kills: 0, had: [], x: Q(x), y: Q(y), z: Q(z), dx: Q(dx), dz: Q(dz), v: 0, act: '', at: S.tick, len: 0, acts: [], legs: [], prey: -1, who: null, own: -1, next: q.prey ? { who: q.prey, x: sx, z: sz } : null, how: '', out: q.out, todo: [], tr: [], over: false, table: 0, from: null, to: null, pane: q.pane, load: q.load, look: q.look, all: q.all || 0, by: q.by || null, sum: 0, no: 0, re: 0, last: null, at0: a };
    S.dead0 = S.dead; { const O = S.L.filter((p) => p.home >= 0 && H[p.home].do === 'sit' && H[p.home].h < 0.6 && /poker|jack|roulette/.test(H[p.home].spot) && inside(p)); const o = O.find((p) => p.b === 9) || O.sort((p, r) => len(r.x - x, r.z - z) - len(p.x - x, p.z - z) || p.i - r.i)[0]; S.old = o ? o.i : -1; if (o) { o.t = Math.max(o.t, ticks(240)); o.f = 0; o.act = ''; } }
    tell('burst', { x, y, z, dx, dz, kind: q.kind }); for (const p of S.L) if (lives(p)) { const e = len(p.x - x, p.z - z); if (e < 6) alarm(p, 1, x, z); }
    let first = null; if (!B.next) first = pick(B, 5); const pl = !!B.next; if (pl) { take(B, null); B.hunts = true; leap(B, sx - dx * 0.5, sz - dz * 0.5, 2, 0.25); } else if (first) { take(B, first); B.hunts = true; if (B.how === 'swipe') B.how = 'maul'; leap(B, first.x - dx * 0.4, first.z - dz * 0.4, 2, 0.25); } else leap(B, sx, sz, 2, 0.25);
  }
  const inside = (p) => { const c = cellOf(nav, p.x, p.z); if (c < 0) return false; return Math.abs(p.y - (nav.kind[c] ? nav.y[c] : p.y)) < 0.6 && near(nav, p.x, p.z, true, 2) >= 0; };
  function act(B, name, n) { B.act = name; B.at = S.tick; B.len = n; B.acts.push([name, S.tick, n, B.prey, B.y, B.who ? 1 : 0]); if (B.acts.length > 5) B.acts.shift(); }
  function leap(B, x, z, n, arc, y = null) { const c = cellOf(nav, x, z), d = len(x - B.x, z - B.z); B.from = [B.x, B.y, B.z]; B.to = [Q(x), Q(y ?? (c >= 0 && nav.kind[c] ? nav.y[c] : B.y)), Q(z)]; B.arc = arc; if (d > 0.3) { B.dx = Q((x - B.x) / d); B.dz = Q((z - B.z) / d); } act(B, 'leap', n); B.v = d / n / DT; }
  const m = (p) => ({ x: p.x, z: p.z });
  function pick(B, far = 99) { // whom next: the near ones, but now and then somebody at a table, a dealer
    const k = B.kills, wants = k === 1 || k === 4 || k === 8 ? 'sit' : k === 3 || k === 10 ? 'work' : ''; let b = null, bs = 1e9;
    for (const p of S.L) { if (!lives(p) || p.i === S.old || p.st === 'out' || p.y - B.y > 1.2 || B.y - p.y > 1.6) continue; const d = len(p.x - B.x, p.z - B.z); if (d > far) continue; let s = d + (p.st === 'run' ? 1.5 : 0) + (d < 1.2 ? 1.5 : 0) + p.br; const h = p.home >= 0 ? H[p.home].do : ''; if (wants && h === wants) s -= wants === 'work' ? 14 : 9; if (h === 'work' && wants !== 'work') s += 5; if (d < 22 && (p.x - B.x) * B.dx + (p.z - B.z) * B.dz < 0) s += 1.2; if (s < bs && inside(p)) { b = p; bs = s; } }
    if (far > 50) H.forEach((h, i) => { if (h.do !== 'own' || S.empty.some((e) => e[0] === i) || B.had.includes('h' + i)) return; const d = len(h.at[0] - B.x, h.at[2] - B.z) + (wants === 'work' ? -14 : 5); if (d < bs && near(nav, h.at[0], h.at[2], true, 3) >= 0) { b = { own: i, x: h.at[0], y: h.at[1], z: h.at[2], home: i }; bs = d; } });
    return b;
  }
  function take(B, p) { B.who = null; B.own = -1; B.prey = -1; if (B.next) { B.who = B.next.who; B.aim = m(B.next); B.how = 'maul'; B.had.push(B.who); B.next = null; return; } if (!p) return; if (p.own !== undefined) { B.own = p.own; B.aim = m(p); B.how = 'maul'; B.had.push('h' + p.own); return; }
    B.prey = p.i; B.aim = m(p); const left = Math.max(1, B.n - B.kills), t = (B.secs - (S.tick - B.t0) * DT - 4) / left, r = rnd(), seat = p.home >= 0; B.how = t < 1.05 || (t < 1.7 && r < 0.5) || (p.st === 'run' && r < 0.35) ? 'swipe' : seat && H[p.home].do === 'sit' && r < 0.55 ? 'drag' : r < 0.45 ? 'maul' : r < 0.8 ? 'toss' : 'maul'; }
  const mine = (B) => (B.prey >= 0 ? S.L[B.prey] : null);
  function think(B) {
    const e = (S.tick - B.t0) * DT, p = mine(B);
    if (B.todo.length) { const [a, n] = B.todo.shift(); if (a === 'look') { let b = null, bd = 1e9; for (const q of S.L) if (lives(q)) { const d = len(q.x - B.x, q.z - B.z); if (d < bd && d > 1.5) { bd = d; b = q; } } if (b) B.gaze = [b.x, b.z]; } act(B, a, n); if (a === 'roar') tell('roar', { x: B.x, y: B.y, z: B.z }); return; }
    if (B.over) return leaves(B);
    if (B.next) { take(B, null); return chase(B); }
    if (B.kills >= B.n || e > B.secs + 3) { B.over = true; B.prey = -1; B.who = null; B.legs = wayOf(nav, B.x, B.z, B.out[0], B.out[2], true) || []; act(B, 'run', 0); return; }
    if (!B.table && B.kills >= 5 && S.old >= 0) { const o = S.L[S.old], h = o.home >= 0 ? H[o.home] : null; B.table = 1; if (h) { let x = 0, z = 0, c = -1; for (let q = 0.75; q < 1.4 && (c < 0 || nav.kind[c] !== LOW); q += 0.15) { x = o.x + h.fx * q; z = o.z + h.fz * q; c = cellOf(nav, x, z); } if (c >= 0 && nav.kind[c] === LOW) { B.prey = -1; B.who = null; B.own = -1; B.spot = [Q(x), Q(nav.y[c] + nav.top[c] - 0.03), Q(z), o.x, o.z]; B.legs = wayOf(nav, B.x, B.z, x, z, true) || []; B.how = 'table'; act(B, 'run', 0); return; } } }
    const q = pick(B); if (!q) { act(B, 'look', 2); return; } take(B, q); chase(B); void p;
  }
  function chase(B) { B.legs = wayOf(nav, B.x, B.z, B.aim.x, B.aim.z, true) || [[B.aim.x, B.aim.z, 0, 0]]; B.re = S.tick + 2; if (B.act !== 'run') act(B, 'run', 0); }
  function ended(B) { // the act is over: what follows from it
    const a = B.act, p = mine(B);
    if (a === 'leap') { B.y = B.to[1]; if (B.how === 'table' && B.spot) { if (len(B.x - B.spot[0], B.z - B.spot[2]) < 0.2) { B.gaze = [B.spot[3], B.spot[4]]; B.spot = null; B.how = ''; B.todo = [['roar', 5], ['look', 4]]; return think(B); } act(B, 'run', 0); return; }
      if (B.hunts) { B.hunts = false; if (B.who) { { const c = near(nav, B.aim.x, B.aim.z, false, 6), [x, z] = c < 0 ? [B.aim.x, B.aim.z] : at(nav, c); S.fallen = S.fallen.filter((f) => f.who !== B.who).concat({ who: B.who, x: Q(x), y: Q(floor(x, z, B.y)), z: Q(z), t: S.tick, up: 0, left: 0 }); tell('player', { who: B.who, x: B.x, y: B.y, z: B.z, dx: B.dx, dz: B.dz, at: [Q(x), Q(z)], ...price('player') }); } mark(B.aim.x, B.aim.z, B.y, 0.7); act(B, 'over', 6); return; } if (B.own >= 0) { S.empty.push([B.own, S.tick, 0]); S.dead++; tell('own', { h: B.own, x: H[B.own].at[0], y: H[B.own].at[1], z: H[B.own].at[2], dx: B.dx, dz: B.dz, ...price('work') }); act(B, 'maul', 5); return; } if (p) { grab(B, p); return; } } act(B, 'run', 0); return; }
    if (a === 'burst') { act(B, 'run', 0); return think(B); }
    if (a === 'over' || a === 'maul' || a === 'toss' || a === 'drag') { if (p && p.st === 'held') { if (a === 'toss') { const s = rnd() < 0.5 ? 1 : -1; kill(p, Q(B.dz * s), Q(-B.dx * s), 2.4 + rnd() * 1.2); } else kill(p, B.dx, B.dz); B.kills++; } else if (B.own >= 0) B.kills++; B.prey = -1; B.own = -1; B.who = null; const t = (B.secs - (S.tick - B.t0) * DT - 4) / Math.max(1, B.n - B.kills); if (t > 1.5 && rnd() < 0.55) B.todo.push([rnd() < 0.3 ? 'roar' : 'look', 3]); }
    if (a === 'swipe') { B.prey = -1; }
    if (a === 'lick') { S.clean = S.clean || { t0: S.tick }; B.legs = []; const s = G.near(B.x, B.z, B.y); let end = G.ends[0], bd = -1; for (const g of G.ends) if (G.way(g)[s] !== g || s === g) { const d = len(N[g].x - B.x, N[g].z - B.z); if (d > bd) { bd = d; end = g; } } let k = s, n = 0; const T = G.way(end); while (n++ < 60) { B.legs.push([N[k].x, N[k].z, 0, 0, N[k].y]); if (k === end) break; k = T[k]; } B.gone = 1; act(B, 'run', 0); return; }
    think(B);
  }
  function grab(B, p) { const a = B.how, h = p.home, was = kindOf(p); free(p); if (p.st !== 'held') S.dead++; B.last = [p.x, p.z]; p.st = 'held'; p.act = a; p.t = 0; p.gore = 1; p.hx = S.tick; p.dx = Q(-B.dx); p.dz = Q(-B.dz); p.y = Q(floor(p.x, p.z, p.y)); tell('hit', { i: p.i, h, x: p.x, y: p.y, z: p.z, dx: B.dx, dz: B.dz, ...price(was) }); splash(p.x, p.z, p.i); act(B, a, a === 'toss' ? 6 : a === 'drag' ? 8 : 4 + Math.floor(rnd() * 3)); }
  function leaves(B) { if (B.done) return; if (B.gone) { B.done = 1; tell('gone', { x: B.x, z: B.z }); return; } B.gaze = B.last || [B.x + B.dx, B.z + B.dz]; S.clean = { t0: S.tick, pane: B.pane ? 0 : 9, at: B.pane, look: [B.at0[0], B.at0[2]], load: B.load, cage: B.pane && B.load ? 0 : 9, face: B.look, med: 2 }; S.call.push({ do: 'medic', t: S.tick }, { do: 'medic', t: S.tick }); { const v = B.all - B.sum; B.sum = B.all; tell('sit', { x: B.x, y: B.y, z: B.z, pay: v, sum: B.all, no: S.dead - S.dead0, by: B.by }); } act(B, 'lick', 13); }
  const push = (B) => { B.tr.push([Q(B.x), Q(B.y), Q(B.z), Q(B.dx), Q(B.dz)]); };
  function stepBeast(B) {
    if (B.done) { S.beast = null; return; } const n = HUNT.SUB; if (B.tr.length > n) B.tr = B.tr.slice(-n); const over = S.tick - B.at, p = mine(B); if (!over && B.act === 'leap') { push5(B); return; } if (p && !LOST[p.st] && p.st !== 'gone') B.aim = m(p);
    if (B.act === 'leap') { const a = B.from, b = B.to; for (let i = 1; i <= n; i++) { const u = Math.min(1, (over - 1 + i / n) / B.len); B.x = a[0] + (b[0] - a[0]) * u; B.z = a[2] + (b[2] - a[2]) * u; B.y = a[1] + (b[1] - a[1]) * u + B.arc * 4 * u * (1 - u); push(B); } }
    else if (B.act === 'run' || B.act === 'swipe') run(B, B.act === 'swipe' ? 0.72 : 1);
    else if (B.act === 'drag') { const c = 0.42; for (let i = 0; i < n; i++) { const x = B.x - B.dx * c / n, z = B.z - B.dz * c / n, k = cellOf(nav, x, z); if (over > 1 && k >= 0 && nav.kind[k] === FREE) { B.x = x; B.z = z; } push(B); } if (p && p.st === 'held') { p.x = Q(B.x + B.dx * 1.05); p.z = Q(B.z + B.dz * 1.05); } }
    else { if ((B.act === 'look' || B.act === 'roar' || B.act === 'lick') && B.gaze) { const d = len(B.gaze[0] - B.x, B.gaze[1] - B.z) || 1; for (let i = 0; i < n; i++) { turnTo(B, (B.gaze[0] - B.x) / d, (B.gaze[1] - B.z) / d, 0.09); push(B); } } else for (let i = 0; i < n; i++) push(B); B.v = 0; }
    if (B.act === 'maul' && p && p.st === 'held') { p.x = Q(B.x + B.dx * 0.62); p.z = Q(B.z + B.dz * 0.62); if (over === 2 || over === 4) tell('bite', { x: p.x, y: B.y, z: p.z }); } if (B.act === 'toss' && p && p.st === 'held') { p.x = Q(B.x + B.dx * 0.8); p.z = Q(B.z + B.dz * 0.8); if (over === 2 || over === 4) { tell('bite', { x: p.x, y: B.y + 0.6, z: p.z }); mark(p.x + (rnd() - 0.5) * 2, p.z + (rnd() - 0.5) * 2, B.y, 0.35); } }
    if (B.act !== 'run' && S.tick - B.at >= B.len) ended(B);
    // fear goes with it; who is under its feet is bowled over
    for (const q of S.L) { if (!lives(q) || q.i === S.old) continue; const d = len(q.x - B.x, q.z - B.z); if (d < 12 && q.f > 0 && (q.st === 'run' || q.st === 'freeze')) { q.sx = Q(B.x); q.sz = Q(B.z); } if (Math.abs(q.y - B.y) > 1.6) continue; if (d < 7.5 && q.i !== B.prey) alarm(q, d < 4 ? 1 : 0.8, B.x, B.z); if (d < 0.6 && B.act === 'run' && q.i !== B.prey && q.home < 0 && !q.job && q.st !== 'fall') { q.st = 'fall'; q.f = 1; q.t = ticks(2 + rnd() * 2); } }
  }
  function turnTo(B, x, z, k) { let a = B.dx + (x - B.dx) * k, b = B.dz + (z - B.dz) * k; if (B.dx * x + B.dz * z < -0.7) { a += -B.dz * k * 1.2; b += B.dx * k * 1.2; } const l = len(a, b) || 1; B.dx = a / l; B.dz = b / l; }
  function run(B, slow) {
    if (B.act === 'swipe' && S.tick - B.at === 1) { const p = mine(B); if (p && lives(p)) { const s = (p.x - B.x) * B.dz - (p.z - B.z) * B.dx > 0 ? 1 : -1; let x = B.dx * 0.55 + B.dz * s * 0.83, z = B.dz * 0.55 - B.dx * s * 0.83; const c = cellOf(nav, p.x + x * 2, p.z + z * 2); if (c < 0 || nav.kind[c] === NONE) { x = B.dx; z = B.dz; } kill(p, Q(x), Q(z), 1.8 + rnd() * 1.4); B.kills++; B.side = s; } }
    if (B.act === 'run' && !B.gone && !B.over && S.tick >= B.re && (B.prey >= 0 || B.who)) { if (B.prey >= 0 && !lives(S.L[B.prey])) { think(B); if (B.act !== 'run') return push5(B); } chase(B); }
    const h = h1; for (let i = 0; i < HUNT.SUB; i++) {
      if (B.act === 'leap') { push(B); continue; } const L = B.legs[0];
      if (B.act === 'run' && !B.gone && !B.over && B.aim && B.how !== 'table' && (B.prey >= 0 || B.who || B.own >= 0)) { const x = B.aim.x - B.x, z = B.aim.z - B.z, d = len(x, z); // near enough
        if (B.how === 'swipe') { if (d < 1.25) { act(B, 'swipe', 3); push(B); continue; } }
        else if (d < 3.3 && (d < 1.4 || seen(B, B.aim))) { const p = mine(B), k = Math.max(0, d - 0.72) / (d || 1); if (p) { const s = p.st; if (p.home < 0 && s !== 'fall') { p.st = 'caught'; p.v = 0; face(p, B.x, B.z); } else if (p.home >= 0) p.act = 'look'; } B.hunts = true; leap(B, B.x + x * k, B.z + z * k, d > 1.6 ? 2 : 1, 0.18 + d * 0.13); push(B); continue; } }
      if (!L) { if (B.act === 'run') { if (B.gone || B.over) { leaves(B); } else if (B.how === 'table' && B.spot) hop(B); else think(B); } push(B); continue; }
      if (B.how === 'table' && B.spot && !B.over && len(B.spot[0] - B.x, B.spot[2] - B.z) < 3.4 && seen(B, { x: B.spot[0], z: B.spot[2] })) { hop(B); push(B); continue; }
      const x = L[0] - B.x, z = L[1] - B.z, d = len(x, z);
      if (L[2] && B.act === 'run') { const f = B.dx * x + B.dz * z; if (B.y > 0.3 + floor(B.x, B.z, B.y) || f > 0.8 * d) { B.legs.shift(); leap(B, L[0], L[1], Math.max(2, Math.round(d / 8.5 / DT)), Math.max(0.3, L[3] + 0.3 - Math.max(0, B.y - floor(L[0], L[1], B.y)) * 0.5)); push(B); continue; } }
      if (d < Math.max(0.3, B.v * h * 1.3)) { B.legs.shift(); if (L[4] !== undefined) B.y = L[4]; push(B); continue; } if (L[2] && B.act !== 'run') { push(B); continue; }
      turnTo(B, x / d, z / d, B.v < 3 ? 0.4 : 0.24); const f = Math.max(0, B.dx * x / d + B.dz * z / d), top = HUNT.V * slow * (0.25 + 0.75 * f) * (B.over && !B.gone ? Math.min(1, 0.3 + d / 5) : 1); B.v += Math.max(-1.6, Math.min(1.1, top - B.v)); B.x += (B.dx * 0.6 + x / d * 0.4) * B.v * h; B.z += (B.dz * 0.6 + z / d * 0.4) * B.v * h;
      { const y = L[4] !== undefined ? B.y + (L[4] - B.y) * Math.min(1, B.v * h / d) : floor(B.x, B.z, B.y); B.y += (y - B.y) * 0.5; } push(B);
    }
  }
  const push5 = (B) => { for (let i = 0; i < HUNT.SUB; i++) push(B); };
  const hop = (B) => { const s = B.spot, y = s[1], d = len(s[0] - B.x, s[2] - B.z); leap(B, s[0], s[2], Math.max(2, Math.round(d / 7 / DT)), 0.45, y); };
  const seen = (B, q) => { const l = len(q.x - B.x, q.z - B.z), k = Math.max(1, Math.ceil(l / 0.25)); for (let i = 1; i < k; i++) { const c = cellOf(nav, B.x + (q.x - B.x) * i / k, B.z + (q.z - B.z) * i / k); if (c < 0 || (nav.kind[c] === NONE && l * (1 - i / k) > 0.7)) return false; } return true; };

  // ---- afterwards. A job: { do, legs, ... }
  const walkTo = (p, x, z) => wayOf(nav, p.x, p.z, x, z, false) || [[x, z, 0, 0]];
  const street = (p, legs, end) => { const l = legs[legs.length - 1] || [p.x, p.z]; let k = G.near(l[0], l[1], p.y), n = 0; const T = G.way(end); while (n++ < 60) { legs.push([N[k].x, N[k].z, 0, 0, N[k].y]); if (k === end) break; k = T[k]; } return legs; };
  const off = (p) => { p.job = null; p.act = ''; const k = G.near(p.x, p.z, p.y); p.st = 'walk'; p.goal = -1; p.p = -1; p.n = k; p.sp = Q(0.9 + rnd() * 0.5); };
  const away = (p) => { let end = G.ends[0], bd = 1e9; for (const g of G.ends) if (G.way(g)[G.near(p.x, p.z, p.y)] !== g) { const d = len(N[g].x - p.x, N[g].z - p.z), w = d < 24 ? 200 - d : d; if (w < bd) { bd = w; end = g; } } const o = nearDoor(p, end); return street(p, walkTo(p, o[0], o[1]), end); };   // (the nearest way out of sight)
  const wayIn = (p, x, z) => { if (inside(p)) return walkTo(p, x, z); const L = [], g = G.near(nav.from[0], nav.from[2], nav.from[1]), T = G.way(g); let k = G.near(p.x, p.z, p.y), n = 0; while (n++ < 90) { L.push([N[k].x, N[k].z, 0, 0, N[k].y]); const c = cellOf(nav, N[k].x, N[k].z); if (k === g || (c >= 0 && nav.kind[c] === FREE)) break; k = T[k]; } return L.concat(wayOf(nav, N[k].x, N[k].z, x, z, false) || [[x, z, 0, 0]]); };
  const hire = (x, z) => { let b = null, bd = 1e9; for (const p of S.L) { if (!['walk', 'idle', 'stare', 'back', 'calm'].includes(p.st) || p.f > 0.2 || p.home >= 0 || !inside(p)) continue; const d = len(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return b; };
  function clean(K) {
    if (S.beast && !S.beast.gone) return; if ((S.tick - K.t0) % 6 !== 0) return; const s = (S.tick - K.t0) * DT; if (s < 5) return; const J = S.L.filter((p) => p.job), has = (d) => J.filter((p) => p.job.do === d).length;
    // help: two medics, called when it is out; a pane when no player lies on the floor any more; then the cage with the new one
    const lying = S.fallen.some((f) => !f.up); if (lying || S.L.some((p) => p.st === 'down' || p.st === 'flung')) { const n = has('medic') + S.call.filter((c) => c.do === 'medic').length; if (n < 2 && !(K.med > 3)) { S.call.push({ do: 'medic', t: S.tick }); K.med = (K.med || 0) + 1; } }
    if (K.cage === 0 && K.pane === 1) { K.cage = 1; K.cageT = S.tick; S.call.push({ do: 'cage', t: S.tick }); } if (K.cage === 1 && (S.tick - K.cageT) * DT > AID.CAGE && !J.some((p) => p.job.do === 'cage' && p.job.w)) loaded(K);
    if (K.pane === 0 && s > 14 && (!lying || s > 50)) { const p = hire(K.at[0], K.at[1]) || (s > 40 ? S.L.find((q) => q.st === 'walk' && !q.job && inside(q)) : null); if (p) { p.st = 'job'; p.act = ''; p.sp = 1.35; p.job = { do: 'pane', legs: walkTo(p, K.at[0], K.at[1]), n: 26 }; K.pane = 1; } }
    const dirty = S.marks.filter((q) => !q[5] && !J.some((p) => p.job.k === q[4] + ':' + q[0])); if (dirty.length && has('mop') < HUNT.MOPS && s > 7) { const q = dirty[0], p = hire(q[0], q[1]); if (p) { p.st = 'job'; p.act = ''; p.sp = 1.25; mopNext(p, dirty); } }
    const bodies = S.L.filter((p) => p.st === 'down' && !J.some((q) => q.job.i === p.i) && (p.br < 0.25 || s > 55));   // (for one in four no medic can do anything)
    if (bodies.length && has('haul') < HUNT.CREW) { const b = bodies[0], p = hire(b.x, b.z); if (p) { p.st = 'job'; p.act = ''; p.sp = 1.5; p.job = { do: 'haul', i: b.i, legs: walkTo(p, b.x + b.dx * 1.1, b.z + b.dz * 1.1), n: 0 }; } }
    if (!bodies.length && !lying && !S.L.some((p) => p.st === 'down') && !dirty.length && !J.some((p) => p.job.do !== 'work') && K.pane !== 0 && K.cage !== 0 && K.cage !== 1 && s > 30) { S.clean = null; S.old = -1; S.marks = S.marks.filter((q) => !q[5] || S.tick - q[5] < 20); }
  }
  const loaded = (K) => { K.cage = 9; S.shut = null; S.call = S.call.filter((c) => c.do !== 'cage'); tell('loaded', {}); };
  const helped = (f, self) => { f.up = S.tick; tell('up', { who: f.who, x: f.x, z: f.z, self: self ? 1 : 0 }); };
  // whom a medic goes to: the players on the floor, then whoever can still be helped; nobody left: off he goes
  function nextOne(p) { const j = p.job, busy = (k, v) => S.L.some((q) => q !== p && q.job && q.job.do === 'medic' && q.job[k] === v), best = (L) => { let b = null, bd = 1e9; for (const q of L) { const d = len(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; b = q; } } return b; }; p.act = ''; j.w = 0; j.who = null; j.i = -1;
    const f = S.fallen.find((q) => !q.up && !busy('who', q.who));   // (who fell first: whoever let it out)
    if (f) { j.who = f.who; j.to = [f.x, f.z]; j.legs = wayIn(p, f.x, f.z); p.sp = 4.3; return; }
    const b = best(S.L.filter((q) => q.st === 'down' && q.br >= 0.25 && !S.L.some((o) => o !== p && o.job && o.job.i === q.i))); if (b) { j.i = b.i; j.to = [b.x, b.z]; j.legs = wayIn(p, b.x, b.z); p.sp = 3.6; return; } j.out = 1; j.legs = away(p); p.sp = 2.2; }
  function rise(b) { b.st = 'calm'; b.act = 'rise'; b.at = ticks(1.6); b.t = ticks(4 + rnd() * 3); b.v = 0; b.home = -1; b.goal = -1; b.p = -1; b.n = G.near(b.x, b.z, b.y); b.f = b.wait = b.tell = 0; b.spent = ticks(12); b.gore = Q(Math.min(b.gore, 0.6)); tell('healed', { i: b.i, x: b.x, y: b.y, z: b.z }); }
  function medic(p) { const j = p.job; if (j.out) { if (j.legs.length) { go(p, p.sp); return; } p.st = 'gone'; p.job = null; p.act = ''; return; } const f = j.who ? S.fallen.find((q) => q.who === j.who) : null, b = j.i >= 0 ? S.L[j.i] : null, q = f && !f.up ? f : b && b.st === 'down' ? b : null; if (!q) return nextOne(p);
    const d = len(q.x - p.x, q.z - p.z); if (!j.w) { if (d < 0.85 && Math.abs(q.y - p.y) < 0.8) { j.legs = []; j.w = f ? AID.CARE : AID.TOUCH; p.v = 0; p.act = 'cpr'; face(p, q.x, q.z); if (f) tell('patch', { who: f.who, i: p.i }); return; } if (!j.legs.length || (S.tick % 5 === 0 && len(q.x - j.to[0], q.z - j.to[1]) > 0.6)) { j.to = [q.x, q.z]; j.legs = inside(p) ? walkTo(p, q.x, q.z) : wayIn(p, q.x, q.z); if ((j.tries = (j.tries || 0) + 1) > 30) { j.tries = 0; if (f) helped(f, true); else rise(b); return nextOne(p); } }   /* (he can't get to him: he gets up by himself) */ go(p, p.sp); return; }
    p.v = 0; face(p, q.x, q.z); if (f && (j.w === 11 || j.w === 5)) tell('jolt', { who: f.who, x: f.x, y: f.y, z: f.z }); if (--j.w > 0) return; j.tries = 0; if (f) helped(f); else rise(b); nextOne(p); }
  // the cage: pushed in from the street to behind the machine; it waits for the pane, turns, opens, he goes in, it is pushed out again
  function cage(p) { const j = p.job, K = S.clean; if (j.legs.length) { p.act = 'push'; go(p, p.sp); return; } p.v = 0; if (j.out) { p.st = 'gone'; p.job = null; p.act = ''; return; } if (!K || K.cage === 9 && !j.w) { j.out = 1; j.legs = away(p); return; } p.act = ''; p.dx = -1; p.dz = 0; if (!j.w) { if (!K.in) return; j.w = AID.LOAD; j.t = S.tick; tell('cage', { x: j.c[0], z: j.c[1] }); S.lane = { x: j.c[0], z: j.c[1], r: 1.6, till: S.tick + AID.LOAD }; } if (j.w === 12) loaded(K); if (j.w > 24 || j.w < 12) p.act = 'fix'; if (--j.w <= 0) { p.act = ''; j.out = 1; j.w = 0; j.legs = away(p); } }
  function mopNext(p, L) { let b = null, bd = 1e9; for (const q of L) { const d = len(q[0] - p.x, q[1] - p.z); if (d < bd) { bd = d; b = q; } } if (!b) return off(p); const d = bd || 1, ux = (p.x - b[0]) / d, uz = (p.z - b[1]) / d; p.job = { do: 'mop', k: b[4] + ':' + b[0], legs: walkTo(p, b[0] + ux * 0.75, b[1] + uz * 0.75), n: 9 + Math.round(b[3] * 6), x: b[0], z: b[1] }; }
  function go(p, sp) { let left = sp * DT; p.v = sp; while (left > 1e-3 && p.job.legs.length) { const L = p.job.legs[0], dx = L[0] - p.x, dz = L[1] - p.z, d = len(dx, dz); if (d <= left + 0.02) { p.x = Q(L[0]); p.z = Q(L[1]); if (L[4] !== undefined) p.y = Q(L[4]); left -= d; p.job.legs.shift(); continue; } p.dx = Q(dx / d); p.dz = Q(dz / d); p.x = Q(p.x + dx / d * left); p.z = Q(p.z + dz / d * left); p.y = Q(L[4] !== undefined ? p.y + (L[4] - p.y) * left / d : floor(p.x, p.z, p.y)); left = 0; } return !p.job.legs.length; }
  // one step of somebody in one of the states of this file; true: it was his
  function live(p) {
    if (p.gore > 0 && !LOST[p.st]) p.gore = Math.max(0, Q(p.gore - 0.0025));
    switch (p.st) {
      case 'caught': p.v = 0; if (!S.beast || (S.beast.prey !== p.i && ++p.t > 5)) { p.st = 'freeze'; p.t = 5; } return true;
      case 'held': p.v = 0; if (!S.beast || S.beast.prey !== p.i) lie(p); return true;
      case 'flung': { const x = p.x + p.hx, z = p.z + p.hz, c = cellOf(nav, x, z); if (c < 0 || nav.kind[c] === FREE) { p.x = Q(x); p.z = Q(z); } p.v = 0; if (--p.t <= 0) lie(p); return true; }
      case 'down': p.v = 0; return true;
      case 'hauled': { const q = S.L[p.home2]; if (!q || q.st === 'gone') { if (q) { p.st = 'gone'; p.gore = 0; } else lie(p); return true; } if (!q.job || q.job.i !== p.i) { p.st = 'down'; p.hx = S.tick - 60; return true; } const dx = q.x - p.x, dz = q.z - p.z, d = len(dx, dz); if (d > 1.15) { const k = (d - 1.15) / d; p.x = Q(p.x + dx * k); p.z = Q(p.z + dz * k); p.v = q.v; } else p.v = 0; if (d > 0.1) { p.dx = Q(p.dx + (dx / d - p.dx) * 0.5); p.dz = Q(p.dz + (dz / d - p.dz) * 0.5); } p.y = Q(q.y); return true; }
      case 'hide': p.v = 0; if (p.f < 0.12) { p.st = 'sit'; p.act = 'look'; p.at = ticks(4); p.t = Math.max(p.t, ticks(20 + rnd() * 30)); } return true;
      case 'job': work(p); return true;
      default: return false;
    }
  }
  function work(p) {
    const j = p.job; if (!j) return off(p); if (j.do === 'medic') return medic(p); if (j.do === 'cage') return cage(p); if (j.legs.length) { go(p, p.sp); return; } p.v = 0;
    if (j.do === 'haul') { const b = S.L[j.i]; if (!j.n) { if (b.st !== 'down') return off(p); j.n = 1; j.w = 5; face(p, b.x, b.z); p.act = 'bend'; return; } if (j.w > 0) { if (--j.w > 0) return; p.act = 'haul'; p.sp = Q(1.15 + rnd() * 0.25); b.st = 'hauled'; b.home2 = p.i; b.t = 0; j.legs = away(p); return; } b.st = 'gone'; b.gore = 0; b.st = 'gone'; p.st = 'gone'; p.job = null; p.act = ''; p.gore = 0; return; }
    if (j.do === 'mop') { const q = S.marks.find((r) => r[4] + ':' + r[0] === j.k); if (!q || q[5]) { const L = S.marks.filter((r) => !r[5] && !S.L.some((o) => o.job && o !== p && o.job.k === r[4] + ':' + r[0])); p.act = ''; return L.length ? mopNext(p, L) : off(p); } p.act = 'mop'; face(p, j.x, j.z); q[6] = Q(Math.min(1, q[6] + 1 / j.n)); if (q[6] >= 1) q[5] = S.tick; return; }
    if (j.do === 'pane') { p.act = 'fix'; if (S.clean) face(p, S.clean.look ? S.clean.look[0] : p.x + p.dx, S.clean.look ? S.clean.look[1] : p.z + p.dz); if (j.n === 8) { tell('pane', { x: p.x, z: p.z }); if (S.clean && S.clean.cage < 9) S.clean.in = 1; else S.shut = null; } if (--j.n <= 0) off(p); return; }
    if (j.do === 'work') { const h = j.h; p.job = null; p.act = ''; settle(p, h); p.act = 'tie'; p.at = ticks(2.2); tell('staff', { h, i: p.i }); return; }
    off(p);
  }
  // the last point of the walks inside the room on the way out: from there on he keeps to the street
  const nearDoor = (p, end) => { const T = G.way(end); let k = G.near(p.x, p.z, p.y), b = k, n = 0; while (n++ < 40 && k !== end) { const c = cellOf(nav, N[k].x, N[k].z); if (c >= 0 && nav.kind[c] === FREE) b = k; else if (n > 1) break; k = T[k]; } return [N[b].x, N[b].z]; };
  function input(e) {
    if (e.k === 'cue' && e.what === 'hunt') { const was = S.beast; start(e); if (S.beast !== was) S.shut = e.hunt.pane && e.spot ? { spot: e.spot, t: S.tick } : null; }
    else if (e.k === 'cue' && e.what === 'hurt') { const R = (e.s || 0.3) * 10, [x, , z] = e.at; tell('blast', { x, z, r: R }); let n = 0; for (const p of S.L) if (lives(p) && Math.abs(p.y - e.at[1]) < 3) { const dx = p.x - x, dz = p.z - z, d = len(dx, dz) || 1; if (d < R) { kill(p, Q(dx / d), Q(dz / d), 1.2 + (1 - d / R) * 2); n++; } } if (n) S.clean = S.clean || { t0: S.tick, pane: 9 }; }
    else if (e.crew) { const { i, do: d, at: a } = e.crew, p = S.L[i], k = S.call.findIndex((c) => c.do === d); if (k < 0 || !p || LOST[p.st] || p.job) return; S.call.splice(k, 1); if (!S.clean) return; free(p); p.st = 'job'; p.act = ''; p.f = p.wait = p.tell = p.gore = 0; p.spent = ticks(60); p.goal = -1; p.v = 0; p.dye = -1; p.b = d === 'cage' ? 2 : S.L.some((q) => q.job && q.job.do === 'medic') ? 4 : 0; p.x = Q(a[0]); p.y = Q(a[1]); p.z = Q(a[2]); if (d === 'medic') { p.job = { do: 'medic', legs: [], w: 0, who: null, i: -1, to: [0, 0] }; nextOne(p); } else { const [x, z] = S.clean.load; p.sp = 2.6; p.job = { do: 'cage', w: 0, c: [x, z], legs: [...wayIn(p, x + 2.6, z), [x + 1.3, z, 0, 0]] }; } }
    else if (e.fell) { const f = S.fallen.find((q) => q.who === e.fell.who && !q.up); if (f) { const c = near(nav, e.fell.x, e.fell.z, false, 3); if (c < 0) return; f.x = Q(e.fell.x); f.z = Q(e.fell.z); f.y = Q(nav.y[c]); mark(f.x, f.z, f.y, 0.4); } }
    else if (e.fled) { const f = S.fallen.find((q) => q.who === e.fled && !q.up); if (f) f.up = S.tick; }
    else if (e.prey) { const B = S.beast, q = e.prey; if (!B || B.over) return; if (B.who === q.who) { if (B.act === 'run') B.aim = { x: q.x, z: q.z }; return; } if (B.had.includes(q.who)) return; B.next = q; }
    else if (e.staff) { const { i, h, at: a } = e.staff, p = S.L[i], k = S.empty.findIndex((q) => q[0] === h); if (k < 0) return; if (H[h].do === 'own') { S.empty.splice(k, 1); tell('staff', { h, i: -1 }); return; } if (!p || LOST[p.st] || p.job) return; S.empty.splice(k, 1); if (LOST[p.st] || occ[h] >= 0) return; if (p.home >= 0) { occ[p.home] = -1; p.home = -1; } occ[h] = i; p.f = p.wait = p.tell = 0; p.spent = ticks(12); p.gore = 0; p.st = 'job'; p.act = ''; p.x = Q(a[0]); p.y = Q(a[1]); p.z = Q(a[2]); p.sp = 2.3; p.goal = -1; p.job = { do: 'work', h, legs: [...walkTo(p, H[h].at[0], H[h].at[2]), [H[h].at[0], H[h].at[2], 0, 0]] }; p.dx = 0; p.dz = 1; }
  }
  return { input, live, inside, step() { if (S.shut && S.tick - S.shut.t > 180 / DT) S.shut = null; if (S.beast) stepBeast(S.beast); if (S.fallen.length) { const out = !S.beast || S.beast.gone; for (const f of S.fallen) if (!f.up) { if (out) f.left++; if ((f.left > AID.ALONE / DT && !S.L.some((p) => p.job && p.job.who === f.who && p.job.w)) || S.tick - f.t > AID.MOST / DT) helped(f, true); } S.fallen = S.fallen.filter((f) => !f.up || S.tick - f.up < 100); } if (S.clean) clean(S.clean); if (S.marks.length && S.tick % 25 === 0) S.marks = S.marks.filter((q) => (!q[5] || S.tick - q[5] < 10) && S.tick - q[4] < 2400); while (S.news.length && S.tick - S.news[0].t > 50) S.news.shift(); },
    save: () => ({ beast: S.beast, marks: S.marks, empty: S.empty, clean: S.clean, dead: S.dead, dead0: S.dead0, old: S.old, shut: S.shut, fallen: S.fallen, call: S.call }), load(d) { if (d) Object.assign(S, JSON.parse(JSON.stringify(d))); S.news = []; } };
}
