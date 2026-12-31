// The room put together: the nest (nest.js), what lies about (things.js), the screen and the light it throws (screen.js), the fire, the places to lie (lie.js, lier.js), the table (table/play.js).
import { hungLamp, doorFrame } from '../../kit/things.js';
import { BOARDS, GAMES_ON } from './index.js';
import { Boxes } from './boxview.js';
import { carried, gameOn, BOXES } from './boxes.js';
import { chessAt, REST } from './boards/sah/play.js';
import { eyesFor } from './table/hand.js';
import { crackle } from './crackle.js';
import { NEST, DOWN, FIRE, GAMES, BACK, UP, TABLES, looksOf, frameOf, screened, vault } from './pieces.js';
import { TABLE, SEATS, spot } from './table/seats.js';
import { tableIn } from './table/play.js';
import * as bezi from './boards/bezi/look.js';
import { warAt } from './boards/vojvoda/play.js';
import { towerAt } from './boards/toranj/play.js';
import * as N from './nest.js';
import * as Q from './things.js';
import { flames, pane, stand } from './live.js';
import { Wall } from './wall/index.js';
import { LIES } from './lie.js';
import { stand as ballStand } from './kugla/place.js';
import { kugla } from './kugla/kugla.js';
import { book } from './knjiga/play.js';
import { Lier } from './lier.js';
import { air } from '../../charm/air.js';
const PI = Math.PI;
export async function build(kit) {
  const p = kit.pile, r = kit.room, art = kit.art, c = Math.cos(r.yaw), s = Math.sin(r.yaw), [cx, cz] = NEST;
  kit.screen((x, y, z, nx, ny, nz) => { const dx = x - r.x, dz = z - r.z; return screened(dx * c - dz * s, y - r.y, dx * s + dz * c, nx * c - nz * s, ny, nx * s + nz * c); });
  N.shell(p); doorFrame(p, r.doors.in, 0x4a2c18); await kit.breath(); N.hearth(p); N.library(p); await kit.breath(); N.berth(p); N.sofas(p); await kit.breath();
  Q.round(p); Q.about(p); p.at(GAMES.x, 0, BACK, PI); Q.gameShelf(p, art); p.end(); p.at(UP[0] - 0.72, 0, BACK, PI); Q.hall(p); p.end(); await kit.breath();
  ballStand(p);
  // the table in the hollow, its cushions, its lamp
  for (const q of SEATS) { p.at(cx + q.x * 1.03, DOWN.hollow + 0.09, cz + q.z * 1.03, q.a); N.cushion(p, 0.62, 0.21, 0.56, { color: [0xc8743a, 0x2f6a70, 0xd8a24a, 0x8a2f34][q.s], sag: 0.25, n: 6, m: 5 }); p.end(); } p.at(cx, DOWN.hollow, cz); table(p); p.end(); N.lowTable(p, TABLES[1], SEATS, TABLE);
await kit.breath();
  // --- what moves
  const G = stand(kit, 0, 0, 0, 0), wall = new Wall(kit, G, N.glassShape()), screen = wall.screen, fG = stand(kit, FIRE.x, FIRE.y + 0.24, FIRE.z, 0), fire = flames(fG, 0.52, 0.56), heard = crackle(kit, FIRE.x, FIRE.z), fl = r.lights.find((l) => l.pulse === 2), M = kit.mat.uniforms, U = M.uFire.value, pulse = kit.pulse, note = pane(stand(kit, 0, 1.05, -3.35, 0), 1.24, 0.7);
  const lampY = DOWN.hollow + 1.52, lamp = kit.mover(cx, lampY, cz, 0, (o) => hungLamp(o, vault(cx, cz) - lampY, { r: 0.23, color: 0xd8a860, pulse: 1, beam: [0.6, 0.95, 0.05] })), lampAt = lamp.position.y;   // (it goes up under the vault while somebody's screen is on the glass, out of its way; its light on the table stays)
  // sparks over the fire, steam from two mugs, dust in the lamp over the hollow; the guitar's strings, when somebody brushes past
  const motes = air(kit, [{ k: 'ember', n: 16, at: [FIRE.x, FIRE.y + 0.42, FIRE.z], r: 0.2, h: 0.95, life: 2.6, size: 0.0065, a: 1.5, color: 0xff7a28 }, { k: 'steam', n: 12, at: [1.3, DOWN.ring + 0.52, 1.24], r: 0.035, h: 0.26, life: 3.4, size: 0.022, a: 0.075, color: 0xc8c0b8 }, { k: 'steam', n: 12, at: [-0.45, 0.31, 3.62], r: 0.035, h: 0.26, life: 3.8, size: 0.022, a: 0.075, color: 0xc8c0b8 }, { k: 'dust', n: 26, at: [cx, DOWN.hollow + 1.45, cz], r0: 0.2, r1: 0.65, h: 0.9, a: 0.28, size: 0.0038, life: 50 }]), GX = [r.x + 2.98 * c + 1.56 * s, r.z - 2.98 * s + 1.56 * c]; let strum = -99, by = false;
  // the games: each is made for a table the first time somebody lays it there, and is only put away when its box goes
  // A game made for table T gives back { id, play: { seat: { start(use), hand(dt, mouse), frame(), key(code), end() } }, frame(dt), on(use, msg, who, t, the state before as text), hide(), show()?, see(), cast(): who of the
  // twelve sits there, taken(seat), credits(): null }. README "Add a board game"
  const seatUse = Object.fromEntries(kit.uses.filter((u) => u.board).map((u) => [u.name, u])), shelf = kit.uses.filter((u) => u.box), tops = Object.fromEntries(kit.uses.filter((u) => u.onto).map((u) => [u.onto, u]));
  // which side of a table he stands at who clicks on it: white will look at him
  for (const T of TABLES) tops[T.id].tell = () => { const b = kit.body(kit.door().me.id), F = frameOf(r, T); let n = -1, d = 9; for (const s of T.pair) { const p = spot(F, SEATS[s].x, SEATS[s].z), l = b ? Math.hypot(p[0] - b.b.x, p[1] - b.b.z) : 0; if (l < d) { d = l; n = s; } } return { s: n, ...(cur[T.id] && cur[T.id].busy && cur[T.id].busy() ? { busy: 1 } : {}) }; };
  // (a table in the first game's shape: { play, things: { show }, people: a Map, bots, who }: put on and taken off here)
  const worn = (T, q, also = () => {}) => { const does = SEATS.map((x) => seatUse[T.id + x.s]).map((u) => [u, u.does]); return Object.assign(q, { id: T.id, taken: (s) => !!(q.who()[s] || q.people.has(s)), cast: () => [...q.people.values()].map((p) => p.c), show() { q.things.show(true); for (const [u, d] of does) u.does = d; also(true); }, hide() { if (q.things.turnOf) q.things.turnOf(-1, 0); q.things.show(false); for (const p of q.people.values()) p.w.dispose(); q.people.clear(); for (const b of q.bots) b.reset(); if (q.things.P) for (const x of q.things.P) { x.spot = -9; x.way = null; } also(false); } }); };
  const PLAYED = {
    sah: (T) => chessAt(kit, { id: T.id, two: T.pair, frame: frameOf(r, T), look: looksOf(T), fresh: () => { const q = kit.state()[T.id]; return q && q.game === 0 ? kit.door().now() - q.t0 : 99; }, others: () => tabs().filter((q) => q.id !== T.id).flatMap((q) => q.cast()) }),
    bezi: (T) => { const { G: B, R } = BOARDS.bezi, m = kit.mover(T.at[0], T.floor, T.at[1], T.turn, (o) => lay(o, art, B)); return worn(T, tableIn(kit, { id: T.id, regulars: false, G: B, R, piece: (o, i) => bezi.pawn(o, B.own(i)), frame: frameOf(r, T), at: T.at, look: looksOf(T) }), (on) => { m.visible = on; }); },
    vojvoda: (T) => warAt(kit, { frame: frameOf(r, T) }),
    toranj: (T) => towerAt(kit, { id: T.id, frame: frameOf(r, T), at: T.at, others: () => tabs().filter((q) => q.id !== T.id).flatMap((q) => q.cast()) }),
  }, MADE = {}, cur = {}, box = new Boxes(kit), tabs = () => Object.values(cur).filter(Boolean); let seen = false;
  const tend = () => { const st = kit.state(); for (const T of TABLES) { const g = st[T.id] ? gameOn(st, T.id) : null, key = T.id + g, was = cur[T.id]; if (was && was.key !== key) { was.hide(); cur[T.id] = null; } if (g && !cur[T.id]) { const q = MADE[key] || (MADE[key] = PLAYED[g](T)); q.key = key; if (q.show) q.show(); cur[T.id] = q; } }
    const me = kit.door().me, load = me && carried(st, me.id); for (const T of TABLES) { const g = cur[T.id] && st[T.id] ? gameOn(st, T.id) : null; for (const q of SEATS) seatUse[T.id + q.s].title = g ? GAMES_ON[g].title : ''; const u = tops[T.id]; const only = load && BOXES[load].only; u.act = only && only !== T.id ? 'laybig' : load ? 'lay' : 'pack'; u.size = load ? 0.62 : 0.26; } for (const u of shelf) u.act = load ? 'boxback' : 'box'; };
  // whoever sits down has the game that lies there
  const at = {}; for (const T of TABLES) for (const q of SEATS) { const R = { i: null, u: null }, P = () => { if (!R.i && R.u && cur[T.id] && cur[T.id].play[q.s]) { R.i = cur[T.id].play[q.s]; R.i.start(R.u); } return R.i; }; at[T.id + q.s] = { start(u) { R.u = u; R.i = null; P(); }, hand(dt, i) { const p = P(); if (p) p.hand(dt, i); }, key(c) { const p = P(); if (p && p.key) p.key(c); }, end() { if (R.i) R.i.end(); R.i = R.u = null; },
    frame() { const p = P(); if (p) return p.frame(); const e = eyesFor(0.1, -0.42, 0, REST), F = frameOf(r, T), yaw = F.yaw + q.yaw; return { num: null, view: { x: F.x - Math.sin(yaw) * -e.f, y: F.y + TABLE.pit + e.y, z: F.z - Math.cos(yaw) * -e.f, yaw, pitch: e.pitch } }; } }; }
  const slide = TABLES.filter((T) => T.tuck).flatMap((T) => SEATS.map((q) => { const ca = Math.cos(T.turn), sa = Math.sin(T.turn), m = kit.mover(T.at[0], T.floor + 0.08, T.at[1], T.turn + q.a, (o) => N.seatCushion(o, q.s)); return { T, q, m, k: 0, set(k) { const d = T.tuck + (TABLE.hips * 1.03 - T.tuck) * k, lx = Math.sin(q.a) * d, lz = Math.cos(q.a) * d, x = T.at[0] + lx * ca + lz * sa, z = T.at[1] - lx * sa + lz * ca; m.position.set(r.x + x * c + z * s, m.position.y, r.z - x * s + z * c); } }; })); for (const q of slide) q.set(0);
  const lit = r.lights.filter((l) => l.people && l.side != null).map((l) => ({ l, i: r.lights.filter((q) => q.shine !== 0).indexOf(l) }));
  M.uScrX.value.set(c, -s, r.x * c - r.z * s, 0.42);
  // --- lying down: his eyes are his mouse's, his body everybody's
  const eyes = { yaw: 0, pitch: 0 }, lie = {}; for (const n in LIES) { const u = kit.uses.find((q) => q.name === n), L = new Lier(r, LIES[n].lie, (id) => { if (id == null) return u.look ? [u.look.yaw, u.look.pitch] : [L.yaw, 0]; const o = kit.door().at(id, 0); return o ? [o.yaw, o.pitch] : [L.yaw, 0]; }); u.does = (id) => L.does(id); lie[n] = { start() { eyes.yaw = eyes.pitch = 0; eyes.t = 0; }, hand(dt, i) { eyes.t += dt; eyes.yaw = Math.max(-1.6, Math.min(1.6, eyes.yaw + i.dx * 0.0021)); eyes.pitch = Math.max(-1.1, Math.min(1.1, eyes.pitch - i.dy * 0.0021)); u.look = { yaw: L.yaw - eyes.yaw, pitch: 0.02 + eyes.pitch }; }, frame() { const v = u.view, f = Math.tan(v.fov * PI / 360) * Math.max(0.92, 1.778 / (innerWidth / innerHeight)); return { num: null, view: { x: u.x + Math.sin(u.yaw) * v.out, y: u.y + v.y + 0.006 * Math.sin(eyes.t * 1.3), z: u.z + Math.cos(u.yaw) * v.out, yaw: u.look.yaw, pitch: u.look.pitch, fov: Math.atan(f) * 360 / PI, roll: 0 } }; }, end() { u.look = null; } }; }
  const orb = kugla(kit), tale = book(kit);
  return { play: { ...at, ...lie, ...tale.play, kugla: orb.play }, kugla: orb, knjiga: tale, get tables() { return cur; }, get table() { return cur.a; }, boxes: box, view: screen, wall, see() { wall.see(); tale.see(); for (const T of tabs()) T.see(); }, on(name, m, id, t, was) { if (name === 'wall') return wall.on(m, id, t); for (const T of TABLES) if (name[0] === T.id && name.length === 2 && cur[T.id] && kit.state()[T.id]) cur[T.id].on(name, m, id, t, was); }, frame(dt, t) {
    const now = kit.door().now(), e = kit.eye(); fire.frame(t); heard.frame(dt); motes.frame(t); { const G = kit.charm(), q = (G.pos || []).some((o) => o !== G.cat.o && Math.hypot(o.x - GX[0], o.z - GX[1]) < 0.5); if (q && !by && t - strum > 12) { strum = t; G.snd.strum(...GX); } by = q; } if (e) fG.rotation.y = Math.atan2(e.x - fG.position.x, e.z - fG.position.z); pulse[2] = 1 + fire.k * 0.34; U.set(fl.x + fire.x * c, fl.y + fire.y, fl.z - fire.x * s, fire.k * 0.5);
    wall.frame(dt, t); lamp.position.y = lampAt + 1.62 * wall.up; for (let q = 0; q < 2; q++) { const L = screen.L[q]; M.uScr.value[q].set(L[0], L[1], L[2]); } for (const { l, i } of lit) { const L = screen.L[l.side]; l.c = [L[0], L[1], L[2]]; if (i >= 0 && i < M.uLc.value.length) M.uLc.value[i].set(L[0], L[1], L[2]).multiplyScalar(0.55); }
    pulse[6] = 1 + 0.05 * Math.sin(t * 1.3); orb.frame(dt); tale.frame(dt); tend(); box.frame(dt, kit.state(), !seen); seen = true; let end = null; for (const q of tabs()) { q.frame(dt); end = end || q.credits(); } for (const q of slide) { const w = cur[q.T.id], on = w && w.taken(q.q.s) ? 1 : 0; if (q.k !== on) { q.k += Math.max(-dt * 3, Math.min(dt * 5, on - q.k)); q.set(q.k * q.k * (3 - 2 * q.k)); } } note.frame(end);
  } };
}
// a table's square top and legs
function table(p) {
  const top = TABLE.top, h = TABLE.half; p.box(h * 2, 0.034, h * 2, { y: top - 0.0255, color: 0x7a4e30, mat: 'wood', gloss: 0.5, fine: 0.1 }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(0.05, top - 0.04, 0.05, { x: x * (h - 0.05), y: (top - 0.04) / 2, z: z * (h - 0.05), color: 0x5a3622, mat: 'wood' }); for (const s of [0, 1, 2, 3]) { p.at(0, 0, 0, s * PI / 2); p.box(h * 2 - 0.12, 0.05, 0.02, { y: top - 0.065, z: h - 0.05, color: 0x6a4228, mat: 'wood' }); p.end(); }
}
// a board as a sheet on it
function lay(p, art, G) { const top = TABLE.top, rect = art.pic('board-' + G.id, 640, 640, bezi.draw), b = G.half; p.box(b * 2 + 0.024, 0.009, b * 2 + 0.024, { y: top - 0.0052, color: 0x5a3418, mat: 'wood', gloss: 0.4 }); p.flat(b * 2, b * 2, { rx: -PI / 2, y: top, mat: 'art', rect, gloss: 0.06, fine: 0.08 }); }
