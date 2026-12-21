// The twelve as meshes. A body is ONE skinned mesh (merged shapes, vertex colours; bones: body,
// pelvis, chest, neck, head) built on the very ellipsoids the rig collides with (rig.js makeBuild), so
// what the check measures is what is drawn. Arms are tubes rebuilt in place each frame (people.js);
// hands are mitten shapes; the face parts (eyes, lids, brows, mouths) ride the head.

import { gardenChair } from './table-chair.js';
import * as THREE from 'three';
import { Mesher, markShared } from './gfx.js';
import { SEAT_Y } from './rig.js';
import { bakeHand } from './youarm.js';
import { FAB_OF } from './fabric.js';

const PI = Math.PI, TAU = PI * 2;
const WHITE = 0xf4f2ec, DARK = 0x1a1414;
const clampN = (v, a, b) => (v < a ? a : v > b ? b : v);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// a point on an ellipsoid's surface (centre c, radii r) in the direction (dx, dy, dz) from its centre
export function onEll(c, r, dx, dy, dz, push = 0) {
  const l = Math.hypot(dx / r.x, dy / r.y, dz / r.z) || 1;
  const k = 1 / l;
  const n = new THREE.Vector3(dx / (r.x * r.x), dy / (r.y * r.y), dz / (r.z * r.z)).normalize();
  return new THREE.Vector3(c.x + dx * k + n.x * push, c.y + dy * k + n.y * push, c.z + dz * k + n.z * push);
}

// ------------------------------------------------------------------------------------------------
// outfits and heads: what makes each one themselves
const LOOK = {
  zoki: { pants: 0x3a3530, shoes: 0x2a1c14, sleeve: 0.42, collar: 'polo', collarCol: 0x3a5a9a, hair: 'horseshoe', tache: 'big', brow: 1.5 },
  mica: { pants: 0x5a4a6a, shoes: 0x6a2a3a, sleeve: 1.0, collar: 'blouse', hair: 'perm', glasses: 'huge', pearls: true, brow: 0.9, lips: 0xc23a5a, cheeks: true },
  gaga: { pants: 0x1e2a44, shoes: WHITE, sleeve: 1.0, stripes: true, collar: 'zip', hair: 'mullet', chain: true, brow: 1.1, stubble: true },
  baja: { pants: 0x4a5468, shoes: 0x3a3a3a, sleeve: 0.38, collar: 'crew', hair: 'buzz', brow: 1.0, stubble: true },
  cica: { pants: 0x2a2a30, shoes: 0x1a1a1a, sleeve: 1.0, collar: 'blazer', lapel: 0xb8880e, hair: 'bun', brow: 0.85, sharp: true, lips: 0xb8202e, earring: 'stud' },
  laki: { pants: 0x3e5a8a, shoes: 0xe8e8e0, sleeve: 1.0, collar: 'hood', hair: 'capback', capCol: 0xe0602a, brow: 1.0, freckles: true },
  profa: { pants: 0x4a4038, shoes: 0x3a2618, sleeve: 0.95, sleeveCol: 0xf0eee6, collar: 'vest', tie: 0x8a1c2a, hair: 'parting', glasses: 'square', brow: 1.1 },
  kum: { pants: 0x2a1e30, shoes: 0x1a1210, sleeve: 1.0, collar: 'suit', lapel: 0x4e1e5e, flower: true, hair: 'slick', brow: 1.3, redface: true },
  seka: { pants: 0x2a2a34, shoes: 0x1a1a1a, sleeve: 1.0, collar: 'denim', hair: 'beanie', beanie: 0xf07a1e, hoops: true, brow: 1.0, lips: 0x8a3a3a },
  deda: { pants: 0x5a5040, shoes: 0x2a1a10, sleeve: 1.0, collar: 'cardigan', hair: 'flatcap', capCol: 0x6a5a48, tache: 'white', brow: 1.3, bigEars: true },
  zile: { pants: 0x1a1a22, shoes: 0x101010, sleeve: 0.4, collar: 'band', hair: 'long', brow: 1.0, bands: true },
  sef: { pants: 0x2a2a2a, shoes: 0x1a1a1a, sleeve: 1.0, collar: 'chef', apron: true, hair: 'toque', tache: 'thin', brow: 1.0, kerchief: 0xc8202a },
};
export function lookOf(id) { return LOOK[id] || LOOK.zoki; }

