// DERBI JADNIKA, the match itself (the looks round, 22 Dec: his "put more love in the football behind us. maybe they can score some banger goals or
// do some shit instead of looking like zombies"). Pure: no three.js, no page; test/match-check.mjs plays hours of it in Node.
//
// It is directed football. Twenty-two men hold a shape, mark, make runs and get out of each other's way by themselves (brain), and one long script
// (matchFlow, generators: a `yield` is one tick) moves the ball: spells of passing, then a CHANCE dealt from a shuffled deck (a banger from thirty
// metres, a volley, a bicycle kick, a solo run, a free kick over the wall, a keeper who lets it through his legs ...) whose end is known before it is
// struck, so the foot meets the ball, the keeper dives where he should, and two goals in a row are never the same goal. Between the chances: fouls and
// theatre, corners, a pass into the referee's back, a man in a bathrobe.
//
// Frame: the table at 0,0; the pitch along z; the far goal (z = -L) is the one in front of the viewer, so whoever attacks it gets most of the chances;
// they change ends at half time. Nobody comes inside the table's ring, and a spot to stand on is never behind a friend's head as the viewer sees it.

import { CLIPS, sample, loco, stride, rootSpeed, NK } from './stadium-moves.js';
import { SQUAD, heightOf } from './stadium-squad.js';

const PI = Math.PI, TAU = PI * 2;
export const FIELD = { L: 38, W: 28, GW: 4.2, GH: 2.75, ND: 2.3 };   // half length, half width, the goal's half width, height, depth of the net
export const BALL_R = 0.21;
const { L: LL, W: WW, GW, GH, ND } = FIELD;
const HARD = 5.6, SOFT = 9.6;                          // nobody inside HARD; spots to stand on start at SOFT
const HALF = 270, MIN = HALF / 45;                     // a half in seconds; one minute of the match
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const sm = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// 4-4-2: x (-1..1 of the half width), depth (0 own goal line .. 1 the other)
const SHAPE = [[0, 0.02], [-0.72, 0.22], [-0.26, 0.17], [0.26, 0.17], [0.72, 0.22], [-0.74, 0.47], [-0.24, 0.4], [0.24, 0.4], [0.74, 0.47], [-0.2, 0.68], [0.24, 0.7]];
export const N_ALL = 28;                               // 22, the referee (22), two linesmen (23, 24), the bathrobe (25), two stewards (26, 27)

