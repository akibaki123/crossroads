// THE DEALER: a person of the crowd's own kind (crowd/bodies.bin) in the house's vest, with the house's hands (games/mau-mau, hand-rig.js, hand-mesh.js), his arms led to where his fingers have to be. One draw, moved on the CPU, only when somebody is near.
// He never pinches a card: he works as they do on felt, with the pads of his flat fingers ON a card or a pile, and slides it. How high the hand must be for that is measured: the whole skin is worked out in the pose, and
// its lowest point is put on the thing's top, so no point of the hand can be inside it. (test/bay-blackjack.mjs looks at every point of both hands in every picture of a round.)
//   D.go(side, x, y, z, secs)  the pads of that hand (side 1 his left, -1 his right) go there, y the height of what they lie on       D.with(side, thing)  what they slide along (null: let go)
//                              (a thing with `tall`, its own height, is carried up and down too)
//   who: which of STAFF (or of `staff`, a list of his own); shirt, vest: his colours; wear(add, body, z of his throat): what he has on instead of the house's bow, add(geometry, colour, bone 0 hips 1 chest 2 head) (fruit/seller.js)
//   far, bend (D.far, D.bend: may change): how far he reaches over his table, how low he bows for it (a table deeper than blackjack's)
//   D.legs(0..1)  he walks on the spot (who moves D.group's parent moves him)
//   D.step = { l: [thigh, knee], r: [thigh, knee], sway, twist, bow }  his whole body by hand (a dance; null: himself again), with D.H[side].loose = true his hands are where .at says, stretched along the arm
//   D.H[side].grip = { at, dir }  that hand is a fist round a stick: at a point of it, dir along it to where the thumb is (both in the group's parent's frame; whoever sets it moves it every picture)
//   D.look(x, y, z)  D.nod()  D.shake()  D.shrug()       D.fall(dir)  he is down;  D.replace()  the next one steps in, ready() waits for him: about 3 s from one to the other
import * as THREE from 'three';
import { handBase, POSES } from '../../../../../mau-mau/src/view/youarm.js';
import { newBones, handBones, skinHand } from '../../../../../mau-mau/src/view/hand-rig.js';
import { readBodies, PART } from '../../crowd/bodies.js';
import { painted } from '../../crowd/skin.js';
import { ROLES, dressOf, wearOn } from '../../crowd/staff.js';
import { lit } from './cards.js';
export const HANDK = 0.82, PITCH = 0.52, STAND = -0.6;   // his hand against the house's; how steep it stands on its pads; how far behind the table's middle he stands
const STAFF = [7, 8, 4, 6, 1, 2];   // who of bodies.bin works here (nobody in a chef's hat)
let BODIES = null; const bodies = () => (BODIES = BODIES || fetch(new URL('../../crowd/bodies.bin', import.meta.url)).then((r) => r.arrayBuffer()).then(readBodies));
const pose = Float32Array.from(POSES.flat); for (let f = 0; f < 4; f++) { pose[f * 3] = 0.16 + f * 0.03; pose[f * 3 + 1] = 0.3; pose[f * 3 + 2] = 0.14; }
// where the pads are under the wrist: the lowest point of the whole skin, and the middle of all that lies within 3 mm of it
export function padsOf(p = pose, pitch = PITCH, k = HANDK) {
  const B = handBase(0), pos = new Float32Array(B.n * 3), nor = new Float32Array(B.n * 3); skinHand(B, handBones(p, k), pos, nor, false, k); const c = Math.cos(pitch), s = Math.sin(pitch); let low = 1e9; const y = (i) => pos[i * 3 + 1] * c - pos[i * 3 + 2] * s, z = (i) => pos[i * 3 + 1] * s + pos[i * 3 + 2] * c;
  for (let i = 0; i < B.n; i++) low = Math.min(low, y(i)); let n = 0, X = 0, Z = 0; for (let i = 0; i < B.n; i++) if (y(i) < low + 0.003) { n++; X += pos[i * 3]; Z += z(i); } return { x: X / n, y: low, z: Z / n };
}
// where a stick goes through the fist: the middle of the widest hole along the hand's own x that the skin leaves free under the curled fingers
const FIST = POSES.fist; let HOLE = null; function holeOf() { if (HOLE) return HOLE; const B = handBase(0), pos = new Float32Array(B.n * 3), nor = new Float32Array(B.n * 3); skinHand(B, handBones(FIST, HANDK), pos, nor, false, HANDK); const L = []; let x0 = 1e9, x1 = -1e9; for (let i = 0; i < B.n; i++) if (pos[i * 3 + 2] > 0.055 * HANDK) { x0 = Math.min(x0, pos[i * 3]); x1 = Math.max(x1, pos[i * 3]); } for (let i = 0; i < B.n; i++) if (pos[i * 3] > x0 + (x1 - x0) * 0.3 && pos[i * 3] < x0 + (x1 - x0) * 0.85) L.push([pos[i * 3 + 1], pos[i * 3 + 2]]);
  let best = -1, at = [-0.03, 0.08]; for (let y = -0.06; y < 0; y += 0.002) for (let z = 0.04; z < 0.12; z += 0.002) { let m = 1; const q = [0, 0, 0, 0]; for (const [a, b] of L) { const d = Math.hypot(a - y, b - z); m = Math.min(m, d); if (d < 0.05) q[(a > y ? 1 : 0) + (b > z ? 2 : 0)] = 1; } if (q[0] + q[1] + q[2] + q[3] === 4 && m > best) { best = m; at = [y, z]; } } return (HOLE = { x: (x0 + x1) / 2, y: at[0], z: at[1], r: best }); }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (u) => u * u * (3 - 2 * u);
