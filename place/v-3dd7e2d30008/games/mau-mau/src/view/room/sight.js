// WHAT EACH SEAT CAN SEE OF THE ROOM'S WALLS (the room round, 20 Dec; the walls round, 21 Dec): pure maths (no three.js), for the one-world rule 3 in the
// real room (room-walls.md "What must be seen"): from every seat at every count, 2 to 6, the high things on the wall that seat faces (both half walls
// for a seat facing a corner) are seen whole over the heads.
// The camera sits at the viewer's head and the others sit on the arc in front of him (rig.js arrange: the same on every screen, whoever the viewer is).
// The room is fixed to the even table (slots.js REAL_YAW), so what a seat sees depends on its seat number and the count: viewToRoom() puts the camera
// and the others' cylinders into ROOM coordinates for seat `you` of `n`, and seenFrom() casts the lines from the camera to each target's sample points.
// Each person is a cylinder (a seat's body and head) with a hat over it; a point of the wall is seen when the line from the camera to it crosses none.
import { arcOffsets, CAM } from '../rig.js';
import { REAL_YAW, HIGH, facedWalls } from './slots.js';

const PI = Math.PI;
// a person: a cylinder this wide, from the lap to the top of the head, this far from the table's centre, and the hat over it as steps (narrower, higher).
// MEASURED: a ray cast straight down on each head of the six casts (at six seats, twice, 2 to 3 cm grid; the check does it again, room-check.mjs) gives the
// highest point 1.625 m (the chef's toque) and, for what is above 1.3 / 1.4 / 1.5 / 1.6 m, a footprint of at most 0.19 / 0.18 / 0.17 / 0.08 m round its middle;
// the model adds 3 cm for the sway: the body and head 0.26 round up to 1.46 m, the hat 0.21 round to 1.56 and its top puff 0.12 round to 1.65
// (the walls round: the heads lean in and out, measured 0.74 to 1.12 m from the table's middle over every cast and count, the chef's 0.84 to 0.99: the hat's
// steps stand at both ends of his lean, `hatAt`, as the real room's side walls are seen past him at angles where 16 cm of lean shows)
export const BODY = { r: 0.26, y0: 0.55, y1: 1.46, at: 1.02, hatAt: [0.86, 1.02], hat: [{ r: 0.21, y0: 1.40, y1: 1.56 }, { r: 0.12, y0: 1.56, y1: 1.65 }] };

