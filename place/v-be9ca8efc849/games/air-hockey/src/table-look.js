// The table as a thing (round 2): a worn arcade machine for four. Its body and rail are one shape run round the outline
// (a rubber lip the puck hits, a brass strip, a dark top, a painted skirt, a base with feet), the playfield is painted
// like the crossing the game is named after, and a tube of light runs under the lip: each arm in its player's colour;
// where a shot banks it lights up in the colour of whoever shot it, and a goal runs round the whole table.
// The playfield stays near white and everything painted on it pale: the only near-black things on it are the pucks.

import * as THREE from 'three';
import { Mesher, rng, canvasTex } from './gfx.js';

export const RAIL_T = 0.075, RAIL_H = 0.045;
// out from the edge the puck hits, up from the table: [u, y, colour, corner?]. A corner is drawn twice, so it stays sharp
const INK = { rubber: 0x23262f, lip: 0x3a3f4d, brass: 0xc9994a, top: 0x2b2f3c, side: 0x171a24, stripe: 0xe8dcc0, foot: 0x0e1016 };
const SECTION = [[0, -0.012, 'rubber'], [0, 0.026, 'rubber'], [0.003, 0.034, 'lip'], [0.01, 0.0395, 'lip'], [0.019, 0.0405, 'lip', 1], [0.019, 0.0435, 'brass', 1], [0.0255, 0.0445, 'brass'], [0.0255, 0.0445, 'top', 1], [0.05, 0.0445, 'top'], [0.064, 0.041, 'top'], [0.073, 0.031, 'top'], [0.075, 0.016, 'top'], [0.075, -0.012, 'top', 1], [0.066, -0.016, 'brass', 1], [0.066, -0.026, 'brass'], [0.06, -0.03, 'side', 1], [0.0585, -0.055, 'side'], [0.0585, -0.055, 'stripe', 1], [0.0578, -0.068, 'stripe'], [0.0578, -0.068, 'side', 1], [0.054, -0.15, 'side'], [0.054, -0.15, 'foot', 1], [0.044, -0.2, 'foot'], [-0.03, -0.225, 'foot']];

