// WHAT ONE DOES WITH A CHIP WHILE HE WAITS, as sums of the time: every page plays the same trick from the same few numbers (rack.js begins it, theirs.js plays a friend's). Nobody's money is in it.
//   a chair's own frame: x to his right, y up from the cloth, z towards him (so forward is -z), metres; a chip's place is its MIDDLE. r, h: a chip's size.
//   TRICKS.<name>.secs(n)   .at(t, n, r, h, k, out) -> chip k of n: { x, y, z, q }   .hands(t, n, r, h) -> { R, L }: what each hand is doing: { do: 'pinch' | 'tip' | 'flick' | 'claw', at: [x, y, z] the spot its fingers are on } or null
//   (hands.js draws his own two, body.js moves a friend's arms)
import { Quaternion, Vector3 } from 'three';
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), A = new Quaternion(), B = new Quaternion(), PI = Math.PI, cl = (v) => Math.max(0, Math.min(1, v)), ease = (u) => { u = cl(u); return u * u * (3 - 2 * u); }, seg = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, u) => a + (b - a) * u;
const set = (o, x, y, z) => { o.x = x; o.y = y; o.z = z; return o; };
// the chip on its edge under a fingertip, the other hand flicks it, it spins, wobbles like any coin and lies down
export const SPIN = { up: 0.5, flick: 1.0, tall: 1.5, fall: 1.9, r0: 34 }, SPUN = SPIN.flick + SPIN.tall + SPIN.fall;
const turned = (s) => { const T = SPIN.tall, k = 0.75, w = (u) => SPIN.r0 / k * (1 - Math.exp(-k * u)); if (s < T) return w(s); const v0 = SPIN.r0 * Math.exp(-k * T), u = s - T, F = SPIN.fall; return w(T) + v0 * u + 34 * F * (u / F) ** 4 / 4; };   // (its precession: slows while it stands, quickens as it sinks)
const lean = (s) => { const u = seg(s, SPIN.tall * 0.55, SPIN.tall + SPIN.fall); return PI / 2 * (1 - u ** 1.7); };
export const TRICKS = {
  spin: {
    secs: () => SPUN + 0.35,
    at(t, n, r, h, k, o) {
      if (t < SPIN.flick) { const a = PI / 2 * ease(t / SPIN.up); o.q.setFromAxisAngle(X, a); return set(o, 0, Math.sin(a) * r + Math.cos(a) * h / 2, 0); }
      const s = Math.min(t - SPIN.flick, SPIN.tall + SPIN.fall), a = lean(s), f = turned(s), own = f * Math.min(1, Math.cos(a)); o.q.setFromAxisAngle(Y, f).multiply(A.setFromAxisAngle(X, a)).multiply(B.setFromAxisAngle(Y, -own)); const w = 0.012 * ease(s / 0.8) * (1 - seg(s, 2, 3.2)); return set(o, Math.sin(s * 2.6) * w, Math.sin(a) * r + Math.cos(a) * h / 2, (1 - Math.cos(s * 2.6)) * -w);
    },
    // the left forefinger is on its highest point until the flick; the right one goes past its right edge and takes that edge along
    hands(t, n, r, h) { const F = SPIN.flick, L = t < F + 0.5 ? { do: 'tip', at: [0, 2 * r + 0.13 * (1 - ease(seg(t, 0.12, SPIN.up))) + 0.15 * ease(seg(t, F, F + 0.4)), 0.05 * ease(seg(t, F, F + 0.4))], a: Math.min(seg(t, 0, 0.2), 1 - seg(t, F + 0.25, F + 0.5)) } : null, u = ease(seg(t, F - 0.05, F + 0.08)); return { L, R: t < F + 0.55 ? { do: 'flick', at: [r * 0.72, r * 1.05 + 0.08 * (1 - ease(seg(t, 0.35, 0.75))) + 0.1 * ease(seg(t, F + 0.15, F + 0.5)), mix(h / 2 + 0.012 * (1 - ease(seg(t, 0.75, F - 0.05))), -0.045, u)], a: Math.min(seg(t, 0.2, 0.45), 1 - seg(t, F + 0.3, F + 0.55)), u } : null }; },
  },
  // tossed up, over and over, and caught again. (y0: how high the hand is: added by whoever plays it)
  flip: {
    secs: () => 0.62,
    at(t, n, r, h, k, o) { const u = cl(t / 0.58); o.q.setFromAxisAngle(X, -u * PI * 4); return set(o, 0, h / 2 + k * h + 0.62 * u * (1 - u), 0); },
    hands(t) { const u = cl(t / 0.58); return { L: null, R: { do: 'pinch', at: [0, 0.012 * Math.sin(u * PI * 2) - 0.02 * Math.sin(u * PI), 0], a: 1 } }; },
  },
  // a small stack parted, the two halves let run into each other, pushed together
  riffle: {
    secs: () => 1.75,
    at(t, n, r, h, k, o) {
      const m = n >> 1, R = k >= m, i = R ? k - m : k, D = r + 0.003, sd = R ? 1 : -1, last = 2 * i + (R ? 1 : 0), part = ease(seg(t, 0, 0.32)), tk = 0.5 + 0.62 * last / n, down = seg(t, tk, tk + 0.07), up = ease(seg(t, 0.32, 0.48)) * (1 - down), together = ease(seg(t, 1.22, 1.42));
      const gone = Math.min(n, Math.max(0, (t - 0.5) / 0.62 * n)), lift = Math.max(0, i - gone / 2) * h + gone * h; o.q.setFromAxisAngle(Z, sd * -0.42 * up);
      let x = mix(sd * D * part, sd * D * 0.52, ease(seg(t, 0.32, 0.5))), y = R ? mix(k, i, part) * h + Math.sin(part * PI) * 0.02 : i * h; if (t > 0.32) y = mix(mix(y, lift + 0.014, up), last * h, down); if (t > tk) x = sd * D * 0.52; return set(o, x * (1 - together), h / 2 + y, 0);
    },
    hands(t, n, r, h) { const u = seg(t, 0, 1.75); return { L: null, R: { do: 'claw', at: [r * (0.8 + 0.7 * ease(seg(t, 0, 0.32)) * (1 - ease(seg(t, 1.22, 1.42)))), n * h * 0.5 + 0.008 + 0.012 * Math.sin(ease(seg(t, 0.3, 0.6)) * PI * 0.5) + 0.01 * Math.sin(t * 24) * (t > 0.5 && t < 1.15 ? 1 : 0), r * 0.5], a: Math.min(seg(u, 0, 0.08), 1 - seg(u, 0.93, 1)) } }; },
  },
};
