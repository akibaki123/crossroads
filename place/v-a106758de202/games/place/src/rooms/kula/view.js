// THE VIEW through the glass (Akiman, 29 Dec: "an epic 360 view around the room that reaches far and wide ... I want it to feel like wow ... around it we have different biomes"). The room stands on a crag, H over the land.
// Far: ONE sphere whose shader looks out along each ray: a sky, a painted map of the land far below, cloud, and two painted rings of mountains at their own distances, so that they slide over each other
// as one walks; in it too what moves far off (the giant, the ships, the lightning). Near: the tower of rock itself and the islands that hang round it. Everything painted is a mipmapped picture or a smooth shape, so nothing crawls.
// The biomes: index.js `VIEW` (a: the angle round the room, x = cos a, z = sin a).
import * as THREE from 'three';
import { Pile } from '../../kit/mesh.js';
import { R, SUN, VIEW, biomes, noise, fbm, smooth } from './index.js';
import { rnd } from './space.js';
const PI = Math.PI, TAU = PI * 2, H = VIEW.H, OUT = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>`;
const MAP = 1400, BANDS = [null, { r: 320, y0: -H, y1: 45 }, { r: 900, y0: -H, y1: 220 }];   // (ring 1: single mountains, ring 2: the range on the horizon; both stand on the ground)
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
// EVERY MOUNTAIN STANDS ON THE GROUND (Akiman, 30 Dec: "the floating kind of islands ... look bugged": feet faded to nothing and gaps cut into a band read as rocks hanging in the air).
// The far range (ring 2, on the horizon): [base, amplitude, how sharp] by biome, m from the floor
const RIDGE = { sea: [-60, 2, 0], desert: [-20, 56, 0.3], storm: [-10, 70, 1], snow: [10, 190, 1], green: [-22, 80, 0.55], cloud: [-20, 110, 1] };
// the nearer ring is single mountains with the land seen between them: [how high over the ground, how flat their tops]
const HILL = { sea: [0, 0], desert: [24, 1], storm: [62, 0], snow: [70, 0], green: [32, 0], cloud: [60, 0] };
// the peaks: where, how wide to each side, how high (0..1); a mountain is straight flanks broken a little, not noise
const PEAKS = [null, 46, 44].map((n, ring) => { if (!n) return null; const rn = rnd(61 + ring); return Array.from({ length: n }, (_, i) => ({ a: (i + rn() * 0.8) / n * TAU - PI, l: (0.5 + rn()) * TAU / n * (ring === 1 ? 1.25 : 1.15), r: (0.5 + rn()) * TAU / n * (ring === 1 ? 1.25 : 1.15), h: ring === 1 ? 0.4 + 0.6 * rn() : 0.32 + 0.68 * rn() * rn() + (rn() < 0.12 ? 0.25 : 0) })); });
const peakAt = (ring, a, flat = 0) => { let v = 0; for (const p of PEAKS[ring]) { const q = Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a)), k = 1 - Math.abs(q) / (q < 0 ? p.l : p.r); if (k > 0) v = Math.max(v, p.h * (flat ? mix([Math.pow(k, 1.15)], [Math.min(1, k * 2.6)], flat)[0] : Math.pow(k, 1.15))); } return v; };
const heightAt = (ring, a, w) => { let h = 0;
  if (ring === 1) { let tall = 0, flat = 0; for (const n in w) { tall += w[n] * HILL[n][0]; flat += w[n] * HILL[n][1]; } const k = peakAt(1, a, flat); return -H + tall * k * (0.72 + 0.34 * ridged(a, 30, 13.3) * (1 - 0.8 * flat) + 0.22 * ridged(a, 90, 7.7) * (1 - flat)); }
  const r0 = peakAt(2, a) * (0.9 + 0.2 * ridged(a, 34, 24.3)), s0 = round(a, 6, 11); for (const n in w) { const [b, amp, sharp] = RIDGE[n]; h += w[n] * (b + amp * (Math.min(1, r0) * sharp + s0 * (1 - sharp))); }
  const q = Math.atan2(Math.sin(a - VIEW.volcano), Math.cos(a - VIEW.volcano)), v = 150 - Math.abs(q) * 620; if (v > h) h = Math.min(v, 128 + 6 * noise(a * 90, 2));
  return h; };
function paintRing(ring) {
  const W = 4096, Hh = 512, [c, g] = canvas(W, Hh), B = BANDS[ring], rn = rnd(200 + ring), rr = (a, b) => a + (b - a) * rn(), Y = (h) => (B.y1 - h) / (B.y1 - B.y0) * Hh, haze = [0.0, 0.07, 0.24][ring], low = Hh - 6;   // (low: nothing is put on ground that has no mountain)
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
  if (ring) { g.save(); g.globalCompositeOperation = 'source-atop'; for (const p of PEAKS[ring]) { const w = biomes(p.a), sharp = ring === 1 ? 1 - w.sea - w.desert : Object.keys(w).reduce((v, n) => v + w[n] * RIDGE[n][2], 0); if (sharp < 0.2) continue; const x = xOf(p.a), y = Y(top[x | 0]) - 2, R2 = p.r / TAU * W; g.fillStyle = rgb(w.desert > 0.4 ? [90, 34, 50] : [38, 42, 96], 0.55 * (sharp - 0.2)); g.beginPath(); g.moveTo(x, y); let X = x, Yy = y; while (Yy < Hh) { Yy += rr(14, 34); X += rr(-9, 15); g.lineTo(X, Yy); } g.lineTo(x + R2 * 1.4, Hh); g.lineTo(x + R2, y + (Hh - y) * 0.45); g.fill(); } g.restore(); }
  // what stands on them
  const tri = (x, y, w, h, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x, y - h); g.lineTo(x + w / 2, y); g.fill(); };
  const on = (n, sigma = 0.45) => { let a; for (let i = 0; i < 30; i++) { a = VIEW.at[n] + rr(-2.4, 2.4) * sigma; if (rn() < biomes(a)[n]) break; } const x = xOf(a) | 0; return [x, Y(top[x])]; };
  const pines = (n, count, cols, s, drop) => { for (let i = 0; i < count; i++) { const [x, y0] = on(n, 0.55), y = y0 + 2 + Math.pow(rn(), 1.5) * drop, h = s * rr(0.6, 1.4); if (y0 > low || y > Hh) continue; tri(x, y + 2, h * 0.55, h, cols[(rn() * cols.length) | 0]); } };
  const house = (x, y, s, roof) => { g.fillStyle = rgb(mix([238, 226, 200], HAZE, haze)); g.fillRect(x - s / 2, y - s * 0.7, s, s * 0.7); tri(x, y - s * 0.7, s * 1.25, s * 0.6, roof); g.fillStyle = '#ffcc60'; g.fillRect(x - s * 0.14, y - s * 0.42, s * 0.2, s * 0.24); };
  const smoke = (x, y, h) => { for (let i = 0; i < 16; i++) { const k = i / 16; g.fillStyle = `rgba(236,232,236,${0.5 * (1 - k)})`; g.beginPath(); g.arc(x + k * k * h * 0.9 + Math.sin(k * 9) * 2, y - k * h, 2 + k * 7, 0, TAU); g.fill(); } };
  const tower = (x, y, w, h, roof) => { g.fillStyle = rgb(mix([214, 196, 176], HAZE, haze)); g.fillRect(x - w / 2, y - h, w, h); tri(x, y - h, w * 1.5, w * 1.8, roof); g.fillStyle = '#4a3440'; for (let j = 0; j < h / 12 - 1; j++) g.fillRect(x - 1, y - h + 6 + j * 12, 2.5, 4); };
  if (ring === 1) {
    pines('green', 1400, ['#2a5434', '#3a6a3a', '#54803e'], 8, 80); pines('snow', 500, ['#3c5864', '#587280'], 9, 60);
    // the castle on its hill, a village under it
    { const x = xOf(VIEW.at.green + 0.22) | 0, y = Y(-30); g.fillStyle = rgb(mix(ROCK.green, HAZE, haze)); g.beginPath(); g.moveTo(x - 140, Hh); g.quadraticCurveTo(x, y - 110, x + 140, Hh); g.fill(); const b = y - 26; g.fillStyle = rgb(mix([206, 188, 168], HAZE, haze)); g.fillRect(x - 40, b - 20, 80, 30); for (let i = -40; i < 40; i += 9) g.fillRect(x + i, b - 25, 5, 6); tower(x - 42, b + 10, 15, 54, '#7a3a5a'); tower(x + 40, b + 10, 13, 46, '#7a3a5a'); tower(x + 2, b - 14, 18, 56, '#8a3040'); tower(x + 18, b - 12, 9, 40, '#7a3a5a'); g.fillStyle = '#c23a2c'; g.fillRect(x + 2, b - 114, 16, 8); g.fillStyle = '#5a4450'; g.fillRect(x + 1, b - 114, 2, 14); }
    for (let i = 0; i < 7; i++) { const [x, y] = on('green', 0.4); for (let k = 0; k < 8; k++) house(x + (k - 4) * 9 + rr(-3, 3), Math.min(Hh - 1, y + 14 + rr(-4, 16)), rr(6, 10), k % 3 ? '#b04a30' : '#8a5a3a'); if (i % 2) smoke(x, Math.min(Hh - 8, y + 4), 44); }
    // the pyramids and the old domes
    { const x = xOf(VIEW.at.desert + 0.2), y = Hh - 15; for (const [dx, s] of [[0, 96], [88, 62], [-72, 44]]) { tri(x + dx, y + 14, s * 1.5, s, '#e8b870'); g.fillStyle = 'rgba(96,52,40,.55)'; g.beginPath(); g.moveTo(x + dx, y + 14 - s); g.lineTo(x + dx + s * 0.75, y + 14); g.lineTo(x + dx + s * 0.18, y + 14); g.fill(); } }
  }
  // the foot of each takes the colour of the ground it stands on (never see-through: that read as hanging in the air)
  if (ring === 1) { g.save(); g.globalCompositeOperation = 'source-atop'; const y0 = Y(-H + 14); for (let x = 0; x < W; x += 4) { const w = biomes(ang(x)); let col = [0, 0, 0]; for (const n in w) col = col.map((v, j) => v + ROCK[n][j] * w[n] * 0.72); const q = g.createLinearGradient(0, y0, 0, Hh); q.addColorStop(0, rgb(col, 0)); q.addColorStop(1, rgb(mix(col, HAZE, 0.25), 0.92)); g.fillStyle = q; g.fillRect(x, y0, 4, Hh - y0); } g.restore(); }
  return tex(c, { alpha: true });
}

// ---------------------------------------------------------------- the air by angle: one strip round the room (row 0 the sky low down, 1 higher, 2 the haze over the land, 3 how much storm, sea, snow, cloud), so that it flows from one into the next
const AIR = { sea: [[0.8, 0.24, 0.05], [0.4, 0.12, 0.18], [0.46, 0.18, 0.12]], desert: [[0.72, 0.34, 0.12], [0.28, 0.2, 0.34], [0.55, 0.26, 0.13]], storm: [[0.24, 0.13, 0.12], [0.09, 0.09, 0.19], [0.1, 0.075, 0.12]], snow: [[0.34, 0.47, 0.66], [0.07, 0.2, 0.56], [0.26, 0.35, 0.55]], green: [[0.5, 0.42, 0.36], [0.12, 0.28, 0.58], [0.24, 0.3, 0.4]], cloud: [[0.62, 0.36, 0.28], [0.2, 0.24, 0.52], [0.36, 0.26, 0.34]] };
function airStrip() {
  const W = 256, D = new Uint8Array(W * 4 * 4);
  for (let x = 0; x < W; x++) { const w = biomes((x / W - 0.5) * TAU); for (let row = 0; row < 3; row++) for (let c = 0; c < 3; c++) D[(row * W + x) * 4 + c] = Math.round(Object.keys(w).reduce((v, n) => v + AIR[n][row][c] * w[n], 0) * 255 / 1.25); ['storm', 'sea', 'snow', 'cloud'].forEach((n, c) => { D[(3 * W + x) * 4 + c] = Math.round(w[n] * 255); }); }
  const t = new THREE.DataTexture(D, W, 4); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- THIN CLOUD DRIFTING UNDER HIM (Akiman, 30 Dec: "so it feels like we in a tower"): three sheets, 12 (only close round the tower), 24 and 38 m under the floor. One sum for the far ball and every near thing,
// so that the tower and the islands go down into the same cloud that hides the land. o: his eye, d: the look, end: how far along it the thing seen is. (wants uCl, uAir, uT)
const VEIL = `
    vec3 veil(vec3 col, vec3 o, vec3 d, float end) { if (d.y > -0.03) return col;   // (nothing to add there: spare the card)
      for (int i = 0; i < 3; i++) { float fi = float(i), t = (fi < 0.5 ? 12.0 : 10.0 + fi * 14.0) + o.y; t /= max(-d.y, 0.025); vec2 cp = o.xz + d.xz * t; float ca = atan(cp.y, cp.x), r = length(cp), near = 1.0 - smoothstep(12.0, 48.0, r);
        float n = texture2D(uCl, cp * 0.0105 * (fi < 0.5 ? 2.2 : 1.0) + vec2(uT * 0.0042 + fi * 0.31, uT * (0.0047 - fi * 0.003))).r * 0.75 + texture2D(uCl, cp * 0.033 - vec2(uT * 0.006, fi * 0.5)).r * 0.4;
        float th = fi < 0.5 ? mix(1.3, 0.6, near) : mix(0.74, 0.64 - (fi - 1.0) * 0.52, near), most = fi < 0.5 ? 0.55 : mix(0.5, 0.94, (fi - 1.0) * near);
        float cov = smoothstep(th - 0.06, th + 0.34, n) * smoothstep(0.03, 0.14, -d.y) * (1.0 - smoothstep(80.0, 230.0, t)) * step(t, end) * most;
        vec3 cc = mix(vec3(0.17, 0.17, 0.33), textureLod(uAir, vec2(ca / 6.2831853 + 0.5, 0.125), 0.0).rgb * 0.55 + vec3(0.48, 0.42, 0.45), smoothstep(0.1, 1.0, n));
        col = mix(col, cc, cov); }
      return col; }`;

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
    ${VEIL}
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
      vec3 col = sky; float hit = 1e6;   // (hit: how far along the look the nearest solid thing is: cloud beyond it isn't drawn over it)
      // the land far below
      float tg = (${f(H)} + o.y) / max(-h, 0.0016); vec2 gp = o.xz + d.xz * tg; vec3 land = texture2D(uMap, gp / ${f(MAP)} + 0.5).rgb * 0.8; float ga = atan(gp.y, gp.x);
      vec3 haze = mix(air(ga, 2.0).rgb * 1.25, sky, smoothstep(600.0, 4000.0, tg));
      { // water: it takes the sky the flatter one looks at it, so it goes over into the horizon; the sun's road on it; rivers glint too
        float wet = smoothstep(0.02, 0.12, land.b - land.r * 1.15), fres = pow(1.0 - clamp(-h * 2.4, 0.0, 1.0), 4.0), gl = max(0.0, dot(reflect(d, vec3(0.0, 1.0, 0.0)), SUNV)), rip = texture2D(uCl, gp * 0.011 + vec2(uT * 0.006, uT * 0.003)).r;
        land = mix(land, mix(mid, low, 0.55) * (0.7 + 0.35 * rip), wet * fres * 0.8); land += vec3(1.2, 0.45, 0.08) * (pow(gl, 140.0) * (0.1 + 1.2 * smoothstep(0.3, 0.75, rip)) + pow(gl, 10.0) * 0.05) * wet; }
      land *= mix(1.0, 0.78 + 0.44 * smoothstep(0.15, 0.7, texture2D(uCl, gp * 0.0016 + vec2(uT * 0.0012, 0.0)).r), 0.8);   // (shadows of clouds going over it)
      land = mix(land, haze, smoothstep(230.0, 2600.0, tg) * 0.92);
      float below = smoothstep(0.0015, -0.0015, h); col = mix(col, land, below); if (h >= 0.0) tg = 1e6; hit = tg;
      // the far mountains, the giant before them, the hills, the near ridges
      float t; vec4 c = ring(uR2, ${f(BANDS[2].r)}, ${f(BANDS[2].y0)}, ${f(BANDS[2].y1)}, o, d, t); float see = step(t, tg); if (see * c.a > 0.5) hit = t; col = col * (1.0 - c.a * see) + c.rgb * see * mix(vec3(1.0), vec3(0.6, 0.55, 0.75), wStorm) + vec3(0.2, 0.24, 0.45) * uFlash * c.a * see * sector(a, uBolt, 0.2);
      // THE GIANT, a hill on two legs, wading far off
      { float r = ${f(VIEW.far)}, A = max(dot(d.xz, d.xz), 1e-5), B = dot(o.xz, d.xz), tt = (-B + sqrt(max(0.0, B * B - A * (dot(o.xz, o.xz) - r * r)))) / A; vec3 p = o + d * tt; float x = wrap(atan(p.z, p.x) - uGa) * r, y = p.y + ${f(H)};
        if (abs(x) < 48.0 && y < 135.0 && tt < tg) { vec2 q = vec2(x, y - abs(sin(uGp)) * 2.5); float s1 = sin(uGp), c1 = cos(uGp);
          float legA = min(cap(q, vec2(-7.0, 52.0), vec2(-7.0 + s1 * 11.0, 26.0 + max(0.0, c1) * 7.0), 8.5, 6.5), cap(q, vec2(-7.0 + s1 * 11.0, 26.0 + max(0.0, c1) * 7.0), vec2(-6.0 + s1 * 21.0, 1.0 + max(0.0, c1) * 9.0), 6.5, 6.0));
          float legB = min(cap(q, vec2(7.0, 52.0), vec2(7.0 - s1 * 11.0, 26.0 + max(0.0, -c1) * 7.0), 8.5, 6.5), cap(q, vec2(7.0 - s1 * 11.0, 26.0 + max(0.0, -c1) * 7.0), vec2(6.0 - s1 * 21.0, 1.0 + max(0.0, -c1) * 9.0), 6.5, 6.0));
          float body = min(cap(q, vec2(0.0, 54.0), vec2(3.0, 90.0), 11.0, 18.0), min(cap(q, vec2(7.0, 101.0), vec2(9.0, 107.0), 7.0, 8.0), min(cap(q, vec2(-15.0, 90.0), vec2(-25.0 - s1 * 5.0, 66.0), 6.5, 4.5), min(cap(q, vec2(-25.0 - s1 * 5.0, 66.0), vec2(-24.0 - s1 * 12.0, 42.0), 4.5, 6.0), min(cap(q, vec2(19.0, 89.0), vec2(27.0 + s1 * 5.0, 66.0), 6.5, 4.5), cap(q, vec2(27.0 + s1 * 5.0, 66.0), vec2(28.0 + s1 * 12.0, 43.0), 4.5, 6.0))))));
          float sd = min(body, min(legA, legB)) + (texture2D(uCl, q * 0.013).r - 0.4) * 4.0 + (texture2D(uCl, q * 0.05).r - 0.4) * 2.5, aa = tt * uPx + 0.5, cov = smoothstep(aa, -aa, sd);
          vec3 stone = mix(vec3(0.12, 0.1, 0.19), vec3(0.27, 0.2, 0.26), smoothstep(20.0, 110.0, y)); stone += vec3(0.5, 0.25, 0.12) * smoothstep(-5.0, -0.5, sd) * smoothstep(50.0, 90.0, y) * 0.5; stone = mix(stone, vec3(0.1, 0.17, 0.08), smoothstep(97.0, 104.0, y + (texture2D(uCl, q * 0.04).r - 0.5) * 16.0) * 0.8);
          stone = mix(stone, haze, 0.18 + 0.4 * smoothstep(40.0, 4.0, y)); float eye = min(length(q - vec2(6.0, 105.0)), length(q - vec2(12.5, 105.0))); stone += vec3(1.6, 0.9, 0.25) * smoothstep(1.3 + aa, 1.3 - aa, eye); col = mix(col, stone, cov); } }
      c = ring(uR1, ${f(BANDS[1].r)}, ${f(BANDS[1].y0)}, ${f(BANDS[1].y1)}, o, d, t); see = step(t, tg); if (see * c.a > 0.5) hit = t; col = col * (1.0 - c.a * see) + c.rgb * see * mix(vec3(1.0), vec3(0.55, 0.5, 0.7), wStorm) + vec3(0.16, 0.2, 0.4) * uFlash * c.a * see * sector(a, uBolt, 0.2);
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
      col = veil(col, o, d, hit);
      gl_FragColor = vec4(col, 1.0);${OUT} }` }));
  m.renderOrder = 1; m.frustumCulled = false; m.name = 'the far world';
  return { m, u };
}

