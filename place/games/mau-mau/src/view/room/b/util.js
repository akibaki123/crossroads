// Version B's shared helpers: a seeded random, world-space texture coordinates, a few colour helpers, and the painters
// for the small textures (wallpaper, parquet, kilim rugs, lace, floral fabric, wood grain, doily). Pure: nothing is kept
// between calls except the pure functions themselves.

export const PI = Math.PI, TAU = Math.PI * 2;

// a seeded random: rand = R(seed); rand() -> 0..1
export function R(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// replace a geometry's uv with world-space (metres * scale), picking for every vertex the two axes across its dominant normal axis
export function worldUV(geo, scale = 1, ox = 0, oy = 0) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); }
    else if (ax >= az) { u = p.getZ(i); v = p.getY(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv.setXY(i, u * scale + ox, v * scale + oy);
  }
  uv.needsUpdate = true;
  return geo;
}

// colour helpers on 0xRRGGBB
export const mix = (a, b, t) => {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return ((ar + (br - ar) * t) << 16) | ((ag + (bg - ag) * t) << 8) | (ab + (bb - ab) * t) | 0;
};
export const hex = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');

// the colours of B's flat, all in one place so the pieces agree
export const PAL = {
  walnut: 0x5a2c18, walnutLo: 0x3c1c10, walnutHi: 0x7a3e22, brass: 0xd8a838,
  cream: 0xf1e3c2, creamLo: 0xd8c496, paper: 0xf4ead0,
  teal: 0x2f8a78, tealLo: 0x1f6a5c, mustard: 0xe2a63a, orange: 0xd9622b, red: 0xb81e2c, redLo: 0x7e1220,
  green: 0x3d7a46, greenLo: 0x275a34, olive: 0x7c8a3a, rose: 0xd88aa0, sky: 0x7ab8e0,
  white: 0xf6f2e6, plastic: 0xf2efe4, ink: 0x2a1a14,
};

// ---------------------------------------------------------------------------------------------------- painters (draw(x, w, h))
// a crocheted doily: a round of loops and a star, white on a transparent ground (tint it with the vertex colour)
export function paintDoily(x, w, h) {
  const cx = w / 2, cy = h / 2, r = w * 0.47;
  x.clearRect(0, 0, w, h); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineWidth = Math.max(2, w * 0.018); x.lineCap = 'round';
  // scalloped rim
  const n = 18;
  for (let i = 0; i < n; i++) { const a = i / n * TAU; x.beginPath(); x.arc(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, r * 0.11, 0, TAU); x.stroke(); }
  x.beginPath(); x.arc(cx, cy, r * 0.78, 0, TAU); x.stroke();
  x.beginPath(); x.arc(cx, cy, r * 0.5, 0, TAU); x.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * 0.2, cy + Math.sin(a) * r * 0.2); x.lineTo(cx + Math.cos(a) * r * 0.76, cy + Math.sin(a) * r * 0.76); x.stroke(); }
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; x.beginPath(); x.arc(cx + Math.cos(a) * r * 0.64, cy + Math.sin(a) * r * 0.64, r * 0.07, 0, TAU); x.fill(); }
  x.beginPath(); x.arc(cx, cy, r * 0.16, 0, TAU); x.fill();
}

