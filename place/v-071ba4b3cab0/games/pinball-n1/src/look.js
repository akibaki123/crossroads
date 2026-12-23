// HIGH TIDE: the hours of the day, the places' colours, materials, small painted icons.
import * as THREE from 'three';
export const HOURS = [ // one per stage; the journey goes from morning to the drowned night
  { top: '#2f8fe8', mid: '#8fd6ff', hor: '#fff1cf', deep: '#0b6f9c', shal: '#35c3cf', light: '#fff2d8', li: 3.0, hemi: 1.35, ground: '#5fb9c9', sun: [0.55, 0.34], disc: '#fffbe0', stars: 0, fog: '#d7eef2' },
  { top: '#1b7fd0', mid: '#66d9e8', hor: '#eafcd2', deep: '#057a86', shal: '#46dcb6', light: '#fffbe8', li: 3.2, hemi: 1.4, ground: '#6bd0b8', sun: [-0.35, 0.62], disc: '#ffffff', stars: 0, fog: '#cdf3e6' },
  { top: '#4b3bb0', mid: '#e583c4', hor: '#ffd99a', deep: '#3a3a9c', shal: '#d37fc0', light: '#ffcf9a', li: 3.1, hemi: 1.15, ground: '#8a5fc0', sun: [0.42, 0.16], disc: '#fff0b8', stars: 0.05, fog: '#f3b7b8' },
  { top: '#14164f', mid: '#5b3a9a', hor: '#f27fa0', deep: '#1b1f63', shal: '#6d4fb4', light: '#ffb3c8', li: 2.3, hemi: 1.15, ground: '#4b3f9a', sun: [-0.3, 0.04], disc: '#ffc6b0', stars: 0.5, fog: '#9a5aa8' },
  { top: '#040824', mid: '#0f2560', hor: '#3a6cb0', deep: '#061438', shal: '#1f4f96', light: '#bcd6ff', li: 1.7, hemi: 1.0, ground: '#23407c', sun: [0.2, -0.3], disc: '#cfe2ff', stars: 1, fog: '#24477f' },
];
export const DAWN = { top: '#3a78e0', mid: '#ffc48a', hor: '#fff3b8', deep: '#0f6aa0', shal: '#ffc070', light: '#fff0c0', li: 3.6, hemi: 1.5, ground: '#e0a070', sun: [0, -0.3], disc: '#ffffff', stars: 0, fog: '#ffe0b0' };
// per place: beam, floor, trim, thing, thing2
export const SKIN = {
  pier: ['#f6efe0', '#2c6e8f', '#ffc93c', '#ffc93c', '#1f9d8a'], yard: ['#f4c22b', '#3d4654', '#2f3a48', '#c98a4b', '#e2b071'], mill: ['#f3ece0', '#8a5a3a', '#2f8f7a', '#3fae93', '#ffd35a'],
  bells: ['#e9e1f5', '#5a4a8c', '#ffcf4a', '#f2b63a', '#fff2b0'], mirror: ['#ffffff', '#3c4fa0', '#7af0e0', '#ffd24a', '#59e0d0'], ice: ['#4a6a94', '#2f4a72', '#bdf0ff', '#9fe4ff', '#ffd24a'],
  train: ['#3a4668', '#262f4c', '#ffcf5a', '#38a08c', '#f2e8d0'], winds: ['#fdf4e3', '#4a7fb0', '#8fe0d0', '#ffd24a', '#6a5ad0'], garden: ['#3f9a68', '#2f7a58', '#ffe07a', '#8a4ae0', '#e0ccff'], ferris: ['#fff4e0', '#5a3f8c', '#46d0c0', '#ffd24a', '#6f6ae0'], sun: ['#8fa6d8', '#3a4f8c', '#cfe4ff', '#ffc23a', '#6fa0ff'],
};
// the painted wall behind the playfield: colour, second plank colour, windows (the windows are in places.js)
export const WALL = {
  pier: ['#ffdf9e', '#ffd488'], yard: ['#8fa3c8', '#8297be'], mill: ['#a9dcb6', '#9ad2a9'], bells: ['#9c86e0', '#9079d6'], mirror: ['#46a7d8', '#3d9bcc'], ice: ['#5f8fd0', '#5585c6'], train: ['#4a5ca8', '#43549c'],
  winds: ['#ffc7a6', '#ffbb96'], garden: ['#ff9fc4', '#fb93ba'], ferris: ['#7a58c8', '#6f4fbc'], sun: ['#2f4a9c', '#2a428f'],
};
export function plankTexture(a, b) { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 32, 0, 32, 256); g.fillStyle = 'rgba(20,25,60,.16)'; g.fillRect(i * 32, 0, 2, 256); g.fillRect(i * 32, (i * 97) % 256, 32, 2.5); g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(i * 32 + 3, 0, 2, 256); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 11, 1 / 22); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export const RED = '#ff3b1f';
export const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0.02, ...o });
export function capsuleGeo(len, r, depth, bevel = 0.14, r2 = r) {
  const s = new THREE.Shape(), k = Math.asin((r - r2) / Math.max(len, 0.001));
  const a = r - bevel, b = r2 - bevel; s.absarc(0, 0, a, Math.PI / 2 - k, Math.PI * 1.5 + k, false); s.absarc(len, 0, b, -Math.PI / 2 + k, Math.PI / 2 - k, false); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -depth / 2 + bevel); return g;
}
export function icon(g, id, x, y, s, col = '#1d2440') { // painted with a 2D canvas, s = half size
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 0.2; g.lineCap = g.lineJoin = 'round'; const P = Math.PI * 2;
  const line = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }, dot = (a, b, r) => { g.beginPath(); g.arc(a, b, r, 0, P); g.fill(); }, ring = (a, b, r) => { g.beginPath(); g.arc(a, b, r, 0, P); g.stroke(); };
  const wave = (yy) => { g.beginPath(); g.moveTo(-0.9, yy); for (let i = 0; i < 3; i++) g.quadraticCurveTo(-0.6 + i * 0.6, yy - 0.35, -0.3 + i * 0.6, yy); g.stroke(); };
  if (id === 'pier') { g.fillRect(-0.28, -0.35, 0.56, 1.2); g.fillRect(-0.4, -0.55, 0.8, 0.14); dot(0, -0.68, 0.22); line(-0.9, -0.7, -0.5, -0.65); line(0.9, -0.7, 0.5, -0.65); }
  else if (id === 'yard') { g.fillRect(-0.85, 0.1, 0.8, 0.75); g.fillRect(0.05, 0.1, 0.8, 0.75); g.fillRect(-0.4, -0.75, 0.8, 0.75); }
  else if (id === 'mill') { ring(0, 0, 0.3); for (let i = 0; i < 6; i++) line(Math.cos(i * P / 6) * 0.35, Math.sin(i * P / 6) * 0.35, Math.cos(i * P / 6) * 0.9, Math.sin(i * P / 6) * 0.9); }
  else if (id === 'bells') { g.beginPath(); g.moveTo(-0.8, 0.5); g.quadraticCurveTo(-0.5, 0.3, -0.5, -0.2); g.quadraticCurveTo(-0.45, -0.8, 0, -0.8); g.quadraticCurveTo(0.45, -0.8, 0.5, -0.2); g.quadraticCurveTo(0.5, 0.3, 0.8, 0.5); g.closePath(); g.fill(); dot(0, 0.7, 0.2); }
  else if (id === 'mirror') { wave(-0.6); wave(0.75); line(0, -0.3, 0, 0.35); line(-0.2, -0.1, 0, -0.32, 0.2, -0.1); line(-0.2, 0.15, 0, 0.37, 0.2, 0.15); }
  else if (id === 'ice') { for (let i = 0; i < 3; i++) { const a = i * P / 6 + P / 12; line(-Math.cos(a) * 0.85, -Math.sin(a) * 0.85, Math.cos(a) * 0.85, Math.sin(a) * 0.85); } for (let i = 0; i < 6; i++) { const a = i * P / 6 + P / 12; dot(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.17); } }
  else if (id === 'train') { g.fillRect(-0.8, -0.35, 1.6, 0.7); g.fillRect(0.2, -0.8, 0.6, 0.5); g.fillRect(-0.6, -0.7, 0.25, 0.4); dot(-0.45, 0.55, 0.26); dot(0.45, 0.55, 0.26); }
  else if (id === 'winds') { for (const [yy, l] of [[-0.45, 0.5], [0, 0.8], [0.45, 0.3]]) { g.beginPath(); g.moveTo(-0.85, yy); g.lineTo(l - 0.2, yy); g.arc(l - 0.2, yy - 0.18, 0.18, P / 4, -P / 3, true); g.stroke(); } }
  else if (id === 'garden') { for (let i = 0; i < 6; i++) dot(Math.cos(i * P / 6) * 0.52, Math.sin(i * P / 6) * 0.52, 0.32); g.globalCompositeOperation = 'destination-out'; dot(0, 0, 0.24); }
  else if (id === 'ferris') { ring(0, 0, 0.62); for (let i = 0; i < 6; i++) { dot(Math.cos(i * P / 6) * 0.66, Math.sin(i * P / 6) * 0.66, 0.2); } dot(0, 0, 0.16); line(-0.4, 0.95, 0, 0, 0.4, 0.95); }
  else if (id === 'sun') { dot(0, 0, 0.45); for (let i = 0; i < 8; i++) line(Math.cos(i * P / 8) * 0.66, Math.sin(i * P / 8) * 0.66, Math.cos(i * P / 8) * 0.9, Math.sin(i * P / 8) * 0.9); }
  else if (id === 'day') { g.beginPath(); g.arc(0, 0.3, 0.5, Math.PI, 0); g.fill(); line(-0.9, 0.5, 0.9, 0.5); for (let i = 1; i < 6; i++) { const a = Math.PI + i * Math.PI / 6; line(Math.cos(a) * 0.7, 0.3 + Math.sin(a) * 0.7, Math.cos(a) * 0.95, 0.3 + Math.sin(a) * 0.95); } }
  else if (id === 'rope') { ring(0, -0.5, 0.3); line(0, -0.2, 0, 0.3); line(-0.3, 0.6, 0.3, 0.6); line(0, 0.3, 0, 0.9); }
  else if (id === 'long') { ring(-0.6, -0.6, 0.22); line(-0.42, -0.42, 0.75, 0.75); line(0.25, 0.8, 0.8, 0.8, 0.8, 0.25); }
  else if (id === 'heavy') { dot(0, 0.05, 0.75); g.globalCompositeOperation = 'destination-out'; dot(-0.25, -0.2, 0.18); }
  else if (id === 'skip') { wave(0.75); g.beginPath(); g.arc(-0.45, 0.4, 0.5, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(0.35, 0.4, 0.3, Math.PI, 0); g.stroke(); dot(0.65, 0.15, 0.22); }
  else if (id === 'ball') { dot(0, 0, 0.6); g.globalCompositeOperation = 'destination-out'; g.fillRect(-0.6, -0.12, 1.2, 0.24); }
  else if (id === 'drop') { ring(0, -0.65, 0.2); line(0, -0.42, 0, 0.8); line(-0.35, -0.15, 0.35, -0.15); g.beginPath(); g.arc(0, 0.15, 0.68, 0.25, Math.PI - 0.25); g.stroke(); }
  else if (id === 'slow') { ring(0, 0, 0.75); line(0, -0.45, 0, 0, 0.35, 0.2); }
  else if (id === 'calm') { wave(0.4); wave(0.8); line(0, -0.85, 0, 0.0); line(-0.25, -0.25, 0, 0, 0.25, -0.25); }
  g.restore();
}
export function signTexture(place, gift, open) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = gift ? '#ffd23a' : '#f7f2e4'; g.beginPath(); g.roundRect(6, 6, 244, 244, 44); g.fill(); g.lineWidth = 12; g.strokeStyle = '#1d2440'; g.stroke();
  icon(g, place, gift ? 100 : 128, gift ? 100 : 128, gift ? 66 : 84); if (gift) { g.fillStyle = '#1d2440'; g.beginPath(); g.arc(186, 184, 58, 0, 7); g.fill(); icon2(g, gift, 186, 184, 34, '#ffd23a'); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function icon2(g, id, x, y, s, col) { const c = document.createElement('canvas'); c.width = c.height = 128; icon(c.getContext('2d'), id, 64, 64, 56, col); g.drawImage(c, x - s * 1.14, y - s * 1.14, s * 2.28, s * 2.28); }
