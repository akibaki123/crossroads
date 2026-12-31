// The twelve as meshes: who wears what (LOOK), and the one skinned mesh a body is. The surfaces are sculpted in heads.js and clothes.js on the round
// masses the rig collides with (rig.js makeBuild); arms are sleeves.js, hands youarm.js, the eyes, brows and mouth faces.js.

import * as THREE from 'three';
import { markShared } from './gfx.js';
import { makeBuild } from './rig.js';
import { headShape, buildHead, lensGeo } from './heads.js';
import { buildTorso } from './clothes.js';
import { headMap, personTex } from './skins.js';
import { faceOf } from './faces.js';
import { customOf, kept } from './custom.js';
import { WEAR } from './more-bodies.js';

const WHITE = 0xf4f2ec;
export const RED = 0xee9280;   // Tony's skin

// ------------------------------------------------------------------------------------------------
// outfits and heads: what makes each one themselves
const LOOK = {
  zoki: { pants: 0x3a3530, shoes: 0x2a1c14, sleeve: 0.42, collar: 'polo', collarCol: 0x3a5a9a, hair: 'horseshoe', tache: 'big', shadow: 0.8, brow: 1.5 },
  mica: { pants: 0x5a4a6a, shoes: 0x6a2a3a, sleeve: 1.0, collar: 'blouse', hair: 'perm', glasses: 'huge', pearls: true, brow: 0.9, lips: 0xc23a5a, cheeks: true },
  gaga: { pants: 0x1e2a44, shoes: WHITE, sleeve: 1.0, stripes: true, collar: 'zip', hair: 'mullet', chain: true, brow: 1.1, stubble: true },
  baja: { pants: 0x4a5468, shoes: 0x3a3a3a, sleeve: 0.38, collar: 'crew', hair: 'buzz', brow: 1.0, stubble: true },
  cica: { pants: 0x2a2a30, shoes: 0x1a1a1a, sleeve: 1.0, collar: 'blazer', pads: true, lapel: 0xb8880e, hair: 'bun', brow: 0.85, sharp: true, lips: 0xb8202e, earring: 'stud' },
  laki: { pants: 0x3e5a8a, shoes: 0xe8e8e0, sleeve: 1.0, collar: 'hood', hair: 'capback', capCol: 0xe0602a, brow: 1.0, freckles: true },
  profa: { pants: 0x4a4038, shoes: 0x3a2618, sleeve: 0.95, sleeveCol: 0xf0eee6, collar: 'vest', tie: 0x8a1c2a, hair: 'parting', glasses: 'square', brow: 1.1 },
  kum: { pants: 0x2a1e30, shoes: 0x1a1210, sleeve: 1.0, collar: 'suit', lapel: 0x4e1e5e, flower: true, shadow: 0.35, hair: 'slick', brow: 1.3, redface: true },
  seka: { pants: 0x2a2a34, shoes: 0x1a1a1a, sleeve: 1.0, collar: 'denim', hair: 'beanie', beanie: 0xf07a1e, hoops: true, brow: 1.0, lips: 0x8a3a3a },
  deda: { pants: 0x5a5040, shoes: 0x2a1a10, sleeve: 1.0, collar: 'cardigan', hair: 'flatcap', capCol: 0x6a5a48, tache: 'white', brow: 1.3, bigEars: true },
  zile: { pants: 0x1a1a22, shoes: 0x101010, sleeve: 0.4, collar: 'band', hair: 'long', brow: 1.0, bands: true },
  sef: { pants: 0x2a2a2a, shoes: 0x1a1a1a, sleeve: 1.0, collar: 'chef', apron: true, hair: 'toque', shadow: 0.6, tache: 'thin', brow: 1.0, kerchief: 0xc8202a },
  bata: { pants: 0x263f86, shoes: 0xf4f2ec, sport: 0xf4f4f0, sleeve: -0.6, collar: 'tank', hair: 'bald', brow: 1.1, shadow: 0.55, muscle: 1.1 },   // (the bouncer of games/place: cast.js)
  straza1: { pants: 0x101015, shoes: 0x09090a, sleeve: 1.0, collar: 'blazer', pads: true, lapel: 0x23232c, hair: 'bald', brow: 1.0, lips: 0x5a302a },
  straza2: { pants: 0x101015, shoes: 0x09090a, sleeve: 1.0, collar: 'blazer', pads: true, lapel: 0x23232c, hair: 'buzz', brow: 1.0, lips: 0x4a2620, shadow: 0.4 },
};
for (const id in WEAR) LOOK[id] = { hair: 'buzz', brow: 1, ...WEAR[id] };
export function lookOf(id) { return LOOK[id] || customOf(id)?.look || LOOK.zoki; }

