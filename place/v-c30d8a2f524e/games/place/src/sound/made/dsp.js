// What the house's made sounds are cut from (the way games/pinball-classic-opus/src/audio.js does it): thumps, struck modes, shaped noise. Pure: no page, no AudioContext, the same number in gives the same sound out
// (the worker, the check and tools/sounds-page.mjs all run it). A pen draws at one sample rate with its own dice.
export const TAU = Math.PI * 2;
export function pen(SR, seed) {
  let s = (seed * 7919 + 77) % 2147483647 || 1; const u = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, rn = () => u() * 2 - 1, at = (t) => Math.max(0, Math.floor(t * SR));
  const P = {
    SR, u, rn, buf: (sec) => new Float32Array(Math.floor(sec * SR)), jit: (v, k) => v * (1 + k * rn()),
    // struck modes: frequencies, how long each rings (s), how loud
    modal(a, fr, dec, amp, t0 = 0, jig = 0.012) { const i0 = at(t0); for (let k = 0; k < fr.length; k++) { const f = fr[k] * (1 + jig * rn()); if (f > SR * 0.46) continue; const w = TAU * f / SR, d = Math.exp(-1 / (dec[k] * SR)); let e = amp[k] * (1 + jig * 7 * rn()); for (let i = i0; i < a.length; i++) { a[i] += Math.sin(w * (i - i0)) * e; e *= d; if (Math.abs(e) < 1e-4) break; } } },
    // a weight that lands: a tone that falls from f0 to f1
    thump(a, f0, f1, dec, amp, t0 = 0, fall = 38) { let ph = 0; for (let i = at(t0), n = 0; i < a.length; i++, n++) { const t = n / SR, e = Math.exp(-t / dec); if (e < 1e-4) break; ph += TAU * (f1 + (f0 - f1) * Math.exp(-t * fall)) / SR; a[i] += Math.sin(ph) * e * amp; } },
    // noise through a band that may move: f (Hz) and amp may be numbers or functions of the seconds since t0. type: 0 low, 1 band, 2 high
    hiss(a, dur, amp, f, q = 0.8, type = 1, t0 = 0) { let lo = 0, bd = 0; const i0 = at(t0), n = Math.min(a.length - i0, Math.floor(dur * SR)), F = typeof f === 'function', E = typeof amp === 'function', r = 1 / q; let c = 0; for (let i = 0; i < n; i++) { const t = i / SR; if (F ? !(i & 15) : !i) c = 2 * Math.sin(Math.PI * Math.min(0.16, Math.max(40, F ? f(t) : f) / SR / 2)); let hi = 0; for (let k = 0; k < 2; k++) { lo += c * bd; hi = rn() - lo - r * bd; bd += c * hi; } a[i0 + i] += (type === 0 ? lo : type === 1 ? bd * r : hi) * (E ? amp(t) : amp); } },
    // a short burst: a hiss that dies
    puff(a, dec, amp, f, q = 0.8, type = 1, t0 = 0, att = 0.0006) { P.hiss(a, dec * 7, (t) => amp * Math.exp(-t / dec) * Math.min(1, t / att), f, q, type, t0); },
    // a voice of harmonics h: [how loud each]; f: Hz over the seconds since t0, amp the same
    tone(a, dur, f, amp, h = [1], t0 = 0) { const i0 = at(t0), n = Math.min(a.length - i0, Math.floor(dur * SR)); let p = 0; const e = Math.min(n >> 2, Math.floor(0.004 * SR)); for (let i = 0; i < n; i++) { const t = i / SR, F = f(t); p += F / SR; let v = 0; for (let k = 0; k < h.length; k++) if (h[k] && F * (k + 1) < SR * 0.45) v += h[k] * Math.sin(TAU * p * (k + 1)); a[i0 + i] += v * amp(t) * (i > n - e ? (n - i) / e : 1); } },
    // a room round it: four combs and two all-passes. wet 0..1, how long (s), c: which ear
    room(a, wet, long, c = 0, dull = 0.35) { const n = a.length, o = new Float32Array(n), k = SR / 44100; for (const L0 of [1557, 1617, 1491, 1422]) { const L = Math.round((L0 + c * 23) * k), g = 10 ** (-3 * L / SR / long), d = new Float32Array(L); let j = 0, l = 0; for (let i = 0; i < n; i++) { const v = d[j]; l += (v - l) * (1 - dull); d[j] = a[i] + l * g; o[i] += v * 0.25; if (++j >= L) j = 0; } } for (const L0 of [225, 556]) { const L = Math.round((L0 + c * 23) * k), d = new Float32Array(L); let j = 0; for (let i = 0; i < n; i++) { const v = d[j], x = o[i]; d[j] = x + v * 0.5; o[i] = v - x * 0.5; if (++j >= L) j = 0; } } for (let i = 0; i < n; i++) a[i] += o[i] * wet; },
    // one pole down, for the whole of it
    dull(a, hz) { const c = 1 - Math.exp(-TAU * hz / SR); let l = 0; for (let i = 0; i < a.length; i++) { l += (a[i] - l) * c; a[i] = l; } },
    soft(a, k = 1.4) { for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * k); },
    add(a, b, g = 1, t0 = 0) { const i0 = at(t0), n = Math.min(b.length, a.length - i0); for (let i = 0; i < n; i++) a[i0 + i] += b[i] * g; },
    // made longer than it is by x seconds: the tail goes under the head, and it runs round without a seam
    ring(a, x) { const m = Math.floor(x * SR), n = a.length - m, o = a.slice(0, n); for (let i = 0; i < m; i++) { const k = i / m; o[i] = a[i] * Math.sqrt(k) + a[n + i] * Math.sqrt(1 - k); } return o; },
  }; return P;
}
export const ease = (k) => { k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); }, step = (a, b, t) => ease((t - a) / (b - a)), hz = (m) => 440 * 2 ** ((m - 69) / 12);
// a line through [t, v] points
export const path = (L) => (t) => { if (t <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (t < L[i][0]) { const [a, x] = L[i - 1], [b, y] = L[i]; return x + (y - x) * (t - a) / (b - a); } return L[L.length - 1][1]; };
// out of the pen: no DC, no click at the start or the end, the loudest sample at 0.9 (all ears alike)
export function finish(ch, SR, loop) {
  let m = 1e-9; for (const a of ch) { const n = a.length; if (loop) { let d = 0; for (let i = 0; i < n; i++) d += a[i]; d /= n; for (let i = 0; i < n; i++) a[i] -= d; } else { const c = Math.exp(-TAU * 18 / SR); let x = 0, y = 0; for (let i = 0; i < n; i++) { const v = a[i]; y = c * (y + v - x); x = v; a[i] = y; } const e = Math.min(n >> 2, Math.floor(0.012 * SR)), b = Math.min(n >> 2, Math.floor(0.0004 * SR)); for (let i = 0; i < b; i++) a[i] *= i / b; for (let i = 0; i < e; i++) a[n - 1 - i] *= i / e; } for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(a[i])); }
  for (const a of ch) for (let i = 0; i < a.length; i++) a[i] *= 0.9 / m; return ch;
}
