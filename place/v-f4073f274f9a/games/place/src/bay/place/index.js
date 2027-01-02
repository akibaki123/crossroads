// THE PLACE of the bay (CONTRACT.md). Everything is drawn in sketch units under `world/root` (scaled by S); this file speaks metres.
import { rest } from '../core/breath.js';
import * as THREE from 'three';
import { SPOTS } from '../spots.js';
import { S, SEA, VO, G0, TR, HALL, sdPoly, ICE_DOOR, ICE_YAW, CANNONS, LANDS, turn, clamp } from './lib.js';
import { Pile, PARTS } from './pile.js';
import { U, solidMat, glowMat, depthMat, pivots } from './mat.js';
import { Col } from './col.js';
import { buildRock } from './rock.js';
import { buildGround } from './ground.js';
import { buildTown } from './town.js';
import { buildCasino } from './casino.js';
import { buildIsland, BASE, VH, RX, RZ } from './island.js';
import { buildStones } from './stones.js';
import { buildRidge, millSails } from './ridge.js';
import { buildIce } from './ice.js';
import { buildFrost, coldAt } from './frost.js';
import { buildStandins } from './standins.js';
import { buildMapBoard } from './mapboard.js';
import { buildSea, buildFall, buildUnder } from './water.js';
import { buildWave, buildFlotsam, buildLeft } from './wave.js';
import { waterAt, hits, DOOR as BURST } from '../core/wave.js';
import { buildSky, SUN_AT } from './sky.js';
import { D, NOW, lookAt, setDay, hourAt } from './day.js';
import { buildPuffs, buildBombs, lavaGeo, lavaMat } from './fx.js';
import { heatOf } from '../core/burn.js';
import { buildSigns } from './signs.js';
import { mammothCol, mammothIce, loadMammoth, iceMat } from './mammoth.js';
import { WALKS, quarterOf } from './walks.js';
import { shineOf, buildShine, blocksOf } from './shine.js';
import { panesOf, buildPanes } from './panes.js';
import { tvsOf, buildTvs } from './tv.js';
import { losersMesh } from './losers.js';
import { lightBeam } from './cosy.js';
import { lifeOf, buildCloth, buildGulls, buildCats, floaty, rideOn } from './life.js';

const DOOR = [2.19, -8.55], ALWAYS = new Set(['shine', 'pools', 'glow', 'doorpane', 'casino', 'panes', 'signs']);   // (metres; what is seen from both sides)
// the cats' rounds, metres
const CATS = [
  { color: '#e08a3a', pts: [[-8.2, 0.88, 1.3], [-4.6, 0.88, 0.7], [-0.6, 0.88, -0.6], [3.4, 0.88, 0.2], [6.6, 0.88, -0.6]] },
  { color: '#2c2a34', pts: [[11.6, 0.88, 2.4], [15.0, 0.88, 5.6], [18.6, 0.88, 9.4], [22.6, 0.88, 12.0], [18.6, 0.88, 11.0], [13.6, 0.88, 6.4]], loop: true },
  { color: '#d8cfc6', pts: [[27.6, 0.88, 12.3], [30.6, 0.88, 13.2], [33.6, 0.88, 17.2], [35.8, 0.88, 18.2]] },
  { color: '#8a7466', pts: [[-3.6, 1.81, -11.2], [-8.6, 1.81, -9.4], [-9.7, 1.81, -13.6], [-9.6, 1.81, -19.6], [-6.2, 1.81, -22.4], [2.0, 1.81, -21.6], [7.6, 1.81, -21.8]] },
  { color: '#e0a058', pts: [[-7.2, 0.19, 35.6], [-5.8, 0.19, 38.8], [-5.6, 0.19, 41.2], [-5.7, 0.19, 47.6], [-3.4, 0.19, 50.4]] },
];
const BED = 0.42;   // m the sea goes down when it runs out of the bay: then one stands on its bed

