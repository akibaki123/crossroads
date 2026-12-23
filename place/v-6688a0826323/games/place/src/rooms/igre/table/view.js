// THE THINGS ON THE TABLE as they are seen: every one is where the state says, or in somebody's fingers, or on its way; under each its shadow; for his own eyes alone the rings.
import * as THREE from 'three';
import { blobTex } from '../../../../../mau-mau/src/view/people.js';
import { TABLE, SEATS, spot as out } from './seats.js';
const PI = Math.PI, V = THREE.Vector3, Q = THREE.Quaternion, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const DIE = 0.026;   // its side
// how it lies with v up: 1 up in its own frame, 2 to +z, 3 to +x, 4 5 6 across from 3 2 1
const UPS = { 1: [0, 0, 0], 6: [PI, 0, 0], 2: [-PI / 2, 0, 0], 5: [PI / 2, 0, 0], 3: [0, 0, PI / 2], 4: [0, 0, -PI / 2] }, _e = new THREE.Euler(), _q = new Q(), _q2 = new Q(), _m = new THREE.Matrix4(), _p = new V(), _s = new V(), Y = new V(0, 1, 0);
export const faceUp = (v, yaw, o) => o.setFromEuler(_e.set(...(UPS[v] || UPS[1]))).premultiply(_q2.setFromAxisAngle(Y, yaw));
export function drawDie(p) { const h = DIE / 2, c = 0xf3ead2; p.box(DIE, DIE * 0.86, DIE * 0.86, { color: c, mat: 'lacquer', gloss: 0.5 }); p.box(DIE * 0.86, DIE, DIE * 0.86, { color: c, mat: 'lacquer', gloss: 0.5 }); p.box(DIE * 0.86, DIE * 0.86, DIE, { color: c, mat: 'lacquer', gloss: 0.5 });
  const D = DIE * 0.255, L = { 1: [[0, 0]], 2: [[-D, -D], [D, D]], 3: [[-D, -D], [0, 0], [D, D]], 4: [[-D, -D], [D, -D], [-D, D], [D, D]], 5: [[-D, -D], [D, -D], [0, 0], [-D, D], [D, D]], 6: [[-D, -D], [D, -D], [-D, 0], [D, 0], [-D, D], [D, D]] }, F = { 1: (a, b, q) => ({ x: a, y: q, z: b, rx: -PI / 2 }), 6: (a, b, q) => ({ x: a, y: -q, z: b, rx: PI / 2 }), 2: (a, b, q) => ({ x: a, y: b, z: q }), 5: (a, b, q) => ({ x: a, y: b, z: -q, ry: PI }), 3: (a, b, q) => ({ x: q, y: a, z: b, ry: PI / 2 }), 4: (a, b, q) => ({ x: -q, y: a, z: b, ry: -PI / 2 }) };
  for (const f in L) for (const [a, b] of L[f]) p.add(new THREE.CircleGeometry(DIE * (f === '1' ? 0.15 : 0.105), 9), { ...F[f](a, b, h + 0.0002), color: f === '1' ? 0xb8241c : 0x1a1412, mat: 'paint', gloss: 0 }); }

