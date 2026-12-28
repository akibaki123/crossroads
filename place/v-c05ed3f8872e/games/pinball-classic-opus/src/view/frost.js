// THE ICE TAKES THE TABLE (a billion without the heart, rules.js iceTakes): frost creeps in over the glass from its edges, a lump of ice closes round every ball, and at the end it all cracks.
import * as THREE from 'three';
import * as T from '../table.js';
import { ico } from './kit.js';
const W = 960, H = 540, cv = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
const rnd = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
// how deep in from the edge a point lies, 0 at the edge, 1 in the middle
const deep = (x, y) => Math.min(1, Math.min(x / W, 1 - x / W) * 2.6, Math.min(y / H, 1 - y / H) * 3.4);
function ferns() { // feathers of ice growing inwards, thick at the edge and gone before the middle
  const [c, g] = cv(), r = rnd(41); g.lineCap = 'round';
  { const G = g.createRadialGradient(W / 2, H * 0.52, H * 0.42, W / 2, H * 0.52, W * 0.6); G.addColorStop(0, 'rgba(170,225,255,0)'); G.addColorStop(0.45, 'rgba(180,228,255,.28)'); G.addColorStop(1, 'rgba(226,246,255,.86)'); g.fillStyle = G; g.fillRect(0, 0, W, H); }
  const arm = (x, y, a, len, w, lv) => { const n = Math.ceil(len / 7); for (let i = 0; i < n; i++) { const nx = x + Math.cos(a) * 7, ny = y + Math.sin(a) * 7, k = 1 - i / n; a += (r() - 0.5) * 0.16; g.strokeStyle = `rgba(238,250,255,${(0.16 + 0.5 * k) * (1 - 0.72 * deep(nx, ny))})`; g.lineWidth = Math.max(0.5, w * k); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; if (lv && i % 2) for (const s of [-1, 1]) arm(x, y, a + s * (0.85 + r() * 0.25), len * 0.3 * k * (0.6 + r() * 0.6), w * 0.5, lv - 1); } };
  for (let i = 0; i < 78; i++) { const q = r() * 2 * (W + H), [x, y] = q < W ? [q, 0] : q < W + H ? [W, q - W] : q < 2 * W + H ? [q - W - H, H] : [0, q - 2 * W - H]; arm(x, y, Math.atan2(H / 2 - y, W / 2 - x) + (r() - 0.5) * 1.1, 70 + r() * 130, 2.6, 2); }
  return c;
}
function cracks() { // three blows: jagged splits that fork and thin out, a crushed white spot under each; no rings, or it reads as a spider's web
  const [c, g] = cv(), r = rnd(23); g.lineJoin = 'miter';
  const split = (x, y, a, len, w, lv) => { const L = [], R = []; let d = 0; const kids = []; while (d < len) { const k = 1 - d / len, h = w * k * (0.6 + 0.8 * r()); L.push([x - Math.sin(a) * h, y + Math.cos(a) * h]); R.unshift([x + Math.sin(a) * h, y - Math.cos(a) * h]); const q = 22 + r() * 62; x += Math.cos(a) * q; y += Math.sin(a) * q; d += q; if (lv && r() < 0.24) kids.push([x, y, a + (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.6), len * k * (0.35 + r() * 0.4), w * k * 0.7, lv - 1]); a += (r() - 0.5) * (r() < 0.2 ? 0.9 : 0.16); } L.push([x, y]);
    const P = [...L, ...R], poly = (o) => { g.beginPath(); P.forEach(([u, v], n) => (n ? g.lineTo(u + o, v + o) : g.moveTo(u + o, v + o))); g.closePath(); }; g.fillStyle = 'rgba(6,30,74,.5)'; poly(2); g.fill(); g.fillStyle = 'rgba(248,254,255,.95)'; poly(0); g.fill(); g.strokeStyle = 'rgba(210,240,255,.7)'; g.lineWidth = 0.8; g.stroke(); for (const q of kids) split(...q); };
  for (const [cx, cy, n, len, w] of [[W * 0.57, H * 0.5, 8, 680, 3.2], [W * 0.27, H * 0.74, 5, 330, 2.2], [W * 0.8, H * 0.2, 4, 260, 2]]) { const G = g.createRadialGradient(cx, cy, 0, cx, cy, 46); G.addColorStop(0, 'rgba(245,253,255,.75)'); G.addColorStop(1, 'rgba(220,245,255,0)'); g.fillStyle = G; g.fillRect(cx - 50, cy - 50, 100, 100); const o = r() * 6.28; for (let i = 0; i < n; i++) split(cx, cy, o + (i + (r() - 0.5) * 0.7) / n * 6.283, len * (0.6 + r() * 0.7), w, 2); }
  return c;
}
export function buildFrost(scene, n) {
  const box = document.createElement('div'); box.id = 'frost'; box.style.cssText = 'position:fixed;inset:0;pointer-events:none;display:none;'; const lay = (c) => { c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;'; box.appendChild(c); return c; }, F = lay(ferns()), X = lay(cracks()); document.getElementById('vig').after(box); // (under the score, over the table)
  const m = new THREE.MeshStandardMaterial({ color: '#8fdcff', roughness: 0.1, flatShading: true, transparent: true, opacity: 0.5, emissive: '#1f8fe8', emissiveIntensity: 0.35, depthWrite: false }), G = ico(1), lumps = Array.from({ length: n }, (_, i) => { const q = new THREE.Mesh(G, m); q.rotation.set(i * 1.3, i * 2.1, i * 0.7); q.visible = false; q.renderOrder = 10; scene.add(q); return q; });
  let k = 0;
  return { lumps, get k() { return k; },
    // f: the ice's clock, or null; balls: the balls as drawn
    tick(dt, f, balls) {
      if (!f && k <= 0) return; k = f ? Math.min(1, k + dt / 0.9) : Math.max(0, k - dt / 0.45); const on = k > 0; box.style.display = on ? 'block' : 'none';
      if (f) { const e = 1 - (1 - k) ** 2, at = 118 - 92 * e; F.style.webkitMaskImage = F.style.maskImage = k < 1 ? `radial-gradient(ellipse at 50% 52%, transparent ${at.toFixed(1)}%, #000 ${(at + 22).toFixed(1)}%)` : 'none'; const c = f.t - T.FROST.crack; X.style.opacity = c >= 0 ? 1 : 0; if (c >= 0) { const s = 0.18 + 0.82 * Math.min(1, c / 0.22); X.style.clipPath = `circle(${(s * 90).toFixed(1)}% at 57% 50%)`; } box.style.opacity = 1; } else box.style.opacity = k;
      lumps.forEach((q, i) => { const b = balls[i]; q.visible = !!f && !!b && b.visible; if (!q.visible) return; q.position.copy(b.position); q.scale.setScalar(T.R * (0.9 + 1.25 * Math.min(1, f.t / 0.35))); });
    } };
}
