// B / shell: the room box and the wall plan's fixed spans: mustard medallion wallpaper over a teal boarded dado, a red kilim on the floor and one on the wall,
// heavy rust drapes with lace, a cast-iron radiator, plants on the sill (the door, the socks and all the furniture are their own slots).
// Origin: the room's centre on the floor, in room coordinates (x east, z south, y up). 6 x 6 x 2.6 m.
// (the looks round, 22 Dec: drawn again from the same plan. The pictures are shell-paint.js; the light a real room has in its corners is in the walls' own
// colours (tint); snow falls outside, people across the street come and go: userData.update, userData.react.)
import { PI, TAU, PAL, mix, R, worldUV } from './util.js';
import { loft, lathe, easedBox, FineMesher } from '../fine.js';
import { kind } from '../../mats.js';
import { paintPaper, paintHerringbone, paintRug, paintLaceFine, paintDusk, paintSnow, paintAge, AGE, BLOCKS } from './shell-paint.js';

const H = 2.6, HALF = 3;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// how much of the lamp's light a spot of the shell has: less in the corners, under the ceiling and by the floor (there is no light in the game that does this)
function tint(x, y, z) {
  const ex = HALF - Math.abs(x), ez = HALF - Math.abs(z), a = Math.min(ex, ez) < 0.02 ? Math.max(ex, ez) : Math.min(ex, ez);          // on a wall: how far to the next corner
  let k = 0.66 + 0.34 * ss(0, 0.75, a); k *= 0.80 + 0.20 * ss(0, 0.5, H - y); k *= 0.84 + 0.16 * ss(0, 0.5, y); return k;
}
// a geometry's vertex colours from tint(), times a colour
function bake(THREE, geo, col = 0xffffff, f = tint) { const p = geo.attributes.position, c = new THREE.Color(col), a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = f(p.getX(i), p.getY(i), p.getZ(i)); a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k * (0.97 + 0.03 * k); a[i * 3 + 2] = c.b * k * (0.92 + 0.08 * k); } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; }

