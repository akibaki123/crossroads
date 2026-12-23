// C / socks (walls round): laundry drying over a radiator's top front edge, 0.8 x 0.15 x 0.3, origin the middle of the line where it hangs over.
// Faces +z: the hanging side is in front (z > 0, down the radiator's face), a flap goes back over the top (z < 0). Three socks that were never a
// set (grey wool with a red cuff and a darned heel; green and yellow stripes; a white one with a hole and a blue toe) and a red-checked dishcloth.
import { PI, shade, tex } from './util.js';

function cloth(x, w, h) {
  x.fillStyle = '#f4ecd8'; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(184,36,32,0.85)'; for (let i = 0; i < 8; i += 2) x.fillRect(i * w / 8, 0, w / 8, h); for (let j = 0; j < 8; j += 2) x.fillRect(0, j * h / 8, w, h / 8);
  x.fillStyle = 'rgba(100,16,14,0.35)'; for (let i = 0; i < 8; i += 2) for (let j = 0; j < 8; j += 2) x.fillRect(i * w / 8, j * h / 8, w / 8, h / 8);
  x.fillStyle = '#e8dcc0'; x.fillRect(0, h - 6, w, 6); x.strokeStyle = 'rgba(0,0,0,0.12)'; x.strokeRect(0, 0, w, h);
}

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'socks_c';
  const m = new kit.Mesher();
  const sock = (cx, len, body, cuff, extra, tilt = 0, wd = 0.085) => {
    const z = 0.014;
    m.box(wd, len, 0.012, { x: cx, y: -len / 2 + 0.004, z, rz: tilt, color: body, color2: shade(body, 1.08), grad: 0.1 });
    m.sphere(wd * 0.5, { x: cx + Math.sin(-tilt) * len * 0.5 * 0, y: -len + 0.004, z, sy: 0.55, sz: 0.2, rz: tilt, color: body, grad: 0.1 }, 8, 4);          // the round end
    for (let i = 0; i < 3; i++) m.box(wd * 1.02, 0.012, 0.014, { x: cx, y: -len + 0.012 + i * 0.019, z, rz: tilt, color: cuff, grad: 0 });                      // the ribbed cuff band
    extra(cx, len, z);
    m.box(wd, 0.006, 0.1, { x: cx, y: 0.004, z: -0.05, color: body, grad: 0 });                                                                              // the flap over the top
    m.box(wd, 0.012, 0.01, { x: cx, y: 0.0, z: 0.008, color: body, grad: 0.1 });
  };
  // 1: grey wool, red cuff, a darned heel (a patch of a different grey with cross stitches)
  sock(0.04, 0.25, 0x8a8a90, 0xb83a30, (cx, len, z) => { m.box(0.05, 0.05, 0.004, { x: cx, y: -len * 0.45, z: z + 0.008, color: 0xa0a098, grad: 0 }); for (let i = 0; i < 4; i++) m.box(0.05, 0.002, 0.003, { x: cx, y: -len * 0.45 - 0.02 + i * 0.012, z: z + 0.0105, color: 0x5a5a60, grad: 0 }); });
  // 2: green and yellow stripes, shorter
  sock(0.15, 0.21, 0x4a8a4a, 0xe8c030, (cx, len, z) => { for (let i = 0; i < 6; i++) m.box(0.086, 0.014, 0.0135, { x: cx, y: -0.018 - i * 0.028, z, color: i % 2 ? 0xe8c030 : 0x4a8a4a, grad: 0 }); }, 0.08);
  // 3: white, a hole at the heel with a pink heel showing, a blue toe, hanging crooked on a peg
  sock(0.275, 0.24, 0xeeeae0, 0x3a62a8, (cx, len, z) => { m.cyl(0.014, 0.014, 0.004, 8, { x: cx, y: -len * 0.5, z: z + 0.0075, rx: PI / 2, color: 0xd8a090, grad: 0 }); m.sphere(0.04, { x: cx, y: -len + 0.02, z: z + 0.002, sy: 0.6, sz: 0.3, color: 0x3a62a8, grad: 0 }, 6, 4); }, -0.1, 0.09);
  m.box(0.012, 0.04, 0.03, { x: 0.275, y: 0.004, z: 0.014, color: 0xc89a5a, grad: 0.1 }); m.box(0.016, 0.006, 0.034, { x: 0.275, y: 0.022, z: 0.014, color: 0xa87a3a, grad: 0 });   // a wooden peg
  const b = new THREE.Mesh(m.build(), kit.lambert({ side: THREE.DoubleSide })); b.name = 'socks'; g.add(b);
  // the dishcloth: a hem and folds, over the line: a back flap
  const dm = new kit.Mesher(); const pl = new THREE.PlaneGeometry(0.3, 0.28, 8, 3); const p = pl.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.02 + Math.sin(p.getX(i) * 38) * 0.006 + (0.14 - p.getY(i)) * 0.012);
  pl.computeVertexNormals(); pl.translate(-0.22, -0.14, 0); dm.add(pl, { color: 0xffffff, grad: 0 });
  const fl = new THREE.PlaneGeometry(0.3, 0.1); fl.rotateX(-PI / 2); fl.translate(-0.22, 0.003, -0.05); dm.add(fl, { color: 0xffffff, grad: 0 });
  const cm = new THREE.Mesh(dm.build(), new THREE.MeshLambertMaterial({ map: tex(THREE, kit, 128, 128, cloth, null), vertexColors: true, side: THREE.DoubleSide })); cm.name = 'dishcloth'; g.add(cm);
  return g;
}
