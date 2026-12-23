// ROOM VERSION A: every picture drawn once on a canvas (no image files). Each takes the kit and returns a texture from kit.canvasTex.
// Plain 2D drawing with a seeded random, so every build is the same.
import { rng, TAU, PI } from './util.js';

// ---- the wallpaper: warm peach with soft stripes and a small darker flower in a trellis (a tile is 0.75 m)
export function wallpaperTex(kit) {
  return kit.canvasTex(256, 256, (x, w, h) => {
    const R = rng(11);
    x.fillStyle = '#ecb87d'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? 'rgba(255,225,170,0.22)' : 'rgba(190,120,70,0.10)'; x.fillRect(i * 64, 0, 64, h); }
    x.strokeStyle = 'rgba(205,140,86,0.35)'; x.lineWidth = 2;
    for (let i = -1; i < 5; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64 + 64, 128); x.lineTo(i * 64, 256); x.stroke(); x.beginPath(); x.moveTo(i * 64 + 64, 0); x.lineTo(i * 64, 128); x.lineTo(i * 64 + 64, 256); x.stroke(); }
    for (const [cx, cy] of [[32, 64], [96, 192], [160, 64], [224, 192], [32, 192 + 0], [160, 192], [96, 64], [224, 64]]) {
      x.fillStyle = 'rgba(196,118,66,0.42)';
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; x.beginPath(); x.arc(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, 4, 0, TAU); x.fill(); }
      x.fillStyle = 'rgba(255,230,160,0.6)'; x.beginPath(); x.arc(cx, cy, 3, 0, TAU); x.fill();
    }
    for (let i = 0; i < 900; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,240,200,0.05)' : 'rgba(120,60,30,0.05)'; x.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
  }, { repeat: [1, 1] });
}

// ---- the floor: dark parquet, short strips in a brick bond (a tile is 1 m)
export function parquetTex(kit) {
  return kit.canvasTex(512, 512, (x, w, h) => {
    const R = rng(5), rows = 20, ph = h / rows;
    for (let r = 0; r < rows; r++) {
      let px = -R() * 160;
      while (px < w) {
        const len = 110 + R() * 70, k = 0.72 + R() * 0.32;
        x.fillStyle = `rgb(${Math.round(128 * k)},${Math.round(80 * k)},${Math.round(46 * k)})`; x.fillRect(px, r * ph, len, ph);
        x.strokeStyle = `rgba(55,30,14,${0.14 + R() * 0.12})`; x.lineWidth = 1;
        for (let g = 0; g < 3; g++) { const y = r * ph + 2 + R() * (ph - 4); x.beginPath(); x.moveTo(px + 3, y); x.lineTo(px + len - 3, y + (R() - 0.5) * 2); x.stroke(); }
        x.fillStyle = 'rgba(25,12,4,0.6)'; x.fillRect(px, r * ph, 1.5, ph); px += len;
      }
      x.fillStyle = 'rgba(25,12,4,0.5)'; x.fillRect(0, r * ph, w, 1.2);
    }
  }, { repeat: [1, 1] });
}

