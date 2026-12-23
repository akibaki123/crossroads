// HIGH TIDE: the places. Each one is a frame (walls, flippers, two doors on the right), pulley posts, and its own things with its own job.
import { R, hitCapsule, hitCircle, bounce } from './sim.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;

// ---- the shell: every place has its own outline ----
// pts run from the left flipper's pivot up, over and down to the right flipper's pivot; kinds has one letter per edge:
// f floor, w wall, L low door, H high door, h solid but not drawn, t a floor of the upper sea
const DX = 8.75;
export function shell({ cx, W, H, pts, kinds, island, drains, serve, sea2 }) {
  const segs = [], p = { W, H, cx, flipX: cx, flipY: 7, segs, outline: pts, island, drains: drains || [cx], flips: [], posts: [], things: [], doors: {}, serve, job: { need: 1, have: 0 }, wins: [] };
  const seg = p.seg = (x1, y1, x2, y2, r = 0.6, more) => { const s = { x1, y1, x2, y2, r, ...more }; segs.push(s); return s; };
  pts.forEach(([x, y], i) => { const n = pts[i + 1]; if (!n) return; const k = kinds[i], [u, v] = n; if (k === '-') return;
    if (k === 'L' || k === 'H') { const l = Math.hypot(u - x, v - y), d = { x1: x, y1: y, x2: u, y2: v, nx: -(v - y) / l, ny: (u - x) / l, len: l, mx: (x + u) / 2, my: (y + v) / 2, high: k === 'H' }; p.doors[k === 'H' ? 'high' : 'low'] = d; seg(x, y, u, v, 0.5, { door: k === 'H' ? 'high' : 'low', e: 0.6 }); }
    else if (k === 'f' || k === 't') seg(x, y, u, v, 0.55, { floor: 1, e: 0.25, top: k === 't' }); else seg(x, y, u, v, 0.7, { wall: 1, hidden: k === 'h' }); });
  if (island) for (let i = 0; i + 1 < island.length; i++) seg(island[i][0], island[i][1], island[i + 1][0], island[i + 1][1], 0.55, { floor: 1, e: 0.25 });
  for (const c of p.drains) p.flips.push({ x: c - DX, y: 7, dir: 1 }, { x: c + DX, y: 7, dir: -1 });
  p.inside = (x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  return p;
}
const PL = (cx) => [cx - DX, 7.3], PR = (cx) => [cx + DX, 7.3];
// a lamp lying on the inside of the wall from a to b, at k along it
function lampOn(a, b, k, len = 4.4) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return lamp(a[0] + dx * k + dy / l * 1.25, a[1] + dy * k - dx / l * 1.25, Math.atan2(dy, dx), len); }
const posts = (p, ...l) => { for (const [x, y] of l) p.posts.push({ x, y }); };