// ------------------------------------------------------------------------------------------------
// the body: one skinned geometry. Bones: 0 body (legs), 1 pelvis, 2 chest, 3 neck, 4 head.
export function buildBody(spec, B) {
  const L = lookOf(spec.id), m = new Mesher();
  // (polish round) every vertex says what it is made of (fabric.js): the body's uv.x is a material code the shader reads
  const add0 = m.add.bind(m); m.code = 0;
  m.add = (geo, o) => { const n0 = m.n; add0(geo, o); const c = o && o.fab != null ? o.fab : m.code; for (let i = n0; i < m.n; i++) { m.uv[i * 2] = c; m.uv[i * 2 + 1] = 0; } return m; };
  const FSHIRT = FAB_OF[L.collar] ?? 1, FPANTS = L.collar === 'blazer' || L.collar === 'suit' || L.collar === 'vest' || L.collar === 'chef' ? 4 : 2;
  const shirt = spec.shirt, skin = L.redface ? 0xe48270 : spec.skin, hairC = spec.hair;
  const hip = B.hipY, cj = hip + B.l1; // the chest joint, body frame
  const nb = new THREE.Vector3(B.neckBase.x, cj + B.neckBase.y, B.neckBase.z), hp = nb.y + B.neck; // neck base, head pivot
  const torso = (x, y, z) => [1, 2, sm(cj - 0.07, cj + 0.05, y)];
  const neckW = (x, y, z) => { const t = (y - nb.y) / Math.max(0.01, B.neck); return t < 0.5 ? [2, 3, sm(0, 0.5, t)] : [3, 4, sm(0.5, 1.0, t)]; };
  const P = (o, skin) => ({ ...o, skin });
  // ---- legs, seated (bone 0): a thigh along the chair seat, a knee, a shin down to a shoe on the grass
  const tr = clampN(B.bellyR.x * 0.36, 0.058, 0.1), lx = Math.max(tr + 0.012, B.bellyR.x * 0.5);
  m.code = FPANTS;
  const feet = [];   // the middle of each shoe on the floor, body frame [x, z]
  for (const sx of [-1, 1]) {
    const hipP = [sx * lx, SEAT_Y + tr * 0.95, -0.06], knee = [sx * (lx + 0.012), SEAT_Y + tr * 0.9, 0.36 + B.belly * 0.25], ankle = [sx * (lx + 0.02), 0.11, knee[2] + 0.06];
    m.rod(hipP, knee, tr, { color: L.pants, seg: 12, bone: 0 });
    m.sphere(tr * 1.0, { x: knee[0], y: knee[1], z: knee[2], color: L.pants, bone: 0 }, 12, 8);
    m.add(new THREE.CylinderGeometry(tr * 0.78, tr * 0.68, 1, 12), { x: (knee[0] + ankle[0]) / 2, y: (knee[1] + ankle[1]) / 2, z: (knee[2] + ankle[2]) / 2, sy: Math.hypot(knee[1] - ankle[1], knee[2] - ankle[2]), rx: Math.atan2(ankle[2] - knee[2], knee[1] - ankle[1]), color: L.pants, bone: 0 });
    m.cyl(tr * 0.72, tr * 0.72, 0.03, 12, { x: ankle[0], y: ankle[1] + 0.01, z: ankle[2], color: new THREE.Color(L.pants).multiplyScalar(0.8), grad: 0, bone: 0 });
    // the shoe: a rounded toe, a heel, a sole
    m.code = 6;
    m.sphere(1, { x: ankle[0], y: 0.055, z: ankle[2] + 0.07, sx: 0.06, sy: 0.05, sz: 0.13, color: L.shoes, grad: 0.25, bone: 0 }, 12, 8);
    // (the fixes round, 21 Dec) the sole hugs the shoe: a flat rounded slab just under it, no wider or longer (it was a 25 cm dark box with hard
    // corners that read as a square on the grass); the soft round shadow under it is look.js's (contactPass, `feet`)
    m.sphere(1, { x: ankle[0], y: 0.011, z: ankle[2] + 0.07, sx: 0.05, sy: 0.011, sz: 0.118, color: new THREE.Color(L.shoes).multiplyScalar(0.55), grad: 0, bone: 0 }, 12, 6);
    feet.push([ankle[0], ankle[2] + 0.07]);
    m.code = FPANTS;
  }
  // ---- the seat of the trousers and the belly (pelvis), the shirt over it
  m.code = FPANTS;
  m.sphere(1, { x: 0, y: SEAT_Y + 0.085, z: -0.06, sx: Math.max(B.bellyR.x * 0.92, lx + tr * 0.9), sy: 0.09, sz: 0.15, color: L.pants, grad: 0.2, bone: 1 }, 18, 10);
  m.code = FSHIRT;
  m.sphere(1, P({ x: B.bellyC.x, y: hip + B.bellyC.y, z: B.bellyC.z, sx: B.bellyR.x, sy: B.bellyR.y, sz: B.bellyR.z, color: L.apron ? 0xf4f2ec : shirt, grad: 0.18 }, torso), 22, 16);
  // a belt / waistband
  m.torus(1, 0.018, P({ fab: 6, x: 0, y: hip + 0.0, z: B.bellyC.z * 0.6, rx: PI / 2, sx: B.bellyR.x * 0.98, sy: B.bellyR.z * 0.96 + 0.01, color: L.collar === 'band' ? 0x2a2a2a : 0x3a2a20, grad: 0 }, torso), 6, 28);
  // ---- the chest
  const cc = new THREE.Vector3(B.chestC.x, cj + B.chestC.y, B.chestC.z), cr = B.chestR;
  m.sphere(1, P({ x: cc.x, y: cc.y, z: cc.z, sx: cr.x, sy: cr.y, sz: cr.z, color: shirt, grad: 0.15 }, torso), 22, 16);
  // the shoulder line: one smooth yoke across the top of the chest; its round ends are the shoulder
  // caps, and the sleeves run on out of them (the arm tubes start at the joint inside each end)
  m.capsule(B.armR * 1.02, B.shW * 2 - B.armR * 0.6, { x: 0, y: cj + B.shY, z: B.shZ, rz: PI / 2, color: L.sleeveCol || shirt, grad: 0.08, bone: 2 }, 6, 14);
  // the slope from the neck down to each shoulder
  for (const sx of [-1, 1]) m.rod([sx * 0.03, cj + B.l2 * 0.9, B.shZ - 0.01], [sx * B.shW * 0.8, cj + B.shY + B.armR * 0.3, B.shZ], B.armR * 1.15 + 0.012, { color: shirt, grad: 0.05, seg: 10, bone: 2 });
  // ---- the neck
  m.code = 0;
  const nr = 0.036 + B.headR * 0.16 + (spec.id === 'baja' ? 0.02 : 0);
  m.cyl(nr, nr * 1.12, B.neck + 0.05, 14, P({ x: nb.x, y: nb.y + B.neck / 2 - 0.005, z: nb.z, color: skin, grad: 0.3 }, neckW));
  // ---- outfit details on the chest (bone 2)
  m.code = FSHIRT;
  outfit(m, spec, B, L, cj, cc, cr, nb, shirt, skin);
  // ---- the head (bone 4): built in the body frame at the head pivot
  m.code = 0;
  head(m, spec, B, L, new THREE.Vector3(0, hp, nb.z), skin, hairC);
  // (polish round) the head's shadow on the neck and shoulders, baked into the colours: a soft occlusion under the chin and the jaw
  { const hc = new THREE.Vector3(B.headC.x + 0, hp + B.headC.y, nb.z + B.headC.z), hr = B.headR3;
    for (let i = 0; i < m.n; i++) {
      if (m.si[i * 4] === 4) continue; // (the head itself)
      const dx = (m.pos[i * 3] - hc.x) / (hr.x * 1.5), dy = (m.pos[i * 3 + 1] - hc.y) / (hr.y * 1.6), dz = (m.pos[i * 3 + 2] - hc.z) / (hr.z * 1.5);
      const d = Math.hypot(dx, dy, dz); if (d > 1.9) continue;
      const k = 1 - 0.26 * (1 - sm(0.75, 1.9, d)) * (dy < 0 ? 1 : 0.0);
      m.col[i * 3] *= k; m.col[i * 3 + 1] *= k; m.col[i * 3 + 2] *= k * 1.02;
    } }
  // (polish round) the creases a seated man's shirt makes across the belly: two soft slanting folds, baked into the colours
  for (let i = 0; i < m.n; i++) {
    if (m.uv[i * 2] !== FSHIRT || m.si[i * 4] === 4) continue;
    const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2];
    if (z < B.bellyC.z * 0.5) continue;
    const sh = Math.sin(x * 38) * 0.008 + x * 0.12;
    const f1 = Math.exp(-(((y - (cj - 0.055 + sh)) / 0.014) ** 2)), f2 = Math.exp(-(((y - (cj - 0.115 - sh * 0.8)) / 0.012) ** 2));
    const k = 1 - 0.13 * f1 - 0.09 * f2;
    m.col[i * 3] *= k; m.col[i * 3 + 1] *= k; m.col[i * 3 + 2] *= k;
  }
  const g = m.build();
  // the bones' bind matrices (body frame)
  const bind = [
    new THREE.Matrix4(),
    new THREE.Matrix4().makeTranslation(0, hip, 0),
    new THREE.Matrix4().makeTranslation(0, cj, 0),
    new THREE.Matrix4().makeTranslation(nb.x, nb.y, nb.z),
    new THREE.Matrix4().makeTranslation(nb.x, hp, nb.z),
  ];
  return { geo: g, bind, headPivot: new THREE.Vector3(nb.x, hp, nb.z), feet };
}

function chestPt(B, cc, cr, dx, dy, dz, push = 0) { return onEll(cc, cr, dx, dy, dz, push); }

