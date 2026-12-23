// Smoke, sparks of a lighter and what comes up: soft round puffs that drift, widen and fade, in one draw for the whole house (nothing drawn while there is none).
import * as THREE from 'three';
const N = 150, sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export class Puffs {
  constructor(scene) {
    this.L = Array.from({ length: N }, () => ({ t: 9, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, al: 0, up: 0, dr: 1, c: [1, 1, 1], fl: -99, hard: 0 })); this.k = 0;
    const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(N * 3); this.c = new Float32Array(N * 4); this.s = new Float32Array(N * 2); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('aS', new THREE.BufferAttribute(this.s, 2));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 700 } }, vertexShader: 'attribute vec4 aC; attribute vec2 aS; varying vec4 vC; varying float vH, vS; uniform float h; void main() { vC = aC; vH = aS.y; vec4 q = modelViewMatrix * vec4(position, 1.0); vS = fract(position.x * 13.1 + aS.x * 0.7); gl_PointSize = min(900.0, aS.x * h / max(0.15, -q.z)); gl_Position = projectionMatrix * q; }',
      fragmentShader: 'varying vec4 vC; varying float vH, vS; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q), w = 0.5 + 0.5 * sin(q.x * 4.0 + vS * 9.0) * cos(q.y * 5.0 - vS * 7.0), a = mix(smoothstep(1.0, 0.1, r) * (0.55 + 0.45 * w), smoothstep(1.0, 0.86, r), vH) * vC.a; if (a < 0.004) discard; gl_FragColor = vec4(vC.rgb * (1.0 + vH * 0.35 * (0.4 - r)), a);\n#include <colorspace_fragment>\n}' });
    this.o = new THREE.Points(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 6; this.o.visible = false; scene.add(this.o);
  }
  put(at, dir, n, o) { for (let i = 0; i < n; i++) { const q = this.L[this.k++ % N], j = o.jit ?? 0.02, r = () => Math.random() - 0.5, v = o.speed * (0.7 + 0.6 * Math.random()), s = o.spread ?? 0.3; Object.assign(q, { t: -(o.over ?? 0) * i / n, life: o.life * (0.8 + 0.4 * Math.random()), x: at.x + r() * j, y: at.y + r() * j, z: at.z + r() * j, vx: (dir.x + r() * s) * v, vy: (dir.y + r() * s) * v, vz: (dir.z + r() * s) * v, a: o.from, b: o.to * (0.75 + 0.5 * Math.random()), al: o.alpha, up: o.up ?? 0, dr: o.drag ?? 1.6, c: o.color, fl: o.floor ?? -99, hard: o.hard ? 1 : 0 }); } }
  // a drag breathed out: a big cloud everybody sees
  cloud(at, dir) { this.put(at, dir, 26, { speed: 0.95, spread: 0.34, life: 4.2, from: 0.05, to: 0.62, alpha: 0.17, up: 0.05, drag: 1.5, over: 1.0, color: [0.3, 0.31, 0.32] }); }
  wisp(at) { this.put(at, { x: 0, y: 1, z: 0 }, 1, { speed: 0.12, spread: 0.3, life: 2.2, from: 0.012, to: 0.09, alpha: 0.16, up: 0.06, drag: 0.6, color: [0.34, 0.35, 0.36] }); }
  flame(at) { this.put(at, { x: 0, y: 1, z: 0 }, 1, { speed: 0.1, spread: 0.2, life: 0.12, from: 0.03, to: 0.012, alpha: 0.95, hard: 1, jit: 0.002, color: Math.random() > 0.4 ? [1, 0.62, 0.12] : [1, 0.9, 0.45] }); }
  // cartoon: bright round drops, no more
  sick(at, dir, floor) { this.put(at, dir, 22, { speed: 1.35, spread: 0.2, life: 0.75, from: 0.05, to: 0.035, alpha: 1, up: -5.5, drag: 0.1, over: 0.45, floor, hard: 1, jit: 0.03, color: Math.random() > 0.5 ? [0.62, 0.85, 0.12] : [0.95, 0.72, 0.16] }); }
  update(dt, height, fov) {
    let on = false; for (let i = 0; i < N; i++) { const q = this.L[i]; if (q.t < q.life) { q.t += dt; on = true; if (q.t > 0) { const d = Math.exp(-dt * q.dr); q.vx *= d; q.vz *= d; q.vy = q.vy * d + q.up * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.fl) { q.y = q.fl; q.t = q.life; } } } const u = Math.max(0, q.t) / q.life, live = q.t > 0 && q.t < q.life; this.p[i * 3] = q.x; this.p[i * 3 + 1] = q.y; this.p[i * 3 + 2] = q.z; this.s[i * 2] = live ? q.a + (q.b - q.a) * Math.sqrt(u) : 0; this.s[i * 2 + 1] = q.hard; this.c[i * 4] = q.c[0]; this.c[i * 4 + 1] = q.c[1]; this.c[i * 4 + 2] = q.c[2]; this.c[i * 4 + 3] = live ? q.al * (q.hard ? 1 : sm(0, 0.12, u) * (1 - sm(0.35, 1, u))) : 0; }
    this.o.visible = on; if (!on) return; for (const k of ['position', 'aC', 'aS']) this.g.attributes[k].needsUpdate = true; this.m.uniforms.h.value = height / 2 / Math.tan(fov * Math.PI / 360);
  }
}
