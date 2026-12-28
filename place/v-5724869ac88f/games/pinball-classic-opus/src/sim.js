// MAMMOTH: the physics. Runs headless, fixed steps of 1/1500 s, inches and seconds.
import * as T from './table.js';
const { R, SUMMIT_Z } = T;
export const DT = 1 / 1500, G = 386.1, SLOPE = Math.sin(6.5 * Math.PI / 180), GP = 5 / 7 * G * SLOPE;
export const MAT = { // restitution at rest, how it falls with speed, grip
  metal: [0.5, 0.004, 0.02], wood: [0.45, 0.004, 0.03], rubber: [0.78, 0.006, 0.08], sling: [0.6, 0.006, 0.05], target: [0.55, 0.005, 0.05],
  guide: [0.35, 0.004, 0.005], dead: [0.22, 0.002, 0.02], stop: [0.12, 0.0, 0.02],
  crystal: [0.6, 0.005, 0.02],
  ice: [0.62, 0.006, 0.03], pop: [0.5, 0.005, 0.02], bell: [0.6, 0.004, 0.02], flip: [0.8, 0.008, 0.14],
};
export const FL = { acc: 4000, wmax: 47, back: 1500, wback: 24, eMove: 0.46 }; // the coil: rad/s^2, rad/s
const rad = (d) => d * Math.PI / 180;

export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export const TRK = Object.fromEntries(Object.entries(T.TRACKS).map(([k, t]) => [k, T.buildTrack(t)]));

