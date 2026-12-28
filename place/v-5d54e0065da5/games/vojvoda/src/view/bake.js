// What is drawn once, on canvases, when a map is laid out: the sea with its coast lines and routes, and the "ink" (borders, edges, relief) that the lands' shader reads. Nothing here knows which map it is.
const path = (c, L, k) => { c.beginPath(); for (const P of L.shape) for (const r of P) { c.moveTo(r[0] * k, r[1] * k); for (let i = 2; i < r.length; i += 2) c.lineTo(r[i] * k, r[i + 1] * k); c.closePath(); } };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
// value noise in four layers, 0..1
function noise(w, h, step, seed) {
  let s = seed; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }, out = new Float32Array(w * h); let amp = 0.5;
  for (let o = 0; o < 4; o++) { const q = step >> o, gw = Math.ceil(w / q) + 2, gh = Math.ceil(h / q) + 2, G = Float32Array.from({ length: gw * gh }, r); for (let y = 0; y < h; y++) { const fy = y / q, iy = fy | 0, a = fy - iy, sy = a * a * (3 - 2 * a); for (let x = 0; x < w; x++) { const fx = x / q, ix = fx | 0, b = fx - ix, sx = b * b * (3 - 2 * b), i = iy * gw + ix; out[y * w + x] += amp * ((G[i] * (1 - sx) + G[i + 1] * sx) * (1 - sy) + (G[i + gw] * (1 - sx) + G[i + gw + 1] * sx) * sy); } } amp /= 2; }
  return out;
}
// r: the thin border between lands · g: how near an edge is (soft) · b: the border between regions
export function inkOf(m, k) {
  const [W, H] = m.size, w = Math.round(W * k), h = Math.round(H * k), [soft, s] = cv(w >> 1, h >> 1), [c, x] = cv(w, h), q = k / 2; s.fillStyle = '#000'; s.fillRect(0, 0, w, h); s.lineJoin = x.lineJoin = 'round';
  s.strokeStyle = '#0f0'; for (const L of m.lands) { path(s, L, q); s.save(); s.clip(); s.lineWidth = 6 * q; s.stroke(); s.restore(); }
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.filter = `blur(${(2.6 * k).toFixed(1)}px)`; x.drawImage(soft, 0, 0, w, h); x.filter = 'none'; x.globalCompositeOperation = 'lighter';
  x.strokeStyle = '#f00'; x.lineWidth = 1.5 * k; for (const L of m.lands) { path(x, L, k); x.stroke(); }
  // where two regions meet: each region with a rim, the region itself taken out again; what is left lies in its neighbours
  const [t, y] = cv(w, h); for (const R of m.regions) { y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, w, h); y.fillStyle = y.strokeStyle = '#00f'; y.lineWidth = 3.6 * k; for (const L of m.lands) if (L.reg === R.id) { path(y, L, k); y.stroke(); y.fill(); } y.globalCompositeOperation = 'destination-out'; for (const L of m.lands) if (L.reg === R.id) { path(y, L, k); y.fill(); } x.drawImage(t, 0, 0); }
  return c;
}
export function reliefOf(m) { const w = 800, h = Math.round(800 * m.size[1] / m.size[0]), N = noise(w, h, 64, 7), [c, x] = cv(w, h), D = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const a = N[i], b = N[(i + 1) % w ? i + 1 : i], d = N[i + w < w * h ? i + w : i], v = 128 + ((a - b) * 1.2 + (a - d) * 1.6) * 900; D.data[i * 4] = D.data[i * 4 + 1] = D.data[i * 4 + 2] = Math.max(0, Math.min(255, v)); D.data[i * 4 + 3] = 255; } x.putImageData(D, 0, 0); return c; }

