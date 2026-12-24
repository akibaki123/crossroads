// THE GAME'S OWN LETTERING (the looks round, 22 Dec, the screen part). Every flat word of the game is written with one face, "Etiketa": the fat,
// slightly flared capitals of old matchbox labels and shop signs. It is drawn here, in code: each letter is a few brush strokes, the strokes
// become outlines, the outlines a TrueType font in memory (no file, no download), and the browser takes it like any other font. So the page looks
// the same on every machine, on the DOM and on canvases (bubbles, name tags) alike. Two weights from the same strokes: up to 700 the thin brush
// (sentences), 800 and up the fat one (signs). A sign it has no letter for falls back to the system's font.
// await loadLettering() before anything paints a canvas with FONT. Pure until it is called (Node imports this in the checks).
export const FAMILY = 'Etiketa';
export const FONT = '"Etiketa", "Bahnschrift", "Arial Narrow", "Trebuchet MS", system-ui, sans-serif'; // (for canvas x.font and CSS)

const TAU = Math.PI * 2, CAP = 700, XH = 520, ASC = 730, DESC = -190;
// ---- strokes -> outlines. A path is a list of points (the brush's middle); the brush is s wide going up or down, hs wide going across
function area(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; }
const cw = (p) => (area(p) > 0 ? p.slice().reverse() : p); // TrueType: solid outlines run clockwise, and overlapping ones add up
function brush(path, s, hs, o = {}) {
  const P = path.filter((p, i) => !i || Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) > 0.5), n = P.length, closed = !!o.closed, A = [], B = [];
  const w = (dx, dy) => { const v = Math.abs(dy) / (Math.hypot(dx, dy) || 1); return (hs + (s - hs) * v) / 2; };
  for (let i = 0; i < n; i++) {
    const a = closed ? P[(i - 1 + n) % n] : P[Math.max(0, i - 1)], b = closed ? P[(i + 1) % n] : P[Math.min(n - 1, i + 1)];
    const l1 = Math.hypot(P[i][0] - a[0], P[i][1] - a[1]) || 1, l2 = Math.hypot(b[0] - P[i][0], b[1] - P[i][1]) || 1;
    let dx = (P[i][0] - a[0]) / l1 + (b[0] - P[i][0]) / l2, dy = (P[i][1] - a[1]) / l1 + (b[1] - P[i][1]) / l2; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    let r = w(dx, dy);
    if (!closed && o.flare !== 0) { const end = Math.min(i, n - 1 - i); if (end === 0) r *= 1 + (o.flare ?? 0.07); }
    A.push([P[i][0] - dy * r, P[i][1] + dx * r]); B.push([P[i][0] + dy * r, P[i][1] - dx * r]);
  }
  return closed ? [cw(area(A) > area(B) ? A : A), cw(B).reverse()].map((c, i) => { const big = Math.abs(area(A)) > Math.abs(area(B)) ? A : B, small = big === A ? B : A; return i ? cw(small).slice().reverse() : cw(big); }) : [cw([...A, ...B.reverse()])];
}
// an upright stem: its ends spread a little, as a flat brush leaves them, and are cut not quite level
function stem(x, y0, y1, s, f = 1) { const r = s / 2, e = r * (1 + 0.13 * f), c = Math.min(70, (y1 - y0) * 0.2), k = s * 0.035 * f; return [cw([[x - e, y0 + k], [x - r, y0 + c], [x - r, y1 - c], [x - e, y1 - k], [x + e, y1 + k * 0], [x + r, y1 - c], [x + r, y0 + c], [x + e, y0]])]; }
function bar(x0, x1, y, hs, f = 1) { const r = hs / 2, e = r * (1 + 0.1 * f), c = Math.min(50, (x1 - x0) * 0.2); return [cw([[x0, y - e], [x0 + c, y - r], [x1 - c, y - r], [x1, y - e], [x1 - 6 * f, y + e], [x1 - c, y + r], [x0 + c, y + r], [x0 + 6 * f, y + e]])]; }
// a slanted stroke with level ends
function slant(x0, y0, x1, y1, s) { const dx = x1 - x0, dy = y1 - y0, h = s / 2 * Math.hypot(dx, dy) / Math.abs(dy), e = h * 1.06; return [cw([[x0 - e, y0], [x0 + e, y0], [x1 + e, y1], [x1 - e, y1]])]; }
const sgn = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
// a piece of a squarish oval (angles in turns, 0 right, 0.25 up)
function oval(cx, cy, a, b, t0, t1, n = 40, sq = 0.78) { const out = []; for (let i = 0; i <= n; i++) { const t = (t0 + (t1 - t0) * i / n) * TAU; out.push([cx + a * sgn(Math.cos(t), sq), cy + b * sgn(Math.sin(t), sq)]); } return out; }
function cubic(p0, c0, c1, p1, n = 12) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * c0[k] + 3 * u * t * t * c1[k] + t * t * t * p1[k])); } return out; }
const spline = (...seg) => seg.flatMap((q, i) => cubic(...q).slice(i ? 1 : 0));
const poly = (...pts) => [cw(pts)];
const shift = (cs, dx, dy) => cs.map((c) => c.map(([x, y]) => [x + dx, y + dy]));