export function people(n) {                                         // the others' cylinders in the viewer's frame (x right, z toward him, the table's centre at 0)
  const out = [];
  if (n >= 2) for (const th of arcOffsets(n - 1)) {
    const x = -BODY.at * Math.sin(th), z = -BODY.at * Math.cos(th);
    out.push({ x, z });                                              // (the body and head: BODY's own size)
    for (const R of BODY.hatAt) for (const h of BODY.hat) out.push({ x: x * R / BODY.at, z: z * R / BODY.at, r: h.r, y0: h.y0, y1: h.y1 });   // a hat over it: narrower, higher (the chef's toque), at both ends of his lean
  }
  return out;
}
// is the segment from the camera c = [x, y, z] to p = [x, y, z] blocked by any cylinder: a person (BODY's size) or an obstacle { x, z, r, y0, y1 }
// (the ceiling lamp over the table: place-soba.js measures its shade in bands from the real piece, so a heavy shade hung low counts too)
export function blocked(c, p, ppl) {
  const dx = p[0] - c[0], dz = p[2] - c[2], dy = p[1] - c[1], a = dx * dx + dz * dz; if (a < 1e-9) return false;
  for (const q of ppl) {
    const qr = q.r != null ? q.r : BODY.r, qy0 = q.y0 != null ? q.y0 : BODY.y0, qy1 = q.y1 != null ? q.y1 : BODY.y1;
    const fx = c[0] - q.x, fz = c[2] - q.z, b = 2 * (fx * dx + fz * dz), cc = fx * fx + fz * fz - qr * qr, disc = b * b - 4 * a * cc;
    if (disc <= 0) continue;
    const s = Math.sqrt(disc), t0 = Math.max(0, (-b - s) / (2 * a)), t1 = Math.min(1, (-b + s) / (2 * a));
    if (t1 <= t0) continue;
    const y0 = c[1] + dy * t0, y1 = c[1] + dy * t1;
    if (Math.max(y0, y1) > qy0 && Math.min(y0, y1) < qy1) return true;
  }
  return false;
}
// a rotationally even obstacle on the axis (0, 0) (the lamp over the table) from the points of its mesh [[x, y, z], ...] in room coordinates: one cylinder
// per band of `h` metres of height, as wide as the points in it reach from the axis (plus a little)
export function obstacleBands(pts, h = 0.1, pad = 0.02) {
  const bands = new Map();
  for (const p of pts) { const k = Math.floor(p[1] / h), r = Math.hypot(p[0], p[2]), q = bands.get(k) || { r: 0, lo: 1e9, hi: -1e9 }; q.r = Math.max(q.r, r); q.lo = Math.min(q.lo, p[1]); q.hi = Math.max(q.hi, p[1]); bands.set(k, q); }
  return [...bands.values()].filter((q) => q.r > 0.005).map((q) => ({ x: 0, z: 0, r: q.r + pad, y0: q.lo, y1: Math.max(q.hi, q.lo + 0.005) }));   // (a band reaches as low and as high as its own points)
}
export const cameraAt = () => [0, CAM.up, CAM.back];
// THE REAL ROOM: a point of the viewer's frame (x right, z toward him, the table's middle at 0) in ROOM coordinates, for seat `you` of `n`. The viewer's
// world angle is a = -you * 2PI / n (rig.js seatAngle) and the room is turned by REAL_YAW in the world, so room = R(a - REAL_YAW) . viewer.
export function viewToRoom(you, n) {
  const th = -you * 2 * PI / n - REAL_YAW, c = Math.cos(th), s = Math.sin(th);
  return (p) => (p.length === 3 ? [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c] : null);
}
// the camera and the others' cylinders of seat `you` of `n`, in ROOM coordinates
export function seatScene(you, n) {
  const f = viewToRoom(you, n), cam = f(cameraAt());
  const ppl = people(n).map((q) => { const r = f([q.x, 0, q.z]); return { ...q, x: r[0], z: r[2] }; });
  return { cam, ppl, gaze: facedWalls(you, n) };
}
// the bearing (radians, 0 = straight ahead) and elevation of a room point from seat `you`'s camera
export function bearingOf(you, n, p) {
  const { cam } = seatScene(you, n);
  const dx = p[0] - cam[0], dz = p[2] - cam[2], dir = facedWalls(you, n).gaze, fx = Math.sin(dir), fz = Math.cos(dir);
  const fwd = dx * fx + dz * fz, side = dx * fz - dz * fx;
  return { bearing: Math.atan2(side, fwd), elev: Math.atan2(p[1] - cam[1], Math.hypot(dx, dz)), fwd };
}
// the camera's field: the half widths (radians) at the 16:9 screen he plays on (rig.js CAM.fov is the vertical field)
export const FIELD = (() => { const v = CAM.fov * PI / 360; return { half: Math.atan(Math.tan(v) * 16 / 9), up: v - (CAM.down || 0), down: v + (CAM.down || 0) }; })();
// what a seat must see is the middle of its view: as wide as the far wall is from a seat that faces it square (atan(3 / 4.25), 35 degrees, and 1 more).
// Past it, at about 40 degrees either side, sit his two side neighbours, right beside him: their heads cover the edges of his screen, as in life
// (the walls round's call: the whole 49-degree half field is measured too, and logged, but not held)
export const MUST = 36 * PI / 180;
// a seat facing a corner sees the two half walls that meet there: is room point c on wall w's half next to the corner of walls ws[0] and ws[1]
const SIDE = { N: ['z', -1], S: ['z', 1], W: ['x', -1], E: ['x', 1] };
function inHalf(ws, w, c) {
  const other = ws[0] === w ? ws[1] : ws[0], [ax, sg] = SIDE[other];     // the corner lies toward the other wall
  return (ax === 'x' ? c[0] : c[2]) * sg >= 0;
}
// the targets seat `you` of `n` must see: the high things (slots.js HIGH) on the wall it faces (a corner: the two half walls that meet there) whose
// middle is in its frame
//   targets: [{ name, pts: [[x, y, z] room] }] (every high thing there is); returns the subset with { bearing } added
export function seatTargets(you, n, targets, half = MUST) {
  const fw = facedWalls(you, n), out = [];
  for (const t of targets) {
    if (!fw.walls.includes(HIGH[t.name])) continue;
    const c = t.pts.reduce((a, p) => [a[0] + p[0] / t.pts.length, a[1] + p[1] / t.pts.length, a[2] + p[2] / t.pts.length], [0, 0, 0]);
    if (fw.corner && !inHalf(fw.walls, HIGH[t.name], c)) continue;     // a corner: the half of each wall that meets it
    const b = bearingOf(you, n, c); if (b.fwd <= 0.2 || Math.abs(b.bearing) > half || b.elev > FIELD.up - 0.01) continue;
    out.push({ ...t, bearing: b.bearing, elev: b.elev });
  }
  return out;
}
// the share of a target's points seat `you` of `n` sees past the people (the model) and `extra` cylinders (the lamp's bands)
export function seenFrom(you, n, target, extra = []) {
  const { cam, ppl } = seatScene(you, n), all = ppl.concat(extra); let vis = 0;
  for (const p of target.pts) if (!blocked(cam, p, all)) vis++;
  return target.pts.length ? vis / target.pts.length : 1;
}
// every seat at every count, 2 to 6: { 'n4 s1': { plates: 1, antlers: 1 }, ... } and the worst share
export function sightTable(targetsFor, extra = [], half = MUST) {
  const rows = {}; let worst = 1, at = ''; const all = targetsFor();
  for (let n = 2; n <= 6; n++) for (let you = 0; you < n; you++) {
    const row = {}; for (const t of seatTargets(you, n, all, half)) { const sh = +seenFrom(you, n, t, extra).toFixed(2); row[t.name] = sh; if (sh < worst) { worst = sh; at = `n${n} seat${you} ${t.name}`; } }
    rows[`n${n} s${you}`] = row;
  }
  return { rows, worst, at };
}
