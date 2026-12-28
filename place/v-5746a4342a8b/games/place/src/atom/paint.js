// The worlds in his eye drawn as tiles, in a worker of its own while he walks up to the ball (the cosy room's ball does it so: rooms/igre/kugla/paint.js draws one tile); where there is none, on the page, a tile a picture.
import { tile as draw } from '../rooms/igre/kugla/paint.js';
import { WORLDS, eye } from './worlds.js';
export function tile(c, N, C, k, was) { draw(c, N, C, k, was, WORLDS); }
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let job = 0; const wait = () => new Promise((go) => setTimeout(go, 0));
  self.onmessage = async ({ data: { C, N, id, his } }) => { job = id; Object.assign(eye, his); try { const cv = [0, 1].map(() => new OffscreenCanvas(N, N)), cx = cv.map((q) => q.getContext('2d', { willReadFrequently: true, alpha: false })); for (let k = 0; k < C.n; k++) { await wait(); if (job !== id) return; tile(cx[k & 1], N, C, k, k ? cv[1 - (k & 1)] : null); const b = await createImageBitmap(cv[k & 1]); self.postMessage({ id, k, b }, [b]); } } catch (e) { self.postMessage({ id, bad: String(e && e.stack || e) }); } };
}