function context() {
  const piles = new Map(), col = new Col(), lamps = [], puffs = [], signs = [], ids = [];
  const c = {
    col, lamps, puffs, signs, ids, own_: new Map(), spot: null,
    pile(name) { let p = piles.get(name); if (!p) piles.set(name, (p = new Pile())); return p; },
    own(id) { const p = new Pile(); p.part = c.no(id); c.own_.set(id, p); return p; },
    no(id) { let i = ids.indexOf(id); if (i < 0) { ids.push(id); i = ids.length - 1; } return i + 1; },
    part(id, P, fn) { const was = P.part; P.part = c.no(id); fn(); P.part = was; },
    lamp(x, y, z, color, power = 1, range = 9) { lamps.push({ x, y, z, c: new THREE.Color(color), p: power, r: range }); },
    puff(q) { puffs.push(q); },
    sign(text, P, x, y, z, yaw, w, h, o = {}) { signs.push({ text, w, h, o, part: P.part, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(1, 1, 1)).premultiply(P.top) }); },
    // things in the way, in the frame of the spot being drawn
    sbox(id, lx, lz, w, d, h) { const s = c.spot, [x, z] = turn(s.at[0], s.at[2], s.yaw, lx, lz); col.box(x, z, w, d, s.yaw, s.at[1] - 0.5, s.at[1] + h, id); },
    scircle(id, lx, lz, r, h) { const s = c.spot, [x, z] = turn(s.at[0], s.at[2], s.yaw, lx, lz); col.circle(x, z, r, s.at[1] - 0.5, s.at[1] + h, id); },
  };
  shineOf(c); panesOf(c); lifeOf(c); tvsOf(c);
  // a place for one person of the crowd, where the furniture is drawn (P's frame, yaw as it faces): do 'sit' | 'work' | 'watch'
  c.seats = []; c.seat = (P, x, y, z, yaw = 0, act = 'sit', h = 0.57, role = null) => { const a = P.world(x, y, z), b = P.world(x + Math.sin(yaw), y, z + Math.cos(yaw)); c.seats.push({ at: [a.x * S, a.y * S, a.z * S], yaw: Math.atan2(b.x - a.x, b.z - a.z), do: act, h, role }); };
  return { c, piles };
}
// the lamps' light at a corner, from the ones near (a grid of 8 units)
function lightOf(lamps) {
  const grid = new Map();
  for (const l of lamps) for (let i = Math.floor((l.x - l.r) / 8); i <= Math.floor((l.x + l.r) / 8); i++) for (let k = Math.floor((l.z - l.r) / 8); k <= Math.floor((l.z + l.r) / 8); k++) { const key = i + ',' + k; let a = grid.get(key); if (!a) grid.set(key, (a = [])); a.push(l); }
  return (x, y, z, nx, ny, nz, o) => {
    let r = 0, g = 0, b = 0; const a = grid.get(Math.floor(x / 8) + ',' + Math.floor(z / 8));
    if (a) for (const l of a) {
      const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= l.r * l.r) continue;
      const d = Math.sqrt(d2) || 1e-4, nl = clamp(((dx * nx + dy * ny + dz * nz) / d + 0.3) / 1.3); if (nl <= 0) continue;
      const f = 1 - d2 / (l.r * l.r), k = l.p * f * f / (1 + d2 * 0.07) * nl; r += l.c.r * k; g += l.c.g * k; b += l.c.b * k;
    }
    const soft = (v) => v / (1 + v * 0.45);   // (many lamps close together don't burn out)
    o[0] = soft(r) * 1.8; o[1] = soft(g) * 1.8; o[2] = soft(b) * 1.8; return o;
  };
}

