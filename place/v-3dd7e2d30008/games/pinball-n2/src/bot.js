// A player for the tests and for the screen behind the start. It only sees what he sees: the line and the toys.
import { KINDS } from './rooms.js';
import { cx, cy } from './sim.js';
export class Bot {
  constructor(sim, o = {}) { this.s = sim; this.o = { bar: true, aim: true, ...o }; this.t = 0; this.next = 0; this.rel = [0, 0]; this.r = 1; this.think = 0; }
  rand() { this.r = (this.r * 16807) % 2147483647; return this.r / 2147483647; }
  value(p) {
    if (!p) return -9; if (p.pick) return 9; let v = 0; const s = this.s;
    if (p.toy) { if (p.blocked) v = -0.6; else { v = 1 + (p.toy.carry ? 2.5 : 0) + (p.toy.kind === 'winder' ? 2 : 0) + (p.toy.kind === 'kettle' ? 0.8 : 0) - (p.toy.kind === 'cannon' && p.toy.open <= 0 ? 0.5 : 0) + Math.max(0, (12 - s.IN[p.toy.r * 13 + p.toy.c]) * 0.04);
      for (const t of s.toys) if (t !== p.toy) { const n = t.next.length ? t.next.at(-1) : [t.c, t.r], dx = cx(n[0]) - p.at[0], dy = cy(n[1]) - p.at[1], f = dx * p.dir[0] + dy * p.dir[1], o = Math.abs(dx * p.dir[1] - dy * p.dir[0]); if (f > 0 && f < 8 && o < 1.5) v += 0.7; } } }
    if (p.save) v += 1.6; if (p.key >= 0) v += 0.15 * s.toys.filter((t) => t.carry || t.r < 4).length; if (p.brick) v += 0.2; return v;
  }
  update(dt) {
    const s = this.s, b = s.ball; this.t += dt; if (!b || s.over) return;
    for (let i = 0; i < 2; i++) if (s.fl[i].down && this.t > this.rel[i]) s.release(i);
    if (this.due && this.t >= this.due.t) { s.press(this.due.sd); this.rel[this.due.sd] = this.t + 0.12; this.due = null; } if (this.due) return;
    const a = this.o.aim;
    if (!a) { if (this.t > this.next) { this.next = this.t + 0.24; const i = this.k = this.k ? 0 : 1; s.press(i); this.rel[i] = this.t + 0.12; } return; }
    if (this.o.bar && b.y > 9.5 && b.vy < 0) { const T = (b.vy + Math.sqrt(b.vy * b.vy + 68 * Math.max(0, b.y - 9))) / 34, x = b.x + b.vx * T; if (Math.abs(x) < 2) { s.setBar(x, 8.6);  } else this.park(b); }
    if (b.y > 8.6) return; this.think -= dt; if (this.think > 0) return; this.think = 1 / 60;
    const sd = b.x < 0 ? 0 : 1; if (this.o.novice) { const al = Math.abs(s.fl[sd].s * 5.4 - b.x) / 4.8; if (b.y < 6.6 && al > (this.nv ??= 0.25 + this.rand() * 0.7)) { this.nv = null; s.press(sd); this.rel[sd] = this.t + 0.15; } return; }
    let best = s.predict(sd), v = this.value(best), pose = null;
    if (!best) return; const f = s.fl[sd], along = (Math.abs(f.s * 5.4 - b.x)) / 4.45, last = along > (this.o.human ? 0.68 : 0.78) || (b.y < 4.2);
    if (this.o.bar) { const sx = s.barTo.x, sy = s.barTo.y, sa = s.bar.a, bx = s.bar.x, by = s.bar.y; for (let i = 0; i < 4; i++) { const m = best.pts[Math.floor(this.rand() * best.pts.length)]; s.setBar(m[0] + this.rand() - 0.5, m[1] + this.rand()); s.bar.x = s.barTo.x; s.bar.y = s.barTo.y; s.setTilt(); if (this.rand() < 0.4) s.bar.a = -s.bar.a; const p = s.predict(sd), q = this.value(p) - 0.15; if (q > v) { v = q; pose = [s.bar.x, s.bar.y, s.bar.a]; } s.barTo.x = sx; s.barTo.y = sy; s.bar.a = sa; s.bar.x = bx; s.bar.y = by; } }
    if (s.wind === 11 && this.o.bar && s.state === 'play') { let bq = 0, at = null; for (const t of s.toys) { let q = 0; const n = t.next.length ? t.next.at(-1) : [t.c, t.r]; for (const u of s.toys) { const m = u.next.length ? u.next.at(-1) : [u.c, u.r]; if (Math.hypot(cx(m[0]) - cx(n[0]), cy(m[1]) - cy(n[1])) < 3.2) q += 1 + u.carry * 2; } if (q > bq) { bq = q; at = n; } } if (at && bq >= 2) pose = [cx(at[0]), cy(at[1]), s.bar.a]; }
    if (v > 1.9 || (v > 0.9 && along > 0.45) || last) { if (pose) { s.setBar(pose[0], pose[1]); s.bar.x = pose[0]; s.bar.y = pose[1]; s.bar.a = pose[2]; s.bar.inv = Math.sign(pose[2]) * s.bar.side; s.setTilt(); if (Math.sign(s.bar.a) !== Math.sign(pose[2])) s.turnBar(); } if (this.o.human) { this.due = { t: this.t + this.rand() * (this.o.half ? 0.02 : 0.045), sd }; if (pose) { s.setBar(pose[0] + (this.rand() - 0.5) * (this.o.half ? 1 : 2), pose[1] + (this.rand() - 0.5) * (this.o.half ? 1 : 2)); } } else s.press(sd); this.rel[sd] = this.t + 0.2; }
  }
  park(b) { this.s.setBar(b.x > 0 ? -11 : 11, 27); }
}
