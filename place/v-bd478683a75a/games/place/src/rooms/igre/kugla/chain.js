// THE ZOOM AS NUMBERS (pure: no page, no three.js; check.mjs kugla). Which worlds, one inside the other; how big each is; how far out he has been pulled at a moment; which pictures (tiles) that takes.
// Everything is in one unit: the first world's edge is a circle of radius 1. R[i]: the radius of world i's edge. `s`: how many of those units half the picture's width has now; it only ever grows.
import { WORLDS } from './worlds.js';
export const ZOOM = {
  START: 0.62,        // half the picture's width at the first moment: inside the first world
  SEC: 8.4,           // s: from the smoke opening to the snap
  IN: 1.0, OUT: 0.55, // s: getting up to speed, slowing down before the snap (the only two places where the speed isn't the same)
  SLOW: 0.3,          // how much of the speed is left at the snap
  CORE: 0.13,         // the innermost tile's half width; each further one is twice as wide
  FILL: 0.985,        // the ball's glass: this much of the last world's radius is in it
  BACK: 2.05,         // m: how far behind the ball his eyes are at the snap
  LEAN: 0.2,          // m: from the ball's middle, when it fills the whole picture
};
// the worlds go in twos and ones that belong together; the first evening's chain is this one, later ones are drawn from all of them, the strangest always at the end
const FIRST = ['oko', 'brava', 'gljiva', 'lampa', 'solja', 'ploca', 'mrak', 'glava'];
const SETS = [['oko', 'brava'], ['gljiva'], ['lampa', 'solja'], ['ploca', 'mrak'], ['fliper']], LAST = [['glava'], ['karte', 'glava'], ['karte', 'fliper', 'glava'], ['karte']];
// n: how many times this page has looked into it; R(): 0..1. The middle worlds, seven to eight of them
export function pick(n, R = Math.random) {
  if (!n) return FIRST.slice(); for (let go = 0; go < 60; go++) { const L = SETS.map((s) => [R(), s]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), end = LAST[(R() * LAST.length) | 0], out = []; for (const s of L) if (!s.some((w) => end.includes(w)) && out.length + s.length + end.length <= 8) out.push(...s); out.push(...end); if (out.length >= 7 && out[0] !== 'mrak') return out; } return FIRST.slice();
}
// the whole zoom of a list of middle worlds
export function chain(mid) {
  const ids = ['srce', ...mid, 'dim'], R = [1]; for (let i = 1; i < ids.length; i++) R.push(R[i - 1] / WORLDS[ids[i]].h); const ball = R[R.length - 1] * ZOOM.FILL, H = [ZOOM.CORE]; while (H[H.length - 1] < ball * 1.12) H.push(H[H.length - 1] * 2); return { ids, R, ball, H, n: H.length };
}
// how much of the ball's radius half the picture is, seen from d metres off its middle (r: its radius; w: the tangent of half the picture's width): 1 / that is how big it stands in the picture
export const sizeAt = (d, r, w) => Math.tan(Math.asin(Math.min(0.999, r / d))) / w, distFor = (q, r, w) => r / Math.sin(Math.atan(q * w));
// the pull: x(t) 0..1, straight in the middle (the same share larger every second), eased at its two ends
const area = (T, a, b, e) => T - a / 2 - b * (1 - e) / 2;
export function pull(t, Z = ZOOM) { const T = Z.SEC, a = Z.IN, b = Z.OUT, e = Z.SLOW, A = area(T, a, b, e); t = Math.max(0, Math.min(T, t)); if (t < a) { const u = t / a; return a * (u * u * u - u * u * u * u / 2) / A; } const m = t - a / 2; if (t <= T - b) return m / A; const u = (t - (T - b)) / b; return (T - b - a / 2 + b * (u - (1 - e) * (u * u * u - u * u * u * u / 2))) / A; }
// how wide his eye is (the picture's height in degrees) while the ball stands q half widths big in it: narrow while the glass fills it, or the camera would stand in the glass
export const FOV = { NEAR: 40, FAR: 54 };
export const eyeAt = (q, diag, near = FOV.NEAR) => { const k = Math.max(0, Math.min(1, 1 - (q - 0.1) / (diag - 0.1))); return near + (FOV.FAR - near) * k * k * (3 - 2 * k); };
// log2 of s at moment t. w as above; r the ball's radius: the last s is where the ball stands BACK metres off
export function depth(C, t, r, w, Z = ZOOM) { const a = Math.log2(Z.START), b = Math.log2(C.ball / sizeAt(Z.BACK, r, w)); return a + (b - a) * pull(t, Z); }
// from which moment the ball no longer fills the picture (diag: its corner, in half widths)
export const outAt = (C, L, diag) => C.ball / 2 ** L < diag;
// which worlds show in the middle at a moment: the check's and the tools'
export const worldAt = (C, L) => { const s = 2 ** L * 0.56; for (let i = 0; i < C.R.length; i++) if (C.R[i] > s) return i; return C.R.length; };
export const OPEN = [0.0, 0.75];   // s: the smoke parts
