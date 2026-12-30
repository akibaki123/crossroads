// How dropped things look and fly: one drawing a kind, however many lie there. The coin is steel, small, a worn 5 with a rim; the till's (guests/look.js, worth 50) are fat and gold.
import * as THREE from 'three';
import { COIN } from './grip.js';
const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function lathe(P, n) { const g = new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r, y)), n); return g.toNonIndexed(); }
function coin() { // a coin's outline turned round: a rim, a face a little under it, and a raised ring on it
  const { R, T } = COIN, h = T / 2, P = [[0, -h + 0.0006], [R * 0.8, -h + 0.0006], [R * 0.86, -h], [R * 0.97, -h], [R, -h * 0.6], [R, h * 0.6], [R * 0.97, h], [R * 0.86, h], [R * 0.8, h - 0.0006], [0, h - 0.0006]], g = lathe(P, 14); g.computeVertexNormals(); const n = g.attributes.position.count, c = new Float32Array(n * 3), p = g.attributes.position; for (let i = 0; i < n; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)) / R, k = r > 0.83 ? 0.82 : 0.42; c[i * 3] = 0.84 * k; c[i * 3 + 1] = 0.88 * k; c[i * 3 + 2] = 0.95 * k; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
export const LOOKS = { coin: { geo: coin, mat: () => new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 110, specular: 0xb0b8c4, emissive: 0x3c4048 }), up: COIN.T / 2, fly: { T: 0.5, UP: 0.5, SPIN: 21 } } };
export function drawn(kind, n) { const L = LOOKS[kind], m = new THREE.InstancedMesh(L.geo(), L.mat(), n); m.frustumCulled = false; m.count = 0; m.visible = false; return m; }
// where a thing is s seconds after it left the hand: an arc to the floor, two hops, a roll on its edge, and it falls flat. o: { x y z, q (turn), rest: it lies, down: it has hit the floor }
const E = new THREE.Euler(), Y = new THREE.Vector3(0, 1, 0);
export const flat = (c, q) => q.setFromAxisAngle(Y, (c.b[0] * 37 + c.b[2] * 23) % 6.28);
export function flight(c, s, o) {
  const L = LOOKS[c.k], F = L.fly, dx = c.b[0] - c.a[0], dz = c.b[2] - c.a[2], d = Math.hypot(dx, dz), T1 = F.T, T2 = T1 + 0.5 + d * 0.15; if (s >= T2 + 0.5) { o.x = c.b[0]; o.y = c.b[1] + L.up; o.z = c.b[2]; flat(c, o.q); o.rest = o.down = true; return o; }
  const k = clamp(s / T1, 0, 1), u = clamp((s - T1) / (T2 - T1), 0, 1), q = k < 1 ? k * 0.72 : 0.72 + 0.28 * (1 - (1 - u) ** 2), roll = s < T2 ? 1 : Math.exp(-(s - T2) * 8), hop = s < T1 ? 0 : 0.08 * Math.max(0, Math.sin((s - T1) * 17)) * Math.exp(-(s - T1) * 7), h = k < 1 ? (c.a[1] - c.b[1]) * (1 - k * k) + F.UP * 4 * k * (1 - k) * 0.6 : hop;
  o.x = c.a[0] + dx * q; o.z = c.a[2] + dz * q; o.y = c.b[1] + L.up + h + COIN.R * roll; E.set(k < 1 ? s * F.SPIN : 0, Math.atan2(dx, dz), 0, 'YXZ'); o.q.setFromEuler(E); if (k >= 1 || roll < 1) { E.set(0, Math.atan2(dx, dz) + (k < 1 ? 0 : (s - T1) * 0.9), PI / 2 * roll + (s > T2 ? Math.sin(s * 42) * 0.25 * roll * (1 - roll) : 0), 'YXZ'); o.q.setFromEuler(E); } o.rest = s > T2 + 0.2; o.down = k >= 1; return o;
}
// "-5" and "+5" over the middle of his screen, small, with what is left under it
export function money(n, left, word) { const e = document.createElement('div'); e.className = 'dinar'; e.style.cssText = `position:fixed;left:50%;top:66%;z-index:12;pointer-events:none;text-align:center;font:900 max(20px,3.4vh) "Trebuchet MS",system-ui,sans-serif;color:${n < 0 ? '#ff8a70' : '#8dffa0'};text-shadow:0 2px 5px #000,0 0 2px #000;font-variant-numeric:tabular-nums`; e.innerHTML = `${n < 0 ? '−' : '+'}${Math.abs(n)}${left == null ? '' : `<div style="font-size:.52em;color:#ffeed2;opacity:.85">${left} ${word}</div>`}`; for (const o of document.querySelectorAll('.dinar')) o.remove(); document.body.append(e); e.animate([{ transform: 'translate(-50%,12px) scale(.8)', opacity: 0 }, { transform: 'translate(-50%,0) scale(1)', opacity: 1, offset: 0.14 }, { transform: 'translate(-50%,-4px)', opacity: 1, offset: 0.7 }, { transform: `translate(-50%,${n < 0 ? 24 : -26}px)`, opacity: 0 }], { duration: 1300 }).onfinish = () => e.remove(); }
