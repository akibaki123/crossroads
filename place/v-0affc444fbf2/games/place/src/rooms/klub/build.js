// THE CLUB's look (its tables: sets.js): carpet, red cloth over dark boards with a brass rail, wall lamps and drapes, the curtain's gold opening, the stage and the bar as plain shapes, the band's stage with its blue cloth, the lamps where the
// tables go. In the house's metres (plan.js), so the pile is moved back by where the room stands.
import * as K from './draw.js';
import { passage } from './hall.js';
import { speakers } from '../arcade/speakers.js';
import { hungLamp } from '../../kit/things.js';
import { sets, BARE } from './sets.js';
import { POKER } from './tables.js';
import { STOOL, DRINK, GUESTS, stools } from './bar.js';
import { Dancer } from './dancer/dancer.js';
import { Guests } from './guests.js';
import { blobTex } from '../../../../mau-mau/src/view/people.js';
import { poker } from '../poker/play.js';
import { OUT, HALL, PASS, MOUTH, HIGH, LOW, C, spot, STAGE, BAR, BAND, LATER, ORIGIN, LOUD } from './plan.js';
const PI = Math.PI, R = PI / 180, near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01, away = (a, x, z, r) => Math.hypot(a[0] - x, a[1] - z) > r;
const BRASS = { color: 0xb88644, mat: 'chrome' }, GOLD = { color: 0xd89a34, mat: 'lacquer', gloss: 1 }, CLOTH = { color: 0x7a1c34, mat: 'cloth' }, BOARDS = { color: 0x3a1418, mat: 'boards' }, RUG = { color: 0x4a1426, mat: 'carpet' }, NEON = (bright, color = 0xff5a98) => ({ color, mat: 'glow', bright });
const inPass = (e) => PASS.some((q, i) => i < PASS.length - 1 && near(q, e.a) && near(PASS[i + 1], e.b)), isDoor = (e) => near(e.a, OUT[OUT.length - 2]) && near(e.b, OUT[OUT.length - 1]), byBand = (e) => [e.a, e.b].every((q) => BAND.deep(q) > 0.2 && Math.abs(BAND.side(q)) < 2.75);
export async function build(kit) {
  const p = kit.pile; p.at(-ORIGIN[0], 0, -ORIGIN[1]);
  K.flat(p, OUT, 0, true, RUG, 0.4); K.flat(p, HALL, HIGH, false, { color: 0x1c0c18, mat: 'plaster' }, 0.55); K.flat(p, PASS, LOW, false, { color: 0x3a1420, mat: 'plaster' }, 0.3); await kit.breath();
  for (const e of K.edges(OUT)) { if (isDoor(e)) { portal(p, e); continue; } wall(p, e, inPass(e) ? LOW : HIGH); } await kit.breath();
  passage(p, kit.art); await kit.breath(); dress(p); await kit.breath();
  stage(p); bar(p); seats(p); await kit.breath(); band(p); lamps(p); await kit.breath(); const S = sets(kit); p.end(); const loud = speakers(kit, LOUD); await kit.breath();
  const K1 = await poker(kit, POKER), P = people(kit); return { ...K1, play: { ...K1.play, ...P.play }, guests: P.guests, dancer: P.girl, hear(dt, t) { P.near(); if (K1.hear) K1.hear(dt, t); }, frame(dt, t) { S.frame(t); K1.frame(dt, t); P.frame(dt); loud.frame(dt, kit.radio && kit.radio()); } };
}
function wall(p, e, top) {
  K.up(p, e.a, e.b, 0, 1.1, e.n, BOARDS); K.up(p, e.a, e.b, 1.1, top, e.n, CLOTH);
  const a = [e.a[0] + e.n[0] * 0.02, 1.12, e.a[1] + e.n[1] * 0.02], b = [e.b[0] + e.n[0] * 0.02, 1.12, e.b[1] + e.n[1] * 0.02]; for (const q of [a, b]) p.ball(0.027, { x: q[0], y: q[1], z: q[2], ...BRASS }, 10, 8); p.rod(a, b, 0.025, { ...BRASS, seg: 10 });
}
// the curtain's opening: cloth over it, its own gold cheeks through the wall, posts with a line of light. The curtain itself hangs in the entrance (rooms/ulaz)
function portal(p, e) {
  const X = ORIGIN[0], z0 = ORIGIN[1] - 0.85, z1 = ORIGIN[1] + 0.85, Q = [[X, z0], [X + 0.2, z0], [X + 0.2, z1], [X, z1]], dark = { color: 0x2c0e14, mat: 'lacquer', gloss: 1 }, bead = { color: 0xe0b064, mat: 'chrome' };
  K.up(p, e.a, e.b, 2.1, HIGH, [-1, 0], CLOTH, 0.3); K.flat(p, Q, 0.004, true, RUG, 0.3); K.flat(p, Q, 2.09, false, GOLD, 0.3); K.up(p, [X, z0 + 0.012], [X + 0.2, z0 + 0.012], 0, 2.1, [0, 1], GOLD); K.up(p, [X, z1 - 0.012], [X + 0.2, z1 - 0.012], 0, 2.1, [0, -1], GOLD);
  p.at(X, 0, ORIGIN[1], -PI / 2); for (const x of [-0.9, 0.9]) { p.box(0.12, 2.1, 0.1, { x, y: 1.05, z: 0.04, ...dark, fine: 0.3 }); for (const s of [-1, 1]) p.box(0.012, 2.1, 0.012, { x: x + s * 0.046, y: 1.05, z: 0.094, ...bead }); p.box(0.02, 2.24, 0.02, { x: x * 0.985 / 0.9, y: 1.12, z: 0.05, ...NEON(2.4) }); }
  p.box(1.92, 0.13, 0.1, { y: 2.155, z: 0.04, ...dark, fine: 0.3 }); for (const s of [-1, 1]) p.box(1.92, 0.012, 0.012, { y: 2.155 + s * 0.051, z: 0.094, ...bead }); p.box(1.99, 0.02, 0.02, { y: 2.25, z: 0.05, ...NEON(2.4) }); p.end();
}
// along the wall, wherever nothing else is: a brass lamp, a drape, a lamp, ...
function dress(p, gap = 1.55) {
  let l = 0, next = gap * 0.5, k = 0; const free = (x, z) => (z < PASS[0][1] || x < PASS[0][0] - 1.1) && MOUTH.every((q) => away(q, x, z, 1.05)) && away(ORIGIN, x, z, 1.75) && away(BAND.at(0, 1.2), x, z, 3.1) && BARE.every(([a, b, d]) => Math.hypot(a - x, b - z) > d);
  for (const e of K.edges(OUT)) {
    for (; next < l + e.m; next += gap) {
      const t = (next - l) / e.m, x = e.a[0] + (e.b[0] - e.a[0]) * t, z = e.a[1] + (e.b[1] - e.a[1]) * t; k++; if (!free(x, z)) continue;
      if (k % 2) { p.at(x + e.n[0] * 0.06, 0, z + e.n[1] * 0.06, Math.atan2(e.n[0], e.n[1])); p.box(0.1, 0.16, 0.08, { y: 2.0, color: 0xc89a48, mat: 'metal' }); for (const s of [-1, 1]) { p.cyl(0.045, 0.075, 0.13, 10, { x: s * 0.13, y: 2.14, z: 0.07, color: 0xffb070, mat: 'glow', bright: 1.6 }); p.rod([0, 2.0, 0.04], [s * 0.13, 2.07, 0.07], 0.01, { color: 0xc89a48, mat: 'chrome' }); } p.halo(1.3, 1.3, { y: 2.15, z: 0.09, color: 0xff8a50, bright: 0.34 }); p.end(); }
      else K.drape(p, [x - e.n[1] * 0.55, z + e.n[0] * 0.55], [x + e.n[1] * 0.55, z - e.n[0] * 0.55], 0.02, HIGH - 0.02, e.n, 0x56102a, 0x741838, 0.16);
    }
    l += e.m;
  }
}
// the round stage, its pole, and the ring of lamps over it
function stage(p) {
  const [x, z] = C; K.stage(p, Array.from({ length: 36 }, (_, i) => spot(i * 10, STAGE.r)), 0, STAGE.y);
  p.cyl(0.0225, 0.0225, HIGH - STAGE.y, 20, { x, y: (HIGH + STAGE.y) / 2, z, color: 0xaab0ba, mat: 'chrome', fine: 0.3 }); for (const y of [STAGE.y + 0.012, HIGH - 0.02]) p.cyl(0.075, 0.085, 0.024, 20, { x, y, z, color: 0xd8a848, mat: 'chrome' });
  p.ring(1.75, 0.05, { x, y: HIGH - 0.3, z, rx: PI / 2, color: 0xd8a848, mat: 'chrome' }, 8, 48); p.ring(1.75, 0.02, { x, y: HIGH - 0.36, z, rx: PI / 2, ...NEON(2.6, 0xff60a0) }, 6, 48);
  for (let i = 0; i < 6; i++) { const a = i * 60 + 17, q = spot(a, 1.75), t = spot(a + 149, 0.6); K.spot(p, q[0], HIGH - 0.4, q[1], t[0], STAGE.y, t[1], [0xff70a0, 0xffb060, 0xa060ff][i % 3], 0.028); }
}
// the bar: a counter in a ring with its one gap, a brass rail for the feet along it
function bar(p) {
  const n = 40, step = (360 - 2 * BAR.half) / n, w = 2 * BAR.out * Math.sin(step * R / 2); for (let i = 0; i < n; i++) { const a = BAR.gate + BAR.half + (i + 0.5) * step, q = spot(a, 2.7); p.at(q[0], 0, q[1], a * R); p.box(w * 0.97, 1.02, 0.42, { y: 0.51, ...BOARDS, fine: 0.35 }); p.box(w * 1.05, 0.055, 0.62, { y: 1.05, z: 0.04, color: 0x6a3018, mat: 'wood', gloss: 0.95, fine: 0.3 }); p.box(w * 1.06, 0.02, 0.02, { y: 1.012, z: 0.35, ...NEON(2.4, 0xff5a90) }); p.end(); }
}
// the stools: a round red cushion on a brass foot; the rail their feet are on; a paper mat before each, an ashtray between two
function seats(p) {
  const RED = { color: 0x8a1c30, mat: 'cloth' }, foot = { color: 0xc89a48, mat: 'chrome' };
  for (const { at: [x, z], a } of stools) { p.cyl(STOOL.wide, STOOL.wide - 0.012, 0.07, 20, { x, y: STOOL.top - 0.035, z, ...RED }); p.ring(STOOL.wide - 0.004, 0.009, { x, y: STOOL.top - 0.066, z, rx: PI / 2, ...foot }, 6, 24); p.cyl(0.026, 0.026, STOOL.top - 0.08, 10, { x, y: (STOOL.top - 0.08) / 2, z, ...foot }); p.cyl(0.06, 0.19, 0.03, 20, { x, y: 0.015, z, ...foot }); void a; }
  const n = 60, g0 = BAR.gate + BAR.half + 1, w = 360 - 2 * BAR.half - 2; for (let i = 0; i < n; i++) { const a = spot(g0 + w * i / n, STOOL.rail), b = spot(g0 + w * (i + 1) / n, STOOL.rail); p.rod([a[0], STOOL.foot - 0.022, a[1]], [b[0], STOOL.foot - 0.022, b[1]], 0.022, { ...foot, seg: 8 }); if (i % 4 === 2) { const q = spot(g0 + w * i / n, BAR.out - 0.05); p.rod([a[0], STOOL.foot - 0.022, a[1]], [q[0], STOOL.foot - 0.022, q[1]], 0.012, { ...foot, seg: 6 }); } }
  for (const { at: [x, z], a, k } of stools) { p.at(x, STOOL.counter, z, a * R + PI); const has = GUESTS.find((g) => g.on === k); if (!has || has.has !== 'glass') p.cyl(0.047, 0.047, 0.003, 20, { x: DRINK.x, y: 0.0015, z: DRINK.z, color: k % 2 ? 0xe8dcc0 : 0xd8b060, mat: 'paint' }); p.end(); if (k % 3 === 1) { const q = spot(a + 11.25, 2.78); p.at(q[0], STOOL.counter, q[1], a * R); p.cyl(0.06, 0.05, 0.022, 18, { y: 0.011, color: 0x1a1216, mat: 'lacquer', gloss: 1 }); p.cyl(0.046, 0.046, 0.002, 18, { y: 0.0225, color: 0x4a4446 }); p.end(); } }
}
// HER, THE GUESTS, AND SITTING DOWN. She and they are asked for when somebody is in the entrance or in here
function people(kit) {
  const r = kit.room, c = Math.cos(r.yaw), s = Math.sin(r.yaw), world = (x, z) => [r.x + x * c + z * s, r.z - x * s + z * c], M = world(C[0] - ORIGIN[0], C[1] - ORIGIN[1]), at = [M[0], r.y + STAGE.y, M[1]];
  const girl = new Dancer({ at, group: kit.group, breath: kit.breath, blob: blobTex() }), guests = new Guests({ kit, world, head: () => girl.head, F: () => girl.F }), play = {};
  const near = () => { const h = kit.H, me = kit.eye(), here = kit.inside(); if (here) { girl.want('far'); if (girl.C.far) girl.want('near'); guests.want(); return; } const D = me && h.rooms.get('ulaz'), f = D && D.doors.desno; if (f && Math.hypot(me.x - f.x, me.z - f.z) < 7) { girl.want('far'); guests.want(); } };
  // on a stool: he looks round with the mouse, his body turns after his eyes; E or a step gets him up
  for (const u of kit.uses.filter((u) => u.stool != null)) {
    const S = { yaw: 0, pitch: 0, t: 0, was: true, up: false }; u.does = () => ({ kind: 'seat', x: u.x, y: r.y, z: u.z, yaw: u.yaw, h: STOOL.top, table: STOOL.counter + 0.01, reach: 0.12, wide: 0.03, rest: STOOL.foot, cards: 0 });
    play[u.name] = { start() { S.yaw = S.pitch = S.t = 0; S.was = true; S.up = false; }, end() { u.look = null; },
      hand(dt, i) { S.t += dt; S.yaw = Math.max(-2.3, Math.min(2.3, S.yaw - i.dx * 0.0021)); S.pitch = Math.max(-1.0, Math.min(0.8, S.pitch - i.dy * 0.0021)); const k = !!(i.keys.KeyW || i.keys.KeyS || i.keys.KeyA || i.keys.KeyD); if (k && !S.was && S.t > 0.4) S.up = true; S.was = k; u.look = { yaw: u.yaw + S.yaw, pitch: 0.12 + S.pitch }; },
      frame(dt, i) { const e = u.eyes, t = Math.min(1, S.t / 0.6), k = t * t * (3 - 2 * t), Y = u.yaw + S.yaw, f = Math.max(0, Math.cos(S.yaw)) * e.out, q = [u.x + Math.sin(u.yaw) * f, r.y + e.y + 0.004 * Math.sin(S.t * 1.3), u.z + Math.cos(u.yaw) * f], p0 = Math.atan2(r.y + e.to[1] - q[1], Math.hypot(at[0] - q[0], at[2] - q[2])), E = i.eye, mix = (a, b) => a + (b - a) * k, d = Math.atan2(Math.sin(Y - E.yaw), Math.cos(Y - E.yaw)); return { num: null, bar: 0, stay: true, done: S.up, view: { x: mix(E.x, q[0]), y: mix(E.y, q[1]), z: mix(E.z, q[2]), yaw: E.yaw + d * k, pitch: mix(E.pitch, p0 + S.pitch), fov: mix(E.fov, e.fov) } }; } };
  }
  return { play, girl, guests, near, frame(dt) { near(); const D = kit.door(), now = D.now(), e = kit.eye(); girl.frame(dt, now, e, kit.sees(at[0], at[2], 1.7)); guests.frame(dt, now, e); } };
}
// the band's stage, bare: boards, blue cloth behind it so it stands apart from the red room, four lights on a bar
function band(p) {
  const F = BAND.front.map((q) => BAND.at(...q)), P = [...F, ...BAND.rest.map((q) => BAND.at(...q))], Y = BAND.y; K.stage(p, P, 0, Y, (e) => !(F.some((f) => near(f, e.a)) && F.some((f) => near(f, e.b))));
  { const E = K.edges(OUT).filter(byBand), L = E.reduce((q, e) => q + e.m, 0), n = Math.round(L / 0.33), at = (t) => { let u = t * L; for (const e of E) { if (u <= e.m + 1e-6) return [e.a[0] + (e.b[0] - e.a[0]) * u / e.m, e.a[1] + (e.b[1] - e.a[1]) * u / e.m, e.n]; u -= e.m; } const e = E[E.length - 1]; return [...e.b, e.n]; };   // (one cloth, its folds go on round every corner of the wall)
    for (let i = 0; i < n; i++) K.drape(p, at(i / n), at((i + 1) / n), Y, HIGH - 0.05, at((i + 0.5) / n)[2], 0x1c2a6a, 0x2c48a0, 0.165); }
  const a = BAND.at(-2.2, -0.1), b = BAND.at(2.2, -0.1); p.rod([a[0], HIGH - 0.3, a[1]], [b[0], HIGH - 0.3, b[1]], 0.035, { color: 0x241c20, mat: 'metal', seg: 8 });
  for (const [x, to, d, c] of [[-1.7, -1.3, 0.9, 0x60a0ff], [-0.6, 0, 0.5, 0xffd0a0], [0.6, 0, 2.0, 0x60a0ff], [1.7, 1.3, 0.9, 0xffb060]]) { const q = BAND.at(x, -0.1), w = BAND.at(to, d); K.spot(p, q[0], HIGH - 0.4, q[1], w[0], Y, w[1], c, 0.05); }
}
// the lamps over the four tables
function lamps(p) {
  for (const [x, z] of LATER.mau) { p.at(x, 2.0, z); hungLamp(p, HIGH - 2.0, { color: 0x8a1a2a, r: 0.27, beam: [0.9, 1.25, 0.035] }); p.end(); }
  for (const { at: [x, z], ry } of LATER.poker) { p.at(x, 0, z, ry); p.rod([-0.5, 2.3, 0], [0.5, 2.3, 0], 0.016, { ...BRASS, seg: 8 }); for (const s of [-1, 1]) { p.at(s * 0.46, 2.04, 0.02); hungLamp(p, 0.26, { color: 0x1c5a3a, r: 0.23, beam: [0.62, 1.29, 0.03] }); p.end(); p.rod([s * 0.3, 2.3, 0], [s * 0.3, HIGH, 0], 0.008, { ...BRASS, seg: 6 }); } p.end(); }
}