function outfit(m, spec, B, L, cj, cc, cr, nb, shirt, skin) {
  const C = (o) => ({ ...o, bone: 2 });
  const front = (dx, dy, push = 0.004) => chestPt(B, cc, cr, dx, dy, 1, push);
  const darker = (c, k) => new THREE.Color(c).multiplyScalar(k);
  const neckR = 0.036 + B.headR * 0.16 + (spec.id === 'baja' ? 0.02 : 0);
  switch (L.collar) {
    case 'polo': {
      for (const sx of [-1, 1]) m.box(0.075, 0.018, 0.05, C({ x: sx * 0.045, y: nb.y - 0.012, z: nb.z + neckR * 0.7, ry: -sx * 0.55, rz: sx * 0.35, color: L.collarCol, grad: 0 }));
      m.torus(neckR * 1.05, 0.012, C({ x: nb.x, y: nb.y - 0.01, z: nb.z, rx: PI / 2 - 0.25, color: L.collarCol, grad: 0 }), 5, 16);
      const p = front(0, 0.42); m.box(0.03, 0.07, 0.008, C({ x: p.x, y: p.y - 0.01, z: p.z, rx: -0.3, color: darker(shirt, 0.8), grad: 0 }));
      for (const k of [0, 1]) { const q = front(0, 0.5 - k * 0.12, 0.009); m.sphere(0.006, C({ fab: 6, x: q.x, y: q.y, z: q.z, color: WHITE, grad: 0 }), 6, 4); }
      break;
    }
    case 'blouse': { // a cardigan (open at the front, buttons) over a white blouse collar, pearls
      const p = front(0, 0.25, 0.006); m.box(0.07, cr.y * 1.1, 0.01, C({ x: p.x, y: p.y + 0.02, z: p.z - 0.004, rx: -0.25, color: 0xf8f4ee, grad: 0 }));
      for (const sx of [-1, 1]) m.box(0.05, 0.03, 0.04, C({ x: sx * 0.04, y: nb.y - 0.005, z: nb.z + neckR * 0.85, ry: -sx * 0.6, rz: sx * 0.25, color: 0xf8f4ee, grad: 0 }));
      for (let k = 0; k < 4; k++) { const q = front(-0.05, 0.45 - k * 0.22, 0.008); m.sphere(0.009, C({ fab: 6, x: q.x, y: q.y, z: q.z, color: 0xf0d0e0, grad: 0 }), 6, 4); }
      for (let k = 0; k < 13; k++) { const a = PI * 0.15 + (k / 12) * PI * 0.7; m.sphere(0.0085, C({ fab: 6, x: Math.cos(a) * neckR * 1.25, y: nb.y - 0.015 - Math.sin(a) * 0.035, z: nb.z + Math.sin(a) * neckR * 1.25, color: 0xfaf6ec, grad: 0 }), 6, 4); }
      break;
    }
    case 'zip': { // tracksuit: zip and a high collar
      const p = front(0, 0.1, 0.006); m.box(0.012, cr.y * 1.5, 0.008, C({ x: p.x, y: p.y + 0.02, z: p.z, rx: -0.15, color: 0xdedede, grad: 0 }));
      m.cyl(neckR * 1.18, neckR * 1.28, 0.05, 14, C({ x: nb.x, y: nb.y + 0.0, z: nb.z, color: shirt, grad: 0.1 }));

      break;
    }
    case 'crew': m.torus(neckR * 1.1, 0.012, C({ x: nb.x, y: nb.y - 0.012, z: nb.z, rx: PI / 2 - 0.2, color: darker(shirt, 0.75), grad: 0 }), 5, 16); break;
    case 'blazer': case 'suit': { // lapels over a white shirt
      const p = front(0, 0.3, 0.006); m.box(0.08, cr.y * 0.9, 0.01, C({ x: p.x, y: p.y + 0.02, z: p.z - 0.004, rx: -0.3, color: 0xf8f6f0, grad: 0 }));
      for (const sx of [-1, 1]) { const q = front(sx * 0.32, 0.32, 0.01); m.box(0.035, cr.y * 0.95, 0.012, C({ x: q.x, y: q.y, z: q.z, rz: sx * 0.32, ry: sx * 0.3, rx: -0.25, color: L.lapel, grad: 0 })); }
      if (L.collar === 'suit') { const t = front(0, 0.2, 0.012); m.box(0.025, cr.y * 0.8, 0.008, C({ x: t.x, y: t.y, z: t.z, rx: -0.28, color: 0x2a2a3a, grad: 0 })); }
      for (let k = 0; k < 2; k++) { const q = front(0.02, -0.25 - k * 0.25, 0.012); m.sphere(0.009, C({ fab: 6, x: q.x, y: q.y, z: q.z, color: 0x1a1a1a, grad: 0 }), 6, 4); }
      if (L.flower) { const q = front(0.5, 0.45, 0.02); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; m.sphere(0.014, C({ fab: 6, x: q.x + Math.cos(a) * 0.014, y: q.y + Math.sin(a) * 0.014, z: q.z + 0.004, color: 0xe01a2e, grad: 0 }), 6, 4); } m.sphere(0.011, C({ fab: 6, x: q.x, y: q.y, z: q.z + 0.01, color: 0xffd23a, grad: 0 }), 6, 4); m.box(0.006, 0.04, 0.006, C({ x: q.x - 0.004, y: q.y - 0.03, z: q.z, rz: 0.3, color: 0x2a7a2a, grad: 0 })); }
      if (L.earring) { /* head */ }
      break;
    }
    case 'hood': { // a hoodie: the hood down behind the neck, drawstrings, a front pocket
      m.torus(neckR * 1.55, 0.035, C({ x: nb.x, y: nb.y + 0.0, z: nb.z - 0.025, rx: PI / 2 + 0.35, color: darker(shirt, 0.88), grad: 0.1 }), 8, 18);
      for (const sx of [-1, 1]) { const q = front(sx * 0.12, 0.5, 0.01); m.cyl(0.004, 0.004, 0.11, 4, C({ x: q.x, y: q.y - 0.05, z: q.z + 0.005, color: WHITE, grad: 0 })); }
      const p = front(0, -0.5, 0.002); m.sphere(1, C({ x: p.x, y: p.y, z: p.z, sx: 0.092, sy: 0.034, sz: 0.019, rx: 0.25, color: darker(shirt, 0.88), grad: 0 }), 12, 8); // (polish round: a kangaroo pocket that follows the belly, its ends sunk in, no longer a flat shelf)
      break;
    }
    case 'vest': { // white shirt, grey vest, a tie
      const p = front(0, 0.3, 0.006); m.box(0.1, cr.y * 0.95, 0.01, C({ x: p.x, y: p.y + 0.03, z: p.z - 0.004, rx: -0.3, color: 0xf4f2ea, grad: 0 }));
      const t = front(0, 0.15, 0.014); m.box(0.03, cr.y * 1.0, 0.008, C({ x: t.x, y: t.y, z: t.z, rx: -0.2, color: L.tie, grad: 0 }));
      m.box(0.034, 0.024, 0.02, C({ x: nb.x, y: nb.y - 0.025, z: nb.z + neckR * 1.0, color: L.tie, grad: 0 }));
      for (const sx of [-1, 1]) m.box(0.04, 0.025, 0.035, C({ x: sx * 0.035, y: nb.y - 0.008, z: nb.z + neckR * 0.85, ry: -sx * 0.6, rz: sx * 0.3, color: 0xf4f2ea, grad: 0 }));
      for (let k = 0; k < 3; k++) { const q = front(0.13, -0.05 - k * 0.22, 0.01); m.sphere(0.008, C({ fab: 6, x: q.x, y: q.y, z: q.z, color: 0x3a3a3a, grad: 0 }), 6, 4); }
      const pen = front(0.55, 0.3, 0.012); m.cyl(0.005, 0.005, 0.07, 5, C({ x: pen.x, y: pen.y, z: pen.z, color: 0x2a4aa0, grad: 0 }));
      break;
    }
    case 'denim': { // denim jacket: collar, chest pockets with flaps, buttons
      for (const sx of [-1, 1]) { m.box(0.07, 0.035, 0.05, C({ x: sx * 0.055, y: nb.y - 0.01, z: nb.z + neckR * 0.7, ry: -sx * 0.5, rz: sx * 0.35, color: darker(shirt, 0.85), grad: 0 })); const q = front(sx * 0.45, 0.25, 0.01); m.box(0.06, 0.018, 0.012, C({ x: q.x, y: q.y, z: q.z, ry: sx * 0.35, color: darker(shirt, 0.8), grad: 0 })); m.sphere(0.006, C({ fab: 6, x: q.x, y: q.y - 0.01, z: q.z + 0.008, color: 0xc8a050, grad: 0 }), 6, 4); }
      // (fix round) the jacket buttoned up over a white tee: only the tee's round neck shows (below, NECKRING).
      // There was a flat dark box on the chest here, which read as a black phone stuck on her shirt.
      for (let k = 0; k < 3; k++) { const q = front(-0.04, -0.05 - k * 0.22, 0.01); m.sphere(0.007, C({ fab: 6, x: q.x, y: q.y, z: q.z, color: 0xc8a050, grad: 0 }), 6, 4); }
      break;
    }
    case 'cardigan': { // brown cardigan over a white shirt, big buttons
      const p = front(0, 0.25, 0.006); m.box(0.07, cr.y * 1.1, 0.01, C({ x: p.x, y: p.y + 0.02, z: p.z - 0.004, rx: -0.28, color: 0xece6d8, grad: 0 }));
      for (const sx of [-1, 1]) m.box(0.04, 0.025, 0.035, C({ x: sx * 0.035, y: nb.y - 0.008, z: nb.z + neckR * 0.85, ry: -sx * 0.6, rz: sx * 0.3, color: 0xece6d8, grad: 0 }));
      for (let k = 0; k < 4; k++) { const q = front(-0.06, 0.15 - k * 0.22, 0.01); m.sphere(0.011, C({ fab: 6, x: q.x, y: q.y, z: q.z, color: 0x4a3018, grad: 0 }), 6, 4); }
      for (const sx of [-1, 1]) { const q = front(sx * 0.45, -0.45, 0.008); m.box(0.07, 0.06, 0.01, C({ x: q.x, y: q.y, z: q.z, ry: sx * 0.35, color: darker(shirt, 0.85), grad: 0 })); }
      break;
    }
    case 'band': { // black band tee with a white print (a skull and bolts)
      m.torus(neckR * 1.08, 0.01, C({ x: nb.x, y: nb.y - 0.012, z: nb.z, rx: PI / 2 - 0.2, color: 0x3a3a44, grad: 0 }), 5, 16);
      const q = front(0, 0.05, 0.006);
      m.sphere(0.04, C({ x: q.x, y: q.y + 0.01, z: q.z, sz: 0.25, color: 0xe8e8e0, grad: 0 }), 10, 8);
      m.box(0.045, 0.022, 0.01, C({ x: q.x, y: q.y - 0.03, z: q.z - 0.002, color: 0xe8e8e0, grad: 0 }));
      for (const sx of [-1, 1]) m.sphere(0.011, C({ fab: 6, x: q.x + sx * 0.016, y: q.y + 0.012, z: q.z + 0.008, sz: 0.4, color: 0x22222a, grad: 0 }), 6, 4);
      for (const sx of [-1, 1]) { m.box(0.012, 0.07, 0.008, C({ x: q.x + sx * 0.07, y: q.y + 0.0, z: q.z - 0.01, rz: sx * 0.5, ry: sx * 0.3, color: 0xd02a2a, grad: 0 })); }
      const t = front(0, 0.45, 0.006); m.box(0.14, 0.025, 0.008, C({ x: t.x, y: t.y, z: t.z, rx: -0.3, color: 0xd02a2a, grad: 0 }));
      break;
    }
    case 'chef': { // white double-breasted chef's jacket, red kerchief, a striped apron
      m.cyl(neckR * 1.15, neckR * 1.22, 0.04, 14, C({ x: nb.x, y: nb.y, z: nb.z, color: 0xf8f8f4, grad: 0 }));
      const kq = front(0, 0.62, 0.01); m.cone(0.035, 0.06, 6, C({ x: kq.x, y: kq.y - 0.02, z: kq.z + 0.01, rx: PI, color: L.kerchief, grad: 0 }));
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const q = front(sx * 0.32, 0.25 - k * 0.24, 0.01); m.sphere(0.008, C({ fab: 6, x: q.x, y: q.y, z: q.z, color: 0x2a2a2a, grad: 0 }), 6, 4); }
      break;
    }
  }
  // (fix round) the neck's foot: a soft round collar where the neck goes into the clothes, for the outfits that had
  // none (the neck's cylinder met the chest and the shoulder slopes in a saw-toothed line)
  const NECKRING = { blouse: 0xf8f4ee, blazer: 0xf6f3ea, suit: 0xf6f3ea, vest: 0xf4f2ea, cardigan: 0xece6d8, denim: 0xeeeae0 };
  if (NECKRING[L.collar] != null) m.torus(neckR * 1.04, 0.013, C({ fab: 0, x: nb.x, y: nb.y - 0.008, z: nb.z + 0.002, rx: PI / 2 - 0.22, color: NECKRING[L.collar], grad: 0 }), 8, 22);
  // (polish round) small things that say who they are
  if (spec.id === 'baja') { // (polish round) a flat screen-print on the green tee: an outlined disc with a bolt, off to one side of the chest so the cards in his hand do not hide it
    const q = front(-0.28, 0.6, 0.003), nx = q.x - cc.x, nz = q.z - cc.z, yaw = Math.atan2(nx, nz), tilt = -0.12;
    const D = (rad, col, dz, h = 0.0024) => m.cyl(rad, rad, h, 22, C({ fab: 1, x: q.x + Math.sin(yaw) * dz, y: q.y, z: q.z + Math.cos(yaw) * dz, ry: yaw, rx: PI / 2 + tilt, color: col, grad: 0 }));
    D(0.052, 0x174a18, 0); D(0.044, 0xfaf0c4, 0.0012);
    const bolt = (dx, dy, w, h, rz, dz) => m.box(w, h, 0.0016, C({ fab: 1, x: q.x + Math.cos(yaw) * dx + Math.sin(yaw) * dz, y: q.y + dy, z: q.z - Math.sin(yaw) * dx + Math.cos(yaw) * dz, ry: yaw, rx: tilt, rz, color: 0x1f6a24, grad: 0 }));
    bolt(0.006, 0.014, 0.014, 0.034, 0.5, 0.0028); bolt(-0.006, -0.014, 0.014, 0.034, 0.5, 0.0028); bolt(0, 0, 0.026, 0.008, 0, 0.0028);
  }
  if (spec.id === 'gaga') for (const sx of [-1, 1]) { // the white tracksuit stripes down his chest
    const q = front(sx * 0.62, -0.05, 0.007);
    m.box(0.011, cr.y * 1.25, 0.005, C({ fab: 7, x: q.x, y: q.y, z: q.z, ry: Math.atan2(q.x - cc.x, q.z - cc.z), color: 0xf4f4f0, grad: 0 }));
  }
  if (spec.id === 'kum') { const q = front(-0.52, 0.3, 0.013); m.box(0.036, 0.024, 0.006, C({ x: q.x, y: q.y, z: q.z, rx: -0.3, rz: -0.1, color: 0xf8f4ee, grad: 0 })); m.box(0.022, 0.012, 0.007, C({ x: q.x + 0.004, y: q.y + 0.011, z: q.z + 0.001, rx: -0.3, rz: 0.6, color: 0xf8f4ee, grad: 0 })); } // a pocket square
  // the apron (chef): stripes on the belly front (pelvis bone, rides the belly)
  if (L.apron) {
    const bc = new THREE.Vector3(B.bellyC.x, B.hipY + B.bellyC.y, B.bellyC.z);
    for (let k = -3; k <= 3; k++) {
      const q = onEll(bc, B.bellyR, k * 0.1, 0.3, 1, 0.003);
      m.box(0.012, B.bellyR.y * 1.1, 0.006, { x: q.x, y: q.y - 0.05, z: q.z, ry: Math.atan2(q.x - bc.x, q.z - bc.z), color: 0x2a4a8a, grad: 0, skin: (x, y, z) => [1, 2, sm(B.hipY + B.l1 - 0.07, B.hipY + B.l1 + 0.05, y)] });
    }
  }
  if (L.chain) { // gold chain (Gaga)
    for (let k = 0; k < 16; k++) { const a = PI * 0.08 + (k / 15) * PI * 0.84; m.torus(0.009, 0.003, C({ fab: 6, x: Math.cos(a) * neckR * 1.4, y: nb.y - 0.03 - Math.sin(a) * 0.06, z: nb.z + Math.sin(a) * neckR * 1.5, ry: a, color: 0xf2c230, grad: 0 }), 4, 6); }
    const q = front(0, 0.62, 0.02); m.sphere(0.016, C({ fab: 6, x: q.x, y: q.y - 0.01, z: q.z, sz: 0.5, color: 0xf2c230, grad: 0 }), 8, 6);
  }
}

