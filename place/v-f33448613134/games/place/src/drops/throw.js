// A COIN THROWN (his 2 Jan 02:00: "people might hit others with coins in face or throw at girl or whatnot. current coin drop is ahh"). Pure: no page, no three.js. He who throws works its whole way out, once: out of his hand in an arc to where his dot is,
// off walls, tables and people, ringing, a roll on its edge, and it lies where somebody on hands and knees gets to it. The way goes along with the coin (rule.js `f`), and every page plays the same one: nobody sees it hit anybody else, or lie anywhere else.
//   the way: knots one after another, five numbers each: [s since it left the hand, x, y, z, what it meets there]; between two of them it flies as things fall, or rolls. MEETS: what; + ROLL: from there on it rolls
//   W, the place it flies in: { floor(x, z, y) -> { y, wet } | null the floor under somebody at y, top(x, z, y) -> the highest table or machine under y there, or null, side(p, y, r) -> p { x, z } is moved out of what stands there and goes higher than y; true: there was something,
//      roof(x, z) -> the ceiling's height, lie(x, z, y) -> he who crawls can get it there }
export const MEETS = { HAND: 0, FLOOR: 1, WALL: 2, TABLE: 3, FACE: 4, NAPE: 5, BODY: 6, SEA: 7 }, ROLL = 10, MOST = 26;   // (MOST: knots to a way)
export const ARM = { HOLD: 0.17, FAR: 26, LOW: 6, UP: 0.85, TOP: 18, G: 9.8, OFF: 0.006, NEXT: 0.3, LATE: 7 };   // s: G held so long is a throw, shorter a drop; m he can aim; m/s: LOW + UP for every metre, never over TOP; OFF: how far beside the dot (rad); s between two throws; LATE: no way is longer
const hyp = Math.hypot, r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), PI = Math.PI;
const q = { x: 0, z: 0 };
// is something at this spot of the place, and which way is out of it
function wall(W, x, y, z, r, n) {
  q.x = x; q.z = z; if (W.side(q, y, r)) { let dx = q.x - x, dz = q.z - z, d = hyp(dx, dz); if (d < 1e-4) { dx = dz = 0; for (let i = 0; i < 16; i++) { const a = i * PI / 8, s = Math.sin(a), c = Math.cos(a); q.x = x + s * 0.12; q.z = z + c * 0.12; const f = W.floor(q.x, q.z, y); if (!W.side(q, y, r) && f && f.y < y + 0.06) { dx += s; dz += c; } } d = hyp(dx, dz); } if (d < 1e-4) { n[0] = n[1] = 0; return true; } n[0] = dx / d; n[1] = dz / d; return true; }
  const f = W.floor(x, z, y); if (f && f.y < y + 0.06) return false;
  let dx = 0, dz = 0; for (let i = 0; i < 16; i++) { const a = i * PI / 8, s = Math.sin(a), c = Math.cos(a), g = W.floor(x + s * 0.12, z + c * 0.12, y); if (g && g.y < y + 0.06) { dx += s; dz += c; } } const d = hyp(dx, dz) || 1; n[0] = dx / d; n[1] = dz / d; return true;
}
// where his look ends: a wall, a table, the floor, somebody. eye: { x y z yaw pitch } -> { x, y, z, d, who }
export function aimed(W, eye, people = []) {
  const cp = Math.cos(eye.pitch), fx = Math.sin(eye.yaw) * cp, fy = Math.sin(eye.pitch), fz = Math.cos(eye.yaw) * cp, n = [0, 0]; let d = 0.3; const P = [eye.x, eye.y, eye.z], o = { who: null };
  for (; d < ARM.FAR; d += 0.05) {
    const x = eye.x + fx * d, y = eye.y + fy * d, z = eye.z + fz * d, t = W.top(x, z, P[1]); if (y > W.roof(x, z) || (t != null && y < t)) break; const f = W.floor(x, z, P[1]); if (f && y < f.y && P[1] >= f.y - 0.01) break; if (wall(W, x, y, z, 0.01, n)) break;
    const h = people.length && struck(P, [x, y, z], people, 0.02); if (h) { o.who = h; return { x: h.x, y: h.y, z: h.z, d, who: h }; } P[0] = x; P[1] = y; P[2] = z;
  }
  return Object.assign(o, { x: P[0], y: P[1], z: P[2], d });
}
// how it has to leave the hand to come there: the flat one of the two arcs. a, b: [x y z]
export function launch(a, b, rnd = Math.random, more = 1) {
  const dx = b[0] - a[0], dz = b[2] - a[2], h = hyp(dx, dz), dy = b[1] - a[1], d = hyp(h, dy), g = ARM.G; let v = clamp(ARM.LOW + ARM.UP * d, ARM.LOW, ARM.TOP) * more; const least = Math.sqrt(g * (dy + d)) * 1.03; if (v < least) v = least;
  let up; if (h < 0.05) up = dy > 0 ? PI / 2 : -PI / 2; else { const k = v ** 4 - g * (g * h * h + 2 * dy * v * v); up = Math.atan2(v * v - Math.sqrt(Math.max(0, k)), g * h); }
  up += (rnd() * 2 - 1) * ARM.OFF; const yaw = Math.atan2(dx, dz) + (rnd() * 2 - 1) * ARM.OFF; return [Math.sin(yaw) * Math.cos(up) * v, Math.sin(up) * v, Math.cos(yaw) * Math.cos(up) * v];
}
// who is hit on the way from p to u: people [{ who, h: [x y z] his head, hr, a, b: [x y z] the two ends of his trunk, r, yaw }] -> { who, part, n, x, y, z, k: how far on the way } or null
export function struck(p, u, people, r = 0.045) {
  let best = null; const dx = u[0] - p[0], dy = u[1] - p[1], dz = u[2] - p[2], L2 = dx * dx + dy * dy + dz * dz || 1e-9;
  for (const o of people) {
    const mx = (p[0] + u[0]) / 2 - o.h[0], mz = (p[2] + u[2]) / 2 - o.h[2]; if (mx * mx + mz * mz > 4) continue;
    for (let j = 0; j < 2; j++) { // (his head, then his trunk: three balls on it)
      const B = j ? 4 : 1, R = (j ? o.r : o.hr) + r; for (let i = 0; i < B; i++) {
        const w = i / 3, cx = j ? o.a[0] + (o.b[0] - o.a[0]) * w : o.h[0], cy = j ? o.a[1] + (o.b[1] - o.a[1]) * w : o.h[1], cz = j ? o.a[2] + (o.b[2] - o.a[2]) * w : o.h[2], ex = p[0] - cx, ey = p[1] - cy, ez = p[2] - cz, b = ex * dx + ey * dy + ez * dz, c = ex * ex + ey * ey + ez * ez - R * R; if (c < 0 && b > 0) continue; const D = b * b - L2 * c; if (D < 0) continue; const k = c < 0 ? 0 : (-b - Math.sqrt(D)) / L2; if (k < 0 || k > 1 || (best && k >= best.k)) continue;
        const x = p[0] + dx * k, y = p[1] + dy * k, z = p[2] + dz * k, n = [(x - cx) / R, (y - cy) / R, (z - cz) / R]; best = { who: o.who, k, n, x, y, z, part: j ? MEETS.BODY : n[0] * Math.sin(o.yaw) + n[2] * Math.cos(o.yaw) > 0.12 ? MEETS.FACE : MEETS.NAPE };
      } }
  } return best;
}
// its speed after somebody
export function off(v, n, rnd = Math.random) { const d = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], k = 0.34, o = [0, 1, 2].map((i) => (v[i] - 1.55 * Math.min(0, d) * n[i]) * k); o[1] = Math.max(o[1], 0) + 1.1 + rnd() * 0.5; o[0] += (rnd() - 0.5) * 0.9; o[2] += (rnd() - 0.5) * 0.9; return o; }
// THE WAY from a with speed v; home: where it may lie if nothing else will do (at his feet); t0: s it has been in the air already, before: the knots up to now
export function way(W, a, v, home, rnd = Math.random, t0 = 0, before = [], meets = MEETS.HAND) {
  const K = before.slice(), G = ARM.G, n = [0, 0], R = 0.03, B = before.length / 5; let t = t0, x = a[0], y = a[1], z = a[2], [vx, vy, vz] = v, curl = (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.9), hops = 0, rest = null, count = () => K.length / 5;
  const knot = (c) => { K.push(r2(t), r2(x), r2(y), r2(z), c); }, surf = (X, Z, Y) => { const f = W.floor(X, Z, Y), s = W.top(X, Z, Y + 0.03); return s != null && (!f || s > f.y) ? [s, MEETS.TABLE, f] : f ? [f.y, f.wet ? MEETS.SEA : MEETS.FLOOR, f] : null; };
  knot(meets); let roll = false, seen = 0, fresh = 4, edge = null;
  while (t - t0 < ARM.LATE - 1.4 && !rest && count() - B < 15) {
    if (!roll) { // in the air: until it meets something, straight out of the knot before
      const T0 = t, X = x, Y = y, Z = z; let hit = 0, px = x, py = y, pz = z; const h = 0.035 / Math.max(3, hyp(vx, vy, vz) + 2);
      for (let u = h; ; u += h) {
        t = T0 + u; x = X + vx * u; z = Z + vz * u; y = Y + vy * u - G * u * u / 2; const fall = vy - G * u; if (u > 5) { hit = 9; break; }
        const s = surf(x, z, py); if (s && y <= s[0] && py >= s[0] - 0.05) { x = px + (x - px) * 0.5; z = pz + (z - pz) * 0.5; y = s[0]; hit = s[1]; vy = fall; break; }
        if (y > W.roof(x, z)) { const over = W.roof(px, pz) > py + 0.06; x = px; y = py; z = pz; if (over) { vx *= -0.45; vz *= -0.45; vy = fall * 0.8; } else vy = -Math.abs(fall) * 0.4;   /* (over a door it is a wall) */ hit = MEETS.WALL; break; }
        if (wall(W, x, y, z, R, n)) { if (fresh && u < h * 2.5) { fresh--; q.x = X; q.z = Z; if (W.side(q, Y, R)) { x = q.x; z = q.z; y = Y; hit = 8; break; } } x = px + n[0] * 0.012; y = py; z = pz + n[1] * 0.012; vy = fall; hit = MEETS.WALL; const d = vx * n[0] + vz * n[1]; if (!n[0] && !n[1]) { vx *= -0.3; vz *= -0.3; } else if (d < 0) { vx = (vx - 1.5 * d * n[0]) * 0.72; vz = (vz - 1.5 * d * n[1]) * 0.72; } else { vx += n[0] * 0.3; vz += n[1] * 0.3; } vy *= 0.8; break; }
        px = x; py = y; pz = z;
      }
      if (hit === 9) break; if (hit === 8) { t = T0; K[K.length - 4] = r2(x); K[K.length - 2] = r2(z); continue; } if (hit === MEETS.WALL) { knot(hit); if (++hops > 9) break; continue; }
      if (hit === MEETS.SEA) { knot(hit); rest = 'sea'; break; }
      const hard = -vy; if (hard > 0.9 && hops < 8) { vy = hard * (hard > 4 ? 0.36 : 0.42); vx *= 0.68; vz *= 0.68; const s = W.floor(x, z, y); if (s && s.slide) { vx += s.slide[0] * 1.2; vz += s.slide[1] * 1.2; } const a0 = (rnd() - 0.5) * 0.7, c = Math.cos(a0), k = Math.sin(a0), w = vx; vx = vx * c + vz * k; vz = vz * c - w * k; hops++; knot(hit); continue; }
      roll = true; seen = 0; vx *= 0.8; vz *= 0.8; knot(hit + ROLL); continue;
    }
    // on its edge over the floor, in a bend that tightens; off a table over the nearest edge
    const h = 1 / 90, high = surf(x, z, y + 0.05), on = high && high[1] === MEETS.TABLE && (!high[2] || high[0] - high[2].y > 0.2); let s = hyp(vx, vz); t += h; seen += h;
    if (on) { let b = null; if (edge && --edge.n > 0) b = edge.b; else for (let i = 0; i < 20; i++) { const an = i * PI / 10, sn = Math.sin(an), cs = Math.cos(an); for (let d = 0.06; d < 2.6; d += 0.06) { const f = surf(x + sn * d, z + cs * d, y + 0.05); if (!f) break; q.x = x + sn * d; q.z = z + cs * d; if (W.side(q, y + 0.05, 0.02)) break; if (f[0] < y - 0.15) { if (!b || d < b[0]) b = [d, sn, cs]; break; } } } if (!edge || edge.n <= 0) edge = { n: 12, b }; if (!b) break; const k = Math.min(1, h * 9); vx += (b[1] * 0.85 - vx) * k; vz += (b[2] * 0.85 - vz) * k; } else { const w = curl * h * (0.6 + 1.5 / (s + 0.25)), c = Math.cos(w), k = Math.sin(w), o = vx; vx = vx * c + vz * k; vz = vz * c - o * k; const l = Math.max(0, s - (0.75 + 0.25 * s) * h) / (s || 1); vx *= l; vz *= l; }
    const nx = x + vx * h, nz = z + vz * h, f = surf(nx, nz, y + 0.05); if (f && f[0] <= y + 0.04 && !wall(W, nx, y + 0.07, nz, R, n)) { x = nx; z = nz; if (f[0] < y - 0.05) { knot(f[1] === MEETS.SEA ? MEETS.FLOOR : on ? MEETS.TABLE : MEETS.FLOOR); roll = false; vy = 0; if (on) { const l = hyp(vx, vz) || 1; x += vx / l * 0.03; z += vz / l * 0.03; } hops = Math.min(hops, 6); continue; } y = f[0]; } else { const d = vx * n[0] + vz * n[1]; if (d < 0) { vx -= 1.6 * d * n[0]; vz -= 1.6 * d * n[1]; } else { vx *= -0.5; vz *= -0.5; } knot((on ? MEETS.TABLE : MEETS.FLOOR) + ROLL); seen = 0; }
    s = hyp(vx, vz); if (s < 0.14 && !on) { rest = 'floor'; break; } if (seen > 0.3) { knot((on ? MEETS.TABLE : MEETS.FLOOR) + ROLL); seen = 0; }
  }
  if (!rest && roll) { const f = surf(x, z, y + 0.05); if (f && f[1] === MEETS.FLOOR) rest = 'floor'; }
  // where it lies somebody has to get to it: else it rolls on to the nearest spot where one does; out of the sea, or from where nobody gets at all, it comes back to him
  const last = (c) => { x = r2(x); z = r2(z); { const g = W.floor(x, z, y + 0.05); if (g && !g.wet && Math.abs(g.y - y) < 0.25) y = g.y; } knot(c); return { f: K, b: [r2(x), r2(y), r2(z)], t: r2(t) }; };
  if (rest === 'floor') {
    const f = W.floor(x, z, y + 0.05); if (f) { y = f.y; if (W.lie(x, z, y)) return last(MEETS.FLOOR); } 
    for (let d = 0.1; d < 2.3; d += 0.11) for (let i = 0; i < 18; i++) { const an = i * PI / 9 + d, X = x + Math.sin(an) * d, Z = z + Math.cos(an) * d, g = W.floor(X, Z, y + 0.05); if (!g || g.wet || Math.abs(g.y - y) > 0.03) continue; let ok = true; for (let k = 0.08; ok && k < d; k += 0.08) { q.x = x + Math.sin(an) * k; q.z = z + Math.cos(an) * k; const e = W.floor(q.x, q.z, y + 0.05); ok = !!e && Math.abs(e.y - y) < 0.03; } if (!ok || !W.lie(X, Z, g.y)) continue; if (K[K.length - 1] < ROLL || K[K.length - 5] < t) knot(MEETS.FLOOR + ROLL); else K[K.length - 1] = MEETS.FLOOR + ROLL; t += 0.35 + d * 0.55; x = X; z = Z; y = g.y; return last(MEETS.FLOOR); }
  }
  // (`SEA`: it isn't seen on the way from that knot to the next; then it hops out to where it lies)
  if (K[K.length - 1] !== MEETS.SEA) knot(MEETS.SEA); t += 1.1; const d = hyp(x - home[0], z - home[2]) || 1, k = Math.min(0.8, d * 0.5) / d; x = home[0] + (x - home[0]) * k; z = home[2] + (z - home[2]) * k; y = home[1] + 0.02; knot(MEETS.FLOOR); t += 0.62; [x, y, z] = home; return last(MEETS.FLOOR);
}
// THE WHOLE THROW: he { x y z yaw pitch } his feet and his look, eye: his eyes, a: his hand, people: who stands about. The arc that comes nearest to his dot, a harder and flatter one where the first meets something on the way -> { f, b, t, aim }
export function thrown(W, eye, a, home, people = [], rnd = Math.random) {
  const aim = aimed(W, eye, people), to = [aim.x, aim.y, aim.z]; { const n = [0, 0], d = hyp(a[0] - eye.x, a[2] - eye.z), P = a; for (let k = 1; k >= 0; k -= 0.25) { a = [eye.x + (P[0] - eye.x) * k, eye.y + (P[1] - eye.y) * k, eye.z + (P[2] - eye.z) * k].map(r2); let ok = true; for (let u = 0.05; ok && u <= k * d + 0.06; u += 0.05) { const w = Math.min(k, u / (d || 1)); ok = !wall(W, eye.x + (P[0] - eye.x) * w, eye.y + (P[1] - eye.y) * w, eye.z + (P[2] - eye.z) * w, 0.03, n); } if (ok) break; } }   // (never out of a hand that is in the wall)
  let best = null; const t0 = performance.now(); for (const more of [1, 1.3, 1.7]) { if (best && performance.now() - t0 > 7) break;   /* (never a stutter for a better arc) */ const w = way(W, a, launch(a, to, rnd, more), home, rnd); let d = 1e9; { const o = {}, T = Math.min(w.t, 3); for (let s = 0; s < T; s += 0.03) { along(w.f, s, o); if (o.i > 1) break; d = Math.min(d, hyp(o.x - to[0], o.y - to[1], o.z - to[2])); } } if (!best || d < best.d - 0.15) best = { ...w, d }; if (best.d < 0.35) break; }
  return { f: best.f, b: best.b, t: best.t, a: best.f.slice(1, 4), aim };
}
// where it is s after it left the hand: o { x, y, z, i: which knot is behind it, roll, hid, v: how fast over the floor }
export function along(f, s, o) {
  const N = f.length / 5; let i = 0; while (i < N - 2 && f[(i + 1) * 5] <= s) i++; const A = i * 5, B = A + 5, T = Math.max(1e-3, f[B] - f[A]), u = clamp((s - f[A]) / T, 0, 1), c = f[A + 4]; o.i = s >= f[B] ? i + 1 : i; o.roll = c >= ROLL; o.hid = c === MEETS.SEA && u < 1; o.v = hyp(f[B + 1] - f[A + 1], f[B + 3] - f[A + 3]) / T; o.u = u;
  if (!o.roll) { o.x = f[A + 1] + (f[B + 1] - f[A + 1]) * u; o.z = f[A + 3] + (f[B + 3] - f[A + 3]) * u; o.y = f[A + 2] + (f[B + 2] - f[A + 2]) * u + ARM.G / 2 * T * T * u * (1 - u); return o; }
  const prev = i > 0 && f[A - 1] >= ROLL ? A - 5 : A, next = B + 5 < f.length && f[B + 4] >= ROLL ? B + 5 : B, h = (k) => { const m0 = (f[B + k] - f[prev + k]) / Math.max(1e-3, f[B] - f[prev]) * T, m1 = next === B ? (f[B + 4] >= ROLL ? f[B + k] - f[A + k] : 0) : (f[next + k] - f[A + k]) / Math.max(1e-3, f[next] - f[A]) * T, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * f[A + k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * f[B + k] + (u3 - u2) * m1; };
  o.x = h(1); o.z = h(3); o.y = f[A + 2] + (f[B + 2] - f[A + 2]) * u; return o;
}
export const lasts = (f) => f[f.length - 5];
// its speed at s (for what it hits)
export function speed(f, s) { let i = 0; const N = f.length / 5; while (i < N - 2 && f[(i + 1) * 5] <= s) i++; const A = i * 5, B = A + 5, T = Math.max(1e-3, f[B] - f[A]), u = clamp(s - f[A], 0, T); return [(f[B + 1] - f[A + 1]) / T, (f[B + 2] - f[A + 2]) / T + (f[A + 4] >= ROLL ? 0 : ARM.G / 2 * (T - 2 * u)), (f[B + 3] - f[A + 3]) / T]; }
// the knots behind it at s
export function upTo(f, s) { let i = 0; const N = f.length / 5; while (i < N && f[i * 5] <= s) i++; return f.slice(0, Math.max(1, i) * 5); }
// a way somebody sent: is it one, from a to b
export function good(f, a, b) {
  if (!Array.isArray(f) || f.length % 5 || f.length < 10 || f.length > MOST * 5 + 15 || !f.every(Number.isFinite)) return null; const N = f.length; if (f[0] !== 0 || f[N - 5] > ARM.LATE * 2) return null;
  for (let i = 0; i < N; i += 5) { if (i && f[i] < f[i - 5]) return null; if (hyp(f[i + 1] - a[0], f[i + 2] - a[1], f[i + 3] - a[2]) > 70) return null; const c = f[i + 4]; if (c !== Math.round(c) || c < 0 || c >= ROLL * 2) return null; }
  if (hyp(f[N - 4] - b[0], f[N - 3] - b[1], f[N - 2] - b[2]) > 0.03 || hyp(f[1] - a[0], f[2] - a[1], f[3] - a[2]) > 0.03) return null; return f.map(r2);
}
