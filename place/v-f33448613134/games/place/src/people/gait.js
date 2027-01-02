// A standing, walking, sitting body, as numbers (three.js vectors only, no picture: test/house-gait.mjs walks all twelve in Node).
// The trunk and the head are Mau Mau's own rig (rig.js solveBody) with the hips lifted off the chair; new here are the legs, the hanging arms and the feet.
//
// THE FEET DON'T SLIDE because they are nailed down: a foot on the floor keeps its spot in the WORLD until it is lifted, whatever the body does; it is
// put down where the body will be half a step after it lands. The step follows the ground covered, not a clock. A standing body that turns or is pushed
// steps round, one foot at a time. The hips come down as far as the legs need and the heel comes up before a leg would stretch.
import { jabPose, aloft, sore } from './jab.js';
import * as THREE from 'three';
import { wearTrunk, wearLeg, wearArm, limpAt, feetAt, kneesAt } from './limp.js';
import { foursStart, foursTick, foursTrunk, foursLeg, foursArm } from './fours.js';
import { makeBuild, solveBody, newSkel, newPose, newArmOut } from '../../../mau-mau/src/view/rig.js';

const V = THREE.Vector3, M4 = THREE.Matrix4, PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = (a) => { a = (a + PI) % TAU; return (a < 0 ? a + TAU : a) - PI; };
const _a = new V(), _b = new V(), _c = new V(), _d = new V(), _e = new V(), _f = new V(), _m = new M4();

// what a body of the twelve stands on
export function legBuild(spec, B) {
  const h = spec.tall || 0.9 + ((spec.h || 1) - 0.88) * 0.75, tr = spec.leg || clamp(B.bellyR.x * 0.36, 0.058, 0.1), lx = B.legX || Math.max(tr + 0.012, Math.max(B.bellyR.x, B.hipR || 0) * 0.5);
  return { tr, lx, thigh: 0.4 * h, shin: 0.375 * h, ankle: 0.085, hip: 0.4 * h + 0.375 * h + 0.085 + 0.03 - 0.003, drop: 0.03, toe: 0.135 };
}
// crouched: how far the hips come down (of his legs' length; a big belly less), how far back they go (m), how far he leans over his knees (seen by others; before his own eyes less)
export const CROUCH = { DEEP: 0.44, BACK: 0.13, LEAN: 0.5, MINE: 0.16 };
export const SIGNS = { slap: 1.25, toss: 0.42, hurl: 0.5, shove: 0.8, pull: 1.25, touch: 0.72, bird: 1.9, wave: 1.9, ok: 1.7, slit: 1.8, wag: 1.8, clap: 2.0, point: 1.7 };
const FACES = { slap: 'grit', toss: 'smile', hurl: 'grit', shove: 'grit', pull: 'pressed', touch: 'smile', bird: 'sneer', wave: 'grin', ok: 'smile', slit: 'snarl', wag: 'pressed', clap: 'laugh', point: 'grin' };

