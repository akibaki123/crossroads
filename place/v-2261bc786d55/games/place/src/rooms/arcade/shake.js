// A machine somebody shoves: who may (one shove in 4 s a person), how the cabinet rocks on its feet, and what the one playing gets of it. Pure but for glimpse().
export const SHAKE = { EVERY: 4, REACH: 1.12, HANDS: 0.2, TOP: 0.095 };                 // s between a person's shoves; metres from him to the cabinet; s till his hands are on it; metres it goes at its head
export const shake = {
  start: () => ({ by: {}, last: null, n: 0 }),
  can: (S, id, t) => !(t - (S.by[id] ?? -99) < SHAKE.EVERY),
  // m: { k: 'shake', side: -1 | 1 }: from which side he shoves
  rule(S, use, m, id, t) { if (!shake.can(S, id, t)) return false; S.by[id] = t; for (const q in S.by) if (t - S.by[q] > 60) delete S.by[q]; S.last = { use, id, t, side: m.side < 0 ? -1 : 1 }; S.n++; return true; },
  // did this very shove go through (a second one in the 4 s doesn't)
  took: (S, use, id, t) => !!S.last && S.last.t === t && S.last.id === id && S.last.use === use,
};
// near enough to put his hands on it: the box of the cabinet (half its width, half its depth) round its middle
export const reaches = (u, x, z, w = 0.33, d = 0.67) => { const s = Math.sin(u.yaw), c = Math.cos(u.yaw), dx = x - u.ax, dz = z - u.az, a = Math.abs(dx * c - dz * s) - w, b = Math.abs(dx * s + dz * c) - d; return Math.hypot(Math.max(0, a), Math.max(0, b)) < SHAKE.REACH; };
// which side of the machine he stands on, as the one who plays it sees it: 1 = on his right
export const sideOf = (u, x, z) => { const s = Math.sin(u.yaw), c = Math.cos(u.yaw); return -((x - u.x) * c - (z - u.z) * s) >= 0 ? 1 : -1; };
// how far it is out of place s seconds after the shove, -1..1: thrown over, back past the middle, still after half a second
export const rock = (s) => (s < 0 || s > 1 ? 0 : s < 0.06 ? s / 0.06 : Math.exp(-(s - 0.06) * 5.2) * Math.cos((s - 0.06) * 23));

// the cabinets of a room that rock now: two at a time are drawn (kit.mat's uJolt), each from a list of where they stand
export function joltsOf(kit) {
  const r = kit.room, L = new Map(), box = new Map(), uR = kit.mat.uniforms.uJoltR.value; let T = 0; const O = [0, 0], c = Math.cos(r.yaw), s = Math.sin(r.yaw), uJ = kit.mat.uniforms.uJolt.value, uV = kit.mat.uniforms.uJoltV.value;
  return {
    where(id, x, z, hx, hz, ry = 0) { box.set(id, [r.x + x * c + z * s, r.z - x * s + z * c, hx, hz, Math.cos(r.yaw + ry), Math.sin(r.yaw + ry)]); },
    add(id, k, dir, after = 0) { const n = Math.hypot(...dir) || 1; L.set(id, { t: T + after, k, x: (dir[0] * c + dir[1] * s) / n, z: (-dir[0] * s + dir[1] * c) / n }); },   // (dir: along the room's own x and z)
    // how far a thing at this height is out of place now (world metres)
    at(id, y) { const J = L.get(id); if (!J) { O[0] = O[1] = 0; return O; } const a = rock(T - J.t) * J.k * SHAKE.TOP * y / 1.8; O[0] = J.x * a; O[1] = J.z * a; return O; },
    frame(dt) { T += dt; let i = 0; for (const [id, J] of L) { if (T - J.t > 1.05) { L.delete(id); continue; } if (i > 1) break; const b = box.get(id), o = this.at(id, 1); uJ[i].set(b[0], b[1], b[2], b[3]); uR[i].set(b[4], b[5]); uV[i].set(o[0], o[1]); i++; } for (; i < 2; i++) uV[i].set(0, 0); },
  };
}
