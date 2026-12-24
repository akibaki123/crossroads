// AI for the variant engine (arena.js): the normal game's AI (ai.js), seen from its own seat.
// Each bot works in a frame where its goal is straight ahead at +y (on a round table, its
// seat's direction), so the same guard / defend / attack / strike / charge play works on any
// table, with any number of pucks. Same honesty: it sees the pucks as they were a reaction
// time ago, its hand has a top speed and acceleration, it rethinks a few times a second, and
// its mistakes are late reads, over-committing and mis-aimed shots.

import { puckSDF, obstacleSDF, sdRoundRect, shapeSDF } from './arena.js';
import { shelfAims } from './shelf.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function gauss(r) { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

const STEP = 0.006;

export function createBot(G, mi, skill, seed = 1) {
  shapeGrid(G.arena);
  const m = G.mallets[mi];
  return {
    mi, owner: m.owner, skill, rng: mulberry32(seed), targets: null,
    vel: { x: 0, y: 0 }, mode: 'guard', target: { x: m.x, y: m.y }, strike: null, shot: null, focus: null,
    nextThink: 0, hist: [], feltHitAt: -1, careful: null,
    lastIncoming: new Map(), chargeFor: null, volley: null, passed: new Map(),
    stats: { maxSpeed: 0, maxAccel: 0, minLagRatio: Infinity, strikes: 0, charges: 0 },
  };
}

// what a seat guards: its goal, or in Top Shelf (shelf.js) its whole end wall
function myGoal(G, owner) { return G.shelf ? G.shelf.homes[owner] : G.arena.goals.find((g) => g.owner === owner && g.open) || null; }
// what there is to shoot at: the open goals, or every bottle standing
function aimsOf(G) {
  if (!G.shelf) return G.arena.goals.filter((g) => g.open);
  const S = G.shelf, key = S.has.map((a) => a.map((b) => (b ? 1 : 0)).join('')).join('|');
  if (S.aimKey !== key) { S.aimKey = key; S.aims = shelfAims(G); }
  return S.aims;
}
// Whom this bot would rather hit, beyond who stands open: each of the three has a reason of their
// own, and the reason is in the match for everybody to see. Added to a shot's score (an open goal is
// worth up to 1.8, so a good chance on somebody else still wins).
const LIKE = 0.45;
function likes(bot, G, o) {
  const S = G.story, how = bot.skill.likes; if (!S || !how) return 0;
  const P = G.players;
  if (how === 'grudge') return S.grudge[bot.owner] === o ? LIKE * 1.4 : 0;
  let lo = Infinity, hi = -Infinity; for (const p of P) if (p.id !== bot.owner) { lo = Math.min(lo, p.points); hi = Math.max(hi, p.points); }
  if (hi === lo) return 0;
  if (how === 'leader') return P[o].points === hi ? LIKE : 0;
  // 'rival': whoever is just ahead of him; when nobody is, the one closest behind
  const me = P[bot.owner].points; let up = Infinity, down = -Infinity;
  for (const p of P) if (p.id !== bot.owner) { if (p.points >= me) up = Math.min(up, p.points); else down = Math.max(down, p.points); }
  return P[o].points === (up < Infinity ? up : down) ? LIKE : 0;
}

// its own frame: n points at its goal, t across; origin at the table's centre
function frame(g) { const n = { x: g.nx, y: g.ny }; return { n, t: { x: n.y, y: -n.x } }; }
const toL = (F, x, y) => ({ x: x * F.t.x + y * F.t.y, y: x * F.n.x + y * F.n.y });
const toW = (F, x, y) => ({ x: F.t.x * x + F.n.x * y, y: F.t.y * x + F.n.y * y });

// Strengths for the bots (the pause panel's "Bots" number). Easy is for a first evening; normal is the round-1 AI; hard,
// brutal and demigod see sooner, move faster, aim truer and search for their shots (smart). All of them
// still only see the puck after their reaction time and never beat their speed caps.
export const BOT_LEVELS = [
  { name: 'easy', reactionMs: 330, topSpeed: 1.8, accel: 10, readAhead: 0.3, aimErrorDeg: 14, overcommit: 0.35, decisionMs: 150 },
  { name: 'normal' },
  { name: 'hard', reactionMs: 165, topSpeed: 3.4, accel: 24, readAhead: 0.6, aimErrorDeg: 5, overcommit: 0.15, decisionMs: 80, smart: true },
  { name: 'brutal', reactionMs: 115, topSpeed: 4.2, accel: 32, readAhead: 0.8, aimErrorDeg: 2.5, overcommit: 0.06, decisionMs: 60, smart: true, volley: 0.5 },
  { name: 'demigod', reactionMs: 60, topSpeed: 6, accel: 60, readAhead: 1.1, aimErrorDeg: 1, overcommit: 0, decisionMs: 40, smart: true, volley: 1 },
];

