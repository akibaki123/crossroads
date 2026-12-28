// A plain stand-in for place/ (the same seam, CONTRACT.md): flat ground, a hall without walls round the giant slot, tables, a strip of sea, an island and a cannon each way. bay.html?flat, or when place/ isn't there.
import * as THREE from 'three';
const box = (at, yaw, size, stand, view, o = {}) => ({ at, yaw, size, stand, view, ...o });
const ring = (x, z, r, n, from = 0) => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * Math.PI * 2; return [x + Math.sin(a) * r, z + Math.cos(a) * r]; });
export const SPOTS = {
  giant: box([0, 0, -12.6], 0, [5.2, 6.2, 1.6], [[0, -9.6]], { at: [0, 2.05, -6.4], look: [0, 2.75, -12.6] }),
  roulette: box([0, 0, 0], 0, [6, 1, 2.2], [...[-2.4, -1.2, 0, 1.2, 2.4].flatMap((x) => [[x, 1.75], [x, -1.75]])], { at: [0, 2.2, 3], look: [0, 0.9, 0] }),
  blackjack1: box([9, 0, -5], 0, [2.6, 1, 1.5], ring(9, -5.2, 1.6, 9).slice(0, 2).concat(ring(9, -5.2, 1.6, 9).slice(7)).concat([[10.7, -5]]), { at: [9, 1.9, -2.6], look: [9, 0.9, -5] }),
  blackjack2: box([9, 0, 2], 0, [2.6, 1, 1.5], [[7.6, 3.2], [8.6, 3.5], [9.6, 3.5], [10.5, 3.2]], { at: [9, 1.9, 4.4], look: [9, 0.9, 2] }),
  poker: box([-9, 0, -4], 0, [3, 1, 1.9], ring(-9, -4, 1.9, 7), { at: [-9, 1.9, -1.4], look: [-9, 0.9, -4] }),
  reddoor: box([20, 0, 6], 0, [3.9, 1.17, 1.76], [[19.54, 7.36], [20.28, 7.36], [21.02, 7.36], [21.76, 7.36], [22.5, 6.42], [22.5, 5.6]], { at: [20.6, 2.4, 7.1], look: [20.6, 0.94, 5.98] }),
  bar: box([-10, 0, 4], 0, [2, 1.1, 2], ring(-10, 4, 1.65, 8), { at: [-10, 1.9, 7], look: [-10, 0.9, 4] }),
};
const SEA = 20, ISLAND = [0, 44, 9], WATER = -0.5;
export async function buildPlace({ scene }) {
  const solids = [], M = {}, mat = (c) => M[c] || (M[c] = new THREE.MeshLambertMaterial({ color: c })), add = (g, c, x, y, z, ry = 0) => { const m = new THREE.Mesh(g, typeof c === 'number' ? mat(c) : c); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  const block = (c, x0, z0, x1, z1, h, y = 0) => { solids.push([x0, z0, x1, z1, y + h]); return add(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), c, (x0 + x1) / 2, y + h / 2, (z0 + z1) / 2); };
  scene.background = new THREE.Color(0xe8a878); scene.fog = new THREE.Fog(0xe8a878, 60, 160);
  scene.add(new THREE.HemisphereLight(0xffe2c8, 0x5a4a52, 2.1)); const sun = new THREE.DirectionalLight(0xffc890, 2.4); sun.position.set(-30, 40, 30); scene.add(sun);
  add(new THREE.BoxGeometry(80, 1, SEA + 24), 0x9a7a62, 0, -0.5, (SEA - 24) / 2); const carpet = add(new THREE.BoxGeometry(30, 0.02, 24), 0x6e2430, 0, 0.01, -2); void carpet;
  const water = add(new THREE.PlaneGeometry(200, 120).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2f7f96, transparent: true, opacity: 0.82 }), 0, WATER, SEA + 60); add(new THREE.PlaneGeometry(200, 120).rotateX(-Math.PI / 2), 0x1d4a58, 0, -3, SEA + 60);
  add(new THREE.CylinderGeometry(ISLAND[2], ISLAND[2] + 3, 3.1, 40), 0xe2c48c, ISLAND[0], -1.45, ISLAND[1]);
  block(0x3c2a30, -15, -15, 15, -13.6, 7); for (const x of [-15, 15]) for (const z of [-13, -2, 9]) block(0xc9a25a, x - 0.35, z - 0.35, x + 0.35, z + 0.35, 5);
  const table = (s, c = 0x1f6b48) => { const [x, , z] = SPOTS[s].at, [w, h, d] = SPOTS[s].size; solids.push([x - w / 2 + 0.25, z - d / 2 + 0.2, x + w / 2 - 0.25, z + d / 2 - 0.2, h]); add(new THREE.BoxGeometry(w - 0.5, 0.12, d - 0.4), c, x, h - 0.06, z); add(new THREE.BoxGeometry(w - 1, h - 0.12, d - 0.9), 0x5a3420, x, (h - 0.12) / 2, z); };
  for (const s of ['roulette', 'blackjack1', 'blackjack2', 'poker']) table(s); table('bar', 0x7a4a2a);
  { const [x, , z] = SPOTS.giant.at, [w, h, d] = SPOTS.giant.size; solids.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, h]); }
  const stool = new THREE.CylinderGeometry(0.2, 0.24, 0.52, 12), perches = [];
  for (const s of ['roulette', 'blackjack1', 'blackjack2', 'poker', 'bar']) SPOTS[s].stand.forEach(([x, z], i) => { const c = SPOTS[s].at, yaw = Math.atan2(c[0] - x, c[2] - z); add(stool, 0x7a2430, x, 0.26, z); perches.push({ at: [x, 0, z], yaw, do: 'sit', h: 0.52, spot: s, seat: i }); });
  for (const [s, x, z] of [['roulette', 3.4, 0], ['blackjack1', 9, -6.1], ['blackjack2', 9, 0.9], ['poker', -7.1, -4.2], ['bar', -8.6, 4]]) perches.push({ at: [x, 0, z], yaw: Math.atan2(SPOTS[s].at[0] - x, SPOTS[s].at[2] - z), do: 'work', spot: s });
  perches.push({ at: [0, 0, -9.6], yaw: Math.PI, do: 'play', spot: 'giant', off: [1.2, -9.1], via: [0, 0, -5.6] });
  for (let i = 0; i < 14; i++) { const a = -1.1 + i * 0.17; perches.push({ at: [Math.sin(a) * (4.6 + (i % 3) * 0.7), 0, -12.6 + Math.cos(a) * (4.9 + (i % 3) * 0.7)], yaw: a + Math.PI, do: 'watch', spot: 'giant' }); }
  for (let i = 0; i < 10; i++) { const x = -12 + i * 2.7; perches.push({ at: [x, 0, SEA - 1.2 - (i % 2) * 0.6], yaw: (i % 3) * 0.3 - 0.3, do: 'watch' }); }
  // the walks: a street by the sea, two aisles, three crossings, the outer ways
  const walks = [
    { id: 'quay', points: [[-34, 0, 16], [-22, 0, 16], [-11, 0, 15.6], [0, 0, 15.4], [11, 0, 15.6], [22, 0, 16], [34, 0, 16]], links: ['w', 'm', 'e', 'fw', 'fe'] }, { id: 'front', points: [[-12.5, 0, 8.2], [-5.2, 0, 7.4], [0, 0, 7], [5, 0, 7.2], [12.6, 0, 8]], links: ['w', 'm', 'e', 'a', 'b'] },
    { id: 'back', points: [[-12, 0, -9.4], [-5, 0, -8], [0, 0, -5.6], [5, 0, -8], [12.6, 0, -9.2]], links: ['a', 'b', 'w', 'e'] }, { id: 'a', points: [[-5.2, 0, 7.4], [-5.4, 0, 2], [-5.4, 0, -3], [-5, 0, -8]], links: [] }, { id: 'b', points: [[5, 0, 7.2], [5.4, 0, 2], [5.4, 0, -3], [5, 0, -8]], links: [] },
    { id: 'w', points: [[-11, 0, 15.6], [-13.2, 0, 8.2], [-13.4, 0, 0], [-12, 0, -9.4]], links: [] }, { id: 'e', points: [[11, 0, 15.6], [13.2, 0, 8], [13.2, 0, 0], [12.6, 0, -9.2]], links: [] }, { id: 'm', points: [[0, 0, 15.4], [0, 0, 7]], links: [] },
    { id: 'fw', points: [[-22, 0, 16], [-24, 0, 4], [-28, 0, -10], [-34, 0, -18]], links: [] }, { id: 'fe', points: [[22, 0, 16], [24, 0, 4], [28, 0, -10], [34, 0, -18]], links: [] },
  ];
  const cannon = (x, z, yaw) => { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 2.2, 18, 1, true), mat(0x2c2c32)); g.material.side = THREE.DoubleSide; g.rotation.set(0.9, yaw, 0, 'YXZ'); g.position.set(x, 1.1, z); scene.add(g); solids.push([x - 0.5, z - 0.5, x + 0.5, z + 0.5, 1.6]); };
  cannon(6, 18.2, 0); cannon(5, 38.2, Math.PI);
  const uses = [{ id: 'cannon_out', at: [6, 1.1, 18.2], r: 2.1, word: 'bay_fly', path: { points: [[6, 1.6, 18.2], [1, 0.1, 44]], secs: 3, arc: 11 }, cheer: 0.45 }, { id: 'cannon_back', at: [5, 1.1, 38.2], r: 2.1, word: 'bay_fly', path: { points: [[5, 1.6, 38.2], [-6, 0, 12]], secs: 3, arc: 11 }, cheer: 0.45 }];
  const sockets = {}; for (const s in SPOTS) { const g = new THREE.Group(); g.position.set(...SPOTS[s].at); g.rotation.y = SPOTS[s].yaw; scene.add(g); sockets[s] = g; }
  const stand = {}; stand.giant = add(new THREE.BoxGeometry(...SPOTS.giant.size), 0x8a6a30, SPOTS.giant.at[0], SPOTS.giant.size[1] / 2, SPOTS.giant.at[2]);
  return {
    floorAt(x, z, y0) { const y = y0 + (y0 < WATER + 0.2 ? 0.8 : 0.42); if (Math.abs(x) > 60 || z < -24 || z > 90) return null; let top = Math.hypot(x - ISLAND[0], z - ISLAND[1]) < ISLAND[2] ? 0.1 : z < SEA && Math.abs(x) <= 40 ? 0 : -9; for (const s of solids) if (x > s[0] && x < s[2] && z > s[1] && z < s[3] && s[4] <= y && s[4] > top) top = s[4]; return top > -9 && top >= -0.6 ? { y: top, kind: 'ground' } : { y: WATER, kind: 'water' }; },
    blocked(x, z, y, r) { for (const s of solids) if (s[4] > y + 0.05 && x > s[0] - r && x < s[2] + r && z > s[1] - r && z < s[3] + r) return true; if (y < -0.7) return (z < SEA + r && Math.abs(x) <= 40) || Math.hypot(x - ISLAND[0], z - ISLAND[1]) < ISLAND[2] + r; return false; },
    walks, sockets, spots: SPOTS, perches, uses, start: { at: [0, 0, 11.5], yaw: Math.PI },
    frame(dt, t) { water.position.y = WATER + Math.sin(t * 0.7) * 0.03; }, drop(k) { water.position.y = WATER + k * 3.2; }, hide(id, on) { if (stand[id]) stand[id].visible = !on; },
  };
}
