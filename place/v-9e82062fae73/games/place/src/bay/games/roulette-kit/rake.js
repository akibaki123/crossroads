// THE ROULETTE KIT, the croupier's rake: one stick of one length with a head across it, held in his fist (his 31 Dec: "this is just awful"; it used to slide out of itself). He leans, his arm goes out with it, he steps along the table for the far end; each pull goes in one curve
// to the slit and takes what lies before the head with it, round the chips that stay. Pulled close, the stick runs back through his hand past his side, as it does in life.
//   const R = makeRake({ stage, chips, top: the cloth's height, L: the stick, wide: the head, side: which hand (1 his left), man: { x() where he stands, z, go(x) steps there, hand(grip | null), async reach(grip, secs), look(x, y, z), legs(k) }, from, to: how far along he steps (from: his own place), slot: [x, z], end: [x, z] where a pull ends,
//     back: how far the stick may reach out behind his hand's side, rest: { at: [x, y, z] of the head, up: [x, y, z] the stick's way from there } where it stands between rounds, held: it stays in his fist, lanes: [x, ...] the middles of the pulls, nearest the slit first, half: how far to either side one takes })
//   await R.sweep(lost, kept, sound)     R.frame(dt) before the man's own frame: he holds it where it is     R.stick, R.head: the two pieces' matrices (stick: along +z from the head; head: x across)     R.rest() at once back in its place
import * as THREE from 'three';
const ease = (u) => u * u * (3 - 2 * u), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function makeRake({ stage: S, chips, top, L, wide, side, man, from, to, slot, end, back = 0.25, rest, held = false, lanes, half }) {
  const LOW = 0.21, NEAR = 0.24, ARM = 0.46, OFF = 0.34, H = V(...rest.at), D = V(...rest.up).normalize(), h0 = V(), d0 = V(), want = V(), wd = V(), grip = { at: V(), dir: V() }, X = V(), Y = V(), U = V(), Q = new THREE.Quaternion(), MB = new THREE.Matrix4(), one = V(1, 1, 1);
  const R = { stick: new THREE.Matrix4(), head: new THREE.Matrix4(), busy: false, L, at: H, dir: D, grip }; let use = 0, hold = held ? 1 : 0, mx = from, mv = 0, lift = 0, w = { x: rest.at[0], z: rest.at[2] };
  // the stick when its head lies at (x, z) and he stands at mx: from the head to the side of his body, as flat as his hand allows, steeper the nearer it comes
  function lie(x, z, out) { const ax = mx + side * OFF, az = man.z + 0.12, dx = ax - x, dz = az - z, d = Math.hypot(dx, dz) || 1e-6, c = clamp((d + back) / L, 0.2, Math.cos(LOW)); return out.set(dx / d * c, Math.sqrt(1 - c * c), dz / d * c); }
  function where() { const d = Math.hypot(mx + side * OFF - H.x, man.z + 0.12 - H.z), c = Math.hypot(D.x, D.z), s = c < 0.3 ? 0.62 * L : clamp((d - ARM) / Math.max(0.2, c), NEAR, L - 0.09); return s; }   // (how far up the stick his fist is)
  let fist = where(); const step = (dt) => { const g = R.goal ?? from, a = clamp((g - mx) * 7, -1.9, 1.9); mv += (a - mv) * (1 - Math.exp(-dt * 9)); if (Math.abs(g - mx) < 0.004 && Math.abs(mv) < 0.02) { mv = 0; man.legs(0); if (!R.busy) R.walk = false; return; } mx += mv * dt; man.go(mx); man.legs(Math.min(1, Math.abs(mv) * 0.9)); };
  const stand = (x) => { const s = Math.sign(to - from) || 1; R.goal = s > 0 ? clamp(x - 0.5, from, to) : clamp(x + 0.5, to, from); };
  const lay = (x, z, up) => { w.x = x; w.z = z; lift = up; };
  R.rest = () => { R.walk = false; use = 0; R.busy = false; hold = held ? 1 : 0; mx = from; mv = 0; R.goal = from; lift = 0; H.set(...rest.at); D.set(...rest.up).normalize(); man.hand(held ? grip : null); };
  R.sweep = async (lost, kept, sound) => {
    if (!lost.length) return; R.busy = true; const all = new Set(lost), jobs = []; for (const lx of lanes) { const l = [...all].filter((p) => Math.abs(p.x - lx) <= half + 1e-6); for (const p of l) all.delete(p); if (l.length) jobs.push([lx, l]); } if (all.size) { if (jobs.length) jobs[jobs.length - 1][1].push(...all); else jobs.push([[...all][0].x, [...all]]); }
    R.walk = true; if (!held) await man.reach(grip, 0.26); hold = 1;
    let px = held ? H.x : end[0], pz = held ? H.z : end[1], first = true; const falls = [];
    for (const [lx, l] of jobs) {
      const mid = l.reduce((a, p) => a + p.x, 0) / l.length, sx = clamp(mid, lx - half * 0.5, lx + half * 0.5), z0 = Math.max(...l.map((p) => p.z)) + 0.1; stand(sx); man.look(sx, top, z0);
      const far = Math.hypot(sx - px, z0 - pz), a = [px, pz]; await S.go((first ? 0.34 : 0.26) + far * 0.13, (u) => { const e = ease(u); if (first) use = Math.max(use, ease(Math.min(1, u * 1.5))); lay(a[0] + (sx - a[0]) * e, a[1] + (z0 - a[1]) * e, 0.17 * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.8); }); use = 1; first = false; if (!S.fast) sound();
      // the pull: straight back at first, then round to the slit
      const P1 = [sx, z0 + (end[1] - z0) * 0.62], P2 = [sx + (end[0] - sx) * 0.42, end[1] + (z0 - end[1]) * 0.16], long = Math.hypot(end[0] - sx, end[1] - z0), hung = l.map(() => null); man.look(end[0], top, end[1]); let turned = false;
      await S.go(0.42 + long * 0.29, (u) => {
        const e = ease(u), i = 1 - e, x = i * i * i * sx + 3 * i * i * e * P1[0] + 3 * i * e * e * P2[0] + e * e * e * end[0], z = i * i * i * z0 + 3 * i * i * e * P1[1] + 3 * i * e * e * P2[1] + e * e * e * end[1]; if (!turned && u > 0.22) { turned = true; R.goal = from; }
        let up = 0; for (const o of kept) { const near = Math.abs(x - o.x) < wide / 2 + 0.05 ? 1 - Math.abs(z - o.z) / 0.16 : 0; if (near > 0) up = Math.max(up, ease(near) * (o.k.length * chips.h + 0.012)); } lay(x, z, up);
        // what lies before the head goes with it; what is too far to a side slips in towards its middle
        const c = Math.hypot(D.x, D.z) || 1, fx = D.x / c, fz = D.z / c; l.forEach((p, k) => { const rx = p.x - x, rz = p.z - z, along = rx * fx + rz * fz, across = -rx * fz + rz * fx; let q = hung[k]; if (!q && (along < 0.055 || u > 0.72)) q = hung[k] = { a: Math.max(0.055, Math.min(along, 0.3)), s: across, u, d: 0.052 + (k % 3) * 0.03 }; if (!q) return; const m = Math.min(1, (u - q.u) / 0.22), lim = wide / 2 - 0.05, s = q.s + (clamp(q.s, -lim, lim) * (1 - 0.35 * e) - q.s) * ease(m), g = q.a + (q.d - q.a) * m; p.x = x + fx * g - fz * s; p.z = z + fz * g + fx * s; for (const o of kept) { const ox = p.x - o.x, oz = p.z - o.z, d = Math.hypot(ox, oz), r = chips.r * 2.1; if (d < r) { p.x += ox / (d || 1) * (r - d); p.z += oz / (d || 1) * (r - d); } } });
        chips.touch(); });
      px = end[0]; pz = end[1]; const at = l.map((p) => [p, p.x, p.z]), y = at[0][0].y; falls.push(S.go(0.34, (u) => { const k = ease(Math.min(1, u / 0.62)); for (const [p, x, z] of at) { p.x = x + (slot[0] - x) * k; p.z = z + (slot[1] - z) * k; if (u > 0.62) { const f = (u - 0.62) / 0.38; p.bare = true; p.s = 1 - f * 0.98; p.y = y - f * 0.08; } } chips.touch(); }).then(() => { for (const [p] of at) chips.drop(p); })); await S.wait(0.1);
    }
    R.goal = from; const a = [w.x, w.z], b = [rest.at[0], rest.at[2]]; S.go(0.55, (u) => { if (!R.busy) return; const e = ease(u); use = held ? 1 : 1 - e; lay(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, 0.16 * Math.sin(Math.PI * u)); }).then(() => { if (!R.busy) return; if (held) return void (R.busy = false); use = 0; hold = 0; man.hand(null); R.busy = false; });
    await Promise.all(falls); };
  R.frame = (dt) => { if (R.walk) step(dt); else mx = man.x();
    // the head goes where the pull says, the stick after it; from its stand to his hand and back both together
    lie(w.x, w.z, wd); want.set(w.x, top + lift, w.z); h0.set(...rest.at); d0.set(...rest.up).normalize(); const k = held ? 1 : use; H.copy(h0).lerp(want, k); D.copy(d0).lerp(wd, k).normalize();
    fist += (where() - fist) * (1 - Math.exp(-dt * 14)); grip.dir.copy(D).negate();
    // the head stands upright on the cloth, in its stand it is upside down, as the stick is
    U.copy(D).multiplyScalar(1 - k); U.y += k; U.normalize(); X.set(D.z, 0, -D.x); if (X.lengthSq() < 1e-6) X.set(-1, 0, 0); X.normalize(); X.x = -1 + (X.x + 1) * k; X.z *= k; X.addScaledVector(U, -X.dot(U)).normalize(); wd.crossVectors(X, U); R.head.copy(MB.makeBasis(X, U, wd)).setPosition(H); h0.copy(H).addScaledVector(U, 0.05); Q.setFromUnitVectors(Y.set(0, 0, 1), D); R.stick.compose(h0, Q, one); grip.at.copy(D).multiplyScalar(fist).add(h0); if (hold > 0.5) man.hand(grip); };
  return R;
}
