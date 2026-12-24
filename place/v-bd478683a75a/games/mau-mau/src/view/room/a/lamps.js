// ROOM VERSION A, slot `lamps`: a group with two children, each with its own origin (the foundation moves each to its spot).
//   ceiling: the three-shade ceiling lamp from his picture: three milky tulip shades on curling brown-brass arms from a turned wooden column, a cord up to
//            the ceiling. ORIGIN = the lowest point of the shades' rims (the lamp is 1.0 m tall from there: its cord ends at y = +1.0, the ceiling).
//            Marker `ceilingLight` in the middle of the three bulbs.
//   floor:   the floor lamp: a round base, a slim wooden pole with brass rings and a pull chain, a cream fabric drum shade glowing warm. Origin on the floor,
//            1.7 m tall. Marker `floorLight` inside the shade.
// Each lamp's shades and bulbs are one unlit (glowing) mesh with soft additive halos; the rest is one lit mesh.
import { marker, PI, TAU } from './util.js';

export function buildLamps(THREE, kit) {
  const root = new THREE.Group(); root.name = 'lamps';
  const halo = kit.canvasTex(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,226,160,0.85)'); g.addColorStop(0.35, 'rgba(255,205,120,0.32)'); g.addColorStop(1, 'rgba(255,190,100,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const haloSprite = (parent, x, y, z, s, op) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op, fog: false })); sp.scale.set(s, s, 1); sp.position.set(x, y, z); sp.name = 'halo'; parent.add(sp); return sp; };
  const glowMat = () => kit.basic({ side: THREE.DoubleSide });

  // ---------------------------------------------------------------- the ceiling lamp
  {
    const g = new THREE.Group(); g.name = 'ceiling'; root.add(g);
    const m = new kit.Mesher(), gl = new kit.Mesher();
    const BR = 0xb7893a, WD = 0x6e4426, WD2 = 0x8c5a30, HUB = 0.53, K = 1.2;
    // the cord and the cup at the ceiling, the turned column with beads, a brass hub
    m.cyl(0.0045, 0.0045, 0.43, 5, { y: 0.785, color: 0x2a1c12, grad: 0 });
    m.cyl(0.03, 0.045, 0.045, 10, { y: 0.975, color: BR, color2: 0xd9ab4a, grad: 0.2 });
    m.sphere(0.034, { y: 0.62, color: WD2, color2: WD, grad: 0.2 }, 8, 6); m.cyl(0.012, 0.012, 0.05, 6, { y: 0.58, color: BR });
    m.sphere(0.046, { y: HUB, sy: 1.1, color: WD2, color2: 0xa86e3a, grad: 0.2 }, 9, 6);
    m.cyl(0.03, 0.01, 0.05, 8, { y: HUB - 0.065, color: BR, color2: 0xd9ab4a, grad: 0.2 }); m.sphere(0.016, { y: HUB - 0.1, color: WD2 }, 6, 4);
    const shadeAt = [0.0, TAU / 3, TAU * 2 / 3].map((a) => a + 0.5);
    const RR = 0.26, pts = [[0.092, 0.0], [0.082, 0.02], [0.065, 0.05], [0.061, 0.09], [0.069, 0.125], [0.058, 0.165], [0.036, 0.195], [0.022, 0.212], [0.022, 0.232]].map(([r, y]) => new THREE.Vector2(r, y));
    for (const a of shadeAt) {
      const cx = Math.sin(a) * RR, cz = Math.cos(a) * RR;
      // the arm: from the hub out, up over a curl, down into the shade's socket
      const P = (t) => { const r = 0.0 + RR * t * 1.0, y = HUB - 0.01 + Math.sin(t * PI) * 0.09 - t * t * 0.17; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
      let prev = P(0); for (let i = 1; i <= 8; i++) { const nx = P(i / 8); m.rod(prev, nx, 0.0095 - i * 0.0004, { color: BR, color2: BR, grad: 0.1, seg: 5 }); prev = nx; }
      m.sphere(0.014, { x: cx, y: 0.31, z: cz, color: BR }, 6, 4);
      m.cyl(0.022, 0.022, 0.05, 8, { x: cx, y: 0.29, z: cz, color: 0x6b5a2c, grad: 0.2 });                                           // the socket
{ const L = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(16), 32), p = L.attributes.position; for (let i = 0; i < p.count; i++) { const an = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.022 * Math.cos(an * 12) * (1 - p.getY(i) / 0.24); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } const at = gl.col.length, Q = p.array.slice(), pts0 = (i) => Q[i * 3 + 1], posX = (i) => Q[i * 3], posZ = (i) => Q[i * 3 + 2]; gl.add(L, { x: cx, z: cz, sx: K, sy: K, sz: K, color: 0xffffff, grad: 0, plain: true });   // the milky ribbed tulip, lit from inside: brightest round the bulb, honey at the neck
        for (let i = 0; i < Q.length / 3; i++) { const y = pts0(i), w = Math.exp(-Math.pow((y - 0.085) / 0.075, 2)), rb = 0.94 + 0.06 * Math.cos(Math.atan2(posZ(i), posX(i)) * 12), c = new THREE.Color(0xe0ab5c).lerp(new THREE.Color(0xfff6dc), 0.25 + 0.75 * w); gl.col[at + i * 3] = c.r * rb; gl.col[at + i * 3 + 1] = c.g * rb; gl.col[at + i * 3 + 2] = c.b * rb; } }
      gl.sphere(0.04, { x: cx, y: 0.12, z: cz, color: 0xffffe6 }, 7, 5);                                                                 // the bulb
    }
    g.add(new THREE.Mesh(m.build(), kit.lambert())); g.add(Object.assign(new THREE.Mesh(gl.build(), glowMat()), { name: 'glow' }));
    for (const a of shadeAt) haloSprite(g, Math.sin(a) * RR, 0.12, Math.cos(a) * RR, 0.5, 0.4);
    haloSprite(g, 0, 0.12, 0, 0.9, 0.18);
    marker(THREE, g, 'ceilingLight', 0, 0.2, 0);
  }
  // ---------------------------------------------------------------- the floor lamp
  {
    const g = new THREE.Group(); g.name = 'floor'; root.add(g);
    const m = new kit.Mesher(), gl = new kit.Mesher();
    const WD = 0x8a5a30, WD2 = 0xa87240, BR = 0xc99a3c;
    m.cyl(0.15, 0.17, 0.026, 18, { y: 0.013, color: 0x3a2518, color2: 0x4e3320, grad: 0.2 }); m.cyl(0.08, 0.14, 0.03, 14, { y: 0.04, color: 0x4e3320, color2: 0x6b4630, grad: 0.2 });
    m.cyl(0.03, 0.03, 0.02, 10, { y: 0.065, color: BR, grad: 0.1 });
    m.cyl(0.012, 0.013, 1.35, 8, { y: 0.74, color: WD, color2: WD2, grad: 0.15 });
    for (const y of [0.2, 0.62, 1.05, 1.38]) m.cyl(0.018, 0.018, 0.022, 8, { y, color: BR, color2: 0xe3b95a, grad: 0.15 });
    m.sphere(0.026, { y: 0.4, color: WD2, color2: WD, grad: 0.2 }, 8, 6); m.sphere(0.026, { y: 0.84, color: WD2, color2: WD, grad: 0.2 }, 8, 6);
    m.cyl(0.0025, 0.0025, 0.25, 4, { x: 0.05, y: 1.26, z: 0.0, color: 0xd9ab4a, grad: 0 }); m.sphere(0.009, { x: 0.05, y: 1.125, color: 0xd9ab4a }, 5, 4);
    m.cyl(0.04, 0.012, 0.09, 8, { y: 1.5 - 0.04 + 0.0, color: BR, color2: 0xe3b95a, grad: 0.2 });                                          // the holder under the shade
    m.rod([0, 1.45, 0], [0.0, 1.62, 0], 0.004, { color: BR, seg: 4 });
    { const N = 72, L = new THREE.CylinderGeometry(0.175, 0.235, 0.3, N, 5, true), p = L.attributes.position, Q = p.array.slice(), at = gl.col.length; for (let i = 0; i < p.count; i++) { const k = 1 + (i % (N + 1) % 2 ? 0.018 : -0.012); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } gl.add(L, { y: 1.54, color: 0xffffff, grad: 0, plain: true });   // the pleated shade, glowing warm: brightest at the bulb, a tan pleat between two pale ones
      for (let i = 0; i < Q.length / 3; i++) { const y = Q[i * 3 + 1], w = Math.exp(-Math.pow((y + 0.03) / 0.11, 2)), c = new THREE.Color(0xd9984a).lerp(new THREE.Color(0xfff0c4), 0.18 + 0.82 * w), k = i % (N + 1) % 2 ? 1 : 0.8; gl.col[at + i * 3] = c.r * k; gl.col[at + i * 3 + 1] = c.g * k; gl.col[at + i * 3 + 2] = c.b * k; } for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; gl.cone(0.0055, 0.035, 4, { x: Math.cos(a) * 0.234, y: 1.372, z: Math.sin(a) * 0.234, color: i % 2 ? 0xd8a04c : 0xb87c30, plain: true, grad: 0 }); } }
    gl.add(new THREE.CylinderGeometry(0.18, 0.18, 0.004, 24), { y: 1.69, color: 0xfff6dc, grad: 0 });                                         // the light on its top
    gl.sphere(0.045, { y: 1.52, color: 0xffffe9 }, 8, 5);                                                                                      // the bulb
    gl.add(new THREE.TorusGeometry(0.2, 0.006, 4, 24).rotateX(PI / 2), { y: 1.395, color: 0xc39a55, grad: 0 });                                  // a trim at the shade's hem
    g.add(new THREE.Mesh(m.build(), kit.lambert())); g.add(Object.assign(new THREE.Mesh(gl.build(), glowMat()), { name: 'glow' }));
    haloSprite(g, 0, 1.54, 0, 0.9, 0.3);
    marker(THREE, g, 'floorLight', 0, 1.52, 0);
  }
  return root;
}
