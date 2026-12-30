// What comes down round him while the ground shakes, and after the great wave (core/wave.js): dust and small stones, then drops of water.
import * as THREE from 'three';
// dust and small stones that come down round whoever looks, wherever he is: one draw, only there while it shakes
export class Dust {
  constructor(scene, n = 150) {
    this.n = n; this.L = Array.from({ length: n }, () => ({ t: 0 })); this.next = 0; this.due = 0; this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.85 }), n); this.m.frustumCulled = false; this.m.visible = false; scene.add(this.m);
    const c = this.c = new THREE.Color(); for (let i = 0; i < n; i++) this.m.setColorAt(i, c.set(['#c8a890', '#8a6a6a', '#e0c8a8', '#6a4a52'][i % 4])); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.A = new THREE.Vector3(0.6, 0.7, 0.4).normalize(); this.P = new THREE.Vector3(); this.S = new THREE.Vector3();
  }
  frame(dt, q, cam, floorY) {
    let any = false; const e = cam.matrixWorld.elements, wet = q.on && q.t > 13.6, rate = !q.on ? 0 : wet ? 70 * q.wet : 60 * q.rattle; if (wet !== !!this.wet) { this.wet = wet; for (let i = 0; i < this.n; i++) this.m.setColorAt(i, this.c.set(wet ? ['#bfe4ee', '#8fc4d8', '#e8f6fa'][i % 3] : ['#c8a890', '#8a6a6a', '#e0c8a8', '#6a4a52'][i % 4])); this.m.instanceColor.needsUpdate = true; this.m.material.emissive.set(wet ? '#5f8794' : '#000000'); } this.due += rate * dt; const y0 = floorY;
    while (this.due > 1) { this.due--; const b = this.L[this.next = (this.next + 1) % this.n], a = (Math.random() - 0.5) * 2.1, r = 2.2 + Math.random() * 9, fx = -e[8], fz = -e[10], l = Math.hypot(fx, fz) || 1, c = Math.cos(a), s = Math.sin(a); Object.assign(b, { x: cam.position.x + (fx * c - fz * s) / l * r, z: cam.position.z + (fz * c + fx * s) / l * r, y: cam.position.y + 1.2 + Math.random() * 2.6, v: -0.5, t: 1.6, s: 0.008 + Math.random() ** 3 * 0.04, w: Math.random() * 9 }); }
    this.L.forEach((b, i) => { if (b.t > 0) { any = true; b.t -= dt; b.v -= 9.8 * dt; b.y += b.v * dt; if (b.y < y0 + b.s) { b.y = y0 + b.s; b.v = -b.v * 0.28; } const k = b.s * Math.min(1, Math.max(0, b.t) * 4) * (this.wet ? 0.45 : 1); this.M.compose(this.P.set(b.x, b.y, b.z), this.Q.setFromAxisAngle(this.A, this.wet ? 0 : b.w + b.t * 7), this.S.set(k, this.wet ? k * 3.4 : k, k)); } else this.M.makeScale(0, 0, 0); this.m.setMatrixAt(i, this.M); });
    this.m.visible = any; if (any) this.m.instanceMatrix.needsUpdate = true;
  }
}
