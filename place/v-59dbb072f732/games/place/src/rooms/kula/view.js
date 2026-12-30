// THE VIEW through the glass (Akiman, 29 Dec: "an epic 360 view around the room that reaches far and wide ... I want it to feel like wow ... around it we have different biomes"). The room stands on a crag, H over the land.
// Far: ONE sphere whose shader looks out along each ray: a sky, a painted map of the land far below, a deck of cloud, and three painted rings of hills and mountains at their own distances, so that they slide over each other
// as one walks; in it too what moves far off (the giant, the ships, the lightning). Near: the crag itself and a few real things. Everything painted is a mipmapped picture or a smooth shape, so nothing crawls.
// The biomes: index.js `VIEW` (a: the angle round the room, x = cos a, z = sin a).
import * as THREE from 'three';
import { Pile } from '../../kit/mesh.js';
import { R, SUN, VIEW, biomes, noise, fbm, smooth } from './index.js';
import { rnd } from './space.js';
const PI = Math.PI, TAU = PI * 2, H = VIEW.H, OUT = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>`;
const MAP = 1400, BANDS = [{ r: 110, y0: -H, y1: -2 }, { r: 320, y0: -H, y1: 45 }, { r: 900, y0: -H, y1: 220 }];
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
// (more bite before it becomes a picture: the room's tone curve takes some of it)
const bite = (c) => { const g = c.getContext('2d'); g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.3; g.drawImage(c, 0, 0); g.restore(); return c; };
const tex = (c, o = {}) => { const t = new THREE.CanvasTexture(c); t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; t.wrapT = o.tile ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; if (o.flip === false) t.flipY = false; if (o.alpha) t.premultiplyAlpha = true; return t; };
// noise round a circle, so that a ring has no seam
const round = (a, f, k) => fbm(Math.cos(a) * f + k, Math.sin(a) * f + k * 1.7);
const ridged = (a, f, k) => { let v = 0, w = 0.62, s = f; for (let i = 0; i < 4; i++) { v += w * (1 - Math.abs(noise(Math.cos(a) * s + k + i * 7, Math.sin(a) * s + k * 1.3) * 2 - 1)); w *= 0.46; s *= 2.2; } return v / 1.12; };

// ---------------------------------------------------------------- the painted land far below (seen from straight above; canvas y is +z)
function paintMap() {
  const N = 2048, [c, g] = canvas(N, N), k = N / MAP, rn = rnd(101), rr = (a, b) => a + (b - a) * rn(), pick = (L) => L[(rn() * L.length) | 0];
  const at = (a, r) => [N / 2 + Math.cos(a) * r * k, N / 2 + Math.sin(a) * r * k], disc = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const blot = (x, y, r, col, a = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgb(col, a)); q.addColorStop(0.6, rgb(col, a * 0.75)); q.addColorStop(1, rgb(col, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const BASE = { sea: [166, 156, 92], desert: [214, 148, 76], storm: [52, 42, 50], snow: [214, 224, 238], green: [92, 144, 44], cloud: [72, 110, 76] };
  // where one biome ends is not a spoke from the middle: the angle is pushed about by where the spot is (m), in long tongues and short
  const warp = (a, r) => { const x = Math.cos(a) * r, z = Math.sin(a) * r; return a + (fbm(x * 0.007 + 3, z * 0.007) - 0.5) * 0.85 + (fbm(x * 0.03, z * 0.03 + 7) - 0.5) * 0.28; };
  const share = (n, a, r) => biomes(warp(a, r))[n];
  { const na = 480, RS = [0, 30, 55, 80, 105, 130, 155, 180, 205, 230, 255, 280, 305, 330, 355, 380, 405, 430, 455, 480, 510, 540, 575, 610, 650, 700, 760, 830, 910, 1000];
    for (let j = 0; j < RS.length - 1; j++) for (let i = 0; i < na; i++) { const a = i / na * TAU, d = TAU / na, r = (RS[j] + RS[j + 1]) / 2, w = biomes(warp(a + d / 2, r)); let col = [0, 0, 0]; for (const n in w) col = col.map((v, q) => v + BASE[n][q] * w[n]); g.fillStyle = rgb(col); g.beginPath(); g.moveTo(...at(a - d * 0.1, RS[j] - 1)); g.lineTo(...at(a + d * 1.1, RS[j] - 1)); g.lineTo(...at(a + d * 1.1, RS[j + 1] + 1)); g.lineTo(...at(a - d * 0.1, RS[j + 1] + 1)); g.fill(); } }
  // a spot of biome n: the fewer the further into the neighbour's ground
  const spot = (n, r0, r1) => { let a, r; for (let i = 0; i < 40; i++) { a = VIEW.at[n] + rr(-1.25, 1.25); r = Math.sqrt(rr(r0 * r0, r1 * r1)); if (rn() < share(n, a, r)) break; } return [a, r, ...at(a, r)]; };
  for (const n in BASE) for (let i = 0; i < 560; i++) { const [, , x, y] = spot(n, 40, 760); blot(x, y, rr(8, 40), mix(BASE[n], rn() < 0.5 ? [20, 22, 40] : [255, 240, 200], rr(0.06, 0.3)), 0.55); }
  // GREEN: fields, woods, a river with its bridges, villages, roads
  for (let v = 0; v < 26; v++) { const [, , x, y] = spot('green', 90, 520), turn = rn() * PI; g.save(); g.translate(x, y); g.rotate(turn); for (let i = -3; i < 3; i++) for (let j = -2; j < 2; j++) if (rn() < 0.82) { const w = rr(14, 24), h = rr(10, 18); g.fillStyle = pick(['#86b23c', '#c9b045', '#5f9034', '#a5c04a', '#d9c46a', '#7a5c38', '#4f8a3c']); g.fillRect(i * 22, j * 19, w, h); g.strokeStyle = 'rgba(40,62,24,.8)'; g.lineWidth = 1.6; g.strokeRect(i * 22, j * 19, w, h); } g.restore(); }
  const wood = (n, count, r0, r1, col, hi, size = [2, 4.2]) => { for (let v = 0; v < count; v++) { const [, , x, y] = spot(n, r0, r1), m = rr(14, 70), s = rr(16, 50); for (let i = 0; i < m; i++) { const X = x + (rn() + rn() - 1) * s, Y = y + (rn() + rn() - 1) * s, q = rr(...size); disc(X + q * 0.6, Y + q * 0.6, q, 'rgba(10,16,20,.35)'); disc(X, Y, q, col); disc(X - q * 0.3, Y - q * 0.3, q * 0.55, hi); } } };
  wood('green', 90, 50, 560, '#2d5c28', '#53862f');
  const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const way = (a0, r0, r1, wob, f, ph) => Array.from({ length: 80 }, (_, i) => { const r = r0 + (r1 - r0) * i / 79; return at(a0 + Math.sin(r * f + ph) * wob + Math.sin(r * f * 2.7 + ph * 2) * wob * 0.4, r); });
  for (const [a, p] of [[0.28, 2], [-0.3, 4]]) line(way(VIEW.at.green + a, 80, 600, 0.08, 0.017, p), 4, '#d8c08a');
  const village = (x, y, m, roofs, lit) => { blot(x, y, 34, [190, 170, 120], 0.8); for (let i = 0; i < m; i++) { const X = x + (rn() + rn() - 1) * 34, Y = y + (rn() + rn() - 1) * 26, w = rr(4, 8), h = rr(3.5, 6); g.fillStyle = 'rgba(10,10,20,.4)'; g.fillRect(X + 2.5, Y + 2.5, w, h); g.fillStyle = '#efe4cc'; g.fillRect(X, Y, w, h); g.fillStyle = pick(roofs); g.fillRect(X, Y, w, h * 0.62); if (lit && rn() < 0.6) disc(X + w / 2, Y + h, 1.6, '#ffc24a'); } };
  for (let i = 0; i < 16; i++) { const [, , x, y] = spot('green', 100, 430); village(x, y, 26, ['#c4472c', '#a83a28', '#d9672f']); g.fillStyle = '#e8ded0'; g.fillRect(x - 3, y - 22, 6, 20); disc(x, y - 23, 5, '#7a3428'); }
  // SEA: a great bay. Its shore comes in from far out on both sides, so that the land runs down into it and nothing ends in a straight edge
  const coast = (a) => { const q = smooth(0.0, 0.9, biomes(a).sea), wob = 70 * (round(a, 6, 3) - 0.5) + 46 * (round(a, 19, 9) - 0.5); return 190 + 900 * (1 - q) * (1 - q) + wob * 2; }, S = VIEW.at.sea;
  const seaPath = (more) => { g.beginPath(); for (let i = 0; i <= 720; i++) { const a = i / 720 * TAU; g.lineTo(...at(a, coast(a) + more)); } g.closePath(); for (let i = 720; i >= 0; i--) g[i === 720 ? 'moveTo' : 'lineTo'](...at(i / 720 * TAU, 1500)); g.closePath(); };
  wood('sea', 26, 40, 165, '#3a6a26', '#6a9432');
  for (const [m, col] of [[-22, '#e8cc8c'], [-4, '#e8f4ec'], [2, '#2f9aa4'], [30, '#1b6c98'], [110, '#144e7c']]) { seaPath(m); g.fillStyle = col; g.fill('evenodd'); }
  for (let i = 0; i < 2600; i++) { const a = S + rr(-1.3, 1.3), r = rr(coast(a) + 25, coast(a) + 520), [x, y] = at(a, r); g.fillStyle = rn() < 0.5 ? 'rgba(150,200,220,.28)' : 'rgba(8,30,66,.25)'; g.fillRect(x, y, rr(5, 20), rr(1.2, 2.6)); }
  for (let i = 0; i < 9; i++) { const a = S + rr(-0.6, 0.6), [x, y] = at(a, coast(a) + rr(90, 380)), q = rr(7, 24); disc(x, y, q + 7, '#4fb8b4'); disc(x, y, q + 2.5, '#eed99c'); disc(x, y, q, '#4b7a30'); disc(x - q * 0.25, y - q * 0.25, q * 0.55, '#6d9a3c'); }
  for (let i = -2; i <= 2; i++) { const a = S + i * 0.13, [x, y] = at(a, coast(a) - 30); village(x, y, 20, ['#d0562e', '#e8833a', '#a93a2c']); line([at(a, coast(a) - 6), at(a + 0.01, coast(a) + 24)], 3.5, '#8a6440'); }
  // ONE GREAT RIVER from the glacier, through the green valley, under the cloud, into the bay: it carries the eye across the joins
  { const P = []; for (let i = 0; i <= 220; i++) { const t = i / 220, a = VIEW.at.snow - 0.15 + t * (S + 0.25 - VIEW.at.snow + 0.15), r = 640 - 380 * smooth(0, 0.45, t) + Math.sin(t * 29) * 24 + Math.sin(t * 67) * 9; P.push(at(a, r)); if (r > coast(a) + 20) break; }
    for (const [more, col] of [[10, '#c8c088'], [0, '#2a72ac'], [-12, '#86c4dc']]) for (let i = 1; i < P.length; i++) { const w = 7 + 24 * i / P.length + more; if (w > 0) line([P[i - 1], P[i]], w, col); } }
  // DESERT: dunes, red table mountains, an oasis, the old city
  for (let i = 0; i < 650; i++) { const [a, r, x, y] = spot('desert', 60, 700), q = rr(8, 30), t = 2.3 + Math.sin(r * 0.02 + a * 4) * 0.3; g.lineWidth = q * 0.22; g.strokeStyle = 'rgba(255,224,160,.75)'; g.beginPath(); g.arc(x, y, q, t, t + 2.1); g.stroke(); g.strokeStyle = 'rgba(146,82,46,.5)'; g.beginPath(); g.arc(x + q * 0.16, y + q * 0.12, q, t + 0.15, t + 1.95); g.stroke(); }
  for (let i = 0; i < 26; i++) { const [, , x, y] = spot('desert', 110, 560), q = rr(6, 19), P = Array.from({ length: 9 }, (_, j) => { const t = j / 9 * TAU, m = q * rr(0.55, 1.35); return [Math.cos(t) * m, Math.sin(t) * m * 0.75]; }), shape = (dx, dy, s, col) => { g.fillStyle = col; g.beginPath(); P.forEach(([X, Y], j) => g[j ? 'lineTo' : 'moveTo'](x + dx + X * s, y + dy + Y * s)); g.fill(); }; for (let j = 4; j > 0; j--) shape(q * 0.3 * j, q * 0.18 * j, 1, 'rgba(70,28,30,.18)'); shape(0, 0, 1.12, '#8a3e2c'); shape(-1, -1, 0.82, '#bd6a42'); }
  { const [x, y] = at(VIEW.at.desert - 0.18, 190); blot(x, y, 66, [70, 134, 56]); disc(x, y, 20, '#2f8ab0'); disc(x - 5, y - 4, 9, '#7cc8d8'); for (let i = 0; i < 70; i++) { const t = rn() * TAU, q = rr(22, 46); disc(x + Math.cos(t) * q, y + Math.sin(t) * q * 0.8, rr(2, 4), '#2c6428'); } }
  line(way(VIEW.at.desert + 0.05, 60, 650, 0.12, 0.013, 2.5), 3, 'rgba(120,76,46,.8)');
  for (let i = 0; i < 60; i++) { const [x0, y0] = at(VIEW.at.desert + 0.24, 260), x = x0 + rr(-55, 55), y = y0 + rr(-40, 40); g.fillStyle = 'rgba(80,40,20,.45)'; g.fillRect(x + 3, y + 3, 8, 8); g.fillStyle = '#f0d49a'; g.fillRect(x, y, 8, 8); }
  // STORM: black woods, ash, rivers of fire
  wood('storm', 120, 50, 600, '#1c2028', '#343844', [1.8, 3.4]);
  for (const [a, p] of [[-0.14, 1], [0.04, 3], [0.2, 5]]) { const L = way(VIEW.at.storm + a, 150, 700, 0.07, 0.03, p); line(L, 17, 'rgba(160,40,10,.45)'); line(L, 6.5, '#e8581a'); line(L, 2.2, '#ffd25a'); }
  for (let i = 0; i < 40; i++) { const [, , x, y] = spot('storm', 120, 600); disc(x, y, rr(1.5, 3.5), '#ff8a28'); }
  // SNOW: a glacier, a frozen lake, pines, one village with its windows lit
  for (let i = 0; i < 16; i++) line(way(VIEW.at.snow + 0.1 + (i - 8) * 0.008, 190, 700, 0.06, 0.015, 1.3), rr(3, 9), i % 3 ? 'rgba(140,190,226,.55)' : 'rgba(255,255,255,.8)');
  { const [x, y] = at(VIEW.at.snow - 0.24, 210); g.save(); g.translate(x, y); g.scale(1.6, 1); disc(0, 0, 44, '#b8d8ee'); disc(-5, -4, 32, '#8cc0e4'); g.restore(); }
  wood('snow', 80, 50, 520, '#2c4a46', '#dfe8f0', [1.8, 3.6]);
  for (const [a, r] of [[0.14, 150], [-0.1, 300]]) { const [x, y] = at(VIEW.at.snow + a, r); village(x, y, 30, ['#f4f8ff', '#8a4438'], true); }
  // under the cloud sea
  wood('cloud', 60, 60, 560, '#2a5040', '#4a7454');
  return tex(bite(c), { flip: false });
}
// a soft white stuff that repeats: clouds in the sky, the cloud sea
function paintCloud() {
  const N = 512, [c, g] = canvas(N, N), rn = rnd(33); g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
  const blob = (x, y, r, a) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { const X = x + ox, Y = y + oy; if (X + r < 0 || X - r > N || Y + r < 0 || Y - r > N) continue; const q = g.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(X - r, Y - r, r * 2, r * 2); } };
  for (let i = 0; i < 70; i++) { const x = rn() * N, y = rn() * N; for (let k = 0; k < 14; k++) blob(x + (rn() - 0.5) * 120, y + (rn() - 0.5) * 60, 8 + rn() * 34, 0.16 + rn() * 0.2); }
  return tex(c, { tile: true, data: true });
}

// ---------------------------------------------------------------- the three rings: column by column round the room, canvas top = y1
const ROCK = { sea: [92, 124, 74], desert: [184, 88, 48], storm: [40, 32, 48], snow: [108, 122, 158], green: [42, 100, 44], cloud: [88, 84, 116] }, HAZE = [138, 124, 158];
// how high each ring stands, m: [base, amplitude, how sharp] by biome
const RIDGE = [
  { sea: [-56, 4, 0], desert: [-47, 24, 0], storm: [-44, 24, 1], snow: [-43, 20, 0.6], green: [-48, 18, 0], cloud: [-40, 30, 1] },
  { sea: [-58, 2, 0], desert: [-48, 46, 0], storm: [-36, 56, 1], snow: [-30, 62, 1], green: [-46, 40, 0], cloud: [-42, 58, 1] },
  { sea: [-60, 2, 0], desert: [-20, 56, 0.3], storm: [-10, 70, 1], snow: [10, 190, 1], green: [-22, 80, 0.55], cloud: [-20, 110, 1] },
];
// the peaks of a ring: where, how wide to each side, how high (0..1); a mountain is straight flanks broken a little, not noise
const PEAKS = [0, 1, 2].map((ring) => { const rn = rnd(61 + ring), n = [110, 64, 44][ring]; return Array.from({ length: n }, (_, i) => ({ a: (i + rn() * 0.8) / n * TAU - PI, l: (0.5 + rn()) * TAU / n * 1.15, r: (0.5 + rn()) * TAU / n * 1.15, h: 0.32 + 0.68 * rn() * rn() + (rn() < 0.12 ? 0.25 : 0) })); });
const peakAt = (ring, a) => { let v = 0; for (const p of PEAKS[ring]) { const q = Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a)), k = 1 - Math.abs(q) / (q < 0 ? p.l : p.r); if (k > 0) v = Math.max(v, p.h * Math.pow(k, 1.15)); } return v; };
const heightAt = (ring, a, w) => { let h = 0; const r0 = peakAt(ring, a) * (0.9 + 0.2 * ridged(a, [50, 40, 34][ring], 2.3 + ring * 11)), s0 = round(a, [11, 8, 6][ring], 5 + ring * 3); for (const n in w) { const [b, amp, sharp] = RIDGE[ring][n], v = Math.min(1, r0) * sharp + s0 * (1 - sharp); h += w[n] * (b + amp * v); }
  if (ring === 1 && w.desert > 0) { const t = noise(Math.cos(a) * 14, Math.sin(a) * 14 + 3); if (t > 0.56) h += Math.max(0, -20 + 2.4 * noise(a * 40, 1) + (t > 0.7 ? 8 : 0) - h) * w.desert; }   // (flat-topped mountains)
  if (ring === 1) h -= 26 * smooth(0.62, 0.34, round(a, 23, 41));   // (gaps between the hills, so the land is seen to run on behind)
  if (ring === 2) { const q = Math.atan2(Math.sin(a - VIEW.volcano), Math.cos(a - VIEW.volcano)), v = 150 - Math.abs(q) * 620; if (v > h) h = Math.min(v, 128 + 6 * noise(a * 90, 2)); }
  return h; };
function paintRing(ring) {
  const W = 4096, Hh = 512, [c, g] = canvas(W, Hh), B = BANDS[ring], rn = rnd(200 + ring), rr = (a, b) => a + (b - a) * rn(), Y = (h) => (B.y1 - h) / (B.y1 - B.y0) * Hh, haze = [0.0, 0.07, 0.24][ring];
  // (canvas x -> the angle, as the shader reads it: u = atan(z, x) / TAU + 0.5)
  const ang = (x) => (x / W - 0.5) * TAU, xOf = (a) => ((((a / TAU + 0.5) % 1) + 1) % 1) * W, top = new Float32Array(W);
  for (let x = 0; x < W; x++) top[x] = heightAt(ring, ang(x), biomes(ang(x)));
  for (let x = 0; x < W; x++) {
    const a = ang(x), w = biomes(a), h = top[x]; let col = [0, 0, 0]; for (const n in w) col = col.map((v, j) => v + ROCK[n][j] * w[n]);
    const slope = clamp((top[(x + 24) % W] - top[(x + W - 24) % W]) * (ring ? 0.012 : 0.06), -1, 1), face = (noise(x * 0.02, ring * 9) - 0.5) * 0.5, lit = clamp(slope + face, -1, 1), sh = lit > 0 ? mix(col, [255, 214, 150], lit * 0.42) : mix(col, [26, 24, 60], -lit * 0.5);
    const y = Y(h); if (y >= Hh - 1) continue;
    const q = g.createLinearGradient(0, y, 0, Hh); q.addColorStop(0, rgb(mix(sh, HAZE, haze * 0.7))); q.addColorStop(0.4, rgb(mix(col, HAZE, haze))); q.addColorStop(1, rgb(mix(col, HAZE, haze + 0.2))); g.fillStyle = q; g.fillRect(x, y, 1, Hh - y);
    // snow on what is high enough, ash and fire on the volcano
    const snowy = w.snow + (w.cloud + w.green) * (ring === 2 ? 0.6 : 0), line = (ring === 2 ? 8 : -26) + (1 - snowy) * 80;
    if (ring && h > line) { const d = (h - line) * (0.45 + 0.5 * noise(x * 0.09, 3) + 0.3 * noise(x * 0.31, 8)); g.fillStyle = rgb(mix(mix([226, 220, 232], [255, 240, 224], clamp(lit + 0.5)), HAZE, haze * 0.6)); g.fillRect(x, y, 1, Y(h - d * 0.8) - y); }
    if (ring === 2 && w.storm > 0.4) { const q2 = Math.atan2(Math.sin(a - VIEW.volcano), Math.cos(a - VIEW.volcano)); if (Math.abs(q2) < 0.045) { g.fillStyle = '#ff7a20'; g.fillRect(x, y, 1, 3); if (noise(x * 0.16, 1) > 0.66) { g.fillStyle = 'rgba(255,110,30,.85)'; g.fillRect(x, y, 1, 18 + 46 * noise(x * 0.3, 4)); } } }
  }
  // the shaded flank of every sharp peak, from its top down a broken ridge; only on what is painted already
  if (ring) { g.save(); g.globalCompositeOperation = 'source-atop'; for (const p of PEAKS[ring]) { const w = biomes(p.a), sharp = Object.keys(w).reduce((v, n) => v + w[n] * RIDGE[ring][n][2], 0); if (sharp < 0.2) continue; const x = xOf(p.a), y = Y(top[x | 0]) - 2, R2 = p.r / TAU * W; g.fillStyle = rgb(w.desert > 0.4 ? [90, 34, 50] : [38, 42, 96], 0.55 * (sharp - 0.2)); g.beginPath(); g.moveTo(x, y); let X = x, Yy = y; while (Yy < Hh) { Yy += rr(14, 34); X += rr(-9, 15); g.lineTo(X, Yy); } g.lineTo(x + R2 * 1.4, Hh); g.lineTo(x + R2, y + (Hh - y) * 0.45); g.fill(); } g.restore(); }
  // what stands on them
  const tri = (x, y, w, h, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x, y - h); g.lineTo(x + w / 2, y); g.fill(); };
  const on = (n, sigma = 0.45) => { let a; for (let i = 0; i < 30; i++) { a = VIEW.at[n] + rr(-2.4, 2.4) * sigma; if (rn() < biomes(a)[n]) break; } const x = xOf(a) | 0; return [x, Y(top[x])]; };
  const pines = (n, count, cols, s, drop) => { for (let i = 0; i < count; i++) { const [x, y0] = on(n, 0.55), y = y0 + 2 + Math.pow(rn(), 1.5) * drop, h = s * rr(0.6, 1.4); if (y > Hh) continue; tri(x, y + 2, h * 0.55, h, cols[(rn() * cols.length) | 0]); } };
  const house = (x, y, s, roof) => { g.fillStyle = rgb(mix([238, 226, 200], HAZE, haze)); g.fillRect(x - s / 2, y - s * 0.7, s, s * 0.7); tri(x, y - s * 0.7, s * 1.25, s * 0.6, roof); g.fillStyle = '#ffcc60'; g.fillRect(x - s * 0.14, y - s * 0.42, s * 0.2, s * 0.24); };
  const smoke = (x, y, h) => { for (let i = 0; i < 16; i++) { const k = i / 16; g.fillStyle = `rgba(236,232,236,${0.5 * (1 - k)})`; g.beginPath(); g.arc(x + k * k * h * 0.9 + Math.sin(k * 9) * 2, y - k * h, 2 + k * 7, 0, TAU); g.fill(); } };
  const tower = (x, y, w, h, roof) => { g.fillStyle = rgb(mix([214, 196, 176], HAZE, haze)); g.fillRect(x - w / 2, y - h, w, h); tri(x, y - h, w * 1.5, w * 1.8, roof); g.fillStyle = '#4a3440'; for (let j = 0; j < h / 12 - 1; j++) g.fillRect(x - 1, y - h + 6 + j * 12, 2.5, 4); };
  if (ring === 0) {
    pines('green', 900, ['#1f4a26', '#2e6430', '#447a34'], 17, 90); pines('snow', 700, ['#22403e', '#33544e', '#d8e2ec'], 17, 90); pines('sea', 80, ['#2c5c30', '#44783a'], 13, 20);
    for (let i = 0; i < 36; i++) { const [x, y] = on('storm', 0.5), h = rr(14, 34); g.strokeStyle = '#181420'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x, y - h); g.moveTo(x, y - h * 0.6); g.lineTo(x - h * 0.3, y - h * 0.9); g.moveTo(x, y - h * 0.4); g.lineTo(x + h * 0.32, y - h * 0.72); g.stroke(); }
    for (let i = 0; i < 4; i++) { const [x, y] = on('green', 0.35); for (let k = 0; k < 6; k++) house(x + (k - 3) * 17 + rr(-4, 4), y + 24 + rr(-6, 14), rr(13, 19), '#b8432c'); smoke(x, y + 6, 70); }
    // a lighthouse where the sea begins
    { const x = xOf(VIEW.at.sea + 0.55), y = Y(top[x | 0]) + 4; g.fillStyle = '#f2ece0'; g.fillRect(x - 5, y - 54, 10, 56); g.fillStyle = '#c23a2c'; g.fillRect(x - 5, y - 42, 10, 9); g.fillRect(x - 5, y - 22, 10, 9); tri(x, y - 54, 16, 12, '#8a2a22'); g.fillStyle = '#ffe08a'; g.fillRect(x - 4, y - 53, 8, 7); }
  }
  if (ring === 1) {
    pines('green', 1400, ['#2a5434', '#3a6a3a', '#54803e'], 8, 80); pines('snow', 500, ['#3c5864', '#587280'], 9, 60);
    // the castle on its hill, a village under it
    { const x = xOf(VIEW.at.green + 0.22) | 0, y = Y(top[x]) + 8; g.fillStyle = rgb(mix(ROCK.green, HAZE, haze)); g.beginPath(); g.moveTo(x - 110, y + 46); g.quadraticCurveTo(x, y - 74, x + 110, y + 46); g.fill(); const b = y - 26; g.fillStyle = rgb(mix([206, 188, 168], HAZE, haze)); g.fillRect(x - 40, b - 20, 80, 30); for (let i = -40; i < 40; i += 9) g.fillRect(x + i, b - 25, 5, 6); tower(x - 42, b + 10, 15, 54, '#7a3a5a'); tower(x + 40, b + 10, 13, 46, '#7a3a5a'); tower(x + 2, b - 14, 18, 56, '#8a3040'); tower(x + 18, b - 12, 9, 40, '#7a3a5a'); g.fillStyle = '#c23a2c'; g.fillRect(x + 2, b - 114, 16, 8); g.fillStyle = '#5a4450'; g.fillRect(x + 1, b - 114, 2, 14); }
    for (let i = 0; i < 7; i++) { const [x, y] = on('green', 0.4); for (let k = 0; k < 8; k++) house(x + (k - 4) * 9 + rr(-3, 3), y + 14 + rr(-4, 16), rr(6, 10), k % 3 ? '#b04a30' : '#8a5a3a'); if (i % 2) smoke(x, y + 4, 44); }
    // the pyramids and the old domes
    { const x = xOf(VIEW.at.desert + 0.2), y = Y(-44); for (const [dx, s] of [[0, 96], [88, 62], [-72, 44]]) { tri(x + dx, y + 14, s * 1.5, s, '#e8b870'); g.fillStyle = 'rgba(96,52,40,.55)'; g.beginPath(); g.moveTo(x + dx, y + 14 - s); g.lineTo(x + dx + s * 0.75, y + 14); g.lineTo(x + dx + s * 0.18, y + 14); g.fill(); } }
  }
  // their feet melt into the land: looking down on them from the room, a hard foot read as a wall standing round
  g.save(); g.globalCompositeOperation = 'destination-out'; { const q = g.createLinearGradient(0, Y(ring === 1 ? -47 : -22), 0, Y(-H) - 2); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = q; g.fillRect(0, Y(ring === 1 ? -47 : -22), W, Hh); } g.restore();
  return tex(c, { alpha: true });
}

// ---------------------------------------------------------------- the air by angle: one strip round the room (row 0 the sky low down, 1 higher, 2 the haze over the land, 3 how much storm, sea, snow, cloud), so that it flows from one into the next
const AIR = { sea: [[0.8, 0.24, 0.05], [0.4, 0.12, 0.18], [0.46, 0.18, 0.12]], desert: [[0.72, 0.34, 0.12], [0.28, 0.2, 0.34], [0.55, 0.26, 0.13]], storm: [[0.24, 0.13, 0.12], [0.09, 0.09, 0.19], [0.1, 0.075, 0.12]], snow: [[0.34, 0.47, 0.66], [0.07, 0.2, 0.56], [0.26, 0.35, 0.55]], green: [[0.5, 0.42, 0.36], [0.12, 0.28, 0.58], [0.24, 0.3, 0.4]], cloud: [[0.62, 0.36, 0.28], [0.2, 0.24, 0.52], [0.36, 0.26, 0.34]] };
function airStrip() {
  const W = 256, D = new Uint8Array(W * 4 * 4);
  for (let x = 0; x < W; x++) { const w = biomes((x / W - 0.5) * TAU); for (let row = 0; row < 3; row++) for (let c = 0; c < 3; c++) D[(row * W + x) * 4 + c] = Math.round(Object.keys(w).reduce((v, n) => v + AIR[n][row][c] * w[n], 0) * 255 / 1.25); ['storm', 'sea', 'snow', 'cloud'].forEach((n, c) => { D[(3 * W + x) * 4 + c] = Math.round(w[n] * 255); }); }
  const t = new THREE.DataTexture(D, W, 4); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- the far world, one ball round everything
function farWorld(lit, P) {
  const u = { uO: lit.uO, uT: { value: 0 }, uPx: { value: 0.002 }, uFlash: { value: 0 }, uBolt: { value: 0 }, uGa: { value: VIEW.giant }, uGp: { value: 0 }, uShip: { value: 0 }, uMap: { value: P.map }, uAir: { value: airStrip() }, uCl: { value: P.cloud }, uR1: { value: P.rings[1] }, uR2: { value: P.rings[2] } };
  const f = (v) => v.toFixed(4), sun = new THREE.Vector3(Math.cos(VIEW.at.sea) * Math.cos(VIEW.low), Math.sin(VIEW.low), Math.sin(VIEW.at.sea) * Math.cos(VIEW.low));
  const m = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w * 0.99999; }',
    fragmentShader: `varying vec3 vW; uniform vec3 uO; uniform float uT, uPx, uFlash, uBolt, uGa, uGp, uShip; uniform sampler2D uMap, uCl, uR1, uR2, uAir;
    vec4 air(float a, float row) { return textureLod(uAir, vec2(a / 6.2831853 + 0.5, (row + 0.5) / 4.0), 0.0); }
    const vec3 SUNV = vec3(${f(sun.x)}, ${f(sun.y)}, ${f(sun.z)});
    float wrap(float a) { return mod(a + ${f(PI)}, ${f(TAU)}) - ${f(PI)}; }
    float sector(float a, float c, float w) { float q = wrap(a - c) / w; q *= q; return exp(-q * q); }
    // a ring of painted land at distance r: what it covers there, and how far along the look it is
    vec4 ring(sampler2D s, float r, float y0, float y1, vec3 o, vec3 d, out float t) { float A = max(dot(d.xz, d.xz), 1e-5), B = dot(o.xz, d.xz); t = (-B + sqrt(max(0.0, B * B - A * (dot(o.xz, o.xz) - r * r)))) / A; vec3 p = o + d * t;
      vec2 q = vec2(atan(p.z, p.x) / ${f(TAU)} + 0.5, (p.y - y0) / (y1 - y0)), gx = dFdx(q), gy = dFdy(q); gx.x -= floor(gx.x + 0.5); gy.x -= floor(gy.x + 0.5); vec4 c = textureGrad(s, q, gx, gy); return c * step(q.y, 1.0); }
    float cap(vec2 p, vec2 a, vec2 b, float r0, float r1) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - mix(r0, r1, h); }
    void main() {
      vec3 o = cameraPosition - uO, d = normalize(vW - cameraPosition); float a = atan(d.z, d.x), h = d.y;
      vec4 wt = air(a, 3.0); float wStorm = wt.r, wSea = wt.g;
      // the sky: warm low down, deep overhead; its colours go round with what lies under them
      vec3 low = air(a, 0.0).rgb * 1.25, mid = air(a, 1.0).rgb * 1.25;
      vec3 sky = mix(low, mid, smoothstep(0.0, 0.17, h)); sky = mix(sky, vec3(0.05, 0.12, 0.4), smoothstep(0.1, 0.45, h)); sky = mix(sky, vec3(0.025, 0.06, 0.24), smoothstep(0.4, 1.0, h));
      vec2 cq = d.xz / (max(h, 0.0) + 0.16); float k1 = texture2D(uCl, cq * 0.11 + vec2(uT * 0.0016, 0.0)).r, k2 = texture2D(uCl, cq * 0.29 + vec2(0.37, uT * 0.0024)).r, k = smoothstep(0.28, 0.85, k1 * 0.8 + k2 * 0.45) * smoothstep(0.015, 0.12, h);
      float s = max(0.0, dot(d, SUNV)); sky = mix(sky, mix(vec3(0.8, 0.6, 0.55), vec3(0.95, 0.3, 0.13), wSea) * (0.55 + 0.6 * k2), k * 0.52);
      sky += vec3(1.0, 0.4, 0.08) * (pow(s, 40.0) * 0.28 + pow(s, 4.0) * 0.05 * wSea) + vec3(1.4, 0.85, 0.35) * (pow(s, 900.0) * 0.6 + smoothstep(0.99935, 0.99955, s) * 3.0) * (1.0 - k * 0.7);
      // the storm: a front of dark cloud that lowers and thickens toward its middle
      float billow = texture2D(uCl, vec2(wrap(a - ${f(VIEW.at.storm)}) * 0.9 + uT * 0.004, h * 2.2)).r, bank = smoothstep(0.02, 0.75, wStorm) * smoothstep(0.34, 0.2, h - billow * 0.2 + (1.0 - wStorm) * 0.16); vec3 dark = mix(vec3(0.03, 0.03, 0.065), vec3(0.19, 0.13, 0.2), billow); dark = mix(dark, vec3(0.3, 0.1, 0.05), sector(a, ${f(VIEW.volcano)}, 0.12) * smoothstep(0.2, 0.02, h));
      dark += vec3(0.55, 0.6, 0.9) * uFlash * (0.15 + billow * billow) * sector(a, uBolt, 0.16); sky = mix(sky, dark, bank * (0.55 + 0.41 * wStorm));
      // lightning, a crooked line down out of it
      if (uFlash > 0.01 && h < 0.2 && abs(wrap(a - uBolt)) < 0.2) { float x = wrap(a - uBolt), j = (texture2D(uCl, vec2(h * 5.0 + uBolt, 0.31)).r - 0.5) * 0.07 + (texture2D(uCl, vec2(h * 17.0, uBolt)).r - 0.5) * 0.02; float l = abs(x - j), l2 = abs(x - j - (0.1 - h) * 0.6 * step(h, 0.1)); float w = max(uPx * 1.4, 0.0016); sky += vec3(0.85, 0.85, 1.0) * uFlash * (smoothstep(w * 1.6, 0.0, min(l, l2)) * 2.0 + exp(-min(l, l2) * 110.0) * 0.45) * smoothstep(0.19, 0.14, h) * smoothstep(-0.07, -0.02, h); }
      vec3 col = sky;
      // the land far below
      float tg = (${f(H)} + o.y) / max(-h, 0.0016); vec2 gp = o.xz + d.xz * tg; vec3 land = texture2D(uMap, gp / ${f(MAP)} + 0.5).rgb * 0.8; float ga = atan(gp.y, gp.x);
      vec3 haze = mix(air(ga, 2.0).rgb * 1.25, sky, smoothstep(600.0, 4000.0, tg));
      { // water: it takes the sky the flatter one looks at it, so it goes over into the horizon; the sun's road on it; rivers glint too
        float wet = smoothstep(0.02, 0.12, land.b - land.r * 1.15), fres = pow(1.0 - clamp(-h * 2.4, 0.0, 1.0), 4.0), gl = max(0.0, dot(reflect(d, vec3(0.0, 1.0, 0.0)), SUNV)), rip = texture2D(uCl, gp * 0.011 + vec2(uT * 0.006, uT * 0.003)).r;
        land = mix(land, mix(mid, low, 0.55) * (0.7 + 0.35 * rip), wet * fres * 0.8); land += vec3(1.2, 0.45, 0.08) * (pow(gl, 140.0) * (0.1 + 1.2 * smoothstep(0.3, 0.75, rip)) + pow(gl, 10.0) * 0.05) * wet; }
      land *= mix(1.0, 0.78 + 0.44 * smoothstep(0.15, 0.7, texture2D(uCl, gp * 0.0016 + vec2(uT * 0.0012, 0.0)).r), 0.8);   // (shadows of clouds going over it)
      land = mix(land, haze, smoothstep(230.0, 2600.0, tg) * 0.92);
      float below = smoothstep(0.0015, -0.0015, h); col = mix(col, land, below); if (h >= 0.0) tg = 1e6;
      // the far mountains, the giant before them, the hills, the near ridges
      float t; vec4 c = ring(uR2, ${f(BANDS[2].r)}, ${f(BANDS[2].y0)}, ${f(BANDS[2].y1)}, o, d, t); float see = step(t, tg); col = col * (1.0 - c.a * see) + c.rgb * see * mix(vec3(1.0), vec3(0.6, 0.55, 0.75), wStorm) + vec3(0.2, 0.24, 0.45) * uFlash * c.a * see * sector(a, uBolt, 0.2);
      // THE GIANT, a hill on two legs, wading far off
      { float r = ${f(VIEW.far)}, A = max(dot(d.xz, d.xz), 1e-5), B = dot(o.xz, d.xz), tt = (-B + sqrt(max(0.0, B * B - A * (dot(o.xz, o.xz) - r * r)))) / A; vec3 p = o + d * tt; float x = wrap(atan(p.z, p.x) - uGa) * r, y = p.y + ${f(H)};
        if (abs(x) < 48.0 && y < 135.0 && tt < tg) { vec2 q = vec2(x, y - abs(sin(uGp)) * 2.5); float s1 = sin(uGp), c1 = cos(uGp);
          float legA = min(cap(q, vec2(-7.0, 52.0), vec2(-7.0 + s1 * 11.0, 26.0 + max(0.0, c1) * 7.0), 8.5, 6.5), cap(q, vec2(-7.0 + s1 * 11.0, 26.0 + max(0.0, c1) * 7.0), vec2(-6.0 + s1 * 21.0, 1.0 + max(0.0, c1) * 9.0), 6.5, 6.0));
          float legB = min(cap(q, vec2(7.0, 52.0), vec2(7.0 - s1 * 11.0, 26.0 + max(0.0, -c1) * 7.0), 8.5, 6.5), cap(q, vec2(7.0 - s1 * 11.0, 26.0 + max(0.0, -c1) * 7.0), vec2(6.0 - s1 * 21.0, 1.0 + max(0.0, -c1) * 9.0), 6.5, 6.0));
          float body = min(cap(q, vec2(0.0, 54.0), vec2(3.0, 90.0), 11.0, 18.0), min(cap(q, vec2(7.0, 101.0), vec2(9.0, 107.0), 7.0, 8.0), min(cap(q, vec2(-15.0, 90.0), vec2(-25.0 - s1 * 5.0, 66.0), 6.5, 4.5), min(cap(q, vec2(-25.0 - s1 * 5.0, 66.0), vec2(-24.0 - s1 * 12.0, 42.0), 4.5, 6.0), min(cap(q, vec2(19.0, 89.0), vec2(27.0 + s1 * 5.0, 66.0), 6.5, 4.5), cap(q, vec2(27.0 + s1 * 5.0, 66.0), vec2(28.0 + s1 * 12.0, 43.0), 4.5, 6.0))))));
          float sd = min(body, min(legA, legB)) + (texture2D(uCl, q * 0.013).r - 0.4) * 4.0 + (texture2D(uCl, q * 0.05).r - 0.4) * 2.5, aa = tt * uPx + 0.5, cov = smoothstep(aa, -aa, sd);
          vec3 stone = mix(vec3(0.12, 0.1, 0.19), vec3(0.27, 0.2, 0.26), smoothstep(20.0, 110.0, y)); stone += vec3(0.5, 0.25, 0.12) * smoothstep(-5.0, -0.5, sd) * smoothstep(50.0, 90.0, y) * 0.5; stone = mix(stone, vec3(0.1, 0.17, 0.08), smoothstep(97.0, 104.0, y + (texture2D(uCl, q * 0.04).r - 0.5) * 16.0) * 0.8);
          stone = mix(stone, haze, 0.18 + 0.4 * smoothstep(40.0, 4.0, y)); float eye = min(length(q - vec2(6.0, 105.0)), length(q - vec2(12.5, 105.0))); stone += vec3(1.6, 0.9, 0.25) * smoothstep(1.3 + aa, 1.3 - aa, eye); col = mix(col, stone, cov); } }
      c = ring(uR1, ${f(BANDS[1].r)}, ${f(BANDS[1].y0)}, ${f(BANDS[1].y1)}, o, d, t); see = step(t, tg); col = col * (1.0 - c.a * see) + c.rgb * see * mix(vec3(1.0), vec3(0.55, 0.5, 0.7), wStorm) + vec3(0.16, 0.2, 0.4) * uFlash * c.a * see * sector(a, uBolt, 0.2);
      // ships on the sea
      if (wSea > 0.05) { float r = 430.0, A = max(dot(d.xz, d.xz), 1e-5), B = dot(o.xz, d.xz), tt = (-B + sqrt(max(0.0, B * B - A * (dot(o.xz, o.xz) - r * r)))) / A; vec3 p = o + d * tt; float y = p.y + ${f(H)}, pa = atan(p.z, p.x), aa = tt * uPx;
        if (y < 26.0 && y > -3.0) for (int i = 0; i < 3; i++) { float fi = float(i), sc = 1.0 - fi * 0.18, x = wrap(pa - (${f(VIEW.at.sea)} - 0.34 + fi * 0.27 + sin(uShip + fi * 2.1) * 0.09)) * r; vec2 q = vec2(x, y) / sc; if (abs(q.x) > 16.0) continue;
          float hull = max(max(q.y - 3.2, -q.y), abs(q.x) - 7.0 - q.y * 1.1), sail = max(max(3.8 - q.y, q.x - 4.5), -q.x - 7.0 + (q.y - 4.0) * 0.42), sail2 = max(max(3.8 - q.y, 5.5 - q.x), q.x - 11.0 + (q.y - 4.0) * 0.4); sail = max(sail, q.y - 21.0 + abs(q.x) * 1.4); sail2 = max(sail2, q.y - 14.0);
          float e = aa / sc + 0.2; col = mix(col, vec3(1.0, 0.72, 0.5), smoothstep(e, -e, min(sail, sail2))); col = mix(col, vec3(0.08, 0.04, 0.05), smoothstep(e, -e, hull)); col = mix(col, vec3(0.8, 0.9, 1.0), 0.35 * smoothstep(1.0 + e, 0.0, abs(q.y + 0.6)) * smoothstep(17.0, 6.0, abs(q.x + 4.0))); } }
      // the sea of cloud: whole in its middle, breaking into ever smaller and thinner banks over the valley on one side and the bay on the other
      for (int i = 0; i < 3; i++) { float fi = float(i), tc = (${f(VIEW.deck)} + 7.0 - fi * 3.5 + o.y) / max(-h, 0.004); vec2 cp = o.xz + d.xz * tc; float ca = atan(cp.y, cp.x);
        vec2 u1 = cp * 0.0068 + vec2(uT * 0.0031, uT * 0.001), u2 = cp * 0.019 + vec2(0.4, 0.2) - uT * 0.0042; float n = texture2D(uCl, u1).r * 0.72 + texture2D(uCl, u2).r * 0.42, ns = texture2D(uCl, u1 + SUNV.xz * 0.06).r * 0.72 + texture2D(uCl, u2 + SUNV.xz * 0.13).r * 0.42;
        float here = air(ca + (texture2D(uCl, cp * 0.0019 + 0.7).r - 0.4) * 0.9, 3.0).a * smoothstep(55.0, 150.0, length(cp)), th = mix(0.9, 0.1, here) + fi * 0.13, cov = smoothstep(th, th + 0.2, n) * smoothstep(0.0, 0.3, here) * step(h, -0.004);
        vec3 lit_ = air(ca, 0.0).rgb * 0.5 + vec3(0.46, 0.38, 0.38), cc = mix(vec3(0.07, 0.09, 0.27), lit_, clamp((n - ns) * 3.5 + fi * 0.34 + 0.05, 0.0, 1.0)); cc = mix(cc, haze, smoothstep(230.0, 1800.0, tc) * 0.85); col = mix(col, cc, cov * (tc < tg ? 1.0 : 0.0) * 0.92); }
      gl_FragColor = vec4(col, 1.0);${OUT} }` }));
  m.renderOrder = 1; m.frustumCulled = false; m.name = 'the far world';
  return { m, u };
}

// ---------------------------------------------------------------- near: real things, in metres
const solid = (lit, extra = '', wave = '') => new THREE.ShaderMaterial({ uniforms: { uO: lit.uO, uT: lit.uT }, vertexColors: true, side: THREE.DoubleSide,
  vertexShader: `centroid varying vec3 vL, vN, vC; uniform vec3 uO; uniform float uT; ${extra} void main() { vec3 p = position; ${wave} vec4 w = modelMatrix * vec4(p, 1.0); vL = w.xyz - uO; vN = mat3(modelMatrix) * normal; vC = color; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `centroid varying vec3 vL, vN, vC; uniform vec3 uO; void main() { vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); vec3 L = vec3(1.25, 0.9, 0.56) * max(0.0, dot(n, vec3(${SUN.map((v) => v.toFixed(4)).join()}))) + mix(vec3(0.16, 0.11, 0.1), vec3(0.2, 0.24, 0.38), n.y * 0.5 + 0.5); float d = length(cameraPosition - uO - vL);
    vec3 c = mix(vC * L, vec3(0.5, 0.36, 0.3), smoothstep(14.0, 90.0, d) * 0.6 + smoothstep(-6.0, -52.0, vL.y) * 0.35); gl_FragColor = vec4(c, 1.0);${OUT} }` });
