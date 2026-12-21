// THE THINGS' LOOKS (the things round; CONTRACT.md "Things", the swap rule; his 20 Dec 14:51 "if we can just swap the objects later. But I'm
// thinking we need to do the logic part"). A look is only a picture: look(kind) returns a THREE.Group built in the thing's own frame (its foot at
// the origin, up +y, its front +z toward whoever looks) with empty children named as the kind's points (src/things/kinds.js: grip, mouth, rim,
// front, ...). The game reads only the kind's entry and those markers, so a better model (a .glb with the same marker names: loadGlbLook) swaps
// in without touching anything else. These are today's hand-built meshes (table-set.js and social.js before this round), moved here as the first
// looks. The radio's look also carries its display (a canvas) and its five buttons (their own meshes): gimmicks.js lights and presses them.
import * as THREE from 'three';
import { Mesher, lambert } from './gfx.js';
import { atlas, remapUV } from './table-set.js';
import { KINDS, BOTTLE_PROF, GLASS_PROF, GLASS_IN, RAKIJA_BASE, RAKIJA_S, kindOf, BOWL_PROF, CHIP } from '../things/kinds.js';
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

// ---- a beer bottle: a lathe body, a printed label on its front, a neck label, a gold foil neck, glints. Open (the grips round, his 21 Dec "why the
// fuck are bottles closed"): no crown cap, a lip ring at the mouth, the glass going down inside the neck, dark beer seen in it
function bottleLook(amber) {
  const G = new Mesher(), F = new Mesher(), f = frame();
  const body = amber ? 0x5e2a08 : 0x1a6a2c, body2 = amber ? 0x93501a : 0x3a9a48;
  // the outline (kinds.js BOTTLE_PROF, what the hand closes on), then in over the lip and down the inside of the neck
  const top = BOTTLE_PROF[BOTTLE_PROF.length - 1][1];
  f.lathe(G, [...BOTTLE_PROF, [0.0152, top], [0.0146, top - 0.006], [0.0138, top - 0.03], [0.013, top - 0.05]], { color: body, color2: body2, grad: 0.5 }, 16);
  f.cyl(G, 0.0136, 0.0136, 0.002, 14, { y: top - 0.022, color: amber ? 0x2a1204 : 0x14200c, grad: 0 });   // (the beer in the neck: dark, under the lip)
  f.cyl(G, 0.0203, 0.0203, 0.0035, 16, { y: top - 0.003, color: body2, color2: 0xfff6dc, grad: 0.4 });    // (the lip ring: a pale glint round the mouth)
  const arc = 3.5, lg = new THREE.CylinderGeometry(0.0427, 0.0427, 0.082, 14, 1, true, -arc / 2, arc); remapUV(lg, amber ? 4 : 5);
  f.add(F, lg, { y: 0.09, color: 0xffffff, grad: 0 });
  f.cyl(G, 0.0432, 0.0432, 0.006, 16, { y: 0.0475, color: amber ? 0x7a1a12 : 0xe8c040, grad: 0 });
  f.cyl(G, 0.0432, 0.0432, 0.006, 16, { y: 0.1325, color: amber ? 0xd9a52a : 0xe8c040, grad: 0 });
  f.cyl(G, 0.0192, 0.0186, 0.03, 12, { y: 0.247, color: amber ? 0xe6bd28 : 0xd0d8d0, color2: amber ? 0xf8dc60 : 0xf0f4f0, grad: 0.1 });   // (the foil round the neck, stopping under the lip)
  f.cyl(G, 0.0204, 0.0204, 0.012, 12, { y: 0.224, color: amber ? 0xb8261c : 0xf4efd0, grad: 0 });
  const ux = -0.6, uz = 0.8, hp = (rr, y) => [ux * rr, y, uz * rr];   // (the glints on the lit side, front left)
  G.rod(hp(0.0412, 0.016), hp(0.0412, 0.042), 0.0028, { color: 0xfff6dc, grad: 0, seg: 4 });
  G.rod(hp(0.0392, 0.142), hp(0.0318, 0.18), 0.0028, { color: 0xfff6dc, grad: 0, seg: 4 });
  G.rod(hp(0.0176, 0.2), hp(0.0172, 0.226), 0.0024, { color: 0xffffff, grad: 0, seg: 4 });
  return markers(groupOf(amber ? 'bottleA' : 'bottleB', [[G, glossy], [F, atlasMat]]), 'bottle');
}
// ---- a rakija glass (his 17 Dec call; the grips round, his 21 Dec "the rakija can look mor elike its holding a liquid in it"): clear glass (a thick
// foot, a thin flared wall, a bright rim) with pale amber rakija inside to a level. The level is the look's: glassFill(grp, f), 0 empty .. 1 to the
// brim's line (kinds.js GLASS_IN); things.js lowers it as he drinks
const RAKIJA = 0xe9b050, RAKIJA2 = 0xffd98a;
const innerR = (y) => { const P = GLASS_PROF; for (let i = 0; i < P.length - 1; i++) { const [r0, y0] = P[i], [r1, y1] = P[i + 1]; if (y >= y0 && y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0 || 1) - GLASS_IN.wall; } return P[P.length - 1][0] - GLASS_IN.wall; };
function liquidGeo(f) {
  const y0 = GLASS_IN.y0, y1 = y0 + (GLASS_IN.y1 - y0) * Math.max(0.02, Math.min(1, f)), h = y1 - y0;
  const g = new THREE.CylinderGeometry(innerR(y1) - 0.0004, innerR(y0) - 0.0004, h, 18, 1, false); g.translate(0, y0 + h / 2, 0); return g;
}
function glassLook() {
  const grp = new THREE.Group(); grp.name = 'thing-glass'; grp.userData.mats = [];
  // the rakija: an amber body, its surface a shade paler (what reads from above)
  const liq = new THREE.MeshPhongMaterial({ color: RAKIJA, emissive: 0x3a2000, specular: 0x886633, shininess: 40, transparent: true, opacity: 0.92 });
  const L = new THREE.Mesh(liquidGeo(0.85), liq); L.name = 'rakija'; L.renderOrder = 1; grp.add(L); grp.userData.mats.push(liq); grp.userData.fill = 0.85;
  const topM = new THREE.MeshBasicMaterial({ color: RAKIJA2, transparent: true, opacity: 0.85 });
  const T = new THREE.Mesh(new THREE.CircleGeometry(1, 18), topM); T.rotation.x = -Math.PI / 2; T.name = 'rakija-top'; T.renderOrder = 1; grp.add(T); grp.userData.top = T;
  // the glass: clear, the outside and the inside wall (DoubleSide, drawn after the rakija), the thick foot a touch milky
  const P = GLASS_PROF, wall = GLASS_IN.wall, inner = P.filter((p) => p[1] >= GLASS_IN.y0).map(([r, y]) => [Math.max(0, r - wall), y]).reverse();
  const prof = [...P, ...inner, [0, GLASS_IN.y0]].map((p) => new THREE.Vector2(p[0], p[1]));
  const gm = new THREE.MeshPhongMaterial({ color: 0xe8f4fa, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
  const Gm = new THREE.Mesh(new THREE.LatheGeometry(prof, 20), gm); Gm.renderOrder = 2; grp.add(Gm);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(innerR(GLASS_IN.y0) + wall * 0.6, P[1][0], GLASS_IN.y0, 18), new THREE.MeshPhongMaterial({ color: 0xdfeef4, specular: 0xffffff, shininess: 90, transparent: true, opacity: 0.55, depthWrite: false }));
  foot.position.y = GLASS_IN.y0 / 2; foot.renderOrder = 2; grp.add(foot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(P[P.length - 1][0] - wall / 2, wall * 0.55, 5, 24), new THREE.MeshPhongMaterial({ color: 0xffffff, specular: 0xffffff, shininess: 120, emissive: 0x404448 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = P[P.length - 1][1]; grp.add(rim);
  // a glint down the lit side
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.004, 0.04), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }));
  gl.position.set(-0.6 * 0.026, 0.045, 0.8 * 0.026); gl.rotation.y = Math.atan2(-0.6, 0.8); gl.renderOrder = 3; grp.add(gl);
  glassFill(grp, 0.85);
  return markers(grp, 'glass');
}
// the rakija's level in a glass look (0..1); a .glb look without a 'rakija' mesh keeps its own picture
export function glassFill(grp, f) {
  if (!grp) return; const L = grp.getObjectByName('rakija'); if (!L) return;
  f = Math.max(0, Math.min(1, f)); if (grp.userData.fillDrawn != null && Math.abs(grp.userData.fillDrawn - f) < 0.01) return;
  grp.userData.fillDrawn = f; grp.userData.fill = f;
  L.geometry.dispose(); L.geometry = liquidGeo(f); L.visible = f > 0.02;
  const T = grp.getObjectByName('rakija-top'); if (T) { const y = GLASS_IN.y0 + (GLASS_IN.y1 - GLASS_IN.y0) * f; T.position.y = y + 0.0002; T.scale.setScalar(innerR(y) - 0.0004); T.visible = f > 0.02; }
}
// ---- the rakija bottle (the drinks round, 21 Dec; his 20 Dec 14:30 "maybe we have a bottle we pour the drink from"): clear glass, open, the rakija in it
// to a level (bottleFill: what is left in it, the engine's), a paper label with a made-up name (no real brand).
// (fixes3, his 21 Dec 18:15 "we need something to pur drink from right? a rakija bottle?": he did not spot it) it reads at a glance from every seat with
// the text off: a bold yellow label all the way round (it stands on a red cloth: RAKIJA in red on it, blue bands), a blue foil down its neck, a gold lip, the glass a little greener and
// RAKIJA_S bigger (kinds.js: its body grew with it). Drawn in the old size's unit inside a group scaled RAKIJA_S.
const RAKIJA_IN0 = { y0: 0.008, y1: 0.19, wall: 0.0024 };
const bInnerR = (y) => { const P = RAKIJA_BASE; for (let i = 0; i < P.length - 1; i++) { const [r0, y0] = P[i], [r1, y1] = P[i + 1]; if (y >= y0 && y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0 || 1) - RAKIJA_IN0.wall; } return 0.012; };
function bottleLiquidGeo(f) {
  const y0 = RAKIJA_IN0.y0, y1 = y0 + (RAKIJA_IN0.y1 - y0) * Math.max(0.02, Math.min(1, f)), pts = [new THREE.Vector2(0, y0)];
  for (let k = 0; k <= 8; k++) { const y = y0 + (y1 - y0) * k / 8; pts.push(new THREE.Vector2(Math.max(0.001, bInnerR(y) - 0.0004), y)); }
  pts.push(new THREE.Vector2(0, y1)); return new THREE.LatheGeometry(pts, 16);
}
let LABEL = null;
function labelTex() {
  if (LABEL !== null) return LABEL;
  LABEL = false; if (typeof document === 'undefined') return LABEL;
  try {
    // all the way round (the bottle turns to each eye, but a hand turns it too): the word twice, so one always faces out
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); if (!x || !x.fillRect) return LABEL;
    x.fillStyle = '#ffd21f'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#1d2a8a'; x.fillRect(0, 0, 512, 14); x.fillRect(0, 114, 512, 14);
    for (const cx of [0, 256, 512]) {   // (u 0 is the bottle's front, +z: the side that turns to each eye; the word at the front and the back)
      x.fillStyle = '#b3121a'; x.textAlign = 'center'; x.font = '900 46px "Arial Black", Arial, sans-serif'; x.fillText('RAKIJA', cx, 74);
      x.fillStyle = '#1d2a8a'; x.font = 'bold 17px Georgia, serif'; x.fillText('DEKINA ŠLJIVOVICA', cx, 102);
    }
    LABEL = new THREE.CanvasTexture(c); LABEL.colorSpace = THREE.SRGBColorSpace;
  } catch { LABEL = false; }
  return LABEL;
}
function rakijaLook() {
  const grp = new THREE.Group(); grp.name = 'thing-rakija'; grp.userData.mats = [];
  const S = new THREE.Group(); S.name = 'rakija-scale'; S.scale.setScalar(RAKIJA_S); grp.add(S);
  const liq = new THREE.MeshPhongMaterial({ color: RAKIJA, emissive: 0x3a2000, specular: 0x886633, shininess: 40, transparent: true, opacity: 0.85 });
  const L = new THREE.Mesh(bottleLiquidGeo(1), liq); L.name = 'rakija'; L.renderOrder = 1; S.add(L); grp.userData.mats.push(liq);
  const P = RAKIJA_BASE, top = P[P.length - 1][1];
  const prof = [...P, [0.0128, top], [0.0124, top - 0.02], [0.0124, RAKIJA_IN0.y1], [Math.max(0, bInnerR(RAKIJA_IN0.y0)), RAKIJA_IN0.y0], [0, RAKIJA_IN0.y0]].map((p) => new THREE.Vector2(p[0], p[1]));
  const gm = new THREE.MeshPhongMaterial({ color: 0xcfeee0, specular: 0xffffff, shininess: 110, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
  const G = new THREE.Mesh(new THREE.LatheGeometry(prof, 20), gm); G.renderOrder = 2; S.add(G); grp.userData.mats.push(gm);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.03, RAKIJA_IN0.y0, 18), new THREE.MeshPhongMaterial({ color: 0xd8ecea, specular: 0xffffff, shininess: 90, transparent: true, opacity: 0.6, depthWrite: false }));
  base.position.y = RAKIJA_IN0.y0 / 2 + 0.002; base.renderOrder = 2; S.add(base);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.0152, 0.0024, 5, 18), new THREE.MeshPhongMaterial({ color: 0xf6d23a, specular: 0xffffff, shininess: 90, emissive: 0x3a2a00 })); lip.rotation.x = Math.PI / 2; lip.position.y = top - 0.002; S.add(lip);
  const tex = labelTex(), lm = tex ? new THREE.MeshLambertMaterial({ map: tex, emissive: 0x2a2004 }) : new THREE.MeshLambertMaterial({ color: 0xffd21f, emissive: 0x2a2004 }), lg = new THREE.CylinderGeometry(0.0376, 0.0376, 0.085, 24, 1, true);
  const lab = new THREE.Mesh(lg, lm); lab.position.y = 0.1; lab.renderOrder = 3; S.add(lab); grp.userData.mats.push(lm);
  // the foil down the neck: from the shoulder to just under the lip (a band of the neck's outline, a hair proud of the glass)
  const fp = []; for (let i = 0; i <= 6; i++) { const y = 0.226 + (0.29 - 0.226) * i / 6; fp.push(new THREE.Vector2(bInnerR(y) + RAKIJA_IN0.wall + 0.0007, y)); }
  const foil = new THREE.Mesh(new THREE.LatheGeometry(fp, 16), new THREE.MeshPhongMaterial({ color: 0x2438b8, specular: 0xb0c0ff, shininess: 70, emissive: 0x060a30 })); foil.renderOrder = 3; S.add(foil);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.005, 0.12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }));
  gl.position.set(-0.6 * 0.039, 0.16, 0.8 * 0.039); gl.rotation.y = Math.atan2(-0.6, 0.8); gl.renderOrder = 3; S.add(gl);
  return markers(grp, 'rakija');
}
// the rakija left in the bottle (0..1 of its body: lv / DRINK.BOTTLE)
export function bottleFill(grp, f) {
  if (!grp) return; const L = grp.getObjectByName('rakija'); if (!L) return;
  f = Math.max(0, Math.min(1, f)); if (grp.userData.fillDrawn != null && Math.abs(grp.userData.fillDrawn - f) < 0.01) return;
  grp.userData.fillDrawn = f; L.geometry.dispose(); L.geometry = bottleLiquidGeo(f); L.visible = f > 0.02;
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
// ---- (the table-life round, 21 Dec; his 01:00 "you pickup fidget spinner and you can spin it. lighter same. coin make it so you can toss on table
// heads or tails") the three small things. Each look keeps its moving part as a named child the game drives (things.js, the look's state only):
// the spinner's 'rotor' (its lobes turn about its own y), the lighter's 'flame' (shown while it burns, things.js lighterFlame), the coin nothing.
// the coin (the coin round, 21 Dec; his 01:00 "a thing people can use to decide when something is literally a cointoss situation"; the table-life
// review: from his seat the landed coin is 14 x 8 px and its side was read only from the label): a two-metal coin, told apart by colour alone.
// GLAVA (heads, +y) a warm saturated gold with a big dark head in profile, PISMO (tails, -y) a cool pale silver with a big dark-blue letter (an envelope, his 18:11); the rim a
// darker brass that outlines it on the cloth. Each face is a flat, unlit picture (MeshBasic: the room's lights, its dark corners and its tone
// mapping never shift its colour, and a silver face never goes gold under a warm lamp): cartoon where a real coin would not read.
// test/coin-read.mjs renders both sides from every seat and measures the colour gap (COIN_TONES are the numbers it reads against).
export const COIN_TONES = { gold: [0xffd23c, 0xe49a10], silver: [0xf2f7ff, 0x9fb0c8], rim: 0x8a6414 };   // [centre, edge] of each face's gradient, the rim's brass
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
function coinFace(which) {
  const r = KINDS.coin.r;
  if (typeof document === 'undefined') return null;
  let c; try { c = document.createElement('canvas'); c.width = 128; c.height = 128; } catch { return null; }
  const x = c.getContext && c.getContext('2d'); if (!x || !x.arc) return null;
  const T = which === 'glava' ? COIN_TONES.gold : COIN_TONES.silver, ink = which === 'glava' ? '#5a3406' : '#22304a';
  const g = x.createRadialGradient ? x.createRadialGradient(54, 48, 6, 64, 64, 66) : null; if (g && g.addColorStop) { g.addColorStop(0, hex(T[0])); g.addColorStop(1, hex(T[1])); x.fillStyle = g; } else x.fillStyle = hex(T[0]);
  x.beginPath(); x.arc(64, 64, 64, 0, Math.PI * 2); x.fill();
  x.strokeStyle = ink; x.lineWidth = 6; x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.stroke();
  x.fillStyle = ink;
  if (which === 'glava') { // a big head in profile, facing right: skull, nose, chin, neck
    x.beginPath(); x.ellipse ? x.ellipse(58, 52, 28, 31, 0, 0, Math.PI * 2) : x.arc(58, 52, 29, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.moveTo(82, 46); x.lineTo(100, 66); x.lineTo(82, 72); x.closePath(); x.fill();          // (the nose)
    x.beginPath(); x.moveTo(44, 72); x.lineTo(82, 74); x.lineTo(74, 104); x.lineTo(40, 104); x.closePath(); x.fill();   // (chin and neck)
    x.fillStyle = hex(T[0]); x.beginPath(); x.arc(72, 46, 4.5, 0, Math.PI * 2); x.fill();                  // (an eye)
  } else { // a big letter (an envelope: PISMO is "letter"; his 21 Dec 18:11 "put a letter symbol instead of 20 for the coin")
    x.beginPath(); x.moveTo(24, 38); x.lineTo(104, 38); x.lineTo(104, 92); x.lineTo(24, 92); x.closePath(); x.fill();   // (the envelope)
    x.strokeStyle = hex(T[0]); x.lineWidth = 7; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(28, 42); x.lineTo(64, 70); x.lineTo(100, 42); x.stroke();                                  // (the flap)
    x.lineWidth = 4; x.beginPath(); x.moveTo(28, 88); x.lineTo(54, 64); x.moveTo(100, 88); x.lineTo(74, 64); x.stroke();   // (the folds)
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.CircleGeometry(r * 0.985, 28), new THREE.MeshBasicMaterial({ map: tex }));
  m.name = 'face-' + which; return m;
}
function coinLook() {
  const K = KINDS.coin, G = new Mesher(), f = frame();
  f.cyl(G, K.r, K.r, K.h, 28, { y: K.h / 2, color: COIN_TONES.rim, color2: 0xd0a030, grad: 0.25 });
  for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2; G.box(0.0012, K.h * 0.8, 0.0012, { x: Math.cos(a) * K.r, y: K.h / 2, z: Math.sin(a) * K.r, ry: -a, color: 0x5a4008, grad: 0 }); }   // (the milled rim)
  const grp = groupOf('coin', [[G, glossy]]);
  for (const side of ['glava', 'pismo']) {
    const m = coinFace(side);
    if (m) { m.rotation.x = side === 'glava' ? -PI / 2 : PI / 2; m.position.y = side === 'glava' ? K.h + 0.0002 : -0.0002; grp.add(m); grp.userData.faces = (grp.userData.faces || []).concat(m); }
    else { const M2 = new Mesher(); M2.cyl(K.r * 0.55, K.r * 0.55, 0.0003, 16, { y: side === 'glava' ? K.h + 0.00015 : -0.00015, color: side === 'glava' ? COIN_TONES.gold[0] : COIN_TONES.silver[0], grad: 0 }); const mm = lambert({}); grp.add(new THREE.Mesh(M2.build(), mm)); grp.userData.mats.push(mm); }
  }
  return markers(grp, 'coin');
}
// the fidget spinner: bright blue plastic, three lobes with a steel bearing in each (the 'rotor'), the hub's caps on both faces (they stay still in
// his fingers while the lobes turn)
function spinnerLook() {
  const K = KINDS.spinner, col = 0x1ea0e8, col2 = 0x6cc8ff, R = new Mesher(), H = new Mesher(), f = frame(), y0 = 0.0012, y1 = 0.0087, h = y1 - y0, ym = (y0 + y1) / 2;
  f.cyl(R, 0.0125, 0.0125, h, 18, { y: ym, color: col, color2: col2, grad: 0.3 });
  for (const [x, z, r] of K.parts.slice(2)) {
    f.cyl(R, r, r, h, 18, { x, z, y: ym, color: col, color2: col2, grad: 0.3 });
    f.box(R, 0.013, h, Math.hypot(x, z), { x: x / 2, z: z / 2, y: ym, ry: Math.atan2(x, z), color: col, color2: col2, grad: 0.3 });   // (a flat arm, as thick as the lobes: the round rods stuck out above and below them like sticks, the review's "thin tan sticks")
    f.cyl(R, 0.0092, 0.0092, h + 0.0012, 14, { x, z, y: ym, color: 0xc4cad2, color2: 0xf0f4f8, grad: 0.4 });
    f.cyl(R, 0.0036, 0.0036, h + 0.0022, 8, { x, z, y: ym, color: 0x4a5058, grad: 0 });
  }
  f.cyl(H, 0.0105, 0.0105, K.h, 18, { y: K.h / 2, color: 0xc4cad2, color2: 0xf0f4f8, grad: 0.4 });   // (the hub's caps, through it from face to face)
  f.cyl(H, 0.004, 0.004, K.h + 0.0006, 10, { y: K.h / 2, color: 0x4a5058, grad: 0 });
  const grp = new THREE.Group(); grp.name = 'thing-spinner'; grp.userData.mats = [];
  const rotor = groupOf('rotor', [[R, glossy]]); rotor.name = 'rotor'; grp.add(rotor); grp.userData.mats.push(...rotor.userData.mats);
  const hub = groupOf('hub', [[H, glossy]]); grp.add(hub); grp.userData.mats.push(...hub.userData.mats);
  // the blur of fast lobes (things.js shows it as it speeds up: at 30 frames a second a three-lobed spinner past ~25 rad/s strobes, standing still)
  for (const [y, nm] of [[0.0089, 'blur'], [0.001, 'blurB']]) { const bl = new THREE.Mesh(new THREE.RingGeometry(0.011, 0.05, 40), new THREE.MeshBasicMaterial({ color: 0x3aa8f0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    bl.rotation.x = -PI / 2; bl.position.y = y; bl.name = nm; bl.visible = false; bl.renderOrder = 3; grp.add(bl); }
  return markers(grp, 'spinner');
}
// the lighter: a plastic body in the seat's colour, a steel hood at its top end, the striking wheel, the gas button and the nozzle; its 'flame'
// child (hidden) burns out of the nozzle along +z
export const LIGHTER_COLS = [0x2f6fd0, 0xd33a2c, 0x2aa04a, 0xf0b020, 0x8a4ad0, 0x20b8c0];
function lighterLook(col) {
  const B = new Mesher(), S = new Mesher(), f = frame();
  f.box(B, 0.025, 0.014, 0.057, { y: 0.007, z: -0.0015, color: col, color2: col, grad: 0.3 });                       // (the body: z -0.030 .. 0.027)
  f.box(S, 0.023, 0.0125, 0.0125, { y: 0.007, z: 0.03275, color: 0xc0c4c8, color2: 0xe8ecf0, grad: 0.1 });         // (the steel hood: 0.5 mm into the body, no face at the body's front face's depth; fixes3)
  f.cyl(S, 0.0045, 0.0045, 0.012, 14, { y: 0.0045, z: 0.039, rz: PI / 2, color: 0x7a8088, color2: 0xa0a8b0, grad: 0 });   // (the wheel, its axis across)
  f.box(B, 0.011, 0.0035, 0.008, { y: 0.0125, z: 0.034, color: 0x2a2a2a, grad: 0 });                                // (the gas button: 1 mm proud of the hood's top, fixes3: his 21 Dec 18:16 "this thing exactly where my finger ends on the lighter is shimmering": its top was the hood's top's depth)
  f.cyl(S, 0.0022, 0.0022, 0.004, 8, { y: 0.0105, z: 0.0405, rx: PI / 2, color: 0x404448, grad: 0 });               // (the nozzle)
  const grp = groupOf('lighter', [[B, glossy], [S, glossy]]);
  // the flame: two additive cones, a warm outer and a pale core (gimmicks.js's flame, along +z)
  const fl = new THREE.Group(); fl.name = 'flame'; fl.visible = false; fl.position.set(0, 0.0105, 0.0425); fl.rotation.x = PI / 2;
  const mk = (r, h, c, op) => { const g = new THREE.ConeGeometry(r, h, 10); g.translate(0, h / 2, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.renderOrder = 6; fl.add(m); return m; };
  mk(0.0085, 0.036, 0xff8a1e, 0.85); mk(0.0045, 0.022, 0xfff2a0, 0.95);
  // (the table-life review: added onto a bright background the warm cone washed out pale; an orange one drawn over it keeps its colour anywhere)
  { const o = fl.children[0].material; o.blending = THREE.NormalBlending; o.color.set(0xff7410); o.opacity = 0.88; }
  grp.add(fl);
  return markers(grp, 'lighter');
}
// ---- (the phone round, 21 Dec) a phone: the table's own (table-set.js before this round), face up in its case (yellow, white or grey), the black glass
// round the screen 1 mm proud of it, the lit screen its own plane 1.2 mm over the black (no two faces at one depth: the grips round's flicker fix) with
// a canvas the phone's apps paint (phone-apps.js; 256 wide, twice the old one, so it reads when he holds it up). Its frame: the back at the origin,
// the screen up +y, its long side along z, its top toward -z (src/things/kinds.js phone)
export const PHONE_KIND = { phone: 'lit', phoneB: 'alert', phoneC: 'off' };
export const PHONE_SCREEN = { w: 0.066, d: 0.138, y: 0.0116, cw: 256, ch: 528 };
function phoneLook(id) {
  const kind = PHONE_KIND[id] || 'lit', G = new Mesher(), f = frame(), col = kind === 'off' ? 0x4a4f5c : kind === 'alert' ? 0xe6e9f0 : 0xf2c030, col2 = kind === 'off' ? 0x6a707e : kind === 'alert' ? 0xffffff : 0xfbe070;
  f.box(G, 0.078, 0.0094, 0.154, { y: 0.0047, color: col, color2: col2, grad: 0.1 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.cyl(G, 0.0058, 0.0058, 0.0094, 8, { x: sx * 0.0362, z: sz * 0.0742, y: 0.0047, color: col, color2: col2, grad: 0.1 });
  f.box(G, 0.0705, 0.0084, 0.1445, { y: 0.0062, color: 0x16171e, grad: 0 });
  const grp = groupOf(id, [[G, glossy]]); grp.userData.phoneKind = kind;
  return markers(grp, 'phone');
}
// the phone's screen on a look: a canvas plane (gimmicks.js and phone-use.js paint it); { w, d, y, kind, canvas, tex, mesh } or null headless
export function phoneFace(grp, kind, keep = (o) => o) {
  const S = PHONE_SCREEN, out = { w: S.w, d: S.d, y: S.y, kind: kind === 'lit' ? null : kind, canvas: null, tex: null, mesh: null };
  if (typeof document === 'undefined') return out;
  const c = document.createElement('canvas'); c.width = S.cw; c.height = S.ch; const tex = keep(new THREE.CanvasTexture(c)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const g = keep(new THREE.PlaneGeometry(S.w, S.d)); g.rotateX(-PI / 2);
  const sm = new THREE.Mesh(g, keep(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))); sm.position.set(0, S.y, 0); sm.name = 'screen'; grp.add(sm);
  Object.assign(out, { canvas: c, tex, mesh: sm }); return out;
}
// ---- THE CHIPS (the chips round, 21 Dec; his 21 Dec 18:23 "this shit dont look like chips"). A potato chip: a thin oval saddle (CHIP: 40 x 32 mm,
// its edges waved), pale yellow going golden at its rim, a few browned spots; shared by the bowl's heap, the chip in flight and the one in a hand.
// Its own frame: lying flat on +y, its long side along x. Three shapes, so a heap is not one chip copied
export const CHIP_COLS = { mid: 0xfce494, rim: 0xe0a238, spot: 0xb07428 };
const CHIP_GEO = [];
export function chipGeo(k = 0) {
  k = ((k % 3) + 3) % 3; if (CHIP_GEO[k]) return CHIP_GEO[k];
  const R = 6, S = 22, pos = [], col = [], idx = [], a = CHIP.w / 2 * (1 - 0.08 * k), b = CHIP.d / 2 * (1 + 0.06 * k), c0 = new THREE.Color(CHIP_COLS.mid), c1 = new THREE.Color(CHIP_COLS.rim), c2 = new THREE.Color(CHIP_COLS.spot), cc = new THREE.Color();
  let seed = 7 + k * 13; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spots = [0, 1, 2].map(() => [(rnd() - 0.5) * 1.2 * a, (rnd() - 0.5) * 1.2 * b, 0.003 + rnd() * 0.003]);
  const ph = rnd() * PI * 2, curl = (0.6 + 0.4 * rnd()) * CHIP.wave;
  for (let i = 0; i <= R; i++) for (let j = 0; j < (i ? S : 1); j++) {
    const u = i / R, th = j / S * PI * 2, wob = 1 + 0.07 * Math.sin(th * 3 + ph) * u, x = Math.cos(th) * a * u * wob, z = Math.sin(th) * b * u * wob;
    const y = curl * u * u * Math.cos(2 * th) + 0.0016 * u * u * u * Math.sin(th * 6 + ph);   // (the saddle, and the ripple at its rim)
    pos.push(x, y, z); cc.copy(c0).lerp(c1, u * u * 0.9);
    for (const [sx, sz, sr] of spots) { const d = Math.hypot(x - sx, z - sz); if (d < sr) cc.lerp(c2, 0.55 * (1 - d / sr)); }
    col.push(cc.r, cc.g, cc.b);
  }
  const at = (i, j) => (i === 0 ? 0 : 1 + (i - 1) * S + (j % S));
  for (let j = 0; j < S; j++) idx.push(0, at(1, j + 1), at(1, j));
  for (let i = 1; i < R; i++) for (let j = 0; j < S; j++) { const p0 = at(i, j), p1 = at(i, j + 1), q0 = at(i + 1, j), q1 = at(i + 1, j + 1); idx.push(p0, p1, q1, p0, q1, q0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // the light baked in (chipMat is unlit: lit, a chip's far side under the grass's green bounce went olive): its crown bright, its tilted waves and its rim deeper
  const nr = g.attributes.normal; for (let i = 0; i < nr.count; i++) { const sh = 0.78 + 0.22 * Math.abs(nr.getY(i)); col[i * 3] *= sh; col[i * 3 + 1] *= sh * 0.98; col[i * 3 + 2] *= sh * 0.95; }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return (CHIP_GEO[k] = g);
}
export const chipMat = () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: 0xf2f2f2 });   // (unlit, its shading baked in chipGeo: lit, a chip's shaded side under the grass's green light went olive)
// where the bowl's chips lie (its own frame), bottom first: a heap that fills the bowl and domes over its rim; the bowl shows `left` of them, so the
// top ones go first and the heap sinks as it empties (bowlFill)
export const BOWL_HEAP = 30;   // (engine.js CHIPS.FULL: one drawn chip a chip)
const wallAt = (y) => { const P = BOWL_PROF; for (let i = 1; i < P.length; i++) if (P[i][1] >= y) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; return r0 + (r1 - r0) * (y - y0) / Math.max(1e-6, y1 - y0); } return P[P.length - 1][0]; };
function heapPoses() {
  let seed = 4242; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, out = [];
  for (let i = 0; i < BOWL_HEAP; i++) {
    const f = i / (BOWL_HEAP - 1), y = 0.032 + f * 0.058, dome = Math.sqrt(Math.max(0, 1 - ((y - 0.03) / 0.068) ** 2)), rr = Math.max(0.008, Math.min(wallAt(Math.min(y, 0.075)) - 0.024, 0.08 * dome));
    const ang = i * 2.39996 + rnd() * 0.5, r = (i === BOWL_HEAP - 1 ? 0 : Math.sqrt(0.25 + 0.75 * rnd())) * rr;
    out.push({ p: [Math.cos(ang) * r, y, Math.sin(ang) * r], e: [(rnd() - 0.5) * 1.4 + Math.cos(ang) * 0.5 * (r / 0.08), rnd() * PI * 2, (rnd() - 0.5) * 1.4 + Math.sin(ang) * 0.5 * (r / 0.08)], k: i % 3 });
  }
  return out;
}
// the bowl of chips: the seed bowl's white enamel bowl with its two blue bands, heaped with chips; crumbs on its bottom when it is empty
function bowlLook() {
  const G = new Mesher(), M = new Mesher(), f = frame();
  f.lathe(G, [...BOWL_PROF, [0.086, 0.065], [0.058, 0.026], [0, 0.02]], { color: 0xf4f2ea, color2: 0xffffff, grad: 0.25 }, 26);
  f.add(G, new THREE.TorusGeometry(0.098, 0.005, 5, 26), { y: 0.074, rx: PI / 2, color: 0x2a5ab8, grad: 0 });
  f.add(G, new THREE.TorusGeometry(0.07, 0.004, 4, 20), { y: 0.034, rx: PI / 2, color: 0x2a5ab8, grad: 0 });
  // the crumbs on its bottom (seen when it is empty) and a golden bed under the heap so no white shows through it
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.006 + (i % 7) * 0.0068; f.add(M, new THREE.IcosahedronGeometry(0.0022 + (i % 3) * 0.0008, 0), { x: Math.cos(a) * r, y: 0.0215 + (r / 0.05) ** 2 * 0.006, z: Math.sin(a) * r, color: i % 4 ? CHIP_COLS.mid : CHIP_COLS.rim, grad: 0 }); }
  const grp = groupOf('bowl', [[G, glossy], [M, () => lambert({})]]);
  const bed = new THREE.Mesh(new THREE.CircleGeometry(1, 24), chipMat()); bed.rotation.x = -PI / 2; bed.name = 'bed'; grp.add(bed); grp.userData.mats.push(bed.material);
  const poses = heapPoses(), mat = chipMat(), heap = [];
  for (let k = 0; k < 3; k++) { const ids = poses.map((q, i) => i).filter((i) => poses[i].k === k), im = new THREE.InstancedMesh(chipGeo(k), mat, ids.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    ids.forEach((i, n) => { const P = poses[i]; q.setFromEuler(e.set(P.e[0], P.e[1], P.e[2])); m.compose(new THREE.Vector3(...P.p), q, new THREE.Vector3(1.3, 1.3, 1.3)); im.setMatrixAt(n, m); im.setColorAt(n, new THREE.Color().setScalar(0.84 + 0.2 * (((i * 37) % 11) / 10))); });   // (each chip a little lighter or darker than its neighbours: the heap reads as many chips, not one lump)
    im.name = 'heap' + k; im.userData.ids = ids; grp.add(im); heap.push(im); }
  grp.userData.mats.push(mat); grp.userData.heap = heap; grp.userData.heapY = poses.map((q) => q.p[1]);
  bowlFill(grp, BOWL_HEAP);
  return markers(grp, 'bowl');
}
// how many chips the bowl shows (0..BOWL_HEAP): the lowest ones stay; the golden bed under them sinks with the heap and goes when it is empty
export function bowlFill(grp, left) {
  const H = grp && grp.userData.heap; if (!H) return;
  const n = Math.max(0, Math.min(BOWL_HEAP, Math.round(left)));
  if (grp.userData.left === n) return; grp.userData.left = n;
  for (const im of H) { const ids = im.userData.ids; let c = 0; while (c < ids.length && ids[c] < n) c++; im.count = c; }
  const bed = grp.getObjectByName('bed'), y = 0.03; if (bed) { bed.visible = n > 3; bed.position.y = y; bed.scale.setScalar(wallAt(y) - 0.003); }   // (a layer of chips at the bottom: never the bowl's white between the heap's chips)
}
export const LOOKS = { bowl: bowlLook, phone: phoneLook, bottleA: () => bottleLook(true), bottleB: () => bottleLook(false), glass: glassLook, radio: radioLook, rakija: rakijaLook, coin: coinLook, spinner: spinnerLook, lighter: () => lighterLook(0x2fc060) };
// the look for a thing id (a .glb look, when one is loaded for its kind, wins)
export const GLB = {};
export function lookFor(id) {
  const kind = kindOf(id) || 'glass';
  const key = id === 'bottleA' || id === 'bottleB' ? id : kind;
  { const m = /^cl(\d)$/.exec(id); if (m && !GLB.lighter) return lighterLook(LIGHTER_COLS[+m[1] % LIGHTER_COLS.length]); }   // (a seat's lighter in its seat's colour)
  if (GLB[key]) { const g = GLB[key].clone(true); g.userData.mats = []; g.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); g.userData.mats.push(o.material); } }); g.userData.glb = true; return g; }
  if (kind === 'phone') return phoneLook(id);   // (the phone round: each phone its own case)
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
