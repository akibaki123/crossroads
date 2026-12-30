// What every sound of the town is built from: struck things, thumps, noise, creaks, coins, and a dozen instruments; each adds itself into a Float32Array. No browser needed.
export const SR = 44100, TAU = Math.PI * 2, HZ = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 77; export const reseed = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 2147483647; seed = h || 1; };
export const rn = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; }, ru = (a = 0, b = 1) => a + (b - a) * (rn() + 1) / 2;
const at = (t) => Math.max(0, Math.floor(t * SR));
// the first three are Mammoth pinball's (games/pinball-classic-opus/src/audio.js)
export const modal = (a, fr, dec, amp, t0 = 0) => { const i0 = at(t0); for (let k = 0; k < fr.length; k++) { if (fr[k] > 18000) continue; const w = TAU * fr[k] / SR, d = Math.exp(-1 / (dec[k] * SR)); let e = amp[k]; for (let i = i0; i < a.length; i++) { a[i] += Math.sin(w * (i - i0)) * e; e *= d; if (Math.abs(e) < 1e-4) break; } } };
export const thump = (a, f0, f1, dec, amp, t0 = 0) => { let ph = 0; const i0 = at(t0); for (let i = i0; i < a.length; i++) { const t = (i - i0) / SR, f = f1 + (f0 - f1) * Math.exp(-t * 38), e = Math.exp(-t / dec); ph += TAU * f / SR; if (e < 1e-4) break; a[i] += Math.sin(ph) * e * amp; } };
export const noise = (a, dec, amp, lp = 1, hp = 0, t0 = 0, att = 0) => { let l = 0, h = 0; const i0 = at(t0); for (let i = i0; i < a.length; i++) { const t = (i - i0) / SR, e = Math.exp(-t / dec) * (att ? Math.min(1, t / att) : 1); if (e < 1e-4 && t > att) break; l += (rn() - l) * lp; h += (l - h) * hp; a[i] += (l - (hp ? h : 0)) * e * amp; } };
// a band of noise that goes from f0 to f1; how: 'bump' comes and goes, 'rise' ends at its loudest, 'fall' starts there
export const sweep = (a, f0, f1, q, t0, dur, amp, how = 'bump') => { let lo = 0, b = 0; const i0 = at(t0), n = Math.min(a.length - i0, at(dur)); for (let i = 0; i < n; i++) { const u = i / n, f = 2 * Math.sin(Math.PI * Math.min(9000, f0 * (f1 / f0) ** u) / SR); lo += f * b; b += f * (rn() - lo - b / q); a[i0 + i] += b * amp * (how === 'bump' ? Math.sin(Math.PI * u) ** 1.5 : how === 'rise' ? u ** 1.6 * Math.min(1, (1 - u) * 30) : Math.min(1, u * 60) * (1 - u) ** 2); } };
// wood, iron or ice under load: it sticks and slips, faster or slower
export const creak = (a, f0, f1, t0, dur, amp, body = [420, 910, 1700]) => { let t = 0; while (t < dur) { const u = t / dur, e = Math.sin(Math.PI * Math.min(1, u * 1.05)) * (0.6 + 0.4 * ru()); modal(a, body.map((f) => f * (1 + 0.03 * rn())), body.map((_, k) => 0.012 / (k + 1)), body.map((_, k) => amp * e / (k + 1.3)), t0 + t); t += (1 + 0.25 * rn()) / (f0 + (f1 - f0) * u); } };
export const click = (a, f, amp = 1, t0 = 0, dec = 0.01) => { modal(a, [f, f * 1.83, f * 2.9], [dec, dec * 0.7, dec * 0.4], [amp * 0.6, amp * 0.4, amp * 0.2], t0); noise(a, 0.002, amp * 0.4, 0.7, 0, t0); };
export const wood = (a, f, amp = 1, t0 = 0, dec = 0.035) => { modal(a, [f, f * 1.77, f * 2.9, f * 4.8], [dec, dec * 0.85, dec * 0.6, dec * 0.35], [amp * 0.8, amp * 0.7, amp * 0.4, amp * 0.2], t0); noise(a, 0.004, amp * 0.5, 0.4, 0, t0); };
export const coin = (a, amp = 1, t0 = 0, f = 3300) => { const k = f * (1 + 0.09 * rn()); modal(a, [k, k * 1.52, k * 2.31, k * 3.02], [0.09, 0.06, 0.035, 0.02], [amp * 0.4, amp * 0.45, amp * 0.25, amp * 0.12], t0); noise(a, 0.0015, amp * 0.3, 1, 0, t0); };
export const coins = (a, n, t0, span, amp = 0.5, f = 3300) => { for (let i = 0; i < n; i++) coin(a, amp * ru(0.4, 1), t0 + span * (i + ru(-0.4, 0.4)) / n, f * ru(0.8, 1.25)); };
export const chip = (a, amp = 1, t0 = 0) => { const f = 2350 * (1 + 0.07 * rn()); modal(a, [f, f * 1.62, f * 2.4], [0.014, 0.01, 0.006], [amp * 0.6, amp * 0.45, amp * 0.2], t0); noise(a, 0.003, amp * 0.35, 0.8, 0.1, t0); };
export const chips = (a, n, t0, span, amp = 0.6) => { for (let i = 0; i < n; i++) chip(a, amp * ru(0.5, 1), t0 + span * (i + ru(-0.3, 0.3)) / n); };
export const paper = (a, t0, dur, amp = 1, f = 3200) => { sweep(a, f * 0.6, f * 1.5, 0.9, t0, dur, amp); for (let i = 0; i < dur * 60; i++) noise(a, 0.002, amp * 0.25 * ru(), 1, 0.4, t0 + ru(0, dur * 0.9)); };
export const roll = (a, t0, dur, amp = 0.6, up = true) => { for (let t = 0; t < dur; t += 0.034 + 0.004 * rn()) { const u = up ? 0.25 + 0.75 * (t / dur) ** 1.5 : 1; noise(a, 0.03, amp * u, 0.75, 0.12, t0 + t); thump(a, 230, 170, 0.02, amp * 0.35 * u, t0 + t); } };
export const hum = (a, f, amp, t0, dur, f1 = f) => { const i0 = at(t0), n = Math.min(a.length - i0, at(dur)); let p = 0, l = 0; for (let i = 0; i < n; i++) { const u = i / n; p += f * (f1 / f) ** u / SR; const s = 2 * (p % 1) - 1; l += (s - l) * 0.09; a[i0 + i] += l * amp * Math.min(1, u * 20, (1 - u) * 14); } };
// far thunder of stone or a volcano's throat
export const rumble = (a, t0, dur, amp, lp = 0.03, how = (u) => Math.sin(Math.PI * u)) => { let l = 0, l2 = 0; const i0 = at(t0), n = Math.min(a.length - i0, at(dur)); for (let i = 0; i < n; i++) { const t = i / SR; l += (rn() - l) * lp; l2 += (l - l2) * lp * 1.6; a[i0 + i] += (l2 + l * 0.25) * amp * how(i / n) * (1 + 0.5 * Math.sin(t * 23 + Math.sin(t * 7) * 3)); } };
// the times a wheel's pegs go by as it slows: n of them in dur seconds, the last ones far apart
export const slowing = (n, dur, k = 3) => Array.from({ length: n }, (_, i) => dur * (1 - (1 - (i + 0.5) / n) ** (1 / k)));