// where a puck will be (world), bounces off the table's edges; mallets ignored, and short-lived
// things (trails) too unless the table says its obstacles are solid fixtures (G.arena.solid).
// Smart bots use planning's cheaper wall maths and stop where the puck reaches an open goal
// mouth (it's going in); the others keep the round-1 reading exactly.
function predict(G, p, T, fast = false, step = STEP) {
  const cfg = G.cfg, out = [], r = cfg.puckRadius, ign = !G.arena.solid;
  const goals = fast ? (G.shelf ? [] : G.arena.goals.filter((g) => g.open)) : null;
  const sdf = fast ? (x, y, t) => planSDF(G, x, y, t) : (x, y) => puckSDF(G, x, y, ign);
  let x = p.x, y = p.y, vx = p.vx, vy = p.vy;
  for (let t = 0; t <= T + 1e-9; t += step) {
    out.push({ t, x, y, vx, vy });
    const sp = Math.hypot(vx, vy);
    if (sp > 0) { const ns = Math.max(0, sp - (cfg.puckFriction + cfg.puckDrag * sp) * step); vx *= ns / sp; vy *= ns / sp; }
    if (G.force) { const f = G.force(x, y, p, vx, vy); vx += f.x * step; vy += f.y * step; }
    x += vx * step; y += vy * step;
    if (fast) {
      let inMouth = false;
      for (const g of goals) {
        const ux = x - g.cx, uy = y - g.cy, u = ux * g.nx + uy * g.ny, v = -ux * g.ny + uy * g.nx;
        if (u > -(r + 0.006) && Math.abs(v) < g.w / 2) { inMouth = true; break; }
      }
      if (inMouth) { out.push({ t: t + step, x, y, vx, vy }); break; }
    }
    const d = sdf(x, y, t);
    if (d > 0) {
      const e = 1e-4;
      let gx = sdf(x + e, y, t) - sdf(x - e, y, t), gy = sdf(x, y + e, t) - sdf(x, y - e, t);
      const l = Math.hypot(gx, gy) || 1; gx /= l; gy /= l;
      x -= gx * d; y -= gy * d;
      const vn = vx * gx + vy * gy;
      if (vn > 0) { vx -= (1 + cfg.railBounce) * vn * gx; vy -= (1 + cfg.railBounce) * vn * gy; }
    }
  }
  return out;
}

// Smart shots: send the puck (world point w) off in many directions at the speed a full strike
// gives it, follow each path off the rim and whatever stands on the table, and keep the one its
// keeper is least likely to reach in time. Paths that come near its own goal are thrown out.
// Returns a world direction, or null if nothing scores.
// Planning's own wall distance, much cheaper than the physics': the rim (goal mouths count as
// rim; simShot spots a shot reaching a mouth itself) and anything standing on the table.
// a shaped table made of many parts (the Star: a hub, eight arms, eight end boxes) is read from a
// 1 cm grid made once, not part by part every step of every shot the bots try
const shapeGrids = new WeakMap();
export function shapeGrid(A) {
  if (A.kind !== 'shape' || !A.bbox || A.noGrid || A.parts.length < 6) return null;
  let g = shapeGrids.get(A.parts);
  if (g) return g;
  const B = A.view || A.bbox, h = A.gridCell || 0.01, x0 = B.x0 - 0.04, y0 = B.y0 - 0.04;
  const nx = Math.ceil((B.x1 - B.x0 + 0.08) / h) + 2, ny = Math.ceil((B.y1 - B.y0 + 0.08) / h) + 2;
  const d = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[j * nx + i] = shapeSDF(A.parts, x0 + i * h, y0 + j * h);
  g = { x0, y0, h, nx, ny, d };
  shapeGrids.set(A.parts, g);
  return g;
}
function gridSDF(g, x, y) {
  const fx = (x - g.x0) / g.h, fy = (y - g.y0) / g.h;
  if (fx < 0 || fy < 0 || fx >= g.nx - 1 || fy >= g.ny - 1) return 1;
  const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * g.nx + i, d = g.d;
  return (d[k] * (1 - u) + d[k + 1] * u) * (1 - v) + (d[k + g.nx] * (1 - u) + d[k + g.nx + 1] * u) * v;
}
function planSDF(G, x, y, t = 0) {
  const A = G.arena, r = G.cfg.puckRadius;
  let d;
  if (A.kind === 'shape') { const g = shapeGrid(A); d = (g ? gridSDF(g, x, y) : shapeSDF(A.parts, x, y)) + r; }
  else d = A.kind === 'circle' ? Math.hypot(x, y) - (A.r - r) : sdRoundRect(x, y, A.hw - r, A.hl - r, Math.max(A.rc - r, 0.0005));
  if (A.solid) for (const o of A.obstacles) {
    if (o.off) continue;
    let qx = x, qy = y;
    if (o.spin && t) { // a turning arm, read where it will be t seconds from now
      const a = -o.spin * t, c = Math.cos(a), sn = Math.sin(a), dx = x - o.cx, dy = y - o.cy;
      qx = o.cx + dx * c - dy * sn; qy = o.cy + dx * sn + dy * c;
    }
    const dob = r - obstacleSDF(o, qx, qy); if (dob > d) d = dob;
  }
  return d;
}

