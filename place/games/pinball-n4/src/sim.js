// ELSEWHERE: the rules and the physics. Fixed steps, no browser, no picture.
// One law: a place shows one of two worlds, and what shows is what is solid.
import { W, H, UPPER, UPLEN, WORLDS, RIVER_SPEED, clearance, sealed, stage, rng } from './worlds.js';
export { W, H };
export const DT = 1 / 480, R = 0.42, G = 19, VMAX = 36;
export const FL = { x: 2.9, y: 2.5, len: 2.55, r: 0.2, rest: -0.49, up: 0.52, om: 17 };
export const SR = 0.72;
// a window held still heals over: it wants a hand that moves
export const HEAL = { hold: 2.6, time: 2.2, min: 0.5, move: 2.2 };
export const PIN = { life: 18, any: 32 };
// a ball lost this soon after it dropped comes back once
export const SAVE = 14;
export const NEST = { r: 1.95, drag: 9, time: 1.7 };
// in the later worlds a star nobody reaches for this long slides out into the open
export const LOOSE = { first: 60, next: 30 };
export const CURTAIN = 400, PIE = { om: 0.2 };
export const GUARD = { x: 0, y: 4.75, r: 0.42, back: 7 };
const FLOOR = [[-W, 7.3], [-3.05, 2.72]];

// flatten every world into segments and circles, with boxes for a quick no
const SOLID = WORLDS.map((prims) => {
  const segs = [], circ = [], rivers = [], rot = [];
  prims.forEach((p, id) => {
    if (p.t === 'wall') for (let i = 0; i < p.pts.length - 1; i++) segs.push(mkSeg(p.pts[i], p.pts[i + 1], p.r, p, id));
    else if (p.t === 'bump' || p.t === 'pop' || p.t === 'gear') circ.push({ ...p, id });
    else if (p.t === 'river') { let a = 0; const seg = []; for (let i = 0; i < p.pts.length - 1; i++) { const [x0, y0] = p.pts[i], [x1, y1] = p.pts[i + 1], l = Math.hypot(x1 - x0, y1 - y0); seg.push({ x0, y0, dx: (x1 - x0) / l, dy: (y1 - y0) / l, l, a }); a += l; } rivers.push({ ...p, id, seg, total: a }); }
    else if (p.t === 'rotor') rot.push({ ...p, id });
  });
  return { segs, circ, rivers, rot };
});
export { SOLID };
function mkSeg(a, b, r, p, id) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), m = r + R + 0.02;
  return { x: a[0], y: a[1], dx: dx / l, dy: dy / l, l, r, e: p.e, kick: p.kick, id, x0: Math.min(a[0], b[0]) - m, x1: Math.max(a[0], b[0]) + m, y0: Math.min(a[1], b[1]) - m, y1: Math.max(a[1], b[1]) + m };
}
const FR = { e: 0.45, kick: 0 };
const frame = [mkSeg([-W, 0], [-W, H], 0, FR, -1), mkSeg([W, 0], [W, H], 0, FR, -1), mkSeg(FLOOR[0], FLOOR[1], 0.12, { e: 0.3, kick: 0 }, -1), mkSeg([W, 7.3], [3.05, 2.72], 0.12, { e: 0.3, kick: 0 }, -1), mkSeg([-2.95, 2.2], [-2.95, -3], 0.05, FR, -1), mkSeg([2.95, 2.2], [2.95, -3], 0.05, FR, -1)];
const frameTop = [mkSeg([-W, H], [W, H], 0, FR, -1)];
const frameUp = [mkSeg([-W, H - 7.3], [-3.05, H - 2.72], 0.12, { e: 0.3, kick: 0 }, -1), mkSeg([W, H - 7.3], [3.05, H - 2.72], 0.12, { e: 0.3, kick: 0 }, -1), mkSeg([-2.95, H - 2.2], [-2.95, H + 3], 0.05, FR, -1), mkSeg([2.95, H - 2.2], [2.95, H + 3], 0.05, FR, -1)];
const BREAKS = [];