const saw = (p) => 2 * (p % 1) - 1, held = (f) => (a, m, t0, len, v) => { const i0 = at(t0), rel = 0.07, n = Math.min(a.length - i0, at(len + rel)), g = f(HZ(m)); for (let i = 0; i < n; i++) { const t = i / SR; a[i0 + i] += g(t) * v * Math.min(1, t * 90) * (t > len ? Math.max(0, 1 - (t - len) / rel) : 1); } };
const struck = (r, d, l) => (a, m, t0, len, v) => { const f = HZ(m), k = Math.min(1.6, Math.max(0.5, (300 / f) ** 0.3)); modal(a, r.map((x) => x * f), d.map((x) => x * k), l.map((x) => x * v), t0); };
export const INST = {
  glass: struck([1, 2.32, 4.25, 6.63], [0.75, 0.4, 0.2, 0.1], [1, 0.28, 0.14, 0.07]), bell: struck([1, 2.76, 5.4, 8.93], [0.5, 0.22, 0.1, 0.05], [1, 0.35, 0.18, 0.08]),   // (bell: Mammoth's `bells`)
  bigbell: struck([0.5, 1, 1.19, 1.5, 2, 2.67, 3.01, 4.1], [1.4, 1.1, 0.8, 0.55, 0.6, 0.35, 0.25, 0.15], [0.5, 0.8, 0.45, 0.3, 0.5, 0.25, 0.2, 0.15]),
  toy: struck([1, 3, 5.1], [0.3, 0.1, 0.05], [1, 0.3, 0.14]), mar: struck([1, 3.93, 9.2], [0.2, 0.06, 0.02], [1, 0.3, 0.12]), stone: struck([1, 1.51, 2.14, 2.93, 4.4], [0.5, 0.33, 0.2, 0.12, 0.05], [1, 0.55, 0.4, 0.3, 0.15]),
  pluck: (a, m, t0, len, v) => { const f = HZ(m), L = Math.max(2, Math.round(SR / f)), q = Float32Array.from({ length: L }, rn), i0 = at(t0); let j = 0; for (let i = i0; i < a.length && i < i0 + SR * 1.4; i++) { const x = q[j], w = q[(j + 1) % L]; q[j] = (x + w) * 0.4985; j = (j + 1) % L; a[i] += x * v * 1.3 * Math.exp(-(i - i0) / SR * 1.8); } },
  organ: held((f) => (t) => [1, 2, 3, 4, 8].reduce((s, h, k) => s + Math.sin(TAU * f * h * t) * [0.5, 0.4, 0.16, 0.2, 0.08][k], 0) * 0.8),
  reed: held((f) => (t) => { const tr = 1 + 0.12 * Math.sin(t * 38); return [1, 2, 3, 4, 5].reduce((s, h) => s + (Math.sin(TAU * f * h * t) + Math.sin(TAU * f * 1.006 * h * t)) / h ** 1.25, 0) * 0.27 * tr; }),
  beep: held((f) => (t) => (Math.sin(TAU * f * t) + Math.sin(TAU * 3 * f * t) / 3.4 + Math.sin(TAU * 5 * f * t) / 9) * 0.7), thin: held((f) => (t) => (Math.sin(TAU * f * t) * 0.35 + Math.sin(TAU * f * 2 * t) * 0.4 + Math.sin(TAU * f * 4.02 * t) * 0.25) * Math.exp(-t * 5)),
  brass: (a, m, t0, len, v) => { const f = HZ(m), d = [1, 1.004, 0.996, 0.5], ph = [0, 0.3, 0.6, 0], i0 = at(t0), n = Math.min(a.length - i0, at(len + 0.09)); let l = 0, l2 = 0; for (let i = 0; i < n; i++) { const t = i / SR; let s = 0; for (let k = 0; k < 4; k++) { ph[k] += f * d[k] * (1 + 0.004 * Math.sin(t * 34) * Math.min(1, t * 3)) / SR; s += saw(ph[k]) * (k === 3 ? 0.35 : 0.5); } const c = Math.min(0.75, f * (2 + 7 * Math.min(1, t * 11) * Math.exp(-t * 1.1)) * TAU / SR); l += (s - l) * c; l2 += (l - l2) * c; a[i0 + i] += Math.tanh(l2 * 1.5) * v * Math.min(1, t * 45) * (t > len ? Math.max(0, 1 - (t - len) / 0.09) : 1); } },   // (Mammoth's)
  boing: (a, m, t0, len, v) => { const f = HZ(m), i0 = at(t0), n = Math.min(a.length - i0, at(len + 0.12)); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += f * (1 - 0.3 * Math.exp(-t * 26) + 0.035 * Math.sin(t * 60) * Math.exp(-t * 5)) / SR; a[i0 + i] += Math.tanh(Math.sin(TAU * p) * 1.8 + 0.4 * Math.sin(TAU * 2 * p)) * v * Math.min(1, t * 200) * Math.exp(-t * 6) * Math.min(1, (n - i) / 900); } },
};
// a line of notes: steps over a root ('.' rests), gap seconds apart; '+' together
export const line = (a, inst, root, steps, gap, len = gap * 0.9, v = 0.5, t0 = 0) => steps.split(' ').forEach((s, i) => { if (s !== '.') for (const q of s.split('+')) INST[inst](a, root + +q, t0 + i * gap, len, v); });