// ---- things ----
export function hitBox(b, x, y, hw, hh, e, sy = 0) {
  const px = clamp(b.x, x - hw, x + hw), py = clamp(b.y, y - hh, y + hh); let dx = b.x - px, dy = b.y - py; const d2 = dx * dx + dy * dy;
  if (d2 >= R * R) return -1;
  if (d2 > 1e-9) { const d = Math.sqrt(d2); return bounce(b, dx / d, dy / d, R - d, e, 0, sy); }
  const ox = hw - Math.abs(b.x - x), oy = hh - Math.abs(b.y - y); // the centre is inside: out the near side
  return ox < oy ? bounce(b, Math.sign(b.x - x) || 1, 0, ox + R, e, 0, sy) : bounce(b, 0, Math.sign(b.y - y) || 1, oy + R, e, 0, sy);
}
// a lamp: a padded face; hit it to light it
function lamp(x, y, ang, len = 4.4) {
  const c = Math.cos(ang) * len / 2, s = Math.sin(ang) * len / 2;
  return { type: 'lamp', x, y, ang, len, lit: false, t: 9, step(dt) { this.t += dt; }, hit(b, S) { const h = hitCapsule(b, x - c, y - s, x + c, y + s, 0.55, 0.65); if (h < 4) return; this.t = 0; if (!this.lit) { this.lit = true; S.ev('lamp', { x, y, v: h }); S.addScore(150, x, y, 'lamp'); S.work(1, x, y); } else { S.ev('thud', { x, y, v: h }); S.addScore(20, x, y); } } };
}
function bumper(x, y, r = 2.2, kick = 24) {
  return { type: 'bumper', x, y, r, t: 9, step(dt) { this.t += dt; }, hit(b, S) { const o = {}; const h = hitCircle(b, x, y, this.r, 0.4, 0, 0, o); if (h < 0) return; if (h > 1.5) { const vn = b.vx * o.nx + b.vy * o.ny; if (vn < kick) { b.vx += o.nx * (kick - vn); b.vy += o.ny * (kick - vn); } this.t = 0; S.ev('bump', { x, y, v: h }); S.addScore(30, x, y); } } };
}
// a floating thing you fly through
function charm(x, y, kind = 'kite', r = 2.1) {
  return { type: 'charm', kind, x, y, r, got: false, t: 9, step(dt) { this.t += dt; }, hit(b, S) { if (this.got) return; if (Math.hypot(b.x - this.x, b.y - this.y) < this.r + R) { this.got = true; this.t = 0; S.ev('charm', { x: this.x, y: this.y }); S.addScore(150, this.x, this.y, 'charm'); S.work(1, this.x, this.y); } } };
}
// a wheel of paddles with real inertia
function wheel(x, y, rad, n, I, drag, onTurn) {
  return { type: 'wheel', I, x, y, rad, n, a: 0.3, w: 0, inner: rad * 0.42, turned: 0, step(dt, S) { this.a += this.w * dt; this.w *= Math.exp(-drag * dt); this.w = clamp(this.w, -7, 7); this.turned += Math.abs(this.w) * dt; onTurn?.(this, S); },
    hit(b, S) {
      hitCircle(b, x, y, 2.1, 0.5);
      if (Math.hypot(b.x - x, b.y - y) > rad + 2.2) return;
      for (let i = 0; i < n; i++) {
        const a = this.a + i * TAU / n, c = Math.cos(a), s = Math.sin(a), x1 = x + c * this.inner, y1 = y + s * this.inner, x2 = x + c * rad, y2 = y + s * rad;
        const dx = x2 - x1, dy = y2 - y1, k = clamp(((b.x - x1) * dx + (b.y - y1) * dy) / (dx * dx + dy * dy), 0, 1), qx = x1 + dx * k, qy = y1 + dy * k, px = b.x - qx, py = b.y - qy, d2 = px * px + py * py, m = 0.6 + R; if (d2 >= m * m) continue;
        const d = Math.sqrt(d2) || 1e-6, nx = px / d, ny = py / d, rx = qx - x, ry = qy - y, sx = -this.w * ry, sy = this.w * rx, vn = (b.vx - sx) * nx + (b.vy - sy) * ny; b.x += nx * (m - d); b.y += ny * (m - d); if (vn >= 0) continue;
        const cr = rx * ny - ry * nx, M = S.force, j = -(1 + (vn < -3 ? 0.5 : 0)) * vn / (1 / M + cr * cr / I); b.vx += nx * j / M; b.vy += ny * j / M; this.w -= cr * j / I;
        if (vn < -5) { S.ev('clank', { x: qx, y: qy, v: -vn }); S.addScore(40, qx, qy); }
      }
    } };
}
// a stack of crates: a hard hit knocks one flying, the ones above drop
function stack(x0, y0, cols, rows, s) {
  const list = []; for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) list.push({ c, r, x: x0 + (c + 0.5) * s, y: y0 + (r + 0.5) * s, vy: 0, on: true, tone: (c * 7 + r * 3) % 5 });
  return { type: 'stack', x0, y0, cols, rows, s, list, step(dt) {
    for (const k of list) { if (!k.on) continue; let below = 0; for (const q of list) if (q.on && q.c === k.c && q.r < k.r) below++; const ty = y0 + (below + 0.5) * s; if (k.y > ty) { k.vy -= 60 * dt; k.y += k.vy * dt; if (k.y < ty) { k.y = ty; k.vy = 0; } } }
  }, hit(b, S) {
    if (b.x < x0 - 2 || b.x > x0 + cols * s + 2 || b.y < y0 - 2 || b.y > y0 + rows * s + 4) return;
    for (const k of list) {
      if (!k.on) continue; const vx = b.vx, vy = b.vy, h = hitBox(b, k.x, k.y, s / 2 - 0.02, s / 2 - 0.02, 0.35, k.vy); if (h < 0) continue;
      if (h > 9) { k.on = false; b.vx = b.vx * 0.55 + vx * 0.45; b.vy = b.vy * 0.55 + vy * 0.45; S.ev('crate', { x: k.x, y: k.y, vx, vy, v: h, k }); S.addScore(40, k.x, k.y); S.work(1, k.x, k.y);
        if (S.force > 1) { const q = list.find((u) => u.on && u !== k && Math.abs(u.x - k.x) < s * 1.2 && Math.abs(u.y - k.y) < s * 1.2); if (q) { q.on = false; S.ev('crate', { x: q.x, y: q.y, vx, vy, v: h, k: q }); S.work(1, q.x, q.y); } } }
      else if (h > 5) S.ev('thud', { x: k.x, y: k.y, v: h });
    }
  } };
}
function ice(x0, y0, cols, rows, s, holes, lanterns) {
  const cells = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = x0 + (c + 0.5) * s, y = y0 + (r + 0.5) * s; cells.push({ x, y, on: !holes(c, r, x, y), r, c }); }
  for (const l of lanterns) for (const k of cells) if (Math.hypot(k.x - l[0], k.y - l[1]) < 2.2) k.on = false;
  const L = lanterns.map(([x, y]) => ({ x, y, got: false, t: 9 }));
  return { type: 'ice', s, cells, lanterns: L, cols, rows, step(dt) { for (const l of L) l.t += dt; }, hit(b, S) {
    for (const l of L) if (!l.got && Math.hypot(b.x - l.x, b.y - l.y) < 1.6 + R) { l.got = true; l.t = 0; S.ev('lamp', { x: l.x, y: l.y, v: 30 }); S.addScore(300, l.x, l.y, 'lantern'); S.work(1, l.x, l.y); }
    const c0 = Math.floor((b.x - x0) / s), r0 = Math.floor((b.y - y0) / s);
    for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) {
      if (r < 0 || c < 0 || r >= rows || c >= cols) continue; const k = cells[r * cols + c]; if (!k.on) continue; const vx = b.vx, vy = b.vy, h = hitBox(b, k.x, k.y, s / 2, s / 2, 0.45); if (h < 0) continue;
      if (h > 8) { k.on = false; const keep = S.force > 1 ? 0.93 : 0.84; if (h > 15) { b.vx = vx * keep; b.vy = vy * keep; } S.ev('ice', { x: k.x, y: k.y, vx, vy, v: h, k }); S.addScore(10, k.x, k.y); }
      else if (h > 3) S.ev('thud', { x: k.x, y: k.y, v: h, ice: 1 });
    }
  } };
}
// bells on arms: they swing with the weight of the hit
function bell(x, y, len, r, note) {
  return { type: 'bell', x, y, len, r, note, a: 0, w: 0, t: 9, bx: x, by: y - len, step(dt) { this.t += dt; this.w += (-14 / len * Math.sin(this.a) * 2 - this.w * 0.35) * dt; this.a = clamp(this.a + this.w * dt, -1.2, 1.2); if (Math.abs(this.a) >= 1.2) this.w *= -0.3; this.bx = x + Math.sin(this.a) * len; this.by = y - Math.cos(this.a) * len; },
    hit(b, S) { const c = Math.cos(this.a), s = Math.sin(this.a), o = {}, vx = this.w * len * c, vy = this.w * len * s, M = 5 / S.force; const h = hitCircle(b, this.bx, this.by, r, 0.55, vx, vy, o); if (h < 0) return; const push = -(o.nx * c + o.ny * s) * h * 1.5 / M; this.w += push / len;
      if (h > 6 && this.t > 0.15) { this.t = 0; S.ev('bell', { x: this.bx, y: this.by, v: h, note, b: this }); this.rang?.(S, this); } } };
}