// ------------------------------------------------------------------------------------------------
// (the face artist's lines) Noses, each his own: y where the tip sits (share of the head's half height), r the
// tip's size (share of the head's radius), w / h its width and height, len a bridge running up between the
// eyes, out how far it sticks out, wing the nostrils, up an upturned tip, tint a red or weathered tip.
const NOSE = {
  zoki: { y: -0.33, r: 0.185, w: 1.25, h: 0.85, len: 0.3, wing: 0.6 },
  mica: { y: -0.3, r: 0.115, w: 1.0, h: 0.9, len: 0, wing: 0 },
  gaga: { y: -0.33, r: 0.145, w: 0.9, h: 1.05, len: 0.42, out: 0.55, wing: 0.5 },
  baja: { y: -0.3, r: 0.16, w: 1.15, h: 0.85, len: 0, wing: 0.5 },
  cica: { y: -0.31, r: 0.1, w: 0.8, h: 1.0, len: 0.4, out: 0.6, wing: 0 },
  laki: { y: -0.29, r: 0.12, w: 1.0, h: 0.95, len: 0.15, up: 1, wing: 0.4 },
  profa: { y: -0.34, r: 0.125, w: 0.82, h: 1.1, len: 0.5, out: 0.55, wing: 0.3 },
  kum: { y: -0.33, r: 0.21, w: 1.15, h: 0.95, len: 0.2, wing: 0.6, tint: 0xe2503e },
  seka: { y: -0.31, r: 0.115, w: 0.95, h: 0.9, len: 0.2, wing: 0.35 },
  deda: { y: -0.36, r: 0.2, w: 1.05, h: 1.15, len: 0.35, wing: 0.55, tint: 0xd47a66 },
  zile: { y: -0.33, r: 0.12, w: 0.8, h: 1.15, len: 0.45, out: 0.55, wing: 0.3 },
  sef: { y: -0.32, r: 0.155, w: 1.0, h: 1.0, len: 0.35, wing: 0.5 },
};
function noseOf(m, H, S, R, id, skin) {
  const N = NOSE[id] || NOSE.sef, nr = R * N.r, out = N.out ?? 0.4;
  const base = new THREE.Color(skin).multiplyScalar(0.95), tipC = N.tint ? base.clone().lerp(new THREE.Color(N.tint), 0.55) : base;
  const t = S(0, N.y, 1, 0); t.z += nr * out; t.y += (N.up || 0) * nr * 0.25;
  if (N.len) { // the bridge: from between the eyes down to the tip, sunk in the face at its top
    const b = S(0, N.y + N.len, 1, -nr * 0.35), br = nr * 0.5 * Math.min(1, N.w);
    m.rod([b.x, b.y, b.z], [t.x, t.y + nr * 0.15, t.z - nr * 0.1], br, H({ color: base, grad: 0.04, seg: 8 }));
    m.sphere(br, H({ x: b.x, y: b.y, z: b.z, color: base, grad: 0 }), 8, 6);
  }
  m.sphere(nr, H({ x: t.x, y: t.y, z: t.z, sx: N.w, sy: N.h, color: tipC, grad: 0.1 }), 12, 9);
  if (N.wing) for (const sx of [-1, 1]) m.sphere(nr * 0.52 * N.wing + nr * 0.12, H({ x: t.x + sx * nr * N.w * 0.72, y: t.y - nr * N.h * 0.3, z: t.z - nr * 0.45, color: base, grad: 0.08 }), 8, 6);
}
// Stubble: a soft blue-grey shadow over the jaw, the chin and the upper lip, laid into the head's own vertex
// colours (the head is the last n0.. vertices added). faces.js shades the dropped jaw the same way.
export const STUBBLE = { color: 0x3a4152, k: 0.42 };
function stubbleShade(m, n0, c, r) {
  const st = new THREE.Color(STUBBLE.color);
  for (let i = n0; i < m.n; i++) {
    const dy = (m.pos[i * 3 + 1] - c.y) / r.y, dz = (m.pos[i * 3 + 2] - c.z) / r.z;
    const k = sm(-0.16, -0.5, dy) * sm(-0.5, 0.1, dz) * STUBBLE.k;
    for (let j = 0; j < 3; j++) m.col[i * 3 + j] += ((j === 0 ? st.r : j === 1 ? st.g : st.b) - m.col[i * 3 + j]) * k;
  }
}

