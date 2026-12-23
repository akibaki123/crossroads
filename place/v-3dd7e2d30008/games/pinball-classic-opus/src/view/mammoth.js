// The big toy: a mammoth in a block of ice. It breathes, looks at the ball, and its trunk takes it.
import * as THREE from 'three';
import * as T from '../table.js';
import { V, Batch, MATS, box, cyl, sph, ico, cone, tube } from './kit.js';
const FUR = ['#a8481a', '#8f3a14', '#bb5a22', '#7c300f', '#c96a2b'], IV = '#fff3d8';
const busyNow = (s) => s.trunk.mode !== 'idle'; const ease = (u) => u * u * (3 - 2 * u), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Mammoth {
  constructor(scene) {
    this.root = new THREE.Group(); scene.add(this.root); this.body = new THREE.Group(); this.root.add(this.body); this.head = new THREE.Group(); this.body.add(this.head);
    const P = V(10.75, 34, 0); this.root.position.copy(P); // everything below is relative to this
    const b = new Batch(); let seed = 11; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const tuft = (B, x, y, z, s, out, col) => { const d = Math.atan2(out[0], out[1]); B.add('matte', cone(0.42 * s, 1.7 * s, 5), col, x, y, z, Math.PI - 0.35, d, 0, 1, 1, 1); };
    // body and hump
    b.add('matte', ico(1, 2), FUR[1], 0, 3.6, 0.2, 0, 0, 0, 3.5, 3.1, 3.7); b.add('matte', ico(1, 2), FUR[0], 0, 5.6, 0.6, 0, 0, 0, 2.5, 1.9, 2.6);
    for (let k = 0; k < 5; k++) for (let i = 0; i < 20; i++) { const a = (i + (k % 2) * 0.5 + r() * 0.3) / 20 * Math.PI * 2, y = 5.9 - k * 1.05, rr = [2.3, 3.0, 3.4, 3.5, 3.4][k]; tuft(b, Math.sin(a) * rr, y, 0.3 + Math.cos(a) * rr * 1.03, 0.85 + r() * 0.4, [Math.sin(a), Math.cos(a)], FUR[Math.floor(r() * 5)]); }
    for (const s of [-1, 1]) { b.add('matte', cyl(0.85, 1.0, 3.0, 10), FUR[3], s * 1.75, 1.4, 3.6); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; tuft(b, s * 1.75 + Math.sin(a) * 0.85, 1.6 + r() * 0.5, 3.6 + Math.cos(a) * 0.85, 0.62, [Math.sin(a), Math.cos(a)], FUR[Math.floor(r() * 4)]); } for (let i = -1; i <= 1; i++) b.add('gloss', sph(0.26, 10, 8), IV, s * 1.75 + i * 0.45, 0.24, 4.5 - Math.abs(i) * 0.12, 0, 0, 0, 1, 1, 0.8); }
    b.build(this.body);
    // head
    const h = new Batch(); this.head.position.set(0, 5.1, 3.0);
    h.add('matte', ico(1, 2), FUR[0], 0, 0.5, 0, 0, 0, 0, 1.95, 1.95, 1.75); h.add('matte', ico(1, 2), FUR[2], 0, 2.0, -0.2, 0, 0, 0, 1.25, 1.15, 1.15); h.add('matte', ico(1, 1), FUR[0], 0, -0.55, 0.9, 0, 0, 0, 1.15, 0.95, 1.0);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; tuft(h, Math.sin(a) * 0.95, 2.35 + r() * 0.3, -0.2 + Math.cos(a) * 0.9, 0.75, [Math.sin(a), Math.cos(a)], FUR[Math.floor(r() * 5)]); } for (let i = 0; i < 6; i++) h.add('matte', cone(0.24, 1.3, 5), FUR[Math.floor(r() * 5)], (r() - 0.5) * 1.1, 3.35, -0.2 + (r() - 0.5) * 0.8, (r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.9);
    for (let i = 0; i < 7; i++) tuft(h, (i - 3) * 0.42, 1.5 + 0.1 * Math.cos(i), 1.35, 0.55, [(i - 3) * 0.2, 1], FUR[i % 5]); // fringe
    for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1; tuft(h, s * (1.5 + r() * 0.35), 0.2 - r() * 1.2, 0.5 - r() * 0.9, 0.7, [s, 0.35], FUR[Math.floor(r() * 5)]); }
    for (const s of [-1, 1]) { // tusks
      const pts = [[0.85, -0.75, 1.35], [1.45, -1.55, 2.0], [2.15, -1.95, 2.9], [2.55, -1.3, 3.75], [2.25, -0.2, 4.15], [1.55, 0.55, 4.05]].map((p) => new THREE.Vector3(p[0] * s, p[1], p[2])); const c = new THREE.CatmullRomCurve3(pts);
      for (let i = 0; i < 22; i++) { const u = i / 22, a = c.getPoint(u), q = c.getPoint(u + 1 / 22), l = a.distanceTo(q), m = a.clone().add(q).multiplyScalar(0.5), g = cyl(0.4 * (1 - (u + 0.045) ** 1.6 * 0.86), 0.4 * (1 - u ** 1.6 * 0.86), l * 1.06, 12); const o = new THREE.Object3D(); o.position.copy(m); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(a).normalize()); o.updateMatrix(); g.applyMatrix4(o.matrix); h.add('gloss', g, i < 2 ? '#c98a4a' : IV); }
    }
    h.build(this.head);
    // eyes, lids, ears, jaw: they move
    const eyeM = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.2, emissive: '#ffb030', emissiveIntensity: 0 }), pupM = new THREE.MeshStandardMaterial({ color: '#1a0c06', roughness: 0.15 }), furM = new THREE.MeshStandardMaterial({ color: FUR[3], roughness: 0.8, flatShading: true }); this.eyeM = eyeM; this.eyes = []; this.lids = []; this.ears = [];
    for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.92, 0.62, 1.42); const w = new THREE.Mesh(sph(0.42), eyeM), p = new THREE.Mesh(sph(0.2), pupM); p.position.z = 0.3; e.add(w); const pg = new THREE.Group(); pg.add(p); e.add(pg); this.eyes.push(pg); const lid = new THREE.Mesh(new THREE.SphereGeometry(0.47, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), furM); e.add(lid); this.lids.push(lid); this.head.add(e);
      const ear = new THREE.Group(); ear.position.set(s * 1.75, 0.9, -0.15); const em = new THREE.Mesh(ico(1, 1), furM); em.scale.set(0.95, 1.2, 0.25); em.position.set(s * 0.8, -0.35, 0); em.castShadow = true; const ei = new THREE.Mesh(ico(1, 1), new THREE.MeshStandardMaterial({ color: '#d98a6a', roughness: 0.8, flatShading: true })); ei.scale.set(0.68, 0.9, 0.2); ei.position.set(s * 0.8, -0.35, 0.13); ear.add(em, ei); this.head.add(ear); this.ears.push(ear); }
    this.jaw = new THREE.Group(); this.jaw.position.set(0, -1.05, 0.5); const jm = new THREE.Mesh(ico(1, 1), furM); jm.scale.set(0.85, 0.35, 0.95); jm.position.set(0, -0.2, 0.5); const mm = new THREE.Mesh(sph(0.7), new THREE.MeshStandardMaterial({ color: '#c23a3a', roughness: 0.5 })); mm.scale.set(1, 0.3, 1.1); mm.position.set(0, 0.02, 0.5); this.jaw.add(jm, mm); this.head.add(this.jaw);
    // trunk: rings along a curve, moved every frame
    this.N = 26; const tg = cyl(1, 1, 1, 12); this.trunk = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ roughness: 0.75, flatShading: true }), this.N); this.trunk.castShadow = true; this.trunk.receiveShadow = true; this.trunk.frustumCulled = false; for (let i = 0; i < this.N; i++) this.trunk.setColorAt(i, new THREE.Color(i % 2 ? FUR[0] : FUR[2])); scene.add(this.trunk);
    this.tip = new THREE.Vector3(); this.tipV = new THREE.Vector3(); this.tipGoal = new THREE.Vector3(); this.tip.copy(V(10.75, 28.6, 2));
    // the ice
    this.ice = new THREE.Group(); scene.add(this.ice); this.shards = []; const im = MATS.ice.clone(); this.iceM = im; im.vertexColors = false; im.color.set('#6fcff8'); im.opacity = 0.36; im.envMapIntensity = 0.9; im.emissive = new THREE.Color('#1a86d8'); im.emissiveIntensity = 0.3;
    const spots = [[10.75, 28.9, 1.3, 1.5, 4.4], [9.2, 29.4, 1.2, 1.35, 5.2], [12.3, 29.4, 1.2, 1.35, 5.2], [10.0, 29.9, 3.8, 1.5, 4.6], [11.6, 29.9, 3.9, 1.5, 4.6], [8.4, 31.2, 1.6, 1.5, 6.2], [13.1, 31.2, 1.6, 1.4, 6.2], [10.75, 30.6, 6.4, 1.8, 4.2], [8.7, 32.6, 4.4, 1.7, 5.4], [12.8, 32.6, 4.4, 1.7, 5.4], [9.7, 32.6, 7.4, 1.7, 3.6], [11.9, 32.8, 7.4, 1.7, 3.6]];
    spots.forEach(([x, y, z, w, hh], i) => { const g = new THREE.CylinderGeometry(0.35, 1, 1, 6, 1); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const a = p.getX(k) * 7.1 + p.getZ(k) * 3.3 + i; p.setX(k, p.getX(k) * (1 + 0.16 * Math.sin(a * 3))); p.setY(k, p.getY(k) + (p.getY(k) > 0 ? p.getX(k) * 0.6 : 0)); } g.computeVertexNormals(); const m = new THREE.Mesh(g, im); m.position.copy(V(x, y, z)); m.scale.set(w, hh, w); m.rotation.set((r() - 0.5) * 0.25, r() * 6, (x - 10.75) * -0.06); m.renderOrder = 3; m.userData = { home: m.position.clone(), s: m.scale.clone(), k: 1 }; this.ice.add(m); this.shards.push(m); });
    this.left = 1; this.shake = 0; this.awake = 0; this.roarT = 0; this.blinkT = 2; this.t = 0; this.lookAt = new THREE.Vector3(); this.wantJaw = 0; this.throwT = 0; this.stomp = 0;
  }
  setIce(frac) { // how much of the block still stands; returns the broken pieces' places
    const n = Math.ceil(this.shards.length * frac), out = []; this.shards.forEach((m, i) => { const keep = i >= this.shards.length - n; if (!keep && m.visible) { out.push(m.position.clone()); m.visible = false; } else if (keep && !m.visible) { m.visible = true; m.userData.k = 0; } }); return out;
  }
  hit(v) { this.shake = Math.min(1, 0.35 + v / 160); }
  roar(s = 1.6) { this.roarT = s; }
  tick(dt, sim, awake, ball) {
    this.t += dt; const t = this.t; this.awake += ((awake ? 1 : 0) - this.awake) * Math.min(1, dt * 3); const A = this.awake; this.shake = Math.max(0, this.shake - dt * 2.6); this.roarT = Math.max(0, this.roarT - dt); const roar = Math.min(1, this.roarT * 2.5);
    for (const m of this.shards) if (m.userData.k < 1) { m.userData.k = Math.min(1, m.userData.k + dt * 0.9); m.scale.copy(m.userData.s).multiplyScalar(0.02 + 0.98 * ease(m.userData.k)); }
    if (awake) { this.snortT = (this.snortT ?? 4) - dt; if (this.snortT < 0 && !busyNow(sim)) { this.snortT = 5 + Math.random() * 5; this.snort = true; } }
    const sh = Math.sin(t * 55) * this.shake; this.ice.position.x = sh * 0.09; this.body.position.set(sh * 0.12, Math.sin(t * 1.5) * 0.07 * A, 0); this.body.rotation.z = sh * 0.02;
    const k = sim.trunk, busy = k.mode !== 'idle' && k.mode !== 'back';
    // eyes and head follow the ball
    if (ball) this.lookAt.lerp(ball, Math.min(1, dt * 7)); const hp = this.root.position; const dx = clamp((this.lookAt.x - hp.x) / 12, -1, 1), dz = clamp((this.lookAt.z - hp.z - 8) / 16, -1, 1);
    this.head.rotation.y += ((dx * 0.42 * A) - this.head.rotation.y) * Math.min(1, dt * 5); const wx = (k.mode === 'wind' ? -0.35 : k.mode === 'back' && k.t < 0.25 ? 0.3 : 0) - roar * 0.38 + 0.1 * dz * A + 0.12 * (1 - A); this.head.rotation.x += (wx - this.head.rotation.x) * Math.min(1, dt * 9); this.head.rotation.z = Math.sin(t * 34) * 0.03 * roar + sh * 0.03;
    for (const e of this.eyes) { e.rotation.y = dx * 0.7; e.rotation.x = 0.25 + dz * 0.3; }
    this.blinkT -= dt; if (this.blinkT < -0.14) this.blinkT = 1.6 + Math.random() * 3; const shut = this.blinkT < 0 ? 1 : 0, op = A * (1 - shut); for (const l of this.lids) l.rotation.x = 1.55 - op * 1.75 + roar * 0.2; this.eyeM.emissiveIntensity = roar * 1.6 + A * 0.12;
    this.ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.y = s * (-0.35 + Math.sin(t * 2.1 + i) * 0.12 * A - roar * 0.5 * Math.sin(t * 18)); e.rotation.z = s * Math.sin(t * 1.3) * 0.07 * A; });
    const jw = Math.max(roar, k.mode === 'grab' && k.plan === 'swallow' && k.t > 0.7 ? 1 : 0); this.jaw.rotation.x += (jw * 0.75 - this.jaw.rotation.x) * Math.min(1, dt * 14);
    // trunk tip
    const g = this.tipGoal; if (busy) { g.copy(V(k.x, k.y, k.z + 0.55)); if (k.mode === 'grab' && k.t < 0.3) g.y += 0.4; } else if (k.mode === 'back' && k.t < 0.22) g.copy(V(9.6, 28.4, 12)); else if (roar > 0) g.copy(V(10.75 + Math.sin(t * 9) * 0.8, 26.4, 10.5)); else g.copy(V(10.75 + Math.sin(t * 1.1) * 0.7 * A, 27.9 + Math.sin(t * 0.8) * 0.25, 2.1 + Math.sin(t * 1.7) * 0.25 * A + (1 - A) * 0.2));
    const rate = busy ? (k.t < 0.3 && k.mode === 'grab' ? 16 : 60) : 7; this.tip.lerp(g, Math.min(1, dt * rate));
    this.root.updateMatrixWorld(true); const B = this.head.localToWorld(new THREE.Vector3(0, -0.35, 1.5)), E = this.tip, up = clamp((E.y - B.y) / 6, -1, 1); const c1 = B.clone().add(new THREE.Vector3(0, -0.9 - (1 - Math.abs(up)) * 0.8, 1.9 + Math.max(0, up) * 1.8)), c2 = E.clone().add(new THREE.Vector3(0, up > 0 ? -2.6 : 1.5, up > 0 ? 1.0 : 0.6)); const cv = new THREE.CubicBezierCurve3(B, c1, c2, E), o = new THREE.Object3D(), a = new THREE.Vector3(), b = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < this.N; i++) { const u = i / this.N; cv.getPoint(u, a); cv.getPoint(u + 1 / this.N, b); o.position.copy(a).add(b).multiplyScalar(0.5); const l = a.distanceTo(b); o.quaternion.setFromUnitVectors(UP, b.sub(a).normalize()); const w = (0.86 - 0.5 * u) * (i % 2 ? 1 : 1.09) * (i > this.N - 3 ? 1.12 : 1); o.scale.set(w, l * 1.25, w); o.updateMatrix(); this.trunk.setMatrixAt(i, o.matrix); } this.trunk.instanceMatrix.needsUpdate = true;
  }
}