const mesh = (p, mat, name) => { const m = new THREE.Mesh(p.geometry(null), mat); m.name = name; m.frustumCulled = false; return m; };
// the crag the room stands on: how far out it reaches at height y, angle a
// (two long shoulders on the green side, far enough out to be seen over the kerb from the walkway: at SHELF, m under the floor)
const SHELF = -12, SHOULDERS = [[VIEW.at.green + 0.16, 24, 0.19], [VIEW.at.green - 0.36, 19, 0.14]];
export const cragAt = (a, y) => { const d = Math.max(0, -y), w = biomes(a); let r = R + 0.2 + Math.pow(d, 0.9) * (0.3 + 0.36 * round(a, 3.1, 4)) * (1 - 0.3 * w.sea) + Math.min(1, d / 4) * (ridged(a, 6, 12 + y * 0.05) - 0.5) * 3.4; if (y < SHELF) for (const [c, far, wide] of SHOULDERS) { const q = Math.atan2(Math.sin(a - c), Math.cos(a - c)) / wide; r += far * Math.exp(-q * q * q * q); } return Math.max(R + 0.15, r); };
const SKIN = { sea: [0x8a6a4a, 0x6a8a3a], desert: [0xa8603a, 0xd8a060], storm: [0x3a3038, 0x4a4048], snow: [0x6a7080, 0xeef2f8], green: [0x6a5a48, 0x4a8a30], cloud: [0x625868, 0x8a9a6a] };
function crag() {
  const N = 144, Ys = [-0.05, -0.6, -1.5, -3, -4.6, -6.2, -8, -10, -11.85, -12.15, -16, -19.5, -23, -27, -31, -36, -42, -48, -55], P = [], C = [], I = [], col = new THREE.Color(), b = new THREE.Color(), rn = rnd(9);
  for (let j = 0; j < Ys.length; j++) for (let i = 0; i <= N; i++) { const a = (i % N) / N * TAU, y = Ys[j] + (j ? (noise(i % N * 0.7, j * 3.1) - 0.5) * Math.min(3, -Ys[j] * 0.3 + 0.2) : 0), r = Math.min(47, j ? cragAt(a, y) : R + 0.1), w = biomes(a);
    P.push(Math.cos(a) * r, y, Math.sin(a) * r); const ledge = noise(i % N * 0.21, y * 0.55) > 0.56; col.setRGB(0, 0, 0); for (const n in w) { b.set(SKIN[n][ledge ? 1 : 0]); col.r += b.r * w[n]; col.g += b.g * w[n]; col.b += b.b * w[n]; } const k = 0.72 + 0.55 * noise(i % N * 1.3, j * 1.9); C.push(col.r * k, col.g * k, col.b * k); }
  for (let j = 0; j < Ys.length - 1; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i; I.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); g.dispose(); return f;   // (faces flat: broken rock)
}
function things(rn) {
  const p = new Pile(), rr = (a, b) => a + (b - a) * rn(), pick = (L) => L[(rn() * L.length) | 0], at = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const pine = (x, y, z, h, col, top) => { p.cyl(0.05 * h, 0.09 * h, h * 0.35, 5, { x, y: y + h * 0.15, z, color: 0x4a3226 }); for (let i = 0; i < 2; i++) p.add(new THREE.ConeGeometry(h * (0.27 - i * 0.07), h * 0.55, 6, 1, true), { x, y: y + h * (0.48 + i * 0.3), z, color: col, top }); };
  // small trees on the ledges
  const TREE = { green: [0x1f5a28, 0x5a9a32], snow: [0x24483e, 0xdfe8f0], sea: [0x2a5a2c, 0x7a9a42], cloud: [0x2a4a3a, 0x6a8a52] };
  for (let i = 0; i < 130; i++) { const n = pick(['green', 'green', 'green', 'snow', 'snow', 'sea', 'cloud']), a = VIEW.at[n] + rr(-0.55, 0.55), y = -rr(2.5, 26), r = Math.min(46, cragAt(a, y) + rr(-0.3, 0.4)), [x, , z] = at(a, r, y); pine(x, y - 0.4, z, rr(0.6, 1.4), ...TREE[n]); }
  // on the far end of one shoulder a chapel and two houses, on the other a windmill
  const house = (x, y, z, w, turn, roof) => { p.at(x, y, z, turn); p.box(w, w * 0.7, w * 0.8, { color: 0xd8c8a8, y: w * 0.35 }); const s = new THREE.Shape([new THREE.Vector2(-w * 0.6, 0), new THREE.Vector2(w * 0.6, 0), new THREE.Vector2(0, w * 0.55)]); p.add(new THREE.ExtrudeGeometry(s, { depth: w * 0.92, bevelEnabled: false }), { color: roof, y: w * 0.7, z: -w * 0.46 }); for (const q of [-0.22, 0.22]) p.box(w * 0.14, w * 0.2, 0.02, { color: 0xffc860, x: q * w, y: w * 0.36, z: w * 0.41 }); p.box(w * 0.12, w * 0.4, w * 0.12, { color: 0x6a4638, x: w * 0.25, y: w * 1.12, z: -w * 0.15 }); p.end(); };
  const G = VIEW.at.green, [c1, c2] = SHOULDERS, far = (s, back) => at(s[0], Math.min(44, cragAt(s[0], SHELF - 0.2) - back), SHELF);
  const [x, y, z] = far(c1, 4), turn = Math.atan2(-x, -z) + 0.5; house(x - 0.9, y, z + 0.6, 1.8, turn, 0x9a3a2a); house(x + 1.7, y, z - 0.5, 1.3, turn - 1.1, 0x74482e); p.box(0.8, 3.4, 0.8, { color: 0xdcd0bc, x: x + 0.4, y: y + 1.7, z: z + 2 }); p.add(new THREE.ConeGeometry(0.66, 1.4, 4), { color: 0x6e2430, x: x + 0.4, y: y + 4.1, z: z + 2, ry: PI / 4 }); for (let i = 0; i < 11; i++) { const [X, , Z] = at(c1[0] + rr(-0.1, 0.1), cragAt(c1[0], SHELF - 0.2) - rr(2, 13), 0); if (Math.hypot(X - x, Z - z) > 3) pine(X, y - 0.2, Z, rr(0.9, 1.7), ...TREE.green); }
  const chimney = [x - 0.9 + Math.cos(turn) * 0.45 - Math.sin(turn) * 0.27, y + 2.4, z + 0.6 - Math.sin(turn) * 0.45 - Math.cos(turn) * 0.27];
  const mill = far(c2, 2.5); p.cyl(0.55, 0.85, 3, 10, { color: 0xd8ccb4, x: mill[0], y: mill[1] + 1.5, z: mill[2] }); p.add(new THREE.ConeGeometry(0.75, 0.9, 10), { color: 0x742c20, x: mill[0], y: mill[1] + 3.45, z: mill[2] });
  // two needles of rock, far out: one in the cloud, one by the fire
  const broken = (rt, rb, h, seg, levels, rough) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg, levels), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), l = Math.hypot(x, z); if (l < 1e-4) continue; const t = Math.atan2(z, x), k = 1 + (noise(Math.cos(t) * 2.2 + y * 0.55 + rb * 7, Math.sin(t) * 2.2 - y * 0.35) - 0.5) * rough; q.setXYZ(i, x * k, y + (Math.abs(y) < h / 2 - 0.01 ? (noise(t * 3, y) - 0.5) * h / levels * 0.7 : 0), z * k); } const f = g.toNonIndexed(); f.computeVertexNormals(); g.dispose(); return f; };   // (a cylinder knocked about, its faces flat)
  const needle = (a, r, y, s, col, top) => { const h = y + 40; for (const [dx, dz, k] of [[0, 0, 1], [0.75, 0.2, 0.8], [-0.45, -0.7, 0.66]]) { const [x, , z] = at(a, r, 0); p.add(broken(s * 0.12, s * 0.8 * k, h * k, 8, 9, 1.1), { x: x + dx * s, y: -40 + h * k / 2, z: z + dz * s, color: col, top }); } };
  needle(VIEW.at.cloud + 0.05, 42, -9, 3.4, 0x4a3e54, 0x8a7a80); needle(VIEW.at.storm - 0.15, 40, -5, 3, 0x201a22, 0x3a3038);
  return { p, chimney, mill: [mill[0], mill[1] + 2.9, mill[2]] };
}
export async function createView(lit, breath = () => {}) {
  const G = new THREE.Group(); G.name = 'the view'; const rn = rnd(55);
  const map = paintMap(); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; await breath(); const cloud = paintCloud(); await breath(); const rings = []; for (const i of [1, 2]) { rings[i] = paintRing(i); await breath(); }
  const far = farWorld(lit, { map, cloud, rings }), mat = solid(lit);
  const rock = new THREE.Mesh(crag(), mat); rock.name = 'the crag'; rock.frustumCulled = false; await breath(); const T0 = things(rn), stuff = mesh(T0.p, mat, 'on the crag'); G.add(far.m, rock, stuff);
  // the windmill's sails, turning
  const sails = (() => { const p = new Pile(); for (let i = 0; i < 4; i++) { const a = i * PI / 2; p.at(0, 0, 0, 0, 0, a); p.box(0.06, 2, 0.05, { color: 0x4a3226, y: 1.05 }); p.box(0.42, 1.5, 0.02, { color: 0xf0e6d0, x: 0.23, y: 1.25 }); p.end(); } return mesh(p, mat, 'sails'); })(); const hub = new THREE.Group(); hub.position.set(...T0.mill); hub.lookAt(0, T0.mill[1], 0); hub.translateZ(0.75); hub.add(sails); G.add(hub);
  // a balloon drifting, birds in two flocks, smoke out of the chimney
  const balloon = (() => { const p = new Pile(), pts = [[0.45, -1.9], [1.35, -0.9], [1.9, 0.2], [1.95, 1], [1.6, 1.8], [0.9, 2.35], [0.02, 2.55]]; p.lathe(pts, 16, { color: 0xd8442c, top: 0xf0b040 }); for (let i = 0; i < 8; i++) p.add(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r + 0.015, y)), 2, i / 8 * TAU, TAU / 16), { color: 0xf2e8d4 }); p.box(0.7, 0.55, 0.7, { color: 0x7a5230, y: -3 }); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.rod([x * 0.33, -2.75, z * 0.33], [x * 0.38, -1.85, z * 0.3], 0.02, { color: 0x3a2a22, seg: 4 }); return mesh(p, mat, 'balloon'); })(); G.add(balloon);
  const flock = (n, size, col, name) => { const P = [], C = [], K = [], c = new THREE.Color(col); for (let i = 0; i < n; i++) { const ox = (rn() - 0.5) * 5 * (n > 1), oy = (rn() - 0.5) * 2 * (n > 1), oz = (rn() - 0.5) * 5 * (n > 1), ph = rn() * TAU; for (const s of [-1, 1]) for (const [x, y, z, tip] of [[0, 0, 0.2, 0], [0, 0, -0.1, 0], [s * 0.55, 0.04, 0.03, 0.55], [0, 0, 0.2, 0], [s * 0.55, 0.04, 0.03, 0.55], [s * 1.15, 0.06, -0.2, 1.15], [0, 0.01, -0.05, 0], [s * 0.14, 0, -0.42, 0], [0, 0, -0.3, 0]]) { P.push(ox + x * size, oy + y * size, oz + z * size); C.push(c.r, c.g, c.b); K.push(ph, tip * size); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, solid(lit, 'attribute vec2 aK;', 'p.y += aK.y * sin(uT * 7.0 + aK.x) * 0.55;')); m.name = name; m.frustumCulled = false; G.add(m); return m; };
  const birds = flock(13, 0.3, 0x2a2430, 'birds'), gulls = flock(9, 0.34, 0xf0ece4, 'gulls');
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xd8d0d4, transparent: true, opacity: 0.34, depthWrite: false }), 9); puffs.name = 'smoke'; puffs.frustumCulled = false; G.add(puffs);
  let T = 0, next = 4, hit = -9, bolt = VIEW.at.storm; const M = new THREE.Matrix4(), size = new THREE.Vector2();
  const circle = (o, cx, cy, cz, r, w, ph) => { const a = T * w + ph; o.position.set(cx + Math.cos(a) * r, cy + Math.sin(a * 2.3) * 0.6, cz + Math.sin(a) * r); o.rotation.y = Math.atan2(-Math.sin(a) * w, Math.cos(a) * w); }, over = (n, d) => [Math.cos(VIEW.at[n]) * d, Math.sin(VIEW.at[n]) * d];
  far.m.onBeforeRender = (renderer, _, cam) => { renderer.getDrawingBufferSize(size); far.u.uPx.value = 2 / (size.y * cam.projectionMatrix.elements[5]); };
  return {
    G, far: far.m, maps: [map, cloud, rings[1], rings[2]],
    frame(dt) {
      T += dt; const u = far.u; u.uT.value = T % 3600; u.uShip.value = (T * 0.021) % TAU; sails.rotation.z = T * 0.7;
      // the giant paces to and fro, one long step after another
      const way = (T / VIEW.pace) % 1, to = way < 0.5 ? way * 2 : 2 - way * 2; u.uGa.value = VIEW.giant + (to - 0.5) * VIEW.roam; u.uGp.value = (T * 0.9) % TAU;
      // lightning: now and then, two flickers, never more than that
      if (T > next) { hit = T; next = T + 6 + 7 * Math.random(); bolt = VIEW.at.storm + (Math.random() - 0.5) * 0.7; } const q = T - hit; u.uBolt.value = bolt; u.uFlash.value = q < 0.12 ? 1 - q * 3 : q > 0.22 && q < 0.5 ? 0.75 * (1 - (q - 0.22) / 0.28) : 0;
      { const a = VIEW.at.desert - 0.75 + 0.35 * Math.sin(T * 0.012); balloon.position.set(Math.cos(a) * 40, 4 + Math.sin(T * 0.21) * 0.8, Math.sin(a) * 40); balloon.rotation.y = T * 0.05; }
      { const [x, z] = over('green', 26); circle(birds, x, -3, z, 9, 0.17, 0); } { const [x, z] = over('sea', 24); circle(gulls, x, -5, z, 8, -0.2, 2); }
      for (let i = 0; i < 9; i++) { const k = (T * 0.11 + i / 9) % 1, s = 0.1 + k * 0.55 * (1 - 0.4 * Math.max(0, k - 0.7) / 0.3); M.makeScale(s, s * 0.8, s).setPosition(T0.chimney[0] + k * k * 2.4 + Math.sin(k * 8 + T) * 0.12, T0.chimney[1] + k * 3.4, T0.chimney[2] + k * k * 0.9); puffs.setMatrixAt(i, M); } puffs.instanceMatrix.needsUpdate = true;
    },
  };
}