export class Body {
  constructor(spec, seed = 1) {
    this.spec = spec; this.id = spec.id; this.B = makeBuild(spec, 1); this.L = legBuild(spec, this.B); this.k = newSkel(); this.p = newPose(); this.seatM = new M4();
    this.hip = new M4(); this.legs = [1, -1].map((side) => ({ side, x: 0, y: 0, z: 0, yaw: 0, up: false, t: 0, dur: 0.3, fx: 0, fy: 0, fz: 0, fyaw: 0, th: new M4(), sh: new M4(), ft: new M4(), pitch: 0, hipP: new V(), knee: new V(), ank: new V(), miss: 0 }));
    this.arms = [1, -1].map((side) => ({ side, out: newArmOut(), shape: 'rest', mode: '', W: new V(), E: new V(), Z: new V(0, -1, 0), Y: new V(side, 0, 0), w: 0, init: false, goal: { W: new V(), Z: new V(), Y: new V(), pole: new V(), shape: 'rest', on: 0 } }));
    this.x = 0; this.y = 0; this.z = 0; this.yaw = 0; this.vx = 0; this.vz = 0; this.v = 0; this.ph = 0; this.hipY = this.L.hip; this.fresh = true; this.T = seed * 1.7; this.swing = 0; this.turning = false; this.sit = 0; this.sitTo = null; this.sg = null; this.leanV = 0; this.lean = 0; this.look = 0; this.nod = 0; this.bump = 0; this.drunk = 0; this.down = 0; this.lie = 0; this.hold = null; this.holdGoal = null; this.jolt = 0; this.kneel = 0; this.heave = 0; this.brace = 0; this.br = 0; this.low = 0; this.cr = 0; this.air = 0; this.up = false; this.ak = 0; this.land = 0; this.limp = null; this.lw = 0; this.lf = 0; foursStart(this);
    this.face = { px: [0, 0], py: [0, 0], lid: [0, 0], low: [0, 0], squeeze: 0, brow: [{ lift: 0, tilt: 0 }, { lift: 0, tilt: 0 }], mouth: 'line', open: 0, mside: 1, pop: 1, red: 0, tears: 0, sweat: 0, steam: 0 };
    this.nextBlink = 2; this.blink = 9; this.handBig = 0; this.mine = false; this.eye = new V(); this.rnd = (() => { let s = seed * 9301 + 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  }
  sign(g, at) { if (SIGNS[g]) this.sg = { g, t: 0, at }; }   // (at: where in the house, for a shove)
  // o: { x, y, z, yaw, pitch } where he is and looks; floor(x, z) -> the height a foot stands at; does: null | { kind: 'seat', x, y, z, yaw, h, cards } | { kind: 'machine' } | { kind: 'wee' }
  step(dt, o, floor, does = null) {
    dt = Math.min(dt, 0.1); this.T += dt; const L = this.L, B = this.B;
    const dk = this.drunk, D1 = ease((dk - 2.2) / 0.9), D2 = ease((dk - 3.2) / 1), D3 = ease((dk - 4.4) / 2.6), DW = 0.05 * D1 + 0.09 * D2 + 0.09 * D3; this.dw = DW; this.lie = clamp(this.lie + (this.down ? dt / 0.55 : -dt / 1.15), 0, 1); const lie = this.down ? this.lie * this.lie : ease(this.lie); this.lk = lie; this.jolt *= Math.exp(-dt * 8); this.heave = Math.max(0, this.heave - dt); this.kneel = clamp(this.kneel + (does && does.kind === 'sick' ? dt / 0.5 : -dt / 0.45), 0, 1); const kn = this.kk = ease(this.kneel), hv = Math.max(this.heave > 0 ? Math.sin(PI * Math.min(1, this.heave / 0.9)) : 0, 0);
    this.fk = (this.fk || 0) + ((this.float ? 1 : 0) - (this.fk || 0)) * (1 - Math.exp(-dt * 4)); this.br += (clamp(this.lie > 0 || (does && does.kind === 'seat') ? 0 : this.brace, 0, 1) - this.br) * (1 - Math.exp(-dt * (this.brace > this.br ? 16 : 5))); const bk = this.br, duck = this.duck = ease((bk - 0.42) / 0.3);   // (the ground shakes: `brace` 0 to 1; knees bent and arms out for balance, at a big blow down with both hands over his head)
    // low: he crouches (0 or 1; limp.js too, as he comes up off the floor); up, air: his feet are off it, so high; limp: { S: the fall (limp.js), s: seconds since the blow }
    const lm = this.limp, lw = this.lw = lm ? limpAt(lm.S.f, lm.s) : 0, low = Math.max(this.low && !does ? 1 : 0, foursTick(this, dt, floor, does), lm ? kneesAt(lm.S.f, lm.s) : 0); this.cr += (low - this.cr) * (1 - Math.exp(-dt * (low > this.cr ? 11 : 9))); if (lm && lw > 0.98) this.cr = low; const cr = this.cr = this.cr < 0.002 ? 0 : this.cr, off = this.up && !lm, wasOff = this.wasOff; this.wasOff = off; this.ak += ((off ? 1 : 0) - this.ak) * (1 - Math.exp(-dt * (off ? 16 : 11))); this.land = Math.max(0, this.land - dt / 0.34); if (wasOff && !off && !lm) this.land = 1; const ld = this.land > 0 ? Math.sin(PI * (1 - this.land) ** 0.6) : 0, oy = this.y;
    const jump = this.fresh || Math.hypot(o.x - this.x, o.z - this.z) > 1.2;
    if (jump) { this.x = o.x; this.y = o.y; this.z = o.z; this.yaw = o.yaw; this.vx = this.vz = this.v = 0; this.hipY = L.hip; for (const l of this.legs) { this.home(l, 0, o.x, o.z, _a); l.x = _a.x; l.z = _a.z; l.y = floor(l.x, l.z) ?? o.y; l.yaw = this.yaw + l.side * 0.12; l.up = false; } this.look = 0; this.fresh = false; }
    const ix = dt > 0 ? (o.x - this.x) / dt : 0, iz = dt > 0 ? (o.z - this.z) / dt : 0, q = 1 - Math.exp(-dt * 14); if (!jump) { this.vx += (ix - this.vx) * q; this.vz += (iz - this.vz) * q; }
    const was = this.v; this.v = Math.hypot(this.vx, this.vz); this.x = o.x; this.y = o.y; this.z = o.z; const v = this.v, going = v > 0.12;
    // --- sitting down and getting up
    const seat = does && does.kind === 'seat' ? does : null; if (seat) this.sitTo = seat; this.sit = clamp(this.sit + (seat ? dt / 0.55 : -dt / 0.45), 0, 1); const s = ease(this.sit), st = this.sitTo;
    // --- which way the body faces: the head looks at once, the body comes after it
    let want = o.yaw; if (going) { const mv = wrap(Math.atan2(this.vx, this.vz) - o.yaw), back = Math.abs(mv) > 1.9; want += clamp(back ? wrap(mv + PI) : mv, -0.6, 0.6) * 0.75; this.turning = true; }
    else if (does) this.turning = true; else { const d = Math.abs(wrap(o.yaw - this.yaw)); if (d > 0.62) this.turning = true; else if (d < 0.06) this.turning = false; }
    if (seat) want = seat.yaw; if (this.turning) this.yaw = wrap(this.yaw + wrap(want - this.yaw) * (1 - Math.exp(-dt * (this.fw > 0.5 ? 3.6 : going ? 11 : 7)))); const over = wrap(o.yaw - this.yaw); if (Math.abs(over) > 1.25) this.yaw = wrap(o.yaw - Math.sign(over) * 1.25);
    this.look += (clamp(wrap(o.yaw - this.yaw), -1.2, 1.2) - this.look) * (1 - Math.exp(-dt * 22)); this.nod += (clamp(-o.pitch, -0.9, 0.9) - this.nod) * (1 - Math.exp(-dt * 22));
    // --- the steps
    const ahead0 = v > 0.05 ? (this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw)) / v : 1, fall = v > 0.12 ? Math.abs((floor(this.x + this.vx / v * 0.3, this.z + this.vz / v * 0.3) ?? this.y) - (floor(this.x - this.vx / v * 0.3, this.z - this.vz / v * 0.3) ?? this.y)) / 0.6 : 0, hill = this.hill = (this.hill || 0) + (clamp(fall / 0.5, 0, 1) - (this.hill || 0)) * (1 - Math.exp(-dt * 9)), cyc = (0.76 + 0.34 * v) * (0.72 + 0.28 * clamp(ahead0 * 1.4, 0, 1)) * (1 - 0.4 * hill), duty = clamp(0.64 - 0.075 * v, 0.4, 0.64);
    if (this.fw > 0) { if (this.fw > 0.5) for (const l of this.legs) { this.home(l, 0, this.x, this.z, _a); l.x = _a.x; l.z = _a.z; l.y = l.ty = floor(l.x, l.z) ?? this.y; l.yaw = this.yaw + l.side * 0.12; l.up = l.due = false; l.air = 0; l.p0 = 0; }   /* (on hands and knees his feet are nowhere: fours.js) */
    } else if (off || wasOff) { // off the floor: nothing holds the feet. They hang under him, drawn up a little on the top, one before the other if he was going; where he comes down they are nailed again
      const c = Math.cos(this.yaw), sn = Math.sin(this.yaw), split = 0.17 * clamp(v / 2.6, 0, 1) * (ahead0 < -0.3 ? -1 : 1), tuck = off ? clamp(this.air / 0.3, 0, 1) : 0; if (off && !wasOff) this.lead = this.legs[0].due || this.ph > 0.5 ? 1 : -1; for (const l of this.legs) {
        const m = l.side * (this.lead || 1), f = split * m - 0.035 * tuck; this.home(l, 0, this.x, this.z, _a); l.up = off; l.t = 0.5; l.due = false; l.p0 = 0; l.yaw += wrap(this.yaw + l.side * 0.12 - l.yaw) * (1 - Math.exp(-dt * 12)); l.x = _a.x + sn * f; l.z = _a.z + c * f; const fl = floor(l.x, l.z) ?? this.y; l.ty = fl; l.y = off ? Math.max(fl, this.y + 0.02 + (0.06 + 0.05 * (m > 0 ? 1 : 0)) * tuck) : fl; l.fx = l.x; l.fy = l.y; l.fz = l.z; l.fyaw = l.yaw; l.air = off ? 1 : 0;
        if (this.fk > 0.01 && off) { const k = this.fk, q = clamp(v / 4, 0, 1) * Math.max(-0.4, ahead0), w = Math.sin(this.T * 1.3 + l.side * 1.7); l.x -= sn * (0.3 * q - (l.side > 0 ? 0.1 : -0.04) - 0.035 * w) * k; l.z -= c * (0.3 * q - (l.side > 0 ? 0.1 : -0.04) - 0.035 * w) * k; l.y += ((l.side > 0 ? 0.16 : 0.04) + 0.16 * Math.abs(q) + 0.035 * w) * k; l.fx = l.x; l.fy = l.y; l.fz = l.z; } }   // (floating: nobody walks on air. The legs hang loose, one knee up, trailing behind as he flies, and stir)
    } else if (going && s < 0.5) {
      if (was <= 0.12 && !this.legs[0].up && !this.legs[1].up) { const c = Math.cos(this.yaw), sn = Math.sin(this.yaw), k = (l) => (l.x - this.x) * this.vx + (l.z - this.z) * this.vz; const f = k(this.legs[0]) <= k(this.legs[1]) ? 0 : 1; this.legs[f].due = true; this.ph = f ? 0.68 : 0.18; }
      const p0 = this.ph; this.ph += v * dt / cyc; const cross = (a) => Math.floor(p0 - a) !== Math.floor(this.ph - a);
      if (cross(0)) this.legs[0].due = true; if (cross(0.5)) this.legs[1].due = true; if (this.ph > 1) this.ph -= 1; for (let i = 0; i < 2; i++) if (this.legs[i].due && !this.legs[i].up) this.lift(i);
      for (let i = 0; i < 2; i++) { const l = this.legs[i]; const o2 = this.legs[1 - i], far = Math.hypot(l.x - this.x, l.z - this.z); if (!l.up && (!o2.up ? far > 0.3 + 0.1 * v : far > 0.44 && o2.t > 0.35)) { this.lift(i); this.ph = i ? 0.5 : 0; } }
    } else if (s < 0.5) {
      let worst = -1, wd = 0; for (let i = 0; i < 2; i++) { const l = this.legs[i]; if (l.up) { worst = -1; wd = 9; break; } this.home(l, 0, this.x, this.z, _a); const d = Math.hypot(l.x - _a.x, l.z - _a.z) / 0.055 + Math.abs(wrap(l.yaw - this.yaw - l.side * 0.12)) / 0.3; if (d > 1 && d > wd && lie < 0.3 && kn < 0.3) { wd = d; worst = i; } }
      if (worst >= 0) this.lift(worst);
    } else for (let i = 0; i < 2; i++) { const l = this.legs[i]; if (!l.up && !this.legs[1 - i].up) { this.sitFoot(l, st, _a); if (Math.hypot(l.x - _a.x, l.z - _a.z) > 0.04) this.lift(i); } }
    if (!off) for (const l of this.legs) {
      if (!l.up) { l.air = 0; continue; }
      l.dur = going ? clamp((1 - duty) * cyc / v, 0.16, 0.42) : 0.26; l.t = Math.min(1, l.t + dt / l.dur); const left = (1 - l.t) * l.dur;
      if (s >= 0.5) this.sitFoot(l, st, _a); else { const ahead = left + (going ? duty * cyc / v * 0.44 : 0); this.home(l, 0, this.x + this.vx * ahead, this.z + this.vz * ahead, _a); }
      const ty = (floor(_a.x, _a.z) ?? this.y) + (s >= 0.5 && st && st.rest || 0), e = ease(l.t), hi = Math.max(l.fy, ty), k = Math.sin(PI * l.t); l.x = mix(l.fx, _a.x, e); l.z = mix(l.fz, _a.z, e); l.yaw = l.fyaw + wrap(this.yaw + l.side * 0.12 - l.fyaw) * e;
      l.ty = ty; const base = mix(l.fy, ty, e); l.y = Math.max(base, base + (hi - base) * Math.min(1, k * 2)) + k * (0.045 + 0.028 * v); l.air = k; if (l.t >= 1) { l.up = false; l.y = ty; l.air = 0; }
    }
    if (s > 0.5 && st && st.feet > 0) for (const l of this.legs) { const k = ease(st.feet), c = Math.cos(st.yaw), sn = Math.sin(st.yaw), w = l.side * L.lx * 1.25, f = mix(0.36, 0.8, k), sw = 0.05 * k * Math.sin(this.T * 7 + l.side); l.x = st.x + c * (w + sw) + sn * f; l.z = st.z - sn * (w + sw) + c * f; l.y = this.y + 0.66 * k; l.up = false; }   // (nothing under his feet: they hang where down is, out in front of a bench that hangs)
    // (`rest` on a seat: how high over the floor his feet stand, the rail of a bar)
    // --- the hips: over the feet, a little lower the faster, down when a leg needs it
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), run = clamp((v - 1.7) / 1.2, 0, 1), sway = Math.sin(this.T * 0.55 + this.spec.shW * 40) * (going || does ? 0 : 0.014) + DW * 0.55 * Math.sin(this.T * 1.05 + this.spec.shW * 30) * (going ? 0.7 : 1) * (1 - lie) * (1 - 0.85 * kn), bob = going ? Math.cos(this.ph * TAU * 2 + 0.9) * (0.012 + 0.016 * run) : 0;
    let hx = this.x + fz * sway, hz = this.z - fx * sway, hy = this.y + L.hip - 0.014 * v + bob + Math.sin(this.T * 1.7) * 0.002;
    const max = (L.thigh + L.shin) * 0.996;
    for (const l of this.legs) { const px = hx + fz * l.side * L.lx, pz = hz - fx * l.side * L.lx, d2 = (l.x - px) ** 2 + (l.z - pz) ** 2, r = max * max - Math.min(d2, max * max * 0.6), lim = (l.up && l.t > 0.2 ? Math.min(l.y, l.ty + 0.22 * (1 - l.t)) : l.y) + L.ankle + Math.sqrt(r) + (l.up ? 0.16 * (1 - l.t) : 0.05) + L.drop; if (hy > lim) hy = lim; }
    if (cr > 0) { const k = cr * (1 - s) * (1 - lie); hy = Math.min(hy, mix(hy, this.y + L.hip - (L.thigh + L.shin) * (CROUCH.DEEP - 0.14 * clamp((B.belly - 0.13) / 0.2, 0, 1)), k)); hx -= fx * CROUCH.BACK * k; hz -= fz * CROUCH.BACK * k; } if (ld > 0 && !off) hy -= (0.075 + 0.05 * clamp((B.belly - 0.1) / 0.2, 0, 1)) * ld * (1 - cr); if (off || wasOff) this.hipY += this.y - oy;
    if (jump) this.hipY = hy; this.hipY += (hy - this.hipY) * (1 - Math.exp(-dt * (hy < this.hipY ? 60 : 16))); hy = this.hipY;
    if (s > 0 && st) { const over2 = Math.sin(PI * s) * 0.05; hx = mix(hx, st.x, s); hz = mix(hz, st.z, s); hy = mix(hy, st.y + (st.h ?? 0.45) + 0.08, s) + over2 * 0; }
    if (bk > 0.01) hy -= (0.05 * bk + 0.17 * duck) * (1 - s); if (lie > 0) hy = mix(hy, this.y + 0.155, lie); if (kn > 0) hy = mix(hy, this.y + L.thigh * 0.9 + 0.05, kn);
    // --- the trunk and the head: Mau Mau's rig
    const p = this.p, acc = dt > 0 ? clamp(((this.vx * fx + this.vz * fz) - this.leanV) / dt, -6, 6) : 0; this.leanV = this.vx * fx + this.vz * fz; this.lean += (clamp(acc * 0.02 + this.leanV * 0.035 + run * 0.1, -0.12, 0.3) - this.lean) * (1 - Math.exp(-dt * 8)); this.bump *= Math.exp(-dt * 7);
    const up = B.leanRest * (1 - s), use = this.use = (this.use || 0) + ((does && does.kind === 'machine' ? 1 : 0) - (this.use || 0)) * (1 - Math.exp(-dt * 7)), wee = this.wee = (this.wee || 0) + ((does && does.kind === 'wee' ? 1 : 0) - (this.wee || 0)) * (1 - Math.exp(-dt * 7));
    p.breath = Math.sin(this.T * 1.7); p.lean = -up * 0.96 + this.lean + use * 0.2 - wee * 0.1 + this.bump * 0.25 + Math.sin(PI * this.sit) * 0.35 + (B.stoop ? B.stoop * (1 - s) * (1 - lie) * (1 - run) * (this.mine ? 0.3 : 1) : 0); p.twist = this.swing * 0.12 + this.look * 0.18; p.side = going ? Math.sin(this.ph * TAU + 0.4) * 0.02 : 0; p.shrugL = p.shrugR = 0; if (this.fk > 0.01) { const k = this.fk * (this.mine ? 0.25 : 1); p.lean += (0.55 * clamp(this.leanV / 4, -0.35, 1) + 0.04 * Math.sin(this.T * 0.9)) * k; p.side += 0.07 * Math.sin(this.T * 0.7 + this.spec.shW * 20) * k; } const rock = this.T * 1.05 + this.spec.shW * 30, up2 = (1 - lie) * (1 - 0.88 * kn); p.side += DW * 1.25 * Math.sin(rock - 0.5) * up2; p.lean += (DW * 0.9 * Math.sin(rock * 0.77 + 1.3) + 0.06 * D2) * up2 - this.jolt * 0.06; p.twist += DW * 0.6 * Math.sin(rock * 0.6) * up2; p.lean += hv * 0.75 * (1 - kn * 0.75) + kn * 0.95; if (bk > 0.01) { p.lean += (0.14 * bk + 0.34 * duck) * (1 - s); p.side += 0.13 * bk * Math.sin(this.T * 7.3 + this.spec.shW * 60) * (1 - s); p.twist += 0.1 * bk * Math.sin(this.T * 5.1 + this.spec.shW * 90) * (1 - s); } if (lie > 0) { p.lean = mix(p.lean, 0, lie); p.side = mix(p.side, 0.06, lie); }
    p.hYaw = this.look * 0.82; p.hPitch = this.nod - (p.lean + up) * 0.7 + (going ? Math.cos(this.ph * TAU * 2) * 0.012 : 0); p.hPitch += kn * 0.5 + hv * 0.35; p.hRoll = DW * 1.5 * Math.sin(rock - 1.2) * up2; p.hPitch += (0.22 * D2 * (0.5 + 0.5 * Math.sin(rock * 0.5)) - 0.1 * this.jolt) * up2 - (this.hold ? 0.3 * ease(this.hold.u) : 0); if (lie > 0) { p.hYaw = mix(p.hYaw, 0.5, lie); p.hPitch = mix(p.hPitch, -0.05, lie); p.hRoll = 0.2 * lie; } p.rise = 0; if (cr > 0) { const k = cr * (1 - s) * (1 - lie), q = (this.mine ? CROUCH.MINE : CROUCH.LEAN) * k; p.lean += q; p.hPitch -= q * 0.75; } { const q = this.ak * 0.05 + ld * 0.13 * (this.mine ? 0.4 : 1) * (1 - cr); p.lean += q; p.hPitch -= q * 0.7; }
    this.signFace(dt, p, use); if (does && does.pose) does.pose(this, p); if (this.extra) this.extra.pose(this, p); if (this.jab || this.attn || this.cock || (this.sg && this.sg.g === 'hurl')) jabPose(this, p, dt);   // (a thing of a room may bring its own trunk and arms: `pose`, `arm`)
    this.seatM.makeRotationY(this.yaw).setPosition(hx, hy - B.hipY, hz); if (lie > 0) this.seatM.makeRotationY(this.yaw).multiply(_m.makeRotationX(-1.5 * lie)).setPosition(hx, hy, hz).multiply(_m.makeTranslation(0, -B.hipY, 0)); solveBody(B, this.seatM, p, this.k); if (this.fw > 0) foursTrunk(this, dt); if (lw > 0) { lm.S.to(lm.s); this.lf = feetAt(lm.S.f, lm.s); wearTrunk(this, lm.S, lw, this.lf); }
    // --- the legs, from the hips to the nailed feet
    this.hip.copy(this.k.pelvis); for (const l of this.legs) { this.leg(l, hx, hy, hz, fx, fz, s); if (this.fw > 0) foursLeg(this, l, floor); if (lw > 0 && this.lf > 0) wearLeg(this, l, lm.S, this.lf, lm.s > 1 ? 0.05 * Math.sin(PI * this.lf) : 0, lm.s > lm.S.f.l ? floor(l.ank.x, l.ank.z) ?? this.y : null); }
    this.armsStep(dt, fx, fz, going, run, s, does, use, wee, seat || st); if (this.fw > 0) for (const a of this.arms) foursArm(this, a, floor); if (lw > 0) for (const a of this.arms) wearArm(this, a, lm.S, lw, lm.s > lm.S.f.l ? floor(a.out.W.x, a.out.W.z) ?? this.y : null);
    this.eye.copy(B.headC).setZ(B.headC.z + B.headR * 0.55).setY(B.headC.y + B.headR * 0.12).applyMatrix4(this.k.head);
    return this;
  }
  home(l, _, x, z, o) { const w = this.L.lx * (this.v > 0.12 ? 0.72 : 1.12) * (1 + 0.7 * this.br + 0.35 * this.cr) + (this.dw || 0) * (0.18 + (this.v > 0.12 ? 0.3 * Math.sin(this.ph * TAU * 0.5 + this.T * 0.7) : 0.5 * Math.sin(this.T * 0.52 + l.side))), c = Math.cos(this.yaw), s = Math.sin(this.yaw), f = l.side * 0.012; return o.set(x + c * l.side * w + s * f, 0, z - s * l.side * w + c * f); }
  sitFoot(l, st, o) { if (st.cross) { const c = Math.cos(st.yaw), s = Math.sin(st.yaw), w = -0.1, f = 0.25 + this.B.belly * 0.2 - l.side * 0.055; return o.set(st.x + c * l.side * w + s * f, 0, st.z - s * l.side * w + c * f); } const c = Math.cos(st.yaw), s = Math.sin(st.yaw), w = this.L.lx * 1.15, f = 0.36 + this.B.belly * 0.2 + l.side * 0.04; return o.set(st.x + c * l.side * w + s * f, 0, st.z - s * l.side * w + c * f); }
  lift(i) { const l = this.legs[i]; l.up = true; l.due = false; l.t = 0; l.fx = l.x; l.fy = l.y; l.fz = l.z; l.fyaw = l.yaw; l.p0 = l.pitch; }
  leg(l, hx, hy, hz, fx, fz, s) {
    const cr = this.sitTo && this.sitTo.cross ? s : 0, ly = l.yaw - cr * l.side * 1.15; const L = this.L, H = l.hipP.set(l.side * L.lx, -L.drop, 0).applyMatrix4(_m.copy(this.k.pelvis)), sn = Math.sin(ly), cs = Math.cos(ly); let pitch = 0; const A = l.ank, max = (L.thigh + L.shin) * 0.998;
    const at = (p) => { const u = L.toe * (1 - Math.cos(p)) + L.ankle * Math.sin(p) * 0.9; A.set(l.x + sn * u, l.y + L.toe * Math.sin(p) + L.ankle * Math.cos(p), l.z + cs * u); };
    at(0); if (l.up) { const go = this.v > 0.12 ? 1 : 0.3; pitch = (l.p0 || 0) * (1 - ease(l.t * 1.5)) + Math.sin(PI * Math.min(1, l.t * 1.7)) * 0.42 * go - 0.26 * ease((l.t - 0.65) / 0.35) * go; at(Math.max(0, pitch)); }
    else for (let k = 0; k < 9 && A.distanceTo(H) > max; k++) { pitch += 0.09; at(pitch); }                // (the heel comes up, the toes stay)
    if (this.lk > 0) { const k = this.lk, q = (L.thigh + L.shin) * 0.955, c = Math.cos(this.yaw), sy = Math.sin(this.yaw), w = l.side * (L.lx * 1.5 + 0.05); _b.set(hx + c * w + sy * q, this.y + 0.075, hz - sy * w + c * q); A.lerp(_b, k); pitch = mix(pitch, -1.2 + l.side * 0.12, k); if (k > 0.5) { l.x = A.x; l.z = A.z; l.y = this.y; l.up = false; l.fresh2 = 1; } }
    if (this.kk > 0) { const k = this.kk, c = Math.cos(this.yaw), sy = Math.sin(this.yaw), w = l.side * (L.lx * 1.15), q = -(L.shin * 0.93); _b.set(hx + c * w + sy * q, this.y + 0.09, hz - sy * w + c * q); A.lerp(_b, k); pitch = mix(pitch, 1.35, k); if (k > 0.5) { l.x = hx + c * w; l.z = hz - sy * w; l.y = this.y; l.up = false; } }
    if (s > 0 && this.sitTo && this.sitTo.legs) { const w = l.side * (L.lx + 0.03), bent = l.side < 0, q = (L.thigh + L.shin) * (bent ? 0.6 : 0.94), c = Math.cos(this.yaw), sy = Math.sin(this.yaw); _b.set(hx + c * w + sy * q, this.sitTo.legs.y + (bent ? L.ankle - 0.03 : 0.03), hz - sy * w + c * q); A.lerp(_b, s); pitch = mix(pitch, bent ? 0.1 : -1.2 + l.side * 0.12, s); if (s > 0.5) { l.x = A.x; l.z = A.z; l.y = this.y; l.up = false; } }   // (lying back: one leg out, the other knee up)
    if (this.extra && l.side < 0 && this.extra.kick >= 0) { const k = this.extra.foot, c = Math.cos(l.yaw), sy = Math.sin(l.yaw); A.x += sy * 0.4 * k; A.z += c * 0.4 * k; A.y += 0.26 * Math.abs(k); pitch = -0.35 * k; }   // (a kick)
    l.pitch = pitch; _d.subVectors(A, H); let d = _d.length(); l.miss = Math.max(0, d - max); l.why = l.up ? l.t : -1; if (d > max) d = max; d = Math.max(d, Math.abs(L.thigh - L.shin) + 0.03); _d.normalize(); if (l.miss > 0) A.copy(H).addScaledVector(_d, d);
    const c = clamp((L.thigh ** 2 + d * d - L.shin ** 2) / (2 * L.thigh * d), -1, 1), b = Math.sqrt(1 - c * c); _e.set(fx * 0.7 + sn * 0.5 + Math.cos(this.yaw) * l.side * 0.1, s * 0.6 + this.lk * 2 - (this.kk || 0) * 1.2, fz * 0.7 + cs * 0.5 - Math.sin(this.yaw) * l.side * 0.1); { const q = this.cr * (1 - s); if (q > 0) { const o = q * (0.32 + this.B.belly * 1.1); _e.x += Math.cos(this.yaw) * l.side * o; _e.z -= Math.sin(this.yaw) * l.side * o; _e.y += 0.25 * q; } } if (cr > 0) _e.lerp(_c.set(Math.cos(this.yaw) * l.side + fx * 0.35, 0.12, -Math.sin(this.yaw) * l.side + fz * 0.35), cr);   // (cross-legged: his knees go out to the sides)
    _e.addScaledVector(_d, -(_e.dot(_d))); _e.normalize();
    const K = l.knee.copy(H).addScaledVector(_d, L.thigh * c).addScaledVector(_e, L.thigh * b);
    const bone = (m, a, q, f) => { _a.subVectors(a, q).normalize(); _b.copy(f).addScaledVector(_a, -f.dot(_a)).normalize(); _c.crossVectors(_a, _b); m.makeBasis(_c, _a, _b).setPosition(a); };
    _f.copy(_e); bone(l.th, H, K, _f); bone(l.sh, K, A, _f);
    _a.set(0, Math.cos(pitch), 0).addScaledVector(_b.set(sn, 0, cs), Math.sin(pitch)); _b.set(sn, 0, cs).multiplyScalar(Math.cos(pitch)); _b.y = -Math.sin(pitch); _c.crossVectors(_a, _b); l.ft.makeBasis(_c, _a, _b).setPosition(A);
  }
  signFace(dt, p, use) {
    const F = this.face; let mouth = 'line', brow = 0, lift = 0, open = 0.3, low = 0; this.handBig += (0 - this.handBig) * (1 - Math.exp(-dt * 10));
    if (this.sg) { const g = this.sg; g.t += dt; if (g.t > SIGNS[g.g]) this.sg = null; else { mouth = FACES[g.g]; brow = g.g === 'bird' || g.g === 'slit' || g.g === 'wag' ? 0.8 : 0; lift = g.g === 'wave' || g.g === 'ok' || g.g === 'clap' ? 0.7 : 0.1; low = 0.25; open = 0.5; if (g.g === 'wag') p.hYaw += Math.sin(g.t * 16) * 0.12; if (g.g === 'shove') p.lean += 0.24 * Math.sin(clamp(g.t / 0.5, 0, 1) * PI); if (g.g === 'bird') { p.lean += 0.08; p.hRoll -= 0.08; } if (g.g === 'slap' && g.at) { const u = g.t - g.at.in, q = g.at.side < 0 ? -1 : 1, w = u < -0.1 ? -ease(g.t / 0.2) : u < 0.1 ? mix(-1, 1, ease((u + 0.1) / 0.2)) : 1 - ease((u - 0.1) / 0.35); p.twist += q * w * 0.5; p.lean += 0.2 * Math.sin(PI * clamp((u + 0.15) / 0.5, 0, 1)); } } }
    else if (this.heave > 0) { mouth = 'aw'; open = 1; brow = 0.3; lift = 0.6; } else if (use > 0.5) { mouth = 'grit'; brow = 0.35; lift = 0.1; } else if (this.hold && this.hold.u > 0.6) { mouth = 'o'; open = 0; } else if (this.drunk >= 2.2 && !this.down) { mouth = 'grin'; open = 0.35 + 0.2 * Math.sin(this.T * 0.7); lift = 0.35; }
    if (this.mood) { this.mood.t -= dt; if (this.mood.t <= 0) this.mood = null; else { mouth = this.mood.mouth; lift = this.mood.lift ?? 0.6; brow = this.mood.brow ?? 0; open = this.mood.open ?? 0.7; } }
    F.mouth = mouth; F.open += (open - F.open) * 0.2; const k = 1 - Math.exp(-dt * 12); this.nextBlink -= dt; this.blink += dt; if (this.nextBlink < 0) { this.blink = 0; this.nextBlink = 1.5 + this.rnd() * 4; } const bl = this.blink < 0.16 ? Math.sin(this.blink / 0.16 * PI) : 0;
    for (let i = 0; i < 2; i++) { F.brow[i].lift += (lift - F.brow[i].lift) * k; F.brow[i].tilt += (brow - F.brow[i].tilt) * k; F.lid[i] = Math.max(bl, 0.1 + brow * 0.15 + 0.22 * ease((this.drunk - 2.2) / 1) + 0.16 * ease((this.drunk - 3.6) / 1.4) * (i ? 1 : 0.5) + this.lk); F.low[i] += (low - F.low[i]) * k; F.px[i] += (clamp((this.look - p.hYaw) * 1.2, -0.8, 0.8) - F.px[i]) * k; F.py[i] += (0 - F.py[i]) * k; }
  }
  // the arms: they hang and swing against the legs; a hand that has something to do goes there (its goal), the elbow follows
  armsStep(dt, fx, fz, going, run, s, does, use, wee, seat) {
    const B = this.B, k = this.k, z = (l) => (l.x - this.x) * fx + (l.z - this.z) * fz, rel = clamp(z(this.legs[1]) - z(this.legs[0]), -0.6, 0.6); this.swing += (rel * (1 - s) - this.swing) * (1 - Math.exp(-dt * 16));
    const rt = this.rt || (this.rt = new M4()), P0 = (this.P0 || (this.P0 = new V())).setFromMatrixPosition(k.pelvis);
    for (const a of this.arms) {
      rt.makeRotationY(this.yaw);
      const i = a.side > 0 ? 0 : 1, S = k.sh[i], sd = a.side, th = sd * this.swing * (0.95 + run * 0.5) + 0.05 + this.lean * 0.3, out = clamp((Math.max(B.bellyR.x, B.hipR || 0) + B.armR1 + 0.035 - B.shW) / (B.upper + B.fore * 0.75), 0.1, 0.42) + 0.03 + 0.42 * this.ak + (this.fk || 0) * (0.22 + 0.07 * Math.sin(this.T * 1.1 + sd)), bend = 0.22 + Math.max(0, th) * 0.35 + run * 0.95 + 0.75 * this.ak;
      const dir = (ang, ab, o) => o.set(sd * Math.sin(ab), -Math.cos(ab) * Math.cos(ang), Math.cos(ab) * Math.sin(ang)).applyMatrix4(rt);
      dir(th - run * 0.25, out, _a); _b.copy(S).addScaledVector(_a, B.upper); dir(th + bend, out * 0.55, _c); _d.copy(_b).addScaledVector(_c, B.fore);           // elbow, wrist hanging
      const Z0 = _c.clone(), Y0 = new V(sd, 0, 0.25).applyMatrix4(rt); let shape = run > 0.5 ? 'fist' : 'rest', W = _d.clone(), pole = new V().subVectors(_b, S).addScaledVector(new V().subVectors(_d, S).normalize(), -new V().subVectors(_b, S).dot(new V().subVectors(_d, S).normalize())); if (pole.lengthSq() < 1e-6) pole.set(0, 0, -1).applyMatrix4(rt); pole.normalize();
      const g = a.goal, on = this.goalOf(a, i, does, use, wee, s, seat, rt, P0); if (on && does && does.rest && s > 0.35) this.overBar(a, g, i, dt, rt); else a.src = null; a.w += ((on ? 1 : 0) - a.w) * (1 - Math.exp(-dt * (g.fast ? 34 : this.sg ? 13 : 8)));
      const w = ease(a.w); if (a.w > 0.004) { if (g.on) { a.gW = (a.gW || new V()).copy(g.W); a.gZ = (a.gZ || new V()).copy(g.Z); a.gY = (a.gY || new V()).copy(g.Y); a.gP = (a.gP || new V()).copy(g.pole); a.gs = g.shape; a.rel = new V().copy(g.W).sub(P0); } else if (a.gW) a.gW.copy(P0).add(a.rel); if (a.gW) { W.lerp(a.gW, w); Z0.lerp(a.gZ, w).normalize(); Y0.lerp(a.gY, w); pole.lerp(a.gP, w).normalize(); if (w > 0.4) shape = a.gs; } }
      // the elbow: on its circle, toward the pole
      _a.subVectors(W, S); let d = _a.length(); _a.normalize(); const mx = (B.upper + B.fore) * 0.998, dd = clamp(d, Math.abs(B.upper - B.fore) + 0.09, mx); if (dd !== d) W.copy(S).addScaledVector(_a, dd); d = dd;
      pole.addScaledVector(_a, -pole.dot(_a)); if (pole.lengthSq() < 1e-6) pole.set(0, -1, 0).addScaledVector(_a, _a.y); pole.normalize(); const c = clamp((B.upper ** 2 + d * d - B.fore ** 2) / (2 * B.upper * d), -1, 1);
      const o = a.out; o.S.copy(S); o.E.copy(S).addScaledVector(_a, B.upper * c).addScaledVector(pole, B.upper * Math.sqrt(1 - c * c)); o.W.copy(W);
      // the hand goes on from the forearm, bent at the wrist 50 degrees at most
      _b.subVectors(o.W, o.E).normalize(); const an = _b.angleTo(Z0); if (an > 0.87) { _c.crossVectors(_b, Z0); if (_c.lengthSq() < 1e-8) _c.set(1, 0, 0); Z0.copy(_b).applyAxisAngle(_c.normalize(), 0.87); }
      o.Z.copy(Z0); o.Y.copy(Y0).addScaledVector(Z0, -Y0.dot(Z0)); if (o.Y.lengthSq() < 1e-5) o.Y.set(0, 0, 1).applyMatrix4(rt).addScaledVector(Z0, -Z0.z); o.Y.normalize(); o.X.crossVectors(o.Y, o.Z).normalize(); o.Y.crossVectors(o.Z, o.X); o.hand.makeBasis(o.X, o.Y, o.Z).setPosition(o.W); a.shape = shape;
    }
  }
  // at a bar (`rest`) a hand that goes from one thing to another goes over the counter, not through it: from where it was to where it has to be, a little up on the way
  overBar(a, g, i, dt, rt) {
    const G = this.sg, src = G && (i === 1 || G.g === 'clap') && G.t <= SIGNS[G.g] - 0.28 ? G.g : i ? 'table' : 'drink'; if (a.src !== src) { if (a.src && a.gW) { a.from = { W: a.gW.clone(), Z: a.gZ.clone(), Y: a.gY.clone(), P: a.gP.clone(), shape: a.gs }; a.sw = 0; } else a.sw = 1; a.src = src; }
    if (src === 'table') g.pole.set(a.side, -0.12, -0.45).applyMatrix4(rt);   // (his elbow out to the side: his forearm lies on the bar)
    if (a.sw < 1) { a.sw = Math.min(1, a.sw + dt / 0.42); const k = ease(a.sw), f = a.from; g.W.lerpVectors(f.W, g.W, k); g.W.y += 0.09 * Math.sin(PI * k); g.Z.lerpVectors(f.Z, g.Z, k).normalize(); g.Y.lerpVectors(f.Y, g.Y, k); g.pole.lerpVectors(f.P, g.pole, k); if (a.sw < 0.45) g.shape = f.shape; }
  }
  // where a hand has to be now, if anywhere (its goal, in the world): a sign, the machine's sides, the cards
  goalOf(a, i, does, use, wee, s, seat, rt, P0) {
    const g = a.goal, B = this.B, k = this.k, sd = a.side, hc = k.hc, lk = this.lk || 0, R = (x, y, z, o) => o.set(x, y, z).applyMatrix4(rt), T = this.T; g.on = g.fast = 0; g.pole.set(sd * 0.5, -1, -0.2).applyMatrix4(rt);
    const mine = this.mine; if (lk > 0.12) { const c = Math.cos(this.yaw), sn = Math.sin(this.yaw), X = sd * (B.shW + 0.24), Q = -0.2 + sd * 0.1; g.on = 1; g.W.set(P0.x + c * X + sn * Q, this.y + 0.05, P0.z - sn * X + c * Q); R(sd * 0.8, 0.02, 0.35 * sd, g.Z).normalize(); g.Y.set(0, 1, 0); g.pole.set(0, 0.4, 0); R(sd * 0.6, 0.3, -0.6, g.pole); g.shape = 'rest'; return g; }
    if (s < 0.3 && lk < 0.1) { let q = aloft(this, a, i, g, rt); if (q === undefined && this.jab) q = sore(this, a, i, g, rt); if (q !== undefined) return q; }   // (a coin up behind his head, and the throw: jab.js)
    if (this.extra && s < 0.3) { const q = this.extra.arm(this, a, i, g, rt); if (q !== undefined) return q; }   // (a slap, hands up, a pistol: guests/moves.js)
    if (this.wrist && s < 0.3 && !this.load && lk < 0.1) { const q = this.wrist(this, a, i, g, rt); if (q !== undefined) return q; }   // (the hologram watch before his eyes, and the finger that presses it: watch/arm.js)
    if (this.inHand && s < 0.3 && !this.load && lk < 0.1) { const q = this.inHand(this, a, i, g, rt); if (q !== undefined) return q; }   // (what he holds: held/list.js)
    if (this.load && s < 0.3) { // a box in both hands (rooms/igre/boxview.js): { w half its width, y how high in the house, ahead how far before him, k how far it has come }
      const q = this.load; g.on = 1; R(sd * (q.w + 0.034), 0, q.ahead - 0.06, g.W); g.W.x += this.x; g.W.z += this.z; g.W.y = q.y - 0.03; R(-sd * 0.1, 0.05, 1, g.Z).normalize(); R(sd * 0.75, -0.6, 0, g.Y).normalize(); R(sd * 0.7, -0.9, -0.3, g.pole); g.shape = 'open'; return g; }
    if (i === 0 && this.hold && this.holdGoal && s < 0.3) return this.holdGoal(this, this.hold, g);
    const put = (x, y, z, Z, Y, shape) => { g.on = 1; if (mine) { z += 0.17; x *= 1.12; y -= 0.05; } R(x, 0, z, g.W); g.W.add(hc); g.W.y = hc.y + y; R(...Z, g.Z).normalize(); R(...Y, g.Y).normalize(); g.shape = shape; return g; };
    if (this.br > 0.1 && !does && !(i === 0 && this.hold)) { const r = B.headR, q = this.duck; if (q > 0.35) return put(sd * r * 0.62, r * 0.62, r * 0.18, [-sd * 0.95, 0.3, -0.05], [0, 1, 0], 'flat'); if (this.br > 0.16) return put(sd * (B.shW + 0.3), -r * 2.2 + 0.09 * Math.sin(T * 8 + sd * 1.4 + B.shW * 50), 0.16 + 0.06 * Math.sin(T * 6.1 + sd), [sd, 0.05, 0.25], [0, 1, 0], 'open'); }
    if (this.sg && this.sg.g === 'shove') { // both hands on a thing, and a push
      const q = this.sg.t, to = this.sg.at || this, dx = to.x - this.x, dz = to.z - this.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d, far = Math.min(d, 0.56) + (q > 0.18 ? 0.09 * Math.exp(-(q - 0.18) * 6) : -0.12 * (1 - q / 0.18)); if (q > 0.55) return null;
      g.on = 1; g.W.set(this.x + fx * far + fz * sd * 0.13, (to.y ?? this.y) + (this.mine ? 1.12 : 1.02), this.z + fz * far - fx * sd * 0.13); g.Z.set(fx, 0.75, fz).normalize(); g.Y.set(-fx, 0.6, -fz).normalize(); g.shape = 'flat'; return g;
    }
    if (this.sg && this.sg.g === 'pull') { // two fingers over the top of a thing, and it comes (at: where they are, t s after)
      if (i === 0 || this.sg.t > 0.95 || !this.sg.at) return null; const q = this.sg.at(this.sg.t), dx = q.x - k.sh[1].x, dz = q.z - k.sh[1].z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d, L = 0.155 * (B.handScale || 1), over = 0.05 * (1 - clamp(this.sg.t / 0.26, 0, 1)); g.on = 1; g.Z.set(fx, -0.42, fz).normalize(); g.W.set(q.x, q.y + 0.012 + over, q.z).addScaledVector(g.Z, -L); g.Y.set(fx * 0.4, 1, fz * 0.4).normalize(); g.pole.set(0.5 * fz - 0.2 * fx, -1, -0.5 * fx - 0.2 * fz); g.shape = 'rest'; return g;
    }
    if (this.sg && this.sg.g === 'toss') { // something small out of his hand to the floor before him
      const q = this.sg.t; if (i === 0 || q > 0.3) return null; const k = ease(q / 0.16), m = mine ? 0.1 : 0; g.on = 1; R(-0.2 + 0.03 * k, 0, mix(0.2, 0.5, k) + m, g.W); g.W.add(P0); g.W.y = this.y + mix(0.98, 1.1, k) + (mine ? 0.06 : 0); R(0.05, mix(-0.5, 0.25, k), 1, g.Z).normalize(); R(-0.75, 0.45, 0, g.Y).normalize(); g.shape = k < 0.75 ? 'novcic' : 'open'; return g;
    }
    if (this.sg && this.sg.g === 'slap') { // a slap in somebody's face (at: where it is, `in`: s till it lands there, side -1: with the left): wound up for everybody to see, through, and back
      const q = this.sg.at; if (!q || i !== (q.side < 0 ? 0 : 1)) return null; const u = this.sg.t - q.in, o = k.sh[i]; if (u > 0.34) return null; const dx = q.x - o.x, dz = q.z - o.z, d = Math.hypot(dx, dz) || 1, w = u < -0.1 ? 1 : 1 - ease((u + 0.1) / 0.2) * 1.8, an = Math.atan2(dx, dz) - w * 1.25 * -sd, r = Math.min((B.upper + B.fore) * (u < -0.1 ? 0.78 : 0.97), Math.max(0.24, d - 0.13 * (B.handScale || 1))), hy = q.y - o.y;
      const fx = Math.sin(an), fz = Math.cos(an); g.on = 1; g.fast = u > -0.12 ? 1 : 0; g.W.set(o.x + fx * r, o.y + clamp(hy, -0.45, 0.35) + 0.1 * Math.max(0, w), o.z + fz * r); g.Z.set(fx, 0.35, fz).normalize(); g.Y.set(fz * sd, 0.05, -fx * sd).normalize(); g.pole.set(sd * 0.6, -0.8, -0.3).applyMatrix4(rt); g.shape = 'flat'; if (!mine) this.handBig = Math.max(this.handBig, 0.5); return g;
    }
    if (this.sg && this.sg.g === 'touch') { // one finger on a spot (at: where in the house): the glass wall
      const q = this.sg.t, to = this.sg.at, S = k.sh[1]; if (i === 0 || !to || q > 0.5) return null; g.Z.set(to.x - S.x, to.y - S.y, to.z - S.z); const d = g.Z.length() || 1; g.Z.divideScalar(d); g.on = 1; g.W.copy(S).addScaledVector(g.Z, Math.min((B.upper + B.fore) * 0.97, Math.max(0.16, d - 0.185 * (B.handScale || 1) - 0.07 * (1 - ease(q / 0.2)) - 0.05 * ease((q - 0.36) / 0.14)))); g.Y.set(0, 1, 0); g.shape = 'point'; return g;
    }
    if (does && does.arm) { const q = does.arm(this, a, i, g, rt); if (q !== undefined) return q; }
    if (this.sg && (i === 1 || this.sg.g === 'clap') && !(does && does.rest && this.sg.t > SIGNS[this.sg.g] - 0.28)) {
      const t = this.sg.t, e = t > SIGNS[this.sg.g] - 0.28 ? 0 : 1, r = B.headR; this.handBig = Math.max(this.handBig, i === 1 ? { bird: 0.6, ok: 0.55, wag: 0.5, point: 0.3, wave: 0.35, slit: 0.35 }[this.sg.g] || 0 : 0) * (e || 0.9) * (this.mine ? 0.12 : 1); if (!e) return null;
      // (his own head's turn is in them: a sign goes where he looks)
      const y = this.look; if (Math.abs(y) > 0.01) rt.multiply(new M4().makeRotationY(y * 0.8));
      switch (this.sg.g) {
        // (mine: his own hands where his own eyes see them: till 1 Jan his wave was beside the picture, his clap under it)
        case 'bird': { const pump = Math.max(0, Math.sin((t - 0.15) * 13)) * (t < 0.75 ? 1 : 0); return put(-r * 1.35, -r * 0.55 + pump * 0.05, r * 1.9 + pump * 0.03, [0.05, 1, 0.12], [0, 0, 1], 'bird'); }
        case 'ok': return put(-r * 1.4, -r * 0.6, r * 1.9, [0.05, 1, 0.1], [0, 0, -1], 'ok');
        case 'wag': { const q = Math.sin(t * 15) * 0.42; return put(-r * 1.3 + q * 0.05, -r * 0.6, r * 1.9, [-q, 1, 0.1], [0, 0, -1], 'point'); }
        case 'wave': { const q = Math.sin(t * 13) * 0.55; return put(-r * (mine ? 1.45 : 2.1) + q * 0.07, r * (mine ? -0.5 : 0.35), r * (mine ? 1.9 : 1.1), [-q * 0.9 - 0.1, 1, 0.05], [0, 0, -1], 'open'); }
        case 'point': return put(-r * 0.75, -r * 0.8, r * 2.7 + Math.max(0, Math.sin(t * 9)) * 0.04, [0.1, 0.02 - Math.sin(this.nod) * 0.6, 1], [0, 1, 0], 'point');
        case 'slit': { const q = clamp((t - 0.25) / 0.6, 0, 1); return t < 1 ? put(mix(r * 0.55, -r * 0.95, ease(q)), -r * 1.08, r * 0.95, [0.95, 0.1, 0.1], [0, 0.35, 1], 'flat') : put(-r * 0.75, -r * 0.8, r * 2.6, [0.1, 0, 1], [0, 1, 0], 'point'); }
        case 'clap': { const q = Math.abs(Math.sin(t * 11)) * 0.075; return put(sd * (0.012 + q), -r * (mine ? 1.25 : 1.75), r * 1.85, [-sd * 0.12, 0.75, 0.62], [sd, 0, 0], 'flat'); }
      }
    }
    const low = (x, y, z, Z, Y, shape) => { g.on = 1; R(x, 0, z, g.W); g.W.x += this.x; g.W.z += this.z; g.W.y = this.y + y; R(...Z, g.Z).normalize(); R(...Y, g.Y).normalize(); g.shape = shape; return g; };
    if (this.cr > 0.25 && !does && s < 0.1 && !(i === 0 && this.hold)) { // crouched: his forearms over his knees, the hands hanging before them
      const l = this.legs[i], q = this.L.tr; g.on = 1; R(-sd * 0.02, 0, 1, _a); g.W.copy(l.knee).addScaledVector(_a, 0.045); g.W.y += q + B.armR1 + 0.06 + 0.05 * clamp(this.v * 2, 0, 1); R(-sd * 0.3, -0.35, 0.85, g.Z).normalize(); R(sd * 0.15, 0.8, 0.45, g.Y).normalize(); R(sd * 0.6, -0.8, -0.4, g.pole); g.shape = 'rest'; return g; }
    if (does && does.kind === 'machine') { const tap = Math.max(0, Math.sin(T * 7.3 + i * 2.1) - 0.86) * 7; return low(sd * (does.w || 0.335), (does.top || 0.93) - 0.015, (does.reach || 0.33) + 0.0, [-sd * 0.18, -0.12 - tap * 0.1, 1], [sd * 0.82, 0.55, 0], 'open'); }
    if (does && does.kind === 'sick') return low(sd * 0.17, 0.45, 0.44, [-sd * 0.35, -0.25, 0.9], [sd * 0.4, 0.9, 0], 'open');
    if (does && does.kind === 'wee') return i ? low(-0.035, this.L.hip - 0.03, 0.2 + B.belly * 0.6, [0.5, -0.45, 0.6], [-0.5, 0.6, 0.4], 'fist') : low(B.bellyR.x + 0.05, this.L.hip + 0.03, 0.02, [-0.35, -0.3, 0.9], [1, 0.2, 0], 'fist');
    if (does && does.kind === 'seat' && s > 0.35) { const ty = (does.table || 0.76) + does.y - this.y, c = does.cards; const at = (x, y, z, Z, Y, sh) => { g.on = 1; R(x, 0, z, g.W); g.W.x += does.x; g.W.z += does.z; g.W.y = this.y + ty + y; R(...Z, g.Z).normalize(); R(...Y, g.Y).normalize(); g.shape = sh; return g; };
      const f = Math.max(0.3, B.belly + 0.17) + (does.reach || 0); if (i === 0) return c ? at(0.08, 0.1, f + 0.06, [-0.28, 0.82, 0.35], [0.1, -0.35, 1], 'hold') : at(0.17 + (does.wide || 0), B.armR1 + 0.012, f + 0.06, [-0.5 + (does.wide || 0) * 2, 0, 0.8], [0, 1, 0], 'rest'); const tap = c && does.turn ? Math.max(0, Math.sin(T * 5)) * 0.05 : 0; return at(-0.17 - (does.wide || 0), B.armR1 + 0.014 + tap, f + 0.07, [0.45 - (does.wide || 0) * 2, 0, 0.8], [0, 1, 0], 'rest'); }
    return null;
  }
}
