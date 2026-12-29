// THE WHOLE PLACE FALLS A STOREY. The earthquake slot asks the queue of big events for it (ctx.events.ask('quake', FALLS.secs)); from then on it is nobody's play any more: every page reads the event's begin off the house's
// clock and works out from it where the ground is, so all see the same, whoever is far from the machine, comes in the middle or has slept behind another window. Pure but for Dust.
//   rumble, the fall in one go, the thud, the sea as a wall round the bay, two small shocks, then it groans back up in jerks
import * as THREE from 'three';
export const FALLS = { rumble: 1.9, fall: 0.62, hold: 29, rise: 5.6, secs: 40, shocks: [[9, 0.3], [19.5, 0.22]], air: 0.34 }, JERKS = 6;   // s; secs: all of it with a breath after; shocks: [s after the thud, how hard]; air: m that people and loose things hang behind
const ease = (u) => u * u * (3 - 2 * u), cl = (v) => Math.max(0, Math.min(1, v)), F = FALLS, DOWN = F.rumble + F.fall, UP = DOWN + F.hold, OVER = UP + F.rise;
export const REST = { on: false, phase: '', k: 0, air: 0, shake: 0, swing: 0, rattle: 0, t: -1 };
// t: s since it began -> k how far down (0..1), air: m the loose ones are above the ground, shake: for whoever looks, swing: of what hangs, rattle: of what stands loose
export function quakeAt(t) {
  if (!(t >= 0) || t > OVER + 3) return REST;
  if (t < F.rumble) { const u = t / F.rumble; return { on: true, phase: 'rumble', t, k: 0, air: 0, shake: 0.12 + 0.4 * u * u, swing: 0.05 + 0.16 * u, rattle: 0.25 + 0.5 * u }; }
  if (t < DOWN) { const u = (t - F.rumble) / F.fall; return { on: true, phase: 'fall', t, k: u * u, air: F.air * Math.sin(cl((u - 0.08) / 1.25) * Math.PI), shake: 0.3, swing: 0.24, rattle: 0.2 }; }
  if (t < UP) { const s = t - DOWN; let shake = Math.exp(-s * 2.6), kick = 0; for (const [a, h] of F.shocks) if (s > a) kick += h * Math.exp(-(s - a) * 1.6) * cl((s - a) * 6);
    return { on: true, phase: 'down', t, k: 1 - 0.05 * Math.exp(-s * 7) * Math.abs(Math.sin(s * 13)), air: F.air * Math.sin(cl((s / F.fall + 0.92) / 1.25) * Math.PI), shake: Math.max(shake, kick), swing: 0.34 * Math.exp(-s * 0.32) + kick * 0.3, rattle: Math.exp(-s * 1.8) + kick }; }
  if (t < OVER) { const u = (t - UP) / F.rise * JERKS, i = Math.floor(u), f = u - i, slip = ease(cl(f / 0.62)); return { on: true, phase: 'up', t, k: 1 - (i + slip) / JERKS, air: 0, shake: 0.07 + 0.11 * (1 - f), swing: 0.09, rattle: 0.3 * (1 - f) }; }
  const s = t - OVER; return { on: true, phase: 'home', t, k: 0, air: 0, shake: 0.4 * Math.exp(-s * 3), swing: 0.12 * Math.exp(-s), rattle: 0.4 * Math.exp(-s * 3) };
}
export const PHASES = ['rumble', 'fall', 'down', 'up', 'home'];

// dust and small stones that come down round whoever looks, wherever he is: one draw, only there while it shakes
export class Dust {
  constructor(scene, n = 150) {
    this.n = n; this.L = Array.from({ length: n }, () => ({ t: 0 })); this.next = 0; this.due = 0; this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.85 }), n); this.m.frustumCulled = false; this.m.visible = false; scene.add(this.m);
    const c = new THREE.Color(); for (let i = 0; i < n; i++) this.m.setColorAt(i, c.set(['#c8a890', '#8a6a6a', '#e0c8a8', '#6a4a52'][i % 4])); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.A = new THREE.Vector3(0.6, 0.7, 0.4).normalize(); this.P = new THREE.Vector3(); this.S = new THREE.Vector3();
  }
  frame(dt, q, cam, floorY) {
    let any = false; const e = cam.matrixWorld.elements, rate = q.on ? (q.phase === 'rumble' ? 45 * q.rattle : q.phase === 'fall' ? 120 : 90 * q.rattle) : 0; this.due += rate * dt; const y0 = floorY;
    while (this.due > 1) { this.due--; const b = this.L[this.next = (this.next + 1) % this.n], a = (Math.random() - 0.5) * 2.1, r = 2.2 + Math.random() * 9, fx = -e[8], fz = -e[10], l = Math.hypot(fx, fz) || 1, c = Math.cos(a), s = Math.sin(a); Object.assign(b, { x: cam.position.x + (fx * c - fz * s) / l * r, z: cam.position.z + (fz * c + fx * s) / l * r, y: cam.position.y + 1.2 + Math.random() * 2.6, v: -0.5, t: 1.6, s: 0.008 + Math.random() ** 3 * 0.04, w: Math.random() * 9 }); }
    this.L.forEach((b, i) => { if (b.t > 0) { any = true; b.t -= dt; b.v -= 9.8 * dt; b.y += b.v * dt; if (b.y < y0 + b.s) { b.y = y0 + b.s; b.v = -b.v * 0.28; } this.M.compose(this.P.set(b.x, b.y, b.z), this.Q.setFromAxisAngle(this.A, b.w + b.t * 7), this.S.setScalar(b.t > 0 ? b.s * Math.min(1, b.t * 4) : 0)); } else this.M.makeScale(0, 0, 0); this.m.setMatrixAt(i, this.M); });
    this.m.visible = any; if (any) this.m.instanceMatrix.needsUpdate = true;
  }
}
