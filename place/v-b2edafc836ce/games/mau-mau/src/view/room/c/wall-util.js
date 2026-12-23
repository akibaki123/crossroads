// Version C, the walls round: shared helpers for the new pieces. Pure functions, no module state.
import { PI } from './util.js';

// a rod from a to b that is thicker at a (r0) than at b (r1), like a tine, a root, a pipe's taper
export function taperRod(THREE, m, a, b, r0, r1, o = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
  const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
  return m.cyl(r1, r0, len, o.seg || 6, { ...o, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, rx: e.x, ry: e.y, rz: e.z });
}
// a rod through several points (a bent tine, a cable), radius from r0 to r1, joints rounded with a sphere
export function bentRod(THREE, m, pts, r0, r1, o = {}) {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const ra = r0 + (r1 - r0) * (i / n), rb = r0 + (r1 - r0) * ((i + 1) / n);
    taperRod(THREE, m, pts[i], pts[i + 1], ra, rb, o);
    if (i > 0 && !o.nojoint) m.sphere(ra, { x: pts[i][0], y: pts[i][1], z: pts[i][2], color: o.color, color2: o.color2, grad: o.grad ?? 0.1 }, 6, 4);
  }
}
// a box whose back face (z < 0) is smaller: a CRT's cone, a lamp shade
export function taperBox(THREE, w, h, d, kx, ky) {
  const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) { p.setX(i, p.getX(i) * kx); p.setY(i, p.getY(i) * ky); }
  g.computeVertexNormals(); return g;
}
// a lathe with flat facets (cut crystal, a pressed-glass bowl): points [[r, y], ...] bottom to top
export function facetLathe(THREE, pts, seg = 10) {
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg).toNonIndexed();
  g.computeVertexNormals(); return g;
}
// a strip of cloth: fn(t, v) -> [x, y, z] with t along (0..1), v across (-0.5..0.5); nt x nv cells
export function strip(THREE, fn, t0, t1, nt = 3, nv = 2) {
  const pos = [], idx = [], uv = [];
  for (let i = 0; i <= nt; i++) for (let j = 0; j <= nv; j++) { const t = t0 + (t1 - t0) * (i / nt), v = -0.5 + j / nv; const p = fn(t, v); pos.push(p[0], p[1], p[2]); uv.push(i / nt, j / nv); }
  for (let i = 0; i < nt; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// wood grain on a canvas: base colour, darker streaks, a few knots; vertical grain
export function grainTex(x, w, h, base = '#8a5a30', dark = 'rgba(60,30,10,0.22)', seed = 4) {
  let s = seed; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < w / 2; i++) { const px = rn() * w, wd = 1 + rn() * 3; x.fillStyle = rn() < 0.6 ? dark : 'rgba(255,220,170,0.10)'; let y = 0; x.beginPath(); x.moveTo(px, 0); while (y < h) { y += 8; x.lineTo(px + Math.sin(y * 0.03 + i) * 3 * rn() + Math.sin(y * 0.011 + i * 3) * 4, y); } x.lineTo(px + wd, h); x.lineTo(px + wd, 0); x.closePath(); x.fill(); }
  for (let k = 0; k < 3; k++) { const px = rn() * w, py = rn() * h; x.strokeStyle = 'rgba(40,20,8,0.3)'; for (let r = 3; r < 14; r += 3) { x.lineWidth = 1.5; x.beginPath(); x.ellipse(px, py, r * 0.7, r * 1.8, 0, 0, 7); x.stroke(); } }
}
// a crocheted doily on a canvas (transparent between the threads): rings of loops, flowers, a scalloped edge
export function doilyTex(x, w, h) {
  x.clearRect(0, 0, w, h); const c = w / 2, k = w / 256; x.strokeStyle = '#f7f0dd'; x.fillStyle = '#f7f0dd'; x.lineCap = 'round';
  const ring = (n, R, r, lw, a0 = 0) => { x.lineWidth = lw * k; for (let q = 0; q < n; q++) { const a = a0 + q * 2 * PI / n; x.beginPath(); x.arc(c + Math.cos(a) * R, c + Math.sin(a) * R, r, 0, 7); x.stroke(); } };
  ring(22, c * 0.9, c * 0.085, 5);                                // the scalloped edge: loops touching
  for (let q = 0; q < 22; q++) { const a = q * 2 * PI / 22 + PI / 22; x.beginPath(); x.arc(c + Math.cos(a) * c * 0.985, c + Math.sin(a) * c * 0.985, 2.6 * k, 0, 7); x.fill(); }   // picots
  x.lineWidth = 4.5 * k; x.beginPath(); x.arc(c, c, c * 0.8, 0, 7); x.stroke();
  ring(22, c * 0.7, c * 0.068, 4.5, PI / 22);                              // the second ring, offset
  x.lineWidth = 4.5 * k; x.beginPath(); x.arc(c, c, c * 0.6, 0, 7); x.stroke();
  for (let q = 0; q < 11; q++) { const a = q * 2 * PI / 11; x.save(); x.translate(c + Math.cos(a) * c * 0.48, c + Math.sin(a) * c * 0.48); x.rotate(a); x.lineWidth = 4 * k; for (let p = 0; p < 5; p++) { x.save(); x.rotate(p * 2 * PI / 5); x.beginPath(); x.ellipse(c * 0.05, 0, c * 0.05, c * 0.028, 0, 0, 7); x.stroke(); x.restore(); } x.restore(); }   // flowers
  x.lineWidth = 4.5 * k; x.beginPath(); x.arc(c, c, c * 0.36, 0, 7); x.stroke();
  for (let q = 0; q < 11; q++) { const a = q * 2 * PI / 11 + PI / 11; x.beginPath(); x.moveTo(c + Math.cos(a) * c * 0.36, c + Math.sin(a) * c * 0.36); x.lineTo(c + Math.cos(a) * c * 0.6, c + Math.sin(a) * c * 0.6); x.stroke(); }   // spokes
  ring(7, c * 0.21, c * 0.08, 4.5); x.lineWidth = 4.5 * k; x.beginPath(); x.arc(c, c, c * 0.07, 0, 7); x.stroke(); x.beginPath(); x.arc(c, c, c * 0.03, 0, 7); x.fill();
}
// a doily lying flat (normal +y), d across, as its own textured mesh: the foundation never has to know how it's made
export function doilyMesh(THREE, kit, d, x = 0, y = 0, z = 0, oval = 1, rx = 0) {
  const t = kit.canvasTex(512, 512, doilyTex); t.anisotropy = 4;
  const g = new THREE.PlaneGeometry(d, d * oval); g.rotateX(-PI / 2); if (rx) g.rotateX(rx); g.translate(x, y, z);
  const mt = new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, emissive: 0x3a3428 });
  return new THREE.Mesh(g, mt);
}
export function roundRect(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
