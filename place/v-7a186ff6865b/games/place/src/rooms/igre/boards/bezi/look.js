// BEŽI KUĆI drawn: a crocheted cloth of a board, cream thread on dark green, a rosette for every field, the four houses in the middle. draw(x, w, h) fills the board's picture; pawn and die
// are piled in their own frame, standing on 0.
import G, { spots, N, HOME, YARD } from './index.js';
export const COLORS = ['#c8372e', '#2f6fb0', '#e0a526', '#3f8f4a'], HEX = [0xc8372e, 0x2f6fb0, 0xe0a526, 0x3f8f4a];
const PI = Math.PI, own = (k) => (k < HOME ? (k % (N / 4) === 0 ? (k / (N / 4)) | 0 : -1) : k < YARD ? ((k - HOME) / 2) | 0 : ((k - YARD) / 2) | 0);
export function draw(x, w) {
  const S = w / (G.half * 2), at = (p) => [w / 2 + p[0] * S, w / 2 + p[1] * S], cream = '#efe3c6', dk = '#2c5240';
  x.fillStyle = '#41735a'; x.fillRect(0, 0, w, w); x.strokeStyle = 'rgba(255,255,255,.035)'; x.lineWidth = 1; for (let i = 0; i < w; i += 5) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, w); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
  // the edge: a crocheted border, each side in its player's colour
  for (let s = 0; s < 4; s++) { x.save(); x.translate(w / 2, w / 2); x.rotate(s * PI / 2); x.fillStyle = COLORS[s]; x.fillRect(-w / 2, w / 2 - w * 0.022, w, w * 0.022); x.strokeStyle = cream; x.lineWidth = w * 0.004; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(-w / 2 + (i + 0.5) * w / 26, w / 2 - w * 0.022, w / 56, PI, 0); x.stroke(); } x.restore(); }
  // the thread from field to field
  x.strokeStyle = cream; x.lineWidth = w * 0.007; x.lineJoin = 'round'; x.beginPath(); for (let k = 0; k <= N; k++) { const [a, b] = at(spots[k % N]); k ? x.lineTo(a, b) : x.moveTo(a, b); } x.stroke(); x.lineWidth = w * 0.004;
  for (let s = 0; s < 4; s++) { const a = at(spots[(s * N / 4 + N - 1) % N]), b = at(spots[HOME + s * 2]), c = at(spots[HOME + s * 2 + 1]); x.strokeStyle = COLORS[s]; x.lineWidth = w * 0.007; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.lineTo(...c); x.stroke(); }
  // little leaves in the four empty corners inside the clover
  for (let s = 0; s < 4; s++) { x.save(); x.translate(w / 2, w / 2); x.rotate(s * PI / 2 + PI / 4); x.strokeStyle = 'rgba(239,227,198,.42)'; x.lineWidth = w * 0.004; for (const [q, d] of [[0, 0.06], [0.5, 0.045], [-0.5, 0.045]]) { x.save(); x.translate(0, w * 0.27); x.rotate(q); x.beginPath(); x.moveTo(0, -w * d); x.quadraticCurveTo(w * 0.03, 0, 0, w * d * 0.6); x.quadraticCurveTo(-w * 0.03, 0, 0, -w * d); x.stroke(); x.restore(); } x.restore(); }
  // a rosette for a field: petals, a ring, its middle in the colour whose it is
  const field = (p, col, R) => { const [a, b] = at(p); x.fillStyle = cream; for (let i = 0; i < 10; i++) { const t = i / 10 * PI * 2; x.beginPath(); x.arc(a + Math.cos(t) * R * 0.82, b + Math.sin(t) * R * 0.82, R * 0.27, 0, 7); x.fill(); } x.beginPath(); x.arc(a, b, R * 0.86, 0, 7); x.fill(); x.fillStyle = col || '#d8c9a4'; x.beginPath(); x.arc(a, b, R * 0.66, 0, 7); x.fill(); x.strokeStyle = 'rgba(60,40,20,.35)'; x.lineWidth = R * 0.07; x.beginPath(); x.arc(a, b, R * 0.66, 0, 7); x.stroke(); };
  const R = 0.0205 * S; spots.forEach((p, k) => { const s = own(k); field(p, s >= 0 ? COLORS[s] : null, k < N && s >= 0 ? R * 1.12 : R); });
  // an arrow by every first field, the way they go
  for (let s = 0; s < 4; s++) { const k = s * N / 4, [a, b] = at(spots[k]), [c, d] = at(spots[k + 1]), t = Math.atan2(d - b, c - a); x.save(); x.translate(a, b); x.rotate(t); x.fillStyle = cream; x.beginPath(); x.moveTo(R * 0.5, 0); x.lineTo(-R * 0.3, R * 0.42); x.lineTo(-R * 0.3, -R * 0.42); x.fill(); x.restore(); }
  // the middle: a small house
  { const h = w * 0.03; x.save(); x.translate(w / 2, w / 2); x.fillStyle = dk; x.beginPath(); x.arc(0, 0, h * 1.5, 0, 7); x.fill(); x.fillStyle = cream; x.fillRect(-h * 0.62, -h * 0.15, h * 1.24, h * 0.95); x.fillStyle = '#c8372e'; x.beginPath(); x.moveTo(-h * 0.95, -h * 0.1); x.lineTo(0, -h * 0.98); x.lineTo(h * 0.95, -h * 0.1); x.fill(); x.fillStyle = '#6a4424'; x.fillRect(-h * 0.17, h * 0.22, h * 0.34, h * 0.58); x.restore(); }
}
// a turned wooden pawn, painted
export function pawn(p, s) { const c = [0x9c1c16, 0x1d4f8c, 0xb87a10, 0x246b30][s]; p.lathe([[0.0181, 0.0], [0.019, 0.005], [0.0135, 0.0131], [0.0085, 0.0263], [0.0105, 0.0352], [0.007, 0.037], [0.0112, 0.045], [0.01, 0.0544], [0.0045, 0.059], [0.0, 0.0595]], 10, { color: c, mat: 'lacquer', gloss: 0.75 }); }
