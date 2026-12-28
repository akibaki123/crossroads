// Who moves round the treasure wheel: the monkey, the parrot, three men of the crew. Each is put anew every picture from what it is doing (look.js says that). put(kind, matrix) as quads.js: makePool.
import * as THREE from 'three';
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), A = new THREE.Matrix4(), B = new THREE.Matrix4();
export const mat = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(s, s, s));
const on = (base, x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().multiplyMatrices(base, mat(x, y, z, rx, ry, rz));
export function monkey(put, o, t) { // o: { x, y (his seat), z, yaw, pose: sit | climb | fall | yes, u: how far through the climb's step, look }
  const f = o.pose === 'fall', yes = o.pose === 'yes', cl = o.pose === 'climb', base = mat(o.x, o.y + (yes ? Math.abs(Math.sin(t * 9)) * 0.07 : 0), o.z, f ? t * 9 : cl ? -0.12 : 0.1, o.yaw, 0, 1.18), sw = Math.sin((o.u || 0) * Math.PI * 2);
  put('mBody', base); put('mHead', on(base, 0, 0.25, 0.01, cl ? -0.35 : 0.1 * Math.sin(t * 1.3), (o.look || 0) + 0.35 * Math.sin(t * 0.7) * (cl ? 0 : 1), 0.12 * Math.sin(t * 0.9))); put('mTail', on(base, 0, 0.03, -0.06, 0.15 * Math.sin(t * 2.1), 0.5 * Math.sin(t * 1.6), 0));
  for (const s of [-1, 1]) { const a = cl ? 0.5 + s * sw * 0.5 : yes ? 0.2 + 0.25 * Math.sin(t * 14 + s) : f ? 0.4 : 2.5 + 0.12 * Math.sin(t * 1.4 + s), l = cl ? 1.9 + s * sw * 0.55 : f ? 2.4 : 1.55; put('mArm', on(base, s * 0.095, 0.2, 0.01, a, 0, -s * (yes || f ? 0.5 : 0.25))); put('mLeg', on(base, s * 0.055, 0.03, 0.03, l + (cl || f ? 0 : 0.35 * Math.sin(t * 1.7 + s * 2) * 0.4), 0, -s * 0.22)); }
}
export function parrot(put, o, t) { // o: { x, y, z, yaw, fly 0..1, s }
  const base = mat(o.x, o.y + (o.fly ? 0.03 * Math.sin(t * 22) : 0), o.z, o.fly * 0.75, o.yaw, 0, 1.35), flap = o.fly ? 0.75 * Math.sin(t * 22) : 0; put('pBody', base);
  for (const s of [1, -1]) put('pWing', new THREE.Matrix4().multiplyMatrices(base, A.compose(P.set(s * 0.04, 0.13, -0.005), Q.setFromEuler(E.set(0, o.fly ? 0 : s * 1.25, s * (o.fly ? flap : -1.1), 'YXZ')), S.set(s, 1, 1)))); void B; void M;
}
const seg = (put, k, base, x, y, z, a, side, l) => { const m = on(base, x, y, z, a, 0, side); put(k, m); return new THREE.Matrix4().multiplyMatrices(m, B.makeTranslation(0, l, 0)); };
// o: { i: which of the three, x, y, z, yaw, walk (m gone), pose: stand | push | reach | dig | yes | lamp | no, u: 0..1 in it, lean } -> where his right hand is
export function man(put, o, t) {
  const i = o.i % 3, w = o.walk || 0, st = o.go ? Math.sin(w * 4.2) * 0.55 : 0, dig = o.pose === 'dig', u = o.u || 0, dive = dig ? 0.55 + 0.25 * Math.sin(u * Math.PI * 6) : o.pose === 'reach' ? 0.75 * Math.sin(Math.min(1, u * 1.5) * Math.PI) : o.pose === 'push' ? 0.25 * Math.sin(u * Math.PI) : 0.02 * Math.sin(t * 1.7 + i), hop = o.pose === 'yes' ? Math.abs(Math.sin(t * 7 + i)) * 0.1 : o.go ? Math.abs(st) * 0.03 : 0, bend = dig ? 0.12 : 0;
  const hip = mat(o.x, o.y + 0.8 - bend + hop, o.z, 0, o.yaw, 0), top = on(hip, 0, 0, 0, dive, o.pose === 'push' ? 0.35 : 0, 0); put('cBody' + i, top); put('cHead' + i, on(top, 0, 0.57, 0.01, -dive * 0.7 + 0.04 * Math.sin(t * 1.1 + i), (o.look || 0.3 * Math.sin(t * 0.5 + i * 2)) * (dig ? 0 : 1), o.pose === 'no' ? 0.25 * Math.sin(t * 5) : 0));
  for (const s of [-1, 1]) { const a = Math.PI - s * st + (bend ? -0.5 : 0), k = seg(put, 'cLeg', hip, s * 0.1, -0.02, 0, a, 0, 0.38); const m = new THREE.Matrix4().multiplyMatrices(k, mat(0, 0, 0, bend ? 0.95 : o.go ? Math.max(0, s * st) * 1.1 : 0)); put('cShin', m); }
  let hand = null; for (const s of [-1, 1]) { let a = Math.PI + s * st * 0.8 - 0.1, b = -0.3, side = -s * 0.12; if (dig) { a = 2.2 - s * 0.35; b = -0.7; side = s * 0.12; } else if (o.pose === 'yes') { a = 0.35 + 0.2 * Math.sin(t * 12 + s); b = -0.2; side = -s * 0.35; } else if (o.pose === 'reach' && s < 0) { a = u < 0.55 ? 2.3 : 2.3 - (u - 0.55) / 0.45 * 1.7; b = -0.2; } else if (o.pose === 'push') { a = 1.6 - Math.sin(u * Math.PI) * 0.7; b = -0.25; } else if (o.pose === 'lamp' && s < 0) { a = 1.9; b = -0.6; } else if (o.pose === 'no') { a = 2.4; b = -1.7; side = s * 0.3; }
    const k = seg(put, 'cArm' + i, top, s * 0.2, 0.43, 0, a, side, 0.27), m = new THREE.Matrix4().multiplyMatrices(k, mat(0, 0, 0, b)); put('cFore', m); if (s < 0) hand = new THREE.Matrix4().multiplyMatrices(m, B.makeTranslation(0, 0.3, 0)); }
  return hand;
}
