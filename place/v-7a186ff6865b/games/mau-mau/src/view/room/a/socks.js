// ROOM VERSION A, slot `socks`: laundry drying over a radiator's top edge: two pairs of socks (white sport socks with a stripe, grey wool, a brown mismatched one)
// and a checked dishcloth, hung over the front edge (their folds lie over the edge at y = 0). About 0.7 x 0.07 x 0.26. Origin: the middle of the line where they hang
// over the radiator's top front edge; the pieces hang down (-y) in front of the radiator (+z), a fold just behind the edge. One merged mesh + the cloth's texture.
import { PI, TAU } from './util.js';
import { tube } from './bits.js';

export function buildSocks(THREE, kit) {
  const g = new THREE.Group(); g.name = 'socks';
  const m = new kit.Mesher();
  // a sock hung by its middle over the edge: the front leg hangs down (length L), the back leg a short way behind; the heel and foot show as a boot-shaped lower end
  const sock = (x, len, w, body, body2, cuff, stripe, yaw) => {
    const Y = (t) => -len * t;
    m.box(w, len * 0.74, 0.018, { x, y: Y(0.37), z: 0.014, ry: yaw, color: body, color2: body2, grad: 0.1 });                            // the front leg
    m.box(w * 1.06, len * 0.1, 0.02, { x, y: Y(0.03) - 0.0, z: 0.015, ry: yaw, color: cuff, grad: 0 });                                    // the ribbed cuff at the top
    m.box(w * 1.02, 0.012, 0.02, { x, y: Y(0.3), z: 0.0145, ry: yaw, color: stripe, grad: 0 });
    m.box(w * 1.02, 0.012, 0.02, { x, y: Y(0.4), z: 0.0145, ry: yaw, color: stripe, grad: 0 });
    m.sphere(1, { x: x + w * 0.1, y: Y(0.8), z: 0.016, sx: w * 0.62, sy: len * 0.16, sz: 0.014, color: body, color2: body2, grad: 0.1 }, 8, 6);     // the heel and the foot's start
    m.sphere(1, { x: x + w * 0.62, y: Y(0.93), z: 0.016, sx: w * 0.72, sy: len * 0.07, sz: 0.014, color: body, color2: body2, grad: 0.1 }, 8, 5);    // the foot, toward the toe
    m.box(w * 0.98, len * 0.36, 0.014, { x, y: Y(0.14), z: -0.012, ry: 0, color: body, color2: body2, grad: 0.1 });                         // the back leg's top, behind the edge
    m.cyl(0.011, 0.011, w * 1.0, 6, { x, y: 0.0, z: 0.0, rz: PI / 2, color: body, grad: 0 });                                              // the fold over the edge
  };
  sock(-0.27, 0.22, 0.075, 0xf0ede6, 0xffffff, 0xdad6cc, 0x2a5a9a, 0.04);
  sock(-0.17, 0.2, 0.07, 0xf0ede6, 0xffffff, 0xdad6cc, 0xc03a30, -0.03);
  sock(0.2, 0.21, 0.074, 0x8f8f94, 0xa6a6ac, 0x6a6a72, 0xe0e0e4, 0.02);
  sock(0.31, 0.18, 0.07, 0x7a5638, 0x93704f, 0x5a3c24, 0xc89a40, -0.06);                                                                    // the brown one that has no pair
  // two clothes pegs on the front of the first sock
  for (const [px, py] of [[-0.27, -0.01], [0.2, -0.012]]) { m.box(0.012, 0.04, 0.014, { x: px - 0.03, y: py, z: 0.03, color: 0xd9ab6a, grad: 0 }); m.box(0.012, 0.04, 0.014, { x: px - 0.014, y: py, z: 0.03, color: 0xd9ab6a, grad: 0 }); }
  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'socks' }));
  // the dishcloth: a checked cloth over the edge, a front part hanging 0.26 and a shorter back part, with a soft fold (its own small textured mesh)
  const tex = kit.canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#f2ece0'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(200,50,40,0.55)'; x.fillRect(i * 32, 0, 12, h); x.fillRect(0, i * 32, w, 12); } x.fillStyle = 'rgba(200,50,40,0.35)'; x.fillRect(0, h - 6, w, 6); });
  const cw = 0.22, ch = 0.22, seg = 12, geo = new THREE.PlaneGeometry(cw, ch, seg, 8), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (cw / 2), v = p.getY(i) / (ch / 2); const hang = 0.5 - 0.5 * v; p.setZ(i, 0.024 + 0.012 * Math.sin(u * 5.5) * hang + 0.006 * hang); p.setY(i, p.getY(i) - ch / 2 + 0.01 + 0.012 * Math.cos(u * 3) * hang); }
  geo.computeVertexNormals();
  const cloth = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })); cloth.position.x = -0.0; cloth.name = 'dishcloth'; g.add(cloth);
  // its top fold over the edge and a short back flap
  const flap = new THREE.Mesh(new THREE.PlaneGeometry(cw, 0.06), new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })); flap.position.set(0, 0.0, -0.024); flap.rotation.x = 0.1; flap.name = 'flap'; g.add(flap);
  return g;
}
