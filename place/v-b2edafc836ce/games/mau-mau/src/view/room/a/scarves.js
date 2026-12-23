// ROOM VERSION A, slot `scarves`: two football scarves pinned up on the wall: a red and white one with a woven word, and a black and white one; both with fringes at the ends,
// sagging a little between their pins, a pin at each end and the middle. No crests, no club names: the words are "NAVIJACI" and "DERBI". About 1.4 wide.
// Origin: the centre of the back, on the wall. Each scarf is its own small textured mesh (wavy, alpha-cut fringe); the pins are one merged mesh.
import { rng, TAU, PI } from './util.js';

function scarfTex(kit, W, H, cols, word, wordCol, seed) {
  return kit.canvasTex(W, H, (x, w, h) => {
    const R = rng(seed); x.clearRect(0, 0, w, h);
    const fr = Math.round(w * 0.05), bw = w - 2 * fr;
    // the knitted body: wide stripes across, then the word in the middle
    const n = 14, sw = bw / n;
    for (let i = 0; i < n; i++) { x.fillStyle = cols[i % 2]; x.fillRect(fr + i * sw, 0, sw + 1, h); }
    // the end bands: a darker double line at each end
    for (const e of [0, 1]) for (let k = 0; k < 2; k++) { x.fillStyle = k ? cols[0] : cols[1]; x.fillRect(e ? w - fr - 16 - k * 10 : fr + 6 + k * 10, 0, 7, h); }
    // the word, woven in the middle on a plain band
    const bx0 = w * 0.3, bx1 = w * 0.7; x.fillStyle = cols[1]; x.fillRect(bx0, h * 0.12, bx1 - bx0, h * 0.76); x.fillStyle = cols[0]; x.fillRect(bx0, h * 0.12, bx1 - bx0, 5); x.fillRect(bx0, h * 0.88 - 5, bx1 - bx0, 5);
    x.fillStyle = wordCol; x.font = `bold ${Math.round(h * 0.42)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(word, w / 2, h * 0.52);
    // knit texture: little vertical ticks
    for (let i = 0; i < 2600; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.09)'; x.fillRect(fr + R() * bw, R() * h, 1.5, 4); }
    // the fringe: tufts of yarn in the stripe colours at both ends (transparent gaps between)
    for (const e of [0, 1]) for (let i = 0; i < 16; i++) { const y0 = (i + 0.12) * h / 16, th = h / 16 * 0.62; for (let j = 0; j < fr; j += 2) { x.fillStyle = (i % 2 ? cols[0] : cols[1]); x.fillRect(e ? w - fr + j : fr - j - 2, y0 + Math.sin(j * 0.5 + i) * 0.8, 2, th); } }
    x.globalCompositeOperation = 'source-over';
  });
}

export function buildScarves(THREE, kit) {
  const g = new THREE.Group(); g.name = 'scarves';
  const pins = new kit.Mesher();
  const scarf = (len, hgt, cx, cy, tilt, cols, word, wordCol, seed, pinCols) => {
    const sx = 56, sy = 6, geo = new THREE.PlaneGeometry(len, hgt, sx, sy), p = geo.attributes.position;
    const nP = 4;                              // pins at the ends and two between: the cloth sags between them and pulls toward the wall at them
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) / len + 0.5) * (nP - 1), f = u - Math.floor(u), bump = Math.sin(f * PI);     // 0 at a pin, 1 mid-way
      const v = p.getY(i) / (hgt / 2);
      p.setZ(i, 0.010 + 0.016 * bump * (0.6 + 0.4 * Math.sin(p.getX(i) * 14 + seed)) + 0.006 * Math.sin(p.getX(i) * 31 + v * 3));
      p.setY(i, p.getY(i) - 0.03 * bump * bump * (0.6 + 0.4 * (v * 0.5 + 0.5)) * 0.0 - 0.02 * bump);
    }
    geo.computeVertexNormals();
    const tx = scarfTex(kit, 1400, 168, cols, word, wordCol, seed);
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tx, alphaTest: 0.5, side: THREE.DoubleSide })); mesh.position.set(cx, cy, 0); mesh.rotation.z = tilt; mesh.name = 'scarf';
    g.add(mesh);
    // pins: a coloured ball head on a short shaft, at each pin position (turned by the tilt)
    for (let k = 0; k < nP; k++) { const lx = (k / (nP - 1) - 0.5) * len * 0.96, c = Math.cos(tilt), s = Math.sin(tilt); pins.sphere(0.011, { x: cx + lx * c, y: cy + lx * s + 0.0, z: 0.026, color: pinCols[k % pinCols.length], grad: 0.1 }, 6, 4); pins.cyl(0.0025, 0.0025, 0.016, 4, { x: cx + lx * c, y: cy + lx * s, z: 0.016, rx: PI / 2, color: 0xc8c8c8, grad: 0 }); }
  };
  scarf(1.32, 0.22, -0.02, 0.17, 0.018, ['#c8262a', '#f4f0e6'], 'NAVIJACI', '#c8262a', 31, [0xe0b030, 0x2f6ab0]);
  scarf(1.22, 0.22, 0.09, -0.11, -0.03, ['#1c1c20', '#f4f0e6'], 'DERBI', '#1c1c20', 47, [0xc23a30, 0xe0b030]);
  g.add(Object.assign(new THREE.Mesh(pins.build(), kit.lambert()), { name: 'pins' }));
  return g;
}
