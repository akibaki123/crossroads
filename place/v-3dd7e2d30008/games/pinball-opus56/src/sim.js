// KNOCK-ON: the rules and the physics. No picture here, so it runs headless in the check.
// Table units: x 0..1600 across, y 0 (the glass, far end) .. 1270 (the near edge, the drop). The table slopes towards y+.
import { makeWorld } from './layout.js';
export const W = 1600, H = 1270, R = 25, G = 1150, SUB = 1 / 960, VMAX = 2650;
export const YARD = 800;               // nothing stands nearer than this line
export const FL = 145, FR = 11;        // a flipper: length and half thickness
export const PX = 160, PXO = 170; // pivots sit this far either side of the hand: in the first toy the ball can't fit between the tips, after it it just can
export const REST = 0.46, UP = -0.5;    // flipper angles (down is positive)
export const WING = [-30, -78];        // the guide on the outer side of each pivot: makes the pocket a trapped ball sits in
export const HANDY = [860, 1185];
export const TR = 0.35;                // share of the hand's own speed that goes into the ball: catching and nudging, not batting
export const FAIR = 0.55;              // seconds: nothing but his own hand may send the ball over the edge sooner than this
const SLOW = 0.28, WUP = 14, ACC = 2000, WDN = 12;

// Four sizes, and from the second lap a fifth, the colossus, which only a giant can fell. A push is twice as strong each size up; a thing falls when the pushes it has taken reach what it can stand.
// So: a falling thing takes down anything up to one size bigger; two sizes up it only leans.
export const HT = [100, 168, 275, 440, 690], RD = [15, 22, 34, 52, 74];
export const PUSH = [2, 4, 8, 16, 32], HOLD = [0.45, 2, 4, 8, 16];
export const FALL = [0.44, 0.66, 1.0, 1.5, 2.1]; // the bigger, the longer it takes to go over: the climb has to be seen step by step
export const PRESS = [0, 0, 0.22, 0.45, 0.6]; // a big thing leans on the glass this long before the glass gives
export const BLAST_R = 250, FUSE = 0.5, ROLL_V = 760;