export function buildShell(THREE, kit) {
  const { lambert, basic, canvasTex } = kit, Mesher = FineMesher, g = new THREE.Group(); g.name = 'shell';
  const wrap = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }, add = (geo, mat, name) => { const o = new THREE.Mesh(geo, mat); o.name = name; g.add(o); return o; };
  const rand = R(21);

  // ------------------------------------------------------------------ the wallpaper: panels round the window
  const wp = new kit.Mesher(), rect = (wall, u0, u1, v0, v1) => {
    const u = (u0 + u1) / 2, v = (v0 + v1) / 2, w = u1 - u0, h = v1 - v0, o = { color: 0xffffff, grad: 0, plain: true }, q = new THREE.PlaneGeometry(w, h, Math.ceil(w / 0.25), Math.ceil(h / 0.2));
    if (wall === 'N') wp.add(q, { ...o, x: u, y: v, z: -HALF }); if (wall === 'S') wp.add(q, { ...o, x: u, y: v, z: HALF, ry: PI });
    if (wall === 'E') wp.add(q, { ...o, x: HALF, y: v, z: u, ry: -PI / 2 }); if (wall === 'W') wp.add(q, { ...o, x: -HALF, y: v, z: u, ry: PI / 2 });
  };
  for (const w of ['S', 'W', 'N']) rect(w, -HALF, HALF, 0.78, H);
  rect('E', -HALF, -0.8, 0.78, H); rect('E', 0.8, HALF, 0.78, H); rect('E', -0.8, 0.8, 0.78, 0.85); rect('E', -0.8, 0.8, 2.2, H);           // the window's hole: z -0.8..0.8, 0.85..2.2
  const wg = wp.build(); wg.deleteAttribute('guv'); bake(THREE, worldUV(wg, 1 / 0.9));
  add(wg, lambert({ map: wrap(canvasTex(1024, 1024, paintPaper)), side: THREE.DoubleSide }), 'walls');

  // ------------------------------------------------------------------ the floor: herringbone, a dark frieze along the walls
  { const f = new THREE.PlaneGeometry(6, 6, 16, 16).rotateX(-PI / 2), p = f.attributes.position, uv = f.attributes.uv, k = 1 / 1.12 * Math.SQRT1_2; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) * k, (p.getX(i) - p.getZ(i)) * k);
    bake(THREE, f, 0xffffff, (x, y, z) => { const e = Math.min(HALF - Math.abs(x), HALF - Math.abs(z)); return 0.62 + 0.38 * ss(0, 1.0, e); });
    add(f, lambert({ map: wrap(canvasTex(1024, 1024, paintHerringbone)) }), 'floor'); }

  // ------------------------------------------------------------------ the rugs. On the floor: 3.4 (x) by 2.6 (z), a body of its own, gently wavy, one corner kicked over
  const pile = (geo) => bake(THREE, geo, 0xffffff, () => 1);
  { const W = 3.4, D = 2.6, top = (u, v) => { const x = (u - 0.5) * W, z = (0.5 - v) * D, e = Math.min(u, 1 - u, v, 1 - v); return [x, 0.004 + 0.012 * Math.min(1, e * 40) + 0.0035 * Math.sin(x * 4.1 + 1) * Math.sin(z * 3.7) * Math.min(1, e * 8), z]; };
    const geo = loft(top, 40, 30), p = geo.attributes.position, c0 = [-1.7, 1.3], n = [0.78, -0.62];                                            // the corner toward the sofa and the stove folds over on itself
    const fold = 0.27, rr = 0.026; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), t = fold - ((x - c0[0]) * n[0] + (z - c0[1]) * n[1]); if (t <= 0) continue; const a = t / rr, off = a < PI ? -rr * Math.sin(a) : t - rr * PI, up = a < PI ? rr * (1 - Math.cos(a)) : rr * 2 * Math.exp(-(a - PI) * 0.12) + 0.006; p.setXYZ(i, x + n[0] * (t + off), p.getY(i) + up, z + n[1] * (t + off)); }
    geo.computeVertexNormals();
    add(pile(geo), lambert({ map: canvasTex(1000, 760, (x, w, h) => paintRug(x, w, h, { gw: 200, gh: 152, n: 3, along: 'x' })), side: THREE.DoubleSide }), 'floorRug'); }
  // ... and on the west wall over the sofa: 2.0 wide (z), 1.0..2.4 high, heavy: it hangs in slow folds from its rod
  { const geo = loft((u, v) => { const z = (0.5 - u) * 2.0, y = 1.0 + v * 1.4, s = 1 - v; return [-HALF + 0.03 + 0.014 * s * Math.sin(z * 7.3 + 0.6) + 0.006 * s, y - 0.008 * Math.pow(Math.sin(u * PI * 8), 2) * v, z]; }, 48, 10);
    add(pile(geo), lambert({ map: canvasTex(1000, 700, (x, w, h) => paintRug(x, w, h, { gw: 200, gh: 140, n: 3, along: 'x', seed: 9 })), side: THREE.DoubleSide }), 'hangingRug'); }

  // ------------------------------------------------------------------ the evening outside: the painted dusk, the lit windows (theirs), two sheets of falling snow
  const OX = HALF + 0.095, OW = 3.4, OH = 2.2, OY = 1.45, pane = (w, h, x, y, z) => new THREE.PlaneGeometry(w, h).rotateY(-PI / 2).translate(x, y, z), sky = basic({ map: canvasTex(1024, 662, paintDusk), fog: false }); sky.vertexColors = false;
  add(pane(OW, OH, OX, OY, 0), sky, 'outside');
  const lit = [], lpos = [], lcol = [], lidx = [], LIT = [[1, 0.80, 0.36], [1, 0.72, 0.30], [1, 0.88, 0.56], [0.55, 0.72, 1]], OFF = [0.085, 0.07, 0.17];
  for (const [bx, bw, bh] of BLOCKS) { const cols = Math.max(3, Math.round(bw * 34)), rows = Math.round(bh * 17);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { if (j > rows - 1 || rand() < 0.12) continue; const u = bx + bw * (0.07 + (i + 0.2) * 0.8 / cols), v = bh - (j + 0.55) * (1 / 24), z = (u - 0.5) * OW, y = OY - OH / 2 + v * OH, w = bw * OW * 0.5 / cols, h = 0.05, s = lpos.length / 3; if (v < 0.09) continue;
      if (BLOCKS.slice(5).some(([x2, w2, h2]) => bx !== x2 && u > x2 - 0.012 && u < x2 + w2 && v < h2)) continue;                              // (behind a nearer block)
      lpos.push(OX - 0.004, y, z, OX - 0.004, y, z + w, OX - 0.004, y + h, z + w, OX - 0.004, y + h, z); lidx.push(s, s + 2, s + 1, s, s + 3, s + 2); const tv = rand() < 0.16; lit.push({ v: s, on: rand() < 0.42, c: tv ? 3 : (rand() * 3) | 0, tv, ph: rand() * 9 }); for (let k = 0; k < 4; k++) lcol.push(...OFF); } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lpos, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(lcol, 3)); lg.setIndex(lidx);
  add(lg, basic({ fog: false, side: THREE.DoubleSide }), 'homes'); const hc = lg.attributes.color, paint = (q, k = 1) => { const c = q.on ? LIT[q.c] : OFF, m = q.on ? k : 1; for (let i = 0; i < 4; i++) hc.setXYZ(q.v + i, c[0] * m, c[1] * m, c[2] * m); };
  for (const q of lit) paint(q);
  const snowT = [1.5, 2.6].map((rep, i) => { const t = canvasTex(256, 256, paintSnow); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep * 1.15, rep); const m = basic({ map: t, transparent: true, depthWrite: false, fog: false, opacity: i ? 0.7 : 0.95 }); m.vertexColors = false; const o = add(pane(1.62, 1.4, HALF + 0.088 - i * 0.003, 1.525, 0), m, 'snow' + i); o.renderOrder = 1; return t; });

  // ------------------------------------------------------------------ everything geometric: one mesh with vertex colours, grain and metal
  const m = new Mesher(), CREAM = PAL.cream, RUST = 0xa8502c, GOLD = PAL.brass, WX = HALF, T = (geo, o = {}) => m.add(geo, { grad: 0, ...o });
  const shade = (w, h, d, o) => m.box(w, h, d, o);
  // the ceiling: a grid with the corners' dark in it, a plaster rose round the lamp's cord, a moulded cove
  { const c = new THREE.PlaneGeometry(6, 6, 14, 14).rotateX(PI / 2).translate(0, H, 0); const cc = bake(THREE, c, 0xf6e8c8, (x, y, z) => { const e = Math.min(HALF - Math.abs(x), HALF - Math.abs(z)); return 0.7 + 0.3 * ss(0, 1.2, e); }); add(cc, lambert(), 'ceiling_plaster'); }
  T(lathe([[0.36, 0.0], [0.35, -0.012], [0.31, -0.02], [0.3, -0.034], [0.25, -0.03], [0.2, -0.042], [0.13, -0.05], [0.1, -0.075], [0.03, -0.08]].reverse(), 28), { y: H, color: 0xfff6dc });
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; m.sphere(0.022, { x: Math.cos(a) * 0.275, z: Math.sin(a) * 0.275, y: H - 0.034, sy: 0.5, color: 0xfff2d0, grad: 0 }, 7, 5); }
  { const prof = [[0, 0], [0.012, 0.0], [0.022, 0.02], [0.05, 0.045], [0.085, 0.07], [0.1, 0.09], [0.105, 0.1]];                                       // out from the wall, up
    for (let s = 0; s < 4; s++) { const geo = loft((u, v) => { const i = v * (prof.length - 1), a = prof[Math.floor(i)], b = prof[Math.min(prof.length - 1, Math.floor(i) + 1)], t = i - Math.floor(i), o = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; return [(u - 0.5) * 2 * (HALF - o), H - 0.1 + y, -HALF + o]; }, 8, 6, { exact: true }); geo.rotateY(s * PI / 2); T(geo, { color: 0xfff0cc, color2: 0xe8d6ac }); } }
  // the dado: painted boards with a groove between each two, a cream rail and a dark skirting. (Behind the wall unit nobody sees it: plain there.)
  const boards = new Mesher();
  for (let s = 0; s < 4; s++) { const n = 44, bw = 6 / n, wall = ['N', 'W', 'S', 'E'][s];
    for (let i = 0; i < n; i++) { const c = -3 + (i + 0.5) * bw, hid = wall === 'S' && Math.abs(c) < 1.5, tone = mix(0x2c8472, rand() < 0.5 ? 0x226656 : 0x3a9a86, rand() * 0.45), b = hid ? new THREE.PlaneGeometry(bw, 0.72).translate(0, 0, 0.012) : loft((u, v) => { const e = 0.009, x = u < 0.1 ? 0 : u < 0.4 ? e : u < 0.7 ? bw - e : bw, z = u < 0.1 || u > 0.9 ? 0.004 : 0.014; return [x - bw / 2, (v - 0.5) * 0.72, z]; }, 3, 1); if (!hid) b.computeVertexNormals();
      b.translate(c, 0.44, -HALF); b.rotateY(s * PI / 2); boards.add(b, { color: mix(tone, 0x10281f, 0.34), color2: tone, grad: 0.12, plain: true }); } }
  { const bg = boards.build(); const p = bg.attributes.position, c = bg.attributes.color; for (let i = 0; i < p.count; i++) { const k = 0.72 + 0.28 * ss(0, 0.8, Math.max(HALF - Math.abs(p.getX(i)), HALF - Math.abs(p.getZ(i))) < 0.05 ? 0 : Math.max(HALF - Math.abs(p.getX(i)), HALF - Math.abs(p.getZ(i)))); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } add(bg, kind(lambert(), 'satin'), 'dado'); }
  const run = (s, y, h, d, col, col2, ease) => { const b = easedBox(6, h, d, ease); b.translate(0, y, -HALF + d / 2); b.rotateY(s * PI / 2); m.add(b, { color: col, color2: col2, grad: 0.15 }); };
  for (let s = 0; s < 4; s++) { run(s, 0.812, 0.03, 0.044, 0xf4e8ca, 0xfffaea, 0.012); run(s, 0.786, 0.026, 0.026, CREAM, 0xe0cfa2, 0.006); run(s, 0.05, 0.1, 0.03, 0x3a1c10, 0x542b19, 0.008); run(s, 0.013, 0.026, 0.044, 0x3a1c10, 0x4c2616, 0.01); }
  // light switches and a socket, because every flat has a wobbly one
  for (const [x, y, z, ry] of [[-1.12, 1.25, -HALF + 0.008, 0], [-1.72, 1.25, HALF - 0.008, PI]]) { m.box(0.085, 0.085, 0.014, { x, y, z, ry, rz: 0.06, color: 0xf4efe0, grad: 0.1 }); m.box(0.032, 0.052, 0.02, { x, y, z: z + (ry ? -0.01 : 0.01), ry, rz: 0.06, color: 0xd8d0b8, grad: 0 }); }

  // ---------------- the window: z -0.8..0.8, sill 0.85, top 2.2, reveal 0.14 deep, double casement with a transom, brass bolts, snow on the ledge outside
  const wc = 0xf6f1e3, wo = { color: wc, color2: 0xfffcf2, grad: 0.12 };
  shade(0.1, 0.07, 1.78, { x: WX + 0.05, y: 0.815, z: 0, ...wo }); shade(0.1, 0.07, 1.78, { x: WX + 0.05, y: 2.235, z: 0, ...wo });
  for (const s of [-1, 1]) shade(0.1, 1.42, 0.07, { x: WX + 0.05, y: 1.525, z: s * 0.835, ...wo });
  const FX = WX + 0.055;
  for (const y of [0.88, 2.17]) shade(0.05, 0.06, 1.6, { x: FX, y, z: 0, ...wo }); for (const s of [-1, 1]) shade(0.05, 1.35, 0.06, { x: FX, y: 1.525, z: s * 0.77, ...wo });
  shade(0.06, 1.3, 0.075, { x: FX - 0.008, y: 1.525, z: 0, ease: 0.016, ...wo }); shade(0.055, 0.05, 1.6, { x: FX - 0.006, y: 1.82, z: 0, ease: 0.014, ...wo });
  m.box(0.02, 0.15, 0.028, { x: FX - 0.044, y: 1.42, z: 0.0, color: 0xc99a3c }); m.rod([FX - 0.052, 1.45, 0], [FX - 0.085, 1.45, 0], 0.009, { color: 0xc99a3c, seg: 8 }); m.capsule(0.011, 0.09, { x: FX - 0.09, y: 1.41, z: 0, color: 0xc99a3c, color2: 0xf0c860 });
  for (const z of [-0.66, -0.42, -0.2, 0.18, 0.4, 0.64]) m.sphere(0.12, { x: WX + 0.082, y: 0.905, z, sx: 0.06, sy: 0.22 + 0.1 * Math.abs(Math.sin(z * 9)), sz: 1.3, color: 0xe9eefc, grad: 0 }, 10, 6);   // snow lying against the panes
  shade(0.34, 0.045, 1.9, { x: WX - 0.12, y: 0.85, z: 0, ease: 0.018, color: 0xf2ead4, color2: 0xfff8e8, grad: 0.15 });

  // ---------------- the radiator under it: 14 cast sections with round heads, a valve, a pipe to the floor, a chipped foot
  for (let i = 0; i < 14; i++) { const z = -0.62 + i * (1.24 / 13), c = { color: 0xefe9d8, color2: 0xfffaf0, grad: 0.3 }; m.box(0.09, 0.5, 0.058, { x: WX - 0.1, y: 0.42, z, ease: 0.014, ...c }); m.capsule(0.031, 0.5, { x: WX - 0.146, y: 0.42, z, ...c }, 4, 9); m.sphere(0.042, { x: WX - 0.11, y: 0.685, z, sx: 1.25, sy: 0.7, sz: 0.75, ...c }, 6, 4); }
  for (const y of [0.16, 0.69]) m.box(0.075, 0.04, 1.34, { x: WX - 0.12, y, z: 0, color: 0xe6e0d0, grad: 0.2 });
  for (const s of [-1, 1]) m.cyl(0.02, 0.02, 0.16, 8, { x: WX - 0.12, y: 0.08, z: s * 0.55, color: 0xcfc8b4 }); m.cyl(0.03, 0.03, 0.05, 8, { x: WX - 0.16, y: 0.16, z: -0.68, rx: PI / 2, color: 0xa8342a });

  // ---------------- three plants on the sill: a cactus in a terracotta pot, a spider plant, a geranium in a coffee tin; under each a saucer
  const pot = (z, col, r, h) => { T(lathe([[0, 0], [r * 0.72, 0], [r * 0.78, h * 0.1], [r * 0.97, h * 0.8], [r * 1.12, h * 0.82], [r * 1.14, h], [r * 0.98, h], [r * 0.92, h * 0.9], [0, h * 0.9]], 18), { x: WX - 0.15, y: 0.884, z, color: mix(col, 0, 0.12), color2: mix(col, 0xffffff, 0.2), plain: true }); T(lathe([[0, 0], [r * 0.9, 0], [r * 1.25, 0.014], [r * 1.2, 0.016], [r * 0.85, 0.006], [0, 0.006]], 18), { x: WX - 0.15, y: 0.874, z, color: 0xd8b890, plain: true }); m.cyl(r * 0.9, r * 0.9, 0.01, 12, { x: WX - 0.15, y: 0.884 + h * 0.92, z, color: 0x3a2214, plain: true }); };
  const px = WX - 0.15, blade = (z0, y0, a, L, up, w, c, c2) => T(loft((u, v) => { const t = v, r = L * (t * 0.75 + 0.25 * t * t), y = up * Math.sin(t * PI * 0.72) - up * 0.55 * t * t, W = w * Math.sin(Math.min(1, t * 1.15 + 0.12) * PI) * (u - 0.5), nx = -Math.sin(a), nz = Math.cos(a); return [px + Math.cos(a) * r + nx * W, y0 + y + Math.abs(u - 0.5) * w * 0.3, z0 + Math.sin(a) * r + nz * W]; }, 2, 7), { color: c, color2: c2, plain: true });
  pot(-0.55, 0xd8642a, 0.075, 0.12);
  { const rib = (r, h, o) => { const geo = loft((u, v) => { const a = u * TAU, k = 1 + 0.12 * Math.cos(a * 9), t = v * PI / 2, y = v < 0.55 ? v / 0.55 * h * 0.7 : h * 0.7 + Math.sin((v - 0.55) / 0.45 * PI / 2) * h * 0.3, rr = v < 0.55 ? r * (0.86 + 0.14 * Math.sin(v / 0.55 * PI / 2)) : r * Math.cos((v - 0.55) / 0.45 * PI / 2); void t; return [Math.cos(a) * rr * k, y, -Math.sin(a) * rr * k]; }, 36, 9, { closed: true }); T(geo, { color: 0x3a8a44, color2: 0x7ac060, plain: true, ...o }); };
    rib(0.05, 0.25, { x: px, y: 0.985, z: -0.55 }); rib(0.028, 0.11, { x: px, y: 1.11, z: -0.505, rx: 0.55 }); rib(0.024, 0.09, { x: px - 0.03, y: 1.08, z: -0.585, rx: -0.7 }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; m.sphere(0.013, { x: px + Math.cos(a) * 0.016, y: 1.243, z: -0.55 + Math.sin(a) * 0.016, sy: 0.6, color: 0xf06a98, color2: 0xffb0cc, plain: true }, 6, 5); } }
  pot(0.0, 0x3a6aa8, 0.085, 0.13); for (let i = 0; i < 17; i++) blade(0, 1.0, i * 2.4, 0.13 + (i % 4) * 0.03, 0.11 + (i % 3) * 0.045, 0.026, i % 2 ? 0x4c9a34 : 0x86c24e, i % 2 ? 0x8ed060 : 0xd8eab0);
  pot(0.55, 0xe8c42a, 0.08, 0.13); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.035 + 0.075 * Math.sqrt(i / 13), y = 1.18 - r * 0.7 + 0.02 * (i % 3); m.rod([px, 1.0, 0.55], [px + Math.cos(a) * r, y, 0.55 + Math.sin(a) * r], 0.0035, { color: 0x5a9a44, seg: 4, plain: true }); m.sphere(0.04, { x: px + Math.cos(a) * r, y: y + 0.004, z: 0.55 + Math.sin(a) * r, sy: 0.22, rz: -Math.cos(a) * 0.4, rx: Math.sin(a) * 0.4, color: 0x3f8f3f, color2: 0x7cc25e, plain: true }, 8, 5); }
  for (const [dx, dz, y] of [[0, 0, 1.33], [-0.05, 0.05, 1.27], [0.03, -0.06, 1.26]]) { m.rod([px, 1.1, 0.55], [px + dx, y, 0.55 + dz], 0.004, { color: 0x5a9a44, seg: 5, plain: true }); for (let k = 0; k < 12; k++) { const a = k * 2.4, q = 0.012 + 0.018 * Math.sqrt(k / 12); m.sphere(0.014, { x: px + dx + Math.cos(a) * q, y: y + 0.03 - q * 0.8, z: 0.55 + dz + Math.sin(a) * q, color: k % 3 ? 0xe0182e : 0xff4c52, plain: true }, 5, 4); } }

  // ---------------- drapes: heavy rust cloth in deep folds, caught at a sash and let out again, a gold braid down the edge and round the hem; a swagged pelmet
  const cloth = new Mesher();
  m.cyl(0.015, 0.015, 3.0, 8, { x: WX - 0.2, y: 2.4, z: 0, rx: PI / 2, color: 0xc99a3c, color2: 0xf0c860, grad: 0.2 });
  for (const s of [-1, 1]) {
    m.sphere(0.036, { x: WX - 0.2, y: 2.4, z: s * 1.52, color: 0xc99a3c, color2: 0xf0c860, grad: 0.1 }, 10, 8); m.cone(0.022, 0.05, 8, { x: WX - 0.2, y: 2.4, z: s * 1.565, rx: s * PI / 2, color: 0xc99a3c });
    const TIE = 1.13, wide = (y) => { const d = (y - TIE), k = Math.exp(-(d * d) / (d > 0 ? 0.16 : 0.10)); return [0.80 + 0.30 * k + (d < 0 ? 0.06 * (1 - k) : 0), 1.53 - 0.06 * k, k]; };
    const NF = 8, fold = (u, v, off = 0) => { const y = 0.035 + v * 2.36, [a, b, k] = wide(y), ph = u * NF * TAU, amp = (0.036 - 0.014 * k) * (0.75 + 0.25 * Math.sin(u * 17 + 2)); return [WX - 0.185 - amp * Math.cos(ph + 0.5 * Math.sin(y * 2.2 + u * 4)) - 0.05 * k * Math.sin(u * PI) - off, y + 0.012 * Math.cos(ph) * (1 - v), s * (a + (b - a) * u)]; };
    const row = (v) => (v < 0.5 / 26 ? 0 : v < 1.5 / 26 ? 0.03 : v < 2.5 / 26 ? 0.0302 : 0.0302 + (v - 2 / 26) * 0.9698 / (24 / 26)), sheet = loft((u, v) => fold(u, row(v)), 96, 26, { exact: true }); { const p = sheet.attributes.position, n = p.count, col = new Float32Array(n * 3), c0 = new THREE.Color(mix(RUST, 0x1c0804, 0.62)), c1 = new THREE.Color(mix(RUST, 0xffa468, 0.16)), gc = new THREE.Color(0xc8902c), c = new THREE.Color(); for (let i = 0; i < n; i++) { const u = (i % 97) / 96, v = row(Math.floor(i / 97) / 26), dep = 0.5 + 0.5 * Math.cos(u * NF * TAU + 0.5 * Math.sin((0.035 + v * 2.36) * 2.2 + u * 4)); c.copy(c0).lerp(c1, 0.12 + 0.88 * Math.pow(dep, 0.8)); if (v < 0.0301 || u < 0.016) c.copy(gc).multiplyScalar(0.6 + 0.5 * dep); c.multiplyScalar(0.78 + 0.22 * ss(0, 0.5, v) ); col.set([c.r, c.g, c.b], i * 3); } sheet.userData.col = col; }
    const at = cloth.col.length / 3; cloth.add(sheet, { color: 0xffffff, grad: 0, plain: true }); const col = sheet.userData.col; for (let i = 0; i < col.length; i++) cloth.col[at * 3 + i] = col[i];
    // the sash and its tassel, tied to a brass hook in the wall
    { const [a, b] = wide(TIE), sash = loft((u, v) => { const t = u * TAU, zc = (a + b) / 2, rz = (b - a) / 2 + 0.018; return [WX - 0.2 - 0.075 * Math.cos(t) + 0.006 * Math.sin(v * PI), TIE + 0.05 * Math.sin(t) * 0.25 + (v - 0.5) * 0.06 + 0.03 * Math.sin(t) * s, s * (zc + rz * Math.sin(t))]; }, 28, 3, { closed: true }); cloth.add(sash, { color: 0xb87c1e, color2: 0xf0c050, grad: 0, plain: true });
      const tz = s * (a + 0.02); cloth.sphere(0.022, { x: WX - 0.275, y: TIE - 0.05, z: tz, color: 0xf0c050, plain: true }, 9, 7); cloth.cone(0.03, 0.12, 10, { x: WX - 0.275, y: TIE - 0.12, z: tz, color: 0xc88c26, color2: 0xf0c050, plain: true }); }
  }
  // the pelmet: five swags with a gold fringe
  for (let k = 0; k < 5; k++) { const z0 = -1.5 + k * 0.6, geo = loft((u, v) => { const t = v, drop = 0.06 + 0.12 * Math.sin(u * PI), z = z0 + u * 0.6, y = 2.43 - t * drop - 0.012, x = WX - 0.235 - 0.022 * Math.sin(t * PI) - 0.014 * Math.sin(t * PI * 5) * Math.sin(u * PI) - 0.02 * Math.sin(u * PI); return [x, y, z]; }, 14, 10); cloth.add(geo, { color: mix(RUST, 0x2a0c06, 0.35), color2: mix(RUST, 0xffb070, 0.12), grad: 0, plain: true });
    for (let i = 0; i < 15; i++) { const u = (i + 0.5) / 15; cloth.cone(0.0085, 0.036, 4, { x: WX - 0.24 - 0.02 * Math.sin(u * PI), y: 2.43 - (0.06 + 0.12 * Math.sin(u * PI)) - 0.026, z: z0 + u * 0.6, color: i % 2 ? 0xe0a838 : 0xb87c1e, plain: true }); } cloth.sphere(0.02, { x: WX - 0.25, y: 2.41, z: z0, color: 0xe0a838, plain: true }, 8, 6); }
  cloth.box(0.09, 0.02, 3.06, { x: WX - 0.2, y: 2.435, z: 0, color: mix(RUST, 0x2a0c06, 0.4), plain: true });
  { const cg = cloth.build(); cg.deleteAttribute('guv'); add(cg, lambert({ side: THREE.DoubleSide }), 'drape'); }

  // ---------------- the lace: a short frill under the pelmet and a sheet each side, each its own so the draught moves it
  const laceMat = kind(new THREE.MeshLambertMaterial({ map: (() => { const t = canvasTex(512, 1024, paintLaceFine); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; })(), transparent: true, side: THREE.DoubleSide, depthWrite: false, color: 0xfff6e0, emissive: 0x2a2a38 }), 'cloth'), laces = [];
  for (const [z0, z1, y0, y1, nf, amp, ur] of [[0.02, 0.84, 0.905, 2.33, 7, 0.014, 1.7], [-0.02, -0.84, 0.905, 2.33, 7, 0.014, 1.7]]) {
    const geo = loft((u, v) => { const zz = z0 + (z1 - z0) * (u + 0.35 * (1 - u) * Math.pow(1 - v, 1.5) * 0.55); return [-amp * Math.sin(u * nf * TAU) * (0.6 + 0.4 * (1 - v)), (v - 1) * (y1 - y0), zz]; }, 56, 8), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * ur);
    const o = add(geo, laceMat, 'lace'); o.position.set(WX - 0.115, y1, 0); o.renderOrder = 2; laces.push(o);
  }

  // the hanging rug's rod: a dowel with two brass knobs, loops of cord, a row of tassels
  m.cyl(0.018, 0.018, 2.2, 8, { x: -HALF + 0.05, y: 2.415, z: 0, rx: PI / 2, color: 0x6a3a1e, grad: 0.2 }); for (const s of [-1, 1]) m.sphere(0.036, { x: -HALF + 0.05, y: 2.415, z: s * 1.1, color: 0xc99a3c, color2: 0xf0c860, grad: 0.1 }, 10, 8);
  for (let i = 0; i < 9; i++) m.torus(0.024, 0.006, { x: -HALF + 0.05, y: 2.408, z: -0.94 + i * 0.235, color: 0xf0e0b0, plain: true }, 5, 10);
  for (let i = 0; i < 27; i++) { const z = -0.975 + i * 0.075, c = i % 3 === 1 ? 0xc42030 : i % 3 ? 0x24305e : 0xf0e0b0; m.sphere(0.012, { x: -HALF + 0.045, y: 0.985, z, color: c, plain: true }, 6, 4); m.cone(0.017, 0.085, 6, { x: -HALF + 0.045, y: 0.94, z, color: c, color2: mix(c, 0xffffff, 0.2), plain: true }); }
  // the floor rug's fringe: along both short ends, cream strands that lie as they were last walked on
  for (const sx of [-1, 1]) for (let i = 0; i < 62; i++) { const z = -1.27 + i * (2.54 / 61); if (sx < 0 && z > 1.27 - 0.30) continue; const a = (rand() - 0.5) * 0.55, L = 0.085 + rand() * 0.03; m.add(new THREE.BoxGeometry(L, 0.007, 0.017), { x: sx * (1.695 + L / 2 * Math.cos(a)), y: 0.0045, z: z + Math.sin(a) * L / 2, ry: -a * sx, color: 0xf0e2bc, plain: true }); }

  const mg = m.build(); if (mg.attributes.guv) { mg.setAttribute('uv', mg.attributes.guv); mg.deleteAttribute('guv'); }
  add(mg, kit.grain(lambert({ side: THREE.DoubleSide })), 'shellBody');

  // ------------------------------------------------------------------ what forty years leave: one see-through sheet of marks, laid on the walls and the ceiling
  { const pos = [], uv = [], idx = [], col = [], put = (cell, w, h, M4, a = 1) => { const u0 = (cell % 4) / 4, v0 = 1 - Math.floor(cell / 4) / 2, s = pos.length / 3, v = new THREE.Vector3(); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(x * w / 2, y * h / 2, 0).applyMatrix4(M4); pos.push(v.x, v.y, v.z); uv.push(u0 + (x + 1) / 8, v0 - 0.5 + (y + 1) / 4); col.push(1, 1, 1, a); } idx.push(s, s + 1, s + 2, s, s + 2, s + 3); };
    const on = (wall, along, y, rz = 0) => { const M4 = new THREE.Matrix4(), d = 0.003, W = { N: [0, along, -HALF + d], S: [PI, along, HALF - d], W: [PI / 2, -HALF + d, along], E: [-PI / 2, HALF - d, along] }[wall]; const e = new THREE.Euler(0, W[0], rz, 'YXZ'); return M4.compose(new THREE.Vector3(W[1], y, W[2]), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(1, 1, 1)); };
    const up = (x, z, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, H - 0.003, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2, 0, rz)), new THREE.Vector3(1, 1, 1));
    put(AGE.stain, 1.5, 1.25, up(1.9, -1.9, 0.6)); put(AGE.crack, 1.3, 1.3, up(-1.1, 1.3, 0.4)); put(AGE.soot, 1.0, 1.0, on('W', 2.5, 2.05), 0.8); put(AGE.soot, 0.8, 0.8, up(-2.55, 2.5), 0.7);
    put(AGE.pale, 0.42, 0.52, on('N', -0.35, 1.98), 1); put(AGE.kid, 0.46, 0.46, on('E', 2.0, 1.12), 0.85);
    put(AGE.web, 0.34, 0.34, on('N', -2.83, 2.33), 0.9);
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ag.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ag.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); ag.setIndex(idx); ag.computeVertexNormals();
    const o = add(ag, new THREE.MeshLambertMaterial({ map: canvasTex(1024, 512, paintAge), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'age'); o.renderOrder = 1; }

  // where the foundation hangs the picked socks: the middle of the radiator's top front edge (the top bar's room-side face)
  const rt = new THREE.Object3D(); rt.name = 'radiatorTop'; rt.position.set(WX - 0.12 - 0.05, 0.725, 0); g.add(rt);

  // ------------------------------------------------------------------ what moves: the snow, the lace in the draught, the neighbours; a goal and half the block is on its feet
  let t = 0, next = 1.5, cheer = 0, beat = 0;
  g.userData.update = (dt) => {
    t += dt; snowT[0].offset.set(0.02 * Math.sin(t * 0.4), (t * 0.14) % 1); snowT[1].offset.set(0.03 * Math.sin(t * 0.3 + 2), (t * 0.085) % 1);
    laces[0].rotation.z = 0.012 * Math.sin(t * 0.7) + 0.006 * Math.sin(t * 1.9); laces[1].rotation.z = 0.012 * Math.sin(t * 0.7 + 1.1) + 0.006 * Math.sin(t * 1.6);
    beat -= dt; next -= dt; cheer = Math.max(0, cheer - dt); let ch = false;
    if (next <= 0) { next = 1.2 + rand() * 3.5; const q = lit[(rand() * lit.length) | 0]; q.on = !q.on; paint(q); ch = true; }
    if (beat <= 0) { beat = 0.11; for (const q of lit) if (cheer > 0 ? (q.ph < 5) : (q.tv && q.on)) { const was = q.on; if (cheer > 0) q.on = true; paint(q, cheer > 0 ? 0.75 + 0.45 * Math.sin(t * 21 + q.ph * 3) : 0.75 + 0.3 * Math.sin(t * 7 + q.ph) * Math.sin(t * 2.3 + q.ph * 2)); q.on = was; ch = true; } if (cheer <= 0 && cheer !== -1 && lit.dirty) { lit.dirty = false; for (const q of lit) paint(q); } }
    if (ch) hc.needsUpdate = true;
  };
  g.userData.react = (what) => { if (what === 'goal') { cheer = 4; lit.dirty = true; } };
  return g;
}
