// The jar of weed on the counter and what lies loose right of it: the same weed as on Mau Mau's table (view/weed.js: its buds, its crumbs), its papers, its grinder.
// Loaded after the room stands; lit by the lamps that light the people. In the counter's top's own frame: jar at the origin, his right is -x.
import * as THREE from 'three';
import { Parts, Clear, turn, rbox, sticker, tableMat, glassMat } from '../../../../mau-mau/src/view/table-kit.js';
import { nug, bed } from '../../../../mau-mau/src/view/weed.js';
export function jar() {
  const g = new THREE.Group(), B = new Parts(), C = new Clear(), R = 0.066, H = 0.165, TAU = Math.PI * 2;
  // buds up to two thirds, lying as they fell
  for (let i = 0; i < 11; i++) { const l = i < 4 ? 0 : i < 8 ? 1 : 2, a = i * 2.4 + l, r = l === 2 ? 0.02 : 0.032; nug(B, Math.cos(a) * r, 0.022 + l * 0.034 + (i % 2) * 0.006, Math.sin(a) * r, 0.052 + 0.008 * (i % 3), a * 1.3, 0.3 * Math.sin(i * 2), i + 3, 8, 6, 5, 2); }
  turn(C, [[0.0001, 0.004], [R - 0.012, 0.002], [R - 0.002, 0.007], [R, 0.018], [R, H - 0.034], [R - 0.004, H - 0.02], [R - 0.012, H - 0.012], [R - 0.012, H]], { color: 0xd8f0ea, alpha: 0.2 }, 28); turn(C, [[R - 0.013, 0.0035], [R - 0.001, 0.0075], [R + 0.0006, 0.017]], { color: 0xb8e4d8, alpha: 0.5 }, 28); turn(C, [[R + 0.0004, H - 0.036], [R + 0.0012, H - 0.031], [R + 0.0002, H - 0.026]], { color: 0xffffff, alpha: 0.4 }, 28);
  // the lid: red tin, ribbed
  turn(B, [[R - 0.0105, H - 0.012], [R - 0.006, H - 0.0125], [R - 0.0052, H - 0.01], [R - 0.0052, H + 0.012], [R - 0.0075, H + 0.0155], [0.0001, H + 0.0162]], { mat: 'satin', color: 0xb8241c, color2: 0xd83a2a, grad: 0.1 }, 28); for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; B.box(0.0026, 0.019, 0.0016, { x: Math.sin(a) * (R - 0.005), y: H + 0.001, z: Math.cos(a) * (R - 0.005), ry: a, mat: 'satin', color: 0xe0503c, grad: 0 }); }
  // loose, right of it
  for (const [x, z, l, ry, s] of [[-0.118, -0.02, 0.07, 0.5, 2], [-0.165, 0.014, 0.056, 2.2, 5], [-0.13, 0.045, 0.048, -0.7, 9], [-0.2, -0.032, 0.044, 1.4, 12]]) nug(B, x, l * 0.21, z, l, ry, 0.03, s, 12, 8, 9, 3);
  bed(B, -0.168, 0.0003, -0.066, 0.017, 0.0045, 18, 22, 4, 0.0028); bed(B, -0.108, 0.0003, -0.078, 0.009, 0.0025, 8, 12, 7, 0.0026);
  rbox(B, 0.07, 0.0085, 0.044, 0.001, { x: -0.215, y: 0.0046, z: 0.07, ry: Math.PI - 0.25, mat: 'paper', color: 0xc99a58, grad: 0.1 }); sticker(B, 'papers', 0.0685, 0.0425, { x: -0.215, y: 0.0095, z: 0.07, ry: Math.PI - 0.25 });
  { const r = 0.034, x = -0.115, z = 0.115; turn(B, [[0.0001, 0.0003], [r, 0.002], [r, 0.0205], [r - 0.0012, 0.0218], [r - 0.0012, 0.0232], [r, 0.0245], [r, 0.036], [r - 0.002, 0.038], [0.0001, 0.038]], { x, z, mat: 'satin', color: 0xe8641a, color2: 0xff9a44, grad: 0.15 }, 24); for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; B.box(0.0034, 0.009, 0.0016, { x: x + Math.sin(a) * r, y: 0.031, z: z + Math.cos(a) * r, ry: a, mat: 'satin', color: 0xffc890, grad: 0 }); } }
  g.add(new THREE.Mesh(B.build(), tableMat())); const q = new THREE.Mesh(C.build(), glassMat()); q.renderOrder = 2; g.add(q); return g;
}