// Follow a shot from world point w in world direction a at speed v0: where it goes in (hit),
// whether it comes near the shooter's own goal mouth (bad), how many bounces, its path.
function simShot(G, owner, w, a, v0, T = 1.3) {
  const cfg = G.cfg, A = G.arena, own = myGoal(G, owner), step = 0.01, r = cfg.puckRadius;
  const goals = aimsOf(G).filter((g) => g.owner !== owner && g.owner >= 0);
  const drains = G.shelf ? [] : A.goals.filter((g) => g.open && g.owner < 0);
  let x = w.x, y = w.y, vx = Math.cos(a) * v0, vy = Math.sin(a) * v0, bounces = 0, bad = false, hit = null;
  const path = [];
  for (let t = 0; t <= T; t += step) {
    const sp = Math.hypot(vx, vy);
    if (sp < 0.6) break;
    const ns = Math.max(0, sp - (cfg.puckFriction + cfg.puckDrag * sp) * step); vx *= ns / sp; vy *= ns / sp;
    if (G.force) { const f = G.force(x, y, { id: 0 }, vx, vy); vx += f.x * step; vy += f.y * step; }
    x += vx * step; y += vy * step;
    path.push({ t, x, y });
    if (own) { // heading for its own goal mouth: too dangerous
      const ux = x - own.cx, uy = y - own.cy, u = ux * own.nx + uy * own.ny, v = -ux * own.ny + uy * own.nx;
      if (u > -0.3 && Math.abs(v) < own.w / 2 + 0.12 && vx * own.nx + vy * own.ny > 0) { bad = true; break; }
    }
    for (const g of goals) {
      const ux = x - g.cx, uy = y - g.cy, u = ux * g.nx + uy * g.ny, v = -ux * g.ny + uy * g.nx;
      if (u > -(r + 0.006) && Math.abs(v) < g.w / 2 - 0.01) { hit = { g, t }; break; }
    }
    if (hit) break;
    let lost = false;
    for (const g of drains) { const ux = x - g.cx, uy = y - g.cy, u = ux * g.nx + uy * g.ny, v = -ux * g.ny + uy * g.nx; if (u > -(r + 0.006) && Math.abs(v) < g.w / 2) { lost = true; break; } }
    if (lost) break;
    const d = planSDF(G, x, y, t);
    if (d > 0) {
      const e = 1e-4;
      let gx = planSDF(G, x + e, y, t) - planSDF(G, x - e, y, t), gy = planSDF(G, x, y + e, t) - planSDF(G, x, y - e, t);
      const l = Math.hypot(gx, gy) || 1; gx /= l; gy /= l;
      x -= gx * d; y -= gy * d;
      const vn = vx * gx + vy * gy;
      if (vn > 0) { vx -= (1 + cfg.railBounce) * vn * gx; vy -= (1 + cfg.railBounce) * vn * gy; bounces++; }
    }
  }
  return { bad, hit, bounces, path };
}
const strikeSpeed = (G, S) => Math.min(G.cfg.puckMaxSpeed, (1 + G.cfg.malletBounce) * S.topSpeed * 0.9);

function openness(G, hit, path) {
  const keeper = G.mallets.find((k) => k.on && k.owner === hit.g.owner && k.kind === 'main');
  let open = 0.6;
  if (keeper) {
    const reach = G.cfg.puckRadius + keeper.r;
    for (const q of path) {
      if (Math.hypot(q.x - hit.g.cx, q.y - hit.g.cy) > 0.5) continue;
      const c = keeper.region ? keeper.region(q.x, q.y, keeper) : q;
      if (Math.hypot(c.x - q.x, c.y - q.y) > reach * 0.8) continue; // a spot it can't stand on
      const gap = Math.hypot(keeper.x - q.x, keeper.y - q.y) - reach - 3.6 * Math.max(0, q.t - 0.18);
      open = Math.min(open, gap);
    }
  }
  return open;
}
function searchShot(bot, G, F, w) {
  const S = bot.skill;
  const v0 = strikeSpeed(G, S);
  const fwd = { x: -F.n.x, y: -F.n.y }; // away from its own goal
  const base = Math.atan2(fwd.y, fwd.x);
  let best = null;
  for (let deg = -100; deg <= 100; deg += 5) {
    const a = base + deg * Math.PI / 180;
    const { bad, hit, bounces, path } = simShot(G, bot.owner, w, a, v0);
    if (bad || !hit) continue;
    if (bot.targets && !bot.targets.includes(hit.g.owner)) continue;
    // how open: for each point of the path near that goal, how far its keeper is from being
    // there in time (it is assumed to see the shot 0.18 s late and move at 3.6 m/s)
    const open = openness(G, hit, path);
    const score = open * 3 - hit.t * 0.6 + bounces * ((bot.skill.bankLove || 0) - 0.1) - Math.abs(deg) * 0.002 + bot.rng() * 0.15 + likes(bot, G, hit.g.owner);
    if (!best || score > best.score) best = { score, a, open, victim: hit.g.owner };
  }
  return best ? { x: Math.cos(best.a), y: Math.sin(best.a), open: best.open, victim: best.victim } : null;
}

