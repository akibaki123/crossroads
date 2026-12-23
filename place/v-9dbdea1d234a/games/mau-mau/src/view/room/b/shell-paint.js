// B / shell: its pictures (the looks round, 22 Dec): the wallpaper, the herringbone parquet, the woven rugs, the lace, the city outside, and the sheet of
// "age" (what forty years leave on a flat: the soft dark under furniture, a water stain, the paler patch where a picture hung, a child's drawing, soot).
import { PI, TAU, R } from './util.js';

// one wallpaper tile, 0.9 m: his bold medallions and sprigs, printed properly: petals over petals, a dotted ring, a printer's shadow, a faint stripe and a weave
export function paintPaper(x, w, h) {
  const r = R(4); x.fillStyle = '#e6b15e'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? 'rgba(255,238,184,0.20)' : 'rgba(196,122,44,0.10)'; x.fillRect(i * w / 8 + 6, 0, w / 8 - 12, h); }
  for (let i = 0; i < 8; i++) { x.strokeStyle = 'rgba(255,244,204,0.34)'; x.lineWidth = 2.5; for (const o of [6, w / 8 - 6]) { x.beginPath(); x.moveTo(i * w / 8 + o, 0); x.lineTo(i * w / 8 + o, h); x.stroke(); } }
  const petal = (cx, cy, a, r0, L, wd, col) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = col; x.beginPath(); x.moveTo(r0, 0); x.bezierCurveTo(r0 + L * 0.3, -wd, r0 + L * 0.85, -wd, r0 + L, 0); x.bezierCurveTo(r0 + L * 0.85, wd, r0 + L * 0.3, wd, r0, 0); x.fill(); x.restore(); };
  const disc = (cx, cy, s, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, s, 0, TAU); x.fill(); };
  const med = (cx, cy, s) => {
    disc(cx + s * 0.035, cy + s * 0.045, s * 1.07, 'rgba(120,60,16,0.20)');
    x.fillStyle = '#cf5626'; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; disc(cx + Math.cos(a) * s * 0.97, cy + Math.sin(a) * s * 0.97, s * 0.115, '#cf5626'); }
    disc(cx, cy, s, '#d9622b'); for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * TAU; disc(cx + Math.cos(a) * s * 0.875, cy + Math.sin(a) * s * 0.875, s * 0.03, '#f7dfa2'); }
    disc(cx, cy, s * 0.77, '#f6e6b8');
    for (let i = 0; i < 8; i++) petal(cx, cy, (i + 0.5) / 8 * TAU, s * 0.22, s * 0.44, s * 0.10, '#efb65a');
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; petal(cx, cy, a, s * 0.2, s * 0.52, s * 0.15, '#b83e28'); petal(cx, cy, a, s * 0.26, s * 0.36, s * 0.06, '#e2744a'); }
    disc(cx, cy, s * 0.225, '#24705f'); disc(cx, cy, s * 0.165, '#2f8a78'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; disc(cx + Math.cos(a) * s * 0.1, cy + Math.sin(a) * s * 0.1, s * 0.024, '#f6e6b8'); }
  };
  const leaf = (cx, cy, a, L, wd) => { petal(cx, cy, a, 0, L, wd, '#2b7d6b'); x.save(); x.translate(cx, cy); x.rotate(a); x.strokeStyle = 'rgba(214,232,190,0.55)'; x.lineWidth = L * 0.035; x.beginPath(); x.moveTo(L * 0.1, 0); x.lineTo(L * 0.85, 0); x.stroke(); x.restore(); };
  const sprig = (cx, cy, s) => {
    x.strokeStyle = '#2b7d6b'; x.lineWidth = s * 0.11; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - s * 0.06, cy + s * 1.05); x.quadraticCurveTo(cx + s * 0.12, cy, cx, cy - s * 0.8); x.stroke();
    for (const [dy, a, L] of [[0.62, -0.45, 0.8], [0.45, PI + 0.45, 0.8], [0.08, -0.55, 0.72], [-0.12, PI + 0.55, 0.7]]) leaf(cx + s * 0.03, cy + dy * s, a, L * s, s * 0.2);
    disc(cx, cy - s * 0.92, s * 0.2, '#cf5626'); disc(cx - s * 0.16, cy - s * 0.78, s * 0.13, '#d9622b'); disc(cx + s * 0.17, cy - s * 0.78, s * 0.13, '#d9622b'); disc(cx, cy - s * 0.92, s * 0.08, '#f6e6b8');
  };
  med(w * 0.25, h * 0.25, w * 0.178); med(w * 0.75, h * 0.75, w * 0.178); sprig(w * 0.75, h * 0.25, w * 0.105); sprig(w * 0.25, h * 0.75, w * 0.105);
  for (const [px, py] of [[0.5, 0.5], [0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0], [0.5, 1], [0, 0.5], [1, 0.5]]) { const X = px * w, Y = py * h, s = w * 0.03; for (let i = 0; i < 4; i++) petal(X, Y, i * PI / 2 + PI / 4, s * 0.2, s, s * 0.34, '#f6e6b8'); disc(X, Y, s * 0.28, '#cf5626'); }
  for (let i = 0; i < 5200; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,250,226,0.07)' : 'rgba(110,62,18,0.055)'; if (r() < 0.5) x.fillRect(r() * w, r() * h, 5 + r() * 12, 1.4); else x.fillRect(r() * w, r() * h, 1.4, 5 + r() * 12); }   // the paper's tooth
  x.fillStyle = 'rgba(96,54,16,0.16)'; x.fillRect(0, 0, 2, h);                                                                                            // where two strips meet
}

