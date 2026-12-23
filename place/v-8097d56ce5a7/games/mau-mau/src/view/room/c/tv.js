// C / tv: the old CRT on its four stubby feet: walnut veneer, a black bezel round a dark glass, a speaker grille, two chunky knobs and
// a row of push-buttons on the right, a made-up gold badge, rabbit ears with a ball of foil on one tip, and the tapered tube behind.
// 0.66 x 0.45 x 0.55, origin on the floor under its middle, faces +z. `screen` (w 0.36, h 0.27) sits 4 mm in front of the dark glass;
// a vignette-and-glare sheet (and a slow hum bar) lies 6 mm in front of the marker, so the derby picture reads as a tube, not a poster.
import { PI, shade, tex, ext } from './util.js';

const WOOD = 0x6a4228, WOOD2 = 0x805230, BLACK = 0x17171a, GREY = 0x9a968a;

function taperBox(THREE, w, h, d, kx, ky) {   // a box whose back face (z < 0) is smaller: the tube's cone
  const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) { p.setX(i, p.getX(i) * kx); p.setY(i, p.getY(i) * ky); }
  g.computeVertexNormals(); return g;
}
function glassTex(x, w, h) {
  x.clearRect(0, 0, w, h);
  // the tube's corners are dark and its middle is bright: a soft vignette
  const g = x.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, w * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.7, 'rgba(0,0,0,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  // a window-shaped glare in the top left corner, a hint of scanlines
  x.fillStyle = 'rgba(255,255,255,0.10)'; x.beginPath(); x.moveTo(w * 0.06, h * 0.08); x.lineTo(w * 0.34, h * 0.08); x.lineTo(w * 0.22, h * 0.42); x.lineTo(w * 0.06, h * 0.42); x.closePath(); x.fill();
  x.fillStyle = 'rgba(0,0,0,0.07)'; for (let y = 0; y < h; y += 4) x.fillRect(0, y, w, 1.5);
}
function barTex(x, w, h) {
  x.clearRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, h * 0.05, w, h * 0.12);
}

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'tv_c';
  const m = new kit.Mesher();
  const Zf = 0.185, Y0 = 0.035, Y1 = 0.39, W = 0.66;
  // feet and the body
  for (const [x, z] of [[-0.27, 0.15], [0.27, 0.15], [-0.27, -0.12], [0.27, -0.12]]) m.cyl(0.026, 0.03, Y0, 8, { x, y: Y0 / 2 + 0.005, z, color: BLACK, grad: 0 });
  m.box(W, Y1 - Y0, 0.225, { x: 0, y: (Y0 + Y1) / 2, z: Zf - 0.1125, color: WOOD, color2: WOOD2, grad: 0.25 });
  m.add(taperBox(THREE, W - 0.02, Y1 - Y0 - 0.02, 0.24, 0.66, 0.74), { x: 0, y: (Y0 + Y1) / 2, z: -0.105, color: 0x45454c, grad: 0.3 });   // the tube's cone, plastic
  m.box(W - 0.06, 0.004, 0.16, { x: 0, y: Y1 + 0.001, z: -0.05, color: 0x2a1c10, grad: 0 });
  for (let i = 0; i < 9; i++) m.box(0.5, 0.004, 0.008, { x: -0.02, y: Y1 + 0.003, z: -0.13 + i * 0.018, color: 0x0e0e10, grad: 0 });  // vents on top
  // the face: lighter veneer panel, the bezel and the dark glass
  m.box(W - 0.02, Y1 - Y0 - 0.02, 0.006, { x: 0, y: (Y0 + Y1) / 2, z: Zf + 0.002, color: WOOD2, color2: shade(WOOD2, 1.15), grad: 0.2 });
  const sx = -0.075, sy = 0.212, sw = 0.36, sh = 0.27, bz = Zf + 0.008;
  const bt = 0.032;
  const BZ = { color: GREY, color2: 0xb4b0a4, grad: 0.15 };    // the bezel: four bars of warm grey plastic round the opening (NOT a slab: the derby picture is drawn at the marker inside it)
  ext(m, sx - sw / 2 - bt, sy + sh / 2, bz - 0.004, sx + sw / 2 + bt, sy + sh / 2 + bt, bz + 0.006, BZ); ext(m, sx - sw / 2 - bt, sy - sh / 2 - bt, bz - 0.004, sx + sw / 2 + bt, sy - sh / 2, bz + 0.006, BZ);
  ext(m, sx - sw / 2 - bt, sy - sh / 2, bz - 0.004, sx - sw / 2, sy + sh / 2, bz + 0.006, BZ); ext(m, sx + sw / 2, sy - sh / 2, bz - 0.004, sx + sw / 2 + bt, sy + sh / 2, bz + 0.006, BZ);
  // chamfer the bezel's inner corners (the tube is round-cornered): four small 45-degree blocks
  for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.box(0.034, 0.034, 0.012, { x: sx + cx * (sw / 2 - 0.004), y: sy + cy * (sh / 2 - 0.004), z: bz + 0.003, rz: PI / 4, color: GREY, grad: 0.1 });
  ext(m, sx - sw / 2 + 0.01, sy - sh / 2 + 0.01, Zf - 0.002, sx + sw / 2 - 0.01, sy + sh / 2 - 0.01, Zf + 0.0035, { color: 0x26322e, grad: 0 });   // the dark glass, just behind the marker
  ext(m, sx - sw / 2 + 0.004, sy - sh / 2 + 0.004, Zf - 0.001, sx + sw / 2 - 0.004, sy + sh / 2 - 0.004, Zf + 0.0036, { color: 0x1a1a1c, grad: 0 });   // the black lip of the tube round it
  ext(m, sx - sw / 2 + 0.012, sy - sh / 2 + 0.012, Zf - 0.0005, sx + sw / 2 - 0.012, sy + sh / 2 - 0.012, Zf + 0.0037, { color: 0x26322e, grad: 0 });
  // the controls column on the right
  const kx = 0.245;
  for (let i = 0; i < 7; i++) m.box(0.1, 0.006, 0.006, { x: kx, y: 0.335 - i * 0.016, z: Zf + 0.007, color: 0x1a1210, grad: 0 });      // speaker slits
  for (const [y, r] of [[0.24, 0.034], [0.168, 0.028]]) {
    m.cyl(r + 0.008, r + 0.008, 0.01, 14, { x: kx, y, z: Zf + 0.008, rx: PI / 2, color: 0x2a2a2e, grad: 0 });
    m.cyl(r, r, 0.03, 14, { x: kx, y, z: Zf + 0.02, rx: PI / 2, color: 0xd9d6cc, color2: 0xffffff, grad: 0.2 });
    m.cyl(r * 0.84, r * 0.84, 0.004, 14, { x: kx, y, z: Zf + 0.036, rx: PI / 2, color: 0x2a2a2e, grad: 0 });
    m.box(0.006, r * 0.8, 0.006, { x: kx, y: y + r * 0.35, z: Zf + 0.039, rz: y > 0.2 ? 0.5 : -0.4, color: 0xf0e8d0, grad: 0 });
  }
  for (let i = 0; i < 5; i++) m.box(0.016, 0.02, 0.012, { x: kx - 0.045 + i * 0.022, y: 0.1, z: Zf + 0.012, color: [0xe8e4d4, 0xe8e4d4, 0xe8e4d4, 0xc03a2a, 0xe8e4d4][i], grad: 0 });
  m.box(0.1, 0.02, 0.004, { x: kx, y: 0.068, z: Zf + 0.008, color: 0xd8b04a, grad: 0.1 }); m.box(0.075, 0.006, 0.005, { x: kx, y: 0.068, z: Zf + 0.01, color: 0x4a3010, grad: 0 });   // the (made-up) badge
  m.sphere(0.006, { x: sx + sw / 2 + bt - 0.012, y: sy - sh / 2 - bt + 0.012, z: bz + 0.008, color: 0xff3020, grad: 0 }, 5, 4);          // the red lamp
  // the rabbit ears: a round base, two telescoping rods spread in a V, a ball of foil on the left tip
  const ay = Y1 + 0.004;
  m.cyl(0.05, 0.055, 0.018, 12, { x: 0, y: ay + 0.009, z: -0.04, color: 0x1c1c20, grad: 0.1 }); m.sphere(0.014, { x: 0, y: ay + 0.022, z: -0.04, color: 0xb8b8b0 }, 6, 4);
  for (const sg of [-1, 1]) {
    const dx = sg * 0.105, dy = 0.04, p0 = [0, ay + 0.022, -0.04], p1 = [dx * 0.5, ay + 0.022 + dy * 0.5, -0.04], p2 = [dx * 0.8, ay + 0.022 + dy * 0.8, -0.04], p3 = [dx, ay + 0.022 + dy, -0.04];
    m.rod(p0, p1, 0.0045, { color: 0xc9c9c2, grad: 0.1, seg: 5 }); m.rod(p1, p2, 0.0035, { color: 0xd9d9d2, grad: 0.1, seg: 5 }); m.rod(p2, p3, 0.0026, { color: 0xe8e8e0, grad: 0, seg: 5 });
    m.sphere(sg < 0 ? 0.02 : 0.007, { x: p3[0], y: p3[1] + (sg < 0 ? 0.006 : 0.002), z: p3[2], color: sg < 0 ? 0xd8dadc : 0xf0f0f0, color2: sg < 0 ? 0xffffff : null, grad: 0.15 }, sg < 0 ? 5 : 6, 4);
  }
  // a lace doily under the antenna's base
  m.cyl(0.11, 0.11, 0.004, 14, { x: 0, y: Y1 + 0.002, z: -0.04, color: 0xf4eedf, grad: 0 });
  // the mains lead hanging down the back
  m.rod([0.18, 0.12, -0.2], [0.22, 0.05, -0.223], 0.005, { color: 0x151515, seg: 4 }); m.rod([0.22, 0.05, -0.223], [0.1, 0.012, -0.223], 0.005, { color: 0x151515, seg: 4 });
  const body = new THREE.Mesh(m.build(), kit.lambert()); body.name = 'tv_body'; g.add(body);
  // the glass overlays
  const mk = (map, z, o = 1) => { const mm = new kit.Mesher(); const pl = new THREE.PlaneGeometry(sw, sh); pl.translate(sx, sy, z); mm.add(pl, { color: 0xffffff, grad: 0 }); const me = new THREE.Mesh(mm.build(), new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, opacity: o, depthWrite: false, fog: false })); return me; };
  const marker = new THREE.Object3D(); marker.name = 'screen'; marker.position.set(sx, sy, Zf + 0.0035 + 0.004); marker.userData = { w: sw, h: sh }; g.add(marker);
  const glare = mk(tex(THREE, kit, 256, 192, glassTex, null), Zf + 0.0035 + 0.010); glare.name = 'glare'; glare.renderOrder = 5; g.add(glare);
  const bt2 = tex(THREE, kit, 8, 128, barTex, [1, 1]); bt2.wrapT = THREE.RepeatWrapping;
  const bar = mk(bt2, Zf + 0.0035 + 0.011); bar.name = 'hum'; bar.renderOrder = 6; g.add(bar);
  let t = 0;
  g.userData.update = (dt) => {
    t += dt; bar.material.map.offset.y = -((t * 0.11) % 1);
    glare.material.opacity = 0.92 + 0.08 * Math.sin(t * 23) * Math.sin(t * 3.1) + (Math.sin(t * 61) > 0.97 ? -0.15 : 0);
  };
  return g;
}