// ------------------------------------------------------------------------------------------------
function head(m, spec, B, L, hp, skin, hairC) {
  const H = (o) => ({ ...o, bone: 4 });
  const c = new THREE.Vector3(hp.x + B.headC.x, hp.y + B.headC.y, hp.z + B.headC.z), r = B.headR3, R = B.headR;
  const S = (dx, dy, dz, push = 0) => onEll(c, r, dx, dy, dz, push);
  const n0 = m.n;
  m.sphere(1, H({ x: c.x, y: c.y, z: c.z, sx: r.x, sy: r.y, sz: r.z, color: skin, grad: 0.12 }), L.stubble ? 32 : 22, L.stubble ? 24 : 16);
  if (L.stubble) stubbleShade(m, n0, c, r); // (the face artist) a soft shadow in the head's own colours, not dots
  // ears
  const ear = L.bigEars ? 1.35 : 1;
  for (const sx of [-1, 1]) { const q = S(sx, 0.0, -0.05, -0.01); m.sphere(R * 0.24 * ear, H({ x: q.x, y: q.y, z: q.z, sx: 0.5, sy: 1, sz: 0.8, color: skin, grad: 0.05 }), 10, 8); }
  // the nose: each his own (the face artist; NOSE below)
  noseOf(m, H, S, R, spec.id, skin);
  // (polish round: freckles across the cheeks, no longer under the eyes where they read as tears)
  if (L.freckles) for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { const q = S(sx * (0.2 + k * 0.1 + (k % 2) * 0.03), -0.43 - (k % 2) * 0.05 + k * 0.006, 0.9, 0.001); m.sphere(0.0048, H({ x: q.x, y: q.y, z: q.z, color: 0xbf7c55, grad: 0 }), 5, 4); }
  // moustaches
  m.code = 5;
  if (L.tache === 'big') { // (the face artist) Zoki's walrus: one thick bar under the nose, its ends hanging past the corners of the mouth
    const q = S(0, -0.5, 1, 0.01);
    m.capsule(R * 0.105, R * 0.4, H({ x: q.x, y: q.y, z: q.z - 0.006, rz: PI / 2, sz: 0.8, color: hairC, grad: 0.12 }), 4, 10);
    for (const sx of [-1, 1]) { const q2 = S(sx * 0.4, -0.66, 0.95, 0.006); m.capsule(R * 0.08, R * 0.2, H({ x: q2.x, y: q2.y, z: q2.z, rz: sx * 0.42, sz: 0.8, color: hairC, grad: 0.15 }), 4, 8); }
  } else if (L.tache === 'white') {
    const col = 0xf2f0ea;
    for (const sx of [-1, 1]) { const q = S(sx * 0.23, -0.47, 1, 0.006); m.sphere(R * 0.2, H({ x: q.x, y: q.y, z: q.z, sx: 1.6, sy: 0.75, sz: 0.8, rz: sx * 0.35, color: col, grad: 0.1 }), 10, 8); const q2 = S(sx * 0.5, -0.57, 0.85, 0.004); m.sphere(R * 0.13, H({ x: q2.x, y: q2.y, z: q2.z, sx: 1.3, sy: 0.8, rz: sx * 0.8, color: col, grad: 0.1 }), 8, 6); }
  } else if (L.tache === 'thin') {
    for (const sx of [-1, 1]) { const q = S(sx * 0.2, -0.5, 1, 0.006); m.box(R * 0.42, 0.012, 0.012, H({ x: q.x, y: q.y, z: q.z, rz: -sx * 0.18, ry: sx * 0.3, color: hairC, grad: 0 })); }
  }
  m.code = 0; // hair and hats
  const hair = (o) => H({ ...o, fab: 5, color: o.color ?? hairC, grad: o.grad ?? 0.12 });
  m.code = 5; // (moustaches, brows and the rest of the head's hair are strands too: below, skin stays 0)
  switch (L.hair) {
    case 'horseshoe': { // (polish round) bald on top; a horseshoe of hair from ear to ear round the back, built of flat clumps so it reads as hair and not as a band
      const tuft = (th, dy, size, k) => { const q = S(Math.sin(th), dy, -Math.cos(th) * 0.98, -0.004); m.sphere(size, hair({ x: q.x, y: q.y, z: q.z, sx: 0.8, sy: 1.2, sz: 0.55, ry: th, rz: -Math.sin(th) * 0.2, color: new THREE.Color(hairC).multiplyScalar(k), grad: 0.22 }), 7, 5); };
      for (let i = 0; i < 9; i++) { const f = i / 8, th = -1.65 + f * 3.3, e = Math.cos(th + PI) * 0.5 + 0.5; tuft(th, -0.08 + 0.2 * e * e, R * (0.14 + 0.04 * e), 0.9 + 0.2 * ((i * 7) % 5) / 4); }
      for (let i = 0; i < 8; i++) { const f = i / 7, th = -1.5 + f * 3.0, e = Math.cos(th + PI) * 0.5 + 0.5; tuft(th, -0.3 + 0.14 * e, R * (0.115 + 0.03 * e), 0.78 + 0.18 * ((i * 5) % 4) / 3); }
      for (const sx of [-1, 1]) { const q = S(sx * 0.96, 0.06, -0.2, -0.004); m.sphere(R * 0.16, hair({ x: q.x, y: q.y, z: q.z, sx: 0.6, sy: 1.25, sz: 0.7, color: new THREE.Color(hairC).multiplyScalar(1.12), grad: 0.2 }), 7, 5); } // a tuft over each ear
      break;
    }
    case 'perm': // a purple cloud of curls
      for (let k = 0; k < 30; k++) { const u = (k * 0.618) % 1, v = (k * 0.383) % 1; const th = u * TAU, ph = 0.15 + v * 1.25; const dx = Math.sin(ph) * Math.sin(th), dy = Math.cos(ph), dz = Math.sin(ph) * Math.cos(th); if (dz > 0.5 && dy < 0.55) continue; const q = S(dx, dy, dz, R * 0.08); m.sphere(R * 0.24, hair({ x: q.x, y: q.y, z: q.z, color: new THREE.Color(hairC).multiplyScalar(0.84 + 0.3 * ((k * 0.7548) % 1) + 0.12 * Math.max(0, dy)), grad: 0.3 }), 8, 6); } // (polish round: every curl its own shade, lighter toward the top, darker in the folds)
      break;
    case 'mullet': // short and spiky on top, long at the back
      m.add(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, PI * 0.45), hair({ x: c.x, y: c.y + 0.008, z: c.z - 0.01, sx: r.x * 1.07, sy: r.y * 1.06, sz: r.z * 1.07, rx: -0.25 }));
      for (let k = 0; k < 5; k++) { const q = S((k - 2) * 0.25, 0.95, 0.25, 0.0); m.cone(R * 0.12, R * 0.4, 5, hair({ x: q.x, y: q.y, z: q.z, rz: (2 - k) * 0.25, rx: -0.3 })); }
      for (let k = 0; k < 7; k++) { const a = -0.8 + (k / 6) * 1.6; const q = S(Math.sin(a) * 0.9, -0.2, -Math.cos(a), 0.0); m.capsule(R * 0.12, R * 0.7, hair({ x: q.x, y: q.y - R * 0.3, z: q.z - 0.01, rx: 0.2, color: new THREE.Color(0x9a6a30).multiplyScalar(0.82 + 0.34 * ((k * 0.7548) % 1)), grad: 0.3 }), 3, 6); }
      break;
    case 'buzz': m.add(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, PI * 0.42), hair({ x: c.x, y: c.y + 0.004, z: c.z - 0.006, sx: r.x * 1.03, sy: r.y * 1.03, sz: r.z * 1.03, rx: -0.3, grad: 0 })); break;
    case 'bun': // tight bun: smooth cap, a ball on top at the back
      m.add(new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, PI * 0.5), hair({ x: c.x, y: c.y + 0.004, z: c.z - 0.002, sx: r.x * 1.075, sy: r.y * 1.075, sz: r.z * 1.075, rx: -0.42, grad: 0.05 })); // (the face artist) clear of the skull all round: it cut through the forehead and read as scribbles
      { const q = S(0.52, 0.5, 0.72, 0.004); m.capsule(R * 0.03, R * 0.2, hair({ x: q.x, y: q.y - R * 0.06, z: q.z, rz: 0.55, rx: 0.25, sz: 0.6 }), 3, 6); } // one loose strand
      { const q = S(0, 0.85, -0.55, R * 0.25); m.sphere(R * 0.36, hair({ x: q.x, y: q.y, z: q.z })); m.torus(R * 0.3, R * 0.05, H({ x: q.x, y: q.y - R * 0.05, z: q.z, rx: PI / 2 - 0.6, color: 0xd9a51c, grad: 0 }), 5, 12); }
      break;
    case 'capback': { // cap worn backwards, hair poking out in front
      m.code = 1;
      m.add(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, PI * 0.37), H({ x: c.x, y: c.y + 0.012, z: c.z, sx: r.x * 1.07, sy: r.y * 1.02, sz: r.z * 1.07, color: L.capCol, grad: 0.1 }));
      const q = S(0, 0.25, -1, 0.0); m.box(R * 1.0, 0.012, R * 0.65, H({ x: q.x, y: q.y + 0.02, z: q.z - R * 0.28, rx: 0.25, color: L.capCol, grad: 0 }));
      const b = S(0, 1, 0, 0.012); m.sphere(0.012, H({ x: b.x, y: b.y, z: b.z, color: 0x2a2a2a, grad: 0 }), 6, 4);
      for (let k = 0; k < 4; k++) { const q2 = S((k - 1.5) * 0.25, 0.52, 0.85, 0.004); m.cone(R * 0.09, R * 0.3, 5, hair({ x: q2.x, y: q2.y, z: q2.z, rx: 1.2, rz: (k - 1.5) * 0.3 })); }
      break;
    }
    case 'parting': // a neat side parting
      m.add(new THREE.SphereGeometry(1, 18, 10, 0, TAU, 0, PI * 0.47), hair({ x: c.x, y: c.y + 0.01, z: c.z - 0.004, sx: r.x * 1.06, sy: r.y * 1.05, sz: r.z * 1.06, rx: -0.3, rz: -0.1 }));
      { const q = S(0.45, 0.8, 0.45, 0.012); m.sphere(R * 0.3, hair({ x: q.x, y: q.y, z: q.z, sx: 1.3, sy: 0.5, rz: 0.4 })); }
      for (const sx of [-1, 1]) { const q = S(sx, 0.05, -0.1, 0.0); m.sphere(R * 0.18, hair({ x: q.x, y: q.y, z: q.z, sx: 0.5, sy: 1.1, color: 0x8a8278 })); }
      break;
    case 'slick': // slicked back, shiny
      m.add(new THREE.SphereGeometry(1, 18, 10, 0, TAU, 0, PI * 0.5), hair({ x: c.x, y: c.y + 0.006, z: c.z - 0.012, sx: r.x * 1.05, sy: r.y * 1.05, sz: r.z * 1.05, rx: -0.45, grad: 0.05 }));
      for (let k = 0; k < 3; k++) { const q = S((k - 1) * 0.3, 0.92, 0.1, 0.008); m.box(0.006, 0.004, R * 0.7, H({ x: q.x, y: q.y, z: q.z - 0.03, rx: -0.4, color: 0x5a4a4a, grad: 0 })); }
      break;
    case 'beanie': { // orange beanie with a turn-up, black hair below
      m.code = 3;
      for (const sx of [-1, 1]) { const q = S(sx * 0.85, -0.15, -0.25, 0.0); m.capsule(R * 0.15, R * 0.5, hair({ x: q.x, y: q.y, z: q.z })); }
      m.add(new THREE.SphereGeometry(1, 16, 10, 0, TAU, 0, PI * 0.46), H({ x: c.x, y: c.y + 0.03, z: c.z, sx: r.x * 1.08, sy: r.y * 1.15, sz: r.z * 1.08, rx: -0.12, color: L.beanie, grad: 0.1 }));
      m.torus(1, 0.032, H({ x: c.x, y: c.y + r.y * 0.43, z: c.z - 0.005, rx: PI / 2 + 0.12, sx: r.x * 1.06, sy: r.z * 1.06, color: new THREE.Color(L.beanie).multiplyScalar(0.85), grad: 0 }), 6, 24);
      for (let k = 0; k < 7; k++) { const a = k * 2.4, q = [Math.sin(a) * R * 0.1, c.y + 0.03 + r.y * 1.13 + 0.006 + (k % 2) * 0.004, Math.cos(a) * R * 0.1]; m.sphere(R * 0.17, H({ x: c.x + q[0], y: q[1], z: c.z + q[2] - 0.01, fab: 3, color: new THREE.Color(L.beanie).multiplyScalar(0.92 + 0.12 * (k % 3) / 2), grad: 0.1 }), 7, 5); } // a pompom on top
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; const q = S(Math.sin(a) * 0.95, 0.55, Math.cos(a) * 0.95, 0.03); m.box(0.008, R * 0.5, 0.006, H({ x: q.x, y: q.y, z: q.z, ry: a, rx: -0.2, color: new THREE.Color(L.beanie).multiplyScalar(0.8), grad: 0 })); }
      break;
    }
    case 'flatcap': { // tweed flat cap, white hair at the sides
      m.code = 4;
      for (const sx of [-1, 1]) { const q = S(sx, 0.05, -0.2, 0.0); m.sphere(R * 0.2, hair({ x: q.x, y: q.y, z: q.z, sx: 0.5, sy: 1.0, grad: 0.05 })); }
      m.add(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, PI * 0.4), H({ x: c.x, y: c.y + 0.02, z: c.z + 0.012, sx: r.x * 1.1, sy: r.y * 0.85, sz: r.z * 1.15, rx: 0.12, color: L.capCol, grad: 0.15 }));
      const q = S(0, 0.48, 1, 0.0); m.box(R * 1.35, 0.014, R * 0.5, H({ x: q.x, y: q.y + 0.005, z: q.z + 0.02, rx: 0.3, color: new THREE.Color(L.capCol).multiplyScalar(0.85), grad: 0 }));
      m.sphere(0.011, H({ x: c.x, y: c.y + 0.02 + r.y * 0.84, z: c.z + 0.012, sy: 0.6, fab: 6, color: new THREE.Color(L.capCol).multiplyScalar(0.7), grad: 0 }), 8, 5); // the button on top
      for (const sx of [-1, 1]) { const a = sx * 0.9; m.rod([c.x + Math.sin(a) * r.x * 0.2, c.y + 0.02 + r.y * 0.78, c.z + 0.012 + Math.cos(a) * r.z * 0.35], [c.x + Math.sin(a) * r.x * 0.92, c.y + 0.02 + r.y * 0.3, c.z + 0.012 + Math.cos(a) * r.z * 0.55], 0.0022, H({ color: new THREE.Color(L.capCol).multiplyScalar(0.62), grad: 0, seg: 4 })); } // two panel seams
      break;
    }
    case 'long': { // long black hair, centre parting, down to the shoulders
      m.add(new THREE.SphereGeometry(1, 18, 10, 0, TAU, 0, PI * 0.55), hair({ x: c.x, y: c.y + 0.008, z: c.z - 0.008, sx: r.x * 1.08, sy: r.y * 1.06, sz: r.z * 1.07, rx: -0.5 }));
      for (let k = 0; k < 9; k++) { const a = -1.9 + (k / 8) * 3.8; const q = S(Math.sin(a), 0.1, Math.cos(a) * 1.0 - 0.15, 0.0); if (Math.cos(a) > 0.55) continue; m.capsule(R * 0.13, R * 1.3, hair({ x: q.x, y: q.y - R * 0.7, z: q.z - 0.01, rz: Math.sin(a) * -0.08, color: new THREE.Color(hairC).multiplyScalar(0.8 + 0.5 * ((k * 0.618) % 1)), grad: 0.35 })); }
      break;
    }
    case 'toque': { // a tall white chef's hat
      m.code = 1;
      m.cyl(r.x * 0.95, r.x * 0.98, 0.05, 18, H({ x: c.x, y: c.y + r.y * 0.62, z: c.z, rx: -0.08, color: 0xf8f8f4, grad: 0 }));
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; m.sphere(R * 0.5, H({ x: c.x + Math.sin(a) * R * 0.45, y: c.y + r.y * 0.62 + R * 0.7, z: c.z + Math.cos(a) * R * 0.45 - 0.02, sy: 1.3, color: 0xfafaf6, grad: 0.08 }), 10, 8); }
      m.sphere(R * 0.62, H({ x: c.x, y: c.y + r.y * 0.62 + R * 0.95, z: c.z - 0.02, sy: 1.1, color: 0xffffff, grad: 0.05 }), 12, 8);
      break;
    }
  }
  m.code = 6;
  // glasses (frames only: the googly eyes behind them stay readable)
  if (L.glasses) {
    const ex = 0.36 * r.x, ey = -0.045 * r.y, er = R * 0.3, huge = L.glasses === 'huge';
    for (const sx of [-1, 1]) {
      const q = S(sx * ex / r.x, ey / r.y, 1, R * 0.16);
      if (huge) m.torus(er * 1.3, 0.008, H({ x: q.x, y: q.y, z: q.z, color: 0x8a2a8a, grad: 0 }), 6, 22);
      else m.torus(er * 1.12, 0.006, H({ x: q.x, y: q.y, z: q.z, sy: 0.8, color: 0x2a2a2a, grad: 0 }), 4, 16);
      const t = S(sx * 0.98, ey / r.y + 0.05, 0.15, 0.004); m.rod([q.x + sx * er * (huge ? 1.3 : 1.12), q.y, q.z], [t.x, t.y, t.z], 0.004, H({ color: huge ? 0x8a2a8a : 0x2a2a2a, grad: 0 }));
    }
    for (const sx of [-1, 1]) { // (polish round) a glint across each lens: glass, not a hole
      const q = S(sx * ex / r.x, ey / r.y, 1, R * 0.17), lr = er * (huge ? 1.3 : 1.12);
      m.rod([q.x - lr * 0.55, q.y + lr * 0.5, q.z + 0.001], [q.x - lr * 0.12, q.y + lr * 0.86, q.z + 0.001], 0.0028, H({ color: 0xffffff, grad: 0, seg: 4 }));
      m.rod([q.x - lr * 0.7, q.y + lr * 0.2, q.z + 0.001], [q.x - lr * 0.62, q.y + lr * 0.32, q.z + 0.001], 0.0028, H({ color: 0xffffff, grad: 0, seg: 4 }));
    }
    const qa = S(-ex / r.x, ey / r.y, 1, R * 0.16), qb = S(ex / r.x, ey / r.y, 1, R * 0.16);
    m.rod([qa.x + er * (huge ? 1.3 : 1.12), qa.y, qa.z], [qb.x - er * (huge ? 1.3 : 1.12), qb.y, qb.z], 0.005, H({ color: huge ? 0x8a2a8a : 0x2a2a2a, grad: 0 }));
  }
  if (L.hoops) for (const sx of [-1, 1]) { const q = S(sx, -0.25, -0.05, 0.0); m.torus(R * 0.2, 0.006, H({ x: q.x + sx * 0.005, y: q.y - R * 0.22, z: q.z, ry: PI / 2, color: 0xf2c230, grad: 0 }), 5, 16); }
  if (L.earring === 'stud') for (const sx of [-1, 1]) { const q = S(sx, -0.2, -0.05, 0.004); m.sphere(0.008, H({ x: q.x, y: q.y - 0.01, z: q.z, color: 0xf8f4e8, grad: 0 }), 6, 4); }
}