// ---- a woven red kilim (Pirot style), any size: a dark outer band, a cream and navy border of triangles, and a field of stepped diamonds:
// a big medallion in the middle with a smaller one on each side. The ends of the pile carry a cut fringe (transparent gaps): fringe = px of it at the two ends
export function kilimTex(kit, W, H, o = {}) {
  const { seed = 3, fringe = 0, fringeY = 0, medals = 3 } = o;
  return kit.canvasTex(W, H, (x, w, h) => {
    const R = rng(seed), RED = '#a5241c', DARK = '#4a1110', CREAM = '#eed9a4', ORANGE = '#dc7b2b', NAVY = '#1c2a4c', GOLD = '#dcae40', GREEN = '#436f3c';
    const fx = fringe, fy = fringeY, ww = w - 2 * fx, hh = h - 2 * fy; // the woven part
    x.clearRect(0, 0, w, h);
    x.save(); x.translate(fx, fy);
    x.fillStyle = RED; x.fillRect(0, 0, ww, hh);
    for (let i = 0; i < 110; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,190,120,0.05)' : 'rgba(40,0,0,0.06)'; x.beginPath(); x.ellipse(R() * ww, R() * hh, 10 + R() * 60, 8 + R() * 40, R() * 3, 0, TAU); x.fill(); }
    const B = Math.round(Math.min(ww, hh) * 0.13);
    const ring = (inset, wd, col) => { x.fillStyle = col; x.fillRect(inset, inset, ww - 2 * inset, hh - 2 * inset); x.fillStyle = RED; x.fillRect(inset + wd, inset + wd, ww - 2 * (inset + wd), hh - 2 * (inset + wd)); };
    ring(0, Math.round(B * 0.14), DARK);
    // the border's ground: navy band with a cream line each side
    x.fillStyle = NAVY; x.fillRect(Math.round(B * 0.14), Math.round(B * 0.14), ww - 2 * Math.round(B * 0.14), hh - 2 * Math.round(B * 0.14));
    x.fillStyle = RED; x.fillRect(B - Math.round(B * 0.14), B - Math.round(B * 0.14), ww - 2 * (B - Math.round(B * 0.14)), hh - 2 * (B - Math.round(B * 0.14)));
    ring(B - Math.round(B * 0.3), Math.round(B * 0.06), CREAM);
    // the zigzag of triangles all round the border, cream and orange
    const tri = (cx, cy, s, rot, col) => { x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = col; x.beginPath(); x.moveTo(-s, s * 0.75); x.lineTo(0, -s * 0.75); x.lineTo(s, s * 0.75); x.closePath(); x.fill(); x.restore(); };
    const ob = B * 0.5 + 2;
    const nx = Math.round((ww - 2 * B) / (B * 0.55)), ny = Math.round((hh - 2 * B) / (B * 0.55));
    for (let i = 0; i < nx; i++) { const p = B + (ww - 2 * B) * (i + 0.5) / nx, s = (ww - 2 * B) / nx * 0.42, c = i % 2 ? CREAM : ORANGE; tri(p, ob, s, 0, c); tri(p, hh - ob, s, Math.PI, c); }
    for (let i = 0; i < ny; i++) { const p = B + (hh - 2 * B) * (i + 0.5) / ny, s = (hh - 2 * B) / ny * 0.42, c = i % 2 ? CREAM : ORANGE; tri(ob, p, s, -Math.PI / 2, c); tri(ww - ob, p, s, Math.PI / 2, c); }
    // the field
    const FW = ww - 2 * B, FH = hh - 2 * B, cx = ww / 2, cy = hh / 2;
    const diamond = (px, py, r, col, steps = 6) => { x.fillStyle = col; for (let k = -steps; k <= steps; k++) { const hw = (steps - Math.abs(k) + 0.5) * r / steps; x.fillRect(px - hw, py + k * r / steps - r / (steps * 2), hw * 2, r / steps + 0.6); } };
    const medal = (px, py, r, pal) => {
      const radii = [1, 0.86, 0.73, 0.6, 0.47, 0.35, 0.22];
      radii.forEach((k, i) => diamond(px, py, r * k, pal[i % pal.length], Math.max(4, Math.round(r / 14))));
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { x.fillStyle = DARK; x.fillRect(px + dx * r * 1.07 - r * 0.07, py + dy * r * 1.07 - r * 0.07, r * 0.14, r * 0.14); x.fillStyle = CREAM; x.fillRect(px + dx * r * 1.07 - r * 0.03, py + dy * r * 1.07 - r * 0.03, r * 0.06, r * 0.06); }
    };
    const rBig = Math.min(FH * 0.44, FW * (medals === 3 ? 0.2 : 0.4)), rSmall = rBig * 0.62;
    medal(cx, cy, rBig, [DARK, CREAM, RED, NAVY, ORANGE, DARK, CREAM]);
    if (medals === 3) {
      const gap = rBig + rSmall + FW * 0.05;
      for (const s of [-1, 1]) medal(cx + s * gap, cy, rSmall, [DARK, GOLD, RED, GREEN, CREAM, NAVY, ORANGE]);
      // small diamonds above and below the medallions, a row along each side of the field
      for (let i = 0; i < 9; i++) { const px = B + FW * (i + 0.5) / 9; for (const py of [B + FH * 0.09, B + FH * 0.91]) { diamond(px, py, FH * 0.055, CREAM, 3); diamond(px, py, FH * 0.03, NAVY, 3); } }
      // stepped corner triangles
      for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const bx = B + sx * FW, by = B + sy * FH, dx = sx ? -1 : 1, dy = sy ? -1 : 1, n = 6, st = FH * 0.04;
        for (let k = 0; k < n; k++) { x.fillStyle = k % 2 ? ORANGE : DARK; x.fillRect(dx > 0 ? bx : bx - (n - k) * st, dy > 0 ? by + k * st : by - (k + 1) * st, (n - k) * st, st); }
      }
    } else {
      for (let i = 0; i < 7; i++) { const px = B + FW * (i + 0.5) / 7; for (const py of [B + FH * 0.1, B + FH * 0.9]) { diamond(px, py, FH * 0.06, CREAM, 3); diamond(px, py, FH * 0.03, NAVY, 3); } }
    }
    x.globalAlpha = 0.07; x.fillStyle = '#000'; for (let y = 0; y < hh; y += 3) x.fillRect(0, y, ww, 1); x.globalAlpha = 1;
    x.restore();
    if (fx) { // the fringe: strands with gaps, at both ends
      for (let y = 2; y < h - 2; y += 6) { x.fillStyle = R() < 0.5 ? '#e9d8b0' : '#d8c391'; x.fillRect(0, y, fx + 2, 3); x.fillRect(w - fx - 2, y, fx + 2, 3); }
    }
    if (fy) {
      for (let X = 2; X < w - 2; X += 6) { x.fillStyle = R() < 0.5 ? '#e9d8b0' : '#d8c391'; x.fillRect(X, 0, 3, fy + 2); x.fillRect(X, h - fy - 2, 3, fy + 2); }
    }
  }, {});
}

