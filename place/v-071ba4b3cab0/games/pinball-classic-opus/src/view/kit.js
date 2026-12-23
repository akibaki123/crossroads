// Small tools for building the machine: a batch that merges coloured parts into a few meshes, tubes, ribbons.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from '../table.js';
export const V = (x, y, z = 0) => new THREE.Vector3(x - T.CX, z, 24 - y); // table inches to the scene
export const MATS = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, flatShading: true, envMapIntensity: 0.55 }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.05, envMapIntensity: 0.9 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 1, envMapIntensity: 1.25 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  ice: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.5, flatShading: true, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }),
};
const tmp = new THREE.Color();
export class Batch {
  constructor() { this.l = {}; }
  add(mat, geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { // position in scene space
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    const n = g.attributes.position.count, c = new Float32Array(n * 3); tmp.set(col); for (let i = 0; i < n; i++) { c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); (this.l[mat] ||= []).push(g); return this;
  }
  at(mat, geo, col, p, ...r) { return this.add(mat, geo, col, p.x, p.y, p.z, ...r); }
  build(parent, o = {}) { const out = {}; for (const k in this.l) { const m = new THREE.Mesh(mergeGeometries(this.l[k]), o.mats?.[k] || MATS[k]); m.castShadow = k !== 'glow' && k !== 'ice'; m.receiveShadow = k !== 'glow'; if (o.noShadow) m.castShadow = false; parent.add(m); out[k] = m; } this.l = {}; return out; }
}
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), sph = (r, n = 16, m = 12) => new THREE.SphereGeometry(r, n, m), ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), tor = (r, t, a = Math.PI * 2, n = 32) => new THREE.TorusGeometry(r, t, 8, n, a);
export function tube(pts, r, seg = null, rad = 8, closed = false) { const c = new THREE.CatmullRomCurve3(pts, closed, 'centripetal'); return new THREE.TubeGeometry(c, seg || pts.length * 4, r, rad, closed); }
export function straightTube(pts, r, rad = 8) { const p = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) p.add(new THREE.LineCurve3(pts[i - 1], pts[i])); return new THREE.TubeGeometry(p, Math.max(2, (pts.length - 1) * 2), r, rad, false); }
export function wall(x1, y1, x2, y2, h, t, z0 = 0) { // a standing strip between two table points: [geometry, position, ry]
  const l = Math.hypot(x2 - x1, y2 - y1), g = box(l, h, t), p = V((x1 + x2) / 2, (y1 + y2) / 2, z0 + h / 2); return [g, p, Math.atan2(y2 - y1, x2 - x1)];
}
// a ribbon along a track between samples i0..i1: rows of cross-section points [u, dz]
export function ribbon(t, i0, i1, section, step = 3) {
  const pos = [], idx = []; let rows = 0; const m = section(0).length;
  for (let i = i0; i <= i1; i += step) { const q = t.q[i], s = section(q[3]); for (const [u, dz] of s) { const p = V(q[0] - t.ty[i] * u, q[1] + t.tx[i] * u, q[2] + dz); pos.push(p.x, p.y, p.z); } rows++; }
  for (let r = 0; r < rows - 1; r++) for (let k = 0; k < m - 1; k++) { const a = r * m + k, b = a + 1, c = a + m, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
