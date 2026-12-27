// What stands in the PC room and doesn't move, all of it piled into the room's one mesh: the uneven walls (wood below, padded cloth above), floor and ceiling, the steps, the two curved desks with their
// hanging cages of cables, the boss's step and desk, the sofa, the lamp, the cockpit. Where things stand: index.js. Room metres; y from the door's foot.
import * as THREE from 'three';
import { neon, litSign, poster } from '../../kit/things.js';
import { word } from '../../kit/art.js';
import { UP, HIGH, OUT, STEPS, PADDED, ROW, DESKS, polar, BOSS, SCREEN, SOFA, sofaAt, LAMP, COCKPIT, PULSE as P } from './index.js';
import { KEYS } from './boot.js';
const PI = Math.PI, RED = 0xff2438, BLUE = 0x2a6cff, VIO = 0xa050ff, TEAM = [RED, BLUE];
const WOOD = 0x7a4a2c, DARK = 0x3a2016, BRASS = 0xc89a48;

// a sheet of the room: pts a b c d round, seen from the side n points to, cut every `fine` metres so the light has corners to lie on; u0: where its picture starts along a-b
export function quad(p, a, b, c, d, n, mat, color, o = {}) {
  const F = o.fine || 0.3, len = (u, v) => Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]), U = len(a, b), W = len(a, d), nu = Math.max(1, Math.round(U / F)), nv = Math.max(1, Math.round(W / F)), V = [], N = [], T = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; for (let k = 0; k < 3; k++) V.push((a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v); N.push(...n); T.push((o.u0 || 0) + u * U, (o.v0 || 0) + v * W); }
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], f = (e1[1] * e2[2] - e1[2] * e2[1]) * n[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * n[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * n[2] > 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i, w = q + 1, s = q + nu + 1, t = s + 1; if (f) I.push(q, w, t, q, t, s); else I.push(q, t, w, q, s, t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); p.add(g, { ...o, mat, color, uv: 'own' });
}
// a curved solid between the radii R0 and R1 (at(R, angle) gives its spots), from angle a0 to a1, y0 to y1: top, underside, both faces, both ends
export function sector(p, at, R0, R1, a0, a1, y0, y1, mat, color, o = {}) {
  const n = Math.max(1, Math.round(Math.abs(a1 - a0) * R1 / (o.step || 0.22))), v = (R, a, y) => { const q = at(R, a); return [q[0], y, q[1]]; }, unit = (x, z) => { const m = Math.hypot(x, z) || 1; return [x / m, 0, z / m]; };
  const out = (a) => { const A = at(R1, a), B = at(R0, a); return unit(A[0] - B[0], A[1] - B[1]); };
  for (let i = 0; i < n; i++) { const p0 = a0 + (a1 - a0) * i / n, p1 = a0 + (a1 - a0) * (i + 1) / n, nm = out((p0 + p1) / 2), inn = [-nm[0], 0, -nm[2]], q = { ...o, fine: 0.3, u0: (p0 - a0) * R1 };
    quad(p, v(R0, p0, y1), v(R0, p1, y1), v(R1, p1, y1), v(R1, p0, y1), [0, 1, 0], mat, color, q); if (!o.topOnly) { quad(p, v(R0, p0, y0), v(R0, p1, y0), v(R1, p1, y0), v(R1, p0, y0), [0, -1, 0], mat, color, q);
      quad(p, v(R1, p0, y0), v(R1, p1, y0), v(R1, p1, y1), v(R1, p0, y1), nm, mat, color, q); quad(p, v(R0, p0, y0), v(R0, p1, y0), v(R0, p1, y1), v(R0, p0, y1), inn, mat, color, q); } }
  if (!o.topOnly) for (const [a, s] of [[a0, -1], [a1, 1]]) { const A = at((R0 + R1) / 2, a), B = at((R0 + R1) / 2, a + s * 0.02); quad(p, v(R0, a, y0), v(R1, a, y0), v(R1, a, y1), v(R0, a, y1), unit(B[0] - A[0], B[1] - A[1]), mat, color, o); }
}

// where the wall is: its spot and the way into the room, at a z on the 'e' or 'w' side, or at an x on the 'n' or 's' one
export function wallAt(side, c) {
  const k = side === 'e' || side === 'w' ? 1 : 0, far = side === 'e' || side === 's' ? 1 : -1; let best = null;
  for (let i = 0; i < OUT.length; i++) { const a = OUT[i], b = OUT[(i + 1) % OUT.length]; if ((a[k] - c) * (b[k] - c) > 0 || a[k] === b[k]) continue; const t = (c - a[k]) / (b[k] - a[k]), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (!best || (k ? x : z) * far > (k ? best.x : best.z) * far) { let nx = b[1] - a[1], nz = a[0] - b[0]; const m = Math.hypot(nx, nz); nx /= m; nz /= m; if (nx * -x + nz * -z < 0) { nx = -nx; nz = -nz; } best = { x, z, nx, nz, ry: Math.atan2(nx, nz) }; } }
  return best;
}

export async function decor(kit) {
  const p = kit.pile, art = kit.art, Y = UP, TOP = UP + HIGH, gold = { color: BRASS, mat: 'chrome' };

  // ---- floor and ceiling: small squares, those that reach into the outline
  { const F = 0.3, inPoly = (x, z) => { let c = false; for (let i = 0, j = OUT.length - 1; i < OUT.length; j = i++) { const a = OUT[i], b = OUT[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    for (let x = -5.1; x < 4.95 - 1e-6; x += F) for (let z = -3.9; z < 4.7; z += F) { const x1 = Math.min(4.95, x + F), z1 = z + F; if (![[x, z], [x1, z], [x, z1], [x1, z1], [(x + x1) / 2, (z + z1) / 2]].some(([a, b]) => inPoly(a, b))) continue;
      quad(p, [x, Y, z], [x1, Y, z], [x1, Y, z1], [x, Y, z1], [0, 1, 0], 'carpet', 0x43303e, { fine: 1, u0: x, v0: z, gloss: 0 }); quad(p, [x, TOP, z], [x1, TOP, z], [x1, TOP, z1], [x, TOP, z1], [0, -1, 0], 'plaster', 0x46384e, { fine: 1, u0: x, v0: z }); } }
  await kit.breath();
  // ---- the walls: upright boards to the elbow, a rail, padded cloth above, a post where the wall turns; a line of neon under the ceiling in the colour of who sits there
  let run = 0;
  for (let i = 0; i + 1 < OUT.length; i++) { const [ax, az] = OUT[i], [bx, bz] = OUT[i + 1], L = Math.hypot(bx - ax, bz - az); let nx = bz - az, nz = ax - bx; const m = Math.hypot(nx, nz); nx /= m; nz /= m; if (nx * -(ax + bx) / 2 + nz * -(az + bz) / 2 < 0) { nx = -nx; nz = -nz; }
    const H = 1.18, n = [nx, 0, nz], mx = (ax + bx) / 2, mz = (az + bz) / 2, ry = Math.atan2(bx - ax, bz - az) - PI / 2;
    quad(p, [ax, Y, az], [bx, Y, bz], [bx, Y + H, bz], [ax, Y + H, az], n, 'boards', WOOD, { u0: run, fine: 0.28 }); quad(p, [ax, Y + H, az], [bx, Y + H, bz], [bx, TOP, bz], [ax, TOP, az], n, 'cloth', i % 2 ? 0x3c2640 : 0x44283e, { u0: run, v0: H, fine: 0.28 });
    p.box(L + 0.02, 0.055, 0.035, { x: mx + nx * 0.014, y: Y + H, z: mz + nz * 0.014, ry, color: 0x5a3018, mat: 'wood', gloss: 0.5, fine: 0.4 }); p.box(L + 0.02, 0.09, 0.022, { x: mx + nx * 0.009, y: Y + 0.045, z: mz + nz * 0.009, ry, color: DARK, mat: 'wood', fine: 0.5 });
    p.box(0.075, HIGH, 0.04, { x: ax + nx * 0.012, y: Y + HIGH / 2, z: az + nz * 0.012, ry: ry, color: DARK, mat: 'wood', fine: 0.4 });
    run += L; }
  // beams across the ceiling
  for (const x of [-3.3, -1.1, 1.1, 3.2]) { const a = wallAt('n', x), b = wallAt('s', x); p.box(0.13, 0.1, b.z - a.z, { x, y: TOP - 0.05, z: (a.z + b.z) / 2, color: 0x4a2a18, mat: 'wood', fine: 0.5 }); }
  // the two names, on the wood behind each team
  for (const [side, c, name, col, pu] of [['s', -1.45, 'CRVENI', '#ff3a4e', P.RED], ['n', 0.1, 'PLAVI', '#4a90ff', P.BLUE]]) { const w = wallAt(side, c); p.at(w.x + w.nx * 0.07, Y + 1.66, w.z + w.nz * 0.07, w.ry); litSign(p, art, name.toLowerCase(), name, 1.3, 0.28, col, { px: 380, pulse: pu, size: 0.8, box: 0, glow: 0.4 }); p.end(); }

  // ---- the five steps up, inside their own narrow walls
  { const S = STEPS, run = (S.x1 - S.x0) / S.n, rise = UP / S.n, w = S.z1 - S.z0, mz = (S.z0 + S.z1) / 2, T = TOP - 0.2;
    for (let i = 0; i < S.n; i++) { const a = S.x0 + run * i, b = a + run, y = UP - rise * i;
      quad(p, [a, y, S.z0], [b, y, S.z0], [b, y, S.z1], [a, y, S.z1], [0, 1, 0], 'carpet', 0x5a2a3a, { gloss: 0 }); quad(p, [b, y - rise, S.z0], [b, y - rise, S.z1], [b, y, S.z1], [b, y, S.z0], [1, 0, 0], 'wood', DARK);
      p.box(0.022, 0.022, w - 0.02, { x: b, y: y - 0.008, z: mz, ...gold }); p.box(0.01, 0.014, w - 0.16, { x: b + 0.006, y: y - 0.04, z: mz, color: 0xffa050, mat: 'glow', bright: 2, pulse: P.WARM }); p.halo(w, 0.26, { x: b + 0.12, y: y - rise + 0.006, z: mz, rx: -PI / 2, ry: PI / 2, color: 0xffa050, bright: 0.2, pulse: P.WARM }); }
    for (const [z, nz] of [[S.z0, 1], [S.z1, -1]]) { quad(p, [S.x0, 0, z], [S.x1, 0, z], [S.x1, T, z], [S.x0, T, z], [0, 0, nz], 'boards', 0x5e3822); p.rod([S.x0 + 0.08, UP + 0.9, z + nz * 0.07], [S.x1 - 0.08, 0.9, z + nz * 0.07], 0.018, { ...gold, seg: 7 }); for (const t of [0.18, 0.82]) p.rod([S.x0 + (S.x1 - S.x0) * t, UP * (1 - t) + 0.9, z], [S.x0 + (S.x1 - S.x0) * t, UP * (1 - t) + 0.9, z + nz * 0.07], 0.008, gold); }
    quad(p, [S.x0, T, S.z0], [S.x1, T, S.z0], [S.x1, T, S.z1], [S.x0, T, S.z1], [0, -1, 0], 'plaster', 0x2c2430);
    // over the padded door, from both sides; over the opening at the foot, and that opening's cheeks half way through the house's wall
    const top = UP + PADDED.h, D = 2.02, z0 = mz - 0.45, z1 = mz + 0.45; quad(p, [S.x0 - 0.005, top, S.z0], [S.x0 - 0.005, top, S.z1], [S.x0 - 0.005, TOP, S.z1], [S.x0 - 0.005, TOP, S.z0], [-1, 0, 0], 'cloth', 0x44283e); quad(p, [S.x0 + 0.005, top, S.z0], [S.x0 + 0.005, top, S.z1], [S.x0 + 0.005, T, S.z1], [S.x0 + 0.005, T, S.z0], [1, 0, 0], 'boards', 0x5e3822);
    quad(p, [S.x1, D, S.z0], [S.x1, D, S.z1], [S.x1, T, S.z1], [S.x1, T, S.z0], [-1, 0, 0], 'boards', 0x5e3822); for (const [a, b] of [[S.z0, z0], [z1, S.z1]]) quad(p, [S.x1, 0, a], [S.x1, 0, b], [S.x1, D, b], [S.x1, D, a], [-1, 0, 0], 'boards', 0x5e3822);
    for (const [z, nz] of [[z0, 1], [z1, -1]]) quad(p, [S.x1, 0, z], [S.x1 + 0.1, 0, z], [S.x1 + 0.1, D, z], [S.x1, D, z], [0, 0, nz], 'wood', DARK); quad(p, [S.x1, D, z0], [S.x1 + 0.1, D, z0], [S.x1 + 0.1, D, z1], [S.x1, D, z1], [0, -1, 0], 'wood', DARK); quad(p, [S.x1, 0, z0], [S.x1 + 0.1, 0, z0], [S.x1 + 0.1, 0, z1], [S.x1, 0, z1], [0, 1, 0], 'wood', DARK);
    // the padded door's frame
    for (const z of [S.z0 + 0.015, S.z1 - 0.015]) p.box(0.14, PADDED.h + 0.02, 0.05, { x: S.x0, y: UP + PADDED.h / 2, z, color: DARK, mat: 'wood', fine: 0.5 }); p.box(0.14, 0.07, w, { x: S.x0, y: top + 0.02, z: mz, color: DARK, mat: 'wood', fine: 0.5 }); }
  await kit.breath();

  // ---- the runner from the door to the boss, between the two desks: half one team's, half the other's
  { const way = [[4.9, 0.1], [3.4, 0.1], [1.9, 0.3], [0.2, 0.46], [-1.4, 0.3], [-2.6, -0.2], [-3.25, -0.5]], c = new THREE.CatmullRomCurve3(way.map(([x, z]) => new THREE.Vector3(x, 0, z))), pts = c.getSpacedPoints(36);
    for (let i = 0; i < 36; i++) { const a = pts[i], b = pts[i + 1], side = (q) => { const t = c.getTangentAt(Math.min(1, Math.max(0, q / 36))); return [-t.z, t.x]; }, [ax, az] = side(i), [bx, bz] = side(i + 1);   // (heading west, [-t.z, t.x] points to the north: blue's)
      for (const [f, t, col] of [[0.012, 0.21, 0x2c4890], [-0.21, -0.012, 0x8a2434], [-0.012, 0.012, 0xc8b8e0]]) quad(p, [a.x + ax * f, Y + 0.006, a.z + az * f], [b.x + bx * f, Y + 0.006, b.z + bz * f], [b.x + bx * t, Y + 0.006, b.z + bz * t], [a.x + ax * t, Y + 0.006, a.z + az * t], [0, 1, 0], 'carpet', col, { fine: 1, gloss: 0 }); } }
  // a rug in each huddle
  for (const d of DESKS) { const x = d.cx, z = d.cz + d.s * 1.05; for (const [r, h, col] of [[0.78, 0.008, d.team ? 0x243a70 : 0x6a2030], [0.6, 0.011, 0x9a7a4a], [0.5, 0.014, d.team ? 0x1a2448 : 0x441424]]) p.cyl(r, r, h, 28, { x, y: Y + h / 2, z, sz: 0.62, color: col, mat: 'carpet', gloss: 0 }); }

  // ---- the two desks and the cage over each
  for (const d of DESKS) {
    const at = (R, a) => polar(d, R, a), E = ROW.ENDS, col = TEAM[d.team], pu = d.team ? P.BLUE : P.RED, IN = ROW.IN, OUTR = ROW.OUT, T = Y + ROW.TOP, mine = (i) => [i ? (ROW.TH[i - 1] + ROW.TH[i]) / 2 : -E, i < 4 ? (ROW.TH[i] + ROW.TH[i + 1]) / 2 : E];
    sector(p, at, IN, OUTR, -E, E, T - 0.036, T, 'wood', 0x5e3c2c, { gloss: 0.6 });
    sector(p, at, OUTR - 0.075, OUTR - 0.045, -E + 0.01, E - 0.01, Y + 0.07, T - 0.037, 'lacquer', d.team ? 0x223c86 : 0x76202e, { gloss: 0.7 });   // the face the others see
    for (const a of [-E + 0.02, -0.62, -0.206, 0.206, 0.62, E - 0.02]) sector(p, at, IN + 0.14, OUTR - 0.076, a - 0.005, a + 0.005, Y, T - 0.037, 'paint', 0x2e2630);
    sector(p, at, OUTR + 0.001, OUTR + 0.012, -E, E, T - 0.052, T - 0.038, 'glow', col, { pulse: pu, bright: 2 });
    for (let i = 0; i < 25; i++) { const [x, z] = at(OUTR + 0.14, -E + (i + 0.5) / 25 * E * 2), a = -E + (i + 0.5) / 25 * E * 2; p.halo(0.3, 0.55, { x, y: Y + 0.018, z, ry: Math.atan2(Math.sin(a), d.s * Math.cos(a)), rx: -PI / 2, color: col, bright: 0.12, pulse: pu }); }
    // the cage: four rails following the curve, rungs, cables lying in it, rods up to the beams
    const [C0, C1] = ROW.CAGE, CY = Y + ROW.CY, H = 0.14, arc = (R, y, r, color, o = {}) => p.tube(Array.from({ length: 13 }, (_, i) => { const [x, z] = at(R, -E + i / 12 * E * 2); return [x, y + (o.sag ? Math.sin(i * 2.6 + o.sag) * 0.03 : 0), z]; }), r, { color, mat: o.mat || 'metal', gloss: 0.5, n: 36, seg: 4 });
    for (const R of [C0, C1]) for (const y of [CY, CY + H]) arc(R, y, 0.009, 0x55505c);
    for (let i = 0; i <= 16; i++) { const a = -E + i / 16 * E * 2, [x0, z0] = at(C0, a), [x1, z1] = at(C1, a); p.rod([x0, CY, z0], [x1, CY, z1], 0.006, { color: 0x55505c, mat: 'metal', seg: 4 }); for (const [x, z] of [[x0, z0], [x1, z1]]) p.rod([x, CY, z], [x, CY + H, z], 0.006, { color: 0x55505c, mat: 'metal', seg: 3 }); }
    arc(C0 + 0.12, CY + 0.035, 0.016, 0x141418, { mat: 'paint', sag: 1 }); arc(C0 + 0.24, CY + 0.028, 0.012, d.team ? 0x22407a : 0x7a2028, { mat: 'paint', sag: 2.3 }); arc(C0 + 0.34, CY + 0.04, 0.014, 0x1a1a1e, { mat: 'paint', sag: 4 });
    for (const a of [-E * 0.9, -E * 0.32, E * 0.32, E * 0.9]) { const [x, z] = at((C0 + C1) / 2, a); p.rod([x, CY + H, z], [x, TOP, z], 0.006, { color: 0x2a2630, mat: 'metal', seg: 4 }); }
    // each seat's own piece: a strip under the cage and along the desk's edge, lit with his PC; its number, both ways; the cable down to it
    for (let i = 0; i < 5; i++) { const n = d.team * 5 + i, pk = KEYS + n, th = ROW.TH[i], [a0, a1] = mine(i);
      sector(p, at, IN - 0.009, IN - 0.001, a0 + 0.012, a1 - 0.012, T - 0.024, T - 0.008, 'glow', col, { pulse: pk, bright: 2.4 });
      for (const R of [C0 - 0.012, C1 + 0.012]) sector(p, at, R - 0.012, R + 0.012, a0 + 0.02, a1 - 0.02, CY - 0.028, CY - 0.012, 'glow', col, { pulse: pk, bright: 2.6 });
      { const [x, z] = at(C0 + 0.2, th); p.halo(1.0, 1.0, { x, y: CY - 0.04, z, rx: PI / 2, color: col, bright: 0.2, pulse: pk }); }
      { const q = art.pic('mesto' + (n + 1), 96, 72, (x, w, h) => { x.fillStyle = d.team ? '#12224e' : '#4e101a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8dcc0'; x.lineWidth = 4; x.strokeRect(5, 5, w - 10, h - 10); word(x, String(n + 1), w / 2, h / 2 + 3, h * 0.62, '#fff', {}); });
        for (const [R, s] of [[C0 - 0.03, -1], [C1 + 0.03, 1]]) { const [x, z] = at(R, th), ry = Math.atan2(s * Math.sin(th), s * d.s * Math.cos(th)); p.at(x, CY - 0.115, z, ry); p.box(0.19, 0.15, 0.012, { z: -0.008, color: 0x14121a, mat: 'paint' }); p.flat(0.17, 0.128, { mat: 'art', rect: q, gloss: 0.3 }); for (const [bx, by, bw, bh] of [[0, 0.072, 0.19, 0.008], [0, -0.072, 0.19, 0.008], [-0.091, 0, 0.008, 0.15], [0.091, 0, 0.008, 0.15]]) p.box(bw, bh, 0.006, { x: bx, y: by, z: 0.002, color: col, mat: 'glow', bright: 2.2, pulse: pk }); p.end(); } }
      { const [x0, z0] = at(C1 - 0.03, th + 0.045), [x1, z1] = at(3.2, th + 0.06), [x2, z2] = at(3.14, th + 0.035); p.tube([[x0, CY, z0], [x1, Y + 1.35, z1], [x2, T, z2]], 0.008, { color: 0x121216, mat: 'paint', n: 10, seg: 3 }); }
    }
    await kit.breath();
  }

  // ---- the boss: one step up, his desk before him, the big screen behind
  { const [x0, z0, x1, z1] = BOSS.pod, y = Y + BOSS.up;
    quad(p, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], 'carpet', 0x46285e, { gloss: 0 }); quad(p, [x1, Y, z0], [x1, Y, z1], [x1, y, z1], [x1, y, z0], [1, 0, 0], 'wood', DARK); for (const [z, nz] of [[z0, -1], [z1, 1]]) quad(p, [x0, Y, z], [x1, Y, z], [x1, y, z], [x0, y, z], [0, 0, nz], 'wood', DARK);
    for (const [w, d, x, z] of [[0.012, z1 - z0, x1, (z0 + z1) / 2], [x1 - x0, 0.012, (x0 + x1) / 2, z0], [x1 - x0, 0.012, (x0 + x1) / 2, z1]]) p.box(w, 0.012, d, { x, y: y - 0.02, z, color: VIO, mat: 'glow', bright: 2, pulse: P.BOSS });
    const [a, b, c, d] = BOSS.desk, mx = (a + c) / 2, mz = (b + d) / 2, W = d - b, D = c - a, T = y + ROW.TOP;
    p.box(D, 0.04, W, { x: mx, y: T - 0.02, z: mz, color: 0x5a3420, mat: 'wood', gloss: 0.6, fine: 0.25 }); p.box(0.03, 0.62, W - 0.04, { x: c - 0.05, y: y + 0.4, z: mz, color: DARK, mat: 'boards', fine: 0.3 }); for (const z of [b + 0.03, d - 0.03]) p.box(D - 0.06, 0.7, 0.04, { x: mx, y: y + 0.35, z, color: DARK, mat: 'wood', fine: 0.3 });
    p.box(0.012, 0.012, W - 0.1, { x: c - 0.03, y: y + 0.7, z: mz, color: VIO, mat: 'glow', bright: 2.2, pulse: P.BOSS }); p.halo(W + 0.4, 0.8, { x: c - 0.02, y: y + 0.35, z: mz, ry: PI / 2, color: VIO, bright: 0.2, pulse: P.BOSS });
    p.at(mx - 0.05, T, b + 0.24); p.cyl(0.07, 0.08, 0.02, 14, { y: 0.01, color: 0xb08a3a, mat: 'chrome' }); p.rod([0, 0.02, 0], [0, 0.34, 0], 0.008, { color: 0xb08a3a, mat: 'chrome' }); p.lathe([[0.075, 0.42], [0.12, 0.28], [0.115, 0.28], [0.07, 0.415]], 16, { color: 0x2a6a4a, mat: 'cloth' }); p.lathe([[0.116, 0.281], [0.07, 0.414]], 16, { color: 0xffd8a0, mat: 'glow', bright: 1.0, pulse: P.WARM, inside: true }); p.ball(0.03, { y: 0.33, color: 0xfff0c8, mat: 'glow', bright: 2.6, pulse: P.WARM }, 8, 6); p.halo(0.6, 0.6, { y: 0.31, color: 0xffb050, bright: 0.26, pulse: P.WARM }); p.end();
    const S = SCREEN; p.box(0.06, S.h + 0.12, S.w + 0.12, { x: S.x - 0.035, y: Y + S.y, z: S.z, color: 0x101014, mat: 'metal' }); p.halo(S.w + 1.2, S.h + 0.8, { x: S.x - 0.03, y: Y + S.y, z: S.z, ry: PI / 2, color: 0x9a7aff, bright: 0.16, pulse: P.WALL });
    for (const z of [S.z - S.w * 0.38, S.z + S.w * 0.38]) { const w = wallAt('w', z); p.box(S.x - 0.06 - w.x, 0.08, 0.08, { x: (S.x - 0.06 + w.x) / 2, y: Y + S.y, z, color: 0x2a2630, mat: 'metal' }); } }
  await kit.breath();

  // ---- by the door: a worn curved sofa, the one warm lamp, the board of wins' frame, two posters
  { const [a0, a1] = SOFA.a, [R0, R1] = SOFA.r, leather = 0x8a4a28;
    sector(p, sofaAt, R0 + 0.03, R1 - 0.02, a0, a1, Y + 0.07, Y + 0.3, 'lacquer', 0x5e3018, { gloss: 0.2 });
    for (let i = 0; i < 4; i++) { const u = a0 + 0.07 + (a1 - a0 - 0.14) * i / 4, v = a0 + 0.07 + (a1 - a0 - 0.14) * (i + 1) / 4; sector(p, sofaAt, R0, R1 - 0.14, u + 0.012, v - 0.012, Y + 0.3, Y + SOFA.h, 'lacquer', i === 2 ? 0x9a5a34 : leather, { gloss: 0.24 });   // (one cushion has been patched)
      sector(p, sofaAt, R1 - 0.14, R1, u + 0.012, v - 0.012, Y + 0.3, Y + 0.76, 'lacquer', leather, { gloss: 0.24 }); const [x, z] = sofaAt(R1 - 0.07, (u + v) / 2); p.add(new THREE.CapsuleGeometry(0.075, (v - u) * (R1 - 0.07) - 0.17, 3, 8).rotateX(PI / 2), { x, y: Y + 0.76, z, ry: -(u + v) / 2, color: 0x7a3e22, mat: 'lacquer', gloss: 0.25 }); }
    for (const [u, v] of [[a0, a0 + 0.07], [a1 - 0.07, a1]]) sector(p, sofaAt, R0, R1, u, v, Y + 0.07, Y + 0.56, 'lacquer', 0x6a3418, { gloss: 0.3 });
    for (let i = 0; i < 6; i++) { const [x, z] = sofaAt(i % 2 ? R0 + 0.07 : R1 - 0.07, a0 + 0.1 + (a1 - a0 - 0.2) * Math.floor(i / 2) / 2); p.cyl(0.025, 0.02, 0.07, 6, { x, y: Y + 0.035, z, color: DARK, mat: 'wood' }); }
    { const [x, z] = sofaAt(R1 - 0.22, a1 - 0.25); p.box(0.3, 0.3, 0.1, { x, y: Y + 0.57, z, ry: -a1 + PI / 2 - 0.2, rx: 0.25, color: 0xc88a3a, mat: 'cloth' }); }
    p.cyl(1.35, 1.35, 0.008, 30, { x: SOFA.x + 0.15, y: Y + 0.004, z: SOFA.z + 0.2, sx: 0.85, color: 0x5a3040, mat: 'carpet', gloss: 0 }); }
  { p.at(LAMP.x, Y, LAMP.z); p.cyl(0.16, 0.18, 0.03, 16, { y: 0.015, color: DARK, mat: 'wood' }); p.rod([0, 0.02, 0], [0, 1.2, 0], 0.016, gold); p.lathe([[0.13, 1.5], [0.23, 1.2], [0.225, 1.2], [0.125, 1.495]], 18, { color: 0xe8b868, mat: 'cloth' }); p.lathe([[0.226, 1.201], [0.126, 1.494]], 18, { color: 0xffc880, mat: 'glow', bright: 1.25, pulse: P.WARM, inside: true }); p.ball(0.045, { y: 1.3, color: 0xfff0c8, mat: 'glow', bright: 2.4, pulse: P.WARM }, 8, 6); p.halo(1.7, 1.7, { y: 1.3, ry: -0.75 - PI / 2, color: 0xffa850, bright: 0.3, pulse: P.WARM }); p.halo(1.5, 1.5, { y: 0.02, rx: -PI / 2, color: 0xffa850, bright: 0.2, pulse: P.WARM }); p.end(); }
  { const w = wallAt('e', 1.45); p.at(w.x + w.nx * 0.02, Y + 1.66, w.z + w.nz * 0.02, w.ry); p.box(0.72, 0.93, 0.03, { color: DARK, mat: 'wood', gloss: 0.4 }); p.end(); }
  { const w = wallAt('e', -1.85); p.at(w.x + w.nx * 0.04, Y + 1.55, w.z + w.nz * 0.04, w.ry); poster(p, art, 'turnir5', 0.46, 0.64, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0.49, '#8a1422'); g.addColorStop(0.51, '#143a8a'); x.fillStyle = g; x.fillRect(0, 0, w, h); word(x, 'TURNIR', w / 2, h * 0.13, h * 0.14, '#ffd23a', { fit: w * 0.88 }); word(x, '5', w * 0.25, h * 0.4, h * 0.34, '#fff', {}); word(x, '5', w * 0.75, h * 0.4, h * 0.34, '#fff', {}); word(x, 'NA', w * 0.5, h * 0.42, h * 0.1, '#ffd23a', {}); word(x, 'SUBOTA 20h', w / 2, h * 0.71, h * 0.095, '#fff', { fit: w * 0.86 }); word(x, 'prijava kod gazde', w / 2, h * 0.86, h * 0.066, '#fff', { fit: w * 0.84 }); }, { px: 230, rz: 0.02, frame: DARK }); p.end(); }
  { const w = wallAt('e', -2.45); p.at(w.x + w.nx * 0.04, Y + 1.6, w.z + w.nz * 0.04, w.ry); poster(p, art, 'cenovnik', 0.44, 0.53, (x, w, h) => { x.fillStyle = '#f0e8d4'; x.fillRect(0, 0, w, h); x.fillStyle = '#5a2a8a'; x.fillRect(0, 0, w, h * 0.2); word(x, 'CENOVNIK', w / 2, h * 0.11, h * 0.115, '#fff', { fit: w * 0.86 }); [['1 sat', '100'], ['3 sata', '250'], ['ceo dan', '600'], ['noć 22–06', '500']].forEach(([a, b], i) => { const y = h * (0.33 + i * 0.165); word(x, a, w * 0.07, y, h * 0.08, '#2a2018', { align: 'left', fit: w * 0.42 }); word(x, b + ' din', w * 0.93, y, h * 0.078, '#b0281e', { align: 'right', fit: w * 0.36 }); }); }, { px: 220, rz: -0.015, frame: DARK }); p.end(); }
  // small warm lamps on the wood
  for (const [side, c] of [['n', 2.3], ['s', -3.55], ['s', 3.0], ['n', -3.5]]) { const w = wallAt(side, c); p.at(w.x, Y + 1.5, w.z, w.ry); p.box(0.07, 0.16, 0.02, { z: 0.035, color: 0xb08a3a, mat: 'chrome' }); p.rod([0, 0, 0.04], [0, 0.03, 0.12], 0.007, { color: 0xb08a3a, mat: 'chrome' }); p.lathe([[0.04, 0.13], [0.07, 0.035], [0.065, 0.035], [0.036, 0.128]], 10, { z: 0.12, color: 0xf0c078, mat: 'glow', bright: 0.75, pulse: P.WARM }); p.halo(0.6, 0.75, { y: 0.08, z: 0.06, color: 0xffa04a, bright: 0.3, pulse: P.WARM }); p.end(); }

  // ---- the cockpit for one: a bucket in a tube frame, a wheel, pedals, three screens round him. Switched off
  { const C = COCKPIT, tube = { color: 0x2a2a32, mat: 'metal', gloss: 0.6, seg: 6 }; p.at(C.x, Y, C.z, C.yaw);
    for (const x of [-0.25, 0.25]) { p.rod([x, 0.04, -0.42], [x, 0.04, 0.72], 0.025, tube); p.rod([x, 0.04, 0.55], [x * 0.5, 0.66, 0.5], 0.022, tube); p.rod([x, 0.04, -0.3], [x, 0.34, -0.3], 0.022, tube); }
    for (const z of [-0.4, 0.7]) p.rod([-0.26, 0.04, z], [0.26, 0.04, z], 0.022, tube);
    p.box(0.44, 0.08, 0.42, { y: 0.34, z: -0.14, rx: -0.1, color: 0x1e1e26, mat: 'cloth' }); p.box(0.44, 0.7, 0.09, { y: 0.68, z: -0.42, rx: -0.28, color: 0x1e1e26, mat: 'cloth' }); for (const x of [-0.24, 0.24]) { p.box(0.08, 0.14, 0.42, { x, y: 0.4, z: -0.14, color: 0x2c2c36, mat: 'cloth' }); p.box(0.08, 0.42, 0.14, { x, y: 0.74, z: -0.4, rx: -0.28, color: 0x2c2c36, mat: 'cloth' }); } p.box(0.1, 0.6, 0.015, { y: 0.69, z: -0.37, rx: -0.28, color: 0x2a8a9a, mat: 'cloth' });
    p.ring(0.14, 0.02, { y: 0.74, z: 0.34, rx: -0.3, color: 0x141418, mat: 'paint', gloss: 0.4 }, 6, 20); for (const a of [0, 2.2, -2.2]) p.rod([0, 0.74, 0.34], [Math.sin(a) * 0.13, 0.74 + Math.cos(a) * 0.125, 0.34 - Math.cos(a) * 0.038], 0.012, { color: 0x34343e, mat: 'metal' }); p.cyl(0.04, 0.04, 0.05, 10, { y: 0.74, z: 0.36, rx: PI / 2 - 0.3, color: 0x2a8a9a, mat: 'lacquer' }); p.rod([0, 0.66, 0.5], [0, 0.74, 0.36], 0.035, tube);
    for (const x of [-0.11, 0, 0.11]) p.box(0.07, 0.13, 0.015, { x, y: 0.14, z: 0.6, rx: 0.5, color: 0x8a8e98, mat: 'chrome' });
    for (const a of [-0.86, 0, 0.86]) { p.at(Math.sin(a) * 0.8, 1.02, Math.cos(a) * 0.8, a + PI); p.box(0.62, 0.37, 0.035, { z: -0.02, color: 0x18181e, mat: 'paint', gloss: 0.4 }); p.flat(0.58, 0.33, { z: -0.001, color: 0x0c1016, mat: 'lacquer', gloss: 0.9 }); p.end(); p.rod([Math.sin(a) * 0.84, 0.04, Math.cos(a) * 0.84], [Math.sin(a) * 0.84, 0.95, Math.cos(a) * 0.84], 0.02, tube); }
    p.end(); }
}

// the padded door at the head of the steps: a leaf on its own, in its hinge's frame, running to +z. Both faces tufted
export function paddedLeaf(q) {
  const { w, h } = PADDED, leather = 0x5a1a24; q.box(0.055, h - 0.04, w, { y: h / 2, z: w / 2, color: leather, mat: 'lacquer', gloss: 0.28, fine: 0.25 });
  for (const s of [-1, 1]) { const X = s * 0.03; for (const [y, hh, z, ww] of [[0.04, 0.08, w / 2, w], [h - 0.06, 0.08, w / 2, w], [h / 2, h - 0.04, 0.035, 0.07], [h / 2, h - 0.04, w - 0.035, 0.07]]) q.box(0.012, hh, ww, { x: X, y, z, color: 0x3a2016, mat: 'wood', gloss: 0.5 });
    for (let i = 0; i < 6; i++) for (let j = 0; j < (i % 2 ? 2 : 3); j++) { const y = 0.3 + i * 0.29, z = w * (i % 2 ? 0.36 + j * 0.28 : 0.22 + j * 0.28); if (Math.hypot(y - 1.55, z - w / 2) < 0.2) continue; q.ball(0.015, { x: X, y, z, color: 0xc89a48, mat: 'chrome' }, 6, 4); for (const t of [-1, 1]) q.box(0.004, 0.3, 0.008, { x: s * 0.028, y: y + 0.07, z: z + t * 0.07, rx: t * 0.77, color: 0x3a0e16, mat: 'paint' }); }
    q.ring(0.13, 0.022, { x: X, y: 1.55, z: w / 2, ry: PI / 2, color: 0xc89a48, mat: 'chrome' }, 6, 20); q.add(new THREE.CircleGeometry(0.12, 20), { x: s * 0.0285, y: 1.55, z: w / 2, ry: s * PI / 2, color: 0xffa050, mat: 'glow', bright: 0.8, pulse: P.WARM });
    q.rod([s * 0.07, 0.95, w - 0.13], [s * 0.07, 1.2, w - 0.13], 0.014, { color: 0xc89a48, mat: 'chrome' }); for (const y of [0.97, 1.18]) q.rod([X, y, w - 0.13], [s * 0.07, y, w - 0.13], 0.01, { color: 0xc89a48, mat: 'chrome' }); }
}