export async function buildPlace({ scene, renderer, quality } = {}) {
  const { c, piles } = context();
  const world = new THREE.Group(), root = new THREE.Group(), still = new THREE.Group(); world.name = 'place'; root.scale.setScalar(S); still.scale.setScalar(S); world.add(root);
  scene.add(world, still);

  // ---------- draw ----------
  const rock = await buildRock(c.pile('rock')); await rest();   // (in bites: core/breath.js)
  await buildGround(c); await rest(); await buildTown(c); await rest(); await buildCasino(c); await rest();
  const island = await buildIsland(c); await rest(); island.flows.push(buildStones(c)); await rest();
  const clear = [];   // blocks of ice one sees into
  buildIce(c, clear); await rest(); mammothCol(c); mammothIce(c); await rest();
  const moving = await buildStandins(c); await rest(); const mapBoard = buildMapBoard(c); await rest();
  dressRock(c, rock); await rest(); const mill = buildRidge(c, rock.top, quality); await rest(); buildFrost(c, rock); await rest();
  if (c.ids.length >= PARTS) console.warn('more parts than uHide holds', c.ids.length);

  // ---------- meshes ----------
  const light = lightOf(c.lamps), solid = solidMat(), glow = glowMat(), depth = depthMat();
  let tris = 0;
  const hang = async (P, into, cast = true) => { for (const m of await P.made(solid, glow, light)) { if (m.userData.lit) { m.castShadow = cast; m.receiveShadow = true; m.customDepthMaterial = depth; } tris += m.geometry.index.count / 3; into.add(m); } return into; };
  { const g = (n) => c.pile(n); g('ground').take(g('ice'), 's'); await rest(); g('ground').take(g('things'), 's'); await rest(); g('hall').take(g('tables'), 's').take(g('tables'), 'g'); for (const n of ['rock', 'ground', 'left', 'right', 'casino', 'island', 'ice', 'things']) { g('glow').take(g(n), 'g'); await rest(); } }   // (fewer draws)
  for (const [name, P] of piles) { const g = new THREE.Group(); g.name = name; await hang(P, g); root.add(g); await rest(); }
  const door = new THREE.Group(), leafIn = await hang(moving.door.pile, new THREE.Group(), false);
  { const d = moving.door; door.position.set(d.hinge[0], d.y, d.hinge[1]); door.rotation.y = d.yaw; leafIn.position.set(0, 0, -0.15); door.add(leafIn); root.add(door); }
  // what lives and what shines
  { const m = await c.afloat.made(floaty(solidMat()), floaty(glowMat()), light); rideOn(m, c.riders); const g = new THREE.Group(); g.name = 'afloat'; for (const x of m) { tris += x.geometry.index.count / 3; g.add(x); } root.add(g); }
  await rest(); const shine = await buildShine(quality === 'low' ? c.shine.filter((o) => o.kind === 'pool' || (o.kind === 'halo' && o.size > 1.2)) : c.shine, blocksOf()), panes = buildPanes(c.panes), cloth = buildCloth(c.sheets), gulls = buildGulls([[16, 13, 40, 17, 6], [38, 11, 34, 10, 4], [-30, 15, 40, 13, 3], [4, 22, 20, 24, 5]]); root.add(shine); for (const x of [panes, cloth, gulls]) if (x) root.add(x);
  // from afar the hall behind the open door is a picture of it (look in `see`)
  const far = buildPanes([{ m: new THREE.Matrix4().makeTranslation(3, TR + 2.6, -12.05), w: 5.3, h: 5.2, kind: 3, seed: 41 }]); far.name = 'doorpane'; root.add(far);
  // the leaf was built from the hinge: its own x runs from the hinge
  leafIn.position.set(0, 0, -0.15);

  const ice = clearIce(clear); root.add(ice); tris += ice.geometry.attributes.position.count / 3;
  const lava = new THREE.Mesh(lavaGeo(island.flows, island.pools), lavaMat()); root.add(lava); tris += lava.geometry.index.count / 3;
  const bombs = buildBombs(VO[0], BASE + VH - 0.6, VO[1]); root.add(bombs);

  const sails = new THREE.Group(); sails.position.copy(mill.hub); sails.rotation.set(0, mill.yaw, 0, 'YXZ'); { const P = millSails(Pile, quality === 'low'); for (const m of await P.made(millMat(solidMat()), glow, () => [0, 0, 0])) { m.matrixAutoUpdate = true; tris += m.geometry.index.count / 3; sails.add(m); } } sails.name = 'mill'; root.add(sails);
  pivots(); await rest();

  // ---------- water ----------
  const bright = [...c.lamps].filter((l) => l.y < 9 && l.z > -3).sort((a, b) => b.p - a.p);
  const shoreLamps = []; for (const l of bright) { if (shoreLamps.length >= 24) break; if (shoreLamps.every((q) => Math.hypot(q[0] - l.x, q[2] - l.z) > 6)) shoreLamps.push([l.x, l.y, l.z, l.c, 0.45]); }
  const sea = await buildSea(shoreLamps); root.add(sea.inner); still.add(sea.outer);
  const fall = buildFall(rock.lip, rock.stream); root.add(fall.mesh); tris += fall.mesh.geometry.index.count / 3 + 24 * 96 * 2;
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = (i % 9) / 9; c.puff({ at: [fall.foot[0] + Math.cos(a) * q * 5, SEA + 0.2 + (i % 4) * 0.12, fall.foot[2] + Math.sin(a) * q * 2.2], size: 0.55 + (i % 5) * 0.16, color: '#e8e4f8', a: 0.75, kind: 0 }); }
  for (let i = 0; i < 16; i++) c.puff({ at: [fall.foot[0] + (i % 7 - 3) * 0.95, SEA + 0.4, fall.foot[2] + (i % 3) * 0.5], size: 1.7, color: '#d8c8e8', a: 0.34, kind: 1, phase: i / 16 });
  for (let i = 0; i < 44; i++) c.puff({ at: [fall.foot[0] + Math.sin(i * 7.3) * 2.6, SEA + 0.25, fall.foot[2] + 0.5 + Math.cos(i * 4.1) * 1.1], size: 0.2 + (i % 4) * 0.08, color: '#ffffff', a: 0.9, kind: 4, phase: i / 44 });
  for (let i = 0; i < 46; i++) c.puff({ at: [VO[0], BASE + VH + 1.4, VO[1]], size: 1.5, color: i % 3 ? '#5a4560' : '#7a5668', a: 0.8, kind: 2, phase: i / 46 });
  const low = quality === 'low', puffs = buildPuffs(low ? c.puffs.filter((q, i) => q.kind > 6 || i % 2) : c.puffs, S); root.add(puffs);

  // ---------- signs, sky, light ----------
  await rest(); const signs = buildSigns(c.signs); await rest(); if (signs) { signs.name = 'signs'; root.add(signs); }
  const tvs = buildTvs(c.tvs), wall = losersMesh(c), beam = lightBeam(c, U); for (const x of [tvs, wall, beam]) if (x) root.add(x);
  await rest(); const sky = buildSky(quality); await rest(); scene.add(sky);
  const under = buildUnder(SUN_AT), deep = new THREE.Vector3(); scene.add(under);
  // are his eyes under the water: the sea's, or the great wave's where it stands just now
  const dive = (dt, cam) => {
    if (!cam) return; deep.setFromMatrixPosition(cam.matrixWorld);
    const q = water.q, w = q.on ? waterAt(q, deep.x, deep.z, roomed(deep.x, deep.y, deep.z) ? 1.79 : null) : null, face = Math.max(SEA * S - (dry(deep.z) ? BED : 0), w === null ? -99 : w), d = face + 0.04 - deep.y, was = under.visible;
    under.visible = d > 0 || fresh === true; if (fresh !== true) flot.mesh.visible = under.visible && w !== null; if (!under.visible) return; flot.u.uAge.value += dt;
    const u = under.material.uniforms; u.uDeep.value = d; u.uIn.value = was ? u.uIn.value + dt : 0;
  };
  scene.fog = new THREE.Fog(new THREE.Color('#8a4668'), 48, 460);
  const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1), sun = new THREE.DirectionalLight('#ffffff', 1);   // (their colours and where the sun stands: turnSun, lit)
  sun.target.position.set(-3, 0, 14); sun.castShadow = quality !== 'low';
  const n = quality === 'high' ? 4096 : 2048; sun.shadow.mapSize.set(n, n); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 58, bottom: -52, near: 10, far: 220 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.06;
  scene.add(hemi, sun, sun.target);
  const shade = () => { if (renderer) { renderer.shadowMap.enabled = sun.castShadow; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; } };
  if (renderer) { renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.08; }
  // the light of the hour (day.js). The sun's shadows are drawn anew when it has gone on a little, never every picture; not while he is in the casino's room, where none of it is seen
  const shadowAt = new THREE.Vector3(), STEP = quality === 'high' ? 0.3 : 0.5;
  const turnSun = (all = false) => { const L = D.uLightAt.value; if (!all && shadowAt.angleTo(L) < STEP * Math.PI / 180) return; shadowAt.copy(L); sun.position.copy(L).multiplyScalar(100).add(sun.target.position); if (sun.castShadow && renderer && !(look.room && look.room.on && !all)) { renderer.shadowMap.needsUpdate = true; look.tick = true; } };
  const EVE = lookAt(19), one = new THREE.Vector3(1, 1, 1), FOG1 = new THREE.Color('#2c2438'); let roomK = 0, dark = 0, dayAt = -1, off = 0;
  // his eyes outdoors see the hour, in the casino's room it is always the evening it was painted for; on his way through the door the one goes over into the other. What stands on the other side keeps its own light (uOut, uRoom in mat.js)
  const lit = (dt) => {
    const room = !!(look.room && look.room.on); roomK = Math.max(0, Math.min(1, roomK + (room ? dt : -dt) * 1.4)); const k = roomK * roomK * (3 - 2 * roomK), L = NOW.look, mix = (a, b) => a + (b - a) * k, sunK = 1 - 0.82 * dark, skyK = 1 - 0.42 * dark;
    sun.color.setRGB(mix(L.sun[0], EVE.sun[0]), mix(L.sun[1], EVE.sun[1]), mix(L.sun[2], EVE.sun[2])); hemi.color.setRGB(mix(L.sky[0], EVE.sky[0]), mix(L.sky[1], EVE.sky[1]), mix(L.sky[2], EVE.sky[2])); hemi.groundColor.setRGB(mix(L.gnd[0], EVE.gnd[0]), mix(L.gnd[1], EVE.gnd[1]), mix(L.gnd[2], EVE.gnd[2])); sun.intensity = sunK; hemi.intensity = skyK;
    const part = (u, want, have, most) => u.value.set(...['r', 'g', 'b'].map((c, i) => Math.min(most, want[i] / Math.max(0.02, have[c])))); part(D.uOut, L.sky, hemi.color, 4); part(D.uRoom, EVE.sky, hemi.color, 4); part(D.uOutSun, L.sun, sun.color, 3); part(D.uRoomSun, EVE.sun, sun.color, 1);
    scene.fog.color.setRGB(...L.fog, THREE.LinearSRGBColorSpace).lerp(FOG1, dark * 0.8);
  };
  const look = { all: 0 }; setDay(19); turnSun(true); lit(0);
  shade();

  // ---------- sockets ----------
  const sockets = {};
  for (const [id, s] of Object.entries(SPOTS)) { const g = new THREE.Group(); g.name = 'socket:' + id; g.position.set(...s.at); g.rotation.y = s.yaw; world.add(g); sockets[id] = g; }

  const mammoth = await loadMammoth(root); if (mammoth) shade();

  // ---------- what the walking side asks ----------
  let doorK = 0, doorWant = null;
  const water = { q: { on: false } }, dry = (z) => water.q.on && water.q.ebb > 0.6 && z < water.q.z - 1;   // (where the sea has run off one walks on its bed)
  const floorAt = (x, z, y = 100) => { const g = c.col.ground(x / S, z / S, (dry(z) ? Math.max(y, SEA * S) : y) / S); return !g ? null : g.wet && dry(z) ? { y: SEA * S - BED, kind: 'bed' } : g.slide ? { y: g.y * S, kind: 'ground', slide: g.slide } : { y: g.y * S, kind: g.wet ? 'water' : 'ground' }; };
  const blocked = (x, z, y, r = 0.3, slipping = false) => { const X = x / S, Z = z / S, Y = (dry(z) ? Math.max(y, SEA * S) : y) / S, R = r / S; return c.col.hit(X, Z, Y, R, slipping) || !c.col.ground(X, Z, Y); };
  const small = { inside: (x, z, y, r) => c.col.inside(x / S, z / S, y / S, r / S), over: (x, z, y) => { const h = c.col.over(x / S, z / S, y / S); return h === null ? null : h * S; } };   // (a thrown coin)
  const walks = WALKS.map(([id, pts, links]) => ({ id, points: pts, links }));

  const hinge = new THREE.Vector3(ICE_DOOR[0] * S, G0 * S, ICE_DOOR[1] * S), out = new THREE.Vector3();

  await rest(); const big = buildWave(scene); await rest(); const flot = await buildFlotsam(scene); await rest(); const left = buildLeft(scene, { spots: SPOTS, floorAt, blocked }); big.mesh.visible = big.runs.visible = flot.mesh.visible = left.group.visible = true; for (const m of [big.mesh, flot.mesh, under]) m.geometry.setDrawRange(0, 1);
  let fresh = true; big.mesh.onAfterRender = () => { if (fresh) fresh = false; };   // (drawn once in the first picture, a point of each, which is nothing to see: nothing is made when it comes)
  const lightAt = (x, y, z, o = [0, 0, 0]) => { const t = [0, 0, 0]; o[0] = o[1] = o[2] = 0; for (const n of [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) { light(x / S, y / S, z / S, ...n, t); for (let i = 0; i < 3; i++) o[i] += t[i] / 5; } return o; };
  await rest(); const cats = buildCats(CATS, lightAt); world.add(cats.mesh); tris += cats.mesh.geometry.attributes.position.count / 3 * CATS.length;
  // what nobody can see isn't drawn: the hall from outside unless one looks in at its door, the town from inside unless one looks out of it
  const kids = () => root.children, HALLS = new Set(['hall', 'tables', 'losers']), inHall = (s) => s[1] > 1.5 && s[2] < -9.2 && sdPoly(HALL, s[0] / S, s[2] / S) < 0.4, inner = new Set(Object.keys(SPOTS).filter((id) => inHall(SPOTS[id].at) || id === 'losers')), eye = new THREE.Vector3(), way = new THREE.Vector3();
  // stand-ins that are gone cost nothing: their triangles are left out of what is sent to be drawn
  const trim = () => { look.trim = false; const H = U.uHide.value; root.traverse((m) => { const g = m.geometry, A = g && g.attributes.aM; if (!A || !g.index) return; const ix = g.index, full = m.userData.full || (m.userData.full = ix.array.slice()), to = ix.array; let n = 0; for (let i = 0; i < full.length; i += 3) if (!H[Math.round(A.getY(full[i]))]) { to[n++] = full[i]; to[n++] = full[i + 1]; to[n++] = full[i + 2]; } if (g.drawRange.count === n || (n === full.length && g.drawRange.count === Infinity)) return; g.setDrawRange(0, n); ix.needsUpdate = true; }); };
  const see = (cam) => {
    if (look.trim) trim();
    let inside = true, outside = true; if (renderer && renderer.shadowMap.needsUpdate && !look.tick) look.all = 2; look.tick = false;
    if (cam && look.all <= 0) { if (cam.parent) eye.setFromMatrixPosition(cam.matrixWorld); else eye.copy(cam.position); const x = eye.x - DOOR[0], z = eye.z - DOOR[1], room = eye.y < 9 && sdPoly(HALL, eye.x / S, eye.z / S) < 0.3;
      look.room = { on: room, x: eye.x, z: eye.z, d: Math.hypot(x, z) }; if (room) { cam.getWorldDirection(way); const d = Math.hypot(x, z) || 1, a = (-x * way.x - z * way.z) / d, wide = Math.cos(Math.min(1.5, Math.atan(Math.tan((cam.fov || 70) * Math.PI / 360) * (cam.aspect || 1.8)) + 0.12 + 2.1 / Math.max(2.2, d))); outside = d < 3 || a > wide * Math.hypot(way.x, way.z); }
      else inside = z > -1.5 && Math.abs(x) < 2.1 + Math.max(0, z) * 1.5 && Math.hypot(x, z) < (look.in ? 18 : 16.5); }
    look.all--; if (look.room !== undefined) { const lit = look.all < 0; for (const id in sockets) if (!inner.has(id)) { const p = sockets[id].position, q = look.room, dz = p.z - q.z; sockets[id].visible = !lit || !q.on || (outside && dz > 0.1 && (dz < 6 && q.d < 4 || Math.abs(q.x + (p.x - q.x) * (DOOR[1] - q.z) / dz - DOOR[0]) < 2.2 + SPOTS[id].size[0] * 0.55 * (DOOR[1] - q.z) / dz)); } }
    if (look.in === inside && look.out === outside) return; look.in = inside; look.out = outside; far.visible = !inside;
    for (const o of kids()) if (HALLS.has(o.name)) o.visible = inside; else if (!ALWAYS.has(o.name)) o.visible = outside && !o.userData.off;
    for (const id in sockets) if (inner.has(id)) sockets[id].visible = inside; still.visible = outside; sky.visible = outside; cats.mesh.visible = true;
  };
  const frame = (dt = 0.016, t = 0, cam, now = t) => {   // (now: the house's clock)
    if (fresh === false) { fresh = null; big.mesh.visible = big.runs.visible = flot.mesh.visible = left.group.visible = false; for (const m of [big.mesh, flot.mesh, under]) m.geometry.setDrawRange(0, Infinity); }
    cats.frame(Math.min(dt, 0.1), cam); see(cam); dive(dt, cam);
    NOW.sec = now + off; { const s = NOW.by !== null ? -1 : Math.floor((now + off) * 5); if (NOW.by !== null || s !== dayAt) { dayAt = s; const h = NOW.by !== null ? NOW.by : hourAt(now + off), far_ = Math.abs(h - NOW.h) > 0.5 && Math.abs(h - NOW.h) < 23.5; if (h !== NOW.h) setDay(h); turnSun(far_); } lit(Math.min(dt, 0.1)); }
    sails.rotation.z = NOW.sec % 3600 * 0.38; U.uTime.value = t; U.uLava.value = 0.9 + 0.1 * Math.sin(t * 5) + 0.07 * Math.sin(t * 13);
    // the ice door stands open for whoever is right at it, and shuts behind him
    let want = doorWant;
    if (want == null) { if (cam) { out.setFromMatrixPosition(cam.matrixWorld); want = Math.hypot(out.x - hinge.x, out.z - hinge.z) < 3.4 && Math.abs(out.y - hinge.y - 1.6) < 1.5 ? 1 : 0; } else want = 0; }
    doorK += Math.sign(want - doorK) * Math.min(Math.abs(want - doorK), dt * 0.8);
    const e = doorK * doorK * (3 - 2 * doorK); door.rotation.y = moving.door.yaw - e * 1.95;
  };
  // the great wave (core/wave.js says where the water is just now): lamps swing, what stands loose hops, the sea runs out of the bay and comes back as a wall; q: waveAt(...), by: whose it is
  const roomed = (x, y, z) => y < 9 && sdPoly(HALL, x / S, z / S) < 0.3;
  const wave = (q, by, cam) => {
    if (cam) deep.setFromMatrixPosition(cam.matrixWorld); const room = !!cam && roomed(deep.x, deep.y, deep.z), u = big.u; dark = q.dark * (room ? 0.3 : 1);   // (in the casino's room it hardly gets darker)
    water.q = q; U.uQuake.value.set(q.swing, 0, q.rattle); U.uWet.value = q.wet; U.uBed.value.set(BED / S * Math.min(1, q.ebb), q.z / S, q.ebb); U.uDark.value = dark;
    if (q.on) big.name(by); u.uSaid.value = q.on ? 0.95 * Math.min(1, Math.max(0, q.t - 7.4)) : 0;
    // from inside one sees it through the door: the wall stands before the house and comes down there, what is left of it lies under the doorstep; only a little runs in over the floor
    const fell = room ? Math.min(1, Math.max(0, (q.t - BURST) / 0.7)) : 0, near = room ? Math.min(1, Math.max(0, (q.t - BURST - 0.45) / 0.6)) : 0; u.uDry.value = room ? 1 : 0; u.uZ.value = room ? Math.max(q.z, 6 - 12 * near) : q.z; u.uH.value = q.high * (1 - fell) * (1 - fell); u.uL.value = room ? Math.min(1.75, q.flood) : q.flood;
    big.mesh.visible = q.on && (q.high * (1 - fell) > 0.05 || q.flood > 0.02); big.own.uRoom.value = Math.max(0.01, q.room); big.own.uDeep.value = q.deep; big.runs.visible = q.on && q.deep > 0.005 && look.in !== false; left.frame(q, hits);
  };
  // something of a game's own to bump into: a box in the spot's frame, metres
  const solid_ = (id, lx, lz, w, d, h) => { const s = SPOTS[id], cs = Math.cos(s.yaw), sn = Math.sin(s.yaw); c.col.box((s.at[0] + lx * cs + lz * sn) / S, (s.at[2] - lx * sn + lz * cs) / S, w / S, d / S, s.yaw, (s.at[1] - 0.3) / S, (s.at[1] + h) / S); };
  const solidAt = (x, z, yaw, w, d, y0, y1) => c.col.box(x / S, z / S, w / S, d / S, yaw, y0 / S, y1 / S);   // (the same anywhere in the town: who lies in the hammock, core/locals.js)
  const hide = (id, off = true, solid = false) => {   // solid: one still can't walk through it (the game stands where the stand-in stood)
    const i = c.ids.indexOf(id); if (i >= 0) U.uHide.value[i + 1] = off ? 1 : 0;
    if (off && !solid) c.col.hidden.add(id); else c.col.hidden.delete(id);
    if (id === 'iceslot') door.visible = !(door.userData.off = off); look.trim = true;
    shade();
  };

  return {
    // the turning day: shift(s): what the house's clock lacks to the real time (main.js, the keeper says it, so a wrong clock on somebody's PC changes nothing); set(h): an hour by hand (tests), null: the clock's again
    day: { shift: (s) => { off = s; }, set: (h) => { NOW.by = h === null ? null : ((h % 24) + 24) % 24; }, get hour() { return NOW.h; } },
    hot: heatOf(island.flows, island.pools, S), solidAt,   // (is a foot at x, z, y on the island's lava: core/burn.js; something more to bump into)
    floorAt, blocked, small, fallen: (x, z) => { const q = ((x / S - VO[0]) / RX) ** 2 + ((z / S - VO[1]) / RZ) ** 2; return q < 0.8 ? 1 : q < 5 ? 2 : 0; }, walks, sockets,   // (fallen: in the volcano's cave 1, round it 2: there who comes down in a gap steps aside, walk.js)
    frame, see, wave, indoors: (x, y, z) => roomed(x, y, z), quarter: (x, y, z) => (y > 1.3 && roomed(x, y, z) ? 'hall' : quarterOf(x, y, z)), under: () => (flot.mesh.visible ? Math.max(0, under.material.uniforms.uDeep.value) : 0), hide, solid: solid_,
    // beyond the contract (see the notes): where he starts, the cannons, the ice door, the mammoth's eyes
    hall: { x0: -15, z0: -28, x1: 21, z1: -3, from: [2.19, 1.79, -11.7], out: [2.19, 1.79, -10.2], door: [2.19, 1.75, -7.2], wake: { at: [2.19, 1.75, -4.9], yaw: Math.PI }, pass: DOOR },   // the casino's room, where things hunt: its box, a point in it, where a beast sits down before it leaves, where people come in, where a hurt player wakes up
    start: (() => { const [x, z] = turn(ICE_DOOR[0], ICE_DOOR[1], ICE_YAW, 0, 2.3); return { x: x * S, y: G0 * S, z: z * S, yaw: ICE_YAW - Math.PI + 0.17, pitch: 0.26 }; })(),
    door: (k) => { doorWant = k; }, openEye: (side, k) => mammoth?.openEye(side, k), mammoth: mammoth?.group,
    lightUp: (c.lightUp || []).map((q) => q.map((v) => v * S)), scope: c.scope && [c.scope[0] * S, c.scope[1] * S, c.scope[2] * S, c.scope[3]],
    map: mapBoard, exit: c.exit && c.exit.map((v) => v * S), radios: (c.radios || []).map((q) => q.map((v) => v * S)), speakers: (c.speakers || []).map((q) => q.map((v) => v * S)),
    cannons: CANNONS.map((g) => { const l = LANDS[g.land || g.to], x = l.at[0] * S, z = l.at[1] * S; return { at: [g.at[0] * S, g.y * S, g.at[1] * S], r: Math.max(1.4, 2.86 * g.s * S), up: 2 * g.s, to: [x, l.y * S, z], land: (floorAt(x, z, l.y * S + 0.9) || { y: l.y * S }).y, goes: g.to }; }),   // (land: the town's heap is a heap: on it, not in it)
    lamps: (c.lampSpots || []).map((p) => p.map((v) => v * S)),
    lip: rock.lip, stats: { tris: Math.round(tris), lamps: c.lamps.length, parts: c.ids.length }, ids: c.ids, spots: SPOTS,
    // the lamps' light on somebody standing there (linear r g b), for what moves: the same lamps that are worked into the walls
    lampK: () => Math.max(roomK, Math.min(1, NOW.look.lamp)),   // how much of its lamps one sees where he stands now: 1 in the casino and in the evening, hardly any at noon
    lightAt, seats: c.seats, balconies: c.balconies ? c.balconies.map((b) => ({ at: b.at.map((v) => v * S), yaw: b.yaw })) : [],
    _col: c.col,
  };
}

