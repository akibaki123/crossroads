import { shell, doorFrame, litSign, poster, neon, pipe } from '../../kit/things.js';
import { word } from '../../kit/art.js';
import { pane } from '../../charm/street.js';
import { hang, push } from '../../charm/sway.js';
export function build(kit) {
  const p = kit.pile, r = kit.room, art = kit.art, PI = Math.PI;
  shell(p, r, { floor: ['concrete', 0x8a7a6c], steps: ['concrete', 0x94867a], nose: 0xb89a50, wall: ['plaster', 0xa88a72], dado: ['dado', 0x23504e, 1.15], ceil: ['plaster', 0x6a5a50], rail: 0x3a2418, fine: 0.2 });
  doorFrame(p, r.doors.street, 0x2a2a2c, { mat: 'metal' }); doorFrame(p, r.doors.down, 0x4a2c1a);
  // the street door: wired glass, the night and the snow behind it (charm/street.js); a car's lights come in through it and go down the wall
  const st = r.S.doors.street, out = pane(kit, 0, (st.y ?? 1.53) + 1.12, -3.898, 0, 0.75, 1.55);
  p.at(0, st.y ?? 1.53, -3.9); for (const s of [-1, 1]) p.box(0.1, 2.05, 0.04, { x: s * 0.425, y: 1.025, z: 0.01, color: 0x24463e, mat: 'metal' }); p.box(0.95, 0.35, 0.04, { y: 0.175, z: 0.01, color: 0x24463e, mat: 'metal' }); p.box(0.95, 0.16, 0.04, { y: 1.97, z: 0.01, color: 0x24463e, mat: 'metal' }); p.box(0.7, 0.035, 0.03, { y: 1.0, z: 0.05, color: 0xd8b060, mat: 'chrome' }); p.end();
  p.box(0.95, 0.012, 0.55, { y: 1.536, z: -3.5, color: 0x3a2a20, mat: 'carpet' });
  // the arrow down
  p.at(0.735, 2.62, -1.5, -PI / 2); neon(p, [[-0.42, 0.24, 0.03], [0.02, 0.24, 0.03], [0.3, 0.05, 0.03], [0.3, -0.24, 0.03]], 0xff3a5a, { pulse: 2, n: 24, tension: 0.4 }); neon(p, [[0.17, -0.12, 0.03], [0.3, -0.26, 0.03], [0.43, -0.12, 0.03]], 0xff3a5a, { pulse: 2, tension: 0.02 });
  p.at(-0.1, -0.02, 0.0); litSign(p, art, 'igre-dole', 'IGRE', 0.52, 0.2, '#ffd86a', { px: 200, box: 0, size: 0.78, back: '#1a0a0c', glow: 0.08, bright: 0.4, pulse: 3 }); p.end();
  p.halo(1.6, 1.3, { z: 0.02, color: 0xff3a5a, bright: 0.34, pulse: 2 }); p.end();
  // posters going down the wall, a handrail, a bulb in a cage, a meter box
  const P = (name, x, y, z, w, h, d, rz) => { p.at(-0.745, y, z, PI / 2); poster(p, art, name, w, h, d, { rz }); p.end(); };
  P('p-vreme', 0, 2.55, -2.25, 0.46, 0.4, (x, w, h) => { x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8302a'; x.fillRect(0, 0, w, h * 0.42); word(x, 'RADNO VREME', w / 2, h * 0.22, h * 0.19, '#fff', { fit: w * 0.86 }); word(x, '00–24', w / 2, h * 0.71, h * 0.36, '#2a2018', { fit: w * 0.84 }); }, 0.02);
  P('p-turnir', 0, 1.92, -1.25, 0.5, 0.68, (x, w, h) => { x.fillStyle = '#1c2a5a'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd23a'; x.fillRect(0, h * 0.07, w, h * 0.4); word(x, 'MAU MAU', w / 2, h * 0.18, h * 0.15, '#c8302a', { fit: w * 0.88 }); word(x, 'TURNIR', w / 2, h * 0.36, h * 0.17, '#1c2a5a', { fit: w * 0.88 }); word(x, 'PETAK 21h', w / 2, h * 0.59, h * 0.1, '#fff', { fit: w * 0.8 }); word(x, 'ulaz 1000 din', w / 2, h * 0.73, h * 0.075, '#fff', { fit: w * 0.8 }); word(x, 'prvi nosi sve', w / 2, h * 0.86, h * 0.075, '#ffd23a', { fit: w * 0.8 }); }, -0.03);
  for (const q of [[1.53, -3.0, 0.9, -2.6], [0.9, -2.6, 0.0, 0.0]]) void q;
  p.rod([0.68, 2.42, -2.7], [0.68, 0.9, 0], 0.02, { color: 0xc89a48, mat: 'chrome', seg: 8 }); for (const t of [0.06, 0.5, 0.94]) p.rod([0.68, 2.42 - 1.52 * t, -2.7 + 2.7 * t], [0.75, 2.36 - 1.52 * t, -2.7 + 2.7 * t], 0.009, { color: 0x8a6a30, mat: 'metal' });
  p.at(0, 2.3, 0.35); p.cyl(0.05, 0.06, 0.05, 10, { y: -0.025, color: 0x2a2622, mat: 'metal' }); p.ball(0.045, { y: -0.12, sy: 1.25, color: 0xffd890, mat: 'glow', bright: 2.6, pulse: 1 }, 10, 8); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; p.tube([[Math.cos(a) * 0.05, -0.04, Math.sin(a) * 0.05], [Math.cos(a) * 0.075, -0.13, Math.sin(a) * 0.075], [0, -0.215, 0]], 0.004, { color: 0x2a2622, mat: 'metal', n: 8, seg: 4 }); } p.halo(0.7, 0.7, { y: -0.12, color: 0xffb050, bright: 0.4, pulse: 1 }); p.halo(0.7, 0.7, { y: -0.12, ry: PI / 2, color: 0xffb050, bright: 0.4, pulse: 1 }); p.end();
  pipe(p, [[-0.68, 3.68, -3.8], [-0.68, 3.68, -0.1], [-0.68, 2.22, -0.05], [-0.68, 2.22, 0.95]], 0.035, 0x7a4a34);
  // a curtain of beads at the bottom: strings that hang at the sides (someone tied them back)
  const cy = Math.cos(r.yaw), sy = Math.sin(r.yaw), W = (x, z) => [r.x + x * cy + z * sy, r.z - x * sy + z * cy], beads = [-1, 1].map((s) => { const m = kit.mover(0, 1.99, 1.08, 0, (q) => { for (let k = 0; k < 9; k++) { const x = s * (0.55 - k * 0.012), x2 = s * (0.56 - k * 0.002), z = -0.012 * (k % 3); q.tube([[s * (0.56 - k * 0.055), 0, z], [x, -0.54, z], [x2, -0.87, z], [s * (0.55 - k * 0.014), -1.44, z], [s * (0.56 - k * 0.018), -1.87, z]], 0.0075, { color: [0xff7a3a, 0xffd23a, 0x3ac0a0, 0xe04a6a][k % 4], mat: 'lacquer', n: 14, seg: 4 }); } }), [x, z] = W(0, 1.08); return hang(m, { x, z, w: 4.6 + s * 0.3, damp: 0.7, max: 0.075, k: 0.4 }); });   // (they swing when somebody goes through)
  const pulse = kit.pulse; const U = kit.mat.uniforms.uFire.value, U0 = W(0, -4.3); kit.mat.uniforms.uFireC.value.set(1.0, 0.94, 0.8); let n = null, there = 0; return { frame(dt, t) { const D = kit.door(), o = out.frame(D ? D.now() : t, t); if (o.car.k > 0.02 && n !== o.car.n) { n = o.car.n; kit.charm().snd.car(...U0); } { const [x, z] = W(o.car.x * 2.6, -4.6); U.set(x, r.y + 2.75, z, o.car.k * 5.5); }
    { const [x, z] = W(0, 1.08); let k = 0; for (const q of kit.charm().pos || []) if (Math.hypot(q.x - x, q.z - z) < 0.55) k++; if (k > there) for (const [i, b] of beads.entries()) push(b, (i ? 0.13 : -0.17) + 0.1 * (Math.random() - 0.5), 0.14 * (Math.random() - 0.5)); there = k; }
    pulse[2] = 0.86 + 0.14 * Math.sin(t * 3) - (Math.sin(t * 0.7) > 0.985 ? 0.6 : 0); pulse[3] = Math.sin(t * 2.2) > -0.3 ? 1 : 0.25; pulse[1] = 0.97 + 0.03 * Math.sin(t * 11) * Math.sin(t * 3.7); } };
}