// ---- the letters. Each gives { w: advance, c: outlines }; S the upright brush, T the level one
function letters(S, T) {
  const G = {}, b = Math.round(34 + S * 0.04), t2 = T / 2;           // b: the air beside a stem
  const put = (ch, w, ...cs) => { G[ch] = { w: Math.round(w), c: cs.flat() }; };
  const ring = (x, y, a, h, sq) => brush(oval(x, y, a, h, 0, 1, 64, sq).slice(0, -1), S, T, { closed: true });
  const W = 292 + S * 0.98, l = b + S / 2, r = l + W - S * 0.62, m = (l + r) / 2, adv = r + S / 2 + b, a = (r - l) / 2; // a capital's frame
  const mid = 372;
  const bowl = (x0, xr, y1, y0) => { const h = (y1 - y0) / 2, k = Math.min(h, (xr - x0) * 0.62), c = xr - k; return [[x0, y1], ...oval(c, (y0 + y1) / 2, k, h, 0.25, -0.25, 28, 0.82), [x0, y0]]; };
  put('A', adv + 14, slant(l - 2, 0, m + 7 - S * 0.06, CAP, S * 0.96), slant(r + 16, 0, m + 7 + S * 0.06, CAP, S), bar(l + S * 0.25, r + 14 - S * 0.25, 178, T * 0.9, 0));
  put('B', adv - 2, stem(l, 0, CAP, S), brush(bowl(l, r - 18, CAP - t2, mid), S, T), brush(bowl(l, r, mid, t2), S, T));
  const cArc = (x, ax, H) => oval(x, H / 2, ax, H / 2 - t2, 0.085, 0.915, 52, 0.7);
  put('C', adv - 10, brush(cArc(m, a, CAP), S, T));
  put('D', adv, stem(l, 0, CAP, S), brush([[l, CAP - t2], ...oval(m + 6, CAP / 2, a - 6, CAP / 2 - t2, 0.25, -0.25, 44, 0.66), [l, t2]], S, T));
  const e = r - 34;
  put('E', adv - 38, stem(l, 0, CAP, S), bar(l, e + S / 2, CAP - t2, T), bar(l, e + S * 0.32, mid - 10, T), bar(l, e + S / 2 + 6, t2, T));
  put('F', adv - 52, stem(l, 0, CAP, S), bar(l, e + S / 2, CAP - t2, T), bar(l, e + S * 0.3, mid - 24, T));
  put('G', adv + 2, brush([...oval(m, CAP / 2, a, CAP / 2 - t2, 0.085, 0.97, 54, 0.7), [r, 330]], S, T, { flare: 0 }), bar(m + 4, r + S / 2, 338 - t2, T, 0.5));
  put('H', adv + 6, stem(l, 0, CAP, S), stem(r + 6, 0, CAP, S), bar(l, r, mid - 14, T, 0));
  put('I', S + 2 * b, stem(l, 0, CAP, S));
  put('J', adv - 50, stem(r - 50, 220, CAP, S), brush([[r - 50, 330], ...oval(m - 28, 226, a - 22, 226 - t2, 0, -0.42, 34, 0.76)], S, T));
  put('K', adv + 6, stem(l, 0, CAP, S), slant(l + S * 0.42, 292, r + 4, CAP, S * 0.92), slant(r + 14, 0, l + S * 0.95, 420, S));
  put('L', adv - 58, stem(l, 0, CAP, S), bar(l, e + S * 0.36, t2, T));
  { const x1 = l + 1.32 * W; const M = (l + x1) / 2; put('M', x1 + S / 2 + b, stem(l, 0, CAP, S * 0.96), stem(x1, 0, CAP, S * 0.96), slant(M, 130, l + S * 0.12, CAP, S * 0.86), slant(M, 130, x1 - S * 0.12, CAP, S * 0.86)); }
  put('N', adv + 16, stem(l, 0, CAP, S * 0.94), stem(r + 16, 0, CAP, S * 0.94), slant(r + 8, 0, l + 8, CAP, S * 0.96));
  put('O', adv + 4, ring(m + 2, CAP / 2, a + 2, CAP / 2 - t2 + 4, 0.7));
  put('P', adv - 16, stem(l, 0, CAP, S), brush(bowl(l, r - 6, CAP - t2, 290), S, T));
  put('Q', adv + 4, ring(m + 2, CAP / 2, a + 2, CAP / 2 - t2 + 4, 0.7), slant(r + 26, -56, m + 14, 190, S * 0.8));
  put('R', adv + 4, stem(l, 0, CAP, S), brush(bowl(l, r - 8, CAP - t2, 310), S, T), slant(r + 10, 0, m - 4, 330, S * 0.98));
  const ess = (x, ax, H, k = 1) => { const y1 = H - t2, y0 = t2, L = x - ax, R = x + ax, q = H / 700; return spline([[R - 6 * k, H - 150 * q], [R - 14, H - 80 * q], [x + ax * 0.62, y1], [x, y1]], [[x, y1], [x - ax * 0.72, y1], [L + 4, H - 92 * q], [L + 4, H - 196 * q]], [[L + 4, H - 196 * q], [L + 4, H * 0.565], [x - ax * 0.5, H * 0.535], [x, H * 0.5]], [[x, H * 0.5], [x + ax * 0.52, H * 0.46], [R, H * 0.425], [R, 192 * q]], [[R, 192 * q], [R, 90 * q], [x + ax * 0.72, y0], [x, y0]], [[x, y0], [x - ax * 0.68, y0], [L + 4, 86 * q], [L - 4 * k, 172 * q]]); };
  put('S', adv - 12, brush(ess(m - 2, a - 2, CAP), S * 0.97, T));
  put('T', adv - 24, stem(m - 12, 0, CAP, S), bar(b * 0.5, adv - 24 - b * 0.5, CAP - t2, T));
  put('U', adv, brush([[l, CAP], [l, 300], ...oval(m, 250, a, 250 - t2, 0.5, 1, 36, 0.72), [r, 300], [r, CAP]], S, T));
  put('V', adv + 10, slant(m + 5 - S * 0.05, 0, l - 4, CAP, S * 0.97), slant(m + 5 + S * 0.05, 0, r + 14, CAP, S * 0.92));
  { const q = W * 0.74; const x0 = l - 4, x1 = x0 + q * 0.62, x2 = x0 + q * 1.22, x3 = x0 + q * 1.84, xm = (x1 + x2) / 2 + q * 0.0; put('W', x3 + S / 2 + b - 4, slant(x1 - 8, 0, x0, CAP, S * 0.88), slant(x1 + 8, 0, xm, CAP * 0.88, S * 0.8), slant(x2 - 8, 0, xm, CAP * 0.88, S * 0.8), slant(x2 + 8, 0, x3, CAP, S * 0.84)); }
  put('X', adv + 6, slant(r + 12, 0, l, CAP, S * 0.98), slant(l - 6, 0, r + 6, CAP, S * 0.92));
  put('Y', adv + 4, stem(m + 2, 0, 330, S), slant(m + 2 - S * 0.04, 270, l - 6, CAP, S * 0.95), slant(m + 2 + S * 0.04, 270, r + 10, CAP, S * 0.9));
  put('Z', adv - 16, bar(l - S * 0.42, r - 16 + S * 0.42, CAP - t2, T), bar(l - S * 0.46, r - 16 + S * 0.46, t2, T), slant(l - 2, t2, r - 18, CAP - t2, S * 0.98));
  // the small ones
  const w = 246 + S * 0.8, x0 = b - 2 + S / 2, x1 = x0 + w - S * 0.5, xm = (x0 + x1) / 2, xa = (x1 - x0) / 2, av = x1 + S / 2 + b - 2, s = S * 0.94, t = T * 0.9, th = t / 2;
  const rnd = (cx, ax, y0, y1, sq = 0.74) => brush(oval(cx, (y0 + y1) / 2, ax, (y1 - y0) / 2 - th, 0, 1, 56, sq).slice(0, -1), s, t, { closed: true });
  put('a', av + 2, rnd(xm, xa, -4, XH + 4), stem(x1 + 2, 0, XH, s, 0.7));
  put('b', av + 2, rnd(xm + 2, xa, -4, XH + 4), stem(x0, 0, ASC, s, 0.7));
  put('c', av - 26, brush(oval(xm - 4, XH / 2, xa - 4, XH / 2 - th + 4, 0.1, 0.9, 44, 0.74), s, t));
  put('d', av + 2, rnd(xm, xa, -4, XH + 4), stem(x1 + 2, 0, ASC, s, 0.7));
  put('e', av - 6, brush([[x0 + 8, 236], [x1 - 4, 236], ...oval(xm, XH / 2, xa, XH / 2 - th + 4, 0.0, 0.885, 48, 0.74)], s, t * 0.92));
  put('f', av - 146, brush([[x0 + 18, 0], [x0 + 18, 520], ...oval(x0 + 18 + 104, 570, 104, 160 - th, 0.5, 0.22, 20, 0.8)], s, t), bar(b * 0.4, x0 + 150, XH - th, t * 0.95, 0.5));
  put('g', av + 2, rnd(xm, xa, -4, XH + 4), brush([[x1 + 2, XH], [x1 + 2, -30], ...oval(xm + 1, -30, xa + 1, 160 - th, 0, -0.4, 30, 0.8)], s, t));
  put('h', av + 2, stem(x0, 0, ASC, s, 0.7), brush([[x0, 300], ...oval(xm + 1, 330, xa + 1, 194 - th, 0.5, 0, 28, 0.74), [x1 + 2, 0]], s, t));
  const dot = (cx, cy, k = 1) => [cw(oval(cx, cy, s * 0.6 * k, s * 0.6 * k, 0, 1, 24, 0.85).slice(0, -1))];
  put('i', s + 2 * b - 4, stem(b - 2 + s / 2, 0, XH, s, 0.7), dot(b - 2 + s / 2, 640));
  put('ı', s + 2 * b - 4, stem(b - 2 + s / 2, 0, XH, s, 0.7));
  put('j', s + 2 * b - 4, brush([[b - 2 + s / 2, XH], [b - 2 + s / 2, -40], ...oval(b - 2 + s / 2 - 90, -40, 90, 150 - th, 0, -0.27, 16, 0.8)], s, t), dot(b - 2 + s / 2, 640));
  put('k', av + 2, stem(x0, 0, ASC, s, 0.7), slant(x0 + s * 0.4, 200, x1 + 2, XH, s * 0.9), slant(x1 + 12, 0, x0 + s * 0.95, 330, s * 0.96));
  put('l', s + 2 * b - 4, stem(b - 2 + s / 2, 0, ASC, s, 0.7));
  { const d = x1 - x0 - 6; const arch = (q) => brush([[q, 300], ...oval(q + d / 2, 330, d / 2, 194 - th, 0.5, 0, 26, 0.74), [q + d, 0]], s, t); put('m', x0 + 2 * d + s / 2 + b - 2, stem(x0, 0, XH, s, 0.7), arch(x0), arch(x0 + d)); }
  put('n', av + 2, stem(x0, 0, XH, s, 0.7), brush([[x0, 300], ...oval(xm + 1, 330, xa + 1, 194 - th, 0.5, 0, 28, 0.74), [x1 + 2, 0]], s, t));
  put('o', av, rnd(xm, xa, -4, XH + 4));
  put('p', av + 2, rnd(xm + 2, xa, -4, XH + 4), stem(x0, DESC, XH, s, 0.7));
  put('q', av + 2, rnd(xm, xa, -4, XH + 4), stem(x1 + 2, DESC, XH, s, 0.7));
  put('r', av - 118, stem(x0, 0, XH, s, 0.7), brush([[x0, 290], ...oval(xm + 6, 330, xa + 4, 194 - th, 0.5, 0.215, 18, 0.76)], s, t));
  put('s', av - 30, brush(ess(xm - 14, xa - 12, XH, 0.6), s * 0.94, t * 0.94));
  put('t', av - 122, brush([[x0 + 20, 680], [x0 + 20, 190], ...oval(x0 + 20 + 108, 176, 108, 176 - th, 0.5, 0.79, 18, 0.8)], s, t), bar(b * 0.4, x0 + 158, XH - th, t * 0.95, 0.5));
  put('u', av + 2, stem(x1 + 2, 0, XH, s, 0.7), brush([[x0, XH], [x0, 200], ...oval(xm, 190, xa, 194 - th, 0.5, 1, 28, 0.74), [x1, 240]], s, t));
  put('v', av - 16, slant(xm - 8 - s * 0.05, 0, x0 - 8, XH, s * 0.96), slant(xm - 8 + s * 0.05, 0, x1 - 6, XH, s * 0.9));
  { const q = w * 0.72, a0 = x0 - 8, a1 = a0 + q * 0.58, a2 = a0 + q * 1.18, a3 = a0 + q * 1.76, am = (a1 + a2) / 2; put('w', a3 + s / 2 + b - 8, slant(a1 - 6, 0, a0, XH, s * 0.86), slant(a1 + 6, 0, am, XH * 0.92, s * 0.76), slant(a2 - 6, 0, am, XH * 0.92, s * 0.76), slant(a2 + 6, 0, a3, XH, s * 0.82)); }
  put('x', av - 10, slant(x1 + 4, 0, x0 - 4, XH, s * 0.98), slant(x0 - 8, 0, x1, XH, s * 0.9));
  put('y', av - 14, slant(xm - 6 - s * 0.05, 0, x0 - 8, XH, s * 0.96), slant(x0 + s * 0.12, DESC, x1 - 4, XH, s * 0.9));
  put('z', av - 26, bar(x0 - s * 0.42, x1 - 24 + s * 0.42, XH - th, t), bar(x0 - s * 0.45, x1 - 24 + s * 0.45, th, t), slant(x0 - 4, th, x1 - 26, XH - th, s * 0.96));
  // the hooks: č ć š ž, both sizes; the bar of đ
  const caron = (cx, y) => { const h = 104, q = 104, u = S * 0.36 + 26; return poly([cx, y], [cx - q - u * 0.4, y + h], [cx - q + u * 0.95, y + h + 8], [cx, y + u * 1.05], [cx + q - u * 0.95, y + h + 8], [cx + q + u * 0.4, y + h]); };
  const acute = (cx, y) => { const u = S * 0.36 + 26; return poly([cx - u * 0.8, y], [cx + 4, y + 120], [cx + u * 1.7, y + 104], [cx + u * 0.2, y - 6]); };
  for (const [ch, base, mk] of [['Č', 'C', caron], ['Š', 'S', caron], ['Ž', 'Z', caron], ['Ć', 'C', acute], ['č', 'c', caron], ['š', 's', caron], ['ž', 'z', caron], ['ć', 'c', acute]]) { const g = G[base]; G[ch] = { w: g.w, c: [...g.c, ...mk(g.w / 2 + 2, base < 'a' ? 744 : 572)] }; }
  { const g = G.D; G['Đ'] = { w: g.w + 26, c: [...shift(g.c, 26, 0), ...bar(2, 26 + l + S * 0.95, 350, T * 0.82, 0.6)] }; const h = G.d; G['đ'] = { w: h.w + 14, c: [...h.c, ...bar(xm - 6, x1 + S * 0.5 + 50, 636, T * 0.66, 0.6)] }; }
  // the numbers, all one width so a clock doesn't jump
  const N = 290 + S * 1.0, nl = b + S / 2 - 2, nr = N - nl, nm = N / 2, na = (nr - nl) / 2; const num = (ch, ...cs) => put(ch, N, ...cs);
  num('0', brush(oval(nm, CAP / 2, na, CAP / 2 - t2 + 4, 0, 1, 64, 0.72).slice(0, -1), S, T, { closed: true }));
  num('1', stem(nm + 16, 0, CAP, S), slant(nm - S * 0.62, 520, nm + 6, CAP, S * 0.86));
  num('2', brush([...oval(nm, CAP - 200, na, 200 - t2, 0.46, 0.0, 34, 0.78), ...cubic([nr, CAP - 200], [nr, 350], [nl + 20, 250], [nl + 4, t2 + 30], 14).slice(1)], S, T), bar(nl - S * 0.44, nr + S * 0.42, t2, T));
  num('3', brush([...oval(nm - 4, CAP - 172, na - 6, 172 - t2, 0.42, -0.25, 34, 0.8), [nm - 40, CAP - 344 + t2]], S, T), brush([[nm - 40, CAP - 344 + t2], ...oval(nm - 4, 196 + 8, na + 2, 204 - t2, 0.25, -0.43, 36, 0.8)], S, T));
  num('4', stem(nr - 34, 0, CAP, S), slant(nl - 14, 176, nr - 44, CAP, S * 0.86), bar(nl - S * 0.5, nr + S * 0.5 + 6, 176, T, 0.6));
  num('5', bar(nl - S * 0.3, nr + S * 0.3, CAP - t2, T), stem(nl + 2, 372, CAP - 10, S * 0.92, 0.2), brush([[nl + 6, 392], ...oval(nm - 2, 224, na + 2, 224 - t2, 0.3, -0.43, 40, 0.78)], S, T));
  num('6', brush(oval(nm, 214, na, 214 - t2 + 2, 0, 1, 48, 0.76).slice(0, -1), S, T, { closed: true }), brush([[nl, 220], [nl, 420], ...oval(nm + 4, 480, na + 4, 220 - t2, 0.5, 0.13, 26, 0.76)], S, T));
  num('7', bar(nl - S * 0.42, nr + S * 0.44, CAP - t2, T), slant(nm - 44, 0, nr - 4, CAP - t2, S));
  num('8', brush(oval(nm, CAP - 176, na - 14, 176 - t2, 0, 1, 44, 0.8).slice(0, -1), S * 0.94, T * 0.94, { closed: true }), brush(oval(nm, 194, na + 2, 194 - t2 + 4, 0, 1, 44, 0.78).slice(0, -1), S, T, { closed: true }));
  num('9', brush(oval(nm, CAP - 214, na, 214 - t2 + 2, 0, 1, 48, 0.76).slice(0, -1), S, T, { closed: true }), brush([[nr, CAP - 220], [nr, 280], ...oval(nm - 4, 220, na + 4, 220 - t2, 0, -0.37, 26, 0.76)], S, T));
  // the signs
  const d = S * 0.62 + 14, dt = (cx, cy) => poly([cx - d * 0.94, cy - d * 0.9], [cx - d, cy + d * 0.96], [cx + d * 0.95, cy + d], [cx + d, cy - d * 0.94]).map((c) => c), dw = 2 * d * 0.98 + b * 1.5, dx = dw / 2;
  const D = d; { /* (dots are half their width: d is the whole side) */ }
  const pt = (cx, cy) => shift(poly([-D * 0.47, -D * 0.46], [-D * 0.5, D * 0.48], [D * 0.48, D * 0.5], [D * 0.5, -D * 0.47]), cx, cy); void dt; void dx; void dw;
  const pw = D + b * 1.3, px = pw / 2;
  put('.', pw, pt(px, D / 2)); put('·', pw, pt(px, 320)); put('•', pw + 40, [cw(oval(px + 20, 330, D * 0.7, D * 0.7, 0, 1, 24, 0.9).slice(0, -1))]);
  const comma = (cx, y) => poly([cx - D * 0.5, y + D], [cx + D * 0.5, y + D], [cx + D * 0.5, y + D * 0.3], [cx - D * 0.05, y - D * 1.05], [cx - D * 0.62, y - D * 0.9], [cx - D * 0.1, y]);
  put(',', pw, comma(px, 0)); put(':', pw, pt(px, D / 2), pt(px, 440)); put(';', pw, comma(px, 0), pt(px, 440));
  put('…', pw * 2.7, pt(px, D / 2), pt(px + pw * 0.85, D / 2), pt(px + pw * 1.7, D / 2));
  put('!', pw + 14, poly([px + 7 - S * 0.34, 210], [px + 7 - S * 0.62, CAP], [px + 7 + S * 0.62, CAP + 6], [px + 7 + S * 0.34, 210]), pt(px + 7, D / 2));
  put('?', N - 24, brush([...oval(nm - 12, CAP - 190, na - 10, 190 - t2, 0.46, 0.0, 30, 0.8), ...cubic([nr - 22, CAP - 190], [nr - 22, 390], [nm - 12, 400], [nm - 12, 215], 12).slice(1)], S, T), pt(nm - 12, D / 2));
  put("'", pw - 8, poly([px - 4 - D * 0.42, CAP], [px - 4 + D * 0.46, CAP], [px - 4 + D * 0.24, 470], [px - 4 - D * 0.22, 470])); G['’'] = { w: pw - 4, c: comma(px - 2, CAP - D) };
  const q2 = D * 0.98 + 14; G['‘'] = { w: pw - 4, c: shift(comma(px - 2, 0).map((c) => cw(c.map(([x, y]) => [2 * (px - 2) - x, -y]))), 0, CAP - 20) };
  put('"', pw + q2 - 8, G["'"].c, shift(G["'"].c, q2, 0)); put('„', pw + q2, comma(px, 0), comma(px + q2, 0)); put('”', pw + q2, comma(px, CAP - D), comma(px + q2, CAP - D)); put('“', pw + q2, G['‘'].c, shift(G['‘'].c, q2, 0));
  put('-', 250, bar(b * 0.8, 250 - b * 0.8, 290, T * 0.95)); put('–', 420, bar(b * 0.6, 420 - b * 0.6, 290, T * 0.9)); put('—', 700, bar(b * 0.6, 700 - b * 0.6, 290, T * 0.9)); put('_', 460, bar(0, 460, -90, T * 0.7, 0));
  const aw = 300 + S * 0.7, ax = aw / 2, ar = ax - b; put('+', aw, bar(b, aw - b, 320, T * 0.95, 0.5), stem(ax, 320 - ar, 320 + ar, S * 0.85, 0.5)); put('−', aw, bar(b, aw - b, 320, T * 0.95, 0.5)); put('=', aw, bar(b, aw - b, 220, T * 0.85, 0.5), bar(b, aw - b, 420, T * 0.85, 0.5));
  put('×', aw - 20, slant(b + 40, 140, aw - 60 - b, 500, S * 0.8), slant(aw - 60 - b, 140, b + 40, 500, S * 0.8));
  put('/', 330 + S * 0.3, slant(b + S * 0.3, -40, 330 - b, CAP + 20, S * 0.8)); put('|', S * 0.6 + 2 * b, stem(b + S * 0.3, -120, CAP + 60, S * 0.6, 0));
  { const pr = (x, sg) => brush(cubic([x + sg * 70, CAP + 60], [x - sg * 70, 520], [x - sg * 70, 130], [x + sg * 70, -110], 20), S * 0.86, T * 0.8); const pq = 150 + S * 0.8; put('(', pq, pr(pq / 2 - 6, 1)); put(')', pq, pr(pq / 2 + 6, -1)); }
  put('%', N * 1.75, slant(N * 0.55, 0, N * 1.2, CAP, S * 0.7), brush(oval(N * 0.42, 520, N * 0.24, 150, 0, 1, 30, 0.85).slice(0, -1), S * 0.62, T * 0.62, { closed: true }), brush(oval(N * 1.33, 180, N * 0.24, 150, 0, 1, 30, 0.85).slice(0, -1), S * 0.62, T * 0.62, { closed: true }));
  put('#', N + 40, slant(nl + 24, 40, nl + 74, CAP - 40, S * 0.6), slant(nr - 40, 40, nr + 10, CAP - 40, S * 0.6), bar(b * 0.5, N + 36 - b * 0.5, 470, T * 0.66, 0), bar(b * 0.5, N + 36 - b * 0.5, 240, T * 0.66, 0));
  { const st = []; for (let k = 0; k < 3; k++) { const u = k / 6 * TAU, R = 170; const qx = Math.cos(u) * S * 0.22, qy = Math.sin(u) * S * 0.22, ex = -Math.sin(u) * R, ey = Math.cos(u) * R; st.push(cw([[170 + b + ex - qx, 520 + ey - qy], [170 + b + ex + qx, 520 + ey + qy], [170 + b - ex + qx, 520 - ey + qy], [170 + b - ex - qx, 520 - ey - qy]])); } put('*', 340 + 2 * b, st); }
  put('<', aw - 20, slant(b + S * 0.45, 320, aw - b - 40, 520, S * 0.7), slant(aw - b - 40, 120, b + S * 0.45, 320, S * 0.7)); put('>', aw - 20, slant(aw - b - 40, 320, b + S * 0.3, 520, S * 0.7), slant(b + S * 0.3, 120, aw - b - 40, 320, S * 0.7));
  put('&', adv + 60, brush(oval(m - 16, CAP - 170, a * 0.7, 170 - t2, 0, 1, 36, 0.82).slice(0, -1), S * 0.85, T * 0.85, { closed: true }), brush(oval(m - 14, 190, a, 190 - t2, 0, 1, 40, 0.8).slice(0, -1), S * 0.92, T * 0.9, { closed: true }), slant(r + 60, 0, m - 40, 420, S * 0.8));
  put('@', 860, brush(oval(430, 300, 360, 340, -0.12, 0.88, 60, 0.85), S * 0.55, T * 0.55), brush(oval(420, 300, 130, 150, 0, 1, 40, 0.8).slice(0, -1), S * 0.6, T * 0.6, { closed: true }), stem(560, 170, 450, S * 0.55, 0));
  // arrows (keys, the feed, SLEDEĆI)
  const arrow = (dirx) => { const A = 560, y = 330, hh = 200, q = T * 0.52; const p = [[b, y - q], [A - 240, y - q], [A - 240, y - hh], [A - b, y], [A - 240, y + hh], [A - 240, y + q], [b, y + q]]; return poly(...p.map(([x, yy]) => [dirx > 0 ? x : A - x, yy])); };
  put('→', 560, arrow(1)); put('←', 560, arrow(-1)); put('↑', 470, poly(...[[170, 20], [170, 360], [30, 360], [235, 660], [440, 360], [300, 360], [300, 20]])); put('↓', 470, poly(...[[170, 660], [170, 320], [30, 320], [235, 20], [440, 320], [300, 320], [300, 660]]));
  put('▸', 400, poly([50, 100], [50, 580], [360, 340])); put('▶', 520, poly([50, 40], [50, 640], [480, 340])); put('◀', 520, poly([470, 40], [470, 640], [40, 340])); put('↵', 600, poly([40, 240], [240, 60], [240, 170], [560, 170], [560, 620], [440, 620], [440, 310], [240, 310], [240, 420]));
  put('✓', 620, poly([40, 330], [150, 420], [250, 280], [480, 660], [600, 590], [270, 40]));  put('✕', aw - 20, G['×'].c); put('⌫', 720, poly([30, 330], [220, 90], [690, 90], [690, 570], [220, 570]));
  // the four suits and the joker's star, as the cards wear them
  const suit = (ch, wd, ...cs) => put(ch, wd, ...cs), CX = 340;
  const heartP = (flip) => { const half = [...cubic([0, 0], [-60, 130], [-300, 250], [-300, 430], 14), ...cubic([-300, 430], [-300, 620], [-60, 660], [0, 500], 14).slice(1)]; const f = half.map(([x, y]) => [-x, y]).reverse(); return [cw([...half, ...f.slice(1, -1)].map(([x, y]) => [CX + x, flip ? 660 - y : y - 10]))]; };
  suit('♥', 680, heartP(false));
  suit('♠', 680, heartP(true).map((c) => c.map(([x, y]) => [x, y + 50])), poly([CX - 130, 0], [CX - 26, 150], [CX - 30, 330], [CX + 30, 330], [CX + 26, 150], [CX + 130, 0]));
  suit('♦', 620, poly([310, -20], [50, 345], [310, 710], [570, 345]));
  { const c0 = (x, y) => [cw(oval(x, y, 158, 158, 0, 1, 36, 1).slice(0, -1))]; suit('♣', 700, c0(350, 530), c0(190, 280), c0(510, 280), poly([230, 0], [320, 160], [300, 420], [400, 420], [380, 160], [470, 0])); }
  { const p = []; for (let k = 0; k < 10; k++) { const u = k / 10 * TAU + TAU / 4, R = k % 2 ? 150 : 350; p.push([350 + Math.cos(u) * R, 330 + Math.sin(u) * R]); } suit('★', 700, [cw(p)]); }
  put(' ', 170 + S * 0.35); G['\u00a0'] = G[' '];
  return G;
}

