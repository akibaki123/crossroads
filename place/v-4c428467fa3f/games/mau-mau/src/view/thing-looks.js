// THE THINGS' LOOKS (the things round; CONTRACT.md "Things", the swap rule; his 20 Dec 14:51 "if we can just swap the objects later. But I'm
// thinking we need to do the logic part"). A look is only a picture: look(kind) returns a THREE.Group built in the thing's own frame (its foot at
// the origin, up +y, its front +z toward whoever looks) with empty children named as the kind's points (src/things/kinds.js: grip, mouth, rim,
// front, ...). The game reads only the kind's entry and those markers, so a better model (a .glb with the same marker names: loadGlbLook) swaps
// in without touching anything else.
// (the looks round, 22 Dec) every look modelled again inside its old outline with the table's kit (table-kit.js): one opaque mesh a thing with its
// labels from the one picture sheet (table-art.js), clear glass its own mesh over it, and a liquid whose surface stays flat when the glass tips.
import * as THREE from 'three';
import { M as M_ } from './mats.js';
import { glowTex } from './gfx.js';
import { Parts, Clear, turn, turnGeo, rbox, rboxGeo, rrect, slab, sticker, disc, wrap, tube, tableMat, glassMat, liquidOf, setLevel, liquidTick } from './table-kit.js';
import { KINDS, BOTTLE_PROF, GLASS_PROF, GLASS_IN, RAKIJA_BASE, RAKIJA_S, kindOf, BOWL_PROF, CHIP } from '../things/kinds.js';
import { keysLook } from './keys-look.js';   // (the play round: the keys)
import { paintRadio, FACE_W, FACE_H, RADIO_BODY, RADIO_K, RADIO_BUTTONS, BUTTON_DEPTH, drawIcon } from './radio-face.js';

const PI = Math.PI, TAU = PI * 2;
const newLook = (name) => { const g = new THREE.Group(); g.name = 'thing-' + name; g.userData.mats = []; return g; };
// a mesher into a look: its own material, so a hover can warm it
function put(grp, B, mat, warm = true) { if (warm) grp.userData.mats.push(mat); const m = new THREE.Mesh(B.build(), mat); grp.add(m); return m; }
function markers(grp, kind) { for (const [k, p] of Object.entries(KINDS[kind].points)) { const o = new THREE.Object3D(); o.name = k; o.position.set(p[0], p[1], p[2]); grp.add(o); } return grp; }
// an outline's radius at a height
const radAt = (P, y) => { for (let i = 1; i < P.length; i++) if (P[i][1] >= y && P[i][1] > P[i - 1][1]) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; return r0 + (r1 - r0) * Math.max(0, y - y0) / (y1 - y0); } return P[P.length - 1][0]; };
// the inside of a glass as one closed lathe, wall m in from its outline: the liquid's body (the shader cuts it at the level)
function inside(P, wall, y0, y1, steps = 9) { const pts = [[0.0001, y0]]; for (let i = 0; i <= steps; i++) { const y = y0 + (y1 - y0) * i / steps; pts.push([Math.max(0.001, radAt(P, y) - wall), y]); } pts.push([0.0001, y1]); return pts; }

// ---- a beer bottle: coloured glass you see the beer through, foam at its top in the neck, a paper label with its worn edge, a neck label, torn foil under
// the lip. Open (his 21 Dec "why the fuck are bottles closed")
const smoothBottle = (() => { // the outline with its shoulder rounded (the same points, a few between them)
  const c = new THREE.CatmullRomCurve3(BOTTLE_PROF.slice(3, 10).map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'catmullrom', 0.35), mid = c.getPoints(14).map((p) => [p.x, p.y]); return [...BOTTLE_PROF.slice(0, 3), ...mid, ...BOTTLE_PROF.slice(10)]; })();
