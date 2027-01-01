// THE CROUPIER of the red door: the casino's dealer (cards-kit/dealer.js), here on his feet: he pushes the wheel, throws the ball, turns to the key machine and pulls its lever, rakes; when the door opens he runs in, rides a rubber duck over the water, grows as a toy does and dances before the wheel (`dance`). The other two roulettes' croupiers are made here too.
import * as THREE from 'three';
import { createDealer, STAND } from '../cards-kit/dealer.js';
import { TOP } from './table.js';
export const HOME = [-0.74, 0, -1.3];
export async function createMan(group, stage, role = 'reddoor', { home: HOME_ = HOME, top = TOP, bend = 0.72, side = 1 } = {}) {
  const at = new THREE.Group(), inn = new THREE.Group(), out = new THREE.Matrix4(), v = new THREE.Vector3(), own = { at: new THREE.Vector3(), dir: new THREE.Vector3() }; at.add(inn); inn.position.z = -STAND; group.add(at); const D = await createDealer(inn, { role, lamp: [0.2, 0.15, 0.13], top, far: 0.62, bend, rests: { 1: [0.2, top + 0.07, -0.1], [-1]: [-0.2, top + 0.07, -0.1] } });
  const M = { D, at, yaw: 0, home: true, hands: null,
    put(x, y, z, yaw = M.yaw) { at.position.set(x, y, z); at.rotation.y = M.yaw = yaw; }, in(parent) { if (at.parent !== parent) parent.add(at); },
    // a hand to a place in the parent's metres
    to(side, x, y, z, secs, arc = 0.04) { at.updateMatrix(); inn.updateMatrix(); out.multiplyMatrices(at.matrix, inn.matrix).invert(); v.set(x, y, z).applyMatrix4(out); D.go(side, v.x, v.y, v.z, secs, arc); return stage.wait(secs); },
    hold(side) { D.H[side].idle = -1e9; }, free() { for (const s of [1, -1]) D.H[s].idle = 1; }, look(x, y, z) { at.updateMatrix(); inn.updateMatrix(); out.multiplyMatrices(at.matrix, inn.matrix).invert(); v.set(x, y, z).applyMatrix4(out); D.look(v.x, v.y, Math.max(v.z, STAND + 0.1)); },
    // the rake (roulette-kit/rake.js): a fist round it, g: { at, dir } in the table's metres; reach: the hand goes there first
    hand(g) { const h = D.H[side]; if (!g || D.down) { if (h.grip) { h.grip = null; h.idle = 0; } return; } at.updateMatrix(); inn.updateMatrix(); out.multiplyMatrices(at.matrix, inn.matrix).invert(); own.at.copy(g.at).applyMatrix4(out); own.dir.copy(g.dir).transformDirection(out); h.to = null; h.grip = own; },
    reach(g, secs) { return M.to(side, g.at.x, g.at.y, g.at.z, secs, 0); }, x: () => at.position.x, get z() { return HOME_[2]; }, go(x) { at.position.x = x; }, side,
    // he dances: k 0 stops, 1 as somebody who must keep the house warm, 2 as if it were his money. Where he stood is where he is again
    dance(k) { if (k && !M.dk) { M.spot = [at.position.x, at.position.y, at.position.z, M.yaw]; M.beat = 0; } if (!k && M.dk) { D.step = null; for (const s of [1, -1]) { D.H[s].loose = false; D.H[s].idle = 1; } if (M.spot) M.put(...M.spot); at.rotation.z = 0; M.spot = null; } M.dk = k; }, size(s) { at.scale.setScalar(s); },
    legs(k) { D.legs(k); }, reset() { M.in(group); M.dance(0); M.size(1); M.hand(null); M.put(...HOME_, 0); M.legs(0); D.rush(); M.free(); D.look(0, top, 0.2); }, frame(dt, near) { if (M.dk) jig(dt); D.near = near; D.frame(dt); }, dispose() { D.dispose(); at.removeFromParent(); } };
  // eight dances of two bars, one after another, on the beat (two a second, wild two and a half). His hands: [x, y, z] from the middle of his chest, his legs: [thigh, knee, out]
  const step = { l: [0, 0, 0], r: [0, 0, 0], sway: 0, twist: 0, bow: 0 }, now = { l: [0, 0, 0], r: [0, 0, 0], L: [0.3, 0, 0.1], R: [-0.3, 0, 0.1], sway: 0, twist: 0, bow: 0, y: 0, yaw: 0, x: 0, tilt: 0 };
  const DANCES = [
    (b, s, h) => ({ L: s > 0 ? [0.3, 0.62, 0.12] : [0.42, -0.18, 0.2], R: s > 0 ? [-0.42, -0.18, 0.2] : [-0.3, 0.62, 0.12], l: s > 0 ? [0.1, 0.5] : [0, 0.15], r: s > 0 ? [0, 0.15] : [0.1, 0.5], sway: 0.2 * s, y: 0.05 * h, x: 0.14 * s }),   // points at the sky, hip out
    (b, s, h) => ({ L: [0.3, s > 0 ? 0.25 : -0.12, s > 0 ? 0.42 : -0.05], R: [-0.3, s > 0 ? -0.12 : 0.25, s > 0 ? -0.05 : 0.42], l: s > 0 ? [-0.5, 0.9] : [1.35, 1.5], r: s > 0 ? [1.35, 1.5] : [-0.5, 0.9], y: 0.09 * h, bow: 0.12 }),   // runs on the spot, knees up
    (b, s, h) => ({ L: s > 0 ? [0.42, 0.55, 0] : [0.55, 0.02, 0.05], R: s > 0 ? [-0.42, 0.55, 0] : [-0.55, 0.02, 0.05], l: s > 0 ? [0, 0.1, 0.5] : [0.25, 0.5, 0.05], r: s > 0 ? [0, 0.1, 0.5] : [0.25, 0.5, 0.05], y: s > 0 ? 0.2 * h : 0 }),   // star jumps
    (b, s) => ({ L: [0.25 + 0.12 * Math.sin(b * 6.28), 0.12, 0.34], R: [-0.25 + 0.12 * Math.sin(b * 6.28), 0.12, 0.34], l: [0.7, 1.25, 0.28], r: [0.7, 1.25, 0.28], twist: 0.6 * s, sway: -0.12 * s, y: -0.2 }),   // the twist, low
    (b) => ({ L: [0.56, 0.12 + 0.16 * Math.sin(b * 6.28), 0.05], R: [-0.56, 0.12 - 0.16 * Math.sin(b * 6.28), 0.05], l: [0.5, 0.9], r: [0, 0.1], yaw: b * Math.PI / 2, y: 0.05 * Math.abs(Math.sin(b * 3.14)) }),   // round and round, arms out
    (b, s, h) => ({ L: [0.44, s > 0 ? 0.12 : -0.1, -0.05], R: [-0.44, s > 0 ? 0.12 : -0.1, -0.05], l: [0.45, 0.95, 0.4], r: [0.45, 0.95, 0.4], bow: 0.28, y: -0.1 + 0.05 * h, x: 0.1 * (Math.floor(b / 2) % 2 ? 1 : -1) }),   // the hen
    (b, s, h) => ({ L: [0.3 + 0.3 * Math.cos(b * 3.14), 0.25 + 0.36 * Math.sin(b * 3.14), 0.2], R: [-0.3 + 0.3 * Math.cos(b * 3.14), 0.25 + 0.36 * Math.sin(b * 3.14), 0.2], l: s > 0 ? [0, 0.1, 0.35] : [0.2, 0.4], r: s > 0 ? [0.2, 0.4] : [0, 0.1, 0.35], sway: 0.24 * s, x: 0.22 * s, y: 0.04 * h }),   // both arms round like a mill
    (b, s, h) => ({ L: s > 0 ? [0.12, 0.1, 0.4] : [0.5, 0.35, 0.1], R: s > 0 ? [-0.5, 0.35, 0.1] : [-0.12, 0.1, 0.4], l: s > 0 ? [1.25, 0.25] : [0, 0.12], r: s > 0 ? [0, 0.12] : [1.25, 0.25], twist: 0.35 * s, y: 0.07 * h, bow: -0.12 }) ];   // kicks as high as he can
  function jig(dt) { const wild = M.dk > 1; M.beat += dt * (wild ? 2.7 : 2.05); const b = M.beat, n = Math.floor(b), s = n % 2 ? -1 : 1, h = Math.sin(Math.PI * (b % 1)), P = DANCES[(wild ? [2, 4, 7, 1, 2, 6] : [0, 1, 3, 5, 6, 2, 7, 4])[Math.floor(n / 4) % (wild ? 6 : 8)]](b % 4, s, h), k = 1 - Math.exp(-dt * 17);
    for (const q of ['L', 'R', 'l', 'r']) for (let i = 0; i < 3; i++) now[q][i] += ((P[q][i] || 0) - now[q][i]) * k; for (const q of ['sway', 'twist', 'bow', 'x']) now[q] += ((P[q] || 0) - now[q]) * k; now.y += ((P.y || 0) - now.y) * Math.min(1, k * 1.8); now.yaw = P.yaw || 0;
    for (const q of ['l', 'r']) for (let i = 0; i < 3; i++) step[q][i] = now[q][i]; step.sway = now.sway; step.twist = now.twist; step.bow = now.bow; D.step = step; const sc = at.scale.x, [X, Y, Z, yaw] = M.spot, foot = Math.min(...['l', 'r'].map((q) => 0.44 * (1 - Math.cos(now[q][0])) + 0.44 * (1 - Math.cos(now[q][1] - now[q][0])))), up = Math.max(0, now.y) * (wild ? 2 : 1.5);
    at.position.set(X + now.x * sc, Y + (up - foot) * sc, Z); at.rotation.y = yaw + now.yaw;   // (his lower foot is on the floor, but for a jump)
    const T = D.body.J[1], cy = T[1] + 0.3; for (const [q, side_] of [['L', 1], ['R', -1]]) { const H = D.H[side_]; H.loose = true; H.to = null; H.hold = null; H.at.set(now[q][0] + now.sway * -0.6, cy + now[q][1], STAND + 0.04 + now[q][2]); } D.look(now.x, 1.7, 3); }
  M.reset(); return M;
}
