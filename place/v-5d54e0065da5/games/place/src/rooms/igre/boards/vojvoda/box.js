// VOJVODA's box and the sheet on the table: the same world, painted small.
import { SIZE, LANDS } from './outline.js';
export const BOX = { w: 0.36, h: 0.27, d: 0.07 };
const C = ['#d8432c', '#3f7fe0', '#e8b82a', '#1fa377', '#b266d9', '#d98a3a', '#cfcabb', '#4fb3c4'];
export function world(x, X, Y, W) { const k = W / SIZE[0]; x.lineWidth = Math.max(0.6, k * 5); x.strokeStyle = '#10130f'; x.lineJoin = 'round'; for (const [r, P] of LANDS) { x.beginPath(); for (let i = 0; i < P.length; i += 2) x.lineTo(X + P[i] * k, Y + P[i + 1] * k); x.closePath(); x.fillStyle = C[r]; x.fill(); x.stroke(); } }
const sea = (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.62); g.addColorStop(0, '#2a6f7e'); g.addColorStop(1, '#12333f'); x.fillStyle = g; x.fillRect(0, 0, w, h); };
const lid = (x, w, h) => { sea(x, w, h); world(x, w * 0.02, h * 0.3, w * 0.96); x.fillStyle = '#17150f'; x.fillRect(0, 0, w, h * 0.27); x.fillStyle = '#d8b368'; x.fillRect(0, h * 0.262, w, h * 0.016); x.font = `900 ${Math.round(h * 0.2)}px "Trebuchet MS", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VOJVODA', w / 2, h * 0.14); };
export function warBox(p, art) { const { w, h, d } = BOX; p.box(w, h, d, { color: 0x17150f, mat: 'paint', gloss: 0.3 }); p.flat(w * 0.97, h * 0.96, { z: d / 2 + 0.0024, mat: 'art', rect: art.pic('vojvoda-kutija', 300, 224, lid), gloss: 0.4 }); }
export const SHEET = [0.76, 0.42];
export function sheet(p, art, top) { const [w, d] = SHEET; p.box(w + 0.03, 0.012, d + 0.03, { y: top + 0.007, color: 0x8a6428, mat: 'wood', gloss: 0.4 }); p.flat(w, d, { rx: -Math.PI / 2, y: top + 0.0165, mat: 'art', rect: art.pic('vojvoda-karta', 512, 283, (x, a, b) => { sea(x, a, b); world(x, 0, 0, a); }), gloss: 0.15, fine: 0.1 }); }
