// The neighbours of the big house: seven kinds and the trumpeter, each with the arms down and up. Only shapes: a bust in metres, the window's sill at y 0, looking along +z. To swap in better people give back the same list.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const KINDS = [ // from the one who pays least; coat: what he wears; room: the light of his lamp
  { id: 'student', coat: 0x1446d0, room: 0x58c8ff }, { id: 'builder', coat: 0xf26a12, room: 0xffc428 }, { id: 'curlers', coat: 0x0a7a3a, room: 0x3ee070 }, { id: 'grandpa', coat: 0xe9e4d6, room: 0x5a6a90 },
  { id: 'granny', coat: 0xc4101e, room: 0xffa8a0 }, { id: 'punk', coat: 0x16101c, room: 0xff3aa8 }, { id: 'landlord', coat: 0x4a1690, room: 0xb07aff }, { id: 'trumpeter', coat: 0xf4f1ea, room: 0xffd030 }];
const SKIN = [0xf2c49c, 0xe2a678, 0xf0bd96, 0xeab28c, 0xf4cba8, 0xf6d3bb, 0xefb78f, 0xd99a6c], INK = 0x1c1416, GOLD = 0xf2b428;
export const Y = 0.31, R = 0.15;   // the head
// fine: how many times rounder (1 in the windows, more for whoever is met in the street)
export function shape(fine = 1) {
  const seg = (n, m = 3) => Math.max(m, Math.round(n * fine));
  const L = [], add = (g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); const n = g.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); L.push(g); return S; };
  const S = {
    ball: (r, c, x, y, z, sx = 1, sy = 1, sz = 1, a = 8, b = 5, t0 = 0, t1 = Math.PI) => add(new THREE.SphereGeometry(r, seg(a), seg(b, 2), 0, Math.PI * 2, t0, t1).scale(sx, sy, sz), c, x, y, z),
    cyl: (r0, r1, h, c, x, y, z, rx = 0, ry = 0, rz = 0, n = 8, open = false) => add(new THREE.CylinderGeometry(r0, r1, h, seg(n), 1, open), c, x, y, z, rx, ry, rz),
    box: (w, h, d, c, x, y, z, rx = 0, ry = 0, rz = 0) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz), flat: (w, h, c, x, y, z, rz = 0) => add(new THREE.PlaneGeometry(w, h), c, x, y, z, 0, 0, rz),
    // an eye, a button: flat from afar, rounded and lying on the face when one stands before it
    spot: (w, h, c, x, y, z, d = 0.012) => (fine > 1 ? add(new THREE.SphereGeometry(1, seg(6), seg(4)).scale(w / 2, h / 2, 0.009), c, x, y, z - d) : S.flat(w, h, c, x, y, z)),
    bar: (w, h, c, x, y, z, rz = 0) => (fine > 1 ? S.box(w, h, 0.03, c, x, y, z - 0.012, 0, 0, rz) : S.flat(w, h, c, x, y, z, rz)),
    torso(c, w = 0.2) { add(new THREE.LatheGeometry([[w * 0.96, -0.085], [w, 0.02], [w * 0.86, 0.12], [w * 0.34, 0.19]].map((p) => new THREE.Vector2(...p)), 8).scale(1, 1, 0.62), c); return S; },
    arms(c, skin, up, w = 0.2) { for (const s of [-1, 1]) { const a = [s * w * 0.88, 0.09, 0.02], b = up ? [s * 0.285, 0.36, 0.05] : [s * (w + 0.045), -0.08, 0.1], v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), g = new THREE.CylinderGeometry(0.036, 0.05, l, 5, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); add(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); if (up) add(new THREE.OctahedronGeometry(0.052), skin, b[0], b[1] + 0.03, b[2]); } return S; },
    face(skin, { brow = INK, mouth = 0x8a2a2a, wide = 1 } = {}) { S.ball(R, skin, 0, Y, 0, wide, 1.08, 0.95, 8, 6); for (const s of [-1, 1]) S.spot(0.05, 0.058, 0xffffff, s * 0.055, Y + 0.025, 0.142).spot(0.026, 0.036, INK, s * 0.052, Y + 0.02, 0.146, 0.007).bar(0.062, 0.016, brow, s * 0.057, Y + 0.072, 0.14, s * -0.12); S.cyl(0, 0.026, 0.05, skin, 0, Y - 0.008, 0.155, 1.1, 0, 0, 4, true); if (mouth) S.bar(0.07, 0.02, mouth, 0, Y - 0.07, 0.137); return S; },
    done() { const g = mergeGeometries(L); L.forEach((x) => x.dispose()); return g; },
  }; return S;
}
// the head with all that is on it: what one knows him by, in the window and in the street
export function head(S, k) {
  const c = KINDS[k].coat, s = SKIN[k];
  if (k === 0) S.face(s).ball(0.195, c, 0, Y + 0.012, -0.055, 1, 1.12, 0.92, 8, 5).ball(0.165, 0x143a96, 0, Y + 0.005, -0.005, 1, 1.12, 0.6, 7, 4);
  else if (k === 1) S.face(s, { mouth: 0 }).box(0.13, 0.034, 0.03, 0x4a2a16, 0, Y - 0.062, 0.14).ball(0.178, 0xffd21a, 0, Y + 0.07, 0, 1, 0.95, 1, 8, 3, 0, Math.PI / 2).cyl(0.215, 0.215, 0.024, 0xffd21a, 0, Y + 0.075, 0.03, 0.08, 0, 0, 9).box(0.05, 0.05, 0.3, 0xe8a80c, 0, Y + 0.225, 0);
  else if (k === 2) { S.face(s, { brow: 0x6a3014, mouth: 0xd02048 }).ball(0.165, 0x8a4218, 0, Y + 0.035, -0.045, 1.04, 1, 0.95, 7, 4); for (const [x, y, z] of [[-0.115, 0.15, 0.02], [0, 0.185, 0.03], [0.115, 0.15, 0.02]]) S.cyl(0.058, 0.058, 0.12, 0x5ff0ff, x, Y + y, z, 0, 0, Math.PI / 2 - x * 5, 6); for (const q of [-1, 1]) S.cyl(0.05, 0.05, 0.1, 0x5ff0ff, q * 0.175, Y + 0.02, 0, 0, 0, 0, 5); }
  else if (k === 3) S.face(s, { brow: 0xffffff, mouth: 0 }).ball(0.12, 0xffffff, 0, Y - 0.15, 0.065, 1.12, 1.05, 0.85, 7, 4).cyl(0.075, 0.012, 0.13, 0xffffff, 0, Y - 0.29, 0.085, -0.15, 0, 0, 5).box(0.085, 0.036, 0.04, 0xffffff, -0.042, Y - 0.052, 0.148, 0, 0, 0.32).box(0.085, 0.036, 0.04, 0xffffff, 0.042, Y - 0.052, 0.148, 0, 0, -0.32).ball(0.05, 0xffffff, -0.142, Y - 0.005, -0.01, 0.7, 1.3, 1, 4, 3).ball(0.05, 0xffffff, 0.142, Y - 0.005, -0.01, 0.7, 1.3, 1, 4, 3).ball(0.17, 0x4c5148, 0, Y + 0.08, 0.0, 1.05, 0.62, 1.05, 8, 3, 0, Math.PI / 2).box(0.2, 0.022, 0.12, 0x3a3e38, 0, Y + 0.085, 0.17, 0.2);
  else if (k === 4) { S.face(s, { brow: 0xb0a8a0, mouth: 0xa03030 }).ball(0.19, c, 0, Y + 0.02, -0.05, 1, 1.1, 0.95, 8, 5).cyl(0.19, 0.1, 0.1, c, 0, Y - 0.15, 0.0, 0, 0, 0, 7, true).cyl(0, 0.075, 0.1, c, 0, Y - 0.16, 0.115, 2.7, 0, 0, 4); for (const [x, y] of [[-0.1, 0.15], [0, 0.185], [0.1, 0.15]]) S.ball(0.024, 0xffffff, x, Y + y, 0.075, 1, 1, 0.5, 4, 2); }
  else if (k === 5) { S.face(s, { mouth: 0x20101a }); for (let i = 0; i < 5; i++) { const a = -0.55 + i * 0.42; S.cyl(0, 0.062, 0.2 - Math.abs(i - 1.5) * 0.02, i % 2 ? 0xff2f9e : 0xff62bd, 0, Y + Math.cos(a) * 0.2, 0.02 - Math.sin(a) * 0.19, -a, 0, 0, 5); } for (const q of [-1, 1]) S.ball(0.02, GOLD, q * 0.153, Y - 0.05, 0.02, 1, 1, 1, 4, 3); }
  else if (k === 6) { S.face(s, { mouth: 0, wide: 1.06 }); for (const q of [-1, 1]) S.cyl(0.004, 0.024, 0.13, INK, q * 0.068, Y - 0.048, 0.148, 0, 0, q * 1.35, 5); S.cyl(0.21, 0.21, 0.02, INK, 0, Y + 0.095, 0, -0.05, 0, 0, 9).cyl(0.142, 0.128, 0.19, INK, 0, Y + 0.19, 0, -0.05, 0, 0, 8).cyl(0.136, 0.134, 0.046, GOLD, 0, Y + 0.125, 0.002, -0.05, 0, 0, 8, true).cyl(0.042, 0.042, 0.008, GOLD, 0.055, Y + 0.025, 0.146, Math.PI / 2, 0, 0, 6).spot(0.045, 0.045, 0xd8f0ff, 0.055, Y + 0.025, 0.152, 0.002); }
  else S.face(s, { mouth: 0 }).ball(0.165, 0xb01828, 0, Y + 0.075, 0, 1.02, 0.7, 1, 8, 3, 0, Math.PI / 2).box(0.2, 0.02, 0.1, INK, 0, Y + 0.085, 0.15, 0.25);
  return S;
}
export function tenant(k, up = false) {
  const S = shape(), c = KINDS[k].coat, s = SKIN[k], w = [0.2, 0.2, 0.215, 0.2, 0.215, 0.2, 0.225, 0.2][k]; S.torso(c, w); if (k < 7) S.arms(k === 1 ? 0x36507a : k === 3 ? s : c, s, up, w); head(S, k);
  if (k === 0) for (const q of [-1, 1]) S.flat(0.014, 0.12, 0xffffff, q * 0.05, 0.08, 0.128);
  else if (k === 1) for (const q of [-1, 1]) S.flat(0.036, 0.22, 0xf6ec5a, q * 0.09, 0.0, 0.13);
  else if (k === 2) S.box(0.2, 0.04, 0.03, 0xf4f0e0, 0, 0.13, 0.1);
  else if (k === 3) for (const q of [-1, 1]) S.flat(0.03, 0.2, 0x7a3a1e, q * 0.12, 0.0, 0.122);
  else if (k === 5) { for (const q of [-1, 1]) S.cyl(0, 0.026, 0.07, 0xd8d8e0, q * 0.17, 0.155, 0.02, 0, 0, 0, 4); S.flat(0.16, 0.07, 0xff2f9e, 0, 0.03, 0.13); }
  else if (k === 6) S.flat(0.13, 0.13, 0xffffff, 0, 0.09, 0.13).box(0.13, 0.05, 0.03, GOLD, 0, 0.115, 0.14);
  else if (k === 7) { // the horn is what one sees from across the bay
    S.box(0.3, 0.035, 0.02, GOLD, 0, 0.13, 0.125);
    const a = up ? -0.32 : 0.12, h = up ? 0.31 : 0.27, b = up ? 0.175 : 0.14, P = (l) => [0, Y - 0.07 + Math.sin(-a) * l, 0.15 + Math.cos(a) * l], [, y1, z1] = P(h / 2), [, y2, z2] = P(h + 0.03);
    S.cyl(0.02, 0.02, h, GOLD, 0, y1, z1, Math.PI / 2 + a, 0, 0, 6).cyl(b, 0.022, 0.13, GOLD, 0, y2, z2, Math.PI / 2 + a, 0, 0, 9, true).cyl(b * 0.8, b * 0.8, 0.006, 0x8a4a08, 0, y2, z2, Math.PI / 2 + a, 0, 0, 7);
    for (const q of [-1, 1]) S.cyl(0.036, 0.048, 0.25, c, q * 0.13, y1 * 0.5 + 0.035, 0.12, 0.7 + (up ? 0.3 : 0), 0, q * 0.55, 5, true).ball(0.04, s, q * 0.035, y1 - 0.02, z1 - 0.02, 1, 1, 1, 4, 3); }
  return S.done();
}
export { SKIN };
export function note() { const S = shape(); S.ball(0.075, 0xffffff, -0.05, 0, 0, 1.2, 0.85, 0.5, 7, 4).box(0.022, 0.3, 0.022, 0xffffff, 0.03, 0.15, 0).box(0.12, 0.05, 0.022, 0xffffff, 0.085, 0.275, 0, 0, 0, -0.5); return S.done(); }   // (a note of music)
