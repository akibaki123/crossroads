// What the doormen wear that the twelve don't have: black glasses, the wire in the ear, the list on its board.
import * as THREE from 'three';
import { headShape, lensSpots } from '../../../mau-mau/src/view/heads.js';

// black glass, opaque: nothing behind it shows. One thin faint glint high on the outer part of each lens (uv: round the lens, out from its middle), no colour of the street
const VERT = `varying vec2 vG; void main() { vG = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = `
varying vec2 vG;
void main() {
  float line = exp(-pow((vG.y - 0.7) / 0.05, 2.0)) * smoothstep(0.24, 0.3, vG.x) * (1.0 - smoothstep(0.34, 0.41, vG.x));
  gl_FragColor = vec4(vec3(0.0015, 0.0015, 0.002) + vec3(0.07, 0.075, 0.09) * line, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function shades(w) {
  const id = w.actor.spec.id, B = w.actor.B, S = headShape(id, B), spots = lensSpots(id, B), R = B.headR, G = new THREE.Group();
  const glass = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }), rim = new THREE.MeshLambertMaterial({ color: 0x101014 });
  const front = (x, y) => S.front.at(x, y), edges = [];
  for (const l of spots) {
    const sx = Math.sign(l.at.x), rx = l.rx * 1.02, ry = l.ry * 1.0, zc = l.at.z + R * 0.05, pos = [], uv = [], idx = [], NU = 28, NV = 5, ring = [];
    const at = (a, k) => { const ca = Math.cos(a), sa = Math.sin(a), x = l.at.x + Math.sign(ca) * Math.abs(ca) ** 0.62 * rx * k, y = l.at.y + Math.sign(sa) * Math.abs(sa) ** 0.62 * ry * k * (sa < 0 ? 0.92 : 0.82), wrap = (Math.abs(x) - Math.abs(l.at.x)) * 0.42; return new THREE.Vector3(x, y, Math.max(zc - wrap + R * 0.07 * (1 - k * k), front(x, y) + R * 0.045)); };
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const p = at(i / NU * Math.PI * 2, j / NV); pos.push(p.x, p.y, p.z); uv.push(sx > 0 ? i / NU : ((0.5 - i / NU) % 1 + 1) % 1, j / NV); }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); G.add(new THREE.Mesh(g, glass));
    for (let i = 0; i < NU; i++) ring.push(at(i / NU * Math.PI * 2, 1.02));
    G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 40, R * 0.022, 5, true), rim));
    edges.push({ sx, out: at(sx > 0 ? 0.35 : Math.PI - 0.35, 1.02), in: at(sx > 0 ? Math.PI - 0.5 : 0.5, 1.02) });
  }
  const bar = (pts, r) => G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, r, 5, false), rim));
  { const a = edges[0].in, b = edges[1].in, m = a.clone().lerp(b, 0.5); m.z = Math.max(m.z, front(0, m.y) + R * 0.07); m.y += R * 0.03; bar([a, m, b], R * 0.026); }
  for (const e of edges) { const c = B.headC, r = B.headR3; bar([e.out, new THREE.Vector3(e.sx * r.x * 1.0, e.out.y + R * 0.02, e.out.z - R * 0.3), new THREE.Vector3(e.sx * r.x * 1.04, c.y + r.y * 0.04, c.z + r.z * 0.02), new THREE.Vector3(e.sx * r.x * 0.98, c.y - r.y * 0.12, c.z - r.z * 0.22)], R * 0.024); }
  for (const e of w.faceV.eyes) e.visible = false;
  w.headG.add(G); return G;
}
// the piece in his ear and the coiled wire down into his collar
export function earpiece(w, side = 1) {
  const B = w.actor.B, c = B.headC, r = B.headR3, R = B.headR, G = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: 0xc4c8cc, emissive: 0x1c1e22 });
  const ear = new THREE.Vector3(side * r.x * 1.09, c.y - r.y * 0.08, c.z - r.z * 0.02);
  const bud = new THREE.Mesh(new THREE.SphereGeometry(R * 0.085, 10, 8), mat); bud.position.copy(ear); G.add(bud);
  const path = new THREE.CatmullRomCurve3([ear, new THREE.Vector3(side * r.x * 1.1, c.y - r.y * 0.3, c.z - r.z * 0.32), new THREE.Vector3(side * r.x * 0.9, c.y - r.y * 0.8, c.z - r.z * 0.36), new THREE.Vector3(side * r.x * 0.76, c.y - r.y * 1.25, c.z - r.z * 0.34), new THREE.Vector3(side * r.x * 0.72, c.y - r.y * 1.55, c.z - r.z * 0.3)]);
  const pts = [], N = 150, turns = 19, a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { const u = i / N, p = path.getPoint(u), t = path.getTangent(u); a.set(1, 0, 0).addScaledVector(t, -t.x).normalize(); b.crossVectors(t, a); const k = R * 0.028 * Math.min(1, u * 6); pts.push(p.addScaledVector(a, Math.cos(u * turns * Math.PI * 2) * k).addScaledVector(b, Math.sin(u * turns * Math.PI * 2) * k)); }
  G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 2, R * 0.012, 4, false), mat));
  w.headG.add(G); return G;
}
// the list: BOARD.w x BOARD.h x BOARD.t (people.js), the paper on its -z face, the clip at the top
export function clipboard() {
  const G = new THREE.Group(), add = (w, h, d, color, x, y, z, e = 0x000000) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color, emissive: e })); m.position.set(x, y, z); G.add(m); return m; };
  add(0.25, 0.34, 0.008, 0x8a5a30, 0, 0, 0.001, 0x1c1008); add(0.21, 0.29, 0.002, 0xe8e2d2, 0, -0.008, -0.004, 0x2a2826); add(0.09, 0.035, 0.016, 0xb8bcc4, 0, 0.168, -0.002);
  for (let i = 0; i < 9; i++) add(0.11 + ((i * 7) % 5) * 0.012, 0.007, 0.001, 0x3a3a42, -0.02 + ((i * 7) % 5) * 0.006, 0.085 - i * 0.027, -0.0052);
  return G;
}
