// The casino: a red and gold front standing out of the rock with a golden dome, a tiled terrace with four steps, and behind
// the door one bent hall with marble, damask walls, columns and a chandelier under the dome.
import { rest } from '../core/breath.js';
import { TR, G0, HALL, DOME, TERRACE, sdPoly, TAU, rng, circle } from './lib.js';
import { pot, palm, blades } from './dress.js';
import { terraces, hallCosy } from './cosy.js';

const RED = '#a92436', DARKRED = '#5c1428', GOLD = '#f0bc48', CREAM = '#f4e4c4', WOOD = '#4a2418';
const F = TR + 0.05;

export async function buildCasino(c) {
  const P = c.pile('casino'), H = c.pile('hall');   // (the hall is a pile of its own: index.js leaves it out while nobody can see in)
  terrace(c, P); await rest(); front(c, P); await rest(); dome(c, P, H); await rest(); hall(c, H); await rest(); terraces(c, P); await rest(); hallCosy(c, H);
}

function terrace(c, P) {
  P.slab(TERRACE, TR, TR - 0.2, '#d8b48c', { m: 'marble', fine: 2.4 });
  c.col.floor(TERRACE, TR);
  for (let i = 0; i < TERRACE.length - 1; i++) {   // the terrace's face in dressed stone, a balustrade along its front
    const a = TERRACE[i], b = TERRACE[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (i === 0 || i === TERRACE.length - 2) continue;
    const n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], out = sdPoly(TERRACE, mx + n[0] * 0.3, mz + n[1] * 0.3) > 0 ? 1 : -1;
    P.box(l + 0.1, TR - 1.45, 0.3, '#b08a80', mx + n[0] * out * 0.1, 1.15, mz + n[1] * out * 0.1, { ry: yaw, m: 'blocks', fine: 1.5 }).box(l + 0.2, 0.2, 0.5, CREAM, mx + n[0] * out * 0.08, TR - 0.19, mz + n[1] * out * 0.08, { ry: yaw });
    if (mx > -4 && mx < 10) continue;   // the steps
    const ix = -n[0] * out * 0.3, iz = -n[1] * out * 0.3;
    P.box(l, 0.18, 0.4, CREAM, mx + ix, TR + 1.05, mz + iz, { ry: yaw });
    for (let k = 0.3; k < l; k += 0.55) { const x = a[0] + (b[0] - a[0]) * k / l + ix, z = a[1] + (b[1] - a[1]) * k / l + iz; P.cyl(0.07, 0.12, 1.05, CREAM, x, TR, z, {}, 6); }
    c.col.wall([a[0] + ix, a[1] + iz], [b[0] + ix, b[1] + iz], 0.4, TR, TR + 1.5);
    P.box(0.55, 1.4, 0.55, CREAM, b[0] + ix, TR, b[1] + iz, { ry: yaw }).ico(0.34, GOLD, b[0] + ix, TR + 1.68, b[1] + iz, { m: 'metal' }, 1);
  }
  for (let i = 0; i < 4; i++) {   // the steps: each lower and further out
    const s = [[-4 - i * 0.35, -6], [-4 - i * 0.35, -4.45 + i * 0.6], [3, -3.85 + i * 0.66], [10 + i * 0.35, -4.3 + i * 0.6], [10 + i * 0.35, -6]], y = TR - 0.3 * (i + 1) + 0.02;
    P.slab(s, y, 0.34, i % 2 ? '#e8d8bc' : '#cdae90', { m: 'blocks', fine: 3 }); c.col.floor(s, y);
  }
}