export class Sim {
  constructor(seed = 1) {
    this.rng = mulberry(seed); this.time = 0; this.acc = 0; this.balls = []; this.ev = []; this.nid = 1;
    this.input = { l: false, r: false }; this.dead = false; // dead: flippers off (tilt)
    this.flip = T.FLIPPERS.map((f) => ({ ...f, rest: rad(f.rest), up: rad(f.up), a: rad(f.rest), w: 0, held: false, endT: -9, moveT: -9 }));
    this.segs = T.SEGS.map((s) => { const dx = s.x2 - s.x1, dy = s.y2 - s.y1, l = Math.hypot(dx, dy); return { ...s, active: s.active !== false, dx: dx / l, dy: dy / l, l, hitT: -9 }; });
    this.posts = T.POSTS.map((p) => ({ ...p, hitT: -9 })); this.arcs = T.ARCS.map((a) => ({ ...a, r0: rad(a.a0), r1: rad(a.a1) }));
    this.seg = Object.fromEntries(this.segs.filter((s) => s.id).map((s) => [s.id, s])); this.post = Object.fromEntries(this.posts.filter((s) => s.id).map((s) => [s.id, s]));
    this.cat = { x: 7.45, on: false, dir: 1, v: 0 }; // the sabre-tooth slides along the front in its mode
    this.sens = T.SENSORS.map((s) => ({ ...s, in: new Set() }));
    this.grid = [this.mkGrid(0), this.mkGrid(1), this.mkGrid(2)];
    this.trunk = { mode: 'idle', t: 0, ball: null, x: T.GRAB.x, y: T.GRAB.y, z: 3 }; // what the big toy is doing
    this.frozen = null; // { t }: the ice has taken the table (rules.js, iceTakes): nothing moves, nothing can be touched
    this.want = 'ice'; // what the mammoth does with a ball: ice | grab
    this.scoopHold = null; this.cave = null; this.kickback = { outL: false, outR: false }; this.nudgeV = [0, 0]; this.quiet = 0; this.wind = 0;
  }
  mkGrid(layer) {
    const g = [], nx = 25, ny = 50, box = (x0, y0, x1, y1, o) => { for (let i = Math.max(0, Math.floor(x0 + 1 - 0.75)); i <= Math.min(nx - 1, Math.floor(x1 + 1 + 0.75)); i++) for (let j = Math.max(0, Math.floor(y0 - 0.75)); j <= Math.min(ny - 1, Math.floor(y1 + 0.75)); j++) (g[i + j * nx] ||= []).push(o); };
    for (const s of this.segs) if (s.layer === layer) {
      const n = Math.max(1, Math.ceil(s.l)); const seen = new Set();
      for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, X = (u) => s.x1 + (s.x2 - s.x1) * u, Y = (u) => s.y1 + (s.y2 - s.y1) * u; const cells = []; const tmp = g; void tmp; box(Math.min(X(a), X(b)), Math.min(Y(a), Y(b)), Math.max(X(a), X(b)), Math.max(Y(a), Y(b)), s); void cells; void seen; }
    }
    for (const p of this.posts) if (p.layer === layer) box(p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r, p);
    for (let i = 0; i < g.length; i++) if (g[i]) g[i] = [...new Set(g[i])];
    return g;
  }
  emit(t, o = {}) { this.ev.push({ t, time: this.time, ...o }); }
  addBall(x, y, vx = 0, vy = 0, layer = 0, z = 0) { const b = { id: this.nid++, x, y, z, vx, vy, vz: 0, layer, tr: null, air: false, held: false, out: false, spin: [0, 0], still: 0, last: [], t0: this.time }; this.balls.push(b); return b; }
  laneBall(auto = false) { const b = this.addBall(22.25, 5.95); b.lane = true; b.auto = auto; b.autoT = 0; this.emit('served', { ball: b }); return b; }
  plunge(p) { if (this.frozen) return false; for (const b of this.balls) if (b.lane && b.y < 7.2 && Math.abs(b.vy) < 6) { b.vy = 52 + 66 * p; b.vx = (this.rng() - 0.5) * 0.6; b.fired = true; this.emit('plunge', { p, x: b.x, y: b.y }); return true; } return false; }
  get inPlay() { return this.balls.length; }
  bump(side) { if (this.frozen) return; for (const b of this.balls) if (!b.held && !b.tr && !b.air && b.layer === 0 && !b.lane) { b.vx -= side * (b.y < 13 ? 0 : 7); b.vy += 2; } this.emit('nudge', { dx: -side * 7, dy: 2 }); } // somebody shoved the machine from that side (the place): about half his own nudge, still less down at the flippers
  nudge(dx, dy) { if (this.frozen) return; for (const b of this.balls) if (!b.held && !b.tr && !b.air && b.layer === 0 && !b.lane) { b.vx += dx; b.vy += dy; } this.emit('nudge', { dx, dy }); }

  step(dt) { if (this.frozen) return; this.acc += dt; let n = 0; while (this.acc >= DT - 1e-9 && n < 400) { this.sub(DT); this.acc -= DT; n++; } }

  sub(h) {
    this.time += h;
    for (const f of this.flip) this.flipStep(f, h);
    if (this.raise && this.raise.length && this.time > this.raise[0][1]) { const [g] = this.raise.shift(); g.active = true; this.emit('raise', { id: g.id }); }
    this.catStep(h); this.trunkStep(h); this.scoopStep(h);
    for (const b of this.balls) if (!b.held) { if (b.tr) this.trackStep(b, h); else if (b.air) this.airStep(b, h); else this.ballStep(b, h); }
    for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) this.pair(this.balls[i], this.balls[j]);
    for (let i = this.balls.length - 1; i >= 0; i--) if (this.balls[i].out) this.balls.splice(i, 1);
  }
  flipStep(f, h) {
    const on = !this.dead && (f.side === 'l' ? this.input.l : this.input.r);
    if (on !== f.held) { f.held = on; this.emit(on ? 'flipUp' : 'flipDown', { id: f.id, x: f.x, y: f.y, layer: f.layer }); }
    const d = f.dir, lo = f.rest * d, hi = f.up * d; // work in a frame where up is positive
    let a = f.a * d, w = f.w * d;
    if (on) w = Math.min(FL.wmax, w + FL.acc * h); else w = Math.max(-FL.wback, w - FL.back * h);
    a += w * h;
    if (a >= hi) { if (w > 5) { f.endT = this.time; this.emit('flipStop', { id: f.id }); } a = hi; w = 0; } if (a <= lo) { a = lo; w = 0; }
    f.a = a * d; f.w = w * d;
  }
  bounce(b, nx, ny, e, mu, svx = 0, svy = 0) { // reflect off a surface moving at sv; returns the hit speed
    const rx = b.vx - svx, ry = b.vy - svy, vn = rx * nx + ry * ny; if (vn >= 0) return 0;
    const j = -(1 + e) * vn; b.vx += j * nx; b.vy += j * ny;
    const tx = -ny, ty = nx, vt = rx * tx + ry * ty, f = Math.max(-mu * j, Math.min(mu * j, -vt * 2 / 7)); b.vx += f * tx; b.vy += f * ty;
    return -vn;
  }
  ballStep(b, h) {
    b.vy -= GP * h; if (this.wind && b.layer === 0 && b.y > 13) b.vx += this.wind * h; const dr = 1 - 0.06 * h; b.vx *= dr; b.vy *= dr;
    b.x += b.vx * h; b.y += b.vy * h;
    if (b.z > 0 || b.vz) { b.vz -= G * h; b.z += b.vz * h; if (b.z <= 0) { b.z = 0; if (b.vz < -12) { this.emit('land', { x: b.x, y: b.y, v: -b.vz, layer: b.layer }); b.vz *= -0.32; } else b.vz = 0; } }
    const cell = this.grid[b.layer][Math.floor(b.x + 1) + Math.floor(b.y) * 25];
    if (cell) for (const o of cell) if (o.dx !== undefined) this.hitSeg(b, o); else this.hitPost(b, o);
    for (const a of this.arcs) if (a.layer === b.layer) this.hitArc(b, a);
    for (const f of this.flip) if (f.layer === b.layer) this.hitFlip(b, f, h);
    if (this.cat.on && b.layer === 0) this.hitCat(b);
    const sp = Math.hypot(b.vx, b.vy); if (sp > 260) { b.vx *= 260 / sp; b.vy *= 260 / sp; }
    this.zones(b, h, sp);
  }
  zones(b, h, sp) {
    for (const s of this.sens) if (s.layer === b.layer) {
      const d2 = (b.x - s.x) ** 2 + (b.y - s.y) ** 2, inn = s.in.has(b.id);
      if (!inn && d2 < s.r * s.r) { s.in.add(b.id); b.last.push([s.id, this.time]); if (b.last.length > 8) b.last.shift(); this.emit('sensor', { id: s.id, ball: b, up: b.vy > 0, v: sp }); if (this.kickback[s.id] && b.vy < 0) { this.kickback[s.id] = false; b.vy = 112; b.vx = 0; b.x = s.x; this.emit('kickback', { id: s.id, x: b.x, y: b.y }); } } else if (inn && d2 > (s.r + 0.25) ** 2) s.in.delete(b.id);
    }
    if (b.layer === 0) {
      // ramp mouths
      for (const k of ['L', 'R']) { const t = TRK[k], m = t.mouth, dx = m.bx - m.ax, dy = m.by - m.ay, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, nx = -uy, ny = ux; const px = b.x - m.ax, py = b.y - m.ay, along = px * ux + py * uy, out = px * nx + py * ny; if (along > 0.3 && along < l - 0.3 && out > 0 && out < 0.6 && b.vx * nx + b.vy * ny > 0) { b.tr = { k, s: out, u: -(along - l / 2), vs: b.vx * nx + b.vy * ny, vu: -(b.vx * ux + b.vy * uy), top: false }; this.emit('rampIn', { k, v: b.tr.vs, ball: b }); return; } }
      // the mammoth's trunk
      if (this.want === 'grab' && this.trunk.mode === 'idle' && Math.hypot(b.x - T.GRAB.x, b.y - T.GRAB.y) < 1.15 && b.y > 25.9) { b.held = true; b.vx = b.vy = 0; this.trunk.mode = 'grab'; this.trunk.t = 0; this.trunk.ball = b; this.trunk.from = [b.x, b.y, b.z]; this.emit('grab', { ball: b, x: b.x, y: b.y }); return; }
      if (Math.hypot(b.x - T.SCOOP.x, b.y - T.SCOOP.y) < T.SCOOP.r && !this.scoopHold && b.y > 29.3 && this.time > (b.noScoop || 0)) { b.held = true; b.vx = b.vy = 0; b.x = T.SCOOP.x; b.y = T.SCOOP.y; this.scoopHold = { ball: b, t: 0, hold: 1.0 }; this.emit('scoop', { ball: b, x: b.x, y: b.y }); return; }
      if (b.y < 3.6) { b.out = true; this.emit('drain', { ball: b, x: b.x, y: b.y, how: this.drainKind(b) }); return; }
      if (b.lane) { if (b.y > 38) { b.lane = false; this.emit('launched', { ball: b }); } else if (b.auto && b.y < 6.4 && Math.abs(b.vy) < 3) { b.autoT += h; if (b.autoT > 0.55) { b.autoT = 0; this.plunge(0.92); } } }
      else if (b.x > 21.6 && b.y < 30 && Math.abs(b.vy) < 3) b.lane = true;
    } else if (b.layer === 2) { if (b.y < 14.4 || (b.y > 23.3 && Math.abs(b.x - T.HEART.x) < 0.8 && !this.seg.heartGate.active)) { const won = b.y > 20; b.held = true; b.vx = b.vy = 0; this.emit('caveOut', { ball: b, won, x: b.x, y: b.y }); this.cave = { t: 0, ball: b, out: true, won }; } } else if (b.y < 34.6) { b.tr = { k: 'S', s: 0.2, u: Math.max(-0.3, Math.min(0.3, 4.6 - b.x)), vs: 8, vu: 0 }; b.layer = 0; this.emit('summitOut', { ball: b }); return; }
    // ball search
    if (!b.lane) { if (Math.hypot(b.x - (b.ax ?? 99), b.y - (b.ay ?? 99)) > 0.7) { b.ax = b.x; b.ay = b.y; b.an = 0; } else if ((b.an += h) > 5 && !this.flip.some((f) => f.held && f.layer === b.layer)) { b.an = 0; const a = this.rng() * 6.28; b.x += Math.cos(a) * 0.3; b.y += 0.3; b.vx = Math.cos(a) * 45; b.vy = 45; this.emit('search', { x: b.x, y: b.y, layer: b.layer }); } }
    if (sp < 1.5 && !b.lane) { b.still += h; const cradled = (b.y < 10 || (b.layer === 2 && b.y < 19)) && this.flip.some((f) => f.held && f.layer === b.layer); if (b.still > (cradled ? 1e9 : 2.5)) { b.still = 0; b.vx += (this.rng() - 0.5) * 50; b.vy += 20 + this.rng() * 30; this.emit('search', { x: b.x, y: b.y, layer: b.layer }); } } else b.still = 0;
  }
  drainKind(b) { const l = b.last.filter((e) => e[0].startsWith('out')).pop(); return l && this.time - l[1] < 1.4 && Math.abs(b.x - T.CX) > 3.5 ? l[0] : 'mid'; }
  hitSeg(b, s) {
    if (!s.active) return;
    let px = b.x - s.x1, py = b.y - s.y1; const t = Math.max(0, Math.min(s.l, px * s.dx + py * s.dy)); px -= s.dx * t; py -= s.dy * t;
    const d = Math.hypot(px, py); if (d >= R || d < 1e-6) return;
    let nx = px / d, ny = py / d;
    if (s.gate) { // one way: a ball that comes from behind lifts it and goes through; from the front it is a wall
      if (px * s.gate[0] + py * s.gate[1] < 0 && !(s.fast && b.thru !== s && b.vx * s.gate[0] + b.vy * s.gate[1] < s.fast)) { if (b.vx * s.gate[0] + b.vy * s.gate[1] > 3 && this.time - s.hitT > 0.2) { s.hitT = this.time; if (s.show === 'gate') this.emit('gate', { id: s.id, x: b.x, y: b.y }); } b.thru = s; b.thruT = this.time; return; }
      else if (b.thru === s && this.time - b.thruT < 0.004 && b.vx * s.gate[0] + b.vy * s.gate[1] > 0) { b.thruT = this.time; return; }
    }
    b.x = b.x + nx * (R - d); b.y = b.y + ny * (R - d);
    const m = MAT[s.mat], vn = -(b.vx * nx + b.vy * ny); if (vn <= 0) return;
    let v = this.bounce(b, nx, ny, m[0] / (1 + m[1] * vn), m[2]);
    if (s.kick && v > 7 && t > 0.7 && t < s.l - 0.7) { const q = s.kick * (0.82 + this.rng() * 0.36), an = (this.rng() - 0.5) * 0.28, c = Math.cos(an), k = Math.sin(an); b.vx += (nx * c - ny * k) * q; b.vy += (nx * k + ny * c) * q; s.hitT = this.time; this.emit('sling', { id: s.id, x: b.x, y: b.y }); return; }
    if (s.mat === 'target' && v > 9 && this.time - s.hitT > 0.12) { s.hitT = this.time; if (s.drop) s.active = false; this.emit('target', { id: s.id, x: b.x, y: b.y, v, ball: b }); }
    else if (s.mat === 'ice' && v > 14 && this.time - s.hitT > 0.25) { s.hitT = this.time; this.emit('ice', { x: b.x, y: b.y, v, ball: b }); }
    else if (v > 5) this.emit('hit', { mat: s.mat, x: b.x, y: b.y, v, layer: b.layer });
  }
  hitPost(b, p) {
    const px = b.x - p.x, py = b.y - p.y, d = Math.hypot(px, py), q = R + p.r; if (d >= q || d < 1e-6) return;
    const nx = px / d, ny = py / d; b.x = p.x + nx * q; b.y = p.y + ny * q;
    const m = MAT[p.mat], vn = -(b.vx * nx + b.vy * ny); if (vn <= 0 && p.mat !== 'pop') return;
    const v = this.bounce(b, nx, ny, m[0] / (1 + m[1] * Math.max(0, vn)), m[2]);
    if (p.kick && this.time - p.hitT > 0.03) { const a = (this.rng() - 0.5) * 0.12, c = Math.cos(a), s = Math.sin(a); b.vx += (nx * c - ny * s) * p.kick; b.vy += (nx * s + ny * c) * p.kick; p.hitT = this.time; this.emit(p.mat, { id: p.id, x: b.x, y: b.y, v, ball: b }); } else if (v > 5) this.emit('hit', { mat: p.mat, x: b.x, y: b.y, v, layer: b.layer });
  }
  hitArc(b, a) {
    const px = b.x - a.x, py = b.y - a.y, d = Math.hypot(px, py), g = d - a.r; if (Math.abs(g) >= R || d < 1) return;
    let th = Math.atan2(py, px); if (th < -0.2) th += 2 * Math.PI; if (th < a.r0 || th > a.r1) return;
    const s = g < 0 ? -1 : 1, nx = px / d * s, ny = py / d * s, q = a.r + s * R; b.x = a.x + px / d * q; b.y = a.y + py / d * q;
    const m = MAT[a.mat], vn = -(b.vx * nx + b.vy * ny); if (vn > 0) { const v = this.bounce(b, nx, ny, vn < 40 ? 0.12 : m[0] / (1 + m[1] * vn), 0.004); if (v > 9) this.emit('hit', { mat: a.mat, x: b.x, y: b.y, v, layer: b.layer }); }
  }
  hitFlip(b, f, h) { // uneven capsule from the pivot to the tip
    const c = Math.cos(f.a), s = Math.sin(f.a), px = b.x - f.x, py = b.y - f.y; if (px * px + py * py > (f.len + 1.2) ** 2) return;
    const lx = px * c + py * s, ly0 = -px * s + py * c, sg = ly0 >= 0 ? 1 : -1, ly = Math.abs(ly0);
    const k = (f.r0 - f.r1) / f.len, a = Math.sqrt(1 - k * k); // sloped side
    let nx, ny, d; const m = lx * a - ly * k; void m; const t = lx + ly * k / a; // foot on the axis
    if (t <= 0) { const q = Math.hypot(lx, ly); d = q - f.r0; nx = lx / q; ny = ly / q; } else if (t >= f.len) { const q = Math.hypot(lx - f.len, ly); d = q - f.r1; nx = (lx - f.len) / q; ny = ly / q; } else { nx = k; ny = a; d = lx * k + ly * a - f.r0; }
    if (d >= R) return; ny *= sg;
    const wx = nx * c - ny * s, wy = nx * s + ny * c; b.x += wx * (R - d); b.y += wy * (R - d);
    const cx = b.x - wx * R - f.x, cy = b.y - wy * R - f.y, svx = -f.w * cy, svy = f.w * cx, vn = -((b.vx - svx) * wx + (b.vy - svy) * wy); if (vn <= 0) return;
    const mt = MAT.flip; let e = vn < 6 ? 0 : mt[0] / (1 + mt[1] * vn);
    const fresh = this.time - f.endT; if (f.w === 0 && f.held && fresh < 0.024 && vn > 20) { e *= 0.12; if (f.layer === 0) this.emit('liveCatch', { x: b.x, y: b.y }); } // the flipper gives as it lands on its stop: a live catch
    else if (f.w * f.dir < -2) e *= 0.35; // drop catch
    const v = this.bounce(b, wx, wy, f.w * f.dir > 2 ? e * FL.eMove : e, mt[2], svx, svy); f.moveT = this.time;
    b.lastFlip = f.id; b.lastFlipT = this.time;
    if (v > 6) this.emit('flipHit', { id: f.id, x: b.x, y: b.y, v, moving: f.w * f.dir > 2, layer: f.layer, ball: b });
  }
  // ---- the sabre-tooth: a target 1.7 wide sliding across the front
  catStep(h) { const c = this.cat; if (c.on) { c.x += c.dir * c.v * h; if (c.x > 13.9) { c.x = 13.9; c.dir = -1; } if (c.x < 7.45) { c.x = 7.45; c.dir = 1; } } else if (Math.abs(c.x - 7.45) > 0.05) c.x += Math.sign(7.45 - c.x) * 6 * h; }
  catY(x) { return 25.35 + Math.abs(x - T.CX) * 0.3; }
  hitCat(b) {
    const c = this.cat, y = this.catY(c.x), hw = 0.95, dx = b.x - Math.max(c.x - hw, Math.min(c.x + hw, b.x)), dy = b.y - y, d = Math.hypot(dx, dy), q = R + 0.2; if (d >= q || d < 1e-6) return;
    const nx = dx / d, ny = dy / d; b.x += nx * (q - d); b.y += ny * (q - d); const v = this.bounce(b, nx, ny, 0.5, 0.05, c.dir * c.v, 0);
    if (v > 12 && this.time - (c.hitT || -9) > 0.3) { c.hitT = this.time; this.emit('catHit', { x: b.x, y: b.y, v, ball: b }); }
  }
  // ---- ramps and rails: the ball lives along the track (s) and across it (u)
  trackStep(b, h) {
    const q = b.tr, t = TRK[q.k], i = Math.max(0, Math.min(t.N, Math.round(q.s / t.ds))), hw = Math.max(0.02, t.q[i][3]), rail = hw < 0.1;
    q.vs += (-5 / 7 * G * t.dh[i]) * h; q.vs *= 1 - (rail ? t.kr : t.k) * h; if (rail && q.vs > 36) q.vs *= 1 - 2.5 * h;
    const pull = 5 / 7 * G * SLOPE * (-t.tx[i]); // the table's slope felt across the ramp (u is to the left of travel)
    q.vu += (-q.vs * q.vs * t.kap[i] + pull) * h; q.vu *= 1 - 1.5 * h; q.u += q.vu * h; q.s += q.vs * h;
    if (q.u > hw) { q.u = hw; if (q.vu > 6 && !rail) this.emit('rampWall', { v: q.vu, x: b.x, y: b.y }); q.vu *= -0.35; } else if (q.u < -hw) { q.u = -hw; if (q.vu < -6 && !rail) this.emit('rampWall', { v: -q.vu, x: b.x, y: b.y }); q.vu *= -0.35; }
    const P = t.q[Math.max(0, Math.min(t.N, Math.round(q.s / t.ds)))]; b.x = P[0] - t.ty[i] * q.u; b.y = P[1] + t.tx[i] * q.u; b.z = P[2]; b.vx = t.tx[i] * q.vs; b.vy = t.ty[i] * q.vs;
    if (!q.top && q.k !== 'S' && b.z > 3.9) { q.top = true; this.emit('ramp', { k: q.k, ball: b, x: b.x, y: b.y }); }
    if (q.s < 0) { const m = t.mouth; if (!m) { q.s = 0; q.vs = 5; return; } const l = Math.hypot(m.bx - m.ax, m.by - m.ay), ux = (m.bx - m.ax) / l, uy = (m.by - m.ay) / l; b.tr = null; b.z = 0; b.vz = 0; b.x -= -uy * 0.02; b.y -= ux * 0.02; b.vx = uy * -q.vs * 1 - 0; b.vy = -ux * -q.vs; if (b.vy > 0) { b.vy = -b.vy; b.vx = -b.vx; } this.emit('rampBack', { k: q.k }); } else if (q.s >= t.len) { b.tr = null; b.vz = 0; b.vx *= 0.55; b.vy *= 0.55; /* the hook at the end of the wires */ this.emit('railEnd', { k: q.k, x: b.x, y: b.y, ball: b }); }
    b.still = 0;
  }
  airStep(b, h) { // thrown: only gravity until it meets the floor it was thrown at
    b.vz -= G * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; const fz = T.LZ[b.airTo];
    if (b.vz < 0 && b.z <= fz) { b.air = false; b.layer = b.airTo; b.z = 0; b.vx *= 0.35; b.vy *= 0.35; b.vz = Math.min(40, -b.vz * 0.3); this.emit('thrownLand', { layer: b.layer, x: b.x, y: b.y, ball: b }); }
  }
  // ---- the trunk: takes the ball, lifts it, and swallows or throws it. rules.js answers 'grab' by setting trunk.plan
  trunkStep(h) {
    const k = this.trunk; if (k.mode === 'idle') return; k.t += h; const b = k.ball, ease = (u) => u * u * (3 - 2 * u), mix = (a, c, u) => a + (c - a) * u;
    if (k.mode === 'grab') { // 0-0.35 curl round it, 0.35-1.15 lift
      const u = ease(Math.max(0, Math.min(1, (k.t - 0.35) / 0.8))), m = k.plan === 'swallow' ? [10.75, 28.6, 5.0] : [10.75, 25.6, 9.6];
      b.x = mix(k.from[0], m[0], u); b.y = mix(k.from[1], m[1], u) - Math.sin(u * Math.PI) * 1.6; b.z = mix(k.from[2], m[2], u) + Math.sin(u * Math.PI) * 0.6; k.x = b.x; k.y = b.y; k.z = b.z;
      if (k.t > 1.2) { if (k.plan === 'swallow') { this.balls.splice(this.balls.indexOf(b), 1); this.emit('swallow', { x: b.x, y: b.y }); k.mode = 'back'; k.t = 0; k.ball = null; } else { k.mode = 'wind'; k.t = 0; } }
    } else if (k.mode === 'wind') { const u = ease(Math.min(1, k.t / 0.45)); b.y = 25.6 - 1.9 * u; b.z = 9.6 - 1.4 * u; k.x = b.x; k.y = b.y; k.z = b.z; // swing back towards the player, then throw
      if (k.t > 0.55) { const tx = 4.6 + (this.rng() - 0.5) * 1.6, ty = 40.4, tt = 0.42; b.held = false; b.air = true; b.airTo = 1; b.vx = (tx - b.x) / tt; b.vy = (ty - b.y) / tt; b.vz = (SUMMIT_Z - b.z + 0.5 * G * tt * tt) / tt; this.emit('throw', { x: b.x, y: b.y, ball: b }); k.mode = 'back'; k.t = 0; k.ball = null; }
    } else if (k.mode === 'back') { if (k.t > 0.6) k.mode = 'idle'; }
  }
  spit(n, gap = 0.45) { this.spitQ = { n, t: 0, gap, i: 0 }; }
  scoopStep(h) {
    const s = this.scoopHold; if (s) { s.t += h; if (s.dig) { if (s.t > 0.7) { this.scoopHold = null; this.cave = { t: 0, ball: s.ball }; this.emit('caveOpen', {}); } } else if (s.t > s.hold && !s.wait) { const b = s.ball; b.held = false; b.noScoop = this.time + 0.8; b.y = 29.4; b.x = 13.75; b.vx = -4.6 + (this.rng() - 0.5) * 1.2; b.vy = -44; this.scoopHold = null; this.emit('scoopOut', { x: b.x, y: b.y }); } }
    const c = this.cave; if (c) { c.t += h; const b = c.ball; // the way down, and the way back up through base camp's hole
      if (!c.out) { if (c.t > 1.9) { b.held = false; b.layer = 2; b.x = 10.0 + this.rng() * 1.5; b.y = 19.2; b.z = 3; b.vx = (this.rng() - 0.5) * 16; b.vy = 14; b.vz = 0; this.cave = null; this.emit('caveIn', { ball: b }); } }
      else if (c.t > (c.won ? T.SHOWN.up : 1.4)) { b.layer = 0; b.z = 0; b.x = T.SCOOP.x; b.y = T.SCOOP.y; this.cave = null; this.scoopHold = { ball: b, t: 0, hold: 0.5 }; this.emit('caveUp', { ball: b }); } }
    const q = this.spitQ; if (q) { q.t += h; if (q.t > q.gap) { q.t = 0; const sd = q.i % 2 ? 1 : -1, b = this.addBall(10.75, 26.9); b.air = true; b.airTo = 0; b.z = 5; b.vx = sd * (13 + this.rng() * 5); b.vy = -(16 + this.rng() * 8); b.vz = 40; q.i++; this.emit('spit', { x: b.x, y: b.y, i: q.i }); if (q.i >= q.n) this.spitQ = null; } }
  }
  pair(a, b) {
    if (a.held || b.held) return;
    if (a.tr || b.tr) { if (a.tr && b.tr && a.tr.k === b.tr.k) { const d = b.tr.s - a.tr.s; if (Math.abs(d) < 2 * R) { const s = Math.sign(d) || 1, o = (2 * R - Math.abs(d)) / 2; a.tr.s -= s * o; b.tr.s += s * o; const rel = (b.tr.vs - a.tr.vs) * s; if (rel < 0) { const m = (a.tr.vs + b.tr.vs) / 2, k = -rel * 0.4 * s; a.tr.vs = m - k; b.tr.vs = m + k; } } } return; }
    if (a.air || b.air || a.layer !== b.layer || Math.abs(a.z - b.z) > 0.9) return;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= 2 * R || d < 1e-6) return;
    const nx = dx / d, ny = dy / d, o = (2 * R - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
    const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const j = -v * 0.96; a.vx -= nx * j; a.vy -= ny * j; b.vx += nx * j; b.vy += ny * j; if (-v > 5) this.emit('clack', { x: a.x, y: a.y, v: -v }); }
  }
}
