// Something is behind Mammoth. Whoever stops right beside the machine sees a hair of red light round a door in the wall behind it, and hears, very low, a band and chips. Nothing on the way past, nothing to
// press, nothing for the others to see: his own eyes and ears only. When a room hangs on arcade.tajna this goes by itself (build.js).
import * as THREE from 'three';
import { kitOf } from '../../sound/thump.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const NEAR = { x: 0.62, z: -1.12, full: 0.24, none: 0.48, wait: 0.7 };   // the spot on either side of the machine, how near to it, how long he must stand there
export const nearness = (lx, lz) => clamp((NEAR.none - Math.hypot(Math.abs(lx) - NEAR.x, lz - NEAR.z)) / (NEAR.none - NEAR.full), 0, 1);
export function tajna(kit) {
  const r = kit.room, c = Math.cos(r.yaw), s = Math.sin(r.yaw), at = (x, z) => [r.x + x * c + z * s, r.z - x * s + z * c], G = new THREE.Group(), K = kitOf(kit.snd), W = 0.415, H = 1.96, Z = -2.731;
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 4; const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 64, 0); for (const [q, a] of [[0, 0], [0.25, 0.1], [0.42, 0.42], [0.5, 1], [0.58, 0.42], [0.75, 0.1], [1, 0]]) g.addColorStop(q, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 64, 4);
  const soft = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: 0xff1408, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }), hair = new THREE.MeshBasicMaterial({ color: 0xff6a4a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  const bar = (m, w, h, px, py, dz, turn = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), [X, Y] = at(px, Z + dz); q.position.set(X, r.y + py, Y); q.rotation.order = 'YXZ'; q.rotation.set(0, r.yaw, turn); q.renderOrder = 5; G.add(q); };
  for (const k of [-1, 1]) { bar(hair, 0.006, H, k * W, H / 2, 0.002); bar(soft, 0.34, H, k * W, H / 2, 0.001); } bar(hair, 0.006, 2 * W, 0, H, 0.002, Math.PI / 2); bar(soft, 0.34, 2 * W, 0, H, 0.001, Math.PI / 2); G.visible = false; kit.group.add(G);
  let k = 0, still = 0, beat = 0, n = 0; const [SX, SZ] = at(0, -3.4), BASS = [98, 123.5, 146.8, 164.8, 174.6, 164.8, 146.8, 123.5, 131, 164.8, 196, 220, 146.8, 185, 220, 185], R = Math.random;
  return { get k() { return k; }, frame(dt, t) {
    const e = kit.eye(), dx = e ? e.x - r.x : 0, dz = e ? e.z - r.z : 0, want = e && !kit.alone() ? nearness(dx * c - dz * s, dx * s + dz * c) : 0; still = want > 0 ? still + dt : 0; const to = still > NEAR.wait ? want : 0; k += (to - k) * (1 - Math.exp(-dt * (to > k ? 1.6 : 4))); if (k < 0.01 && !to) k = 0; G.visible = k > 0;
    if (!k) { beat = 0; return; } const f = 0.86 + 0.09 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 7.7) * Math.sin(t * 1.3); hair.opacity = 0.8 * k * f; soft.opacity = 0.3 * k * f;
    // behind a wall: a walking bass, a brush on the off beat, now and then somebody's chips
    if ((beat -= dt) > 0) return; beat += 0.42; if (beat < 0) beat = 0.42; const q = K.ready(); if (!q) return; const A = q.ctx(), g2 = q.spot(SX, SZ, 1.7), T = A.currentTime + 0.02, v = k * k; K.tone(A, g2, BASS[n % 16] / 2, T, 0.36, 'triangle', 0.075 * v); if (n % 2) K.hiss(A, g2, T, 0.07, 0.016 * v, 900, 0.7, 'lowpass'); if (n % 8 === 5) for (const h of [220, 277, 330]) K.tone(A, g2, h, T, 0.3, 'sine', 0.007 * v);
    if (R() < 0.22) { let u = T + R() * 0.2; for (let i = 0; i < 4 + R() * 6; i++) { K.tone(A, g2, 1500 + R() * 700, u, 0.03, 'sine', 0.012 * v); u += 0.035 + R() * 0.05; } } n++;
  } };
}
