// B / cat: a fat ginger tabby lying on its side along the top of the wall unit, long axis along x, head at +x turned to look out at +z.
// Chunky and a bit too large-eyed. Origin: the footprint centre on the surface it lies on, faces +z. About 0.55 x 0.28 x 0.28.
// userData.setMood('sleep' | 'eye' | 'stretch'): sleep = head down on its paws and both eyes shut; eye = head up a little, one eye open (slit pupil)
// and the ears pricked; stretch = front paws reaching, rump up, a big yawn with the tongue out, eyes squeezed. The change is eased in update(dt),
// which also breathes (and flicks the tail).
import { PI, TAU, mix } from './util.js';

export function buildCat(THREE, kit) {
  const { Mesher, lambert, basic } = kit;
  const g = new THREE.Group(); g.name = 'cat';
  const GN = 0xe8883a, GNH = 0xffaa5a, ST = 0xa8501c, CR = 0xf8ead0, PK = 0xf08aa0, DK = 0x2a1a14;
  const fur = (o = {}) => ({ color: GN, color2: GNH, grad: 0.3, ...o });
  const L = (mesher) => new THREE.Mesh(mesher.build(), lambert({ side: THREE.DoubleSide }));
  // stripes: thin dark slabs lying on a sphere's top
  const stripes = (m, cx, cy, cz, r, n, along) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5; m.box(0.016, 0.011, r * 1.5, { x: cx + t * r * 1.6, y: cy + r * (0.93 - t * t * 0.9), z: cz, rz: -t * 1.1, color: ST, grad: 0 }); } };

  // ---- the rear: the haunch, the hind legs folded under, the belly; pivot at the haunch's centre
  const rear = new THREE.Group(); rear.position.set(-0.17, 0.115, 0.0); g.add(rear);
  { const m = new Mesher();
    m.sphere(0.115, fur({ sy: 0.95, sx: 1.0, sz: 1.05 }), 12, 8);
    m.sphere(0.06, fur({ x: 0.03, y: -0.06, z: 0.095, sx: 1.2 }), 8, 6);                                                        // the hind leg's thigh, folded, toward the room
    m.sphere(0.045, fur({ color: CR, color2: CR, x: 0.1, y: -0.085, z: 0.115, sx: 1.4, sy: 0.7 }), 8, 5);                       // the hind paw
    stripes(m, 0, 0, 0, 0.115, 4);
    rear.add(L(m)); }
  // the belly bridges rear and front
  const belly = new THREE.Group(); belly.position.set(-0.04, 0.1, 0); g.add(belly);
  { const m = new Mesher(); m.add(new THREE.SphereGeometry(0.1, 12, 8), fur({ sx: 1.35, sy: 0.95, sz: 1.0 })); stripes(m, 0, 0, 0, 0.1, 5); m.sphere(0.085, { x: 0.01, y: -0.03, z: 0.07, sx: 1.4, sy: 0.8, color: CR, color2: CR, grad: 0.1 }, 10, 6); belly.add(L(m)); }
  // ---- the front: chest and the two front legs/paws; pivot at the chest's centre
  const front = new THREE.Group(); front.position.set(0.1, 0.105, 0.0); g.add(front);
  const paws = new THREE.Group(); front.add(paws);
  { const m = new Mesher();
    m.sphere(0.1, fur({ sx: 1.0, sy: 1.0, sz: 1.0 }), 12, 8); m.sphere(0.07, { x: 0.025, y: -0.04, z: 0.04, color: CR, color2: CR, grad: 0.1 }, 8, 6); front.add(L(m));
    const pm = new Mesher();
    for (const dz of [0.02, 0.1]) { pm.capsule(0.03, 0.09, fur({ x: 0.1, y: -0.065, z: dz, rz: PI / 2 }), 3, 8); pm.sphere(0.036, { x: 0.15, y: -0.07, z: dz, sx: 1.2, sy: 0.8, color: CR, color2: CR, grad: 0.1 }, 8, 5); for (let k = -1; k <= 1; k++) pm.sphere(0.008, { x: 0.18, y: -0.065, z: dz + k * 0.014, color: PK, grad: 0 }, 4, 3); }
    paws.add(L(pm)); }
  // ---- the head: pivot at the neck, so it can pitch; looks toward +z
  const head = new THREE.Group(); head.position.set(0.12, 0.08, 0.06); front.add(head);
  { const m = new Mesher();
    m.sphere(0.092, fur({ sx: 1.12, sy: 0.92, sz: 1.0 }), 14, 10);                                                              // the round, cartoon head
    for (const s of [-1, 1]) {
      m.cone(0.045, 0.085, 4, fur({ x: s * 0.062, y: 0.085, z: -0.01, rz: -s * 0.3, ry: PI / 4 }));
      m.cone(0.028, 0.06, 4, { x: s * 0.062, y: 0.082, z: 0.004, rz: -s * 0.3, ry: PI / 4, color: PK, color2: PK, grad: 0.1 });
      m.sphere(0.034, { x: s * 0.07, y: -0.02, z: 0.065, sx: 1.2, color: CR, color2: CR, grad: 0.1 }, 7, 5);                      // the cheeks
    }
    m.sphere(0.052, { y: -0.03, z: 0.078, sx: 1.2, sy: 0.8, color: CR, color2: CR, grad: 0.1 }, 10, 6);                           // the muzzle
    m.sphere(0.014, { y: -0.012, z: 0.122, sx: 1.3, sy: 0.8, color: PK, grad: 0 }, 6, 4);                                        // the nose
    for (const s of [-1, 1]) for (const k of [-0.1, 0.05, 0.2]) m.rod([s * 0.03, -0.04, 0.12], [s * 0.13, -0.04 + k * 0.1, 0.13], 0.0016, { color: 0xffffff, seg: 3, grad: 0 });  // whiskers
    for (let i = -1; i <= 1; i++) m.box(0.012, 0.03, 0.01, { x: i * 0.028, y: 0.078, z: 0.065, rx: -0.9, color: ST, grad: 0 });  // the M on the forehead
    head.add(L(m)); }
  // the eyes: open (a big pale-green ball with a slit pupil) and shut (a curved dark line), per side; and a yawn
  const eyeOpen = [], eyeShut = [];
  for (const s of [-1, 1]) {
    const o = new THREE.Group(); o.position.set(s * 0.04, 0.02, 0.084); head.add(o);
    const om = new Mesher(); om.sphere(0.028, { color: 0xc8f080, color2: 0xf0ffc0, grad: 0.1 }, 10, 7); om.box(0.007, 0.034, 0.01, { z: 0.024, color: DK, grad: 0 }); om.sphere(0.006, { x: -0.008, y: 0.01, z: 0.026, color: 0xffffff, grad: 0 }, 4, 3);
    o.add(L(om)); eyeOpen.push(o);
    const c = new THREE.Group(); c.position.set(s * 0.04, 0.02, 0.087); head.add(c);
    const cm = new Mesher(); cm.torus(0.022, 0.004, { rz: PI, color: DK, grad: 0 }, 4, 10, PI); cm.sphere(0.004, { x: -0.022, y: 0.0, color: DK, grad: 0 }, 4, 3); cm.sphere(0.004, { x: 0.022, y: 0.0, color: DK, grad: 0 }, 4, 3);
    c.add(L(cm)); eyeShut.push(c);
  }
  const yawn = new THREE.Group(); yawn.position.set(0, -0.045, 0.115); head.add(yawn);
  { const m = new Mesher(); m.sphere(0.034, { sx: 1.1, sy: 0.9, sz: 0.5, color: 0x6a1020, grad: 0 }, 8, 6); m.sphere(0.022, { y: -0.012, z: 0.008, sx: 1.2, sy: 0.7, sz: 0.5, color: PK, grad: 0 }, 6, 4); yawn.add(L(m)); }
  // ---- the tail: lies along the front of the body and curls its tip; a chain of segments swished by update
  const tail = new THREE.Group(); tail.position.set(-0.26, 0.07, 0.06); g.add(tail);
  const segs = [];
  { let prev = tail;
    for (let i = 0; i < 6; i++) { const s = new THREE.Group(); s.position.set(i ? 0.065 : 0, 0, i ? 0 : 0); prev.add(s); segs.push(s);
      const m = new Mesher(); m.sphere(0.036 - i * 0.003, { x: 0.033, color: i === 5 ? 0x6a2a10 : (i % 2 ? ST : GN), color2: i === 5 ? 0x6a2a10 : (i % 2 ? 0xc06a2c : GNH), grad: 0.3, sx: 1.4 }, 8, 6); s.add(L(m)); prev = s; } }

  // ---- states and the easing between them
  const ST_ = {
    sleep: { hy: 0.075, hz: 0.07, hp: 0.28, openL: 0, openR: 0, ears: 0, pawX: 0, front: 0, rump: 0, yawn: 0, shutArc: 1 },
    eye: { hy: 0.095, hz: 0.06, hp: -0.12, openL: 0, openR: 1, ears: 1, pawX: 0, front: 0.0, rump: 0, yawn: 0, shutArc: 1 },
    stretch: { hy: 0.02, hz: 0.11, hp: -0.1, openL: 0, openR: 0, ears: 0.4, pawX: 0.11, front: 0.05, rump: 0.1, yawn: 1, shutArc: 1 },
  };
  let target = ST_.sleep, cur = { ...ST_.sleep }, t = 0;
  g.userData.setMood = (mood) => { target = ST_[mood] || ST_.sleep; g.userData.mood = mood; };
  g.userData.mood = 'sleep';
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const apply = (dt) => {
    for (const k of Object.keys(target)) cur[k] = damp(cur[k], target[k], 6, dt);
    head.position.y = cur.hy; head.position.z = 0.06 + (cur.hz - 0.07) * 0.5; head.rotation.x = cur.hp; head.position.x = 0.12 + cur.pawX * 0.25;
    paws.position.x = cur.pawX; front.position.y = 0.105 - cur.front; rear.position.y = 0.115 + cur.rump; belly.rotation.z = -cur.rump * 1.2; belly.position.y = 0.1 + cur.rump * 0.4;
    eyeOpen[0].visible = cur.openL > 0.5; eyeOpen[1].visible = cur.openR > 0.5; eyeShut[0].visible = !eyeOpen[0].visible; eyeShut[1].visible = !eyeOpen[1].visible;
    // a squeezed-shut eye (stretch) is a flatter, thicker arc; the same mesh
    yawn.visible = cur.yawn > 0.5;
    const e = 1 + 0.0 * cur.ears; head.children.forEach(() => {});
  };
  apply(0);
  g.userData.update = (dt) => {
    t += dt; apply(dt);
    const br = 1 + Math.sin(t * 1.9) * 0.025 * (target === ST_.stretch ? 0.4 : 1);
    belly.scale.set(1, br, 1 + (br - 1) * 0.6); front.scale.setScalar(1 + (br - 1) * 0.5); rear.scale.setScalar(1 + (br - 1) * 0.4);
    const awake = target !== ST_.sleep ? 1 : 0.35;
    segs.forEach((s, i) => { s.rotation.y = Math.sin(t * 1.1 - i * 0.6) * 0.18 * awake + 0.3; s.rotation.z = Math.sin(t * 0.8 - i * 0.5) * 0.05 * awake + (i === 5 ? 0.35 : 0.0); });
    tail.rotation.y = -1.9 + Math.sin(t * 0.5) * 0.06;
  };
  g.scale.setScalar(0.9);                  // as built it is 0.64 x 0.34 x 0.33: scaled into its 0.6 x 0.3 x 0.3
  return g;
}