// ---------- the ball and the hand ----------
export function newHand(x = W / 2, y = 1110, px = PX) { return { x, y, px, a: [REST, REST], w: [0, 0] }; }
export function handSegs(h) { // [ax,ay,bx,by, flipper index or -1]
  const o = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, px = h.x - s * h.px, py = h.y, a = h.a[i];
    o.push([px, py, px + s * Math.cos(a) * FL, py + Math.sin(a) * FL, i], [px, py, px + s * WING[0], py + WING[1], -1]);
  }
  return o;
}
function hitSeg(b, ax, ay, bx, by, i, h, hvx, hvy) {
  const ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey;
  let t = ((b.x - ax) * ex + (b.y - ay) * ey) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = ax + ex * t, qy = ay + ey * t; let dx = b.x - qx, dy = b.y - qy; const rr = R + FR, d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr) return 0;
  let d = Math.sqrt(d2); if (d < 1e-6) { dx = 0; dy = -1; d = 1; }
  const nx = dx / d, ny = dy / d; b.x = qx + nx * rr; b.y = qy + ny * rr;
  let sx = hvx, sy = hvy;
  if (i >= 0) { const w = h.w[i] * (i ? -1 : 1); sx += -w * (qy - ay); sy += w * (qx - ax); }
  const vn = (b.vx - sx) * nx + (b.vy - sy) * ny;
  if (vn >= 0) return 1;
  const e = -vn < 140 ? 0 : i >= 0 ? 0.1 : 0.26, tx = -ny, ty = nx, vt = (b.vx - sx) * tx + (b.vy - sy) * ty;
  const k = Math.min(Math.abs(vt), 0.05 * (1 + e) * -vn) * Math.sign(vt);
  b.vx -= (1 + e) * vn * nx + k * tx; b.vy -= (1 + e) * vn * ny + k * ty;
  return -vn;
}
// one small step of flippers + ball + the hand moving from where it was to (nx,ny). Returns how hard the hand met the ball.
export function stepBall(b, h, nx, ny, l, r, dt, x0, x1) {
  for (let i = 0; i < 2; i++) {
    const on = i ? r : l; let w = h.w[i];
    w = on ? Math.max(-WUP, Math.min(w, 0) - ACC * dt) : Math.min(WDN, Math.max(w, 0) + 520 * dt);
    let a = h.a[i] + w * dt; if (on && a <= UP) { a = UP; w = 0; } if (!on && a >= REST) { a = REST; w = 0; }
    h.a[i] = a; h.w[i] = w;
  }
  const mx = nx - h.x, my = ny - h.y, hvx = mx / dt * TR, hvy = my / dt * TR, hx = h.x, hy = h.y;
  if (!b) { h.x = nx; h.y = ny; return 0; }
  b.vy += G * dt;
  const sp = Math.hypot(b.vx, b.vy); if (sp > VMAX) { b.vx *= VMAX / sp; b.vy *= VMAX / sp; }
  b.x += b.vx * dt; b.y += b.vy * dt;
  let hard = 0; const near = b.y > Math.min(hy, ny) - 210 && b.y < Math.max(hy, ny) + 160;
  // a fast hand is walked through the ball in short pieces, so it can never skip over it
  const n = near ? Math.min(60, Math.max(1, Math.ceil(Math.hypot(mx, my) / 7))) : 1;
  for (let k = 1; k <= n; k++) {
    h.x = hx + mx * k / n; h.y = hy + my * k / n;
    if (near) for (let it = 0; it < 2; it++) {
      for (let i = 0; i < 2; i++) {
        const s = i ? -1 : 1, px = h.x - s * h.px, py = h.y, a = h.a[i];
        hard = Math.max(hard, hitSeg(b, px, py, px + s * Math.cos(a) * FL, py + Math.sin(a) * FL, i, h, hvx, hvy),
          hitSeg(b, px, py, px + s * WING[0], py + WING[1], -1, h, hvx, hvy));
      }
      if (b.x < x0 + R) { b.x = x0 + R; if (b.vx < 0) b.vx *= -0.6; } else if (b.x > x1 - R) { b.x = x1 - R; if (b.vx > 0) b.vx *= -0.6; }
    }
    // squeezed between the hand's outer side and the side wall: it slips out along the wall, never through the hand
    if (near && (b.x < x0 + R + 1 || b.x > x1 - R - 1)) { const s = b.x < x0 + R + 1 ? 1 : -1, ax = h.x - s * h.px, ay = h.y, ex = s * WING[0], ey = WING[1], l2 = ex * ex + ey * ey;
      for (let g = 0; g < 40; g++) { let t = ((b.x - ax) * ex + (b.y - ay) * ey) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = b.x - ax - ex * t, dy = b.y - ay - ey * t; if (dx * s > 0 || dx * dx + dy * dy >= (R + FR - 1.5) ** 2) break; const d = t >= 1 && dy < 0 ? -1 : 1; b.y += d * 3; if (b.vy * d < 420) b.vy = 420 * d; } }
  }
  h.x = nx; h.y = ny;
  if (!near) { if (b.x < x0 + R) { b.x = x0 + R; if (b.vx < 0) b.vx *= -0.6; } else if (b.x > x1 - R) { b.x = x1 - R; if (b.vx > 0) b.vx *= -0.6; } }
  return hard;
}