export class Sim {
  constructor(seed = 1, o = {}) {
    this.rand = rng(seed); this.seed = seed; this.t = 0; this.acc = 0; this.ev = []; this.quiet = !!o.quiet;
    this.score = 0; this.balls = 3; this.over = false; this.lost = []; this.flips = 0; this.seedsGot = 0; this.best = 1;
    this.keys = [false, false]; this.fl = [mkFl(-1, 1), mkFl(1, 1), mkFl(-1, -1), mkFl(1, -1), ...UPPER.map((u) => ({ ...mkFl(u.side, 1), x: u.x, y: u.y, wd: u.w, len: UPLEN, k: 0.86 }))];
    this.hand = { x: 0, y: 11, r: 0, w: 1, vx: 0, vy: 0 }; this.pins = []; this.burst = null;
    this.ball = { x: 0, y: 18, vx: 0, vy: 0, live: false, px: 0, py: 18, slow: 0 };
    this.popT = WORLDS.map((w) => w.map(() => 0));
    this.threads = 0; this.threadT = 0; this.lastW = 0; this.guardT = 0; this.phase = 0; this.saves = 0;
    this.setStage(o.stage ?? 0); this.hand.r = this.handR(); this.build();
  }
  setStage(n) { this.n = n; const st = stage(n, this.seed); this.st = st; this.outer = st.outer; this.inner = st.inner; this.hand.w = st.inner; this.seeds = st.seeds; this.got = 0; this.pins = []; this.guardT = 0; this.mode = st.mode || ''; this.build(); }
  loosen() {
    this.looseT = this.t; const l = this.seeds.filter((q) => q.hp > 0 && !q.to); if (!l.length) return; const q = l.reduce((a, b) => (b.y + b.max * 3 > a.y + a.max * 3 ? b : a)); let best = [0, 9], bs = -1;
    for (let i = 0; i < 300; i++) { const x = (this.rand() * 2 - 1) * 5, y = 7.6 + this.rand() * 4; if (sealed(q.w, x, y)) continue; const c = Math.min(clearance(q.w, x, y) - 0.7, this.outer === 6 ? 9 : clearance(this.outer, x, y), ...this.seeds.filter((o) => o !== q && o.hp > 0).map((o) => Math.hypot(o.x - x, o.y - y) - 2), 1.2); if (c > bs) { bs = c; best = [x, y]; } }
    q.to = best; q.hp = q.max = 1; q.hard = 0; this.emit('loose', { x: q.x, y: q.y });
  }
  handR() { return (this.mode === 'ring' ? 1.35 : this.mode === 'twin' ? 0.9 : 1) * 2.45 + 1.5 * (this.got / Math.max(1, this.seeds.length)) + Math.max(0, Math.min(1, (this.t - (this.starT || 0) - 45) / 60)); /* a long wait for a star widens it */ }
  // every window, the top one first; all of them are circles, even the curtain (a very big one)
  build() {
    const h = this.hand, a = this.wins || (this.wins = []); a.length = 0;
    if (this.mode === 'ring' && h.r > 1.6) a.push({ x: h.x, y: h.y, r: h.r * 0.5, w: this.outer, hole: 1 });
    if (this.mode === 'split') { const open = Math.min(1, h.r / 2), off = (this.heal || 0) * 9 + (1 - open) * 30; a.push({ x: h.x + off + CURTAIN, y: 10, r: CURTAIN, w: h.w, hand: 1 }); }
    else a.push(h);
    if (this.mode === 'twin') a.push({ x: -h.x, y: h.y, r: h.r, w: h.w, twin: 1 });
    for (const p of this.pins) a.push(p); if (this.burst) a.push(this.burst);
  }
  get windows() { return this.wins; }
  pieAt(x, y) { let a = Math.atan2(y - 10, x) + this.t * PIE.om; a = (a / 6.283185307 % 1 + 1) % 1; return Math.min(4, Math.floor(a * 5)); }
  outAt(w, x, y) { return w === 6 ? this.pieAt(x, y) : w; }
  worldAt(x, y) {
    for (const q of this.wins) { const dx = x - q.x, dy = y - q.y; if (dx * dx + dy * dy < q.r * q.r) return this.outAt(q.w, x, y); }
    return this.outAt(this.outer, x, y);
  }
  inWindow(x, y) { for (const q of this.wins) { if ((x - q.x) ** 2 + (y - q.y) ** 2 < q.r * q.r) return !q.hole && q !== this.burst; } return false; }
  emit(type, o) { if (!this.quiet) this.ev.push({ type, ...o }); }
  // --- his inputs
  key(side, down) { if (down && !this.keys[side]) { this.flips++; this.emit('flip', { side }); } else if (!down && this.keys[side]) this.emit('unflip', { side }); this.keys[side] = down; }
  aim(x, y) { this.hand.tx = Math.max(-W, Math.min(W, x)); this.hand.ty = Math.max(0, Math.min(H, y)); }
  click() { if (this.over) return; if (!this.ball.live) return this.serve(); this.drop(); }
  serve() {
    if (this.over || this.ball.live) return; const b = this.ball; b.live = true; b.vx = 0; b.vy = 0; b.y = b.py = this.outer === 4 ? 13 : 18.9; b.x = b.px = this.serveX(); this.lastW = this.worldAt(b.x, b.y); this.threads = 0; this.phase = 0; b.slow = 0; b.kicks = 0;
    this.touchT = this.t; if (!this.saved) this.servedT = this.t; else this.servedT = -99; this.saved = false; this.emit('serve', { x: b.x, y: b.y });
  }
  serveX() { let x = Math.max(-11, Math.min(11, this.hand.x)); const y = this.outer === 4 ? 13 : 18.9; for (let k = 0; k < 40; k++) { const q = Math.max(-11.2, Math.min(11.2, x + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 0.35)); if (clearAt(this.outAt(this.outer, q, y), q, y) && clearAt(this.inner, q, y)) return q; } return x; }
  drop() { // leave a window here
    const m = this.st.pins; if (!m) return this.emit('nopin', {});
    const near = this.pins.findIndex((p) => Math.hypot(p.x - this.hand.x, p.y - this.hand.y) < 0.9 && p.w === this.hand.w);
    if (near >= 0) { this.pins.splice(near, 1); this.emit('unpin', { x: this.hand.x, y: this.hand.y }); return; }
    const r0 = Math.max(2.4, this.handR() * 0.85); this.pins.push({ t: this.t - 0.125, x: this.hand.x, y: this.hand.y, r0, r: r0, w: this.hand.w }); if (this.pins.length > m) this.pins.shift();
    this.emit('pin', { x: this.hand.x, y: this.hand.y }); if (this.st.any) this.cycle(1);
  }
  clearPins() { if (this.pins.length) this.emit('unpin', { x: this.hand.x, y: this.hand.y }); this.pins = []; }
  cycle(d) { if (!this.st.any) return; const need = (w) => this.seeds.some((q) => q.hp > 0 && q.w === w); let w = this.hand.w; for (let k = 0; k < 5; k++) { w = (w + d + 5) % 5; if (need(w)) break; } this.hand.w = w; this.emit('cycle', { w: this.hand.w }); }
  // --- time
  advance(dt) { this.acc += Math.min(dt, 0.1); let n = 0; while (this.acc >= DT) { this.acc -= DT; this.step(); n++; } this.alpha = this.acc / DT; return n; }
  step() {
    this.t += DT; const h = this.hand, b = this.ball;
    if (h.tx !== undefined) { const k = 0.02; h.vx += ((h.tx - h.x) / DT - h.vx) * k; h.vy += ((h.ty - h.y) / DT - h.vy) * k; h.x = h.tx; h.y = h.ty; }
    if (this.burst) { const q = this.burst; q.t += DT; q.r = Math.min(40, q.r + (2 + q.t * 26) * DT * 1.6); if (q.r > 30) { this.burst = null; this.outer = q.w; } h.r = Math.min(this.handR(), Math.max(0, q.t - 0.55) * 4.5); }
    else { if (Math.hypot(h.x - (h.ax ?? 99), h.y - (h.ay ?? 99)) > HEAL.move) { h.ax = h.x; h.ay = h.y; h.at = this.t; } this.heal = b.live ? Math.max(0, Math.min(1, (this.t - h.at - HEAL.hold) / HEAL.time)) : 0; if (!b.live) h.at = this.t; const want = this.handR() * (1 - (1 - (this.hand.w === 4 ? 0 : HEAL.min)) * this.heal); h.r += (want - h.r) * Math.min(1, DT * 9); }
    if (this.n >= 6 && !this.burst && !this.ghost && this.t - Math.max(this.starT || 0, this.looseT || 0) > (this.looseT > (this.starT || 0) ? LOOSE.next : LOOSE.first)) this.loosen();
    for (const q of this.seeds) if (q.to) { const dx = q.to[0] - q.x, dy = q.to[1] - q.y, d = Math.hypot(dx, dy), k = d ? Math.min(1, 3 * DT / d) : 0; q.x += dx * k; q.y += dy * k; } else if (q.sway) { q.x = q.x0 + Math.sin(this.t * q.sway[2]) * q.sway[0]; q.y = q.y0 + Math.sin(this.t * q.sway[2] * 1.7) * q.sway[1]; }
    if (this.guardT > 0) this.guardT -= DT;
    if (this.pins.length) { const life = this.st.any ? PIN.any : PIN.life; for (const p of this.pins) p.r = p.r0 * Math.min(1, (this.t - p.t) * 8, Math.max(0, (life - (this.t - p.t)) / 3)); if (this.pins[0].r <= 0 && this.t - this.pins[0].t > 1) this.pins.shift(); }
    this.build();
    for (const f of this.fl) stepFl(f, this.keys[f.side < 0 ? 0 : 1]);
    if (!b.live) { b.x = b.px = this.serveX(); b.y = b.py = this.outer === 4 ? 13 : 18.9; return; }
    this.stepBall();
  }
  grav(w) { return w === 4 ? G : -G; }
  // where a flip right now would send the ball (for the dots in front of it)
  aimHint() {
    const b = this.ball; if (!b.live) return null;
    for (const f of this.fl) { if (f.v < 0 && this.outer !== 4) continue; if (f.w > 0 || f.a > FL.rest + 0.3) continue; const c = Math.cos(f.a) * -f.side, sn = Math.sin(f.a) * f.v, x = b.x - f.x, y = b.y - f.y, t = x * c + y * sn, p = Math.abs(-sn * x + c * y); if (t < 0.2 || t > f.len + 0.2 || p > FL.r + R + 0.12 || (f.wd >= 0 && this.worldAt(b.x, b.y) !== f.wd)) continue; const q = Math.min(1, t / f.len), d = launch(q, f), v = launchV(q) * f.k; return { x: b.x, y: b.y, vx: d[0] * v, vy: d[1] * v }; }
    return null;
  }
  stepBall() {
    const b = this.ball; b.px = b.x; b.py = b.y;
    const w = this.worldAt(b.x, b.y);
    if (w !== this.lastW) { this.lastW = w; this.crossed(w); }
    let riding = false;
    if (this.t > (b.dry || 0)) for (const rv of SOLID[w].rivers) {
      let bd = 1e9, bs = null; for (const s of rv.seg) { const t = Math.max(0, Math.min(s.l, (b.x - s.x0) * s.dx + (b.y - s.y0) * s.dy)), ex = b.x - s.x0 - s.dx * t, ey = b.y - s.y0 - s.dy * t, d = ex * ex + ey * ey; if (d < bd) { bd = d; bs = s; b.rs = s.a + t; } }
      if (bd < rv.w * rv.w && b.rs < rv.total - 0.05) { riding = true; const s = bs, off = -s.dy * (b.x - s.x0) + s.dx * (b.y - s.y0), al = (b.vx * s.dx + b.vy * s.dy) / (Math.hypot(b.vx, b.vy) + 0.01), k = Math.min(1, DT * (2.2 + 20 * Math.max(0, al) ** 2)), tx = s.dx * RIVER_SPEED + s.dy * off * 7, ty = s.dy * RIVER_SPEED - s.dx * off * 7; b.vx += (tx - b.vx) * k; b.vy += (ty - b.vy) * k; }
    }
    if (riding !== !!b.riding) { b.riding = riding; if (!riding && b.rideT > 0.9) b.dry = this.t + 2.4; b.rideT = 0; // one ride at a time, or the ball would go round for ever
      if (riding) this.emit('river', { x: b.x, y: b.y }); }
    if (riding) b.rideT = (b.rideT || 0) + DT; else b.vy += this.grav(w) * DT;
    // a ball he has not been able to touch for a long while is let through the walls
    if (this.t - this.touchT > 16 && b.y > 6 && this.phase <= 0) { this.touchT = this.t - 12; this.phase = 0.9; this.emit('shove', { x: b.x, y: b.y }); }
    // a caged star lies in a soft nest: the ball sinks in and slows, long enough for a hand to bring the cage
    for (const q of this.seeds) if (q.hp > 0 && q.max > 1 && this.t > (q.tired || 0)) { const dx = q.x - b.x, dy = q.y - b.y, d2 = dx * dx + dy * dy; if (d2 < NEST.r * NEST.r && this.worldAt(q.x, q.y) !== q.w) { const k = Math.min(1, DT * NEST.drag); b.vx += (dx * 2.2 - b.vx) * k; b.vy += (dy * 2.2 + 0.6 - b.vy) * k; if (!q.nest) { q.nest = this.t; this.emit('nest', { x: q.x, y: q.y }); } if (this.t - q.nest > NEST.time) { q.tired = this.t + 1.5; q.nest = 0; } } else if (d2 > 9) q.nest = 0; }
    let sp = Math.hypot(b.vx, b.vy); if (sp > VMAX) { b.vx *= VMAX / sp; b.vy *= VMAX / sp; }
    b.x += b.vx * DT; b.y += b.vy * DT;
    for (const s of frame) this.hitSeg(s, -1, 0, 0);
    // the upper slope came up under a ball that was already above it: it slides down through the slope, back into play
    if (this.outer === 4 && Math.abs(b.x) > 3.05) { const line = H - 2.72 - (Math.abs(b.x) - 3.05) * 0.512; if (b.y > line) b.behind = true; if (b.behind) { b.y -= 30 * DT; b.vy = Math.min(0, b.vy); if (b.y < line - 0.62) b.behind = false; } } else b.behind = false;
    if (this.outer === 4) for (const s of b.behind ? frameUp.slice(2) : frameUp) this.hitSeg(s, -1, 0, 0); else for (const s of frameTop) this.hitSeg(s, -1, 0, 0);
    if (this.phase <= 0) this.hitWorlds(); else this.phase -= DT;
    for (const q of this.seeds) if (q.hp > 0) this.hitSeed(q);
    this.hitGuard();
    for (let i = 0; i < this.fl.length; i++) if (i < 2 || i > 3 || this.outer === 4) this.hitFl(this.fl[i]);
    b.x = Math.max(-W + R, Math.min(W - R, b.x)); if (this.outer !== 4 && b.y > H - R) { b.y = H - R; b.vy = Math.min(0, b.vy); }
    // a ball that rests where no flipper can reach it gets a shove, then a way out
    sp = Math.hypot(b.vx, b.vy); const low = b.y < 7.4 && Math.abs(b.x) < 4.6 || (this.outer === 4 && b.y > 12.6 && Math.abs(b.x) < 4.6);
    b.ax = (b.ax ?? b.x) + (b.x - (b.ax ?? b.x)) * DT * 0.8; b.ay = (b.ay ?? b.y) + (b.y - (b.ay ?? b.y)) * DT * 0.8;
    if (!low && Math.hypot(b.x - b.ax, b.y - b.ay) < 0.35 && sp < 3) { b.slow += DT; if (b.slow > 1.5) { b.slow = 0; b.kicks = (b.kicks || 0) + 1; const a = this.rand() * 6.283; b.vx += Math.cos(a) * 9; b.vy += Math.sin(a) * 6 + 6 * -Math.sign(this.grav(w)); this.emit('shove', { x: b.x, y: b.y }); if (b.kicks >= 3) { this.phase = 0.5; b.kicks = 0; } } }
    else b.slow = Math.max(0, b.slow - DT * 0.5);
    if (b.y < -0.8 || b.y > H + 0.8) this.lose();
  }
  crossed(w) {
    const b = this.ball, h = this.hand; if (this.burst) return;
    // only a ball that goes through the rim counts, not a rim waved over the ball
    if (Math.hypot(h.vx, h.vy) > Math.hypot(b.vx, b.vy) + 1 && this.t - this.threadT < 0.6) return;
    if (this.t - this.threadT < 0.12) return; this.threadT = this.t;
    if (this.threads < 9) { this.threads++; this.add(100 * this.threads, b.x, b.y, true); } this.emit('cross', { x: b.x, y: b.y, w, n: this.threads });
  }
  mult() { return 1 + this.threads; }
  add(p, x, y, silent) { this.score += p; if (!silent) this.emit('pts', { p, x, y }); }
  hitWorlds() {
    const b = this.ball, ws = []; const put = (w) => { if (w === 6) { for (let k = 0; k < 5; k++) if (!ws.includes(k)) ws.push(k); } else if (!ws.includes(w)) ws.push(w); }; put(this.outer); for (const q of this.wins) put(q.w);
    for (const w of ws) {
      const S = SOLID[w];
      for (const s of S.segs) if (b.x > s.x0 && b.x < s.x1 && b.y > s.y0 && b.y < s.y1) this.hitSeg(s, w, 0, 0);
      for (const c of S.circ) {
        const dx = b.x - c.x, dy = b.y - c.y, rr = c.r + R, d2 = dx * dx + dy * dy; if (d2 > rr * rr) continue;
        if (c.t === 'pop' && this.popT[w][c.id] > this.t) continue;
        const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d; if (this.worldAt(c.x + nx * c.r * 0.96, c.y + ny * c.r * 0.96) !== w) continue;
        if (c.t === 'pop') { this.popT[w][c.id] = this.t + 25; b.vx *= 0.86; b.vy *= 0.86; this.add(250 * this.mult(), c.x, c.y); this.emit('pop', { x: c.x, y: c.y, w, id: c.id }); continue; }
        b.x = c.x + nx * rr; b.y = c.y + ny * rr; const vn = b.vx * nx + b.vy * ny;
        if (c.t === 'gear') { const surf = c.om * c.r, tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty, dv = (surf * 1.5 - vt) * 0.75; b.vx += tx * dv; b.vy += ty * dv; if (vn < 0) { b.vx -= 1.5 * vn * nx - 2.5 * nx; b.vy -= 1.5 * vn * ny - 2.5 * ny; } if (vn < -1.5) { this.add(75 * this.mult(), b.x, b.y, true); this.emit('gear', { x: b.x, y: b.y, v: -vn, w, id: c.id }); } continue; }
        if (vn < 0) { const out = Math.max(c.kick, -vn * 0.75 + c.kick * 0.5); b.vx += (out - vn) * nx; b.vy += (out - vn) * ny; this.add(100 * this.mult(), b.x, b.y, true); this.emit('bump', { x: c.x + nx * c.r, y: c.y + ny * c.r, v: -vn, w, id: c.id }); }
      }
      for (const o of S.rot) {
        if ((b.x - o.x) ** 2 + (b.y - o.y) ** 2 > (o.len + 0.7) ** 2) continue;
        for (let k = 0; k < o.arms; k++) { const a = o.om * this.t + k * Math.PI * 2 / o.arms, dx = Math.cos(a), dy = Math.sin(a); this.hitSeg({ x: o.x + dx * 0.3, y: o.y + dy * 0.3, dx, dy, l: o.len - 0.3, r: o.r, e: 0.5, kick: 0, id: o.id }, w, o, 1); }
      }
    }
  }
  // the part of a wall that shows is the part that is there
  hitSeg(s, w, rot, isRot) {
    const b = this.ball, rr = s.r + R; let t = (b.x - s.x) * s.dx + (b.y - s.y) * s.dy;
    const perp = -s.dy * (b.x - s.x) + s.dx * (b.y - s.y); if (Math.abs(perp) > rr || t < -rr || t > s.l + rr) return;
    t = Math.max(0, Math.min(s.l, t));
    if (w >= 0) {
      const br = BREAKS; br.length = 0;
      const cut = (q) => { const m = (q.x - s.x) * s.dx + (q.y - s.y) * s.dy, p = -s.dy * (q.x - s.x) + s.dx * (q.y - s.y), hh = q.r * q.r - p * p; if (hh > 0) { const k = Math.sqrt(hh); if (m - k > 0 && m - k < s.l) br.push(m - k); if (m + k > 0 && m + k < s.l) br.push(m + k); } };
      for (const q of this.wins) cut(q);
      if (this.outer === 6 || (this.burst && this.burst.w === 6)) for (let k = 0; k < 5; k++) { const a = k * 1.2566370614 - this.t * PIE.om, ux = Math.cos(a), uy = Math.sin(a), den = s.dx * uy - s.dy * ux; if (Math.abs(den) < 1e-6) continue; const ox = -s.x, oy = 10 - s.y, m = (ox * uy - oy * ux) / den, rr2 = (ox * s.dy - oy * s.dx) / den; if (m > 0 && m < s.l && rr2 > 0) br.push(m); }
      if (!br.length) { if (this.worldAt(s.x + s.dx * t, s.y + s.dy * t) !== w) return; }
      else {
        br.sort((a, c) => a - c); let best = 1e9, bt = -1, a0 = 0, c0 = false;
        for (let i = 0; i <= br.length; i++) { const a1 = i < br.length ? br[i] : s.l, c1 = i < br.length, m = (a0 + a1) / 2;
          if (this.worldAt(s.x + s.dx * m, s.y + s.dy * m) === w) { const lo = a0 + (c0 ? s.r : 0), hi = a1 - (c1 ? s.r : 0); if (hi >= lo) { const q = Math.max(lo, Math.min(hi, t)), d = Math.abs(q - t); if (d < best) { best = d; bt = q; } } }
          a0 = a1; c0 = c1; }
        if (bt < 0) return; t = bt;
      }
    }
    const cx = s.x + s.dx * t, cy = s.y + s.dy * t; let nx = b.x - cx, ny = b.y - cy; const d = Math.hypot(nx, ny); if (d >= rr) return;
    if (d < 1e-5) { nx = -s.dy; ny = s.dx; if (b.vx * nx + b.vy * ny > 0) { nx = -nx; ny = -ny; } } else { nx /= d; ny /= d; }
    b.x = cx + nx * rr; b.y = cy + ny * rr;
    let sx = 0, sy = 0; if (isRot) { sx = -rot.om * (cy - rot.y); sy = rot.om * (cx - rot.x); }
    const vn = (b.vx - sx) * nx + (b.vy - sy) * ny; if (vn >= 0 && !(w === -1 && s.r === 0.12)) return; if (vn >= 0) { const tx = -ny, ty = nx, v2 = b.vx * tx + b.vy * ty, k = Math.min(1, DT * (Math.abs(v2) > 8 ? 9 : 1.2)); b.vx -= tx * v2 * k; b.vy -= ty * v2 * k; return; }
    const hard = -vn > 1.4; let out = hard ? -vn * s.e : 0; if (s.kick && -vn > 2) out = Math.max(out, s.kick);
    b.vx += (out - vn) * nx; b.vy += (out - vn) * ny;
    const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty; b.vx -= tx * vt * (hard ? 0.02 : 0.0004); b.vy -= ty * vt * (hard ? 0.02 : 0.0004);
    if (w === -1 && s.r === 0.12) { const k = Math.min(1, DT * (Math.abs(vt) > 8 ? 9 : 1.2)), v2 = b.vx * tx + b.vy * ty; b.vx -= tx * v2 * k; b.vy -= ty * v2 * k; }
    if (-vn > 1.8) this.emit(isRot ? 'arm' : 'wall', { x: cx + nx * s.r, y: cy + ny * s.r, v: -vn, w, id: s.id, nx, ny });
  }
  hitSeed(q) {
    const b = this.ball, dx = b.x - q.x, dy = b.y - q.y, rr = SR + R, d2 = dx * dx + dy * dy; if (d2 > rr * rr) return;
    if (this.worldAt(q.x, q.y) !== q.w) return;
    const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d; b.x = q.x + nx * rr; b.y = q.y + ny * rr; const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return;
    const sp = Math.hypot(b.vx, b.vy); const out = Math.max(6.5, -vn * 0.7); b.vx += (out - vn) * nx; b.vy += (out - vn) * ny;
    if (q.hard && sp < 13.5) { this.emit('tink', { x: q.x, y: q.y, v: sp }); return; }
    if (this.t - (q.hitT ?? -9) < 0.09) return; q.hitT = this.t; this.touchT = this.t; q.hp--;
    if (q.hp > 0) { this.add(1000 * this.mult(), q.x, q.y); this.emit('seedhit', { x: q.x, y: q.y, hp: q.hp, max: q.max, w: q.w }); return; }
    this.got++; this.starT = this.t; this.seedsGot++; const p = 5000 * (this.n + 1) * this.mult(); this.best = Math.max(this.best, this.mult()); this.add(p, q.x, q.y); this.emit('seed', { x: q.x, y: q.y, got: this.got, of: this.seeds.length, w: q.w, m: this.mult() });
    if (this.got >= this.seeds.length) this.swallow();
  }
  swallow() {
    const h = this.hand; this.add(25000 * (this.n + 1), h.x, h.y); this.balls = Math.min(5, this.balls + 1);
    const n = this.n + 1, bw = stage(n, this.seed).outer, old = this.outer, at = { x: h.x, y: h.y, r: h.r, w: bw, t: 0 };
    this.setStage(n); this.outer = old; this.burst = at; h.r = 0; this.emit('burst', { n, x: at.x, y: at.y, w: bw });
  }
  hitGuard() {
    if (this.guardT > 0) return; const b = this.ball;
    for (const gy of this.outer === 4 ? [GUARD.y, H - GUARD.y] : [GUARD.y]) {
      const dx = b.x - GUARD.x, dy = b.y - gy, rr = GUARD.r + R, d2 = dx * dx + dy * dy; if (d2 > rr * rr || !this.inWindow(GUARD.x, gy)) continue;
      const d = Math.sqrt(d2) || 1e-6, s = (Math.abs(dx) < 0.05 ? (this.rand() < 0.5 ? -1 : 1) * 0.35 : dx) / d, nx = s / Math.hypot(s, dy / d), ny = dy / d / Math.hypot(s, dy / d);
      b.x = GUARD.x + nx * rr; b.y = gy + ny * rr; const vn = b.vx * nx + b.vy * ny; if (vn < 0) { const out = Math.max(5.5, -vn * 0.5); b.vx += (out - vn) * nx; b.vy += (out - vn) * ny; }
      b.vx += Math.sign(nx) * 1.5; this.guardT = GUARD.back; this.saves++; this.add(500, b.x, b.y); this.emit('guard', { x: GUARD.x, y: gy }); return;
    }
  }
  hitFl(f) {
    if (this.t < f.free) return; // one stroke, one hit: the first touch decides the shot
    const b = this.ball; if (Math.abs(b.x - f.x) > 3.2 || Math.abs(b.y - f.y) > 3.2) return;
    const c = Math.cos(f.a), sn = Math.sin(f.a), dx = c * -f.side, dy = sn * f.v; // from the pivot to the tip
    const x = b.x - f.x, y = b.y - f.y; let t = Math.max(0, Math.min(f.len, x * dx + y * dy)); const cx = f.x + dx * t, cy = f.y + dy * t; let nx = b.x - cx, ny = b.y - cy; const d = Math.hypot(nx, ny), rr = FL.r + R; if (d >= rr) return;
    if (f.wd >= 0 && (this.phase > 0 || this.worldAt(cx, cy) !== f.wd)) return;
    if (d < 1e-5) { nx = -dy; ny = dx; } else { nx /= d; ny /= d; }
    const ux = f.v * -dy * -f.side, uy = f.v * dx * -f.side; // the striking side's direction
    if (f.wd >= 0 && (nx * ux + ny * uy < 0.2 || b.vy > 3) && !(f.w > 0 && nx * ux + ny * uy > 0)) return; // an upper flipper lets a rising ball through
    if (this.outer === 4 && f.wd < 0 && f.w === 0 && nx * ux + ny * uy < 0 && this.grav(this.worldAt(b.x, b.y)) * f.v > 0) return; // falling back into play from behind a flipper: it is let through, or it would hang there
    this.touchT = this.t;
    // never through a moving flipper: a ball inside goes out on the striking side
    if (f.w > 0 && nx * ux + ny * uy < 0 && t > 0.05) { nx = ux; ny = uy; }
    b.x = cx + nx * rr; b.y = cy + ny * rr;
    const s = t / f.len;
    if (f.w > 0 && s > 0.08) { const dir = launch(s, f), v = launchV(s) * f.k; b.vx = dir[0] * v; b.vy = dir[1] * v; if (this.t - (f.hitT ?? -9) > 0.1) { if (f.wd < 0) { this.threads = 0; this.lastW = this.worldAt(b.x, b.y); } else { if (this.threads < 9) this.threads++; this.add(1000 * this.mult(), b.x, b.y); } this.emit('shot', { x: b.x, y: b.y, s, side: f.side, up: f.wd >= 0 }); } f.hitT = this.t; f.free = this.t + 0.09; return; }
    const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return; const out = -vn > 2.5 ? -vn * 0.28 : 0; b.vx += (out - vn) * nx; b.vy += (out - vn) * ny; if (-vn > 3) this.emit('wall', { x: cx, y: cy, v: -vn * 0.6, w: -1, id: -2, nx, ny });
  }
  lose() { const b = this.ball; if (this.t - this.servedT < SAVE && !this.saved) { this.saved = true; b.live = false; b.riding = false; this.threads = 0; this.emit('again', { x: b.x, y: b.y }); return; } this.lost.push({ x: b.x, t: this.t, y: b.y, h: this.hand.y }); b.live = false; b.riding = false; this.threads = 0; this.balls--; this.emit('lost', { x: b.x, y: b.y }); if (this.balls <= 0) { this.over = true; this.emit('over', {}); } }
}
function clearAt(w, x, y) { for (const s of SOLID[w].segs) { const t = Math.max(0, Math.min(s.l, (x - s.x) * s.dx + (y - s.y) * s.dy)); if (Math.hypot(s.x + s.dx * t - x, s.y + s.dy * t - y) < s.r + R + 0.15) return false; } for (const c of SOLID[w].circ) if (c.t !== 'pop' && Math.hypot(c.x - x, c.y - y) < c.r + R + 0.1) return false; return true; }
// where on the flipper the ball is hit decides where it goes: near the hinge back over its own side, near the tip across
export function launch(s, f) { const a = (118 - 84 * s) * Math.PI / 180; return [Math.cos(a) * -f.side, Math.sin(a) * f.v]; }
export function launchV(s) { return 28.5 + 4 * s; }
function mkFl(side, v) { return { wd: -1, len: FL.len, k: 1, side, v, x: side * FL.x, y: v > 0 ? FL.y : H - FL.y, a: FL.rest, w: 0, free: 0 }; }
function stepFl(f, on) { const to = on ? FL.up : FL.rest; f.w = 0; if (f.a !== to) { const d = FL.om * DT * (on ? 1 : 0.6); if (on) { f.a = Math.min(to, f.a + d); f.w = FL.om; } else f.a = Math.max(to, f.a - d); } }
