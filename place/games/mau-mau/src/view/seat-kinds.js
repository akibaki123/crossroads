// THE SEATS (the room round, 20 Dec; CONTRACT.md "Places"): what a person sits on. Every kind is built in the garden chair's seat frame, so
// nobody sits differently: +z toward the table, the seat's top at y = 0.45 (SEAT_Y), the backrest's front face at z = -0.215 (CHAIR_BACK_Z in
// rig.js), the chair about 0.46 wide. One merged geometry per kind, shared by every chair of that kind (people.js scales it sideways for a wide
// sitter), the look apart from what it does: `look` here is the mesh, `rock` and `back` are what the acts may do with it.
//
//   garden     the white plastic chair of every yard in the Balkans (table-chair.js), tips on its back legs, a hand hangs over its back
//   kitchen0/1/2   wooden kitchen chairs (three woods and three seat covers), a slatted back: tips, a hand hangs over it
//   stool      a pale wooden stool, no back: it does not tip, the arm rests on the knee where it would hang over a back
//   armchair   the beige armchair with wooden arms: a deep back, it does not tip, a hand hangs over its back like any other

import * as THREE from 'three';
import { Mesher, markShared } from './gfx.js';
import { gardenChair } from './table-chair.js';
import { seatMat, finish } from './room/fine.js';
export { seatMat };   // (what a chair of the room is drawn with: people.js, index.js)

const PI = Math.PI, Y = 0.45;   // the seat's top
const CACHE = {};

// the legs and rails of a plain wooden chair or stool, in one colour
function legs(m, { w, d, front, back, h, c, c2, thick = 0.034, splay = 0.012, rails = true, railY = 0.19 }) {
  for (const [sx, z, zTop] of [[-1, front, front], [1, front, front], [-1, back, back], [1, back, back]]) m.rod([sx * (w / 2 + splay), 0.006, z + Math.sign(z) * splay], [sx * (w / 2), h, zTop], thick / 2, { color: c, color2: c2, grad: 0.25, seg: 5 });
  if (rails) {
    for (const z of [front, back]) m.rod([-w / 2 - splay * 0.4, railY, z + Math.sign(z) * splay * 0.4], [w / 2 + splay * 0.4, railY, z + Math.sign(z) * splay * 0.4], 0.0105, { color: c, grad: 0.1, seg: 4 });
    for (const sx of [-1, 1]) m.rod([sx * (w / 2 + splay * 0.4), railY + 0.02, back], [sx * (w / 2 + splay * 0.4), railY + 0.02, front], 0.0105, { color: c, grad: 0.1, seg: 4 });
  }
}

