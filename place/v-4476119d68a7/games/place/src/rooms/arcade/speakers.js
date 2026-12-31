// THE TWO LOUDSPEAKERS of the pinball room (places.js SPEAKERS; `where`: another room's, rooms/sala): ordinary black boxes on a bracket, looking down a little, no wires. The big radio plays out of them as well (sound/radio.js `more`); here they only shake with it.
import { SPEAKERS } from './places.js';
const PI = Math.PI, W = 0.34, H = 0.52, D = 0.27, TILT = 0.2, OFF = 0.23, CONE = -0.085;
export function speakers(kit, where = SPEAKERS) {
  const p = kit.pile, L = where.map((q) => {
    const s = Math.sin(q.turn), c = Math.cos(q.turn), turn = (m) => { m.rotation.set(TILT, m.userData.base.ry, 0, 'YXZ'); return m; };
    p.at(q.x, q.y, q.z, q.turn); p.box(0.13, 0.2, 0.012, { z: 0.012, color: 0x1a1a1e, mat: 'metal' }); p.box(0.05, 0.05, 0.12, { z: 0.06, color: 0x1a1a1e, mat: 'metal' }); p.end();
    turn(kit.mover(q.x + s * OFF, q.y, q.z + c * OFF, q.turn, (b) => { b.box(W, H, D, { color: 0x26242a, mat: 'wood', fine: 0.3 }); b.box(W - 0.02, H - 0.02, 0.008, { z: D / 2 + 0.002, color: 0x121214, mat: 'paint' }); const z = D / 2 + 0.008;
      b.at(0, CONE, z); b.ring(0.132, 0.011, { color: 0xb4b8c0, mat: 'chrome' }, 5, 26); b.cyl(0.126, 0.126, 0.004, 22, { rx: PI / 2, color: 0x0c0c0e, mat: 'cloth' }); b.end(); b.at(0, 0.158, z); b.ring(0.056, 0.008, { color: 0xb4b8c0, mat: 'chrome' }, 5, 18); b.cyl(0.05, 0.05, 0.006, 16, { rx: PI / 2, color: 0x18181c, mat: 'cloth' }); b.ball(0.021, { z: 0.004, sz: 0.5, color: 0xc8ccd4, mat: 'metal' }, 9, 5); b.end();
      for (const x of [-1, 1]) for (const y of [-1, 1]) b.cyl(0.007, 0.007, 0.006, 6, { x: x * (W / 2 - 0.024), y: y * (H / 2 - 0.024), z, rx: PI / 2, color: 0x9aa0a8, mat: 'chrome' }); }));
    const f = D / 2 + 0.014, y = CONE * Math.cos(TILT) - f * Math.sin(TILT), out = CONE * Math.sin(TILT) + f * Math.cos(TILT) + OFF;   // (the middle of the big cone, tipped with its box)
    return turn(kit.mover(q.x + s * out, q.y + y, q.z + c * out, q.turn, (b) => { b.lathe([[0.112, 0.004], [0.1, 0.012], [0.04, 0.003], [0.034, 0.012], [0, 0.015]], 20, { rx: PI / 2, color: 0x3a3632, mat: 'cloth' }); b.ball(0.036, { z: 0.006, sz: 0.5, color: 0x8a8e96, mat: 'metal' }, 10, 6); }));
  });
  let T = 0;
  return { cones: L, frame(dt, radio) { T += dt; const on = radio && radio.face().mode === 'on' ? 0.5 + 0.5 * radio.vol / 6 : 0, d = on * (0.003 * Math.sin(T * 43) * (0.6 + 0.4 * Math.sin(T * 3.1)) + 0.007 * Math.max(0, Math.sin(T * 12.4)) ** 6); for (const m of L) { const h = m.userData.base; m.position.set(h.x + Math.sin(h.ry) * d * Math.cos(TILT), h.y - d * Math.sin(TILT), h.z + Math.cos(h.ry) * d * Math.cos(TILT)); } } };
}