// The volley (brutal and demigod): a puck on the move is hit back the moment it comes, at somebody's
// goal, instead of being stopped first. It picks a point on the puck's path it can be at in time with a
// short run-up, and the direction to swing in, from where the puck would really go.
const RUN = 0.14; // the run-up
const travel = (S, d) => { const top = (S.topSpeed * S.topSpeed) / S.accel; return d < top ? 2 * Math.sqrt(d / S.accel) : d / S.topSpeed + S.topSpeed / S.accel; };
function planVolley(bot, G, F, pucks, me, region, now) {
  const S = bot.skill, cfg = G.cfg, R = cfg.puckRadius + G.mallets[bot.mi].r, V = Math.min(S.topSpeed, Math.sqrt(2 * S.accel * RUN)), swing = V / S.accel;
  const fits = (x, y) => { const c = region(x, y); return Math.abs(c.x - x) + Math.abs(c.y - y) < 0.004; };
  const keep = bot.volley;
  if (keep) { // the plan stands while the puck keeps to the path it was made on
    const q = pucks.find((p) => p.id === keep.id), left = keep.t - now;
    const s = q && left > 0 ? q.ahead[Math.min(q.ahead.length - 1, Math.round(left / STEP))] : null;
    if (s && Math.hypot(s.x - keep.x, s.y - keep.y) < 0.05) { keep.x = s.x; keep.y = s.y; return keep; }
    bot.volley = null;
  }
  const cands = [];
  for (const q of pucks) {
    if (bot.passed.get(q.id) !== undefined && now < bot.passed.get(q.id)) continue;
    for (let i = 9; i < q.ahead.length; i += 6) {
      const s = q.ahead[i], w = toW(F, s.x, s.y);
      if (Math.hypot(s.vx, s.vy) < 0.8 && s.vy <= 0.2) continue; // a puck lying about is for the ordinary shot
      for (let deg = -75; deg <= 75; deg += 15) {
        const a = -Math.PI / 2 + deg * Math.PI / 180, nx = Math.cos(a), ny = Math.sin(a);
        const mx = s.x - nx * R, my = s.y - ny * R, sx = mx - nx * RUN, sy = my - ny * RUN;
        const need = travel(S, Math.hypot(sx - me.x, sy - me.y)) + swing + 0.02;
        if (need > s.t || !fits(mx, my) || !fits(sx, sy)) continue;
        const vn = s.vx * nx + s.vy * ny - V; if (vn > -1.5) continue;
        const ox = s.vx - (1 + cfg.malletBounce) * vn * nx, oy = s.vy - (1 + cfg.malletBounce) * vn * ny, sp = Math.hypot(ox, oy);
        if (sp < 2.2 || oy > -0.2) continue;
        cands.push({ rank: s.t + Math.abs(deg) * 0.002 + bot.rng() * 0.1, id: q.id, t: now + s.t, x: s.x, y: s.y, nx, ny, w, o: toW(F, ox, oy), sp: Math.min(sp, cfg.puckMaxSpeed) });
      }
    }
  }
  if (!cands.length) return null;
  cands.sort((a, b) => a.rank - b.rank);
  let best = null, tried = 0;
  for (const c of cands) {
    if (tried++ >= 16) break;
    const { bad, hit, bounces, path } = simShot(G, bot.owner, c.w, Math.atan2(c.o.y, c.o.x), c.sp, 0.9);
    if (bad || !hit) continue;
    const score = openness(G, hit, path) * 3 - hit.t * 0.6 - (c.t - now) * 0.5 - bounces * 0.05 + likes(bot, G, hit.g.owner);
    if (!best || score > best.score) best = { ...c, score, victim: hit.g.owner };
  }
  if (!best || bot.rng() > S.volley) { for (const c of cands) bot.passed.set(c.id, now + 0.35); if (bot.passed.size > 40) bot.passed.clear(); return null; } // lets this one come
  const err = gauss(bot.rng) * S.aimErrorDeg * Math.PI / 180, c = Math.cos(err), sn = Math.sin(err);
  [best.nx, best.ny] = [best.nx * c - best.ny * sn, best.nx * sn + best.ny * c];
  best.swing = swing; bot.stats.volleys = (bot.stats.volleys || 0) + 1;
  return (bot.volley = best);
}

function perceive(bot, now, delay) {
  for (let i = bot.hist.length - 1; i >= 0; i--) if (now - bot.hist[i].t >= delay - 1e-9) return bot.hist[i];
  return null; // it never sees the present
}

