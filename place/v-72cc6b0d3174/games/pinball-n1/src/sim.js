// HIGH TIDE: the physics and the rules. Pure and deterministic, no browser, runs in the headless check.
// World: x right, y up, in table units (the ball is 1.8 across, a place is about 64 x 40). The sea is below.
import { PLACES, POOL, GIFTS } from './places.js';
export const R = 1.1, G = 36, DT = 1 / 480, FLEN = 7, FR = 0.55;
// six hits in one flight and the ball burns: until it touches a flipper every blow counts one more
export const COMET = 6;
export const REACH = 17, FUSE = 2.4, PULL = 5.5, PULL_RATE = 28, VMAX = 78;
const REST = -0.52, UP = 0.5, W_UP = 8.6, W_DN = 9;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ---- contact helpers (used by the things in places.js too) ----
// pushes the ball out along (nx,ny) and bounces it off a surface moving at (sx,sy); returns the closing speed
export function bounce(b, nx, ny, depth, e, sx = 0, sy = 0, mu = 0.02) {
  b.x += nx * depth; b.y += ny * depth;
  const rx = b.vx - sx, ry = b.vy - sy, vn = rx * nx + ry * ny;
  if (vn >= 0) return 0;
  const ee = vn > -3 ? 0 : e, j = -(1 + ee) * vn;
  b.vx += nx * j; b.vy += ny * j;
  const tx = -ny, ty = nx, vt = rx * tx + ry * ty, f = clamp(vt, mu * vn, -mu * vn); b.vx -= tx * f; b.vy -= ty * f;
  return -vn;
}
export function hitCapsule(b, x1, y1, x2, y2, r, e, out) {
  const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy, k = L ? clamp(((b.x - x1) * dx + (b.y - y1) * dy) / L, 0, 1) : 0;
  const px = b.x - x1 - dx * k, py = b.y - y1 - dy * k, d2 = px * px + py * py, m = r + R;
  if (d2 >= m * m) return -1;
  const d = Math.sqrt(d2) || 1e-6, nx = px / d, ny = py / d;
  if (out) { out.nx = nx; out.ny = ny; out.k = k; }
  return bounce(b, nx, ny, m - d, e);
}
export function hitCircle(b, x, y, r, e, sx = 0, sy = 0, out) {
  const px = b.x - x, py = b.y - y, d2 = px * px + py * py, m = r + R;
  if (d2 >= m * m) return -1;
  const d = Math.sqrt(d2) || 1e-6; if (out) { out.nx = px / d; out.ny = py / d; }
  return bounce(b, px / d, py / d, m - d, e, sx, sy);
}