export async function createDealer(group, { who = 0, lamp = [0.3, 0.25, 0.2], vest = 0x6e1f2a, top = 0.87, rests = null, far = 0.55, bend = 0.62, shirt: linen = 0xece6da, wear = null, staff = STAFF, role = null } = {}) {
  // (a role of crowd/staff.js: its body takes the place first; whoever comes after is one of `staff`, in the same clothes)
  if (role) { const R = ROLES[role]; staff = [R.body, ...staff.filter((i) => i !== R.body)]; who = 0; }
  const ALL = await bodies(), HB = handBase(0), PAD = padsOf(), hn = HB.n, own = lit(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), lamp, 'dealer');
  const face = painted(own, ALL[staff[who % staff.length]], ALL), W = role ? dressOf(role) : null;   // (his picture, the house's cloth in it; his eyes)
  const mine = {};   // (this dealer's own: two who share a body must not share what is put on it, b.points did)
  const D = { far, bend, group: new THREE.Group(), down: false, near: true }; group.add(D.group); D.group.position.set(0, 0, STAND); let b = null, mesh = null, cur = who, t = 0, act = null, wait = [], walk = 0;
  const hand = (side) => ({ side, at: V(side * 0.2, top, -0.08), from: V(), to: null, u: 1, secs: 1, arc: 0, hold: null, done: null, bones: newBones(), pos: new Float32Array(hn * 3), nor: new Float32Array(hn * 3), wrist: V(), yaw: 0 }), H = { 1: hand(1), [-1]: hand(-1) };
  const REST = rests || { 1: [0.2, top + 0.05, -0.14], [-1]: [-0.2, top + 0.05, -0.14] }, eyes = V(0, 1.2, 1.5), seen = V(0, 1.2, 1.5), lean = { v: 0 }, q = new THREE.Quaternion(), M = Array.from({ length: 12 }, () => new THREE.Matrix4()), T1 = new THREE.Matrix4(), T2 = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  function dress(i) { // body, cut at the wrists, and two hands, as one skin
    if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); } b = ALL[staff[i % staff.length]]; const s = b.sizes[0], n = s.pos.length / 3, J = b.J, idx = []; b.arm = {};
    for (const side of [1, -1]) { const S = V(...J[side > 0 ? 3 : 5]), L = V(...J[side > 0 ? 4 : 6]), W = V(...b.W[side > 0 ? 0 : 1]); b.arm[side] = { S, L, W, a: S.distanceTo(L), b: L.distanceTo(W), d1: L.clone().sub(S).normalize(), d2: W.clone().sub(L).normalize() }; }
    const past = (v) => { const k = s.bone[v * 4]; if (k !== 4 && k !== 6) return false; const A = b.arm[k === 4 ? 1 : -1]; return (s.pos[v * 3] - A.L.x) * A.d2.x + (s.pos[v * 3 + 1] - A.L.y) * A.d2.y + (s.pos[v * 3 + 2] - A.L.z) * A.d2.z > A.b * 0.93; };
    for (let k = 0; k < s.idx.length; k += 3) if (!(past(s.idx[k]) && past(s.idx[k + 1]) && past(s.idx[k + 2]))) idx.push(s.idx[k], s.idx[k + 1], s.idx[k + 2]);
    const all = n + hn * 2, col = new Float32Array(all * 3), c = new THREE.Color(), shirt = new THREE.Color(linen), V1 = new THREE.Color(vest), legs = [0x1d1a22].map((h) => new THREE.Color(h).toArray())[0], skin = W && W.skin || b.skin || [0.6, 0.35, 0.25]; face.wears(b, W || { legs });
    for (let v = 0; v < n; v++) { const k = s.bone[v * 4]; c.copy(k >= 3 && k <= 6 ? shirt : V1); if (k === 2) c.fromArray(skin); if (k > 6) c.fromArray(legs); c.toArray(col, v * 3); }
    for (const [h, o] of [[1, n], [-1, n + hn]]) { for (let v = 0; v < hn; v++) for (let k = 0; k < 3; k++) col[(o + v) * 3 + k] = skin[k] * HB.tint[v * 3 + k]; const I = HB.index; for (let k = 0; k < I.length; k += 3) if (h > 0) idx.push(o + I[k], o + I[k + 2], o + I[k + 1]); else idx.push(o + I[k], o + I[k + 1], o + I[k + 2]); }
    // a black bow under his chin and two cuffs
    const extra = [], add = (g, color, bone) => { g = g.index ? g.toNonIndexed() : g; extra.push({ p: g.attributes.position.array, n: g.attributes.normal.array, c: new THREE.Color(color), bone }); }; let nz = 0; const by = b.hc[1] - b.R * 1.12; for (let v = 0; v < n; v++) if (s.bone[v * 4] <= 1 && Math.abs(s.pos[v * 3 + 1] - by) < 0.04 && Math.abs(s.pos[v * 3]) < 0.05) nz = Math.max(nz, s.pos[v * 3 + 2]);
    if (!wear && !W) for (const d of [-1, 1]) add(new THREE.ConeGeometry(0.03, 0.05, 6).rotateZ(d * Math.PI / 2).translate(d * 0.026, by, nz + 0.012), 0x14121a, 1); for (const h of [1, -1]) { const A = b.arm[h], g = new THREE.CylinderGeometry(0.043, 0.041, 0.05, 12, 1, true); g.applyQuaternion(q.setFromUnitVectors(V(0, 1, 0), A.d2)); g.translate(...A.L.clone().addScaledVector(A.d2, A.b * 0.93).toArray()); add(g, W ? ROLES[role].second : wear ? linen : 0xf6f1e6, h > 0 ? 4 : 6); } if (wear) wear(add, b, nz); if (W) wearOn(role, b, add);
    const m = extra.reduce((a, e) => a + e.p.length / 3, 0), tot = all + m, C = new Float32Array(tot * 3), P0 = new Float32Array((n + m) * 3), N0 = new Float32Array((n + m) * 3), B0 = new Float32Array((n + m) * 3); C.set(col); P0.set(s.pos); N0.set(s.nor); for (let v = 0; v < n; v++) { B0[v * 3] = s.bone[v * 4]; B0[v * 3 + 1] = s.bone[v * 4 + 1]; B0[v * 3 + 2] = s.bone[v * 4 + 2]; }
    let o = n; for (const e of extra) for (let v = 0; v < e.p.length / 3; v++, o++) { for (let k = 0; k < 3; k++) { P0[o * 3 + k] = e.p[v * 3 + k]; N0[o * 3 + k] = e.n[v * 3 + k]; } e.c.toArray(C, (o - n + all) * 3); B0[o * 3] = B0[o * 3 + 1] = e.bone; B0[o * 3 + 2] = 1; idx.push(o - n + all); }
    const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const a = new THREE.BufferAttribute(new Float32Array(tot * 3), 3); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); { const part = new Float32Array(tot), pic = new Float32Array(tot * 2), ball = new Float32Array(tot * 3); for (let v = 0; v < n; v++) part[v] = s.bone[v * 4 + 3] === PART.PIC && !W ? PART.DYED : s.bone[v * 4 + 3]; pic.set(s.uv); ball.set(s.nor); g.setAttribute('aPart', new THREE.BufferAttribute(part, 1)); g.setAttribute('aPic', new THREE.BufferAttribute(pic, 2)); g.setAttribute('aBall', new THREE.BufferAttribute(ball, 3)); const limb = new Float32Array(tot); for (let v = 0; v < n; v++) limb[v] = s.bone[v * 4]; g.setAttribute('aLimb', new THREE.BufferAttribute(limb, 1)); } g.setIndex(idx); mesh = new THREE.Mesh(g, own); mesh.frustumCulled = false; D.group.add(mesh); D.mesh = mesh; mine.points = { n, m, all, P0, N0, B0 };
  }
  const about = (out, P, j, x, y, z) => out.copy(P).multiply(T1.makeTranslation(j[0], j[1], j[2])).multiply(T2.makeRotationFromEuler(E.set(x, y, z))).multiply(T1.makeTranslation(-j[0], -j[1], -j[2]));
  const T3 = new THREE.Matrix4(), w1 = V(), w2 = V(), w3 = V(), gx = V(), gy = V(), gz = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), R = new THREE.Matrix4();
  function arm(h) { // pads at h.at: wrist, elbow, two turned bones, and the skin of the hand
    const A = b.arm[h.side], S = w1.copy(A.S).applyMatrix4(M[1]), tip = w2.copy(h.grip ? h.grip.at : h.at), W = h.wrist, free = h.grip || h.loose; tip.z -= D.group.position.z; tip.x -= D.group.position.x; h.yaw = clamp(Math.atan2(tip.x - S.x, Math.max(0.12, tip.z - S.z)) * 0.7, -1, 1);
    if (h.grip) { // the fist lies over the stick, its thumb towards the stick's head
      const g = holeOf(); gx.copy(h.grip.dir).multiplyScalar(-h.side); gz.copy(tip).sub(S).normalize().multiplyScalar(0.8); gz.y -= 0.75; gz.addScaledVector(gx, -gz.dot(gx)).normalize(); gy.crossVectors(gz, gx); h.R = (h.R || new THREE.Matrix4()).makeBasis(gx, gy, gz); W.set(-h.side * g.x, g.y, g.z).applyMatrix4(h.R).negate().add(tip); }
    else if (h.loose) W.copy(tip); else { const px = -h.side * PAD.x, cy = Math.cos(h.yaw), sy = Math.sin(h.yaw); W.set(tip.x - (px * cy + PAD.z * sy), tip.y - PAD.y, tip.z - (-px * sy + PAD.z * cy)); }   // (a left hand is the mirror of the right one: its thumb to the other side)
    const far = (A.a + A.b) * 0.995, d = w3.copy(W).sub(S), l = d.length(); h.short = Math.max(0, l - far); if (l > far) { d.multiplyScalar(far / l); W.copy(S).add(d); } const L = Math.max(0.08, d.length()), x = (A.a * A.a - A.b * A.b + L * L) / (2 * L), r = Math.sqrt(Math.max(0, A.a * A.a - x * x)), u = d.clone().normalize(), pole = V(h.side * 0.75, -0.75, -0.35); pole.addScaledVector(u, -pole.dot(u)).normalize(); const el = S.clone().addScaledVector(u, x).addScaledVector(pole, r); if (!h.loose) el.y = Math.max(el.y, el.z > 0.3 ? top + 0.06 : 0);
    const k = h.side > 0 ? 3 : 5; for (const [bone, J, d0, from, to] of [[k, A.S, A.d1, S, el], [k + 1, A.L, A.d2, el, W]]) { q1.setFromUnitVectors(d0, V().copy(to).sub(from).normalize()); M[bone].makeRotationFromQuaternion(q1); const o = V().copy(J).applyMatrix4(M[bone]); M[bone].setPosition(from.x - o.x, from.y - o.y, from.z - o.z); }
    if (h.loose && !h.grip) { gz.copy(W).sub(el).normalize(); gx.set(-gz.z, 0, gz.x).multiplyScalar(-1); if (gx.lengthSq() < 0.02) gx.set(1, 0, 0); gx.normalize(); gy.crossVectors(gz, gx).normalize(); gx.crossVectors(gy, gz); h.R = (h.R || new THREE.Matrix4()).makeBasis(gx, gy, gz); } else if (!free) h.R = (h.R || new THREE.Matrix4()).makeRotationFromEuler(E.set(PITCH, h.yaw, 0));
    R.copy(h.R); const fore = V().copy(W).sub(el).applyMatrix4(T2.copy(R).transpose()); fore.x *= -h.side; handBones(h.grip ? FIST : h.loose ? POSES.open : pose, HANDK, h.bones, fore); skinHand(HB, h.bones, h.pos, h.nor, h.side > 0, HANDK);
  }
  const body = () => { // everybody's bones from what he is doing
    const s = mine.points, J = b.J, bow = lean.v, breath = Math.sin(t * 1.4) * 0.012; let ny = 0, np = 0, up = 0; if (act) { const u = act.u, k = Math.sin(u * Math.PI); if (act.k === 'nod') np = Math.abs(Math.sin(u * Math.PI * 2)) * 0.22; if (act.k === 'shake') ny = Math.sin(u * Math.PI * 4) * 0.28 * k; if (act.k === 'shrug') { up = 0.035 * k; ny = 0.12 * k; np = -0.1 * k; } }
    const Z = D.step; M[0].identity(); if (Z) about(M[0], T3, J[0], 0, 0, Z.sway || 0); about(M[1], M[0], J[1], bow + breath, clamp(eyes.x * 0.12, -0.2, 0.2) + (Z ? Z.twist || 0 : 0), Z ? -(Z.sway || 0) * 1.6 : 0); M[1].elements[13] += up; const hx = eyes.x - D.group.position.x, hz = eyes.z - D.group.position.z, yaw = clamp(Math.atan2(hx, Math.max(0.05, hz)), -1.1, 1.1), pit = clamp(Math.atan2(J[2][1] + 0.12 - eyes.y, Math.hypot(hx, hz)) * 0.8 - bow, -0.5, 0.65); about(M[2], M[1], J[2], pit + np, yaw * 0.8 + ny, up * 2); { const q = t / 3.7 % 1, shut = q > 0.95 ? Math.sin((q - 0.95) / 0.05 * Math.PI) * 1.6 : 0; face.gaze(clamp(yaw * 0.25, -0.5, 0.5) + Math.sin(Math.floor(t * 0.9) * 2.7) * 0.12, clamp(-pit * 0.45, -0.45, 0.3), 1 - shut); }   // (his eyes go before his head; he blinks)
    for (const [th, sh, o] of [[7, 8, 0], [9, 10, Math.PI]]) { if (Z) { const q = o ? Z.r : Z.l; about(M[th], M[0], J[th], -q[0], 0, (o ? -1 : 1) * (q[2] || 0) - (Z.sway || 0)); about(M[sh], M[th], J[sh], q[1], 0, 0); continue; } const a = Math.sin(t * 7 + o) * 0.5 * walk; about(M[th], M[0], J[th], -a, 0, 0); about(M[sh], M[th], J[sh], Math.max(0, Math.cos(t * 7 + o)) * 0.7 * walk, 0, 0); } arm(H[1]); arm(H[-1]);
    const P = mesh.geometry.attributes.position.array, N = mesh.geometry.attributes.normal.array, e = M.map((m) => m.elements), m0 = s.n + s.m; for (let v = 0; v < m0; v++) { const o = v < s.n ? v * 3 : (v - s.n + s.all) * 3, i = v * 3, A = e[s.B0[i]], B = e[s.B0[i + 1]], w = s.B0[i + 2], z = 1 - w, x = s.P0[i], y = s.P0[i + 1], c = s.P0[i + 2], a = s.N0[i], d = s.N0[i + 1], f = s.N0[i + 2]; for (let k = 0; k < 3; k++) { P[o + k] = w * (A[k] * x + A[4 + k] * y + A[8 + k] * c + A[12 + k]) + z * (B[k] * x + B[4 + k] * y + B[8 + k] * c + B[12 + k]); N[o + k] = w * (A[k] * a + A[4 + k] * d + A[8 + k] * f) + z * (B[k] * a + B[4 + k] * d + B[8 + k] * f); } }
    for (const h of [H[1], H[-1]]) { const o = (h.side > 0 ? s.n : s.n + hn) * 3; const r = h.R.elements; for (let i = 0; i < hn * 3; i += 3) { const x = h.pos[i], y = h.pos[i + 1], z = h.pos[i + 2], a = h.nor[i], d = h.nor[i + 1], f = h.nor[i + 2]; for (let k = 0; k < 3; k++) { P[o + i + k] = r[k] * x + r[4 + k] * y + r[8 + k] * z + h.wrist.getComponent(k); N[o + i + k] = r[k] * a + r[4 + k] * d + r[8 + k] * f; } } }
    mesh.geometry.attributes.position.needsUpdate = mesh.geometry.attributes.normal.needsUpdate = true;
  };
  dress(cur);
  Object.assign(D, {
    H, PAD, get who() { return cur; }, get body() { return b; }, get head() { return M[2]; },   // (head: how his head is turned now, in the group's frame)
   
    // the farthest the pads of a hand get in the direction of (x, z) on the table: past that a thing glides on by itself
    reach(side, x, z) { const S = b.arm[side].S, sx = S.x, sz = S.z + STAND + 0.12, d = Math.hypot(x - sx, z - sz), m = D.far; let X = d <= m ? x : sx + (x - sx) * m / d, Z = d <= m ? z : sz + (z - sz) * m / d; if (Z < 0.03 && d > m) { Z = 0.03; X = sx + Math.sign(x - sx) * Math.sqrt(Math.max(0, m * m - (Z - sz) ** 2)); } return [X, Z]; },
    go(side, x, y, z, secs, arc = 0.05) { const h = H[side]; if (h.done) h.done(); h.from.copy(h.at); h.to = V(x, y, z); h.u = 0; h.secs = Math.max(0.01, secs); h.arc = arc; h.idle = 0; return new Promise((r) => { h.done = r; }); },
    legs(k) { walk = k; }, with(side, thing) { H[side].hold = thing; }, look(x, y, z) { seen.set(x, y, z); }, nod() { act = { k: 'nod', u: 0, s: 0.7 }; }, shake() { act = { k: 'shake', u: 0, s: 1 }; }, shrug() { act = { k: 'shrug', u: 0, s: 1.1 }; },
    ready() { return D.down ? new Promise((r) => wait.push(r)) : Promise.resolve(); },
    fall(dir = -1) { if (D.down) return; D.down = true; D.phase = { k: 'fall', u: 0, dir }; for (const h of [H[1], H[-1]]) { h.hold = h.grip = null; if (h.done) { h.done(); h.done = null; } h.to = null; } },
    replace() { if (!D.down) D.fall(); D.next = true; },
    rush() { for (const h of [H[1], H[-1]]) if (h.to) { h.at.copy(h.to); h.to = null; if (h.done) { h.done(); h.done = null; } } },
    frame(dt) {
      t += dt; const G = D.group, F = D.phase;
      if (F) { F.u += dt; if (F.k === 'fall') { const u = Math.min(1, F.u / 0.7); G.rotation.z = F.dir * 1.5 * u * u; G.position.y = -0.1 * u; if (F.u > 1.3 && D.next) { D.next = false; dress(cur += 1); G.rotation.z = 0; G.position.set(-1.9, 0, STAND - 0.35); D.phase = { k: 'come', u: 0 }; } } else { const u = Math.min(1, F.u / 1.5); walk = u < 1 ? 1 : 0; G.position.set(-1.9 * (1 - ease(u)), 0, STAND - 0.35 * (1 - ease(u))); if (u >= 1) { D.phase = null; D.down = false; G.position.set(0, 0, STAND); for (const r of wait.splice(0)) r(); } } }
      if (act && (act.u += dt / act.s) >= 1) act = null; let want = 0;
      for (const h of [H[1], H[-1]]) {
        if (D.phase) { h.at.set(G.position.x + h.side * 0.3, 0.78, G.position.z + 0.12); h.to = null; continue; }
        if (h.grip) h.at.copy(h.grip.at); else if (h.loose) { /* (whoever dances says where) */ }
        else if (h.to) { h.u = Math.min(1, h.u + dt / h.secs); const u = h.arc ? ease(h.u) : h.u; h.at.lerpVectors(h.from, h.to, u); h.at.y += h.arc * 4 * u * (1 - u); if (h.u >= 1) { h.to = null; const f = h.done; h.done = null; if (f) f(); } }
        else if (!h.hold && (h.idle = (h.idle || 0) + dt) > 0.35) { const r = REST[h.side], k = 1 - Math.exp(-dt * 6), y = Math.hypot(h.at.x - r[0], h.at.z - r[2]) > 0.05 ? r[1] + 0.07 : r[1] + Math.max(0, Math.sin(t * 0.9 + h.side)) * 0.004; h.at.x += (r[0] - h.at.x) * k; h.at.y += (y - h.at.y) * k; h.at.z += (r[2] - h.at.z) * k; }
        if (h.hold) { h.hold.x = h.at.x + (h.hold.ox || 0); h.hold.z = h.at.z + (h.hold.oz || 0); if (h.hold.tall !== undefined) h.hold.y = h.at.y - h.hold.tall; }
        want = Math.max(want, clamp((h.at.z - STAND - 0.3) * 1.15 + Math.max(0, Math.abs(h.at.x) - 0.3) * 0.5, 0, D.bend)); if (D.step) want = D.step.bow || 0;
      }
      lean.v += (want - lean.v) * (1 - Math.exp(-dt * 13)); eyes.lerp(seen, 1 - Math.exp(-dt * 7)); if (D.near) body();
    },
    dispose() { D.group.removeFromParent(); mesh.geometry.dispose(); own.dispose(); },
  });
  for (const h of [H[1], H[-1]]) h.at.set(...REST[h.side]); D.frame(0); return D;
}