// ---------- the things that stand on the table ----------
// T = { props, glass, t, ev(type,x,y,data) , ball }
// (a bomb is lit by one hard hit, and round things start rolling at a touch)
export function push(T, p, px, py, power, chain) { // returns true if it goes over
  if (p.s !== 0) return false;
  const k = power / (p.kind === 'blast' ? 0.85 : p.kind === 'roll' ? 0.45 : HOLD[p.c]); p.lx += px * k; p.ly += py * k;
  const l = Math.hypot(p.lx, p.ly); p.kick = 1;
  if (l < 0.97) { T.ev('lean', p.x, p.y, { p, l }); return false; }
  p.fx = p.lx / l; p.fy = p.ly / l; if (p.kind === 'fall') lead(T, p); p.t = 0; p.chain = chain; p.hit = new Set();
  p.s = p.kind === 'blast' ? 4 : p.kind === 'roll' ? 3 : 1; p.d = 0;
  T.ev('tip', p.x, p.y, { p, chain });
  return true;
}
// dominoes are kind: something falling nearly at a neighbour it can knock over falls at it
function lead(T, p) {
  let best = 0, bx = 0, by = 0;
  for (const o of T.props) {
    if (o === p || o.s !== 0 || o.c > p.c + 1) continue; const ex = o.x - p.x, ey = o.y - p.y, d = Math.hypot(ex, ey); if (d > HT[p.c] * 0.96 + RD[o.c]) continue;
    const dot = (ex * p.fx + ey * p.fy) / d; if (dot < LEAD) continue; const v = (dot - LEAD) / (1 - LEAD) + o.c * 0.5 + 0.2; if (v > best) { best = v; bx = ex / d; by = ey / d; }
  }
  if (best) { const x = p.fx * 0.35 + bx * 0.65, y = p.fy * 0.35 + by * 0.65, l = Math.hypot(x, y); p.fx = x / l; p.fy = y / l; }
}
const LEAD = Math.cos(0.85);
function down(T, p, why) { if (p.s === 2) return; p.s = 2; T.ev('down', p.x, p.y, { p, why }); }
function crack(T, x, power, p) { T.glass -= power; T.ev('glass', x, 0, { power, p }); }
export function fallAngle(p) { return Math.PI / 2 * Math.pow(Math.min(1, p.t / FALL[p.c]), 2.4); }
export function stepThings(T, dt) {
  let busy = 0;
  for (const p of T.props) {
    if (p.s === 0 || p.s === 2) continue;
    busy++;
    if (p.hold > 0) { // leaning on the glass
      p.hold -= dt; if (p.hold > 0) continue; const reach = HT[p.c] * Math.sin(fallAngle(p)); p.ang = fallAngle(p); crack(T, p.x + p.fx * reach, PUSH[p.c], p); if (T.glass > 0) { down(T, p, 'glass'); continue; } p.through = true; // it gives: the thing goes on down, out through the hole
    }
    p.t += dt;
    if (p.s === 1) { // falling, like a domino: it meets what is in its way before it is flat
      const th = fallAngle(p), reach = HT[p.c] * Math.sin(th);
      for (const o of T.props) {
        if (o === p || o.s !== 0 || p.hit.has(o)) continue;
        const ex = o.x - p.x, ey = o.y - p.y, al = ex * p.fx + ey * p.fy;
        if (al <= 0 || al - RD[o.c] > reach || Math.abs(ex * p.fy - ey * p.fx) > RD[o.c] + RD[p.c] * 0.9) continue;
        p.hit.add(o); const d = Math.hypot(ex, ey) || 1; let qx = p.fx * 0.5 + ex / d * 0.5, qy = p.fy * 0.5 + ey / d * 0.5; const l = Math.hypot(qx, qy) || 1;
        if (!push(T, o, qx / l, qy / l, PUSH[p.c], p.chain) && o.c > p.c) { p.ang = th; down(T, p, 'stopped'); break; }
      }
      if (p.s !== 1) continue;
      if (p.fy < 0 && p.y + p.fy * reach <= 0 && T.glass > 0 && !p.through) { p.ang = th; if (PRESS[p.c]) { p.hold = PRESS[p.c]; T.ev('press', p.x + p.fx * reach, 0, { p }); continue; } crack(T, p.x + p.fx * reach, PUSH[p.c], p); down(T, p, 'glass'); continue; }
      if (p.t >= FALL[p.c]) { p.ang = Math.PI / 2; down(T, p, 'flat'); swat(T, p); }
    } else if (p.s === 3) { // rolling: goes far, straight on, over anything its size
      const v = ROLL_V * dt; p.x += p.fx * v; p.y += p.fy * v; p.d += v;
      if (p.x < T.x0 + RD[p.c] || p.x > T.x1 - RD[p.c]) { p.fx *= -1; p.x = Math.max(T.x0 + RD[p.c], Math.min(T.x1 - RD[p.c], p.x)); }
      for (const o of T.props) {
        if (o === p || o.s !== 0 || p.hit.has(o)) continue;
        const ex = o.x - p.x, ey = o.y - p.y, d = Math.hypot(ex, ey); if (d > RD[o.c] + RD[p.c] + 4) continue;
        p.hit.add(o); const qx = p.fx * 0.7 + ex / d * 0.3, qy = p.fy * 0.7 + ey / d * 0.3, l = Math.hypot(qx, qy) || 1;
        if (!push(T, o, qx / l, qy / l, PUSH[p.c], p.chain) && o.c > p.c) { down(T, p, 'stopped'); break; }
      }
      if (p.s !== 3) continue;
      if (p.y < RD[p.c]) { if (T.glass > 0) crack(T, p.x, PUSH[p.c], p); down(T, p, 'glass'); } else if (p.d > 1100 || p.y > YARD - 10) down(T, p, 'spent');
    } else if (p.s === 4 && p.t >= FUSE) { // blows: pushes everything round it outwards, him included
      p.s = 2; T.ev('blast', p.x, p.y, { p });
      for (const o of T.props) {
        if (o === p || o.s !== 0) continue; const ex = o.x - p.x, ey = o.y - p.y, d = Math.hypot(ex, ey);
        if (d < BLAST_R + RD[o.c]) push(T, o, ex / d, ey / d, PUSH[Math.min(3, p.c + 1)], p.chain);
      }
      if (p.y < BLAST_R && T.glass > 0) crack(T, p.x, PUSH[Math.min(3, p.c + 1)], p);
      const b = T.ball; if (b) { const ex = b.x - p.x, ey = b.y - p.y, d = Math.hypot(ex, ey) || 1; if (d < BLAST_R) { b.vx = ex / d * 900; b.vy = ey / d * 900; fair(T); T.touch('blast'); } }
    }
  }
  return busy;
}
function swat(T, p) { // something big landing on the ball bats it on, the way it fell
  const b = T.ball; if (!b) return; const ex = b.x - p.x, ey = b.y - p.y, al = ex * p.fx + ey * p.fy, ac = ex * p.fy - ey * p.fx;
  if (al < 0 || al > HT[p.c] || Math.abs(ac) > RD[p.c] + R) return;
  const v = 460 + 150 * p.c; b.vx = p.fx * v + p.fy * Math.sign(ac || 1) * 160; b.vy = p.fy * v - p.fx * Math.sign(ac || 1) * 160;
  fair(T); T.touch('swat'); T.ev('swat', b.x, b.y, { p });
}
// whatever isn't his hand may never send the ball over the edge in less than FAIR seconds of real time
function fair(T) { const b = T.ball, t = (FAIR + 0.04) * T.tempo, m = (H - R - b.y - 0.5 * G * t * t) / t; if (b.vy > m) b.vy = m; }