// ---- the wooden kitchen chair: four square-ish legs, a plain seat board with a padded cover, a back of two rails and slats
const KITCHEN = [
  { wood: 0x6b4426, wood2: 0x8a5a34, pad: 0xd6c8a6, pad2: 0xe6dabb },     // dark walnut, a cream vinyl pad (the concept's chair)
  { wood: 0x9a6a3a, wood2: 0xb98650, pad: 0x4f7a4f, pad2: 0x6a9a64 },     // honey beech, a green pad
  { wood: 0x7d3d28, wood2: 0xa0553a, pad: 0xa9382c, pad2: 0xc84a3c },     // red-brown, a red pad
];
function kitchen(v) {
  const K = KITCHEN[v] || KITCHEN[0], m = new Mesher(), { wood: c, wood2: c2 } = K;
  const w = 0.4, front = 0.17, back = -0.19;
  legs(m, { w, d: 0.36, front, back, h: Y - 0.02, c, c2 });
  // the seat board and its pad
  m.box(0.4, 0.03, 0.4, { y: Y - 0.03, z: 0.0, color: c, color2: c2, grad: 0.2 });
  m.box(0.38, 0.026, 0.375, { y: Y - 0.0125, z: 0.008, color: K.pad, color2: K.pad2, grad: 0.3 });
  m.box(0.37, 0.018, 0.012, { y: Y - 0.004, z: 0.196, color: K.pad2, grad: 0 });                     // the pad's rolled lip
  // aprons under the seat
  for (const z of [front - 0.02, back + 0.02]) m.box(0.36, 0.045, 0.022, { y: Y - 0.075, z, color: c, grad: 0.2 });
  for (const sx of [-1, 1]) m.box(0.022, 0.045, 0.34, { x: sx * 0.17, y: Y - 0.075, z: 0.0, color: c, grad: 0.2 });
  // the back: two posts that lean back, a top rail, a middle rail, and slats between
  for (const sx of [-1, 1]) m.rod([sx * 0.18, Y - 0.02, back + 0.01], [sx * 0.185, Y + 0.485, back - 0.03], 0.0165, { color: c, color2: c2, grad: 0.15, seg: 5 });
  const zb = (y) => back + 0.01 - ((y - (Y - 0.02)) / 0.505) * 0.04 - 0.012;
  m.box(0.4, 0.08, 0.022, { y: Y + 0.45, z: zb(Y + 0.45), color: c, color2: c2, grad: 0.1, rx: -0.07 });         // the wide top rail
  m.box(0.36, 0.03, 0.02, { y: Y + 0.19, z: zb(Y + 0.19), color: c, grad: 0.1, rx: -0.07 });                    // the low rail
  for (let i = -1; i <= 1; i++) m.box(0.036, 0.25, 0.017, { x: i * 0.105, y: Y + 0.32, z: zb(Y + 0.32), color: c, color2: c2, grad: 0.1, rx: -0.07 }); // three slats
  return markShared(m.build());
}

// ---- the stool: a small pale square seat on four splayed legs and rails (whitewashed once, worn to the wood; the reference photo's stool)
function stool() {
  const m = new Mesher(), c = 0xcdbfa2, c2 = 0xe2d6bb, wood = 0x9a7a52;
  legs(m, { w: 0.3, d: 0.3, front: 0.14, back: -0.14, h: Y - 0.03, c, c2, thick: 0.036, splay: 0.03, railY: 0.2 });
  m.box(0.37, 0.034, 0.37, { y: Y - 0.019, z: 0, color: c, color2: c2, grad: 0.15 });
  m.box(0.352, 0.006, 0.352, { y: Y - 0.001, z: 0, color: 0xdccfb0, grad: 0 });                       // the worn top
  m.box(0.1, 0.0062, 0.08, { x: 0.06, y: Y - 0.0005, z: 0.04, color: wood, grad: 0 });                  // a worn patch of bare wood
  for (const z of [0.15, -0.15]) m.box(0.31, 0.04, 0.02, { y: Y - 0.058, z, color: c, grad: 0.2 });   // the aprons
  for (const sx of [-1, 1]) m.box(0.02, 0.04, 0.29, { x: sx * 0.15, y: Y - 0.058, z: 0, color: c, grad: 0.2 });
  return markShared(m.build());
}