// wallpaper: a bold mustard ground with a staggered grid of orange and cream medallions and little teal sprigs. Tiles in both directions.
export function paintWallpaper(x, w, h) {
  x.fillStyle = '#e9b560'; x.fillRect(0, 0, w, h);
  // faint vertical stripes of a slightly lighter tone
  x.fillStyle = 'rgba(255,240,190,0.28)';
  for (let i = 0; i < 4; i++) x.fillRect(i * w / 4 + w / 8 - 5, 0, 10, h);
  const med = (cx, cy, s) => {
    x.fillStyle = '#d9622b'; x.beginPath(); x.arc(cx, cy, s, 0, TAU); x.fill();
    x.fillStyle = '#f6e6b8'; x.beginPath(); x.arc(cx, cy, s * 0.74, 0, TAU); x.fill();
    x.fillStyle = '#b8402a';
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.beginPath(); x.ellipse(cx + Math.cos(a) * s * 0.46, cy + Math.sin(a) * s * 0.46, s * 0.2, s * 0.09, a, 0, TAU); x.fill(); }
    x.fillStyle = '#2f8a78'; x.beginPath(); x.arc(cx, cy, s * 0.2, 0, TAU); x.fill();
  };
  const sprig = (cx, cy, s) => {
    x.strokeStyle = '#2f8a78'; x.lineWidth = s * 0.14; x.lineCap = 'round';
    x.beginPath(); x.moveTo(cx, cy + s); x.lineTo(cx, cy - s); x.stroke();
    x.fillStyle = '#2f8a78';
    for (const [dy, d] of [[-0.5, -1], [-0.1, 1], [0.35, -1]]) { x.beginPath(); x.ellipse(cx + d * s * 0.42, cy + dy * s, s * 0.42, s * 0.17, d * -0.5, 0, TAU); x.fill(); }
  };
  med(w * 0.25, h * 0.25, w * 0.19); med(w * 0.75, h * 0.75, w * 0.19);
  sprig(w * 0.75, h * 0.25, w * 0.12); sprig(w * 0.25, h * 0.75, w * 0.12);
  x.fillStyle = '#f6e6b8'; for (const [px, py] of [[0.5, 0.5], [0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0], [0.5, 1], [0, 0.5], [1, 0.5]]) { x.beginPath(); x.arc(px * w, py * h, w * 0.035, 0, TAU); x.fill(); }
}

// parquet: short planks in a brick pattern, each its own warm brown, with dark seams
export function paintParquet(x, w, h) {
  const r = R(11), rows = 8, cols = 4, bh = h / rows, bw = w / cols;
  for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
    const off = (j % 2) * bw / 2, t = r();
    x.fillStyle = `rgb(${Math.round(150 + t * 40)},${Math.round(92 + t * 30)},${Math.round(48 + t * 22)})`;
    x.fillRect(i * bw + off, j * bh, bw, bh);
    x.fillStyle = 'rgba(70,36,16,0.35)';
    for (let g = 0; g < 4; g++) x.fillRect(i * bw + off + 2, j * bh + 4 + g * bh / 4 + r() * 3, bw - 4, 1.5);
    x.strokeStyle = 'rgba(40,20,8,0.75)'; x.lineWidth = 2; x.strokeRect(i * bw + off, j * bh, bw, bh);
  }
}

// a kilim: a red field with a ladder of nested diamonds, a border of zigzags, cream and navy and mustard. Reads at a glance, tiles never.
export function paintKilim(x, w, h, o = {}) {
  const red = o.red || '#b8202a', dark = o.dark || '#6a0f1c', cream = '#f2e2b8', navy = '#1e2a5a', gold = '#e8a830';
  x.fillStyle = red; x.fillRect(0, 0, w, h);
  const u = Math.min(w, h) / 40;
  // border bands
  const band = (inset, col, thick) => { x.strokeStyle = col; x.lineWidth = thick; x.strokeRect(inset, inset, w - inset * 2, h - inset * 2); };
  band(u * 0.8, navy, u * 1.6); band(u * 2.6, cream, u * 1.1); band(u * 4.4, dark, u * 1.8);
  // zigzag between bands
  x.strokeStyle = gold; x.lineWidth = u * 0.8; x.lineJoin = 'miter';
  const zig = (x0, y0, x1, y1, n) => { x.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n, px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t, off = (i % 2 ? 1 : -1) * u * 1.0; if (x0 === x1) x.lineTo(px + off, py); else x.lineTo(px, py + off); } x.stroke(); };
  const zi = u * 6.8, nz = Math.round(w / (u * 2.2)), nzv = Math.round(h / (u * 2.2));
  zig(zi, zi, w - zi, zi, nz); zig(zi, h - zi, w - zi, h - zi, nz); zig(zi, zi, zi, h - zi, nzv); zig(w - zi, zi, w - zi, h - zi, nzv);
  // the field: diamonds down the middle
  const cx = w / 2, n = o.n || 3, span = (h - u * 16) / n, ry = span * 0.5, rx = Math.min(w * 0.3, span * 0.62);
  for (let i = 0; i < n; i++) {
    const cy = u * 8 + span * (i + 0.5);
    const dia = (rr, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(cx, cy - ry * rr); x.lineTo(cx + rx * rr, cy); x.lineTo(cx, cy + ry * rr); x.lineTo(cx - rx * rr, cy); x.closePath(); x.fill(); };
    dia(1, navy); dia(0.82, cream); dia(0.64, dark); dia(0.4, gold); dia(0.18, navy);
    // hooks on the points
    x.fillStyle = cream;
    for (const [dx, dy] of [[1, 0], [-1, 0]]) { x.fillRect(cx + dx * rx * 1.02 - u * 0.5 + (dx > 0 ? 0 : -u * 1.4), cy - u * 0.5, u * 1.9, u); }
  }
  // little squares in the corners of the field
  x.fillStyle = cream;
  for (const [fx, fy] of [[0.18, 0.18], [0.82, 0.18], [0.18, 0.82], [0.82, 0.82]]) { x.fillRect(w * fx - u, h * fy - u, u * 2, u * 2); x.fillStyle = navy; x.fillRect(w * fx - u * 0.45, h * fy - u * 0.45, u * 0.9, u * 0.9); x.fillStyle = cream; }
}