function think(bot, G, now) {
  const S = bot.skill, cfg = G.cfg, m = G.mallets[bot.mi];
  const R = cfg.puckRadius + m.r;
  const goal = myGoal(G, bot.owner);
  if (!goal) { bot.mode = 'idle'; return; }
  const F = frame(goal);
  const gl = toL(F, goal.cx, goal.cy);         // my goal, local (y = how far it is from the centre)
  const HLl = gl.y, gx = goal.w / 2;
  const guardY = HLl - 0.22;
  // Top Shelf: only a stretch of wall with a bottle on it needs guarding
  const shelf = G.shelf ? aimsOf(G).filter((a) => a.owner === bot.owner).map((a) => toL(F, a.cx, a.cy).x) : null;
  const hot = (x) => !shelf || shelf.some((b) => Math.abs(b - x) < 0.1);
  const homeX = shelf && shelf.length ? shelf.reduce((n, b) => n + b, 0) / shelf.length : gl.x, sway = shelf ? 0.3 : 0.16;
  const me = toL(F, m.x, m.y);
  const region = (lx, ly) => { const w = toW(F, lx, ly), c = m.region(w.x, w.y, m); return toL(F, c.x, c.y); };
  const inMine = (lx, ly) => { const c = region(lx, ly); return Math.hypot(c.x - lx, c.y - ly) < R * 0.9; };
  const local = (s) => { const a = toL(F, s.x, s.y), v = toL(F, s.vx, s.vy); return { t: s.t, x: a.x, y: a.y, vx: v.x, vy: v.y }; };
  const setTarget = (c) => { bot.target = toW(F, c.x, c.y); };

  const delay = (S.reactionMs / 1000) * (0.85 + 0.3 * bot.rng());
  const seen = perceive(bot, now, delay);
  const lag = seen ? Math.max(0, now - seen.t) : 0;
  if (seen) bot.stats.minLagRatio = Math.min(bot.stats.minLagRatio, lag / delay);

  if (!seen || !seen.pucks.length) {
    bot.mode = 'guard'; bot.shot = null; bot.strike = null; bot.focus = null;
    const dropping = seen && seen.dropping.map((d) => toL(F, d.x, d.y)).find((d) => inMine(d.x, d.y));
    setTarget(dropping ? region(dropping.x, dropping.y + R + 0.1) : region(gl.x, guardY));
    return;
  }

  // every puck it saw: where it guesses it is now (local), and where it's going
  const pucks = seen.pucks.map((s) => {
    const nowPath = predict(G, s, lag + 0.001, S.smart);
    const pw = nowPath[nowPath.length - 1];
    const ahead = predict(G, pw, Math.max(0.05, S.readAhead), S.smart).map(local);
    return { id: s.id, p: local(pw), ahead };
  });

  // charge (over-commit): a fast new shot coming at it, now and then it rushes out to meet it
  for (const q of pucks) {
    const inc = q.p.vy > 0.25, was = bot.lastIncoming.get(q.id) || false;
    if (inc && !was && Math.hypot(q.p.vx, q.p.vy) > 1.4 && !inMine(q.p.x, q.p.y) && bot.rng() < S.overcommit) { bot.chargeFor = q.id; bot.stats.charges++; }
    bot.lastIncoming.set(q.id, inc);
  }
  if (bot.lastIncoming.size > 64) bot.lastIncoming.clear();

  if (bot.mode === 'strike' && bot.strike) {
    if (now < bot.strike.until) return; // follow through
    bot.strike = null; bot.shot = null; bot.mode = 'recover'; bot.recoverUntil = now + 0.15;
  }
  if (bot.mode === 'recover' && now < bot.recoverUntil) { setTarget(region(gl.x + (me.x - gl.x) * 0.5, guardY)); return; }

  const charge = pucks.find((q) => q.id === bot.chargeFor && q.p.vy > 0.25);
  if (charge) {
    const meet = charge.ahead.find((s) => inMine(s.x, s.y) && s.y < HLl - 0.45);
    if (meet) {
      bot.mode = 'charge';
      const hit = planHit(bot, G, F, gl, meet, me, region);
      setTarget(region(meet.x + (meet.x - hit.setup.x) * -0.2, meet.y - 0.02));
      bot.strike = null;
      return;
    }
  } else bot.chargeFor = null;

  if (S.volley && bot.mode !== 'strike') {
    const v = planVolley(bot, G, F, pucks, me, region, now);
    if (v) {
      const R1 = R, bx = v.x - v.nx * (R1 + RUN), by = v.y - v.ny * (R1 + RUN);
      bot.focus = v.id; bot.shot = { x: v.x, y: v.y, err: 0, victim: v.victim, at: G.t };
      bot.mode = 'attack'; bot.careful = null; setTarget(region(bx, by));
      bot.nextSwing = { at: v.t - v.swing, id: v.id };
      return;
    }
  }
  bot.nextSwing = null;

  // how soon each incoming puck reaches my goal (the danger), and which I can attack
  let threat = null, attack = null, incoming = null;
  for (const q of pucks) {
    const cross = q.ahead.find((s) => s.y >= HLl - 0.06 && Math.abs(s.x - gl.x) < gx + 0.05 && hot(s.x));
    if (cross && q.p.vy > 0.2 && (!threat || cross.t < threat.cross.t)) threat = { q, cross };
    if (q.p.vy > 0.2) { const c = q.ahead.find((s) => s.y >= guardY - 0.02); const tt = c ? c.t : 9; if (!incoming || tt < incoming.tt) incoming = { q, tt, cross: c }; }
    const speed = Math.hypot(q.p.vx, q.p.vy);
    if (inMine(q.p.x, q.p.y) && (speed < 1.5 || q.p.vy < 0.2)) {
      const d = Math.hypot(q.p.x - me.x, q.p.y - me.y) + (q.id === bot.focus ? -0.25 : 0);
      if (!attack || d < attack.d) attack = { q, d };
    }
  }
  // with several pucks, one about to go in beats the one it was going to hit
  if (attack && threat && threat.q !== attack.q && threat.cross.t < 0.45) attack = null;
  // a puck rolling at it down a lane too narrow to step round (the Star's arms): clear it, straight
  // through it from the goal side, rather than setting up an aimed shot from beside it (the puck
  // then rolls past the hand) or backing off to the goal line (a slow puck slides in beside it)
  if (attack && attack.q.p.vy > 0.2) {
    const p = attack.q.p, rx = p.x - me.x, ry = p.y - me.y, rl = Math.hypot(rx, ry) || 1;
    const room = (sx) => { const c = region(p.x + sx, p.y); return Math.abs(c.x - p.x); };
    if (ry < -R * 0.3 && rl < R + 1.2 && room(0.3) + room(-0.3) < 0.34) {
      bot.mode = 'clear'; bot.shot = null; bot.careful = null; bot.focus = attack.q.id;
      // push through where it is, staying on its goal side (no full swing: a swing that misses
      // leaves the hand past it, and the way back runs through it toward the goal)
      setTarget(region(p.x + (rx / rl) * 0.12, p.y + (ry / rl) * 0.12));
      return;
    }
  }
  // the puck it wants to hit is itself heading into its goal: block it first, unless its hand
  // is already in the puck's way
  if (attack && threat && threat.q === attack.q) {
    let inWay = false;
    for (const s of threat.q.ahead) { if (s.t > threat.cross.t) break; if (me.y > s.y - 0.01 && Math.hypot(s.x - me.x, s.y - me.y) < R * 0.9) { inWay = true; break; } }
    if (!inWay) attack = null;
  }

  if (attack) {
    const q = attack.q, p = q.p;
    bot.mode = 'attack';
    if (bot.focus !== q.id) bot.shot = null;
    // a smart bot still on its way to the puck looks again as the keepers move
    if (S.smart && bot.shot && bot.shot.at !== undefined && now - bot.shot.at > 0.3 && Math.hypot(p.x - me.x, p.y - me.y) > 0.25) bot.shot = null;
    bot.focus = q.id;
    const reachT = Math.min(0.5, Math.hypot(p.x - me.x, p.y - me.y) / Math.max(S.topSpeed, 0.1));
    let pp = q.ahead[Math.min(q.ahead.length - 1, Math.round(reachT / STEP))] || p;
    if (!inMine(pp.x, pp.y)) pp = p; // it will leave my area: aim at where it is
    const plan = planHit(bot, G, F, gl, pp, me, region);
    const dx = plan.dir.x, dy = plan.dir.y;
    // digging a puck out from in front of its own goal: careful, slow hands near it
    bot.careful = pp.y > HLl - 0.2 && Math.abs(pp.x - gl.x) < gx + 0.12 ? toW(F, pp.x, pp.y) : null;
    const rx = pp.x - me.x, ry = pp.y - me.y, along = rx * dx + ry * dy, perp = Math.abs(rx * dy - ry * dx);
    if (along > R * 0.8 && along < R + 0.2 && perp < 0.03) {
      bot.mode = 'strike';
      const dw = toW(F, dx, dy);
      bot.strike = { dir: dw, until: now + 0.28, start: now };
      bot.stats.strikes++;
      bot.target = { x: m.x + dw.x, y: m.y + dw.y };
      return;
    }
    // go to the setup point without bumping the puck on the way
    const sx = plan.setup.x, sy = plan.setup.y;
    const segx = sx - me.x, segy = sy - me.y, sl = Math.hypot(segx, segy) || 1;
    const t = Math.max(0, Math.min(1, ((pp.x - me.x) * segx + (pp.y - me.y) * segy) / (sl * sl)));
    const cx = me.x + segx * t - pp.x, cy = me.y + segy * t - pp.y;
    if (Math.hypot(cx, cy) < R + (bot.careful ? 0.05 : 0.02) && t > 0 && t < 1) {
      // the puck is in the way: walk round it, up to ~55 degrees per rethink
      const rad = R + 0.07;
      const a0 = Math.atan2(me.y - pp.y, me.x - pp.x), a1 = Math.atan2(sy - pp.y, sx - pp.x);
      let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      let pick = null;
      for (const dir of [Math.sign(da) || 1, -(Math.sign(da) || 1)]) {
        const span = dir === Math.sign(da) ? Math.abs(da) : 2 * Math.PI - Math.abs(da);
        const a = a0 + dir * Math.min(span, 0.95);
        const w = { x: pp.x + Math.cos(a) * rad, y: pp.y + Math.sin(a) * rad };
        const c = region(w.x, w.y), bent = Math.hypot(c.x - w.x, c.y - w.y);
        if (!pick || bent < pick.bent - 1e-9) pick = { c, bent };
        if (bent < 0.02) break;
      }
      setTarget(pick.c);
    } else setTarget(region(sx, sy));
    return;
  }
  bot.shot = null; bot.careful = null; bot.focus = null;

  if (incoming) {
    // defend: get between where the puck is going and my goal
    bot.mode = 'defend';
    const src = threat ? threat.cross : incoming.cross || incoming.q.ahead[incoming.q.ahead.length - 1];
    const vx = src.x - gl.x, vy = src.y - gl.y, vl = Math.hypot(vx, vy) || 1;
    const crossing = !!(threat || incoming.cross);
    const out = crossing ? 0.2 : 0.24;
    let tx = gl.x + (vx / vl) * out;
    const ty = gl.y + (vy / vl) * out;
    if (crossing && Math.abs(src.x - gl.x) < gx + 0.25) tx = Math.max(gl.x - gx - 0.1, Math.min(gl.x + gx + 0.1, src.x * 0.85 + tx * 0.15));
    let sy = Math.min(ty, guardY + 0.04);
    if (S.smart && crossing) {
      // stand on the puck's path where it passes the stand line (an angled shot crosses that
      // line somewhere else than where it would cross the goal line), as far out as it can get
      // there in time
      const q = (threat || incoming).q;
      let pick = null;
      for (const s of q.ahead) {
        if (s.y < guardY - 0.3 || s.y > HLl - 0.1) continue;
        const c = region(s.x, s.y), need = Math.hypot(c.x - me.x, c.y - me.y) / Math.max(S.topSpeed, 0.1) + 0.06;
        if (Math.hypot(c.x - s.x, c.y - s.y) < R * 0.5 && need < s.t) { pick = s; break; }
      }
      if (!pick) pick = q.ahead.find((s) => s.y >= sy);
      if (pick) { tx = pick.x; sy = pick.y; }
    }
    // the puck is between my hand and my goal, right in front of the hand: going straight home
    // would knock it in, so pass it on the side with room
    const qp = (threat || incoming).q.p;
    if (qp.y > me.y - R && qp.y - me.y < 0.6 && Math.abs(qp.x - me.x) < R + 0.03) {
      let best = null;
      for (const side of [Math.sign(me.x - qp.x) || 1, -(Math.sign(me.x - qp.x) || 1)]) {
        const w = { x: qp.x + side * (R + 0.035), y: qp.y + 0.2 }, c = region(w.x, w.y), bent = Math.hypot(c.x - w.x, c.y - w.y);
        if (!best || bent < best.bent - 0.005) best = { c, bent };
      }
      setTarget(best.c);
      return;
    }
    setTarget(region(tx, sy));
    return;
  }

  // guard: stand in front of my goal, shading toward the nearest puck
  bot.mode = 'guard';
  let near = null;
  for (const q of pucks) { const l = q.ahead[q.ahead.length - 1]; if (!near || Math.hypot(l.x - gl.x, l.y - gl.y) < Math.hypot(near.x - gl.x, near.y - gl.y)) near = l; }
  setTarget(region(homeX + Math.max(-sway, Math.min(sway, (near.x - homeX) * (shelf ? 0.6 : 0.35))), guardY));
}

