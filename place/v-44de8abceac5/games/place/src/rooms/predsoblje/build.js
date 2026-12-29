// The lobby behind the curtain: what stood along the first room's far wall, in the same metres.
import * as THREE from 'three';
import { shell, doorFrame, litSign, poster, hungLamp } from '../../kit/things.js';
import { wanted } from '../../wanted.js';
import { hang } from '../../charm/sway.js';
import { roomAt } from '../../plan.js';
import { shelf } from './shelf.js';
const PI = Math.PI;
export async function build(kit) {
  const picture = wanted(() => kit.art.draw('p-trazi', (x, w, h) => picture.draw(x, w, h))), p = kit.pile, r = kit.room, art = kit.art, D = r.doors;
  shell(p, r, { floor: ['lino', 0xc09468], wall: ['plaster', 0xa8703e], dado: ['dado', 0x7a2030, 1.02], ceil: ['plaster', 0x5a4238], rail: 0x3a2014, skirt: 0x2a1812, cheek: ['wood', 0x5a3420] }); doorFrame(p, D.wc, 0x5a3420); doorFrame(p, D.in, 0x6a4a1e);
  const cols = [0xff5a3a, 0xffc23a, 0x3ad8a0, 0x4aa8ff, 0xff6ac0]; let k = 0; const garland = (pts) => { p.tube(pts, 0.004, { color: 0x14100c, mat: 'paint', n: pts.length * 6, seg: 3, tension: 0.5 }); const c = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), false, 'catmullrom', 0.5), n = Math.round(c.getLength() / 0.27); for (let i = 1; i < n; i++) { const q = c.getPointAt(i / n), cc = cols[k++ % 5], pu = 10 + (k % 3); p.cyl(0.008, 0.01, 0.022, 6, { x: q.x, y: q.y - 0.012, z: q.z, color: 0x1a1a1a, mat: 'paint' }); p.ball(0.019, { x: q.x, y: q.y - 0.04, z: q.z, sy: 1.3, color: cc, mat: 'glow', bright: 2.0, pulse: pu }, 6, 4); p.halo(0.17, 0.17, { x: q.x, y: q.y - 0.04, z: q.z, color: cc, bright: 0.42, pulse: pu }); } };
  // the way into the nook: an arch of the same bulbs, a curtain tied at each side
  garland([[-0.08, 0.5, 2.7], [-0.09, 1.4, 2.7], [-0.04, 2.1, 2.7], [0.5, 2.2, 2.7], [1.2, 2.17, 2.7], [1.9, 2.2, 2.7], [2.44, 2.1, 2.7], [2.49, 1.4, 2.7], [2.48, 0.5, 2.7]]);
  for (const s of [-1, 1]) { const x0 = 1.2 + s * 1.14; for (let i = 0; i < 6; i++) { const f = i / 5; p.tube([[x0 - s * f * 0.42, 2.1, 2.78], [x0 - s * f * 0.3, 1.6, 2.78 + 0.02 * (i % 2)], [x0 + s * 0.03 - s * f * 0.07, 1.12, 2.78], [x0 + s * 0.02 - s * f * 0.14, 0.6, 2.79], [x0 + s * 0.02 - s * f * 0.18, 0.05, 2.79]], 0.042, { color: i % 2 ? 0x9a2430 : 0xb02c38, mat: 'cloth', n: 10, seg: 5 }); } p.ring(0.09, 0.012, { x: x0 - s * 0.01, y: 1.12, z: 2.78, rx: PI / 2, sx: 0.9, color: 0xe0b04a, mat: 'cloth' }, 5, 14); }

  p.at(4.385, 2.23, 0.95, -PI / 2); litSign(p, art, 'wc', 'WC', 0.34, 0.2, '#ffe28a', { px: 120, pulse: 14, size: 0.7, glow: 0.2 }); p.end();
  p.at(1.2, 1.62, 0.355); poster(p, art, 'p-trazi', 0.48, 0.72, (x, w, h) => picture.draw(x, w, h), { px: 240, rz: -0.02 }); p.end();
  // a clock that is five minutes from closing, always
  p.at(2.97, 2.0, 2.745, PI); p.cyl(0.16, 0.16, 0.04, 22, { z: 0.02, rx: PI / 2, color: 0xc83a2a, mat: 'lacquer' }); p.cyl(0.14, 0.14, 0.004, 22, { z: 0.042, rx: PI / 2, color: 0xfff6e0, mat: 'paint' }); for (let i = 0; i < 12; i++) { const a = i / 6 * PI; p.box(0.008, 0.022, 0.003, { x: Math.sin(a) * 0.12, y: Math.cos(a) * 0.12, z: 0.045, rz: -a, color: 0x1a1a1a, mat: 'paint' }); } p.box(0.012, 0.075, 0.003, { x: -0.004, y: 0.035, z: 0.047, rz: 0.04, color: 0x1a1a1a, mat: 'paint' }); p.box(0.008, 0.11, 0.003, { x: -0.028, y: 0.047, z: 0.049, rz: 0.52, color: 0x1a1a1a, mat: 'paint' }); p.end();
  p.cyl(0.13, 0.1, 0.34, 12, { x: 2.97, y: 0.17, z: 2.59, color: 0x3a4a44, mat: 'metal' });
  [[2.9, 1.0], [0.1, 1.35]].forEach(([x, z], i) => { const m = kit.mover(x, 2.4, z, 0, (q) => { q.at(0, -0.51, 0); hungLamp(q, 0.51, { color: 0x8a2a20, r: 0.2, pulse: 8, beam: [0.7, 1.4, 0.03] }); q.end(); }); hang(m, { x: m.position.x, z: m.position.z, w: 3.9 + i * 0.2, damp: 0.24, max: 0.15 }); });
  await kit.breath(); const bookcase = D.gore.to ? shelf(kit, D.gore) : null, D0 = D.gore, pulse = kit.pulse;
  let shelfT = 0; if (bookcase) D0.D.view = (dt) => { const D = kit.door(), up = kit.live(D0.to); shelfT += dt; bookcase.frame(dt, shelfT, D0.D, up && up.ready && up.view, [...D.people.values()].some((q) => { const o = D.me && q.id === D.me.id ? null : D.at(q.id, 0), rm = o && roomAt(kit.H, o.x, o.z); return rm && rm.id === D0.to; })); };   // (asked every frame, this room drawn or not: rooms/arcade/gore.js Gate)
  return {
    local: { wanted: (o) => picture.open(o) },
    frame(dt, t) { for (let i = 0; i < 3; i++) pulse[10 + i] = 0.55 + 0.45 * Math.max(0, Math.sin(t * 1.6 + i * 2.1)); pulse[8] = 0.985 + 0.015 * Math.sin(t * 7.1); pulse[14] = 0.8 + 0.2 * Math.sin(t * 2.7) * Math.sin(t * 1.1); },
  };
}