export const GIFTS = [
  { id: 'rope', name: 'ONE MORE ROPE', how: 'four, five, six in a flight' }, { id: 'long', name: 'LONGER ROPE', how: 'it reaches pulleys further off', once: 1 }, { id: 'heavy', name: 'IRON BALL', how: 'every blow counts double', once: 1 }, { id: 'skip', name: 'SKIPPING STONE', how: 'the sea throws the ball back once' }, { id: 'ball', name: 'SPARE BALL' }, { id: 'calm', name: 'SLOWER SEA', how: 'the tide takes its time', once: 1 }, { id: 'drop', name: 'ANCHOR', how: 'space or right button: the ball drops like a stone', once: 1 }, { id: 'slow', name: 'LONG SECOND', how: 'time slows while the ball is on the rope', once: 1 },
];

export const PLACES = {
  // the start, a boathouse: lamps on every side, to learn the flippers and the rope; the high door is in the roof
  pier: { title: 'THE BOATHOUSE', hint: 'light the lamps', make() {
    const P = [PL(33), [0, 14], [0, 28], [33, 43], [43, 38.45], [50, 35.3], [66, 28], [66, 22.8], [66, 16.2], [66, 14], PR(33)], p = shell({ cx: 33, W: 66, H: 43, pts: P, kinds: 'fwwwHwwLwf', serve: [5, 25, 15, 7] });
    posts(p, [17, 29], [33, 35], [49, 29], [24, 20], [42, 20]); p.things.push(lampOn(P[1], P[2], 0.62), lampOn(P[2], P[3], 0.5), lamp(33, 27, 0, 5), lampOn(P[5], P[6], 0.5), bumper(12, 20.5), bumper(54, 20.5));
    p.wins = [[17, 22, 4], [33, 19, 4.4], [49, 22, 4]]; p.job.need = 3; p.riseT = 120; return p;
  } },
  // an L of steel: two stacks of crates to wreck
  yard: { title: 'THE WRECKING YARD', hint: 'smash the crates into the sea', make() {
    const p = shell({ cx: 30, W: 72, H: 48, pts: [PL(30), [0, 13.5], [0, 31], [24, 31], [24, 48], [72, 48], [72, 44.5], [72, 38], [72, 25], [72, 18.4], [72, 17], PR(30)], kinds: 'fwwwwwHwLwf', serve: [19, 26, 4, 0] });
    p.seg(3, 17.6, 13.6, 17.6, 0.6, { shelf: 1 }); p.seg(43.6, 25.4, 58.6, 25.4, 0.6, { shelf: 1 }); p.things.push(stack(3.4, 18.3, 3, 3, 3.4), stack(44, 26.1, 4, 4, 3.6)); posts(p, [20, 26], [32, 25], [31, 40], [65, 33], [48, 18.5], [17, 17.5], [50, 45]);
    p.wins = [[34, 33, 5.4], [65, 31, 4]]; p.job.need = 17; p.ease = 0.45; p.riseT = 105; return p;
  } },
  // round as a drum: a heavy paddle wheel to spin up
  mill: { title: 'THE MILL', hint: 'spin the wheel', make() {
    const c = [25, 29.3], Rr = 23.6, P = [PL(25)], at = (d) => [c[0] + Math.cos(d * Math.PI / 180) * Rr, c[1] + Math.sin(d * Math.PI / 180) * Rr]; let K = ''; for (const d of [-126, -143, -160, -177, -194, -211, -228, -245, -262, -279, -296, -313]) { P.push(at(d)); K += d > -160 ? 'f' : 'w'; } for (const [d, k] of [[40, 'w'], [23.5, 'H'], [8, 'w'], [-5, 'w'], [-21.5, 'L'], [-37, 'w'], [-54, 'f']]) { P.push(at(d)); K += k; } P.push(PR(25)); K += 'f';
    const p = shell({ cx: 25, W: 48.6, H: 53, pts: P, kinds: K, serve: [8, 38, 10, 4] }); p.round = { x: c[0], y: c[1], r: Rr };
    p.things.push(wheel(25, 31, 10, 6, 280, 0.16, (q, S) => { while (q.turned > TAU) { q.turned -= TAU; if (S.mode === 'play') { S.ev('turn', { x: q.x, y: q.y, w: q.w }); S.addScore(60, q.x, q.y); S.work(1, q.x, q.y); } } })); posts(p, [10, 41], [40, 41], [10.5, 20], [39.5, 20], [25, 47]);
    const w = p.things[0]; for (const o of [Math.PI / 6, Math.PI * 7 / 6]) p.posts.push({ x: 25 + Math.cos(w.a + o) * 8, y: 31 + Math.sin(w.a + o) * 8, wheel: w, move(q) { q.x = 25 + Math.cos(w.a + o) * 8; q.y = 31 + Math.sin(w.a + o) * 8; } }); // two pulleys ride the wheel: hang the ball on one and its weight turns it
    p.wins = [[25, 31, 11.6]]; p.job.need = 8; p.riseT = 105; return p;
  } },
  // a tall tower, too high for one shot: ring the bell that glows, they play a tune
  bells: { title: 'THE BELL TOWER', hint: 'ring the glowing bell', make({ r }) {
    const p = shell({ cx: 21, W: 42, H: 66, pts: [PL(21), [0, 11], [0, 51], [21, 66], [42, 51], [42, 47], [42, 40.4], [42, 22.5], [42, 16], [42, 11], PR(21)], kinds: 'fwwwwHwLwf', serve: [4, 34, 9, 2] });
    const bs = [bell(10, 29, 7, 2.8, 0), bell(32, 37, 7, 2.9, 1), bell(11, 47, 7, 2.7, 2), bell(27, 58, 8, 2.6, 3)], tune = []; let last = -1; for (let i = 0; i < 7; i++) { let n; n = Math.floor(r() * 4); if (n === last) n = (n + 1) % 4; tune.push(last = n); }
    for (const b of bs) b.rang = (S, q) => { if (!S.doorsOpen && tune[p.job.have] === q.note) { S.addScore(200, q.bx, q.by, 'bell'); S.work(1, q.bx, q.by); } else S.addScore(30, q.bx, q.by); };
    p.tune = tune; p.things.push(...bs); posts(p, [32, 20.5], [21, 27], [6, 33], [21, 41], [36, 45], [18, 54], [9, 18.5]); p.wins = [[21, 34, 3.6], [21, 48, 3.6], [33, 52, 2.6], [9, 55, 2.2]]; p.job.need = 7; p.ease = 0.9; p.riseT = 115; return p;
  } },
  // two seas: above the middle line everything falls up
  mirror: { title: 'TWO SEAS', hint: 'above the line, down is up', make() {
    const H = 46, M = H / 2, p = shell({ cx: 32, W: 64, H, pts: [PL(32), [0, 15], [0, 31], [32 - DX, H - 7.3], [32 + DX, H - 7.3], [64, 31], [64, 30.6], [64, 24.2], [64, 21.8], [64, 15.4], [64, 15], PR(32)], kinds: 'fwt-twHwLwf', serve: [5, 18, 14, 2] });
    p.flips.push(...p.flips.map((f) => ({ ...f, y: H - f.y, up: -1 }))); p.twoSeas = true; p.gravity = (b) => b.y > M ? 36 : -36;
    p.things.push(lamp(1.3, M - 5, Math.PI / 2, 4), lamp(1.3, M + 5, Math.PI / 2, 4), lamp(20, M, 0, 5), lamp(44, M, 0, 5), lamp(20, M + 6.5, 0.5, 3.6), lamp(44, M + 6.5, -0.5, 3.6), lamp(20, M - 6.5, -0.5, 3.6), lamp(44, M - 6.5, 0.5, 3.6), bumper(32, M, 2.2, 26));
    posts(p, [11, M + 4], [11, M - 4], [25, M + 5.5], [25, M - 5.5], [39, M + 5.5], [39, M - 5.5], [53, M + 4], [53, M - 4]); p.job.need = 7; p.ease = 0.9; p.riseT = 105; return p;
  } },
  // a jagged cave full of ice with lanterns inside: you dig your own way
  ice: { title: 'THE FROZEN LIGHTS', hint: 'dig out the lanterns', make() {
    const p = shell({ cx: 35, W: 74, H: 49, pts: [PL(35), [7, 12.5], [0, 20], [5, 28], [1, 37], [14, 46], [28, 41], [43, 49], [58, 43], [62.5, 41], [68.5, 37], [74, 30], [70, 25.2], [72.5, 18.8], [66, 12.8], PR(35)], kinds: 'fwwwwwwwwHwwLwf', serve: [8, 24, 4, 0] }), L = [[14, 40], [28, 30], [44, 42], [59, 30]];
    const deep = (x, y) => { for (const [a, b] of [[2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2], [1.6, 1.6], [-1.6, 1.6], [1.6, -1.6], [-1.6, -1.6]]) if (!p.inside(x + a, y + b)) return false; return true; };
    p.things.push(ice(2, 20.5, 23, 9, 3, (c, r, x, y) => !deep(x, y) || (x < 13 && y < 31) || (r === 0 && (c > 18 || Math.abs(x - 35) < 5)) || (x > 65), L)); posts(p, [9, 26], [21, 34], [36, 35], [52, 35], [25, 17.6], [45, 17.6], [66, 24]); p.wins = [[36, 35, 8], [14, 31, 4], [59, 35, 4.6]]; p.job.need = 4; p.ease = 1.6; p.riseT = 110; return p;
  } },
  // long and low, with two pairs of flippers: wagons going round a loop, knock them off
  train: { title: 'THE NIGHT TRAIN', hint: 'knock the wagons off the rail', make() {
    const p = shell({ cx: 28, W: 108, H: 34, drains: [28, 80], island: [PR(28), [54, 13], PL(80)], pts: [PL(28), [0, 12.5], [0, 27], [14, 34], [94, 34], [108, 27], [108, 26.4], [108, 20.2], [108, 19.5], [108, 13.3], [108, 12.5], PR(80)], kinds: 'fwwwwwHwLwf', serve: [5, 24, 14, 4] });
    const cx = 54, cy = 23.5, hx = 37, ry = 5.6, per = 4 * hx + TAU * ry, n = 9; const at = (s) => { s = ((s % per) + per) % per; if (s < 2 * hx) return [cx - hx + s, cy + ry, 0]; s -= 2 * hx; if (s < Math.PI * ry) { const a = Math.PI / 2 - s / ry; return [cx + hx + Math.cos(a) * ry, cy + Math.sin(a) * ry, a - Math.PI / 2]; } s -= Math.PI * ry; if (s < 2 * hx) return [cx + hx - s, cy - ry, Math.PI]; s -= 2 * hx; const a = -Math.PI / 2 - s / ry; return [cx - hx + Math.cos(a) * ry, cy + Math.sin(a) * ry, a - Math.PI / 2]; };
    const cars = []; for (let i = 0; i < n; i++) cars.push({ i, off: -i * 5.1, on: true, x: 0, y: 0, a: 0, vx: 0, vy: 0 });
    p.things.push({ type: 'train', at, per, cars, s: 40, r: 1.95, step(dt) { const left = cars.filter((c) => c.on).length, v = this.v = 9 + (n - left) * 1.3; this.s += v * dt; for (const c of cars) { const [x, y, a] = at(this.s + c.off); c.vx = Math.cos(a) * v; c.vy = Math.sin(a) * v; c.x = x; c.y = y; c.a = a; } },
      hit(b, S) { for (const c of cars) { if (!c.on) continue; const h = hitCircle(b, c.x, c.y, this.r, 0.6, c.vx, c.vy); if (h < 0) continue; if (c.i > 0 && h > 9) { c.on = false; S.ev('wagon', { x: c.x, y: c.y, vx: b.vx, vy: b.vy, v: h, c }); S.addScore(250, c.x, c.y, 'wagon'); S.work(1, c.x, c.y); } else if (h > 4) { S.ev('clank', { x: c.x, y: c.y, v: h }); S.addScore(30, c.x, c.y); } } } });
    p.posts.push({ x: 0, y: 0, move(q) { const c = cars[0]; q.x = c.x - Math.sin(c.a) * 3.1; q.y = c.y + Math.cos(c.a) * 3.1; } }); // the engine carries a pulley: be towed
    posts(p, [8, 20], [21, 23.5], [35, 23.5], [54, 23.5], [73, 23.5], [87, 23.5], [100, 21], [40, 17], [68, 17], [16, 16.5], [92, 16.5]); p.wins = [[28, 23.5, 3.6], [54, 23.5, 3.6], [80, 23.5, 3.6]]; p.job.need = 7; p.ease = 0.95; p.riseT = 105; return p;
  } },
  // a funnel hung from balloons: columns of rising air and kites up high; the low door is a hatch in the slope
  winds: { title: 'THE WINDS', hint: 'fly through the kites', make() {
    const p = shell({ cx: 40, W: 80, H: 47, pts: [PL(40), [0, 26], [0, 47], [80, 47], [80, 44.5], [80, 38], [80, 26], [72.5, 21.6], [66.5, 18], PR(40)], kinds: 'fwwwHwfLf', serve: [18, 38, 4, 0] }); p.hang = true;
    const F = [{ x0: 6, x1: 16, y0: 23, y1: 41, f: 74 }, { x0: 62, x1: 72, y0: 23, y1: 36, f: 64 }, { x0: 24, x1: 56, y0: 37, y1: 44, fx: 38, f: 24 }]; p.fans = F;
    p.wind = (b, dt) => { for (const f of F) if (b.x > f.x0 && b.x < f.x1 && b.y > f.y0 && b.y < f.y1) { if (b.vy < 34) b.vy += f.f * dt; if (f.fx && b.vx < 34) b.vx += f.fx * dt; } };
    p.things.push({ type: 'fans', fans: F }); for (const [x, y] of [[11, 43], [22, 29], [32, 40.5], [40, 24], [48, 40.5], [58, 29], [67, 40], [31, 17], [49, 17]]) p.things.push(charm(x, y)); posts(p, [20, 36], [32, 32], [48, 32], [60, 36], [40, 43.5], [30, 21], [50, 21], [73, 33]); p.wins = [[27, 26, 4.4], [53, 26, 4.4], [40, 33, 5]]; p.job.need = 8; p.ease = 0.85; p.riseT = 95; return p;
  } },
  // a giant flower: bulbs swell with every hit until they burst; they fill the place as you play
  garden: { title: 'THE SWELLING GARDEN', hint: 'swell the bulbs until they burst', make() {
    const c = [33, 30], P = [PL(33)], rad = (d) => 25 + (d > 8 && d < 172 ? 5.5 * Math.abs(Math.sin((d - 8) / 164 * Math.PI * 5)) : 0), at = (d, r = rad(d)) => [c[0] + Math.cos(d * Math.PI / 180) * r, c[1] + Math.sin(d * Math.PI / 180) * r]; let K = 'f'; for (let d = -128; d >= -180; d -= 13) { P.push(at(d)); K += d > -150 ? 'f' : 'w'; } K = K.slice(0, -1);
    for (let d = 172; d > 60; d -= 5.467) { P.push(at(d)); K += 'w'; } for (const [d, k, r] of [[57.2, 'w', 25], [48, 'w', 30], [36.5, 'H', 30.6], [24.4, 'w', 25], [16, 'w', 30], [8, 'w', 25], [-3, 'w', 25], [-18.5, 'L', 25], [-38, 'w', 25], [-54, 'f', 25]]) { P.push(at(d, r)); K += k; } P.push(PR(33)); K += 'f';
    const p = shell({ cx: 33, W: 64, H: 61, pts: P, kinds: K, serve: [13, 34, 8, 3] }); p.petals = { x: c[0], y: c[1] };
    for (const [x, y] of [[17, 30], [24, 42], [33, 30], [42, 42], [49, 30], [33, 50]]) { const q = bumper(x, y, 1.6, 25), old = q.hit; Object.assign(q, { type: 'bulb', n: 0, on: true, base: 1.6 }); q.hit = function (b, S) { if (!this.on) return; const t = this.t; old.call(this, b, S); if (this.t === 0 && t > 0.08) { this.n += S.force; this.base = 1.6 + Math.min(4, this.n) * 0.66; if (this.n >= 5) { this.on = false; S.ev('burst', { x: this.x, y: this.y }); S.addScore(400, this.x, this.y, 'burst'); S.work(1, this.x, this.y); } } }; q.step = function (dt) { this.t += dt; this.r += (this.base - this.r) * Math.min(1, dt * 14); }; p.things.push(q); }
    posts(p, [11, 38], [20, 19.5], [25, 35], [41, 35], [46, 19.5], [55, 38], [33, 41]); p.wins = []; p.job.need = 5; p.ease = 1.1; p.riseT = 105; return p;
  } },
  // a circus tent: a wheel of pulleys that carries you up to the balloons
  ferris: { title: 'THE BIG WHEEL', hint: 'ride the wheel to the balloons', make() {
    const p = shell({ cx: 40, W: 80, H: 62, pts: [PL(40), [0, 14.5], [0, 23], [13, 28], [25, 36.5], [34, 49], [40, 62], [46, 49], [55, 36.5], [61, 32], [67, 28], [80, 23], [80, 22.6], [80, 16], [80, 14.5], PR(40)], kinds: 'fwwwwwwwHwwwLwf', serve: [5, 21, 12, 5] });
    const n = 6, cx = 40, cy = 27, r = 10.5; for (let i = 0; i < n; i++) { const a0 = i * TAU / n; p.posts.push({ x: cx + Math.cos(a0) * r, y: cy + Math.sin(a0) * r, move(q, t) { const a = a0 - t * 0.55; q.x = cx + Math.cos(a) * r; q.y = cy + Math.sin(a) * r; } }); } posts(p, [13, 21.5], [67, 21.5], [40, 47]);
    p.things.push({ type: 'ferris', x: cx, y: cy, r, hit(b, S) { const h = hitCircle(b, cx, cy, 2.4, 0.6); if (h > 5) { S.ev('clank', { x: cx, y: cy, v: h }); S.addScore(30, cx, cy); } } }); for (const [x, y] of [[6, 21], [20, 28], [33, 42], [40, 54], [47, 42], [60, 28], [74, 20], [40, 33.5]]) p.things.push(charm(x, y, 'balloon')); p.wins = [[40, 27, 12]]; p.job.need = 7; p.ease = 0.9; p.riseT = 105; return p;
  } },
  // night, a great bowl open to the sky: the drowned sun; knock it up into it
  sun: { title: 'THE DROWNED SUN', last: true, hint: 'knock the sun up into the sky', make({ day }) {
    const p = shell({ cx: 40, W: 80, H: 52, pts: [PL(40), [19, 11], [8.5, 18.5], [1.5, 29], [0, 40], [0, 52], [31, 52], [49, 52], [80, 52], [80, 48], [80, 41.4], [80, 40], [78.5, 29], [74.6, 22.9], [71.5, 18.5], [61, 11], PR(40)], kinds: 'ffffwwhwwHwwLfff', serve: [6, 36, 10, 2] }), y0 = 18.5, y1 = 46;
    p.sun = { type: 'sun', x: 40, y: y0, y0, y1, r: 5, vy: 0, t: 9, best: y0, done: false, step(dt, S) { this.t += dt; if (this.done) { this.y += (66 - this.y) * dt * 0.7; return; } if (S.mode !== 'play' && S.mode !== 'lost') return; const sink = -1 - 0.3 * day; this.vy += (-7 - this.vy * 0.9) * dt; if (this.vy < sink) this.vy = sink; this.y += this.vy * dt; const low = Math.max(y0, this.best - 6); if (this.y < low) { this.y = low; this.vy = Math.max(0, this.vy); } this.best = Math.max(this.best, this.y); const k = Math.floor((this.best - y0) / (y1 - y0) * 10 + 1e-6); while (p.job.have < k && !S.doorsOpen) S.work(1, this.x, this.y); if (this.y >= y1) this.done = true; },
      hit(b, S) { if (this.done && this.y > 54) return; const o = {}, M = 3.4 / S.force, h = hitCircle(b, this.x, this.y, this.r, 0.55, 0, this.vy, o); if (h < 0) return; this.vy = clamp(this.vy - o.ny * h * 1.55 / M, -8, 24); if (h > 5) { this.t = 0; S.ev('sun', { x: b.x, y: b.y, v: h, up: -o.ny }); S.addScore(o.ny < 0 ? 200 : 20, b.x, b.y, 'sun'); } } };
    p.things.push(p.sun); posts(p, [26, 18.5], [54, 18.5], [16, 30], [64, 30], [24, 43], [56, 43], [31, 30], [49, 30]); p.wins = [[13, 38, 4.6], [67, 38, 4.6]]; p.job.need = 10; p.ease = 0.7; p.riseT = 125; return p;
  } },
};
export const POOL = ['yard', 'mill', 'bells', 'mirror', 'ice', 'train', 'winds', 'garden', 'ferris'];
