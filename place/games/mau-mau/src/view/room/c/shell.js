// C / shell: the room box and the wall plan's fixed spans (6 x 6 x 2.6, origin = the room's centre on the floor).
// East wall x=+3: window z -0.8..0.8, sill 0.85, top 2.2; the radiator under it, three plants on the sill, lace and heavy curtains.
// North wall z=-3: plain (the door is its own slot now, at x=-1.9); wallpaper, dado and skirting run through; a light switch by the new door.
// West wall x=-3: the hanging red rug, x -3, z -1..1, y 1.0..2.4. The floor rug 3.4 x 2.6 under the table.
// Lean (C): the flat's own details: a roller-stencilled dado ("rolna"), herringbone-ish parquet, a damp stain on the ceiling, snow
// outside the window. The radiator is bare: an empty `radiatorTop` marker sits at the middle of its top front edge for the socks slot.
// Meshes: walls, floor, main (vertex colour), hanging rug, floor rug, lace, glass, night outside = 8. The recesses (window reveal, the night behind the glass) go past the 6 x 6 on purpose.
import { PI, ext, mix, shade, tex, texMat } from './util.js';

const WALL_T = 1.5;               // metres of wall one texture tile covers (across)
const H = 2.6;

// ---------------------------------------------------------------------------------------------- textures
function wallPaint(x, w, h) {
  const R = (a, b) => a + Math.random() * (b - a);
  const yTop = (y) => h * (1 - y / H);             // metres up -> canvas y
  x.fillStyle = '#f1d5a6'; x.fillRect(0, 0, w, h);
  // mottled paint: faint darker and lighter dabs, wrapped so the tile joins up
  let s = 11; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 160; i++) {
    const px = rn() * w, py = rn() * yTop(1.35), r = 14 + rn() * 40; x.fillStyle = rn() < 0.5 ? 'rgba(255,238,200,0.12)' : 'rgba(190,140,80,0.07)';
    for (const dx of [-w, 0, w]) { x.beginPath(); x.ellipse(px + dx, py, r, r * 0.7, rn() * 3, 0, 7); x.fill(); }
  }
  // the dado: ochre, rolled over with a darker stencil of leaves and dots (a paint roller leaves a repeat)
  const y0 = yTop(1.2); x.fillStyle = '#c9a063'; x.fillRect(0, y0, w, h - y0);
  x.fillStyle = '#b48848'; const P = 64;
  for (let r = 0; r * P * 0.62 < h - y0 + P; r++) for (let c = -1; c * P < w + P; c++) {
    const cx = c * P + (r % 2 ? P / 2 : 0) + P / 2, cy = y0 + 18 + r * P * 0.62;
    x.save(); x.translate(cx, cy); x.rotate(r % 2 ? 0.5 : -0.5);
    x.beginPath(); x.moveTo(0, -18); x.quadraticCurveTo(14, -2, 0, 20); x.quadraticCurveTo(-14, -2, 0, -18); x.fill();
    x.fillStyle = '#dcb47a'; x.fillRect(-1, -12, 2, 24); x.fillStyle = '#b48848'; x.restore();
    x.beginPath(); x.arc(cx + P / 2, cy + P * 0.31, 4, 0, 7); x.fill();
  }
  // the band where dado meets wall: dark brown line, a cream one, a fine brown one
  x.fillStyle = '#6a4326'; x.fillRect(0, y0 - h * 0.012, w, h * 0.012);
  x.fillStyle = '#f6e6c4'; x.fillRect(0, y0 - h * 0.026, w, h * 0.014);
  x.fillStyle = '#9a6a3a'; x.fillRect(0, y0 - h * 0.032, w, h * 0.006);
  // roller streaks on the wall above
  x.fillStyle = 'rgba(160,110,60,0.06)'; for (let i = 0; i < 14; i++) x.fillRect(rn() * w, 0, 3 + rn() * 6, y0 - h * 0.04);
}
function parquet(x, w, h) {
  const pw = w / 8, ph = h / 2; let s = 3; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  x.fillStyle = '#4a2c18'; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 12; r++) for (let c = 0; c < 9; c++) {
    const offs = (r % 2) * pw / 2, px = c * pw - offs, py = r * (h / 12);
    const t = rn(); x.fillStyle = `rgb(${Math.round(112 + t * 42)},${Math.round(68 + t * 28)},${Math.round(36 + t * 16)})`;
    x.fillRect(px + 2, py + 2, pw - 4, h / 12 - 4);
    x.strokeStyle = 'rgba(40,20,8,0.28)'; x.lineWidth = 1; for (let k = 0; k < 3; k++) { const gy = py + 6 + rn() * (h / 12 - 12); x.beginPath(); x.moveTo(px + 4, gy); x.lineTo(px + pw - 4, gy + (rn() - 0.5) * 4); x.stroke(); }
  }
  void ph;
}
// the woven rug: cells of `cell` px, a fringe at the two short ends, guard stripes, a border of small stepped diamonds, a field of big
// ones. pal: { ground, a, b, c, d, line1, line2 } hex strings; kind 'floor' | 'hang'
function weave(x, w, h, o) {
  const cell = o.cell, fw = Math.round(w * 0.024);
  const nx = Math.floor((w - 2 * fw) / cell), ny = Math.floor(h / cell), ox = fw + ((w - 2 * fw) - nx * cell) / 2, oy = (h - ny * cell) / 2;
  const P = o.pal; x.fillStyle = P.ground; x.fillRect(0, 0, w, h);
  const C = (i, j, col) => { x.fillStyle = col; x.fillRect(ox + i * cell, oy + j * cell, cell + 0.5, cell + 0.5); };
  let s = o.seed; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const ring = [P.a, P.b, P.c, P.d, P.b, P.a];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const e = Math.min(i, j, nx - 1 - i, ny - 1 - j); let col = P.ground;
    if (e <= 1) col = P.line1; else if (e === 2) col = P.line2;
    else if (e <= 7) {
      col = P.band; const horiz = Math.min(j, ny - 1 - j) < Math.min(i, nx - 1 - i) || Math.min(j, ny - 1 - j) === Math.min(i, nx - 1 - i);
      const t = horiz ? i : j, u = e - 5, du = (t % 6) - 3; const d = Math.abs(u) + Math.abs(du);
      if (d <= 2) col = ring[2 - d + (Math.floor(t / 6) % 2)];
    } else if (e === 8) col = P.line2; else if (e === 9) col = P.line1;
    else {
      // field: big stepped diamonds on a brick lattice, small ones between
      const S = o.S, fi = i - 10, fj = j - 10; col = P.ground;
      const row = Math.floor((fj + S / 2) / S), cj = row * S, off = (row % 2) * (S / 2);
      let best = 99, bd = 0;
      for (let k = -1; k <= 1; k++) { const ci = Math.round((fi - off) / S + k) * S + off, di = Math.abs(fi - ci) + Math.abs(fj - cj); if (di < best) { best = di; bd = di; } }
      const R = Math.floor(S / 2) - 1;
      if (bd <= R) col = [P.a, P.b, P.c, P.d, P.b, P.a, P.c][(R - bd) % 7];
      else {
        // between the big ones: a small diamond at the lattice's gap
        const gj = (row + 0.5) * S - S / 2 + S / 2 + 0, ci2 = Math.round((fi - off - S / 2) / S) * S + off + S / 2;
        const gd = Math.abs(fi - ci2) + Math.abs(fj - (cj + S / 2)); void gj;
        if (gd <= 2) col = [P.d, P.a, P.b][gd];
      }
    }
    if (col !== P.ground) C(i, j, col);
  }
  if (o.medallion) {   // one big lozenge in the middle
    const mi = Math.round(nx / 2), mj = Math.round(ny / 2), R = o.medallion;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.abs(i) + Math.abs(j); if (d <= R) C(mi + i, mj + j, [P.line1, P.b, P.a, P.d, P.c, P.b][(R - d) % 6]); }
  }
  // wear and warp: the weave isn't perfect, light dust, a few lighter threads
  for (let i = 0; i < 260; i++) { x.fillStyle = rn() < 0.5 ? 'rgba(255,230,190,0.06)' : 'rgba(30,5,5,0.07)'; x.fillRect(rn() * w, rn() * h, cell * (1 + rn() * 3), cell * 0.5); }
  // the fringe at the two short ends: cream threads of uneven length
  x.fillStyle = P.ground; x.fillRect(0, 0, fw, h); x.fillRect(w - fw, 0, fw, h);
  for (let j = 0; j < h; j += 3) for (const side of [0, 1]) { const len = fw * (0.55 + rn() * 0.45); x.fillStyle = rn() < 0.7 ? '#efe3c6' : '#d9c9a4'; x.fillRect(side ? w - len : 0, j, len, 2); }
}
function nightOutside(x, w, h) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1230'); g.addColorStop(0.55, '#26224a'); g.addColorStop(0.85, '#5b3652'); g.addColorStop(1, '#7a4a52'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  let s = 5; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,240,${0.2 + rn() * 0.5})`; x.fillRect(rn() * w, rn() * h * 0.5, 2, 2); }
  // the moon
  x.fillStyle = '#f2ecd0'; x.beginPath(); x.arc(w * 0.78, h * 0.16, 26, 0, 7); x.fill(); x.fillStyle = '#0f1736'; x.beginPath(); x.arc(w * 0.78 + 11, h * 0.16 - 5, 24, 0, 7); x.fill();
  // the block across the street: a row of grey slabs with lit windows
  const blocks = [[0.0, 0.32, 0.22], [0.2, 0.42, 0.2], [0.42, 0.28, 0.24], [0.64, 0.38, 0.2], [0.82, 0.3, 0.2]];
  for (const [bx, bh, bw] of blocks) {
    const X = bx * w, Y = h * (1 - bh * 1.2), W = bw * w + 8; x.fillStyle = '#1b1830'; x.fillRect(X, Y, W, h - Y);
    for (let r = 0; r < 8; r++) for (let c = 0; c < Math.floor(W / 26); c++) { if (rn() < 0.42) { x.fillStyle = rn() < 0.8 ? '#f6c56a' : '#9fd0ff'; x.fillRect(X + 8 + c * 26, Y + 10 + r * 30, 12, 16); } else { x.fillStyle = '#2a2644'; x.fillRect(X + 8 + c * 26, Y + 10 + r * 30, 12, 16); } }
  }
  // a street lamp and its halo
  const hg = x.createRadialGradient(w * 0.5, h * 0.8, 3, w * 0.5, h * 0.8, 90); hg.addColorStop(0, 'rgba(255,214,130,0.9)'); hg.addColorStop(1, 'rgba(255,214,130,0)'); x.fillStyle = hg; x.fillRect(0, h * 0.5, w, h * 0.5);
  x.fillStyle = '#14121f'; x.fillRect(w * 0.5 - 2, h * 0.8, 4, h * 0.2);
  // snow falling
  for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${0.35 + rn() * 0.6})`; const r = 1 + rn() * 2.2; x.beginPath(); x.arc(rn() * w, rn() * h, r, 0, 7); x.fill(); }
}
function laceTex(x, w, h) {
  x.clearRect(0, 0, w, h);
  let s = 9; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; void rn;
  x.fillStyle = '#fbf6ea'; x.strokeStyle = '#fbf6ea';
  // header: a solid band (the rod pocket), then net: a grid of small holes between knots, flowers in rows
  x.fillRect(0, 0, w, 22);
  x.lineWidth = 2.2;
  for (let j = 30; j < h - 30; j += 14) for (let i = 4; i < w; i += 14) { x.globalAlpha = 0.55; x.beginPath(); x.moveTo(i, j); x.lineTo(i + 14, j + 14); x.moveTo(i + 14, j); x.lineTo(i, j + 14); x.stroke(); }
  x.globalAlpha = 1;
  for (let r = 0; r < 9; r++) for (let c = 0; c < 5; c++) {
    const cx = (c + (r % 2 ? 0.5 : 0.0) + 0.5) * (w / 5), cy = 56 + r * ((h - 170) / 8);
    for (let k = 0; k < 6; k++) { x.save(); x.translate(cx, cy); x.rotate(k * PI / 3); x.beginPath(); x.ellipse(0, -8, 3.6, 7, 0, 0, 7); x.fill(); x.restore(); }
  }
  // a solid scalloped hem along the bottom; the corners between scallops are cut away
  x.fillRect(0, h - 56, w, 56); x.globalCompositeOperation = 'destination-out';
  const n = 5, sc = w / n; for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(i * sc, h + 1); x.lineTo((i + 1) * sc, h + 1); x.arc((i + 0.5) * sc, h - 22, sc / 2 - 2, 0, PI, true); x.closePath(); x.fill(); }
  x.globalCompositeOperation = 'source-over';
  x.fillStyle = 'rgba(0,0,0,0)';
}

// ---------------------------------------------------------------------------------------------- geometry helpers
function wallQuad(THREE, wall, a0, a1, y0, y1) {   // a flat panel of a wall (the wall plane), facing into the room, texture coordinates in metres
  const g = new THREE.PlaneGeometry(a1 - a0, y1 - y0), ac = (a0 + a1) / 2, yc = (y0 + y1) / 2;
  if (wall === 'N') g.translate(ac, yc, -3);
  else if (wall === 'S') { g.rotateY(PI); g.translate(ac, yc, 3); }
  else if (wall === 'E') { g.rotateY(-PI / 2); g.translate(3, yc, ac); }
  else { g.rotateY(PI / 2); g.translate(-3, yc, ac); }
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const a = wall === 'N' || wall === 'S' ? p.getX(i) : p.getZ(i); uv.setXY(i, a / WALL_T, p.getY(i) / H); }
  return g;
}
const PLASTER = 0xf0d6a8, WOODW = 0xeee6d2, BROWN = 0x5a3a26, BRASS = 0xc9a24a;

// ---------------------------------------------------------------------------------------------- the pieces of the main mesh
function radiator(f) {
  const CREAM = 0xe9e1cc;
  // sixteen sections between a bottom and a top collector
  for (let i = 0; i < 16; i++) {
    const z = -0.7 + 0.0875 * i + 0.044;
    f.box(0.1, 0.62, 0.062, { x: 2.93, y: 0.46, z, color: CREAM, color2: 0xf6f0de, grad: 0.3 });
    f.box(0.07, 0.62, 0.02, { x: 2.93, y: 0.46, z: z + 0.036, color: shade(CREAM, 0.8), grad: 0.2 });
  }
  f.cyl(0.032, 0.032, 1.43, 8, { x: 2.93, y: 0.16, z: 0, rx: PI / 2, color: CREAM, grad: 0.3 });
  f.cyl(0.032, 0.032, 1.43, 8, { x: 2.93, y: 0.76, z: 0, rx: PI / 2, color: CREAM, grad: 0.3 });
  for (const z of [-0.6, 0.6]) f.box(0.07, 0.1, 0.05, { x: 2.93, y: 0.06, z, color: 0x8a8576, grad: 0.3 });
  // the valve at the left end: a red wheel, a brass nut, and the pipe down to the floor
  f.cyl(0.02, 0.02, 0.12, 8, { x: 2.93, y: 0.16, z: -0.77, rx: PI / 2, color: BRASS, grad: 0.2 });
  f.cyl(0.04, 0.04, 0.012, 10, { x: 2.93, y: 0.16, z: -0.84, rx: PI / 2, color: 0xb23a2a, grad: 0.2 });
  f.rod([2.97, 0.16, 0.74], [2.97, 0.02, 0.74], 0.016, { color: 0xb7b19a, grad: 0.2 });
  f.rod([2.97, 0.02, 0.74], [2.97, 0.02, 0.9], 0.016, { color: 0xb7b19a, grad: 0.2 });
}
function pot(f, x, z, y0, plantFn) {
  f.cyl(0.075, 0.052, 0.12, 10, { x, y: y0 + 0.06, z, color: 0xc4693a, color2: 0xd6784a, grad: 0.35 });
  f.cyl(0.082, 0.078, 0.025, 10, { x, y: y0 + 0.125, z, color: 0xb85c30, grad: 0.2 });
  f.cyl(0.067, 0.067, 0.006, 10, { x, y: y0 + 0.136, z, color: 0x3a2a1a, grad: 0 });
  f.cyl(0.085, 0.085, 0.01, 10, { x, y: y0 + 0.005, z, color: 0xa04e28, grad: 0.1 });
  plantFn(x, y0 + 0.14, z);
}
function spider(f, x, y, z) {
  for (let k = 0; k < 11; k++) {
    const a = k * 2.399, s = 0.7 + ((k * 37) % 10) / 22, c = Math.cos(a), sn = Math.sin(a), col = k % 3 ? 0x4f9b3c : 0x9bc654;
    const p0 = [x, y, z], p1 = [x + c * 0.07 * s, y + 0.15 * s, z + sn * 0.07 * s], p2 = [x + c * 0.15 * s, y + 0.18 * s, z + sn * 0.15 * s], p3 = [x + c * 0.2 * s, y + 0.08 * s, z + sn * 0.2 * s];
    f.rod(p0, p1, 0.008, { color: col, grad: 0.2, seg: 4 }); f.rod(p1, p2, 0.008, { color: col, grad: 0.2, seg: 4 }); f.rod(p2, p3, 0.007, { color: mix(col, 0xe0f0a0, 0.3), grad: 0.1, seg: 4 });
  }
  f.sphere(0.03, { x, y: y + 0.03, z, color: 0x4a8a3a }, 6, 4);
}
function geranium(f, x, y, z) {
  const leaf = [0x3f8a3a, 0x4c9a42, 0x35793a];
  for (let k = 0; k < 6; k++) { const a = k * 1.05; f.sphere(0.065, { x: x + Math.cos(a) * 0.05, y: y + 0.08 + (k % 2) * 0.05, z: z + Math.sin(a) * 0.05, sy: 0.6, color: leaf[k % 3], grad: 0.3 }, 7, 5); }
  for (let k = 0; k < 5; k++) { const a = k * 1.3 + 0.4, rr = 0.045 + (k % 2) * 0.03; f.rod([x, y + 0.04, z], [x + Math.cos(a) * rr, y + 0.2 + (k % 3) * 0.04, z + Math.sin(a) * rr], 0.004, { color: 0x4a8a3a, seg: 3 }); f.sphere(0.035, { x: x + Math.cos(a) * rr, y: y + 0.21 + (k % 3) * 0.04, z: z + Math.sin(a) * rr, color: k % 2 ? 0xd8283a : 0xf05a6a, grad: 0.15 }, 7, 5); }
}
function cactus(f, x, y, z) {
  f.cyl(0.04, 0.045, 0.2, 8, { x, y: y + 0.1, z, color: 0x4a8a4a, color2: 0x5aa05a, grad: 0.3 }); f.sphere(0.04, { x, y: y + 0.2, z, color: 0x5aa05a }, 8, 5);
  f.rod([x, y + 0.1, z + 0.03], [x, y + 0.13, z + 0.12], 0.025, { color: 0x4a8a4a, seg: 6 }); f.rod([x, y + 0.13, z + 0.12], [x, y + 0.24, z + 0.12], 0.025, { color: 0x4a8a4a, seg: 6 });
  f.sphere(0.028, { x, y: y + 0.255, z: z + 0.12, color: 0x4a8a4a }, 6, 4);
  f.sphere(0.022, { x: x + 0.01, y: y + 0.23, z, color: 0xf06aa0, grad: 0.1 }, 6, 4);   // a little pink flower on top
  for (let k = 0; k < 8; k++) f.box(0.004, 0.012, 0.004, { x: x + Math.cos(k * 0.8) * 0.042, y: y + 0.05 + k * 0.02, z: z + Math.sin(k * 0.8) * 0.042, color: 0xf0e6c0, grad: 0 });
}
function windowFrame(f) {
  // the frame sits in the reveal: x 3.16..3.28. Two leaves, a middle post, a fanlight bar, brass catch
  const W = WOODW, X = 3.22;
  const z0 = -0.8, z1 = 0.8, y0 = 0.85, y1 = 2.2;
  f.box(0.1, y1 - y0, 0.06, { x: X, y: (y0 + y1) / 2, z: z0 + 0.03, color: W, grad: 0.1 });
  f.box(0.1, y1 - y0, 0.06, { x: X, y: (y0 + y1) / 2, z: z1 - 0.03, color: W, grad: 0.1 });
  f.box(0.1, 0.06, 1.6, { x: X, y: y1 - 0.03, z: 0, color: W, grad: 0.1 });
  f.box(0.1, 0.06, 1.6, { x: X, y: y0 + 0.03, z: 0, color: W, grad: 0.1 });
  f.box(0.1, y1 - y0, 0.07, { x: X, y: (y0 + y1) / 2, z: 0, color: W, grad: 0.1 });                // the middle post where the leaves meet
  f.box(0.075, 0.04, 1.6, { x: X - 0.01, y: 1.78, z: 0, color: W, grad: 0.1 });                     // the fanlight bar
  for (const sgn of [-1, 1]) { f.box(0.055, 0.036, 0.72, { x: X - 0.02, y: 0.94, z: sgn * 0.4, color: shade(W, 0.97) }); f.box(0.055, 0.036, 0.72, { x: X - 0.02, y: 2.13, z: sgn * 0.4, color: shade(W, 0.97) }); }
  // handle: brass catch in the middle at 1.4 m
  f.box(0.03, 0.12, 0.016, { x: 3.12, y: 1.45, z: 0, color: BRASS, grad: 0.2 }); f.sphere(0.018, { x: 3.115, y: 1.38, z: 0, color: BRASS }, 6, 4);
  f.box(0.03, 0.12, 0.016, { x: 3.12, y: 1.45, z: -0.04, color: BRASS, grad: 0.2, rx: 0 });
  // the reveal (the wall's thickness) in plaster, the sill on top in white wood with a rounded front edge
  f.box(0.3, 0.025, 1.6, { x: 3.15, y: 2.2 - 0.0125, z: 0, color: PLASTER, grad: 0.2 });
  for (const sg of [-1, 1]) f.box(0.3, 1.35, 0.025, { x: 3.15, y: 1.525, z: sg * (0.8 - 0.0125), color: PLASTER, grad: 0.2 });
  f.box(0.46, 0.03, 1.8, { x: 3.07, y: 0.865, z: 0, color: WOODW, grad: 0.1 }); f.cyl(0.015, 0.015, 1.8, 8, { x: 2.85, y: 0.865, z: 0, rx: PI / 2, color: WOODW });
  // a drift of snow on the outside sill
  f.box(0.18, 0.025, 1.5, { x: 3.4, y: 0.865, z: 0, color: 0xeef2fb, grad: 0.1 }); f.sphere(0.12, { x: 3.4, y: 0.87, z: 0.2, sx: 1.2, sy: 0.35, sz: 2.2, color: 0xf4f7fd }, 8, 4);
}
function curtains(f) {
  // heavy beige drapes, pleats as half-round columns alternately light and dark, a brown pelmet, a rail
  const cols = [0xc8b08a, 0xa98f66];
  for (const sg of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const z = sg * (0.86 + i * 0.062);
      f.cyl(0.04, 0.045, 2.2, 6, { x: 2.89 + (i % 2) * 0.022, y: 1.3, z, color: cols[i % 2], color2: mix(cols[i % 2], 0xe8d8b8, 0.3), grad: 0.3 });
    }
    // the tie-back: a gold cord pinching the drape at 1.2 and a tassel
    f.box(0.12, 0.028, 0.66, { x: 2.89, y: 1.2, z: sg * 1.17, color: 0x8a6a30, grad: 0.1 });
    f.cyl(0.012, 0.012, 0.12, 5, { x: 2.89, y: 1.12, z: sg * 0.86, color: 0xc9a24a }); f.sphere(0.022, { x: 2.89, y: 1.05, z: sg * 0.86, color: 0xc9a24a }, 6, 4);
  }
  f.box(0.3, 0.17, 3.3, { x: 2.86, y: 2.4, z: 0, color: BROWN, color2: 0x70492f, grad: 0.3 });       // the pelmet board
  f.box(0.34, 0.035, 3.34, { x: 2.86, y: 2.49, z: 0, color: 0x3f2616, grad: 0 });
  for (let i = 0; i < 16; i++) f.cone(0.05, 0.07, 4, { x: 2.7, y: 2.28, z: -1.5 + i * 0.2, rx: PI, ry: PI / 4, sx: 1.2, color: 0x7a5136, grad: 0.1 }); // a scalloped valance
}
function floorStuff(f) {
  // skirting boards, dark wood; crown moulding in plaster; the ceiling and its rose and its stain
  const SK = 0x4a2a18;
  ext(f, -3, 0, -3, 3, 0.11, -2.975, { color: SK, grad: 0.2 });
  ext(f, -3, 0, -3, -2.975, 0.11, 3, { color: SK, grad: 0.2 }); ext(f, 2.975, 0, -3, 3, 0.11, 3, { color: SK, grad: 0.2 }); ext(f, -3, 0, 2.975, 3, 0.11, 3, { color: SK, grad: 0.2 });
  const CR = 0xf6ecd6;
  ext(f, -3, 2.5, -3, 3, 2.6, -2.93, { color: CR, grad: 0.2, }); ext(f, -3, 2.5, 2.93, 3, 2.6, 3, { color: CR, grad: 0.2 });
  ext(f, -3, 2.5, -3, -2.93, 2.6, 3, { color: CR, grad: 0.2 }); ext(f, 2.93, 2.5, -3, 3, 2.6, 3, { color: CR, grad: 0.2 });
  f.box(5.8, 0.012, 5.8, { x: 0, y: 2.594, z: 0, color: 0xf2ead8, grad: 0 });
  f.cyl(0.2, 0.2, 0.04, 16, { x: 0, y: 2.58, z: 0, color: 0xf2ead8, color2: 0xfff6e2, grad: 0.2 }); f.torus(0.16, 0.025, { x: 0, y: 2.56, z: 0, rx: PI / 2, color: 0xefe4cc }, 6, 18);
  f.cyl(0.5, 0.45, 0.004, 14, { x: -1.9, y: 2.588, z: -1.7, sx: 1.2, color: 0xddc79c, grad: 0 }); f.cyl(0.25, 0.22, 0.004, 12, { x: -2.1, y: 2.586, z: -1.45, color: 0xc9ac78, grad: 0 });   // the neighbour upstairs
  // a light switch by the door (it is at x -1.9 now) and a socket further along
  f.box(0.08, 0.08, 0.015, { x: -1.12, y: 1.25, z: -2.99, color: 0xefe6d0, grad: 0 }); f.box(0.02, 0.035, 0.01, { x: -1.12, y: 1.25, z: -2.978, color: 0x7a6a50, grad: 0 });
  f.box(0.08, 0.08, 0.015, { x: -0.1, y: 0.3, z: -2.99, color: 0xefe6d0, grad: 0 }); for (const dx of [-0.015, 0.015]) f.cyl(0.006, 0.006, 0.01, 6, { x: -0.1 + dx, y: 0.3, z: -2.978, rx: PI / 2, color: 0x2a2a2a, grad: 0 });
}
function hangRod(f) {
  // the hanging rug's rod and rings, west wall: a wooden pole with two knobs
  f.cyl(0.018, 0.018, 2.2, 8, { x: -2.95, y: 2.42, z: 0, rx: PI / 2, color: 0x4a2c18, grad: 0.2 });
  for (const sg of [-1, 1]) f.sphere(0.03, { x: -2.95, y: 2.42, z: sg * 1.1, color: BRASS, grad: 0.2 }, 8, 5);
  for (const z of [-0.9, -0.3, 0.3, 0.9]) f.rod([-2.97, 2.4, z], [-2.99, 2.34, z], 0.006, { color: BRASS, seg: 4 });
}

// ---------------------------------------------------------------------------------------------- build
export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'shell_c';
  const M = kit.Mesher;
  // walls: panels with the window cut out, in world metres
  const wm = new M();
  const wallTex = tex(THREE, kit, 512, 832, wallPaint, null); wallTex.wrapS = THREE.RepeatWrapping;
  const add = (q) => wm.add(q, { color: 0xffffff, grad: 0 });
  add(wallQuad(THREE, 'S', -3, 3, 0, H)); add(wallQuad(THREE, 'W', -3, 3, 0, H));
  add(wallQuad(THREE, 'N', -3, 3, 0, H));
  add(wallQuad(THREE, 'E', -3, 3, 0, 0.85)); add(wallQuad(THREE, 'E', -3, 3, 2.2, H)); add(wallQuad(THREE, 'E', -3, -0.8, 0.85, 2.2)); add(wallQuad(THREE, 'E', 0.8, 3, 0.85, 2.2));
  const walls = new THREE.Mesh(wm.build(), texMat(THREE, wallTex)); walls.name = 'walls'; g.add(walls);
  // floor
  const fm = new M(); const pl = new THREE.PlaneGeometry(6, 6); pl.rotateX(-PI / 2); fm.add(pl, { color: 0xffffff, grad: 0 });
  const parTex = tex(THREE, kit, 512, 512, parquet, [6, 6]);
  const floor = new THREE.Mesh(fm.build(), texMat(THREE, parTex)); floor.name = 'floor'; g.add(floor);
  // the main mesh: everything painted
  const m = new M();
  floorStuff(m); windowFrame(m); curtains(m); radiator(m); hangRod(m);
  pot(m, 2.97, -0.55, 0.88, (x, y, z) => spider(m, x, y, z)); pot(m, 2.97, -0.05, 0.88, (x, y, z) => geranium(m, x, y, z)); pot(m, 2.97, 0.5, 0.88, (x, y, z) => cactus(m, x, y, z));
  const main = new THREE.Mesh(m.build(), kit.lambert({ side: THREE.DoubleSide })); main.name = 'painted'; g.add(main);
  // the rugs: a plane each, the weave drawn on a canvas; the floor rug a hair over the parquet
  const rf = new M(); const rp = new THREE.PlaneGeometry(3.4, 2.6); rp.rotateX(-PI / 2); rp.translate(0, 0.012, 0); rf.add(rp, { color: 0xffffff, grad: 0 });
  const redA = { ground: '#a3201c', a: '#1c2a52', b: '#efe0be', c: '#c4562a', d: '#2a0d10', band: '#2a1220', line1: '#1c2a52', line2: '#efe0be' };
  const rugTex = tex(THREE, kit, 1024, 784, (x, w, h) => weave(x, w, h, { cell: 14, S: 12, seed: 5, pal: redA }), null); rugTex.anisotropy = 8;
  const floorRug = new THREE.Mesh(rf.build(), texMat(THREE, rugTex)); floorRug.name = 'floor_rug'; g.add(floorRug);
  const rh = new M(); const hp = new THREE.PlaneGeometry(2.0, 1.4); hp.rotateY(PI / 2); hp.translate(-2.985, 1.7, 0); rh.add(hp, { color: 0xffffff, grad: 0 });
  const redB = { ground: '#b2261f', a: '#efe0be', b: '#1a1a24', c: '#d9702e', d: '#5a1418', band: '#3a1418', line1: '#efe0be', line2: '#1a1a24' };
  const hangTex = tex(THREE, kit, 1024, 716, (x, w, h) => weave(x, w, h, { cell: 14, S: 14, seed: 9, pal: redB, medallion: 12 }), null); hangTex.anisotropy = 8;
  const hang = new THREE.Mesh(rh.build(), texMat(THREE, hangTex)); hang.name = 'hanging_rug'; g.add(hang);
  // lace: two net curtains in the reveal, gathered into folds
  const lm = new M();
  for (const [z0, z1] of [[-0.8, -0.2], [0.2, 0.8]]) {
    const pn = new THREE.PlaneGeometry(z1 - z0, 1.36, 14, 8), p = pn.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) / (z1 - z0) + 0.5); p.setZ(i, Math.sin(u * 14 * 1.0) * 0.012); }
    pn.rotateY(-PI / 2); pn.translate(3.1, 1.54, (z0 + z1) / 2); pn.computeVertexNormals(); lm.add(pn, { color: 0xffffff, grad: 0 });
  }
  const lace = new THREE.Mesh(lm.build(), new THREE.MeshLambertMaterial({ map: tex(THREE, kit, 256, 512, laceTex, null), vertexColors: true, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, emissive: 0x4a4030 })); lace.name = 'lace'; g.add(lace);
  // glass and the night behind it
  const gm = new M(); const gp = new THREE.PlaneGeometry(1.6, 1.35); gp.rotateY(-PI / 2); gp.translate(3.26, 1.525, 0); gm.add(gp, { color: 0xcfe4ff, grad: 0 });
  const glass = new THREE.Mesh(gm.build(), kit.lambert({ transparent: true, opacity: 0.12, depthWrite: false })); glass.name = 'glass'; g.add(glass);
  const om = new M(); const op = new THREE.PlaneGeometry(3.6, 2.2); op.rotateY(-PI / 2); op.translate(3.5, 1.5, 0); om.add(op, { color: 0xffffff, grad: 0 });
  const outside = new THREE.Mesh(om.build(), new THREE.MeshBasicMaterial({ map: tex(THREE, kit, 1024, 640, nightOutside, null), vertexColors: true, fog: false, toneMapped: false })); outside.name = 'night'; g.add(outside);
  const rt = new THREE.Object3D(); rt.name = 'radiatorTop'; rt.position.set(2.88, 0.795, 0); g.add(rt);   // the socks slot hangs its laundry here (middle of the top front edge)
  return g;
}
