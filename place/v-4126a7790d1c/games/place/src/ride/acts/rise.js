// THE ISLAND GETS UP. The rails end on the sleeper's nose; up between her eyes and over her brow, and she rises: head first, then her back out of the sea before him, one length after the other, and the
// rails go on down her neck and along it. A wing goes up on each side, across the sun. Her tail throws him off into the dark. Pure: u is seconds from where the drop is over.
import { along, frame, spots, over, N, DS, S0 } from '../spine.js';
import { ease, soft, farOf, track } from '../way.js';
const PI = Math.PI, mix = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export const SEC = 9.4, WING = 5.35;                                      // how long it lasts; when the wings go up
// S: the sleeper (ways/ponor.js), sea: how low the water is, z0: how far along he is as it begins, lineY(z): how high the rails before her nose are
export function rise({ S, sea, z0, v0, lineY }) {
  const hx = S.head[0], hy = S.head[1] + 0.27 * S.size, hz = S.head[2], go = farOf([[0, v0], [1.2, 34], [2.4, 24], [3.2, 29], [4.6, 56], [6.2, 68], [7.6, 88], [SEC, 96]]), s0 = hz - z0, OFF = 338;   // OFF: where the rails on her end
  const up = (s, u) => ease((u - 2.95 - Math.max(0, s) / 175) / 2.7), C = spots(), f = frame();
  // where she is at u. Asleep: her head on the shore, the rest under water; then out of it, higher, turning toward the sun
  const body = (u, out = C) => {
    const head = up(0, u), nod = -0.16 * Math.sin(PI * cl((u - 2.9) / 2.6, 0, 1)); for (let i = 0; i < N; i++) { const s = S0 + i * DS, w = up(s, u), d = Math.max(0, s - 55), sleep = hy - 81 * ease((s - 45) / 95), wave = 7 * Math.sin(s / 46 - u * 1.5) * w * ease((s - 60) / 90);
      const far = Math.max(0, s - 230); let x = hx + (0.0004 * d * d - 0.0042 * far * far) * w, y = mix(sleep, sea + 142 - 0.1 * d, w) + wave, z = hz - s; if (s < 60) { y = mix(hy, sea + 142, head) - Math.sin(nod) * -(s - 60) * head; } if (s > 250) { const k = ease((u - 6.6) / 1.5), t = (s - 250) / 100; y += k * t * t * 62; if (s > 300) { const w2 = ease((u - fly.u + 0.12) / 0.4) * ((s - 300) / 60) ** 2; y -= 70 * w2; x += 45 * w2; } } out[i * 4] = x; out[i * 4 + 1] = y; out[i * 4 + 2] = z; out[i * 4 + 3] = 0; }
    return out;
  };
  const sAt = (u) => s0 + go(u), HUG = -52, fly = { u: 0, p: null, v: null };
  { let a = 0, b = SEC; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (sAt(m) < OFF) a = m; else b = m; } fly.u = a; }
  const on = (u, o) => { const s = sAt(u); if (s < HUG) { o.p = [hx, lineY(hz - s), hz - s]; o.T = [0, (lineY(hz - s - 1) - lineY(hz - s + 1)) / 2, -1]; return o; } along(body(u), s, f); const h = over(s), k = ease((s - HUG) / 8), y0 = lineY(hz - s); o.p = f.p.map((v, q) => v + f.U[q] * h); if (k < 1) o.p[1] = mix(y0, o.p[1], k); o.T = f.T.slice(); return o; };
  const a = {}, b = {}; on(fly.u, a); on(fly.u - 0.02, b); fly.p = a.p.slice(); fly.v = a.p.map((v, q) => (v - b.p[q]) / 0.02);
  return {
    sec: SEC, off: fly.u, body, S, hits: [[1.4, 'gold', 0.7], [3.05, 'violet', 1, 1], [WING, 'red', 0.8], [7.05, 'teal'], [8.4, 'white']], sounds: [[0.9, 'breath'], [2.9, 'growl'], [3.3, 'pour'], [5.1, 'wing'], [6.95, 'wing', 0.8], [8.3, 'whip']], rails: [[0, fly.u]], doors: [[SEC - 0.06, 4]], near: (u) => u < 0.4 || u > 4.3, gates: (u) => u > 5 && u < 8,
    seat(u, o) { if (u <= fly.u) { on(u, a); o.x = a.p[0]; o.y = a.p[1]; o.z = a.p[2]; o.yaw = Math.atan2(a.T[0], a.T[2]); o.pitch = cl(-Math.atan2(a.T[1], Math.hypot(a.T[0], a.T[2])) * 0.62, -0.26, 0.3); } else { const d = u - fly.u; o.x = fly.p[0] + fly.v[0] * d; o.y = fly.p[1] + fly.v[1] * d - 6 * d * d; o.z = fly.p[2] + fly.v[2] * d; o.yaw = Math.atan2(fly.v[0], fly.v[2]); o.pitch = mix(cl(-Math.atan2(fly.v[1], Math.hypot(fly.v[0], fly.v[2])) * 0.62, -0.26, 0.3), 0, ease(d / 1.2)); } return o; },
    // what else she does: how far each wing is up (rad from level), how much spread; lids (0 shut, 1 open), jaw (rad), how wet each length of her is, how dark it gets round him
    does(u, o) { const w = (d) => { const k = u - WING - d; return k < 0 ? mix(-1.15, -0.95, ease(cl((u - 4) / 1.3, 0, 1))) : k < 0.55 ? mix(-0.95, 1.0, soft(k / 0.55)) : k < 1.6 ? 1.0 - 0.1 * ease((k - 0.55) / 1.05) : mix(0.9, -0.5, ease((k - 1.6) / 0.9)); }; o.flap = [w(0), w(0.07)]; o.whip = 1.15 * ease((u - WING - 0.22) / 0.5) * (1 - ease((u - WING - 1.55) / 0.5)); { const c = 1.35 * ease((u - WING - 0.25) / 0.6) * (1 - ease((u - WING - 1.6) / 0.5)); o.tip = [w(0.16) + c, w(0.24) + c]; } o.fold = 0.25 + 0.75 * ease((u - WING + 0.25) / 0.6); o.lids = 1; o.jaw = 0.02 + 0.2 * ease((u - 3.2) / 1.2); o.breath = Math.sin(u * 1.1); o.wet = (s) => { const k = up(s, u); return ease(k / 0.25) * (1 - ease((u - 2.95 - Math.max(0, s) / 175 - 2.2) / 2.6)); }; o.dark = ease((u - fly.u - 0.05) / 0.75); return o; },
    slide: (s) => 2.95 + Math.max(0, s) / 175 + 0.5,                       // when what grows on her begins to slide off there
  };
}
void track;
