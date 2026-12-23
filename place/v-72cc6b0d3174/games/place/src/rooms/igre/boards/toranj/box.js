// TORANJ's box: a tall carton, its tower on the front, the name down its sides. It stands on the shelf, goes in two hands, lies beside the table while the tower is up (boxview.js).
export const BOX = { w: 0.17, h: 0.36, d: 0.14 };
const face = (x, w, h) => {
  x.fillStyle = '#1f4f4a'; x.fillRect(0, 0, w, h); x.fillStyle = '#f0c25a'; x.beginPath(); x.arc(w * 0.5, h * 0.56, w * 0.44, 0, 7); x.fill(); x.fillStyle = '#17403c'; x.fillRect(0, h * 0.93, w, h * 0.07);
  // a tower, a little crooked, one block on its way out
  const bw = w * 0.4, bh = h * 0.043; for (let k = 0; k < 14; k++) { const o = Math.sin(k * 1.9) * w * 0.012 + k * k * w * 0.0004, y = h * 0.89 - k * bh * 1.06, X = w * 0.3 + o; if (k % 2) { x.fillStyle = '#d9a45c'; x.fillRect(X, y, bw, bh); } else for (let i = 0; i < 3; i++) { if (k === 8 && i === 1) { x.fillStyle = '#17403c'; x.fillRect(X + bw / 3, y, bw / 3, bh); continue; } x.fillStyle = ['#c58a42', '#cf9750', '#bb7f3a'][(i + k) % 3]; x.fillRect(X + i * bw / 3 + 0.5, y, bw / 3 - 1, bh); } x.strokeStyle = 'rgba(60,30,8,.55)'; x.lineWidth = 1; x.strokeRect(X, y, bw, bh); }
  x.save(); x.translate(w * 0.79, h * 0.47); x.rotate(0.12); x.fillStyle = '#d9a45c'; x.fillRect(-w * 0.13, -bh / 2, w * 0.27, bh); x.strokeStyle = 'rgba(60,30,8,.6)'; x.strokeRect(-w * 0.13, -bh / 2, w * 0.27, bh); x.restore();
  x.fillStyle = '#c8402e'; x.fillRect(0, 0, w, h * 0.17); x.fillStyle = '#fff2d2'; x.font = `900 ${Math.round(w * 0.235)}px "Trebuchet MS", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TORANJ', w / 2, h * 0.09);
}, side = (x, w, h) => { x.fillStyle = '#1f4f4a'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8402e'; x.fillRect(0, 0, w, h * 0.17); x.save(); x.translate(w / 2, h * 0.56); x.rotate(-Math.PI / 2); x.fillStyle = '#f0c25a'; x.font = `900 ${Math.round(w * 0.42)}px "Trebuchet MS", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TORANJ', 0, 0); x.restore(); };
export function towerBox(p, art) {
  const { w, h, d } = BOX, F = art.pic('toranj-kutija', 96, 204, face), S = art.pic('toranj-strana', 64, 164, side), q = { mat: 'art', gloss: 0.35 }; p.box(w, h, d, { color: 0x1f4f4a, mat: 'paint', gloss: 0.3 }); p.box(w + 0.004, h * 0.2, d + 0.004, { y: h * 0.402, color: 0xc8402e, mat: 'paint', gloss: 0.3 });
  for (const s of [0, 1]) p.flat(w - 0.003, h - 0.003, { z: (s ? -1 : 1) * (d / 2 + 0.0028), ry: s ? Math.PI : 0, rect: F, ...q }); for (const s of [-1, 1]) p.flat(d - 0.003, h - 0.003, { x: s * (w / 2 + 0.0028), ry: s * Math.PI / 2, rect: S, ...q });
}