// ---- the lace: a net of fine cream threads with diamonds and a scalloped hem (transparent between the threads)
export function laceTex(kit) {
  return kit.canvasTex(256, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.strokeStyle = 'rgba(255,248,230,0.92)'; x.lineWidth = 2;
    const s = 12;
    for (let i = -h; i < w + h; i += s) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke(); }
    x.fillStyle = 'rgba(255,250,235,0.95)';
    for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 4; gx++) {
      const cx = gx * 64 + 32, cy = gy * 64 + 32; x.beginPath(); x.moveTo(cx, cy - 20); x.lineTo(cx + 12, cy); x.lineTo(cx, cy + 20); x.lineTo(cx - 12, cy); x.closePath(); x.fill();
      x.fillStyle = 'rgba(255,250,235,0.0)'; x.fillStyle = 'rgba(255,250,235,0.95)';
    }
  }, { repeat: [1, 1] });
}

// ---- the heavy curtain: peach linen with darker leaves (a tile is 0.5 m)
export function drapeTex(kit) {
  return kit.canvasTex(256, 256, (x, w, h) => {
    const R = rng(21);
    x.fillStyle = '#d4b588'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,240,205,0.06)' : 'rgba(110,70,40,0.06)'; x.fillRect(R() * w, R() * h, 2, 8 + R() * 8); }
    const leaf = (cx, cy, a, s) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = 'rgba(185,140,98,0.75)'; x.beginPath(); x.moveTo(0, -s); x.quadraticCurveTo(s * 0.6, 0, 0, s); x.quadraticCurveTo(-s * 0.6, 0, 0, -s); x.fill(); x.strokeStyle = 'rgba(235,210,170,0.8)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -s * 0.8); x.lineTo(0, s * 0.8); x.stroke(); x.restore(); };
    for (const [cx, cy, a] of [[64, 64, 0.5], [192, 64, -0.5], [128, 128, 0], [64, 192, -0.5], [192, 192, 0.5], [0, 128, 0.2], [256, 128, -0.2]]) { leaf(cx, cy, a, 26); leaf(cx - 4, cy + 34, a + 2.4, 14); leaf(cx + 4, cy - 34, a - 0.7, 14); }
  }, { repeat: [1, 1] });
}