// pick a goal to shoot at and a spot: straight at it, or (on a rectangular table) a bank
// off a side rail at its mirror image
function chooseShot(bot, G, F, from) {
  const cfg = G.cfg;
  const others = aimsOf(G).filter((o) => o.owner >= 0 && o.owner !== bot.owner && (!bot.targets || bot.targets.includes(o.owner)));
  if (!others.length) return null;
  const wl = toW(F, from.x, from.y);
  if (bot.skill.smart) {
    const s = searchShot(bot, G, F, wl);
    bot.stats.searches = (bot.stats.searches || 0) + 1;
    if (s) {
      const d = toL(F, s.x, s.y);
      return { x: from.x + d.x, y: from.y + d.y, err: gauss(bot.rng) * (bot.skill.aimErrorDeg * Math.PI / 180), at: G.t, victim: s.victim };
    }
  }
  let best = null, bs = -Infinity;
  for (const o of others) {
    const keeper = G.mallets.find((k) => k.on && k.owner === o.owner && k.kind === 'main');
    const open = keeper ? Math.min(0.6, Math.hypot(keeper.x - o.cx, keeper.y - o.cy)) : 0.6;
    const sc = open * 1.2 - Math.hypot(o.cx - wl.x, o.cy - wl.y) * 0.6 + bot.rng() * 0.5 + likes(bot, G, o.owner);
    if (sc > bs) { bs = sc; best = o; }
  }
  const tx = (bot.rng() * 2 - 1) * best.w / 2 * 0.45;
  let x = best.cx - best.ny * tx;
  const y = best.cy + best.nx * tx;
  const roll = bot.rng();
  if (G.arena.kind === 'rect' && roll >= 0.5) {
    const xMax = G.arena.hw - cfg.puckRadius, s = roll < 0.75 ? 1 : -1;
    x = s * 2 * xMax - x;
  }
  const l = toL(F, x, y);
  return { x: l.x, y: l.y, err: gauss(bot.rng) * (bot.skill.aimErrorDeg * Math.PI / 180), victim: best.owner };
}

