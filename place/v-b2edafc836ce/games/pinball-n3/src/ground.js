// The painted ground: every land its own colour and pattern, drawn once into one canvas (and again when the table grows).
import * as THREE from 'three';
import { RECT, outline, T0, T1, T2 } from './sim.js';
const S = 44, X0 = -16.5, Y0 = -3, W = 33, H = 40;
export const PAL = { core: ['#157f8f', '#0f6a7c', '#2ba5ab'], moon: ['#8f9bd6', '#7a86c4', '#c9d2ff'], gold: ['#e39a1c', '#c97f10', '#ffd45c'], hive: ['#d9622b', '#b94a1b', '#ffa04a'], echo: ['#7d4fd0', '#653bb4', '#b893ff'], wind: ['#25a683', '#1a8c6d', '#8ff0cd'], rubber: ['#e0487a', '#c23364', '#ff93b6'] };
export function drawPattern(g, land, x, y, w, h, s) {      // in pixels, y down
  const [a, b, c] = PAL[land]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = a; g.fillRect(x, y, w, h);
  const cx = x + w / 2, cy = y + h / 2;
  if (land === 'core') { const ox = cx, oy = y + h - 3.5 * s; for (let i = 0; i < 28; i++) { const q = i / 28 * 6.2832; g.fillStyle = i % 2 ? b : a; g.beginPath(); g.moveTo(ox, oy); g.arc(ox, oy, 26 * s, q, q + 6.2832 / 28); g.fill(); } g.lineWidth = 0.14 * s; g.strokeStyle = c; for (const r of [3.9, 8.5, 9.0, 13.6]) { g.globalAlpha = 0.5; g.beginPath(); g.arc(ox, oy, r * s, 0, 7); g.stroke(); } g.globalAlpha = 1; }
  if (land === 'moon') { let k = 3; const r = () => (k = (k * 73 + 41) % 1009) / 1009; for (let i = 0; i < 26; i++) { const X = x + r() * w, Y = y + r() * h, q = (0.25 + r() * r() * 1.3) * s; g.fillStyle = b; g.beginPath(); g.arc(X, Y, q, 0, 7); g.fill(); g.fillStyle = c; g.globalAlpha = 0.35; g.beginPath(); g.arc(X + q * 0.14, Y + q * 0.16, q * 0.8, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = a; g.beginPath(); g.arc(X + q * 0.2, Y + q * 0.22, q * 0.7, 0, 7); g.fill(); } }
  if (land === 'gold') { g.strokeStyle = b; g.lineWidth = 0.12 * s; const hh = 1.1 * s, ww = 2.4 * s; for (let j = 0, Y = y; Y < y + h; Y += hh, j++) for (let X = x - (j % 2) * ww / 2; X < x + w; X += ww) { g.fillStyle = (j * 7 + Math.round((X - x) / ww * 2) * 3) % 5 === 0 ? c : a; g.globalAlpha = 0.55; g.fillRect(X, Y, ww, hh); g.globalAlpha = 1; g.strokeRect(X, Y, ww, hh); g.fillStyle = 'rgba(255,255,220,.35)'; g.fillRect(X + 0.15 * s, Y + 0.14 * s, ww * 0.5, 0.1 * s); } }
  if (land === 'hive') { const r = 0.95 * s; for (let j = 0, Y = y; Y < y + h + r; Y += r * 1.5, j++) for (let X = x + (j % 2) * r * 0.866; X < x + w + r; X += r * 1.732) { g.beginPath(); for (let i = 0; i < 6; i++) { const q = i * 1.0472 + 0.5236; g.lineTo(X + Math.cos(q) * r * 0.9, Y + Math.sin(q) * r * 0.9); } g.closePath(); g.fillStyle = (j * 5 + Math.round(X / r)) % 7 === 0 ? c : b; g.fill(); } }
  if (land === 'echo') { for (let i = 16; i > 0; i--) { g.fillStyle = i % 2 ? b : a; if (i % 5 === 0) g.fillStyle = c; g.beginPath(); g.arc(cx, cy, i * 0.95 * s, 0, 7); g.fill(); } }
  if (land === 'wind') { g.lineCap = 'round'; for (let j = 0; j < h / s / 0.9; j++) { g.strokeStyle = j % 3 ? b : c; g.globalAlpha = j % 3 ? 1 : 0.55; g.lineWidth = 0.22 * s; g.beginPath(); for (let i = 0; i <= 40; i++) { const X = x + w * i / 40, Y = y + (j + 0.5) * 0.9 * s + Math.sin(i * 0.5 + j * 0.8) * 0.28 * s; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); } g.globalAlpha = 1; }
  if (land === 'rubber') { g.strokeStyle = b; g.lineWidth = 0.18 * s; const q = 1.8 * s; for (let i = -40; i < 60; i++) { g.beginPath(); g.moveTo(x + i * q, y); g.lineTo(x + i * q + h, y + h); g.moveTo(x + i * q, y + h); g.lineTo(x + i * q + h, y); g.stroke(); } g.fillStyle = c; for (let j = 0; j < h / q + 1; j++) for (let i = 0; i < w / q + 1; i++) { g.beginPath(); g.arc(x + i * q, y + j * q, 0.16 * s, 0, 7); g.fill(); } }
  g.restore();
}
export function makeGround() {
  const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.repeat.set(1 / W, 1 / H); tex.offset.set(-X0 / W, -Y0 / H);
  function draw(sim) {
    const px = (x) => (x - X0) * S, py = (y) => (Y0 + H - y) * S; g.fillStyle = '#0e3b4a'; g.fillRect(0, 0, cv.width, cv.height);
    const one = (spot, land) => { const [a, b, c, d] = RECT[spot]; drawPattern(g, land, px(a) - 30, py(d), (c - a) * S + 60, (d - b) * S, S); };
    for (const s of ['crown', 'left', 'right', 'top']) if (sim.lands[s]) one(s, sim.lands[s]); one('core', 'core');
    // the apron under the slopes, and the hole the ball is lost through
    for (const s of [-1, 1]) { g.fillStyle = '#c93a34'; g.beginPath(); g.moveTo(px(s * 8.2), py(6.9)); g.lineTo(px(s * 7), py(5.7)); g.lineTo(px(s * 3.45), py(2.75)); g.lineTo(px(s * 1.6), py(0.6)); g.lineTo(px(s * 1.6), py(-3)); g.lineTo(px(s * 8.2), py(-3)); g.fill(); g.strokeStyle = '#ffcf5a'; g.lineWidth = 0.2 * S; g.beginPath(); g.moveTo(px(s * 7.1), py(4.9)); g.lineTo(px(s * 3.2), py(1.75)); g.stroke();  }
    const gr = g.createLinearGradient(0, py(1.6), 0, py(-2)); gr.addColorStop(0, 'rgba(5,3,20,0)'); gr.addColorStop(0.5, 'rgba(5,3,20,.92)'); gr.addColorStop(1, '#05030f'); g.fillStyle = gr; g.fillRect(px(-1.7), py(1.8), 3.4 * S, 5 * S);
    // a soft dark edge inside the walls gives the ground depth
    const o = outline(sim.stage); g.strokeStyle = 'rgba(8,10,40,.20)'; for (const w of [1.5, 0.95, 0.5]) { g.lineWidth = w * S; g.beginPath(); o.forEach(([x, y], i) => i ? g.lineTo(px(x), py(y)) : g.moveTo(px(x), py(y))); g.stroke(); }
    tex.needsUpdate = true;
  }
  return { tex, draw };
}
export function slabShape(spot, st) {
  const s = new THREE.Shape(), e = 0.45; const path = (pts) => { pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); };
  const cap = (x, y, r, sg) => { const o = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; o.push([x + sg * Math.cos(a) * r, y + Math.sin(a) * r]); } return o; };
  const yt = st >= 3 ? T0 : T0 + e;
  if (spot === 'core') { const L = st >= 1 ? [[-7, 6.7], [-7, yt]] : cap(-4, T0 - 3, 3 + e, -1), R = st >= 2 ? [[7, yt], [7, 6.7]] : cap(4, T0 - 3, 3 + e, 1).reverse(); path([[-1.9, -1.3], [-3.6, -1.3], [-7 - e, 2.6], [-7 - e, 6.7], ...L, ...R, [7 + e, 6.7], [7 + e, 2.6], [3.6, -1.3], [1.9, -1.3], [1.9, -0.7], [-1.9, -0.7]]); }
  if (spot === 'left' || spot === 'right') { const g = spot === 'left' ? -1 : 1; path([[g * 7, 6.7], [g * 7, yt], ...(st >= 3 ? [[g * (15 + e), T0]] : cap(g * 12, T0 - 3, 3 + e, g).reverse()), [g * (15 + e), 11.5], [g * 10.4, 8.2]]); }
  if (spot === 'top') path([[-15 - e, T0], ...(st >= 4 ? [[-15 - e, T1], [15 + e, T1]] : [...cap(-12, T1 - 3, 3 + e, -1), ...cap(12, T1 - 3, 3 + e, 1).reverse()]), [15 + e, T0]]);
  if (spot === 'crown') path([[-15 - e, T1], ...cap(-12, T2 - 3, 3 + e, -1), ...cap(12, T2 - 3, 3 + e, 1).reverse(), [15 + e, T1]]);
  return s;
}