function bottleLook(amber) {
  const grp = newLook(amber ? 'bottleA' : 'bottleB'), B = new Parts(), C = new Clear(), top = BOTTLE_PROF[BOTTLE_PROF.length - 1][1], pre = amber ? 'jelen' : 'lav';
  turn(B, inside(BOTTLE_PROF, 0.0022, 0.0085, top - 0.004, 16), { mat: 'liquid', color: amber ? 0xa84a06 : 0x6a7a10, color2: amber ? 0xd8740e : 0x90a81a, grad: 0.3 }, 20);
  wrap(B, pre, 0.0424, 0.082, 3.5, { y: 0.09 }, 20);
  for (const [y, c] of amber ? [[0.0482, 0x7a1410], [0.1318, 0xe0b030]] : [[0.0482, 0xe8c040], [0.1318, 0xe8c040]]) turn(B, [[0.0418, y - 0.0026], [0.0428, y - 0.0016], [0.0428, y + 0.0016], [0.0418, y + 0.0026]], { color: c, grad: 0, mat: 'metal' }, 24);
  wrap(B, amber ? 'neckA' : 'neckB', 0.0213, 0.017, 4.6, { y: 0.2235 }, 14);
  // the foil round the neck, its torn upper edge a few points high and low (the bottle has been opened)
  { const g = turnGeo([[0.0186, 0.234], [0.0194, 0.236], [0.0189, 0.2585], [0.0186, 0.2605]], 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.25) p.setY(i, p.getY(i) - 0.0045 * (0.5 + 0.5 * Math.sin(Math.round(Math.atan2(p.getX(i), p.getZ(i)) * 9 / PI) * 2.4)));
    B.add(g, { mat: 'metal', color: amber ? 0xe6bd28 : 0xc8d0c8, color2: amber ? 0xffe27a : 0xffffff, grad: 0.15 }); }
  const m = put(grp, B, tableMat()); grp.userData.liq = liquidOf(m, { y0: 0.0085, y1: top - 0.004, r: 0.03, surf: 0xfff1cc, foam: 0.0075, edge: 0.5, level: 0.71 }); grp.userData.fixed = true;
  const g1 = amber ? 0x8a3c08 : 0x149038, g2 = amber ? 0x7a3004 : 0x0c7a2a;
  turn(C, [[0.0001, 0.011], [0.024, 0.0062], ...smoothBottle.slice(1)], { color: g2, color2: g1, alpha: amber ? 0.52 : 0.62 }, 24);
  turn(C, [[0.0152, top - 0.0006], [0.0143, top - 0.012], [0.0146, top - 0.05]], { color: g1, alpha: 0.6 }, 18);
  turn(C, [[0.0186, 0.2655], [0.0205, 0.268], [0.0209, 0.273], [0.0198, top + 0.0002], [0.0158, top + 0.0002]], { color: amber ? 0xd88838 : 0x7ad890, alpha: 0.75 }, 18);   // (the lip: thick, so solid)
  turn(C, [[0.0312, 0.0052], [0.0396, 0.0122], [0.0419, 0.022]], { color: g2, alpha: 0.6 }, 24);   // (the heel)
  const G = put(grp, C, glassMat()); G.renderOrder = 2;
  return markers(grp, 'bottle');
}
// ---- a rakija glass (his 17 Dec call; his 21 Dec "the rakija can look mor elike its holding a liquid in it"): a thick solid foot cut in ten faces, a thin flared wall, a gold line
// under the rim, golden rakija inside to a level. The level is glassFill(grp, f), 0 empty .. 1 to the brim's line (kinds.js GLASS_IN)
const RAKIJA_TOP = 0xf8b83c;
function glassLook() {
  const grp = newLook('glass'), B = new Parts(), C = new Clear(), P = GLASS_PROF, w = GLASS_IN.wall, top = P[P.length - 1];
  turn(B, inside(P.slice(3), w + 0.0003, GLASS_IN.y0, top[1] - 0.001, 5), { mat: 'liquid', color: 0xd07400, color2: 0xf09a10, grad: 0.15 }, 20);
  { const y = 0.0635, r = radAt(P, y); turn(C, [[r + 0.0001, y - 0.0009], [r + 0.0005, y], [r + 0.0002, y + 0.0009]], { color: 0xf0c040, alpha: 0.75, crease: 2 }, 24); }   // (the gold line)
  // what is seen of it from a seat, on a red cloth or a checked one, empty or full (he aims a pour at it): a solid pale rim and a thick icy foot, all but solid, with a dark line under it
  turn(B, [[top[0] - w - 0.0001, top[1] - 0.0012], [top[0] - w - 0.0001, top[1] - 0.0004], [top[0] - w / 2, top[1] + 0.0006], [top[0] + 0.0002, top[1] - 0.0004], [top[0] + 0.0001, top[1] - 0.0012]], { mat: 'ceramic', color: 0xf4fbff, grad: 0, crease: 1.4 }, 28);
  turn(B, [[0.0216, 0.0002], [0.0231, 0.0012], [0.0233, 0.0022]], { color: 0x3a5a6a, grad: 0, mat: 'ceramic' }, 20); turn(B, [[0.0233, 0.0022], [0.0233, 0.0085], [0.0222, 0.0098], [0.0001, 0.0098]], { mat: 'ceramic', color: 0x1f6c98, color2: 0x58acd2, grad: 0.1 }, 10);   // (blue, not white: white read as milk left in it; low: a phone lies behind it for one of six)
  turn(C, [[0.0232, 0.0098], [0.0231, 0.0135], [0.0222, 0.0156]], { color: 0xbfe6f4, alpha: 0.5 }, 10);
  const m = put(grp, B, tableMat()); grp.userData.liq = liquidOf(m, { y0: GLASS_IN.y0, y1: GLASS_IN.y1, r: 0.024, surf: RAKIJA_TOP, edge: 1, level: 0.85 }); grp.userData.fill = 0.85;
  // the wall, outside and in
  turn(C, [[0.0229, 0.016], [top[0], top[1] - 0.001]], { color: 0xe8f6fc, alpha: 0.27 }, 24); turn(C, [[top[0] - w, top[1] - 0.001], [radAt(P, 0.016) - w, 0.0165]], { color: 0xe8f6fc, alpha: 0.16 }, 24);
  const G = put(grp, C, glassMat(), false); G.renderOrder = 2;
  return markers(grp, 'glass');
}
// the rakija's level in a glass look (0..1); a .glb look without a liquid keeps its own picture
export function glassFill(grp, f) { const L = grp && grp.userData.liq; if (!L) return; setLevel(L, f); grp.userData.fill = L.f; }
// ---- the rakija bottle (the drinks round, 21 Dec; his 20 Dec 14:30 "maybe we have a bottle we pour the drink from"): clear glass, open, the rakija in it to a
// level (bottleFill: what is left in it, the engine's). It has to be spotted at a glance from every seat (his 21 Dec 18:15 "we need something to pur drink
// from right? a rakija bottle?"): a loud yellow label all the way round, RAKIJA in red at its front and back and Deka's face at its sides, a blue foil, a gold
// lip; and what a homemade one has: a string round its neck with a paper seal (73%), a cork's crumb in the foot. In the old size's unit inside a group scaled RAKIJA_S
const RAKIJA_IN0 = { y0: 0.0095, y1: 0.19, wall: 0.0024 };
function rakijaLook() {
  const grp = newLook('rakija'), S = new THREE.Group(); S.name = 'rakija-scale'; S.scale.setScalar(RAKIJA_S); grp.add(S);
  const B = new Parts(), Lq = new Parts(), C = new Clear(), P = RAKIJA_BASE, top = P[P.length - 1][1];
  turn(Lq, inside(P, RAKIJA_IN0.wall, RAKIJA_IN0.y0, top - 0.004, 16), { mat: 'liquid', color: 0xc86c00, color2: 0xf09a10, grad: 0.2 }, 20);
  wrap(B, 'rakija', 0.0379, 0.085, TAU, { y: 0.1 }, 32);
  for (const y of [0.0572, 0.1428]) turn(B, [[0.0372, y - 0.0014], [0.0382, y - 0.0006], [0.0382, y + 0.0006], [0.0372, y + 0.0014]], { color: 0xfff3c4, grad: 0, mat: 'paper' }, 28);
  const fp = []; for (let i = 0; i <= 7; i++) { const y = 0.228 + (0.291 - 0.228) * i / 7; fp.push([radAt(P, y) + 0.0009 + (i === 0 ? -0.0006 : 0), y]); }
  turn(B, fp, { mat: 'metal', color: 0x2038c0, color2: 0x4a68f0, grad: 0.1 }, 20);
  turn(B, [[0.0152, top - 0.0095], [0.0172, top - 0.008], [0.0176, top - 0.004], [0.0166, top + 0.0003], [0.0132, top + 0.0003], [0.0126, top - 0.012]], { mat: 'chrome', color: 0xf6d23a, grad: 0 }, 20);
  // the string: three turns round the neck, a knot, the seal hanging on the shoulder
  for (const y of [0.2445, 0.2472, 0.2499]) turn(B, [[0.0156, y - 0.0014], [0.0172, y], [0.0156, y + 0.0014]], { mat: 'wool', color: 0xe8d8b0, grad: 0, crease: 2 }, 14);
  tube(B, [[0.004, 0.247, 0.0168], [0.008, 0.24, 0.0205], [0.0095, 0.23, 0.0225]], 0.0008, { mat: 'wool', color: 0xe8d8b0, grad: 0 }, 4);
  disc(B, 'seal', 0.0112, 16, { x: 0.0045, y: 0.2205, z: 0.0262, rx: PI / 2 - 0.52, ry: 0.12 });
  const m = new THREE.Mesh(B.build(), tableMat({ side: THREE.FrontSide })); grp.userData.mats.push(m.material); S.add(m);
  const lq = new THREE.Mesh(Lq.build(), tableMat({ transparent: true, opacity: 0.85 })); lq.renderOrder = 1; lq.userData.cast = true; grp.userData.mats.push(lq.material); S.add(lq);   // (a mesh of its own, a touch see-through, as it always was: a phone lies behind this bottle for one of five players)
  grp.userData.liq = liquidOf(lq, { y0: RAKIJA_IN0.y0, y1: RAKIJA_IN0.y1, r: 0.026, surf: RAKIJA_TOP, edge: 1, level: 1 });
  turn(C, [[0.0001, 0.0125], [0.02, 0.0085], [0.0295, 0.0042], ...P.slice(1, 10)], { color: 0xd8f4e8, alpha: 0.24 }, 26);
  turn(C, [[0.0306, 0.0037], [0.0363, 0.0098], [0.0373, 0.02]], { color: 0xc8ecdc, alpha: 0.45 }, 26); turn(C, [[0.0336, 0.0095], [0.0001, 0.0092]], { color: 0xffffff, alpha: 0.3 }, 18);
  const G = new THREE.Mesh(C.build(), glassMat()); grp.userData.mats.push(G.material); G.renderOrder = 2; S.add(G);
  return markers(grp, 'rakija');
}
// the rakija left in the bottle (0..1 of its body: lv / DRINK.BOTTLE)
export function bottleFill(grp, f) { const L = grp && grp.userData.liq; if (L) setLevel(L, f); }
// once a frame for every glass and bottle: its liquid leans and swings as it is moved (drinks.js)
export function liquidStep(grp, dt) { const L = grp && grp.userData.liq; if (L && L.f > 0.015) liquidTick(L, grp, dt); }
// ---- the radio (his 18 Dec 00:04 / 00:28): an upright portable of 1978: a cream shell with rounded corners between walnut sides, chrome lines, the amber
// display, five chunky push buttons, a cloth grille behind chrome slats with its maker's plate (LERDI 78), a leather strap handle, an antenna in three lengths
function radioLook() {
  const grp = newLook('radio'), B = new Parts(), R = RADIO_BODY, W = R.w, H = R.h, D = R.d, FZ = D / 2, k = RADIO_K, y0 = R.y0, y1 = R.y0 + H;
  const cream = 0xe4d5a8, cream2 = 0xf7edcb, line = rrect(W, D, 0.0075, 3);
  slab(B, line, [[y0, 0.003], [y0 + 0.0025, 0.0004], [y0 + 0.004, 0], [y1 - 0.009, 0], [y1 - 0.0035, 0.0014], [y1 - 0.0008, 0.0042], [y1, 0.0071]], { color: cream, color2: cream2, grad: 0.16 });
  for (const s of [-1, 1]) rbox(B, 0.0022, H - 0.026, D - 0.018, 0.001, { x: s * (W / 2 + 0.0002), y: y0 + H / 2 - 0.002, mat: 'wood', color: 0x6a3a18, color2: 0x8a5226, grad: 0.1 });
  sticker(B, 'seven', 0.03, 0.03, { up: true, x: -W / 2 - 0.0019, y: y1 - 0.05, z: -0.004, ry: -PI / 2, rz: 0.2 }); sticker(B, 'clover', 0.034, 0.034, { up: true, x: W / 2 + 0.0019, y: y0 + 0.055, z: 0.002, ry: PI / 2, rz: -0.25 });
  for (const s of [-1, 1]) rbox(B, 0.02, y0 + 0.002, D * 0.7, 0.001, { x: s * W * 0.34, y: (y0 + 0.002) / 2, mat: 'rubber', color: 0x24201c, grad: 0 });
  // the front: a chrome frame round the display, the buttons' dark plate, the grille
  rbox(B, R.disp.w + 0.0125, R.disp.h + 0.0125, 0.003, 0.0012, { y: R.disp.y, z: FZ - 0.0004, mat: 'chrome', color: 0xd8dce2, grad: 0 }); rbox(B, R.disp.w + 0.006, R.disp.h + 0.006, 0.002, 0.0006, { y: R.disp.y, z: FZ + 0.0005, color: 0x14110e, grad: 0 });
  rbox(B, R.panel.w, R.panel.h - 0.003, 0.003, 0.0012, { y: R.panel.y, z: FZ, color: 0x2e2822, color2: 0x443a32, grad: 0.1 });
  rbox(B, R.grille.w + 0.004, R.grille.h + 0.004, 0.0024, 0.0012, { y: R.grille.y, z: FZ, mat: 'chrome', color: 0xd8dce2, grad: 0 }); rbox(B, R.grille.w, R.grille.h, 0.002, 0.0004, { y: R.grille.y, z: FZ + 0.0008, mat: 'cloth', color: 0x5a2a1c, grad: 0 });
  sticker(B, 'grille', R.grille.w - 0.001, R.grille.h - 0.001, { up: true, y: R.grille.y, z: FZ + 0.0026 });
  rbox(B, 0.052, 0.0125, 0.002, 0.0009, { y: R.grille.y - 0.0122, x: 0.028, z: FZ + 0.0044, mat: 'metal', color: 0xc8ced6, grad: 0 }); sticker(B, 'brand', 0.049, 0.0105, { up: true, y: R.grille.y - 0.0122, x: 0.028, z: FZ + 0.0060, mat: 'metal' });
  // the back: a battery door, four screws
  rbox(B, W * 0.62, 0.05, 0.002, 0.0008, { y: y0 + 0.045, z: -FZ, color: 0xd8c898, grad: 0 }); for (const [sx, sy] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) turn(B, [[0.0001, 0.0014], [0.0026, 0.001], [0.0032, 0]], { x: sx * (W / 2 - 0.014), y: sy ? y1 - 0.02 : y0 + 0.02, z: -FZ, rx: -PI / 2, mat: 'metal', color: 0x9aa0a8, grad: 0 }, 6);
  // the strap: leather with a stitched pale edge, over two chrome posts
  const hx = 0.034 * k, hy = 0.02 * k, hp = []; for (let i = 0; i <= 14; i++) { const u = i / 14, q = Math.min(1, Math.min(u, 1 - u) / 0.2); hp.push([-hx + 2 * hx * u, y1 - 0.001 + hy * Math.sin(q * PI / 2), 0]); }
  tube(B, hp, hp.map((_, i) => (i === 0 || i === 14 ? 0.003 : i > 3 && i < 11 ? 0.0048 : 0.0038)), { mat: 'leather', color: 0x4a2814, grad: 0 }, 7);
  for (const s of [-1, 1]) turn(B, [[0.0072, 0], [0.0072, 0.003], [0.005, 0.0055], [0.0001, 0.006]], { x: s * hx, y: y1 - 0.0012, mat: 'chrome', color: 0xe0e4ea, grad: 0 }, 12);
  // the antenna, a little bent (he has carried it by it), and a strip of tape at its joint
  const a0 = [0.046 * k, y1 - 0.004, -0.012 * k], a1 = [0.02 * k, y1 + 0.13, -0.03 * k], al = (t, b = 0) => a0.map((c, i) => c + (a1[i] - c) * t + (i === 0 ? b : 0));
  for (const [t0, t1, r, b] of [[0, 0.42, 0.0025, 0], [0.4, 0.74, 0.0019, 0.0015], [0.72, 1, 0.0013, -0.001]]) tube(B, [al(t0, b * 0.4), al(t1, b)], r, { mat: 'chrome', color: 0xe6eaf0, grad: 0 }, 6);
  tube(B, [al(0.37), al(0.45, 0.0006)], 0.0033, { mat: 'paper', color: 0xf0e8c8, grad: 0 }, 7); turn(B, [[0.0001, -0.0045], [0.0038, -0.002], [0.0045, 0.001], [0.0025, 0.0042], [0.0001, 0.0048]], { x: a1[0], y: a1[1] + 0.003, z: a1[2], mat: 'chrome', color: 0xe6eaf0, grad: 0, crease: 2 }, 10);
  put(grp, B, tableMat());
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
// a button's mesh: a rounded key with the icon in its own picture (one draw; its own material, so a hover can warm it); its back sits at z = 0.
// The key's front is a touch lighter at its top and has a pale lip, so it reads as something to press
function radioButtonMesh(b, keep = (o) => o) {
  const grp = new THREE.Group(); grp.name = 'radio-' + b.act;
  const geo = keep(rboxGeo(b.w, b.h, BUTTON_DEPTH, 0.0022)); geo.translate(0, 0, BUTTON_DEPTH / 2);
  const H = 64, W = Math.round(H * b.w / b.h), css = '#' + b.color.toString(16).padStart(6, '0'); let tex = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); drawIcon(x, b.act, W, H);
    x.globalCompositeOperation = 'destination-over'; const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,0.26)'); g.addColorStop(0.45, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.22)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = css; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
    x.strokeStyle = 'rgba(255,255,255,0.28)'; x.lineWidth = 2; x.beginPath(); x.roundRect(5, 5, W - 10, H - 10, 9); x.stroke();
    tex = keep(new THREE.CanvasTexture(c)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  }
  // the icon on the front only: the sides take the key's plain colour (a corner of the picture)
  { const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { if (n.getZ(i) > 0.1) uv.setXY(i, 0.5 + p.getX(i) / b.w, 0.5 + p.getY(i) / b.h); else uv.setXY(i, 0.01, 0.6); } }
  const mat = keep(M_.plastic(tex ? { map: tex } : { color: b.color })); grp.add(new THREE.Mesh(geo, mat)); b.mat = mat;
  return grp;
}
export function radioButtons(grp, keep = (o) => o) {
  const FZ = RADIO_BODY.d / 2 + 0.002;
  return RADIO_BUTTONS.map((b0) => { const b = { ...b0, z: FZ }; const m = radioButtonMesh(b, keep); m.position.set(b.x, b.y, b.z); grp.add(m); b.mesh = m; b.z0 = b.z; return b; });
}
// ---- (the table-life round, 21 Dec; his 01:00 "you pickup fidget spinner and you can spin it. lighter same. coin make it so you can toss on table
// heads or tails") the three small things. Each look keeps its moving part as a named child the game drives (things.js, the look's state only):
// the spinner's 'rotor' (its lobes turn about its own y), the lighter's 'flame' (shown while it burns, things.js lighterFlame), the coin nothing.
// the coin (the coin round, 21 Dec): a two-metal coin, told apart by colour alone. GLAVA (heads, +y) a warm saturated gold with a big dark head in profile,
// PISMO (tails, -y) a cool pale silver with a big dark-blue letter (his 18:11). Flat and unlit (the room's lights, its dark corners and its tone mapping never
// shift its colour). test/coin-read.mjs renders both sides from every seat and measures the colour gap (COIN_TONES are the numbers it reads against).
export const COIN_TONES = { gold: [0xffd23c, 0xe49a10], silver: [0xf2f7ff, 0x9fb0c8], rim: 0x8a6414 };   // [centre, edge] of each face's gradient, the rim's brass
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
let COIN_TEX = null;
// both faces side by side (256 each) and a white strip under them for the rim's own colours; null without a canvas
export function coinTex() {
  if (COIN_TEX !== null) return COIN_TEX; COIN_TEX = false; if (typeof document === 'undefined') return false;
  let x, c; try { c = document.createElement('canvas'); c.width = 512; c.height = 272; x = c.getContext('2d'); if (!x || !x.arc) return false; } catch { return false; }
  x.fillStyle = '#ffffff'; x.fillRect(0, 256, 512, 16); x.lineJoin = x.lineCap = 'round';
  for (const [i, T, ink] of [[0, COIN_TONES.gold, '#5a3406'], [1, COIN_TONES.silver, '#22304a']]) {
    x.save(); x.translate(i * 256, 0); x.beginPath(); x.rect(0, 0, 256, 256); x.clip(); x.fillStyle = hex(T[1]); x.fillRect(0, 0, 256, 256);
    const g = x.createRadialGradient(108, 96, 12, 128, 128, 132); g.addColorStop(0, hex(T[0])); g.addColorStop(1, hex(T[1])); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 128, 0, TAU); x.fill();
    x.strokeStyle = ink; x.lineWidth = 11; x.beginPath(); x.arc(128, 128, 113, 0, TAU); x.stroke(); x.fillStyle = ink; for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; x.beginPath(); x.arc(128 + Math.cos(a) * 99, 128 + Math.sin(a) * 99, 3.2, 0, TAU); x.fill(); }
    if (i === 0) { // a big daft head in profile, facing right: a quiff, a heavy brow, a nose to be proud of, a moustache, a chin
      x.beginPath(); x.moveTo(74, 206); x.quadraticCurveTo(84, 178, 72, 158); x.quadraticCurveTo(44, 132, 52, 92); x.quadraticCurveTo(60, 54, 104, 46); x.quadraticCurveTo(116, 26, 150, 34); x.quadraticCurveTo(146, 44, 158, 50); x.quadraticCurveTo(178, 62, 174, 88);
      x.lineTo(180, 98); x.quadraticCurveTo(216, 116, 206, 130); x.quadraticCurveTo(198, 138, 178, 132); x.lineTo(186, 146); x.lineTo(172, 152); x.lineTo(180, 164); x.quadraticCurveTo(178, 186, 146, 182); x.lineTo(150, 206); x.closePath(); x.fill();
      x.fillStyle = hex(T[0]); x.beginPath(); x.ellipse(154, 92, 9, 10, 0, 0, TAU); x.fill(); x.fillStyle = ink; x.beginPath(); x.arc(157, 94, 5, 0, TAU); x.fill(); x.strokeStyle = hex(T[0]); x.lineWidth = 7; x.beginPath(); x.moveTo(140, 138); x.quadraticCurveTo(160, 126, 184, 142); x.stroke(); x.beginPath(); x.arc(96, 108, 13, 0.6, 5.2); x.stroke();
    } else { // a big letter (PISMO is "letter"; his 21 Dec 18:11 "put a letter symbol instead of 20 for the coin"), sealed with a kiss of wax
      x.beginPath(); x.roundRect ? x.roundRect(46, 74, 164, 112, 9) : x.rect(46, 74, 164, 112); x.fill(); x.strokeStyle = hex(T[0]); x.lineWidth = 12; x.beginPath(); x.moveTo(54, 82); x.lineTo(128, 142); x.lineTo(202, 82); x.stroke();
      x.lineWidth = 7; x.beginPath(); x.moveTo(56, 178); x.lineTo(104, 128); x.moveTo(200, 178); x.lineTo(152, 128); x.stroke(); x.fillStyle = hex(T[0]); x.beginPath(); x.arc(128, 146, 17, 0, TAU); x.fill(); x.fillStyle = ink; x.beginPath(); x.moveTo(128, 157); x.bezierCurveTo(112, 146, 118, 134, 128, 142); x.bezierCurveTo(138, 134, 144, 146, 128, 157); x.fill();
    }
    x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (COIN_TEX = t);
}
const uvAll = (g, fn) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ...fn(uv.getX(i), uv.getY(i))); return g; };
let COIN_GEO = null;
function coinGeo() {
  if (COIN_GEO) return COIN_GEO; const K = KINDS.coin, r = K.r, h = K.h, B = new Parts(), W = (g) => uvAll(g, () => [0.5, 0.03]), tex = !!coinTex(), P = Object.getPrototypeOf(Parts.prototype), raw = (g, o) => P.add.call(B, g, o);
  // the rim: rounded over, milled (light and dark facets baked in: the coin is unlit)
  { const g = turnGeo([[r - 0.0006, 0], [r, 0.0006], [r, h - 0.0006], [r - 0.0006, h]], 40, 0.2), p = g.attributes.position, n = p.count; raw(W(g), { color: 0xffffff, grad: 0 });
    for (let i = 0; i < n; i++) { const k = Math.round((Math.atan2(p.getX(i), p.getZ(i)) + PI) / TAU * 40), c = new THREE.Color(k % 2 ? 0xc8962a : 0x6a4a0c); if (p.getY(i) > h - 0.0003 || p.getY(i) < 0.0003) c.set(0xe8b840); B.col[i * 3] = c.r; B.col[i * 3 + 1] = c.g; B.col[i * 3 + 2] = c.b; } }
  for (const [i, y, rx] of [[0, h, -PI / 2], [1, 0, PI / 2]]) { const g = new THREE.CircleGeometry(r - 0.0006, 32); raw(tex ? uvAll(g, (u, v) => [(i + 0.5 + (u - 0.5) * 0.98) / 2, (16 + 256 * (0.5 + (v - 0.5) * 0.98)) / 272]) : W(g), { y, rx, color: tex ? 0xffffff : i ? COIN_TONES.silver[0] : COIN_TONES.gold[0], grad: 0 }); }
  return (COIN_GEO = B.build());
}
function coinLook() {
  const grp = newLook('coin'), m = new THREE.Mesh(coinGeo(), new THREE.MeshBasicMaterial({ map: coinTex() || null, vertexColors: true, side: THREE.DoubleSide })); m.name = 'faces'; grp.add(m); grp.userData.faces = [m];
  return markers(grp, 'coin');
}
// the fidget spinner: one smooth three-lobed body of bright blue plastic with a steel bearing in each lobe (the 'rotor'), the hub's caps on both faces (they
// stay still in his fingers while the lobes turn), a 7 on the cap
function spinnerLook() {
  const K = KINDS.spinner, R = new Parts(), H = new Parts(), y0 = 0.0012, y1 = 0.0087, L = K.parts.slice(2), grp = newLook('spinner');
  const sd = (x, z) => { let e = 0; for (const [cx, cz, r] of [[0, 0, 0.0125], ...L]) e += Math.exp(-(Math.hypot(x - cx, z - cz) - r) / 0.0034); return -0.0034 * Math.log(e); }, line = [];
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, c = Math.cos(a), s = Math.sin(a); let lo = 0, hi = 0.0505; if (sd(c * hi, s * hi) > 0) for (let k = 0; k < 40; k++) { const q = 0.0505 * (1 - k / 40); if (sd(c * q, s * q) < 0) { lo = q; hi = q + 0.0505 / 40; break; } } for (let k = 0; k < 10; k++) { const q = (lo + hi) / 2; if (sd(c * q, s * q) < 0) lo = q; else hi = q; } line.push([c * lo, s * lo]); }
  slab(R, line, [[y0, 0.0014], [y0 + 0.0012, 0.0002], [y0 + 0.0022, 0], [y1 - 0.0022, 0], [y1 - 0.0012, 0.0002], [y1, 0.0014]], { color: 0x1488e0, color2: 0x4ab8ff, grad: 0.2 });
  for (const [x, z] of L) { for (const s of [0, 1]) { const y = s ? y1 - 0.0006 : y0 + 0.0006, o = { x, z, y, rx: s ? 0 : PI, grad: 0 }; turn(R, [[0.0112, 0], [0.0112, 0.0013], [0.0098, 0.0018], [0.0078, 0.0013], [0.0078, 0.0009]], { ...o, mat: 'chrome', color: 0xe0e6ee }, 18); turn(R, [[0.0078, 0.0009], [0.0062, 0.0016], [0.0046, 0.0009]], { ...o, mat: 'metal', color: 0x5a626c, crease: 2 }, 14); turn(R, [[0.0046, 0.0009], [0.0046, 0.0018], [0.0034, 0.0021], [0.0001, 0.0021]], { ...o, mat: 'chrome', color: 0xf0c840 }, 12); } }
  turn(H, [[0.0001, 0], [0.0092, 0], [0.0105, 0.0009], [0.0105, 0.0024], [0.0062, 0.0026], [0.0062, K.h - 0.0026], [0.0105, K.h - 0.0024], [0.0105, K.h - 0.0009], [0.0092, K.h], [0.0001, K.h]], { mat: 'metal', color: 0xd0d6de, grad: 0 }, 20);
  disc(H, 'seven', 0.008, 20, { y: K.h + 0.00045 }); disc(H, 'clover', 0.008, 20, { y: -0.00045, rx: PI });
  const rot = new THREE.Group(); rot.name = 'rotor'; grp.add(rot); const rm = new THREE.Mesh(R.build(), tableMat()); rot.add(rm); grp.userData.mats.push(rm.material); put(grp, H, tableMat());
  // the blur of fast lobes (thing-uses.js shows it as it speeds up: past ~25 rad/s a three-lobed spinner strobes at 30 frames a second, standing still). Not a flat disc of
  // blue (round 3: "a blue blur of a disc"): each lobe drags a tail, blue with the bright band its bearing draws, and three white strokes run round outside it
  { const SEG = 60, RR = [0.0115, 0.0195, 0.0225, 0.0315, 0.0405, 0.0435, 0.05], CC = [[0.08, 0.42, 0.85, 0.55], [0.1, 0.5, 0.95, 0.75], [0.82, 0.9, 1, 1], [1, 0.8, 0.28, 0.95], [0.82, 0.9, 1, 1], [0.1, 0.5, 0.95, 0.9], [0.3, 0.75, 1, 0.7]];
    for (const [y, nm, up] of [[0.0112, 'blur', 1], [-0.0011, 'blurB', -1]]) {
      const pos = [], col = [], ix = [], nr = RR.length; for (let i = 0; i <= SEG; i++) { const a = i / SEG * TAU, q = ((a / TAU * 3) % 1 + 1) % 1, tail = 0.16 + 0.84 * q * q; for (let j = 0; j < nr; j++) { pos.push(Math.sin(a) * RR[j], 0, Math.cos(a) * RR[j]); col.push(CC[j][0], CC[j][1], CC[j][2], CC[j][3] * tail); } }
      for (let i = 0; i < SEG; i++) for (let j = 0; j < nr - 1; j++) { const p = i * nr + j; ix.push(p, p + nr, p + 1, p + 1, p + nr, p + nr + 1); }
      for (let k = 0; k < 3; k++) { const b = pos.length / 3, n = 10; for (let i = 0; i <= n; i++) { const u = i / n, a = (k + 0.12 + 0.62 * u) / 3 * TAU, w = 0.0011 * u; for (const r of [0.0535 - w, 0.0535 + w]) { pos.push(Math.sin(a) * r, 0, Math.cos(a) * r); col.push(1, 1, 1, 1.4 * u); } } for (let i = 0; i < n; i++) { const p = b + i * 2; ix.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(ix);
      const bl = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: up > 0 ? THREE.FrontSide : THREE.BackSide })); bl.position.y = y; bl.name = nm; bl.visible = false; bl.renderOrder = 3; grp.add(bl); } }
  return markers(grp, 'spinner');
}
// the lighter: a translucent-looking plastic body in the seat's colour with its gas showing through a paler stripe, a steel hood with an air slot, the knurled
// striking wheel, the red gas button and the nozzle; its 'flame' child (hidden) burns out of the nozzle along +z
export const LIGHTER_COLS = [0x2f6fd0, 0xd33a2c, 0x2aa04a, 0xf0b020, 0x8a4ad0, 0x20b8c0];
function lighterLook(col) {
  const B = new Parts(), grp = newLook('lighter'), pale = new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.45);
  rbox(B, 0.025, 0.014, 0.057, 0.0036, { y: 0.007, z: -0.0015, color: col, color2: pale.clone().lerp(new THREE.Color(col), 0.55), grad: 0.25 });
  rbox(B, 0.0072, 0.0012, 0.043, 0.0005, { y: 0.0142, x: 0.0045, z: -0.0045, mat: 'ceramic', color: pale, grad: 0 });   // (the gas window)
  rbox(B, 0.0236, 0.0128, 0.0125, 0.0014, { y: 0.0069, z: 0.0326, mat: 'chrome', color: 0xd4d9df, grad: 0 }); for (const s of [-1, 1]) rbox(B, 0.0012, 0.0052, 0.0062, 0.0004, { x: s * 0.0119, y: 0.0072, z: 0.0325, color: 0x20242a, grad: 0 });
  { const o = { y: 0.0048, z: 0.0386, rz: PI / 2, grad: 0 }; turn(B, [[0.0001, -0.0062], [0.0036, -0.0062], [0.0044, -0.0054], [0.0044, 0.0054], [0.0036, 0.0062], [0.0001, 0.0062]], { ...o, mat: 'metal', color: 0x59616b }, 14);
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; B.box(0.0098, 0.0011, 0.0011, { x: 0, y: 0.0048 + Math.sin(a) * 0.0044, z: 0.0386 + Math.cos(a) * 0.0044, rx: a, mat: 'metal', color: 0xb8c0ca, grad: 0 }); } }
  rbox(B, 0.011, 0.0032, 0.0086, 0.0012, { y: 0.0128, z: 0.0338, color: 0xc8281e, grad: 0 }); turn(B, [[0.0012, 0.003], [0.0024, 0.0028], [0.0026, 0], [0.0026, -0.002]], { y: 0.0105, z: 0.0396, rx: PI / 2, mat: 'metal', color: 0xc89a40, grad: 0 }, 8);
  put(grp, B, tableMat());
  // the flame: a drop of orange round a drop of near white, both drawn over what is behind (added onto a bright background it washed out, onto the brown
  // bottle it went brown), a blue foot, and a glow round it
  const fl = new THREE.Group(); fl.name = 'flame'; fl.visible = false; fl.position.set(0, 0.0105, 0.0425); fl.rotation.x = PI / 2;
  const drop = (r, h, c, op, add = false, y = 0) => { const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([Math.max(0.0001, r * Math.pow(Math.sin(PI * Math.pow(u, 0.62)), 0.9)), y + h * u]); } const m = new THREE.Mesh(turnGeo(pts, 12, 3), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, toneMapped: false })); m.renderOrder = 6 + fl.children.length; fl.add(m); };
  drop(0.0084, 0.037, 0xff6a08, 0.92); drop(0.0062, 0.029, 0xffb21c, 0.95); drop(0.004, 0.0195, 0xfffbe0, 1); drop(0.0042, 0.008, 0x3a7aff, 0.75); drop(0.0165, 0.052, 0xff8a28, 0.16, true, -0.006);
  grp.add(fl);
  return markers(grp, 'lighter');
}
// ---- (the phone round, 21 Dec) a phone face up in its case (yellow, white or grey): a soft case with a raised lip and its buttons, the black glass 1 mm proud
// of the case, the lit screen its own plane 1.2 mm over the black (no two faces at one depth: the grips round's flicker fix) with a canvas the phone's
// apps paint; on its back the cameras and a sticker (what the others see when somebody holds it up). Its frame: the back at the origin, the screen up +y,
// its long side along z, its top toward -z (src/things/kinds.js phone)
export const PHONE_KIND = { phone: 'lit', phoneB: 'alert', phoneC: 'off' };
export const PHONE_SCREEN = { w: 0.066, d: 0.138, y: 0.0116, cw: 256, ch: 528 };
function phoneLook(id) {
  const kind = PHONE_KIND[id] || 'lit', B = new Parts(), grp = newLook(id), col = kind === 'off' ? 0x4a4f5c : kind === 'alert' ? 0xe6e9f0 : 0xf2b820, col2 = kind === 'off' ? 0x6a707e : kind === 'alert' ? 0xffffff : 0xffd850;
  slab(B, rrect(0.078, 0.154, 0.0095, 4), [[0, 0.0022], [0.0008, 0.0006], [0.0022, 0], [0.0078, 0], [0.0092, 0.0005], [0.0096, 0.0014], [0.0094, 0.003]], { mat: 'rubber', color: col, color2: col2, grad: 0.12 });
  slab(B, rrect(0.0712, 0.1452, 0.0068, 4), [[0.006, 0], [0.0097, 0], [0.0104, 0.0007]], { mat: 'ceramic', color: 0x101116, grad: 0 });
  for (const [z, l] of [[-0.036, 0.016], [-0.015, 0.024]]) rbox(B, 0.0016, 0.003, l, 0.0006, { x: 0.0391, y: 0.005, z, mat: 'metal', color: col2, grad: 0 });
  // the back
  rbox(B, 0.028, 0.0014, 0.032, 0.0006, { x: -0.019, y: -0.0002, z: -0.053, mat: 'ceramic', color: 0x1a1c24, grad: 0 }); for (const [x, z] of [[-0.025, -0.06], [-0.025, -0.046], [-0.013, -0.053]]) turn(B, [[0.0052, 0], [0.0052, 0.0006], [0.0036, 0.0008], [0.0034, 0.0002], [0.0001, 0.0002]], { x, y: -0.0008, z, rx: PI, mat: 'chrome', color: 0xaab2c0, grad: 0 }, 12);
  disc(B, kind === 'alert' ? 'clover' : 'seven', 0.021, 24, { y: -0.0006, z: 0.026, rx: PI, ry: 0.3 });
  put(grp, B, tableMat()); grp.userData.phoneKind = kind;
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
export const CHIP_COLS = { mid: 0xffe486, rim: 0xd8861c, spot: 0xa8601c };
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
    pos.push(x, y, z); cc.copy(c0).lerp(c1, Math.pow(u, 4) * 0.95);   // (golden in the middle, fried brown at the very rim: the rim is what tells one chip from the next in a heap)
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
    const f = i / (BOWL_HEAP - 1), y = 0.034 + f * 0.056, dome = Math.sqrt(Math.max(0, 1 - ((y - 0.03) / 0.068) ** 2)), rr = Math.max(0.01, Math.min(wallAt(Math.min(y, 0.075)) - 0.021, 0.08 * dome));
    const ang = i * 2.39996 + rnd() * 0.5, r = (i === BOWL_HEAP - 1 ? 0 : Math.sqrt(0.25 + 0.75 * rnd())) * rr, lean = 0.25 + 0.75 * (r / 0.08);   // (leaning out like shingles, a few standing up)
    const up = i % 7 === 3 ? 0.9 : 0; out.push({ p: [Math.cos(ang) * r, y, Math.sin(ang) * r], e: [(rnd() - 0.5) * 0.7 + Math.sin(ang) * lean + up, rnd() * TAU, (rnd() - 0.5) * 0.7 - Math.cos(ang) * lean], k: i % 3, s: 1.32 + 0.16 * rnd(), c: 0.62 + 0.38 * Math.pow(f, 0.7) - (i % 3) * 0.035 });
  }
  return out;
}
// the bowl of chips: a white enamel bowl from every Yugoslav kitchen: the blue rim, two blue lines, chipped black where it was dropped, heaped with
// chips; crumbs and salt on its bottom when it is empty. The heap is one mesh, the lowest chip first: bowlFill draws as many as are left
const BED = 24;   // (the golden layer under the heap, so no white shows through it: the heap's first triangles)
function bowlLook() {
  const grp = newLook('bowl'), B = new Parts(), blue = 0x1f4ea8;
  turn(B, [[0.0001, 0.0035], [0.036, 0.0035], [0.038, 0.0002], [0.044, 0.0002], [0.0465, 0.004], ...BOWL_PROF.slice(2, 5)], { mat: 'ceramic', color: 0xe9e6da, color2: 0xffffff, grad: 0.18 }, 36);
  turn(B, [[0.097, 0.0745], [0.086, 0.063], [0.058, 0.026], [0.03, 0.0205], [0.0001, 0.02]], { mat: 'ceramic', color: 0xf0ede2, color2: 0xffffff, grad: 0.2 }, 36);
  const rim0 = B.n; turn(B, [[0.0985, 0.0725], [0.1018, 0.0738], [0.1022, 0.0768], [0.0992, 0.0792], [0.0958, 0.0778], [0.0955, 0.0745]], { mat: 'ceramic', color: blue, grad: 0, crease: 2 }, 72);
  for (let i = rim0; i < B.n; i++) { const a = Math.atan2(B.pos[i * 3], B.pos[i * 3 + 2]), y = B.pos[i * 3 + 1]; for (const [c, w, lo] of [[0.5, 0.1, 0.073], [0.78, 0.05, 0.0755], [2.7, 0.08, 0.0735], [-1.6, 0.12, 0.0725]]) if (Math.abs(a - c) < w && y > lo) { const k = Math.abs(a - c) < w - 0.045 ? [0.035, 0.035, 0.05] : [0.2, 0.09, 0.05]; for (let j = 0; j < 3; j++) B.col[i * 3 + j] = k[j]; } }   // (where the enamel went: black iron, a rusty edge)
  for (const [y, w] of [[0.052, 0.0052]]) { const r = (q) => radAt(BOWL_PROF, q) + 0.0005; turn(B, [[r(y - w), y - w], [r(y + w), y + w]], { mat: 'ceramic', color: blue, grad: 0 }, 36); }
  for (let i = 0; i < 30; i++) { const a = i * 2.4, r = 0.004 + (i % 7) * 0.0066; B.add(new THREE.IcosahedronGeometry(0.0018 + (i % 3) * 0.0009, 0), { x: Math.cos(a) * r, y: 0.0212 + (r / 0.05) ** 2 * 0.006, z: Math.sin(a) * r, sy: 0.7, ry: a, mat: 'paper', color: i % 5 === 0 ? 0xffffff : i % 4 ? CHIP_COLS.mid : CHIP_COLS.rim, grad: 0 }); }
  put(grp, B, tableMat({ base: 'ceramic' }));
  const poses = heapPoses(), pos = [], col = [], idx = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), c = new THREE.Color(0xb8781c); let per = 0;
  { const r = wallAt(0.032) - 0.003; pos.push(0, 0.036, 0); col.push(c.r, c.g, c.b); for (let i = 0; i < BED; i++) { const a = i / BED * TAU; pos.push(Math.sin(a) * r, 0.03, Math.cos(a) * r); col.push(c.r * 0.6, c.g * 0.6, c.b * 0.6); idx.push(0, 1 + i, 1 + (i + 1) % BED); } }
  for (const P of poses) { const g = chipGeo(P.k), a = g.attributes.position, k = g.attributes.color, b = pos.length / 3; m.compose(v.set(...P.p), q.setFromEuler(e.set(...P.e)), new THREE.Vector3().setScalar(P.s)); per = g.index.count;
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); { const R = Math.hypot(v.x, v.z), mx = v.y < 0.077 ? wallAt(Math.max(0.021, v.y)) - 0.0045 : 1; if (R > mx) { v.x *= mx / R; v.z *= mx / R; } }   // (never through the bowl's wall)
      pos.push(v.x, v.y, v.z); const s = P.c * (0.9 + 0.1 * Math.min(1, Math.max(0, (v.y - 0.04) / 0.05))); col.push(k.getX(i) * s, k.getY(i) * s * (0.94 + 0.06 * s), k.getZ(i) * s * (0.8 + 0.2 * s)); } for (let i = 0; i < per; i++) idx.push(g.index.getX(i) + b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const heap = new THREE.Mesh(g, chipMat()); heap.name = 'heap'; heap.userData.per = per; grp.add(heap); grp.userData.mats.push(heap.material); grp.userData.heap = heap; grp.userData.heapY = poses.map((p) => p.p[1]);
  bowlFill(grp, BOWL_HEAP);
  return markers(grp, 'bowl');
}
// how many chips the bowl shows (0..BOWL_HEAP): the lowest ones stay; the golden bed under them goes when it is all but empty
export function bowlFill(grp, left) {
  const H = grp && grp.userData.heap; if (!H) return;
  const n = Math.max(0, Math.min(BOWL_HEAP, Math.round(left)));
  if (grp.userData.left === n) return; grp.userData.left = n; const bed = n > 3 ? 0 : BED * 3; H.visible = n > 0; H.geometry.setDrawRange(bed, BED * 3 + n * H.userData.per - bed);
}
// ---- (the joint round, 22 Dec) a joint, as it was made and as far as it is smoked: a rolled card filter at the mouth end, the paper cone (its shape is how
// even he laid the weed and how crooked it came out: roll.js madeOf), green showing through, the twist while it is new; burning, a red edge, the ash past
// it, a glow. jointSet(grp, j) draws a state { left, max, lit, ash, made }; only a change builds anything (ten times in its life)
export const JOINT_L = { FIL: 0.03, FULL: 0.152, END: 0.036, TWIST: 0.034, ASH: 0.0065 };
export const jointLen = (j) => JOINT_L.END + (JOINT_L.FULL - JOINT_L.END) * Math.max(0, j.left) / j.max;
export function jointSet(grp, j) {
  const U = grp.userData, M = (j && j.made) || {}; if (!j) return; const key = [j.left, j.max, j.lit, j.ash, M.crook, M.loose, M.fat, (M.f || []).join()].join('|'); if (U.key === key) return; U.key = key;
  const L = jointLen(j), Q = new Parts(), f = M.f || [1, 1, 1, 1, 1, 1, 1, 1], fat = 0.8 + 0.28 * (M.fat ?? 1), crook = M.crook || 0, loose = M.loose || 0, fresh = j.left >= j.max && !j.lit, Y0 = JOINT_L.FIL - 0.003, YF = JOINT_L.FULL;
  const bend = (y) => { const u = Math.max(0, (y - Y0) / (YF - Y0)); return [crook * 0.013 * Math.sin(u * 5.2) * u ** 0.6 * (u < 1 ? 1 : 1), crook * 0.007 * Math.sin(u * 8.5 + 1) * u]; };
  const fAt = (u) => { const x = Math.max(0, Math.min(f.length - 1.001, u * f.length - 0.5)), i = Math.floor(x); return f[i] + (f[i + 1] - f[i]) * (x - i); };
  const rAt = (y) => { const u = Math.max(0, Math.min(1, (y - Y0) / (YF - Y0))); return (0.0042 + 0.0058 * u) * fat * (1 + loose * 0.16) * (1 + (Math.sqrt(Math.max(0.2, fAt(u))) - 1) * (0.25 + 0.75 * Math.min(1, u * 3))); };
  const line = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const y = a + (b - a) * i / n, c = bend(y); return [c[0], y, c[1]]; });
  const pal = (b, fn) => { const p = Q.pos; for (let i = b; i < Q.n; i++) { const k = fn(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); for (let q = 0; q < 3; q++) Q.col[i * 3 + q] *= Array.isArray(k) ? k[q] : k; } };
  tube(Q, [[0, 0, 0], [0, JOINT_L.FIL, 0]], 0.0049, { mat: 'paper', color: 0xc8924a, grad: 0 }, 14); for (const [r, c] of [[0.0036, 0xf0d8a8], [0.0022, 0x6a4418]]) turn(Q, [[0.0001, -0.0003], [r, -0.0003]], { mat: 'paper', color: c, grad: 0, y: r < 0.003 ? -0.0002 : 0 }, 12);
  const pts = line(Y0, L, 14); let b = Q.n; tube(Q, pts, pts.map((p, i) => Math.max(0.0051 * (i < 2 ? 1.04 : 0.8), rAt(p[1]) * (1 + 0.015 * Math.sin(p[1] * 700)))), { mat: 'paper', color: 0xfbf7ea, grad: 0 }, 14);
  pal(b, (x, y, z) => { const u = (y - Y0) / (YF - Y0), g = Math.max(0.15, Math.min(1, u * 1.6)), m = Math.sin(y * 900 + z * 700) * Math.sin(y * 510 - z * 900 + x * 600), w = j.lit || j.left < j.max ? Math.max(0, 1 - (L - y) / 0.012) : 0, q = g * (0.55 + 0.45 * m), e = [1 - 0.13 * q, 1 - 0.06 * q, 1 - 0.19 * q]; return e.map((v, i) => v * (1 - w * [0.45, 0.62, 0.75][i])); });   // (what is in it shows through a little, a soft shade, never patches: they were a camouflage print; brown where it has burnt up to)
  if (loose > 0.35) for (let k = 0; k < Math.round(loose * 7); k++) { const y = Y0 + 0.02 + (L - Y0 - 0.02) * ((k * 0.618) % 1), a = k * 2.4, c = bend(y), r = rAt(y); Q.add(new THREE.IcosahedronGeometry(0.0021, 0), { x: c[0] + Math.cos(a) * r, y, z: c[1] + Math.sin(a) * r, color: 0x4f9a34, grad: 0, mat: 'leaf' }); }   // (loose: bits poke out)
  const tip = bend(L), rt = rAt(L);
  if (fresh) { const t = L, tw = [[0, 1], [0.006, 0.94], [0.012, 0.6], [0.017, 0.34], [0.023, 0.44], [0.029, 0.34], [JOINT_L.TWIST, 0.1]], k = 0.6 + 0.4 * (M.tuck ?? 1); b = Q.n; tube(Q, tw.map(([y]) => [tip[0] + (1 - k) * y * 0.6, t + y, tip[1]]), tw.map((q) => rt * q[1]), { mat: 'paper', color: 0xf4eedc, grad: 0 }, 9); pal(b, (x, y, z) => 0.84 + 0.2 * Math.sin(Math.atan2(x - tip[0], z - tip[1]) * 3 + y * 260)); }
  else {
    b = Q.n; tube(Q, [[tip[0], L - 0.0002, tip[1]], [tip[0], L + 0.0016, tip[1]]], rt * 1.01, { mat: 'matte', color: j.lit ? 0xff6a18 : 0x1c1814, grad: 0 }, 12); if (j.lit) pal(b, () => [1.9, 0.75, 0.3]);
    const ah = 0.0025 + JOINT_L.ASH * Math.min(4, j.ash || 0); tube(Q, [[tip[0], L + 0.0012, tip[1]], [tip[0] + 0.0004, L + ah * 0.5, tip[1]], [tip[0] + ah * 0.08, L + ah, tip[1]]], [rt * 0.96, rt * 0.93, rt * 0.7], { mat: 'matte', color: 0xb6b4ac, grad: 0 }, 11);
  }
  if (U.body.geometry) U.body.geometry.dispose(); U.body.geometry = Q.build(); U.ember.position.set(tip[0], L + 0.002, tip[1]); U.len = L; U.glow.visible = !!j.lit;
}
export function jointLook() {
  const g = newLook('joint'), mat = tableMat(); g.userData.mats.push(mat); const m = g.userData.body = new THREE.Mesh(new THREE.BufferGeometry(), mat); g.add(m);
  const e = g.userData.ember = new THREE.Object3D(); e.name = 'ember'; g.add(e);
  const sp = g.userData.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff7a1a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.renderOrder = 8; sp.scale.setScalar(0.03); e.add(sp);
  jointSet(g, { left: 10, max: 10, lit: false, ash: 0, made: null }); return markers(g, 'joint');
}
export const LOOKS = { joint: jointLook, keys: keysLook, bowl: bowlLook, phone: phoneLook, bottleA: () => bottleLook(true), bottleB: () => bottleLook(false), glass: glassLook, radio: radioLook, rakija: rakijaLook, coin: coinLook, spinner: spinnerLook, lighter: () => lighterLook(0x2fc060) };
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