export function cloneThings(T) { return { props: T.props.map((p) => ({ ...p, hit: p.hit ? new Set(p.hit) : null })), glass: T.glass, x0: T.x0, x1: T.x1, tempo: 1, ball: null, ev() {}, touch() {} }; }
// what would come of the ball meeting thing number i, moving (vx,vy) with contact normal (nx,ny)?
export function foretell(T, i, nx, ny, vx, vy) {
  const C = cloneThings(T), p = C.props[i], res = { n: 0, top: -1, crack: 0, back: 0 }, g = C.glass;
  C.ev = (type, x, y, d) => { if (type === 'tip') { res.n++; res.top = Math.max(res.top, d.p.c); if (d.p.fy > 0.25) res.back += PUSH[d.p.c]; } if (type === 'glass') res.crack += d.power; };
  if (i >= 0) ballPush(C, p, nx, ny, vx, vy, 1);
  for (let k = 0; k < 1500; k++) if (!stepThings(C, 1 / 120)) break;
  return res;
}
function ballPush(T, p, nx, ny, vx, vy, chain) {
  const vn = -(vx * nx + vy * ny), sp = Math.hypot(vx, vy) || 1; let qx = -nx * 0.4 + vx / sp * 0.6, qy = -ny * 0.4 + vy / sp * 0.6; const l = Math.hypot(qx, qy) || 1;
  return push(T, p, qx / l, qy / l, Math.min(1, vn / 1150), chain);
}
export const HARD = 0.45 * 1150; // the ball knocks a small thing over from this impact speed up