function front(c, P) {
  const front = HALL.slice(0, 9), all = [P.s.idx.length, P.g.idx.length];
  for (let i = 0; i < 8; i++) {
    const a = front[i], b = front[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const door = i === 4;
    let n = [Math.sin(yaw), Math.cos(yaw)]; if (sdPoly(HALL, mx + n[0], mz + n[1]) < 0) n = [-n[0], -n[1]];
    const face = Math.atan2(n[0], n[1]), y = door ? TR + 5.4 : TR, h = door ? 4.1 : 9.5;
    P.box(l + 0.4, h, 0.5, RED, mx, y, mz, { ry: yaw, m: 'plaster', fine: 1.2 });
    P.box(l + 0.6, 0.42, 0.95, GOLD, mx, TR + 9.45, mz, { ry: yaw, m: 'metal' }).box(l + 0.55, 0.16, 1.2, CREAM, mx, TR + 9.87, mz, { ry: yaw }).box(l + 0.5, 0.28, 0.72, GOLD, mx, TR + 4.95, mz, { ry: yaw, m: 'metal' });
    for (let k = 0.5; k < l - 0.2; k += 0.62) P.box(0.3, 0.3, 0.3, CREAM, a[0] + (b[0] - a[0]) * k / l + n[0] * 0.45, TR + 9.15, a[1] + (b[1] - a[1]) * k / l + n[1] * 0.45, { ry: yaw });
    // a balustrade with urns on the roof line
    P.box(l + 0.3, 0.18, 0.34, CREAM, mx, TR + 10.95, mz, { ry: yaw });
    for (let k = 0.4; k < l; k += 0.66) P.cyl(0.07, 0.13, 0.92, CREAM, a[0] + (b[0] - a[0]) * k / l, TR + 10.03, a[1] + (b[1] - a[1]) * k / l, {}, 6);
    for (const [e, k] of [[a, 0]]) { P.cyl(0.52, 0.56, 9.5, CREAM, e[0] + n[0] * 0.15, TR, e[1] + n[1] * 0.15, { m: 'stone', hs: 6 }, 12).cyl(0.75, 0.62, 0.45, GOLD, e[0] + n[0] * 0.15, TR + 8.9, e[1] + n[1] * 0.15, { m: 'metal' }, 10).cyl(0.62, 0.75, 0.55, '#8a6a70', e[0] + n[0] * 0.15, TR, e[1] + n[1] * 0.15, { m: 'blocks' }, 10).ico(0.4, GOLD, e[0], TR + 11.55, e[1], { m: 'metal' }, 1); }
    if (!door) {
      P.box(l + 0.2, 0.9, 0.66, '#8a6a70', mx, TR, mz, { ry: yaw, m: 'blocks', fine: 1.2 });
      c.col.wall(a, b, 0.7, -2, TR + 10);
      const nw = l > 7.5 ? 2 : 1, wm = Math.min(1.9, l / nw - 2);
      for (let k = 0; k < nw; k++) {
        const t = (k + 0.5) / nw, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        if (wm < 0.8) continue;
        P.at(x, TR, z, face).at(0, 0, 0.26);
        for (const [yy, hh, arch] of [[1.3, 2.5, true], [5.9, 2.1, true]]) {
          P.box(wm + 0.5, hh + 0.2, 0.14, GOLD, 0, yy - 0.1, 0, { m: 'metal' }).box(wm, hh, 0.04, '#2a0c14', 0, yy, 0.07); c.pane(P, 0, yy + hh / 2, 0.121, wm, hh, { kind: 3, seed: i * 5 + k * 3 + yy });
          P.cyl(wm / 2 + 0.25, wm / 2 + 0.25, 0.14, GOLD, 0, yy + hh - 0.02, 0, { rx: Math.PI / 2, m: 'metal' }, 18).cyl(wm / 2, wm / 2, 0.06, '#ffd27a', 0, yy + hh - 0.02, 0.085, { rx: Math.PI / 2, glow: true }, 18);
          for (const s of [-1, 1]) P.box(wm * 0.15, hh * 0.96, 0.04, '#b0303c', s * wm * 0.42, yy, 0.145, { k: 0.9 }).box(0.06, hh + wm / 2, 0.05, '#7a4a20', s * wm * 0.16, yy, 0.16);
          P.box(wm, 0.07, 0.05, '#7a4a20', 0, yy + hh, 0.165).box(wm + 0.7, 0.16, 0.4, CREAM, 0, yy - 0.28, 0.1);
        }
        const p = P.world(0, 3, 1.1), q = P.world(0, 0, 1.7); c.lamp(p.x, p.y, p.z, '#ffbc68', 0.5, 8); c.pool(q.x, TR + 0.01, q.z, '#ffcf98', 2.3, 0.35);
        P.end().end();
      }
    }
  }
  cutHall(P, all);   // (nothing of the front's columns stands out of the hall's walls)
  // the door's frame and drapes
  for (const s of [-1, 1]) { const x = 3 + s * 2.72; P.box(0.45, 5.5, 0.9, CREAM, x + s * 0.12, TR, -11.7, { m: 'plaster', hs: 4 }); for (let i = 0; i < 4; i++) P.cyl(0.2 - i * 0.015, 0.24 - i * 0.015, 5.2, i % 2 ? '#c8283c' : '#94182c', 3 + s * (2.4 - i * 0.28), TR + 0.05, -11.7 + (i % 2) * 0.12, {}, 7); P.torus(0.3, 0.07, GOLD, 3 + s * 2.1, TR + 2.2, -11.45, {}, 4, 10); c.col.circle(3 + s * 2.6, -11.7, 0.6); }
  P.box(5.8, 0.7, 0.8, GOLD, 3, TR + 5.15, -11.7, { m: 'metal' });
  // the porch: four columns, a flat roof with bulbs all round, and the name over it
  for (const x of [-2.9, -0.3, 6.3, 8.9]) {
    P.box(0.85, 0.35, 0.85, '#8a6a70', x, TR, -9.3, { m: 'blocks' }).cyl(0.27, 0.34, 4.65, CREAM, x, TR + 0.3, -9.3, { m: 'stone', hs: 4 }, 14).cyl(0.46, 0.3, 0.34, GOLD, x, TR + 4.8, -9.3, { m: 'metal' }, 10);
    c.col.circle(x, -9.3, 0.45);
  }
  P.box(13, 0.5, 3.4, DARKRED, 3, TR + 5.12, -10.2, { m: 'plaster', fine: 1.2 }).box(13.3, 0.2, 3.6, GOLD, 3, TR + 5.62, -10.2, { m: 'metal' }).box(13.2, 0.1, 3.55, GOLD, 3, TR + 5.05, -10.2, { m: 'metal' });
  for (let i = 0; i < 22; i++) P.ico(0.13, '#fff0a8', -3.3 + i * 0.6, TR + 5.35, -8.45, { glow: true, pulse: 2 });
  for (let i = 0; i < 6; i++) { P.ico(0.13, '#fff0a8', -3.55, TR + 5.35, -8.9 - i * 0.5, { glow: true, pulse: 2 }).ico(0.13, '#fff0a8', 9.55, TR + 5.35, -8.9 - i * 0.5, { glow: true, pulse: 2 }); }
  for (let x = -1; x <= 7; x += 4) { P.cyl(0.25, 0.35, 0.18, '#fff0c8', x, TR + 4.88, -10.2, { glow: true }, 8); c.lamp(x, TR + 4.4, -10.2, '#ffd090', 0.75, 9); c.halo(x, TR + 4.8, -10.2, '#ffc070', 1.6, 0.5); c.beam(x, TR + 0.1, TR + 4.8, -10.2, '#ffb060', 1.5, 0.28, 0.11); }
  P.box(9.6, 2.4, 0.3, GOLD, 3, TR + 6.05, -9.9, { m: 'metal' }).box(9.2, 2.05, 0.1, '#3a0d1c', 3, TR + 6.22, -9.72);
  c.sign('CASINO', P, 3, TR + 7.25, -9.64, 0, 8.8, 1.85, { fg: '#ffe684', bg: '#4a0e22', font: 'Georgia', glow: true });
  for (let i = 0; i <= 26; i++) { P.ico(0.11, '#ffe27a', 3 - 4.65 + i * 9.3 / 26, TR + 8.34, -9.7, { glow: true, pulse: 2 }); }
  for (let i = 1; i < 6; i++) for (const s of [-1, 1]) P.ico(0.11, '#ffe27a', 3 + s * 4.7, TR + 6.1 + i * 0.4, -9.7, { glow: true, pulse: 2 });
  P.cyl(1.0, 1.0, 0.2, GOLD, 3, TR + 8.55 - 0.1, -9.92, { rx: Math.PI / 2, m: 'metal' }, 16);
  for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; P.rod([3, TR + 8.6, -9.85], [3 + Math.cos(a) * 1.6, TR + 8.6 + Math.sin(a) * 1.6, -9.85], 0.08, GOLD, { m: 'metal', r2: 0.02 }); }
  c.lamp(3, TR + 7, -7.6, '#ffc060', 1.0, 12); c.halo(3, TR + 7.2, -9.4, '#ff9a30', 7.5, 0.34); c.pool(3, TR + 0.05, -6.2, '#ffcf98', 5.2, 0.4); c.pool(3, G0 + 0.006, -0.4, '#ffd0a0', 4.6, 0.28);
  // the red carpet, its ropes, two golden cats that wave people in
  P.box(3.2, 0.04, 7.7, '#c0182c', 3, TR, -8.05, { m: 'carpet', fine: 1.2 }).box(0.16, 0.06, 7.7, GOLD, 1.5, TR, -8.05).box(0.16, 0.06, 7.7, GOLD, 4.5, TR, -8.05);
  for (const s of [-1, 1]) {
    const x = 3 + s * 2.05; let prev = null;
    for (const z of [-8.2, -6.7, -5.2]) { P.cyl(0.3, 0.3, 0.08, GOLD, x, TR, z, { m: 'metal' }, 10).cyl(0.06, 0.06, 1.3, GOLD, x, TR, z, { m: 'metal' }, 6).ico(0.13, GOLD, x, TR + 1.36, z, { m: 'metal' }, 1); if (prev != null) P.tube([[x, TR + 1.2, prev], [x, TR + 0.88, (prev + z) / 2], [x, TR + 1.2, z]], 0.08, '#8c1024'); prev = z; c.col.circle(x, z, 0.3, TR, TR + 1.5); }
    goldCat(P, 3 + s * 4.3, TR, -8.4, -s * 0.25); c.col.circle(3 + s * 4.3, -8.4, 0.7, TR, TR + 3); c.lamp(3 + s * 4.3, TR + 2.6, -7.4, '#ffc060', 0.4, 5);
    palm(c, P, 3 + s * 7.6, TR + 0.4, -9.9, 3.3, s * 0.2, 5 + s, 0.72); P.cyl(0.62, 0.44, 0.85, '#2f6f7c', 3 + s * 7.6, TR, -9.9, { m: 'stone' }, 12).torus(0.62, 0.07, GOLD, 3 + s * 7.6, TR + 0.85, -9.9, { rx: Math.PI / 2, m: 'metal' }, 4, 14);
  }
  // two towers (what of them would stand in the hall is cut off)
  for (const [x, z, h, r] of [[-16.4, -5.8, 11.6, 1.8], [15.2, -13.6, 15.4, 2]]) {
    const from = [P.s.idx.length, P.g.idx.length];
    P.cyl(r, r * 1.12, h, '#b32a40', x, TR, z, { m: 'plaster', hs: 10 }, 14).cyl(r * 1.22, r * 1.28, 0.9, '#8a6a70', x, TR, z, { m: 'blocks' }, 14).cyl(r * 1.2, r * 1.05, 0.5, GOLD, x, TR + h - 1.4, z, { m: 'metal' }, 14).cyl(r * 1.16, r * 1.16, 0.3, CREAM, x, TR + 4.9, z, {}, 14);
    P.cyl(0, r * 1.45, 3.4, '#e0a032', x, TR + h, z, { m: 'roof' }, 14).rod([x, TR + h + 3.2, z], [x, TR + h + 4.6, z], 0.06, GOLD).ico(0.24, GOLD, x, TR + h + 4.7, z, { m: 'metal' }, 1).tris([x, TR + h + 4.45, z, x + 1.3, TR + h + 4.2, z, x, TR + h + 3.85, z], '#3a9aa8');
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; P.box(0.35, 0.6, 0.1, '#ffe29a', x + Math.sin(a) * r * 1.02, TR + h - 0.75, z + Math.cos(a) * r * 1.02, { ry: a, glow: true }); }
    for (let k = 0; k < 3 + (h > 12); k++) for (const a of [-0.55, 0.45]) P.box(0.66, 1.4, 0.16, GOLD, x + Math.sin(a) * r * 1.04, TR + 1.7 + k * 3.1, z + Math.cos(a) * r * 1.04, { ry: a, m: 'metal' }).box(0.46, 1.2, 0.18, '#ffd27a', x + Math.sin(a) * r * 1.07, TR + 1.8 + k * 3.1, z + Math.cos(a) * r * 1.07, { ry: a, glow: true });
    cutHall(P, from); c.col.circle(x, z, r * 1.2); c.lamp(x, TR + 3, z + r + 1, '#ff9a60', 0.6, 9);
  }
}
function cutHall(P, from) { for (const [A, f] of [[P.s, from[0]], [P.g, from[1]]]) { const I = A.idx, out = I.slice(0, f); for (let i = f; i < I.length; i += 3) { let x = 0, y = 0, z = 0, deep = 0; for (let k = 0; k < 3; k++) { const v = I[i + k] * 3; x += A.pos[v] / 3; y += A.pos[v + 1] / 3; z += A.pos[v + 2] / 3; if (sdPoly(HALL, A.pos[v], A.pos[v + 2]) < -0.3) deep = 1; } if ((deep || sdPoly(HALL, x, z) < 0.02) && y < TR + 9.9) continue; out.push(I[i], I[i + 1], I[i + 2]); } A.idx = out; } }
function goldCat(P, x, y, z, yaw) {
  const G = '#f4c04a';
  P.at(x, y, z, yaw).box(1.3, 0.7, 1.2, '#8c1f38', 0, 0, 0, { m: 'lacquer' }).box(1.45, 0.14, 1.35, G, 0, 0.7, 0, { m: 'metal' });
  P.ball(0.55, G, 0, 1.45, 0, { sy: 1.15, m: 'metal' }, 14, 10).ball(0.45, G, 0, 2.3, 0.06, { m: 'metal' }, 14, 10);
  for (const s of [-1, 1]) P.cyl(0, 0.17, 0.34, G, s * 0.27, 2.62, 0.05, { rz: -s * 0.25, m: 'metal' }, 5).ball(0.06, '#1c1018', s * 0.16, 2.38, 0.47, {}, 6, 5).cyl(0.14, 0.17, 0.4, G, s * 0.24, 0.84, 0.44, { m: 'metal' }, 8);
  P.ball(0.05, '#c5202f', 0, 2.22, 0.5).rod([0.45, 1.7, 0.2], [0.68, 2.55, 0.3], 0.14, G, { m: 'metal' }, 8).ball(0.18, G, 0.68, 2.62, 0.3, { m: 'metal' }, 8, 6).torus(0.36, 0.07, '#c5202f', 0, 1.95, 0.04, { rx: Math.PI / 2 }, 5, 16).ico(0.12, '#ffe27a', 0, 1.86, 0.44, {}, 1);
  P.end();
}

