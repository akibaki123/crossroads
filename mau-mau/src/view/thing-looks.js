// THE THINGS' LOOKS (the things round; CONTRACT.md "Things", the swap rule; his 20 Dec 14:51 "if we can just swap the objects later. But I'm
// thinking we need to do the logic part"). A look is only a picture: look(kind) returns a THREE.Group built in the thing's own frame (its foot at
// the origin, up +y, its front +z toward whoever looks) with empty children named as the kind's points (src/things/kinds.js: grip, mouth, rim,
// front, ...). The game reads only the kind's entry and those markers, so a better model (a .glb with the same marker names: loadGlbLook) swaps
// in without touching anything else. These are today's hand-built meshes (table-set.js and social.js before this round), moved here as the first
// looks. The radio's look also carries its display (a canvas) and its five buttons (their own meshes): gimmicks.js lights and presses them.
import * as THREE from 'three';
import { Mesher, lambert } from './gfx.js';
import { atlas, remapUV } from './table-set.js';
import { KINDS } from '../things/kinds.js';
import { paintRadio, FACE_W, FACE_H, RADIO_BODY, RADIO_K, RADIO_BUTTONS, radioButtonMesh } from './radio-face.js';

const PI = Math.PI;
// a frame like table-set.js's, at the origin and unturned: f.cyl(Mz, ...) etc.
function frame() {
  const P = (lx, lz) => [lx, lz];
  return {
    P, y0: 0, pt: (lx, ly, lz) => [lx, ly, lz],
    add(Mz, geo, o) { return Mz.add(geo, { ...o, x: o.x || 0, z: o.z || 0, y: o.y || 0, ry: o.ry || 0 }); },
    cyl(Mz, rt, rb, h, seg, o) { return this.add(Mz, new THREE.CylinderGeometry(rt, rb, h, seg), o); },
    box(Mz, w, h, d, o) { return this.add(Mz, new THREE.BoxGeometry(w, h, d), o); },
    sphere(Mz, r, o, ws = 10, hs = 6) { return this.add(Mz, new THREE.SphereGeometry(r, ws, hs), o); },
    lathe(Mz, pts, o, seg = 18) { return this.add(Mz, new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg), o); },
    rod(Mz, a, b, r, o) { return Mz.rod(a, b, r, o); },
  };
}
const glossy = () => new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x9a9a9a, shininess: 70, side: THREE.DoubleSide });
let ATLAS_OK = null;
const atlasMat = () => { if (ATLAS_OK === null) { try { atlas(); ATLAS_OK = true; } catch { ATLAS_OK = false; } } return ATLAS_OK ? lambert({ map: atlas(), alphaTest: 0.45 }) : null; };
// the meshers into a group (each its own materials, so a hover can warm it)
function groupOf(name, parts) {
  const grp = new THREE.Group(); grp.name = 'thing-' + name; grp.userData.mats = [];
  for (const [mz, mk] of parts) { if (!mz.n) continue; const mat = mk(); if (!mat) continue; grp.userData.mats.push(mat); const m = new THREE.Mesh(mz.build(), mat); m.castShadow = false; grp.add(m); }
  return grp;
}
function markers(grp, kind) { for (const [k, p] of Object.entries(KINDS[kind].points)) { const o = new THREE.Object3D(); o.name = k; o.position.set(p[0], p[1], p[2]); grp.add(o); } return grp; }

