// THE SHARED LAYOUT (17 Dec, his words: "in multiplayer everyone sees their shit from their pov ... we need enough stuff and cool objects
// around the table so no matter where someone is sitting he has things from his POV to see"; "everyone should be able to click everything
// even across the table"). Pure: no three.js, no DOM (the table, the gimmicks and the bots all read it, Node runs it in the checks).
//
// Every prop has ONE place that does not depend on who looks: it is tied to the people, not to a screen. Each screen draws the other seats
// on its own arc (rig.js viewAngle: the viewer in front, the others spread over the far side), so a place is never a world point but
//   mode 'seat': beside seat s, `phi` radians round the table from him (+ = toward his right hand, which is toward seat s-1), or
//   mode 'gap' : in the gap between seat s and seat s+1, a fraction `f` of the way from s to s+1,
// at radius `rho` from the table's middle. placeItem() turns that into an angle for whatever angles a screen gives its seats. The gaps
// are packed so that everything fits in the SMALLEST gap that n players can give any screen (minGap), so on a screen with a wider
// gap the same things only stand further apart. Nothing is nearer the middle than 0.53 (the pile and the deck live inside that ring;
// the deck is never further than 0.54 out) and nothing past the table's rim.
//
// Ids: 'shot<seat>' (his own rakija, only he drinks it), 'cc<seat>' (a coin that spins), 'cl<seat>' (a lighter), 'scen<seat>' (scenery),
// and the table's own: weed, ash, bowl, chips, keys, bottleA, bottleB, phone, phoneB, phoneC, chipBlue, chipRed, coin.

import { radioPlace, RADIO_BODY, RADIO_BUTTONS, BUTTON_DEPTH } from './radio-face.js';

const PI = Math.PI, TAU = PI * 2;
// the same table as rig.js (kept here so the engine's bots can read this file without three.js; layout-check keeps them equal)
export const ARC = { 1: [0], 2: [62, -62], 3: [86, 0, -86], 4: [92, 31, -31, -92], 5: [92, 39, 0, -39, -92] };
export const TABLE_R_OF = { 2: 0.68, 3: 0.74, 4: 0.74, 5: 0.75, 6: 0.76 };

// the gimmick each kind of prop does (engine.js PROPS)
export const G_OF = { shot: 'swig', bowl: 'seed', chipBlue: 'spin', chipRed: 'spin', blunt: 'puff', joint: 'toke', phone: 'phone', phoneB: 'phone', phoneC: 'dead', radio: 'radio', radioPow: 'radio', radioVdn: 'rvol', radioVup: 'rvol', radioPrev: 'rtune', radioNext: 'rtune', bottleA: 'beer', bottleB: 'beer' };
// (the table-life round, 21 Dec) the coins (coin, cc<seat>), the lighters (lighter, cl<seat>) and the spinner are things now (src/things/kinds.js):
// taken in the hand and used with the right button (src/mouse-map.js), no longer clicked as gimmicks
// (bottleA the amber JELEN, bottleB the green LAV: the deal's two beers to throw, engine.js BEER; not 'swig', which is the rakija shot glass)
// (phoneC is the switched-off phone: a click only wakes it with a low-battery alert, his 18 Dec 00:02-00:03: "the one mobile that is turned off should not be doing shit when you click it" "it can do battery low alert actually")
export function gimmickOf(id) { const m = /^([a-zA-Z]+?)(\d*)$/.exec(id || ''); return (m && (G_OF[id] || G_OF[m[1]])) || null; }

// the seat angles of a viewer's screen, relative to the viewer (viewer = 0, + is toward his right): seat s+k is at -PI + arc[k-1]
export function relAngles(n) {
  const out = [0], offs = (ARC[n - 1] || ARC[5]).map((d) => d * PI / 180);
  for (let k = 1; k < n; k++) out.push(-PI + offs[k - 1]);
  return out; // seat order: viewer first, then viewer+1 ...; angles go DOWN
}
// the smallest angle between two neighbouring seats that any screen of an n-player table shows (radians)
export function minGap(n) {
  const a = relAngles(n); let m = 9;
  for (let i = 0; i < n; i++) { const nx = i + 1 < n ? a[i + 1] : a[0] - TAU; m = Math.min(m, a[i] - nx); }
  return m;
}

