// ROOM VERSION A (the walls round): small helpers for the new pieces (pure functions of (THREE, ...); no state in the module).
import { rng, TAU, PI } from './util.js';

// a tapering tube between two points: radius r0 at a, r1 at b (Mesher's own rod has one radius)
export function tube(THREE, m, a, b, r0, r1, o = {}) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
  return m.cyl(r1, r0, len, o.seg || 6, { ...o, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, rx: e.x, ry: e.y, rz: e.z });
}

// several geometries (position, normal, uv; non-indexed or indexed) merged into one BufferGeometry, each already transformed
export function mergeGeos(THREE, geos) {
  const pos = [], nor = [], uv = [], idx = []; let n = 0;
  for (const g of geos) {
    const p = g.attributes.position, no = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(no.getX(i), no.getY(i), no.getZ(i)); uv.push(u.getX(i), u.getY(i)); }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + n); else for (let i = 0; i < p.count; i++) idx.push(i + n);
    n += p.count; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx); out.computeBoundingSphere();
  return out;
}

// the crocheted lace (a doily) drawn on a canvas: a white-cream web of scalloped rings, stars and little arches on a transparent ground. alpha-tested.
export function doilyTex(kit, size = 512, seed = 5) {
  return kit.canvasTex(size, size, (x, w, h) => {
    const R = rng(seed), c = w / 2, ink = '#f3ecd8', ink2 = '#e0d5b6';
    x.clearRect(0, 0, w, h); x.lineCap = 'round'; x.lineJoin = 'round';
    const ring = (r, wd, col) => { x.strokeStyle = col; x.lineWidth = wd; x.beginPath(); x.arc(c, c, r, 0, TAU); x.stroke(); };
    const scallops = (r, n, depth, wd, col) => { x.strokeStyle = col; x.lineWidth = wd; x.beginPath(); for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, am = (a0 + a1) / 2; const rm = r + depth; x.moveTo(c + Math.cos(a0) * r, c + Math.sin(a0) * r); x.quadraticCurveTo(c + Math.cos(am) * rm * 1.0, c + Math.sin(am) * rm * 1.0, c + Math.cos(a1) * r, c + Math.sin(a1) * r); } x.stroke(); };
    // the solid centre: a many-petalled flower
    x.fillStyle = ink; x.beginPath(); x.arc(c, c, w * 0.065, 0, TAU); x.fill();
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; x.fillStyle = k % 2 ? ink : ink2; x.beginPath(); x.ellipse(c + Math.cos(a) * w * 0.1, c + Math.sin(a) * w * 0.1, w * 0.04, w * 0.022, a, 0, TAU); x.fill(); }
    ring(w * 0.15, 6, ink); ring(w * 0.185, 4, ink2);
    // an openwork band: arches between two thin rings
    scallops(w * 0.19, 24, w * 0.05, 4, ink); ring(w * 0.255, 5, ink);
    for (let k = 0; k < 24; k++) { const a = (k + 0.5) / 24 * TAU; x.fillStyle = ink; x.beginPath(); x.arc(c + Math.cos(a) * w * 0.232, c + Math.sin(a) * w * 0.232, 4.5, 0, TAU); x.fill(); }
    // stars (picots) all round
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, r0 = w * 0.3; x.strokeStyle = ink; x.lineWidth = 5; x.beginPath(); for (let j = 0; j < 3; j++) { const aj = a + (j - 1) * 0.1; x.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); x.lineTo(c + Math.cos(aj) * (r0 + w * 0.06), c + Math.sin(aj) * (r0 + w * 0.06)); } x.stroke(); x.fillStyle = ink; x.beginPath(); x.arc(c + Math.cos(a) * (r0 + w * 0.07), c + Math.sin(a) * (r0 + w * 0.07), 5, 0, TAU); x.fill(); }
    ring(w * 0.3, 4, ink2); ring(w * 0.375, 5, ink);
    scallops(w * 0.375, 32, w * 0.06, 5, ink); scallops(w * 0.43, 32, w * 0.03, 4, ink2);
    ring(w * 0.46, 7, ink);
    for (let k = 0; k < 32; k++) { const a = (k + 0.5) / 32 * TAU; x.fillStyle = ink; x.beginPath(); x.arc(c + Math.cos(a) * w * 0.485, c + Math.sin(a) * w * 0.485, 6, 0, TAU); x.fill(); }
    // threads between the rings (a hairline web), to fill it
    x.strokeStyle = ink2; x.lineWidth = 2;
    for (let k = 0; k < 48; k++) { const a = k / 48 * TAU; x.beginPath(); x.moveTo(c + Math.cos(a) * w * 0.31, c + Math.sin(a) * w * 0.31); x.lineTo(c + Math.cos(a) * w * 0.37, c + Math.sin(a) * w * 0.37); x.stroke(); }
    for (let i = 0; i < 600; i++) { x.fillStyle = 'rgba(130,110,70,0.05)'; const a = R() * TAU, r = R() * w * 0.48; x.fillRect(c + Math.cos(a) * r, c + Math.sin(a) * r, 2, 2); }
  });
}
