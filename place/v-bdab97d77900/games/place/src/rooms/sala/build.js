// The hall's own look: boards and bottle green, a wall that bends, two beams, lamps on the walls, benches; then every table brings its own (tables.js). Where it all stands: places.js.
import { doorFrame, pipe, poster, litSign } from '../../kit/things.js';
import { word } from '../../kit/art.js';
import { TABLES } from './tables.js';
import { OUT, BENCHES, SCONCES, RADIATOR, RIDE, onWall, HIGH, LISTA, BILIJAR, HOKEJ, ZVUCNICI, DOORS, POLICA } from './places.js';
import { hungLamp } from '../../kit/things.js';
import { lit } from './lit.js';
import { MOST } from './lista.js';
import { hallLight } from '../arcade/hall-light.js';
import * as THREE from 'three';
import { uneven } from '../../kit/uneven-draw.js';
import { sub } from '../../kit/frame.js';
import { bench as drawBench } from '../../ride/bench.js';
import { WALL } from './index.js';
import { roomAt } from '../../plan.js';
import { shelf } from '../predsoblje/shelf.js';
import { frameAt } from '../predsoblje/gore.js';
import { polica } from './polica.js';
import { speakers } from '../arcade/speakers.js';
import { ball } from '../../charm/ball.js';
import { air } from '../../charm/air.js';
const PI = Math.PI;
// a lamp on the wall, looking +z: a brass arm, a glass shade. dead: no light in it, the shade cracked and hanging askew
const sconce = (p, dead) => {
  p.cyl(0.05, 0.05, 0.02, 14, { z: 0.01, rx: PI / 2, color: 0xc89a48, mat: 'chrome' }); p.tube([[0, 0, 0.02], [0, -0.03, 0.1], [0, 0.02, 0.17], [0, 0.07, 0.17]], 0.009, { color: 0xc89a48, mat: 'chrome', n: 12, seg: 6 });
  if (dead) { p.cyl(0.016, 0.018, 0.035, 8, { y: 0.085, z: 0.17, color: 0x2a2420, mat: 'metal' }); p.at(0.012, 0.09, 0.19, 0, 0.22, -0.62); p.lathe([[0.035, -0.02], [0.06, 0.01], [0.078, 0.07], [0.085, 0.13]], 16, { color: 0x9a8c74, top: 0xb8aa8c, mat: 'lacquer', gloss: 0.5 }); p.lathe([[0.083, 0.13], [0.076, 0.07], [0.058, 0.01], [0.033, -0.02]], 16, { color: 0x3a342c, mat: 'paint' }); p.end(); return; }
  p.lathe([[0.035, 0.07], [0.06, 0.1], [0.078, 0.16], [0.085, 0.22]], 16, { z: 0.17, color: 0xffb060, top: 0xffdca0, mat: 'glow', bright: 1.05, pulse: 1 }); p.halo(1.1, 1.1, { y: 0.12, z: 0.06, color: 0xff9a40, bright: 0.34, pulse: 1 }); };