// ------------------------------------------------------------------------------------------------
// the body: one skinned mesh (heads.js the head and what is on it, clothes.js the rest) and the picture it is painted with (skins.js), made once a
// person and size and kept. Bones: 0 body (legs), 1 pelvis, 2 chest, 3 neck, 4 head, 5 jaw, 6 7 the cheeks, 8 9 the shoulders.
// It is sculpted at size 1; a bigger seat (rig.js makeBuild k) gets the same person blown up about the hips.
const MADE = kept(new Map(), (R) => { if (R.geo) R.geo.dispose(); if (R.lens) R.lens.dispose(); }), SIZED = kept(new Map(), (S) => S.geo.dispose()), at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
export const buildOne = (spec) => { const k = spec.id + '|B'; let B = MADE.get(k); if (!B) MADE.set(k, B = makeBuild(spec, 1)); return B; };
function made(spec, low) { const g = bodySteps(spec, low); let q; while (!(q = g.next()).done); return q.value; }
export function* bodySteps(spec, low = false) { // (made ahead a step at a time inside the place he walks in: shared/seat.js)
  const id = spec.id, key = id + (low ? 'L' : ''); let R = MADE.get(key); if (R) return R; yield 35;
  const B = buildOne(spec), L = lookOf(id), skin = L.redface ? RED : spec.skin, my = faceOf(id).mY, S = headShape(id, B), T = buildTorso(id, B, L, spec, low); yield 45;
  if (!spec.apart) { const H = buildHead(id, B, L, skin, spec.hair, my, low, headMap(B, S.foot).uv); yield 12; T.clay.merge(H, T.nb.x, T.hp, T.nb.z); }   // (apart: the face editor draws the head by itself)
  const geo = markShared(T.clay.build()); yield 12;
  R = { geo, feet: T.clay.feet, tex: personTex(id, B, L, skin, spec.hair, my, T.paint, low), lens: L.glasses ? markShared(lensGeo(id, B)) : null, nb: T.nb, hp: T.hp, cj: T.cj, hip: T.hip };
  MADE.set(key, R); return R;
}
export function buildBody(spec, B, low = false) {
  const R = made(spec, low), k = B.k || 1, key = spec.id + '|' + k.toFixed(4) + (low ? 'L' : ''), up = (y) => (y > R.hip ? R.hip + (y - R.hip) * k : y); let S = SIZED.get(key); if (S) return S;
  const geo = new THREE.BufferGeometry(); for (const n in R.geo.attributes) geo.setAttribute(n, R.geo.attributes[n]); geo.setIndex(R.geo.index);
  if (k !== 1) { const a = R.geo.attributes.position, p = a.array.slice(); for (let i = 0; i < p.length; i += 3) { p[i] *= k; p[i + 1] = up(p[i + 1]); p[i + 2] *= k; } geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); }
  geo.computeBoundingSphere();
  const B1 = buildOne(spec), hp = at(0, up(R.hp), R.nb.z * k), sy = up(R.cj + B1.shY), sz = B1.shZ * k;
  const bind = [new THREE.Matrix4(), at(0, R.hip, 0), at(0, up(R.cj), 0), at(0, up(R.nb.y), R.nb.z * k), hp, hp, hp, hp, at(B1.shW * k, sy, sz), at(-B1.shW * k, sy, sz)];
  S = { geo: markShared(geo), bind, headPivot: new THREE.Vector3(0, up(R.hp), R.nb.z * k), feet: R.feet.map((f) => [f[0] * k, f[1] * k]), tex: R.tex, lens: R.lens, k };
  SIZED.set(key, S); return S;
}