// Plan a hit on a puck at local point pp. Returns { setup, dir } (local).
function planHit(bot, G, F, gl, pp, me, region) {
  const cfg = G.cfg, m = G.mallets[bot.mi];
  const R = cfg.puckRadius + m.r, back = R + 0.12;
  const gx = G.shelf ? 0.14 : myGoal(G, bot.owner).w / 2;
  if (!bot.shot) bot.shot = chooseShot(bot, G, F, pp);
  const HLl = gl.y;
  const aim = bot.shot || { x: pp.x, y: pp.y - 1, err: 0 }; // nobody left to shoot at: clear it
  let bx = aim.x - pp.x, by = aim.y - pp.y;
  const bl = Math.hypot(bx, by) || 1; bx /= bl; by /= bl;
  const base = Math.atan2(by, bx) + aim.err;
  const nearEnd = pp.y > HLl - 0.16;
  const tries = [0, 10, -10, 20, -20, 30, -30, 45, -45, 60, -60, 75, -75, 90, -90, 105, -105];
  let best = null, bestCost = Infinity;
  const cands = [];
  for (const deg of tries) {
    const a = base + (deg * Math.PI) / 180;
    const dx = Math.cos(a), dy = Math.sin(a);
    const sc = region(pp.x - dx * back, pp.y - dy * back);
    let ex = pp.x - sc.x, ey = pp.y - sc.y;
    const el = Math.hypot(ex, ey);
    if (el < R * 0.9) continue;
    ex /= el; ey /= el;
    if (ex * dx + ey * dy < 0.8) continue;        // clamping bent it too much
    if (ey > 0.35) continue;                      // toward its own goal
    if (nearEnd && Math.abs(pp.x - gl.x) < gx + 0.1 && ey > -0.1) continue; // don't sweep along its own goal
    if (ey > 0) { const s = (HLl - pp.y) / ey, xg = pp.x + ex * s; if (s < 0.6 && Math.abs(xg - gl.x) < gx + 0.03) continue; }
    const segx = sc.x - me.x, segy = sc.y - me.y, sl = Math.hypot(segx, segy) || 1e-9;
    const tt = Math.max(0, Math.min(1, ((pp.x - me.x) * segx + (pp.y - me.y) * segy) / (sl * sl)));
    const crosses = Math.hypot(me.x + segx * tt - pp.x, me.y + segy * tt - pp.y) < R + 0.02 && tt > 0 && tt < 1;
    const cost = Math.abs(deg) * 0.006 + sl + (crosses ? 0.6 : 0);
    cands.push({ cost, setup: sc, dir: { x: ex, y: ey } });
    if (cost < bestCost) { bestCost = cost; best = { setup: sc, dir: { x: ex, y: ey } }; }
  }
  if (bot.skill.smart && cands.length) {
    // a smart bot follows each hit off the walls first and won't take one that comes back
    // at its own goal (cheapest first; the first safe one wins)
    cands.sort((a, b) => a.cost - b.cost);
    const w = toW(F, pp.x, pp.y), v0 = strikeSpeed(G, bot.skill);
    for (const c of cands) {
      const d = toW(F, c.dir.x, c.dir.y);
      if (!simShot(G, bot.owner, w, Math.atan2(d.y, d.x), v0, 0.9).bad) return { setup: c.setup, dir: c.dir };
    }
  }
  if (best) return best;
  // jammed against its own end: push it out sideways, away from its goal
  const sx = Math.abs(pp.x - gl.x) > 0.01 ? Math.sign(pp.x - gl.x) : (bot.rng() < 0.5 ? -1 : 1);
  const sc = region(pp.x - sx * back, pp.y + 0.02);
  const ex = pp.x - sc.x, ey = pp.y - sc.y, el = Math.hypot(ex, ey) || 1;
  return { setup: sc, dir: { x: ex / el, y: ey / el } };
}

