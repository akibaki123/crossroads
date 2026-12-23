// ROOM VERSION A, slot `frame`: the wall frame for his picture, portrait, 0.44 x 0.56 x 0.04, origin the centre of the back plate, facing +z.
// A dark walnut moulding in two steps, a thin gold liner, a cream mat, a nail and a hanging cord. Marker `picture` ({ w: 0.30, h: 0.40 }) at the mat's
// opening, 1.5 mm in front of the mat; behind it a pale card so an empty frame still reads.
import { marker, PI } from './util.js';

export function buildFrame(THREE, kit) {
  const g = new THREE.Group(); g.name = 'frame';
  const m = new kit.Mesher();
  const OW = 0.44, OH = 0.56, WOOD = 0x5a3626, WOOD2 = 0x74472f, GOLD = 0xd9a441, MAT = 0xece1c4;
  m.box(OW - 0.01, OH - 0.01, 0.008, { z: 0.004, color: 0x3a2a20, grad: 0 });                                  // the back plate
  m.box(0.34, 0.44, 0.003, { z: 0.0095, color: 0xdcd5c2, grad: 0 });                                          // a pale card behind the opening
  const side = (w, h, x, y, z, d, c, c2) => m.box(w, h, d, { x, y, z, color: c, color2: c2, grad: 0.18 });
  const fw = 0.04;
  side(OW, fw, 0, (OH - fw) / 2, 0.02, 0.036, WOOD, WOOD2); side(OW, fw, 0, -(OH - fw) / 2, 0.02, 0.036, WOOD, WOOD2);
  side(fw, OH - 2 * fw, (OW - fw) / 2, 0, 0.02, 0.036, WOOD, WOOD2); side(fw, OH - 2 * fw, -(OW - fw) / 2, 0, 0.02, 0.036, WOOD, WOOD2);
  const iw = 0.014, ox = OW / 2 - fw - iw / 2, oy = OH / 2 - fw - iw / 2;
  m.box(OW - 2 * fw, iw, 0.012, { y: oy, z: 0.014, color: GOLD, color2: 0xf0c868, grad: 0.1 }); m.box(OW - 2 * fw, iw, 0.012, { y: -oy, z: 0.014, color: GOLD, color2: 0xf0c868, grad: 0.1 });
  m.box(iw, OH - 2 * fw - 2 * iw, 0.012, { x: ox, z: 0.014, color: GOLD, grad: 0.1 }); m.box(iw, OH - 2 * fw - 2 * iw, 0.012, { x: -ox, z: 0.014, color: GOLD, grad: 0.1 });
  const mx = 0.15, my = 0.20, mw = OW / 2 - fw - iw, mh = OH / 2 - fw - iw, mz = 0.0095;
  m.box(2 * mw, mh - my, 0.004, { y: (mh + my) / 2, z: mz, color: MAT, grad: 0 }); m.box(2 * mw, mh - my, 0.004, { y: -(mh + my) / 2, z: mz, color: MAT, grad: 0 });
  m.box(mw - mx, 2 * my, 0.004, { x: (mw + mx) / 2, z: mz, color: MAT, grad: 0 }); m.box(mw - mx, 2 * my, 0.004, { x: -(mw + mx) / 2, z: mz, color: MAT, grad: 0 });
  m.cyl(0.007, 0.007, 0.006, 6, { y: 0.305, z: 0.003, rx: PI / 2, color: 0xc99a3c, grad: 0 });                   // the nail
  for (const s of [-1, 1]) m.rod([s * 0.17, OH / 2 - 0.005, 0.016], [0, 0.305, 0.006], 0.0016, { color: 0x2a2018, seg: 3, grad: 0 });
  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'frame' }));
  marker(THREE, g, 'picture', 0, 0, 0.0125, { w: 0.30, h: 0.40 });
  return g;
}
