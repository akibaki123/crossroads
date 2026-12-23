// ROOM VERSION A, slot `shell`: the room box and every fixed span of the wall plan (room coordinates, origin the room's centre on the floor).
// Peach wallpaper, a dark parquet floor, a cream ceiling with coving and a rose, the window (white frame, lace, beige drapes under a wooden
// pelmet, a ribbed radiator and three pot plants on the sill, an evening outside), the red kilims (floor and wall).
// The north wall has no door (its own slot). Marker radiatorTop. Meshes: solid (vertex colours), walls (wallpaper), floor, floor rug, hanging rug, outside, glass, lace, drapes = 9. Everything faces into the room.
import { Quads, texMat, rng, PI } from './util.js';
import { wallpaperTex, parquetTex, kilimTex, laceTex, drapeTex, outsideTex } from './tex.js';

const WALLS = { N: { tx: 0, tz: -3, ry: 0 }, S: { tx: 0, tz: 3, ry: PI }, E: { tx: 3, tz: 0, ry: -PI / 2 }, W: { tx: -3, tz: 0, ry: PI / 2 } };
// a point in a wall's own frame (lx along the wall to the viewer's right, ly up, lz out into the room) -> room coordinates
const wp = (w, lx, ly, lz) => { const c = Math.cos(w.ry), s = Math.sin(w.ry); return [w.tx + lx * c + lz * s, ly, w.tz - lx * s + lz * c]; };

const WHITE = 0xf1ead8, CREAM = 0xe8dcc0, PELMET = 0x6a4630, BRASS = 0xc99a3c, TERRA = 0xb85a34;