// parquet: a herringbone of oak staves, 7 x 28 cm, every one its own piece of wood (16 x 16 staves' widths a tile, laid at 45 degrees by the uv)
export function paintHerringbone(x, w, h) {
  const r = R(11), N = 16, c = w / N; x.fillStyle = '#4a2812'; x.fillRect(0, 0, w, h);
  const tones = [[176, 112, 60], [160, 98, 50], [188, 124, 70], [148, 88, 44], [170, 104, 56], [140, 82, 42], [182, 116, 58]];
  const stave = (sx, sy, W, H, seed) => {
    const q = R(seed), t = tones[(q() * tones.length) | 0], k = 0.94 + q() * 0.12, hz = W > H, L = hz ? W : H, B = hz ? H : W;
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      const X = sx + ox, Y = sy + oy; if (X > w || Y > h || X + W < 0 || Y + H < 0) continue;
      x.save(); x.translate(X, Y); if (!hz) { x.translate(W, 0); x.rotate(PI / 2); }
      const g = x.createLinearGradient(0, 0, 0, B); g.addColorStop(0, `rgb(${t.map((v) => Math.round(v * k * 1.12)).join(',')})`); g.addColorStop(0.14, `rgb(${t.map((v) => Math.round(v * k)).join(',')})`); g.addColorStop(0.9, `rgb(${t.map((v) => Math.round(v * k * 0.95)).join(',')})`); g.addColorStop(1, `rgb(${t.map((v) => Math.round(v * k * 0.74)).join(',')})`);
      x.fillStyle = g; x.fillRect(1.6, 1.6, L - 3.2, B - 3.2);
      const p = R(seed + 7); for (let i = 0; i < 12; i++) { const y = 4 + p() * (B - 8); x.strokeStyle = p() < 0.6 ? `rgba(84,44,16,${0.12 + p() * 0.22})` : 'rgba(236,184,120,0.18)'; x.lineWidth = 1 + p() * 2; x.beginPath(); x.moveTo(3, y); x.bezierCurveTo(L * 0.3, y + (p() - 0.5) * 9, L * 0.7, y + (p() - 0.5) * 9, L - 3, y + (p() - 0.5) * 5); x.stroke(); }
      if (p() < 0.16) { x.strokeStyle = 'rgba(70,34,12,0.4)'; for (let i = 1; i < 4; i++) { x.lineWidth = 1.5; x.beginPath(); x.ellipse(L * 0.6, B * 0.5, i * 6, i * 2.6, 0, 0, TAU); x.stroke(); } }
      x.restore();
    }
  };
  for (let s = 0; s < N; s++) for (let k = 0; k < 2; k++) { stave((s + 8 * k) % N * c, s * c, 4 * c, c, 100 + s * 7 + k * 531); const col = s, row = ((col - 7 + 8 * k) % N + N) % N; stave(col * c, row * c, c, 4 * c, 900 + s * 11 + k * 777); }
  void r;
}

