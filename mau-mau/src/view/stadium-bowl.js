// The stadium's bowl (stadium.js step 1): the pitch and its lines, the goals, the boards, two tiers of
// stands on all four sides with gaps at the corners, roofs, tunnels, four floodlight towers with lamp
// grids and soft beams, and the night sky. Built once; merged into a handful of meshes.
//
// Local frame (the stadium's root, turned by orient(a)): the table is at the origin, the viewer's seat
// is on +z and looks toward -z, so the FAR END (z < 0, the home end, the big screen) is what he sees.
// The pitch runs along z.

import * as THREE from 'three';
import { Mesher, lambert, basic, canvasTex, rng } from './gfx.js';
import { fallPatch, grassPatch } from './stadium-light.js';

const PI = Math.PI, TAU = PI * 2;

// the bowl's numbers (metres). The pitch is a little short of a real one so the far end sits in the
// strip of picture above the heads at the table.
export const P = {
  L: 46, W: 30,                 // half length (z) and half width (x) of the pitch
  board: 4.2,                   // the boards stand this far outside the lines
  low: { front: 7.5, rows: 12, d: 0.86, rise: 0.5, y0: 1.15 },   // lower tier: first row's floor at y0
  up: { rows: 14, d: 0.94, rise: 0.64, y0: 10.6, over: 1.4 },    // upper tier: overhangs the lower's back by `over`
  endHalf: 33, sideHalf: 49,    // how far each stand runs along its side (the corners stay open)
  roofY: 25.5,
};
P.lowDepth = P.low.rows * P.low.d;
P.upDepth = P.up.rows * P.up.d;
P.towers = [[-55, -70], [55, -70], [-55, 70], [55, 70]].map(([x, z]) => ({ x, z, h: 44 }));

// the two clubs: the home end (far, what he sees) and the away end (behind him)
export const CLUBS = {
  home: { name: 'CRVENA ZVEZDA', a: 0xd0202c, b: 0xf4f6fa, c: 0x8a1420 },
  away: { name: 'PARTIZAN', a: 0x1d1d22, b: 0xf4f6fa, c: 0x7c7c84 },
};

// each stand: the line it faces, which way is "back" (away from the pitch), and its length axis
// side: 'far' (z = -L), 'near' (z = +L), 'left' (x = -W), 'right' (x = +W)
export const STANDS = [
  { id: 'far', line: P.L, half: P.endHalf, toLocal: (a, b, h) => [a, h, -b] },   // a = along (x), b = distance out (|z|)
  { id: 'near', line: P.L, half: P.endHalf, toLocal: (a, b, h) => [-a, h, b] },
  { id: 'left', line: P.W, half: P.sideHalf, toLocal: (a, b, h) => [-b, h, a] },
  { id: 'right', line: P.W, half: P.sideHalf, toLocal: (a, b, h) => [b, h, -a] },
];

// where the gaps in the rows are: aisles (stairs) and vomitories (the tunnel mouths into the tier)
export function aisleAt(stand, tier, a) {
  const step = tier === 'low' ? 11 : 12.5, w = 1.1;
  const u = ((a + 400) % step + step) % step;
  return u < w;
}
export function vomAt(stand, tier, a, row) {
  if (tier !== 'low' || row < 4 || row > 7) return false;
  const step = stand.id === 'far' || stand.id === 'near' ? 22 : 24.5;
  const u = ((a + 5.5 + 400) % step + step) % step;
  return u > 9.5 && u < 12.3;
}
// the big screen stands in the middle of the far stand's upper tier: no seats behind it
export const SCREEN = { w: 44, h: 6.0, y: 7.4, b: P.L + P.low.front + P.lowDepth - P.up.over - 0.45 };
export function underScreen(stand, tier, a) { return stand.id === 'far' && tier === 'up' && Math.abs(a) < SCREEN.w / 2 + 0.6; }

// the four corners join the end stands to the side stands: each is a quarter ring about (sx * (W + 3 + t), sz * (L + 3 + t))
// (t = 0 for the lower tier, 1 for the upper, which runs a metre further), turning from the end stand's direction
// (phi 0) to the side stand's (phi pi/2). cornerRow(tier, r) is that ring's radius and the row's floor height.
export const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
export const cornerC = (tier) => ({ x: P.W + 3 + (tier === 'up' ? 1 : 0), z: P.L + 3 + (tier === 'up' ? 1 : 0) });
export function cornerRow(tier, r) { const rw = rowAt(STANDS[0], tier, r); return { rho: rw.b - (P.L + 3 + (tier === 'up' ? 1 : 0)), h: rw.h }; }
export const cornerAt = (tier, sx, sz, rho, phi) => { const c = cornerC(tier); return [sx * (c.x + rho * Math.sin(phi)), sz * (c.z + rho * Math.cos(phi))]; };

// a seat's floor (row r of a tier) in the stand's own (along, out, height) terms
export function rowAt(stand, tier, r) {
  if (tier === 'low') return { b: stand.line + P.low.front + (r + 0.55) * P.low.d, h: P.low.y0 + r * P.low.rise };
  const b0 = stand.line + P.low.front + P.lowDepth - P.up.over;
  return { b: b0 + (r + 0.55) * P.up.d, h: P.up.y0 + r * P.up.rise };
}

