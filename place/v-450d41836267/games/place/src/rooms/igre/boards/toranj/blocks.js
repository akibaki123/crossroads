// TORANJ, the blocks: sizes, how every tower's blocks differ by tenths of a millimetre (that is what makes some loose and some tight), the tower as it stands new, and a tower as a short
// string. The tower's own metres: its middle at 0 0, y 0 the table's top, its sides along x and z. Pure; the same on every page.
export const L = 0.099, W = 0.033, H = 0.02, STOREYS = 18, N = STOREYS * 3;
export const VARY = { h: 0.00034, w: 0.0005, l: 0.0006 };   // how much smaller a block may be than its size
export const rndOf = (seed) => { let s = (Math.imul((seed | 0) ^ 0x5bd1e995, 0x9e3779b1) >>> 0) || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// the sizes of a tower's blocks: [half its length, half its height, half its width]; a block lies along its own z
export function sizesOf(seed) { const X = rndOf(seed); return Array.from({ length: N }, () => [(L - X() * VARY.l) / 2, (H - X() * VARY.h) / 2, (W - 0.0001 - X() * VARY.w) / 2]); }
// where they stand when it is new: [x, y, z, qx, qy, qz, qw] each. Odd storeys lie across: a quarter turn
const S2 = Math.SQRT1_2;
export function fresh(seed) {
  const X = rndOf(seed + 77), Z = sizesOf(seed), out = []; let y = 0;
  for (let k = 0; k < STOREYS; k++) { let top = 0; for (let i = 0; i < 3; i++) { const h = Z[k * 3 + i][1], o = (i - 1) * W, e = (X() - 0.5) * 0.0006, a = (X() - 0.5) * 0.004; top = Math.max(top, h * 2); const c = Math.cos(a / 2), s = Math.sin(a / 2); out.push(k % 2 ? [e, y + h, o, 0, S2 * (c + s), 0, S2 * (c - s)] : [o, y + h, e, 0, s, 0, c]); } y += top; }
  return out;
}
// --- a tower as a string: 16 characters a block. x z to a 40th of a millimetre within 0.8 m, y the same up from -0.6; what lies further off is at the edge
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', IX = Object.fromEntries([...A].map((c, i) => [c, i])), Q = 0.000025, put = (v, n) => { let s = ''; for (let i = 0; i < n; i++) { s = A[v & 63] + s; v = Math.floor(v / 64); } return s; }, get = (s, i, n) => { let v = 0; for (let k = 0; k < n; k++) { const q = IX[s[i + k]]; if (q === undefined) return 0; v = v * 64 + q; } return v; }, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function pack(P) {
  let s = ''; for (const p of P) { for (let k = 0; k < 3; k++) s += put(clamp(Math.round((p[k] + (k === 1 ? 0.6 : 3.2)) / Q), 0, 262143), 3); let m = 0; for (let k = 1; k < 4; k++) if (Math.abs(p[3 + k]) > Math.abs(p[3 + m])) m = k; const g = p[3 + m] < 0 ? -1 : 1; let v = m; const o = []; for (let k = 0; k < 4; k++) if (k !== m) o.push(clamp(Math.round((p[3 + k] * g / Math.SQRT1_2 + 1) * 4095.5), 0, 8191)); v = (((v * 8192 + o[0]) * 8192 + o[1]) * 8192 + o[2]); s += put(v, 7); } return s; }
export const CHARS = 16;
export function unpack(s) {
  if (typeof s !== 'string' || s.length !== N * CHARS) return null; const out = []; for (let b = 0; b < N; b++) { const i = b * CHARS, p = [get(s, i, 3) * Q - 3.2, get(s, i + 3, 3) * Q - 0.6, get(s, i + 6, 3) * Q - 3.2, 0, 0, 0, 0]; let v = get(s, i + 9, 7); const o = []; for (let k = 0; k < 3; k++) { o.unshift((v % 8192) / 4095.5 - 1); v = Math.floor(v / 8192); } const m = v & 3; let j = 0, q = 0; for (let k = 0; k < 4; k++) if (k !== m) { const a = o[j++] * Math.SQRT1_2; p[3 + k] = a; q += a * a; } p[3 + m] = Math.sqrt(Math.max(0, 1 - q)); out.push(p); } return out; }
