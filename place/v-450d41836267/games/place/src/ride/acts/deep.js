// THE SEA FOR A SKY. It hangs over him, light ripples down through it, and a shadow longer than the island swims in it and turns. She dives out of it across the track, a wall of sea falls behind her, the
// rails are gone; he drops; the falling water freezes before him into rails of ice. CLUNK. Then her fire goes over his head and hits what lies far ahead. Pure.
import { spots, N, DS, S0 } from '../spine.js';
import { ease, soft } from '../way.js';
const PI = Math.PI, mix = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export const DIVE = 3.0, GONE = 3.55, CATCH = 4.75, FIRE = 6.5, SEC = 8.4, O = [12000, -300, 0], ROOF = 74;
export function deep() {
  const C = spots(), z = (u) => O[2] - (u < GONE ? 62 * u : 62 * GONE + 62 * (u - GONE) + 9 * (u - GONE) ** 2), low = 38, top = (u) => O[1] + 5 * Math.sin(u * 1.4);
  // (rails before the drop, ice after it: it swings and runs down)
  const ice = (u) => { const k = u - CATCH; return [O[0] + 20 * Math.sin(k * 1.35) * ease(k / 1.2), O[1] - low - 4 * k - 6 * Math.sin(k * 1.9), z(u)]; }, line = (u) => (u < GONE ? [O[0], top(u), z(u)] : ice(u));
  const seat = (u, o) => { let p; if (u < GONE) p = line(u); else if (u < CATCH) { const k = (u - GONE) / (CATCH - GONE), y0 = top(GONE), y1 = ice(CATCH)[1]; p = [O[0], mix(y0, y1, k * k), z(u)]; } else { p = ice(u); p[1] -= 0.07 * Math.exp(-(u - CATCH) * 9); } const q = u < CATCH ? [p[0], p[1], p[2] - 1] : ice(u + 0.1); o.x = p[0]; o.y = p[1]; o.z = p[2]; o.yaw = PI + cl(Math.atan2(Math.sin(Math.atan2(q[0] - p[0], q[2] - p[2]) - PI), Math.cos(Math.atan2(q[0] - p[0], q[2] - p[2]) - PI)), -0.6, 0.6); o.pitch = u < GONE ? -0.12 * (1 - ease((u - 2) / 1)) : u < CATCH ? 0.2 : cl(-(q[1] - p[1]) / 12, -0.2, 0.26); o.roll = 0.075; return o; };
  // the way she takes: along under the roof, round, then down across his track, far down and up again behind
  const way = (w) => { const zc = z(DIVE + 0.55) - 62; if (w < 0) return [O[0] + 24 + 110 * Math.cos(w / 110) - 1.5 * w * Math.exp(w / 30), O[1] + ROOF + 34, zc + 10 + w * 0.92]; const a = Math.min(w / 105, PI * 0.62); if (w < 105 * PI * 0.62) return [O[0] + 134 - 105 * 1.25 * Math.sin(a) * 1.0 - 30 * a, O[1] + ROOF + 34 - 105 * (1 - Math.cos(a)), zc + 10 - 6 * a]; const r = w - 105 * PI * 0.62; return [O[0] + 134 - 131 * Math.sin(PI * 0.62) - 58 - r * 0.34, O[1] + ROOF + 34 - 105 * (1 - Math.cos(PI * 0.62)) - r * 0.93, zc - 2]; };
  const head = (u) => (u < DIVE ? -150 + 52 * u : -150 + 52 * DIVE + 175 * (u - DIVE)), body = (u, out = C) => { for (let i = 0; i < N; i++) { const p = way(head(u) + 60 - (S0 + i * DS)); out[i * 4] = p[0]; out[i * 4 + 1] = p[1]; out[i * 4 + 2] = p[2]; out[i * 4 + 3] = 0; } out.ref = u < DIVE - 0.2 ? undefined : [0.55, 0.55, 0.62]; return out; };
  return {
    sec: SEC, doors: [[SEC, 0]], line, ice, seat, body, big: 1, alt: 'deep', roof: O[1] + ROOF, dive: DIVE, gone: GONE, froze: CATCH, fire: FIRE, across: [O[0], O[1], z(DIVE + 0.55) - 60], near: (u) => u > CATCH, gates: (u) => u > CATCH + 0.4, calm: (u) => (u > DIVE - 0.5 && u < CATCH - 0.1 ? 0 : 0.8),
    rails: [[0, GONE], [CATCH, SEC]], hits: [[1.35, 'teal', 0.6], [DIVE, 'cyan', 1.2, 1], [CATCH, 'teal', 0.5], [FIRE, 'orange', 1.2, 1], [FIRE + 1.3, 'magenta']], sounds: [[0.6, 'breath', 0.8], [1.9, 'growl'], [DIVE - 0.05, 'splash'], [DIVE + 0.25, 'roar', 0.8], [CATCH - 0.45, 'freeze'], [CATCH, 'clunk'], [FIRE - 0.5, 'breath', 1.3], [FIRE, 'fire'], ...Array.from({ length: 7 }, (_, i) => [0.2 + i * 0.4, 'tick', 0.8])],
    does(u, o) { o.dark = ease((u - SEC + 0.45) / 0.42); o.flap = [-1.0 + 0.5 * Math.sin(u * 3), -1.0 + 0.5 * Math.sin(u * 3)]; o.tip = [-1.2, -1.2]; o.fold = 0.35; o.whip = 0; o.lids = 1; o.jaw = 0.1 + 0.5 * soft((u - DIVE) / 0.4); o.breath = Math.sin(u); o.wet = () => (u > DIVE ? 0.45 : 0); o.heat = 0.6; o.here = u < CATCH + 1.2; return o; }, arms: () => 1, howl: (u) => u > GONE,
  };
}
