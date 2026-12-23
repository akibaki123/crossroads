// THE CLIMB, THE BREAK, THE FALL. Out of the dark: CLUNK, a slow chain hill in the first evening, over the clouds. All the way up he sees that the rails end at the top, still glowing. The bench goes
// to the end, a little past it, and stops. It holds. Then it breaks between him and the others. Something comes under them in time, as before; he misses it by an arm, and falls into the picture of the
// beginning: the ring, the sea, the burning crater. It shuts, and opens, and has jaws. Pure: u is seconds from the dark.
import { spots, N, DS, S0 } from '../spine.js';
import { ease, soft, farOf } from '../way.js';
const PI = Math.PI, mix = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export const CATCH = 0.6, TOP = 6.2, SAG = 7.0, OTHERS = 7.65, CRACK = 8.0, BITE = 3.5, SEC = CRACK + BITE;   // the rails under him; the bench stands at the lip; the wood splits and their end sags; theirs goes; his goes; from the break to the bite
export const SLOPE = 0.47, BIG = 2.4;                                  // of the hill (rad); how much bigger than on the shore she is at the end
// lip: where the rails end; crater: the thing `crater` of the way
export function climb({ lip = [0, -190, 14], crater }) {
  const cs = Math.cos(SLOPE), sn = Math.sin(SLOPE), V0 = 8.4, L = V0 * (TOP - CATCH) - V0 * 0.35, d = farOf([[0, 0], [0.4, 9, 1], [1.5, 46], [3.0, 92], [3.6, 100]]), C = spots(); C.ref = [0, 0, -1];
  // how far it still is to the lip (m); a chain pulls in small steps
  const left = (u) => { const k = u - CATCH, end = TOP - CATCH; let s = V0 * cl(k, -1, end); if (k > end - 0.7) { const q = Math.min(0.7, k - end + 0.7); s = V0 * (end - 0.7) + V0 * (q - q * q / 1.4); } return L - s - 0.035 * Math.sin(k * 2 * PI * 5) * (k > 0 && k < end - 0.3 ? 1 : 0); };
  const rail = (s, o = [0, 0, 0]) => { o[0] = lip[0]; o[1] = lip[1] - sn * s; o[2] = lip[2] + cs * s; return o; };   // (s m before the lip)
  const drop = (f) => (f <= 0 ? 0 : d(f)), P = [0, 0, 0], HIT = 1.2, theirs = (u) => u - OTHERS;    // (their half is caught HIT s after it goes)
  const catcher = (w, o) => { rail(left(CRACK), P); o[0] = P[0] - 46 * w + w * w; o[1] = P[1] - drop(HIT) - 1.15 + 3 * w + 17 * w * w; o[2] = P[2] - 1.2 - 9 * w - 5 * w * Math.abs(w); return o; };
  const gape = (u) => { const f = u - CRACK; return f < 3.06 ? 1.5 * soft((f - 2.08) / 0.5) : 1.5 * (1 - ease((f - 3.06) / 0.4)); };
  // she, straight up out of the crater, her back toward the sun: first she looks at him (`look`), then her head goes back and her jaw opens
  const body = (u, out = C) => { const f = u - CRACK, y0 = mix(crater.at[1] - 165, lip[1] - drop(BITE) - 50, soft((f - 0.6) / 1.75)), look = 1 - soft((f - 1.95) / 0.5), g = gape(u) * 0.13 - 0.95 * look, BZ = -27 - 62 * look; for (let i = 0; i < N; i++) { const s = (S0 + i * DS) * BIG; let y, z; if (s < 40) { y = y0 - s * Math.cos(g); z = BZ + s * Math.sin(g); } else { y = y0 - 40 * Math.cos(g) - (s - 40); z = BZ + 40 * Math.sin(g) * Math.exp(-(s - 40) / 90); } out[i * 4] = crater.at[0]; out[i * 4 + 1] = y; out[i * 4 + 2] = z; out[i * 4 + 3] = 0; } out.ref = C.ref; return out; };
  return {
    sec: SEC, rails: [[CATCH, TOP]], chain: [[CATCH, TOP]], hits: [[CATCH, 'gold', 0.6], [2.3, 'cyan', 0.6], [4.1, 'pink', 0.7], [SAG, 'white', 0.5], [OTHERS + HIT, 'teal'], [CRACK + 1.75, 'orange', 1.1, 1]], sounds: [[CATCH, 'clunk'], ...Array.from({ length: 26 }, (_, i) => [CATCH + 0.25 + i * 0.2, 'clack', 0.8 + 0.2 * (i % 2)]), [TOP + 0.05, 'clack', 0.5], [TOP + 0.45, 'tick', 0.5], [TOP + 0.5, 'creak'], [SAG, 'crack', 1.3], [SAG + 0.25, 'creak', 1.4], [OTHERS, 'crack'], [CRACK, 'crack', 1.2], [OTHERS + HIT, 'clunk'], [CRACK + 1.3, 'growl'], [CRACK + 2.05, 'roar'], [SEC - 0.02, 'bite']], hush: [[TOP - 0.35, SAG - 0.02], [SEC - 0.42, SEC]], burning: true, gates: () => false, calm: (u) => (u < TOP ? 1.7 : 1), near: (u) => u > CRACK + 0.4,
    body, big: BIG, lip, slope: SLOPE, rail, crack: CRACK,
    seat(u, o) {
      const f = u - CRACK; o.roll = 0; o.yaw = PI; if (f <= 0) { rail(left(u), P); o.x = P[0]; o.y = P[1] + (u < CATCH ? 14 * (CATCH - u) ** 2 : 0) - 0.05 * Math.exp(-(u - CATCH) * 9) * (u > CATCH ? 1 : 0); o.z = P[2]; o.pitch = mix(-0.2, 0, ease((u - TOP + 0.6) / 0.6)) + 0.05 * ease((u - SAG) / 0.12); return o; }
      rail(left(CRACK), P); o.x = P[0] - 0.4 * ease(f); o.y = P[1] - drop(f); o.z = mix(P[2] - 2.2 * ease(f / 1.2), 0.6, soft((f - 0.5) / 2)); o.pitch = mix(0.05, 1.5, ease(f / 0.85)); o.roll = 0.12 * Math.sin(f * 2.1) * ease(f); return o;
    },
    // the others' half, from where it breaks off: null till then; else where the whole bench would be if it were theirs
    // side: on which side of him they sit (1 his left). First their end only sags, turning about the split
    apart(u, o, side = 1) {
      const f = theirs(u); if (u < SAG) return null; if (f <= 0) { rail(left(u), P); const k = u - SAG, r = 0.3 * ease(k / 0.13) + 0.07 * Math.sin(k * 21) * Math.exp(-k * 5) + 0.12 * k; o.x = P[0]; o.y = P[1] - 0.1 * ease(k / 0.13) - 0.16 * k; o.z = P[2] - 0.05 * k; o.yaw = PI; o.pitch = 0.1 * ease(k / 0.2); o.roll = -side * r; return o; } rail(left(CRACK), P); const p = P.slice(), w = f - HIT; o.roll = 0; if (w < 0) { o.x = p[0]; o.y = p[1] - 0.2 - drop(f); o.z = p[2] - 1.2 * ease(f); o.yaw = PI; o.pitch = 0.1 + 0.55 * ease(f / 0.5) * (1 - ease((f - 0.75) / 0.45)); o.roll = -side * (0.38 + 0.2 * ease(f / 0.6)) * (1 - ease((f - 0.7) / 0.5)); }
      else { const q = [0, 0, 0], q0 = [0, 0, 0]; catcher(w, q); catcher(0, q0); o.x = q[0] - q0[0] + p[0]; o.y = q[1] + 1.15 - 0.35 * Math.exp(-w * 7) * Math.sin(w * 16); o.z = p[2] - 1.2 + q[2] - q0[2]; o.yaw = PI - 1.25 * ease(w / 0.8); o.pitch = 0; o.roll = 0.16 * ease(w / 0.6); } return o;
    },
    // what catches them: where it is, where it looks, how it leans
    friend(u, o) { const w = theirs(u) - HIT; if (w < -1.05 || w > 3) return null; const p = [0, 0, 0], q = [0, 0, 0]; catcher(w, p); catcher(w + 0.02, q); o.p = p; o.yaw = Math.atan2(q[0] - p[0], q[2] - p[2]); o.pitch = -Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2])) * 0.6; o.roll = 0.2 * Math.sin(w * 2); o.beat = w < 0 ? 0.25 + 0.3 * w : Math.cos(w * 7) * 0.8; return o; },
    does(u, o) { const f = u - CRACK; o.dark = 1 - ease((u - 0.45) / 1.1); o.flap = [-1.2, -1.2]; o.tip = [-1.4, -1.4]; o.fold = 0; o.whip = 0; o.lids = ease((f - 1.0) / 0.25); o.jaw = 0.02 + gape(u); o.breath = 0; o.wet = null; o.heat = 0.35 + 0.9 * ease((f - 1.8) / 0.7); o.here = f > 0.7; return o; },
    arms: (u) => (u < 1.6 ? 1 - ease((u - 0.8) / 0.8) : ease((u - CRACK - 0.02) / 0.3)), howl: (u) => u > CRACK + 0.1, reach: (u) => (u < OTHERS ? ease((u - SAG - 0.1) / 0.25) : u < OTHERS + HIT ? 1 - ease((u - OTHERS - 0.25) / 0.4) : ease((theirs(u) - HIT - 0.1) / 0.5)),
    // where his head goes by itself, if he leaves it alone: to the split and to them, then down
    glance: (u) => ease((u - TOP - 0.45) / 0.35) * (1 - ease((u - CRACK - 0.12) / 0.4)), split: SAG, shut: (u) => ease((u - SEC + 0.42) / 0.38),
  };
}
