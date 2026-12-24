// ROOM VERSION A, slot `clock`: the wall clock, 0.38 x 0.09 x 0.5 (pendulum to y = -0.27), origin the centre of the back plate (the dial's centre), facing +z.
// A round dark-wood case with a rolled rim and a brass bezel, a cream dial with numerals and minute ticks, a swinging brass pendulum hanging below on a
// little hook (it moves by itself: update(dt)). Markers hourHand and minuteHand: they point up (+y) at rotation.z = 0 and pivot on their own origin.
import { marker, PI, TAU } from './util.js';

export function buildClock(THREE, kit) {
  const g = new THREE.Group(); g.name = 'clock';
  const m = new kit.Mesher();
  const WOOD = 0x5e3a22, WOOD2 = 0x7d4e2d, BR = 0xc99a3c;
  m.cyl(0.19, 0.19, 0.012, 24, { z: 0.006, rx: PI / 2, color: 0x3a2a20, grad: 0 });                                // the back plate
  m.cyl(0.178, 0.185, 0.05, 24, { z: 0.03, rx: PI / 2, color: WOOD, color2: WOOD2, grad: 0.2 });                // the case
  m.torus(0.178, 0.016, { z: 0.06, color: WOOD2, color2: 0x946034, grad: 0.1 }, 6, 28);                          // the rolled rim
  m.torus(0.15, 0.007, { z: 0.062, color: BR, color2: 0xe6bb5a, grad: 0.1 }, 5, 28);                             // the brass bezel
  for (const a of [0, 1, 2, 3]) m.sphere(0.01, { x: Math.sin(a * PI / 2) * 0.186, y: Math.cos(a * PI / 2) * 0.186, z: 0.05, color: BR }, 5, 4);   // four brass studs on the case
  // the pendulum hook and a short brass chain
  m.cyl(0.006, 0.006, 0.012, 6, { y: -0.19, z: 0.02, rx: PI / 2, color: BR });
  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'case' }));
  // the dial: cream, numerals, ticks (its own textured disc)
  const dial = kit.canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#efe4c6'; x.beginPath(); x.arc(128, 128, 128, 0, TAU); x.fill();
    const gr = x.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,240,0.5)'); gr.addColorStop(1, 'rgba(120,80,30,0.25)'); x.fillStyle = gr; x.beginPath(); x.arc(128, 128, 128, 0, TAU); x.fill();
    x.strokeStyle = '#2a1c12'; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, big = i % 5 === 0; x.lineWidth = big ? 4 : 1.5; x.beginPath(); x.moveTo(128 + Math.sin(a) * (big ? 100 : 108), 128 - Math.cos(a) * (big ? 100 : 108)); x.lineTo(128 + Math.sin(a) * 118, 128 - Math.cos(a) * 118); x.stroke(); }
    x.fillStyle = '#2a1c12'; x.font = 'bold 26px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU; x.fillText(String(i), 128 + Math.sin(a) * 80, 128 - Math.cos(a) * 80 + 1); }
    x.fillStyle = '#7a1f1a'; x.font = 'bold 11px Georgia, serif'; x.fillText('KVARC', 128, 168);
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.146, 36), new THREE.MeshLambertMaterial({ map: dial })); face.position.z = 0.0565; face.name = 'dial'; g.add(face);
  // hands (each its own tiny mesh under its marker): the hour hand short and broad with a spade, the minute hand long and thin
  const hand = (name, len, wd, z, spade) => {
    const o = marker(THREE, g, name, 0, 0, z); const h = new kit.Mesher();
    h.box(wd, len, 0.004, { y: len / 2 - 0.01, color: 0x1c1410, grad: 0 }); h.box(wd * 0.8, 0.04, 0.004, { y: -0.03, color: 0x1c1410, grad: 0 });
    if (spade) h.box(wd * 2.2, wd * 2.2, 0.004, { y: len * 0.72, rz: PI / 4, color: 0x1c1410, grad: 0 });
    o.add(Object.assign(new THREE.Mesh(h.build(), kit.lambert()), { name: name + 'Mesh' })); return o;
  };
  hand('hourHand', 0.085, 0.012, 0.0585, true); hand('minuteHand', 0.125, 0.007, 0.0615, false);
  const cap = new kit.Mesher(); cap.sphere(0.011, { color: BR, color2: 0xe6bb5a, grad: 0.1 }, 6, 4);
  const capMesh = new THREE.Mesh(cap.build(), kit.lambert()); capMesh.position.z = 0.064; capMesh.name = 'cap'; g.add(capMesh);
  // the pendulum: a rod and a bob on a pivot under the case, swinging two seconds a swing
  const pend = marker(THREE, g, 'pendulum', 0, -0.185, 0.02); const pm = new kit.Mesher();
  pm.rod([0, 0, 0], [0, -0.065, 0], 0.0025, { color: BR, seg: 4, grad: 0 }); pm.cyl(0.027, 0.027, 0.008, 14, { y: -0.085, rx: PI / 2, color: BR, color2: 0xe6bb5a, grad: 0.1 }); pm.cyl(0.012, 0.012, 0.01, 8, { y: -0.085, z: 0.005, rx: PI / 2, color: 0x7a5a20, grad: 0 });
  pend.add(Object.assign(new THREE.Mesh(pm.build(), kit.lambert()), { name: 'pendulumMesh' }));
  let t = 0; g.userData.update = (dt) => { t += dt; pend.rotation.z = Math.sin(t * PI) * 0.18; };
  return g;
}
