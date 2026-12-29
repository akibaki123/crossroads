// A small round table by the glass, on it an open box of old postcards: that is where the guessing game begins (index.js BOX). Out in space it is a few cards of stars (signs.js).
import * as THREE from 'three';
import { Pile } from '../../../kit/mesh.js';
import { weld, lit } from '../shell.js';
import { BOX } from '../index.js';
const W = 0.148, H = 0.104, WOOD = { color: 0x6a4552, mat: 'wood' }, DARK = { color: 0x57342a, mat: 'wood' }, BRASS = { color: 0xc07a2a, mat: 'metal' };
const TURN = Math.atan2(-Math.cos(BOX.a), -Math.sin(BOX.a));   // (its face toward the Earth)
// one card in its own metres, its picture to +z: the paper, a sky, what stands under it. kind: sea | hills | town
function card(p, x, y, z, ry, rx, kind, back = false) {
  const o = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)), put = (g, dz, col, top) => { g.translate(0, 0, dz); g.applyMatrix4(o); p.add(g, { color: col, ...(top ? { top } : {}), mat: 'glow', pulse: 10, bright: 1 }); }, w = W - 0.014, h = H - 0.014, poly = (P) => { const s = new THREE.Shape(); P.forEach(([a, b], i) => (i ? s.lineTo(a * w - w / 2, b * h - h / 2) : s.moveTo(a * w - w / 2, b * h - h / 2))); return new THREE.ShapeGeometry(s); };
  { const g = new THREE.BoxGeometry(W, H, 0.0016); g.applyMatrix4(o); p.add(g, { color: 0xe6d8b8, mat: 'paint' }); } if (back) { put(new THREE.PlaneGeometry(0.018, 0.022).translate(W / 2 - 0.02, H / 2 - 0.022, 0), 0.0012, 0xa2413a); for (let i = 0; i < 4; i++) put(new THREE.PlaneGeometry(0.052, 0.0012).translate(0.036, -0.004 - i * 0.012, 0), 0.0012, 0x4a4a66); put(new THREE.PlaneGeometry(0.0009, 0.07), 0.0012, 0x8a7a5a); return; }
  const sky = { sea: [0xf0b070, 0x4f86b4], hills: [0xd8dcc8, 0x5a8cc0], town: [0xf4d8a0, 0x7aa0c0] }[kind]; put(new THREE.PlaneGeometry(w, h), 0.0012, sky[0], sky[1]);
  if (kind === 'sea') { put(new THREE.CircleGeometry(0.013, 18).translate(0.02, 0.006, 0), 0.0016, 0xfff0b0); put(poly([[0, 0], [1, 0], [1, 0.42], [0, 0.42]]), 0.002, 0x1c4a66, 0x3a7a94); put(poly([[0, 0], [0.55, 0], [0.38, 0.12], [0.16, 0.3], [0, 0.34]]), 0.0024, 0xc9a566); put(poly([[0.6, 0.42], [0.72, 0.42], [0.66, 0.62]]), 0.0024, 0xf4eee0); }
  else if (kind === 'hills') { put(poly([[0, 0.2], [0.22, 0.62], [0.36, 0.44], [0.6, 0.82], [0.86, 0.4], [1, 0.52], [1, 0], [0, 0]]), 0.0016, 0x5a6a80, 0x9aa4b4); put(poly([[0.5, 0.67], [0.6, 0.82], [0.7, 0.66], [0.63, 0.7], [0.58, 0.65]]), 0.002, 0xf6f6f2); put(poly([[0, 0], [1, 0], [1, 0.24], [0.6, 0.34], [0.25, 0.22], [0, 0.32]]), 0.0024, 0x3a5a2c, 0x6a8a3c); }
  else { put(poly([[0, 0], [0, 0.4], [0.12, 0.4], [0.12, 0.55], [0.28, 0.55], [0.28, 0.36], [0.44, 0.36], [0.44, 0.7], [0.5, 0.9], [0.56, 0.7], [0.56, 0.42], [0.76, 0.42], [0.76, 0.6], [0.9, 0.6], [0.9, 0.34], [1, 0.34], [1, 0]]), 0.0016, 0x8a4a3a, 0xc07a52); put(poly([[0, 0], [1, 0], [1, 0.14], [0, 0.14]]), 0.002, 0x4a4238); }
}
export function box(mat) {
  const p = new Pile(), y = BOX.y; p.at(BOX.x, 0, BOX.z, TURN);
  p.lathe([[0.17, 0.002], [0.175, 0.03], [0.1, 0.06], [0.035, 0.12], [0.03, 0.4], [0.045, 0.46], [0.03, 0.52], [0.03, y - 0.09], [0.09, y - 0.04], [0.225, y - 0.035], [0.232, y - 0.02], [0.225, y], [0, y]], 36, WOOD); p.ring(0.232, 0.006, { ...BRASS, y: y - 0.018, rx: Math.PI / 2 }, 6, 40);
  // the box: four boards and a bottom, open; its cards stand in it, some higher
  const bw = 0.2, bh = 0.078, bd = 0.2, z0 = -0.035; for (const s of [-1, 1]) { p.box(0.008, bh, bd, { ...DARK, x: s * bw / 2, y: y + bh / 2, z: z0 }); p.box(bw + 0.008, bh, 0.008, { ...DARK, x: 0, y: y + bh / 2, z: z0 + s * bd / 2 }); p.box(0.012, 0.012, 0.004, { ...BRASS, x: s * (bw / 2 - 0.012), y: y + bh - 0.016, z: z0 + bd / 2 + 0.005 }); } p.box(bw, 0.006, bd, { ...DARK, y: y + 0.003, z: z0 });
  const K = ['sea', 'town', 'hills']; for (let i = 0; i < 13; i++) { const up = [0, 0.012, 0.004, 0.03, 0.008, 0, 0.018, 0.006, 0.042, 0.01, 0, 0.014, 0.034][i]; card(p, ((i * 7) % 5 - 2) * 0.006, y + 0.062 + up, z0 - bd / 2 + 0.02 + i * 0.0125, ((i * 5) % 7 - 3) * 0.02, -0.12 - 0.012 * (i % 4), K[i % 3], i % 5 === 3); }
  // three taken out: one leans on the box, two lie before it
  // (beside it stands the one with the number of places on it: numberOf)
  card(p, -0.062, y + 0.05, 0.088, 0.16, -0.34, 'sea'); card(p, 0.06, y + 0.0035, 0.125, -0.5, -Math.PI / 2, 'hills'); card(p, 0.115, y + 0.0062, 0.07, 0.3, -Math.PI / 2, 'town', true); p.end();
  const m = weld(p, mat, 'the postcards'); return m;
}
// the card that says how many places a game will have (the wheel or Q changes it while he looks at the box)
export function numberOf() {
  const c = document.createElement('canvas'), x = c.getContext('2d'), t = new THREE.CanvasTexture(c); c.width = 256; c.height = 180; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; let was = -1;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.95, H * 0.95), new THREE.ShaderMaterial({ uniforms: { uPic: { value: t }, uMelt: lit.uMelt, uForm: lit.uForm, uDark: lit.uDark }, side: THREE.DoubleSide, vertexShader: 'varying vec2 vQ; void main() { vQ = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vQ; uniform sampler2D uPic; uniform float uMelt, uForm, uDark; void main() { if ((uMelt - 5.9) * uForm > 0.0) discard; gl_FragColor = vec4(texture2D(uPic, vQ).rgb * (0.92 - 0.5 * uDark), 1.0); }' }));
  const o = new THREE.Object3D(), q = new THREE.Object3D(); o.position.set(BOX.x, 0, BOX.z); o.rotation.y = TURN; q.position.set(0.082, BOX.y + 0.05, 0.1); q.rotation.set(-0.34, -0.2, 0, 'YXZ'); o.add(q); o.updateMatrixWorld(true); m.matrixAutoUpdate = false; m.matrix.copy(q.matrixWorld); m.name = 'how many places'; m.frustumCulled = false;
  return { m, set(n) { if (n === was) return; was = n; x.fillStyle = '#f2e6c8'; x.fillRect(0, 0, 256, 180); x.strokeStyle = '#a2413a'; x.lineWidth = 7; x.strokeRect(12, 12, 232, 156); x.fillStyle = '#2a1c18'; x.font = '900 128px "Trebuchet MS", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 128, 98); t.needsUpdate = true; } };
}
// out in space: three cards of stars, fanned
export const cardsOf = () => { const S = [], L = []; for (const [a, h] of [[-0.32, 0.98], [0, 1.03], [0.32, 0.98]]) { const n = S.length, c = Math.cos(a), s = Math.sin(a); for (const [x, y] of [[-0.12, -0.08], [0.12, -0.08], [0.12, 0.08], [-0.12, 0.08]]) { const X = x * c + y * s + a * 0.55, Y = -x * s + y * c + h; S.push([X * Math.cos(TURN), Y, -X * Math.sin(TURN), 0.75, a ? [0.86, 0.92, 1] : [1, 0.86, 0.62]]); } for (let i = 0; i < 4; i++) L.push([n + i, n + (i + 1) % 4]); } return { x: BOX.x, y: 0, z: BOX.z, w: Math.hypot(BOX.x, BOX.z), stars: S, lines: L }; };