export function createSim({ seed = 99 } = {}) {
  const R = rng(seed);
  const ri = (n) => Math.floor(R() * n), rr = (a, b) => a + R() * (b - a), pick = (a) => a[ri(a.length)], sgn = () => (R() < 0.5 ? -1 : 1);
  const deck = (list) => { let d = [], last = null; return () => { if (!d.length) { d = list.slice(); for (let i = d.length - 1; i > 0; i--) { const j = ri(i + 1); [d[i], d[j]] = [d[j], d[i]]; } if (d[d.length - 1] === last && d.length > 1) [d[0], d[d.length - 1]] = [d[d.length - 1], d[0]]; } last = d.pop(); return last; }; };

  // ---------------------------------------------------------------- who is on the pitch
  const all = [];
  for (let i = 0; i < N_ALL; i++) {
    const team = i < 22 ? Math.floor(i / 11) : 2, role = i < 22 ? i % 11 : -1;
    all.push({
      i, team, role, x: 0, z: 0, vx: 0, vz: 0, yaw: 0, ph: 0, gait: R(), hgt: heightOf(i), size: 1.2, on: i < 25,
      c: false, tx: 0, tz: 0, sp: 0, tAt: -1, fOn: false, fx: 0, fz: 0, crisp: 0,                       // what the script tells him
      clip: null, ct: 0, hitFn: null, hitDone: true, after: null, over: null, ot: 0, idle: null, idleT: R() * 5, dv: null, airX: 0, lift: 0,
      pose: new Float32Array(NK), want: new Float32Array(NK), snap: 1, lean: 0, bank: 0, look: 0, st: { ph0: R() * TAU, arms: 0.85 + R() * 0.35, wide: R() * 0.12 },
      max: role === 0 ? 6 : i === 22 ? 6.6 : 6.6 + R() * 1.3, jog: 0.85 + R() * 0.3, wander: R() * TAU, side: sgn(), stare: 0, spot: [0, 0], stPose: 'hips',
      runT: 0, run: [0, 0], mood: '', moodT: 0, shirt: 0, card: 0, fan: 0, flag: i === 23 || i === 24 ? 1 : 0, ghost: false, tangle: 0, stillT: 0,
      kick: 0,
    });
  }
  const players = all.slice(0, 23), teams = [all.slice(0, 11), all.slice(11, 22)], ref = all[22], lines = [all[23], all[24]], robe = all[25], stew = [all[26], all[27]];
  for (let i = 25; i < N_ALL; i++) { all[i].on = false; all[i].x = -WW - 6; all[i].z = -8; }

  const S = {
    t: 0, phase: 'kickoff', score: [0, 0], half: 0, clock: 0, bulge: [0, 0], net: { i: 0, x: 0, y: 1, t: -9 }, listeners: [], scorer: -1, how: '', cele: '', shots: 0, struck: -9, watch: 0,
    // (what the last chances were, for whoever checks or shows it)
    log: [], sinceGoal: 40, goalAfter: 70, force: null, att: 0, slow: 0,
  };
  const ball = { x: 0, y: BALL_R, z: -9, vx: 0, vy: 0, vz: 0, mode: 'dead', owner: -1, by: -1, hot: 0, t: 0, T: 1, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, h: 0, cx: 0, cz: 0, roll: false, end: null, side: 0, lx: 0, lz: 0, team: 0 };
  const dir = (team) => ((team === 0) === (S.half % 2 === 0) ? -1 : 1);            // the way a team attacks (z): the home side attacks the far goal first
  const goalZ = (team) => -dir(team) * LL;                                          // a team's own goal
  const minute = () => 1 + Math.min(89, Math.floor(S.clock / MIN));
  const emit = (type, o = {}) => { const ev = { type, t: S.t, minute: minute(), score: S.score.slice(), ...o }; for (const f of S.listeners) { try { f(ev); } catch (e) { /* a listener's fault is not the match's */ } } };
  const sizeAt = (x, z, h) => h * (1.13 + 0.25 * sm(Math.hypot(x, z), 12, 34));     // far off they are drawn a little bigger, or a goal could not be read from the table

  // ---------------------------------------------------------------- the heads at the table (stadium.js says where they are, every frame)
  const EYE = { cx: 0, cz: 1.25, mid: PI, heads: [] };
  const CO = [0, 0], KO = [0, 0];
  const keepOut = (x, z, r) => { const d = Math.hypot(x, z); if (d < r) { const k = r / Math.max(d, 0.01); KO[0] = d < 0.01 ? r : x * k; KO[1] = d < 0.01 ? 0 : z * k; } else { KO[0] = x; KO[1] = z; } return KO; };
  // a spot that a head hides moves round to the nearest one no head hides, at the same distance from his eye
  const hidden = (a, d, w) => { const m = Math.atan(w / d); for (const h of EYE.heads) if (Math.abs(wrap(a - h.az)) < h.half + m) return h; return null; };
  function clear(x, z, w = 0.55) {
    const dx = x - EYE.cx, dz = z - EYE.cz, d = Math.hypot(dx, dz);
    if (d > 2) { const a = Math.atan2(dx, dz); if (hidden(a, d, w)) for (let k = 1; k < 46; k++) { let ok = false; for (const s of [1, -1]) { const b = a + s * k * 0.02, bx = EYE.cx + Math.sin(b) * d, bz = EYE.cz + Math.cos(b) * d; if (Math.abs(bx) < WW + 1 && Math.abs(bz) < LL + 1 && !hidden(b, d, w)) { x = bx; z = bz; ok = true; break; } } if (ok) break; } }
    CO[0] = clamp(x, -WW - 1.5, WW + 1.5); CO[1] = clamp(z, -LL - 1, LL + 1); return CO;
  }
  // small business is done on his own side of a head: he doesn't cross behind it for a few metres
  function ownSide(p, far = 11) {
    const dx = p.x - EYE.cx, dz = p.z - EYE.cz, a = Math.atan2(dx, dz), tx = p.tx - EYE.cx, tz = p.tz - EYE.cz, d = Math.hypot(tx, tz), b = Math.atan2(tx, tz); if (Math.hypot(p.tx - p.x, p.tz - p.z) > far || d < 3) return;
    let bd = 9, e = 0; for (const h of EYE.heads) { const o = wrap(a - h.az), t = wrap(b - h.az); if (o * t < 0 && Math.abs(o) + Math.abs(t) < 1.2 && Math.abs(o) < bd) { bd = Math.abs(o); e = h.az + Math.sign(o) * (h.half + Math.atan(0.6 / d)); } }
    if (bd < 9) { p.tx = clamp(EYE.cx + Math.sin(e) * d, -WW - 1, WW + 1); p.tz = clamp(EYE.cz + Math.cos(e) * d, -LL - 1, LL + 1); }
  }
  // the best place to be SEEN at about d metres from the viewer: in the widest gap between the heads, near the middle of his picture (or near x, z)
  function gap(d, nx = null, nz = 0) {
    let best = 0, bs = -1e9; const want = nx === null ? EYE.mid : Math.atan2(nx - EYE.cx, nz - EYE.cz);
    for (let k = -16; k <= 16; k++) {
      const a = EYE.mid + k * 0.042, x = EYE.cx + Math.sin(a) * d, z = EYE.cz + Math.cos(a) * d; if (Math.abs(x) > WW - 2 || Math.abs(z) > LL - 3) continue;
      let c = 0.14; for (const h of EYE.heads) c = Math.min(c, Math.abs(wrap(a - h.az)) - h.half - 0.5 / d);
      const s = c * 9 - Math.abs(wrap(a - want)) * (nx === null ? 0.5 : 0.9); if (s > bs) { bs = s; best = a; }
    }
    return [EYE.cx + Math.sin(best) * d, EYE.cz + Math.cos(best) * d];
  }

  // ---------------------------------------------------------------- telling a man what to do
  const free = (p) => { p.c = false; p.tAt = -1; p.fOn = false; p.crisp = 0; };
  const go = (p, x, z, sp) => { p.c = true; p.tx = x; p.tz = z; p.sp = sp; p.tAt = -1; };
  const goBy = (p, x, z, T) => { p.c = true; p.tx = x; p.tz = z; p.tAt = S.t + Math.max(T, 0.02); };
  const faceTo = (p, x, z) => { p.fOn = true; p.fx = x; p.fz = z; };
  const yawTo = (p, x, z) => Math.atan2(x - p.x, z - p.z);
  function play(p, name, hit = null, after = null) { const c = CLIPS[name]; if (p.clip) commit(p); p.clip = c; p.ct = 0; p.hitFn = hit; p.hitDone = !hit; p.after = after; p.ghost = !!c.ghost || S.t < p.tangle; if (c.mood) { p.mood = c.mood; p.moodT = 2.5; } p.dv = null; return c; }
  const stop = (p) => { if (p.clip) commit(p); p.clip = null; p.hitDone = true; p.after = null; p.dv = null; p.ghost = S.t < p.tangle; };
  const over = (p, name) => { p.over = name ? CLIPS[name] : null; p.ot = 0; p.shirt = p.over && p.over.shirt ? 1 : 0; };
  const commit = (p) => { p.airX = 0; };
  const feel = (p, m, t = 2) => { p.mood = m; p.moodT = t; };
  const getUp = (p) => { const d = p.clip && p.clip.down; if (d) play(p, d === 'front' ? 'upfront' : 'upback'); else stop(p); };
  const isDown = (p) => !!(p.clip && p.clip.down);
  // where the striking part of a clip is, for him standing at x, z with this yaw
  const partAt = (c, x, z, yaw, size, out) => { const a = c.at, cs = Math.cos(yaw), sn = Math.sin(yaw); out[0] = x + size * (cs * a[0] + sn * a[2]); out[1] = size * a[1]; out[2] = z + size * (-sn * a[0] + cs * a[2]); return out; };
  const PA = [0, 0, 0];
  // where he must stand so that a clip meets the ball at x, z, and how high it meets it
  function standFor(name, x, z, yaw, hgt) { const c = CLIPS[name], s = sizeAt(x, z, hgt), a = c.at, cs = Math.cos(yaw), sn = Math.sin(yaw); return [x - s * (cs * a[0] + sn * a[2]), z - s * (-sn * a[0] + cs * a[2]), s * a[1]]; }

  // ---------------------------------------------------------------- the ball
  const own = (p) => { ball.mode = 'own'; ball.owner = p.i; ball.team = p.team; ball.hot = 0; ball.end = null; ball.by = p.i; S.att = p.team; ball.t = 0; };
  // a flight with a known end: x1, y1, z1 in T seconds, `h` metres of arc on top of the straight line, curl metres sideways at its middle
  function fly(x1, y1, z1, T, { h = 0, curl = 0, roll = false, end = null } = {}) {
    const b = ball; b.mode = 'path'; b.owner = -1; b.t = 0; b.T = T; b.x0 = b.x; b.y0 = Math.max(b.y, BALL_R); b.z0 = b.z; b.x1 = x1; b.y1 = Math.max(y1, BALL_R); b.z1 = z1; b.roll = roll; b.end = end;
    const dx = x1 - b.x0, dz = z1 - b.z0, D = Math.hypot(dx, dz) || 1; b.cx = (-dz / D) * curl; b.cz = (dx / D) * curl;
    // over the table, never through it: 4.4 m up wherever the line comes within five metres
    const q = clamp(-(b.x0 * dx + b.z0 * dz) / (D * D), 0, 1), near = Math.hypot(b.x0 + dx * q, b.z0 + dz * q);
    if (near < 5) { const k = clamp(q, 0.12, 0.88), y = b.y0 + (b.y1 - b.y0) * k; h = Math.max(h, (4.6 - y) / (4 * k * (1 - k))); b.roll = false; }
    b.h = h;
  }
  const loose = (vx, vy, vz) => { ball.mode = 'free'; ball.owner = -1; ball.vx = vx; ball.vy = vy; ball.vz = vz; ball.end = null; };
  const dead = (x, z) => { ball.mode = 'dead'; ball.owner = -1; ball.x = x; ball.z = z; ball.y = BALL_R; ball.vx = ball.vy = ball.vz = 0; ball.hot = 0; ball.end = null; };
  // the ball comes to where the game goes on: rolled or thrown there; from the stands it is another ball, from a boy by the boards
  function* fetch(x, z, T = 1.3) {
    const b = ball; if (Math.abs(b.x) > WW + 3.6 || Math.abs(b.z) > LL + 3.6) { b.x = clamp(b.x, -WW - 3.4, WW + 3.4); b.z = clamp(b.z, -LL - 3.4, LL + 3.4); b.y = 1.4; S.newBall = S.t; }
    const D = Math.hypot(x - b.x, z - b.z); if (D > 0.25) { let at = false; b.inNet = false; fly(x, BALL_R, z, D < 4 ? 0.5 : T * clamp(D / 24, 0.8, 1.7), { h: D < 4 ? 0.2 : 2 + D * 0.09, end: () => { at = true; } }); yield* until(() => at, 4); } dead(x, z);
  }
  function stepBall(dt) {
    const b = ball, px = b.x, py = b.y, pz = b.z; b.t += dt;
    if (b.mode === 'own') {
      // touches: he knocks it on and catches it up, further the faster he runs
      const p = all[b.owner], v = Math.hypot(p.vx, p.vz), k = 0.5 - 0.5 * Math.cos(p.gait * TAU * 2), d = p.size * (0.42 + v * (0.035 + 0.05 * k)), sx = Math.sin(p.yaw), cz = Math.cos(p.yaw), sd = -0.12 * p.size;
      const tx = p.x + sx * d + cz * sd, tz = p.z + cz * d - sx * sd, a = 1 - Math.exp(-13 * dt);
      let ex = (tx - b.x - p.vx * dt) * a, ez = (tz - b.z - p.vz * dt) * a; const el = Math.hypot(ex, ez), em = 11 * dt; if (el > em) { ex *= em / el; ez *= em / el; }          // (a ball he hasn't reached yet rolls to him)
      b.x += p.vx * dt + ex; b.z += p.vz * dt + ez; b.y += (BALL_R - b.y) * a;
    } else if (b.mode === 'lead') {
      const p = all[b.owner], c = p.clip; if (!c || !c.at) b.mode = 'own'; else { partAt(c, p.x, p.z, p.yaw, p.size, PA); const a = clamp(dt / Math.max(dt, c.hit - p.ct), 0, 1); let ex = (PA[0] - b.x) * a, ez = (PA[2] - b.z) * a; const el = Math.hypot(ex, ez), em = 22 * dt; if (el > em) { ex *= em / el; ez *= em / el; } b.x += ex; b.z += ez; b.y += (Math.max(BALL_R, Math.min(PA[1], 0.45)) - b.y) * a; }
    } else if (b.mode === 'path') {
      let s = clamp(b.t / b.T, 0, 1), k = s; if (b.roll) k = s * (1.35 - 0.35 * s); const c = 4 * k * (1 - k);
      b.x = b.x0 + (b.x1 - b.x0) * k + b.cx * c; b.z = b.z0 + (b.z1 - b.z0) * k + b.cz * c; b.y = b.y0 + (b.y1 - b.y0) * k + b.h * c;
      if (b.y < BALL_R) b.y = BALL_R;
      if (s >= 1) { const f = b.end; b.vx = (b.x - px) / dt; b.vy = (b.y - py) / dt; b.vz = (b.z - pz) / dt; b.mode = 'free'; b.end = null; if (f) f(); }
    } else if (b.mode === 'free') {
      b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.y < BALL_R) { b.y = BALL_R; b.vy = b.vy < -1.2 ? -b.vy * 0.55 : 0; b.vx *= 0.86; b.vz *= 0.86; }
      if (b.y < BALL_R + 0.02) { const f = Math.exp(-0.75 * dt); b.vx *= f; b.vz *= f; }
      const r = Math.hypot(b.x, b.z); if (r < 4.2 && b.y < 4) { const nx = b.x / (r || 1), nz = b.z / (r || 1), vn = b.vx * nx + b.vz * nz; if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vz -= 1.6 * vn * nz; } b.x = nx * 4.2; b.z = nz * 4.2; }   // (the table's ring turns it away)
      // inside a net: it stays there
      const zs = Math.sign(b.z), dp = Math.abs(b.z) - LL; if (dp > 0.02 && Math.abs(b.x) < GW + 0.05 && b.y < GH + 0.1 && b.inNet) { if (dp > ND - 0.35 - b.y * 0.45) { b.z = zs * (LL + Math.max(0.05, ND - 0.35 - b.y * 0.45)); b.vz *= -0.12; b.vx *= 0.4; } if (Math.abs(b.x) > GW - 0.25) { b.x = Math.sign(b.x) * (GW - 0.25); b.vx *= -0.2; } }
      // the boards, and the first rows
      else { const mx = WW + 3.8, mz = LL + 3.8; if (Math.abs(b.x) > mx && Math.abs(px) <= mx && b.y < 1.3) { b.x = Math.sign(b.x) * mx; b.vx *= -0.45; } if (Math.abs(b.z) > mz && Math.abs(pz) <= mz && b.y < 1.3) { b.z = zs * mz; b.vz *= -0.45; } const ox = Math.abs(b.x) - WW - 9, oz = Math.abs(b.z) - LL - 9; if (ox > 0 || oz > 0) { b.vx *= Math.exp(-6 * dt); b.vz *= Math.exp(-6 * dt); const fl = 1.6 + Math.max(ox, oz) * 0.58; if (b.y < fl) { b.y = Math.min(fl, b.y + 0.35); b.vy = Math.abs(b.vy) * 0.2; } } }
    } else if (b.mode === 'hand') {
      const p = all[b.owner], cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), c = p.clip, up = c && c.name === 'throwin' ? 2.05 : c && c.name === 'catchhigh' && p.ct < 0.35 ? 2.2 : isDown(p) ? 0.35 : 1.18, f = isDown(p) ? 0.2 : 0.42;
      const tx = p.x + sn * f * p.size, tz = p.z + cs * f * p.size, a = 1 - Math.exp(-22 * dt), ex = (tx - b.x) * a, ey = (up * p.size + p.airX - b.y) * a, ez = (tz - b.z) * a, k = Math.min(1, 15 * dt / (Math.hypot(ex, ey, ez) || 1)); b.x += ex * k; b.y += ey * k; b.z += ez * k;
    }
    if (b.mode === 'own' || b.mode === 'lead') { const r = Math.hypot(b.x, b.z); if (r < 4) { b.x *= 4 / (r || 1); b.z *= 4 / (r || 1); } }
    if (b.mode !== 'free') { b.vx = (b.x - px) / dt; b.vy = (b.y - py) / dt; b.vz = (b.z - pz) / dt; }
    if (b.hot > 0) b.hot = Math.max(0, b.hot - dt * 0.9);
  }

  // ---------------------------------------------------------------- what a man does when nobody tells him anything
  const nearest = (list, x, z, ok = null) => { let b = null, bd = 1e9; for (const p of list) { if (p.role === 0 || p.stare > 0 || isDown(p) || (ok && !ok(p))) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return b; };
  function home(p) {
    const sh = SHAPE[p.role], f = dir(p.team), prog = clamp((ball.z * f + LL) / (2 * LL), 0, 1), att = S.att === p.team ? 1 : 0;
    const k = p.role <= 4 ? 0.62 : p.role <= 8 ? 0.66 : 0.5; let d = clamp(sh[1] + (prog - 0.5) * k + (att ? 0.07 : -0.03), 0.05, 0.93);
    if (S.phase === 'kickoff') d = Math.min(d, 0.46);
    const lane = sh[0] * WW * 0.9; let x = lane + (ball.x - lane) * (att ? 0.16 : 0.34), z = goalZ(p.team) + f * d * 2 * LL;
    x += Math.sin(S.t * 0.27 + p.wander) * 1.6; z += Math.cos(S.t * 0.21 + p.wander) * 1.6;
    keepOut(x, z, SOFT + 1.2); return clear(KO[0], KO[1]);
  }
  let press = null, cover = null;
  function brain(p) {
    p.fOn = true; p.fx = ball.x; p.fz = ball.z;
    if (p.role === 0) { keeperStand(p); return; }
    const o = ball.owner >= 0 && (ball.mode === 'own' || ball.mode === 'lead') ? all[ball.owner] : null, f = dir(p.team);
    if (S.phase === 'play' && o && o.team !== p.team) {
      if (p === press) { const gx = -o.x, gz = goalZ(p.team) - o.z, k = 2.1 / (Math.hypot(gx, gz) || 1); p.tx = o.x + o.vx * 0.25 + gx * k; p.tz = o.z + o.vz * 0.25 + gz * k; p.sp = p.max; return; }
      if (p === cover) { const gx = -o.x, gz = goalZ(p.team) - o.z, k = 6.5 / (Math.hypot(gx, gz) || 1); clear(o.x + gx * k, o.z + gz * k); p.tx = CO[0]; p.tz = CO[1]; p.sp = p.max * 0.8; return; }
    }
    if (S.phase === 'play' && S.att === p.team && p.role >= 5) {                 // his side has it: he makes a run now and then, and comes back
      p.runT -= 1 / 60;
      if (p.runT <= 0) { p.runT = 3 + R() * 4; const go1 = R() < 0.6, h = home(p); p.run[0] = clamp(h[0] + rr(-6, 6), -WW + 2, WW - 2); p.run[1] = clamp(h[1] + f * (go1 ? rr(5, 13) : rr(-6, 2)), -LL + 5, LL - 5); keepOut(p.run[0], p.run[1], SOFT + 1); clear(KO[0], KO[1]); p.run[0] = CO[0]; p.run[1] = CO[1]; p.runS = go1 ? 0.86 : 0.5; }
      p.tx = p.run[0]; p.tz = p.run[1]; p.sp = p.max * p.runS; return;
    }
    const h = home(p), d = Math.hypot(h[0] - p.x, h[1] - p.z); p.tx = h[0]; p.tz = h[1]; p.sp = d > 7 ? p.max * 0.82 : d > 2.5 ? 3.4 * p.jog : 1.7 * p.jog;
    // short of breath, waiting: hands on hips, hands on knees, folded
    if (d < 1.4 && S.t > p.idleT && !p.clip && p.team < 2) { p.idleT = S.t + rr(5, 14); p.idle = Math.abs(ball.z - p.z) > 26 ? pick(['hips', 'knees', 'folded', 'hips', null]) : null; } if (d > 2) p.idle = null;
  }
  function keeperStand(p) {
    const gz = goalZ(p.team), s = Math.sign(gz), bd = Math.abs(ball.z - gz), out = bd > 40 ? 4.5 : clamp(bd * 0.13, 0.9, 3.6), k = clamp(bd / 14, 0.2, 1);
    p.tx = clamp((ball.x * out) / Math.max(4, bd) * 1.6, -GW + 0.9, GW - 0.9); p.tz = gz - s * out; p.sp = bd < 30 ? 4.6 : 2.2; p.fx = ball.x * k; p.fz = ball.z; p.idle = bd < 26 ? 'ready' : bd > 45 ? 'folded' : null;
  }
  function refBrain(p) {
    // he keeps twelve metres off the ball, never in the heads' way, knees high, and has something to say to everybody
    if (Math.abs(ball.x) > 5) p.side = ball.x > 0 ? -1 : 1; const a = p.side; let x = ball.x * 0.6 + a * 9, z = ball.z + (ball.z < 0 ? 9 : -9); if (S.phase === 'kickoff') { x = ball.x + 7; z = ball.z - 6; }
    keepOut(x, z, SOFT + 1.6); clear(KO[0], KO[1], 1.0); p.tx = CO[0]; p.tz = CO[1]; const d = Math.hypot(p.tx - p.x, p.tz - p.z); p.sp = d > 9 ? 6.2 : d > 3 ? 3.6 : 1.4; p.fOn = true; p.fx = ball.x; p.fz = ball.z;
    if (d < 1.5 && S.t > p.idleT && !p.clip) { p.idleT = S.t + rr(9, 20); if (S.phase === 'play') { play(p, pick(['playon', 'time', 'point', 'playon'])); } }
    p.idle = d < 1 ? 'hips' : null;
  }
  function lineBrain(p, k) { const s = k ? -1 : 1; p.tx = s * (WW + 1.5); p.tz = clamp(ball.z < 4 ? ball.z - 2 : -9, -LL + 1, -9); p.sp = Math.abs(p.tz - p.z) > 6 ? 6 : 3; p.fOn = true; p.fx = 0; p.fz = p.z; }

  // ---------------------------------------------------------------- moving a body
  function move(p, dt) {
    const px = p.x, pz = p.z; p.size = sizeAt(p.x, p.z, p.hgt);
    const c = p.clip; let slide = 0;
    if (c) {
      const t0 = p.ct; p.ct += dt; if (!p.hitDone && t0 < c.hit + 1e-9 && p.ct >= c.hit) { p.hitDone = true; const f = p.hitFn; p.hitFn = null; f(); }
      if (c.root) slide = rootSpeed(c, p.ct);
      if (p.clip === c && p.ct >= c.dur && !c.loop && !c.keep) { const a = p.after; p.after = null; if (typeof a === 'string') play(p, a); else if (c.down && c.name !== 'upback' && c.name !== 'upfront') play(p, c.down === 'front' ? 'upfront' : 'upback'); else { stop(p); if (a) a(); } }
    }
    let wx = 0, wz = 0, acc = 8.5;
    const planted = p.clip && !p.clip.over && !p.crisp;
    if (slide > 0) { wx = Math.sin(p.yaw) * slide; wz = Math.cos(p.yaw) * slide; acc = 60; }
    else if (p.clip && (p.clip.down || p.clip.keep || p.clip.loop) && p.tAt < 0) acc = 14;                              // (lying, sulking, dancing: he stays where he is)
    else if (p.tAt >= 0 && p.tAt > S.t) { const T = Math.max(p.tAt - S.t, dt), dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), v = Math.min(d / T, 9.6); if (d > 1e-3) { wx = (dx / d) * v; wz = (dz / d) * v; } acc = T < 0.5 ? 60 : 16; }
    else if (!planted || p.c) {
      let tx = p.tx, tz = p.tz; const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      if (d > 0.12) { const v = Math.min(p.sp, 0.4 + d * 1.7); wx = (dx / d) * v; wz = (dz / d) * v; }
    }
    // the table is walked round, not through: the way bends along its ring
    const r = Math.hypot(p.x, p.z), rim = p.c && p.tAt >= 0 ? HARD + 0.6 : HARD + 2.6;
    if (r < rim + 1.5 && r > 0.1) { const nx = p.x / r, nz = p.z / r, vn = wx * nx + wz * nz; if (vn < 0) { const k = clamp((rim + 1.5 - r) / 1.5, 0, 1); wx -= nx * vn * k; wz -= nz * vn * k; const tg = (p.x * p.tz - p.z * p.tx) > 0 ? 1 : -1, v = Math.hypot(wx, wz), add = Math.max(0, Math.min(p.sp || 4, 5) - v) * k; wx += -nz * tg * add; wz += nx * tg * add; } if (r < rim) { wx += nx * (rim - r) * 4; wz += nz * (rim - r) * 4; } }
    // nobody lingers behind a head at the table: whoever is there drifts on out of it, the way he is going
    if (p.tAt < 0 && !p.dv && slide <= 0 && !(p.clip && p.clip.down) && p.i < 25) { const dx = p.x - EYE.cx, dz = p.z - EYE.cz, d = Math.hypot(dx, dz), h = hidden(Math.atan2(dx, dz), d, 0.35); if (h) { const ux = dz / d, uz = -dx / d, a = Math.atan2(dx, dz); if (!p.hs) { const ta = wrap(Math.atan2(p.tx - EYE.cx, p.tz - EYE.cz) - h.az), off = wrap(a - h.az); p.hs = Math.abs(ta) > h.half ? Math.sign(ta) : Math.sign(off) || p.side; } const v = p.c ? 3 : Math.min(p.max * 0.9, 4 + d * 0.06), vt = wx * ux + wz * uz, add = p.hs * v - vt; if (add * p.hs > 0) { wx += ux * add; wz += uz * add; } } else p.hs = 0; } else p.hs = 0;
    // (round 3) while there is a chance on, whoever has no part in it keeps out of his way to the goal: he stays, or walks round it, beside the line from the viewer's eye to the box
    if (S.watch > S.t && !p.c && p.i < 23 && p.role !== 0 && ball.z < -4 && S.watchFar) {
      const dx = p.x - EYE.cx, dz = p.z - EYE.cz, d = Math.hypot(dx, dz), g = Math.atan2(-EYE.cx, -(LL - 9) - EYE.cz), o = wrap(Math.atan2(dx, dz) - g), w = 0.2 + Math.atan(0.7 / Math.max(d, 3));
      if (d < LL - 15 && Math.abs(o) < w + 0.06) { const sd = Math.sign(o) || p.side, ux = dz / d * sd, uz = -dx / d * sd, vt = wx * ux + wz * uz, want = Math.abs(o) < w ? 5 : 0; if (vt < want) { wx += ux * (want - vt); wz += uz * (want - vt); } } }
    // and round each other
    if (!p.ghost && slide <= 0) for (const q of all) {
      if (q === p || !q.on || q.ghost) continue; const ex = p.x - q.x, ez = p.z - q.z, e2 = ex * ex + ez * ez, rad = isDown(q) ? 1.9 : 1.35; if (e2 > rad * rad || e2 < 1e-6) continue;
      const e = Math.sqrt(e2), k = (rad - e) / rad * (p.tAt >= 0 ? 1.5 : 3.4); wx += (ex / e) * k + (-ez / e) * k * 0.5; wz += (ez / e) * k + (ex / e) * k * 0.5;
    }
    const ax = wx - p.vx, az = wz - p.vz, am = Math.hypot(ax, az), lim = acc * dt; if (am > lim) { p.vx += (ax / am) * lim; p.vz += (az / am) * lim; } else { p.vx = wx; p.vz = wz; }
    p.x += p.vx * dt; p.z += p.vz * dt;
    if (p.tAt >= 0 && S.t + dt >= p.tAt) p.tAt = -1;
    const rr2 = Math.hypot(p.x, p.z); if (rr2 < HARD) { p.x *= HARD / (rr2 || 1); p.z *= HARD / (rr2 || 1); }
    p.x = clamp(p.x, -WW - 7, WW + 7); p.z = clamp(p.z, -LL - 3.6, LL + 3.6);
    // which way he faces: where he runs when he runs, what he watches when he doesn't
    const v = Math.hypot(p.vx, p.vz); let want = p.yaw;
    if (!(p.clip && (p.clip.down || p.clip.root))) {
      if (p.fOn && (v < 1.6 || p.clip || p.crisp)) want = yawTo(p, p.fx, p.fz); else if (v > 0.5) { want = Math.atan2(p.vx, p.vz); if (p.fOn && v < 3.4) { const b = wrap(yawTo(p, p.fx, p.fz) - want); if (Math.abs(b) > 1.9) want += PI; } }
      const d = wrap(want - p.yaw), lim2 = (p.crisp ? 14 : v > 4 ? 6 : 7.5) * dt, k = d * Math.min(1, dt * (p.crisp ? 16 : 8)); p.yaw = wrap(p.yaw + clamp(k, -lim2, lim2));
    }
    p.dyaw = wrap(want - p.yaw);
    // the pose: his legs from how fast he goes, or the clip; then whatever his arms are doing
    const fw = (p.vx * Math.sin(p.yaw) + p.vz * Math.cos(p.yaw)), vv = fw < -0.3 ? -v : v; p.gait = (p.gait + (dt * vv) / (stride(v) * p.size) + 1) % 1; p.ph = p.gait * TAU;
    const la = clamp((Math.hypot(p.vx, p.vz) - (p.v0 || 0)) / dt * 0.02, -0.16, 0.14), bk = clamp(wrap(Math.atan2(p.vx, p.vz) - (p.a0 ?? p.yaw)) / dt * v * 0.006, -0.28, 0.28); p.v0 = v; p.a0 = Math.atan2(p.vx, p.vz);
    const s1 = 1 - Math.exp(-6 * dt); p.lean += (la - p.lean) * s1; p.bank += ((v > 1 ? -bk : 0) - p.bank) * s1;
    let rate = 15; const W = p.want;
    if (p.clip) { sample(p.clip, p.ct, W); rate = p.clip.rate; W[0] = p.clip.free ? W[0] : W[0]; }
    else if (p.idle && v < 0.9 && CLIPS[p.idle]) { sample(CLIPS[p.idle], S.t % 97, W); rate = 6; }
    else loco(W, p.gait, v, p.lean, p.bank, S.t, p.st);
    if (p.i === 22 && !p.clip) { W[20] *= 1.25; W[24] *= 1.25; W[22] *= 1.15; W[26] *= 1.15; }                              // the referee picks his knees up
    if (p.over) { p.ot += dt; sample(p.over, p.ot, OV); for (let i = 12; i < 20; i++) W[i] = OV[i]; W[4] += OV[4]; W[9] = OV[9]; }
    // his eyes are on the ball
    if (!p.clip || p.clip.hit === undefined && !p.clip.down) { const k = clamp(wrap(yawTo(p, p.stare > 0 ? 0 : ball.x, p.stare > 0 ? 0 : ball.z) - p.yaw), -1.05, 1.05); p.look += (k - p.look) * Math.min(1, dt * 6); if (!p.over && !(p.clip && p.clip.name === 'turnback')) W[10] += p.look * 0.85; }
    // a jump over the grass in a dive (dv): sideways to where the ball goes, as high as it is
    if (p.dv) { const d = p.dv, u = clamp((p.ct - d.a) / (d.b - d.a), 0, 1), e = u * u * (3 - 2 * u); p.x = d.x0 + (d.x1 - d.x0) * e; p.z = d.z0 + (d.z1 - d.z0) * e; p.vx = p.vz = 0; const w = clamp((p.ct - d.a) / (d.b - d.a + 0.32), 0, 1); p.airX = d.h * Math.sin(Math.pow(w, 0.8) * PI); if (w >= 1) p.airX = 0; }
    const a = 1 - Math.exp(-rate * dt), P0 = p.pose;
    if (p.clip && p.clip.wrap) { P0.set(W); p.wrapped = true; } else { if (p.wrapped) { for (const i of [3, 4, 5]) P0[i] = wrap(P0[i]); p.wrapped = false; } if (p.clip && p.clip.lin && Math.abs(P0[4] - W[4]) > 3) P0[4] += TAU * Math.sign(W[4] - P0[4]); if (!p.clip && Math.abs(P0[4]) > PI) P0[4] = wrap(P0[4]); for (let i = 0; i < NK; i++) P0[i] += (W[i] - P0[i]) * a; }
    p.lift += ((p.liftT || 0) - p.lift) * Math.min(1, dt * 7);
    if (p.moodT > 0) { p.moodT -= dt; if (p.moodT <= 0) p.mood = ''; }
    p.card = p.clip && p.clip.card ? p.cardK || 1 : 0; p.fan = p.clip && p.clip.cards ? 1 : 0; p.dx = p.x - px; p.dz = p.z - pz;
  }
  const OV = new Float32Array(NK);
  // no two bodies in one place: whoever overlaps is moved apart (a pile-on and a tangle of legs are allowed to touch)
  function apart() {
    for (let i = 0; i < all.length; i++) { const p = all[i]; if (!p.on || p.ghost) continue;
      for (let j = i + 1; j < all.length; j++) { const q = all[j]; if (!q.on || q.ghost) continue; const dx = q.x - p.x, dz = q.z - p.z, rad = 0.36 * (p.size + q.size), d2 = dx * dx + dz * dz; if (d2 >= rad * rad) continue; const d = Math.sqrt(d2) || 0.01, k = Math.min(rad - d, 0.17) / d, a = p.dv ? 0 : q.dv ? 1 : p.tAt >= 0 && q.tAt < 0 ? 0.15 : q.tAt >= 0 && p.tAt < 0 ? 0.85 : 0.5, ux = d2 < 1e-6 ? 0.01 : dx, uz = d2 < 1e-6 ? 0.01 : dz; p.x -= ux * k * a; p.z -= uz * k * a; q.x += ux * k * (1 - a); q.z += uz * k * (1 - a); } }
    for (const p of all) { const r = Math.hypot(p.x, p.z); if (r < HARD) { p.x *= HARD / (r || 1); p.z *= HARD / (r || 1); } }
  }

  // ================================================================ THE SCRIPT
  function* wait(t) { const e = S.t + t; while (S.t < e) yield; }
  function* until(f, max) { const e = S.t + max; while (!f() && S.t < e) yield; return f(); }
  const DT = 1 / 60;
  const fieldPt = (A, x, u) => [x, dir(A) * (LL - u)];                               // u metres from the goal team A attacks
  const uOf = (A, p) => LL - p.z * dir(A);
  const keeperOf = (A) => teams[1 - A][0];                                           // the keeper team A shoots at
  const mates = (p, ok = null) => teams[p.team].filter((q) => q !== p && q.role > 0 && q.stare <= 0 && !isDown(q) && (!ok || ok(q)));
  const releaseAll = () => { for (const p of all) { free(p); if (p.over) over(p, null); p.liftT = 0; } };
  const segD = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(px - ax - dx * t, pz - az - dz * t); };

  // the owner turns to where he wants it and strikes: `send` is called with his foot on the ball
  function* strike(p, clip, x, z, send, crisp = true) {
    p.c = true; p.crisp = crisp ? 1 : 0; faceTo(p, x, z); p.tAt = -1; const c = CLIPS[clip];
    yield* until(() => Math.abs(wrap(yawTo(p, x, z) - p.yaw)) < 0.4, 0.5);
    go(p, p.x + p.vx * 0.35, p.z + p.vz * 0.35, 3); let done = false; const hit = () => { emit('kick', { team: p.team, k: clip === 'pass' ? 0.6 : 1 }); send(); }; play(p, clip, () => { done = true; hit(); }); ball.owner = p.i; ball.mode = 'lead'; ball.by = p.i;
    yield* until(() => done, c.hit + 0.4); if (!done) { p.hitDone = true; hit(); }
    p.kick = S.t;
  }
  // a pass; q runs onto it. Returns whoever ended up with it
  function* pass(p, q, { tx = null, tz = 0, lob = false, cut = null } = {}) {
    if (tx === null) { const T = clamp(Math.hypot(q.x - p.x, q.z - p.z) / 15, 0.4, 1.4); tx = q.x + q.vx * T * 0.7; tz = q.z + q.vz * T * 0.7; }
    tx = clamp(tx, -WW + 1, WW - 1); tz = clamp(tz, -LL + 1.5, LL - 1.5); keepOut(tx, tz, HARD + 2.2); clear(KO[0], KO[1], 0.7); tx = CO[0]; tz = CO[1];
    const D = Math.hypot(tx - p.x, tz - p.z); lob = lob || D > 27 || segD(0, 0, p.x, p.z, tx, tz) < 5;
    let T = lob ? clamp(D / 15 + 0.35, 1.0, 2.6) : clamp(D / 13.5, 0.38, 1.9); T = Math.max(T, Math.hypot(tx - q.x, tz - q.z) / 8.4 - 0.18);
    free(q); goBy(q, tx, tz, T + 0.4); q.fOn = false; let arrived = false, who = q;
    yield* strike(p, D > 24 ? 'curl' : 'pass', tx, tz, () => { S.att = p.team; fly(tx, lob ? 0.35 : BALL_R, tz, T, { h: lob ? 1.2 + T * T * 1.5 : 0, roll: !lob, end: () => { arrived = true; } }); goBy(q, tx, tz, T); });
    if (p.role === 0) free(p); else { free(p); p.runT = 0; }
    if (cut && !lob) {                                                                // somebody reads it: he steps into the line
      let k = 0.62; const cx = p.x + (tx - p.x) * k, cz = p.z + (tz - p.z) * k, t = T * k * 0.82; goBy(cut, cx, cz, Math.max(0.1, t)); cut.fOn = false;
      yield* until(() => arrived || (Math.hypot(ball.x - cut.x, ball.z - cut.z) < 0.9 && ball.mode === 'path'), T + 0.3);
      if (!arrived) { who = cut; free(q); } else free(cut);
    } else yield* until(() => arrived, T + 0.5);
    own(who); who.c = true; go(who, who.x + who.vx * 0.5, who.z + who.vz * 0.5, 5); if (Math.hypot(who.vx, who.vz) < 3) play(who, 'trap');
    return who;
  }
  function* carry(p, x, z, T, sp = null) { clear(x, z, 0.7); x = CO[0]; z = CO[1]; go(p, x, z, sp || p.max * 0.8); p.fOn = false; const e = S.t + T; while (S.t < e && Math.hypot(p.x - x, p.z - z) > 1.2) yield; }
  // the defenders' business for this moment
  function marks() { const o = ball.owner >= 0 ? all[ball.owner] : null; press = cover = null; if (!o || o.team > 1 || S.alone) return; press = nearest(teams[1 - o.team], o.x, o.z, (q) => !q.c); cover = nearest(teams[1 - o.team], o.x * 0.7, o.z + (goalZ(1 - o.team) - o.z) * 0.25, (q) => q !== press && !q.c); }

  // keep the ball moving until team A has it at (x, u) from the goal it attacks. Never longer than maxT: then the last pass is a long one
  function* build(A, x, u, minT, maxT) {
    const t0 = S.t; let p = ball.owner >= 0 && all[ball.owner].team < 2 ? all[ball.owner] : null, n = 0;
    if (!p) { p = nearest(teams[A], ball.x, ball.z); goBy(p, ball.x, ball.z, clamp(Math.hypot(p.x - ball.x, p.z - ball.z) / 7, 0.2, 4)); yield* until(() => Math.hypot(p.x - ball.x, p.z - ball.z) < 0.9, 4.2); own(p); }
    let loseAt = p.team === A ? (R() < 0.35 ? 1 + ri(3) : 99) : 1 + ri(3);
    for (;;) {
      const late = S.t - t0 > maxT, mine = p.team === A, [gx, gz] = fieldPt(A, x, u);
      if (mine && Math.hypot(p.x - gx, p.z - gz) < 5.5 && S.t - t0 > minT) { p.c = true; return p; }
      // a few strides with it
      const f = dir(p.team), wantIn = mine && S.t - t0 > minT, k = Math.hypot(p.x - gx, p.z - gz);
      if (wantIn && k < 13) { yield* carry(p, gx, gz, 2.2, p.max * 0.9); if (Math.hypot(p.x - gx, p.z - gz) < 5.5) { p.c = true; return p; } }
      else if (p.role > 0) { let cx = p.x + rr(-5, 5), cz = p.z + f * rr(4, 10) * (Math.abs(p.z + f * 8) > LL - 6 ? -0.6 : 1); if (press && Math.hypot(press.x - p.x, press.z - p.z) < 5) cx = p.x + Math.sign(p.x - press.x || 1) * 6; cx = clamp(cx, -WW + 2, WW - 2); keepOut(cx, cz, SOFT); yield* carry(p, KO[0], KO[1], rr(0.5, 1.5)); }
      // who gets it
      let best = null, bs = -1e9; const zx = wantIn ? gx : p.x * 0.4 + rr(-14, 14), zz = wantIn ? gz : mine ? gz * rr(0.1, 0.7) : p.z + f * 9;
      for (const q of mates(p)) { const D = Math.hypot(q.x - p.x, q.z - p.z); if (D < 5 || D > 38) continue; const to = Math.hypot(q.x - zx, q.z - zz); let s = -to - Math.abs(D - 15) * 0.25 + R() * 6 - (q.i === p.last ? 7 : 0); if (segD(0, 0, p.x, p.z, q.x, q.z) < 5) s -= 5; if (s > bs) { bs = s; best = q; } }
      if (!best) best = nearest(teams[p.team], gx, gz, (q) => q !== p) || p; n++;
      if (best === p) { yield* carry(p, gx, gz, 1); continue; }
      let cut = null, o = {};
      if (n >= loseAt && (mine ? S.t - t0 < maxT * 0.6 : true)) { cut = nearest(teams[1 - p.team], p.x + (best.x - p.x) * 0.62, p.z + (best.z - p.z) * 0.62); loseAt = mine ? n + 1 + ri(2) : 99; if (late || !mine) loseAt = mine ? 99 : n; }
      if (late && mine) { let tx = gx, tz = gz; best = nearest(teams[A], tx, tz, (q) => q !== p) || best; o = { tx, tz, lob: true }; cut = null; }
      const w = yield* pass(p, best, { ...o, cut }); w.last = p.i; if (w.team !== p.team) loseAt = w.team === A ? 99 : n + 1 + ri(2); p = w;
    }
  }

  // ---------------------------------------------------------------- the keeper against a shot that lands at tx, ty in T seconds
  function dive(k, tx, ty, T, res) {
    const gz = goalZ(k.team), s = Math.sign(gz), f = -s, faceY = f > 0 ? 0 : PI, dx = tx - k.x, away = Math.abs(dx); k.c = true; k.fOn = true; k.fx = k.x; k.fz = k.z + f * 9; k.crisp = 1; k.idle = null;
    if (away < 1.05 && res !== 'goal') { const high = ty > 1.35; return { at: T - (high ? 0.2 : 0.02), go: () => { goBy(k, tx + (high ? 0 : 0), k.z, 0.15); play(k, high ? 'catchhigh' : 'scoop'); } }; }
    const sd = Math.sign(dx) || 1, nm = sd * f > 0 ? 'diveL' : 'diveR', reach = 1.22 * k.size, miss = res === 'goal' ? rr(0.45, 0.9) : res === 'save' ? 0 : rr(0.5, 1.4), late = res === 'goal' ? 0.1 : 0;
    return { at: Math.max(0, T - 0.44 + late), go: () => { k.yaw = faceY; play(k, nm, null, null); const x1 = k.x + sd * Math.max(0.5, Math.min(3.6, away - reach - miss)); k.dv = { a: 0.08, b: 0.46, x0: k.x, z0: k.z, x1, z1: k.z + clamp(gz - s * 0.75 - k.z, -1.3, 1.3), h: clamp((ty - 0.45 * k.size) * (res === 'goal' ? 0.75 : 1), 0, 1.75) }; k.tAt = -1; } };
  }
  // one shot, struck now from where the ball is. out: goal | save | tip | post | bar | wide | over. Returns when it is decided
  function* shot(A, p, { out, v = 26, curl = 0, h = null, tx = null, ty = null, T = null, hot = 0, keep = true, how }) {
    const k = keeperOf(A), gz = goalZ(1 - A), s = Math.sign(gz); S.shots++; S.struck = S.t;
    const sd = tx !== null ? Math.sign(tx) || 1 : k.x > 0.5 ? -1 : k.x < -0.5 ? 1 : sgn();
    if (tx === null) { if (out === 'goal') { tx = sd * rr(GW * 0.55, GW - 0.35); ty = R() < 0.5 ? rr(1.9, GH - 0.3) : rr(0.25, 1.3); } else if (out === 'save' || out === 'tip') { tx = sd * rr(0.4, GW * 0.8); ty = out === 'tip' ? rr(1.7, 2.4) : rr(0.4, 2.0); } else if (out === 'post') { tx = sd * GW; ty = rr(0.6, 1.9); } else if (out === 'bar') { tx = sd * rr(0.4, GW * 0.7); ty = GH; } else if (out === 'wide') { tx = sd * (GW + rr(0.6, 2.6)); ty = rr(0.3, 2.2); } else { tx = sd * rr(0, 7); ty = GH + rr(1.2, 5); } }
    const D = Math.hypot(tx - ball.x, gz - ball.z); if (T === null) T = clamp(D / v, 0.28, 2.6); if (h === null) h = Math.min(1.4, T * T * 1.22);
    let at = false; ball.hot = out === 'goal' ? Math.max(hot, 0.9) : hot; ball.inNet = false; fly(tx, ty, gz, T, { h, curl, end: () => { at = true; } });
    const d = keep ? dive(k, tx, ty, T, out) : null, t0 = S.t; let dived = !d;
    while (!at && S.t - t0 < T + 0.5) { if (!dived && S.t - t0 >= d.at) { dived = true; d.go(); } yield; }
    if (!dived) d.go();
    if (out === 'goal') { goal(A, how, p); const sp = 0.16; let f = false; ball.inNet = true; ball.hot = Math.max(ball.hot, hot * 0.5); fly(tx * 0.96, Math.max(BALL_R, ty * 0.86), gz + s * (ND - 0.45 - ty * 0.42), sp, { end: () => { f = true; } }); yield* until(() => f, 0.4); loose((R() - 0.5) * 1.5, 0.4, -s * 1.2); ball.inNet = true; return 'goal'; }
    if (out === 'save') { if (Math.abs(tx - k.x) < 2.4 * k.size) { ball.mode = 'hand'; ball.owner = k.i; } emit('save', { team: A }); return 'save'; }
    if (out === 'tip') { emit('save', { team: A }); loose(ball.vx * 0.35 + sd * 3, 5.5, s * 7); return 'tip'; }
    if (out === 'post' || out === 'bar') { S.net.t = S.t; S.dong = S.t; S.dongAt = [tx, ty, gz]; emit('nearmiss', { team: A, how: out }); loose(out === 'post' ? -sd * rr(2, 7) : (R() - 0.5) * 5, out === 'bar' ? rr(3, 6) : rr(1, 3), -s * rr(5, 10)); return out; }
    emit('nearmiss', { team: A, how: out }); loose(ball.vx * 0.9, ball.vy, ball.vz * 0.9); return out;
  }
  function goal(A, how, p) {
    const own2 = p && p.team !== A; S.score[A]++; S.sinceGoal = 0; S.goalAfter = rr(95, 150); S.phase = 'goal'; S.scorer = p ? p.i : -1; S.how = how; const gz = goalZ(1 - A), gi = gz < 0 ? 0 : 1; S.bulge[gi] = 1; S.net = { i: gi, x: ball.x, y: ball.y, t: S.t };
    S.log.push({ t: S.t, goal: true, how, far: gz < 0, by: S.scorer }); emit('goal', { team: A, how, scorer: p ? SQUAD[p.i].name : '', own: own2, num: p ? SQUAD[p.i].num : 0 }); emit('whistle', { why: 'goal' });
  }

  // ---------------------------------------------------------------- the chances. Each: { x, u } where the ball must come from, run(A, p, out)
  const crossTo = function* (A, p, f, clip, u, T, h, yawAway = false, off = 0) {
    // the winger looks up, the finisher f arrives as the ball does; a marker goes with him and is late
    const X = clamp(off || rr(-3.4, 3.4), -4.5, 4.5), [cx, cz] = clear(...fieldPt(A, X, u), 0.8), gz = goalZ(1 - A), yaw = yawAway ? Math.atan2(cx * 0.3, -dir(A)) : Math.atan2(-cx * 0.4, gz - cz), st = standFor(clip, cx, cz, yaw, f.hgt), c = CLIPS[clip];
    const back = 5.5 + R() * 2; go(f, st[0] + rr(-2, 2), st[1] - dir(A) * back, f.max); f.fOn = false; const mk = nearest(teams[1 - A], st[0], st[1], (q) => !q.c);
    if (mk) go(mk, st[0] + rr(1, 2) * sgn(), st[1] - dir(A) * (back - 1.5), mk.max); yield* until(() => Math.hypot(f.x - f.tx, f.z - f.tz) < 1.6, 2.2);
    let hit = false; const lead = c.hit;
    yield* strike(p, 'curl', cx, cz, () => { fly(cx, st[2], cz, T, { h, curl: 1.6 * Math.sign(p.x) * dir(A) * -1, end: () => { hit = true; } }); });
    const t0 = S.t; goBy(f, st[0], st[1], T - lead * 0.55); if (mk) goBy(mk, st[0] + 1.35 * (mk.x > st[0] ? 1 : -1), st[1] + dir(A) * 0.5, T); free(p); let played = false;
    while (!hit && S.t - t0 < T + 0.3) { const left = T - (S.t - t0); if (left < 0.75) { f.crisp = 1; f.fOn = true; f.fx = f.x + Math.sin(yaw) * 5; f.fz = f.z + Math.cos(yaw) * 5; } if (!played && left <= lead + DT * 0.5) { played = true; f.yaw = yaw; play(f, clip, () => {}); if (mk && (clip === 'header' || clip === 'bicycle') && !isDown(mk)) play(mk, 'header'); } yield; }
    ball.by = f.i; return mk;
  };
  const striker = (A, p, x, u) => { const [gx, gz] = fieldPt(A, x, u); return nearest(teams[A], gx, gz, (q) => q !== p && q.role >= 5) || nearest(teams[A], gx, gz, (q) => q !== p); };
  const wing = () => ({ x: sgn() * rr(16, 21), u: rr(9, 14) });
  const CH = {
    banger: { at: () => ({ x: rr(-10, 10), u: rr(23, 28) }), outs: ['tip', 'bar', 'over', 'save', 'post'], *run(A, p, out) {
      const [x, z] = fieldPt(A, p.x * 0.85, uOf(A, p) - 4); yield* carry(p, x, z, 0.7, p.max); const gz = goalZ(1 - A);
      let r; yield* strike(p, 'shot', p.x * 0.3, gz, () => {}); r = yield* shot(A, p, { out, v: 31, hot: 1, h: 0.5, how: 'banger', curl: rr(-0.9, 0.9), ...(out === 'goal' ? { tx: sgn() * (GW - 0.4), ty: GH - 0.35 } : {}) }); return r; } },
    curler: { at: () => ({ x: sgn() * rr(7, 12), u: rr(16, 20) }), outs: ['tip', 'post', 'wide', 'save'], *run(A, p, out) {
      const s = Math.sign(p.x) || 1, [x, z] = fieldPt(A, p.x - s * 3, uOf(A, p) - 1); yield* carry(p, x, z, 0.6, p.max * 0.9); const gz = goalZ(1 - A);
      yield* strike(p, 'curl', -s * 6, gz, () => {}); return yield* shot(A, p, { out, v: 21, curl: 2.6 * s * dir(A), how: 'curler', ...(out === 'goal' ? { tx: -s * (GW - 0.45), ty: rr(1.6, GH - 0.35) } : {}) }); } },
    volley: { at: wing, outs: ['save', 'over', 'bar', 'air'], *run(A, p, out) {
      const f = striker(A, p, 0, 13), T = 1.35; yield* crossTo(A, p, f, 'volley', rr(13, 16), T, 3.2); if (out === 'air') { return 'air'; } return yield* shot(A, f, { out, v: 28, h: 0.3, hot: 0.7, how: 'volley' }); } },
    bicycle: { at: wing, outs: ['save', 'bar', 'over'], *run(A, p, out) {
      const f = striker(A, p, 0, 10); yield* crossTo(A, p, f, 'bicycle', rr(11, 13.5), 1.5, 3.4, true); return yield* shot(A, f, { out, v: 24, h: 0.35, hot: 0.8, how: 'bicycle' }); } },
    header: { at: wing, outs: ['save', 'post', 'over', 'wide'], *run(A, p, out) {
      const f = striker(A, p, 0, 8); yield* crossTo(A, p, f, 'header', rr(8, 10.5), 1.4, 3.6); return yield* shot(A, f, { out, v: 17, h: 0.25, how: 'header' }); } },
    diving: { at: wing, outs: ['save', 'wide', 'post'], *run(A, p, out) {
      const f = striker(A, p, 0, 8); yield* crossTo(A, p, f, 'diving', rr(6, 8), 1.0, 1.3); return yield* shot(A, f, { out, v: 18, h: 0.2, how: 'diving' }); } },
    backheel: { at: wing, outs: ['save', 'wide'], *run(A, p, out) {
      const f = striker(A, p, 0, 6); yield* crossTo(A, p, f, 'backheel', rr(4.5, 6), 0.95, 0.5, true); return yield* shot(A, f, { out, v: 13, h: 0.1, how: 'backheel', ...(out === 'goal' ? { tx: sgn() * rr(1.8, 3.4), ty: 0.3 } : {}) }); } },
    solo: { at: () => ({ x: rr(-12, 12), u: rr(30, 35) }), outs: ['shame', 'save', 'post'], *run(A, p, out) {
      // three of them slide at him, one after another, and he goes round each; then the keeper
      let sd = sgn(); const k = keeperOf(A), f = dir(A); feel(p, 'happy', 6); S.alone = true;
      for (let j = 0; j < 3; j++) {
        const q = nearest(teams[1 - A], p.x, p.z + f * 6, (w) => !w.c); if (!q) break; const u = uOf(A, p), [mx, mz] = [p.x * 0.75, p.z + f * 5.6]; go(p, p.x * 0.85, p.z + f * 4, p.max * 0.95); goBy(q, mx, mz, 0.62); faceTo(q, p.x, p.z);
        yield* until(() => Math.hypot(q.x - p.x, q.z - p.z) < 3.6, 0.9); q.yaw = yawTo(q, p.x + p.vx * 0.3, p.z + p.vz * 0.3); free(q); play(q, 'tackle', null, pick(['lieback', null, null])); if (q.clip) { const w = q; w.after = 'upback'; }
        sd = -sd; const [cx, cz] = [clamp(p.x + sd * 4.2, -WW + 4, WW - 4), p.z + f * 5.5]; yield* carry(p, cx, cz, 0.8, p.max * 1.12); if (u < 14) break;
      }
      const s = Math.sign(k.x - p.x) || 1; k.c = true; k.idle = null; const [kx, kz] = fieldPt(A, p.x * 0.5, 8); goBy(k, kx, kz, 0.9); yield* carry(p, ...fieldPt(A, p.x * 0.6, 11.5), 1.3, p.max);
      if (out === 'save') { const g = p.x * 0.55; k.yaw = yawTo(k, p.x, p.z); play(k, 'tackle'); emit('save', { team: A }); yield* wait(0.18); ball.mode = 'hand'; ball.owner = k.i; play(p, 'trip'); free(p); yield* wait(0.8); void g; return 'save'; }
      k.yaw = yawTo(k, p.x, p.z); play(k, p.x > k.x === f < 0 ? 'diveL' : 'diveR'); yield* carry(p, ...fieldPt(A, clamp(p.x - s * 3.4, -6, 6), 5.4), 0.95, p.max * 1.1);
      if (out === 'shame') { let d = false; p.c = true; faceTo(p, 0, goalZ(1 - A)); play(p, 'airshot', () => { d = true; }); yield* until(() => d, 0.5); ball.mode = 'free'; loose(rr(-1, 1), 0, f * 1.4); emit('nearmiss', { team: A, how: 'shame' }); yield* wait(1.6); return 'air'; }
      yield* strike(p, 'pass', 0, goalZ(1 - A), () => {}); return yield* shot(A, p, { out, v: 12, h: 0, keep: false, how: 'solo', ...(out === 'goal' ? { tx: rr(-1.5, 1.5), ty: BALL_R + 0.02 } : {}) }); } },
    chip: { at: () => ({ x: rr(-7, 7), u: rr(17, 21) }), outs: ['bar', 'over', 'save'], *run(A, p, out) {
      const k = keeperOf(A); go(k, ...fieldPt(A, p.x * 0.4, 7.5), 6); k.idle = null; yield* carry(p, ...fieldPt(A, p.x * 0.9, uOf(A, p) - 3), 0.8); yield* strike(p, 'chip', 0, goalZ(1 - A), () => {});
      if (out === 'save') { const x = ball.x, z = ball.z; void x; void z; goBy(k, p.x * 0.35, k.z, 0.4); let at = false; fly(p.x * 0.35, 2.3 * k.size, k.z, 0.62, { h: 0.5, end: () => { at = true; } }); yield* wait(0.4); play(k, 'catchhigh'); yield* until(() => at, 0.5); ball.mode = 'hand'; ball.owner = k.i; emit('save', { team: A }); return 'save'; }
      go(k, k.x, goalZ(1 - A) - dir(A) * 1.2, 6.5); faceTo(k, 0, 0); k.crisp = 1; const T = 1.45; let r = null; const g = shot(A, p, { out, T, h: 3.6, keep: false, how: 'chip', ...(out === 'goal' ? { tx: rr(-2, 2), ty: rr(0.6, 1.5) } : out === 'bar' ? { tx: rr(-2, 2), ty: GH } : {}) }); let fell = false; const t0 = S.t;
      for (;;) { const n = g.next(); if (n.done) { r = n.value; break; } if (!fell && S.t - t0 > 1.05) { fell = true; play(k, 'airshot'); } yield; } return r; } },
    halfway: { at: () => { const [x, z] = gap(15); return { x, u: LL + z }; }, outs: ['bar', 'over', 'wide', 'tip'], far: true, *run(A, p, out) {
      // from right behind the table. The keeper is up the pitch, having a chat
      const k = keeperOf(A); go(k, ...fieldPt(A, rr(-3, 3), 11), 3.5); k.idle = null; yield* wait(0.5); yield* strike(p, 'shot', p.x * 0.2, goalZ(1 - A), () => {}); go(k, k.x * 0.5, goalZ(1 - A) - dir(A) * 0.9, 6.8); k.fOn = true; k.fx = 0; k.fz = 0; k.crisp = 1;
      return yield* shot(A, p, { out, T: 1.9, h: 6.5, hot: 1, how: 'halfway', keep: true, ...(out === 'goal' ? { tx: rr(-2.8, 2.8), ty: rr(1.2, 2.2) } : {}) }); } },
    blunder: { at: () => ({ x: rr(-9, 9), u: rr(19, 25) }), outs: ['save'], *run(A, p, out) {
      // a shot his grandmother would have stopped
      const k = keeperOf(A); yield* carry(p, ...fieldPt(A, p.x * 0.9, uOf(A, p) - 2), 0.5); yield* strike(p, 'pass', k.x, goalZ(1 - A), () => {}); S.struck = S.t; const [kx, kz] = [k.x, goalZ(1 - A) - dir(A) * 1.6]; let at = false; const T = 1.5; goBy(k, kx, kz, 0.9); faceTo(k, 0, 0); k.crisp = 1; k.idle = null;
      fly(kx, BALL_R, kz - dir(A) * 0.35, T, { roll: true, end: () => { at = true; } }); yield* wait(T - 0.12); play(k, 'scoop'); yield* until(() => at, 0.4);
      if (out !== 'goal') { ball.mode = 'hand'; ball.owner = k.i; emit('save', { team: A }); return 'save'; }
      fly(kx + rr(-0.15, 0.15), BALL_R, goalZ(1 - A) + dir(A) * 0.15, 0.55, { roll: true }); yield* wait(0.3); if (k.clip) play(k, 'headhands'); k.yaw = wrap(k.yaw + PI); faceTo(k, 0, goalZ(1 - A) * 2); yield* wait(0.27); goal(A, 'blunder', p); ball.inNet = true; loose(0, 0, dir(A) * 1.4); return 'goal'; } },
    owngoal: { at: wing, outs: ['save'], *run(A, p, out) {
      // a cross nobody wanted, and a centre back who did
      const f = nearest(teams[1 - A], ...fieldPt(A, 0, 8)); if (!f) return 'air'; const [cx, cz] = clear(...fieldPt(A, rr(-2.5, 2.5), 8.5), 0.8), yaw = Math.atan2(-cx * 0.3, goalZ(1 - A) - cz), st = standFor('volley', cx, cz, yaw, f.hgt); goBy(f, st[0], st[1], 1.2); let hit = false;
      yield* strike(p, 'curl', cx, cz, () => { fly(cx, st[2], cz, 1.3, { h: 2.6, end: () => { hit = true; } }); goBy(f, st[0], st[1], 0.9); }); free(p); yield* wait(0.55); f.crisp = 1; f.fOn = true; f.fx = f.x + Math.sin(yaw) * 5; f.fz = f.z + Math.cos(yaw) * 5; yield* wait(1.3 - 0.55 - 0.32 - DT); f.yaw = yaw; play(f, 'volley', () => {}, out === 'goal' ? 'headhands' : null); yield* until(() => hit, 0.6);
      if (out === 'goal') return yield* shot(A, f, { out, v: 25, h: 0.2, hot: 0.5, how: 'owngoal', ty: 2.1, tx: sgn() * 2.6 }); return yield* shot(A, f, { out: 'save', v: 20, how: 'owngoal' }); } },
    scramble: { at: () => ({ x: rr(-6, 6), u: rr(13, 17) }), outs: ['clear'], *run(A, p, out) {
      // the post, a swing and a miss, a second swing, and then somebody's knee
      yield* strike(p, 'shot', 0, goalZ(1 - A), () => {}); yield* shot(A, p, { out: 'post', v: 25, how: 'scramble' }); const [x, z] = clear(...fieldPt(A, rr(-3, 3), 6.5), 0.9); fly(x, BALL_R, z, 0.75, { h: 1.6 }); const a = nearest(teams[A], x, z, (q) => q !== p), b = nearest(teams[A], x, z, (q) => q !== a), d = nearest(teams[1 - A], x, z), f = dir(A); if (!a || !b) return 'clear';
      goBy(a, x + 0.4, z - f * 0.75, 0.85); faceTo(a, x, z + f * 4); if (d) goBy(d, x - 1.6, z + f * 1.1, 0.95); go(b, x - 1.4, z - f * 3.2, b.max); yield* wait(0.8); dead(ball.x, ball.z); a.crisp = 1; yield* wait(0.12); a.yaw = f > 0 ? 0 : PI; play(a, 'airshot'); free(a); yield* wait(0.5); if (d) { d.yaw = yawTo(d, ball.x, ball.z); free(d); play(d, 'airshot'); } yield* wait(0.35);
      const w = out === 'goal' ? b : nearest(teams[1 - A], ball.x, ball.z) || b; goBy(w, ball.x + 0.3, ball.z - f * 0.8 * (w === b ? 1 : -1), 0.5); yield* until(() => Math.hypot(w.x - ball.x, w.z - ball.z) < 1.2, 1.4); own(w);
      if (out === 'goal') { yield* strike(w, 'pass', 0, goalZ(1 - A), () => {}); return yield* shot(A, w, { out, v: 11, h: 0.1, keep: false, how: 'scramble', tx: rr(-2.5, 2.5), ty: 0.4 }); }
      yield* strike(w, 'shot', rr(-20, 20), -goalZ(1 - A), () => { fly(rr(-16, 16), 0.4, goalZ(1 - A) - f * rr(26, 32), 1.7, { h: 6 }); }); free(w); yield* wait(1.7); return 'clear'; } },
  };
  const FINISH = Object.keys(CH);

  // ---------------------------------------------------------------- fouls, the wall, the theatre
  function* foul(A, p, { bad = true, yellow = R() < 0.6 } = {}) {
    // p has the ball; somebody arrives late
    const f = dir(A), q = nearest(teams[1 - A], p.x, p.z - f * 3, (w) => !w.c); go(p, p.x, p.z + f * 9, p.max * 0.75); if (!q) return p; goBy(q, p.x - 1.7, p.z + f * 1.5, 1.0); q.fOn = false; yield* until(() => Math.hypot(q.x - p.x, q.z - p.z) < 2.4, 1.6);
    q.yaw = yawTo(q, p.x + p.vx * 0.22, p.z + p.vz * 0.22); free(q); play(q, 'tackle'); q.ghost = true; yield* wait(0.22); loose(p.vx * 0.6 + rr(-2, 2), 1.4, p.vz * 0.6); free(p); play(p, 'trip', null, 'agony'); p.ghost = true; S.phase = 'dead'; feel(q, 'angry', 5);
    yield* wait(0.5); q.ghost = p.ghost = false; ref.c = true; play(ref, 'blow'); emit('whistle', { why: 'foul' }); const roll = bad ? rr(2.6, 4.4) : 1.2;
    // the referee comes running, the guilty one hasn't touched him, two of his friends say so too
    const [rx, rz] = clear(p.x + 2.6 * (p.x > 0 ? -1 : 1), p.z - 1.6 * f, 0.6); stop(ref); go(ref, rx, rz, 7); faceTo(ref, q.x, q.z); const t0 = S.t; yield* until(() => !isDown(q) && Math.hypot(ref.x - rx, ref.z - rz) < 1.4, 3.4);
    const w = mates(q).sort((a, b) => Math.hypot(a.x - rx, a.z - rz) - Math.hypot(b.x - rx, b.z - rz)).slice(0, 2); [q, ...w].forEach((m, j) => { const a = 0.7 + j * 1.15 + (f > 0 ? 0 : PI); go(m, rx + Math.sin(a) * 1.9, rz + Math.cos(a) * 1.9, 5.5); faceTo(m, rx, rz); });
    yield* wait(0.9); for (const m of [q, ...w]) if (!isDown(m)) play(m, pick(['shrug', 'plead', 'scream'])); if (yellow) { ref.cardK = 1; ref.crisp = 1; faceTo(ref, q.x, q.z); yield* wait(0.25); play(ref, 'card'); yield* wait(1.9); } else { play(ref, 'point'); yield* wait(1.0); }
    yield* until(() => S.t - t0 > roll, 4); if (p.clip && p.clip.loop) { play(p, 'hurt'); yield* wait(R() < 0.5 ? 0.9 : 0.3); play(p, 'upback'); }                  // a miracle: nothing hurts
    for (const m of [q, ...w]) { if (!isDown(m)) stop(m); free(m); } free(ref); return p;
  }
  function* freekick(A, x, u, out) {
    const [bx, bz] = clear(...fieldPt(A, x, u), 0.8), f = dir(A), gz = goalZ(1 - A); S.phase = 'dead'; const k = teams[A].filter((q) => q.role >= 5 && q.stare <= 0 && !isDown(q)), p = k[ri(k.length)] || teams[A][9];
    const L = Math.hypot(bx, gz - bz), ux = -bx / L, uz = (gz - bz) / L, wx = bx + ux * 7.4, wz = bz + uz * 7.4, W = teams[1 - A].filter((q) => q.role > 0 && q.stare <= 0 && !isDown(q)).sort((a, b) => Math.hypot(a.x - wx, a.z - wz) - Math.hypot(b.x - wx, b.z - wz)).slice(0, 5);
    W.forEach((q, j) => { const o = (j - 2) * 1.08; go(q, wx - uz * o, wz + ux * o, 6); faceTo(q, bx, bz); }); free(ref); go(ref, bx + uz * 4.5, bz - ux * 4.5 + f, 5); faceTo(ref, wx, wz); go(p, bx - ux * 4.4 + uz * 1.2, bz - uz * 4.4 - ux * 1.2, 6); faceTo(p, wx, wz);
    yield* fetch(bx, bz); yield* until(() => W.every((q) => Math.hypot(q.x - q.tx, q.z - q.tz) < 0.5) && Math.hypot(p.x - p.tx, p.z - p.tz) < 0.6, 7); for (const q of W) play(q, 'wall'); play(p, 'hips'); yield* wait(1.3); stop(p); play(ref, 'blow'); emit('whistle', { why: 'freekick' }); chance(A, 'freekick'); yield* wait(0.8); S.phase = 'play';
    const st = standFor('curl', bx, bz, Math.atan2(ux, uz), p.hgt); goBy(p, st[0], st[1], 0.95); p.crisp = 0; p.fOn = false; yield* wait(0.72); p.crisp = 1; faceTo(p, bx + ux * 9, bz + uz * 9); yield* wait(0.02); let hit = false; play(p, 'curl', () => { hit = true; }); yield* wait(0.05); for (const q of W) play(q, 'walljump'); yield* until(() => hit, 0.5);
    if (out === 'wall') { let at = false; fly(wx, 0.8, wz, 0.42, { h: 0.1, end: () => { at = true; } }); yield* until(() => at, 0.6); const v = W[2] || W[0]; if (v) { stop(v); free(v); play(v, 'hurt'); setTimeoutS(v, 3); } loose(-ux * 5 + rr(-3, 3), 3, -uz * 5); emit('nearmiss', { team: A, how: 'wall' }); yield* wait(0.8); for (const q of W) if (q !== v) { free(q); stop(q); } free(p); return 'wall'; }
    const r = yield* shot(A, p, { out, T: clamp(L / 21, 0.9, 1.4), h: 2.5, curl: rr(1.2, 2.4) * sgn(), how: 'freekick', ...(out === 'goal' ? { tx: sgn() * (GW - 0.45), ty: GH - 0.45 } : {}) }); for (const q of W) { if (!q.clip || q.clip.name !== 'walljump') stop(q); free(q); } return r;
  }
  function* penalty(A, out) {
    const f = dir(A), [bx, bz] = fieldPt(A, 0, 10), k = keeperOf(A); S.phase = 'dead'; const p = teams[A][9 + ri(2)]; if (isDown(p)) stop(p); go(p, bx + 0.6, bz - f * 4.6, 6); faceTo(p, bx, bz + f * 9); go(ref, bx - 6, bz - f * 2, 6); faceTo(ref, bx, bz); go(k, 0, goalZ(1 - A) - f * 0.5, 5); faceTo(k, 0, 0); k.crisp = 1;
    for (const q of [...teams[0], ...teams[1]]) if (q !== p && q !== k && q.role > 0) { const h = clear(clamp(q.x, -16, 16), bz - f * (7.5 + (q.i % 4) * 1.3), 0.5); go(q, h[0], h[1], 5); faceTo(q, 0, goalZ(1 - A)); }
    yield* fetch(bx, bz); yield* until(() => Math.hypot(p.x - p.tx, p.z - p.tz) < 0.6, 7); play(k, 'dance'); yield* wait(1.6); stop(k); k.idle = 'ready'; play(ref, 'blow'); emit('whistle', { why: 'penalty' }); chance(A, 'penalty'); yield* wait(0.9); S.phase = 'play';
    const pan = out === 'goal' && R() < 0.5, cl = pan ? 'chip' : 'shot', st = standFor(cl, bx, bz, f > 0 ? 0 : PI, p.hgt); goBy(p, st[0], st[1], 1.0); yield* wait(1.0 - CLIPS[cl].hit * 0.6); p.crisp = 1; p.yaw = f > 0 ? 0 : PI; let hit = false; play(p, cl, () => { hit = true; }); yield* until(() => hit, 0.6);
    if (pan) { const t = dive(k, sgn() * 3, 0.8, 0.5, 'wide'); t.go(); return yield* shot(A, p, { out, T: 1.05, h: 1.9, keep: false, how: 'panenka', tx: 0, ty: 1.3 }); }
    return yield* shot(A, p, { out, v: 24, how: 'penalty', ...(out === 'over' ? { tx: rr(-3, 3), ty: GH + 7, h: 1 } : {}) });
  }
  const later = []; const setTimeoutS = (p, t) => later.push([S.t + t, p]);          // whoever lies there gets up by himself after a while

  // ---------------------------------------------------------------- putting the ball back in play
  function* goalkick(D) {
    const k = teams[D][0], gz = goalZ(D), f = dir(D); S.phase = 'dead'; yield* until(() => ball.mode !== 'free' || Math.hypot(ball.vx, ball.vz) < 2 || Math.abs(ball.x) > WW + 4 || Math.abs(ball.z) > LL + 4, 2.2);
    if (isDown(k)) getUp(k); yield* wait(0.9); free(k); const x = rr(2, 5) * sgn(), z = gz + f * 5; go(k, x, z - f * 1.2, 4.5); yield* fetch(x, z); yield* until(() => Math.hypot(k.x - x, k.z - z) < 2.0, 4.5); S.phase = 'play'; yield* punt(k, 'shot');
  }
  function* punt(k, clip = 'punt') {
    const f = dir(k.team), up = teams[k.team].filter((q) => q.role >= 5 && q.stare <= 0 && !isDown(q)), q = pick(up.length ? up : teams[k.team].slice(5)); let [tx, tz] = clear(clamp(q.x + rr(-6, 6), -WW + 3, WW - 3), clamp(k.z + f * rr(27, 40), -LL + 8, LL - 8), 0.7); keepOut(tx, tz, SOFT); tx = KO[0]; tz = KO[1];
    k.c = true; k.crisp = 1; k.idle = null; faceTo(k, tx, tz); yield* wait(0.45); let hit = false, at = false; const c = play(k, clip, () => { hit = true; }); if (clip === 'shot') { ball.owner = k.i; ball.mode = 'lead'; } yield* until(() => hit, c.hit + 0.3);
    const T = 2.1; S.att = k.team; ball.by = k.i; fly(tx, 1.0, tz, T, { h: 7.5, end: () => { at = true; } }); goBy(q, tx, tz, T); const o = nearest(teams[1 - k.team], tx, tz); if (o) goBy(o, tx + 1.1, tz - f * 0.9, T); yield* until(() => at, T + 0.4); free(k); free(q); if (o) free(o);
    const w = o && R() < 0.35 ? o : q; own(w); w.c = true; play(w, 'chestdown'); yield* wait(0.3); return w;
  }
  function* corner(A, out, how) {
    const sd = Math.sign(ball.x) || sgn(), gz = goalZ(1 - A), f = dir(A); S.phase = 'dead'; yield* wait(1.0); const p = nearest(teams[A], sd * WW, gz, (q) => q.role >= 5) || teams[A][5]; go(p, sd * (WW + 1.0), gz + f * 0.6, 6.6);
    const box = teams[A].filter((q) => q !== p && q.role >= 5).slice(0, 5); box.forEach((q, j) => { const h = clear(rr(-5, 5), gz - f * (8 + j * 1.6), 0.6); go(q, h[0], h[1], 5.5); faceTo(q, p.x, p.z); }); teams[1 - A].forEach((q, j) => { if (q.role > 0 && q.role < 8) { const m = box[j % box.length] || p, h = [m.tx + rr(-1.4, 1.4), m.tz + f * 1.4]; go(q, h[0], h[1], 5.5); faceTo(q, p.x, p.z); } });
    yield* fetch(sd * (WW - 0.4), gz - f * 0.4); yield* until(() => Math.hypot(p.x - p.tx, p.z - p.tz) < 0.7, 6.5); faceTo(p, 0, gz); p.crisp = 1; play(p, 'point'); yield* wait(1.0); stop(p); for (const q of all) if (q !== p && q.c && q.team < 2) q.c = false; own(p); S.phase = 'play'; const h = CH[how]; return yield* h.run(A, p, out);
  }

  // ---------------------------------------------------------------- the rest of the circus
  const GAGS = {
    // a pass into the referee's back. He gets up and books the ball
    *refhit() {
      const p = ball.owner >= 0 ? all[ball.owner] : null; if (!p || p.team > 1 || isDown(ref) || ref.c) return; const [x, z] = gap(rr(17, 23)); go(ref, x, z, 5.5); faceTo(ref, x, z - 9); yield* carry(p, x + 9 * sgn(), z + rr(-3, 6), 2.2); yield* until(() => Math.hypot(ref.x - x, ref.z - z) < 1, 2.5);
      ref.crisp = 1; faceTo(ref, ref.x * 2 - p.x, ref.z * 2 - p.z); yield* wait(0.4); let at = false; yield* strike(p, 'shot', ref.x, ref.z, () => { fly(ref.x - (ref.x - p.x) * 0.03, 1.35 * ref.size, ref.z - (ref.z - p.z) * 0.03, clamp(Math.hypot(ref.x - p.x, ref.z - p.z) / 22, 0.3, 0.7), { h: 0.3, end: () => { at = true; } }); });
      yield* until(() => at, 1); const ux = Math.sin(ref.yaw), uz = Math.cos(ref.yaw); play(ref, 'hitback'); loose(-ux * 2.5, 4, -uz * 2.5); S.log.push({ t: S.t, gag: 'refhit' }); emit('gag', { how: 'refhit' }); play(p, 'headhands'); S.phase = 'dead'; yield* wait(1.9); ball.mode = 'dead'; ball.y = BALL_R; free(p); stop(p); yield* until(() => !isDown(ref) && !ref.clip, 2);
      const a = Math.atan2(ref.x - ball.x, ref.z - ball.z); go(ref, ball.x + Math.sin(a) * 1.7, ball.z + Math.cos(a) * 1.7, 4); faceTo(ref, ball.x, ball.z); yield* until(() => Math.hypot(ref.x - ref.tx, ref.z - ref.tz) < 0.4, 2.5); ref.cardK = 2; play(ref, 'card'); emit('whistle', { why: 'ball' }); yield* wait(2.7); free(ref); S.phase = 'play';
    },
    // he falls over nothing, rolls four times, sees that nobody looks, gets up
    *flop() {
      const p = ball.owner >= 0 ? all[ball.owner] : null; if (!p || p.role === 0 || p.team > 1) return; const [x, z] = gap(rr(15, 24)); yield* carry(p, x, z, 2.5); free(p); loose(p.vx, 0.5, p.vz); play(p, 'trip', null, 'agony'); S.log.push({ t: S.t, gag: 'flop' }); emit('gag', { how: 'flop' }); yield* wait(0.9);
      const q = nearest(teams[1 - p.team], ball.x, ball.z); goBy(q, ball.x + ball.vx * 0.4, ball.z + ball.vz * 0.4, 0.9); yield* wait(0.9); own(q); q.c = true; if (!ref.clip) { ref.c = true; faceTo(ref, p.x, p.z); play(ref, 'playon', null, () => free(ref)); } setTimeoutS(p, 2.4);
    },
    // two of them, nose to nose, about nothing; the referee looks at his watch
    *quarrel() {
      const [x, z] = gap(rr(16, 21)), a = nearest(teams[0], x, z), b = nearest(teams[1], x, z); if (!a || !b || a.i === ball.owner || b.i === ball.owner) return; go(a, x - 0.62, z, 6); go(b, x + 0.62, z, 6); a.fOn = b.fOn = true; a.fx = x + 5; a.fz = z; b.fx = x - 5; b.fz = z; S.log.push({ t: S.t, gag: 'quarrel' });
      yield* until(() => Math.hypot(a.x - a.tx, a.z - a.tz) < 0.7 && Math.hypot(b.x - b.tx, b.z - b.tz) < 0.7, 3.5); play(a, 'scream'); play(b, 'scream'); if (!ref.c) { const h = clear(x, z - 2.6); go(ref, h[0], h[1], 6); faceTo(ref, x, z); } S.phase = 'dead'; yield* wait(2.6); if (!ref.clip) play(ref, 'time'); yield* wait(1.2); play(R() < 0.5 ? a : b, 'trip', null, 'agony'); yield* wait(2.4); for (const q of [a, b]) { if (isDown(q)) getUp(q); else stop(q); free(q); } free(ref); S.phase = 'play';
    },
    // the man in the bathrobe
    *robe() {
      const sd = R() < 0.5 ? -1 : 1, z0 = -rr(16, 24); robe.on = true; robe.x = sd * (WW + 6); robe.z = z0; robe.yaw = -sd * PI / 2; robe.vx = robe.vz = 0; free(robe); stop(robe); over(robe, 'plane'); robe.crisp = 0; S.log.push({ t: S.t, gag: 'robe' }); emit('gag', { how: 'robe' });
      stew.forEach((q, j) => { q.on = true; q.x = sd * (WW + 6.6 - j * 0.1); q.z = z0 + (j ? 3 : -3); free(q); stop(q); q.fOn = false; }); const pts = [[sd * 14, z0 - 3], gap(16), [-sd * 9, z0 - 6], gap(22), [-sd * 15, z0 + 4]]; let n = 0; S.phase = 'dead'; if (ball.owner >= 0) { const o = all[ball.owner]; free(o); dead(ball.x, ball.z); }
      for (const [x, z] of pts) { n++; go(robe, x, z, 7.4); robe.fOn = false; const e = S.t + 5; while (S.t < e && Math.hypot(robe.x - x, robe.z - z) > 1.6) { stew.forEach((q, j) => { if (!isDown(q)) go(q, robe.x - robe.vx * (0.32 + j * 0.2), robe.z - robe.vz * (0.32 + j * 0.2), 6.9); }); yield; } if (n === 3) { play(stew[1], 'trip'); } }
      const q = stew[0]; go(q, robe.x, robe.z, 9); yield* until(() => Math.hypot(q.x - robe.x, q.z - robe.z) < 1.7, 1.6); over(robe, null); q.yaw = yawTo(q, robe.x, robe.z); q.ghost = robe.ghost = true; play(q, 'pileon'); q.ghost = true; play(robe, 'trip', null, 'lieback'); robe.ghost = true; yield* wait(1.7);
      // out he goes, waving to his people
      stop(q); play(q, 'upfront'); play(robe, 'upback'); yield* wait(1.0); q.ghost = robe.ghost = false; stop(robe); const out = robe.x > 0 ? 1 : -1; over(robe, 'wave'); go(robe, out * (WW + 6.8), robe.z, 3.2); stew.forEach((s, j) => { if (!isDown(s)) stop(s); go(s, out * (WW + 6.6), robe.z + (j ? 1.2 : -1.2), 3.2); }); S.phase = 'play'; robeOut = S.t + 18;
    },
  };
  let robeOut = 0;

  // ---------------------------------------------------------------- a goal, and what they make of it
  const CELE = {
    // on his knees to the crowd
    *slide(sc, m, x, z) { go(sc, x, z, 8); sc.fOn = false; feel(sc, 'happy', 9); yield* until(() => Math.hypot(sc.x - x, sc.z - z) < 6.5, 3.6); free(sc); play(sc, 'kneeslide', null, 'fists'); m.forEach((q, j) => { q.go = 0; go(q, x + Math.sin(j * 1.3) * 2.2, z + Math.cos(j * 1.3) * 2.2, 7); }); yield* wait(1.2); m.forEach((q, j) => { const a = j * 1.26; go(q, sc.x + Math.sin(a) * 1.7, sc.z + Math.cos(a) * 1.7, 6.5); faceTo(q, sc.x, sc.z); }); yield* wait(1.4); m.forEach((q) => play(q, pick(['jumpup', 'fists', 'applaud']))); yield* wait(3); },
    // the shirt over his head; he can't see a thing
    *shirt(sc, m, x, z) { go(sc, x, z, 7.5); sc.fOn = false; yield* until(() => Math.hypot(sc.x - x, sc.z - z) < 9, 2.6); over(sc, 'shirtrun'); m.forEach((q) => over(q, null)); const pts = [[x + 5, z + 2], [x - 4, z - 3], [x + 2, z - 5]]; for (const [px, pz] of pts) { const c = clear(px, pz, 0.6); go(sc, c[0], c[1], 6.4); m.slice(0, 3).forEach((q, j) => go(q, c[0] + (j - 1) * 1.8, c[1] + 2.4, 6.2)); yield* until(() => Math.hypot(sc.x - c[0], sc.z - c[1]) < 1.3, 1.5); } play(sc, 'trip', null, 'lieback'); yield* wait(0.8); m.forEach((q) => { faceTo(q, sc.x, sc.z); if (!isDown(q)) play(q, pick(['headhands', 'knees', 'applaud'])); }); yield* wait(2.4); over(sc, null); },
    // everybody on top of him
    *pile(sc, m, x, z) { go(sc, x, z, 7.6); sc.fOn = false; yield* until(() => Math.hypot(sc.x - x, sc.z - z) < 4.5, 3.8); free(sc); sc.tangle = S.t + 6; play(sc, 'diving', null, 'liefront'); yield* wait(0.5); let n = 0; for (const q of m.slice(0, 5)) { goBy(q, sc.x + rr(-0.5, 0.5), sc.z - 1.6 + rr(-0.4, 0.4), clamp(Math.hypot(q.x - sc.x, q.z - sc.z) / 7.5, 0.3, 1.5)); } const e = S.t + 4.6, done = new Set(); while (S.t < e) { for (const q of m.slice(0, 5)) if (!done.has(q) && Math.hypot(q.x - sc.x, q.z - sc.z) < 2.2) { done.add(q); q.yaw = yawTo(q, sc.x, sc.z); q.tAt = -1; q.vx = q.vz = 0; q.tangle = S.t + 5; play(q, 'pileon'); n++; q.dv = { a: 0, b: 0.42, x0: q.x, z0: q.z, x1: sc.x + rr(-0.35, 0.35) - Math.sin(q.yaw) * 0.5, z1: sc.z + rr(-0.35, 0.35) - Math.cos(q.yaw) * 0.5, h: 0.5 }; q.liftT = 0.3 * n * q.size; } yield; } for (const q of [sc, ...m]) { q.liftT = 0; q.tangle = S.t + 1.1; } yield* wait(0.3); for (const q of m) if (isDown(q)) { play(q, 'upfront'); q.ghost = true; const a = rr(0, TAU); goBy(q, q.x + Math.sin(a) * 1.8, q.z + Math.cos(a) * 1.8, 0.8); } yield* wait(0.8); },
    // a dance at the corner flag
    *flag(sc, m, x, z, gz) { const c = [Math.sign(x || 1) * (WW - 2.4), Math.sign(gz) * (LL - 2)], o = clear(c[0], c[1], 1.2); void c; go(sc, o[0], o[1], 8); sc.fOn = false; m.slice(0, 3).forEach((q, j) => go(q, o[0] - Math.sign(x || 1) * (1.7 * (j + 1)), o[1] - Math.sign(gz) * 1.0, 7.6)); yield* until(() => Math.hypot(sc.x - o[0], sc.z - o[1]) < 1.2, 4.6); for (const q of [sc, ...m.slice(0, 3)]) { faceTo(q, 0, 0); q.crisp = 1; } yield* wait(0.4); for (const q of [sc, ...m.slice(0, 3)]) play(q, 'dance'); yield* wait(4.2); },
    // three planes in formation
    *plane(sc, m, x, z) { const w = [sc, ...m.slice(0, 2)]; w.forEach((q) => over(q, 'plane')); const pts = [[x, z], [x + 8, z + 3], [x + 2, z + 8], [x - 5, z + 3], [x, z]]; for (const [px, pz] of pts) { const c = clear(px, clamp(pz, -LL + 3, LL - 3), 0.5), cx = c[0], cz = c[1]; const e = S.t + 2.1; while (S.t < e && Math.hypot(sc.x - cx, sc.z - cz) > 1.8) { go(sc, cx, cz, 7.4); const sx = Math.sin(sc.yaw), sz = Math.cos(sc.yaw); w.slice(1).forEach((q, j) => { const s = j ? 1 : -1; go(q, sc.x - sx * 2 + sz * s * 1.8, sc.z - sz * 2 - sx * s * 1.8, 8.2); }); yield; } } w.forEach((q) => over(q, null)); },
    *robot(sc, m, x, z) { go(sc, x, z, 7.6); sc.fOn = false; yield* until(() => Math.hypot(sc.x - x, sc.z - z) < 1.2, 4); faceTo(sc, 0, 0); sc.crisp = 1; m.slice(0, 4).forEach((q, j) => { const a = -0.9 + j * 0.6; go(q, x + Math.sin(a) * 3.2, z - Math.cos(a) * 3.2 * Math.sign(-z || 1) * -1, 6); faceTo(q, x, z); }); yield* wait(0.4); play(sc, 'robot'); yield* wait(1.6); m.slice(0, 4).forEach((q) => play(q, 'applaud')); yield* wait(3); },
    // two back flips and a third that isn't
    *flip(sc, m, x, z) { go(sc, x, z, 7.6); sc.fOn = false; yield* until(() => Math.hypot(sc.x - x, sc.z - z) < 1.3, 4); faceTo(sc, 0, 0); sc.crisp = 1; yield* wait(0.35); play(sc, 'flip'); yield* wait(1.1); play(sc, 'flip'); yield* wait(1.15); play(sc, 'airshot'); m.slice(0, 4).forEach((q, j) => { const a = j * 1.4; go(q, x + Math.sin(a) * 2.4, z + Math.cos(a) * 2.4, 6.5); faceTo(q, x, z); }); yield* wait(1.4); m.slice(0, 4).forEach((q) => play(q, pick(['headhands', 'applaud', 'jumpup']))); yield* wait(2); },
    // too easy: he lies down and sleeps; they tuck him in
    *sleep(sc, m, x, z) { go(sc, x, z, 5.5); sc.fOn = false; yield* until(() => Math.hypot(sc.x - x, sc.z - z) < 1.2, 4.6); sc.yaw = EYE.mid + PI; stop(sc); free(sc); play(sc, 'sleep'); m.slice(0, 3).forEach((q, j) => { const a = -1 + j; go(q, x + Math.sin(a) * 2.2, z - Math.cos(a) * 2.2, 5); faceTo(q, x, z); }); yield* wait(2.2); m.slice(0, 3).forEach((q, j) => play(q, j === 1 ? 'knees' : 'folded')); yield* wait(3.2); },
    // four of them sit down in the grass and deal: they have seen what the table in the middle is doing
    *cards(sc, m, x, z) { const w = [sc, ...m.slice(0, 3)]; w.forEach((q, j) => { const a = (j / w.length) * TAU + 0.5; go(q, x + Math.sin(a) * 1.35, z + Math.cos(a) * 1.35, 7); q.fOn = false; }); yield* until(() => w.every((q) => Math.hypot(q.x - q.tx, q.z - q.tz) < 0.6), 4.8); w.forEach((q) => { q.yaw = yawTo(q, x, z); q.crisp = 1; faceTo(q, x, z); q.ghost = true; play(q, 'sit'); }); yield* wait(4.6); },
    // a kolo
    *kolo(sc, m, x, z) { const w = [sc, ...m.slice(0, 5)], c = EYE.mid, sx = Math.cos(c), sz = -Math.sin(c); w.forEach((q, j) => { go(q, x + sx * (j - 2.5) * 1.35, z + sz * (j - 2.5) * 1.35, 7.4); q.fOn = false; }); yield* until(() => w.every((q) => Math.hypot(q.x - q.tx, q.z - q.tz) < 0.8), 5); w.forEach((q) => { q.crisp = 1; faceTo(q, q.x + Math.sin(c + PI) * 50, q.z + Math.cos(c + PI) * 50); play(q, 'kolo'); }); const t0 = S.t; while (S.t - t0 < 4.8) { const k = Math.sin((S.t - t0) * 1.3) * 2.2; w.forEach((q, j) => { goBy(q, x + sx * ((j - 2.5) * 1.35 + k), z + sz * ((j - 2.5) * 1.35 + k), 0.25); }); yield; } },
    // and one boat
    *row(sc, m, x, z) { const w = [sc, ...m.slice(0, 3)], c = EYE.mid, sx = Math.cos(c), sz = -Math.sin(c); w.forEach((q, j) => { go(q, x + sx * (j - 1.5) * 1.55, z + sz * (j - 1.5) * 1.55, 7.4); q.fOn = false; }); yield* until(() => w.every((q) => Math.hypot(q.x - q.tx, q.z - q.tz) < 0.7), 5); w.forEach((q) => { q.yaw = Math.atan2(sx, sz); q.ghost = true; free(q); play(q, 'row'); }); yield* wait(4.6); },
  };
  const SULK = ['beatendown', 'kickpost', 'turnback', 'scream', 'liefront', 'beatendown'];
  const nextCele = deck(Object.keys(CELE)), nextSulk = deck(SULK), nextGag = deck(['refhit', 'flop', 'quarrel', 'robe', 'flop', 'refhit']);
  function* celebrate(A) {
    const gz = goalZ(1 - A), k = keeperOf(A), own2 = S.scorer >= 0 && all[S.scorer].team !== A; let sc = own2 ? nearest(teams[A], ball.x, gz) : all[S.scorer]; if (!sc) sc = teams[A][9]; const cele = S.celeWant || nextCele(); S.celeWant = null; S.cele = cele; S.log[S.log.length - 1].cele = cele;
    for (const p of players) if (p !== k) { free(p); p.idle = null; if (p.team === A) feel(p, 'happy', 9); else if (p.team < 2) feel(p, 'sad', 8); }
    // where he will see it: a gap between the heads, twenty-odd metres off (when they scored behind him, by that corner)
    let x, z; if (gz < 0) { [x, z] = gap(rr(20, 26), sc.x * 0.7, sc.z + 12); } else { x = Math.sign(sc.x || 1) * 16; z = gz - Math.sign(gz) * 10; }
    const m = mates(sc).sort((a, b) => Math.hypot(a.x - sc.x, a.z - sc.z) - Math.hypot(b.x - sc.x, b.z - sc.z)).slice(0, 6); yield* wait(0.25); if (isDown(sc)) { getUp(sc); yield* wait(0.75); }
    // the beaten: a different way every time
    const sulk = nextSulk(); let sulked = false; teams[1 - A].forEach((q) => { if (q !== k && !isDown(q) && !(q.clip && q.clip.name === 'headhands')) { const u = R(); if (u < 0.65) play(q, u < 0.3 ? 'headhands' : u < 0.45 ? 'knees' : u < 0.55 ? 'shrug' : 'hips', null, null); } }); { const e = Math.atan2(x - EYE.cx, z - EYE.cz), ex = Math.sin(e), ez = Math.cos(e); m.forEach((q, j) => { go(q, x + ex * 3.6 + ez * (j - 2.5) * 1.7, z + ez * 3.6 - ex * (j - 2.5) * 1.7, 6.8); faceTo(q, x, z); if (j > 3) over(q, 'wave'); }); }
    const g = CELE[cele](sc, m, x, z, gz), t0 = S.t; for (;;) { const n = g.next(); if (n.done) break; if (!sulked && S.t - t0 > 1.1) { sulked = true; if (isDown(k) && sulk !== 'beatendown' && sulk !== 'liefront') { getUp(k); } if (sulk === 'kickpost') { goBy(k, Math.sign(k.x || 1) * (GW - 0.1), gz - Math.sign(gz) * 0.75, 1.5); faceTo(k, Math.sign(k.x || 1) * GW, gz); k.later = [S.t + 1.6, sulk]; } else if (sulk === 'turnback') { faceTo(k, k.x, gz * 2); k.crisp = 1; k.later = [S.t + 0.95, sulk]; } else k.later = [S.t + (isDown(k) ? 0.1 : 0.9), sulk]; } if (k.later && S.t >= k.later[0]) { play(k, k.later[1]); k.tAt = -1; k.later = null; } if (S.t - t0 > 12) break; yield; }
    k.later = null; for (const p of all) { if (p.on && p.team < 3) { over(p, null); p.liftT = 0; p.ghost = false; if (isDown(p)) getUp(p); else stop(p); free(p); p.idle = null; } }
  }
  function* kickoff(A) {
    S.phase = 'kickoff'; const [bx, bz] = gap(12.5); S.att = A; for (const p of players) { if (!isDown(p) && p.clip && p.clip.loop) stop(p); }
    const f = dir(A), p = teams[A][9], q = teams[A][6]; go(p, bx + 0.9, bz - f * 0.5, 5.6); faceTo(p, bx, bz); const e = S.t + 9; yield* fetch(bx, bz);
    while (S.t < e) { let n = 0; for (const w of [...teams[0], ...teams[1]]) if (w !== p && w.role > 0 && Math.hypot(w.x - w.tx, w.z - w.tz) > 5) n++; if (!n && Math.hypot(p.x - p.tx, p.z - p.tz) < 0.8) break; yield; }
    if (isDown(ref)) stop(ref); ref.c = false; play(ref, 'blow'); emit('whistle', { why: 'kickoff' }); emit('kickoff', { team: A }); yield* wait(0.5); S.phase = 'play'; own(p); yield* pass(p, q);
  }
  // after a chance: whose ball it is and how it comes back
  function* aftermath(A, r, p) {
    const D = 1 - A, k = keeperOf(A);
    if (r === 'goal') { yield* celebrate(A); yield* kickoff(D); return; }
    if (r === 'air') { const q = nearest(teams[D], ball.x, ball.z); if (p && !isDown(p)) play(p, 'headhands'); goBy(q, ball.x + ball.vx * 0.5, ball.z + ball.vz * 0.5, 1); yield* wait(1.0); own(q); q.c = true; for (const w of teams[A]) if (w !== q) free(w); yield* strike(q, 'shot', rr(-14, 14), 0, () => { fly(clamp(rr(-18, 18), -20, 20), 0.4, goalZ(D) + dir(D) * rr(24, 30), 1.7, { h: 5.5 }); }); free(q); yield* wait(1.7); return; }
    if (r === 'save') { for (const w of teams[A]) { free(w); } const sc = ball.by >= 0 ? all[ball.by] : p; if (sc && sc.team === A && !isDown(sc)) { play(sc, 'headhands'); sc.c = false; } if (ball.mode !== 'hand') { yield* wait(0.5); ball.mode = 'hand'; ball.owner = k.i; } yield* until(() => !isDown(k) || k.ct > 1.0, 1.6); if (isDown(k)) play(k, 'upback'); yield* wait(1.0); play(k, 'hold'); if (R() < 0.45) { feel(k, 'angry', 3); faceTo(k, rr(-6, 6), k.z + dir(D) * 6); yield* wait(0.8); } else yield* wait(0.6); stop(k); yield* punt(k); return; }
    const sc = ball.by >= 0 ? all[ball.by] : p; if (sc && sc.team === A && !isDown(sc) && !sc.clip) { free(sc); play(sc, pick(['headhands', 'headhands', 'knees', 'shrug'])); feel(sc, 'sad', 4); }
    if (r === 'tip') { for (const w of all) if (w.c) free(w); const how = pick(['header', 'volley', 'bicycle', 'diving']); const o = decide(how); const r2 = yield* corner(A, o, how); note(how, r2, A); yield* aftermath(A, r2, null); return; }
    if (r === 'over' || r === 'wide' || r === 'shame') { for (const w of all) if (w.c && w !== k) free(w); if (!isDown(k)) { play(k, pick(['scream', 'point', 'shrug'])); } yield* wait(0.9); if (!isDown(k)) stop(k); yield* goalkick(D); return; }
    // off the woodwork, off the wall: somebody gets there first
    for (const w of all) if (w.c) free(w); yield* wait(0.45); const h = keepOut(clamp(ball.x + ball.vx * 0.6, -WW + 2, WW - 2), clamp(ball.z + ball.vz * 0.6, -LL + 3, LL - 3), SOFT), hx = h[0], hz = h[1], q = nearest(teams[R() < 0.7 ? D : A], hx, hz); goBy(q, hx, hz, 0.9); fly(hx, BALL_R, hz, 0.9, { h: Math.max(0, ball.y * 0.4) }); yield* wait(0.92); own(q); q.c = true;
  }
  // it smells of a goal: the stands get up, the light gathers round the ball (stadium.js), and nobody who has no part in it runs through his line of sight
  function chance(A, how) { S.watch = S.t + 9; S.watchFar = goalZ(1 - A) < 0; emit('chance', { team: A, how, far: goalZ(1 - A) < 0 }); }
  const note = (how, r, A) => { S.watch = 0; return note1(how, r, A); };
  const note1 = (how, r, A) => { if (r !== 'goal') S.log.push({ t: S.t, how, out: r, far: goalZ(1 - A) < 0 }); };
  // goal or not: it is time for one, or it isn't. The same kind of goal never comes twice running
  let lastGoal = ''; const missDeck = {};
  function decide(how) {
    if (S.force || (S.sinceGoal > S.goalAfter && how !== lastGoal)) { lastGoal = how; return 'goal'; }
    const outs = CH[how] ? CH[how].outs : ['wall', 'tip', 'post', 'over', 'save']; if (!missDeck[how]) missDeck[how] = deck(outs); return missDeck[how]();
  }
  const nextHow = deck([...FINISH, 'freekick', 'banger', 'penalty']);
  function* oneChance(A, how) {
    if (how === 'freekick' || how === 'penalty') {
      const pen = how === 'penalty', at = pen ? { x: rr(-8, 8), u: 13 } : { x: sgn() * rr(3, 11), u: rr(19, 24) }; const p = yield* build(A, at.x, at.u, rr(5, 11), 20); const out = decide(how); const px = p.x, pu = uOf(A, p); yield* foul(A, p); const r = pen ? yield* penalty(A, out === 'wall' ? 'over' : out) : yield* freekick(A, px, clamp(pu - 1, 18, 25), out); note(how, r, A); yield* aftermath(A, r, null); return;
    }
    S.alone = false; const c = CH[how], at = c.at(); const p = yield* build(A, at.x, at.u, rr(5, 12), 21); const out = decide(how); chance(A, how); const r = yield* c.run(A, p, out); S.watch = 0; S.alone = false; note(how, r, A); yield* aftermath(A, r, p);
  }
  const farTeam = () => (dir(0) < 0 ? 0 : 1);
  function* half() {
    let n = 0; while (S.clock < HALF * ((S.half % 2) + 1)) {
      // most of it happens in front of him; now and then behind his back (he hears it and sees the stands)
      n++; const A = R() < (S.sinceGoal > S.goalAfter - 15 ? 0.95 : 0.88) ? farTeam() : 1 - farTeam(); let how = nextHow(); if (how === 'halfway' && A !== farTeam()) how = 'banger';
      yield* oneChance(A, how); if (n % 3 === 1 && S.phase === 'play') { if (ball.owner < 0 || ball.mode !== 'own') { yield* build(A, rr(-12, 12), 30, 1, 5); } yield* GAGS[nextGag()](); for (const p of all) if (p.c && p.i < 25) free(p); }
    }
  }
  function* matchFlow() {
    for (;;) {
      const first = ri(2);
      for (let h = 0; h < 2; h++) {
        S.clock = Math.max(S.clock % (2 * HALF), h * HALF); releaseAll(); yield* kickoff((first + h) % 2); yield* half();
        releaseAll(); S.phase = 'dead'; play(ref, 'blow'); if (ball.owner >= 0 || ball.mode !== 'dead') dead(ball.x, ball.z); emit('whistle', { why: h ? 'end' : 'half' });
        if (h) {
          const w = S.score[0] > S.score[1] ? 0 : S.score[1] > S.score[0] ? 1 : -1; emit('end', { team: w }); for (const p of players) if (p.team < 2) { if (isDown(p)) continue; if (w < 0) play(p, pick(['knees', 'hips', 'lieback', 'shrug'])); else if (p.team === w) { feel(p, 'happy', 8); play(p, pick(['jumpup', 'fists', 'dance', 'applaud'])); } else { feel(p, 'sad', 8); play(p, pick(['lieback', 'headhands', 'knees', 'beatendown'])); } }
          yield* wait(8); for (const p of players) { if (isDown(p)) getUp(p); else stop(p); } S.score[0] = S.score[1] = 0; S.clock = 0; S.half = 0; emit('new', {});
        } else { yield* wait(1.5); S.half = 1; yield* wait(1); }
      }
      S.half = 0;
    }
  }
  let flow = matchFlow();
  // a goal on demand (?goal=5&how=bicycle&cele=kolo): the attack starts where it has to
  function* forced(how, A) {
    releaseAll(); for (const p of all) if (p.i < 23) { if (p.clip) stop(p); p.ghost = false; } if (S.phase !== 'play') S.phase = 'play';
    how = how && (CH[how] || how === 'freekick' || how === 'penalty') ? how : nextHow(); const at = CH[how] ? CH[how].at() : { x: 6, u: 20 }, [x, z] = fieldPt(A, at.x, at.u), p = teams[A][5 + ri(6)];
    p.x = x; p.z = z - dir(A) * 1.5; p.yaw = dir(A) > 0 ? 0 : PI; for (const q of [teams[A][9], teams[A][10]]) if (q !== p) { q.z = dir(A) * (LL - 20); q.x = rr(-9, 9); } own(p); p.c = true; ball.x = p.x; ball.z = p.z + dir(A) * 0.6; ball.y = BALL_R; ball.inNet = false; yield* wait(0.3); S.force = 1; const out = decide(how); S.force = null;
    let r; if (how === 'freekick') { yield* foul(A, p); r = yield* freekick(A, at.x, at.u, out); } else if (how === 'penalty') r = yield* penalty(A, out); else { chance(A, how); r = yield* CH[how].run(A, p, out); } S.watch = 0; note(how, r, A); yield* aftermath(A, r, p); yield* rest();
  }
  function* gagNow(name) { releaseAll(); if (ball.owner < 0) own(nearest(teams[farTeam()], 6, -16)); S.phase = 'play'; yield* GAGS[name](); yield* rest(); }
  function* rest() { yield* half(); S.half = 0; S.clock = 0; S.score[0] = S.score[1] = 0; yield* matchFlow(); }
  let forceAt = -1, forceHow = null, gagWant = null;

  function tick(dt) {
    S.t += dt; S.sinceGoal += dt; if (S.phase !== 'kickoff' || S.clock > 0) S.clock += dt;
    if (forceAt >= 0 && S.t >= forceAt) { forceAt = -1; if (gagWant) { flow = gagNow(gagWant); gagWant = null; } else flow = forced(forceHow, farTeam()); }
    for (let i = later.length - 1; i >= 0; i--) if (S.t >= later[i][0]) { const p = later[i][1]; later.splice(i, 1); if (isDown(p)) getUp(p); }
    if (robeOut && S.t > robeOut) { robeOut = 0; for (const p of [robe, ...stew]) { p.on = false; over(p, null); stop(p); free(p); p.x = -WW - 6; p.z = -8; } } if (robe.on && robeOut && Math.abs(robe.x) > WW + 6.2) robeOut = Math.min(robeOut, S.t + 0.1);
    for (let i = 0; i < 2; i++) S.bulge[i] = Math.max(0, S.bulge[i] - dt * 0.5);
    marks(); flow.next();
    for (const p of all) {
      if (!p.on) continue;
      if (p.stare > 0) { p.stare -= dt; const d = Math.hypot(p.spot[0] - p.x, p.spot[1] - p.z); p.tx = p.spot[0]; p.tz = p.spot[1]; p.sp = d > 2 ? p.max * 0.8 : 1.5; p.fOn = true; p.fx = 0; p.fz = 0; p.idle = d < 0.8 ? p.stPose : null; if (p.stare <= 0) p.idle = null; }
      else if (p.i === 22 && RC.on) refCard(p, dt);
      else if (!p.c) { if (p.team < 2) { brain(p); if (p.role > 0 && p !== press) ownSide(p); } else if (p.i === 22) { refBrain(p); ownSide(p, 30); } else if (p.i < 25) lineBrain(p, p.i - 23); }
      move(p, dt);
    }
    apart(); stepBall(dt);
  }
  // the referee's red card for whoever is eating a pile of cards: he runs to the table and shows it
  const RC = { on: false, x: 0, z: 0, t: 0, shown: false };
  function refCard(p, dt) { RC.t += dt; const d = Math.hypot(RC.x - p.x, RC.z - p.z); if (!RC.shown) { p.tx = RC.x; p.tz = RC.z; p.tAt = -1; p.sp = 7.6; p.fOn = d < 1.6; p.fx = p.fz = 0; if (p.clip) stop(p); if (d < 0.9 || RC.t > 7) { RC.shown = true; RC.t = 0; p.cardK = 2; p.crisp = 1; play(p, 'card'); } } else { p.tx = p.x; p.tz = p.z; p.sp = 0; p.fOn = true; p.fx = p.fz = 0; if (RC.t > 2.9) { RC.on = false; free(p); } } }

  // the line-up
  for (const p of all) { if (p.team < 2) { home(p); p.x = CO[0]; p.z = CO[1]; if (p.role === 0) { p.x = 0; p.z = goalZ(p.team) * 0.95; } p.yaw = dir(p.team) > 0 ? 0 : PI; } else if (p.i === 22) { p.x = 12; p.z = -8; } else if (p.i < 25) { p.x = (p.i === 23 ? 1 : -1) * (WW + 1.5); p.z = -14; } loco(p.pose, 0, 0, 0, 0, 0, p.st); }

  return {
    S, ball, all, players, EYE, minute, dir, tick, CH, FINISH, CELE, SQUAD,
    onMatch(fn) { S.listeners.push(fn); return () => { const i = S.listeners.indexOf(fn); if (i >= 0) S.listeners.splice(i, 1); }; },
    forceGoal(sec = 0, how = null, cele = null) { forceAt = S.t + sec; forceHow = how; gagWant = null; if (cele && CELE[cele]) S.celeWant = cele; },
    forceGag(name, sec = 0) { if (!GAGS[name]) return; forceAt = S.t + sec; gagWant = name; },
    // the nearest few stop and stare at the table (whoever has nothing to do with the ball)
    stare(n = 4, dur = 2.4) {
      const near = all.slice(0, 22).filter((p) => p.role > 0 && !p.c && !p.clip && p.i !== ball.owner && Math.hypot(p.x, p.z) < 34).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).slice(0, n);
      near.forEach((p, k) => { const a = Math.atan2(p.x, p.z) + rr(-0.25, 0.25), d = rr(11, 17); clear(Math.sin(a) * d, Math.cos(a) * d, 0.6); p.spot[0] = CO[0]; p.spot[1] = CO[1]; p.stare = dur + k * 0.3 + R() * 0.6 + Math.hypot(p.x - CO[0], p.z - CO[1]) / 5; p.stPose = pick(['hips', 'folded', 'headhands', 'knees', 'hips']); });
    },
    redCard(angle) { if (RC.on) return; const r = HARD + 0.7; RC.on = true; RC.t = 0; RC.shown = false; RC.x = Math.sin(angle) * r; RC.z = Math.cos(angle) * r; if (isDown(ref)) stop(ref); },
  };
}
