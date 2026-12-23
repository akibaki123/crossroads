// THE ROOM'S GROUND AND ITS LIFE (the looks round, 22 Dec). Two halves, both the foundation's (place-soba.js makes them once and calls them):
//   grounds(room)   the soft dark every piece leaves under it and on the wall behind it, and the light that spills from the lamps, the stove, the tree and
//                   the window: two merged sheets (one dark, one of light), measured from whatever stands in the room, so the lab's other versions get theirs too
//   life(room)      what answers the table: a fist on it (hit) sets the ceiling lamp swinging, startles the cat, the dog, the fish and the good glasses; a
//                   huge laugh (laugh) knocks a picture crooked until a click or the next fist puts it right; a won round brings out the cuckoo
// Nothing here is a rule of the game or goes over the wire: every screen's room answers what that screen saw.
import * as THREE from 'three';
import { canvasTex } from '../gfx.js';
import { ROOM } from './slots.js';

const PI = Math.PI, W2 = ROOM.w / 2, D2 = ROOM.d / 2;

class Sheet {
  constructor() { this.pos = []; this.uv = []; this.col = []; this.idx = []; this.tags = []; }
  // a quad with its middle at c, half sides a and b (vectors)
  quad(c, a, b, col, al = 1, tag = null) { const s = this.pos.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.pos.push(c[0] + a[0] * x + b[0] * y, c[1] + a[1] * x + b[1] * y, c[2] + a[2] * x + b[2] * y); this.uv.push((x + 1) / 2, (y + 1) / 2); this.col.push(col[0], col[1], col[2], al); } this.idx.push(s, s + 1, s + 2, s, s + 2, s + 3); if (tag) this.tags.push([s, tag, al]); }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 4)); g.setIndex(this.idx); return g; }
}
const soft = () => canvasTex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.filter = 'blur(11px)'; x.fillStyle = '#fff'; x.fillRect(28, 28, 72, 72); x.filter = 'none'; });
const round = () => canvasTex(128, 128, (x, w, h) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.5)'); g.addColorStop(0.7, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });

