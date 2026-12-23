// What arms, trunk and legs do in a slap, a "you!", hands up, a pistol held out, and a man going over like a plank. One Extra a body (gait.js asks it first);
// for players and guests alike. Numbers in the body's own frame: +x his left, +z ahead, from the middle of his head.
import * as THREE from 'three';
const V = THREE.Vector3, M4 = THREE.Matrix4, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
export const SWING = { LAND: 0.16, ALL: 0.55 }, BIG = { LAND: 0.62, ALL: 1.25 };   // (a player's slap is there at once; a guest's is wound up slowly, for everybody to see)
export class Extra {
  constructor(b) { this.b = b; b.extra = this; this.swing = -1; this.big = 0; this.hard = 0; this.heed = null; this.at = null; this.hit = -1; this.side = 1; this.gun = 0; this.up = 0; this.aim = 0; this.kick = -1; this.act = null; this.T = 0; this.k = 0; this.back = 9; this.was = null; }
  // act: { a: 'up' | 'cheer' | 'scratch' | 'sore' | 'shrug' | 'coin' | 'run' | 'ring', t } from guests/index.js; null: nothing
  step(dt) { this.T += dt; if (this.swing >= 0 && (this.swing += dt) > (this.big ? BIG.ALL : SWING.ALL)) this.swing = -1; if (this.hit >= 0 && (this.hit += dt) > 1.2) this.hit = -1; if (this.kick >= 0 && (this.kick += dt) > 0.75) this.kick = -1; this.back += dt; this.up += ((this.aim ? 1 : 0) - this.up) * (1 - Math.exp(-dt * 14)); this.k = clamp(this.k + dt / 0.18, 0, 1); }
  pose(b, p) {
    if (this.swing >= 0) { const u = this.swing, w = this.big ? (u < 0.46 ? -1.35 * ease(u / 0.34) : u < 0.68 ? mix(-1.35, 1.5, ease((u - 0.46) / 0.2)) : 1.5 * (1 - ease((u - 0.8) / 0.4))) : u < 0.1 ? -ease(u / 0.1) : u < 0.24 ? mix(-1, 1, ease((u - 0.1) / 0.14)) : 1 - ease((u - 0.24) / 0.3); p.twist += w * (b.mine ? 0.2 : 0.55); p.lean += this.big ? (u < 0.46 ? -0.16 * ease(u / 0.34) : 0.3 * Math.sin(PI * clamp((u - 0.46) / 0.6, 0, 1))) : 0.14 * Math.sin(PI * clamp(u / 0.45, 0, 1)); p.hYaw -= w * 0.3; }
    if (this.hit >= 0) { const u = this.hit, h = (1 + 0.5 * this.hard) * (u < 0.05 ? u / 0.05 : Math.exp(-(u - 0.05) * (this.hard ? 2.6 : 3.4))) * (1 + 0.25 * Math.sin(u * 30) * Math.exp(-u * 5)); p.hYaw += this.side * h * 1.0; p.hRoll -= this.side * h * 0.45; p.twist += this.side * h * 0.35; p.side += this.side * h * (0.16 + 0.2 * this.hard); p.lean += 0.12 * h * this.hard; }
    if (this.heed) p.hYaw += clamp(this.heed, -1.25, 1.25);   // (his head goes to who is being blamed)
    const a = this.act; if (!a) return; const s = this.T;
    if (a.a === 'up') { p.lean -= 0.1; p.shrugL += 0.03; p.shrugR += 0.03; p.hRoll += Math.sin(s * 31) * 0.015; } else if (a.a === 'cheer') { p.lean -= 0.12; p.rise = 0; p.side += Math.sin(s * 9) * 0.08; } else if (a.a === 'shrug') { p.shrugL += 0.055; p.shrugR += 0.055; p.hRoll += 0.16 * Math.sin(s * 5); } else if (a.a === 'sore') { p.lean += 0.12; p.hRoll += 0.2 + 0.08 * Math.sin(s * 3); p.hPitch += 0.18; } else if (a.a === 'scratch') { p.hRoll -= 0.14; p.hPitch += 0.1; } else if (a.a === 'mad') { p.lean += 0.16; p.hPitch -= 0.05; } else if (a.a === 'you') { const k = ease(a.t / 0.16), o = 0.06 * Math.exp(-Math.max(0, a.t - 0.16) * 7) * Math.sin(a.t * 26); p.lean += (0.34 + o) * k; p.twist += 0.42 * k; p.side += 0.12 * k; p.hPitch -= 0.16 * k; p.hYaw -= 0.3 * k; } else if (a.a === 'notme') { const k = ease(a.t / 0.14); p.lean -= 0.2 * k; p.shrugL += 0.05 * k; p.shrugR += 0.05 * k; p.hPitch += 0.1 * k; p.hYaw += Math.sin(s * 13) * 0.24 * k; } else if (a.a === 'run') p.lean += 0.1; else if (a.a === 'coin') { p.lean += 0.2; p.hPitch += 0.2; }
  }
  // a hand's goal, or undefined: gait.js goes on as it was
  arm(b, a, i, g, rt) {
    const r = b.B.headR, sd = a.side, hc = b.k.hc, me = b.mine, put = (x, y, z, Z, Y, shape, big) => { g.on = 1; if (me) z += 0.12; g.W.set(x, 0, z).applyMatrix4(rt); g.W.add(hc); g.W.y = hc.y + y; g.Z.set(...Z).applyMatrix4(rt).normalize(); g.Y.set(...Y).applyMatrix4(rt).normalize(); g.shape = shape; if (big && i === 1 && !me) b.handBig = Math.max(b.handBig, big); return g; };
    if (i === 1 && this.swing >= 0) { // the open hand comes round, flat, through where his cheek is
      const u = this.swing; if (this.big) { if (u > 1.0) return null; const w = ease(u / 0.34), k = ease((u - 0.46) / 0.2), an = mix(2.35, -1.05, k), R = mix(r * 2.3, r * 3.1, Math.sin(PI * clamp(k, 0, 1))); return put(-Math.sin(an) * R * mix(0.6, 1, w), mix(r * 1.0 * w, 0, k), Math.cos(an) * R + 0.08, [Math.sin(-an) * 0.8 + 0.3 * k, 0.45 * (1 - k) + 0.1, Math.cos(an) + 0.3], [-Math.cos(an), 0.05, -Math.sin(an)], 'flat', 1.0); } if (u > 0.42) return null; const k = u < 0.09 ? 0 : ease((u - 0.09) / 0.16), an = mix(1.9, -0.75, k), R = mix(r * 1.9, r * 2.7, Math.sin(PI * clamp(k, 0, 1))), up = me ? -0.1 : 0; return put(-Math.sin(an) * R, up + mix(-0.02, 0.02, k) - (me ? 0.04 : 0), Math.cos(an) * R + 0.06, [Math.sin(-an) * 0.75 + 0.35 * k, 0.25, Math.cos(an) + 0.35], [-Math.cos(an), 0.05, -Math.sin(an)], 'flat', 0.55); }
    if (i === 1 && this.gun) { // the pistol: held ready, straight out when there is somebody at the end of it, thrown up by the shot
      const k = this.up, n = Math.sin(b.nod) , kick = this.back < 0.5 ? Math.exp(-this.back * 9) * (1 - Math.exp(-this.back * 90)) : 0, y = me ? mix(-0.3, -0.2, k) : mix(-r * 1.5, -r * 0.62, k), z = me ? mix(0.36, 0.5, k) : mix(r * 1.9, r * 2.75, k); return put(me ? -0.17 : -r * 0.75, y - n * 0.45 + kick * 0.12, z - kick * 0.12, [0.03, (me ? 0 : mix(-0.35, 0, k)) - n + kick * 1.1, Math.max(0.2, 1 - Math.abs(n) * 0.5)], [-1, 0.12, 0], 'fist'); }
    const q = this.act; if (!q) return undefined; const s = this.T;
    switch (q.a) {
      case 'up': { const j = Math.sin(s * 27 + i * 2) * 0.012; return put(sd * r * 2.05, r * 0.55 + j, r * 0.5, [sd * 0.12, 1, 0.05], [0, 0, -1], 'open', 0.25); }
      case 'you': { const k = ease(q.t / 0.16), j = q.t > 0.45 ? Math.max(0, Math.sin((q.t - 0.45) * 8.5)) * 0.07 : 0; if (!i) return put(r * 1.9, -r * 2.5, -r * 0.5, [-0.35, -0.75, 0.3], [0.8, 0.2, -0.4], 'fist'); return put(-r * mix(0.9, 1.55, k), mix(-r, r * 0.62, k) + j * 0.3, r * mix(0.8, 2.5, k) + j, [0.16, -0.2, 1], [0, 1, 0.1], 'point', 0.85); }
      case 'notme': { const j = Math.sin(s * 13) * 0.05; if (me) return put(sd * 0.27 + j, -0.13 - Math.sin(b.nod) * 0.45, 0.36, [sd * 0.2 + j * 3, 1, 0.1], [0, 0, -1], 'open'); return put(sd * r * 1.75 + j, r * 0.15, r * 1.25, [sd * 0.25 + j * 3, 1, 0.12], [0, 0, -1], 'open', 0.45); }
      case 'cheer': { const j = Math.abs(Math.sin(s * 8)) * 0.09; return put(sd * r * 1.75, r * 1.25 + j, r * 0.25, [-sd * 0.12, 1, 0.1], [0, 0, -1], 'fist', 0.2); }
      case 'run': { const j = Math.sin(s * 17 + i * 1.9); return put(sd * r * 2.0 + j * 0.05, r * 1.05, r * 0.45, [sd * 0.2 + j * 0.45, 1, 0.1], [0, 0, -1], 'open'); }
      case 'scratch': { if (!i) return null; const j = Math.sin(s * 19) * 0.022; return put(-r * 0.72 + j, r * 1.12, -r * 0.15 + j, [0.75, 0.05, -0.15], [-0.1, 1, 0], 'rest'); }
      case 'sore': return put(sd * r * 1.18, r * 0.02, r * 0.12, [-sd * 0.35, 0.95, -0.25], [sd, 0.25, 0], 'flat');
      case 'shrug': return put(sd * r * 2.15, -r * 1.75, r * 1.55, [sd * 0.55, 0.12, 0.85], [0, -1, 0.1], 'open');
      case 'coin': { if (!i) return undefined; const j = ease(q.t / 0.4) * 0.1; return put(-0.09, -r * 3.2, r * 2.0 + j, [0.1, -0.25, 1], [-0.8, 0.5, 0], 'fist'); }
      case 'ring': { if (!i) return null; const j = q.t > 0.3 && q.t < 0.5 ? 0.06 : 0; return put(-0.05, -r * 2.5 - j, r * 2.5, [0, -0.35, 1], [0, 1, 0.3], 'flat'); }
      case 'mad': return i ? undefined : put(r * 1.75, -r * 2.55, r * 0.6, [-0.7, -0.25, 0.35], [0.6, 0.3, -0.7], 'fist');
    }
    return undefined;
  }
  // the right foot goes for the machine: how far out, how high (gait.js leg)
  get foot() { const u = this.kick; return u < 0 ? 0 : u < 0.2 ? -0.35 * ease(u / 0.2) : u < 0.32 ? mix(-0.35, 1, (u - 0.2) / 0.12) : 1 - ease((u - 0.32) / 0.4); }
}
// ---- over like a plank: the whole man as he stood that moment, turned about his heels. dir: which way he goes, k: 0 standing .. 1 on the floor
const _t = new M4(), _r = new M4(), _u = new M4(), _x = new V(), _p = new V(), LIST = (b) => { const L = [], k = b.k; for (const n in k) { const v = k[n]; if (v && v.isMatrix4) L.push([v, 'm']); else if (v && v.isVector3) L.push([v, 'p']); else if (Array.isArray(v)) for (const q of v) L.push([q, 'p']); } for (const a of b.arms) { const o = a.out; L.push([o.S, 'p'], [o.E, 'p'], [o.W, 'p'], [o.X, 'd'], [o.Y, 'd'], [o.Z, 'd'], [o.hand, 'm']); } for (const l of b.legs) L.push([l.th, 'm'], [l.sh, 'm'], [l.ft, 'm'], [l.hipP, 'p'], [l.knee, 'p'], [l.ank, 'p']); return L.map(([v, t]) => ({ v, t, c: v.clone() })); };
export function plank(b, dir, k) {
  if (!b.stiff) { b.stiff = LIST(b); b.stiffAt = [(b.legs[0].x + b.legs[1].x) / 2, b.y, (b.legs[0].z + b.legs[1].z) / 2]; } const S = b.stiff, [fx, fy, fz] = b.stiffAt, a = k * PI / 2; _x.set(dir[1], 0, -dir[0]).normalize(); const ex = fx + dir[0] * 0.09, ez = fz + dir[1] * 0.09;
  _r.makeRotationAxis(_x, a); _t.makeTranslation(ex, fy, ez).multiply(_r).multiply(_u.makeTranslation(-ex, -fy, -ez));
  // never into the floor: his head and his middle lie on it
  const hc = S.find((q) => q.v === b.k.hc).c, ch = S.find((q) => q.v === b.k.chest).c, pv = S.find((q) => q.v === b.k.pelvis).c, low = (p, R) => fy + R - p.applyMatrix4(_t).y; const up = Math.max(0, low(_p.copy(hc), b.B.headR * 1.08) * Math.min(1, k * 1.4), low(_p.setFromMatrixPosition(ch), 0.15 + b.B.belly * 0.4) * Math.min(1, k * 1.4), low(_p.setFromMatrixPosition(pv), 0.13 + b.B.belly * 0.3) * Math.min(1, k * 1.4)); _t.premultiply(_u.makeTranslation(0, up, 0));
  for (const q of S) { if (q.t === 'm') q.v.multiplyMatrices(_t, q.c); else if (q.t === 'p') q.v.copy(q.c).applyMatrix4(_t); else q.v.copy(q.c).applyMatrix4(_r); }
}
export const unstiff = (b) => { b.stiff = null; };
// how far over he is s seconds after the shot: nothing for half a second, then slowly and all at once, a small bounce; from `up` on he is stood up again, still stiff
export function over(s, up = 4.2, still = 0.5) { const u = s - still; if (u <= 0) return 0; if (s > up) return 1 - ease((s - up) / 0.85); const T = 0.62; if (u < T) return (u / T) ** 2.6; const v = u - T; return 1 - 0.055 * Math.abs(Math.sin(v * 13)) * Math.exp(-v * 6); }
export const THUD = 0.5 + 0.62;