export class Things {
  // kit: the room's; G: the board; piece(pile, i): draws thing i standing on 0
  constructor(kit, G, piece, mid = [0, 0]) {
    this.kit = kit; this.G = G; this.r = kit.room; this.Y = this.r.y + TABLE.pit + TABLE.top; this.n = G.pawns + (G.die ? 1 : 0); const y = TABLE.pit + TABLE.top;
    this.P = Array.from({ length: this.n }, (_, i) => { const m = kit.mover(mid[0], y, mid[1], 0, (p) => (i === G.pawns ? drawDie(p) : piece(p, i)), { flat: true, up: 0.12 }); return { m, x: 0, y: 0, z: 0, yaw: 0, way: null, in: -1, spot: -9, v: 1 }; });
    this.sh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.75 }), this.n); this.sh.frustumCulled = false; this.sh.renderOrder = 1; kit.group.add(this.sh);
    this.rings = []; this.used = 0;
    // WHOSE TURN IT IS, for everybody and without a word: a strip of light let into the table's edge before him, and a big arrow of the same colour on the board, pointing at him (G.arrow: where it is free); it goes round the table with the turn
    this.on = -1; this.turnA = 0; this.turnT = 9; this.mark = Array.from({ length: G.seats }, (_, s) => { const m = kit.mover(mid[0], y, mid[1], 0, (p) => { const o = { color: G.colors[s], mat: 'glow', bright: 1.15 }; p.box(0.56, 0.004, 0.013, { y: 0.001, z: 0.379, ...o }); p.halo(0.66, 0.11, { y: 0.003, z: 0.379, rx: -PI / 2, color: G.colors[s], bright: 0.4 }); const a = G.arrow, f = new THREE.Shape(); if (!a) return; f.moveTo(-a.half, -a.from); f.lineTo(0, -a.tip); f.lineTo(a.half, -a.from); f.closePath(); for (const [z, r] of a.holes) { const h = new THREE.Path(); h.absarc(0, -z, r, 0, PI * 2, true); f.holes.push(h); } p.add(new THREE.ShapeGeometry(f, 10), { y: 0.0014, rx: -PI / 2, ...o, bright: 0.85 }); }); m.visible = false; return m; });
  }
  show(on) { this.vis = on; for (const q of this.P) q.m.visible = on; this.sh.visible = on; if (!on) for (const q of this.rings) q.visible = false; }
  W(x, y, z, o = _p) { const p = out(this.r, x, z); return o.set(p[0], this.Y + y, p[1]); }
  turnOf(s, dt) { if (s !== this.on) { if (this.on < 0 || s < 0) this.turnA = s < 0 ? 0 : SEATS[s].a; this.on = s; this.turnT = 0; this.turnF = this.turnA; } this.turnT += dt; const M = this.mark; for (let i = 0; i < M.length; i++) M[i].visible = this.vis !== false && i === s; if (s < 0) return; const k = ease(clamp(this.turnT / 0.4, 0, 1)), d = SEATS[s].a - this.turnF; this.turnA = this.turnF + Math.atan2(Math.sin(d), Math.cos(d)) * k; M[s].rotation.set(0, this.r.yaw + this.turnA, 0); this.W(0, 0, 0, M[s].position); M[s].position.y = this.Y; }
  // a palm came down at x z: everything that stands jumps, the nearer the higher
  jump(x, z) { for (const q of this.P) if (q.in < 0) { const d = Math.hypot(q.x - x, q.z - z); q.hopH = 0.004 + 0.026 * Math.exp(-d / 0.13); q.hopT = 0; q.hopA = Math.atan2(q.x - x, q.z - z); } }
  // on their way: from where it is now to x z, over dur, so high in between
  send(q, x, z, dur, arc, o = {}) { q.way = { x0: q.x, y0: q.y, z0: q.z, x, z, t: 0, dur, arc, ...o }; }
  // a frame. S: the state; hand(s): { x, z, foot (how high the foot of what he holds is), sh (shaking), yaw, face } of seat s; ghost: Map thing -> [x, z] he has just let go here and the others don't know yet
  frame(dt, T, S, hand, ghost) {
    const G = this.G; this.wait = Math.max(0, (this.wait || 0) - dt);   // (wait: a palm is on its way down; what it sends home goes when it lands)
    for (let i = 0; i < this.n; i++) {
      const q = this.P[i], die = i === G.pawns, s = hand.holder(i), H = s >= 0 ? hand(s) : null, gh = ghost && ghost.get(i), spot = die ? [S.die.x, S.die.z] : G.spots[S.at[i]];
      if (H) { q.in = s; q.way = null; const k = 1 - Math.exp(-dt * 40); q.x += (H.x - q.x) * k; q.z += (H.z - q.z) * k; if (Math.hypot(H.x - q.x, H.z - q.z) < 0.02) { q.x = H.x; q.z = H.z; } q.y += (H.foot - q.y) * k; if (die) { q.v = H.face || S.die.v; if (H.sh > 0.12) { q.m.quaternion.copy(_q.setFromEuler(_e.set(T * 31, T * 23, T * 17))); q.wild = 1; } else { q.yaw = H.yaw; faceUp(q.v, q.yaw, _q); if (q.wild > 0) { q.wild -= dt * 6; q.m.quaternion.slerp(_q, 0.4); } else q.m.quaternion.slerp(_q, 1 - Math.exp(-dt * 26)); } } }
      else {
        const to = gh || spot, was = q.in; q.in = -1; const w = q.way, tx = w ? w.x : q.x, tz = w ? w.z : q.z; if (this.wait > 0 && !w && was < 0 && q.spot !== -9) { /* not yet */ } else if (Math.hypot(tx - to[0], tz - to[1]) > 1e-4) { const d = Math.hypot(q.x - to[0], q.z - to[1]); if (q.spot === -9) { q.x = to[0]; q.z = to[1]; q.y = 0; } else if (!(die && w && w.roll)) this.send(q, to[0], to[1], was >= 0 && d < 0.09 ? 0.11 : 0.28 + d * 0.6, was >= 0 && d < 0.09 ? 0 : 0.05 + d * 0.14); else { w.x = to[0]; w.z = to[1]; } } else if (!w && q.y > 0.0005) this.send(q, to[0], to[1], 0.09, 0);
        q.spot = 0; if (q.way) { const w2 = q.way; w2.t += dt; const u = clamp(w2.t / w2.dur, 0, 1);
          if (w2.roll) { // the die: thrown, it hops twice and rolls out
            const e = 1 - (1 - u) ** 2; q.x = w2.x0 + (w2.x - w2.x0) * e; q.z = w2.z0 + (w2.z - w2.z0) * e; const b = u < 0.38 ? 1 - (u / 0.38) ** 2 : u < 0.68 ? 0.55 * (1 - ((u - 0.53) / 0.15) ** 2) : u < 0.86 ? 0.2 * (1 - ((u - 0.77) / 0.09) ** 2) : 0; q.y = (u < 0.38 ? w2.y0 : 0.035) * Math.max(0, b) + 0.004 * Math.abs(Math.sin(u * 20)) * (1 - u); faceUp(S.die.v, w2.yaw, _q); _e.set((1 - e) * 13, 0, (1 - e) * 9); q.m.quaternion.setFromEuler(_e).multiply(_q); if (u >= 1) { q.yaw = w2.yaw; q.v = S.die.v; } for (const [a, n] of [[0.38, 0], [0.68, 1], [0.86, 2]]) if (u >= a && w2.hop === n) { w2.hop++; this.kit.sound0 && this.kit.sound0('tock', q.x, q.z, 1 - n * 0.3); }
          } else { const e = w2.arc ? ease(u) : u; q.x = w2.x0 + (w2.x - w2.x0) * e; q.z = w2.z0 + (w2.z - w2.z0) * e; q.y = w2.y0 * (1 - e) + Math.sin(PI * e) * w2.arc; if (die) { faceUp(S.die.v, q.yaw, _q); q.m.quaternion.slerp(_q, u); } }
          if (u >= 1) { if (!w2.roll && this.kit.sound0) this.kit.sound0(die ? 'tock' : 'put', q.x, q.z, 0.6); q.way = null; q.y = 0; } }
        else if (die) { q.v = S.die.v; faceUp(q.v, q.yaw, q.m.quaternion); }
      }
      let up = 0; if (q.hopT != null) { q.hopT += dt; const D1 = 2 * Math.sqrt(2 * q.hopH / 9.8) * 1.3, u = q.hopT / D1, w = 0.32 * Math.min(1, q.hopH / 0.02) * Math.exp(-q.hopT * 7) * Math.sin(q.hopT * 34); up = u < 1 ? 4 * q.hopH * u * (1 - u) : u < 1.5 ? q.hopH * 0.7 * (u - 1) * (1.5 - u) * 4 : 0; if (!die) q.m.rotation.set(w * Math.cos(q.hopA), 0, -w * Math.sin(q.hopA)); if (q.hopT > 0.7 || q.in >= 0) { q.hopT = null; up = 0; if (!die) q.m.rotation.set(0, 0, 0); } }
      this.W(q.x, q.y + up + (die ? DIE / 2 : 0), q.z, q.m.position);
      const h = clamp(q.y, 0, 0.2), k = (die ? 0.044 : 0.054) * (1 + h * 5); _m.compose(this.W(q.x, 0.0012 + i * 2e-5, q.z), _q.identity(), _s.set(k, 1, k)); if (h > 0.12) _m.scale(_s.set(0.6, 1, 0.6)); this.sh.setMatrixAt(i, _m);
    } this.sh.instanceMatrix.needsUpdate = true; for (let i = this.used; i < this.rings.length; i++) this.rings[i].visible = false; this.used = 0;
  }
  roll(i, x, z, yaw) { const q = this.P[i]; q.way = null; this.send(q, x, z, 0.8, 0, { roll: true, yaw, hop: 0 }); }
  // a ring only he sees
  ring(x, z, r, color, op) { let m = this.rings[this.used++]; if (!m) { m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 28).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); m.renderOrder = 2; m.frustumCulled = false; this.kit.group.add(m); this.rings.push(m); } m.visible = true; m.material.color.set(color); m.material.opacity = op; m.scale.set(r, 1, r); this.W(x, 0.0022 + this.used * 1e-4, z, m.position); }
}
