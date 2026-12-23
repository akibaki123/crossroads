// The picture of Top Shelf (rules in shelf.js): bottles standing on each player's end wall, one
// knocked off flying across the table to the shelf of whoever shot it, or going to pieces on the
// floor. Reads G.shelf and the game's 'bottle' events; four draw calls, whatever happens.

import * as THREE from 'three';
import { Mesher, canvasTex } from './gfx.js';
import { SLOTS, FLY, slotSpot } from './shelf.js';

const MAX = 4 * SLOTS + 12, SHARDS = 90, H0 = 0.045 /* the rail's top */, OUT = 0.034 /* on the rail, just outside the edge */, BIG = 1.45 /* drawn bigger than life: they are what you aim at from across the table */;
const KINDS = ['#35c25a', '#ff9d2e', '#39b4e6', '#f2d13c']; // green, orange, blue, yellow glass

const WHITE = new THREE.Color('#ffffff');

export function createBottles(parent, G) {
  // the bottle: a turned shape whose own colours are the light in it (dark drink to the shoulder, clear glass above, a bright edge); the paper label and the crown cap are one more mesh
  const prof = [[0, 0.004], [0.018, 0.002], [0.0255, 0.0], [0.028, 0.004], [0.0285, 0.012], [0.0285, 0.058], [0.0275, 0.066], [0.0275, 0.0665], [0.0235, 0.076], [0.0165, 0.085], [0.0118, 0.092], [0.0102, 0.1], [0.0098, 0.112], [0.0118, 0.1135], [0.0118, 0.1165], [0.0098, 0.118], [0, 0.118]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.LatheGeometry(prof, 18), bp = body.attributes.position, bc = new Float32Array(bp.count * 3);
  for (let i = 0; i < bp.count; i++) { const y = bp.getY(i), a = Math.atan2(bp.getX(i), bp.getZ(i)), glint = Math.pow(Math.max(0, Math.cos(a - 0.7)), 10) + 0.6 * Math.pow(Math.max(0, Math.cos(a + 2.2)), 14), k = (y < 0.0664 ? 0.5 + 0.2 * y / 0.066 : 1.15) + 0.75 * glint; bc[i * 3] = bc[i * 3 + 1] = bc[i * 3 + 2] = k; }
  body.setAttribute('color', new THREE.BufferAttribute(bc, 3));
  const glass = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.0, emissive: 0x16140f }), MAX);
  const paper = new THREE.CylinderGeometry(0.0291, 0.0291, 0.036, 18, 1, true).translate(0, 0.035, 0), cap = new THREE.CylinderGeometry(0.0118, 0.0142, 0.009, 14).translate(0, 0.1215, 0), pu = paper.attributes.uv, cu = cap.attributes.uv;
  for (let i = 0; i < pu.count; i++) pu.setXY(i, (pu.getX(i) * 2) % 1.0001, 0.25 + pu.getY(i) * 0.75); for (let i = 0; i < cu.count; i++) cu.setXY(i, (cu.getX(i) * 8) % 1, 0.1);
  const lm = new Mesher(); lm.add(paper, { grad: 0 }); lm.add(cap, { grad: 0.3 });
  const label = new THREE.InstancedMesh(lm.build(), new THREE.MeshStandardMaterial({ roughness: 0.75, vertexColors: true, map: canvasTex(128, 128, (x) => { // a label with a puck on it, twice round; the strip at the foot is the cap's gold
    x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 96); x.fillStyle = '#7a1f1f'; x.fillRect(0, 5, 128, 5); x.fillRect(0, 86, 128, 5); x.fillStyle = '#20232c'; x.beginPath(); x.ellipse(64, 46, 25, 25, 0, 0, 6.3); x.fill(); x.strokeStyle = '#f0c94a'; x.lineWidth = 6; x.beginPath(); x.arc(64, 46, 15, 0, 6.3); x.stroke(); x.fillStyle = '#7a1f1f'; for (const a of [12, 116]) { x.beginPath(); x.arc(a, 46, 5, 0, 6.3); x.fill(); } x.fillRect(42, 77, 44, 4);
    x.fillStyle = '#e2b53c'; x.fillRect(0, 96, 128, 32); x.fillStyle = '#a87a1c'; x.fillRect(0, 96, 40, 32); }) }), MAX);
  const shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.011), new THREE.MeshStandardMaterial({ roughness: 0.25 }), SHARDS);
  // a lit strip on the rail under every standing bottle, in its owner's colour: where to aim
  const pads = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 8 * SLOTS);
  const all = [glass, label, shards, pads];
  for (const m of all) { m.frustumCulled = false; m.count = 0; parent.add(m); }
  const own = G.players.map((p) => new THREE.Color(p.color));
  const V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), M = new THREE.Matrix4(), C = new THREE.Color();
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  const seen = G.shelf.has.map((a) => a.map((b) => (b ? 1 : 0)));  // how far each standing bottle is into its landing hop (1: settled)
  const kind = G.shelf.has.map((a, s) => a.map((_, k) => (s * 3 + k * 5) % KINDS.length));
  const shake = [0, 0, 0, 0], shakeAt = [0, 0, 0, 0];
  const air = [], bits = [];
  let T = 0, n = 0, np = 0;
  const at = (seat, k, out) => { const p = slotSpot(G, seat, k); return out.set(p.x + p.nx * OUT, H0, -(p.y + p.ny * OUT)); };
  const put = (p, rx, rz, sc, kd, sy = 1) => {
    if (n >= MAX) return;
    E.set(rx, n * 1.3, rz); Q.setFromEuler(E); S.set(sc * BIG, sc * BIG * sy, sc * BIG); M.compose(p, Q, S);
    glass.setMatrixAt(n, M); glass.setColorAt(n, C.set(KINDS[kd])); label.setMatrixAt(n, M); label.setColorAt(n, C.set(kd % 2 ? '#fbf1da' : '#f6e08a')); n++;
  };
  function smash(p, kd, nx, nz) {
    for (let i = 0; i < 14; i++) { if (bits.length >= SHARDS) bits.shift(); bits.push({ x: p.x, y: p.y + 0.05, z: p.z, vx: nx * (0.3 + Math.random() * 0.9) + (Math.random() - 0.5) * 1.1, vy: 0.6 + Math.random() * 1.6, vz: nz * (0.3 + Math.random() * 0.9) + (Math.random() - 0.5) * 1.1, r: Math.random() * 6, w: (Math.random() - 0.5) * 26, t: 0, kd }); }
  }
  function onBottle(e) {
    const kd = kind[e.from][e.slot], g = G.arena.goals[e.from];
    shake[e.from] = 1; shakeAt[e.from] = e.slot;
    seen[e.from][e.slot] = 0;
    if (e.to < 0) { smash(at(e.from, e.slot, V), kd, g.nx, -g.ny); return; }
    kind[e.to][e.toSlot] = kd; seen[e.to][e.toSlot] = 0;
    air.push({ from: e.from, slot: e.slot, to: e.to, toSlot: e.toSlot, t: 0, kd, spin: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.floor(Math.random() * 2)) });
  }
  function update(dt, paused, events) {
    if (paused) dt = 0;
    T += dt;
    for (const e of events) if (e.type === 'bottle') onBottle(e);
    n = np = 0;
    for (let s = 0; s < 4; s++) {
      shake[s] = Math.max(0, shake[s] - dt * 2.2);
      for (let k = 0; k < SLOTS; k++) {
        if (!G.shelf.has[s][k] || air.some((a) => a.to === s && a.toSlot === k && a.t < FLY - 0.05)) { if (!G.shelf.has[s][k]) seen[s][k] = 0; continue; }
        const u = (seen[s][k] = Math.min(1, seen[s][k] + dt * 3.2)), near = Math.max(0, 1 - Math.abs(k - shakeAt[s]) * 0.3);
        const g = G.arena.goals[s], p = slotSpot(G, s, k), side = Math.abs(g.nx) > 0.5;
        V.set(p.x - p.nx * 0.004, 0.024, -(p.y - p.ny * 0.004)); Q.identity(); S.set(side ? 0.014 : 0.1, 0.034, side ? 0.1 : 0.014); M.compose(V, Q, S);
        pads.setMatrixAt(np, M); pads.setColorAt(np, C.copy(own[s]).lerp(WHITE, u < 1 ? 1 - u : 0)); np++;
        // and a bright patch on the table in front of it: seen from every seat, whoever leans over the bottles
        V.set(p.x - p.nx * 0.03, 0.0016, -(p.y - p.ny * 0.03)); S.set(side ? 0.052 : 0.1, 0.0012, side ? 0.1 : 0.052); M.compose(V, Q, S);
        pads.setMatrixAt(np, M); pads.setColorAt(np, C); np++;
        at(s, k, V); V.y += Math.abs(Math.sin(u * Math.PI * 2)) * 0.03 * (1 - u);
        const w = Math.sin(T * 34 + k) * 0.16 * shake[s] * near; // the ones beside it rattle
        put(V, w, w * 0.7, 1, kind[s][k], u < 1 ? 1 - 0.18 * Math.sin(u * Math.PI) : 1);
      }
    }
    for (let i = air.length - 1; i >= 0; i--) {
      const a = air[i]; a.t += dt; const u = Math.min(1, a.t / FLY);
      if (u >= 1) { air.splice(i, 1); continue; }
      at(a.from, a.slot, A); at(a.to, a.toSlot, B);
      const h = 0.3 + 0.12 * A.distanceTo(B);
      V.lerpVectors(A, B, u); V.y += h * 4 * u * (1 - u);
      const turn = a.spin * Math.PI * 2 * u; // it lands on its feet
      put(V, turn * Math.sign(B.z - A.z || 1), -turn * Math.sign(B.x - A.x || 1) * 0.35, 1 + 0.35 * Math.sin(u * Math.PI), a.kd);
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]; b.t += dt; b.vy -= 6 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += b.w * dt;
      if (b.t > 0.9) bits.splice(i, 1);
    }
    shards.count = bits.length;
    bits.forEach((b, i) => { V.set(b.x, b.y, b.z); E.set(b.r, b.r * 0.7, 0); Q.setFromEuler(E); const c = Math.min(1, (0.9 - b.t) * 4); S.set(c, c, c); M.compose(V, Q, S); shards.setMatrixAt(i, M); shards.setColorAt(i, C.set(KINDS[b.kd])); });
    glass.count = label.count = n; pads.count = np;
    for (const m of all) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  return { update, air, bits };
}
