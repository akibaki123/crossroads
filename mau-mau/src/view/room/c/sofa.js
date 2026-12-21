// C / sofa: the green floral divan, 2.0 x 0.9 x 0.9, origin on the floor under its middle, back to -z (the wall), faces +z.
// A wooden frame on four tapered legs with flat wooden arms, two puffed seat cushions and two leaning back cushions in a
// green floral weave, a striped bolster against the left arm, a red plush cushion on the right, a crocheted zigzag throw
// slipped over the right seat and hanging down the front, lace doilies on the back and the arms, and a TV guide left on the seat.
// Meshes: wood (vertex colour), floral fabric, throw = 3.
import { PI, shade, tex, ext, puffBox, metricUV } from './util.js';

const WD = 0x5a3a24, WD2 = 0x7a5232;

function floral(x, w, h) {
  x.fillStyle = '#3a6844'; x.fillRect(0, 0, w, h);
  let s = 4; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // a faint weave
  for (let i = 0; i < 900; i++) { x.fillStyle = rn() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)'; x.fillRect(rn() * w, rn() * h, 3 + rn() * 6, 1.5); }
  const leaf = (cx, cy, a, L, col) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.35, -L * 0.28, L, 0); x.quadraticCurveTo(L * 0.35, L * 0.28, 0, 0); x.fill(); x.restore(); };
  const flower = (cx, cy, R, petal, core) => { for (let k = 0; k < 6; k++) { x.save(); x.translate(cx, cy); x.rotate(k * PI / 3 + 0.2); x.fillStyle = petal; x.beginPath(); x.ellipse(R * 0.62, 0, R * 0.5, R * 0.3, 0, 0, 7); x.fill(); x.restore(); } x.fillStyle = core; x.beginPath(); x.arc(cx, cy, R * 0.28, 0, 7); x.fill(); };
  // two motifs on a brick lattice: a big cream flower with leaves, a small pink bud sprig between
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const cx = (c + (r % 2) * 0.5 + 0.25) * w / 4, cy = (r + 0.3) * h / 4;
    for (const dx of [-w, 0, w]) {
      leaf(cx + dx, cy, -0.9, 34, '#4f8a58'); leaf(cx + dx, cy, 0.9, 34, '#4f8a58'); leaf(cx + dx, cy, PI - 0.5, 30, '#3f7a48'); leaf(cx + dx, cy, PI + 0.5, 30, '#3f7a48');
      flower(cx + dx, cy, 22, '#d4d2a4', '#c8a040');
      const bx = cx + dx + w / 8, by = cy + h / 8; leaf(bx, by, -2.2, 20, '#6aa06a'); leaf(bx, by, -0.9, 20, '#6aa06a'); flower(bx, by, 9, '#d89aa0', '#e8dcb8');
    }
  }
}
function zigzag(x, w, h) {
  const cols = ['#d8742a', '#6a3a1c', '#f0e2bc', '#e0b040', '#a8402a']; const step = h / 10;
  for (let r = 0; r < 10; r++) { x.fillStyle = cols[r % cols.length]; for (let i = 0; i < 8; i++) { const x0 = i * w / 8; x.beginPath(); x.moveTo(x0, r * step); x.lineTo(x0 + w / 16, r * step + step * 0.9); x.lineTo(x0 + w / 8, r * step); x.lineTo(x0 + w / 8, r * step + step); x.lineTo(x0, r * step + step); x.closePath(); x.fill(); } }
  x.fillStyle = 'rgba(0,0,0,0.08)'; for (let i = 0; i < h; i += 3) x.fillRect(0, i, w, 1);
}

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'sofa_c';
  const m = new kit.Mesher(), f = new kit.Mesher(), t = new kit.Mesher();
  const F = (geo, o, dens = 2.6) => { metricUV(geo, dens, o.uo || 0, o.vo || 0); f.add(geo, { color: o.color || 0xffffff, grad: o.grad ?? 0.12, ...o }); };
  // --- wood: tapered legs, the frame under the seat, flat arms with a front post, a back rail
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.rod([sx * 0.9, 0.24, sz * 0.36], [sx * 0.94, 0.012, sz * 0.38], 0.032, { color: WD, grad: 0.4, seg: 6 });
  ext(m, -0.99, 0.15, -0.44, 0.99, 0.28, 0.4, { color: WD, color2: WD2, grad: 0.3 });
  ext(m, -0.98, 0.28, -0.45, 0.98, 0.82, -0.4, { color: WD, color2: WD2, grad: 0.25 });                       // the back's board
  for (const sx of [-1, 1]) {
    const x = sx * 0.95;
    ext(m, x - 0.05, 0.15, -0.45, x + 0.05, 0.6, 0.42, { color: WD, color2: WD2, grad: 0.25 });                   // the arm's wooden side
    m.cyl(0.05, 0.05, 0.1, 10, { x, y: 0.6, z: 0.4, rz: PI / 2, color: WD2, grad: 0.1 });                         // rounded at the front
    m.box(0.1, 0.03, 0.85, { x, y: 0.615, z: -0.015, color: WD2, color2: 0x8a6038, grad: 0.1 });
    m.rod([x, 0.5, 0.4], [x, 0.15, 0.4], 0.03, { color: WD, grad: 0.3, seg: 6 });
  }
  m.box(1.96, 0.03, 0.05, { y: 0.84, z: -0.425, color: WD2, grad: 0.1 });                                         // the top rail
  // brass caps on the legs? no: a made-up maker's plate under the right arm
  m.box(0.05, 0.02, 0.003, { x: 0.95, y: 0.3, z: 0.44, color: 0xd8b04a, grad: 0 });
  // --- the floral upholstery: seat cushions, back cushions, arm pads, the bolster
  for (const sx of [-1, 1]) {
    F(puffBox(THREE, 0.89, 0.17, 0.62, 0.025, 7, 4), { x: sx * 0.445, y: 0.345, z: 0.1, uo: sx * 0.2 });
    F(puffBox(THREE, 0.89, 0.14, 0.46, 0.03, 7, 4), { x: sx * 0.445, y: 0.615, z: -0.3, rx: PI / 2 - 0.15, uo: sx * 0.2, vo: 0.3 });
    F(puffBox(THREE, 0.1, 0.05, 0.84, 0.012, 2, 6), { x: sx * 0.95, y: 0.655, z: 0.0, uo: 0.1 * sx });
  }
  // the bolster: a roll lying against the left arm, gathered at both ends
  F(new THREE.CylinderGeometry(0.085, 0.085, 0.5, 14, 1, true), { x: -0.8, y: 0.56, z: 0.06, rx: PI / 2 - 0.3, rz: 0.0, grad: 0.2 }, 3);
  for (const e of [-1, 1]) { const o = { x: -0.8, y: 0.56 + e * -0.5 * 0.5 * Math.sin(0.3), z: 0.06 + e * 0.25 * Math.cos(0.3) }; void o; }
  // --- wood/vertex parts that sit on the fabric: the bolster's gathered ends, buttons, a red plush cushion, doilies, the TV guide
  const be = (e) => ({ x: -0.8, y: 0.56 - e * 0.25 * Math.sin(0.3), z: 0.06 + e * 0.25 * Math.cos(0.3) });
  for (const e of [-1, 1]) { const p = be(e); m.cyl(0.085, 0.085, 0.012, 12, { ...p, rx: PI / 2 - 0.3, color: 0x254a30, grad: 0.1 }); m.sphere(0.02, { ...p, y: p.y + 0.0, z: p.z + e * 0.01, color: 0xd8b04a, grad: 0 }, 6, 4); }
  m.add(puffBox(THREE, 0.4, 0.12, 0.4, 0.05, 5, 5), { x: 0.62, y: 0.58, z: -0.17, rx: PI / 2 - 0.25, rz: 0.5, ry: 0.0, color: 0xb02e2a, color2: 0xcc4a3a, grad: 0.15 });
  m.sphere(0.018, { x: 0.62, y: 0.6, z: -0.08, color: 0xe8d8a0, grad: 0 }, 6, 4);
  for (const k of [-1, 1]) { const x = 0.62 + k * 0.14 * Math.cos(0.5), y = 0.56 + k * 0.14 * Math.sin(0.5); m.rod([x, y, -0.06], [x + k * 0.012, y - 0.07 * 0.0 - 0.02, -0.04], 0.006, { color: 0xe8d8a0, seg: 3 }); }
  for (const x of [-0.45, 0.45]) m.box(0.2, 0.2, 0.004, { x, y: 0.7, z: -0.17, rz: PI / 4, rx: -0.15, color: 0xf0e8d4, grad: 0 });
  for (const sx of [-1, 1]) m.box(0.07, 0.003, 0.22, { x: sx * 0.95, y: 0.672, z: 0.15, color: 0xf6f0e2, grad: 0 });
  m.box(0.2, 0.012, 0.28, { x: -0.38, y: 0.455, z: 0.2, ry: 0.35, color: 0xe8d8a0, grad: 0 }); m.box(0.16, 0.004, 0.06, { x: -0.38, y: 0.462, z: 0.17, ry: 0.35, color: 0xc43a2a, grad: 0 });   // the TV guide
  // --- the crocheted throw: over the right seat and down the front
  const tp = new THREE.PlaneGeometry(0.62, 0.7); tp.rotateX(-PI / 2); tp.translate(0.5, 0.4545 + 0.02, 0.1); metricUV(tp, 1.6);
  const bumps = tp.attributes.position; for (let i = 0; i < bumps.count; i++) bumps.setY(i, bumps.getY(i) + Math.sin(bumps.getX(i) * 22) * 0.004);
  tp.computeVertexNormals(); t.add(tp, { color: 0xffffff, grad: 0 });
  const tf = new THREE.PlaneGeometry(0.62, 0.22); tf.translate(0.5, 0.33, 0.43); metricUV(tf, 1.6); t.add(tf, { color: 0xffffff, grad: 0 });
  for (let i = 0; i < 10; i++) m.cyl(0.006, 0.006, 0.05, 4, { x: 0.22 + i * 0.062, y: 0.205, z: 0.432, color: 0xe8d8a0, grad: 0 });  // the fringe
  const wood = new THREE.Mesh(m.build(), kit.lambert()); wood.name = 'wood'; g.add(wood);
  const fab = new THREE.Mesh(f.build(), new THREE.MeshLambertMaterial({ map: tex(THREE, kit, 256, 256, floral, [1, 1]), vertexColors: true, side: THREE.DoubleSide })); fab.name = 'fabric'; g.add(fab);
  const throwM = new THREE.Mesh(t.build(), new THREE.MeshLambertMaterial({ map: tex(THREE, kit, 128, 128, zigzag, [1, 1]), vertexColors: true, side: THREE.DoubleSide })); throwM.name = 'throw'; g.add(throwM);
  return g;
}