// --- how it stands: the storeys from the poses, whatever has been taken and laid. A storey is what lies at one height; from below: [{ y, ids, along }]
export const axisOf = (p) => { const [x, y, z, w] = [p[3], p[4], p[5], p[6]]; return [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]; };   // (its long way, in the tower's metres)
export function storeys(P, skip = -1) {
  const I = P.map((p, i) => i).filter((i) => i !== skip && P[i][1] > 0.004 && Math.hypot(P[i][0], P[i][2]) < 0.085).sort((a, b) => P[a][1] - P[b][1]), out = [], way = (i) => { const d = axisOf(P[i]); return Math.abs(d[0]) > Math.abs(d[2]) ? 1 : 0; };
  // one laid askew leans on its neighbour and is higher by most of a block: the same storey, since it lies the same way
  for (const i of I) { const s = out[out.length - 1], w = way(i); if (s && (P[i][1] - s.y < H * 0.55 || (w === s.along && s.ids.length < 3 && P[i][1] - s.y0 < H * 1.4))) { s.ids.push(i); s.y += (P[i][1] - s.y) / s.ids.length; } else out.push({ y: P[i][1], y0: P[i][1], ids: [i], along: w }); }
  for (const s of out) s.along = s.ids.reduce((n, i) => n + (way(i) ? 1 : -1), 0) > 0 ? 1 : 0; return out;
}
// what may be taken: everything below the topmost full storey
export function takeable(P, skip = -1) { const S = storeys(P, skip); let f = S.length - 1; while (f >= 0 && S[f].ids.length < 3) f--; const o = new Set(); for (let k = 0; k < f; k++) for (const i of S[k].ids) o.add(i); return o; }
// where the taken one goes: { y the foot, along 0 | 1, x z the free places' middles, yaw }
export function topOf(P, skip = -1, Z = null) {
  const S = storeys(P, skip), t = S[S.length - 1]; if (!t) return { y: 0, along: 0, yaw: 0, at: [0, 0], slots: [[-W, 0], [0, 0], [W, 0]] }; const full = t.ids.length >= 3, base = full ? t : S[S.length - 2] || t; let x = 0, z = 0; const mid = (L) => { x = z = 0; for (const i of L) { x += P[i][0]; z += P[i][2]; } x /= L.length; z /= L.length; };
  // the middle: of a whole storey its own; else of what the last few storeys come to, or a crooked one would lead the next block over the edge
  const u3 = base.ids.map((i) => (base.along ? P[i][2] : P[i][0])).sort((a, b) => a - b), neat = u3.length === 3 && [u3[1] - u3[0], u3[2] - u3[1]].every((g) => g > W * 0.7 && g < W * 1.35); mid(neat ? base.ids : S.slice(Math.max(0, S.indexOf(base) - 3), S.indexOf(base) + 1).flatMap((q) => q.ids));
  const h = (i) => P[i][1] + (Z ? Z[i][1] : H / 2), top = (s) => Math.max(...s.ids.map(h)); const dir = (i) => { const d = axisOf(P[i]), a = Math.atan2(d[0], d[2]); return Math.atan2(Math.sin(2 * a), Math.cos(2 * a)) / 2; };   // (as a line: within half a turn)
  let yaw; if (full) yaw = dir(base.ids[base.ids.length === 3 ? 1 : 0]) + Math.PI / 2; else yaw = dir(t.ids[0]); if (yaw > Math.PI / 2 + 0.01) yaw -= Math.PI; const c = Math.cos(yaw), s = Math.sin(yaw), taken = full ? [] : t.ids.map((i) => (P[i][0] - x) * c - (P[i][2] - z) * s), G = W + 0.0005;
  // the three places of a storey; beside what lies there already it is that one's edge that counts
  const slots = [-1, 0, 1].map((k) => k * W).filter((u) => taken.every((q) => Math.abs(q - u) > W * 0.6)).map((u) => { for (const q of taken) if (Math.abs(q - u) < G) u = q + Math.sign(u - q) * G; return u; }).filter((u) => Math.abs(u) < W * 1.25).map((u) => [x + u * c, z - u * s]);   // (one further out would hang over the edge)
  return { y: full ? top(t) : top(base), along: full ? 1 - t.along : t.along, yaw, at: [x, z], slots, full, n: S.length };
}