// seat zone: what stands right beside a seat (phi from the seat; + toward his right). Kept narrow at big tables.
function seatItems(n, s) {
  const small = n >= 5, it = [];
  it.push({ id: 'shot' + s, gims: ['shot' + s], kind: 'shot', mode: 'seat', s, phi: n >= 6 ? 0.08 : small ? 0.2 : 0.26, rho: n >= 6 ? 0.62 : 0.59, yaw: 0, own: s });
  if (!small) {
    it.push({ id: 'cc' + s, gims: ['cc' + s], kind: 'cc', mode: 'seat', s, phi: -0.24, rho: 0.6, yaw: 0, own: s });
    it.push({ id: 'cl' + s, gims: ['cl' + s], kind: 'cl', mode: 'seat', s, phi: -0.4, rho: 0.6, yaw: 0.9, own: s });
    it.push({ id: 'scen' + s, kind: 'scen', mode: 'seat', s, phi: 0.06, rho: 0.675, yaw: 0, own: s, pick: ['plate', 'napkin', 'pack', 'cap'][(s * 5 + n * 3) % 4] });
  }
  return it;
}
const ZONE = (n) => (n >= 6 ? { l: 0.06, r: 0.23 } : n >= 5 ? { l: 0.08, r: 0.27 } : { l: 0.47, r: 0.32 });

// the groups that stand in the gaps. w = tangent width (m), big = takes the whole depth of the ring, rho = radius, yaw = turn from tangent
const GROUPS = [
  { id: 'weed', kind: 'weed', gims: ['lighter', 'joint'], w: 0.36, big: true, rho: 0.6, yaw: 0 },
  { id: 'ash', kind: 'ash', gims: ['blunt'], w: 0.3, big: true, rho: 0.63 },
  { id: 'bowl', kind: 'bowl', gims: ['bowl'], w: 0.33, big: true, rho: 0.62 },
  { id: 'chips', kind: 'chips', w: 0.13 },
  { id: 'spinner', kind: 'spinner', gims: ['spinner'], w: 0.1 },
  { id: 'bottleA', kind: 'bottleA', gims: ['bottleA'], w: 0.13 },
  { id: 'phone', kind: 'phone', gims: ['phone'], w: 0.1 },
  { id: 'keys', kind: 'keys', w: 0.14 },
  { id: 'bottleB', kind: 'bottleB', gims: ['bottleB'], w: 0.13 },
  { id: 'chipBlue', kind: 'chipBlue', gims: ['chipBlue'], w: 0.09 },
  { id: 'phoneB', kind: 'phoneB', gims: ['phoneB'], w: 0.1 },
  { id: 'chipRed', kind: 'chipRed', gims: ['chipRed'], w: 0.09 },
  { id: 'coin', kind: 'coin', gims: ['coin'], w: 0.07 },
  { id: 'phoneC', kind: 'phoneC', gims: ['phoneC'], w: 0.1 },
  // (his 18 Dec 00:04 "a radion on the table"; 02:23 "make the whole radio a bit bigger"). It stands 0.105 x radio-face.js RADIO_K = 0.142 wide but
  // packs as 0.105 (at four players there is no more room in any gap without moving the rest): it grows in its place, between the two rows
  // (rowRho), so it stays inside the ring and the rim whichever way it turns to face a screen. layout-check measures its real footprint
  { id: 'radio', kind: 'radio', gims: ['radio'], w: 0.105, rowRho: [0.575, 0.67] },
];
const ROW = [0.565, 0.68]; // the two rows the small things stand in (inner, outer)
const GAPW = 0.016;