// ---- how loud: every sound is brought to the level of its class (the loudest 100 ms as an ear weighs it, dB under full)
export const LEVEL = { tick: -31, soft: -28, hit: -24, tune: -23, win: -21, big: -18, bed: -34 };
const biq = (a, b0, b1, b2, a1, a2) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) { const x = a[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y; } return o; };
export const heard = (a, win = 0.1) => { const k = biq(biq(a, 1.5308, -2.6510, 1.1691, -1.6637, 0.7126), 1, -2, 1, -1.98917, 0.98920), n = at(win), h = n >> 1; let m = 0; for (let i = 0; i < Math.max(1, a.length - h); i += h) { let s = 0; for (let j = i; j < Math.min(a.length, i + n); j++) s += k[j] * k[j]; m = Math.max(m, s / n); } return 10 * Math.log10(m + 1e-12); };
export const PEAK = 0.8;
// a sound's samples. A loop (o.loop) is made a little longer and its tail laid over its beginning: no seam
export function make(name, D) {
  reseed(name); const tail = D.loop ? 0.25 : 0, n = at(D.dur + tail); let a = new Float32Array(n); D.f(a);
  if (D.loop) { const h = at(tail), m = n - h; for (let i = 0; i < h; i++) { const u = i / h; a[i] = a[i] * Math.sqrt(u) + a[m + i] * Math.sqrt(1 - u); } a = a.slice(0, m); }
  else { const e = Math.min(1100, n >> 2); for (let i = 0; i < e; i++) a[n - 1 - i] *= i / e; for (let i = 0; i < 20; i++) a[i] *= i / 20; }
  let p = 0, dc = 0; for (const v of a) dc += v; dc /= a.length; for (let i = 0; i < a.length; i++) { if (D.loop) a[i] -= dc; p = Math.max(p, Math.abs(a[i])); }
  const g = Math.min(10 ** ((LEVEL[D.cls] - heard(a)) / 20), PEAK / Math.max(1e-6, p)); for (let i = 0; i < a.length; i++) a[i] *= g; return a;
}
// one entry of a list. o: loop, by (that many stops end it), max (s it may run at most), steps (half tones it goes up by from one call to the next), ladder (the call says which: o.note), far (m), crowd (heard over and over: quieter still when the crowd plays), dry
export const d = (cls, dur, f, o) => ({ cls, dur, f, ...o });