export async function build(kit) {
  const p = kit.pile, r = kit.room, art = kit.art, H = 2.6, DARK = RIDE.dark;
  uneven(p, r, OUT, r.def.shape.doors, { floor: ['boards', 0x8a5c38], ...WALL, ceil: ['plaster', 0x7a6650] }); for (const n in r.doors) if (!r.doors[n].shelf) doorFrame(p, r.doors[n], 0x4a1c16, { mat: 'paint' });
  await kit.breath();
  // two beams across, from wall to wall, little lamps on a wire along them
  const across = (z) => { const X = []; OUT.forEach((a, i) => { const b = OUT[(i + 1) % OUT.length]; if ((a[1] > z) !== (b[1] > z)) X.push(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])); }); return [Math.min(...X), Math.max(...X)]; };
  { const C = [0xff8a3a, 0xffd23a, 0x6ad86a, 0xff5a6a, 0x5ab8ff]; let c = 0; for (const z of [1.55, 5.2]) { const [x0, x1] = across(z); p.box(x1 - x0, 0.18, 0.26, { x: (x0 + x1) / 2, y: H - 0.09, z, color: 0x4a3426, mat: 'wood', fine: 0.6 });
      const L = x1 - x0 - 0.2, k = Math.round(L / 1.7), P = []; for (let i = 0; i <= k * 4; i++) { const u = i / (k * 4), q = u * k % 1; P.push([x0 + 0.1 + L * u, 2.36 - 0.14 * 4 * q * (1 - q), z + 0.16]); } p.tube(P, 0.0035, { color: 0x1a1614, mat: 'paint', seg: 3, n: k * 6 }); for (let i = 1; i < P.length; i++) { const [x, y, Z] = P[i]; if (Math.hypot(x - DARK.at[0], Z - DARK.at[1]) < DARK.to + 0.3) { p.ball(0.021, { x, y: y - 0.022, z: Z, color: 0x2a2622, mat: 'lacquer' }, 5, 3); c++; continue; }   // (over the dark corner the little lamps are dead too)
        p.ball(0.021, { x, y: y - 0.022, z: Z, color: C[c++ % 5], mat: 'glow', bright: 1.5, pulse: 1 }, 5, 3); p.halo(0.2, 0.2, { x, y: y - 0.03, z: Z, rx: PI / 2, color: C[(c - 1) % 5], bright: 0.12, pulse: 1 }); } } }
  const n = kit.near;   // (what nobody can see through the doors from outside)
  pipe(n, [[-4.5, 2.42, 2.9], [-4.5, 2.42, 5.9], [-3.3, 2.42, 6.9], [-1.9, 2.42, 7.7], [1.5, 2.42, 7.95]], 0.05, 0x8a5a3e);
  // the benches, the lamps on the walls (those on the wall with the door can't be seen through it)
  for (const u of Object.values(BENCHES)) { p.at(u.at[0], 0, u.at[1], u.yaw); drawBench(p); p.end(); }
  for (const [x, z, a] of SCONCES) { const q = z < 0.5 ? n : p; q.at(x, 1.74, z, a); sconce(q); q.end(); }
  // a radiator by the dark corner, a coat hook rail with a towel
  n.at(RADIATOR.x, 0.12, RADIATOR.z + 0.02); for (let i = 0; i < 11; i++) n.box(0.09, 0.74, 0.13, { x: -0.55 + i * 0.11, y: 0.42, z: 0.09, color: 0xc8bca0, mat: 'lacquer', gloss: 0.4 }); for (const y of [0.1, 0.74]) n.cyl(0.02, 0.02, 1.25, 8, { y, z: 0.09, rz: PI / 2, color: 0xc8bca0, mat: 'lacquer' }); n.end();
  const hung = (q, x, z, y, off) => { const [X, Z, a] = onWall(x, z, off); q.at(X, y, Z, a); };
  hung(n, ...(POLICA ? [-4.2, 1.45] : [-4.4, 1.85]), 1.72, 0.012); n.box(1.0, 0.08, 0.03, { z: 0.015, color: 0x5a3018, mat: 'wood' }); for (const x of [-0.38, -0.13, 0.12, 0.37]) n.tube([[x, 0, 0.03], [x, -0.03, 0.08], [x, 0.03, 0.1]], 0.008, { color: 0xd8b060, mat: 'chrome', n: 6, seg: 5 }); n.box(0.3, 0.52, 0.03, { x: -0.13, y: -0.24, z: 0.08, color: 0xd8d0b8, mat: 'cloth' }); n.box(0.3, 0.05, 0.034, { x: -0.13, y: -0.42, z: 0.081, color: 0x2a5a8a, mat: 'cloth' }); n.end();
  // what hangs there: the house's rules by the way in
  hung(p, 1.95, 0.3, 1.62, 0.014); poster(p, art, 'kucni-red', 0.4, 0.54, (x, w, h) => { x.fillStyle = '#f0e8d0'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a4a3a'; x.fillRect(0, 0, w, h * 0.19); word(x, 'KUĆNI RED', w / 2, h * 0.1, h * 0.085, '#f0e8d0', { fit: w * 0.86 }); ['Piće ne na sto.', 'Pobednik ostaje.', 'Ko sruši, plaća.', 'Posle ponoći tiho.'].forEach((s, i) => word(x, `${i + 1}. ${s}`, w * 0.08, h * (0.33 + i * 0.165), h * 0.068, '#2a241c', { align: 'left', weight: 700, font: 'Georgia, serif', fit: w * 0.86 })); }, { px: 190, frame: 0x3a2214 }); p.end();
  // the twelve of them, some summer (tools/team-still.mjs); little flags left hanging over the bench on the left
  { const pic = art.file('ekipa', new URL('../../pics/ekipa.jpg', import.meta.url).href, 480, 300, (x, w, h) => { x.fillStyle = '#8a7a5e'; x.fillRect(0, 0, w, h); }); hung(n, -2.3, 0.05, 1.66, 0.03); n.box(1.14, 0.75, 0.024, { z: 0.012, color: 0x3a2214, mat: 'wood', gloss: 0.4 }); n.flat(1.06, 0.67, { z: 0.0245, color: 0xe8dcc0, mat: 'paint', gloss: 0.1 }); n.flat(0.94, 0.5875, { z: 0.0255, mat: 'art', rect: pic, gloss: 0.5, fine: 0.2 }); n.end(); }
  { const C = [0xb8382e, 0xe0b040, 0x2f6a8a, 0xd8ccb0, 0x3a7a4a], P = [], X = 7.93, at = (u) => [X, 2.22 - 0.2 * 4 * u * (1 - u), 3.45 + 2.1 * u]; for (let i = 0; i <= 12; i++) P.push(at(i / 12)); n.tube(P, 0.003, { color: 0xc8bca0, mat: 'cloth', seg: 3, n: 24 }); for (let i = 0; i < 9; i++) { const [x, y, z] = at((i + 0.5) / 9); n.shape([[-0.07, 0], [0.07, 0], [0, -0.19]], 0.002, { x: x - 0.004, y, z, ry: -PI / 2, color: C[i % 5], mat: 'cloth' }); } }
  await kit.breath();
  // the high table and its two stools, a lamp low over it
  { const [x, z] = HIGH.at, brass = { color: 0xc89a48, mat: 'chrome' };
    p.at(x, 0, z); p.cyl(HIGH.r, HIGH.r, 0.035, 24, { y: 1.065, color: 0x8a4e28, mat: 'wood', gloss: 0.85 }); p.ring(HIGH.r, 0.012, { y: 1.063, rx: PI / 2, ...brass }, 5, 28); p.cyl(0.03, 0.035, 1.03, 10, { y: 0.53, color: 0x2a2624, mat: 'metal' }); p.cyl(0.19, 0.22, 0.03, 20, { y: 0.015, color: 0x2a2624, mat: 'metal' });
    for (const [dx, dz, c] of [[0.09, 0.07, 0x8a3c08], [-0.11, -0.04, 0x148a38]]) p.lathe([[0, 0], [0.032, 0.003], [0.033, 0.14], [0.014, 0.19], [0.013, 0.23], [0, 0.23]], 8, { x: dx, y: 1.083, z: dz, color: c, mat: 'lacquer', gloss: 0.9 }); p.end();
    for (const [sx, sz] of HIGH.stools) { p.at(sx, 0, sz); p.cyl(0.165, 0.155, 0.055, 16, { y: 0.74, color: 0xa82a30, mat: 'lacquer' }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; p.rod([Math.cos(a) * 0.1, 0.72, Math.sin(a) * 0.1], [Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17], 0.014, { color: 0x2a2624, mat: 'metal' }); } p.ring(0.14, 0.009, { y: 0.26, rx: PI / 2, ...brass }, 4, 20); p.end(); }
    p.at(x, 1.95, z); hungLamp(p, H - 1.95, { r: 0.2, color: 0x6a3020, pulse: 1, beam: [0.55, 0.9, 0.04], light: 0xffc880, inside: 0xfff0d0 }); p.end(); }
  // the chalkboard: KO JE SLEDEĆI
  const lc = document.createElement('canvas'); lc.width = 256; lc.height = 320; const lx = lc.getContext('2d'), lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; lt.generateMipmaps = false; lt.minFilter = THREE.LinearFilter; let written = '';
  p.at(LISTA.at[0], 1.47, LISTA.at[1], LISTA.yaw); p.box(0.66, 0.8, 0.024, { z: 0.004, color: 0x8a5a2a, mat: 'wood', gloss: 0.4 }); p.box(0.4, 0.022, 0.05, { y: -0.42, z: 0.03, color: 0x8a5a2a, mat: 'wood' }); p.box(0.06, 0.012, 0.012, { x: 0.08, y: -0.402, z: 0.04, color: 0xf0ead8, mat: 'paint' }); p.end();
  const slate = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.74), new THREE.MeshBasicMaterial({ map: lt, color: 0xd8d8d8 })); { const c = Math.cos(r.yaw), s = Math.sin(r.yaw), X = LISTA.at[0] + Math.sin(LISTA.yaw) * 0.0175, Z = LISTA.at[1] + Math.cos(LISTA.yaw) * 0.0175; slate.position.set(r.x + X * c + Z * s, r.y + 1.47, r.z - X * s + Z * c); slate.rotation.y = r.yaw + LISTA.yaw; kit.group.add(slate); }
  const chalk = () => { const S = kit.state().lista, k = JSON.stringify(S); if (k === written) return; written = k; lx.fillStyle = '#16261e'; lx.fillRect(0, 0, 256, 320); word(lx, 'KO JE SLEDEĆI', 128, 28, 30, '#f4f0e0', { fit: 232, weight: 700 }); lx.fillStyle = '#f4f0e0'; lx.fillRect(20, 48, 216, 3);
    if (S.next) { lx.fillStyle = 'rgba(255,210,60,.22)'; lx.fillRect(10, 58, 236, 48); word(lx, S.next.name, 128, 83, 40, '#ffd23a', { fit: 220, weight: 700 }); }
    for (let i = 0; i < MOST; i++) { const q = S.L[i], y = 132 + i * 33; word(lx, `${i + 1}.`, 20, y, 22, '#8aa89a', { align: 'left' }); if (q) word(lx, q.name, 52, y, 30, '#f4f0e0', { align: 'left', fit: 190, weight: 700 }); } lt.needsUpdate = true; };
  chalk();
  // the lamp over a table that is played is brighter (lit.js): its bulbs and cones by their glow's numbers, the light on the floor and walls by halves of the room
  const U = kit.mat.uniforms, now = { hokej: 1, bilijar: 1 }; { const c = Math.cos(r.yaw), s = Math.sin(r.yaw), w = ([x, z]) => [r.x + x * c + z * s, r.z - x * s + z * c], a = w(BILIJAR.at), b = w(HOKEJ.at), dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); U.uHalf.value.set(dx / L, dz / L, (dx * (a[0] + b[0]) + dz * (a[1] + b[1])) / 2 / L, 1.1); }
  const lamps = (dt) => { const D = kit.door(), want = lit([...D.people.values()].map((q) => q.use), kit.state().bilijar), e = 1 - Math.exp(-dt * 2.5); for (const k in now) now[k] += (want[k] - now[k]) * e; U.uHalfK.value[0].setScalar(now.bilijar); U.uHalfK.value[1].setScalar(now.hokej); };
  { const u = kit.uses.find((q) => q.name === 'lista'); u.tell = () => ({ name: kit.door().me && kit.door().me.name }); }   // (E sends his name with it)
  const violet = hallLight(kit, r.doors.in, 0x9a60ff, 0.3, true);
  const party = ball(kit, 2.2, 2.09, 5.2, [...DARK.at, 2.9]), motes = air(kit, [{ k: 'dust', n: 34, at: [TABLES[0].at[0], 1.8, TABLES[0].at[1]], r0: 0.3, r1: 1.1, h: 1.0, a: 0.26, size: 0.0042, life: 55 }]); kit.door().on('goal', () => party.push(kit.door().now(), 0.5));
  const L = []; for (const T of TABLES) { const q = T.near ? kit.near : p, ry = (T.turn || 0) * PI / 2; q.at(T.at[0], 0, T.at[1], ry); let k = T.near ? { ...kit, pile: q } : kit, t = T;
    if (ry) { // a table that stands turned is handed a room turned with it, its own middle at 0 0 (kit/frame.js): it knows nothing of the turn
      const c = Math.cos(ry), s = Math.sin(ry), own = ([x, z]) => [(x - T.at[0]) * c - (z - T.at[1]) * s, (x - T.at[0]) * s + (z - T.at[1]) * c];
      const own_ = sub(k, { x: T.at[0], z: T.at[1], ry }); k = { ...k, room: own_.room, mover: own_.mover, sound: own_.sound }; t = { ...T, at: [0, 0], turn: 0, way: T.way && T.way.map(own), up: (x, z) => [T.at[0] + x * c + z * s, T.at[1] - x * s + z * c] }; }
    L.push(await t.build(k, t)); q.end(); await kit.breath(); }
  // ?klub (places.js): the bookcase that is a door, a WC sign over the other one, the big radio's loudspeakers
  const at = r.doors.later, bookcase = at.shelf && at.to && at.D ? shelf(sub(kit, frameAt(DOORS.later)), at) : null; let shelfT = 0;
  if (bookcase) at.D.view = (dt) => { const D = kit.door(), up = kit.live(at.to); shelfT += dt; bookcase.frame(dt, shelfT, at.D, up && up.ready && up.view, [...D.people.values()].some((q) => { const o = D.me && q.id === D.me.id ? null : D.at(q.id, 0), rm = o && roomAt(kit.H, o.x, o.z); return rm && rm.id === at.to; })); };   // (asked every frame, this room drawn or not)
  if (r.doors.fair.to === 'toilets') { p.at(DOORS.fair.at[0], 2.235, DOORS.fair.at[1] - 0.03, PI); litSign(p, art, 'wc', 'WC', 0.34, 0.2, '#ffe28a', { px: 120, pulse: 1, size: 0.7, glow: 0.2 }); p.end(); }
  if (POLICA) polica(p, POLICA);
  const loud = ZVUCNICI.length ? speakers(kit, ZVUCNICI) : null;
  // the corner no lamp gets to: the light goes out toward it, softly. Whatever else stands there is lit with it (`light`: the house takes it)
  const c = Math.cos(r.yaw), s = Math.sin(r.yaw), dim = (X, Z) => { const dx = X - r.x, dz = Z - r.z, x = dx * c - dz * s, z = dx * s + dz * c, k = Math.min(1, Math.max(0, (Math.hypot(x - DARK.at[0], z - DARK.at[1]) - DARK.from) / (DARK.to - DARK.from))); return DARK.least + (1 - DARK.least) * k * k * (3 - 2 * k); };
  const light = (x, y, z, nx, ny, nz, o) => { const k = dim(x, z); kit.light(x, y, z, nx, ny, nz, o); o[0] *= k; o[1] *= k; o[2] *= k; return o; }, darken = (p) => { const bake = p.bake.bind(p); p.bake = async (...q) => { await bake(...q); for (let i = 0; i < p.n; i++) { const k = dim(p.pos[i * 3], p.pos[i * 3 + 2]); if (k < 1 && p.am[i * 2] < 20) for (let e = 0; e < 3; e++) p.col[i * 3 + e] *= k; } }; }; darken(p); darken(kit.near);
  const pulse = kit.pulse;
  const play = Object.assign({}, ...L.map((l) => (l && l.play) || {}));   // (what is played at a table in the room itself: bilijar/)
  return { play, table: (id) => L[TABLES.findIndex((T) => T.id === id)], see() { for (const l of L) if (l && l.see) l.see(); }, light, raw: kit.light, dim, sconce, boards: ['boards', 0x8a5c38], frame(dt, t) { pulse[1] = 0.98 + 0.02 * Math.sin(t * 5.3) * Math.sin(t * 1.7); party.frame(kit.door().now()); if (loud) loud.frame(dt, kit.radio && kit.radio()); motes.frame(t); for (const l of L) if (l && l.frame) l.frame(dt, t); chalk(); lamps(dt); violet.frame(dt); const s = (k) => k * k; pulse[2] *= s(now.hokej); pulse[3] *= now.hokej; pulse[10] = s(now.bilijar); },
    hear(dt, t) { for (const l of L) if (l && l.hear) l.hear(dt, t); },   // (he is somewhere else and doesn't see in: what he hears through the doors)
    on(use, m, who, t) { if (m.k === 'won') party.push(t, 1.6); for (const l of L) if (l && l.on) l.on(use, m, who, t); } };
}