function dome(c, P, H) {
  const [x, z] = DOME, hole = circle(x, z, 7.1, 36);
  H.slab(HALL, TR + 9.62, 0.12, '#4c1028', { m: 'coffer', fine: 2.6 }, [hole]).cyl(7.12, 7.12, 0.55, '#7a4a1c', x, TR + 9.42, z, { open: true, m: 'metal' }, 44); P.slab(HALL, TR + 9.9, 0.2, '#4c1028', { m: 'plaster' }, [hole]);
  P.cyl(7.6, 7.85, 1.3, CREAM, x, TR + 9.9, z, { open: true, m: 'plaster' }, 36).torus(7.75, 0.18, GOLD, x, TR + 11.2, z, { rx: Math.PI / 2, m: 'metal' }, 5, 48).torus(7.1, 0.16, GOLD, x, TR + 9.5, z, { rx: Math.PI / 2, m: 'metal' }, 5, 48);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.13; P.box(0.8, 0.72, 0.1, '#ffe29a', x + Math.sin(a) * 7.8, TR + 10.2, z + Math.cos(a) * 7.8, { ry: a, glow: true }); }
  hemi(P, x, TR + 11.1, z, 7.45, '#e2a12e', 'metal'); hemi(H, x, TR + 11.1, z, 7.2, '#1c2460', 'paint');
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU, pts = (R) => Array.from({ length: 8 }, (_, k) => { const t = k / 7 * 1.5; return [x + Math.sin(a) * Math.cos(t) * R, TR + 11.1 + Math.sin(t) * R, z + Math.cos(a) * Math.cos(t) * R]; });
    P.tube(pts(7.55), 0.13, '#ffd878', { m: 'metal' }, 12, 4); H.tube(pts(7.08), 0.07, '#c89838', {}, 10, 3);
  }
  const r = rng(77); for (let i = 0; i < 90; i++) { const a = r() * TAU, t = 0.15 + r() * 1.2; H.ico(0.05 + r() * 0.07, '#ffe9a0', x + Math.cos(a) * Math.cos(t) * 7.1, TR + 11.1 + Math.sin(t) * 7.1, z + Math.sin(a) * Math.cos(t) * 7.1, { glow: true, pulse: 1 }); }
  P.cyl(1.15, 1.4, 2, CREAM, x, TR + 18.1, z, { m: 'plaster' }, 12);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.box(0.36, 1.0, 0.1, '#fff0b0', x + Math.sin(a) * 1.25, TR + 18.6, z + Math.cos(a) * 1.25, { ry: a, glow: true }); }
  P.cyl(0, 1.5, 1.2, '#e2a12e', x, TR + 20.1, z, { m: 'metal' }, 12).ico(0.55, '#fff0a8', x, TR + 21.6, z, { glow: true, pulse: 1 }, 1).rod([x, TR + 21.9, z], [x, TR + 23.6, z], 0.07, GOLD);
}
// half a ball without its bottom
function hemi(P, x, y, z, r, color, m, seg = 40, rows = 10) {
  const T = [];
  const pt = (i, k) => { const a = i / seg * TAU, t = k / rows * Math.PI / 2; return [x + Math.sin(a) * Math.cos(t) * r, y + Math.sin(t) * r, z + Math.cos(a) * Math.cos(t) * r]; };
  for (let i = 0; i < seg; i++) for (let k = 0; k < rows; k++) { const A = pt(i, k), B = pt(i + 1, k), C = pt(i + 1, k + 1), D = pt(i, k + 1); T.push(...A, ...B, ...C); if (k < rows - 1) T.push(...A, ...C, ...D); }
  P.tris(T, color, { m });
}