// lace for the curtains: white on clear. Rows of scalloped flowers; transparency does the rest.
export function paintLace(x, w, h) {
  x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,250,0.95)'; x.fillStyle = 'rgba(255,255,250,0.9)'; x.lineWidth = Math.max(1.5, w * 0.008);
  const cols = 8, rows = 12, cw = w / cols, rh = h / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const cx = (i + 0.5 + (j % 2) * 0.5) * cw, cy = (j + 0.5) * rh, s = cw * 0.34;
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; x.beginPath(); x.ellipse(cx + Math.cos(a) * s * 0.5, cy + Math.sin(a) * s * 0.5, s * 0.5, s * 0.2, a, 0, TAU); x.stroke(); }
    x.beginPath(); x.arc(cx, cy, s * 0.14, 0, TAU); x.fill();
  }
  // a heavy scalloped hem at the bottom
  for (let i = 0; i < cols * 2; i++) { x.beginPath(); x.arc((i + 0.5) * w / (cols * 2), h - h * 0.02, w / (cols * 4), 0, PI); x.fill(); }
  x.fillRect(0, h - h * 0.045, w, h * 0.012);
  x.fillStyle = 'rgba(255,255,250,0.55)'; x.fillRect(0, 0, w, h * 0.012); // the heading
}

// green floral sofa cloth: deep green with cream and pink blossoms and leaves, tiles both ways
export function paintFloral(x, w, h, o = {}) {
  const g = o.ground || '#3a7a48'; x.fillStyle = g; x.fillRect(0, 0, w, h);
  const r = R(5);
  // darker leaf sprays
  for (let i = 0; i < 16; i++) { const px = r() * w, py = r() * h; x.fillStyle = 'rgba(20,60,30,0.55)'; x.beginPath(); x.ellipse(px, py, w * 0.07, w * 0.025, r() * PI, 0, TAU); x.fill(); }
  const flower = (cx, cy, s, col) => {
    x.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; x.beginPath(); x.arc(cx + Math.cos(a) * s * 0.5, cy + Math.sin(a) * s * 0.5, s * 0.42, 0, TAU); x.fill(); }
    x.fillStyle = '#f2c230'; x.beginPath(); x.arc(cx, cy, s * 0.3, 0, TAU); x.fill();
  };
  const pts = [[0.2, 0.2], [0.7, 0.12], [0.45, 0.55], [0.1, 0.75], [0.85, 0.65], [0.62, 0.92]];
  pts.forEach(([a, b], i) => { for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) flower(a * w + dx * w, b * h + dy * h, w * (i % 2 ? 0.1 : 0.13), i % 2 ? '#f4e4c0' : '#e88aa4'); });
}

// wood grain for panels: long streaks in the walnut colours (greyscale-ish tint, the vertex colour multiplies it)
export function paintWood(x, w, h) {
  const r = R(3); x.fillStyle = '#d8d0c8'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${90 + r() * 40},${70 + r() * 30},${60},${0.12 + r() * 0.25})`; x.lineWidth = 1 + r() * 3; const y0 = r() * h; x.beginPath(); x.moveTo(0, y0); x.bezierCurveTo(w * 0.3, y0 + (r() - 0.5) * 14, w * 0.7, y0 + (r() - 0.5) * 14, w, y0 + (r() - 0.5) * 8); x.stroke(); }
}