// ---- the font file, in memory
function sfnt(G, name, weight) {
  const chars = Object.keys(G).sort((p, q) => p.codePointAt(0) - q.codePointAt(0)), glyphs = [{ w: 500, c: [[[60, 0], [60, 700], [440, 700], [440, 0]], [[120, 60], [380, 60], [380, 640], [120, 640]]] }, ...chars.map((c) => G[c])];
  const buf = () => { const a = []; return { a, u8: (v) => a.push(v & 255), u16: (v) => a.push((v >> 8) & 255, v & 255), u32: (v) => a.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255) }; };
  const glyf = buf(), loca = buf(), hmtx = buf(); let mp = 0, mc = 0, bx0 = 0, by0 = 0, bx1 = 0, by1 = 0, aw = 0;
  for (const g of glyphs) {
    loca.u32(glyf.a.length); const cs = g.c.map((c) => c.map(([x, y]) => [Math.round(x), Math.round(y)]).filter((p, i, A) => { const q = A[(i + 1) % A.length]; return p[0] !== q[0] || p[1] !== q[1]; })).filter((c) => c.length > 2);
    let lx = 0; aw = Math.max(aw, g.w);
    if (cs.length) {
      const all = cs.flat(), X = all.map((p) => p[0]), Y = all.map((p) => p[1]), x0 = Math.min(...X), y0 = Math.min(...Y), x1 = Math.max(...X), y1 = Math.max(...Y); lx = x0;
      bx0 = Math.min(bx0, x0); by0 = Math.min(by0, y0); bx1 = Math.max(bx1, x1); by1 = Math.max(by1, y1); mp = Math.max(mp, all.length); mc = Math.max(mc, cs.length);
      glyf.u16(cs.length); for (const v of [x0, y0, x1, y1]) glyf.u16(v); let e = -1; for (const c of cs) glyf.u16(e += c.length); glyf.u16(0);
      all.forEach((_, i) => glyf.u8(i ? 1 : 0x41)); let px = 0, py = 0; for (const p of all) { glyf.u16(p[0] - px); px = p[0]; } for (const p of all) { glyf.u16(p[1] - py); py = p[1]; }
      while (glyf.a.length % 4) glyf.u8(0);
    }
    hmtx.u16(Math.round(g.w)); hmtx.u16(lx);
  }
  loca.u32(glyf.a.length);
  const seg = []; chars.forEach((c, i) => { const cp = c.codePointAt(0), l = seg[seg.length - 1]; if (l && l.b === cp - 1) l.b = cp; else seg.push({ a: cp, b: cp, d: i + 1 - cp }); }); seg.push({ a: 0xffff, b: 0xffff, d: 1 });
  const cmap = buf(), n = seg.length, sr = 2 * 2 ** Math.floor(Math.log2(n)); cmap.u16(0); cmap.u16(1); cmap.u16(3); cmap.u16(1); cmap.u32(12); cmap.u16(4); cmap.u16(16 + 8 * n); cmap.u16(0); cmap.u16(2 * n); cmap.u16(sr); cmap.u16(Math.log2(sr / 2)); cmap.u16(2 * n - sr);
  for (const s of seg) cmap.u16(s.b); cmap.u16(0); for (const s of seg) cmap.u16(s.a); for (const s of seg) cmap.u16(s.d); for (let i = 0; i < n; i++) cmap.u16(0);
  const A = 930, De = -215, head = buf(); head.u32(0x10000); head.u32(0x10000); head.u32(0); head.u32(0x5f0f3cf5); head.u16(3); head.u16(1000); for (let i = 0; i < 4; i++) head.u32(0); for (const v of [bx0, by0, bx1, by1]) head.u16(v); head.u16(weight > 700 ? 1 : 0); head.u16(8); head.u16(2); head.u16(1); head.u16(0);
  const hhea = buf(); hhea.u32(0x10000); for (const v of [A, De, 0, aw, 0, 0, bx1, 1, 0, 0, 0, 0, 0, 0, 0, glyphs.length]) hhea.u16(v);
  const maxp = buf(); maxp.u32(0x10000); for (const v of [glyphs.length, mp, mc, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0]) maxp.u16(v);
  const post = buf(); post.u32(0x30000); post.u32(0); post.u16(-90); post.u16(60); for (let i = 0; i < 5; i++) post.u32(0);
  const os2 = buf(); for (const v of [4, 480, weight, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 60, 300, 0]) os2.u16(v); for (let i = 0; i < 10; i++) os2.u8(0); for (let i = 0; i < 4; i++) os2.u32(0); os2.u32(0x4d414d41); for (const v of [weight > 700 ? 0x20 : 0x40, 32, 0xfffd, A, De, 0, A, -De]) os2.u16(v); os2.u32(3); os2.u32(0); for (const v of [XH, CAP, 0, 32, 1]) os2.u16(v);
  const nm = buf(), strs = [[1, name], [2, 'Regular'], [3, name + weight], [4, name], [6, name]]; nm.u16(0); nm.u16(strs.length); nm.u16(6 + 12 * strs.length); let off = 0; for (const [id, s] of strs) { for (const v of [3, 1, 0x409, id, s.length * 2, off]) nm.u16(v); off += s.length * 2; } for (const [, s] of strs) for (const c of s) nm.u16(c.charCodeAt(0));
  const T = { 'OS/2': os2, cmap, glyf, head, hhea, hmtx, loca, maxp, name: nm, post }, tags = Object.keys(T).sort(), nt = tags.length, sr2 = 16 * 2 ** Math.floor(Math.log2(nt)), out = buf();
  const sum = (a) => { let s = 0; for (let i = 0; i < a.length; i += 4) s = (s + ((a[i] << 24) | ((a[i + 1] || 0) << 16) | ((a[i + 2] || 0) << 8) | (a[i + 3] || 0))) >>> 0; return s >>> 0; };
  out.u32(0x10000); for (const v of [nt, sr2, Math.log2(sr2 / 16), nt * 16 - sr2]) out.u16(v); let o = 12 + 16 * nt;
  for (const t of tags) { for (const c of t) out.u8(c.charCodeAt(0)); out.u32(sum(T[t].a)); out.u32(o); out.u32(T[t].a.length); o += (T[t].a.length + 3) & ~3; }
  const size = o, bytes = new Uint8Array(size); bytes.set(out.a, 0); o = 12 + 16 * nt; let headAt = 0; for (const t of tags) { if (t === 'head') headAt = o; bytes.set(T[t].a, o); o += (T[t].a.length + 3) & ~3; }
  const adj = (0xb1b0afba - sum(bytes)) >>> 0; new DataView(bytes.buffer).setUint32(headAt + 8, adj); return bytes;
}
export function makeFont(weight) { const fat = weight > 700; return sfnt(letters(fat ? 152 : 104, fat ? 126 : 88), FAMILY, weight); }

let done = null;
export function loadLettering() {
  if (done) return done;
  if (typeof FontFace === 'undefined' || typeof document === 'undefined' || !document.fonts) return (done = Promise.resolve(false));
  done = (async () => {
    try { const F = [[500, '100 749'], [900, '750 950']].map(([w, range]) => new FontFace(FAMILY, makeFont(w).buffer, { weight: range, style: 'normal' })); for (const f of await Promise.all(F.map((f) => f.load()))) document.fonts.add(f); return true; }
    catch (err) { console.warn('[lettering] the game\'s own letters did not load, the system\'s are used:', err); return false; }
  })();
  return done;
}
