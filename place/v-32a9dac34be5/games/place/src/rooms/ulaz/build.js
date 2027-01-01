// THE CLOAKROOM's look: the counter and what lies on it (its own metres: index.js COUNTER), coats on the walls, the red curtain, the lift, the light out of the pinball room.
import { bodyIdOf } from '../../../../mau-mau/src/view/custom.js';
import { doorFrame, litSign, poster, neon, pipe, hungLamp, box3 } from '../../kit/things.js';
import { uneven } from '../../kit/uneven-draw.js';
import { sub } from '../../kit/frame.js';
import { word } from '../../kit/art.js';
import { coats, coat } from '../../charm/coats.js';
import { hang } from '../../charm/sway.js';
import { air } from '../../charm/air.js';
import { roomAt } from '../../plan.js';
import { hallLight } from '../arcade/hall-light.js';
import { bigRadio } from './radio.js';
import { liftAt } from './lift.js';
import * as THREE from 'three';
import { OUT, COUNTER, ENDS, LIFT, on } from './index.js';
import { KLUB } from '../../map.js';
const PI = Math.PI;
export async function build(kit) {
  const p = kit.pile, r = kit.room, art = kit.art, D = r.doors, S = r.S.doors, ZD = KLUB ? D.desno : D.zavesa;   // (ZD: the door the red curtain hangs in)
  uneven(p, r, OUT, S, { floor: ['tile', 0x8a6a4c], wall: ['plaster', 0x8a5a34], dado: ['boards', 0x4a2a18, 1.05], ceil: ['plaster', 0x4a382c], rail: 0x2e1a10, skirt: 0x1c120c, cheek: ['wood', 0x4a2c1a] });
  const desk = KLUB && await import('./desk.js'); doorFrame(p, D.in, 0x4a2c1a); doorFrame(p, D.levo, 0x3a2a4a); doorFrame(p, ZD, 0x6a4a1e);
  { const cx = -2.45; p.at(COUNTER.x, 0, COUNTER.z, COUNTER.ry);
  // the counter
  p.at(cx, 0, 2.18); if (KLUB) desk.front(p, ENDS[0] - cx, ENDS[1] - cx); else {
  p.box(1.94, 0.98, 0.44, { x: 0.02, y: 0.49, color: 0x6a3a1e, mat: 'boards', fine: 0.25 }); p.box(2.04, 0.05, 0.54, { x: 0.02, y: 1.005, color: 0x8a4e28, mat: 'wood', gloss: 0.85, fine: 0.25 });
  p.box(0.86, 0.5, 0.02, { x: -0.5, y: 0.6, z: -0.222, ry: PI, color: 0x1a120c, mat: 'paint' }); for (let i = 0; i < 6; i++) { const c = [0xe04a3a, 0x3a8ae0, 0xffc23a, 0x4ac06a, 0xb04ae0, 0xf08a3a][i]; box3(p, -0.84 + i * 0.137, 0.42 + (i % 2) * 0, -0.235, 0.12, 0.17 + 0.03 * (i % 3), 0.02, c); box3(p, -0.84 + i * 0.137, 0.66, -0.235, 0.12, 0.17, 0.02, [0x3ac0a0, 0xffd23a, 0xe05a8a, 0x5a6ae0, 0xe8e0d0, 0xc03a2a][i]); }
  { const s = art.pic('igre', 256, 60, (x, w, h) => { x.fillStyle = '#e8b83a'; x.fillRect(0, 0, w, h); word(x, 'PRODAVNICA IGARA', w / 2, h * 0.52, h * 0.5, '#6a1420', { fit: w * 0.92 }); }); p.flat(0.86, 0.2, { x: 0.52, y: 0.72, z: -0.224, ry: PI, mat: 'art', rect: s, gloss: 0.4 }); }
  }
  // on it: the till, a bell, a radio, and (jar.js) the jar of weed
  p.at(-0.72, 1.03, 0.02, PI); p.box(0.34, 0.12, 0.3, { y: 0.06, color: 0x3a4a44, mat: 'metal' }); p.box(0.3, 0.14, 0.12, { y: 0.19, z: -0.06, rx: -0.2, color: 0x4a5e56, mat: 'metal' }); for (let i = 0; i < 12; i++) p.box(0.034, 0.02, 0.026, { x: -0.09 + (i % 4) * 0.055, y: 0.128, z: 0.0 + Math.floor(i / 4) * 0.042, color: i === 11 ? 0xe04a3a : 0xf0e8d8, mat: 'lacquer' }); p.end();
  p.at(-0.07, 1.03, -0.12); p.lathe([[0.05, 0], [0.05, 0.008], [0.044, 0.02], [0.034, 0.04], [0.012, 0.05], [0, 0.051]], 16, { color: 0xf0d070, mat: 'chrome' }); p.cyl(0.006, 0.006, 0.018, 6, { y: 0.058, color: 0xe8e8e8, mat: 'chrome' }); p.end();
  p.end();
  // a stool somebody pulled away from the counter
  p.at(-3.02, 0, 1.66); p.cyl(0.18, 0.17, 0.06, 16, { y: 0.6, color: 0xa82a30, mat: 'lacquer' }); p.cyl(0.182, 0.182, 0.014, 16, { y: 0.565, color: 0xd8dce4, mat: 'chrome' }); p.cyl(0.022, 0.022, 0.54, 8, { y: 0.29, color: 0xc8ccd4, mat: 'chrome' }); p.lathe([[0.17, 0], [0.165, 0.012], [0.05, 0.035], [0.022, 0.06]], 16, { color: 0xc8ccd4, mat: 'chrome' }); p.end();
  p.end();
  }
  await kit.breath(); p.at(COUNTER.x, 0, COUNTER.z, COUNTER.ry); const rad = bigRadio(sub(kit, COUNTER)); p.end();
  const table = KLUB ? desk.things(kit) : null;
  if (!KLUB) import('./jar.js').then((m) => { const g = m.jar(), c = Math.cos(r.yaw), s = Math.sin(r.yaw), [X, Z] = on(-2.13, 2.2); g.position.set(r.x + X * c + Z * s, r.y + 1.031, r.z - X * s + Z * c); g.rotation.y = r.yaw + COUNTER.ry; kit.group.add(g); }).catch((e) => console.warn('jar', e));
  // behind him: coats; and the house's name
  const C = [0x6a5e52, 0x8a4438, 0x4a6080, 0x8a7448, 0x5a7050, 0x6e4a6a, 0xa07a50, 0x4a4e5a], rail = (x, z, ry, n, gap = 0.135) => { p.at(x, 1.72, z, ry); p.box(n * gap + 0.1, 0.085, 0.022, { z: 0.011, color: 0x5a3018, mat: 'wood', gloss: 0.5, fine: 0.3 }); for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * gap; p.rod([X, 0, 0.02], [X, 0.012, 0.075], 0.0055, { color: 0xc89a48, mat: 'chrome', seg: 5 }); p.add(coat(), { x: X, y: 0.012, z: 0.004 + (i % 3) * 0.03, sy: 0.94 + 0.05 * ((i * 5) % 4), color: C[(i * 5 + n) % 8], mat: 'cloth', fine: 0 }); } p.end(); };
  if (!KLUB) rail(-2.448, 1.42, PI / 2, 9); rail(...(KLUB ? [-1.44, 3.469, Math.atan2(0.83, -1.4), 5] : [-1.76, 3.278, Math.atan2(0.83, -1.4), 7])); rail(2.05, 0.176, Math.atan2(-0.35, 0.7), 3, 0.15); const who = coats(kit, 2.396, 1.66, 2.44, -PI / 2, !KLUB);
  p.at(...(KLUB ? [2.39, 2.19, 1.35, -PI / 2] : [-2.44, 2.16, 1.6, PI / 2]));   // (with the club: over the left door, the one that leads there; his 1 Jan)
  neon(p, [[-0.85, -0.09, 0.02], [-0.9, 0, 0.02], [-0.85, 0.09, 0.02], [0.85, 0.09, 0.02], [0.9, 0, 0.02], [0.85, -0.09, 0.02]], 0x3ad8ff, { closed: true, n: 60, tension: 0.1, r: 0.007, pulse: 13 }); litSign(p, art, 'igraonica', 'IGRAONICA', 1.5, 0.15, '#ff5a9a', { px: 512, pulse: 13, size: 0.8, box: 0, glow: 0.3 }); p.end();
  // the lift: two steel leaves in the slanted wall, dark, a paper on them
  p.at(LIFT.x, 0, LIFT.z, LIFT.turn); { const st = { color: 0x6a6a70, mat: 'metal', gloss: 0.6, fine: 0.3 }; for (const s of [-1, 1]) { p.box(0.44, 2.0, 0.03, { x: s * 0.222, y: 1.0, z: 0.015, ...st }); p.box(0.07, 2.08, 0.05, { x: s * 0.485, y: 1.04, z: 0.025, color: 0x3a3a40, mat: 'metal' }); } p.box(1.04, 0.07, 0.05, { y: 2.045, z: 0.025, color: 0x3a3a40, mat: 'metal' }); p.box(0.42, 0.15, 0.02, { y: 2.17, z: 0.022, color: 0x141012, mat: 'metal' }); p.halo(0.8, 0.4, { y: 2.17, z: 0.05, color: 0xff5a20, bright: 0.12 }); p.box(0.05, 0.12, 0.012, { x: 0.545, y: 1.1, z: 0.01, color: 0x9a9a9a, mat: 'chrome' });
    p.at(0.02, 1.45, 0.034); poster(p, art, 'lift', 0.34, 0.24, (x, w, h) => { x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, w, h); word(x, 'LIFT', w / 2, h * 0.3, h * 0.26, '#1a1410', { fit: w * 0.8 }); word(x, 'NE RADI', w / 2, h * 0.68, h * 0.3, '#b0281e', { fit: w * 0.86 }); }, { rz: 0.04 }); p.end(); } p.end();
  // where the lift says it is (lift.js): red figures and an arrow, drawn when they change
  const lc = document.createElement('canvas'); lc.width = 160; lc.height = 56; const lx = lc.getContext('2d'), lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; lt.generateMipmaps = false; lt.minFilter = THREE.LinearFilter; let shown = '';
  const floors = new THREE.Mesh(new THREE.PlaneGeometry(0.37, 0.13), new THREE.MeshBasicMaterial({ map: lt })); { const c = Math.cos(r.yaw), s = Math.sin(r.yaw), X = LIFT.x + Math.sin(LIFT.turn) * 0.034, Z = LIFT.z + Math.cos(LIFT.turn) * 0.034; floors.position.set(r.x + X * c + Z * s, r.y + 2.17, r.z - X * s + Z * c); floors.rotation.y = r.yaw + LIFT.turn; kit.group.add(floors); }
  const indicate = (t) => { const q = liftAt(t), k = q.text + q.dir; if (k === shown) return; shown = k; lx.fillStyle = '#100404'; lx.fillRect(0, 0, 160, 56); word(lx, q.text, 92, 30, 46, '#ff5a2a', { fit: 118 }); if (q.dir) { lx.fillStyle = '#ffb02a'; lx.beginPath(); const y = 28 - q.dir * 14, b = 28 + q.dir * 12; lx.moveTo(24, y); lx.lineTo(40, b); lx.lineTo(8, b); lx.fill(); } lt.needsUpdate = true; };
  // light under the curtain from the other side
  p.at(...(KLUB ? [-2.45, 0, 1.8, -PI / 2] : [0.1, 0, 3.7])); p.box(1.62, 0.012, 0.014, { y: 0.008, z: -0.015, color: 0xff6a70, mat: 'glow', bright: 2.6, pulse: 16 }); p.halo(2.1, 0.95, { y: 0.02, z: -0.15, rx: -PI / 2, color: 0xff3050, bright: 0.5, pulse: 16 }); p.end();
  // the red curtain: two halves that hang shut and give way to whoever comes near
  const halves = [-1, 1].map((s) => { const m = kit.mover(...(KLUB ? [-2.49, 0, 1.8 + s * 0.86, -PI / 2] : [0.1 + s * 0.86, 0, 3.74, 0]), (q) => { for (let i = 0; i < 12; i++) { const x = -s * (0.035 + i * 0.075); q.tube([[x, 2.09, 0.02 * (i % 2 ? 1 : -1)], [x, 1.1, 0.03 * (i % 2 ? 1 : -1)], [x, 0.03, 0.035 * (i % 2 ? 1 : -1)]], 0.05, { color: i % 2 ? 0x9a1c28 : 0xb82a36, mat: 'cloth', n: 6, seg: 6 }); } }); kit.both(m, [r.id, ZD.to]); return m; }); let apart = 0, stir = 0, was = [];
  p.rod(...(KLUB ? [[-2.41, 2.13, 0.85], [-2.41, 2.13, 2.75]] : [[-0.85, 2.13, 3.66], [1.05, 2.13, 3.66]]), 0.016, { color: 0xc89a48, mat: 'chrome', seg: 8 });
  // lamps: one over the counter, a bulb by the lift
  { const [x, y, z] = KLUB ? [-1.25, 1.83, 2.7] : [-1.42, 1.83, 1.55], m = kit.mover(x, 2.35, z, 0, (q) => { q.at(0, y - 2.35, 0); hungLamp(q, 2.35 - y, { color: 0x8a2a20, r: 0.2, pulse: 8, beam: [0.7, 1.4, 0.03] }); q.end(); }); hang(m, { x: m.position.x, z: m.position.z, w: 4, damp: 0.24, max: 0.12 }); }
  p.at(0.95, 2.35, 2.55); p.cyl(0.05, 0.06, 0.05, 10, { y: -0.025, color: 0x2a2622, mat: 'metal' }); p.ball(0.045, { y: -0.12, sy: 1.25, color: 0xffd890, mat: 'glow', bright: 2.4, pulse: 8 }, 10, 8); p.halo(0.6, 0.6, { y: -0.12, color: 0xffb050, bright: 0.35, pulse: 8 }); p.end();
  pipe(p, [...(KLUB ? [[2.3, 2.42, 2.45], [2.3, 2.27, 2.55]] : [[2.3, 2.27, 0.4]]), [2.3, 2.27, 2.9], [1.5, 2.27, 3.6], [-1.0, 2.27, 3.6], [-2.35, 2.27, 2.8]], 0.035, 0x6a4030);
  p.box(0.95, 0.012, 0.6, { x: 0, y: 0.006, z: 0.42, color: 0x3a2a20, mat: 'carpet', gloss: 0 });
  const motes = air(kit, [{ k: 'moth', n: 1, at: KLUB ? [-1.21, 1.83, 2.65] : [-1.38, 1.83, 1.5], r: 0.15, size: 0.016, a: 0.55, color: 0xe8c898 }, ...(table ? [table.smoke] : [])]), spill = hallLight(kit, D.levo, 0xa060ff, 0.9), pulse = kit.pulse;
  // the red curtain gives way to whoever is close, and stirs when somebody goes past or through: by how far whoever is near it has moved. With the club behind it, it says how far it is open (house.js open: hanging shut, the club isn't drawn)
  const curtain = (dt, t) => {
    const G = kit.charm(); let near = 9; for (const q of G.pos || []) near = Math.min(near, Math.hypot(q.x - ZD.x, q.z - ZD.z)); const want = near < (KLUB ? 1.7 : 1.15) ? 1 : 0; apart += (want - apart) * (1 - Math.exp(-dt * (want ? 7 : 3))); for (const m of halves) m.scale.x = 1 - 0.74 * apart;
    const here = []; let moved = 0; for (const q of G.pos || []) { if (Math.hypot(q.x - ZD.x, q.z - ZD.z) > 2.2) continue; here.push([q.x, q.z]); let d = 9; for (const [x, z] of was) d = Math.min(d, Math.hypot(q.x - x, q.z - z)); if (d < 0.5) moved += d; } was = here; stir = Math.min(1, stir * Math.exp(-dt * 1.5) + moved * 1.4);
    const s = Math.sin(ZD.yaw), c = Math.cos(ZD.yaw); halves.forEach((m, i) => { const w = Math.sin(t * 7.3 + i * 2.4) * stir, b = m.userData.base; m.position.set(b.x + s * w * 0.045, b.y, b.z + c * w * 0.045); m.rotation.y = b.ry + Math.sin(t * 5.1 + i) * stir * 0.05; });
    if (KLUB) ZD.veil = apart > 0.02 || stir > 0.05 ? 1 : 0;
  };
  return {
    ...(KLUB ? { hear: curtain, tv: table.tv } : {}),   // (from inside the club too, where this room isn't seen)
    frame(dt, t) {
      const DR = kit.door(), G = kit.charm(), in_ = new Set(); for (const q of DR.people.values()) { const o = DR.me && q.id === DR.me.id ? kit.eye() : DR.at(q.id, 0), rm = o && roomAt(kit.H, o.x, o.z); if (rm && rm.room !== 'stairs') in_.add(bodyIdOf(q.person)); } for (const g of (kit.all().guests || { G: [] }).G) if (g.k !== 'come' && g.p) in_.add(g.p); who.frame(dt, in_, G.pos || []);
      curtain(dt, t);
      indicate(kit.door().now()); pulse[16] = 0.85 + 0.15 * Math.sin(t * 1.7) * Math.sin(t * 0.6) + stir * 0.5;
      rad.frame(dt); if (table) table.frame(dt, kit.state().radio.on); spill.frame(dt); motes.frame(t, 1); pulse[13] = 0.92 + 0.08 * Math.sin(t * 9) * Math.sin(t * 2.3); pulse[8] = 0.985 + 0.015 * Math.sin(t * 7.1);
    },
    on(use) { rad.on(use); if (table) table.on(use); },
  };
}
