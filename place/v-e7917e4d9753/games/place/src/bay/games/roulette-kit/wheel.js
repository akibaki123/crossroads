// THE ROULETTE KIT, the wheel: its bowl (pieces for the table's own mesh), its rotor, the ball, and how they go through one round. Any size (R, metres), any look.
//   const w = makeWheel({ R, look, renderer, mat }); w.still -> pieces of the bowl to weld in with the table · w.group: hang it where the bowl's middle is
//   w.aim(seed, win, back): this seed's run (worked out beforehand by w.think, called every picture while bets are open), started so that `win` falls; back: thrown the other way round
//   w.start(): the rotor gets its push, after w.THROW s the ball is thrown · w.frame(dt) · w.t since the throw · w.run.drop / rest: when it leaves the track, when it lies · w.put(win): as it was left · w.lit(n -> 0..1)
import * as THREE from 'three';
import { ORDER, colorOf } from './rules.js';
import { W, PK, stopEnds, runOf, ballAt, turned } from './run.js';
import { piece, weld, box, rod, ball, spun, bar, canvas, texOf } from './stuff.js';
const TAU = Math.PI * 2, C0 = Math.PI * 0.75, SLOW = 0.2;                      // C0: a run seen in a mirror still meets the same stops; SLOW: rad/s, the wheel nobody has touched for a while
export const LOOK = { wood: '#5a2411', dark: '#2a0f08', slope: '#7a3517', brass: '#d9a441', cone: '#4a1a0c', red: '#a3141c', black: '#141013', green: '#0f6a3a', digits: '#f7ecd2', font: '"Georgia", "Times New Roman", serif', glow: '#ffc552' };

