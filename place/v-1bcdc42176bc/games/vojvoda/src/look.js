// WHO IS WHO: a colour, a shape and a pattern for each of the six seats, the same shape on the badge, in the land and in the bar on top, so nobody has to tell colours apart.
export const NONE = { hex: '#8b8674', dark: '#3b392f', ink: '#fff' };
export const SEATS = [
  { hex: '#d8432c', dark: '#5c150b', ink: '#fff', shape: 'circle' },
  { hex: '#3f7fe0', dark: '#102c5e', ink: '#fff', shape: 'square' },
  { hex: '#e8b82a', dark: '#5a4204', ink: '#fff', shape: 'diamond' },
  { hex: '#1fa377', dark: '#07402d', ink: '#fff', shape: 'triangle' },
  { hex: '#b266d9', dark: '#431a5c', ink: '#fff', shape: 'shield' },
  { hex: '#d9d6cc', dark: '#4a4a4a', ink: '#fff', shape: 'star' },
];
export const lookOf = (s) => (s >= 0 ? SEATS[s] : NONE);
// the outline of a seat's shape round x y, r: half its height
export function shapePath(c, shape, x, y, r) {
  c.beginPath(); const P = (L) => { L.forEach(([a, b], i) => (i ? c.lineTo(x + a * r, y + b * r) : c.moveTo(x + a * r, y + b * r))); c.closePath(); };
  if (shape === 'square') { const k = r * 0.92; c.roundRect(x - k, y - k, k * 2, k * 2, r * 0.18); }
  else if (shape === 'diamond') P([[0, -1.32], [1.32, 0], [0, 1.32], [-1.32, 0]]);
  else if (shape === 'triangle') P([[0, -1.5], [1.42, 0.98], [-1.42, 0.98]]);
  else if (shape === 'shield') { c.moveTo(x - r, y - r * 0.95); c.lineTo(x + r, y - r * 0.95); c.lineTo(x + r, y + r * 0.1); c.quadraticCurveTo(x + r * 0.9, y + r * 0.85, x, y + r * 1.32); c.quadraticCurveTo(x - r * 0.9, y + r * 0.85, x - r, y + r * 0.1); c.closePath(); }
  else if (shape === 'star') { const L = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, k = i % 2 ? 0.98 : 1.36; L.push([Math.cos(a) * k, Math.sin(a) * k]); } P(L); }
  else c.arc(x, y, r * 1.02, 0, 7);
}
const svg = {}; // the same as a small picture for the bars and lists
export function signUrl(seat) { if (svg[seat]) return svg[seat]; const L = lookOf(seat), c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); shapePath(x, L.shape || 'circle', 32, seat === 3 ? 37 : seat === 4 ? 29 : 32, 21); x.fillStyle = L.hex; x.fill(); x.lineWidth = 4; x.strokeStyle = '#0b0d0c'; x.stroke(); return (svg[seat] = c.toDataURL()); }
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