// ---- the armchair: beige quilted cushions, a deep back, wooden arms and legs (the 70s armchair beside the wall unit in the concept)
function armchair() {
  const m = new Mesher(), cush = 0xd4c29c, cush2 = 0xe6d8b6, dark = 0xb8a47c, wood = 0x6a4326, wood2 = 0x8a5a34;
  // the wooden base and four short tapered legs (the whole chair is 0.6 m wide, arms included: the room's slot rule)
  m.box(0.58, 0.07, 0.54, { y: 0.215, z: 0.03, color: wood, grad: 0.2 });
  for (const sx of [-1, 1]) for (const z of [0.25, -0.2]) m.rod([sx * 0.25, 0.178, z + Math.sign(z) * 0.012], [sx * 0.26, 0.004, z + Math.sign(z) * 0.03], 0.024, { color: wood, color2: wood2, grad: 0.2, seg: 6 });
  // the seat cushion: a thick pad whose top is the seat plane
  m.box(0.43, 0.15, 0.5, { y: Y - 0.075, z: 0.03, color: cush, color2: cush2, grad: 0.22 });
  m.box(0.4, 0.012, 0.46, { y: Y - 0.004, z: 0.03, color: cush2, grad: 0 });
  m.cyl(0.02, 0.02, 0.43, 8, { y: Y - 0.012, z: 0.28, rz: PI / 2, color: cush2, grad: 0.1 });                           // the rolled front edge
  // the back: a deep upholstered panel leaning back, a quilted face (the front face at z = -0.215), a rolled top
  m.box(0.5, 0.56, 0.13, { y: Y + 0.3, z: -0.28, rx: -0.2, color: cush, color2: cush2, grad: 0.12 });
  for (const y of [0.18, 0.36, 0.52]) m.box(0.44, 0.012, 0.012, { y: Y + y - 0.02, z: -0.215 - y * 0.2 + 0.003, rx: -0.2, color: dark, grad: 0 }); // quilting lines
  for (const x of [-0.15, 0, 0.15]) m.box(0.012, 0.5, 0.012, { x, y: Y + 0.3, z: -0.24, rx: -0.2, color: dark, grad: 0 });
  m.cyl(0.04, 0.04, 0.5, 8, { y: Y + 0.58, z: -0.34, rz: PI / 2, color: cush2, grad: 0.1 });
  // the arms: an upholstered side with a wooden board on top
  for (const sx of [-1, 1]) {
    m.box(0.09, 0.22, 0.55, { x: sx * 0.255, y: Y + 0.07, z: 0.025, color: cush, color2: cush2, grad: 0.22 });
    m.box(0.1, 0.028, 0.58, { x: sx * 0.25, y: Y + 0.19, z: 0.02, color: wood, color2: wood2, grad: 0.1 });
    m.box(0.09, 0.4, 0.1, { x: sx * 0.255, y: Y + 0.18, z: -0.275, rx: -0.2, color: cush, grad: 0.1 });           // the side wing meeting the back
  }
  return markShared(m.build());
}

// ---------------------------------------------------------------------------------------------
// the table of kinds: what each is for the acts (rock: it tips on its back legs; back: a hand can hang over it) and how it is drawn
//   stadium   today's white plastic chair in the stadium (the very chair every yard in the Balkans has; the stadium stays exactly as it was)
//   garden    the same chair as the room's seat for seat number 3 (the room's `garden` slot; a version's own look replaces it)
export const SEATS = {
  stadium: { id: 'stadium', rock: 1, back: true, plastic: true, geo: () => gardenChair() },
  garden: { id: 'garden', rock: 1, back: true, plastic: false, geo: () => PLACEHOLDER_SEAT.garden() },
  kitchen0: { id: 'kitchen0', rock: 1, back: true, plastic: false, geo: () => kitchen(0) },
  kitchen1: { id: 'kitchen1', rock: 1, back: true, plastic: false, geo: () => kitchen(1) },
  kitchen2: { id: 'kitchen2', rock: 1, back: true, plastic: false, geo: () => kitchen(2) },
  stool: { id: 'stool', rock: 0, back: false, plastic: false, geo: () => stool() },
  armchair: { id: 'armchair', rock: 0, back: true, plastic: false, geo: () => armchair() },
};
export const seatOf = (id) => SEATS[id] || SEATS.stadium;
// what the foundation's placeholders for the room's seat slots are (room/placeholder.js): fresh geometry each call, safe to free
export const PLACEHOLDER_SEAT = { kitchen: (v) => kitchen(v | 0), stool: () => stool(), armchair: () => armchair(), garden: () => markShared(gardenChair().clone()) };
// the room's versions (the lab's A, B, C) replace a kind's geometry while the room stands: setSeatGeo('kitchen1', geometry) / setSeatGeo('kitchen1', null)
const OVERRIDE = {};
export const setSeatGeo = (id, geo) => { if (geo) OVERRIDE[id] = markShared(geo); else delete OVERRIDE[id]; };
export function seatGeo(id) { const k = seatOf(id); return OVERRIDE[k.id] || CACHE[k.id] || (CACHE[k.id] = k.plastic ? k.geo() : finish(k.geo())); }
