// The ball's tiles: the whole chain of worlds drawn once at every size, each tile twice as wide as the one before, so that at any moment of the zoom two of them make the picture and nothing is ever cut (zoom.js).
// Runs in a worker of its own while he walks about; where there is none, a tile at a time on the page.
import { WORLDS as OURS, rnd } from './worlds.js';
// one tile: k-th of the chain C on the canvas context c, N x N; was: the canvas of the tile before (its middle half is that one, smaller: so whatever two tiles both show is the same)
export function tile(c, N, C, k, was, WORLDS = OURS) {
  const H = C.H[k], R = C.R, corner = H * Math.SQRT2, last = R.length - 1; let top = 0, low = 0; while (top < last && R[top] * WORLDS[C.ids[top + 1]].round * 0.96 < corner) top++; if (was) while (low < top && R[low] * 1.06 < H * 0.49) low++;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#05040f'; c.fillRect(0, 0, N, N); c.setTransform(N / 2 / H, 0, 0, N / 2 / H, N / 2, N / 2);
  const draw = (i) => { const W = WORLDS[C.ids[i]], P = i && WORLDS[C.ids[i - 1]]; c.save(); c.scale(R[i], R[i]); c.save(); W.paint(c); c.restore(); if (i > low) { c.save(); W.mask(c, P); c.clip(); c.scale(1 / R[i], 1 / R[i]); draw(i - 1); c.restore(); } if (W.over) { c.save(); W.over(c, P); c.restore(); } c.restore(); };
  draw(top); if (was) { c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(was, 0, 0, N, N, N / 4, N / 4, N / 2, N / 2); }
}
// the smoke in the ball at rest: threads drawn out along slow whirls. Red: the threads themselves, green and blue: soft clouds that also push the threads about (zoom.js)
export function smoke(c, N) {
  const R = rnd(4242), S = N / 512, P = Array.from({ length: 7 }, () => [R() * N, R() * N, (R() < 0.5 ? -1 : 1) * (0.6 + R() * 0.8), (60 + R() * 110) * S]); c.fillStyle = '#000'; c.fillRect(0, 0, N, N); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i++) { const x = R() * N, y = R() * N, r = (40 + R() * 110) * S, g = c.createRadialGradient(x, y, 0, x, y, r), q = i % 2 ? '0,70,0' : '0,14,64'; g.addColorStop(0, `rgba(${q},.55)`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  const way = (x, y) => { let a = 0.35, b = 0.12; for (const [px, py, w, r] of P) { const dx = x - px, dy = y - py, k = w * Math.exp(-(dx * dx + dy * dy) / (r * r * 1.8)); a += -dy / r * k * 1.7; b += dx / r * k * 1.7; } const l = Math.hypot(a, b) || 1; return [a / l, b / l]; };
  for (let i = 0; i < 120; i++) { let x0 = R() * N, y0 = R() * N; const n = 7 + (R() * 9 | 0), off = (1.2 + R() * 3.6) * S, L = 26 + (R() * 34 | 0); for (let j = 0; j < n; j++) { let x = x0 + (j - n / 2) * off * (0.6 + R() * 0.5), y = y0 + (j - n / 2) * off * 0.8; c.strokeStyle = `rgba(255,0,0,${0.035 + R() * 0.1})`; c.lineWidth = (0.6 + R() ** 3 * 5) * S; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < L; q++) { const w = way(x, y); x += w[0] * 5 * S; y += w[1] * 5 * S; c.lineTo(x, y); } c.stroke(); } } c.globalCompositeOperation = 'source-over';
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let job = 0; const wait = () => new Promise((go) => setTimeout(go, 0));
  self.onmessage = async ({ data: { C, N, id, S } }) => { job = id; try { if (S) { const q = new OffscreenCanvas(S, S); smoke(q.getContext('2d', { willReadFrequently: true }), S); const b = await createImageBitmap(q); self.postMessage({ id, k: -1, b }, [b]); } const cv = [0, 1].map(() => new OffscreenCanvas(N, N)), cx = cv.map((q) => q.getContext('2d', { willReadFrequently: true, alpha: false })); for (let k = 0; k < C.n; k++) { await wait(); if (job !== id) return; const t0 = performance.now(); tile(cx[k & 1], N, C, k, k ? cv[1 - (k & 1)] : null); const b = await createImageBitmap(cv[k & 1]); self.postMessage({ id, k, b, ms: performance.now() - t0 }, [b]); } } catch (e) { self.postMessage({ id, bad: String(e && e.stack || e) }); } };
}