export function createSim(seed = 1, opt = {}) {
  const S = {
    seed, t: 0, mode: 'idle', score: 0, balls: 3, day: 1, stage: 0, visited: [], gifts: [], hooksMax: 3, hooks: 3, tide: 1, reach: REACH, heavy: 1, force: 1, comet: false, dropT: 0, skipMax: 0, skips: 0,
    ball: { x: 0, y: 0, vx: 0, vy: 0, spin: 0, a: 0 }, rope: null, aim: null, sea: 1, seaTop: 0, chain: 0, bestChain: 0, flight: 0, place: null, next: null, old: null, leapT: 0, leap: null,
    events: [], stats: { places: 0, lost: 0, ropes: 0, flips: 0, jobs: 0, high: 0, low: 0, lostAt: [], met: [] }, saveT: 0, doorsOpen: false, still: 0, out: 0, bonus: 0, sinceOpen: 0, r: rng(seed), acc: 0,
  };
  const ev = (type, o) => { const e = o || {}; e.type = type; S.events.push(e); };
  S.ev = ev;
  // the doors open, the sea rises faster and everything pays double: leave, or stay and be greedy
  S.addScore = (n, x, y, what) => {
    S.chain++; if (S.chain === COMET && S.mode === 'play') ev('comet', { x: S.ball.x, y: S.ball.y }); S.bestChain = Math.max(S.bestChain, S.chain);
    const m = Math.min(S.chain, 12), v = Math.round(n * m * (S.stage + 1 + (S.day - 1) * 5) * (S.doorsOpen && what !== 'job' ? 2 : 1) / 10) * 10;S.score += v; ev('score', { v, m, x, y, what });
  };
  // one step of the place's job: n points of work, pushes the sea down
  S.work = (n = 1, x = S.ball.x, y = S.ball.y) => {
    const p = S.place; if (S.doorsOpen) return;
    p.job.have = Math.min(p.job.need, p.job.have + n); S.tide = Math.max(1, S.tide - p.ease * 0.8 * n); S.sea = p.swell ? S.sea : S.tide; ev('work', { x, y, have: p.job.have, need: p.job.need });
    if (p.job.have >= p.job.need) { S.doorsOpen = true; S.sinceOpen = 0; S.stats.jobs++; S.addScore(1000, x, y, 'job'); ev('open', { x, y }); if (p.last) p.finish?.(S); }
  };
  // overtime: once the doors are open, the lamps and the kites come back for another round
  S.refresh = () => { const q = S.place.things.filter((d) => d.type === 'lamp' || d.type === 'charm'); if (S.doorsOpen && q.length && !q.some((d) => d.type === 'lamp' ? !d.lit : !d.got)) for (const d of q) { d.lit = d.got = false; d.t = 9; } };
  function build(name) {
    const p = PLACES[name].make({ day: S.day, r: S.r }); p.name = name; p.title = PLACES[name].title; p.last = !!PLACES[name].last;
    p.flips = p.flips.map((f) => ({ up: 1, ...f, a: REST, w: 0, on: false }));
    p.posts.forEach((q, i) => { q.i = i; });
    const n = p.job.need; p.ease = p.ease ?? 5 / n;
    // later days change the world itself: the pulleys drift, then the sea breathes, then both and faster
    const d = S.day; if (d === 2 || d >= 4) { p.twist = d > 4 ? 'everything, faster' : d === 4 ? 'drifting pulleys and a breathing sea' : 'the pulleys drift'; p.posts.forEach((q, i) => { if (q.move) return; const x0 = q.x, y0 = q.y, w = 0.9 + (i % 3) * 0.22, a = 3 + (d > 4 ? 1 : 0); q.x0 = x0; q.y0 = y0; q.a = a; q.move = (u, t) => { u.x = Math.min(p.W - 3, Math.max(3, x0 + Math.sin(t * w + i * 2.1) * a)); u.y = y0; }; }); }
    if (d >= 3) { p.swell = 2.2; p.twist = p.twist || 'the sea breathes'; }
    return p;
  }
  function rise(p) { const base = p.riseT ?? 95; return (p.flipY - 1.4) / (base * Math.pow(0.82, S.day - 1) * (S.doorsOpen ? 0.6 : 1) * (S.gifts.includes('calm') ? 1.4 : 1)); }
  function enter() {
    const p = S.place; S.mode = 'play'; S.sea = S.tide = 1; S.doorsOpen = false; S.saveT = S.stats.places ? 6 : 15; S.rope = null; S.skips = S.skipMax; S.hooks = S.hooksMax; S.still = 0;
    p.routes = pickRoutes(); S.stats.places++; S.stats.met.push([Math.round(S.t), p.name]); ev('arrive', { name: p.title });
  }
  function serve() {
    const p = S.place, b = S.ball; b.x = p.serve[0]; b.y = p.serve[1]; b.vx = p.serve[2]; b.vy = p.serve[3]; S.rope = null; S.hooks = S.hooksMax; S.chain = 0; S.skips = S.skipMax; S.still = 0;
  }
  function pickRoutes() {
    if (S.place.last) return [{ name: null, day: true }, { name: null, day: true }];
    if (S.stage >= 3) return [{ name: 'sun' }, { name: 'sun', gift: pickGift() }];
    const left = POOL.filter((n) => !S.visited.includes(n)); const src = left.length >= 2 ? left : POOL.filter((n) => n !== S.place.name);
    const a = src[Math.floor(S.r() * src.length)]; const c = src.filter((n) => n !== a), b = c[Math.floor(S.r() * c.length)];
    return [{ name: a }, { name: b, gift: pickGift() }];
  }
  function pickGift() { const g = GIFTS.filter((q) => !(q.once && S.gifts.includes(q.id))); return g[Math.floor(S.r() * g.length)].id; }
  const near = (x) => S.place.drains.reduce((a, c) => Math.abs(c - x) < Math.abs(a - x) ? c : a);
  S.giveGift = (id) => {
    S.gifts.push(id);
    if (id === 'rope') { S.hooksMax++; } if (id === 'long') S.reach += 5; if (id === 'heavy') S.heavy = 2; if (id === 'skip') S.skipMax++; if (id === 'ball') S.balls++;
    ev('gift', { id });
  };
  S.start = (name = opt.place || 'pier') => {
    S.stage = opt.stage || 0; S.day = opt.day || 1; S.visited.push(name); S.place = build(name); S.mode = 'leap'; S.leapT = 0; S.old = null;
    S.leap = { x0: -46, y0: 2, x1: S.place.serve[0], y1: S.place.serve[1], T: 1.9, h: 16, rise: 0 }; ev('leap', { name: S.place.title, first: true }); posLeap();
  };
  function posLeap() {
    const l = S.leap, k = Math.min(1, S.leapT / l.T), b = S.ball; b.a -= DT * 14;
    if (l.v) { const q = 1 - k, h0 = (1 + 2 * k) * q * q, h1 = k * q * q * l.T, h2 = k * k * (3 - 2 * k), h3 = -k * k * q * l.T, x = b.x, y = b.y; b.x = h0 * l.x0 + h1 * l.v[0] + h2 * l.x1 + h3 * l.w[0]; b.y = h0 * l.y0 + h1 * l.v[1] + h2 * l.y1 + h3 * l.w[1]; b.vx = (b.x - x) / DT; b.vy = (b.y - y) / DT; return; }
    b.vx = (l.x1 - l.x0) / l.T; b.vy = (l.y1 - l.y0 + 4 * l.h * (1 - 2 * k)) / l.T; b.x = l.x0 + (l.x1 - l.x0) * k; b.y = l.y0 + (l.y1 - l.y0) * k + 4 * l.h * k * (1 - k);
  }
  // (the ring is wide, middling or tight in turn, so the rope's length is the skill)
  // out at sea stands one mast with a pulley and a ring of stars: catch it with the rope and swing round it on the way
  function stepLeap(inp) {
    const l = S.leap, b = S.ball, m = l.mast; l.rise += DT; S.aim = null;
    if (m) { const d = Math.hypot(b.x - m.x, b.y - m.y); if (!m.used && d < S.reach && b.x < m.x + 8) S.aim = m; if (S.aim && inp.rope && !prevRope && !S.rope) { m.used = true; S.rope = { post: m, L: d, L0: d, hand0: Math.hypot(inp.mx - m.x, inp.my - m.y), t: 0, taut: true, a: Math.atan2(b.y - m.y, b.x - m.x), v: 46 }; ev('hook', { post: m }); } }
    const r = S.rope; if (r) {
      r.t += DT; const want = Math.max(5, Math.min(11, r.L0) - clamp(Math.hypot(inp.mx - m.x, inp.my - m.y) - r.hand0, -3, PULL)); r.L += clamp(want - r.L, -PULL_RATE * DT, PULL_RATE * DT); r.a -= r.v / r.L * DT; const x = b.x, y = b.y; b.x = m.x + Math.cos(r.a) * r.L; b.y = m.y + Math.sin(r.a) * r.L; b.vx = (b.x - x) / DT; b.vy = (b.y - y) / DT;
      for (const q of m.stars) if (!q.got && Math.hypot(q.x - b.x, q.y - b.y) < 3) { q.got = true; m.n++; S.addScore(50, q.x, q.y, 'star'); ev('star', { x: q.x, y: q.y, n: m.n }); if (m.n === m.stars.length) { S.bonus = 2; ev('ring', { x: m.x, y: m.y }); } }
      if (!inp.rope || r.t > 1.9) { S.rope = null; const sp = Math.hypot(b.vx, b.vy) || 1, c = Math.min(1, 46 / sp); Object.assign(l, { x0: b.x, y0: b.y, T: 1.5, v: [b.vx * c, b.vy * c], w: [18, -26] }); S.leapT = 0; ev('release', { x: b.x, y: b.y, v: sp }); }
      return;
    }
    S.leapT += DT; posLeap(); if (S.leapT >= l.T) { S.chain = 0; serve(); enter(); S.hooks += S.bonus; S.bonus = 0; }
  }
  function leave(high) {
    const p = S.place, rt = p.routes[high ? 1 : 0]; S.went = high ? 'high' : 'low'; high ? S.stats.high++ : S.stats.low++;
    S.rope = null; S.addScore(high ? 3000 : 1000, S.ball.x, S.ball.y, high ? 'high road' : 'low road'); S.chain = 0; S.comet = false;
    if (rt.gift) S.giveGift(rt.gift);
    let name = rt.name;
    if (rt.day) { S.day++; S.balls++; S.stage = -1; ev('day', { day: S.day }); if (S.visited.length > POOL.length - 4) S.visited = [p.name]; const left = POOL.filter((n) => !S.visited.includes(n)); name = left[Math.floor(S.r() * left.length)]; }
    S.stage++; S.visited.push(name);
    const off = p.W + 50; S.old = { place: p, off, sea: S.sea }; S.place = build(name);
    S.ball.x -= off; S.doorsOpen = false; S.leapT = 0; S.leap = { x0: S.ball.x, y0: S.ball.y, x1: S.place.serve[0], y1: S.place.serve[1], T: 2.8, h: 17, rise: 0 }; { const l = S.leap, x = (l.x0 + l.x1) / 2 + 1, y = (l.y0 + l.y1) / 2 + 9, q = [5.8, 8, 10.4][S.stats.places % 3]; l.mast = { x, y, used: false, n: 0, stars: [0, 1, 2, 3, 4, 5].map((i) => ({ x: x + Math.cos(i * 1.0472) * q, y: y + Math.sin(i * 1.0472) * q, got: false })) }; } S.mode = 'leap';
    ev('leap', { name: S.place.title, off, high, twist: S.place.twist });
  }
  S.lose = (x, y, top) => {
    if (S.saveT > 0) { ev('splash', { x, y, saved: true, top }); serve(); S.saveT = 3; return; }
    if (S.skips > 0) { S.skips--; const b = S.ball; b.vy = (top ? -1 : 1) * 34; b.vx = clamp(near(b.x) - b.x, -12, 12); b.y = top ? S.place.H - S.sea - R : S.sea + R; S.hooks = S.hooksMax; ev('skip', { x, y }); return; }
    S.balls--; S.stats.lost++; S.stats.lostAt.push([S.place.name, Math.round(x), Math.round(S.t), S.hooks, +S.sea.toFixed(1)]); ev('splash', { x, y, saved: false, left: S.balls, top }); S.rope = null; S.chain = 0;
    if (S.balls <= 0) { S.mode = 'over'; S.overT = 0; ev('over', {}); return; }
    S.mode = 'lost'; S.lostT = 0;
  };
  // which post would the rope go over now? The reachable one nearest the hand.
  function pickPost(mx, my) {
    const b = S.ball; let best = null, bd = 1e9;
    for (const q of S.place.posts) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (d > S.reach || d < 2) continue; const c = Math.hypot(q.x - mx, q.y - my); if (c < bd) { bd = c; best = q; } }
    return best;
  }
  function stepBall(inp) {
    const b = S.ball, p = S.place;
    const g = p.gravity ? p.gravity(b) : -G; b.vy += g * DT; if (p.wind) p.wind(b, DT, S); if (S.doorsOpen) for (const k in p.doors) { const q = p.doors[k], dx = b.x - q.mx, dy = b.y - q.my, out = dx * q.nx + dy * q.ny, al = dx * -q.ny + dy * q.nx; if (Math.abs(al) < q.len / 2 + 0.6 && out > -10 && out < 1.4) { b.vx += (q.nx * 90 + q.ny * al * 14) * DT; b.vy += (q.ny * 90 - q.nx * al * 14 - g * 0.6) * DT; if (out > 1.2) { leave(q.high); return; } } }
    // rope: the post is a pulley, the hand holds the other end
    if (S.rope) {
      const r = S.rope, q = r.post; r.t += DT;
      const pulled = clamp(Math.hypot(inp.mx - q.x, inp.my - q.y) - r.hand0, -4, PULL), want = Math.max(2, r.L0 - pulled);
      const dl = clamp(want - r.L, -PULL_RATE * DT, PULL_RATE * DT); r.L += dl;
      const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy) || 1e-6; r.taut = d >= r.L - 0.05;
      if (d > r.L) { const nx = dx / d, ny = dy / d, over = Math.min(d - r.L, 0.12), vr = (b.vx - (q.vx || 0)) * nx + (b.vy - (q.vy || 0)) * ny, tgt = Math.min(0, dl / DT); b.x -= nx * over; b.y -= ny * over; if (vr > tgt) { const j = vr - tgt; b.vx -= nx * j; b.vy -= ny * j; r.load = j; if (q.wheel) { const w = q.wheel; w.w += ((q.x - w.x) * ny - (q.y - w.y) * nx) * j * 3 * S.force / w.I; } } }
      if (r.t > FUSE) { S.rope = null; ev('snap', { x: b.x, y: b.y }); }
    }
    const v = Math.hypot(b.vx, b.vy); if (v > VMAX) { b.vx *= VMAX / v; b.vy *= VMAX / v; }
    b.x += b.vx * DT; b.y += b.vy * DT; b.a -= b.spin * DT; b.spin += (b.vx / R - b.spin) * DT * 3;
    // walls
    for (const s of p.segs) { if (s.door && S.doorsOpen) continue; const h = hitCapsule(b, s.x1, s.y1, s.x2, s.y2, s.r, s.e ?? 0.42); if (h > 7) ev('wall', { x: b.x, y: b.y, v: h, seg: s }); }
    // flippers
    for (const f of p.flips) {
      const c = Math.cos(f.a) * f.dir, s = Math.sin(f.a) * f.up, x2 = f.x + c * FLEN, y2 = f.y + s * FLEN, dx = x2 - f.x, dy = y2 - f.y, k = clamp(((b.x - f.x) * dx + (b.y - f.y) * dy) / (FLEN * FLEN), 0, 1);
      const px = b.x - f.x - dx * k, py = b.y - f.y - dy * k, d2 = px * px + py * py, m = FR + R; if (d2 >= m * m) continue;
      const d = Math.sqrt(d2) || 1e-6, w = f.w * f.dir * f.up, sx = -w * dy * k, sy = w * dx * k, moving = f.w > 1;
      const h = bounce(b, px / d, py / d, m - d, moving ? 0.12 : 0.3, sx, sy, 0.01);
      if (moving) { const v = Math.hypot(b.vx, b.vy), top = 48 + 12 * k; if (v > top) { b.vx *= top / v; b.vy *= top / v; } }
      if (moving && h > 6) { ev('flip', { x: b.x, y: b.y, v: h, k }); S.stats.flips++; if (S.hooks < S.hooksMax) { S.hooks = S.hooksMax; ev('refill', { x: b.x, y: b.y }); } }
      else if (h > 7) ev('wall', { x: b.x, y: b.y, v: h * 0.7, seg: f });
      if (S.chain) { if (S.chain > 2) ev('bank', { chain: S.chain }); S.chain = 0; }
    }
    for (const d of p.things) d.hit?.(b, S);
    if (S.mode !== 'play') return;
    if (b.y < S.sea - 0.2) S.lose(b.x, b.y); else if (p.twoSeas && b.y > p.H - S.sea + 0.2) S.lose(b.x, b.y, true);
    if (S.mode !== 'play') return;
    if (b.x < -3 || b.y > p.H + 4 || b.x > p.W + 4 || (S.out = !p.inside(b.x, b.y) && b.y > 14 && !(p.twoSeas && b.y > p.H - 14) && !S.doorsOpen ? S.out + 1 : 0) > 60 || Number.isNaN(b.x + b.y)) { ev('escape', { x: b.x, y: b.y }); S.out = 0; serve(); }
    // a ball that sits where no flipper can touch it is thrown back up
    if (Math.hypot(b.vx, b.vy) < 1.2 && !S.rope && !p.flips.some((f) => Math.hypot(b.x - f.x, b.y - f.y) < FLEN + 2.6)) { if ((S.still += DT) > 1.2) { S.still = 0; b.vy = (g < 0 ? 1 : -1) * 24; b.vx = b.x < near(b.x) ? 12 : -12; ev('kick', { x: b.x, y: b.y }); } } else S.still = 0;
  }
  let prevDrop = false, prevRope = false, prevL = false, prevR = false;
  S.tick = (inp) => { // one fixed step
    S.t += DT; const p = S.place; if (!p) return;
    for (const f of p.flips) {
      const on = f.dir > 0 ? inp.left : inp.right, tgt = on ? UP : REST; if (on !== f.on) { f.on = on; if (on && S.mode === 'play') ev('flap', { f }); }
      const o = f.a; f.a = clamp(f.a + (tgt > f.a ? W_UP : -W_DN) * DT, REST, UP); if (on ? f.a > tgt : f.a < tgt) f.a = tgt; f.w = (f.a - o) / DT;
    }
    for (const q of p.posts) if (q.move) { const ox = q.x, oy = q.y; q.move(q, S.t); q.vx = (q.x - ox) / DT; q.vy = (q.y - oy) / DT; if (Math.abs(q.vx) + Math.abs(q.vy) > 200) q.vx = q.vy = 0; }
    for (const d of p.things) d.step?.(DT, S);
    if (S.mode === 'leap') stepLeap(inp);
    else if (S.mode === 'lost') { S.lostT += DT; S.sea = Math.max(1, S.sea - DT * 6); S.tide = S.sea; if (S.lostT > 1.2) { S.mode = 'play'; S.saveT = 3; serve(); ev('serve', {}); } }
    else if (S.mode === 'over') { S.overT += DT; S.sea += DT * 2.2; }
    else if (S.mode === 'play') {
      S.saveT = Math.max(0, S.saveT - DT); if (S.doorsOpen) { S.sinceOpen += DT; if (S.sinceOpen > 1.2) S.refresh(); } S.tide ??= S.sea; if (S.saveT <= 0) S.tide = Math.min(p.flipY + 1, S.tide + rise(p) * DT); S.sea = S.tide; if (p.swell) S.sea = Math.max(1, S.tide + p.swell * (0.5 - 0.5 * Math.cos(S.t * 0.75)) * Math.min(1, (S.tide - 1) / 1.5));
      if (S.tide > 5 && !S.horn) { S.horn = true; ev('horn', {}); } else if (S.tide < 4) S.horn = false; // the sea is almost at the flippers
      const press = inp.rope && !prevRope;
      S.dropT = Math.max(0, S.dropT - DT); S.comet = S.chain >= COMET; S.force = S.heavy + (S.comet ? 1 : 0) + (S.dropT > 0 ? 1 : 0);
      if (inp.drop && !prevDrop && !S.rope && S.gifts.includes('drop')) { if (S.hooks > 0) { const b = S.ball; S.hooks--; b.vx *= 0.15; b.vy = (p.gravity && p.gravity(b) > 0 ? 1 : -1) * 64; S.dropT = 0.7; ev('drop', { x: b.x, y: b.y }); } else ev('nohook', { why: 'none' }); }
      S.aim = S.rope ? S.rope.post : pickPost(inp.mx, inp.my);
      if (press) { if (S.aim && S.hooks > 0) { const q = S.aim, L = Math.hypot(S.ball.x - q.x, S.ball.y - q.y); S.rope = { post: q, L, L0: L, hand0: Math.hypot(inp.mx - q.x, inp.my - q.y), t: 0, taut: true, load: 0 }; S.hooks--; S.stats.ropes++; ev('hook', { post: q }); } else ev('nohook', { why: S.hooks > 0 ? 'far' : 'none' }); }
      if (!inp.rope && S.rope) { S.rope = null; ev('release', { x: S.ball.x, y: S.ball.y, v: Math.hypot(S.ball.vx, S.ball.vy) }); }
      stepBall(inp);
    }
    prevRope = inp.rope; prevDrop = inp.drop;
  };
  S.step = (dt, inp) => { S.acc = Math.min(S.acc + dt * (S.rope && S.gifts.includes('slow') ? 0.55 : 1), 0.1); while (S.acc >= DT) { S.acc -= DT; S.tick(inp); } };
  return S;
}
