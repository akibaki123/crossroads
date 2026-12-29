// PLINKO, how a ball falls: a ball of 15 cm between real pins, its own weight, its own knocks. Nothing is steered. The slot is rolled before; here are kept, for every slot, throws that ended there by themselves (SEEDS, found by test/plinko-throws.mjs),
// and one of them is let go: the same seed is the same fall on every page (only + - * / and roots in it). Metres, x to the right from the middle, y DOWN from the first row of pins; seconds. Pure.
import { chance } from '../roulette-kit/run.js';
import { SEEDS } from './throws.js';
export const ROWS = 12, SX = 0.35, SY = 0.295, PIN = 0.03, BALL = 0.076, FROM = -0.42, LIP = (ROWS - 1) * SY + 0.2, FLOOR = LIP + 0.44;   // pins 3, 4 .. 14 in a row; where the ball is let go; the slots' walls begin; their floor
export const slotX = (s) => (s - 6) * SX, pinX = (r, k) => (k - (r + 2) / 2) * SX;
const H = 1 / 960, G = 9.2, KNOCK = 0.47, RUB = 0.1, REC = 8;
export function fall(seed, keep = true) { // -> { P: x y 120 times a second, slot, hits: [[t, row, k, how hard]], t: when it is in its slot, rest } or null: it fell out of the pins
  const rnd = chance(seed); let x = (rnd() - 0.5) * 0.12, y = FROM, vx = (rnd() - 0.5) * 0.5, vy = 0.2, last = -1, lastT = -1, inAt = 0, slot = -1, rows = 0; const P = keep ? [] : null, hits = [], R = PIN + BALL;
  const knock = (px, py, rr, e, t, row, k) => { const dx = x - px, dy = y - py, d2 = dx * dx + dy * dy; if (d2 >= rr * rr || d2 < 1e-12) return; const d = Math.sqrt(d2), nx = dx / d, ny = dy / d; x = px + nx * rr; y = py + ny * rr; const vn = vx * nx + vy * ny; if (vn >= 0) return; const hard = -vn, c = hard > 0.25 ? e : 0, tx = vx - vn * nx, ty = vy - vn * ny; vx = tx * (1 - RUB) + nx * hard * c; vy = ty * (1 - RUB) + ny * hard * c;
    if (row >= 0) { const id = row * 20 + k; if (hard > 0.2 && (id !== last || t - lastT > 0.09)) { hits.push([Math.round(t * 1e4) / 1e4, row, k, hard]); last = id; lastT = t; rows |= 1 << row; } } };
  for (let i = 0; i < 960 * 8; i++) {
    const t = i * H; if (P && i % REC === 0) P.push(x, y); vy += G * H; const v = Math.sqrt(vx * vx + vy * vy), q = 1 - 0.05 * v * H; vx *= q; vy *= q; x += vx * H; y += vy * H;
    if (y < LIP - 0.05) { const r0 = Math.floor(y / SY + 0.5); if (r0 >= 0 && r0 < ROWS) { const k = Math.floor(x / SX + (r0 + 2) / 2 + 0.5); if (k < 0 || k > r0 + 2) { if (Math.abs(x) > ((r0 + 2) / 2) * SX + 0.05) return null; } else knock(pinX(r0, k), r0 * SY, R, KNOCK, t, r0, k); } }
    else { const j = Math.floor(x / SX + 7), wx = (j - 6.5) * SX; if (j < 0 || j > 13) return null; if (y < LIP) knock(wx, LIP, 0.014 + BALL, 0.4, t, -1, j); else { if (slot < 0) { slot = Math.floor(x / SX + 6.5); inAt = t; } const l = (slot - 6.5) * SX + 0.014 + BALL, r = (slot - 5.5) * SX - 0.014 - BALL; if (x < l) { x = l; vx = -vx * 0.4; } if (x > r) { x = r; vx = -vx * 0.4; } if (y > FLOOR - BALL) { y = FLOOR - BALL; if (t - inAt > 0.75) { if (P) P.push(x, y); let n = 0; for (let b = 0; b < ROWS; b++) n += (rows >> b) & 1; return { P, slot, hits, t: inAt, rest: t, rows: n }; } vy = vy > 0.5 ? -vy * 0.34 : 0; } } }
  } return null;
}
export const good = (R) => !!R && R.t > 1.9 && R.t < 4.4 && R.rows >= 9;
const kept = new Map();
export function throwTo(slot, w) { // w 0..1 picks one of the throws that end in this slot; the right half is the left one in a mirror
  const m = slot > 6, L = SEEDS[m ? 12 - slot : slot], seed = L[Math.min(L.length - 1, Math.floor(w * L.length))], key = seed + (m ? 'm' : ''); if (kept.has(key)) return kept.get(key); const flip = m || (slot === 6 && (Math.floor(w * L.length * 2) & 1)), F = fall(seed), R = !flip ? F : { ...F, slot: 12 - F.slot, P: F.P.map((v, i) => (i & 1 ? v : -v)), hits: F.hits.map(([t, r, k, h]) => [t, r, r + 2 - k, h]) };
  if (slot !== 6) { if (kept.size > 200) kept.delete(kept.keys().next().value); kept.set(key, R); } return R;
}
export function ballAt(R, t, o) { const f = Math.max(0, t * 120), n = R.P.length / 2, i = Math.min(n - 1, Math.floor(f)), j = Math.min(n - 1, i + 1), u = i === j ? 0 : f - i; o[0] = R.P[i * 2] + (R.P[j * 2] - R.P[i * 2]) * u; o[1] = R.P[i * 2 + 1] + (R.P[j * 2 + 1] - R.P[i * 2 + 1]) * u; return o; }