// a kilim, woven: every knot a cell of a grid (gw x gh), so every slope steps as it does on a loom. His rug: the red field with the diamonds down the
// middle, the navy and cream bands, the gold zigzag; now with hooks on the diamonds, a border of teeth, small stars in the field and a dyer's uneven red
export function paintRug(x, w, h, { gw = 200, gh = 152, n = 3, along = 'x', seed = 3 } = {}) {
  const C = { navy: [28, 38, 84], cream: [240, 224, 180], dark: [102, 16, 28], gold: [226, 160, 44], red: [182, 32, 40], teal: [34, 110, 98], black: [30, 20, 26], rose: [206, 92, 70] };
  const cx = w / gw, cy = h / gh, r = R(seed), row = []; for (let j = 0; j < gh; j++) row.push(0.95 + 0.06 * Math.sin(j * 0.13 + seed) + (r() - 0.5) * 0.05);
  const L = along === 'x' ? gw : gh, S = along === 'x' ? gh : gw, bw = 23, span = (L - bw * 2) / n, ry = Math.floor(S / 2 - bw - 3), rx = Math.floor(span / 2 - 3);
  const col = (i, j) => {
    const a = along === 'x' ? i : j, b = along === 'x' ? j : i, A = L - 1 - a, B = S - 1 - b, d = Math.min(a, b, A, B), run = Math.min(b, B) <= Math.min(a, A) ? a : b;   // d: how far in from the edge; run: along that edge
    if (d < 3) return 'navy'; if (d < 5) return 'cream'; if (d < 6) return 'black';
    if (d < 14) { const m = ((run % 12) + 12) % 12, tooth = Math.abs(m - 5.5) + 0.5; return d - 6 < 8 - tooth * 1.25 ? ((Math.floor(run / 12) % 3) === 0 ? 'teal' : (Math.floor(run / 12) % 3) === 1 ? 'red' : 'navy') : 'cream'; }
    if (d < 15) return 'black'; if (d < 17) return 'dark';
    { const m = Math.abs(((run % 8) + 8) % 8 - 4); if (d >= 17 && d < 23 && (d - 17 === m || d - 18 === m)) return 'gold'; } if (d < bw - 1) return 'dark';
    // the field: the diamond of this stretch, in steps of 2
    const u = a - bw, k = Math.max(0, Math.min(n - 1, Math.floor(u / span))), da = Math.abs(u - (k + 0.5) * span + 0.5), db = Math.abs(b - (S - 1) / 2), qa = Math.floor(da / 2) * 2, qb = Math.floor(db / 2) * 2, e = qa / rx + qb / ry;
    if (e < 1.0) { const t = Math.floor(e * 11); if (t < 1) return 'cream'; return ['cream', 'navy', 'gold', 'gold', 'dark', 'cream', 'cream', 'teal', 'navy', 'navy', 'cream'][Math.min(10, t)] ; }
    // hooks: little rams' horns off each side of the diamond
    if (e < 1.16) { const m = (qb + (qa % 4)) % 12; if (m < 4) return 'gold'; }
    // stars in the corners between two diamonds
    const ca = Math.min(Math.abs(u - k * span), Math.abs(u - (k + 1) * span)), cb = Math.abs(db - ry * 0.68), st = Math.max(ca, cb), sd = ca + cb;
    if (sd < 9) return sd < 3 ? 'cream' : st < 5 && (ca < 2 || cb < 2) ? 'gold' : sd < 7 ? 'navy' : 'rose';
    return 'red';
  };
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const c = C[col(i, j)], k = row[j] * (0.96 + r() * 0.08); x.fillStyle = `rgb(${Math.min(255, Math.round(c[0] * k))},${Math.min(255, Math.round(c[1] * k))},${Math.min(255, Math.round(c[2] * k))})`; x.fillRect(Math.floor(i * cx), Math.floor(j * cy), Math.ceil(cx) + 1, Math.ceil(cy) + 1); }
  x.fillStyle = 'rgba(20,6,8,0.20)'; for (let j = 0; j < gh; j++) x.fillRect(0, Math.floor((j + 1) * cy) - 1, w, 1); x.fillStyle = 'rgba(255,236,200,0.07)'; for (let i = 0; i < gw; i++) x.fillRect(Math.floor(i * cx), 0, 1, h);   // the wefts and the warp
}