const RAKIJA_AT = { 2: { s: 1, f: 0.2, rho: 0.61 }, 3: { s: 2, f: 0.96, rho: 0.56 }, 4: { s: 2, f: 0.24, rho: 0.69 }, 5: { s: 0, f: 0.96, rho: 0.68 }, 6: { s: 3, f: 0.92, rho: 0.7 } };
const cache = new Map();
export function layoutFor(n) {
  if (cache.has(n)) return cache.get(n);
  const S = Math.min(1, ((TABLE_R_OF[n] || 0.74) - 0.02) / 0.72), items = [], dropped = [];
  for (let s = 0; s < n; s++) for (const it of seatItems(n, s)) items.push({ ...it, rho: it.rho * S });
  const mg = minGap(n), z = ZONE(n), avail = mg - z.l - z.r, rhoMid = 0.62 * S;
  const gaps = Array.from({ length: n }, (_, g) => ({ g, big: [], rows: [[], []], bigW: 0, rowW: [0, 0] }));
  const used = (gp) => gp.bigW + Math.max(gp.rowW[0], gp.rowW[1]);
  const cap = (avail + 0.08) * rhoMid + (n >= 6 ? 0.17 : 0.012); // (a big thing may reach into each seat's zone a little; at six the zones are all there is)
  for (const [i, G] of GROUPS.entries()) {
    // the gap with the most room left (ties: spread by a small shift so neighbours do not clump)
    let best = null, bs = -1e9;
    for (const gp of gaps) {
      let bw = gp.bigW, r0 = gp.rowW[0], r1 = gp.rowW[1];
      if (G.big) bw += G.w + GAPW; else if (r0 <= r1) r0 += G.w + GAPW; else r1 += G.w + GAPW;
      const room = cap - (bw + Math.max(r0, r1)), sc = room - 0.001 * ((gp.g - i * 2 + n * 9) % n);
      if (room >= 0 && sc > bs) { bs = sc; best = gp; }
    }
    if (!best) { dropped.push(G.id); continue; }
    if (G.big) { best.big.push(G); best.bigW += G.w + GAPW; } else { const r = best.rowW[0] <= best.rowW[1] ? 0 : 1; best.rows[r].push(G); best.rowW[r] += G.w + GAPW; }
  }
  // positions: bigs first, then the two rows of small things beside them, all centred in the gap's free interval
  for (const gp of gaps) {
    const tot = Math.max(0, used(gp) - GAPW), startRad = z.l + (avail - tot / rhoMid) / 2;
    let t = 0;
    const put = (G, tc, rho, extra = {}) => {
      const rad = startRad + tc / rhoMid;
      items.push({ id: G.id, kind: G.kind, gims: G.gims || [], mode: 'gap', s: gp.g, f: rad / mg, rho: rho * S, yaw: G.yaw || 0, w: G.w, ...extra });
    };
    for (const G of gp.big) { put(G, t + G.w / 2, G.rho); t += G.w + GAPW; }
    for (let r = 0; r < 2; r++) { let x = t; for (const G of gp.rows[r]) { put(G, x + G.w / 2, G.rowRho ? G.rowRho[r] : ROW[r], { row: r }); x += G.w + GAPW; } }
  }
  // (18 Dec, the radio's growing round) at four players the bigger radio and the switched-off phone shared a gap and stood on each other: the phone
  // lies just past seat 1 instead, flat in front of that player (searched: the only place on the full four-player table with room for it), turned
  // as `turn` from its anchor
  if (n === 4) { const pc = items.find((i) => i.id === 'phoneC'); if (pc) Object.assign(pc, { s: 1, f: 0.05, rho: 0.61 * S, turn: -0.15, row: undefined }); }
  // (19 Dec, his 00:32 "this person cant click joint from this pov can you move the radio slightly") where the radio stands in its own gap, so that
  // from no seat it hides another prop's click target (searched with radioSpot's per-screen moves: radioHides). Same gap as before, by the same seat.
  const RADIO_AT = { 2: { f: 0.86, rho: 0.575 }, 3: { f: 0.89, rho: 0.6 }, 4: { rho: 0.63 }, 5: { f: 0.8, rho: 0.66 } };
  if (RADIO_AT[n]) { const ri = items.find((i) => i.id === 'radio'); if (ri) Object.assign(ri, RADIO_AT[n]); }
  // (the drinks round, 21 Dec) the rakija bottle everyone pours from: in a gap, where test/rakija-spot.mjs measured it, on every screen at 2 to 6
  // players, hides no other prop's click spot, the pile, the deck wherever it goes or anybody's hand, nothing hides it, and it stands on nothing
  // (searched over every gap; layout-check.mjs measures it). Packed after everything else, so no other prop moves for it.
  if (RAKIJA_AT[n]) items.push({ id: 'rakija', kind: 'rakija', gims: [], mode: 'gap', ...RAKIJA_AT[n], w: 0.09 });   // (rho as measured: not scaled by S)
  const res = { items, dropped, S, minGap: mg };
  cache.set(n, res); return res;
}