// ---- outside the window: an evening, the sky going from orange down to blue, a block of flats across the road with lit windows, a street lamp
export function outsideTex(kit) {
  return kit.canvasTex(512, 384, (x, w, h) => {
    const R = rng(33), g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2b3e72'); g.addColorStop(0.45, '#8b7fa0'); g.addColorStop(0.75, '#e7a265'); g.addColorStop(1, '#f2c27b');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    // the block opposite: a grey slab with rows of windows, a few lit warm
    x.fillStyle = '#3d3a4a'; x.fillRect(40, 120, 300, 300);
    x.fillStyle = '#4a4656'; x.fillRect(340, 180, 180, 220);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) {
      const lit = R() < 0.32; x.fillStyle = lit ? (R() < 0.5 ? '#ffd88a' : '#fff1b8') : '#262836'; x.fillRect(54 + c * 32, 132 + r * 32, 18, 22);
    }
    for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) { x.fillStyle = R() < 0.3 ? '#ffd88a' : '#2a2c3a'; x.fillRect(354 + c * 32, 192 + r * 32, 18, 22); }
    // a few treetops
    x.fillStyle = '#2b3a2c'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(20 + i * 60 + R() * 20, h - 6, 34 + R() * 20, 0, TAU); x.fill(); }
    // the street lamp
    x.fillStyle = '#ffe6a8'; x.beginPath(); x.arc(440, 130, 8, 0, TAU); x.fill();
    const gl = x.createRadialGradient(440, 130, 2, 440, 130, 60); gl.addColorStop(0, 'rgba(255,230,160,0.7)'); gl.addColorStop(1, 'rgba(255,230,160,0)'); x.fillStyle = gl; x.fillRect(380, 70, 120, 120);
  }, {});
}

// ---- the sofa's fabric: moss green with cream four-petal flowers in a diamond repeat, little darker leaves, a fine weave (a tile is 0.4 m)
export function sofaTex(kit) {
  return kit.canvasTex(256, 256, (x, w, h) => {
    const R = rng(41);
    x.fillStyle = '#5b8352'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { x.fillStyle = R() < 0.5 ? 'rgba(200,230,160,0.07)' : 'rgba(10,40,20,0.09)'; x.fillRect(R() * w, R() * h, 3, 1); x.fillRect(R() * w, R() * h, 1, 3); }
    const flower = (cx, cy, r, col) => { x.fillStyle = col; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.55, r * 0.3, a, 0, TAU); x.fill(); } x.fillStyle = '#e9c45a'; x.beginPath(); x.arc(cx, cy, r * 0.22, 0, TAU); x.fill(); };
    const leaf = (cx, cy, a) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = '#356336'; x.beginPath(); x.moveTo(0, -13); x.quadraticCurveTo(8, 0, 0, 13); x.quadraticCurveTo(-8, 0, 0, -13); x.fill(); x.restore(); };
    for (const [cx, cy] of [[64, 64], [192, 64], [128, 192], [0, 192], [256, 192], [64, 320], [192, 320]]) { flower(cx, cy, 30, '#e8dfb4'); leaf(cx + 38, cy + 10, 0.8); leaf(cx - 38, cy - 10, 0.8 + PI); }
    for (const [cx, cy] of [[128, 64], [0, 64], [256, 64], [64, 192], [192, 192]]) { flower(cx, cy, 17, '#c9d8a0'); leaf(cx, cy - 26, 0); leaf(cx, cy + 26, PI); }
    x.strokeStyle = 'rgba(30,70,40,0.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 128); x.lineTo(128, 0); x.lineTo(256, 128); x.lineTo(128, 256); x.closePath(); x.stroke();
  }, { repeat: [1, 1] });
}