// ---------- a run ----------
export function createSim(seed = (Math.random() * 2 ** 31) | 0) {
  const S = {
    seed, state: 'attract', t: 0, real: 0, lap: 0, wi: 0, n: 0, world: null, next: null, props: [], glass: 1, glass0: 1, open: false, x0: 0, x1: W, tempo: 1,
    hand: newHand(), ball: null, balls: 3, score: 0, shots: 0, totalShots: 0, chainId: 0, chains: new Map(), best: 0, outs: 0, serveT: 0, outT: 0, events: [], last: 'hand', lastT: 0, log: [], hold: 0,
  };
  S.ev = (type, x, y, d) => {
    if (type === 'tip') { const c = S.chains.get(d.chain) || { n: 0, top: 0, pts: 0 }; c.n++; c.top = Math.max(c.top, d.p.c); const pts = 10 * PUSH[d.p.c] * c.n; c.pts += pts; S.score += pts; c.x = x; c.y = y; S.chains.set(d.chain, c); d.n = c.n; S.best = Math.max(S.best, c.n); }
    if (type === 'glass' && S.glass <= 0 && !S.open) { S.open = true; S.slowT = 0.6; S.events.push({ type: 'open', x, y }); }
    S.events.push({ type, x, y, ...d });
  };
  S.touch = (what) => { S.last = what; S.lastT = S.real; };
  function load(world) {
    S.world = world; S.props = world.props; S.glass = S.glass0 = world.glass; S.open = false; S.x0 = world.x0; S.x1 = world.x1; S.tempo = world.tempo; S.hand.px = world.n ? PXO : PX; S.shots = 0; S.chains.clear();
  }
  S.start = (sd = S.seed) => {
    S.seed = sd; Object.assign(S, { slowT: 0, state: 'play', t: 0, real: 0, n: 0, balls: 3, score: 0, totalShots: 0, best: 0, outs: 0, chainId: 0, events: [], log: [], ball: null, acc: 0 });
    load(makeWorld(0, sd)); S.next = makeWorld(1, sd); S.serveT = 0.7; S.ev('world', 800, 600, { n: 0 });
  };
  function serve() { S.ball = { x: (S.x0 + S.x1) / 2 + (((S.seed + S.log.length * 7 + S.n * 3) % 5) - 2) * 35, y: YARD + 25, vx: 0, vy: -330, slow: 0, hop: 0 }; S.touch('serve'); S.up = false; S.ev('serve', S.ball.x, S.ball.y); }
  function propsHit(b) {
    for (const p of S.props) {
      if (p.s !== 0) continue; const dx = b.x - p.x, dy = b.y - p.y, rr = R + RD[p.c]; if (dx * dx + dy * dy >= rr * rr) continue;
      const d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = p.x + nx * rr; b.y = p.y + ny * rr;
      if (vn >= 0) continue;
      const imp = -vn, vx = b.vx, vy = b.vy; let went = false;
      if (imp > 170) { went = ballPush(S, p, nx, ny, vx, vy, ++S.chainId); S.ev('hit', b.x - nx * R, b.y - ny * R, { v: imp, p, went }); }
      const e = went ? 0.12 : imp < 90 ? 0 : 0.42; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; S.touch('thing'); fair(S);
    }
  }
  function sub(inp, hx, hy) {
    const dt = SUB; const q = dt / (S.tempo * (S.slowT > 0 ? SLOW : 1)); if (S.slowT > 0) S.slowT -= q; S.t += dt; S.real += q; waits(q); const b = S.ball;
    const hard = stepBall(b, S.hand, hx, hy, inp.l, inp.r, dt, S.x0, S.x1);
    if (hard) { S.touch('hand'); S.up = true; if (hard > 150) S.ev('hand', b.x, b.y, { v: hard }); }
    if (b) {
      if (S.open && b.y < YARD) b.vy -= 520 * dt; // the air rushes out through the broken glass and helps the ball along
      if (b.hop > 0) { b.hop -= dt; b.vx *= 0.995; b.vy = Math.min(b.vy, 330); } else if (b.y < YARD + 60) propsHit(b);
      if (b.y < R && !S.open) { if (b.vy < 0) { const v = -b.vy; b.y = R; b.vy *= -0.5; S.touch('glass'); fair(S); if (v > 300) crack(S, b.x, (v > 900 ? 2 : 1) * (S.glass < S.glass0 / 4 ? 2 : 1), null); } }
      if (S.up && b.y < YARD && b.vy < -300) { S.up = false; S.shots++; S.totalShots++; S.ev('shot', b.x, b.y); }
      // (above: the last quarter of the glass gives way twice as easily, so the end doesn't drag)
      // wedged between two things: it hops over
      if (b.vx * b.vx + b.vy * b.vy < 45 * 45 && b.y < YARD + 60) { b.slow += dt; if (b.slow > 0.35) { b.slow = 0; b.hop = 0.42; b.vy = 180; b.vx = 0; S.ev('hop', b.x, b.y); } } else b.slow = 0;
      if (S.open && b.y < -R * 2) return out();
      if (b.y > H + R) {
        S.log.push({ x: b.x, n: S.n, last: S.last, warn: S.real - S.lastT }); S.ball = null; S.balls--; S.ev('lost', b.x, H, { left: S.balls, last: S.last });
        if (S.balls <= 0) { S.state = 'over'; S.ev('over', b.x, H); } else S.serveT = 1.1;
      }
    }
    if (++S.k % 4 === 0) {
      stepThings(S, dt * 4);
      for (const [id, c] of S.chains) if (!c.done && !S.props.some((p) => p.chain === id && (p.s === 1 || p.s === 3 || p.s === 4))) { c.done = true; S.ev('chainEnd', c.x, c.y, { n: c.n, top: c.top, pts: c.pts }); }
    }
  }
  S.k = 0;
  function out() { // through the broken glass: the next world up
    const b = S.ball; S.outs++; const bonus = Math.max(0, 20 - S.shots) * 100 * (S.n + 1); S.score += bonus;
    S.ev('out', b.x, b.y, { shots: S.shots, bonus, vx: b.vx, vy: b.vy, from: S.world, to: S.next });
    S.n++; load(S.next); S.next = makeWorld(S.n + 1, S.seed); S.ball = null; S.state = 'out'; S.outT = 0;
    if (S.balls < 3) { S.balls++; S.ev('back', 800, 600); } // getting out gives a lost ball back
  }
  S.OUT = 3.1;
  // advance by real time. The hand ends the frame exactly where the mouse is.
  S.acc = 0;
  S.step = (dt, inp) => {
    dt = Math.min(dt, 0.05);
    const tx = Math.max(S.x0 + S.hand.px - 14, Math.min(S.x1 - S.hand.px + 14, inp.x)), ty = Math.max(HANDY[0], Math.min(HANDY[1], inp.y));
    let n = 0, sl = S.slowT; S.acc += dt; for (;;) { const q = SUB / (S.tempo * (sl > 0 ? SLOW : 1)); if (S.acc < q - 1e-9) break; S.acc -= q; if (sl > 0) sl -= q; n++; } // time runs slow for a moment when the glass goes
    const hx = S.hand.x, hy = S.hand.y;
    for (let i = 1; i <= n; i++) sub(inp, hx + (tx - hx) * i / n, hy + (ty - hy) * i / n);
  };
  // the waits run on the same small steps as the ball, so a frame rate can't shift them
  function waits(q) {
    if (S.state === 'play' && !S.ball) { S.serveT -= q; if (S.serveT <= 0) serve(); }
    if (S.state === 'out') { S.outT += q; if (S.outT >= S.OUT) { S.state = 'play'; S.touch('serve'); S.up = false; S.ball = { x: 800, y: YARD + 10, vx: 0, vy: -240, slow: 0, hop: 0 }; S.ev('land', 800, YARD + 10); } }
  }
  return S;
}