// where an item stands on a screen: the angle round the table (rig.js convention: x = sin, z = cos), the radius, the turn.
// thetaOf(seat) = the screen's angle for a seat
export function placeItem(it, n, thetaOf) {
  const ts = thetaOf(it.s);
  if (it.mode === 'seat') return { ang: ts + it.phi, rho: it.rho, yaw: it.yaw || 0 };
  const tn = thetaOf((it.s + 1) % n); let d = (ts - tn) % TAU; if (d <= 1e-6) d += TAU;
  return { ang: ts - it.f * d, rho: it.rho, yaw: it.yaw || 0 };
}
export const xz = (p) => [Math.sin(p.ang) * p.rho, Math.cos(p.ang) * p.rho];

// the seats an item is near (for bots: which props a bot may reach for)
export function nearSeats(it, n) { return it.mode === 'seat' ? [it.s] : [it.s, (it.s + 1) % n]; }
// the ids a bot of seat `seat` may use for gimmick g: its own shot for a swig, otherwise things in its gaps and at its seat, else anything of that kind
export function idsForBot(g, seat, n) {
  const L = [];
  for (const it of layoutFor(n).items) for (const name of it.gims || []) if (gimmickOf(name) === g && !(it.kind === 'shot' && it.own !== seat)) L.push({ name, it });
  const near = L.filter((o) => nearSeats(o.it, n).includes(seat));
  return (near.length ? near : L).map((o) => o.name);
}
// the seat that owns an id (a shot glass is drunk by its owner alone), -1 for anything else
export function ownerOf(id) { const m = /^shot(\d+)$/.exec(id || ''); return m ? +m[1] : -1; }

// whose a lit phone is (the phones round, 19 Dec: "other peoples phones"): the seat it lies by, the nearer of the two its gap lies between. The
// same answer on every screen; -1 if it is not on the table
export function phoneSide(n, id) {
  const it = layoutFor(n).items.find((i) => i.id === id); if (!it) return -1;
  return it.mode === 'seat' ? it.s : it.f < 0.5 ? it.s : (it.s + 1) % n;
}
// is this prop within a seat's own reach? The same answer on every screen (it is about who the prop is tied to, not where a screen draws it):
// near = tied to his seat, or standing in a gap he borders; everything else is "across the table"
export function isNear(n, name, seat) {
  for (const it of layoutFor(n).items) if ((it.gims || []).includes(name)) return nearSeats(it, n).includes(seat);
  return false;
}

