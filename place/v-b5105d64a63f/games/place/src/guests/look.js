// The things that come with the guests: the pistol, coins on the floor, the till's little screen, the sign by the steps, a plaster on a nose.
import * as THREE from 'three';
import { faceSpots } from '../../../mau-mau/src/view/faces.js';
import { word } from '../kit/art.js';
const PI = Math.PI, merge = (L) => { const pos = [], nor = [], col = [], c = new THREE.Color(); for (const [g0, hex] of L) { const g = g0.index ? g0.toNonIndexed() : g0; c.set(hex); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; };
const box = (w, h, d, x, y, z, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), tube = (r0, r1, l, x, y, z, n = 14) => new THREE.CylinderGeometry(r1, r0, l, n).rotateX(PI / 2).translate(x, y, z);
// a fat cartoon revolver. Its own frame: the hand holds it at 0 0 0, the barrel goes along +z, up is +y
let GUN = null; export function pistol() {
  if (!GUN) { const st = 0x59626e, dk = 0x23272e, wd = 0x8a4a22, br = 0xe0ac3a; const drum = [[tube(0.037, 0.037, 0.066, 0, 0.066, 0.035, 12), st]]; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; drum.push([tube(0.0085, 0.0085, 0.004, Math.cos(a) * 0.024, 0.066 + Math.sin(a) * 0.024, 0.0695, 8), dk], [box(0.011, 0.0055, 0.045, Math.cos(a + 0.52) * 0.0365, 0.066 + Math.sin(a + 0.52) * 0.0365, 0.037), dk]); }
    GUN = merge([...drum, [tube(0.0185, 0.0205, 0.17, 0, 0.082, 0.155, 14), st], [tube(0.026, 0.026, 0.022, 0, 0.082, 0.238, 14), st], [tube(0.0135, 0.0135, 0.002, 0, 0.082, 0.2497, 12), 0x08090b], [box(0.014, 0.014, 0.16, 0, 0.102, 0.155), st], [box(0.007, 0.017, 0.016, 0, 0.114, 0.232), br], [box(0.026, 0.028, 0.115, 0, 0.044, 0.05), st], [box(0.028, 0.062, 0.036, 0, 0.068, -0.014), st], [box(0.012, 0.034, 0.016, 0, 0.108, -0.034, -0.6), dk], [box(0.031, 0.115, 0.046, 0, -0.008, -0.032, 0.3), wd], [box(0.034, 0.016, 0.052, 0, -0.064, -0.05, 0.3), br], [new THREE.TorusGeometry(0.021, 0.0042, 6, 14).rotateY(PI / 2).translate(0, 0.014, 0.024), st], [box(0.006, 0.024, 0.007, 0, 0.018, 0.02, 0.3), dk]]); }
  const m = new THREE.Mesh(GUN, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x555555 })); m.frustumCulled = false; return m;
}
export const MUZZLE = [0, 0.082, 0.26];
// a dinar piece, thick, so that it is seen lying
export function coins(n) { const g = merge([[new THREE.CylinderGeometry(0.036, 0.036, 0.009, 18), 0xf0b830], [new THREE.CylinderGeometry(0.027, 0.027, 0.0112, 14), 0xffd768], [new THREE.TorusGeometry(0.0315, 0.0028, 4, 18).rotateX(PI / 2).translate(0, 0.0045, 0), 0xffe694]]), m = new THREE.InstancedMesh(g, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x998855, emissive: 0x402800 }), n); m.frustumCulled = false; m.count = 0; m.visible = false; return m; }
// the till's screen: tonight, and the best evening
export function tillScreen() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.235, 0.088), new THREE.MeshBasicMaterial({ map: t })); let was = '';
  m.userData.say = (a, n) => { const k = a + n; if (k === was) return; was = k; const x = c.getContext('2d'); x.fillStyle = '#04140a'; x.fillRect(0, 0, 256, 96); word(x, a, 128, 22, 24, '#4ad07a', { fit: 230 }); word(x, n.toLocaleString('de-DE'), 128, 63, 50, '#7dffa8', { fit: 236 }); t.needsUpdate = true; }; return m;
}
// OTVORENO / ZATVORENO, a tin plate on a string: turned round it says the other
export function plate() {
  const g = new THREE.Group(), W = 0.36, h = 0.15, face = (s, bg, z) => { const c = document.createElement('canvas'); c.width = 360; c.height = 150; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 360, 150); x.strokeStyle = '#fff6e0'; x.lineWidth = 7; x.strokeRect(11, 11, 338, 128); word(x, s, 180, 78, 62, '#fff6e0', { fit: 306 }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(W, h), new THREE.MeshBasicMaterial({ map: t, color: 0xb8b0a8 })); m.position.z = z * 0.0065; if (z < 0) m.rotation.y = PI; return m; };
  g.add(new THREE.Mesh(new THREE.BoxGeometry(W + 0.006, h + 0.006, 0.012), new THREE.MeshLambertMaterial({ color: 0x6a645c })), face('OTVORENO', '#1f7a3c', 1), face('ZATVORENO', '#a8281e', -1)); const s = new THREE.Mesh(merge([-1, 1].map((q) => { const a = new THREE.CylinderGeometry(0.0022, 0.0022, 0.185, 4); a.rotateZ(q * 1.0); a.translate(q * 0.078, h / 2 + 0.05, 0); return [a, 0xd8c8a0]; })), new THREE.MeshLambertMaterial({ vertexColors: true })); g.add(s); return g;
}
// two strips across, on the cheek by the nose
const PL = new Map(); export function plaster(spec, B) {
  let g = PL.get(spec.id); if (!g) { const F = faceSpots(spec, B), r = B.headR3, strip = (a) => { const q = new THREE.BoxGeometry(0.105, 0.032, 0.006, 8, 1, 1), p = q.attributes.position, x0 = r.x * 0.44, y0 = (F.mouthY + F.eyes[0].y) / 2 - r.y * 0.02; q.rotateZ(a); for (let i = 0; i < p.count; i++) { const x = x0 + p.getX(i), y = y0 + p.getY(i); p.setXYZ(i, x, y, F.z(x, y) + 0.006 + p.getZ(i)); } q.computeVertexNormals(); return q; }; g = merge([[strip(0.7), 0xf2c890], [strip(-0.75), 0xf8d8a4]]); PL.set(spec.id, g); }
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); m.frustumCulled = false; return m;
}