// (the mill's sails turn: the stuff is drawn where they are in their own frame, so the normal the light needs is three's, and only `inside` must not think they hang in the casino)
function millMat(m) { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was(s, r); s.vertexShader = s.vertexShader.replace('vP = position;', 'vP = position + vec3(40.0, 30.0, 5.0);'); }; m.customProgramCacheKey = () => 'bay-mill'; return m; }

// every clear block of ice in one mesh
function clearIce(list) {
  const pos = [], nor = [], col = [], base = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(), p = base.attributes.position, v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (const q of list) {
    const pts = []; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.22 * Math.sin(v.x * 7.1 + q.seed) * Math.sin(v.y * 5.3 + q.seed * 2) + 0.12 * Math.sin(v.z * 9 + q.seed); v.multiplyScalar(k); v.set(v.x * q.s[0], v.y * q.s[1], v.z * q.s[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), q.yaw || 0); pts.push([v.x + q.at[0], v.y + q.at[1], v.z + q.at[2]]); }
    for (let i = 0; i < pts.length; i += 3) { a.set(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]); b.set(pts[i + 2][0] - pts[i][0], pts[i + 2][1] - pts[i][1], pts[i + 2][2] - pts[i][2]); a.cross(b).normalize(); for (let k = 0; k < 3; k++) { pos.push(...pts[i + k]); nor.push(a.x, a.y, a.z); col.push(q.op); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(col, 1)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, iceMat());
  m.renderOrder = 5; return m;
}