// ------------------------------------------------------------------------------------------------
// hands, in the hand frame (Z = pointing, Y = back of the hand, X = Y x Z; the wrist at the origin).
// A real cartoon hand: a palm, four chunky fingers that curl toward the palm (-Y), and a thumb that
// opposes them. Built for the RIGHT hand (thumb on +X); the left is mirrored. Shapes: open, fist,
// point (index out), pinch (thumb and index tips together), hold (a fist round the bottom of a fan,
// thumb lying on the cards' faces), gun, horns, phone. The wrist is a rounded oval a little slimmer than
// any arm's wrist; the forearm closes in a dome inside it, so no cut face shows at any angle (fix round).
// (the hand itself is modelled in youarm.js: a palm, four fingers of three bones, a thumb, posed by joint
// angles and baked once per shape, side, skin and size; every mesh that asks for the same one shares it)
export function handGeo(shape, side, skinHex, scale = 1) { return bakeHand(shape, side, skinHex, scale, 0); }
// how big a person's hands are: the wrist stump always covers the end of their forearm
export const handScaleFor = (B) => B.handScale || 1;

// ------------------------------------------------------------------------------------------------
// the white plastic garden chair (monobloc), in the seat frame (+z toward the table)
let CHAIR = null;
export function chairGeo() {
  return gardenChair(); // the look worker's white plastic garden chair (table-chair.js), same outer size
}
export function chairGeoOld() {
  if (CHAIR) return CHAIR;
  const m = new Mesher(), c = 0xf2f2ee, c2 = 0xdcdcd6, y = SEAT_Y;
  m.box(0.46, 0.03, 0.44, { y: y - 0.015, z: 0.0, color: c, color2: 0xffffff, grad: 0.2 });
  m.box(0.47, 0.035, 0.02, { y: y - 0.02, z: 0.22, color: c2, grad: 0 });
  for (const [x, z] of [[-0.2, 0.19], [0.2, 0.19], [-0.21, -0.2], [0.21, -0.2]]) m.rod([x, y - 0.03, z], [x * 1.12, 0, z * 1.12], 0.022, { color: c, grad: 0.3, seg: 8 });
  // the backrest: a curved plastic panel with three slots, on two posts
  for (const sx of [-1, 1]) m.rod([sx * 0.215, y - 0.01, -0.2], [sx * 0.225, y + 0.47, -0.245], 0.02, { color: c, grad: 0.1, seg: 8 });
  const back = new THREE.CylinderGeometry(0.42, 0.42, 0.36, 18, 1, false, PI - 0.56, 1.12);
  m.add(back, { x: 0, y: y + 0.3, z: 0.19, rx: -0.1, sz: 1, color: c, color2: 0xffffff, grad: 0.15 });
  // the back's thick rolled top edge
  m.add(new THREE.TorusGeometry(0.42, 0.018, 6, 18, 1.12), { x: 0, y: y + 0.48, z: 0.19 - 0.0, rx: PI / 2, rz: -PI / 2 - 0.56, color: 0xffffff, grad: 0 });
  CHAIR = markShared(m.build());
  return CHAIR;
}
