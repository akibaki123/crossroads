// KOŠARKA as it stands there: the cage, the slope, the hoop with its board, the balls, his arm and everybody else's. What happens in it: ball.js; the hand on the ball: grip.js.
// THE BOARD DOES THREE JOBS: the ball comes off it, the score stands on it, and the aiming square painted on it is the clock: its line burns down as the time runs out. In the last part the line is red and the whole board slides.
import * as THREE from 'three';
import { word } from '../../../../kit/art.js';
import { litSign } from '../../../../kit/things.js';
import { blobTex } from '../../../../../../mau-mau/src/view/people.js';
import { TINT, PULSE0 } from '../../dummies.js';
import { HZ, N, GOLD, R, GAME, RING, BOARD, CAGE, HAND, FEEL, ROWS, Push, LEARN, slope, hoop, left, wild, run, copy, rule, reach } from './ball.js';
import { gripOf, inHand } from './grip.js';
import { sounds } from './sound.js';
const PI = Math.PI, V3 = THREE.Vector3, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const PULSE = PULSE0 + Object.keys(TINT).indexOf('basket'), W = 1.05, D = 2.6, TILT = Math.atan(FEEL.RETURN), KEY = 'game-review/place/basket';

function cabinet(p, art) {
  const wood = { color: 0x7a3418, mat: 'lacquer', gloss: 0.7, fine: 0.3 }, steel = { color: 0xb8bcc8, mat: 'chrome' }, F = D / 2, len = Math.hypot(CAGE.front - CAGE.back, (CAGE.front - CAGE.back) * FEEL.RETURN);
  // the front: under the string of bulbs the records, over it the name; the sides; the back
  p.box(W, 0.61, 0.05, { y: 0.305, z: F - 0.025, ...wood }); p.box(W, 0.1, 0.02, { y: 0.66, z: F - 0.045, color: 0x1a1014, mat: 'paint' }); p.box(W, 0.3, 0.05, { y: 0.86, z: F - 0.025, ...wood }); p.box(W + 0.02, 0.03, 0.07, { y: 1.02, z: F - 0.02, ...steel });
  for (const s of [-1, 1]) { p.box(0.03, 1.0, D - 0.06, { x: s * (W / 2 - 0.015), y: 0.5, z: -0.03, ...wood }); p.box(0.034, 0.03, D - 0.04, { x: s * (W / 2 - 0.015), y: 1.015, z: -0.02, ...steel }); }
  const back = art.pic('kosarka-back', 260, 330, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a1450'); g.addColorStop(0.62, '#8a2a50'); g.addColorStop(1, '#ff8a2a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalAlpha = 0.16; x.fillStyle = '#ffd27a'; for (let i = 0; i < 18; i += 2) { const a = PI + i * PI / 18, b = PI + (i + 1) * PI / 18; x.beginPath(); x.moveTo(w / 2, h * 0.94); x.lineTo(w / 2 + Math.cos(a) * h, h * 0.94 + Math.sin(a) * h); x.lineTo(w / 2 + Math.cos(b) * h, h * 0.94 + Math.sin(b) * h); x.fill(); } x.globalAlpha = 1; x.fillStyle = '#1a0c26'; for (let i = 0; i < 9; i++) x.fillRect(i * w / 9, h * (0.72 - 0.13 * ((i * 5) % 4) / 3), w / 9 + 1, h); });
  p.box(W, 1.0, 0.03, { y: 0.5, z: -F + 0.015, ...wood }); p.box(W, 1.36, 0.03, { y: 1.68, z: -F + 0.015, color: 0x1a1024, mat: 'paint' }); p.flat(0.98, 1.16, { y: 1.74, z: -F + 0.036, mat: 'artglow', bright: 0.34, pulse: PULSE, rect: back });
  // the slope: a court, its free throw line, its lane
  const court = art.pic('kosarka-court', 170, 420, (x, w, h) => { for (let i = 0; i < 9; i++) { x.fillStyle = ['#c8843e', '#d49048', '#bd7a36'][(i * 2) % 3]; x.fillRect(i * w / 9, 0, w / 9 + 1, h); } x.strokeStyle = '#fff4dc'; x.fillStyle = '#c23a20'; x.lineWidth = 5; x.fillRect(w * 0.26, 0, w * 0.48, h * 0.42); x.strokeRect(w * 0.26, -5, w * 0.48, h * 0.42 + 5); x.beginPath(); x.arc(w / 2, h * 0.42, w * 0.24, 0, PI); x.stroke(); x.beginPath(); x.ellipse(w / 2, 0, w * 0.47, h * 0.7, 0, 0, PI); x.stroke(); });
  p.at(0, slope(0), 0, 0, TILT); p.box(0.99, 0.03, len, { y: -0.022, color: 0x5a3418, mat: 'boards', fine: 0.4 }); for (const s of [-1, 1]) p.box(0.022, 0.34, len, { x: s * 0.5, y: -0.125, ...wood });  p.flat(0.985, len - 0.01, { y: 0, rx: -PI / 2, mat: 'art', gloss: 0.5, rect: court, fine: 0.16 }); p.end();
  // the cage: posts, rails, the lines of light along its top
  const X = W / 2 - 0.018, T = CAGE.top + 0.012; for (const s of [-1, 1]) { p.rod([s * X, 1.02, -F + 0.04], [s * X, T, -F + 0.04], 0.013, steel); p.rod([s * X, T, -F + 0.04], [s * X, T, 0.2], 0.013, steel); p.rod([s * X, T, 0.2], [s * X, 1.36, F - 0.1], 0.013, steel); p.rod([s * X, 1.36, F - 0.1], [s * X, 1.03, F - 0.1], 0.013, steel); for (const [y, z] of [[T, -F + 0.04], [T, 0.2], [1.36, F - 0.1]]) p.ball(0.0135, { x: s * X, y, z, ...steel }, 8, 6); p.rod([s * X, 1.03, -0.45], [s * X, T, -0.45], 0.009, steel); p.rod([s * (X - 0.026), T - 0.012, -F + 0.08], [s * (X - 0.026), T - 0.012, 0.17], 0.008, { color: 0xff9a3a, mat: 'glow', bright: 2.1, pulse: PULSE, seg: 5 }); p.halo(1.5, 0.34, { x: s * (X - 0.03), y: T - 0.03, z: -0.55, ry: PI / 2, color: 0xff8a2a, bright: 0.22, pulse: PULSE }); }
  p.rod([-X, T, 0.2], [X, T, 0.2], 0.013, steel); p.rod([-X, T, -F + 0.04], [X, T, -F + 0.04], 0.013, steel); p.rod([-X, 1.9, -1.2], [X, 1.9, -1.2], 0.012, steel);   // (the last: the rail the board slides on)
  p.at(0, 0.875, F + 0.002); litSign(p, art, 'kosarka', 'KOŠARKA', 0.8, 0.17, '#ff9a2a', { px: 320, size: 0.86, box: 0, glow: 0.22, pulse: PULSE }); p.end();
}
// a net as a small picture of cords, laid edge to edge
function cords(n = 64, w = 5) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = w; x.beginPath(); for (const o of [-n, 0, n]) { x.moveTo(o - 4, -4); x.lineTo(o + n + 4, n + 4); x.moveTo(o + n + 4, -4); x.lineTo(o - 4, n + 4); } x.stroke(); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t; }
function flats(L) { const P = [], U = [], I = []; for (const q of L) { const n = P.length / 3; for (const [x, y, z, u, v] of q) { P.push(x, y, z); U.push(u / 0.075, v / 0.075); } for (let i = 1; i < q.length - 1; i++) I.push(n, n + i, n + i + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }
const skin = (money) => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); if (money) for (let i = 0; i < 8; i++) { x.fillStyle = ['#e8283a', '#fff4e4', '#2a5ae8', '#fff4e4'][i % 4]; x.fillRect(i * 32, 0, 33, 128); } else { x.fillStyle = '#e8762a'; x.fillRect(0, 0, 256, 128); x.fillStyle = 'rgba(90,30,8,.16)'; for (let i = 0; i < 420; i++) x.fillRect((i * 97) % 256, (i * 53) % 128, 2, 2); }
  x.strokeStyle = money ? '#2a1a20' : '#2a1208'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 64); x.lineTo(256, 64); for (const u of [0, 128, 256]) { x.moveTo(u, 0); x.lineTo(u, 128); } x.stroke(); for (const u of [64, 192]) { x.beginPath(); x.ellipse(u, 64, 34, 46, 0, 0, PI * 2); x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export async function build(kit, p) {
  const r = kit.room, art = kit.art, cy = Math.cos(r.yaw), sy = Math.sin(r.yaw), uid = `${r.id}/basket`, U = kit.uses.find((q) => q.id === uid), snd = sounds(kit.snd); cabinet(p, art); await kit.breath();
  const out = (v) => { const x = v.x; v.x = r.x + x * cy + v.z * sy; v.z = r.z - x * sy + v.z * cy; v.y += r.y; return v; }, way = (v) => { const x = v.x; v.x = x * cy + v.z * sy; v.z = -x * sy + v.z * cy; return v; };
  const G = new THREE.Group(); G.position.set(r.x, r.y, r.z); G.rotation.y = r.yaw; kit.group.add(G); const cord = cords();
  const X = W / 2 - 0.018, side = (s) => [[s * X, 1.03, -1.26, -1.26, 1.03], [s * X, 1.03, 1.2, 1.2, 1.03], [s * X, 1.36, 1.2, 1.2, 1.36], [s * X, CAGE.top, 0.2, 0.2, CAGE.top], [s * X, CAGE.top, -1.26, -1.26, CAGE.top]];
  const cage = new THREE.Mesh(flats([side(-1), side(1), [[-X, CAGE.top, -1.26, -X, -1.26], [X, CAGE.top, -1.26, X, -1.26], [X, CAGE.top, 0.2, X, 0.2], [-X, CAGE.top, 0.2, -X, 0.2]]]), new THREE.MeshBasicMaterial({ map: cord, color: 0x8a7894, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })); G.add(cage);
  // the hoop, one piece that slides: board, frame, ring; on it the lit face and the net
  const hoopM = kit.mover(0, 0, 0, 0, (q) => { const h = (BOARD.y0 + BOARD.y1) / 2, bh = BOARD.y1 - BOARD.y0; q.box(BOARD.w * 2, bh, BOARD.d, { y: h, z: BOARD.z - BOARD.d / 2 - 0.002, color: 0x1c1418, mat: 'metal' }); for (const s of [-1, 1]) { q.box(0.016, bh + 0.02, BOARD.d + 0.012, { x: s * (BOARD.w + 0.004), y: h, z: BOARD.z - BOARD.d / 2, color: 0xff7a1a, mat: 'glow', bright: 1.1, pulse: PULSE }); q.box(BOARD.w * 2, 0.016, BOARD.d + 0.012, { y: h + s * (bh / 2 + 0.004), z: BOARD.z - BOARD.d / 2, color: 0xff7a1a, mat: 'glow', bright: 1.1, pulse: PULSE }); q.box(0.05, 0.1, 0.06, { x: s * 0.16, y: 1.9, z: -1.17, color: 0x6a6878, mat: 'metal' }); }
    q.ring(RING.r, RING.t, { y: RING.y, z: RING.z, rx: PI / 2, color: 0xff5a1a, mat: 'glow', bright: 0.95, pulse: PULSE }, 7, 30); q.box(0.09, 0.02, 0.07, { y: RING.y - 0.004, z: BOARD.z + 0.034, color: 0xd84a14, mat: 'metal' }); q.box(0.11, 0.09, 0.012, { y: RING.y - 0.03, z: BOARD.z + 0.008, color: 0xd84a14, mat: 'metal' }); });
  const face = (w, h, PX, PY, to, x, y, z) => { const c = document.createElement('canvas'); c.width = PX; c.height = PY; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); to.add(m); return { x: c.getContext('2d'), t, m, W: PX, H: PY, k: '' }; };
  const board = face(BOARD.w * 2, BOARD.y1 - BOARD.y0, 372, 300, hoopM, 0, (BOARD.y0 + BOARD.y1) / 2, BOARD.z + 0.0015), list = face(0.62, 0.5, 372, 300, G, 0, 0.32, D / 2 + 0.004);
  const RS = 20, RY = 6, LONG = 0.235, netG = new THREE.CylinderGeometry(1, 1, 1, RS, RY, true), netP = netG.attributes.position, netUv = netG.attributes.uv; for (let i = 0; i < netUv.count; i++) netUv.setXY(i, netUv.getX(i) * 11, netUv.getY(i) * 3); const net = new THREE.Mesh(netG, new THREE.MeshBasicMaterial({ map: cord, color: 0xe8e0ea, transparent: true, depthWrite: false, side: THREE.DoubleSide })); net.position.set(0, RING.y, RING.z); net.frustumCulled = false; hoopM.add(net);
  const swing = { y: 0, v: 0, x: 0, xv: 0 };
  // the balls and the dark under each
  const geo = new THREE.SphereGeometry(R, 18, 12), balls = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map: skin(false) }), N - 1), money = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: skin(true), emissive: 0x181014 })), dark = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.7 }), N); balls.frustumCulled = money.frustumCulled = dark.frustumCulled = false; dark.renderOrder = 1; money.matrixAutoUpdate = false; kit.group.add(balls, money, dark);
  const slopeQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(TILT, r.yaw, 0, 'YXZ')), O = Array.from({ length: N }, () => ({ at: new V3(), off: new V3(), q: new THREE.Quaternion(), w: new V3(), rel: null, held: false, hold: null }));
  O.forEach((o, i) => o.q.setFromEuler(new THREE.Euler(i * 1.3, i * 2.1, i)));

  // ---- the world here: the state as it came, his own messages that are still on their way, rolled on to now
  let T = 0, V = null, S0 = null, m0 = -1, seen = 0, fresh = false; const pend = [], ev = [], me = { on: false, P: new Push(), dom: false, down: false, F: hand0(), look: 0, last: null, thrown: 9 }, foe = hand0(); let foeId = null, told = null, light = 0, asked = 0;
  function hand0() { return { hx: 0.1, s: 0, x: 0, lift: 0, from: new V3(0.1, 1, 1.15), held: -1, rel: 9, ph: -0.1, C: new V3(0.1, 1.15, 1.25), aim: -1 }; }   // hx: where along the trough; s x: the push; lift: 0 as he took it .. 1 up; rel: s since he threw; ph: how far the wrist is turned; C: the ball's middle the hand is round
  const tick = () => Math.floor(kit.door().now() * HZ), body = (id) => { const w = kit.body && kit.body(id); return w && w.b ? w.b : null; }, there = (id) => { const q = kit.door().people.get(id); return !!q && q.use === uid; };
  const send = (m) => { const D = kit.door(); m.n = Math.max(tick(), V ? V.n : 0); const q = { ...m, t: T }; pend.push(q); rule(V, m, D.me.id, m.n / HZ); fresh = true; D.act(uid, m); };
  function world() {
    const S = kit.state().basket; if (!S) return false; while (pend.length && T - pend[0].t > 3) pend.shift();
    if (S !== S0 || S.m !== m0) { S0 = S; m0 = S.m; V = copy(S); for (const q of pend) if (q.n >= S.n) rule(V, q, kit.door().me.id, q.n / HZ); fresh = true; }
    const n = tick(); if (seen < n - HZ * 2) seen = n - 1; run(V, Math.min(seen, n)); ev.length = 0; run(V, n, ev); seen = Math.max(seen, n); return true;
  }
  // ---- a hand: where the ball's middle is that it holds (or would hold), and how the wrist is turned; the machine's metres
  const P1 = new V3(), P2 = new V3(), P3 = new V3(), Q1 = new THREE.Quaternion(), M = new THREE.Matrix4(), SC = new V3(1, 1, 1);
  function move(F, dt) {
    F.rel += dt;
    if (F.held >= 0) { F.lift = Math.min(1, F.lift + dt / 0.26); const u = ease(F.lift), s = F.s; P1.set(HAND.x + F.x * 0.05, s > 0 ? mix(1.4, HAND.y, s) : mix(1.4, 1.43, -s), s > 0 ? mix(1.3, HAND.z, s) : mix(1.3, 1.37, -s)); F.C.lerpVectors(F.from, P1, u); F.C.y += Math.sin(u * PI) * 0.03; F.ph = mix(-0.1, s > 0 ? mix(2.1, 1.75, s) : mix(2.1, 2.3, -s), u); return; }
    // nothing in it: it follows through, then waits over the ball it would take
    const i = F.aim = reach(V, F.hx), b = i >= 0 ? V.b[i] : null; if (F.rel < 0.3) { const u = F.rel / 0.3; F.C.set(HAND.x + F.x * 0.05, HAND.y + 0.06 * Math.sin(u * PI * 0.8), HAND.z - 0.05 * u); F.ph = mix(1.75, 0.35, ease(u * 1.8)); return; }
    if (b) P1.set(b[0], b[1] + 0.03, b[2]); else P1.set(clamp(F.hx, -0.3, 0.38), 1.16, 1.2); const k = 1 - Math.exp(-dt * (F.rel < 0.7 ? 9 : 14)); F.C.lerp(P1, k); F.ph += (-0.1 - F.ph) * k;
  }
  const grip = (b) => gripOf(b.B.handScale || 1);
  U.does = (who) => { const F = who ? foe : me.F, mine = !who; return { kind: 'basket',
    pose(b, q) { const h = F.held >= 0 ? 1 - ease(F.lift) * 0.8 : F.rel < 0.3 ? 0.15 : 0.9; q.lean += mine ? 0.02 + 0.06 * h : 0.1 + 0.24 * h; if (mine) q.z = -0.07;   /* (his own shoulders stay behind his eyes) */ q.twist += 0.16 - 0.1 * h; if (!mine) q.hPitch += F.held >= 0 || F.rel < 0.8 ? 0.12 : -0.18; },
    arm(b, a, i, g) {
      g.on = 1; if (!i) { out(g.W.set(-0.3, 1.075, 1.4)); way(g.Z.set(0.25, -0.08, -1)).normalize(); way(g.Y.set(0, 1, -0.1)).normalize(); way(g.pole.set(-0.8, -0.8, 0.3)); g.shape = 'rest'; return g; }
      const q = grip(b), s = Math.sin(F.ph), c = Math.cos(F.ph), sl = F.x * 0.12; way(g.Z.set(-sl, s, -c)).normalize(); way(g.Y.set(0, c, s)); g.Y.addScaledVector(g.Z, -g.Y.dot(g.Z)).normalize(); P2.crossVectors(g.Y, g.Z); out(P3.copy(F.C)); g.W.copy(P3).addScaledVector(P2, -q.at[0]).addScaledVector(g.Y, -q.at[1]).addScaledVector(g.Z, -q.at[2]); way(g.pole.set(0.75, -0.8, 0.25)); g.shape = q.name; return g;
    } }; };
  // ---- the picture of the balls: from the world, or from the hand that holds one; what jumps (a throw heard late, a ball that leaves a hand) glides over in a moment
  function draw(dt) {
    const fr = clamp(kit.door().now() * HZ - V.n, 0, 2) / HZ, h = V.h, jump = fresh; fresh = false; let j = 0;
    for (let i = 0; i < N; i++) {
      const b = V.b[i], o = O[i], who = h && h.i === i ? h.id : null, w = who && there(who) ? body(who) : null, arm = w && w.arms[1].out;
      if (arm) { inHand(arm, grip(w), P1); Q1.setFromRotationMatrix(arm.hand); if (!o.held) { o.off.subVectors(o.at, P1); o.rel = Q1.clone().invert().multiply(o.q); o.held = true; } o.q.copy(Q1).multiply(o.rel); o.off.multiplyScalar(Math.exp(-dt * 26)); }
      else { if (who) P1.set(0, slope(1.166) + R, 1.166); else P1.set(b[0] + b[3] * fr, b[1] + b[4] * fr, b[2] + b[5] * fr); out(P1); if (o.held || jump) { o.off.subVectors(o.at, P1); if (o.off.lengthSq() > 1.2) o.off.set(0, 0, 0); } if (o.held) { o.held = false; way(o.w.set(9, 0, 0)); }
        if (b[1] - slope(b[2]) < R * 1.03) way(o.w.set(b[5] / R, 0, -b[3] / R)); else o.w.multiplyScalar(Math.exp(-dt * 0.3)); const a = o.w.length() * dt; if (a > 1e-4) o.q.premultiply(Q1.setFromAxisAngle(P2.copy(o.w).normalize(), a)).normalize(); o.off.multiplyScalar(Math.exp(-dt * 16)); }
      o.at.addVectors(P1, o.off); if (o.at.y < r.y + slope(b[2]) + R * 0.98 && !arm) o.at.y = r.y + slope(b[2]) + R * 0.98; M.compose(o.at, o.q, SC); if (i === GOLD) { money.matrix.copy(M); money.matrixWorldNeedsUpdate = true; } else balls.setMatrixAt(j++, M);
      const x = o.at.x - r.x, z = o.at.z - r.z, lz = clamp(x * sy + z * cy, -1.2, 1.2), up = Math.max(0, o.at.y - r.y - slope(lz) - R), k = 0.2 * (1 + up * 0.5) * (up > 1.3 ? 0.001 : 1); P2.set(x * cy - z * sy, slope(lz) + 0.006, lz); out(P2); M.compose(P2, slopeQ, P3.set(k, 1, k)); dark.setMatrixAt(i, M);
    }
    balls.instanceMatrix.needsUpdate = dark.instanceMatrix.needsUpdate = true;
  }
  // the net: it hangs from the ring, goes round whatever is in it, and swings after
  function hang(dt, hx) {
    let q = null; if (V) for (const b of V.b) if (b[1] < RING.y + 0.04 && b[1] > RING.y - LONG - R && Math.hypot(b[0] - hx, b[2] - RING.z) < RING.r) q = b;
    const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n; for (let i = 0; i < n; i++) { swing.v += (((q ? clamp(q[4] * 0.012, -0.04, 0.01) : 0) - swing.y) * 420 - swing.v * 9) * h; swing.y += swing.v * h; } if (!q && Math.abs(swing.y) < 2e-4 && Math.abs(swing.v) < 2e-3 && swing.still) return; swing.still = !q && Math.abs(swing.y) < 2e-4;
    for (let i = 0; i < netP.count; i++) { const row = Math.floor(i / (RS + 1)), a = (i % (RS + 1)) / RS * PI * 2, v = row / RY, y = -v * (LONG - swing.y * 1.2); let rad = mix(RING.r - 0.004, 0.098, Math.pow(v, 0.8)) - swing.y * 0.6 * Math.sin(v * PI), ox = 0, oz = 0; if (q) { const d = RING.y + y - q[1], c = Math.sqrt(Math.max(0, R * R - d * d)); if (c > 0) { const k = v; ox = (q[0] - hx) * k; oz = (q[2] - RING.z) * k; rad = Math.max(rad, (c + 0.004) * Math.min(1, v * 4)); } } netP.setXYZ(i, ox + Math.sin(a) * rad, y, oz + Math.cos(a) * rad); }
    netP.needsUpdate = true;
  }
  // ---- the board
  const SQ = [62, 78, 248, 184], PER = 2 * (SQ[2] + SQ[3]);
  function lit(now) {
    const g = V.g, on = g && !g.end, L = left(V, V.n), hot = on && wild(V, V.n), over = g && g.end && V.n - g.end < 7 * HZ && V.last, fl = on && g.on && V.n - g.on < 0.35 * HZ, place = over ? V.last.place : 0, blink = over && place && Math.floor(now * 4) % 2, num = on || over ? g.v : V.top[0].v, head = on ? g.by.join(' + ') : over ? (place ? `${place}. MESTO` : V.last.name) : Math.floor(now / 3) % 2 ? 'REKORD' : V.top[0].name, k = [num, Math.ceil(L), hot && Math.floor(now * 3) % 2, fl && g.got, blink, head, on].join();
    if (board.k === k) return; board.k = k; const x = board.x, w = board.W, h = board.H; x.fillStyle = fl ? (g.got > 2 ? '#ffd23a' : '#ff8a2a') : '#14101c'; x.fillRect(0, 0, w, h); const ink = fl ? '#2a1008' : '#fff4e0';
    word(x, head, w / 2, 38, 44, fl ? ink : blink ? '#ffe060' : hot ? '#ff5a4a' : '#ff9a3a', { fit: w * 0.86 }); x.lineWidth = 18; x.strokeStyle = fl ? 'rgba(40,16,8,.25)' : '#3a3044'; x.strokeRect(...SQ);
    const part = on ? L / GAME.LONG : over ? 0 : 1; if (part > 0) { x.strokeStyle = on ? (hot ? (Math.floor(now * 3) % 2 ? '#ff3a2a' : '#ff8a6a') : ink) : '#8a7a90'; let l = PER * part; const [X0, Y0, w0, h0] = SQ, Q = [[X0 + w0 / 2, Y0], [X0, Y0], [X0, Y0 + h0], [X0 + w0, Y0 + h0], [X0 + w0, Y0], [X0 + w0 / 2, Y0]]; x.beginPath(); x.moveTo(...Q[0]); for (let i = 1; i < 6 && l > 0; i++) { const d = Math.abs(Q[i][0] - Q[i - 1][0]) + Math.abs(Q[i][1] - Q[i - 1][1]), u = Math.min(1, l / d); x.lineTo(mix(Q[i - 1][0], Q[i][0], u), mix(Q[i - 1][1], Q[i][1], u)); l -= d; } x.stroke(); }
    word(x, String(num), w / 2, 152, 138, on || over ? (blink ? '#ffe060' : ink) : '#a89ab0', { fit: SQ[2] * 0.82 }); board.t.needsUpdate = true;
  }
  function records(now) { const pl = V.last && V.last.place && V.n - V.last.n < 9 * HZ && Math.floor(now * 4) % 3 ? V.last.place - 1 : -1, k = JSON.stringify(V.top) + pl; if (list.k === k) return; list.k = k; const x = list.x, w = list.W, h = list.H; x.fillStyle = '#1a1018'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff9a2a'; x.fillRect(0, 0, w, 48); word(x, 'REKORDI', w / 2, 26, 34, '#4a1808'); for (let i = 0; i < ROWS; i++) { const q = V.top[i], y = 71 + i * 40; if (!q) continue; if (i === pl) { x.fillStyle = '#ff9a2a'; x.fillRect(6, y - 18, w - 12, 36); } word(x, q.name, 18, y, 28, i === pl ? '#2a0a10' : q.bot ? '#b8a890' : '#fff6e0', { align: 'left', fit: 230 }); word(x, String(q.v), w - 18, y, 30, i === pl ? '#2a0a10' : '#ff8a3a', { align: 'right' }); } list.t.needsUpdate = true; }

  // ---- his own hand: the mouse. The browser's own times are used, so a slow picture throws no worse
  const grab = () => { me.down = true; me.P.reset(); }, feed = (dx, dy, t) => { if (me.F.held >= 0) me.P.feed(dx, dy, t); else { me.F.hx = clamp(me.F.hx + dx * 0.0006, -0.42, 0.42); } };
  const loose = (t) => { me.down = false; const F = me.F; if (F.held < 0 || !V) return; const o = me.P.let(t), dr = clamp((kit.drunk ? kit.drunk().show : 0) / 5, 0, 1); me.last = o; if (dr) { o.a += (Math.random() - 0.5) * 0.13 * dr; o.f *= 1 + (Math.random() - 0.5) * 0.16 * dr; }   // (a drunk's hand)
    F.held = -1; F.rel = o.f > 1.6 ? 0 : 0.3; const D = kit.door(); send({ k: 'throw', f: Math.round(o.f * 1e4) / 1e4, a: Math.round(o.a * 1e5) / 1e5, name: D.me ? D.me.name : '' }); if (o.f > 1.6) me.thrown = 0; try { if (me.P.c <= LEARN) localStorage.setItem(KEY, JSON.stringify({ u: me.P.u, c: me.P.c })); } catch { /* not kept */ } };
  const locked = () => !!document.pointerLockElement, onMove = (e) => { if (!locked()) return; me.dom = true; feed(clamp(e.movementX, -600, 600), clamp(e.movementY, -600, 600), e.timeStamp / 1000); }, onDown = (e) => { if (e.button === 0 && locked()) grab(e.timeStamp / 1000); }, onUp = (e) => { if (e.button === 0) loose(e.timeStamp / 1000); };
  const play = {
    start() { let o = {}; try { o = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* none */ } me.P = new Push({ u: o.u > 500 && o.u < 1e5 ? o.u : 0, c: o.c | 0 }); me.on = true; me.dom = me.down = false; me.F = Object.assign(hand0(), { rel: 1 }); me.look = 0; me.thrown = 9; addEventListener('mousemove', onMove); addEventListener('mousedown', onDown); addEventListener('mouseup', onUp); if (V && V.h && V.h.id === kit.door().me.id) send({ k: 'drop' }); },
    frame(dt, d) {
      if (!V) return { num: null, bar: 1 }; const F = me.F, D = kit.door(); if (!me.dom && (d.dx || d.dy)) feed(d.dx, d.dy, T); me.thrown += dt;
      if (F.held >= 0 && !(V.h && V.h.id === D.me.id)) F.held = -1;                                                // (somebody's line was quicker: it isn't his)
      if (me.down && F.held < 0 && F.rel > 0.12 && !V.h) { const i = reach(V, F.hx); if (i >= 0) { const b = V.b[i]; F.from.set(b[0], b[1], b[2]); send({ k: 'take', i }); if (V.h) { snd.hit('take', 0.9, r.x, r.z); F.held = i; F.lift = 0; me.P.reset(); } } }   // (none there yet: he keeps the button down and gets the next one that comes)
      F.s += ((F.held >= 0 ? me.P.s : 0) - F.s) * (1 - Math.exp(-dt * 40)); F.x += ((F.held >= 0 ? me.P.x : F.x * 0.9) - F.x) * (1 - Math.exp(-dt * 30)); D.stream(uid, [F.hx, F.s, F.x]); draw(0);
      const up = F.held >= 0 || me.thrown < 1.0 ? 1 : 0; me.look += (up - me.look) * (1 - Math.exp(-dt * (up ? 9 : 5))); return { num: null, bar: 1, eye: { pitch: -0.2 * (1 - ease(me.look)), y: 0, x: 0, z: 0 } };
    },
    end() { me.on = false; removeEventListener('mousemove', onMove); removeEventListener('mousedown', onDown); removeEventListener('mouseup', onUp); if (V && V.h && V.h.id === kit.door().me.id) send({ k: 'drop' }); me.F.held = -1; me.down = false; },
  };
  gripOf(1); hang(0, 0);
  const HARD = { rim: 5, board: 6, floor: 4, ball: 3, net: 4, lip: 4 }, api = {
    play: { basket: play }, me, foe, world: () => V, press: (v) => (v ? grab(T) : loose(T)), feed: (dx, dy) => feed(dx, dy, T), balls: O, swing,
    on(m, id) { const D = kit.door(), own = D.me && id === D.me.id; if (own) { const i = pend.findIndex((q) => q.k === m.k && q.n === m.n); if (i >= 0) pend.splice(i, 1); } else if (m.k === 'take') snd.hit('take', 0.9, r.x, r.z); else if (m.k === 'throw') { foe.held = -1; foe.rel = m.f > 1.6 ? 0 : 0.3; snd.hit('throw', 0.8, r.x, r.z); } },
    frame(dt) {
      T += dt; const D = kit.door(); if (!D || !world()) return; const now = D.now(), mine = me.on && D.me; if (Math.hypot((kit.eye() || r).x - r.x, (kit.eye() || r).z - r.z) < 12) snd.ahead();
      // whoever else stands there: his hand's place along the trough and his push come as motion, taking and throwing as what happened
      let who = null; for (const q of D.people.values()) if (q.use === uid) { who = q.id; break; } if (who && !(D.me && who === D.me.id)) { if (foeId !== who) { foeId = who; Object.assign(foe, hand0(), { rel: 1 }); } const f = D.follow(uid), v = f && !(f.age > 1.5) ? f.v : [0.1, 0, 0], k = 1 - Math.exp(-dt * 18); foe.hx += (v[0] - foe.hx) * k; foe.s += (v[1] - foe.s) * k; foe.x += (v[2] - foe.x) * k; const h = V.h && V.h.id === who ? V.h.i : -1; if (h >= 0 && foe.held !== h) { foe.held = h; foe.lift = 0; const b = V.b[h]; foe.from.set(b[0], b[1], b[2]); } else if (h < 0) foe.held = -1; move(foe, dt); } else foeId = null;
      if (mine) move(me.F, dt);
      // the clock ran out: the state itself hears of it from whoever stands nearest the machine, else from anybody (it says only the time)
      if (V.g && V.g.end && S0.g && !S0.g.end) { if (told !== V.g.n0) { told = V.g.n0; asked = T + (mine ? 0 : 0.8 + Math.random()); } if (T >= asked && D.me) { asked = T + 3; D.act(uid, { k: 'on', n: tick() }); } }
      for (const e of ev) { const [k, h] = e; if (k === 'in') { light = 1; snd.hit('in', 1, r.x, r.z); } else if (k === 'end') { snd.hit('end', 1, r.x, r.z); if (V.last.place) snd.hit('record', 1, r.x, r.z); } else { P1.set(e[2], e[3], e[4]); out(P1); snd.hit(k, clamp(h / HARD[k], 0, 1), P1.x, P1.z); } }
      const go = V.g && !V.g.end ? V.g.n0 : 0; if (go && api.game !== go) { if (V.n - go < HZ) snd.hit('start', 0.8, r.x, r.z); api.game = go; }
      const hv = hoop(V, V.n, [0, 0]), hx = hv[0]; snd.on('slide', Math.min(1, Math.abs(hv[1]) / 0.35) ** 0.5, r.x, r.z); { let q = 0; if (V.z !== -1) V.b.forEach((b, i) => { if (!(V.h && V.h.i === i) && b[1] < slope(b[2]) + 0.12) q += Math.hypot(b[3], b[5]); }); snd.on('roll', clamp(q / 2.4, 0, 1), r.x, r.z); } hoopM.position.x = hoopM.userData.base.x + hx * cy; hoopM.position.z = hoopM.userData.base.z - hx * sy; hang(dt, hx); draw(dt); lit(now); records(now);
      // what shines: brighter for a moment when one goes in, red heat while the hoop slides; out with the room's lamps in the show
      light *= Math.exp(-dt * 5); const P = kit.P(), lamps = P && P.lamps < 1 ? P.lamps : 1; kit.pulse[PULSE] = kit.pulse[PULSE] * (V.g && !V.g.end ? 1.15 + (wild(V, V.n) ? 0.35 * Math.sin(now * 9) : 0) : 1) + light * 1.4; for (const q of [board, list]) q.m.material.color.setScalar((q === list ? 0.8 : 1) * lamps); cage.material.color.setHex(0x8a7894).multiplyScalar(lamps); net.material.color.setHex(0xe8e0ea).multiplyScalar(0.2 + 0.8 * lamps);
    },
  };
  return api;
}
