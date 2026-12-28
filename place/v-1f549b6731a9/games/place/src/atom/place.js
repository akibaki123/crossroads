// THE TWO BALLS BETWEEN A ROOM OF THE HOUSE AND THE ROOM AT THE TOP (Akiman, 27 Dec 22:37, 22:40, 23:55; 28 Dec 02:06): where they stand, who is on his way between them. Pure: no three.js, no page (the check reads it).
// WHERE THE FIRST ONE STANDS IS THIS ONE LINE: any room of the map, its own metres; turn: which way one looks standing before it (0 = +z). The way back leads beside it wherever that is. Nothing in that room's folder knows of it (map.js `attach`).
export const WHERE = { room: 'arcade', x: -0.94, z: 6.62, turn: 0 };
import { BALL } from '../rooms/kula/index.js';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const TOWER = { room: 'kula', x: BALL.x, z: BALL.z, turn: Math.atan2(-BALL.x, -BALL.z) };   // (the other one: across from the lever; before it one looks at the Earth)
export const BIG = { r: 0.15, y: 1.0, foot: 0.17, out: 0.52 };          // the glass, its middle's height, the stand's foot, how far off one stands
export const ROUND = [0, 1.15, -1.15];                                  // three can look into one ball at once, round it from the front
export const LAND = [0.3, -0.3, 0.52, -0.52, 0.74, -0.74];                // where one arrives in the tower: beside the ball, so many radians round the Earth from it, a pace further out than it stands
// the house the pinball room is under, for the way from its roof to the Earth: a big one in Dorcol (a guess: nobody said where the place stands); tools/kugla-map.py paints round the same spot. turn: how its street lies
export const SITE = { lat: 44.82192, lon: 20.46389, turn: 38.94 * Math.PI / 180 };
export const GO = { VAN: 0.6, COME: 0.7, KEEP: 40 };                    // s: into the glass; out of it; how long a trip is remembered

export const spots = (W) => ROUND.map((a) => { const yaw = wrap(W.turn + a); return { x: W.x - Math.sin(yaw) * BIG.out, z: W.z - Math.cos(yaw) * BIG.out, yaw }; });
// where trip number n ends: `way` 1 up to the tower, -1 back. In that room's metres
export function landing(way, n) {
  if (way < 0) { const L = spots(WHERE); return L[n % L.length]; }
  const a = Math.atan2(TOWER.z, TOWER.x) + LAND[n % LAND.length], r = Math.hypot(TOWER.x, TOWER.z) + 0.55; return { x: Math.cos(a) * r, z: Math.sin(a) * r, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) };
}
const usesOf = (W) => Object.fromEntries(spots(W).map((s, i) => ['atom' + i, { kind: 'play', act: W === TOWER ? 'kuglaback' : 'kugla', twins: 'atom', at: [W.x, BIG.y, W.z], stand: [s.x, s.z], yaw: s.yaw, size: 0.3, reach: 1.5, how: '', nod: -0.55, back: 0, unseen: true, after: -0.72, eyes: { y: 1.44, out: 0.1, to: [W.x, BIG.y, W.z], fov: 50 } }]));

// --- who is on his way: kula's state, `fly`: { id: { way, t: when the glass takes him, at: when the other one gives him back, n: which spot } }. Sent once, when it takes him; everybody works out the rest from the clock
export function rule(s, m, who, t) {
  const F = s.fly || (s.fly = {}); for (const k in F) if (t - F[k].at > GO.KEEP) delete F[k];
  if (m.k === 'go' && (m.way === 1 || m.way === -1) && Number.isFinite(m.d)) { const N = m.way > 0 ? LAND.length : ROUND.length, off = new Set(Array.isArray(m.not) ? m.not.map(Number) : []); for (const k in F) if (k !== who && F[k].way === m.way && t - F[k].at < 6) off.add(F[k].n); let n = 0; while (n < N && off.has(n)) n++; F[who] = { way: m.way, t, at: t + Math.min(30, Math.max(GO.VAN, m.d)), n: n % N }; }
  else if (m.k === 'stay') delete F[who];                               // (he got up after all)
}
// how much of somebody there is to see: null = all of him; else { k: 0 whole .. 1 gone, from: the ball (its room, its spot) that takes or gives him }
export function gone(f, t) { if (!f) return null; if (t < f.t || t > f.at + GO.COME) return null; const a = f.way > 0 ? WHERE : TOWER, b = f.way > 0 ? TOWER : WHERE; return t < f.t + GO.VAN ? { k: (t - f.t) / GO.VAN, ball: a } : t < f.at ? { k: 1, ball: b } : { k: 1 - (t - f.at) / GO.COME, ball: b }; }

// THE ROOMS GET THEIR BALLS HERE (map.js loadRooms): uses, what is in the way, the light on the walls, the rule, and the picture beside whatever the room builds itself
export function attach(rooms) {
  for (const W of [WHERE, TOWER]) {
    const D = rooms[W.room]; if (!D || D.atom) continue; D.atom = W; const S = D.shape; D.uses = { ...D.uses, ...usesOf(W) }; S.rounds = [...(S.rounds || []), [W.x, W.z, BIG.foot, BIG.y + BIG.r]];
    if (W === WHERE) D.lights = [...D.lights, { at: [W.x, BIG.y, W.z], color: 0x58d0ff, power: 0.42, soft: 0.25, size: 0.1, far: 2.8, free: 1, shine: 0 }];
    const { build, state, rule: was, gone: left } = D; D.build = async () => { const [m, b] = await Promise.all([build(), import('./ball.js')]); return { build: async (kit) => b.beside(kit, W, await m.build(kit)) }; };
    if (W === TOWER) { D.state = (l) => ({ ...state(l), fly: {} }); D.rule = (s, use, m, who, t) => (use === 'kugla' ? m && typeof m === 'object' && rule(s, m, who, t) : was(s, use, m, who, t)); D.gone = (s, id) => { if (s.fly) delete s.fly[id]; if (left) left(s, id); }; }
  }
  return rooms;
}
