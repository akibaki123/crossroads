// The table set: the props that belong at a card table with friends (beer mats, a torn bag of chips, an ashtray with a cigar, a rolling tray, a pack of
// cigarettes, keys, poker chips, peanuts, a napkin somebody keeps the books on), the soft shadows under them and the rings where wet glasses stood.
// Built once per table (table.js). The things that move (bottles, glasses, the bowl, the radio, phones, coins, lighters) are things.js's.
//
// Rules it keeps: the cloth's top stays exactly at TABLE_Y + 0.002 (cards lie on it); nothing goes in the
// pile's heap, on the deck, or where the turn marker, the chip, the wanted-symbol token and the penalty card
// sit (the props stand at the two sides, beside the viewer); tall things stand at the outer edge where
// they hide nothing on the table; everything has a soft contact shadow.
// (The cloth, its skirt and the legs are table-cloth.js's, per place.)
// Cost: 1 draw for every prop that stays put (table-kit.js: one material, one picture sheet), 1 for each that a click lifts (the joint, the cigar, the two
// loose chips), the shadows, the wet rings, the wisp of smoke.

import * as THREE from 'three';
import { canvasTex, rng } from './gfx.js';
import { Parts, turn, turnGeo, rbox, rrect, slab, sticker, disc, plate, tube, tubeGeo, tableMat } from './table-kit.js';
import { TABLE_Y, TABLE_R, seatAngle, viewAngle, DECK } from './rig.js';
import { layoutFor, shiftedPlace } from './shared-layout.js';
import { homes, toScreen, evenAngles } from '../things/table.js';
import { CHIP_COLS, chipGeo } from './thing-looks.js';

const PI = Math.PI, TAU = PI * 2;

let SOFT = null;
export function softTex() {
  if (SOFT) return SOFT;
  SOFT = canvasTex(64, 64, (x, w, h) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [s, a] of [[0, 0.95], [0.3, 0.84], [0.55, 0.5], [0.78, 0.17], [1, 0]]) g.addColorStop(s, `rgba(0,0,0,${a})`);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  });
  return SOFT;
}