// ---- the radio on one screen (his 18 Dec 02:23 "make the whole radio a bit bigger"): where it stands, how it turns and how big it is drawn on
// the screen of seat `you` (radio-face.js radioPlace), grown across the table only as far as there is room: its real box (turned to that eye)
// may not reach any neighbour's real footprint (the phones and the weed tray as their rectangles, the rest as round ones), past the rim or
// inside the ring of the pile and the deck. Every screen works out its own; table-set.js draws it and layout-check.mjs measures it.
const FOOT = { shot: [[0, 0, 0.03]], cc: [[0, 0, 0.022], [0.036, 0.01, 0.017]], cl: [[0, 0, 0.032]], scen: [[0, 0, 0.055]], ash: [[0, 0, 0.07], [0.14, 0, 0.05]], bowl: [[-0.06, 0, 0.1], [0.11, 0, 0.054]], chips: [[0, 0, 0.032], [-0.057, 0.07, 0.014]], keys: [[0, 0, 0.05]], bottleA: [[0, 0, 0.055]], bottleB: [[0, 0, 0.055]], rakija: [[0, 0, 0.045]], spinner: [[0, 0, 0.05]], chipBlue: [[0, 0, 0.032]], chipRed: [[0, 0, 0.032]], coin: [[0, 0, 0.014]] };
const PHONE_YAW = { phone: 0.25, phoneB: -0.3, phoneC: 0.6 };   // (table-set.js: each phone lies turned this much from its anchor, plus its row's own turn)
// how a phone lies, from its anchor (table-set.js draws it so): its own turn plus its row's, or the place's own `turn`
export function phoneTurn(it, n) { return it.turn !== undefined ? it.turn : PHONE_YAW[it.kind] + (it.row === undefined ? 0 : 0.25 * (((it.id.length * 7 + n) % 5) - 2)); }
// how far a point is outside a turned rectangle (negative inside)
const outside = (R, x, z) => { const dx = x - R.x, dz = z - R.z, c = Math.cos(R.yaw), s = Math.sin(R.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c, ex = Math.abs(lx) - R.hx, ez = Math.abs(lz) - R.hz; return ex <= 0 && ez <= 0 ? Math.max(ex, ez) : Math.hypot(Math.max(ex, 0), Math.max(ez, 0)); };
const edge = (R, k = 12) => { const P = []; for (let i = 0; i <= k; i++) { const t = -1 + 2 * i / k; for (const [a, b] of [[t, -1], [t, 1], [-1, t], [1, t]]) { const lx = a * R.hx, lz = b * R.hz; P.push([R.x + lx * Math.cos(R.yaw) + lz * Math.sin(R.yaw), R.z - lx * Math.sin(R.yaw) + lz * Math.cos(R.yaw)]); } } return P; };
export function radioGap(box, shapes) {
  let g = 9; const pts = edge(box);
  for (const S of shapes) {
    if (S.r !== undefined) { g = Math.min(g, outside(box, S.x, S.z) - S.r); continue; }
    for (const [x, z] of pts) g = Math.min(g, outside(S, x, z));
    for (const [x, z] of edge(S)) g = Math.min(g, outside(box, x, z));
  }
  return g;
}
export const DECK_AT = { x: 0.45, z: 0, hx: 0.114, hz: 0.082 };   // (rig.js DECK and table-set.js deckHit: the deck lies there on every screen)
export function radioShapes(n, thetaOf, shift = null) {
  const out = [{ ...DECK_AT, yaw: 0, id: 'deck' }];
  for (const it of layoutFor(n).items) {
    if (it.id === 'radio') continue;
    const p = shiftedPlace(it, n, thetaOf, shift), c = Math.cos(p.ang), sn = Math.sin(p.ang), x = sn * p.rho, z = c * p.rho;
    if (PHONE_YAW[it.kind] !== undefined) out.push({ x, z, hx: 0.039, hz: 0.077, yaw: p.ang + phoneTurn(it, n), id: it.id });
    else if (it.kind === 'weed') out.push({ x, z, hx: 0.178, hz: 0.102, yaw: p.ang, id: it.id });
    else for (const [k, [dx, dr, r]] of (FOOT[it.kind] || []).entries()) out.push({ x: sn * (p.rho + dr) + c * dx, z: c * (p.rho + dr) - sn * dx, r, id: it.id, k, kind: it.kind, pick: it.pick });   // (k: which of its circles; the physics gives each its own height)
  }
  return out;
}
// ---- (18 Dec) nothing may stand between a player's eye and the radio's buttons or its display. The props that can (the tall ones) as upright
// cylinders: radius, height above the cloth, and where on their footprint (table-set.js: the bottle's body, a shot glass, the seed bowl,
// the ashtray, the weed tray and what lies on it, the chip stacks). The eye is CAM's: 1.25 m out from the middle and EYE_H above the cloth.
export const EYE_H = 1.3 - 0.742;   // (rig.js CAM.up over the cloth's top, TABLE_Y + 0.002)
const TALL = { bottleA: [[0, 0, 0.042, 0.285]], bottleB: [[0, 0, 0.042, 0.285]], rakija: [[0, 0, 0.038, 0.306]], shot: [[0, 0, 0.028, 0.071]], bowl: [[-0.06, 0, 0.1, 0.079]], ash: [[0, 0, 0.07, 0.04]], weed: [[-0.12, 0, 0.09, 0.045], [0, 0, 0.09, 0.045], [0.12, 0, 0.09, 0.045]], chips: [[0, 0, 0.032, 0.03]] };
// shift = { id, du, dv }: that prop drawn du along the cloth (tangent) and dv out from the middle from its place, on this screen only
export function shiftedPlace(it, n, thetaOf, shift) {
  const p = placeItem(it, n, thetaOf);
  if (!shift || shift.id !== it.id) return p;
  const rho = p.rho + shift.dv; return { ...p, ang: p.ang - shift.du / rho, rho };   // (+du toward the anchor's right: rig's tangent (cos, -sin))
}
export function radioOccluders(n, thetaOf, shift = null) {
  const out = [];
  for (const it of layoutFor(n).items) {
    const T = TALL[it.kind]; if (!T || it.id === 'radio') continue;
    const p = shiftedPlace(it, n, thetaOf, shift), c = Math.cos(p.ang), sn = Math.sin(p.ang);
    for (const [dx, dr, r, h] of T) out.push({ x: sn * (p.rho + dr) + c * dx, z: c * (p.rho + dr) - sn * dx, r, h, id: it.id });
  }
  return out;
}
// the points of the radio a player must see: each button (its middle and four points round it) and the display (a 3 x 3 grid), in its own frame
export function radioSights() {
  const out = [], z = RADIO_BODY.d / 2 + 0.002;
  for (const b of RADIO_BUTTONS) for (const [u, v] of [[0, 0], [-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) out.push({ id: b.id, x: b.x + u * b.w, y: b.y + v * b.h, z: z + BUTTON_DEPTH });
  const D = RADIO_BODY.disp; for (const u of [-0.4, 0, 0.4]) for (const v of [-0.35, 0, 0.35]) out.push({ id: 'display', x: u * D.w, y: D.y + v * D.h, z: z + 0.001 });
  return out;
}
// which of them are hidden from the eye (eyeX, EYE_H, eyeZ) by a tall prop, with the radio at spot S ({ x, z, yaw, boost }): [{ id, by }]
export function radioCovered(S, eyeX, eyeZ, occ, eyeH = EYE_H) {
  const hid = [], c = Math.cos(S.yaw), sn = Math.sin(S.yaw), B = S.boost || 1;
  for (const q of radioSights()) {
    const lx = q.x * B, ly = q.y * B, px = S.x + lx * c + q.z * sn, pz = S.z - lx * sn + q.z * c;
    for (const o of occ) {
      // the line from the eye to the point, where it passes the prop's axis closest (on the cloth's plane), and its height there
      const dx = px - eyeX, dz = pz - eyeZ, L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((o.x - eyeX) * dx + (o.z - eyeZ) * dz) / L2));
      if (t >= 0.999) continue;
      const cx = eyeX + dx * t - o.x, cz = eyeZ + dz * t - o.z; if (cx * cx + cz * cz > o.r * o.r) continue;
      // the line inside the circle from t0 to t1: hidden if it is lower than the prop's top anywhere in there (it is lowest at the far end)
      const half = Math.sqrt(Math.max(0, o.r * o.r - (cx * cx + cz * cz))) / Math.sqrt(L2), t1 = Math.min(0.999, t + half), y = eyeH + (ly - eyeH) * t1;
      if (t1 > Math.max(0, t - half) && y < o.h) { hid.push({ id: q.id, by: o.id }); break; }
    }
  }
  return hid;
}
// ---- (19 Dec, his 00:32 "this person cant click joint from this pov can you move the radio slightly") the radio may not stand in front of
// another prop's click target from any seat. Every clickable prop's click point (measured in table-set.js: its place on the cloth from its layout
// spot, du along and dv out, and its hit: radius and height); a prop counts as hidden when its middle, or any of four points half its radius
// round it (at the height a click would aim), is behind the radio's box from that eye.
export const CLICK = { lighter: ['weed', 0.02, 0.066, 0.04, 0.02], joint: ['weed', 0.07, -0.056, 0.075, 0.022], blunt: ['ash', 0.0389, 0.0113, 0.075, 0.025],
  bowl: ['bowl', -0.06, 0, 0.105, 0.08], spinner: ['spinner', 0, 0, 0.052, 0.012], phone: ['phone', 0, 0, 0.075, 0.012], phoneB: ['phoneB', 0, 0, 0.075, 0.012],
  phoneC: ['phoneC', 0, 0, 0.075, 0.012], chipBlue: ['chipBlue', 0, 0, 0.036, 0.012], chipRed: ['chipRed', 0, 0, 0.036, 0.012], coin: ['coin', 0, 0, 0.026, 0.006],
  bottleA: ['bottleA', 0, 0, 0.055, 0.3], bottleB: ['bottleB', 0, 0, 0.055, 0.3], rakija: ['rakija', 0, 0, 0.05, 0.31], shot: ['shot', 0, 0, 0.05, 0.08], cc: ['cc', 0, 0, 0.03, 0.008], cl: ['cl', 0, 0, 0.04, 0.022] };
export function clickTargets(n, thetaOf, shift = null) {
  const out = [];
  for (const it of layoutFor(n).items) {
    const names = it.kind === 'shot' || it.kind === 'cc' || it.kind === 'cl' ? [it.kind] : Object.keys(CLICK).filter((k) => CLICK[k][0] === it.kind);
    if (!names.length) continue;
    const p = shiftedPlace(it, n, thetaOf, shift), tx = Math.cos(p.ang), tz = -Math.sin(p.ang), rx = Math.sin(p.ang), rz = Math.cos(p.ang);
    for (const k of names) {
      const [, du, dv, r, h] = CLICK[k], cx = rx * p.rho + tx * du + rx * dv, cz = rz * p.rho + tz * du + rz * dv, y = Math.min(h * 0.6, 0.12);   // (a bottle is aimed at low on its body)
      out.push({ id: it.kind === 'shot' || it.kind === 'cc' || it.kind === 'cl' ? it.id : k, pts: [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].map(([a, b2]) => [cx + (tx * a + rx * b2) * r, y, cz + (tz * a + rz * b2) * r]) });
    }
  }
  return out;
}
// is the line from the eye to (px, py, pz) through the radio's box at spot S? (its body: RADIO_BODY.w x (y0 + h) x d, drawn x boost wide and tall)
export function behindRadio(S, eyeX, eyeZ, px, py, pz, eyeH = EYE_H) {
  const c = Math.cos(S.yaw), sn = Math.sin(S.yaw), B = S.boost || 1, toL = (x, y, z) => { const dx = x - S.x, dz = z - S.z; return [(dx * c - dz * sn) / B, y / B, dx * sn + dz * c]; };
  const a = toL(eyeX, eyeH, eyeZ), b = toL(px, py, pz), lo = [-RADIO_BODY.w / 2, 0, -RADIO_BODY.d / 2], hi = [RADIO_BODY.w / 2, RADIO_BODY.y0 + RADIO_BODY.h, RADIO_BODY.d / 2];
  let t0 = 0, t1 = 1;
  for (let i = 0; i < 3; i++) { const d = b[i] - a[i]; if (Math.abs(d) < 1e-12) { if (a[i] < lo[i] || a[i] > hi[i]) return false; continue; } let u = (lo[i] - a[i]) / d, v = (hi[i] - a[i]) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false; }
  return t1 > 0 && t0 < 0.999;
}
// the props whose click target the radio hides from this eye: [id]. Hidden = its middle is behind the radio, or two of the four points round it
// are (a prop still half in sight is clicked where it shows: the pick takes the prop under the mouse, wherever the radio stands)
export function radioHides(S, eyeX, eyeZ, targets) {
  return targets.filter((T) => { const b = T.pts.map(([x, y, z]) => behindRadio(S, eyeX, eyeZ, x, y, z)); return b[0] || b.slice(1).filter(Boolean).length >= 2; }).map((T) => T.id);
}

// thetaOf(seat) = the angle this screen draws a seat at (table-set.js / rig.js); eye = that screen's eye on the cloth; rimR = the table's radius.
// Where a tall prop would hide any of its buttons or its display from this eye, the radio is nudged on this screen (a few cm round the table or
// in and out, the smallest move that clears it and keeps it off its neighbours); the props themselves stay where they are.
export function radioSpot(n, thetaOf, eyeX, eyeZ, rimR) {
  const it = layoutFor(n).items.find((i) => i.id === 'radio'); if (!it) return null;
  const p = placeItem(it, n, thetaOf), shapes = radioShapes(n, thetaOf), ring = n === 2 ? 0.44 : 0.5, occ = radioOccluders(n, thetaOf);
  const inRim = (b) => { for (const [x, z] of edge(b, 4)) { const rr = Math.hypot(x, z); if (rr > rimR - 0.006) return -1; if (rr < ring) return 1; } return 0; };
  const at = (ang, rho) => ({ ...radioPlace(ang, rho, eyeX, eyeZ, (b) => radioGap(b, shapes) >= 0.003, inRim), ang, layoutRho: p.rho });
  const S0 = at(p.ang, p.rho), tg = clickTargets(n, thetaOf);
  // fine on this screen: its buttons and display in sight, and no other prop's click target behind it (his 19 Dec 00:32)
  const memo = new Map(), lists = (shift) => { const k = shift ? shift.id + shift.du + '/' + shift.dv : ''; let L = memo.get(k); if (!L) memo.set(k, (L = shift ? [radioOccluders(n, thetaOf, shift), clickTargets(n, thetaOf, shift)] : [occ, tg])); return L; };
  const bad = (S, shift) => { const [o, t] = lists(shift); return radioCovered(S, eyeX, eyeZ, o).length + radioHides(S, eyeX, eyeZ, t).length; };
  if (!bad(S0, null)) return S0;
  const gap0 = radioGap({ ...S0, hx: S0.boost * RADIO_BODY.w / 2, hz: RADIO_BODY.d / 2 }, shapes), tries = [];
  for (let dt = -0.16; dt <= 0.1601; dt += 0.01) for (let dr = -0.04; dr <= 0.0401; dr += 0.01) tries.push([dt, dr, Math.hypot(dt, dr)]);
  tries.sort((a, b) => a[2] - b[2]);
  let least = { S: S0, k: bad(S0, null) };   // (the least bad place, if nothing is fine: layout-check says so)
  for (const [dt, dr] of tries) {
    const rho = p.rho + dr, S = at(p.ang + dt / rho, rho), b = { ...S, hx: S.boost * RADIO_BODY.w / 2, hz: RADIO_BODY.d / 2 };
    if (inRim(b) !== 0 || radioGap(b, shapes) < Math.min(gap0, 0) - 0.001) continue;
    const k = bad(S, null); if (!k) return { ...S, nudged: Math.hypot(dt, dr) };
    if (k < least.k) least = { S: { ...S, nudged: Math.hypot(dt, dr) }, k };
  }
  // the radio cannot move clear on its own (its neighbours are too close): the bottle in the way also stands a little aside on this screen (only a
  // bottle, and only where it stands: the beer-throw round reads its id and layout place, which stay as they are). The smallest pair of moves wins.
  const RIM = (x, z, r) => { const rr = Math.hypot(x, z); return rr + r <= rimR - 0.006 && rr - r >= ring; };
  for (const id of [...new Set(radioCovered(S0, eyeX, eyeZ, occ).map((h) => h.by))].filter((x) => /^bottle[AB]$/.test(x))) {
    const bit = layoutFor(n).items.find((i) => i.id === id), others = radioShapes(n, thetaOf).filter((q) => q.id !== id);
    const bottleAt = (sh) => { const P = shiftedPlace(bit, n, thetaOf, sh); return { x: Math.sin(P.ang) * P.rho, z: Math.cos(P.ang) * P.rho }; };
    const matGap = (q, box) => radioGap({ x: q.x, z: q.z, yaw: 0, hx: 0.0001, hz: 0.0001 }, [...others, box]) - 0.056;
    const g0 = matGap(bottleAt(null), { ...S0, hx: S0.boost * RADIO_BODY.w / 2, hz: RADIO_BODY.d / 2 }), moves = [];
    for (const [dt, dr] of tries.filter((t) => t[2] <= 0.0801)) for (let du = -0.16; du <= 0.1601; du += 0.02) for (let dv = -0.06; dv <= 0.0601; dv += 0.02) moves.push([dt, dr, du, dv, Math.hypot(dt, dr) + Math.hypot(du, dv)]);
    moves.sort((x, y) => x[4] - y[4]);
    // (each radio place and each bottle place worked out once: the pairs only combine them)
    const radioAt = new Map(), bottle = new Map();
    const R = (dt, dr) => { const k = dt + '/' + dr; let v = radioAt.get(k); if (!v) { const rho = p.rho + dr, S = at(p.ang + dt / rho, rho), box = { ...S, hx: S.boost * RADIO_BODY.w / 2, hz: RADIO_BODY.d / 2 }; radioAt.set(k, (v = { S, box, ok: inRim(box) === 0 })); } return v; };
    const Bt = (du, dv) => { const k = du + '/' + dv; let v = bottle.get(k); if (!v) { const shift = { id, du: +du.toFixed(3), dv: +dv.toFixed(3) }, q = bottleAt(shift); bottle.set(k, (v = { shift, q, ok: RIM(q.x, q.z, 0.056), sh: null })); } return v; };
    for (const [dt, dr, du, dv] of moves) {
      const b = Bt(du, dv); if (!b.ok) continue;
      const r = R(dt, dr); if (!r.ok || matGap(b.q, r.box) < Math.min(g0, 0) - 0.001) continue;
      if (!b.sh) b.sh = radioShapes(n, thetaOf, b.shift);
      if (radioGap(r.box, b.sh) < Math.min(gap0, 0) - 0.001) continue;
      if (!bad(r.S, b.shift)) return { ...r.S, nudged: Math.hypot(dt, dr), shift: b.shift };
    }
  }
  return least.S;   // (nothing clears it: layout-check says so)
}