// the two points where lands a and b come nearest to each other
function nearest(a, b) { let d = 1e18, p = null; const step = (r) => Math.max(2, 2 * Math.ceil(r.length / 400)); for (const P of a.shape) for (let i = 0; i < P[0].length; i += step(P[0])) for (const Q of b.shape) for (let j = 0; j < Q[0].length; j += step(Q[0])) { const e = (P[0][i] - Q[0][j]) ** 2 + (P[0][i + 1] - Q[0][j + 1]) ** 2; if (e < d) { d = e; p = [P[0][i], P[0][i + 1], Q[0][j], Q[0][j + 1]]; } } return p; }
// the sea routes as lines to draw; one round the edge of the map is two short ones
export function routes(m) {
  const of = (id) => m.lands.find((l) => l.id === id), end = (L, left) => { let p = [left ? 1e9 : -1e9, 0]; for (const P of L.shape) if (P[0].length > 60) for (let i = 0; i < P[0].length; i += 2) if (left ? P[0][i] < p[0] : P[0][i] > p[0]) p = [P[0][i], P[0][i + 1]]; return p; };
  return m.sea.map(([a, b, o]) => { const A = of(a), B = of(b); if (!o || !o.wrap) return { a, b, line: nearest(A, B) }; const l = A.at[0] < B.at[0], p = end(l ? A : B, true), q = end(l ? B : A, false); return { a, b, wrap: [[p[0], p[1], 0, p[1]], [q[0], q[1], m.size[0], q[1]]] }; });
}
export function seaOf(m, k, R) {
  const [W, H] = m.size, [c, x] = cv(Math.round(W * k), Math.round(H * k)), g = x.createRadialGradient(W * k * 0.52, H * k * 0.42, 50, W * k * 0.5, H * k * 0.5, W * k * 0.62); g.addColorStop(0, '#1c5562'); g.addColorStop(0.55, '#143f4d'); g.addColorStop(1, '#0c2733'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); x.lineJoin = 'round'; x.lineCap = 'round';
  x.strokeStyle = 'rgba(160, 214, 214, .07)'; x.lineWidth = k; for (let i = 1; i < 24; i++) { x.beginPath(); x.moveTo(i * W * k / 24, 0); x.lineTo(i * W * k / 24, H * k); x.stroke(); } for (let i = 1; i < 13; i++) { x.beginPath(); x.moveTo(0, i * H * k / 13); x.lineTo(W * k, i * H * k / 13); x.stroke(); }
  // the shallows, and lines that follow the coast, as on an old chart
  for (const [w, a] of [[34, 0.05], [22, 0.07], [12, 0.1]]) { x.strokeStyle = `rgba(120, 214, 208, ${a})`; x.lineWidth = w * k; for (const L of m.lands) { path(x, L, k); x.stroke(); } }
  for (const [w, a] of [[17.5, 0.2], [9.5, 0.34]]) { const [t, y] = cv(c.width, c.height); y.lineJoin = 'round'; for (const [q, op] of [[w, 'source-over'], [w - 1.5, 'destination-out']]) { y.globalCompositeOperation = op; y.strokeStyle = y.fillStyle = '#a8e0d8'; y.lineWidth = q * k; for (const L of m.lands) { path(y, L, k); y.stroke(); if (op !== 'source-over') y.fill(); } } x.globalAlpha = a; x.drawImage(t, 0, 0); x.globalAlpha = 1; }
  x.setLineDash([7 * k, 6 * k]); const go = ([a, b, d, e], bend = 0.12) => { const X = (a + d) / 2 - (e - b) * bend, Y = (b + e) / 2 + (d - a) * bend; x.beginPath(); x.moveTo(a * k, b * k); x.quadraticCurveTo(X * k, Y * k, d * k, e * k); x.stroke(); }; for (const q of [['rgba(6, 22, 28, .65)', 5], ['#f3dfa2', 2.4]]) { x.strokeStyle = q[0]; x.lineWidth = q[1] * k; for (const r of R) if (r.wrap) for (const p of r.wrap) go(p, 0); else go(r.line); } x.setLineDash([]);
  return c;
}
