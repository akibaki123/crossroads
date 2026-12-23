// The room put together: the nest (nest.js), what lies about (things.js), the screen and the light it throws (screen.js), the fire, the places to lie (lie.js, lier.js), the table (table/play.js).
import { hungLamp, doorFrame } from '../../kit/things.js';
import { BOARDS } from './index.js';
import { NEST, DOWN, FIRE, GAMES, BACK, HALF, UP, TABLES, looksOf, frameOf, screened, vault } from './pieces.js';
import { TABLE, SEATS } from './table/seats.js';
import { tableIn } from './table/play.js';
import * as bezi from './boards/bezi/look.js';
import { towerIn } from './boards/toranj/play.js';
import * as N from './nest.js';
import * as Q from './things.js';
import { flames, pane, stand } from './live.js';
import { Screen } from './screen.js';
import { LIES } from './lie.js';
import { Lier } from './lier.js';
import { air } from '../../charm/air.js';
const PI = Math.PI, DRAWN = { bezi, toranj: { table: towerIn } };   // each board's picture and its things, by name; a game that is no board brings its whole table
export async function build(kit) {
  const p = kit.pile, r = kit.room, art = kit.art, c = Math.cos(r.yaw), s = Math.sin(r.yaw), [cx, cz] = NEST;
  kit.screen((x, y, z, nx, ny, nz) => { const dx = x - r.x, dz = z - r.z; return screened(dx * c - dz * s, y - r.y, dx * s + dz * c, nx * c - nz * s, ny, nx * s + nz * c); });
  N.shell(p); doorFrame(p, r.doors.in, 0x4a2c18); await kit.breath(); N.hearth(p); N.library(p); await kit.breath(); N.berth(p); N.sofas(p); await kit.breath();
  Q.round(p); Q.about(p); p.at(GAMES.x, 0, BACK, PI); Q.gameShelf(p, art); p.end(); p.at(UP[0] - 0.72, 0, BACK, PI); Q.hall(p); p.end(); await kit.breath();
  // the table in the hollow, its cushions, its lamp
  for (const q of SEATS) { p.at(cx + q.x * 1.03, DOWN.hollow + 0.09, cz + q.z * 1.03, q.a); N.cushion(p, 0.62, 0.21, 0.56, { color: [0xc8743a, 0x2f6a70, 0xd8a24a, 0x8a2f34][q.s], sag: 0.25, n: 6, m: 5 }); p.end(); } p.at(cx, DOWN.hollow, cz); table(p, art, TABLES[0]); p.end(); N.lowTable(p, TABLES[1], SEATS, TABLE);
  { const y = DOWN.hollow + 1.52; p.at(cx, y, cz); hungLamp(p, vault(cx, cz) - y, { r: 0.23, color: 0xd8a860, pulse: 1, beam: [0.6, 0.95, 0.05] }); p.end(); } await kit.breath();
  // --- what moves
  const G = stand(kit, 0, 0, 0, 0), screen = new Screen(G, N.glassShape()), fG = stand(kit, FIRE.x, FIRE.y + 0.24, FIRE.z, 0), fire = flames(fG, 0.52, 0.56), fl = r.lights.find((l) => l.pulse === 2), M = kit.mat.uniforms, U = M.uFire.value, pulse = kit.pulse, note = pane(stand(kit, 0, 1.05, -3.35, 0), 1.24, 0.7);
  // sparks over the fire, steam from two mugs, dust in the lamp over the hollow; the guitar's strings, when somebody brushes past
  const motes = air(kit, [{ k: 'ember', n: 16, at: [FIRE.x, FIRE.y + 0.42, FIRE.z], r: 0.2, h: 0.95, life: 2.6, size: 0.0065, a: 1.5, color: 0xff7a28 }, { k: 'steam', n: 12, at: [1.3, DOWN.ring + 0.52, 1.24], r: 0.035, h: 0.26, life: 3.4, size: 0.022, a: 0.075, color: 0xc8c0b8 }, { k: 'steam', n: 12, at: [-0.45, 0.31, 3.62], r: 0.035, h: 0.26, life: 3.8, size: 0.022, a: 0.075, color: 0xc8c0b8 }, { k: 'dust', n: 26, at: [cx, DOWN.hollow + 1.45, cz], r0: 0.2, r1: 0.65, h: 0.9, a: 0.28, size: 0.0038, life: 50 }]), GX = [r.x + 2.98 * c + 1.56 * s, r.z - 2.98 * s + 1.56 * c]; let strum = -99, by = false;
  // the other table's game: in its box on the shelf, or laid out with the open box beside it
  const B = TABLES.find((T) => T.box), inShelf = kit.mover(GAMES.box[0], GAMES.box[1], BACK - 0.2, PI, (o) => { o.at(0, 0, 0, 0, -0.12); Q.gameBox(o, art); o.end(); }), onTable = kit.mover(B.at[0], B.floor, B.at[1], B.turn, (o) => { lay(o, art, B); o.at(-0.72, 0.04, 0.5, 0.4, -PI / 2); Q.gameBox(o, art); o.end(); }), boxUse = kit.uses.find((q) => q.name === 'box');
  const slide = TABLES.filter((T) => T.tuck).flatMap((T) => SEATS.map((q) => { const ca = Math.cos(T.turn), sa = Math.sin(T.turn), m = kit.mover(T.at[0], T.floor + 0.08, T.at[1], T.turn + q.a, (o) => N.seatCushion(o, q.s)); return { T, q, m, k: 0, set(k) { const d = T.tuck + (TABLE.hips * 1.03 - T.tuck) * k, lx = Math.sin(q.a) * d, lz = Math.cos(q.a) * d, x = T.at[0] + lx * ca + lz * sa, z = T.at[1] - lx * sa + lz * ca; m.position.set(r.x + x * c + z * s, m.position.y, r.z - x * s + z * c); } }; })); for (const q of slide) q.set(0);
  const TT = Object.fromEntries(TABLES.map((T) => { const { G: B, R } = BOARDS[T.game]; return [T.id, (DRAWN[T.game].table || tableIn)(kit, { id: T.id, regulars: T.regulars, G: B, R, piece: (o, i) => DRAWN[T.game].pawn(o, B.own(i)), frame: frameOf(r, T), at: T.at, look: looksOf(T) })]; })), tabs = Object.values(TT), lit = r.lights.filter((l) => l.people).map((l) => ({ l, i: r.lights.filter((q) => q.shine !== 0).indexOf(l) }));
  M.uScrX.value.set(c, -s, r.x * c - r.z * s, 0.42);
  // --- lying down: his eyes are his mouse's, his body everybody's
  const eyes = { yaw: 0, pitch: 0 }, lie = {}; for (const n in LIES) { const u = kit.uses.find((q) => q.name === n), L = new Lier(r, LIES[n].lie, (id) => { if (id == null) return u.look ? [u.look.yaw, u.look.pitch] : [L.yaw, 0]; const o = kit.door().at(id, 0); return o ? [o.yaw, o.pitch] : [L.yaw, 0]; }); u.does = (id) => L.does(id); lie[n] = { start() { eyes.yaw = eyes.pitch = 0; eyes.t = 0; }, hand(dt, i) { eyes.t += dt; eyes.yaw = Math.max(-1.6, Math.min(1.6, eyes.yaw + i.dx * 0.0021)); eyes.pitch = Math.max(-1.1, Math.min(1.1, eyes.pitch - i.dy * 0.0021)); u.look = { yaw: L.yaw - eyes.yaw, pitch: 0.02 + eyes.pitch }; }, frame() { const v = u.view, f = Math.tan(v.fov * PI / 360) * Math.max(0.92, 1.778 / (innerWidth / innerHeight)); return { num: null, view: { x: u.x + Math.sin(u.yaw) * v.out, y: u.y + v.y + 0.006 * Math.sin(eyes.t * 1.3), z: u.z + Math.cos(u.yaw) * v.out, yaw: u.look.yaw, pitch: u.look.pitch, fov: Math.atan(f) * 360 / PI, roll: 0 } }; }, end() { u.look = null; } }; }
  return { play: { ...Object.fromEntries(TABLES.flatMap((T) => SEATS.map((q) => [T.id + q.s, TT[T.id].play[q.s]]))), ...lie }, table: TT.a, tables: TT, view: screen, see() { for (const T of tabs) T.see(); }, on(name, m, id, t, was) { if (name === 'remote') { if (m.k === 'tap') kit.sound('mouse', 1.12, 1.26); return; } if (name === 'box') { kit.sound('paper', GAMES.box[0], BACK - 0.2); if (kit.state().laid) kit.sound('setDown', B.at[0], B.at[1]); return; } if (TT[name[0]] && name.length === 2) TT[name[0]].on(name, m, id, t, was); }, frame(dt, t) {
    const now = kit.door().now(), e = kit.eye(); fire.frame(t); motes.frame(t); { const G = kit.charm(), q = (G.pos || []).some((o) => o !== G.cat.o && Math.hypot(o.x - GX[0], o.z - GX[1]) < 0.5); if (q && !by && t - strum > 12) { strum = t; G.snd.strum(...GX); } by = q; } if (e) fG.rotation.y = Math.atan2(e.x - fG.position.x, e.z - fG.position.z); pulse[2] = 1 + fire.k * 0.34; U.set(fl.x + fire.x * c, fl.y + fire.y, fl.z - fire.x * s, fire.k * 0.5);
    screen.frame(dt, kit.state().scr | 0, now); for (let q = 0; q < 2; q++) { const L = screen.L[q]; M.uScr.value[q].set(L[0], L[1], L[2]); } for (const { l, i } of lit) { const L = screen.L[l.side]; l.c = [L[0], L[1], L[2]]; if (i >= 0 && i < M.uLc.value.length) M.uLc.value[i].set(L[0], L[1], L[2]).multiplyScalar(0.55); }
    pulse[6] = 1 + 0.05 * Math.sin(t * 1.3); { const on = !!kit.state().laid; inShelf.visible = !on; onTable.visible = on; TT[B.id].things.show(on); boxUse.act = on ? 'boxback' : 'box'; } let end = null; for (const q of tabs) { if (q !== TT[B.id] || kit.state().laid) q.frame(dt); end = end || q.credits(); } for (const q of slide) { const w = TT[q.T.id], on = w.who()[q.q.s] || w.people.has(q.q.s) ? 1 : 0; if (q.k !== on) { q.k += Math.max(-dt * 3, Math.min(dt * 5, on - q.k)); q.set(q.k * q.k * (3 - 2 * q.k)); } } note.frame(end);
  } };
}
// a table's square top and legs, a board on it
function table(p, art, T) {
  const top = TABLE.top, h = TABLE.half; p.box(h * 2, 0.034, h * 2, { y: top - 0.0255, color: 0x7a4e30, mat: 'wood', gloss: 0.5, fine: 0.1 }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(0.05, top - 0.04, 0.05, { x: x * (h - 0.05), y: (top - 0.04) / 2, z: z * (h - 0.05), color: 0x5a3622, mat: 'wood' }); for (const s of [0, 1, 2, 3]) { p.at(0, 0, 0, s * PI / 2); p.box(h * 2 - 0.12, 0.05, 0.02, { y: top - 0.065, z: h - 0.05, color: 0x6a4228, mat: 'wood' }); p.end(); } lay(p, art, T);
}
function lay(p, art, T) { if (DRAWN[T.game].table) return; const G = BOARDS[T.game].G, top = TABLE.top, rect = art.pic('board-' + G.id, 640, 640, DRAWN[T.game].draw), b = G.half; p.box(b * 2 + 0.024, 0.009, b * 2 + 0.024, { y: top - 0.0052, color: 0x5a3418, mat: 'wood', gloss: 0.4 }); p.flat(b * 2, b * 2, { rx: -PI / 2, y: top, mat: 'art', rect, gloss: 0.06, fine: 0.08 }); }