// lace: a net you see the evening through, roses on it, thicker toward a scalloped hem (white on clear; 512 x 1024, v up)
export function paintLaceFine(x, w, h) {
  x.clearRect(0, 0, w, h); const W = (a) => `rgba(255,253,244,${a})`; x.lineCap = 'round';
  x.fillStyle = W(0.14); x.fillRect(0, 0, w, h);                                                                              // the thread's haze
  x.strokeStyle = W(0.5); x.lineWidth = 1.4; for (let i = -h; i < w; i += 14) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke(); }
  const rose = (cx, cy, s) => { x.fillStyle = W(0.92); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; x.beginPath(); x.ellipse(cx + Math.cos(a) * s * 0.62, cy + Math.sin(a) * s * 0.62, s * 0.4, s * 0.23, a, 0, TAU); x.fill(); } x.beginPath(); x.arc(cx, cy, s * 0.34, 0, TAU); x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = s * 0.07; x.strokeStyle = '#000'; x.beginPath(); x.arc(cx, cy, s * 0.22, 0, TAU); x.stroke(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; x.beginPath(); x.moveTo(cx + Math.cos(a) * s * 0.5, cy + Math.sin(a) * s * 0.5); x.lineTo(cx + Math.cos(a) * s * 0.86, cy + Math.sin(a) * s * 0.86); x.stroke(); } x.globalCompositeOperation = 'source-over'; };
  const spray = (cx, cy, s, d) => { x.strokeStyle = W(0.85); x.lineWidth = s * 0.09; x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + d * s * 0.9, cy - s * 0.2, cx + d * s * 1.5, cy - s * 1.0); x.stroke(); x.fillStyle = W(0.85); for (let k = 1; k < 5; k++) { const t = k / 5, px = cx + d * s * 1.5 * t, py = cy - s * 1.0 * t * t; for (const q of [-1, 1]) { x.beginPath(); x.ellipse(px + q * s * 0.12, py + q * s * 0.17, s * 0.2, s * 0.09, d * -0.6 + q * 0.7, 0, TAU); x.fill(); } } };
  for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) { const px = (c + 0.5 + (r % 2) * 0.5) * w / 2, py = h * (0.1 + r * 0.17); rose(px, py, w * 0.075); spray(px, py, w * 0.09, 1); spray(px, py, w * 0.09, -1); }
  for (let c = 0; c < 2; c++) { const px = (c + 0.5) * w / 2; rose(px, h * 0.8, w * 0.14); spray(px, h * 0.8, w * 0.13, 1); spray(px, h * 0.8, w * 0.13, -1); }
  x.fillStyle = W(0.72); x.fillRect(0, h * 0.905, w, h * 0.012); x.fillRect(0, h * 0.93, w, h * 0.02);
  for (let i = 0; i < 8; i++) { x.beginPath(); x.arc((i + 0.5) * w / 8, h * 0.948, w / 16, 0, PI); x.fill(); } x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc((i + 0.5) * w / 8, h * 0.955, w / 44, 0, TAU); x.fill(); } x.globalCompositeOperation = 'source-over';
  x.fillStyle = W(0.6); x.fillRect(0, 0, w, h * 0.02);
}