// what grows and hangs on the rock: cypresses on the warm slope, icicles on the cold side, vines, lamps on long threads over the casino
function dressRock(c, rock) {
  const P = c.pile('rock'); let n = 0, last = []; const indoors = (x, y, z) => y < 17 && sdPoly(HALL, x, z) < 2.2;
  for (const [x, y, z] of rock.ledges) {
    if (indoors(x, y, z) || x < -20 || y < 9 || y > 46 || n > 70 || last.some((q) => Math.hypot(q[0] - x, q[1] - z) < 3.4)) continue;
    last.push([x, z]); n++; const h = 2.6 + (n * 7 % 5) * 0.55;
    P.cyl(0.05, 0.85, h, '#33603f', x, y - 0.4, z, { m: 'leaf' }, 7).cyl(0.04, 0.6, h * 0.7, '#487a48', x, y + h * 0.35, z, { m: 'leaf' }, 7);
  }
  let ice = 0, vine = 0, hung = 0; const used = [];
  const far = (x, z, d) => used.every((q) => Math.hypot(q[0] - x, q[1] - z) > d);
  for (const [x, y, z] of rock.unders) {
    if (x < -26 && y > 14 && ice < 70 && far(x, z, 1.7)) { used.push([x, z]); ice++; const h = 1.6 + (ice * 13 % 11) * 0.55; P.cyl(0.02, 0.2 + h * 0.07, h, ice % 2 ? '#d9f1fb' : '#a9d8f0', x, y - h + 0.5, z, { m: 'ice', rx: Math.PI }, 6); }
    else if (x > 17 && y > 16 && sdPoly(HALL, x, z) > 1.5 && vine < 26 && far(x, z, 3)) { used.push([x, z]); vine++; const l = 2 + (vine * 7 % 9) * 0.7; P.tube([[x, y + 0.3, z], [x + 0.2, y - l * 0.5, z + 0.3], [x - 0.1, y - l, z + 0.2]], 0.07, '#3f6a3a', {}, 6, 3); for (let i = 1; i < l * 1.6; i++) P.ico(0.2 + (i % 3) * 0.05, i % 2 ? '#4f8a40' : '#6a9a46', x + Math.sin(i * 2.1) * 0.25, y - i * 0.6, z + 0.25 + Math.cos(i * 1.7) * 0.2, { m: 'leaf' }); }
    else if (x > -10 && x < 16 && y > 28 && z > -16 && hung < 16 && far(x, z, 3.2)) { used.push([x, z]); hung++; const b = Math.max(25, y - 4 - (hung * 7 % 5) * 2); P.loose('swing', 0.8, x, y + 0.5, z, () => P.rod([x, y + 0.5, z], [x, b, z], 0.035, '#3a2a30', {}, 3).ico(0.42, hung % 2 ? '#ffe6a3' : '#ffb870', x, b, z, { glow: true, pulse: 1 }, 1).cyl(0.1, 0.34, 0.2, '#3a2a30', x, b + 0.34, z, {}, 7)); c.halo(x, b, z, '#ffb858', 2.4, 0.5); }
  }
  // grass and shrubs along the foot of the rock, where it meets the town's backs
  for (const [x, y, z] of rock.ledges) if (y > 6 && y < 22 && !indoors(x, y, z) && coldAt(x, y, z) < 0.2 && (x * 7 + z * 3) % 1 < 0.25) P.ico(0.7, '#6a8a44', x, y + 0.1, z, { sy: 0.6, m: 'leaf' });
}
