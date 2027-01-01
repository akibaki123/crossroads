// THE BIG WHEEL, how it runs: a heavy wheel on a dry bearing, 54 pegs that each have to bend one leather tongue out of their way. Nothing is steered: the push is as strong as it has to be for the part that was rolled, all the rest is the wheel's own.
// Near the end a peg may not get past the leather: the wheel stops, and rolls back a little. Places in parts (1 = 1/54 turn), growing; at a whole number a peg has just slipped off the leather. Pure.
export const LEATHER = 0.5;                                                    // from this far in a part the next peg leans on it
const C0 = 0.62, C1 = 0.215, K = 7.4, PUSH = 0.46, SLOW = 8, FINE = 1 / 1920;   // dry and running friction; how stiff the leather is; how long the man pulls; parts a second under which every peg is worked out (above it they only cost their share)
export const GONE = PUSH, HEAVY = { C0, C1, K, far: 206 };   // (this wheel; another one has its own four: dry and running friction, how stiff its leather is, how many parts it runs)
function run(w0, keep, { C0, C1, K } = HEAVY) { // from rest at 0 -> { P: places, 120 a second, end, rest: when it stands, hits: when a peg slipped }
  let x = 0, v = 0, t = 0, n = 0, out = 1 / 120; const P = keep ? [0] : null, hits = [], a = w0 / PUSH, E = K * (1 - LEATHER) ** 2 / 2, put = (x0, dt) => { if (!keep) return; if (v > SLOW && Math.floor(x) > Math.floor(x0)) hits.push([t, v]); while (out <= t + 1e-9) { P.push(x - (x - x0) * (t - out) / dt); out += 1 / 120; } };
  for (; t < PUSH - 1e-9;) { const dt = Math.min(1 / 240, PUSH - t), x0 = x; x += (v + a * dt / 2) * dt; v += a * dt; t += dt; put(x0, dt); }
  while (v > SLOW) { const d = C0 + E + C1 * v, dt = Math.min(1 / 240, (v - SLOW) / d + 1e-9), x0 = x; x += (v - d * dt / 2) * dt; v -= d * dt; t += dt; put(x0, dt); }
  // slowly: n pegs have slipped, f how far on from there. The next one leans on the leather from 0.5 on and slips at 1; rolling back, the last one meets it from the other side at -0.5
  let k = Math.floor(x); for (let still = 0; n < 40000; n++) { const f = x - k, s = f > LEATHER ? K * (f - LEATHER) : f < -LEATHER ? K * (f + LEATHER) : 0, x0 = x; let w = v - s * FINE; const d = (C0 + C1 * Math.abs(w)) * FINE; w = Math.abs(w) <= d ? 0 : w - Math.sign(w) * d; v = w; if (!v) { if (++still > 3) break; } else still = 0; x += v * FINE; t += FINE; if (keep && x - k >= 1) hits.push([t, v]); if (x - k >= 1) k++; put(x0, FINE); }
  if (keep) P.push(x, x); return { P, end: x, n: k, rest: t, hits };
}
const kept = new Map(), ends = new Map();
// the run that goes d parts on (0..53, and some whole turns before) and of all the pushes that end there the one w (0..1) of the way from the weakest to the strongest
export function runOf(d, w, o = HEAVY) {
  const key = d + ':' + w + ':' + o.far; if (kept.has(key)) return kept.get(key); const N = d + 54 * Math.round((o.far - d) / 54), least = (n) => { let a = 20, b = 110; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (run(m, false, o).n >= n) b = m; else a = m; } return b; };
  const e = N + ':' + o.far; if (!ends.has(e)) ends.set(e, [least(N), least(N + 1)]); const [a, b] = ends.get(e), R = run(a + (b - a) * (0.015 + 0.97 * w), true, o); R.off = R.end - R.n; R.w0 = a; if (kept.size > 40) kept.delete(kept.keys().next().value); kept.set(key, R); return R;
}
// the same, but one that comes to rest with the leather well inside the part: of the pushes that end there the first one after w that does. A wheel that stops with a peg at the leather reads as if it paid its neighbour (his 1 Jan: "its almost like its showing a wrong thing")
export function clearRun(d, w, o = HEAVY) { for (let k = 0; k < 12; k++) { const R = runOf(d, (w + k / 12) % 1, o); if (R.off >= 0.2 && R.off <= 0.52) return R; } return runOf(d, w, o); }
export const placeAt = (R, t) => { const f = Math.max(0, t * 120), i = Math.min(R.P.length - 1, Math.floor(f)), j = Math.min(R.P.length - 1, i + 1); return R.P[i] + (R.P[j] - R.P[i]) * (f - Math.floor(f)); };