// ---------------------------------------------------------------- near: real things, in metres
const solid = (lit, far, extra = '', wave = '', face = '') => new THREE.ShaderMaterial({ uniforms: { uO: lit.uO, uT: far.uT, uCl: far.uCl, uAir: far.uAir }, vertexColors: true, side: THREE.DoubleSide,
  vertexShader: `centroid varying vec3 vL, vN, vC; uniform vec3 uO; uniform float uT; ${extra} void main() { vec3 p = position; ${wave} vec4 w = modelMatrix * vec4(p, 1.0); vL = w.xyz - uO; vN = mat3(modelMatrix) * normal; vC = color; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `centroid varying vec3 vL, vN, vC; uniform vec3 uO; uniform float uT; uniform sampler2D uCl, uAir; ${VEIL}
    void main() { vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); vec3 L = vec3(1.25, 0.9, 0.56) * max(0.0, dot(n, vec3(${SUN.map((v) => v.toFixed(4)).join()}))) + mix(vec3(0.16, 0.11, 0.1), vec3(0.2, 0.24, 0.38), n.y * 0.5 + 0.5) + vec3(0.22, 0.17, 0.2) * max(0.0, -n.y); vec3 o = cameraPosition - uO; float d = length(o - vL);
    vec3 c = mix(vC * L, vec3(0.5, 0.36, 0.3), smoothstep(14.0, 90.0, d) * 0.6 + smoothstep(-6.0, -52.0, vL.y) * 0.35); ${face} gl_FragColor = vec4(veil(c, o, (vL - o) / d, d), 1.0);${OUT} }` });
const mesh = (p, mat, name) => { const m = new THREE.Mesh(p.geometry(null), mat); m.name = name; m.frustumCulled = false; return m; };
// THE TOWER OF ROCK the room stands on: how far out it reaches at height y, angle a. Seven great ridges run down from under the floor, further out the deeper, into the cloud: the floor's edge hides whatever drops
// straight, so it is these, seen from above with the gullies between them, that tell how high up one is
const ridge = (a) => Math.pow(1 - Math.abs(Math.sin(3.5 * a + 1.1 * (noise(Math.cos(a) * 2.3 + 5, Math.sin(a) * 2.3) - 0.5) * 2)), 2.4);
export const cragAt = (a, y) => { const d = Math.max(0, -y); return Math.max(R + 0.15, Math.min(18, R + 0.2 + Math.pow(d, 0.45) * 0.22 + ridge(a) * Math.min(1, d / 1.5) * (1.3 + d * 0.66) * (0.75 + 0.5 * round(a, 2.6, 8)) + Math.min(1, d / 3) * (ridged(a, 9, 12 + y * 0.09) - 0.5) * (1.6 + d * 0.06))); };
const SKIN = { sea: [0x8a6a4a, 0x6a8a3a], desert: [0xa8603a, 0xd8a060], storm: [0x3a3038, 0x4a4048], snow: [0x6a7080, 0xeef2f8], green: [0x6a5a48, 0x4a8a30], cloud: [0x625868, 0x8a9a6a] };
function crag() {
  const N = 168, Ys = [-0.05, -0.6, -1.4, -2.4, -3.6, -5, -6.6, -8.4, -10.4, -12.6, -15, -17.6, -20.4, -23.5, -27, -31, -36, -42, -48, -55], P = [], C = [], I = [], col = new THREE.Color(), b = new THREE.Color();
  for (let j = 0; j < Ys.length; j++) for (let i = 0; i <= N; i++) { const a = (i % N) / N * TAU, y = Ys[j] + (j ? (noise(i % N * 0.7, j * 3.1) - 0.5) * Math.min(2.4, -Ys[j] * 0.3 + 0.2) : 0), r = j ? cragAt(a, y) : R - 0.08, w = biomes(a);
    P.push(Math.cos(a) * r, y, Math.sin(a) * r); const ledge = noise(i % N * 0.21, y * 0.55) > 0.7; col.setRGB(0, 0, 0); for (const n in w) { b.set(SKIN[n][ledge ? 1 : 0]); col.r += b.r * w[n]; col.g += b.g * w[n]; col.b += b.b * w[n]; } const k = (0.7 + 0.45 * noise(i % N * 1.3, j * 0.7)) * (0.55 + 0.75 * Math.sqrt(ridge(a))) * (j % 4 === 2 ? 0.72 : 1); C.push(col.r * k, col.g * k, col.b * k); }
  for (let j = 0; j < Ys.length - 1; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i; I.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); g.dispose(); const K = f.attributes.color.array; for (let t = 0; t < K.length; t += 9) for (let c = 0; c < 3; c++) K[t + c] = K[t + 3 + c] = K[t + 6 + c] = (K[t + c] + K[t + 3 + c] + K[t + 6 + c]) / 3;
  const ledges = []; for (let j = 2; j < Ys.length; j++) if (Ys[j] < -4 && Ys[j] > -23) for (let i = 0; i < N; i++) { const q = (j * (N + 1) + i) * 3; if (ridge(i / N * TAU) > 0.35) ledges.push([P[q], P[q + 1], P[q + 2]]); }
  return { geo: f, ledges };   // (faces flat: broken rock. ledges: corners of it on the ridges, for the trees to stand on)
}
// --- THE ISLANDS THAT HANG ROUND THE TOWER (Akiman, 30 Dec: "a couple of floating islands around this place ... but not all on one side"). a: round the room, r: how far out, y: its ground from the floor (some under his eyes,
// some over), R: how wide to the side, deep: how far its rock hangs. Each rises and sinks a little, all of it at once, so that it reads as floating and not as left there
export const ISLES = {
  chapel: { a: -1.15, r: 25, y: -6.5, R: 5.2, deep: 8, top: 0x4f9030, lip: 0x5a4a30, rock: 0x6a5648 },
  ice: { a: -2.22, r: 27, y: -3.5, R: 3.9, deep: 7.5, top: 0xeef4fc, lip: 0xa8c4dc, rock: 0x5a6478 },
  fire: { a: 3.02, r: 28, y: -2.5, R: 4.2, deep: 7, top: 0x241c22, lip: 0x1a141a, rock: 0x2c2028, lava: true },
  mill: { a: 1.98, r: 24, y: -7, R: 4.2, deep: 6.5, top: 0xc89850, lip: 0x8a5a30, rock: 0x9a5a38 },
  falls: { a: 0.12, r: 27, y: 3.0, R: 5, deep: 8, top: 0x3c7c3a, lip: 0x4a4434, rock: 0x8a7a84 },
};
const tris = () => { const P = [], C = [], c = new THREE.Color(); return { P, C, tri(a, b, d, hex, k = 1) { c.set(hex); for (const q of [a, b, d]) { P.push(...q); C.push(c.r * k, c.g * k, c.b * k); } }, geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; } }; };
// the body of an island: a flat ground with a broken rim, rock narrowing under it to a point off the middle, smaller teeth hanging round. In its own metres, the ground at 0. glow: what burns in the rock
function isleRock(o, seed, lip) {   // (lip: the way, rad, at which the rim is held at its full width: the water goes over there)
  const rn = rnd(seed), rr = (a, b) => a + (b - a) * rn(), t = tris(), glow = tris(), N = 22, LV = [[0, 1], [0.07, 1.04], [0.14, 0.86], [0.3, 0.74], [0.46, 0.5], [0.64, 0.36], [0.82, 0.18]], held = (i) => lip !== null && Math.abs(Math.atan2(Math.sin(i / N * TAU - lip), Math.cos(i / N * TAU - lip))) < 0.45, rim = Array.from({ length: N }, (_, i) => { const v = rr(0.78, 1.18); return held(i) ? 1 : v; });
  const tipX = rr(-0.15, 0.15) * o.R, tipZ = rr(-0.15, 0.15) * o.R, rings = LV.map(([d, k], j) => Array.from({ length: N }, (_, i) => { const a = i / N * TAU, q = j > 1 ? rr(0.72, 1.3) : 1, m = o.R * k * rim[i] * (held(i) ? Math.min(1, q) : q); return [Math.cos(a) * m + tipX * d, -o.deep * d * (j > 1 ? rr(0.8, 1.2) : j ? rr(0.8, 1.3) : 0), Math.sin(a) * m + tipZ * d]; })), tip = [tipX, -o.deep, tipZ];
  const face = (a, b, c, hex, k, burns) => (burns && rn() < 0.07 ? glow.tri(a, b, c, rn() < 0.3 ? 0xffc040 : 0xe0480c) : t.tri(a, b, c, hex, k));
  for (let i = 0; i < N; i++) { const q = (i + 1) % N;
    t.tri([0, 0, 0], rings[0][q], rings[0][i], o.top, rr(0.9, 1.1));
    for (let j = 0; j < rings.length - 1; j++) { const hex = j < 1 ? o.lip : o.rock, k = rr(0.7, 1.25) * (1 - j * 0.06); face(rings[j][i], rings[j][q], rings[j + 1][i], hex, k, o.lava && j > 1); face(rings[j][q], rings[j + 1][q], rings[j + 1][i], hex, k * rr(0.85, 1.1), o.lava && j > 1); }
    t.tri(rings[rings.length - 1][i], rings[rings.length - 1][q], tip, o.rock, rr(0.55, 0.9)); }
  for (let n = 0; n < 7; n++) { const a = rn() * TAU, m = o.R * rr(0.2, 0.72), cx = Math.cos(a) * m, cz = Math.sin(a) * m, y = -o.deep * (0.62 - m / o.R * 0.55), w = o.R * rr(0.1, 0.2), end = [cx + rr(-0.3, 0.3), y - o.deep * rr(0.25, 0.5), cz + rr(-0.3, 0.3)], base = Array.from({ length: 5 }, (_, i) => { const b = i / 5 * TAU; return [cx + Math.cos(b) * w, y + 0.5, cz + Math.sin(b) * w]; });
    for (let i = 0; i < 5; i++) t.tri(base[i], base[(i + 1) % 5], end, o.rock, rr(0.6, 1.05)); }
  return { rock: t.geo(), glow: glow.P.length ? glow.geo() : null };
}
// (one draw holds any number of shapes: their corners put one after another)
function merge(list) { const P = [], N = [], C = []; for (const q of list) { const g = q.index ? q.toNonIndexed() : q, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.getX(i), c.getY(i), c.getZ(i)); } if (g !== q) g.dispose(); q.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; }
// SOFT ROUND SPOTS (mist, light, embers), every one that hangs out there in one draw. add() gives one back to move about: x y z (the room's metres), w h, a (how strong). glows: it adds light, else it covers
function softSpots(max) {
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = 0;
  const at = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3), size = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3), col = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), list = []; g.setAttribute('iAt', at); g.setAttribute('iSize', size); g.setAttribute('iCol', col);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec3 iAt, iSize; attribute vec4 iCol; varying vec2 vU; varying vec4 vC; varying float vAdd; void main() { vU = uv; vC = iCol; vAdd = iSize.z; vec4 p = modelViewMatrix * vec4(iAt, 1.0); p.xy += position.xy * iSize.xy; gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec2 vU; varying vec4 vC; varying float vAdd; void main() { float a = vC.a * smoothstep(1.0, 0.0, length(vU * 2.0 - 1.0)); gl_FragColor = vec4(vC.rgb, 1.0);${OUT} gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - vAdd)); }` }));
  m.frustumCulled = false; m.renderOrder = 3; m.name = 'soft spots';
  return { m, add(color, a, w, h, x, y, z, glows) { const c = new THREE.Color(color), o = { x, y, z, w, h, a, c, add: glows ? 1 : 0 }; list.push(o); g.instanceCount = list.length; return o; },
    put() { list.forEach((o, i) => { at.setXYZ(i, o.x, o.y, o.z); size.setXYZ(i, o.w, o.h, o.add); col.setXYZW(i, o.c.r, o.c.g, o.c.b, o.a); }); at.needsUpdate = size.needsUpdate = col.needsUpdate = true; } };
}
function islands(lit, far, mat, rn) {
  const rr = (a, b) => a + (b - a) * rn(), all = [], soft = softSpots(24), out = {};
  const hot = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const pine = (p, x, y, z, h, col, top) => { p.cyl(0.05 * h, 0.09 * h, h * 0.35, 5, { x, y: y + h * 0.15, z, color: 0x4a3226 }); for (let i = 0; i < 2; i++) p.add(new THREE.ConeGeometry(h * (0.27 - i * 0.07), h * 0.55, 6, 1, true), { x, y: y + h * (0.48 + i * 0.3), z, color: col, top }); };
  const house = (p, x, z, w, turn, roof) => { p.at(x, 0, z, turn); p.box(w, w * 0.7, w * 0.8, { color: 0xd8c8a8, y: w * 0.35 }); const s = new THREE.Shape([new THREE.Vector2(-w * 0.6, 0), new THREE.Vector2(w * 0.6, 0), new THREE.Vector2(0, w * 0.55)]); p.add(new THREE.ExtrudeGeometry(s, { depth: w * 0.92, bevelEnabled: false }), { color: roof, y: w * 0.7, z: -w * 0.46 }); for (const q of [-0.22, 0.22]) p.box(w * 0.14, w * 0.2, 0.02, { color: 0xffc860, x: q * w, y: w * 0.36, z: w * 0.41 }); p.box(w * 0.12, w * 0.4, w * 0.12, { color: 0x6a4638, x: w * 0.25, y: w * 1.12, z: -w * 0.15 }); p.end(); };
  let seed = 300;
  for (const name in ISLES) {
    const o = ISLES[name], G = new THREE.Group(), x = Math.cos(o.a) * o.r, z = Math.sin(o.a) * o.r, face = Math.atan2(-x, -z), B = isleRock(o, seed += 7, name === 'falls' ? PI / 2 - face : null), p = new Pile(); G.position.set(x, o.y, z); G.name = 'island: ' + name;
        p.at(0, 0, 0, face);   // (from here +z is toward the room)
    if (name === 'chapel') {
      p.box(1.9, 2.2, 2.6, { color: 0xe4d8c4, x: 0.2, y: 1.1, z: -0.4 }); const s = new THREE.Shape([new THREE.Vector2(-1.15, 0), new THREE.Vector2(1.15, 0), new THREE.Vector2(0, 1.2)]); p.add(new THREE.ExtrudeGeometry(s, { depth: 2.8, bevelEnabled: false }), { color: 0x9a3a2a, x: 0.2, y: 2.2, z: -1.8 });
      p.box(1.1, 4.4, 1.1, { color: 0xece2d0, x: 0.2, y: 2.2, z: 1.3 }); p.add(new THREE.ConeGeometry(0.92, 2.2, 4), { color: 0x7a2630, x: 0.2, y: 5.5, z: 1.3, ry: PI / 4 }); p.box(0.07, 0.7, 0.07, { color: 0xf0c860, x: 0.2, y: 6.9, z: 1.3 }); p.box(0.4, 0.07, 0.07, { color: 0xf0c860, x: 0.2, y: 7.0, z: 1.3 });
      for (const [dx, dy] of [[0, 3.4], [0, 0.55]]) p.box(0.4, dy > 1 ? 0.6 : 1.1, 0.03, { color: dy > 1 ? 0xffc860 : 0x4a2c20, x: 0.2 + dx, y: dy, z: 1.87 });
      house(p, -2.6, 0.8, 1.5, 0.5, 0x74482e); house(p, 2.7, -1.2, 1.2, -0.8, 0xa84830);
      for (const [a, m, h] of [[0.2, 3.9, 2], [0.75, 4, 1.4], [2.4, 3.6, 2.4], [2.9, 3, 1.7], [3.6, 3.8, 2.1], [4.2, 3.3, 1.3], [5.6, 3.9, 1.8]]) pine(p, Math.cos(a) * m, -0.1, Math.sin(a) * m, h, 0x1f5a28, 0x5a9a32);
    } else if (name === 'mill') {
      p.cyl(0.9, 1.35, 4.4, 10, { color: 0xe8dcc4, y: 2.2 }); p.add(new THREE.ConeGeometry(1.25, 1.4, 10), { color: 0x742c20, y: 5.1 }); p.box(0.55, 1.0, 0.1, { color: 0x4a2c20, y: 0.5, z: 1.3 }); p.box(0.35, 0.4, 0.1, { color: 0xffc860, y: 2.6, z: 1.14 }); p.rod([0, 4.2, 0.9], [0, 4.2, 1.6], 0.14, { color: 0x4a3226 });
      house(p, -2.5, -0.4, 1.4, 0.4, 0xb0603a); for (let i = 0; i < 6; i++) p.ball(rr(0.25, 0.5), { color: 0x6a8a34, x: rr(1.6, 2.4), y: 0.1, z: rr(-1.6, 1.6) }, 6, 4);
    } else if (name === 'falls') {
      // a pond at the back of the ground, a stream from it to the edge that looks at the room, a hill with pines behind
      p.cyl(1.7, 1.7, 0.1, 16, { color: 0x2f9ab0, x: -0.4, y: 0.03, z: -0.4 }); p.box(1.1, 0.08, 4.1, { color: 0x2f9ab0, x: 0.5, y: 0.035, z: 2.95 });
      for (const [rx, rz, q] of [[-2.2, -1.9, 1.1], [-0.6, -2.4, 1.4], [1.2, -2.3, 1.0]]) p.add(new THREE.ConeGeometry(q, q * 1.7, 6), { color: 0x5a5468, top: 0x8a8490, x: rx, y: q * 0.8, z: rz });
      for (const [a, m, h] of [[0.3, 3.5, 1.8], [-0.1, 3.0, 1.3], [2.7, 3.4, 2.2], [3.2, 3.6, 1.5], [3.8, 3, 1.9], [2.2, 3.3, 1.2]]) pine(p, Math.cos(a) * m, -0.1, Math.sin(a) * m, h, 0x255a3a, 0x6aa250);
      for (let i = 0; i < 9; i++) p.ball(rr(0.16, 0.34), { color: 0x7a7480, x: 0.5 + (i % 2 ? 0.7 : -0.7), y: 0.05, z: 1.1 + i * 0.4 }, 6, 4);
    } else if (name === 'ice') {
      const spire = (dx, dz, h, w, lean, turn) => { p.at(dx, 0, dz, turn, 0, lean); p.add(new THREE.CylinderGeometry(w * 0.66, w, h * 0.72, 6, 1, true), { y: h * 0.36, color: 0x5aa8d8, top: 0xbfe8fa, bright: 1.15 }); p.add(new THREE.ConeGeometry(w * 0.66, h * 0.28, 6, 1, true), { y: h * 0.86, color: 0xbfe8fa, top: 0xffffff, bright: 1.25 }); p.end(); };
      spire(0, 0, 10, 1.1, 0.03, 0.3); spire(1.5, 0.3, 5.6, 0.7, -0.22, 1.1); spire(-1.4, 0.6, 4.4, 0.65, 0.28, 0.6); spire(-0.3, -1.6, 6.6, 0.75, 0.1, 2.0); spire(0.7, 1.7, 2.6, 0.45, -0.3, 0.2); spire(-2.2, -0.9, 2, 0.4, 0.4, 1.5); spire(2.3, -1.3, 2.4, 0.4, -0.4, 0.9);
    } else {
      for (const [dx, dz, h, w, lean] of [[0, -1.4, 6, 1.3, 0.05], [2.2, -0.4, 3.4, 0.9, -0.3], [-2.2, -0.6, 4, 0.95, 0.26], [0.9, -2.5, 3, 0.8, -0.1], [-2.6, 1.4, 1.6, 0.55, 0.35], [2.7, 1.5, 1.4, 0.5, -0.4]]) { p.at(dx, 0, dz, rr(0, 3), 0, lean); p.add(new THREE.ConeGeometry(w, h, 5, 1, true), { y: h * 0.47, color: 0x1c161c, top: 0x46343a }); p.end(); }
    }
    p.end(); const stuff = new THREE.Mesh(merge([B.rock, p.geometry(null)]), mat); stuff.frustumCulled = false; G.add(stuff);
    all.push({ G, y: o.y, ph: all.length * 1.9, face, glow: B.glow }); out[name] = G;
  }
  // the fire: flames that breathe on the black rock, their light round them, embers going up
  const fire = out.fire, ff = all.find((q) => q.G === fire).face, turn = (x, z) => [x * Math.cos(ff) + z * Math.sin(ff), -x * Math.sin(ff) + z * Math.cos(ff)];
  const pool = tris(); { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, b = (i + 1) / 14 * TAU, m = (t) => { const k = 1.7 + 0.6 * noise(Math.cos(t) * 3, Math.sin(t) * 3); const [x, z] = turn(Math.cos(t) * k, 1.6 + Math.sin(t) * k * 0.75); return [x, 0.07, z]; }, [cx, cz] = turn(0, 1.6); pool.tri([cx, 0.09, cz], m(b), m(a), i % 3 ? 0xe85a10 : 0xffa020); } }
  { const g = new THREE.Mesh(merge([pool.geo(), all.find((q) => q.G === fire).glow]), hot); g.frustumCulled = false; fire.add(g); }
  { const P = [], B = [], K = []; [[0.0, 1.5, 3.4, 0.8], [1.0, 1.9, 2.2, 0.6], [-1.1, 1.7, 2.5, 0.65], [0.5, 2.5, 1.4, 0.45], [-0.5, 2.4, 1.7, 0.45], [1.6, 0.6, 2.0, 0.45], [-1.7, 0.6, 1.6, 0.4], [0.0, 1.6, 2.2, 0.45]].forEach(([lx, lz, h, w], i) => { const c = new THREE.ConeGeometry(w, h, 7, 1, true); c.translate(0, h / 2, 0); const g = c.toNonIndexed(), a = g.attributes.position, [x, z] = turn(lx, lz); for (let j = 0; j < a.count; j++) { P.push(a.getX(j), a.getY(j), a.getZ(j)); B.push(x, -0.05, z); K.push(i * 1.7); } g.dispose(); c.dispose(); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(B, 3)); g.setAttribute('aPh', new THREE.Float32BufferAttribute(K, 1));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: far.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec3 aBase; attribute float aPh; uniform float uT; void main() { vec3 p = position; p.xz *= 1.0 - 0.1 * sin(uT * 5.3 + aPh); p.y *= 1.0 + 0.22 * sin(uT * 6.1 + aPh) + 0.12 * sin(uT * 9.7 + aPh * 0.6); gl_Position = projectionMatrix * modelViewMatrix * vec4(p + aBase, 1.0); }',
      fragmentShader: `void main() { gl_FragColor = vec4(1.0, 0.13, 0.008, 0.7);${OUT} }` })); m.frustumCulled = false; m.name = 'the fire'; fire.add(m); }
  const fx0 = fire.position.x, fz0 = fire.position.z, [gx, gz] = turn(0, 1.6), glow = soft.add(0xff6a18, 0.42, 11, 8, fx0 + gx, 0, fz0 + gz, true), embers = Array.from({ length: 8 }, () => soft.add(0xffb040, 0.9, 0.22, 0.22, 0, 0, 0, true));
  const ice = out.ice, halo = soft.add(0x80c8ff, 0.22, 8, 13, ice.position.x, 0, ice.position.z, true);
  // the water going over the edge: a ribbon that leaves the stream, bends and falls, its white running down it, into a cloud of its own spray
  const F = out.falls, face = all.find((q) => q.G === F).face, fx = Math.sin(face), fz = Math.cos(face), sx = Math.cos(face), sz = -Math.sin(face), P = [], U = [], I = [], M = 24, at = (t) => { const reach = 4.95 + 1.0 * Math.min(1, t * 7), y = 0.09 - 15 * Math.pow(Math.max(0, t - 0.06) / 0.94, 1.5); return [fx * reach + sx * 0.5, y, fz * reach + sz * 0.5]; };
  for (let j = 0; j <= M; j++) { const t = j / M, [x, y, z] = at(t), w = 0.56 + t * 0.9; for (const s of [-1, 1]) { P.push(x + sx * s * w, y, z + sz * s * w); U.push(s * 0.5 + 0.5, t); } if (j < M) { const q = j * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); fg.setIndex(I);
  const water = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: { uT: far.uT, uCl: far.uCl }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; uniform float uT; uniform sampler2D uCl; void main() { float n = texture2D(uCl, vec2(vU.x * 0.55, vU.y * 0.8 - uT * 0.42)).r, m = texture2D(uCl, vec2(vU.x * 1.1 + 0.3, vU.y * 1.7 - uT * 0.7)).r; float white = smoothstep(0.2, 0.85, n * 0.7 + m * 0.5);
      float side = smoothstep(0.0, 0.22, vU.x) * smoothstep(1.0, 0.78, vU.x); gl_FragColor = vec4(mix(vec3(0.1, 0.42, 0.6), vec3(0.92, 0.95, 1.0), max(white, smoothstep(0.45, 1.0, vU.y))), side * (0.82 + 0.18 * white) * (1.0 - smoothstep(0.66, 1.0, vU.y)));${OUT} }` })); water.frustumCulled = false; water.name = 'the waterfall'; F.add(water);
  const [mx, , mz] = at(1), mist = [[0, -13.4, 0, 6, 3.6], [1.3, -14.6, 0.5, 7, 3.4], [-1.5, -14.8, -0.3, 6.5, 3.2], [0.2, -16, 0.3, 10, 4], [0, -11.6, 0, 3, 2.6]].map(([x, y, z, w, h]) => ({ s: soft.add(0xe8e4f0, 0.55, w, h, F.position.x + mx + sx * x + fx * z, 0, F.position.z + mz + sz * x + fz * z), y, w, h }));
  // the windmill's sails, the chimney smoke of the chapel's house
  const sails = (() => { const p = new Pile(); for (let i = 0; i < 4; i++) { const a = i * PI / 2; p.at(0, 0, 0, 0, 0, a); p.box(0.1, 3, 0.07, { color: 0x4a3226, y: 1.55 }); p.box(0.66, 2.3, 0.03, { color: 0xf0e6d0, x: 0.36, y: 1.85 }); p.end(); } return mesh(p, mat, 'sails'); })(), mill = out.mill, mf = all.find((q) => q.G === mill).face, hub = new THREE.Group(); hub.position.set(Math.sin(mf) * 1.66, 4.2, Math.cos(mf) * 1.66); hub.rotation.y = mf; hub.add(sails); mill.add(hub);
  const chapel = out.chapel, cf = all.find((q) => q.G === chapel).face, chimney = (() => { const t = 0.5, w = 1.5, lx = -2.6 + Math.cos(t) * w * 0.25 - Math.sin(t) * w * 0.15, lz = 0.8 - Math.sin(t) * w * 0.25 - Math.cos(t) * w * 0.15; return [lx * Math.cos(cf) + lz * Math.sin(cf), w * 1.35, -lx * Math.sin(cf) + lz * Math.cos(cf)]; })();
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xd8d0d4, transparent: true, opacity: 0.34, depthWrite: false }), 9); puffs.name = 'smoke'; puffs.frustumCulled = false; chapel.add(puffs); const M4 = new THREE.Matrix4();
  return {
    all, spots: soft.m,
    frame(T) {
      for (const q of all) { q.G.position.y = q.y + 0.28 * Math.sin(T * 0.23 + q.ph); }
      sails.rotation.z = T * 0.6;
      glow.y = fire.position.y + 1.3; glow.a = 0.4 + 0.05 * Math.sin(T * 3.1) + 0.03 * Math.sin(T * 7.3); halo.y = ice.position.y + 4.5;
      embers.forEach((s, i) => { const k = (T * 0.16 + i / 8) % 1; s.x = fx0 + Math.sin(i * 2.4 + k * 5) * (0.5 + k); s.y = fire.position.y + 1 + k * 7; s.z = fz0 + Math.cos(i * 3.1 + k * 4) * (0.5 + k); s.a = 0.9 * Math.min(1, k * 6) * (1 - k); });
      mist.forEach(({ s, y, w, h }, i) => { const k = 1 + 0.09 * Math.sin(T * 0.7 + i * 1.3); s.y = F.position.y + y; s.w = w * k; s.h = h * k; }); soft.put();
      for (let i = 0; i < 9; i++) { const k = (T * 0.11 + i / 9) % 1, s = 0.1 + k * 0.55 * (1 - 0.4 * Math.max(0, k - 0.7) / 0.3); M4.makeScale(s, s * 0.8, s).setPosition(chimney[0] + k * k * 2.4 + Math.sin(k * 8 + T) * 0.12, chimney[1] + k * 3.4, chimney[2] + k * k * 0.9); puffs.setMatrixAt(i, M4); } puffs.instanceMatrix.needsUpdate = true;
    },
  };
}
export async function createView(lit, breath = () => {}) {
  const G = new THREE.Group(); G.name = 'the view'; const rn = rnd(55);
  const map = paintMap(); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; await breath(); const cloud = paintCloud(); await breath(); const rings = []; for (const i of [1, 2]) { rings[i] = paintRing(i); await breath(); }
  const far = farWorld(lit, { map, cloud, rings }), mat = solid(lit, far.u);
  const C0 = crag(), rock = new THREE.Mesh(C0.geo, solid(lit, far.u, '', '', `{ float w = vL.y * 0.7 + 1.4 * texture2D(uCl, vec2(atan(vL.z, vL.x) * 0.9, vL.y * 0.02)).r, f = fwidth(w), band = mix(smoothstep(-f, f, abs(fract(w * 0.5) - 0.5) - 0.17), 0.66, smoothstep(0.2, 0.6, f));
    c *= 0.64 + 0.5 * band; c = mix(c, vec3(0.045, 0.05, 0.13), smoothstep(-0.5, -20.0, vL.y) * 0.82); }`)); rock.name = 'the crag'; rock.frustumCulled = false; await breath();
  // small trees on the tower's ledges
  const T0 = new Pile(), TREE = { green: [0x1f5a28, 0x5a9a32], snow: [0x24483e, 0xdfe8f0], sea: [0x2a5a2c, 0x7a9a42], cloud: [0x2a4a3a, 0x6a8a52] }, rr = (a, b) => a + (b - a) * rn();
  for (let i = 0; i < 170; i++) { const [x, y, z] = C0.ledges[(rn() * C0.ledges.length) | 0], W = biomes(Math.atan2(z, x)), n = ['green', 'snow', 'sea', 'cloud'].reduce((p, q) => (W[q] > W[p] ? q : p)), h = rr(0.6, 1.3); if (W.desert + W.storm > 0.6) continue;
    T0.cyl(0.05 * h, 0.09 * h, h * 0.6, 5, { x, y: y - 0.05, z, color: 0x4a3226 }); for (let j = 0; j < 2; j++) T0.add(new THREE.ConeGeometry(h * (0.3 - j * 0.08), h * 0.6, 6, 1, true), { x, y: y + h * (0.4 + j * 0.3), z, color: TREE[n][0], top: TREE[n][1] }); }
  G.add(far.m, rock, mesh(T0, mat, 'on the crag'));
  const isles = islands(lit, far.u, mat, rnd(77)); for (const q of isles.all) G.add(q.G); G.add(isles.spots); await breath();
  // a balloon drifting, birds in two flocks
  const balloon = (() => { const p = new Pile(), pts = [[0.45, -1.9], [1.35, -0.9], [1.9, 0.2], [1.95, 1], [1.6, 1.8], [0.9, 2.35], [0.02, 2.55]]; p.lathe(pts, 16, { color: 0xd8442c, top: 0xf0b040 }); for (let i = 0; i < 8; i++) p.add(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r + 0.015, y)), 2, i / 8 * TAU, TAU / 16), { color: 0xf2e8d4 }); p.box(0.7, 0.55, 0.7, { color: 0x7a5230, y: -3 }); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.rod([x * 0.33, -2.75, z * 0.33], [x * 0.38, -1.85, z * 0.3], 0.02, { color: 0x3a2a22, seg: 4 }); return mesh(p, mat, 'balloon'); })(); G.add(balloon);
  const flock = (n, size, col, name) => { const P = [], C = [], K = [], c = new THREE.Color(col); for (let i = 0; i < n; i++) { const ox = (rn() - 0.5) * 5 * (n > 1), oy = (rn() - 0.5) * 2 * (n > 1), oz = (rn() - 0.5) * 5 * (n > 1), ph = rn() * TAU; for (const s of [-1, 1]) for (const [x, y, z, tip] of [[0, 0, 0.2, 0], [0, 0, -0.1, 0], [s * 0.55, 0.04, 0.03, 0.55], [0, 0, 0.2, 0], [s * 0.55, 0.04, 0.03, 0.55], [s * 1.15, 0.06, -0.2, 1.15], [0, 0.01, -0.05, 0], [s * 0.14, 0, -0.42, 0], [0, 0, -0.3, 0]]) { P.push(ox + x * size, oy + y * size, oz + z * size); C.push(c.r, c.g, c.b); K.push(ph, tip * size); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, solid(lit, far.u, 'attribute vec2 aK;', 'p.y += aK.y * sin(uT * 7.0 + aK.x) * 0.55;')); m.name = name; m.frustumCulled = false; G.add(m); return m; };
  const birds = flock(13, 0.3, 0x2a2430, 'birds'), gulls = flock(9, 0.34, 0xf0ece4, 'gulls');
  let T = 0, next = 4, hit = -9, bolt = VIEW.at.storm; const size = new THREE.Vector2();
  const circle = (o, cx, cy, cz, r, w, ph) => { const a = T * w + ph; o.position.set(cx + Math.cos(a) * r, cy + Math.sin(a * 2.3) * 0.6, cz + Math.sin(a) * r); o.rotation.y = Math.atan2(-Math.sin(a) * w, Math.cos(a) * w); }, over = (n, d) => [Math.cos(VIEW.at[n]) * d, Math.sin(VIEW.at[n]) * d];
  far.m.onBeforeRender = (renderer, _, cam) => { renderer.getDrawingBufferSize(size); far.u.uPx.value = 2 / (size.y * cam.projectionMatrix.elements[5]); };
  return {
    G, far: far.m, maps: [map, cloud, rings[1], rings[2]],
    frame(dt) {
      T += dt; const u = far.u; u.uT.value = T % 3600; u.uShip.value = (T * 0.021) % TAU; isles.frame(T);
      // the giant paces to and fro, one long step after another
      const way = (T / VIEW.pace) % 1, to = way < 0.5 ? way * 2 : 2 - way * 2; u.uGa.value = VIEW.giant + (to - 0.5) * VIEW.roam; u.uGp.value = (T * 0.9) % TAU;
      // lightning: now and then, two flickers, never more than that
      if (T > next) { hit = T; next = T + 6 + 7 * Math.random(); bolt = VIEW.at.storm + (Math.random() - 0.5) * 0.7; } const q = T - hit; u.uBolt.value = bolt; u.uFlash.value = q < 0.12 ? 1 - q * 3 : q > 0.22 && q < 0.5 ? 0.75 * (1 - (q - 0.22) / 0.28) : 0;
      { const a = VIEW.at.desert - 0.75 + 0.35 * Math.sin(T * 0.012); balloon.position.set(Math.cos(a) * 40, 4 + Math.sin(T * 0.21) * 0.8, Math.sin(a) * 40); balloon.rotation.y = T * 0.05; }
      { const [x, z] = over('green', 25); circle(birds, x, 4.5, z, 8, 0.17, 0); } { const [x, z] = over('sea', 22); circle(gulls, x, -7, z, 6, -0.2, 2); }
    },
  };
}