export function grounds(S) {
  const G = { dark: null, light: null }, tDark = soft(), tLight = round(), opt = { transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 };
  const mDark = new THREE.MeshBasicMaterial({ map: tDark, ...opt }), mLight = new THREE.MeshBasicMaterial({ map: tLight, ...opt, blending: THREE.AdditiveBlending, fog: false }), _b = new THREE.Box3();
  const FLOOR = new Set(['wallunit', 'sofa', 'pc', 'stove', 'phone', 'slippers', 'door']), HUNG = { frame: 0.42, clock: 0.45, plates: 0.4, antlers: 0.4, calendar: 0.3, scarves: 0.28 }, BLK = [0.045, 0.014, 0.004];
  G.build = () => {
    for (const k of ['dark', 'light']) if (G[k]) { S.root.remove(G[k]); G[k].geometry.dispose(); G[k] = null; }
    const d = new Sheet(), l = new Sheet(), box = (o) => (o ? S.roomBox(o, _b) : _b.makeEmpty());
    // under a thing and behind it, on whichever walls it stands against
    const floor = (b, al = 0.62) => { const w = b.max.x - b.min.x, z = b.max.z - b.min.z; d.quad([(b.min.x + b.max.x) / 2, 0.0025, (b.min.z + b.max.z) / 2], [w * 0.76 + 0.2, 0, 0], [0, 0, z * 0.76 + 0.2], BLK, al); };
    const wall = (b, al, drop, off) => { const cy = (b.min.y + b.max.y) / 2 - drop, hy = (b.max.y - b.min.y) * 0.64 + 0.07, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, hx = (b.max.x - b.min.x) * 0.64 + 0.07, hz = (b.max.z - b.min.z) * 0.64 + 0.07;
      if (b.max.z > D2 - 0.12) d.quad([cx, cy, D2 - off], [hx, 0, 0], [0, hy, 0], BLK, al); if (b.min.z < -D2 + 0.12) d.quad([cx, cy, -D2 + off], [hx, 0, 0], [0, hy, 0], BLK, al);
      if (b.max.x > W2 - 0.12) d.quad([W2 - off, cy, cz], [0, 0, hz], [0, hy, 0], BLK, al); if (b.min.x < -W2 + 0.12) d.quad([-W2 + off, cy, cz], [0, 0, hz], [0, hy, 0], BLK, al); };
    for (const [k, c] of Object.entries(S.cur)) { if (!c || !c.holder) continue; if (FLOOR.has(k)) { const b = box(c.holder); if (b.isEmpty()) continue; floor(b, k === 'slippers' ? 0.4 : 0.62); if (k !== 'slippers') { if (k === 'stove') b.max.y = 0.9; wall(b, 0.5, 0, 0.0165); } } else if (HUNG[k]) { const b = box(c.holder); if (!b.isEmpty()) wall(b, HUNG[k], 0.045, 0.0045); } }
    if (S.frame2Holder) wall(box(S.frame2Holder), 0.42, 0.045, 0.0045);
    for (const f of Object.values(S.free)) if (f.holder && f.on && f.spot) { const b = box(f.holder); if (b.isEmpty()) continue; if (b.min.y < 0.05) { floor(b, 0.55); if (b.max.y < 1.6) wall(b, 0.42, 0, 0.0165); } else wall(b, 0.4, 0.04, 0.0045); }
    { const L = S.cur.lamps && S.cur.lamps.fl; if (L) { const b = box(L); d.quad([(b.min.x + b.max.x) / 2, 0.0025, (b.min.z + b.max.z) / 2], [0.3, 0, 0], [0, 0, 0.3], BLK, 0.6); l.quad([(b.min.x + b.max.x) / 2 - 0.1, 0.004, (b.min.z + b.max.z) / 2 - 0.1], [1.0, 0, 0], [0, 0, 1.0], [1, 0.62, 0.28], 0.30, 'lamp'); l.quad([W2 - 0.017, 1.62, (b.min.z + b.max.z) / 2], [0, 0, 0.85], [0, 0.95, 0], [1, 0.66, 0.32], 0.26, 'lamp'); l.quad([(b.min.x + b.max.x) / 2, 1.62, D2 - 0.017], [0.85, 0, 0], [0, 0.95, 0], [1, 0.66, 0.32], 0.26, 'lamp'); l.quad([(b.min.x + b.max.x) / 2 - 0.1, ROOM.h - 0.004, (b.min.z + b.max.z) / 2 - 0.1], [0.75, 0, 0], [0, 0, 0.75], [1, 0.7, 0.36], 0.42, 'lamp'); } }
    if (S.cur.stove && S.cur.stove.holder) { const b = box(S.cur.stove.holder), z = (b.min.z + b.max.z) / 2, x = b.min.x + (b.max.x - b.min.x) * 0.95; l.quad([x + 0.28, 0.0042, z], [0.62, 0, 0], [0, 0, 0.52], [1, 0.36, 0.08], 0.55, 'fire'); l.quad([(b.min.x + b.max.x) / 2, 0.55, D2 - 0.05], [0.75, 0, 0], [0, 0.6, 0], [1, 0.34, 0.08], 0.12, 'fire'); }
    if (S.cur.shell) { l.quad([W2 - 0.75, 0.0044, 0], [0.8, 0, 0], [0, 0, 0.85], [0.36, 0.42, 1], 0.20); }                                                       // the evening through the lace
    if (S.cur.door && S.cur.door.holder) { const b = box(S.cur.door.holder); l.quad([(b.min.x + b.max.x) / 2, 0.0044, b.max.z + 0.35], [0.55, 0, 0], [0, 0, 0.6], [1, 0.78, 0.42], 0.22); }   // the hall's lamp through the glass
    { const t = S.free['free:b1']; if (t && t.on && t.holder && t.spot) { const b = box(t.holder), cx = (b.min.x + b.max.x) / 2; for (const [dx, y, c, ph] of [[-0.3, 0.75, [1, 0.25, 0.2], 'tree0'], [0.3, 1.0, [0.3, 0.75, 1], 'tree1'], [-0.16, 1.35, [1, 0.8, 0.25], 'tree2'], [0.12, 0.5, [0.35, 1, 0.45], 'tree3']]) l.quad([cx + dx, y, -D2 + 0.0175], [0.55, 0, 0], [0, 0.55, 0], c, 0.24, ph); } }
    { const t = S.free['free:c1']; if (t && t.on && t.holder && t.spot) { const b = box(t.holder), cx = (b.min.x + b.max.x) / 2; l.quad([cx, 1.45, -D2 + 0.0165], [0.75, 0, 0], [0, 0.5, 0], [0.25, 0.8, 1], 0.24, 'water'); } }
    G.dark = new THREE.Mesh(d.build(), mDark); G.dark.name = 'grounds'; G.dark.renderOrder = 1; G.light = new THREE.Mesh(l.build(), mLight); G.light.name = 'spill'; G.light.renderOrder = 2; G.tags = l.tags; S.root.add(G.dark, G.light);
  };
  let t = 0; G.party = 0;
  G.update = (dt) => { t += dt; if (!G.light) return; const c = G.light.geometry.attributes.color; for (const [s, tag, al] of G.tags) { let k = 1; if (tag === 'fire') k = 0.72 + 0.16 * Math.sin(t * 11.3) * Math.sin(t * 3.1) + 0.14 * Math.sin(t * 6.7 + 1) + 0.1 * Math.sin(t * 23); else if (tag === 'water') k = 0.85 + 0.15 * Math.sin(t * 1.7) * Math.sin(t * 2.9); else if (tag === 'lamp') k = 1; else { const i = +tag.slice(4); k = 0.25 + 0.9 * Math.max(0, Math.sin(t * (G.party > 0 ? 9 : 1.6) - i * PI / 2)); } for (let i = 0; i < 4; i++) c.setW(s + i, al * k); } c.needsUpdate = true; if (G.party > 0) G.party -= dt; };
  G.dispose = () => { for (const k of ['dark', 'light']) if (G[k]) { S.root.remove(G[k]); G[k].geometry.dispose(); } mDark.dispose(); mLight.dispose(); tDark.dispose(); tLight.dispose(); };
  return G;
}

