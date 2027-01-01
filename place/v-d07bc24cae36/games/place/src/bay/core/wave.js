// THE GREAT WAVE. The earthquake slot asks the queue of big events for it (ctx.events.ask('quake', WAVE.secs)); from then on it is nobody's play any more: every page reads its begin off the house's clock and works out from it where the
// water is, so all see the same wave at the same moment, whoever is far from the machine, comes in the middle or has slept behind another window. Pure.
//   the ground shakes; dead quiet, the sea runs out of the bay; a line on the horizon grows into a wall; it goes over the island, the quay, through the casino's door; it runs off; for a while all is wet
//   metres and seconds. The wave comes from the open sea (z +) towards the town (z -); front(t): where its foot is
export const WAVE = { rumble: 1.5, ebb: 5.2, seen: 6.2, near: 9.9, far: 330, land: 62, v: 27, high: 34, long: 17, flood: 1.9, secs: 18, wet: 58, door: [2.19, -8.4], reach: 5.4, deep: 0.17, sea: -0.2555 };
const W = WAVE, cl = (v) => Math.max(0, Math.min(1, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// where its foot is at t: from the horizon, slower and slower, then at one heavy pace over the land
export const front = (t) => { if (t >= W.near) return W.land - W.v * (t - W.near); const u = cl((t - W.seen) / (W.near - W.seen)), d = W.near - W.seen; return W.land + W.v * d * (1 - u) + (W.far - W.land - W.v * d) * (1 - u) ** 2.4; };
export const hits = (z) => W.near + (W.land - z) / W.v, DOOR = hits(W.door[1]), OVER = 15.9;   // when it is over somebody at z; when it is in the casino's door; when the last of it has run off
export const REST = { on: false, phase: '', t: -1, k: 0, air: 0, shake: 0, swing: 0, rattle: 0, ebb: 0, z: W.far, high: 0, flood: 0, room: 0, deep: 0, dark: 0, wet: 0 };
export const PHASE_AT = { rumble: 0, ebb: W.rumble, come: W.seen + 0.4, over: 11.5, off: 13.7, wet: W.secs };
export function waveAt(t) {
  if (!(t >= 0) || t > W.wet) return REST;
  const z = front(t), hitting = Math.exp(-((t - hits(20)) ** 2) / 3.2), roar = ss(W.seen + 0.6, W.near + 1.5, t) * (1 - ss(13.6, 15.6, t)), first = t < W.rumble + 0.5 ? ss(0, 0.5, t) * (1 - ss(W.rumble - 0.1, W.rumble + 0.35, t)) : 0;
  return { on: true, t, k: 0, air: 0, z, phase: t < W.rumble ? 'rumble' : t < W.seen + 0.4 ? 'ebb' : t < 11.5 ? 'come' : t < 13.7 ? 'over' : t < W.secs ? 'off' : 'wet',
    shake: first * 0.5 + roar * 0.12 + hitting * 0.34, swing: 0.2 * first + 0.42 * ss(W.near, DOOR, t) * Math.exp(-Math.max(0, t - 14) * 0.35), rattle: first * 0.75 + roar * 0.22 + hitting * 0.5,
    ebb: 2.4 * ss(W.rumble, W.ebb + 0.9, t) * (1 - ss(13.4, 14, t)),                                                                    // how far the sea has run out (1: as far as one sees the bed's shallows)
    high: W.high * (0.16 + 0.84 * ss(W.far, W.land + 25, z)) * ss(W.seen, W.seen + 0.5, t) * (1 - ss(-38, -75, z)),                                       // the crest over the sea's face
    flood: W.flood * ss(W.near, W.near + 1, t) * (1 - ss(13.2, OVER, t)), room: t < DOOR ? 0 : W.reach * (1 - Math.exp((DOOR - t) * 1.9)) * (1 - 0.45 * ss(DOOR + 1.6, OVER, t)), deep: W.deep * ss(DOOR, DOOR + 0.3, t) * (1 - ss(DOOR + 1.5, OVER, t)),   // what stands behind it on the land; in the casino's room it only runs in over the floor by the door: how far in, how deep
    dark: ss(W.seen + 1.2, W.near + 1, t) * (1 - ss(12.7, 14.9, t)), wet: ss(W.near + 1, 14, t) * (1 - ss(31, W.wet - 2, t)) };
}
// how high the water stands at a place (y, metres), or null: none but the sea. room: inside the casino, floor its floor
export function waterAt(q, x, z, room = null) {
  if (!q.on) return null; if (room !== null) { const d = Math.hypot(x - W.door[0], z - W.door[1]); return q.deep > 0.02 && d < q.room ? room + q.deep * cl((q.room - d) / 1.1) : null; }
  const s = z - q.z + 1.8; if (s < 0 || (q.high < 0.05 && q.flood < 0.02)) return q.flood > 0.02 && s > -200 && q.high < 0.05 ? W.sea + q.flood : null; return W.sea + Math.max(q.high * Math.exp(-s / W.long) * cl(s / 2), q.flood);
}
// How much of the earthquake is felt at a place (his 1 Jan: "more local, maybe around it even a bit crazier, but felt a bit less the more you are away from it"): over 1 right at the machine, about 1 on the island, a light tremble in the town, next to nothing inside the casino
export const HOME = [12.95, 39.98], FELT = { most: 1.62, far: 24, least: 0.13, room: 0.07 };
export const felt = (x, z, inside = false) => (inside ? FELT.room : FELT.least + FELT.most * Math.exp(-((Math.hypot(x - HOME[0], z - HOME[1]) / FELT.far) ** 1.5)));
// q as it is for somebody there: the ground by how near he is; in the casino's room he keeps dry and the light stays
export const feltAt = (q, k, inside) => (q.on ? { ...q, shake: q.shake * k, swing: q.swing * k, rattle: q.rattle * k, ...(inside ? { wet: 0, dark: q.dark * 0.3 } : {}) } : q);