// Once per frame before the physics. Returns where its mallet will be at the end of the frame.
export function updateBot(bot, G, dt) {
  const S = bot.skill, m = G.mallets[bot.mi];
  const now = G.t + dt;
  bot.hist.push({
    t: G.t,
    pucks: G.pucks.filter((p) => p.active && p.dropT <= 0).map((p) => ({ id: p.id, x: p.x, y: p.y, vx: p.vx, vy: p.vy })),
    dropping: G.pucks.filter((p) => p.active && p.dropT > 0).map((p) => ({ x: p.x, y: p.y })),
  });
  while (bot.hist.length > 2 && G.t - bot.hist[1].t > 1.5) bot.hist.shift();
  if (!m.on) return { x: m.x, y: m.y };
  if (bot.mode === 'strike' && bot.strike && bot.feltHitAt >= bot.strike.start) {
    bot.strike.until = Math.min(bot.strike.until, bot.feltHitAt + 0.05);
    bot.nextThink = Math.min(bot.nextThink, bot.feltHitAt + 0.05);
  }
  // the run-up is over: swing through the point where the puck will be
  if (bot.volley && bot.nextSwing && now >= bot.nextSwing.at) {
    const v = bot.volley, F = frame(myGoal(G, bot.owner) || G.arena.goals[bot.owner]), R = G.cfg.puckRadius + m.r, to = toW(F, v.x - v.nx * R, v.y - v.ny * R);
    const dx = to.x - m.x, dy = to.y - m.y, d = Math.hypot(dx, dy) || 1, dn = toW(F, v.nx, v.ny);
    const ux = d > 0.05 ? dx / d : dn.x, uy = d > 0.05 ? dy / d : dn.y;
    bot.volley = null; bot.nextSwing = null;
    if (ux * dn.x + uy * dn.y > 0.75) { bot.mode = 'strike'; bot.strike = { dir: { x: ux, y: uy }, until: now + v.swing + 0.06, start: now }; bot.stats.strikes++; bot.nextThink = bot.strike.until; }
  }
  if (now >= bot.nextThink) { think(bot, G, now); bot.nextThink = now + (S.decisionMs / 1000) * (0.75 + 0.5 * bot.rng()); }
  if (!(dt > 0)) return { x: m.x, y: m.y };
  let dvx, dvy;
  if (bot.mode === 'strike' && bot.strike) { dvx = bot.strike.dir.x * S.topSpeed; dvy = bot.strike.dir.y * S.topSpeed; }
  else {
    const dx = bot.target.x - m.x, dy = bot.target.y - m.y, d = Math.hypot(dx, dy);
    let sp = Math.min(S.topSpeed, Math.sqrt(2 * S.accel * 0.8 * d));
    if (bot.mode === 'attack' && bot.careful && Math.hypot(bot.careful.x - m.x, bot.careful.y - m.y) < G.cfg.puckRadius + m.r + 0.15) sp = Math.min(sp, 0.6);
    dvx = d > 1e-5 ? dx / d * sp : 0; dvy = d > 1e-5 ? dy / d * sp : 0;
  }
  let ax = dvx - bot.vel.x, ay = dvy - bot.vel.y;
  const al = Math.hypot(ax, ay), amax = S.accel * dt;
  if (al > amax) { ax *= amax / al; ay *= amax / al; }
  bot.vel.x += ax; bot.vel.y += ay;
  const ls = Math.hypot(bot.vel.x, bot.vel.y);
  if (ls > S.topSpeed) { bot.vel.x *= S.topSpeed / ls; bot.vel.y *= S.topSpeed / ls; }
  // its own hand never beats its caps (what the stats check); the table may still push the
  // mallet (a wall sweeping round as the ring closes up), and that push doesn't become speed
  bot.stats.maxAccel = Math.max(bot.stats.maxAccel, Math.hypot(ax, ay) / dt);
  bot.stats.maxSpeed = Math.max(bot.stats.maxSpeed, Math.hypot(bot.vel.x, bot.vel.y));
  let nx = m.x + bot.vel.x * dt, ny = m.y + bot.vel.y * dt;
  const c = m.region(nx, ny, m);
  if (c.x !== nx || c.y !== ny) {
    let vx = (c.x - m.x) / dt, vy = (c.y - m.y) / dt;
    const s = Math.hypot(vx, vy);
    if (s > S.topSpeed) { vx *= S.topSpeed / s; vy *= S.topSpeed / s; }
    bot.vel.x = vx; bot.vel.y = vy; nx = c.x; ny = c.y;
  }
  return { x: nx, y: ny };
}

export function botFeelHits(bots, G, events) {
  for (const e of events) if (e.type === 'hit') for (const b of bots) if (b.mi === e.mallet) b.feltHitAt = G.t;
}

export function skillFrom(cfg, over = {}) {
  return {
    reactionMs: cfg.aiReactionMs, topSpeed: cfg.aiTopSpeed, accel: cfg.aiAccel, readAhead: cfg.aiReadAhead,
    aimErrorDeg: cfg.aiAimErrorDeg, overcommit: cfg.aiOvercommit, decisionMs: cfg.aiDecisionMs, smart: false, ...over,
  };
}
// a strength from BOT_LEVELS (0 easy, 1 normal, 2 hard, 3 brutal, 4 demigod)
export function skillLevel(cfg, level) {
  const L = BOT_LEVELS[Math.max(0, Math.min(BOT_LEVELS.length - 1, Math.round(level) || 0))];
  const { name, ...over } = L;
  return { ...skillFrom(cfg, over), level: name };
}