function hall(c, P) {
  const [dx, dz] = DOME, r = rng(41);
  P.slab(HALL, F, 0.3, '#cdb79a', { m: 'marble', fine: 1.5 });
  c.col.floor(HALL, F);
  // carpets: a round one under the dome with a gold ring, a runner from the door, one under each group of tables
  P.slab(circle(dx, dz, 9.6, 44), F + 0.035, 0, '#e0a432', { m: 'metal', fine: 2 }, [circle(dx, dz, 9.25, 44)]).slab(circle(dx, dz, 9.25, 44), F + 0.035, 0, '#7a1c3c', { m: 'carpet', fine: 1.6 });
  P.box(3.2, 0.02, 1.9, '#c0182c', 3, F + 0.0, -11.2, { m: 'carpet' });
  for (const [x, z, rx, rz, col] of [[18, -24.4, 5.8, 7.4, '#1c5a4c'], [20.4, -30.6, 4.6, 3.8, '#28356a'], [-9.6, -25, 3.9, 3.9, '#8a4a22'], [-11.1, -32.3, 3.3, 3.3, '#1c5a4c'], [-9.9, -17.4, 4.2, 4, '#4a2a60'], [5, -33, 12, 2.6, '#6a1830']]) P.slab(circle(x, z, rx, 30, rz), F + 0.05 + (x === 5 ? 0.012 : x === 20.4 ? 0.006 : 0), 0, col, { m: 'carpet', fine: 2 });

  // the walls: front ones are the house front; side and back ones here, all lined inside
  for (let i = 0; i < HALL.length; i++) {
    const a = HALL[i], b = HALL[(i + 1) % HALL.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    let n = [Math.sin(yaw), Math.cos(yaw)]; if (sdPoly(HALL, mx + n[0], mz + n[1]) > 0) n = [-n[0], -n[1]];   // inwards
    const face = Math.atan2(n[0], n[1]), back = a[1] === -36.6 && b[1] === -36.6;
    // pieces of this wall: [from x to x along it, from height]
    const pieces = i === 4 ? [[0, 1, 5.4]] : back ? [[0, (a[0] - 4) / l, 0], [(a[0] - 4) / l, a[0] / l, 5.2], [a[0] / l, 1, 0]] : [[0, 1, 0]];
    for (const [t0, t1, y0] of pieces) {
      const x = a[0] + (b[0] - a[0]) * (t0 + t1) / 2, z = a[1] + (b[1] - a[1]) * (t0 + t1) / 2, w = l * (t1 - t0);
      if (i >= 8) { P.box(w + 0.3, 9.5 - y0, 0.5, '#6a1a30', x, TR + y0, z, { ry: yaw, m: 'plaster', fine: 1.2 }); if (!y0) c.col.wall([a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1], 0.6, -2, TR + 10); }
      const ix = x + n[0] * 0.33, iz = z + n[1] * 0.33;
      if (y0 < 2.6) { P.box(w, 2.5, 0.1, WOOD, ix, TR, iz, { ry: yaw, m: 'panel', fine: 1.2 }).box(w + 0.02, 0.2, 0.22, GOLD, x + n[0] * 0.38, TR + 2.5, z + n[1] * 0.38, { ry: yaw, m: 'metal' }); }
      const lo = Math.max(2.7, y0); P.box(w - 0.01, 8.3 - lo, 0.08, '#7d1230', ix, TR + lo, iz, { ry: yaw, m: 'damask', fine: 1.1 });
      P.box(w + 0.02, 0.18, 0.2, GOLD, x + n[0] * 0.38, TR + 8.3, z + n[1] * 0.38, { ry: yaw, m: 'metal' }).box(w - 0.01, 1.2, 0.09, DARKRED, ix, TR + 8.48, iz, { ry: yaw, fine: 2 });
    }
    // pilasters, sconces, pictures
    const bays = Math.max(1, Math.round(l / 5));
    for (let k = 0; k < bays; k++) {
      if (i === 4 || (i < 8)) break;
      const t = (k + 0.5) / bays, x = a[0] + (b[0] - a[0]) * t + n[0] * 0.42, z = a[1] + (b[1] - a[1]) * t + n[1] * 0.42;
      if (back && Math.abs(x - 2) < 9) continue;
      if (i === HALL.length - 1 && z > -30 && z < -15) continue;   // the long dog has the whole wall
      P.at(x, TR, z, face);
      if (k % 2 === 0) picture(c, P, 0, 5.2, i + k);
      else { sconce(P, 0, 5); { const h = P.world(0, 5.1, 0.4); c.halo(h.x, h.y, h.z, '#ffae58', 2.3, 0.42); } const p = P.world(0, 5.2, 0.9); c.lamp(p.x, p.y, p.z, '#ffb868', 0.8, 9); }
      P.end();
    }
    const px = a[0] + n[0] * 0.45, pz = a[1] + n[1] * 0.45;
    if (i > 7 || i < 1) { fluted(P, px, pz, 0.36, 8.3).cyl(0.55, 0.4, 0.4, GOLD, px, TR + 8.1, pz, { m: 'metal' }, 10).cyl(0.42, 0.55, 0.45, GOLD, px, TR, pz, { m: 'metal' }, 10); sconceAt(c, P, px + n[0] * 0.4, TR + (i === 14 || i === 15 ? 7.5 : 5.4), pz + n[1] * 0.4, face); }
    else sconceAt(c, P, px + n[0] * 0.2, TR + 5.4, pz + n[1] * 0.2, face);
  }
  // four columns carry the dome: two by the door, two well behind the roulette, out of everybody's way
  for (const [x, z] of [[-2.7, -13.25], [9.0, -13.25], [dx - 7.2, dz - 6.1], [dx + 7.2, dz - 6.1]]) {
    fluted(P, x, z, 0.44, 9.1); P.cyl(0.66, 0.74, 0.55, '#2a1218', x, TR, z, { m: 'lacquer' }, 16).torus(0.6, 0.08, GOLD, x, TR + 0.6, z, { rx: Math.PI / 2, m: 'metal' }, 5, 18).cyl(0.82, 0.48, 0.6, GOLD, x, TR + 8.9, z, { m: 'metal' }, 16).torus(0.5, 0.06, GOLD, x, TR + 7.9, z, { rx: Math.PI / 2, m: 'metal' }, 5, 16);
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8; P.tris([x + Math.cos(a - 0.3) * 0.5, TR + 8.1, z + Math.sin(a - 0.3) * 0.5, x + Math.cos(a + 0.3) * 0.5, TR + 8.1, z + Math.sin(a + 0.3) * 0.5, x + Math.cos(a) * 0.86, TR + 8.98, z + Math.sin(a) * 0.86], '#ffd070', { m: 'metal' }); }
    c.col.circle(x, z, 0.6); c.lamp(x, TR + 4, z, '#ffc078', 0.35, 6);
  }
  // the chandelier
  P.loose('swing', 0.45, dx, TR + 18, dz, () => {
  P.rod([dx, TR + 18, dz], [dx, TR + 9.2, dz], 0.06, GOLD);
  for (let k = 0; k < 3; k++) {
    const R = 3.6 - k * 1.05, y = TR + 9.0 + k * 0.95, n = 18 - k * 5;
    P.torus(R, 0.1, GOLD, dx, y, dz, { rx: Math.PI / 2, m: 'metal' }, 5, 36);
    for (let i = 0; i < n; i++) { const a = i / n * TAU; P.cyl(0.05, 0.05, 0.3, CREAM, dx + Math.cos(a) * R, y, dz + Math.sin(a) * R, {}, 5).ico(0.15, '#fff2a8', dx + Math.cos(a) * R, y + 0.45, dz + Math.sin(a) * R, { glow: true, pulse: 1 }); P.ico(0.09, '#c8ecff', dx + Math.cos(a + 0.15) * R, y - 0.34, dz + Math.sin(a + 0.15) * R, { glow: true, pulse: 1 }).rod([dx + Math.cos(a) * R, y, dz + Math.sin(a) * R], [dx + Math.cos(a + 0.3) * R * 0.5, y + 0.7, dz + Math.sin(a + 0.3) * R * 0.5], 0.025, GOLD); }
  }
  });
  c.lamp(dx, TR + 8, dz, '#ffcf8a', 2.6, 24); c.lamp(dx, TR + 13, dz, '#ffb060', 1.6, 12); c.halo(dx, TR + 9.7, dz, '#ffb050', 7.5, 0.3); c.beam(dx, TR + 1.6, TR + 9.4, dz, '#ffb050', 6.4, 3.4, 0.16); c.pool(dx, F + 0.05, dz, '#ffb468', 9.2, 0.32);
  // the ceiling: beams and small lamps, so no stretch of it is bare
  for (let x = -14; x <= 24; x += 5) for (let z = -34; z <= -14; z += 5) {
    if (sdPoly(HALL, x, z) > -1.6 || Math.hypot(x - dx, z - dz) < 9) continue;
    P.cyl(0.62, 0.78, 0.16, GOLD, x, TR + 9.36, z, { m: 'metal' }, 12).cyl(0.3, 0.5, 0.2, '#ffefc0', x, TR + 9.2, z, { glow: true }, 12); c.halo(x, TR + 9.1, z, '#ffb050', 1.9, 0.36);
    c.lamp(x, TR + 8, z, '#ffbe78', 0.9, 11);
  }
  // over every table a warm light of its own
  for (const [x, z, k] of [[-0.8, -20.6, 1.4], [7.6, -20.6, 1.4], [14.6, -20.8, 0.9], [15, -27, 0.9], [20.6, -23.6, 0.9], [20.4, -30.4, 1], [-9.9, -17.6, 0.55], [-9.4, -25, 0.9], [-11.4, -31.8, 0.8], [2, -33, 1.1], [-5, -33.6, 0.7], [11.4, -33.6, 0.7], [23, -26, 0.7]]) { c.lamp(x, TR + 4.6, z, '#ffd498', k, 8); c.pool(x, F + 0.075, z, '#ffc080', 4.2, 0.42 * k); }
  // big plants where nobody has to pass
  for (const [x, z] of [[-15.2, -33.4], [16.6, -35.3]]) { const col = '#2f6f7c'; P.cyl(0.62, 0.4, 0.95, col, x, F, z, { m: 'stone' }, 12).torus(0.62, 0.07, GOLD, x, F + 0.95, z, { rx: Math.PI / 2, m: 'metal' }, 4, 14).cyl(0.55, 0.55, 0.04, '#2a1810', x, F + 0.88, z, {}, 10); blades(P, x, F + 0.9, z, 15, x < 0 ? 0.95 : 1.9, ['#2f7a46', '#3f9a54', '#246238'], r, { up: 1.55, w: 0.2, seg: 4 }); blades(P, x, F + 0.9, z, 9, x < 0 ? 0.6 : 1.1, ['#4aa05c', '#5cae62'], r, { up: 2.4, w: 0.15, seg: 3 }); c.col.circle(x, z, 0.62); }
  secret(c, P);
}
// a shaft with flutes
function fluted(P, x, z, r, h) { const n = 20, T = [], pt = (i, y) => { const a = i / (n * 2) * TAU, q = r * (i % 2 ? 0.9 : 1.02) * (1 - 0.12 * y / h); return [x + Math.sin(a) * q, TR + y, z + Math.cos(a) * q]; }; for (let i = 0; i < n * 2; i++) for (let k = 0; k < 5; k++) { const A = pt(i, k * h / 5), B = pt(i + 1, k * h / 5), C = pt(i + 1, (k + 1) * h / 5), D = pt(i, (k + 1) * h / 5); T.push(...A, ...B, ...C, ...A, ...C, ...D); } P.tris(T, '#efe0c6', { m: 'stone' }); return P; }
function sconce(P, x, y) {
  P.box(0.5, 0.7, 0.1, GOLD, x, y - 0.5, 0, { m: 'metal' });
  for (const s of [-1, 1]) P.tube([[x, y - 0.3, 0.05], [x + s * 0.4, y - 0.4, 0.3], [x + s * 0.55, y - 0.1, 0.35]], 0.045, GOLD, {}, 8, 4).cyl(0.2, 0.12, 0.34, '#ffdc98', x + s * 0.55, y - 0.1, 0.35, { glow: true }, 8);
}
const BUSY = [[-5, 3.4], [2, 4.6], [11.4, 4.4]];   // (the three big things on the back wall, x and half their width: no lamp sticks out behind them)
function sconceAt(c, P, x, y, z, face) { if (z < -31 && BUSY.some(([a, w]) => Math.abs(x - a) < w + 0.3)) return; P.at(x, y - 5, z, face); sconce(P, 0, 5); P.end(); c.halo(x + Math.sin(face) * 0.4, y + 0.1, z + Math.cos(face) * 0.4, '#ffae58', 2.3, 0.42); c.lamp(x + Math.sin(face) * 0.9, y + 0.3, z + Math.cos(face) * 0.9, '#ffb868', 0.6, 8); }
// pictures of the bay in gold frames
function picture(c, P, x, y, k) {
  P.box(2.7, 2.05, 0.1, '#8a5a1e', x, y - 1.02, 0, { m: 'metal' }); for (const [w, h, X, Y] of [[2.7, 0.2, 0, -1.02], [2.7, 0.2, 0, 0.83], [0.2, 2.05, -1.25, -1.02], [0.2, 2.05, 1.25, -1.02]]) P.box(w, h, 0.18, GOLD, x + X, y + Y, 0.04, { m: 'metal' });
  c.sign(String(k), P, x, y, 0.065, 0, 2.3, 1.65, { kind: 'painting', seed: k, glow: 0.55 }); P.box(0.7, 0.08, 0.1, GOLD, x, y + 1.2, 0.34, { m: 'metal' }).rod([x, y + 1.05, 0.08], [x, y + 1.24, 0.34], 0.03, GOLD); const p = P.world(x, y + 0.2, 0.9); c.lamp(p.x, p.y, p.z, '#ffc478', 0.45, 5);
}
// behind the giant slot: a dark cave, two yellow eyes at a desk
function secret(c, P) {
  P.slab(circle(2, -40.6, 4.4, 20), F, 0.4, '#241a30', { m: 'rock' });
  P.cyl(4.5, 4.5, 7, '#161020', 2, TR, -40.6, { open: true, m: 'rock', k: 0.7 }, 9).slab(circle(2, -40.6, 4.6, 9), TR + 7.2, 0.3, '#0e0a16', { m: 'rock' });
  c.col.floor(circle(2, -40.6, 4.2, 20), F); c.col.floor([[0, -36.9], [4, -36.9], [4, -36.3], [0, -36.3]], F);
  P.box(2, 1.1, 0.8, '#2a1d2c', 2, F, -42.7, { m: 'planks' }).cyl(0.3, 0.45, 1.5, '#120c18', 2, F + 0.6, -43.8, {}, 8).ball(0.5, '#120c18', 2, F + 2.3, -43.8);
  for (const q of [-0.2, 0.2]) P.ico(0.09, '#ffd23f', 2 + q, F + 2.4, -43.33, { glow: true });
  P.ico(0.14, '#ff8a3c', 1.3, F + 1.3, -42.6, { glow: true, pulse: 1 }); c.lamp(1.3, F + 1.8, -42.3, '#ff8a3c', 0.25, 5);
  for (let a = 0; a < TAU; a += 0.35) if (Math.sin(a) < 0.8) c.col.circle(2 + Math.cos(a) * 4.4, -40.6 + Math.sin(a) * 4.4, 0.7);
}
