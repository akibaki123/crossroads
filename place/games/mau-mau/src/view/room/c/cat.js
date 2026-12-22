// C / cat: a fat ginger tabby with white socks and a white bib, asleep along x on top of the wall unit, about 0.5 x 0.3 x 0.25 at rest.
// Origin: the middle of its footprint on the surface it lies on. Its head turns toward the room (+z).
// setMood('sleep'): head down on its paws, both eyes shut, slow breathing, a paw or an ear that dreams. 'eye': the head comes up, one eye opens (a yellow-green
// eye with a slit pupil), the tail's tip beats; 'stretch': front paws slide out, the head goes down between them, the rump goes up; 'startle' (a fist on the
// table): straight up on four legs, back arched, tail like a bottle brush; 'walk': gets up, goes for a stroll along the top, comes back, lies down.
// (the looks round, 22 Dec: one skin each for the lying and the standing cat (blob.js); the walk and the startle are new. The room asks for them: place-soba.js)
import { PI } from './util.js';
import { blob } from '../blob.js';
import { FineMesher, loft } from '../fine.js';

const FUR = 0xe08a34, FUR2 = 0xf0a44c, STR = 0x8c3e12, WHITE = 0xfaf4e6, PINK = 0xe88a8a;

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'cat_c'; g.scale.setScalar(0.88);
  const fur = kit.lambert({ kind: 'wool' }), stripe = new THREE.Color(STR), white = new THREE.Color(WHITE), M_ = (geo, mat = fur) => new THREE.Mesh(geo, mat), sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // bands across the back that fade down the flanks; a bib and a belly
  const tabby = (y0, y1, bx) => (x, y, z, c) => { const s = sm(0.35, 0.75, Math.sin(x * 88 + Math.abs(z) * 14 + Math.sin(y * 40) * 0.6)); c.lerp(stripe, s * sm(y0, y1, y) * 0.85); if (bx != null) c.lerp(white, sm(bx, bx + 0.03, x) * sm(y1 + 0.01, y0 - 0.02, y)); };
  // ---- the head, one for both poses: round, small ears set wide, white muzzle; its face looks along +x
  const headOf = () => {
    const h = new THREE.Group(), f = new FineMesher();
    h.add(M_(blob([{ at: [0, 0, 0], r: [0.072, 0.064, 0.08], c: FUR }, { at: [0.045, -0.02, 0.02], r: [0.034, 0.026, 0.026], c: WHITE, k: 0.012 }, { at: [0.045, -0.02, -0.02], r: [0.034, 0.026, 0.026], c: WHITE, k: 0.012 }, { at: [0.03, -0.042, 0], r: [0.03, 0.02, 0.03], c: WHITE }, { at: [0.0, -0.018, 0.05], r: [0.045, 0.034, 0.032], c: FUR2 }, { at: [0.0, -0.018, -0.05], r: [0.045, 0.034, 0.032], c: FUR2 }], { cell: 0.0115, k: 0.02, paint: (x, y, z, c) => { if (y > 0.022 && x > -0.03) c.lerp(stripe, sm(0.2, 0.8, Math.cos(z * 165)) * sm(0.022, 0.045, y) * 0.9); if (Math.abs(z) > 0.058 && y < 0.02) c.lerp(stripe, sm(0.3, 0.9, Math.sin(y * 190 + x * 50)) * 0.6); } })));
    f.sphere(0.0105, { x: 0.082, y: -0.007, z: 0, sx: 0.8, sy: 0.7, sz: 1.2, color: PINK, plain: true }, 8, 6); f.rod([0.0825, -0.012, 0], [0.08, -0.026, 0], 0.0016, { color: 0x6a3a2a, plain: true, seg: 4 });
    for (const s of [-1, 1]) { f.torus(0.012, 0.0016, { x: 0.077, y: -0.024, z: s * 0.0115, ry: PI / 2, rz: 0, color: 0x6a3a2a, plain: true, grad: 0 }, 4, 8, PI * -1); for (let i = -1; i <= 1; i++) f.rod([0.07, -0.017, s * 0.022], [0.086, -0.012 + i * 0.016, s * 0.105], 0.0010, { color: 0xfff8ec, plain: true, seg: 3 }); }
    h.add(M_(f.build(), kit.lambert({ kind: 'skin' })));
    const ears = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(-0.012, 0.042, s * 0.045); const em = new FineMesher(); const ear = (r, y, c, dx) => em.add(loft((u, v) => { const a = u * PI * 2, k = (1 - v) * r * (1 + 0.2 * v); return [Math.cos(a) * k * 0.5 + dx * (1 - v), v * y, Math.sin(a) * k]; }, 14, 6, { closed: true }), { color: c, plain: true, grad: 0 }); ear(0.031, 0.06, FUR, 0); ear(0.02, 0.044, 0xf0a8a0, 0.008); e.add(M_(em.build())); e.rotation.x = s * 0.34; h.add(e); return e; });
    // eyes: shut = a dark arc; open = yellow-green with a slit
    const shut = [], open = []; for (const s of [-1, 1]) { const a = new FineMesher(); a.torus(0.0165, 0.0036, { x: 0.063, y: 0.018, z: s * 0.036, ry: PI / 2 - s * 0.35, rz: PI, color: 0x2a1408, plain: true, grad: 0 }, 5, 10, PI); const q = M_(a.build(), kit.basic()); h.add(q); shut.push(q); const b = new FineMesher(); b.sphere(0.0175, { x: 0.0575, y: 0.014, z: s * 0.036, sx: 0.62, ry: -s * 0.35, color: 0xb8cc3a, color2: 0xe6f27a, plain: true }, 12, 9); b.sphere(0.011, { x: 0.0665, y: 0.014, z: s * 0.0385, sx: 0.4, sz: 0.36, color: 0x0c0c0c, plain: true }, 8, 6); b.sphere(0.0035, { x: 0.0695, y: 0.02, z: s * 0.0385 + 0.004, color: 0xffffff, plain: true }, 6, 4); const w = M_(b.build(), kit.basic()); w.visible = false; h.add(w); open.push(w); }
    return { h, ears, shut, open, look(l, r) { open[0].visible = l; shut[0].visible = !l; open[1].visible = r; shut[1].visible = !r; } };
  };
  const tailOf = (P, r0, r1, name) => { const C = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), geo = blob(Array.from({ length: 9 }, (_, i) => { const a = C.getPoint(i / 9).toArray(), b = C.getPoint((i + 1) / 9).toArray(), r = r0 + (r1 - r0) * i / 9; return { a, b, ra: r, rb: r0 + (r1 - r0) * (i + 1) / 9, c: i === 8 ? WHITE : i % 2 ? STR : FUR, k: 0.006 }; }), { cell: 0.0115 }); const m = M_(geo); m.name = name; return m; };
  // ---- lying: a loaf with its haunches, a white bib, the hind paw peeking out
  const lie = new THREE.Group(); g.add(lie);
  const body = M_(blob([{ at: [0.0, 0.095, 0], r: [0.19, 0.092, 0.115], c: FUR }, { at: [-0.095, 0.085, 0.035], r: [0.095, 0.08, 0.085], c: FUR2 }, { at: [-0.095, 0.085, -0.035], r: [0.095, 0.08, 0.085], c: FUR }, { at: [0.115, 0.085, 0.045], r: [0.07, 0.065, 0.05], c: FUR }, { at: [0.115, 0.085, -0.045], r: [0.07, 0.065, 0.05], c: FUR }, { at: [0.15, 0.06, 0], r: [0.06, 0.05, 0.06], c: WHITE }, { at: [-0.06, 0.02, 0.112], r: [0.045, 0.019, 0.02], c: WHITE, k: 0.01 }], { cell: 0.0145, k: 0.03, paint: tabby(0.055, 0.12, 0.13) })); lie.add(body);
  const tail = new THREE.Group(); tail.position.set(-0.16, 0.05, 0.02); lie.add(tail); tail.add(tailOf([[0, 0, 0], [-0.045, -0.015, 0.05], [-0.02, -0.026, 0.11], [0.06, -0.03, 0.125], [0.135, -0.028, 0.11], [0.18, -0.026, 0.1]], 0.024, 0.017, 'tail'));
  const front = new THREE.Group(); front.position.set(0.17, 0, 0); lie.add(front); const paws = [-1, 1].map((s) => { const p = M_(blob([{ a: [-0.02, 0.034, s * 0.05], b: [0.075, 0.024, s * 0.046], ra: 0.03, rb: 0.023, c: FUR }, { at: [0.09, 0.022, s * 0.046], r: [0.032, 0.022, 0.026], c: WHITE }], { cell: 0.0115, k: 0.014 })); front.add(p); return p; });
  const H = headOf(); H.h.position.set(0.215, 0.085, 0.01); lie.add(H.h);
  // ---- standing: a deep chest, a belly that swings, four legs with white socks
  const high = new THREE.Group(), up = new THREE.Group(); high.scale.setScalar(0.8); high.add(up); high.visible = false;   // (it joins the piece on its first walk: the room measures the lying cat)
  const trunk = M_(blob([{ at: [0.085, 0.158, 0], r: [0.08, 0.06, 0.06], c: FUR }, { at: [0.0, 0.142, 0], r: [0.12, 0.062, 0.072], c: FUR }, { at: [-0.1, 0.155, 0], r: [0.075, 0.064, 0.066], c: FUR2 }, { at: [0.145, 0.165, 0], r: [0.045, 0.045, 0.04], c: WHITE }], { cell: 0.0145, k: 0.035, paint: tabby(0.11, 0.19, 0.11) })); up.add(trunk);
  const leg = (x, z, hind) => { const L = new THREE.Group(); L.position.set(x, 0.13, z); L.add(M_(blob([{ a: [0, 0.01, 0], b: [hind ? -0.018 : 0.004, -0.06, 0], ra: hind ? 0.036 : 0.027, rb: 0.018, c: FUR }, { a: [hind ? -0.018 : 0.004, -0.06, 0], b: [0, -0.11, 0], ra: 0.018, rb: 0.016, c: WHITE }, { at: [0.012, -0.116, 0], r: [0.026, 0.0145, 0.02], c: WHITE }], { cell: 0.0115, k: 0.012 }))); up.add(L); return L; };
  const legs = [leg(0.1, 0.038, 0), leg(0.1, -0.038, 0), leg(-0.115, 0.042, 1), leg(-0.115, -0.042, 1)];
  const T2 = new THREE.Group(); T2.position.set(-0.165, 0.175, 0); up.add(T2); T2.add(tailOf([[0, 0, 0], [-0.05, 0.02, 0], [-0.085, 0.075, 0], [-0.075, 0.13, 0], [-0.05, 0.16, 0]], 0.02, 0.015, 'tailUp')); const H2 = headOf(); H2.h.position.set(0.185, 0.19, 0); H2.h.scale.setScalar(0.92); up.add(H2.h);
  // ---- moods and their motion
  let target = { lift: 0, stretch: 0, eye: 0 }, cur = { lift: 0, stretch: 0, eye: 0 }, t = 0, mood = 'sleep', st = 0, x = 0, face = 1, jump = 0, dream = 0;
  const A = -0.62, B = 0.42, WALK = 0.16;                                       // the stroll: how far along the top each way from its place, m/s
  g.userData.walkTime = (2 * (B - A)) / WALK + 2.4;
  g.userData.setMood = (m) => { mood = m; st = 0; if (m === 'startle') jump = 1; target = { lift: m === 'eye' ? 1 : 0, stretch: m === 'stretch' ? 1 : 0, eye: m === 'eye' ? 1 : 0 }; };
  const ease = (a, b, k) => a + (b - a) * k, base = { y: null };
  g.userData.update = (dt) => {
    t += dt; st += dt; const k = 1 - Math.exp(-4.5 * dt), standing = (mood === 'startle' && st < 1.5) || (mood === 'walk' && st < g.userData.walkTime);
    lie.visible = !standing; high.visible = standing; if (standing && !high.parent) g.add(high);
    if (standing) {
      if (mood === 'walk') { // out one way, back the other, home
        const s = Math.max(0, st - 0.7) * WALK, L1 = B, L2 = B + (B - A), L3 = L2 - A; const want = s < L1 ? s : s < L2 ? B - (s - L1) : s < L3 ? A + (s - L2) : 0, dir = s < L1 || (s >= L2 && s < L3) ? 1 : s < L2 ? -1 : 1, on = s > 0 && s < L3; x = want; face = ease(face, dir, 1 - Math.exp(-6 * dt)); const w = on ? t * 7.4 : 0;
        legs.forEach((q, i) => { q.rotation.z = on ? Math.sin(w + [0, PI, PI * 0.9, PI * 1.9][i]) * 0.5 : ease(q.rotation.z, 0, k); }); up.position.y = on ? Math.abs(Math.sin(w)) * 0.004 : 0; trunk.scale.set(1, 1, 1); up.rotation.z = 0; T2.rotation.set(Math.sin(t * 2.1) * 0.25, 0, -0.05 + Math.sin(t * 1.3) * 0.12); T2.scale.setScalar(1); H2.h.rotation.set(0, on ? Math.sin(t * 0.9) * 0.35 : -0.9, on ? 0 : -0.1); H2.look(true, true); if (st < 0.5) up.scale.set(1.04, 0.6 + 0.8 * st, 1.02); else up.scale.set(1, 1, 1);
      } else { // up in the air, then a horseshoe
        const j = Math.sin(Math.min(1, st / 0.28) * PI) * 0.03; up.position.y = j; const arch = Math.min(1, st * 8) * (1 - Math.max(0, st - 1.1) / 0.4); trunk.scale.set(1 - 0.16 * arch, 1 + 0.12 * arch, 1); legs.forEach((q, i) => { q.rotation.z = (i < 2 ? 0.26 : -0.26) * arch + Math.sin(t * 60) * 0.02 * arch; }); T2.scale.set(1.2 + 0.5 * arch, 1, 1.6 + 0.5 * arch); T2.rotation.set(Math.sin(t * 40) * 0.05, 0, -0.35); H2.h.rotation.set(0, -1.0, -0.12); H2.look(true, true); for (const e of H2.ears) e.rotation.z = 0.7 * arch; up.scale.set(1, 1, 1);
      }
    } else { x = ease(x, 0, 1); face = 1; for (const e of H2.ears) e.rotation.z = 0; }
    lie.position.x = high.position.x = x; up.scale.x = Math.abs(up.scale.x); up.rotation.y = (1 - face) * PI / 2;
    cur.lift = ease(cur.lift, target.lift, k); cur.stretch = ease(cur.stretch, target.stretch, k * 0.8); cur.eye = ease(cur.eye, target.eye, k * 1.5);
    const s = cur.stretch, l = cur.lift, br = Math.sin(t * (mood === 'sleep' ? 1.9 : 3.0)); dream = mood === 'sleep' && Math.sin(t * 0.23) > 0.86 ? 1 : 0;
    body.scale.set(1 + s * 0.06, 1 + br * 0.024 - s * 0.1, 1 + br * 0.016); body.rotation.z = s * -0.12; body.position.x = -s * 0.05;
    front.position.x = 0.17 + s * 0.11; paws[1].rotation.z = dream * Math.sin(t * 19) * 0.12; paws[1].position.y = dream * 0.004;
    H.h.position.set(0.215 + s * 0.065, 0.085 + l * 0.05 - s * 0.035 + br * 0.0012, 0.01); H.h.rotation.set(l * -0.12, -1.05 + l * 0.25, -0.22 * (1 - l) + l * 0.2 - s * 0.2); H.ears[1].rotation.z = dream * Math.max(0, Math.sin(t * 13)) * 0.35 + l * 0.2; H.look(false, cur.eye > 0.5);
    tail.rotation.y = Math.sin(t * 1.3) * 0.07 + (mood === 'eye' ? Math.sin(t * 6) * 0.12 : 0) + dream * Math.sin(t * 15) * 0.03; tail.rotation.z = s * 0.7;
  };
  void jump; void base; g.userData.setMood('sleep'); g.userData.update(0);
  return g;
}