// runs: pieces of outline (points and outward normals) between open goals; `brick(x, y)` true where a goal is walled up
export function railGeometry(runs, brick, seatOf, colors) {
  const pos = [], nor = [], col = [], idx = [], ink = {}; for (const k in INK) ink[k] = new THREE.Color(INK[k]); const br = new THREE.Color(0x9aa1ad), c = new THREE.Color(), seat = colors.map((q) => new THREE.Color(q));
  const rows = []; SECTION.forEach((s, i) => { const [u, y, k, sharp] = s, a = SECTION[i - 1], b = SECTION[i + 1]; const n = (p, q) => { const du = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(du, dy) || 1; return [-dy / l, du / l]; }; if (sharp && a) { rows.push([u, y, a[2], n(a, s)]); if (b) rows.push([u, y, k, n(s, b)]); } else rows.push([u, y, k, a && b ? n(a, b) : a ? n(a, s) : n(s, b)]); });
  const N = rows.length;
  for (const { pts, outs } of runs) {
    const base = pos.length / 3;
    for (let k = 0; k < pts.length; k++) {
      const [x, y] = pts[k], o = outs[k], s = seatOf(x, y), wall = brick(x, y);
      for (const [u, h, kind, n] of rows) {
        pos.push(x + o[0] * u, h, -(y + o[1] * u)); nor.push(o[0] * n[0], n[1], -o[1] * n[0]); c.copy(wall && u < 0.076 && h > -0.02 ? br : ink[kind]);
        if (kind === 'side') c.copy(seat[s]).multiplyScalar(h < -0.12 ? 0.2 : 0.42); // the painted skirt: each arm in its colour, a cream pinstripe, a dark foot
        else if (kind === 'top' || kind === 'lip') { const w = 1 + 0.16 * Math.sin(x * 37 + y * 23) * Math.sin(y * 41 - x * 17); c.multiplyScalar(w); } // handled for twenty years
        col.push(c.r, c.g, c.b);
      }
    }
    for (let k = 0; k + 1 < pts.length; k++) for (let j = 0; j + 1 < N; j++) { const a = base + k * N + j, b = a + N; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    // the cut ends at a goal's posts
    for (const k of [0, pts.length - 1]) { const t = k ? 1 : -1, o = outs[k], b0 = pos.length / 3; for (const [u, h, kind] of rows) { pos.push(pts[k][0] + o[0] * u, h, -(pts[k][1] + o[1] * u)); nor.push(-o[1] * t, 0, -o[0] * t); c.copy(ink[h < -0.02 ? 'foot' : 'top']).multiplyScalar(0.8); col.push(c.r, c.g, c.b); } for (let j = 1; j + 1 < N; j++) if (t > 0) idx.push(b0, b0 + j, b0 + j + 1); else idx.push(b0, b0 + j + 1, b0 + j); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}

// the base: a chunky pedestal, a cross of beams, eight feet with rubber pads (the skirt hangs over it)
export function baseGeometry(end) {
  const m = new Mesher(), dk = 0x1b1e28, steel = 0x7d828e;
  m.cyl(0.4, 0.46, 0.42, 20, { y: -0.42, color: dk, color2: 0x2a2e3c });
  for (const [cx, cz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { m.box(cx ? 0.5 : 0.16, 0.12, cx ? 0.16 : 0.5, { x: cx * (end - 0.55), y: -0.26, z: cz * (end - 0.55), color: dk });
    for (const s of [-1, 1]) { const x = cx * (end - 0.16) + (cz ? s * 0.42 : 0), z = cz * (end - 0.16) + (cx ? s * 0.42 : 0); m.box(0.09, 0.52, 0.09, { x, y: -0.47, z, color: 0x232735, color2: 0x343a4e }); m.cyl(0.02, 0.02, 0.05, 8, { x, y: -0.745, z, color: steel }); m.cyl(0.05, 0.055, 0.022, 12, { x, y: -0.779, z, color: 0x0c0d10, grad: 0 }); m.box(0.096, 0.03, 0.096, { x, y: -0.24, z, color: 0xc9994a, grad: 0 }); } }
  return m.build();
}

// the playfield's paint, W x W pixels for the whole square round the plus (half its side = `half`)
export function paintField(half, arm, end, colors, W = 2048) {
  return canvasTex(W, W, (x) => {
    const s = W / (2 * half), P = (v) => W / 2 + v * s, r = rng(12);
    x.fillStyle = '#e9edf2'; x.fillRect(0, 0, W, W);
    let g = x.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W * 0.52); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(252,252,250,0.75)'); g.addColorStop(1, 'rgba(206,212,226,0.55)'); x.fillStyle = g; x.fillRect(0, 0, W, W); // the lamp over the middle
    const arms = (fn) => { for (let k = 0; k < 4; k++) { x.save(); x.translate(W / 2, W / 2); x.rotate(-k * Math.PI / 2); x.scale(s, s); fn(k); x.restore(); } }; // (each arm drawn as if it were the near one: +y is toward its player)
    arms((k) => {
      const c = new THREE.Color(colors[k]), css = (a) => `rgba(${Math.round(c.r ** (1 / 2.2) * 255)},${Math.round(c.g ** (1 / 2.2) * 255)},${Math.round(c.b ** (1 / 2.2) * 255)},${a})`;
      g = x.createLinearGradient(0, arm, 0, end); g.addColorStop(0, css(0)); g.addColorStop(1, css(0.17)); x.fillStyle = g; x.fillRect(-arm, arm, 2 * arm, end - arm + 0.02);
      // a zebra where the arm meets the crossing, a stop line behind it, a broken line down the lane
      x.fillStyle = 'rgba(120,132,158,0.17)'; for (let i = -6; i <= 6; i++) x.fillRect(i * 0.08 - 0.022, arm - 0.005, 0.044, 0.105);
      x.fillStyle = css(0.3); x.fillRect(-arm + 0.06, arm + 0.118, 2 * arm - 0.12, 0.012);
      // where the hand has lived for years: a paler, rubbed patch and the arcs its mallet drew
      x.save(); x.translate(0, end - 0.2); g = x.createRadialGradient(0, 0, 0.02, 0, 0, 0.24); g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-0.26, -0.26, 0.52, 0.46); x.restore();
      x.lineCap = 'round'; for (let i = 0; i < 26; i++) { const a = r() * 6.28, R = 0.04 + r() * 0.16, cx = (r() - 0.5) * 0.42, cy = end - 0.16 - r() * 0.2; x.strokeStyle = `rgba(70,80,104,${0.03 + r() * 0.06})`; x.lineWidth = 0.0012 + r() * 0.002; x.beginPath(); x.arc(cx, cy, R, a, a + 0.5 + r()); x.stroke(); }
    });
    // twenty years of shots: long faint scratches and rubber kisses along the rails
    x.save(); x.translate(W / 2, W / 2); x.scale(s, s); for (let i = 0; i < 90; i++) { const a = r() * 6.28, R = r() * end * 0.95, b = r() * 6.28, L = 0.05 + r() * 0.35; x.strokeStyle = `rgba(80,90,112,${0.025 + r() * 0.05})`; x.lineWidth = 0.0008 + r() * 0.0014; x.beginPath(); x.moveTo(Math.cos(a) * R, Math.sin(a) * R); x.lineTo(Math.cos(a) * R + Math.cos(b) * L, Math.sin(a) * R + Math.sin(b) * L); x.stroke(); } x.restore();
    // the middle: a compass of four arrows round the clock's place, one to each goal in its colour
    arms((k) => { x.fillStyle = colors[k]; x.globalAlpha = 0.26; x.beginPath(); x.moveTo(0, 0.4); x.lineTo(0.052, 0.335); x.lineTo(0.02, 0.335); x.lineTo(0.02, 0.27); x.lineTo(-0.02, 0.27); x.lineTo(-0.02, 0.335); x.lineTo(-0.052, 0.335); x.closePath(); x.fill(); x.globalAlpha = 1; });
    x.strokeStyle = 'rgba(110,122,150,0.3)'; x.lineWidth = 0.008 * s; x.beginPath(); x.arc(W / 2, W / 2, 0.235 * s, 0, 6.3); x.stroke(); x.lineWidth = 0.0025 * s; x.beginPath(); x.arc(W / 2, W / 2, 0.222 * s, 0, 6.3); x.stroke();
    // the air holes
    x.fillStyle = 'rgba(66,78,104,0.3)'; const st = 0.025 * s, hr = Math.max(1, 0.0016 * s); for (let a = st / 2; a < W; a += st) for (let b = st / 2; b < W; b += st) { if (Math.min(Math.abs(a - W / 2), Math.abs(b - W / 2)) > arm * s) continue; x.beginPath(); x.arc(a, b, hr, 0, 6.3); x.fill(); }
    // soft dark along the rails, so the field sits in the table
    void P;
  });
}

// ------------------------------------------------------------------ the tube of light under the lip
// One strip round the outline: the tube on the lip's foot and its glow on the white field. Points about 2.6 cm apart.
export function createGlow(parent) {
  let N = 0, X, Y, OX, OY, S0, lev, hue, base, pa, ca, mesh = null, calm = 0; const C0 = new THREE.Color(), wave = { t: 9, i: 0, col: new THREE.Color() }, mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }); mat.forceSinglePass = true;
  // the light's own rows: over the tube (two), then out over the field, fading
  const U = [-0.0012, -0.0012, -0.002, -0.013, -0.038], H = [0.0145, 0.0035, 0.0017, 0.0017, 0.0017], A = [1, 1, 0.8, 0.3, 0], K = U.length;
  function build(pts, outs, seatOf, colors) { // pts: the closed outline (no repeated point); gaps stay dark under open goals: the caller says where through `lit`
    N = pts.length; X = pts.map((p) => p[0]); Y = pts.map((p) => p[1]); OX = outs.map((p) => p[0]); OY = outs.map((p) => p[1]); S0 = X.map((x, i) => seatOf(x, Y[i])); lev = new Float32Array(N); hue = new Float32Array(N * 3); base = colors.map((c) => new THREE.Color(c));
    const pos = new Float32Array(N * K * 3), col = new Float32Array(N * K * 4), idx = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const o = (i * K + j) * 3; pos[o] = X[i] + OX[i] * U[j]; pos[o + 1] = H[j]; pos[o + 2] = -(Y[i] + OY[i] * U[j]); }
    for (let i = 0; i < N; i++) { const q = (i + 1) % N; for (let j = 0; j + 1 < K; j++) { const a = i * K + j, b = q * K + j; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
    const g = new THREE.BufferGeometry(); pa = new THREE.BufferAttribute(pos, 3); ca = new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pa); g.setAttribute('color', ca); g.setIndex(idx);
    if (mesh) { mesh.geometry.dispose(); mesh.geometry = g; } else { mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 1; parent.add(mesh); }
    calm = 0; paint(0, 0);
  }
  const near = (x, y) => { let b = 0, m = 1e9; for (let i = 0; i < N; i++) { const d = (X[i] - x) ** 2 + (Y[i] - y) ** 2; if (d < m) { m = d; b = i; } } return b; };
  // a bank: a hand's width of it lights, more for a hard one
  function hit(x, y, power, color) { if (!N) return; const c = C0.set(color), w = 3 + Math.round(power * 6), i0 = near(x, y); for (let k = -w; k <= w; k++) { const i = (i0 + k + N) % N, v = (0.55 + 0.6 * power) * Math.pow(1 - Math.abs(k) / (w + 1), 0.8); if (v > lev[i]) { lev[i] = v; hue[i * 3] = c.r; hue[i * 3 + 1] = c.g; hue[i * 3 + 2] = c.b; } } calm = 0; }
  // a goal: light runs from the mouth both ways round, in the scorer's colour
  function goal(x, y, color) { if (!N) return; wave.t = 0; wave.i = near(x, y); wave.col.set(color); calm = 0; }
  const cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  function paint(T, alarm) { // alarm 0..1: how much of the clock's red beat is in it (gold in a golden goal: alarm < 0)
    const c = ca.array, al = Math.abs(alarm), R = alarm < 0 ? 1.0 : 1.0, Gg = alarm < 0 ? 0.62 : 0.06, Bb = alarm < 0 ? 0.08 : 0.04;
    for (let i = 0; i < N; i++) {
      const b = base[S0[i]]; let r = b.r, g = b.g, bl = b.b, a = 0.34 + 0.05 * Math.sin(T * 1.4 + S0[i] * 1.6); if (al > 0) { r += (R - r) * al; g += (Gg - g) * al; bl += (Bb - bl) * al; a += 0.4 * al; }
      if (wave.t < 1.5) { const d = Math.abs(i - wave.i), q = Math.min(d, N - d) / (N / 2), front = wave.t / 0.75, v = q <= front ? cl(1 - (front - q) * 1.7) * cl((1.5 - wave.t) * 2.5) : 0; if (v > 0) { r += (wave.col.r - r) * v; g += (wave.col.g - g) * v; bl += (wave.col.b - bl) * v; a += (1 - a) * v; } }
      const L = cl(lev[i]); if (L > 0.01) { r += (hue[i * 3] - r) * L; g += (hue[i * 3 + 1] - g) * L; bl += (hue[i * 3 + 2] - bl) * L; a += (1 - a) * L; }
      for (let j = 0; j < K; j++) { const o = (i * K + j) * 4, hot = j < 2 ? 0.35 + 0.65 * L : 0; c[o] = r * (1 + hot); c[o + 1] = g * (1 + hot); c[o + 2] = bl * (1 + hot); c[o + 3] = j < 2 ? 0.55 + 0.45 * a : a * A[j]; }
    }
    ca.needsUpdate = true;
  }
  function update(dt, T, alarm) {
    if (!N) return; let on = false; const k = Math.exp(-dt * 5.2); for (let i = 0; i < N; i++) if (lev[i] > 0) { lev[i] *= k; if (lev[i] < 0.012) lev[i] = 0; else on = true; } wave.t += dt;
    if (on || wave.t < 1.6 || alarm) { calm = 0; paint(T, alarm); } else if (calm++ % 4 === 0) paint(T, 0); // at rest it only breathes: every fourth frame is enough
  }
  return { build, hit, goal, update, get mesh() { return mesh; }, level: () => (lev ? Math.max(...lev) : 0), count: () => N };
}