// a curtain: a grid of folds (a panel w wide, h high, folds sine waves of depth amp) in its own frame, x across, y up (0 at the bottom), z out.
// Vertex colours darken in the troughs; uv in metres / tile.
function foldedGeo(THREE, w, h, folds, amp, nx, ny, tile, seed) {
  const R = rng(seed), pos = [], uv = [], col = [], idx = [];
  const ph = R() * 6;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, v = j / ny, a = u * folds * 2 * PI + ph;
    const z = amp * Math.sin(a) * (0.55 + 0.45 * v) + amp * 0.25 * Math.sin(a * 2.3 + 1);
    pos.push((u - 0.5) * w, v * h, z); uv.push(u * w / tile, v * h / tile);
    const k = 0.74 + 0.26 * (0.5 + 0.5 * Math.sin(a + PI / 2)) ; const b = 0.9 + 0.1 * v; col.push(k * b, k * b, k * b);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function buildShell(THREE, kit) {
  const root = new THREE.Group(); root.name = 'shell';
  const m = new kit.Mesher();
  const box = (w, lx, ly, lz, sx, sy, sz, o = {}) => { const p = wp(w, lx, ly, lz); m.box(sx, sy, sz, { ...o, x: p[0], y: p[1], z: p[2], ry: w.ry + (o.ry || 0) }); };
  const cyl = (w, lx, ly, lz, rt, rb, h, seg, o = {}) => { const p = wp(w, lx, ly, lz); m.cyl(rt, rb, h, seg, { ...o, x: p[0], y: p[1], z: p[2], ry: w.ry + (o.ry || 0) }); };
  const cone = (w, lx, ly, lz, r, h, seg, o = {}) => { const p = wp(w, lx, ly, lz); m.cone(r, h, seg, { ...o, x: p[0], y: p[1], z: p[2], ry: w.ry + (o.ry || 0) }); };
  const sph = (w, lx, ly, lz, r, o = {}) => { const p = wp(w, lx, ly, lz); m.sphere(r, { ...o, x: p[0], y: p[1], z: p[2], ry: w.ry + (o.ry || 0) }); };

  // ------------------------------------------------------------------ the walls (wallpaper), with their holes
  const Q = new Quads(THREE);
  const win = [-0.8, 0.85, 0.8, 2.2];
  const holes = { N: null, E: win, S: null, W: null };   // (the door is its own slot now: the north wall runs through, no hole)
  for (const [k, w] of Object.entries(WALLS)) {
    const h = holes[k], rects = h ? [[-3, 0, h[0], 2.6], [h[2], 0, 3, 2.6], [h[0], h[3], h[2], 2.6]] : [[-3, 0, 3, 2.6]];
    if (h && h[1] > 0) rects.push([h[0], 0, h[2], h[1]]);
    const au = (k === 'N' || k === 'S') ? 'x' : 'z';
    for (const [x0, y0, x1, y1] of rects) Q.add(wp(w, x0, y0, 0), wp(w, x1, y0, 0), wp(w, x1, y1, 0), wp(w, x0, y1, 0), au, 'y', 0.75);
  }
  const wallMesh = new THREE.Mesh(Q.build(), texMat(THREE, wallpaperTex(kit))); wallMesh.name = 'walls'; root.add(wallMesh);

  // ------------------------------------------------------------------ the floor, the ceiling
  const F = new Quads(THREE);
  F.add([-3, 0, -3], [-3, 0, 3], [3, 0, 3], [3, 0, -3], 'x', 'z', 1.0);
  const floor = new THREE.Mesh(F.build(), texMat(THREE, parquetTex(kit))); floor.name = 'floor'; root.add(floor);
  m.plane(6, 6, { y: 2.6, rx: PI / 2, color: CREAM, grad: 0 });             // the ceiling (faces down)
  m.cyl(0.3, 0.3, 0.03, 20, { y: 2.585, color: 0xf3e9d2, grad: 0.1 }); m.cyl(0.19, 0.19, 0.05, 20, { y: 2.57, color: 0xe9dcc0, grad: 0.1 }); // the rose the lamp hangs from
  m.torus(0.26, 0.012, { y: 2.57, rx: PI / 2, color: 0xf3e9d2 }, 4, 20);

  // ------------------------------------------------------------------ the trim: skirting boards and coving, white
  for (const [k, w] of Object.entries(WALLS)) {
    const spans = [[-3, 3]];
    for (const [a, b] of spans) {
      const cx = (a + b) / 2, len = b - a;
      box(w, cx, 0.05, 0.012, len, 0.1, 0.024, { color: WHITE, grad: 0.1 });
      box(w, cx, 0.103, 0.014, len, 0.012, 0.03, { color: 0xfaf4e4, grad: 0 });
    }
    box(w, 0, 2.553, 0.028, 6, 0.09, 0.056, { color: 0xf3ead4, grad: 0.1 });          // coving
    box(w, 0, 2.51, 0.016, 6, 0.02, 0.032, { color: 0xe7dbc0, grad: 0 });
  }

  // ------------------------------------------------------------------ the window (east wall; opening local x -0.8..0.8, y 0.85..2.2)
  const E = WALLS.E;
  const [wx0, wy0, wx1, wy1] = win, ww = wx1 - wx0;
  // the frame stands in front of the wall plane (the room's box is the wall's inner face: nothing goes behind it), a mullion in the middle, a transom for the fanlights
  const fz = 0.03, fy0 = wy0 + 0.02, fy1 = wy1 - 0.02, ft = 0.055, tr = 1.76;
  box(E, 0, wy0 + 0.0, 0.03, ww + 0.1, 0.03, 0.06, { color: WHITE, grad: 0 }); box(E, 0, wy1 + 0.0, 0.03, ww + 0.1, 0.03, 0.06, { color: WHITE, grad: 0 });   // the outer casing, a trim all round
  for (const s of [-1, 1]) box(E, s * (ww / 2 + 0.0), (wy0 + wy1) / 2, 0.03, 0.03, wy1 - wy0 + 0.03, 0.06, { color: WHITE, grad: 0 });
  box(E, 0, fy0, fz, ww - 0.04, ft, 0.05, { color: WHITE, grad: 0.1 }); box(E, 0, fy1, fz, ww - 0.04, ft, 0.05, { color: WHITE, grad: 0.1 });
  for (const s of [-1, 1]) box(E, s * (ww / 2 - ft / 2 - 0.02), (fy0 + fy1) / 2, fz, ft, fy1 - fy0, 0.05, { color: WHITE, grad: 0.1 });
  box(E, 0, (fy0 + fy1) / 2, fz + 0.005, 0.06, fy1 - fy0, 0.05, { color: WHITE, grad: 0.1 });
  box(E, 0, tr, fz + 0.005, ww - 0.04, 0.05, 0.05, { color: WHITE, grad: 0.1 });
  for (const s of [-1, 1]) { box(E, s * 0.06, 1.3, fz + 0.04, 0.02, 0.16, 0.025, { color: BRASS, grad: 0.1 }); box(E, s * 0.06, 1.3, fz + 0.055, 0.05, 0.02, 0.03, { color: BRASS, grad: 0.1 }); }
  // the sill board, projecting into the room, a rounded front edge
  box(E, 0, 0.835, 0.16, 1.98, 0.045, 0.32, { color: WHITE, grad: 0.1 });
  cyl(E, 0, 0.835, 0.32, 0.0225, 0.0225, 1.98, 8, { color: WHITE, rz: PI / 2, grad: 0.1 });
  // the pelmet: a dark wooden board over the curtains, with a small brass beading
  box(E, 0, 2.39, 0.085, 3.3, 0.2, 0.17, { color: PELMET, grad: 0.2 });
  box(E, 0, 2.28, 0.17, 3.3, 0.026, 0.02, { color: 0x80583a, grad: 0 });
  // the radiator: a ribbed white cast-iron one, two pipes into the floor
  const rz = 0.07;
  for (let i = 0; i < 15; i++) { const lx = -0.6 + 0.0857 * i; cyl(E, lx, 0.4, rz, 0.034, 0.034, 0.6, 8, { color: 0xeee6d2, grad: 0.3 }); }
  box(E, 0, 0.1, rz, 1.28, 0.03, 0.09, { color: 0xe7dfca, grad: 0.1 }); box(E, 0, 0.71, rz, 1.28, 0.03, 0.09, { color: 0xe7dfca, grad: 0.1 });
  for (const s of [-1, 1]) { cyl(E, s * 0.66, 0.06, rz, 0.014, 0.014, 0.12, 6, { color: 0xb9a878 }); cyl(E, s * 0.66, 0.72, rz, 0.02, 0.02, 0.06, 6, { color: BRASS }); }
  { const o = new THREE.Object3D(); o.name = 'radiatorTop'; const p = wp(E, 0, 0.725, rz + 0.045); o.position.set(p[0], p[1], p[2]); o.rotation.y = E.ry; root.add(o); }   // the middle of the radiator's top front edge: the picked socks hang here
  // three pot plants on the sill: a spider plant, a little rubber plant, a jade
  const R = rng(9);
  const pot = (lx, rr, hh) => { cyl(E, lx, 0.857 + hh / 2, 0.16, rr, rr * 0.76, hh, 10, { color: TERRA, grad: 0.3 }); cyl(E, lx, 0.857 + hh, 0.16, rr * 1.12, rr * 1.12, 0.018, 10, { color: 0xc86a40, grad: 0 }); cyl(E, lx, 0.857 + hh + 0.01, 0.16, rr * 0.92, rr * 0.92, 0.01, 8, { color: 0x3a2618 }); return 0.857 + hh + 0.01; };
  const blade = (lx, by, lz, len, yaw, pitch, r, c1, c2) => { const dx = Math.sin(pitch) * Math.cos(yaw), dy = Math.cos(pitch), dz = Math.sin(pitch) * Math.sin(yaw);
    cone(E, lx + dx * len / 2, by + dy * len / 2, lz + dz * len / 2, r, len, 4, { rz: -pitch, ry: -yaw + PI / 2, color: c2, color2: c1, grad: 0.1 }); };
  { const lx = -0.6, by = pot(lx, 0.07, 0.12); for (let i = 0; i < 14; i++) { const yaw = (i / 14) * 2 * PI + R(), p = 0.5 + R() * 0.5; blade(lx, by, 0.16, 0.2 + R() * 0.12, yaw, p, 0.013, 0x7fb060, 0x4f8a3c); } for (let i = 0; i < 5; i++) { const yaw = R() * 6, p = 1.0; blade(lx, by + 0.12, 0.16, 0.15, yaw, p, 0.011, 0xeaf0c0, 0x8fb062); } }
  { const lx = -0.24, by = pot(lx, 0.05, 0.09); box(E, lx, by + 0.1, 0.16, 0.01, 0.2, 0.01, { color: 0x6a4630 }); for (let i = 0; i < 6; i++) { const yaw = i * 1.1, y = by + 0.07 + i * 0.03; cyl(E, lx + Math.cos(yaw) * 0.05, y, 0.16 + Math.sin(yaw) * 0.05, 0.05, 0.03, 0.012, 8, { color: 0x2f6a35, color2: 0x58a24a, rx: 0.4 * Math.sin(yaw), rz: 0.4 * Math.cos(yaw), grad: 0.1 }); } }
  { const lx = 0.56, by = pot(lx, 0.065, 0.11); for (let i = 0; i < 9; i++) { const yaw = (i / 9) * 2 * PI + R(), p = 0.35 + R() * 0.6; blade(lx, by, 0.16, 0.16 + R() * 0.1, yaw, p, 0.02, 0x8cc06a, 0x3f8a4a); } }

  // ------------------------------------------------------------------ the north wall: a light switch by the new door (x -1.9 is the door slot's), a socket by the computer (x +1.6)
  const N = WALLS.N;
  // a light switch and a socket
  box(N, -1.12, 1.25, 0.012, 0.08, 0.08, 0.016, { color: 0xf4eedc }); box(N, -1.12, 1.25, 0.022, 0.02, 0.035, 0.012, { color: 0xd8cfb4 });
  box(N, 2.5, 0.35, 0.012, 0.08, 0.08, 0.016, { color: 0xf4eedc }); for (const s of [-1, 1]) cyl(N, 2.5 + s * 0.016, 0.35, 0.022, 0.006, 0.006, 0.01, 6, { color: 0x2a2a2a, rx: PI / 2 });

  const solid = new THREE.Mesh(m.build(), kit.lambert()); solid.name = 'solid'; root.add(solid);

  // ------------------------------------------------------------------ the floor rug: 3.4 x 2.6 under the table, a fringe at both ends
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.6).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ map: kilimTex(kit, 1024, 783, { seed: 3, fringe: 30, medals: 3 }), alphaTest: 0.5 }));
  rug.position.y = 0.009; rug.name = 'floorRug'; root.add(rug);
  rug.renderOrder = 1;

  // ------------------------------------------------------------------ the hanging rug (west wall): 2.0 wide, 1.0 to 2.4 m high, fringe top and bottom
  { const Wd = WALLS.W, g = new THREE.Group(); g.position.set(Wd.tx, 0, Wd.tz); g.rotation.y = Wd.ry; root.add(g);
    const hr = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.4), new THREE.MeshLambertMaterial({ map: kilimTex(kit, 1024, 768, { seed: 8, fringeY: 38, medals: 3 }), alphaTest: 0.5 }));
    hr.position.set(0, 1.7, 0.012); hr.name = 'hangingRug'; g.add(hr);
  }

  // ------------------------------------------------------------------ outside, glass, lace, drapes (their own small meshes, each in the east wall's frame)
  const ge = new THREE.Group(); ge.position.set(E.tx, 0, E.tz); ge.rotation.y = E.ry; root.add(ge);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(ww + 0.04, wy1 - wy0 + 0.04), new THREE.MeshBasicMaterial({ map: outsideTex(kit), fog: false })); outside.position.set(0, (wy0 + wy1) / 2, 0); outside.name = 'outside'; ge.add(outside);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww - 0.06, wy1 - wy0 - 0.06), new THREE.MeshLambertMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0.16, depthWrite: false })); glass.position.set(0, (wy0 + wy1) / 2, 0.012); glass.name = 'glass'; ge.add(glass);
  const lace = new THREE.Mesh(foldedGeo(THREE, 1.74, 1.4, 7, 0.022, 40, 4, 0.5, 4), texMat(THREE, laceTex(kit), { transparent: true, depthWrite: false, side: THREE.DoubleSide, alphaTest: 0.04 }));
  lace.position.set(0, 0.88, 0.07); lace.name = 'lace'; ge.add(lace);
  const dg = foldedGeo(THREE, 0.74, 2.2, 5, 0.04, 20, 6, 0.5, 6), drapes = new THREE.Group(); drapes.name = 'drapes';
  const dm = texMat(THREE, drapeTex(kit), { side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const d = new THREE.Mesh(dg, dm); d.position.set(s * 1.2, 0.04, 0.12); ge.add(d); d.name = 'drape' + (s > 0 ? 'R' : 'L'); }
  return root;
}
