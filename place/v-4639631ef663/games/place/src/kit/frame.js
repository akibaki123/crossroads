// A THING IN ITS OWN METRES, STOOD ANYWHERE: a counter, a cabinet, a fridge says where its parts are as if it stood at 0 0; T = { x, z, ry } puts it into the room, turned any way. Pure.
// useAt / boxAt / lampAt: what index.js says about it; sub(kit, T): the kit its build is handed (it draws, moves and sounds in its own metres and knows nothing of the turn).
export const spot = (T, x, z) => { const c = Math.cos(T.ry), s = Math.sin(T.ry); return [T.x + x * c + z * s, T.z - x * s + z * c]; };
export const useAt = (T, u) => { const a = spot(T, u.at[0], u.at[2]), s = spot(T, u.stand[0], u.stand[1]), o = { ...u, at: [a[0], u.at[1], a[1]], stand: [...s, ...u.stand.slice(2)], yaw: (u.yaw || 0) + T.ry }; if (u.eyes) { const e = spot(T, u.eyes.to[0], u.eyes.to[2]); o.eyes = { ...u.eyes, to: [e[0], u.eyes.to[1], e[1]] }; } return o; };
export const lampAt = (T, l) => { const p = spot(T, l.at[0], l.at[2]); return { ...l, at: [p[0], l.at[1], p[1]] }; };
// a box of it as a box of the room: only where it stands at a quarter turn (the others: turned)
export const boxAt = (T, b) => { const p = spot(T, b[0], b[1]), q = spot(T, b[2], b[3]); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), ...b.slice(4)]; };
// a box that stands slanted: what a body is stopped by (four fences, exact), and inside them a few small boxes (what throws shadow, stops a bullet, hides somebody)
export function turned(T, b) {
  const [x0, z0, x1, z1, top = 2.5, low = 0, , id] = b, P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map((q) => spot(T, ...q)), N = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([x, z]) => [x * Math.cos(T.ry) + z * Math.sin(T.ry), -x * Math.sin(T.ry) + z * Math.cos(T.ry)]);
  const fences = P.map((p, i) => [...p, ...P[(i + 1) % 4], ...N[i], false, top]), solids = [], k = Math.abs(Math.cos(T.ry)) + Math.abs(Math.sin(T.ry)), w = x1 - x0 - 0.05, d = z1 - z0 - 0.05, h = Math.min(0.22, Math.min(w, d) / 2 / k), e = h * k, nx = Math.max(1, Math.ceil((w - 2 * e) / (h * 1.7)) + 1), nz = Math.max(1, Math.ceil((d - 2 * e) / (h * 1.7)) + 1), at = (a, l, n, i) => (n === 1 ? a + l / 2 : a + e + (l - 2 * e) * i / (n - 1));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const p = spot(T, at(x0 + 0.025, w, nx, i), at(z0 + 0.025, d, nz, j)); solids.push([p[0] - h, p[1] - h, p[0] + h, p[1] + h, top, low, undefined, id]); }
  return { fences, solids };
}
export function sub(kit, T) {
  const r = kit.room, c0 = Math.cos(r.yaw), s0 = Math.sin(r.yaw), [x, z] = [r.x + T.x * c0 + T.z * s0, r.z - T.x * s0 + T.z * c0], o = Object.create(kit), room = Object.create(r); room.x = x; room.z = z; room.yaw = r.yaw + T.ry;
  Object.defineProperties(o, { room: { value: room }, mover: { value: (X, Y, Z, ry, ...a) => { const p = spot(T, X, Z); return kit.mover(p[0], Y, p[1], ry + T.ry, ...a); } }, sound: { value: (n, X, Z, ...a) => kit.sound(n, ...spot(T, X, Z), ...a) } }); return o;
}
// which way along the room's own x and z something in its metres goes
export const wayAt = (T, d) => [d[0] * Math.cos(T.ry) + d[1] * Math.sin(T.ry), -d[0] * Math.sin(T.ry) + d[1] * Math.cos(T.ry)];