// ------------------------------------------------------------------------------------------------
// where things stand, for the people who use them (social.js: a seed from the bowl), set by buildTableSet
export const SPOTS = { seedBowl: null, ember: null, gim: null, shots: {}, items: {} };
export function buildTableSet(root, n, you) {
  const own = []; // geometries and materials to free
  const keep = (o) => { own.push(o); return o; };
  // (the shared round, 17 Dec) the frame the props are built in is the ANCHOR's: ya/tx/tz/rx/rz are set to the angle of the place a prop stands at
  // (setAnchor), so a builder written for "right, toward you" builds at any angle round the table. The viewer's own frame is VYA (the key light is his).
  const VYA = seatAngle(you, n);
  let ya = VYA, tx = Math.sin(ya), tz = Math.cos(ya), rx = Math.cos(ya), rz = -Math.sin(ya);
  // the key light comes from behind and to the right of you, so shadows fall forward and to the left
  const kx = -(tx * 0.89 + rx * 0.45), kz = -(tz * 0.89 + rz * 0.45);
  const setAnchor = (a) => { ya = a; tx = Math.sin(a); tz = Math.cos(a); rx = Math.cos(a); rz = -Math.sin(a); };
  const at = (u, v) => [rx * u + tx * v, rz * u + tz * v];             // (right, toward the anchor) -> world x, z
  const R0 = TABLE_R, Y0 = TABLE_Y + 0.002;                             // the cloth's top surface

  let B = new Parts();                                                // everything that stays put
  const decals = [], rings = [];                                      // shadows [x, z, w, d, opacity, yaw]; wet rings [x, z, radius, how wet, its gap's angle]
  const rnd = rng(n * 31 + 7);   // (the same dice on every screen: the shells and the seeds lie alike)
  const shadow = (x, z, w, d, op, h = 0.02, yaw = 0) => decals.push([x + kx * h * 0.7, z + kz * h * 0.7, w, d, op, yaw]);
  // a prop is built around (x, z) turned by yaw, in its own frame: f.o({...}) places a part of the kit there. Everything goes into B
  const frame = (x0, z0, yaw, y0 = Y0) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), P = (lx, lz) => [x0 + lx * c + lz * s, z0 - lx * s + lz * c];
    const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x0, y0, z0);
    // the builder fn(Q) fills its own Parts in local coordinates; it is then moved into place (so a turned part needs no thought)
    const f = { P, y0, pt: (lx, ly, lz) => { const p = P(lx, lz); return [p[0], y0 + ly, p[1]]; },
      in(fn) { const Q = new Parts(), v = new THREE.Vector3(); fn(Q); const b = B.n;
        for (let i = 0; i < Q.n; i++) { v.set(Q.pos[i * 3], Q.pos[i * 3 + 1], Q.pos[i * 3 + 2]).applyMatrix4(m); B.pos.push(v.x, v.y, v.z); v.set(Q.nor[i * 3], Q.nor[i * 3 + 1], Q.nor[i * 3 + 2]).transformDirection(m); B.nor.push(v.x, v.y, v.z); }
        for (const k of ['col', 'uv', 'mt', 'si', 'sw']) for (const q of Q[k]) B[k].push(q); for (const i of Q.idx) B.idx.push(i + b); B.n += Q.n; B.mixed = B.mixed || Q.mixed; return f; } };
    return f;
  };
  // ---- the props that move (the gimmicks round, 17 Dec): a few props are built as their OWN small mesh, centred on their own origin
  // (oy: the height they stand on), unturned (their yaw goes on the group), so gimmicks.js can lift, tip, spin and carry them
  const GIM = {};
  function solo(name, ox, oy, oz, yaw, build, hit) { const Q = new Parts(); build(Q); GIM[name] = { name, ox, oy, oz, yaw, parts: Q, hit: hit || { r: 0.05, h: 0.03 } }; }

  // ---- small helpers for the props
  const GREENS = [0x1c5a22, 0x2a7a2a, 0x3a9232, 0x4aa63a, 0x62b83c, 0x8cc84e, 0x4a7a1e], pick = (a) => a[Math.floor(rnd() * a.length)];
  // recolour the vertices a part has just added: fn(x, y, z, i) -> [r, g, b] factors (over 1: it glows)
  const tint = (Q, from, fn) => { for (let i = from; i < Q.n; i++) { const k = fn(Q.pos[i * 3], Q.pos[i * 3 + 1], Q.pos[i * 3 + 2], i); for (let j = 0; j < 3; j++) Q.col[i * 3 + j] *= Array.isArray(k) ? k[j] : k; } };

  // ---- a beer's mat: the printed board under a bottle's home (the bottle itself is a thing), one edge soaked and lifted, a second one half under it
  function mat(xz, amber) {
    const [x, z] = xz, f = frame(x, z, ya + (amber ? 0.35 : -0.5), Y0 + (amber ? 0.0016 : 0));   // (where two bottles stand close, one mat lies on the other)
    f.in((Q) => { turn(Q, [[0.0001, 0.0002], [0.0535, 0.0002], [0.0552, 0.0012], [0.0552, 0.0034], [0.0535, 0.0045], [0.0001, 0.0045]], { mat: 'paper', color: amber ? 0xe2d2a8 : 0xcfdcc0, grad: 0 }, 32); disc(Q, amber ? 'matA' : 'matB', 0.0538, 32, { y: 0.0051 }); });
    shadow(x, z, 0.135, 0.135, 0.3, 0.004);
  }
  // ---- what lies by the bowl of chips: the torn bag it was poured from (its footprint: shared-layout.js FOOT.bowl's second circle): a crumpled foil pillow,
  // KRC KRC and its potato on top, the crimped seal at one end, the other torn open and dark inside, chips spilled out of it, crumbs round both
  function chipsBag(u, v) {
    const SZ = 0.17, [x, z] = at(u, v), f0 = frame(x, z, ya + 0.4 + PI / 2), [bx, bz] = f0.P(0, SZ), yb = ya + 0.4 + PI / 2 + 0.5, f = frame(bx, bz, yb), L = 0.1, W = 0.076, NX = 14, NZ = 12;
    f.in((Q) => {
      // the pillow: two sheets of a grid, puffed in the middle, wrinkled toward the seal and the tear
      const height = (a, b) => { const e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(b), 2.6)), 0.6), l = a < -0.86 ? 0.02 : Math.pow(Math.min(1, (a + 0.9) * 1.5), 0.6) * (a > 0.55 ? 1 - (a - 0.55) * 0.55 : 1); return 0.026 * e * l * (1 + 0.1 * Math.sin(b * 9 + a * 4) * (1 - e * 0.5) + 0.08 * Math.sin(a * 17 + b * 5)); };
      for (const top of [1, 0]) {
        const pos = [], uv = [], idx = [];
        for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) { const a = i / NX * 2 - 1, b = j / NZ * 2 - 1, tear = i === NX ? (j % 2 ? 0.004 : -0.005) * (top ? 1 : 0.6) : 0, wd = W / 2 * (a < -0.8 ? 1 : 0.97 + 0.03 * Math.cos(a * 2)); pos.push(a * L / 2 + tear, top ? 0.0025 + height(a, b) : 0.0008, b * wd); uv.push(j / NZ, 1 - i / NX); }
        for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const p = i * (NZ + 1) + j, q = p + 1, r = p + NZ + 1, s = r + 1; if (top) idx.push(p, q, r, q, s, r); else idx.push(p, r, q, q, r, s); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
        Q.add(g, { pic: top ? 'bag' : null, color: top ? 0xffffff : 0xd89c10, grad: top ? 0.25 : 0, mat: 'satin' });
      }
      const m0 = Q.n; Q.sphere(1, { x: L / 2 - 0.004, y: 0.0105, sx: 0.004, sy: 0.0095, sz: 0.031, color: 0x3a2408, grad: 0, mat: 'matte' }, 8, 6); tint(Q, m0, () => 0.8);   // (the dark inside the tear)
      for (const [lx, lz, ry, k, tl] of [[0.058, -0.012, 0.4, 0, 0.1], [0.064, 0.016, 1.9, 1, -0.14], [0.05, 0.03, 3.1, 2, 0.1], [0.043, 0.002, 1.1, 1, 0.5]]) { const p = f.P(lx, lz), q = Math.hypot(p[0], p[1]); if (q < R0 - 0.03 && q > 0.52) { const b = Q.n, g = chipGeo(k).clone(), c = g.attributes.color; Q.add(g, { x: lx, y: 0.0045 + (tl > 0.3 ? 0.006 : 0), z: lz, rz: tl, ry, mat: 'paper', color: 0xffffff, grad: 0 }); for (let i = 0; i < c.count; i++) { Q.col[(b + i) * 3] = c.getX(i); Q.col[(b + i) * 3 + 1] = c.getY(i); Q.col[(b + i) * 3 + 2] = c.getZ(i); } } }   // (chips spilled out of it)
    });
    const onCloth = (lx, lz) => { const p = f0.P(lx, lz), q = Math.hypot(p[0], p[1]); return q < R0 - 0.035 && q > 0.52; };
    f0.in((Q) => { for (let k = 0; k < 7; k++) { const a = rnd() * TAU, r = 0.112 + Math.pow(rnd(), 0.8) * 0.15; if (!onCloth(Math.cos(a) * r, Math.sin(a) * r)) continue; crumb(Q, Math.cos(a) * r, Math.sin(a) * r, 0.0034 + rnd() * 0.0026, rnd() < 0.6 ? CHIP_COLS.mid : CHIP_COLS.rim); } });
    shadow(bx, bz, 0.15, 0.11, 0.42, 0.01, yb);
  }
  // a crumb: a flat broken flake, never two alike
  const crumb = (Q, x, z, r, col, y = 0) => Q.add(new THREE.IcosahedronGeometry(r, 0), { x, y: y + r * 0.35, z, sx: 1 + rnd() * 0.5, sy: 0.42, sz: 0.8 + rnd() * 0.5, ry: rnd() * PI, rx: rnd() * 0.3, color: col, grad: 0.15, mat: 'paper' });

  // ---- a kafana's ashtray of thick glazed china with three rests, a bed of ash, smoked ends (one with lipstick on it), and a lit cigar lying across it (the
  // smoke starts at its lit end); beside it a pack of KAŠALJ with the lid up
  let EMBER = null;
  function ashtray(u, v, sd) {
    const [x, z] = at(u, v), f = frame(x, z, ya + 0.8);
    // the cigar lies outward from a notch (sd mirrors the layout); the notches are turned to it
    const a0 = Math.atan2(0.28, sd * 0.96) + 0.8, nd = [Math.cos(a0), Math.sin(a0)], n0 = [nd[0] * 0.068, nd[1] * 0.068];
    f.in((Q) => {
      const g = turnGeo([[0.0001, 0.003], [0.05, 0.003], [0.0525, 0.0004], [0.058, 0.0004], [0.0632, 0.006], [0.0668, 0.022], [0.0695, 0.036], [0.0688, 0.0398], [0.0655, 0.0412], [0.062, 0.0398], [0.0575, 0.03], [0.053, 0.0225], [0.0001, 0.02]], 54, 0.75), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.03) { const a = Math.atan2(p.getZ(i), p.getX(i)); let d = 9; for (let k = 0; k < 3; k++) { let q = a - a0 - k * TAU / 3; q = Math.abs(((q + PI) % TAU + TAU) % TAU - PI); d = Math.min(d, q); } const w = Math.max(0, 1 - Math.pow(d / 0.25, 4)); p.setY(i, p.getY(i) - (p.getY(i) - 0.0365 + 0.0008) * w * (p.getY(i) > 0.0365 ? 1 : 0)); }
      g.computeVertexNormals(); Q.add(g, { mat: 'ceramic', color: 0x0f6e86, color2: 0x3ab4c4, grad: 0.15 });
      turn(Q, [[0.0607, 0.0105], [0.0642, 0.0108], [0.0655, 0.0175], [0.0617, 0.0172]].map(([r, y]) => [r + 0.0008, y]), { mat: 'ceramic', color: 0xf4ead0, grad: 0 }, 40);
      { const b = Q.n, h = turnGeo([[0.0575, 0.0245], [0.045, 0.029], [0.028, 0.0315], [0.012, 0.031], [0.0001, 0.0305]], 22, 3), q = h.attributes.position; for (let i = 0; i < q.count; i++) { const s = Math.sin(q.getX(i) * 310 + 1) * Math.sin(q.getZ(i) * 270); q.setY(i, q.getY(i) + s * 0.0022); } h.computeVertexNormals(); Q.add(h, { mat: 'matte', color: 0x9a9a94, grad: 0 }); tint(Q, b, (X, Y, Z) => 0.5 + 0.55 * Math.abs(Math.sin(X * 190 + Z * 80) * Math.cos(Z * 230 - X * 60))); }   // (the ash, lumpy, light and dark)
      // smoked ends: a filter, a bent bit of paper, burnt
      for (let k = 0; k < 7; k++) {
        const a = a0 + PI * 0.55 + k * 0.62 + rnd() * 0.3, r = 0.02 + rnd() * 0.024, d = a + 1.2 + rnd() * 1.4, y = 0.0335 + (k % 3) * 0.0022, X = Math.cos(a) * r, Z = Math.sin(a) * r, dx = Math.cos(d), dz = Math.sin(d), l1 = 0.012, l2 = 0.007 + rnd() * 0.008, up = 0.002 + rnd() * 0.005;
        tube(Q, [[X, y, Z], [X + dx * l1, y + up * 0.5, Z + dz * l1]], 0.0045, { color: 0xe2a24c, color2: 0xf0bc6c, grad: 0, mat: 'paper' }, 7); if (k === 2) tube(Q, [[X - dx * 0.0002, y, Z - dz * 0.0002], [X + dx * 0.006, y + up * 0.25, Z + dz * 0.006]], 0.0052, { color: 0xd01c50, grad: 0, mat: 'paper' }, 7);
        const e = [X + dx * (l1 + l2), y + up, Z + dz * (l1 + l2)]; tube(Q, [[X + dx * l1, y + up * 0.5, Z + dz * l1], e], 0.0043, { color: 0xf6f1e4, grad: 0, mat: 'paper' }, 7); tube(Q, [e, [e[0] + dx * 0.003, e[1] - 0.0005, e[2] + dz * 0.003]], [0.0043, 0.003], { color: 0x35322e, grad: 0, mat: 'matte' }, 7);
      }
    });
    // the cigar: its own mesh (a click takes a puff): origin at its middle, in the ashtray's own turn
    const b0 = [n0[0] - nd[0] * 0.105, 0.0425, n0[1] - nd[1] * 0.105], b1 = [n0[0] + nd[0] * 0.05, 0.0535, n0[1] + nd[1] * 0.05];
    const bl = Math.hypot(b1[0] - b0[0], b1[2] - b0[2]), bd = [(b1[0] - b0[0]) / bl, (b1[2] - b0[2]) / bl];
    { const mid = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2, (b0[2] + b1[2]) / 2], mp = f.pt(...mid), eLoc = [b1[0] + bd[0] * 0.012 - mid[0], b1[1] + 0.004 - mid[1], b1[2] + bd[1] * 0.012 - mid[2]];
      solo('blunt', mp[0], mp[1], mp[2], ya + 0.8, (Q) => {
        // (his 20:14 "the cigar looks awful ... make them look like this") a straight brown roll of even thickness: the wrapper leaf wound round it in a slow
        // spiral with its veins, a rounded cap and its little tail at the mouth end, a printed band, at the other end a firm grey ash with a burning edge behind it
        const CR = 0.0128, d = [b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]], dl = Math.hypot(...d), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize()), M = new THREE.Matrix4().compose(new THREE.Vector3(b0[0] - mid[0], b0[1] - mid[1], b0[2] - mid[2]), q, new THREE.Vector3(1, 1, 1));
        const put = (g, o, fn) => { if (fn) { const p = g.attributes.position, n = p.count, b = Q.n, was = []; for (let i = 0; i < n; i++) was.push([p.getX(i), p.getY(i), p.getZ(i)]); g.applyMatrix4(M); Q.add(g, { grad: 0, ...o }); for (let i = 0; i < n; i++) { const k = fn(...was[i]); for (let j = 0; j < 3; j++) Q.col[(b + i) * 3 + j] *= k; } } else { g.applyMatrix4(M); Q.add(g, { grad: 0, ...o }); } };
        const body = [[0.0001, -0.0072], [0.0052, -0.0062], [0.0098, -0.002], [0.0122, 0.004]]; for (let i = 0; i <= 16; i++) body.push([CR * (1 + 0.012 * Math.sin(i * 1.9)), 0.008 + (dl * 0.93 - 0.008) * i / 16]);
        put(turnGeo(body, 18, 1.2), { mat: 'leaf', color: 0x86522a }, (X, Y, Z) => { const s = Math.atan2(X, Z) - Y * 62, w = ((s % TAU) + TAU) % TAU; return (w < 0.4 ? 0.62 : w < 0.8 ? 1.22 : 1) * (0.94 + 0.1 * Math.sin(Y * 340 + X * 500)); });
        put(tubeGeo([[0, -0.006, 0], [0.0015, -0.0095, 0.001], [0.0005, -0.012, 0.003]], [0.0035, 0.0022, 0.001], 6), { mat: 'leaf', color: 0x5a3216 });
        const B0 = dl * 0.655, B1 = dl * 0.785, bn = (y0, y1, r, col, m = 'paper') => put(turnGeo([[CR, y0], [CR + r, y0 + 0.0003], [CR + r, y1 - 0.0003], [CR, y1]], 18, 0.3), { mat: m, color: col });
        bn(B0, B1, 0.0007, 0xf4e6c2); bn(B0 + 0.0052, B1 - 0.0052, 0.0011, 0xb8221a); for (const y of [B0 + 0.0016, B1 - 0.0016]) bn(y - 0.0011, y + 0.0011, 0.0014, 0xe8b83a, 'metal');
        { const g = new THREE.CircleGeometry(0.0072, 16), b = new THREE.Matrix4().makeRotationX(-PI / 2).setPosition(0, 0, 0); void b; const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q.clone().invert()), an = Math.atan2(up.x, up.z); g.translate(0, 0, CR + 0.0016); g.rotateY(an); g.translate(0, (B0 + B1) / 2, 0); g.applyMatrix4(M); Q.add(g, { pic: 'seven', mat: 'paper', color: 0xffffff, grad: 0 }); }   // (its medal, on top where it lies)
        { const b = Q.n; put(turnGeo([[CR * 0.99, dl * 0.93], [CR * 0.985, dl * 0.95]], 18, 3), { mat: 'matte', color: 0xff6a18 }); tint(Q, b, () => [1.7, 0.5, 0.06]); }
        put(turnGeo([[CR * 0.97, dl * 0.948], [CR * 0.95, dl * 0.972], [CR * 0.9, dl * 0.998], [CR * 0.72, dl + 0.004], [0.0001, dl + 0.0058]], 16, 1.5), { mat: 'matte', color: 0xb6b4ac }, (X, Y, Z) => 0.66 + 0.4 * Math.abs(Math.sin(Y * 900) * 0.7 + 0.3 * Math.sin(Math.atan2(X, Z) * 5)));
        { const b = Q.n; put(turnGeo([[0.0062, dl + 0.0045], [0.0042, dl + 0.0072], [0.0001, dl + 0.0084]], 10, 3), { mat: 'matte', color: 0xff7a20 }); tint(Q, b, () => [1.9, 0.6, 0.08]); }
      }, { r: 0.075, h: 0.025 });
      GIM.blunt.axis = [bd[0], (b1[1] - b0[1]) / bl, bd[1]]; GIM.blunt.len = bl; GIM.blunt.ember = eLoc; }
    EMBER = f.pt(b1[0] + bd[0] * 0.012, b1[1] + 0.012, b1[2] + bd[1] * 0.012); // where the smoke starts
    shadow(x, z, 0.19, 0.19, 0.5, 0.025);
    const pk = at(u + sd * 0.14, v - 0.02); pack(pk[0], pk[1], ya - 0.5, true);   // (beside it along the rim, the shared round: nothing goes in toward the pile)
  }
  // a pack of cigarettes flat on the cloth, 58 x 92 mm with its lid; open: the lid thrown back a little and two of them looking out
  function pack(x, z, yaw, open, k = 1) {
    const W = 0.058 * k, D = 0.092 * k, H = 0.0145;
    frame(x, z, yaw).in((Q) => {
      rbox(Q, W, H, D, 0.0012, { y: H / 2 + 0.0002, mat: 'paper', color: 0xece4d0, grad: 0.12 }); sticker(Q, 'pack', W - 0.0014, D - 0.0014, { y: H + 0.0007 });
      for (const s of [-1, 1]) Q.box(0.0006, H - 0.004, D * 0.44, { x: s * (W / 2 + 0.0008), y: H / 2, z: -D * 0.27, mat: 'paper', color: 0xc0241c, grad: 0 });
      if (open) for (const [lx, l] of [[-0.012, 0.013], [0.003, 0.02]]) { const y = 0.0075; tube(Q, [[lx, y, -D / 2 + 0.01], [lx, y, -D / 2 - l + 0.007]], 0.0039, { mat: 'paper', color: 0xf8f4e8, grad: 0 }, 8); tube(Q, [[lx, y, -D / 2 - l + 0.0075], [lx, y, -D / 2 - l]], 0.0041, { mat: 'paper', color: 0xe2a24c, grad: 0 }, 8); }
    });
    shadow(x, z, W * 1.75, D * 1.42, 0.4, 0.014, yaw);
  }

  // ---- the weed set (the owner, 17 Dec: "like someone was rolling a blunt"): a printed tin tray (a leaf in shades: POLAKO, BRATE) with a drift of ground bud, one whole
  // bud, an open orange grinder, a pack of papers with one half out, a rolled joint: each by itself on a quiet dark bed, so each is told apart at a glance (rolling
  // will be built on it)
  function weed(u, v, yawV) {
    const [x, z] = at(u, v), yaw = ya + yawV, f = frame(x, z, yaw), TW = 0.35, TD = 0.2, LH = 0.013, BY = 0.004;
    f.in((Q) => {
      const line = rrect(TW, TD, 0.02, 6);
      slab(Q, line, [[0.0004, 0.012], [0.0004, 0.009], [0.004, 0.0035], [LH - 0.0016, 0.0004], [LH - 0.0004, 0], [LH, 0.0012], [LH - 0.0008, 0.0026], [BY + 0.0008, 0.0088], [BY - 0.0008, 0.0104]], { mat: 'satin', color: 0xe0a01c, color2: 0xffd24a, grad: 0.1, open: true });
      plate(Q, 'tray', rrect(TW - 0.0236, TD - 0.0236, 0.0084, 5), { y: BY + 0.0002, mat: 'plastic' });
      // the grinder, open: anodized purple, knurled, the body full of ground bud, the lid beside it teeth up
      const gx = -0.128, gz = -0.048, lz = 0.05, gR = 0.038, knurl = (cz, y0, y1) => { for (let k = 0; k < 26; k++) { const a = k / 26 * TAU; Q.box(0.0026, y1 - y0, 0.0016, { x: gx + Math.sin(a) * (gR + 0.0002), y: BY + (y0 + y1) / 2, z: cz + Math.cos(a) * (gR + 0.0002), ry: a, mat: 'metal', color: 0xffc08a, grad: 0 }); } };
      turn(Q, [[0.0001, 0.0003], [gR - 0.002, 0.0003], [gR, 0.002], [gR, 0.0165], [gR - 0.0012, 0.0178], [gR - 0.0012, 0.0192], [gR, 0.0205], [gR, 0.0345], [gR - 0.0018, 0.0365], [gR - 0.0048, 0.0365], [gR - 0.0062, 0.0345], [gR - 0.0062, 0.029], [0.0001, 0.029]], { x: gx, y: BY, z: gz, mat: 'metal', color: 0xd8480e, color2: 0xff8a3a, grad: 0.15 }, 30); knurl(gz, 0.0225, 0.0325);
      turn(Q, [[0.0001, 0.0003], [gR - 0.002, 0.0003], [gR, 0.002], [gR, 0.0105], [gR - 0.0018, 0.0122], [gR - 0.0048, 0.0122], [gR - 0.006, 0.0105], [gR - 0.006, 0.0055], [0.0001, 0.0055]], { x: gx, y: BY, z: lz, mat: 'metal', color: 0xd8480e, color2: 0xff8a3a, grad: 0.15 }, 30); knurl(lz, 0.003, 0.0095);
      mound(Q, gx, BY + 0.029, gz, gR - 0.0066, 0.004, 4);
      for (const [cz, y, ph] of [[gz, 0.034, 0], [lz, 0.0055, 0.3]]) for (const [m, r] of [[5, 0.0125], [9, 0.0235]]) for (let k = 0; k < m; k++) { const a = k / m * TAU + ph + r * 40; Q.add(new THREE.ConeGeometry(0.0031, 0.0095, 4), { x: gx + Math.cos(a) * r, z: cz + Math.sin(a) * r, y: BY + y + 0.0036, ry: a, mat: 'chrome', color: 0xd8dee6, grad: 0 }); }
      for (let k = 0; k < 3; k++) { const a = rnd() * TAU, r = rnd() * 0.026; crumb(Q, gx + Math.cos(a) * r, lz + Math.sin(a) * r, 0.0018 + rnd() * 0.0014, pick(GREENS), BY + 0.0055); }   // (caught in the lid)
      // the drift of ground bud
      const px = -0.03, pz = 0.034; mound(Q, px, BY + 0.0003, pz, 0.043, 0.021, 18); for (let k = 0; k < 8; k++) { const a = rnd() * TAU, r = 0.041 + rnd() * 0.01; crumb(Q, px + Math.cos(a) * r, pz + Math.sin(a) * r, 0.0022 + rnd() * 0.002, pick(GREENS), BY); }
      bud(Q, -0.046, BY + 0.0145, -0.052, 0.056, 0.35, 0.04);   // (one whole bud, by itself between the grinder and the joint)
      // the papers: the pack, its flap up, a paper half out
      rboxAt(Q, 0.128, BY, 0.058, 0.35);
    });
    // (his 20:14) the joint: a white paper cone, thin at the mouth end with a rolled card filter, the wide end twisted shut. Its own mesh (a click is a toke)
    { const jp = f.P(0.07, -0.056), jy = yaw - 0.1;
      const SH = -0.0155, rAt = (X) => 0.0043 + (X + 0.04) / 0.11 * 0.0062;          // a long slim cone, 0.17 long: x from -0.04 (mouth side) to 0.07 (wide end)
      solo('joint', jp[0], Y0 + BY + 0.0085, jp[1], jy, (Q) => {
        const Y = (r) => r + 0.0004 - 0.0085, sec = (xs, fn, o, n = 14) => { const b = Q.n; tube(Q, xs.map((X) => [X + SH, Y(fn(X)), 0]), xs.map(fn), { mat: 'paper', grad: 0, ...o }, n); return b; }, span = (a, b, k) => Array.from({ length: k + 1 }, (_, i) => a + (b - a) * i / k);
        sec(span(-0.071, -0.041, 3), () => 0.0049, { color: 0xc8924a }); for (const [r, c] of [[0.0036, 0xf0d8a8], [0.0022, 0x6a4418]]) turn(Q, [[r, 0], [r - 0.0007, 0.0002]], { x: -0.0713 + SH, y: Y(0.0049), rz: PI / 2, mat: 'paper', color: c, grad: 0 }, 12);   // (the filter's rolled card, seen from its end)
        const b = sec(span(-0.043, 0.071, 14), (X) => rAt(X) * (1 + 0.015 * Math.sin(X * 700)), { color: 0xfbf7ea }); tint(Q, b, (X, Yy, Z) => { const g = Math.max(0, Math.min(1, (X - SH - 0.02) / 0.05)); const m = Math.sin(X * 900 + Z * 700) * Math.sin(X * 510 - Z * 900 + Yy * 600); return m > 0.35 ? [1 - 0.28 * g, 1 - 0.1 * g, 1 - 0.36 * g] : 1; });   // (the green inside showing through toward the wide end)
        tube(Q, span(-0.04, 0.07, 6).map((X) => [X + SH, Y(rAt(X)) + rAt(X) * 0.72, rAt(X) * 0.72 + 0.0002]), 0.0005, { mat: 'paper', color: 0xd8cfb4, grad: 0 }, 4);   // (the glued seam)
        const tw = [[0.071, 0.0105], [0.077, 0.0098], [0.083, 0.0062], [0.088, 0.0034], [0.095, 0.0046], [0.102, 0.0036], [0.111, 0.0012]]; const t0 = Q.n; tube(Q, tw.map(([X, r], i) => [X + SH, Y(0.0105) + (i > 3 ? (i - 3) * 0.0008 : 0), 0]), tw.map((t) => t[1]), { mat: 'paper', color: 0xf4eedc, grad: 0 }, 9); tint(Q, t0, (X, Yy, Z) => 0.84 + 0.2 * Math.sin(Math.atan2(Yy, Z) * 3 + X * 260));   // (the twist, its folds)
      }, { r: 0.075, h: 0.022 });
      GIM.joint.axis = [1, 0, 0]; GIM.joint.len = 0.18; GIM.joint.ember = [0.108 + SH, rAt(0.07) - 0.0085 + 0.0004, 0]; // (its own long axis, local: filter end to the twisted end)
    }
    shadow(x, z, TW * 1.3, TD * 1.5, 0.5, 0.012, yaw);
  }
  // a heap of ground bud: a rough dome mottled in greens with bits standing out of it
  function mound(Q, x, y, z, r, h, bits) {
    const g = turnGeo([1, 0.93, 0.8, 0.62, 0.42, 0.2, 0.0001].map((k) => [r * k, h * Math.pow(1 - k * k, 0.8)]), 20, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), s = Math.sin(X * 420 + Z * 130) * Math.sin(Z * 380 - X * 90); if (p.getY(i) > 0.0002) p.setY(i, p.getY(i) + s * h * 0.12); }
    g.computeVertexNormals(); const b = Q.n; Q.add(g, { x, y, z, mat: 'leaf', color: 0x3f8f2c, grad: 0 }); tint(Q, b, (X, Y, Z) => { const s = Math.sin(X * 1300 + 2) * Math.sin(Z * 1170 + X * 300); return s > 0.3 ? [1.7, 1.35, 1.1] : s < -0.4 ? 0.55 : 1; });
    for (let k = 0; k < bits; k++) { const a = rnd() * TAU, q = Math.sqrt(rnd()) * 0.9, c = rnd(); Q.add(new THREE.IcosahedronGeometry(0.0022 + rnd() * 0.0022, 0), { x: x + Math.cos(a) * q * r, y: y + h * Math.pow(1 - q * q, 0.8) + 0.0006, z: z + Math.sin(a) * q * r, sx: 1.5, sy: 0.7, rx: rnd() * 3, ry: rnd() * 6, color: c < 0.1 ? 0xf08a24 : c < 0.2 ? 0x7a52a8 : pick(GREENS), grad: 0.1, mat: 'leaf' }); }
  }
  // a whole bud lying on its side: fat scales wound round a stem from the tip down, orange hairs, frosted ends
  function bud(Q, x, y, z, len, ry, rz) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), v = new THREE.Vector3(), N = 26;
    for (let k = 0; k < N; k++) { const t = k / (N - 1), a = k * 2.39996, rr = len * 0.24 * Math.sin(PI * (0.12 + 0.78 * t)), s = len * (0.15 - 0.05 * Math.abs(t - 0.45)); v.set((t - 0.5) * len * 0.8, Math.cos(a) * rr * 0.72, Math.sin(a) * rr * 0.72).applyQuaternion(q); { const g = new THREE.ConeGeometry(s * 1.15, s * 1.9, 5, 1); g.translate(0, s * 0.25, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize().multiplyScalar(0.9).add(new THREE.Vector3(1, 0.25, 0).applyQuaternion(q)).normalize())); Q.add(g, { x: x + v.x, y: y + v.y, z: z + v.z, mat: 'leaf', color: k % 9 === 4 ? 0x6a4296 : GREENS[(k * 5) % 5], color2: k % 9 === 4 ? 0x9a72c8 : 0x7cc044, grad: 0.35 }); } if (k % 3 === 1) { const w = v.clone().multiplyScalar(1.25); tube(Q, [[x + v.x, y + v.y, z + v.z], [x + w.x + 0.002, y + w.y + s * 0.9, z + w.z]], 0.0008, { mat: 'wool', color: 0xf08a24, grad: 0, cap: false }, 3); } }
    v.set(-len * 0.52, 0, 0).applyQuaternion(q); const w = v.clone().multiplyScalar(0.7); tube(Q, [[x + v.x, y + v.y, z + v.z], [x + w.x, y + w.y, z + w.z]], len * 0.035, { mat: 'leaf', color: 0x8a7a3a, grad: 0 }, 5);
  }
  function rboxAt(Q, x, y, z, ry) {   // the papers
    const c = Math.cos(ry), s = Math.sin(ry), P = (lx, lz) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c, ry });
    rbox(Q, 0.07, 0.0085, 0.044, 0.001, { ...P(0, 0), y: y + 0.0046, mat: 'paper', color: 0xc99a58, grad: 0.1 }); sticker(Q, 'papers', 0.0685, 0.0425, { ...P(0, 0), y: y + 0.0095 });
    const g = new THREE.PlaneGeometry(0.056, 0.03, 1, 5); g.rotateX(-PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getZ(i) + 0.015) / 0.03; p.setY(i, 0.006 * (1 - t) * (1 - t)); } g.computeVertexNormals(); Q.add(g, { ...P(-0.003, -0.031), y: y + 0.0062, mat: 'paper', color: 0xfbf8ee, grad: 0 });
  }

  // ---- keys on a ring: three fat ones fanned out side by side, big round heads and big teeth (two thin blades in a V read as scissors), and a red fob: VULE 7
  function keys(u, v) {
    const [x, z] = at(u, v), f = frame(x, z, ya + 0.5);
    f.in((Q) => {
      Q.add(new THREE.TorusGeometry(0.0168, 0.0019, 7, 26), { y: 0.0044, rx: PI / 2 + 0.05, mat: 'metal', color: 0xe8edf2, grad: 0 });
      [[-0.62, 0xffcf3a, 0.036], [0.02, 0xe4e9ef, 0.04], [0.66, 0xf0a04a, 0.034]].forEach(([a, col, L], k) => {
        const y = 0.0026 + (k % 2) * 0.0034, d = [Math.sin(a), -Math.cos(a)], at0 = (l) => ({ x: d[0] * l, z: d[1] * l, ry: PI - a, y }), o = { mat: 'metal', color: col, grad: 0 };   // (l: out along the key from the ring's middle)
        const T = [[0.0048, 0], [0.0048, L * 0.34], [0.0115, L * 0.4], [0.0115, L * 0.56], [0.0048, L * 0.6], [0.0048, L * 0.7], [0.0098, L * 0.74], [0.0098, L * 0.88], [0.0048, L * 0.93], [0.001, L], [-0.0048, L * 0.95], [-0.0048, 0]];
        slab(Q, T, [[-0.0015, 0.0003], [-0.0011, 0], [0.0011, 0], [0.0015, 0.0003]], { ...at0(0.037), ...o });
        Q.add(new THREE.TorusGeometry(0.0092, 0.0042, 7, 18), { ...at0(0.0268), rx: PI / 2, sz: 0.5, ...o });
      });
      rbox(Q, 0.027, 0.0078, 0.044, 0.003, { x: 0.001, z: 0.043, y: 0.0043, ry: 0.15, color: 0xc81e1e, color2: 0xf04a3a, grad: 0.2 }); sticker(Q, 'fob', 0.034, 0.0165, { x: 0.002, z: 0.0465, y: 0.0087, ry: 0.15 + PI / 2 }); Q.add(new THREE.TorusGeometry(0.0046, 0.0014, 5, 12), { x: -0.001, z: 0.02, y: 0.0045, rx: 0.4, mat: 'metal', color: 0xe8edf2, grad: 0 });
    });
    shadow(x, z, 0.19, 0.19, 0.36, 0.008);
  }
  // ---- poker chips: clay with its edge blocks, the clover on top; a stack that somebody straightened badly, and two loose coins
  function pokerChip(Q, o, col, top) {
    turn(Q, [[0.0001, 0], [0.0288, 0], [0.03, 0.0011], [0.03, 0.0064], [0.0288, 0.0075], [0.0225, 0.0075], [0.0215, 0.0071], [0.0001, 0.0071]], { ...o, mat: 'plastic', color: col, grad: 0 }, 28);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + (o.ry || 0); Q.box(0.0112, 0.0056, 0.0012, { x: (o.x || 0) + Math.sin(a) * 0.0299, y: (o.y || 0) + 0.00375, z: (o.z || 0) + Math.cos(a) * 0.0299, ry: a, color: 0xf6f0e0, grad: 0 }); }
    if (top) disc(Q, 'poker', 0.0268, 28, { ...o, y: (o.y || 0) + 0.008, color: top });
  }
  function chips(u, v) {
    const [x, z] = at(u, v), cols = [0xc92b2b, 0xe8e2d0, 0x2a5ab8, 0xc92b2b, 0x2e9a50, 0xc92b2b];
    frame(x, z, ya + 0.3).in((Q) => {
      for (let k = 0; k < 6; k++) pokerChip(Q, { x: (rnd() - 0.5) * 0.006, z: (rnd() - 0.5) * 0.006, y: 0.0002 + k * 0.0078, ry: rnd() * 3 }, cols[k], k === 5 ? 0xffffff : null);
      for (const [cx, cz, cc] of [[-0.036, 0.075, 0xd4d9de], [-0.078, 0.07, 0xe8bc40]]) smallCoin(Q, cx, cz, 0.0125, cc);
    });
    shadow(x, z, 0.2, 0.2, 0.4, 0.02);
  }
  const smallCoin = (Q, x, z, r, col) => turn(Q, [[r - 0.0006, 0.0001], [r, 0.0006], [r, 0.0022], [r - 0.0007, 0.0027], [r - 0.0022, 0.0027], [r - 0.0028, 0.0022], [r * 0.45, 0.0022], [r * 0.38, 0.0026], [0.0001, 0.0027]], { x, z, mat: 'metal', color: col, grad: 0 }, 22);
  // the loose chips: their own small meshes (a click flicks them into a spin), each at its own place in the shared layout
  const DISC = { chipBlue: { a: 0.03, h: 0.0075, col: 0x4a8cff }, chipRed: { a: 0.03, h: 0.0091, col: 0xff5a4a } };
  function looseChip(name, u, v) {
    const [x, z] = at(u, v), blue = name === 'chipBlue';
    solo(name, x, Y0, z, 0, (Q) => pokerChip(Q, { y: 0.0002, ry: 0.4 }, blue ? 0x2a5ab8 : 0xc92b2b, blue ? 0xb8ccff : 0xffffff), { r: 0.036, h: 0.012 });
    GIM[name].disc = DISC[name]; shadow(x, z, 0.1, 0.1, 0.33, 0.005);
  }
  // ---- what stands by every seat: a silver coin beside the thing that is his gold one, and one bit of scenery: a crown cap thrown down, a pack of KAŠALJ, a plate of
  // peanuts, or the napkin with the debts on it
  function seatCoin(u, v) { const [x, z] = at(u, v); frame(x, z, 0).in((Q) => smallCoin(Q, 0.036, 0.01, 0.0148, 0xd4d9de)); }
  function scenery(kind, u, v, yawV) {
    const [x, z] = at(u, v), yaw = ya + yawV, f = frame(x, z, yaw);
    if (kind === 'pack') { pack(x, z, yaw, false, 0.8); return; }
    f.in((Q) => {
      if (kind === 'cap') { // a crown cap, its skirt pleated, dented by the opener
        const g = turnGeo([[0.0165, 0], [0.0158, 0.0026], [0.0142, 0.0052], [0.0125, 0.0061], [0.0001, 0.0064]], 42, 0.9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), y = p.getY(i), k = Math.max(0, 1 - y / 0.0052); const m = 1 + 0.07 * k * Math.cos(a * 21); p.setX(i, p.getX(i) * m); p.setZ(i, p.getZ(i) * m); if (y > 0.004) p.setY(i, y - 0.0012 * Math.max(0, Math.cos(a - 0.6)) * Math.hypot(p.getX(i), p.getZ(i)) / 0.014); }
        g.computeVertexNormals(); Q.add(g, { mat: 'chrome', color: 0xe8be30, grad: 0 }); disc(Q, 'capA', 0.0125, 24, { y: 0.0073, x: -0.0002, rx: -0.015 });
        smallCoin(Q, 0.031, 0.012, 0.011, 0xc8843c);
      } else if (kind === 'plate') {
        turn(Q, [[0.0001, 0.0014], [0.032, 0.0014], [0.034, 0.0002], [0.038, 0.0002], [0.043, 0.003], [0.056, 0.0082], [0.0578, 0.0096], [0.0562, 0.0104], [0.0418, 0.0052], [0.036, 0.0036], [0.0001, 0.0034]], { mat: 'ceramic', color: 0xf0ebdc, color2: 0xffffff, grad: 0.1 }, 34);
        { const r = (k) => 0.0418 + (0.0562 - 0.0418) * k, y = (k) => 0.0056 + 0.0052 * k; turn(Q, [[r(0.62), y(0.62) + 0.0003], [r(0.82), y(0.82) + 0.0003]].reverse(), { mat: 'ceramic', color: 0x2a5ab8, grad: 0 }, 34); }
        for (let k = 0; k < 11; k++) { const a = k * 2.4 + rnd() * 0.5, r = Math.sqrt(k / 11) * 0.03; nut(Q, Math.cos(a) * r, 0.0095 + (k < 4 ? 0.007 : 0) + rnd() * 0.001, Math.sin(a) * r, rnd() * PI, (rnd() - 0.5) * 0.5, k); }
        for (let k = 0; k < 6; k++) crumb(Q, Math.cos(k * 1.7) * (0.02 + rnd() * 0.024), Math.sin(k * 1.7) * (0.02 + rnd() * 0.024), 0.002 + rnd() * 0.0015, 0xa8442a, 0.004);
      } else { // the napkin, folded once and opened again
        const g = new THREE.PlaneGeometry(0.076, 0.076, 6, 6); g.rotateX(-PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i) / 0.038, Z = p.getZ(i) / 0.038; p.setY(i, 0.0008 + 0.0035 * Math.max(0, 1 - Math.abs(X) * 3) * 0.5 + 0.0045 * Math.pow(Math.max(0, X * 0.5 + Z * 0.5), 3) + 0.0012 * (Math.abs(Z) < 0.05 ? 1 : 0)); } g.computeVertexNormals(); Q.add(g, { pic: 'napkin', mat: 'paper', color: 0xffffff, grad: 0 });
        tube(Q, [[0.03, 0.0042, 0.034], [-0.012, 0.0042, 0.046]], 0.0021, { color: 0x2038a8, grad: 0 }, 7); tube(Q, [[-0.012, 0.0042, 0.046], [-0.0165, 0.0032, 0.0473]], [0.0019, 0.0004], { mat: 'metal', color: 0xc8a040, grad: 0 }, 6); tube(Q, [[0.0305, 0.0042, 0.0338], [0.034, 0.0042, 0.0328]], 0.0023, { color: 0x14226a, grad: 0 }, 7);   // (and the pen)
      }
    });
    shadow(x, z, kind === 'plate' ? 0.14 : 0.1, kind === 'plate' ? 0.14 : 0.1, 0.3, 0.006, kind === 'napkin' ? yaw : 0);
  }
  // a peanut in its shell: two bellies and a waist, a net of ridges
  function nut(Q, x, y, z, ry, rz, k) { const g = turnGeo([[0.0001, -0.0125], [0.0042, -0.0112], [0.0063, -0.0072], [0.0058, -0.0028], [0.0045, 0], [0.0054, 0.003], [0.0058, 0.0066], [0.0038, 0.0106], [0.0001, 0.0122]], 8, 3), b = Q.n; Q.add(g, { x, y, z, rz: PI / 2 + rz, ry, mat: 'paper', color: k % 3 ? 0xdba85a : 0xc88a3e, grad: 0 }); tint(Q, b, (X, Y, Z, i) => (i % 2 ? 0.84 : 1.08)); }
  // ---- crumbs: little chunks lying about (chips, bread), scattered near a spot, never nearer the middle than the ring
  function crumbs(u, v, rad, count) {
    const cols = [0xe8c860, 0xd8a840, 0xc98a3a, 0xf0e0a8, 0x8a5a2c];
    for (let k = 0; k < count; k++) {
      const a = rnd() * TAU, r = Math.sqrt(rnd()) * rad, [cx, cz] = at(u + Math.cos(a) * r, v + Math.sin(a) * r);
      if (Math.hypot(cx, cz) < 0.52 || Math.hypot(cx, cz) > R0 - 0.05) continue;
      crumb(B, cx, cz, 0.0022 + rnd() * 0.0026, cols[Math.floor(rnd() * cols.length)], Y0);
    }
  }

  // ---- the layout: SHARED (shared-layout.js). Every prop has one place tied to the people (beside a seat, or in the gap between two seats), so every
  // screen draws the same things in the same places round the table, each screen turned to its own viewer (the other seats stand on the screen's
  // own arc: thetaOf). Each builder is run in its place's own frame (setAnchor), so it is written once, "right, toward the anchor".
  const LAY = layoutFor(n), thetaOf = (s) => (s === you ? VYA : viewAngle(s, n, you));
  const homeXZ = (id) => { const h = homes(n)[id]; if (!h) return null; const V = Array.from({ length: n }, (_, s) => thetaOf(s)), p = toScreen(h[0], h[1], evenAngles(n), V); return [p.x, p.z]; };
  const PLACED = {}; SPOTS.shots = {}; SPOTS.items = PLACED;
  for (const it of LAY.items) {
    const p = shiftedPlace(it, n, thetaOf, null), rho = p.rho; setAnchor(p.ang);
    const [wx, wz] = at(0, rho);
    PLACED[it.id] = { x: wx, z: wz, ang: p.ang, rho, seat: it.s, kind: it.kind, mode: it.mode };
    switch (it.kind) {
      // (the bottles, glasses, coins, lighters, the bowl, the spinner, the phones and the radio are things, drawn by things.js; here only what stays by them)
      case 'shot': SPOTS.shots[it.s] = [wx, wz]; rings.push([wx + rx * 0.012, wz + rz * 0.012, 0.0245, 0.9, it.s * 2.1]); { const q = at(0.034 * (it.s % 2 ? 1 : -1), rho - 0.016); rings.push([q[0], q[1], 0.0245, 0.5, it.s * 1.3 + 2]); } break;
      case 'cc': seatCoin(0, rho); break;
      case 'scen': scenery(it.pick, 0, rho, 0.35 * (it.s + 1)); break;
      case 'weed': weed(0, rho, 0); crumbs(0, rho, 0.22, 2); break;
      case 'ash': ashtray(0, rho, 1); crumbs(0, rho, 0.18, 2); break;
      case 'bowl': chipsBag(-0.06, rho); SPOTS.seedBowl = null; crumbs(0, rho, 0.3, 3); break;
      case 'chips': chips(0, rho); break;
      case 'keys': keys(0, rho); break;
      case 'bottleA': case 'bottleB': { const p = homeXZ(it.kind) || at(0, rho), a = it.kind === 'bottleA'; mat(p, a); const q = [p[0] + rx * (a ? 0.052 : -0.05) - tx * 0.03, p[1] + rz * (a ? 0.052 : -0.05) - tz * 0.03]; rings.push([q[0], q[1], 0.037, 0.8, a ? 0.4 : 2.6]); break; }   // (its mat lies where the bottle stands at home, src/things/table.js homes)
      case 'chipBlue': case 'chipRed': looseChip(it.kind, 0, rho); break;
      default: break;
    }
  }
  setAnchor(VYA);
  // ---------------------------------------------------------------- the meshes: one for what stays put, one for each prop that moves (its own material, so a hover can glow it)
  { const m = new THREE.Mesh(keep(B.build()), keep(tableMat())); m.name = 'props'; root.add(m); }
  for (const k of Object.keys(GIM)) {
    const e = GIM[k], grp = new THREE.Group(), mat = keep(tableMat()); grp.name = 'gim-' + k; e.mats = [mat]; grp.add(new THREE.Mesh(keep(e.parts.build()), mat));
    grp.position.set(e.ox, e.oy, e.oz); grp.rotation.y = e.yaw; root.add(grp);
    e.group = grp; e.home = { x: e.ox, y: e.oy, z: e.oz, yaw: e.yaw }; e.parts = null;
  }
  SPOTS.gim = GIM;

  // ---------------------------------------------------------------- soft shadows: under the table on the grass, under every prop on the cloth
  {
    const mat = keep(new THREE.MeshBasicMaterial({ map: softTex(), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: true })); mat.userData.contact = 1;
    // on the grass: the table's own shadow (a wide dark pool under it, and a long soft streak away from the key light)
    const pos = [], uv = [], col = [], idx = [];
    const quad = (x, y, z, w, d, op, yaw) => {
      const c = Math.cos(yaw), s = Math.sin(yaw), b = pos.length / 3;
      for (const [qx, qz, qu, qv] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { const lx = qx * w / 2, lz = qz * d / 2; pos.push(x + lx * c + lz * s, y, z - lx * s + lz * c); uv.push(qu, qv); col.push(0, 0, 0, op); }
      idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
    };
    quad(0, 0.012, 0, 2.5, 2.5, 0.78, 0);
    quad(kx * 0.55, 0.012, kz * 0.55, 1.9, 1.5, 0.4, Math.atan2(kx, kz) + PI / 2);
    for (const [x, z, w, d, op, yaw] of decals) quad(x, Y0 + 0.0012, z, w, d, op, yaw);
    // under the deck (the pile's shadows are dynamic, in look.js: an empty cloth has no stain)
    quad(DECK.x + kx * 0.012, Y0 + 0.0012, DECK.z + kz * 0.012, 0.27, 0.21, 0.42, 0);
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 1; root.add(mesh);
  }
  // ---------------------------------------------------------------- the rings where wet glasses and bottles stood: dark, uneven, open where the foot was dry
  {
    const pos = [], col = [], idx = [], S = 40;
    rings.forEach(([x, z, r, wet, gap], k) => {
      if (Math.hypot(x, z) + r > R0 - 0.02) return; const b = pos.length / 3;
      for (let i = 0; i <= S; i++) { const a = i / S * TAU, w = 0.5 + 0.5 * Math.cos(a - gap), t = 0.0011 + 0.0016 * w * (0.7 + 0.3 * Math.sin(a * 5 + k)); for (const [d, o] of [[-3.2, 0], [-0.8, 0.8], [0.6, 1], [1.6, 0]]) { pos.push(x + Math.sin(a) * (r + d * t), Y0 + 0.0008, z + Math.cos(a) * (r + d * t)); col.push(0.05, 0.015, 0.005, o * wet * 0.42 * Math.min(1, w * 1.5 + 0.12)); } }
      for (let i = 0; i < S; i++) for (let j = 0; j < 3; j++) { const p = b + i * 4 + j; idx.push(p, p + 4, p + 1, p + 1, p + 4, p + 5); }
    });
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
    const m = new THREE.Mesh(g, keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }))); m.name = 'rings'; m.renderOrder = 1; root.add(m);
  }
  // ---------------------------------------------------------------- a wisp of smoke off the lit cigarette (polish round): six soft puffs that rise, widen and fade, each on its own clock
  const NP = 7, sPos = new Float32Array(NP * 3), sCol = new Float32Array(NP * 4), sGeo = keep(new THREE.BufferGeometry());
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sGeo.setAttribute('aCol', new THREE.BufferAttribute(sCol, 4)); sGeo.setAttribute('size', new THREE.BufferAttribute(new Float32Array(NP), 1));
  const sMat = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { map: { value: softTex() }, scale: { value: 700 } },
    vertexShader: 'attribute float size; attribute vec4 aCol; varying vec4 vC; uniform float scale; void main() { vC = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D map; varying vec4 vC; void main() { float a = texture2D(map, gl_PointCoord).a * vC.a; if (a < 0.004) discard; gl_FragColor = vec4(vC.rgb, a); }',
  }));
  const smoke = new THREE.Points(sGeo, sMat); smoke.frustumCulled = false; smoke.renderOrder = 3; root.add(smoke);
  let sT = 0, wispK = 1; const sRnd = Array.from({ length: NP }, (_, i) => ({ ph: i / NP, wob: rnd() * TAU, dr: (rnd() - 0.5) * 0.02 }));
  function update(dt) {
    sT += dt;
    // the alert phone: three quick blinks once a minute, ignored the rest of the time (the same on every screen: the clock is the view's)
    // (the phone round: the alert phone's blink is phone-use.js's now, on the thing)
    if (!EMBER) return;
    wispK += ((GIM.blunt && GIM.blunt.hideWisp ? 0 : 1) - wispK) * Math.min(1, dt * 7); // (while the blunt is in his hand the table's wisp goes)
    const sz = sGeo.attributes.size.array, il = Math.hypot(EMBER[0], EMBER[2]) || 1, sIn = [-EMBER[0] / il, -EMBER[2] / il];
    for (let i = 0; i < NP; i++) {
      const r = sRnd[i], age = ((sT * 0.3 + r.ph) % 1);              // 0 at the ember .. 1 gone
      // a thin wisp, kept low (the props round, after the lead's note: it must never cloud a face or a hand): it rises 0.13 m, drifts
      // toward the middle of the table (away from whoever sits behind the ashtray), thins as it goes and is gone before it is big
      const h = age * 0.13, w = Math.sin(sT * 1.3 + r.wob + age * 5) * 0.01 * age + r.dr * age, dr = age * age * 0.07;
      sPos[i * 3] = EMBER[0] + w + sIn[0] * dr; sPos[i * 3 + 1] = EMBER[1] + h; sPos[i * 3 + 2] = EMBER[2] + Math.cos(sT * 0.9 + r.wob) * 0.006 * age + sIn[1] * dr;
      sz[i] = 0.026 + age * 0.045;
      const a = Math.min(1, age * 6) * Math.pow(1 - age, 1.4) * 0.7 * wispK;
      sCol[i * 4] = 0.88; sCol[i * 4 + 1] = 0.9; sCol[i * 4 + 2] = 0.95; sCol[i * 4 + 3] = a;
    }
    sGeo.attributes.position.needsUpdate = true; sGeo.attributes.aCol.needsUpdate = true; sGeo.attributes.size.needsUpdate = true;
  }
  update(0);
  return { dispose() { for (const o of own) if (o && o.dispose) o.dispose(); if (SPOTS.gim === GIM) SPOTS.gim = null; }, keyDir: [kx, kz], update, gim: GIM };
}
