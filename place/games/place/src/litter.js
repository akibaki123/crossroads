// What people leave behind them: empty bottles standing where they were put down, a puddle that dries. Two or three draws while there is any, none before.
import * as THREE from 'three';
import { HOUSE } from './drunk.js';
const P = { 1: [[0, 0.005], [0.039, 0.012], [0.0415, 0.03], [0.0415, 0.135], [0.036, 0.17], [0.02, 0.225], [0.018, 0.262], [0.02, 0.277], [0.013, 0.277], [0.012, 0.2]], 2: [[0, 0.004], [0.034, 0.006], [0.037, 0.03], [0.037, 0.168], [0.03, 0.205], [0.0155, 0.236], [0.0155, 0.306], [0.01, 0.306], [0.009, 0.2]] };
const make = (k) => { const g = new THREE.LatheGeometry(P[k].map((p) => new THREE.Vector2(p[0] * 0.8, p[1] * 0.8)), 10), c = new Float32Array(g.attributes.position.count * 3), y = g.attributes.position; for (let i = 0; i < y.count; i++) { const h = y.getY(i) / 0.8, l = h > 0.052 && h < 0.142; const q = k === 1 ? (l ? [0.85, 0.78, 0.6] : [0.09, 0.3, 0.1]) : l ? [0.85, 0.6, 0.1] : h > 0.228 ? [0.08, 0.13, 0.55] : [0.5, 0.56, 0.5]; c.set(q, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), HOUSE.EMPTIES); m.frustumCulled = false; m.count = 0; m.visible = false; return m; };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
export class Litter {
  constructor(scene) { this.b = null; this.scene = scene; this.key = null; this.pud = []; }
  update(S, now) {
    if (S.empties !== this.key) { this.key = S.empties; if (S.empties.length && !this.b) { this.b = [make(1), make(2)]; this.scene.add(...this.b); } if (this.b) this.b.forEach((m, k) => { const L = S.empties.filter((q) => q[0] === k + 1); m.count = L.length; m.visible = L.length > 0; L.forEach((q, i) => { _e.set(0, q[4], 0); m.setMatrixAt(i, _m.compose(_p.set(q[1], q[2], q[3]), _q.setFromEuler(_e), _s)); }); m.instanceMatrix.needsUpdate = true; }); }
    S.puddles.forEach((q, i) => { let m = this.pud[i]; if (!m) { const s = new THREE.Shape(); for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2, r = 0.2 * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 5)); s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * 0.8); } m = this.pud[i] = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshLambertMaterial({ color: 0xa8c430, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; this.scene.add(m); } const u = (now - q[3]) / HOUSE.PUDDLE; m.visible = u < 1; m.position.set(q[0], q[1] + 0.017, q[2]); m.scale.setScalar(Math.min(1, u * 60 + 0.2) * (1 - 0.35 * u)); m.material.opacity = 0.9 * (1 - u * u); });
    for (let i = S.puddles.length; i < this.pud.length; i++) this.pud[i].visible = false;
  }
}