// the city outside: a December dusk over the blocks. BLOCKS [x, width, height, colour, storeys lit from here] in shares of the picture: the lit windows are
// their own little squares (shell.js), so people out there can come home, go to bed and jump up at a goal
export const BLOCKS = [[0.015, 0.15, 0.47, '#3b3162'], [0.18, 0.1, 0.35, '#463a6e'], [0.36, 0.13, 0.4, '#43376c'], [0.67, 0.12, 0.37, '#463a6e'], [0.83, 0.17, 0.44, '#3b3162'], [0.235, 0.17, 0.62, '#29234f'], [0.56, 0.15, 0.55, '#272049']];
export function paintDusk(x, w, h) {
  const r = R(8), s = x.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#1d2357'); s.addColorStop(0.42, '#5a4488'); s.addColorStop(0.7, '#c0688c'); s.addColorStop(0.9, '#f2a064'); x.fillStyle = s; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,250,230,${0.3 + r() * 0.6})`; const q = 1 + r() * 1.8; x.fillRect(r() * w, r() * h * 0.36, q, q); }
  const mx = w * 0.46, my = h * 0.2, g = x.createRadialGradient(mx, my, 20, mx, my, 150); g.addColorStop(0, 'rgba(255,236,170,0.55)'); g.addColorStop(1, 'rgba(255,220,150,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = '#ffeaa6'; x.beginPath(); x.arc(mx, my, 44, 0, TAU); x.fill(); x.fillStyle = 'rgba(222,184,108,0.55)'; for (const [a, b, q] of [[-14, -10, 9], [12, 8, 12], [-6, 20, 6], [18, -18, 5]]) { x.beginPath(); x.arc(mx + a, my + b, q, 0, TAU); x.fill(); }   // the moon, still much too big
  x.fillStyle = 'rgba(70,52,110,0.55)'; for (const [cx, cy, q] of [[0.16, 0.26, 1], [0.8, 0.16, 1.2], [0.64, 0.33, 0.8]]) for (let k = -2; k <= 2; k++) { x.beginPath(); x.ellipse(w * cx + k * 34 * q, h * cy + Math.abs(k) * 5, 40 * q, 13 * q, 0, 0, TAU); x.fill(); }
  x.fillStyle = '#5b4a7c'; x.fillRect(w * 0.79, h * 0.42, 16, h * 0.4); x.fillStyle = '#c85a5a'; x.fillRect(w * 0.79, h * 0.45, 16, 12); x.fillRect(w * 0.79, h * 0.5, 16, 12); x.fillStyle = 'rgba(214,170,190,0.5)'; for (let k = 0; k < 6; k++) { x.beginPath(); x.ellipse(w * 0.8 + k * 20, h * 0.4 - k * 13, 16 + k * 7, 11 + k * 3, 0, 0, TAU); x.fill(); }   // the heating plant and its plume
  for (const [bx, bw, bh, c] of BLOCKS) {
    const X = bx * w, W = bw * w, Y = h - bh * h; x.fillStyle = c; x.fillRect(X, Y, W, bh * h); x.fillStyle = 'rgba(255,255,255,0.05)'; for (let k = 0; k < bh * h; k += 27) x.fillRect(X, Y + k, W, 3); x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(X + W * 0.86, Y, W * 0.14, bh * h);
    x.fillStyle = '#eef0fb'; x.fillRect(X - 3, Y - 6, W + 6, 8); x.strokeStyle = '#1c1838'; x.lineWidth = 3; for (let k = 0; k < 3; k++) { const ax = X + W * (0.2 + k * 0.27); x.beginPath(); x.moveTo(ax, Y - 4); x.lineTo(ax, Y - 34 - k * 7); x.moveTo(ax - 10, Y - 28); x.lineTo(ax + 10, Y - 28); x.moveTo(ax - 7, Y - 20); x.lineTo(ax + 7, Y - 20); x.stroke(); }   // snow on the roof, a wood of aerials
  }
  x.fillStyle = '#cfd4ee'; x.beginPath(); x.moveTo(0, h); x.lineTo(0, h * 0.93); x.quadraticCurveTo(w * 0.3, h * 0.89, w * 0.55, h * 0.94); x.quadraticCurveTo(w * 0.8, h * 0.97, w, h * 0.92); x.lineTo(w, h); x.fill();
  for (const tx of [0.1, 0.52, 0.9]) { x.strokeStyle = '#1f1a36'; const br = (X, Y, a, L, d) => { if (d > 5) return; const X2 = X + Math.sin(a) * L, Y2 = Y - Math.cos(a) * L; x.lineWidth = 7 - d * 1.2; x.beginPath(); x.moveTo(X, Y); x.lineTo(X2, Y2); x.stroke(); br(X2, Y2, a - 0.35 - r() * 0.2, L * 0.74, d + 1); br(X2, Y2, a + 0.35 + r() * 0.2, L * 0.74, d + 1); }; br(tx * w, h * 0.95, 0, h * 0.085, 0); }   // bare trees
}
export function paintSnow(x, w, h) { const r = R(12); x.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const q = 1.6 + r() * 3.4, X = r() * w, Y = r() * h, g = x.createRadialGradient(X, Y, 0, X, Y, q); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(X - q, Y - q, q * 2, q * 2); } }

