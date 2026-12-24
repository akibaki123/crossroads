// Version C of the room: shared helpers for the pieces. Pure functions, no module state.
// Pieces are built with `kit` = { Mesher, lambert, basic, canvasTex, rnd }; a test or a page that has no foundation yet makes
// its own kit (test/room-pieces-c.mjs does), so every build here takes (THREE, kit).

export const PI = Math.PI, TAU = Math.PI * 2;

// colours: mix two hex colours (t 0..1) and shade (k < 1 darker)
export function mix(a, b, t) {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
}
export const shade = (c, k) => { const r = Math.min(255, Math.round(((c >> 16) & 255) * k)), g = Math.min(255, Math.round(((c >> 8) & 255) * k)), b = Math.min(255, Math.round((c & 255) * k)); return (r << 16) | (g << 8) | b; };

// a box from its two corners (x0,y0,z0)-(x1,y1,z1): cabinets are easier to think of this way
export function ext(m, x0, y0, z0, x1, y1, z1, o = {}) {
  return m.box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), { ...o, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2 });
}

// a proxy for a Mesher that moves and turns everything added to it about Y (a door that stands ajar, a pot in a corner):
// frame(m, x, y, z, ry) -> an object with the Mesher's drawing methods. Nesting works.
export function frame(m, ox = 0, oy = 0, oz = 0, ry = 0, s = 1) {
  const c = Math.cos(ry), sn = Math.sin(ry);
  const P = (x, y, z) => [ox + (x * c + z * sn) * s, oy + y * s, oz + (-x * sn + z * c) * s];
  const f = {
    add(geo, o = {}) {
      const [x, y, z] = P(o.x || 0, o.y || 0, o.z || 0);
      return m.add(geo, { ...o, x, y, z, ry: (o.ry || 0) + ry, sx: (o.sx ?? 1) * s, sy: (o.sy ?? 1) * s, sz: (o.sz ?? 1) * s });
    },
    rod(a, b, r, o = {}) { return m.rod(P(...a), P(...b), r * s, o); },
  };
  const THREE_ = null; void THREE_;
  for (const k of ['box', 'cyl', 'sphere', 'cone', 'plane', 'torus', 'capsule']) {
    f[k] = (...args) => {
      // the Mesher's signatures: box(w,h,d,o) cyl(rt,rb,h,seg,o) sphere(r,o,ws,hs) cone(r,h,seg,o) plane(w,h,o) torus(R,r,o,..) capsule(r,len,o,..)
      const oi = { box: 3, cyl: 4, sphere: 1, cone: 3, plane: 2, torus: 2, capsule: 2 }[k];
      const o = args[oi] || {}; const [x, y, z] = P(o.x || 0, o.y || 0, o.z || 0);
      const a2 = args.slice(); a2[oi] = { ...o, x, y, z, ry: (o.ry || 0) + ry, sx: (o.sx ?? 1) * s, sy: (o.sy ?? 1) * s, sz: (o.sz ?? 1) * s };
      return m[k](...a2);
    };
  }
  f.frame = (x, y, z, r2, s2 = 1) => { const [px, py, pz] = P(x, y, z); return frame(m, px, py, pz, ry + r2, s * s2); };
  return f;
}

// texture-coordinates from the position, in metres * dens: a box or a plane that carries a repeating fabric/paper at the same scale
// whatever its size. Call on a THREE geometry before handing it to a Mesher.
export function metricUV(geo, dens = 1, ox = 0, oy = 0) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ax >= ay && ax >= az) { u = p.getZ(i); v = p.getY(i); } else if (ay >= az) { u = p.getX(i); v = p.getZ(i); } else { u = p.getX(i); v = p.getY(i); }
    uv.setXY(i, u * dens + ox, v * dens + oy);
  }
  uv.needsUpdate = true; return geo;
}

// a box whose top is puffed up (a cushion: upholstery); segments so it bulges, normals recomputed per face region
export function puffBox(THREE, w, h, d, puff = 0.03, nx = 6, nz = 4) {
  const g = new THREE.BoxGeometry(w, h, d, nx, 2, nz);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const fx = 1 - Math.pow(Math.abs(x) / (w / 2), 2), fz = 1 - Math.pow(Math.abs(z) / (d / 2), 2);
    const k = Math.max(0, fx) * Math.max(0, fz);
    if (y > 0) p.setY(i, y + puff * k); else p.setY(i, y - puff * 0.25 * k);
    // soften the corners a touch
    const cx = Math.abs(x) / (w / 2), cz = Math.abs(z) / (d / 2);
    const corner = Math.max(0, cx - 0.82) * Math.max(0, cz - 0.82) * 5;
    if (corner > 0) { p.setX(i, x * (1 - corner * 0.05)); p.setZ(i, z * (1 - corner * 0.05)); }
  }
  g.computeVertexNormals(); return g;
}

// the texture of a canvas, repeating; `kit.canvasTex` may or may not take options, so set the wrapping here
export function tex(THREE, kit, w, h, draw, rep) {
  const t = kit.canvasTex(w, h, draw);
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.anisotropy = 4; return t;
}

// a mesh from a Mesher with the game's vertex-colour material (or one with a map)
export function meshOf(THREE, kit, m, mat) {
  const g = m.build(); const me = new THREE.Mesh(g, mat || kit.lambert());
  return me;
}
export function texMat(THREE, map, o = {}) { return new THREE.MeshLambertMaterial({ map, vertexColors: true, ...o }); }

// a stepped diamond (the weave's motif): cells of `cell` px, rings coloured from `pal`, centre (cx, cy) in cells, radius r in cells
export function stepDiamond(x, ox, oy, cell, r, pal) {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const d = Math.abs(i) + Math.abs(j); if (d > r) continue;
    x.fillStyle = pal[(r - d) % pal.length]; x.fillRect(ox + (i) * cell, oy + (j) * cell, cell, cell);
  }
}

// a lathe-shaped bowl/shade with an optional scalloped rim: points [[r, y], ...] (bottom to top), radial segments; scallop = {n, depth}
export function lathe(THREE, pts, seg = 12, scallop = null) {
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  if (scallop) {
    const p = g.attributes.position, yMax = Math.max(...pts.map((q) => q[1])), yMin = Math.min(...pts.map((q) => q[1]));
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i); if (y > yMin + (yMax - yMin) * 0.01 && y < yMax - (yMax - yMin) * 0.01) continue;
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const edge = y <= yMin + (yMax - yMin) * 0.01 ? yMin : yMax; void edge;
      p.setY(i, y + (scallop.flip ? -1 : 1) * scallop.depth * (0.5 - 0.5 * Math.cos(a * scallop.n)) * (y > (yMin + yMax) / 2 ? 1 : 0));
    }
    g.computeVertexNormals();
  }
  return g;
}