// several geometries (each with its own matrix) merged into one: position, normal, uv
export function mergeGeos(parts) {
  let nv = 0, ni = 0; for (const p of parts) { nv += p.geo.attributes.position.count; ni += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni);
  const v = new THREE.Vector3(), N = new THREE.Matrix3();
  let o = 0, oi = 0;
  for (const p of parts) {
    const g = p.geo, pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv; N.getNormalMatrix(p.m);
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(p.m); pos.set([v.x, v.y, v.z], (o + i) * 3);
      if (na) { v.fromBufferAttribute(na, i).applyMatrix3(N).normalize(); nor.set([v.x, v.y, v.z], (o + i) * 3); }
      if (ua) uv.set([ua.getX(i), ua.getY(i)], (o + i) * 2);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[oi++] = g.index.getX(i) + o; else for (let i = 0; i < pa.count; i++) idx[oi++] = i + o;
    o += pa.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
  return out;
}

// ------------------------------------------------------------------------------------------------
export function buildBowl(root) {
  const R = rng(7);
  const out = { mats: [], update: null };

  // ---------------------------------------------------------------- the sky: deep night, glowing above the bowl
  {
    const tex = canvasTex(1024, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#02040c'); g.addColorStop(0.16, '#050a1e'); g.addColorStop(0.3, '#0a1640'); g.addColorStop(0.4, '#16276a');
      g.addColorStop(0.46, '#2c3c88'); g.addColorStop(0.485, '#6a5a8a'); g.addColorStop(0.497, '#c08a68'); g.addColorStop(0.505, '#5a4658'); g.addColorStop(0.53, '#0d0f1a'); g.addColorStop(1, '#05070c');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      // the glow of the floods over the bowl, brighter toward the four corners where the towers stand
      for (const cx of [0.125, 0.375, 0.625, 0.875]) { const gg = x.createRadialGradient(cx * w, h * 0.5, 2, cx * w, h * 0.5, h * 0.16); gg.addColorStop(0, 'rgba(255,200,140,0.55)'); gg.addColorStop(1, 'rgba(255,200,140,0)'); x.fillStyle = gg; x.fillRect(cx * w - h * 0.16, h * 0.3, h * 0.32, h * 0.2); }
      // thin cloud banks, lit from below by the lights (warm underside, cool top)
      const r = rng(11);
      for (let i = 0; i < 46; i++) {
        const cx = r() * w, cy = h * (0.3 + r() * 0.15), rw = 50 + r() * 150, rh = 5 + r() * 9;
        for (const off of [-w, 0, w]) {
          const gg = x.createLinearGradient(0, cy - rh, 0, cy + rh); gg.addColorStop(0, 'rgba(70,90,170,0.0)'); gg.addColorStop(0.35, 'rgba(110,130,200,0.20)'); gg.addColorStop(0.7, 'rgba(230,170,130,0.26)'); gg.addColorStop(1, 'rgba(230,170,130,0)');
          x.save(); x.translate(cx + off, cy); x.scale(rw, rh); x.fillStyle = gg; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.restore();
          x.save(); x.translate(cx + off, cy); x.scale(rw, rh); const rg = x.createRadialGradient(0, 0, 0, 0, 0, 1); rg.addColorStop(0, 'rgba(150,150,205,0.22)'); rg.addColorStop(0.6, 'rgba(120,130,190,0.1)'); rg.addColorStop(1, 'rgba(120,130,190,0)'); x.fillStyle = rg; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore();
        }
      }
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(480, 64, 48), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
    sky.renderOrder = -10; root.add(sky);
    // stars: one points cloud on the upper dome
    const n = 900, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = R() * TAU, v = 0.12 + Math.pow(R(), 0.7) * 0.85, r = 450;
      pos[i * 3] = Math.cos(u) * Math.cos(v * PI / 2) * r; pos[i * 3 + 1] = Math.sin(v * PI / 2) * r; pos[i * 3 + 2] = Math.sin(u) * Math.cos(v * PI / 2) * r;
      const k = 0.35 + R() * 0.65; col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k * (0.9 + R() * 0.2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false }));
    stars.renderOrder = -9; root.add(stars);
    // drifting cloud banks over the bowl: lit from below by the floods (warm, salmon undersides) with cool, dim tops, torn into soft puffs
    const ctex = canvasTex(1024, 512, (x, w, h) => {
      const r = rng(29);
      for (let i = 0; i < 70; i++) {
        const cx = r() * w, cy = h * (0.3 + r() * 0.17), rw = 40 + r() * 130, rh = 8 + r() * 15, a = 0.07 + r() * 0.13;
        for (const off of [-w, 0, w]) for (let k = 0; k < 4; k++) {
          const px = cx + off + (r() - 0.5) * rw * 1.2, py = cy + (r() - 0.5) * rh * 0.8, sw = rw * (0.3 + r() * 0.35), sh = rh * (0.6 + r() * 0.5);
          x.save(); x.translate(px, py); x.scale(sw, sh);
          const g = x.createRadialGradient(0, 0.45, 0, 0, 0, 1);
          g.addColorStop(0, `rgba(255,190,140,${a * 1.25})`); g.addColorStop(0.5, `rgba(205,150,150,${a * 0.8})`); g.addColorStop(1, 'rgba(120,130,200,0)');
          x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore();
        }
      }
    });
    const clouds = new THREE.Mesh(new THREE.SphereGeometry(465, 40, 20), new THREE.MeshBasicMaterial({ map: ctex, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false }));
    clouds.renderOrder = -8; root.add(clouds); out.clouds = clouds;
  }

  // ---------------------------------------------------------------- the ground: striped grass to the stands
  {
    const ext = { x: P.W + 14, z: P.L + 14 };
    const tex = canvasTex(512, 1024, (x, w, h) => {
      // stripes across the pitch (along x), 16 of them over the length, plus a light checker of the mower
      const stripes = 18;
      for (let i = 0; i < stripes; i++) {
        x.fillStyle = i % 2 ? '#25652a' : '#348033';
        x.fillRect(0, (i * h) / stripes, w, h / stripes + 1);
      }
      // a faint cross mow
      x.globalAlpha = 0.05; for (let i = 0; i < 12; i++) { if (i % 2) { x.fillStyle = '#ffffff'; x.fillRect((i * w) / 12, 0, w / 12, h); } }
      x.globalAlpha = 1;
      // grain
      const img = x.getImageData(0, 0, w, h), d = img.data, r = rng(3);
      for (let i = 0; i < d.length; i += 4) { const k = (r() - 0.5) * 22; d[i] += k * 0.6; d[i + 1] += k; d[i + 2] += k * 0.4; }
      x.putImageData(img, 0, 0);
      // worn patches: the goalmouths and the middle
      for (const [cx, cy, rr] of [[w / 2, h * 0.035, 60], [w / 2, h * 0.965, 60], [w / 2, h * 0.5, 38], [w / 2, h * 0.5 - 70, 22], [w / 2, h * 0.5 + 70, 22], [w / 2, h * 0.205, 18], [w / 2, h * 0.795, 18]]) {
        const g = x.createRadialGradient(cx, cy, 4, cx, cy, rr); g.addColorStop(0, 'rgba(110,95,55,0.45)'); g.addColorStop(1, 'rgba(110,95,55,0)');
        x.fillStyle = g; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
      }
    });
    tex.anisotropy = 8;
    const g = new THREE.PlaneGeometry(P.W * 2 + 8, P.L * 2 + 8, 1, 1);
    const grass = new THREE.Mesh(g, grassPatch(new THREE.MeshLambertMaterial({ map: tex })));
    grass.rotation.x = -PI / 2; root.add(grass);
    // the surround: darker grass, then concrete under the stands
    const m = new Mesher();
    const ring = (x0, z0, x1, z1, color, y) => m.box(x1 - x0, 0.02, z1 - z0, { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, color, grad: 0 });
    const gx = P.W + 4, gz = P.L + 4, ox = P.W + P.board + 0.4, oz = P.L + P.board + 0.4;
    ring(-ox, -oz, ox, -gz, 0x2a6826, -0.012); ring(-ox, gz, ox, oz, 0x2a6826, -0.012);
    ring(-ox, -gz, -gx, gz, 0x2a6826, -0.012); ring(gx, -gz, ox, gz, 0x2a6826, -0.012);
    // the concrete apron round the whole thing
    m.box(150, 0.02, 170, { y: -0.3, color: 0x23252a, grad: 0 });
    m.cyl(470, 470, 0.02, 64, { y: -0.6, color: 0x101218, grad: 0 });
    // a dark track between boards and stands (where photographers kneel)
    const apron = new THREE.Mesh(m.build(), fallPatch(lambert())); root.add(apron);
    out.grass = grass;
  }

  // ---------------------------------------------------------------- the lines (geometry: crisp at any distance)
  {
    const m = new Mesher(), lw = 0.12, Y = 0.03, C = 0xeef2ea;
    const line = (x0, z0, x1, z1) => {
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      m.box(len + lw, 0.004, lw, { x: (x0 + x1) / 2, y: Y, z: (z0 + z1) / 2, ry: -Math.atan2(dz, dx), color: C, grad: 0 });
    };
    const arc = (cx, cz, r, a0, a1, seg = 48) => {
      for (let i = 0; i < seg; i++) {
        const t0 = a0 + (a1 - a0) * (i / seg), t1 = a0 + (a1 - a0) * ((i + 1) / seg);
        const x0 = cx + Math.sin(t0) * r, z0 = cz + Math.cos(t0) * r, x1 = cx + Math.sin(t1) * r, z1 = cz + Math.cos(t1) * r;
        const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
        m.box(len + 0.02, 0.004, lw, { x: (x0 + x1) / 2, y: Y, z: (z0 + z1) / 2, ry: -Math.atan2(dz, dx), color: C, grad: 0 });
      }
    };
    const { L, W } = P;
    line(-W, -L, W, -L); line(-W, L, W, L); line(-W, -L, -W, L); line(W, -L, W, L); line(-W, 0, W, 0);
    arc(0, 0, 9.15, 0, TAU, 96);
    for (const s of [-1, 1]) {
      const zl = s * L, zi = s * (L - 16.5), zg = s * (L - 5.5);
      line(-20.16, zl, -20.16, zi); line(20.16, zl, 20.16, zi); line(-20.16, zi, 20.16, zi);
      line(-9.16, zl, -9.16, zg); line(9.16, zl, 9.16, zg); line(-9.16, zg, 9.16, zg);
      // the penalty arc (outside the box only)
      const a = Math.acos(5.5 / 9.15);
      arc(0, s * (L - 11), 9.15, s > 0 ? PI - a : -a, s > 0 ? PI + a : a, 24);
      // the spot
      m.cyl(0.14, 0.14, 0.004, 10, { y: Y, z: s * (L - 11), color: C, grad: 0 });
      // corner arcs
      for (const sx of [-1, 1]) arc(sx * W, zl, 1, sx > 0 ? (s > 0 ? PI : -PI / 2) : (s > 0 ? PI / 2 : 0), sx > 0 ? (s > 0 ? PI * 1.5 : 0) : (s > 0 ? PI : PI / 2), 8);
    }
    // corner flags: a white pole with a rubber foot and a small red and yellow pennant, leaning a little
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const fx = sx * W, fz = sz * L, lean = 0.05;
      m.cyl(0.035, 0.035, 1.5, 6, { x: fx, y: 0.75, z: fz, rz: -sx * lean, color: 0xf4f4f0, grad: 0 });
      m.cyl(0.07, 0.09, 0.08, 8, { x: fx, y: 0.04, z: fz, color: 0x222222, grad: 0 });
      m.box(0.42, 0.3, 0.015, { x: fx - sx * 0.22, y: 1.32, z: fz, color: 0xe83a2a, grad: 0 });
      m.box(0.21, 0.15, 0.017, { x: fx - sx * 0.12, y: 1.32, z: fz, color: 0xffd23a, grad: 0 });
    }
    const lines = new THREE.Mesh(m.build(), fallPatch(lambert({ emissive: 0x222222 }))); root.add(lines);
  }

  // ---------------------------------------------------------------- the goals: white posts, nets
  {
    const m = new Mesher(), netTex = canvasTex(64, 64, (x, w, h) => {
      x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(240,240,240,0.85)'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(0, 1); x.lineTo(w, 1); x.moveTo(1, 0); x.lineTo(1, h); x.stroke();
    }, {});
    netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping;
    const netsBy = { '-1': new Mesher(), '1': new Mesher() };
    for (const s of [-1, 1]) {
      const nets = netsBy[s];
      const z = s * P.L, d = 2.2 * s, hw = 3.66, gh = 2.44, r = 0.06;
      m.cyl(r, r, gh, 8, { x: -hw, y: gh / 2, z, color: 0xffffff, grad: 0.1 });
      m.cyl(r, r, gh, 8, { x: hw, y: gh / 2, z, color: 0xffffff, grad: 0.1 });
      m.cyl(r, r, hw * 2 + r * 2, 8, { y: gh, z, rz: PI / 2, color: 0xffffff, grad: 0 });
      // back frame
      m.rod([-hw, gh, z], [-hw, 0, z + d], 0.03, { color: 0xcccccc }); m.rod([hw, gh, z], [hw, 0, z + d], 0.03, { color: 0xcccccc });
      m.rod([-hw, 0, z + d], [hw, 0, z + d], 0.03, { color: 0xcccccc });
      // nets: back (sloped), sides (triangles as planes), top
      const back = Math.hypot(gh, 2.2), ang = Math.atan2(2.2, gh);
      nets.plane(hw * 2, back, { y: gh / 2, z: z + d / 2, rx: s * ang, color: 0xffffff, grad: 0 });
      for (const sx of [-1, 1]) nets.plane(2.2, gh, { x: sx * hw, y: gh / 2, z: z + d / 2, ry: PI / 2, color: 0xffffff, grad: 0 });
    }
    root.add(new THREE.Mesh(m.build(), fallPatch(lambert())));
    // one net mesh per goal, its origin on the goal line, so a goal can bulge it (scale in z and a little in x/y)
    const netMat = new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, color: 0xbfc4c0 });
    out.nets = [];
    for (const s of [-1, 1]) {
      const ng = netsBy[s].build(); ng.translate(0, 0, -s * P.L);
      const uv = ng.attributes.uv, pa = ng.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (pa.getX(i) + pa.getZ(i)) / 0.15, pa.getY(i) / 0.15);
      const net = new THREE.Mesh(ng, netMat); net.position.set(0, 0, s * P.L); root.add(net); out.nets.push(net);   // out.nets[0] is the far goal (z < 0)
    }
  }

  // ---------------------------------------------------------------- the stands: stepped concrete, seats, walls, roofs
  const standMesh = new Mesher(), dark = new Mesher(), wallMesh = new Mesher();
  const roofLamps = [], outLamps = [];
  const seatCols = {
    far: [CLUBS.home.a, CLUBS.home.a, CLUBS.home.b, CLUBS.home.c],
    near: [CLUBS.away.a, CLUBS.away.b, CLUBS.away.a, CLUBS.away.c],
    left: [0x8a1d2a, 0x2e3a52, 0x8a1d2a, 0x445064],
    right: [0x2e3a52, 0x8a1d2a, 0x445064, 0x8a1d2a],
  };
  // a box whose uvs run in metres (a texture tile is TILE metres), so a wall texture keeps its scale on any box
  const TILE = 6;
  const uvBox = (w, h, d) => {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, sz = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * sz[f][0] / TILE, uv.getY(i) * sz[f][1] / TILE); }
    return g;
  };
  // place a box given in stand terms: along a0..a1, out b0..b1, height h0..h1
  const sbox = (st, M, a0, a1, b0, b1, h0, h1, color, grad = 0.25, color2 = null) => {
    const [x, y, z] = st.toLocal((a0 + a1) / 2, (b0 + b1) / 2, (h0 + h1) / 2);
    const along = Math.abs(a1 - a0), out = Math.abs(b1 - b0), hh = Math.abs(h1 - h0);
    const alongX = st.id === 'far' || st.id === 'near';
    M.add(uvBox(alongX ? along : out, hh, alongX ? out : along), { x, y, z, color, color2, grad });
  };
  for (const st of STANDS) {
    const half = st.half, cols = seatCols[st.id];
    // lower tier: one stepped block per row, then a seat strip per section on each tread
    for (let r = 0; r < P.low.rows; r++) {
      const { b, h } = rowAt(st, 'low', r), b0 = b - 0.55 * P.low.d, b1 = b0 + P.low.d;
      sbox(st, standMesh, -half, half, b0, b1, 0, h, 0x4a4d55, 0.5, 0x5a5e66);
      // seat backs, in coloured sections (aisles left bare)
      for (let a = -half; a < half; a += 1.1) {
        if (aisleAt(st, 'low', a + 0.55)) { sbox(st, standMesh, a, a + 1.1, b0 + 0.05, b1 - 0.05, h, h + 0.02, 0x6c6f78, 0); continue; }
        if (vomAt(st, 'low', a + 0.55, r)) continue;
        const c = cols[(Math.floor((a + 200) / 5.5) + (r > 6 ? 1 : 0)) % cols.length];
        sbox(st, standMesh, a + 0.08, a + 1.02, b1 - 0.22, b1 - 0.08, h, h + 0.42, c, 0.3);
        sbox(st, standMesh, a + 0.08, a + 1.02, b1 - 0.5, b1 - 0.1, h + 0.36, h + 0.42, c, 0.2);
      }
    }
    // vomitories: dark mouths cut into the lower tier, with a little roof
    for (let a = -half; a < half; a += 0.5) {
      if (!vomAt(st, 'low', a, 5) || vomAt(st, 'low', a - 0.5, 5)) continue;
      let a1 = a; while (vomAt(st, 'low', a1 + 0.5, 5)) a1 += 0.5;
      const f = rowAt(st, 'low', 4), g2 = rowAt(st, 'low', 7);
      sbox(st, dark, a, a1 + 0.5, f.b - 0.4, g2.b + 0.4, f.h - 0.05, f.h + 0.05, 0xffffff, 0);
      sbox(st, dark, a - 0.02, a1 + 0.52, f.b - 0.45, f.b - 0.35, f.h, g2.h + 0.5, 0xffffff, 0);
      sbox(st, standMesh, a - 0.25, a - 0.05, f.b - 0.4, g2.b + 0.4, f.h, g2.h + 0.6, 0x6b6e76, 0.2);
      sbox(st, standMesh, a1 + 0.55, a1 + 0.75, f.b - 0.4, g2.b + 0.4, f.h, g2.h + 0.6, 0x6b6e76, 0.2);
    }
    // the front wall of the lower tier (banners hang on it) and the side walls of both tiers
    const lb = st.line + P.low.front;
    sbox(st, wallMesh, -half, half, lb - 0.25, lb, 0, P.low.y0 + 0.4, 0x30333a, 0.3);
    // the upper tier
    const ub = lb + P.lowDepth - P.up.over;
    for (let r = 0; r < P.up.rows; r++) {
      const { b, h } = rowAt(st, 'up', r), b0 = b - 0.55 * P.up.d, b1 = b0 + P.up.d;
      sbox(st, standMesh, -half - 1, half + 1, b0, b1, P.up.y0 - 2.6, h, 0x474a52, 0.45, 0x585b63);
      for (let a = -half - 1; a < half + 1; a += 1.1) {
        if (aisleAt(st, 'up', a + 0.55)) continue;
        if (underScreen(st, 'up', a + 0.55)) continue;
        const c = cols[(Math.floor((a + 200) / 6.25) + 1 + (r > 7 ? 1 : 0)) % cols.length];
        sbox(st, standMesh, a + 0.08, a + 1.02, b1 - 0.24, b1 - 0.08, h, h + 0.44, c, 0.3);
      }
    }
    // the fascia of the upper tier (the LED ribbon goes on it), and the dark concourse under the overhang
    sbox(st, wallMesh, -half - 1, half + 1, ub - 0.3, ub, P.up.y0 - 2.75, P.up.y0 + 0.5, 0x22252c, 0.2);
    sbox(st, dark, -half, half, lb + P.lowDepth + 0.6, lb + P.lowDepth + 1.4, P.low.y0 + P.low.rows * P.low.rise - 0.4, P.up.y0 - 2.6, 0xffffff, 0.1);
    // the back wall, and the outside of the stand
    const top = rowAt(st, 'up', P.up.rows - 1), back = top.b + 0.55 * P.up.d;
    sbox(st, wallMesh, -half - 1, half + 1, back, back + 0.5, 0, top.h + 3.2, 0x3b3e46, 0.5);
    // side walls: closing each end of the stepped block
    for (const s of [-1, 1]) {
      const ae = s * (half + 1);
      sbox(st, wallMesh, ae - 0.25, ae + 0.25, ub - 0.3, back + 0.5, 0, top.h + 1.2, 0x35383f, 0.45);
      sbox(st, wallMesh, s * half - 0.2, s * half + 0.2, lb, ub, 0, P.low.y0 + (P.low.rows - 1) * P.low.rise + 0.6, 0x35383f, 0.45);
    }
    // the roof: a slab from the back, overhanging most of the upper tier, with a deep fascia
    const roofFront = ub + 3.5, rY0 = P.roofY, rY1 = P.roofY + 2.2;
    {
      const [x, y, z] = st.toLocal(0, (roofFront + back + 0.5) / 2, (rY0 + rY1) / 2);
      const alongX = st.id === 'far' || st.id === 'near', depth = back + 0.5 - roofFront;
      const ang = Math.atan2(rY1 - rY0, depth);
      // the slope: higher at the back
      const tilt = st.id === 'far' ? -ang : st.id === 'near' ? ang : 0, tiltZ = st.id === 'left' ? -ang : st.id === 'right' ? ang : 0;
      wallMesh.add(uvBox(alongX ? half * 2 + 4 : depth, 0.35, alongX ? depth : half * 2 + 4), { x, y, z, rx: tilt, rz: tiltZ, color: 0x2a2d34, color2: 0x50545c, grad: 0.2 });
      sbox(st, wallMesh, -half - 2, half + 2, roofFront - 0.2, roofFront + 0.2, rY0 - 1.2, rY0 + 0.25, 0x1a1c22, 0.1);
      for (let a = -half; a <= half; a += 3.2) roofLamps.push([st, a, roofFront + 0.6, rY0 - 0.35]);
      for (let a = -half - 1; a <= half + 1; a += 2.4) outLamps.push([st, a, back + 0.8, top.h + 2.6]);
      // roof trusses on top
      for (let a = -half; a <= half; a += 8) {
        const p0 = st.toLocal(a, roofFront, rY0 + 0.2), p1 = st.toLocal(a, back + 0.5, rY1 + 3.5), p2 = st.toLocal(a, back + 0.5, rY1);
        standMesh.rod(p0, p1, 0.18, { color: 0x6a6e76 }); standMesh.rod(p1, p2, 0.18, { color: 0x6a6e76 });
      }
    }
    // the tunnel: on the left stand, in the middle, the players come out here
    if (st.id === 'left') {
      sbox(st, dark, -2.4, 2.4, lb - 0.3, lb + 6, 0, 3.2, 0xffffff, 0);
      sbox(st, wallMesh, -2.9, 2.9, lb - 4, lb, 3.0, 3.3, 0x20232a, 0.2);
      sbox(st, wallMesh, -2.9, -2.6, lb - 4, lb, 0, 3.0, 0x6a6e76, 0.2);
      sbox(st, wallMesh, 2.6, 2.9, lb - 4, lb, 0, 3.0, 0x6a6e76, 0.2);
      // dugouts either side
      for (const s of [-1, 1]) {
        sbox(st, wallMesh, s * 8 - 3.5, s * 8 + 3.5, st.line + 3.2, st.line + 5, 0, 0.12, 0x2a2d34, 0);
        sbox(st, wallMesh, s * 8 - 3.5, s * 8 + 3.5, st.line + 4.8, st.line + 5, 0, 2.1, 0x9aa4b4, 0.2);
        sbox(st, wallMesh, s * 8 - 3.5, s * 8 + 3.5, st.line + 3.2, st.line + 5, 2.1, 2.18, 0xb8c6d8, 0.1);
        for (let k = -3; k <= 3; k++) sbox(st, standMesh, s * 8 + k - 0.3, s * 8 + k + 0.3, st.line + 4.2, st.line + 4.7, 0, 0.9, s < 0 ? CLUBS.home.a : CLUBS.away.a, 0.3);
      }
    }
  }

  // ---------------------------------------------------------------- the four corners
  const arcBox = (M, tier, sx, sz, rho0, rho1, h0, h1, phi0, phi1, color, grad = 0.25, color2 = null) => {
    const c = cornerC(tier), rm = (rho0 + rho1) / 2, n = Math.max(1, Math.ceil(((phi1 - phi0) * (rho1 + 1)) / 1.4));
    for (let k = 0; k < n; k++) {
      const a0 = phi0 + (phi1 - phi0) * (k / n), a1 = phi0 + (phi1 - phi0) * ((k + 1) / n), ac = (a0 + a1) / 2;
      M.add(uvBox((a1 - a0) * rm * 1.06 + 0.06, Math.abs(h1 - h0), Math.abs(rho1 - rho0)), { x: sx * (c.x + rm * Math.sin(ac)), y: (h0 + h1) / 2, z: sz * (c.z + rm * Math.cos(ac)), ry: Math.atan2(sx * Math.sin(ac), sz * Math.cos(ac)), color, color2, grad });
    }
  };
  const HP = PI / 2;
  const cornerPal = [0x8a1d2a, 0x2e3a52, 0x445064, 0x8a1d2a, 0x2e3a52];
  for (const [sx, sz] of CORNERS) {
    // lower tier
    const lowFront = P.low.front - 3;
    arcBox(wallMesh, 'low', sx, sz, lowFront - 0.25, lowFront, 0, P.low.y0 + 0.4, 0, HP, 0x30333a, 0.3);
    for (let r = 0; r < P.low.rows; r++) {
      const { rho, h } = cornerRow('low', r), r0 = rho - 0.55 * P.low.d, r1 = r0 + P.low.d;
      arcBox(standMesh, 'low', sx, sz, r0, r1, 0, h, 0, HP, 0x4a4d55, 0.5, 0x5a5e66);
      for (let q = 0; q < 5; q++) arcBox(standMesh, 'low', sx, sz, r1 - 0.22, r1 - 0.08, h, h + 0.42, q * HP / 5 + 0.02, (q + 1) * HP / 5 - 0.02, cornerPal[(q + (r > 6 ? 1 : 0) + (sx + 1 + sz + 1) / 2) % 5], 0.3);
    }
    const lowTop = cornerRow('low', P.low.rows - 1).rho + 0.55 * P.low.d;
    arcBox(dark, 'low', sx, sz, lowTop + 0.6, lowTop + 1.4, P.low.y0 + P.low.rows * P.low.rise - 0.4, P.up.y0 - 2.6, 0, HP, 0xffffff, 0.1);
    // upper tier
    const ubR = P.low.front + P.lowDepth - P.up.over - 4;
    arcBox(wallMesh, 'up', sx, sz, ubR - 0.3, ubR, P.up.y0 - 2.75, P.up.y0 + 0.5, 0, HP, 0x22252c, 0.2);
    for (let r = 0; r < P.up.rows; r++) {
      const { rho, h } = cornerRow('up', r), r0 = rho - 0.55 * P.up.d, r1 = r0 + P.up.d;
      arcBox(standMesh, 'up', sx, sz, r0, r1, P.up.y0 - 2.6, h, 0, HP, 0x474a52, 0.45, 0x585b63);
      for (let q = 0; q < 6; q++) arcBox(standMesh, 'up', sx, sz, r1 - 0.24, r1 - 0.08, h, h + 0.44, q * HP / 6 + 0.02, (q + 1) * HP / 6 - 0.02, cornerPal[(q + 1 + (r > 7 ? 1 : 0) + (sx + 1 + sz + 1) / 2) % 5], 0.3);
    }
    const topRow = cornerRow('up', P.up.rows - 1), backR = topRow.rho + 0.55 * P.up.d;
    arcBox(wallMesh, 'up', sx, sz, backR, backR + 0.5, 0, topRow.h + 3.2, 0, HP, 0x3b3e46, 0.5);
    // the roof over the corner, a slab with a deep front edge, and its lamps
    arcBox(wallMesh, 'up', sx, sz, ubR + 3.5, backR + 0.5, P.roofY + 0.9, P.roofY + 1.25, 0, HP, 0x2a2d34, 0.2, 0x50545c);
    arcBox(wallMesh, 'up', sx, sz, ubR + 3.3, ubR + 3.7, P.roofY - 0.3, P.roofY + 1.25, 0, HP, 0x1a1c22, 0.1);
    for (let k = 0; k <= 8; k++) { const a = (k / 8) * HP, [x, z] = cornerAt('up', sx, sz, ubR + 4.0, a); roofLamps.push([null, x, z, P.roofY - 0.35]); }
  }
  const standGeo = standMesh.build();
  const stands = new THREE.Mesh(standGeo, fallPatch(lambert({ color: 0x9aa0aa }))); root.add(stands);
  // the walls: concrete panels with seams and rows of lit windows (an emissive map), so a wall is never a black void
  const wallTex = canvasTex(256, 256, (x, w, h) => {
    const r = rng(41); x.fillStyle = '#d4d8de'; x.fillRect(0, 0, w, h);
    const img = x.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const k = (r() - 0.5) * 16 + (Math.floor(i / 4 / w) % 64) * 0.12; d[i] += k; d[i + 1] += k; d[i + 2] += k * 1.05; }
    x.putImageData(img, 0, 0);
    x.fillStyle = 'rgba(40,46,58,0.55)'; for (let k = 0; k < 4; k++) x.fillRect(0, k * 64, w, 3); x.fillRect(0, 0, 3, h); x.fillRect(128, 0, 3, h);
    x.fillStyle = 'rgba(255,255,255,0.18)'; for (let k = 0; k < 4; k++) x.fillRect(0, k * 64 + 3, w, 2);
  });
  const winTex = canvasTex(256, 256, (x, w, h) => {
    const r = rng(43); x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    for (const row of [30, 158]) for (let i = 0; i < 7; i++) if (r() < 0.6) { x.fillStyle = r() < 0.75 ? '#ffd490' : '#9fc4ff'; x.fillRect(i * 36 + 6, row, 22, 12); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(i * 36 + 6, row, 22, 3); }
  });
  const wallMat = fallPatch(lambert({ map: wallTex, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.85 }));
  root.add(new THREE.Mesh(wallMesh.build(), wallMat));
  // the concourse mouths: dark, with strips of lights along them
  const concTex = canvasTex(256, 128, (x, w, h) => {
    const r = rng(47); x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, w, h);
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(60,80,130,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { x.fillStyle = r() < 0.8 ? '#ffe2a8' : '#a8c8ff'; x.fillRect(i * 22 + 3, 40, 14, 5); x.fillStyle = 'rgba(255,226,168,0.22)'; x.fillRect(i * 22 - 2, 36, 24, 14); }
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,220,160,${0.2 + r() * 0.5})`; x.fillRect(r() * w, 60 + r() * 56, 2, 2); }
  });
  root.add(new THREE.Mesh(dark.build(), fallPatch(new THREE.MeshBasicMaterial({ map: concTex, vertexColors: true }))));
  out.stands = stands;

  // ---------------------------------------------------------------- the floodlight towers, lamps and beams
  const towerM = new Mesher(), lampM = new Mesher();
  const heads = [];
  for (const t of P.towers) {
    const { x, z, h } = t;
    // a tapering lattice of four legs with cross braces
    const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const w0 = 2.2, w1 = 0.8;
    const at = (k, y) => { const w = w0 + (w1 - w0) * (y / h); return [x + legs[k][0] * w, y, z + legs[k][1] * w]; };
    for (let k = 0; k < 4; k++) towerM.rod(at(k, 0), at(k, h), 0.16, { color: 0x7a7f88, seg: 5 });
    for (let y = 0; y < h - 2; y += 4) for (let k = 0; k < 4; k++) {
      towerM.rod(at(k, y), at((k + 1) % 4, y + 4), 0.06, { color: 0x666a72, seg: 4 });
      towerM.rod(at(k, y + 4), at((k + 1) % 4, y + 4), 0.06, { color: 0x666a72, seg: 4 });
    }
    // the head: a big frame facing the centre, tilted down
    const yaw = Math.atan2(-x, -z), tilt = 0.5;
    const hc = new THREE.Vector3(x, h + 4.2, z);
    const fw = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    towerM.box(13, 8, 0.6, { x: hc.x, y: hc.y, z: hc.z, ry: yaw, rx: tilt, color: 0x2a2c32, grad: 0.1 });
    towerM.rod([x, h - 0.5, z], [hc.x, hc.y - 2, hc.z], 0.25, { color: 0x6a6e76 });
    // lamps: a grid on the face, each a warm disc
    const face = new THREE.Vector3(0, -Math.sin(tilt), Math.cos(tilt)).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const upv = new THREE.Vector3().crossVectors(face, right).normalize().negate();
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) {
      const p = hc.clone().addScaledVector(right, (i - 3) * 1.75).addScaledVector(upv, (j - 1.5) * 1.75).addScaledVector(face, 0.36);
      lampM.cyl(0.7, 0.62, 0.12, 10, { x: p.x, y: p.y, z: p.z, ry: yaw, rx: tilt + PI / 2, color: 0xfff6e0, color2: 0xffffff, grad: 0 });
    }
    heads.push({ c: hc, face, yaw });
    // a few service floodlights on the roof edges could go here; the towers carry the light
  }
  // lamps under the roofs' front edges and a band of light round the outside of each stand
  for (const [st, a, b, h] of roofLamps) { const [x, y, z] = st ? st.toLocal(a, b, h) : [a, h, b]; lampM.box(0.9, 0.25, 0.9, { x, y, z, color: 0xfff2d8, grad: 0 }); }
  for (const [st, a, b, h] of outLamps) { const [x, y, z] = st.toLocal(a, b, h); lampM.box(1.6, 0.5, 0.2, { x, y, z, ry: st.id === 'left' || st.id === 'right' ? PI / 2 : 0, color: 0xffc070, grad: 0 }); }
  root.add(new THREE.Mesh(towerM.build(), fallPatch(lambert())));
  const lampMat = basic({ fog: false }); out.mats.push(lampMat);
  root.add(new THREE.Mesh(lampM.build(), lampMat));
  out.lampMat = lampMat;

  // the glow round each lamp head, and the beams: soft cones in a light haze
  const glowTex = canvasTex(128, 128, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(0.15, 'rgba(255,236,200,0.55)'); g.addColorStop(0.45, 'rgba(255,220,170,0.12)'); g.addColorStop(1, 'rgba(255,220,170,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
  const glows = [];
  for (const hd of heads) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0.72 }));
    s.position.copy(hd.c).addScaledVector(hd.face, 1.2); s.scale.set(30, 22, 1); s.renderOrder = 2; root.add(s); glows.push(s);
  }
  // a column of lit haze hanging from each head down the tower (the floods are visibly ON even when the lamps are above the frame)
  const colTex = canvasTex(64, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,238,200,0.95)'); g.addColorStop(0.12, 'rgba(255,224,170,0.55)'); g.addColorStop(0.5, 'rgba(255,214,160,0.16)'); g.addColorStop(1, 'rgba(255,214,160,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'destination-in'; const gh = x.createLinearGradient(0, 0, w, 0); gh.addColorStop(0, 'rgba(0,0,0,0)'); gh.addColorStop(0.5, 'rgba(0,0,0,1)'); gh.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gh; x.fillRect(0, 0, w, h);
  });
  for (const hd of heads) {
    const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: colTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0.6 }));
    c.center.set(0.5, 0.96); c.position.copy(hd.c).addScaledVector(hd.face, 1.0); c.scale.set(20, 58, 1); c.renderOrder = 2; root.add(c); glows.push(c);
  }
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uI: { value: 1 }, uT: { value: 0 }, uCol: { value: new THREE.Color(0xffe8c0) } },
    vertexShader: `
      attribute vec3 aAxis;
      varying float vAlong; varying vec3 vWp; varying vec3 vN; varying vec3 vAxis;
      void main(){
        vAlong = uv.y;
        vec4 wp = modelMatrix * vec4(position,1.);
        vWp = wp.xyz;
        vN = mat3(modelMatrix) * normal;
        vAxis = mat3(modelMatrix) * aAxis;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    // (the view-dependent terms are worked per pixel: per vertex they were interpolated along the whole length of a
    // cone with one quad per side, and showed as big triangular patches in the sky and on the pitch)
    fragmentShader: `
      uniform float uI; uniform float uT; uniform vec3 uCol; varying float vAlong; varying vec3 vWp; varying vec3 vN; varying vec3 vAxis;
      void main(){
        vec3 v = normalize(cameraPosition - vWp);
        float vEdge = abs(dot(normalize(vN), v));          // soft at the silhouettes
        float vAx = abs(dot(normalize(vAxis), v));         // brighter looking up a beam than across it
        float dust = 0.86 + 0.14 * sin(vAlong * 46.0 - uT * 0.5);
        float core = smoothstep(0.12, 0.95, vEdge); core *= core;          // a shaft: bright down its middle, gone at its skin
        float a = core * (0.4 + 0.6 * pow(vAx, 1.3)) * (0.05 + 0.95 * pow(vAlong, 1.4)) * 0.72 * uI * dust;
        gl_FragColor = vec4(uCol * a, 1.);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  out.beamMat = beamMat;
  const beamGeo = new THREE.CylinderGeometry(0.12, 1, 1, 24, 1, true); // top small (the lamp), bottom wide; uv.y = 1 at the top
  beamGeo.translate(0, -0.5, 0);
  const beamParts = [];
  const targets = [[0, 0, 0.55, 15], [0, -22, 0.75, 17], [-18, -30, 0.55, 13], [18, 10, 0.4, 13]];
  heads.forEach((hd, i) => {
    for (let k = 0; k < 3; k++) {
      const tg = targets[(i + k) % targets.length];
      const tp = new THREE.Vector3(tg[0] * (hd.c.x > 0 ? -1 : 1) * 0.4 + (k - 1) * 9, 0, tg[1] * Math.sign(hd.c.z) * -0.2 + (k === 2 ? -Math.sign(hd.c.z) * 18 : 0));
      const from = hd.c.clone().addScaledVector(hd.face, 0.6);
      const dir = tp.clone().sub(from), len = dir.length();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
      beamParts.push({ geo: beamGeo, m: new THREE.Matrix4().compose(from, q, new THREE.Vector3(tg[3] * 0.95, len, tg[3] * 0.95)) });
    }
  });
  // all twelve beams are one mesh
  const beamG = mergeGeos(beamParts), per = beamGeo.attributes.position.count, axis = new Float32Array(per * beamParts.length * 3);
  beamParts.forEach((b, i) => { const d = new THREE.Vector3(0, -1, 0).transformDirection(b.m); for (let k = 0; k < per; k++) axis.set([d.x, d.y, d.z], (i * per + k) * 3); });
  beamG.setAttribute('aAxis', new THREE.BufferAttribute(axis, 3));
  const beams = new THREE.Mesh(beamG, beamMat); beams.renderOrder = 3; root.add(beams);

  // ---------------------------------------------------------------- the city at night round the stadium (for the wide shot)
  {
    const win = canvasTex(128, 128, (x, w, h) => {
      x.fillStyle = '#0a0c12'; x.fillRect(0, 0, w, h);
      const r = rng(77);
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
        if (r() < 0.38) { const c = r() < 0.7 ? `rgba(255,${200 + r() * 40 | 0},${120 + r() * 60 | 0},${0.5 + r() * 0.5})` : `rgba(150,${190 + r() * 40 | 0},255,${0.4 + r() * 0.4})`; x.fillStyle = c; x.fillRect(i * 8 + 2, j * 8 + 2, 4, 5); }
      }
      x.fillStyle = '#0a0c12'; x.fillRect(0, 0, 4, 4);
    }, { repeat: [1, 1] });
    const city = new Mesher(), r = rng(31);
    for (let i = 0; i < 170; i++) {
      const a = r() * TAU, d = 165 + r() * 170, w = 10 + r() * 22, dd = 10 + r() * 22, h = 6 + Math.pow(r(), 2.6) * 60;
      const x = Math.sin(a) * d, z = Math.cos(a) * d;
      const g = new THREE.BoxGeometry(w, h, dd), uv = g.attributes.uv;
      for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
        const vi = f * 4 + k, su = f < 2 ? dd / 16 : w / 16, sv = h / 12;
        if (f === 2 || f === 3) uv.setXY(vi, 0.01, 0.99); else uv.setXY(vi, uv.getX(vi) * su, uv.getY(vi) * sv);
      }
      city.add(g, { x, y: h / 2 - 0.05, z, ry: r() * PI, color: 0xffffff, grad: 0 });
    }
    root.add(new THREE.Mesh(city.build(), new THREE.MeshBasicMaterial({ map: win, vertexColors: true })));
  }

  out.glows = glows;
  out.heads = heads;
  return out;
}