export function bowl(R, L = LOOK) { // the part that stands still
  const p = W.OUT.map(([r, y]) => [r * R, y * R]), ring = (a, b, c, of, n = 60) => piece(spun([a, b], n), c, of), out = [];
  out.push(ring([0.93 * R, -0.05 * R], [R * 0.99, 0.1 * R], L.dark, 'polish'), ring([R * 0.99, 0.1 * R], [R * 1.012, 0.115 * R], L.brass, 'brass'), ring([R * 1.012, 0.115 * R], [R * 1.012, 0.135 * R], L.brass, 'brass'), ring([R * 1.012, 0.135 * R], [R, 0.15 * R], L.brass, 'brass'), ring([R, 0.15 * R], p[0], L.wood, 'polish'));
  out.push(piece(spun([p[0], [0.985 * R, 0.183 * R], [0.965 * R, 0.183 * R], p[1]], 60), L.wood, 'polish'), ring(p[1], p[2], L.brass, 'brass'), ring(p[2], p[3], L.wood, 'polish'), ring(p[3], p[4], L.wood, 'polish'), ring(p[4], p[5], L.wood, 'polish'), ring(p[5], [0.885 * R, p[5][1] - 0.0055 * R], L.brass, 'brass'), ring([0.885 * R, p[5][1] - 0.0055 * R], p[6], L.slope, 'polish'), ring(p[6], [0.655 * R, -0.03 * R], L.brass, 'brass'));
  for (const s of W.STOPS) { const [a, b] = stopEnds(s), g = ball(1, 8, 5), len = (s.len + s.fat) * R; g.scale(s.fat * 1.05 * R, s.fat * 1.05 * R, len); const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d)); out.push(piece(g, L.brass, 'brass', (a[0] + b[0]) / 2 * R, (a[1] + b[1]) / 2 * R, (a[2] + b[2]) / 2 * R)); }
  return out;
}
function ringTex(L, renderer) { // the numbers unrolled, one field each, then the pockets' colours
  const w = 100, h = 224, c = canvas(w * 37, h), x = c.getContext('2d'); ORDER.forEach((n, i) => { const X = i * w; x.fillStyle = L[colorOf(n)]; x.fillRect(X, 0, w + 1, h); const q = x.createLinearGradient(0, 128, 0, h); q.addColorStop(0, 'rgba(0,0,0,.55)'); q.addColorStop(0.35, 'rgba(0,0,0,.12)'); q.addColorStop(1, 'rgba(0,0,0,.4)'); x.fillStyle = q; x.fillRect(X, 128, w + 1, h - 128);
    x.save(); x.translate(X + w / 2, 62); x.fillStyle = L.digits; x.font = `bold 84px ${L.font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.scale(0.86, 1); x.fillText(String(n), 0, 4); x.restore(); x.fillStyle = L.brass; x.fillRect(X - 2, 0, 4, 128); }); x.fillStyle = L.brass; x.fillRect(0, 0, c.width, 5); x.fillRect(0, 121, c.width, 6); return texOf(c, renderer);
}
export function makeWheel({ R, look = {}, renderer, mat }) {
  const L = { ...LOOK, ...look }, group = new THREE.Group(), rotor = new THREE.Group(); group.add(rotor); const I = W.IN.map(([r, y]) => [r * R, y * R]), F = W.FRET, own = [];
  // the rotor's wood, walls and cross
  const P = [piece(spun([I[0], [0.6555 * R, -0.03 * R]], 48), L.brass, 'brass'), piece(spun([I[3], I[4]], 48), L.brass, 'brass'), piece(spun([I[4], [0.33 * R, 0.004 * R]], 60), L.wood, 'polish'), piece(spun([[0.33 * R, 0.004 * R], [0.32 * R, 0.0125 * R], [0.31 * R, 0.0115 * R]], 60), L.brass, 'brass'), piece(spun([[0.31 * R, 0.0115 * R], I[5]], 60), L.cone, 'polish')];
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, g = box(0.15 * R, 0.002 * R, 0.012 * R); g.rotateZ(-0.29); g.translate(0.225 * R, 0.0385 * R, 0); P.push(piece(g, L.brass, 'brass', 0, 0, 0, 0, a)); }   // (inlaid brass rays: one sees it turn)
  P.push(piece(spun([[0.145, 0.06], [0.15, 0.075], [0.1, 0.09], [0.05, 0.1], [0.035, 0.13], [0.045, 0.15], [0.03, 0.17], [0.026, 0.2], [0.05, 0.225], [0.05, 0.245], [0.02, 0.262], [0.018, 0.285], [0.034, 0.305], [0.024, 0.33], [0, 0.338]].map(([r, y]) => [r * R, y * R]), 16), L.brass, 'brass'));
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU, c = Math.cos(a), s = Math.sin(a), y = 0.235 * R; P.push(bar([c * 0.03 * R, y, s * 0.03 * R], [c * 0.2 * R, y - 0.02 * R, s * 0.2 * R], 0.011 * R, L.brass, 'brass'), piece(ball(0.023 * R, 8, 5), L.brass, 'brass', c * 0.215 * R, y - 0.022 * R, s * 0.215 * R)); }
  for (let i = 0; i < 37; i++) { const g = box((F.r1 - F.r0) * R, (F.top - F.low + 0.004) * R, F.half * 2 * R); g.translate((F.r0 + F.r1) / 2 * R, (F.top + F.low - 0.004) / 2 * R, 0); P.push(piece(g, L.brass, 'brass', 0, 0, 0, 0, -(i + 0.5) * PK)); }
  const solid = new THREE.Mesh(weld(P), mat); rotor.add(solid); own.push(solid);
  // the painted ring: numbers, back wall, pocket floors
  { const n = 74, pts = [I[0], I[1], I[2], I[3]], V = [1, 1 - 128 / 224, 1 - 150 / 224, 0], pos = [], uv = [], ix = []; for (let k = 0; k < 3; k++) for (let i = 0; i <= n; i++) for (const e of [k, k + 1]) { const a = (i / n * 37 - 0.5) * PK; pos.push(Math.cos(a) * pts[e][0], pts[e][1], Math.sin(a) * pts[e][0]); uv.push(i / n, V[e]); if (i && e === k) { const b = k * (n + 1) * 2 + i * 2; ix.push(b - 2, b, b - 1, b, b + 1, b - 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const map = ringTex(L, renderer), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.5, side: THREE.DoubleSide })); rotor.add(m); own.push(m); }
  // a small lamp under every number: which ones somebody hopes for, and the one that fell
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), gc = new THREE.Color(L.glow), gg = new THREE.PlaneGeometry(0.5 * PK * R, 0.02 * R).rotateX(-Math.PI / 2), lamps = new THREE.InstancedMesh(gg, new THREE.MeshBasicMaterial({ toneMapped: false }), 37);
  for (let i = 0; i < 37; i++) { const a = i * PK, r = 0.374; lamps.setMatrixAt(i, M4.compose(V1.set(Math.cos(a) * r * R, -0.01 * R, Math.sin(a) * r * R), Q.setFromAxisAngle(up, -a - Math.PI / 2), V2.set(1, 1, 1))); lamps.setColorAt(i, col.set(0x2a1208)); } rotor.add(lamps); own.push(lamps);
  const w = { R, group, rotor, own, L, THROW: 1.5, t: null, run: null, win: -1, ballR: W.A * R, pos: [0, 0, 0], ball: new THREE.Vector3(), seen: true, th: 0, rate: SLOW, dir: 1 };
  let made = null, job = null, push = null, base = 0, lie = null; const o = [0, 0, 0];
  w.think = (seed) => { if (made && made.seed === seed) return true; if (!job || job.seed !== seed) job = { seed, wait: 20 }; else if (--job.wait <= 0) { made = { seed, R: runOf(seed) }; job = null; return true; } return false; };   // (worked out while bets are being laid, so nothing stops at the throw)
  const place = (a, r, y) => { w.pos[0] = Math.cos(a) * r; w.pos[1] = y; w.pos[2] = Math.sin(a) * r; };
  w.aim = (seed, win, back = false) => { if (!made || made.seed !== seed) made = { seed, R: runOf(seed) }; const run = w.run = made.R, k = ORDER.indexOf(win); w.win = win; w.dir = back ? -1 : 1; base = back ? C0 - (run.slot + k) * PK : (run.slot - k) * PK; };
  const thAt = (t) => w.dir * turned(w.run, t) + base, wAt = (t) => w.dir * w.run.spin[0] * Math.exp(-w.run.spin[1] * t);
  w.start = () => { // the push: quick, then slower, and long before the ball comes down it turns just as the run wants it
    const S = 7.4, U = w.THROW, D = U + S, w1 = wAt(S), s = Math.sign(w1), a = 1.1, end = thAt(S); const far = (v) => a * (w.rate + v) / 2 + (D - a) * (w1 + (v - w1) / 3); let v = w1 * 1.35, m = end - w.th - far(v); m = ((m * s) % TAU + TAU) % TAU; v += s * m / (a / 2 + (D - a) / 3); push = { a, D, w1, v, r0: w.rate, th0: w.th, t: 0 }; w.t = -U; lie = null; w.seen = true; };
  w.put = (win) => { push = null; w.t = null; w.win = win; if (win < 0) { w.seen = false; lie = null; return; } w.seen = true; lie = { a: ORDER.indexOf(win) * PK, r: 0.47, y: W.IN[3][1] + W.A + 0.003 }; };
  w.frame = (dt) => {
    if (w.t !== null) { w.t += dt; const t = w.t;
      if (push) { push.t += dt; const p = push, u = p.t; if (u >= p.D) { push = null; w.th = thAt(t); w.rate = wAt(t); } else if (u < p.a) { w.rate = p.r0 + (p.v - p.r0) * u / p.a; w.th = p.th0 + p.r0 * u + (p.v - p.r0) * u * u / 2 / p.a; } else { const S = p.D - p.a, q = 1 - (u - p.a) / S; w.rate = p.w1 + (p.v - p.w1) * q * q; w.th = p.th0 + p.a * (p.r0 + p.v) / 2 + p.w1 * (u - p.a) + (p.v - p.w1) * S / 3 * (1 - q * q * q); } }
      else if (t <= w.run.rest + 1) { w.th = thAt(t); w.rate = wAt(t); } else { w.rate += (SLOW * w.dir - w.rate) * (1 - Math.exp(-dt * 0.35)); w.th += w.rate * dt; }
      if (t >= 0) { const R0 = w.run; if (t < R0.rest) { ballAt(R0, t, o); if (w.dir < 0) { const a = C0 - Math.atan2(o[2], o[0]); place(a, Math.hypot(o[0], o[2]), o[1]); } else { w.pos[0] = o[0]; w.pos[1] = o[1]; w.pos[2] = o[2]; } } else if (!lie) lie = { a: ORDER.indexOf(w.win) * PK + w.dir * (R0.an - R0.slot * PK), r: R0.r, y: R0.y }; }
    } else { w.rate += (SLOW * w.dir - w.rate) * (1 - Math.exp(-dt * 0.35)); w.th += w.rate * dt; }
    if (lie) place(lie.a + w.th, lie.r, lie.y); w.seen = w.t === null || w.t >= 0 ? w.win >= 0 : w.t < -w.THROW + 0.25; w.lift = w.t !== null && w.t < 0 ? Math.max(0, 1 - (w.t + w.THROW) / 0.25) : 1; rotor.rotation.y = -w.th; w.ball.set(w.pos[0] * R, w.pos[1] * R, w.pos[2] * R);
  };
  const was = new Float32Array(37).fill(-1); w.lit = (f) => { let ch = false; for (let i = 0; i < 37; i++) { const k = f(ORDER[i]); if (Math.abs(k - was[i]) < 0.01) continue; was[i] = k; ch = true; lamps.setColorAt(i, col.set(0x2a1208).lerp(gc, Math.min(1, k)).multiplyScalar(1 + Math.max(0, k - 1))); } if (ch) lamps.instanceColor.needsUpdate = true; };
  w.dispose = () => { group.removeFromParent(); for (const m of own) { m.geometry.dispose(); if (m.material !== mat) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } if (m.dispose) m.dispose(); } };
  return w;
}