// ---- a beer bottle: a lathe body, a printed label on its front, a neck label, a gold foil neck, a crown cap, glints
function bottleLook(amber) {
  const G = new Mesher(), F = new Mesher(), f = frame();
  const body = amber ? 0x5e2a08 : 0x1a6a2c, body2 = amber ? 0x93501a : 0x3a9a48;
  const prof = [[0, 0.005], [0.031, 0.005], [0.039, 0.012], [0.0415, 0.03], [0.0415, 0.135], [0.039, 0.158], [0.031, 0.185], [0.022, 0.212], [0.0185, 0.232], [0.0178, 0.262], [0.0198, 0.27], [0.0198, 0.277], [0, 0.277]];
  f.lathe(G, prof, { color: body, color2: body2, grad: 0.5 }, 16);
  const arc = 3.5, lg = new THREE.CylinderGeometry(0.0427, 0.0427, 0.082, 14, 1, true, -arc / 2, arc); remapUV(lg, amber ? 4 : 5);
  f.add(F, lg, { y: 0.09, color: 0xffffff, grad: 0 });
  f.cyl(G, 0.0432, 0.0432, 0.006, 16, { y: 0.0475, color: amber ? 0x7a1a12 : 0xe8c040, grad: 0 });
  f.cyl(G, 0.0432, 0.0432, 0.006, 16, { y: 0.1325, color: amber ? 0xd9a52a : 0xe8c040, grad: 0 });
  f.cyl(G, 0.0198, 0.0198, 0.034, 12, { y: 0.249, color: amber ? 0xe6bd28 : 0xd0d8d0, color2: amber ? 0xf8dc60 : 0xf0f4f0, grad: 0.1 });
  f.cyl(G, 0.0204, 0.0204, 0.012, 12, { y: 0.224, color: amber ? 0xb8261c : 0xf4efd0, grad: 0 });
  f.cyl(G, 0.0225, 0.0255, 0.011, 14, { y: 0.2795, color: amber ? 0xe6bd28 : 0xc8c8c8, color2: amber ? 0xfadc60 : 0xf0f0f0, grad: 0.1 });
  f.cyl(G, 0.0215, 0.0215, 0.002, 14, { y: 0.2855, color: amber ? 0xb8261c : 0x1f6a2c, grad: 0 });
  const ux = -0.6, uz = 0.8, hp = (rr, y) => [ux * rr, y, uz * rr];   // (the glints on the lit side, front left)
  G.rod(hp(0.0412, 0.016), hp(0.0412, 0.042), 0.0028, { color: 0xfff6dc, grad: 0, seg: 4 });
  G.rod(hp(0.0392, 0.142), hp(0.0318, 0.18), 0.0028, { color: 0xfff6dc, grad: 0, seg: 4 });
  G.rod(hp(0.0176, 0.2), hp(0.0172, 0.268), 0.0024, { color: 0xffffff, grad: 0, seg: 4 });
  return markers(groupOf(amber ? 'bottleA' : 'bottleB', [[G, glossy], [F, atlasMat]]), 'bottle');
}
// ---- a rakija shot glass (his 17 Dec call): a thick pale base, amber inside, a pale rim
function glassLook() {
  const G = new Mesher(), f = frame();
  f.cyl(G, 0.021, 0.0215, 0.017, 14, { y: 0.0085, color: 0xdfeef2, grad: 0 });
  f.cyl(G, 0.0258, 0.0236, 0.046, 14, { y: 0.040, color: 0xd48a1e, color2: 0xf0b040, grad: 0.6 });
  f.lathe(G, [[0.0262, 0.0172], [0.0276, 0.0172], [0.0278, 0.0705], [0.0268, 0.0705], [0.0262, 0.0172]], { color: 0xe9a845, color2: 0xf6cc72, grad: 0.3 }, 14);
  const grp = groupOf('glass', [[G, () => { const m = glossy(); m.emissive = new THREE.Color(0x2a1400); return m; }]]);
  return markers(grp, 'glass');
}
// ---- the radio (his 18 Dec 00:04 / 00:28): an upright cream portable, the amber display, five chunky push buttons, the grille, a handle, an antenna
function radioLook() {
  const G = new Mesher(), M = new Mesher(), f = frame(), R = RADIO_BODY, W = R.w, H = R.h, D = R.d, FZ = D / 2, k = RADIO_K;
  const cream = 0xe8dcb8, cream2 = 0xf8f0d6, dark = 0x24201c, chrome = 0xc6cbd2, chrome2 = 0xf4f7fa, rr = 0.007 * k;
  f.box(G, W, H, D, { y: R.y0 + H / 2, color: cream, color2: cream2, grad: 0.22 });
  for (const sz of [-1, 1]) f.cyl(G, rr, rr, W, 10, { y: R.y0 + H - rr, z: sz * (FZ - rr), rz: PI / 2, color: cream, color2: cream2, grad: 0.1 });
  for (const sx of [-1, 1]) f.box(M, 0.016 * k, R.y0, 0.034 * k, { x: sx * 0.036 * k, y: R.y0 / 2, color: dark, grad: 0 });
  f.box(G, R.disp.w + 0.008 * k, R.disp.h + 0.008 * k, 0.002, { y: R.disp.y, z: FZ + 0.001, color: 0x14110e, grad: 0 });
  f.box(G, R.panel.w, R.panel.h, 0.002, { y: R.panel.y, z: FZ + 0.001, color: 0x3a332c, color2: 0x4a4038, grad: 0.15 });
  f.box(G, R.grille.w, R.grille.h, 0.002, { y: R.grille.y, z: FZ + 0.001, color: 0x2c2a28, grad: 0 });
  const ns = 6; for (let j = 0; j < ns; j++) f.box(G, R.grille.w - 0.004 * k, 0.0032 * k, 0.002, { y: R.grille.y - R.grille.h / 2 + 0.004 * k + j * (R.grille.h - 0.008 * k) / (ns - 1), z: FZ + 0.0025, color: chrome, color2: chrome2, grad: 0.3 });
  const hx = 0.034 * k, hy = 0.02 * k;
  G.rod([-hx, R.y0 + H, 0], [-hx, R.y0 + H + hy, 0], 0.0028 * k, { color: 0x4a3a2a, grad: 0 }); G.rod([hx, R.y0 + H, 0], [hx, R.y0 + H + hy, 0], 0.0028 * k, { color: 0x4a3a2a, grad: 0 });
  G.rod([-hx, R.y0 + H + hy, 0], [hx, R.y0 + H + hy, 0], 0.0032 * k, { color: 0x4a3a2a, grad: 0 });
  G.rod([0.046 * k, R.y0 + H, -0.012 * k], [0.02 * k, R.y0 + H + 0.13, -0.03 * k], 0.0018 * k, { color: chrome, color2: chrome2, grad: 0 });
  f.sphere(G, 0.004 * k, { x: 0.02 * k, y: R.y0 + H + 0.133, z: -0.03 * k, color: chrome, color2: chrome2, grad: 0 }, 8, 5);
  const grp = groupOf('radio', [[M, () => lambert({ side: THREE.DoubleSide })], [G, glossy]]);
  return markers(grp, 'radio');
}
// the radio's working face on a look (whichever look it is): its display and its five buttons, placed by the RADIO_BODY numbers on the `front`
// marker's plane. Returns the fields gimmicks.js reads from the radio's entry (screen, buttons, front).
export function radioFace(grp, keep = (o) => o) {
  const R = RADIO_BODY, FZ = R.d / 2 + 0.002, out = { front: FZ, buttons: [], screen: null };
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = FACE_W; c.height = FACE_H; const tex = keep(new THREE.CanvasTexture(c)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const sm = new THREE.Mesh(keep(new THREE.PlaneGeometry(R.disp.w, R.disp.h)), keep(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))); sm.position.set(0, R.disp.y, FZ + 0.0001); grp.add(sm);
    paintRadio(c.getContext('2d'), FACE_W, FACE_H, { mode: 'off' }); tex.needsUpdate = true;
    out.screen = { w: R.disp.w, h: R.disp.h, x: 0, y: R.disp.y, z: FZ + 0.0001, cw: FACE_W, ch: FACE_H, kind: 'radio', vert: true, canvas: c, tex, mesh: sm };
  }
  return out;
}
export function radioButtons(grp, keep = (o) => o) {
  const FZ = RADIO_BODY.d / 2 + 0.002;
  return RADIO_BUTTONS.map((b0) => { const b = { ...b0, z: FZ }; const m = radioButtonMesh(THREE, b, keep); m.position.set(b.x, b.y, b.z); grp.add(m); b.mesh = m; b.z0 = b.z; return b; });
}
export const LOOKS = { bottleA: () => bottleLook(true), bottleB: () => bottleLook(false), glass: glassLook, radio: radioLook };
// the look for a thing id (a .glb look, when one is loaded for its kind, wins)
export const GLB = {};
export function lookFor(id) {
  const kind = id === 'radio' ? 'radio' : /^bottle/.test(id) ? 'bottle' : 'glass';
  const key = id === 'bottleA' || id === 'bottleB' ? id : kind;
  if (GLB[key]) { const g = GLB[key].clone(true); g.userData.mats = []; g.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); g.userData.mats.push(o.material); } }); g.userData.glb = true; return g; }
  return LOOKS[key]();
}

// ---- the swap (his 14:51): a .glb per look (src/things/glb/<bottleA|bottleB|glass|radio>.glb), its empty nodes named as the kind's points.
// ?things=glb loads them through GLTFLoader before the table is built; lookFor() then gives those instead of the meshes above. Nothing else
// changes: the physics, the hand, the network read only the kind's entry (and the markers).
export async function loadGlbLooks(base = new URL('../things/glb/', import.meta.url).href) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const L = new GLTFLoader(), out = [];
  for (const key of ['bottleA', 'bottleB', 'glass', 'radio']) {
    try { const g = await L.loadAsync(base + key + '.glb'); const root = g.scene; root.name = 'glb-' + key; GLB[key] = root; out.push(key); }
    catch (err) { console.warn('[things] no .glb look for ' + key + ' (the built-in look stays):', err && err.message ? err.message : err); }
  }
  return out;
}
// the marker a look carries for a point (or null): the swap reads where a model says its grip is
export function markerY(grp, name) { const o = grp.getObjectByName(name); return o ? o.position.y : null; }
