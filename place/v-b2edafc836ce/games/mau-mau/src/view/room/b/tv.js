// B / tv: the old wooden CRT, a stout cabinet with a thick dark bezel, two chrome knobs and a speaker grille down the right, stepped-back
// body, a doily on the top and a coat-hanger antenna with foil on its tips. Origin: footprint centre on its base, faces +z.
// Size 0.70 x 0.45 deep x 0.55 high, (the room scales a set down to fit a niche; this one stands in the wall unit's top niche, 1.8 m up: its antenna lies low on the
// doily, so the whole set is 0.49 high). Marker `screen` {w, h} at the glass, facing +z.
// Motion (userData.update): the scan-line overlay flickers a little and the power lamp breathes.
import { PI, TAU, PAL, mix } from './util.js';

export function buildTV(THREE, kit) {
  const { Mesher, lambert, basic, canvasTex } = kit;
  const g = new THREE.Group(); g.name = 'tv';
  const m = new Mesher();
  const WOOD = 0x8a4a26, WOODHI = 0xb26a3a, WLO = 0x5a2c16, CH = 0xdadae0, DARK = 0x16161a;
  const ZF = 0.19, Y0 = 0.015, H = 0.42;                                      // the front face; the case's bottom and height
  const wd = (c, o = {}) => ({ color: c, color2: mix(c, 0xffffff, 0.14), grad: 0.3, ...o });
  // feet and the cabinet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.cyl(0.022, 0.026, 0.015, 8, { x: sx * 0.29, y: 0.0075, z: sz * 0.13, color: 0x3a2a20, grad: 0 });
  m.box(0.68, H, 0.18, { x: 0, y: Y0 + H / 2, z: ZF - 0.09, ...wd(WOOD) });                  // the front box
  m.box(0.6, H - 0.05, 0.1, { x: 0, y: Y0 + H / 2 - 0.005, z: ZF - 0.23, ...wd(WLO) });     // the first step back
  m.box(0.46, H - 0.12, 0.08, { x: 0, y: Y0 + H / 2 - 0.02, z: ZF - 0.32, ...wd(WLO) });    // the second
  m.box(0.3, 0.2, 0.06, { x: 0, y: Y0 + 0.2, z: ZF - 0.39, ...wd(0x2a2a2a) });             // the tube's neck
  m.box(0.7, 0.03, 0.2, { x: 0, y: Y0 + H + 0.012, z: ZF - 0.1, ...wd(WOODHI, { grad: 0.15 }) });   // the lid, overhanging
  for (let i = 0; i < 6; i++) m.box(0.44, 0.006, 0.008, { x: 0, y: Y0 + 0.07 + i * 0.045, z: ZF - 0.364, color: 0x1a1a1a, grad: 0 }); // vents (back)
  // the bezel round the glass: a thick dark frame with a rounded feel (corner balls), the glass behind it
  const sw = 0.44, sh = 0.33, sx = -0.09, sy = Y0 + H / 2 + 0.0, zb = ZF + 0.012, bw = 0.045;
  m.box(sw + bw * 2, sh + bw * 2, 0.012, { x: sx, y: sy, z: ZF - 0.005, color: CH, color2: 0xffffff, grad: 0.2 });           // the grey fascia plate
  // the dark rubber bezel: four strips round the glass (never over it: the picture plane sits at the marker, ZF + 0.0072)
  for (const s of [-1, 1]) { m.box(sw + 0.04, 0.02, 0.012, { x: sx, y: sy + s * (sh / 2 + 0.01), z: ZF + 0.012, color: DARK, grad: 0 }); m.box(0.02, sh, 0.012, { x: sx + s * (sw / 2 + 0.01), y: sy, z: ZF + 0.012, color: DARK, grad: 0 }); }
  m.box(sw, sh, 0.004, { x: sx, y: sy, z: ZF + 0.002, color: 0x0c1a14, grad: 0 });                                    // the glass: dark
  // the right-hand column: speaker grille, two chrome knobs, a channel window, a tiny gold badge, a power lamp
  const cx = 0.275;
  m.box(0.15, 0.3, 0.01, { x: cx, y: sy + 0.03, z: ZF + 0.004, color: 0x3a2412, grad: 0.1 });
  for (let i = 0; i < 6; i++) m.box(0.11, 0.008, 0.006, { x: cx, y: sy + 0.13 - i * 0.022, z: ZF + 0.011, color: 0x120a06, grad: 0 });
  for (const ky of [sy - 0.035, sy - 0.115]) {
    m.cyl(0.038, 0.042, 0.03, 10, { x: cx, y: ky, z: ZF + 0.016, rx: PI / 2, color: 0xd0d0d8, color2: 0xffffff, grad: 0.1 });
    m.cyl(0.014, 0.014, 0.012, 6, { x: cx, y: ky, z: ZF + 0.034, rx: PI / 2, color: 0x5a5a62, grad: 0 });
    m.box(0.008, 0.03, 0.004, { x: cx, y: ky + 0.012, z: ZF + 0.04, rz: ky > sy - 0.1 ? 0.5 : -0.7, color: 0x2a2a30, grad: 0 });
  }
  m.box(0.1, 0.022, 0.006, { x: cx, y: sy - 0.18, z: ZF + 0.008, color: 0xd8b84a, grad: 0 });                          // a made-up badge
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a20 })); lamp.position.set(-0.3, Y0 + 0.03, ZF + 0.014); g.add(lamp);
  // a doily on the top, and the antenna: a coat hanger stood on its base, hook up, foil twists on the tips
  const ty = Y0 + H + 0.027;
  m.cyl(0.15, 0.15, 0.004, 12, { x: -0.12, y: ty, z: -0.04, color: 0xfaf0d8, grad: 0 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; m.cyl(0.04, 0.04, 0.004, 5, { x: -0.12 + Math.cos(a) * 0.15, y: ty, z: -0.04 + Math.sin(a) * 0.15, color: 0xfaf0d8, grad: 0 }); }
  const W = 0xc8c8d0, ax = 0.2, az = -0.06;
  m.rod([ax - 0.12, ty, az], [ax, ty + 0.014, az], 0.0045, { color: W, seg: 4, grad: 0 }); m.rod([ax + 0.12, ty, az], [ax, ty + 0.014, az], 0.0045, { color: W, seg: 4, grad: 0 });
  m.rod([ax - 0.12, ty, az], [ax + 0.12, ty, az], 0.0045, { color: W, seg: 4, grad: 0 });
                                                                                                        // (no hook: it would not fit under the niche's slab)
  for (const sgn of [-1, 1]) { m.sphere(0.014, { x: ax + sgn * 0.12, y: ty + 0.01, z: az, sy: 1.0, color: 0xeaeaf2, grad: 0 }, 6, 4); }
  m.sphere(0.013, { x: ax, y: ty + 0.017, z: az, color: 0xeaeaf2, grad: 0 }, 6, 4);

  g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));
  // the scan lines and the corner darkening of the tube, over whatever picture the foundation puts on the glass (transparent, a hair in front)
  const ov = canvasTex(64, 128, (x, w, h) => {
    x.clearRect(0, 0, w, h); for (let j = 0; j < h; j += 2) { x.fillStyle = 'rgba(0,0,0,0.30)'; x.fillRect(0, j, w, 1); }
    const rg = x.createRadialGradient(w / 2, h / 2, h * 0.18, w / 2, h / 2, h * 0.6); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.55)'); x.fillStyle = rg; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.07)'; x.beginPath(); x.moveTo(0, h * 0.1); x.lineTo(w * 0.7, 0); x.lineTo(w * 0.35, 0); x.lineTo(0, h * 0.4); x.fill();
  }, { nearest: true });
  const om = new THREE.MeshBasicMaterial({ map: ov, transparent: true, depthWrite: false, opacity: 0.8, fog: false });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), om); o.position.set(sx, sy, ZF + 0.0095); o.renderOrder = 4; g.add(o);

  const scr = new THREE.Object3D(); scr.name = 'screen'; scr.position.set(sx, sy, ZF + 0.0072); scr.userData = { w: sw, h: sh }; g.add(scr);
  let t = 0;
  g.userData.update = (dt) => { t += dt; om.opacity = 0.74 + 0.07 * Math.sin(t * 31) * Math.sin(t * 7.3) + (Math.sin(t * 2.1) > 0.97 ? 0.1 : 0); const k = 0.75 + 0.25 * Math.sin(t * 2); lamp.material.color.setRGB(k, 0.2 * k, 0.1 * k); };
  return g;
}