export function life(S, { setCat, grounds: G }) {
  const L = { swing: { x: 0, z: 0, vx: 0, vz: 0 }, tilt: { S: { a: 0, v: 0, to: 0, base: null }, N: { a: 0, v: 0, to: 0, base: null } }, seen: new WeakSet(), T: 0, scared: -99 }, _p = new THREE.Vector3();
  const each = (fn) => { for (const c of Object.values(S.cur)) if (c && c.obj && c.obj.userData) fn(c.obj); for (const f of Object.values(S.free)) if (f.obj && f.on) fn(f.obj); };
  const tell = (what, k) => each((o) => { if (o.userData.react) { try { o.userData.react(what, k); } catch (e) { console.warn('[room] ' + (o.name || 'a piece') + ' does not take ' + what + ':', e); } } });
  const frameOf = (w) => (w === 'S' ? S.cur.frame && S.cur.frame.obj : S.frame2);
  // a fist or a flat hand on the table (k 0..1, from the side `side`): felt in the whole flat
  L.hit = (k = 0.7, side = 0) => {
    const w = L.swing, cap = (v) => Math.max(-0.34, Math.min(0.34, v)); w.vx = cap(w.vx + (side || (Math.random() - 0.5)) * 0.3 * k); w.vz = cap(w.vz + (0.15 + 0.15 * Math.random()) * k * (Math.random() < 0.5 ? -1 : 1)); tell('hit', k);
    if (k > 0.45) { if (L.T - L.scared > 14) { L.scared = L.T; setCat('startle', 2.2); } else setCat('eye', 2); }   // (a table that pounds all evening: it stops being news)
    if (k < 0.3) return;
    for (const w of ['S', 'N']) { const q = L.tilt[w]; if (q.to) { q.to = 0; q.v += (q.a > 0 ? -1 : 1) * 0.6; } else q.v += (Math.random() - 0.5) * 0.28 * k; }
  };
  L.laugh = (size = 3) => { const free = ['S', 'N'].filter((w) => !L.tilt[w].to && frameOf(w)); if (!free.length) return; const w = free[(Math.random() * free.length) | 0], q = L.tilt[w]; q.to = (Math.random() < 0.5 ? -1 : 1) * (size >= 4 ? 0.17 : 0.11); tell('laugh', size); };
  L.straighten = (w) => { const q = L.tilt[w]; if (q && q.to) { q.to = 0; q.v += (q.a > 0 ? -1 : 1) * 0.5; return true; } return false; };
  L.tell = tell;
  L.update = (dt, view) => {
    dt = Math.min(dt, 0.05); L.T += dt;
    // a huge laugh on somebody's face (the acts of those watching one eat: acts.js Watch, size 3 and up)
    if (view && view.actors) for (const a of view.actors) { const c = a && a.act; if (c && c.size >= 3 && c.t > 0.5 && c.constructor.name === 'Watch' && !L.seen.has(c)) { L.seen.add(c); L.laugh(c.size); } }
    // the ceiling lamp on its cord (and its light with it: the marker the pool of light follows hangs in the lamp)
    const c = S.cur.lamps && S.cur.lamps.ceil, w = L.swing;
    if (c) { if (!c.userData.hang) { const top = ROOM.h; S.root.updateMatrixWorld(true); c.userData.hang = { top: top - c.position.y, base: c.position.clone() }; } const H = c.userData.hang; w.vx += (-14 * w.x - 0.55 * w.vx) * dt; w.vz += (-14 * w.z - 0.55 * w.vz) * dt; w.x += w.vx * dt; w.z += w.vz * dt; const rx = w.z, rz = -w.x; c.rotation.set(rx, 0, rz); _p.set(0, H.top, 0).applyEuler(c.rotation); c.position.set(H.base.x - _p.x, H.base.y + H.top - _p.y, H.base.z - _p.z); }
    // the pictures on their nails
    for (const k of ['S', 'N']) { const g = frameOf(k), q = L.tilt[k]; if (!g) continue; if (q.of !== g) { q.of = g; q.base = g.position.clone(); q.a = q.v = 0; } if (!q.to && Math.abs(q.a) < 0.0004 && Math.abs(q.v) < 0.002) { if (g.rotation.z) { g.rotation.z = 0; g.position.copy(q.base); } continue; } q.v += (90 * (q.to - q.a) - 7 * q.v) * dt; q.a += q.v * dt; g.rotation.z = q.a; const h = 0.27; g.position.set(q.base.x + Math.sin(q.a) * h, q.base.y + h - Math.cos(q.a) * h, q.base.z); }
  };
  void G; return L;
}
