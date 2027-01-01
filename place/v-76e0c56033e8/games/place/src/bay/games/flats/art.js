// What is painted: the front of the building, the rooms behind the windows, the curtains with sums, the lit boards. Canvas only, ours.
import * as THREE from 'three';
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const F = '900 {} "Trebuchet MS", "Segoe UI", sans-serif', font = (n) => F.replace('{}', n + 'px');
const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const TIER = ['#1aa3a0', '#0f8e92', '#ffd24a', '#ffb01e', '#ff8a1a', '#f85a1c', '#e82a30', '#b8107a'];   // the band behind a floor that multiplies: none .. x100
// ---- the front (W metres by H) and, right of it, the side walls; D: the measures of look.js
export function front(D) {
  const k = 150, w = Math.round(D.W * k), sw = Math.round(D.D * k), h = Math.round(D.H * k), c = canvas(w + sw + 8, h), x = c.getContext('2d'), r = rnd(77), Y = (m) => h - m * k, X = (m) => (m + D.W / 2) * k;
  x.fillStyle = '#0f8e92'; x.fillRect(0, 0, c.width, h);
  for (let f = 0; f < 11; f++) { const y0 = D.floor(f), t = f < 5 ? (f % 2) : f - 3; x.fillStyle = TIER[t]; x.fillRect(0, Y(y0 + D.PY), c.width, D.PY * k); }
  // concrete: patches, streaks under the sills, seams between the panels
  for (let i = 0; i < 900; i++) { x.globalAlpha = 0.035; x.fillStyle = r() < 0.6 ? '#5a3a48' : '#fff'; x.beginPath(); x.ellipse(r() * c.width, r() * h, 10 + r() * 50, 6 + r() * 26, r() * 3, 0, 7); x.fill(); }
  x.globalAlpha = 1; for (let f = 0; f < 11; f++) for (let q = 0; q < 5; q++) for (let i = 0; i < 4; i++) { const px = X(D.col(q) + (r() - 0.5) * 0.6), py = Y(D.floor(f) + 0.08), l = 14 + r() * 60, g = x.createLinearGradient(0, py, 0, py + l); g.addColorStop(0, 'rgba(70,40,50,.3)'); g.addColorStop(1, 'rgba(70,40,50,0)'); x.fillStyle = g; x.fillRect(px, py, 2 + r() * 5, l); }
  x.fillStyle = 'rgba(74,44,58,.55)'; for (let f = 0; f <= 11; f++) x.fillRect(0, Y(D.floor(f)) - 2, c.width, 4); for (let q = 0; q <= 5; q++) x.fillRect(X(D.col(q) - D.PX / 2) - 1.5, 0, 3, Y(D.floor(0))); for (let q = 1; q < 3; q++) x.fillRect(w + 8 + sw * q / 3, 0, 3, Y(D.floor(0)));
  // what a floor is worth, painted on the wall as house painters do it
  [2, 5, 10, 20, 30, 100].forEach((n, i) => { const y = Y(D.floor(5 + i) + D.PY / 2), cx = X(-D.W / 2 + 0.3); x.fillStyle = '#2a0a4a'; x.beginPath(); x.roundRect(cx - 34, y - 35, 68, 70, 11); x.fill(); x.lineWidth = 4; x.strokeStyle = '#fff0cc'; x.stroke(); x.fillStyle = '#ffe9b0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(n === 100 ? 27 : n > 9 ? 36 : 46); x.fillText('×' + n, cx, y + 3); });
  // the ground floor: tiles, the door, the intercom, post boxes, a heart somebody drew
  const g0 = Y(D.floor(0)); x.fillStyle = '#3a1a6a'; x.fillRect(0, g0, c.width, h - g0); x.strokeStyle = 'rgba(40,18,30,.4)'; x.lineWidth = 2; for (let y = g0; y < h; y += 24) { x.beginPath(); x.moveTo(0, y); x.lineTo(c.width, y); x.stroke(); } for (let i = 0; i < c.width; i += 48) { x.beginPath(); x.moveTo(i, g0); x.lineTo(i, h); x.stroke(); }
  x.save(); x.translate(X(1.62), Y(0.8)); x.rotate(-0.1); x.strokeStyle = '#f6e7c4'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 22); x.bezierCurveTo(-42, -10, -20, -38, 0, -16); x.bezierCurveTo(20, -38, 42, -10, 0, 22); x.stroke(); x.font = font(20); x.textAlign = 'center'; x.fillStyle = '#f6e7c4'; x.fillText('M+J', 0, -1); x.restore();
  x.fillStyle = '#fff'; x.fillRect(w, 0, 8, h);                                       // (a white strip: for everything that has its colour in its corners)
  return { map: tex(c), u: (m) => (m + D.W / 2) * k / c.width, side: (m) => (w + 8 + 4 + (m + D.D / 2) / D.D * (sw - 8)) / c.width, v: (m) => m * k / h, white: [(w + 4) / c.width, 0.5] };
}
// ---- the rooms: 4 x 4, one for each neighbour (the colour says who, from afar), then dark ones and lit ones
export const ROOM = { dark: 10, lamp: 11, pink: 12, blue: 13, green: 14, warm: 15 };
export function rooms() {
  const C = 256, c = canvas(C * 4, C * 4), x = c.getContext('2d'), cell = (i, f) => { x.save(); x.translate((i % 4) * C, Math.floor(i / 4) * C); x.beginPath(); x.rect(0, 0, C, C); x.clip(); f(); x.restore(); };
  const wall = (a, b) => { const g = x.createRadialGradient(128, 105, 20, 128, 128, 190); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, C, C); }, stripes = (col, n = 9) => { x.fillStyle = col; for (let i = 0; i < n; i++) x.fillRect(i * C / n, 0, C / n / 2, C); }, dots = (col, s = 34, q = 6) => { x.fillStyle = col; for (let j = 0; j * s < C + s; j++) for (let i = 0; i * s < C + s; i++) { x.beginPath(); x.arc(i * s + (j % 2) * s / 2, j * s, q, 0, 7); x.fill(); } }, pic = (px, py, w, h, col) => { x.fillStyle = '#5a2c12'; x.fillRect(px - 5, py - 5, w + 10, h + 10); x.fillStyle = col; x.fillRect(px, py, w, h); };
  cell(0, () => { wall('#fff3a8', '#f0a010'); x.translate(128, 120); x.fillStyle = 'rgba(255,255,230,.6)'; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(0, 0); const a = i / 14 * 6.2832; x.arc(0, 0, 260, a, a + 0.22); x.fill(); } });
  cell(1, () => { wall('#ffb0b8', '#d05a78'); dots('rgba(255,240,230,.6)'); pic(18, 30, 42, 54, '#ffe9b0'); });
  cell(2, () => { wall('#58d0c8', '#18808c'); stripes('rgba(255,255,255,.12)'); });
  cell(3, () => { wall('#a8e07a', '#4a9a4a'); dots('rgba(255,255,255,.35)', 52, 9); pic(196, 28, 40, 40, '#ffffff'); });
  cell(4, () => { wall('#3a7ae0', '#101c58'); });
  cell(5, () => { wall('#fff0d0', '#d8b888'); x.fillStyle = 'rgba(120,180,200,.55)'; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if ((i + j) % 2) x.fillRect(i * 37, j * 37, 37, 37); });
  cell(6, () => { wall('#c8a8f0', '#7a58b8'); stripes('rgba(255,255,255,.18)', 7); });
  cell(7, () => { wall('#6a90b0', '#3a5878'); stripes('rgba(255,255,255,.1)', 11); });
  cell(8, () => { wall('#e8d8b0', '#a88858'); dots('rgba(140,90,40,.3)', 40, 7); });
  cell(9, () => { wall('#d8c0b0', '#94707a'); x.fillStyle = '#6a4030'; x.fillRect(0, 84, C, 12); });
  cell(10, () => { const g = x.createLinearGradient(0, 0, C, C); g.addColorStop(0, '#3a4676'); g.addColorStop(0.5, '#1c2448'); g.addColorStop(1, '#141a38'); x.fillStyle = g; x.fillRect(0, 0, C, C); x.fillStyle = 'rgba(200,215,255,.16)'; x.beginPath(); x.moveTo(40, 0); x.lineTo(110, 0); x.lineTo(20, C); x.lineTo(-50, C); x.fill(); x.fillStyle = 'rgba(230,220,240,.13)'; x.fillRect(0, 0, 44, C); x.fillRect(C - 44, 0, 44, C); });
  const lit = (i, a, b, cur) => cell(i, () => { wall(a, b); x.fillStyle = '#5a2c12'; x.fillRect(126, 0, 4, 40); x.fillStyle = '#fff8d8'; x.beginPath(); x.moveTo(98, 66); x.lineTo(116, 38); x.lineTo(140, 38); x.lineTo(158, 66); x.fill(); x.fillStyle = 'rgba(70,30,30,.5)'; x.fillRect(150, 150, 90, 106); x.fillRect(20, 176, 80, 80); x.fillStyle = cur; for (const [p, q] of [[0, 1], [C, -1]]) { x.beginPath(); x.moveTo(p, 0); x.lineTo(p + q * 74, 0); x.quadraticCurveTo(p + q * 60, 120, p + q * 22, C); x.lineTo(p, C); x.fill(); } });
  lit(11, '#ffe9a0', '#e09a40', '#c8505a'); lit(12, '#ffc8c8', '#d0708a', '#fff0dc'); lit(13, '#a8dcff', '#4a78b8', '#2c3c7a'); lit(14, '#d8e89a', '#7a9a50', '#d8803a'); cell(15, () => wall('#ffe7a0', '#f0a840'));
  return tex(c);
}
// ---- what changes: seven curtains, five sheets, two boards. Rectangles as [u, v, w, h] of the canvas (v from the bottom)
export function cards() {
  const S = 1024, c = canvas(S, S), x = c.getContext('2d'), t = tex(c), R = (px, py, w, h) => [px / S, 1 - (py + h) / S, w / S, h / S], fmt = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  const A = { map: t, fmt, sum: (i) => R((i % 4) * 256 + 2, Math.floor(i / 4) * 256 + 2, 252, 252), sheet: (i) => R(i * 204 + 2, 770, 200, 200), board: R(2, 520, 1020, 236), light: R(772, 262, 248, 240),
    sums(L, from = 0, to = L.length) { L.forEach((s, i) => { if (i < from || i >= to) return; x.save(); x.translate((i % 4) * 256, Math.floor(i / 4) * 256); x.beginPath(); x.rect(0, 0, 256, 256); x.clip(); const g = x.createRadialGradient(128, 120, 10, 128, 128, 190); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.55, i > 3 ? '#ffb0a0' : '#ffd76a'); g.addColorStop(1, i > 3 ? '#e04a4a' : '#f0982a'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); for (let q = 0; q < 9; q++) { x.fillStyle = q % 2 ? 'rgba(150,60,10,.16)' : 'rgba(255,255,255,.2)'; x.fillRect(q * 29, 0, 12, 256); } x.fillStyle = '#8a2a1a'; x.fillRect(0, 0, 256, 13);
      const m = fmt(s); let z = 150; x.font = font(z); while (x.measureText(m).width > 218) x.font = font(--z); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 22; x.strokeStyle = '#fff8dc'; x.strokeText(m, 128, 138); x.fillStyle = '#4a1210'; x.fillText(m, 128, 138); x.restore(); }); x.fillStyle = '#fff'; x.fillRect(768, 256, 256, 256); t.needsUpdate = true; },
    hang(i, big, small) { x.save(); x.translate(i * 204, 768); x.fillStyle = small ? '#fff8ea' : '#ffe07a'; x.fillRect(0, 0, 204, 204); for (let q = 0; q < 6; q++) { x.fillStyle = 'rgba(60,80,140,.09)'; x.fillRect(q * 36, 0, 13, 204); } x.fillStyle = '#c8202c'; x.fillRect(0, 186, 204, 8); x.fillRect(0, 170, 204, 8); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#4a1210'; let z = 104; x.font = font(z); while (x.measureText(big).width > 188) x.font = font(--z); x.fillText(big, 102, small ? 72 : 90); if (small) { x.fillStyle = '#c8202c'; x.font = font(50); x.fillText(small, 102, 134); } x.restore(); t.needsUpdate = true; },
    say(s, warm = true) { if (A.said === s) return; A.said = s; x.fillStyle = '#1c0c12'; x.fillRect(0, 518, 1024, 242); x.strokeStyle = warm ? '#e8303a' : '#ff3a8a'; x.lineWidth = 12; x.strokeRect(16, 534, 992, 208); let z = 170; x.font = font(z); while (x.measureText(s).width > 930) x.font = font(--z); x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#ff7a1e'; x.shadowBlur = 34; x.fillStyle = warm ? '#ffd65a' : '#fff0c0'; x.fillText(s, 512, 648); x.shadowBlur = 0; t.needsUpdate = true; },
  }; return A;
}
// ---- a blind's slats, one metre high over and over
export function slats() { const c = canvas(32, 32), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 32, 32); x.fillStyle = 'rgba(255,255,255,1)'; const g = x.createLinearGradient(0, 0, 0, 32); g.addColorStop(0, '#6a5a5a'); g.addColorStop(0.14, '#a89a94'); g.addColorStop(0.3, '#ffffff'); g.addColorStop(0.75, '#e4dad2'); g.addColorStop(1, '#8a7c78'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