// the sheet of age, 4 x 2 cells of 256: 0 the soft dark a thing leaves under or behind it, 1 a water stain with its rings, 2 the paler patch where a picture hung
// (and its nail), 3 a child's crayon house, 4 soot, 5 a cobweb, 6 the pencil marks of a growing child, 7 a crack in the plaster
export const AGE = { dark: 0, stain: 1, pale: 2, kid: 3, soot: 4, web: 5, marks: 6, crack: 7 };
export function paintAge(x, w, h) {
  x.clearRect(0, 0, w, h); const c = w / 4, r = R(31), cell = (i, f) => { x.save(); x.translate((i % 4) * c, Math.floor(i / 4) * c); x.beginPath(); x.rect(0, 0, c, c); x.clip(); f(); x.restore(); };
  cell(0, () => { x.filter = 'blur(20px)'; x.fillStyle = 'rgba(22,8,2,1)'; x.fillRect(c * 0.22, c * 0.22, c * 0.56, c * 0.56); x.filter = 'none'; });
  cell(1, () => { for (const [k, a] of [[1, 0.24], [0.78, 0.16], [0.5, 0.12]]) { const P = []; for (let i = 0; i < 26; i++) { const t = i / 26 * TAU, q = c * 0.4 * k * (0.82 + 0.18 * Math.sin(t * 3 + 1) + 0.09 * Math.sin(t * 7)); P.push([c / 2 + Math.cos(t) * q, c / 2 + Math.sin(t) * q * 0.82]); } x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fillStyle = `rgba(150,96,34,${a * 0.5})`; x.fill(); x.strokeStyle = `rgba(120,70,20,${a * 1.5})`; x.lineWidth = 5; x.stroke(); } });
  cell(2, () => { x.fillStyle = 'rgba(255,240,196,0.42)'; x.fillRect(c * 0.14, c * 0.12, c * 0.72, c * 0.8); x.strokeStyle = 'rgba(110,60,20,0.30)'; x.lineWidth = 4; x.strokeRect(c * 0.14, c * 0.12, c * 0.72, c * 0.8); x.fillStyle = '#3a2a20'; x.beginPath(); x.arc(c / 2, c * 0.06, 4, 0, TAU); x.fill(); });
  cell(3, () => { x.lineWidth = 6; x.lineCap = 'round'; x.lineJoin = 'round'; const L = (col, P) => { x.strokeStyle = col; x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(p[0] * c + (r() - 0.5) * 5, p[1] * c + (r() - 0.5) * 5) : x.moveTo(p[0] * c, p[1] * c))); x.stroke(); };
    L('#c02a2a', [[0.2, 0.86], [0.2, 0.52], [0.5, 0.52], [0.5, 0.86], [0.2, 0.86]]); L('#2a4ac0', [[0.16, 0.53], [0.35, 0.3], [0.54, 0.53]]); L('#c02a2a', [[0.3, 0.86], [0.3, 0.68], [0.4, 0.68], [0.4, 0.86]]); L('#2a8a3a', [[0.04, 0.89], [0.3, 0.87], [0.6, 0.9], [0.97, 0.87]]);
    x.strokeStyle = '#e0a010'; x.beginPath(); x.arc(c * 0.8, c * 0.2, c * 0.08, 0, TAU); x.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; L('#e0a010', [[0.8 + Math.cos(a) * 0.11, 0.2 + Math.sin(a) * 0.11], [0.8 + Math.cos(a) * 0.17, 0.2 + Math.sin(a) * 0.17]]); }
    x.strokeStyle = '#8a2a8a'; x.beginPath(); x.arc(c * 0.74, c * 0.56, c * 0.065, 0, TAU); x.stroke(); L('#8a2a8a', [[0.74, 0.63], [0.74, 0.78], [0.67, 0.88]]); L('#8a2a8a', [[0.74, 0.78], [0.81, 0.88]]); L('#8a2a8a', [[0.62, 0.66], [0.74, 0.69], [0.88, 0.62]]); });
  cell(4, () => { const g = x.createRadialGradient(c / 2, c * 0.7, 4, c / 2, c * 0.55, c * 0.5); g.addColorStop(0, 'rgba(26,14,8,0.62)'); g.addColorStop(0.5, 'rgba(30,16,8,0.26)'); g.addColorStop(1, 'rgba(30,16,8,0)'); x.fillStyle = g; x.fillRect(0, 0, c, c); });
  cell(5, () => { x.strokeStyle = 'rgba(244,240,230,0.55)'; x.lineWidth = 1.6; for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * c * 0.95, Math.sin(a) * c * 0.95); x.stroke(); } for (let k = 1; k < 7; k++) { x.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2, q = c * 0.14 * k; if (!i) x.moveTo(q, 0); else { const b = (i - 0.5) / 6 * PI / 2; x.quadraticCurveTo(Math.cos(b) * q * 0.86, Math.sin(b) * q * 0.86, Math.cos(a) * q, Math.sin(a) * q); } } x.stroke(); } });
  cell(6, () => { x.strokeStyle = 'rgba(40,30,30,0.85)'; x.fillStyle = 'rgba(40,30,30,0.9)'; x.lineWidth = 4; x.font = 'bold 21px cursive, sans-serif'; [[0.9, "'83"], [0.76, "'84"], [0.62, "'85"], [0.5, "'86"], [0.36, "'87"], [0.18, "'89"]].forEach(([y, t], i) => { x.beginPath(); x.moveTo(c * 0.08, y * c); x.lineTo(c * 0.4, y * c - 2); x.stroke(); x.fillText((i % 2 ? '' : 'Mica ') + t, c * 0.46, y * c + 6); }); });
  cell(7, () => { x.strokeStyle = 'rgba(80,50,26,0.6)'; let X = 10, Y = c * 0.4; x.lineWidth = 3; x.beginPath(); x.moveTo(X, Y); for (let i = 0; i < 16; i++) { X += 8 + r() * 14; Y += (r() - 0.45) * 26; x.lineTo(X, Y); } x.stroke(); x.lineWidth = 1.6; x.beginPath(); x.moveTo(c * 0.45, c * 0.42); x.lineTo(c * 0.56, c * 0.62); x.lineTo(c * 0.54, c * 0.8); x.stroke(); });
}
