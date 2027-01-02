// SOMETHING SMALL HITS SOMEBODY, something small is about to be thrown, something small rings on the floor (drops/throw.js, 2 Jan): what a body does of it. Any body gait.js moves, standing or sitting: it reads b.jab, b.attn and b.cock and nothing else is changed.
//   jab(b, part, from)   part: MEETS.FACE | NAPE | BODY, from { x, z }: who threw it. His head snaps back (or down), he howls, then he looks for who it was. Hit again at once he does less: nobody is nailed to the floor by coins
//   attend(b, to, k, dt) his eyes go to { x, z } for now (null: back again), as far as a neck turns; k 2: it is meant for him, and he draws back a little
//   sore(b, a, i, g, rt) the other hand to where it got him; hit again and again he holds his forearm before his face
//   aloft(b, a, i, g, rt) the right arm up with a coin in it, and the throw itself (gait.js asks)
import { Matrix4 } from 'three';
import { MEETS } from '../drops/throw.js';
const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
const _rt = new Matrix4();
export const JAB = { FACE: 1.9, BODY: 1.6, AGAIN: 0.9 };   // s it goes on; s within which another one counts for less
export function jab(b, part, from) {
  const was = b.jab, soon = was && was.t < JAB.AGAIN, face = part !== MEETS.BODY, yaw = b.yaw + (b.look || 0), a = from ? wrap(Math.atan2(from.x - b.x, from.z - b.z) - yaw) : 0; if (soon && was.k < 0.5 && was.t < 0.25) return;
  b.jab = { t: 0, n: soon ? (was.n || 1) + 1 : 1, part, a, from, side: a >= 0 ? 1 : -1, k: soon ? Math.max(0.4, was.k * 0.7) : 1, all: face ? JAB.FACE : JAB.BODY }; if (b.mine) return;
  b.mood = face ? { t: 0.42, mouth: 'howl', lift: 1, brow: -0.3 } : { t: 0.5, mouth: 'o', lift: 0.9 }; b.jab.cross = face;
}
export function attend(b, to, k, dt) {
  let y = 0, want = 0; if (to) { const a = wrap(Math.atan2(to.x - b.x, to.z - b.z) - b.yaw); if (Math.abs(a) < 2.5) { y = clamp(a, -1.15, 1.15); want = 1; } } const A = b.attn || (b.attn = { y: 0, w: 0, back: 0, t: 0 }), q = 1 - Math.exp(-dt * 7);
  A.t = 0; if (want) A.y += (y - A.y) * (A.w < 0.05 ? 1 : q); A.w += (want - A.w) * q; A.back += ((k > 1 ? 1 : 0) - A.back) * (1 - Math.exp(-dt * 9)); if (k > 1 && (!b.mood || b.mood.t < 0.1)) b.mood = { t: 0.25, mouth: 'o', lift: 1 };
}
export function jabPose(b, p, dt) {
  const A = b.attn; if (A && (A.t += dt) > 0.3) { const q = Math.exp(-dt * 5); A.w *= q; A.back *= q; if (A.w < 0.01) b.attn = null; }   // (nobody tells him any more: by himself he looks where he looked before)
  if (A && A.w > 0.01) { const w = ease(A.w); p.hYaw += (A.y - p.hYaw) * w * 0.92; p.hRoll *= 1 - w * 0.5; if (A.back > 0.01) { p.lean -= 0.1 * A.back; p.hPitch -= 0.06 * A.back; } }
  if (b.cock > 0.01 && !(b.sg && b.sg.g === 'hurl')) { const k = ease(b.cock); p.twist -= (b.mine ? 0.12 : 0.42) * k; p.hYaw += (b.mine ? 0.1 : 0.34) * k; p.lean -= 0.07 * k; }
  if (b.sg && b.sg.g === 'hurl') { const t = b.sg.t, w = t < 0.1 ? mix(-1, 1, ease(t / 0.1)) : 1 - ease((t - 0.1) / 0.36); p.twist += (b.mine ? 0.12 : 0.44) * w; p.hYaw -= (b.mine ? 0.08 : 0.34) * w; p.lean += 0.14 * Math.sin(PI * clamp(t / 0.42, 0, 1)) * (b.mine ? 0.4 : 1); }
  const J = b.jab; if (!J) return; J.t += dt; if (J.t > J.all) { b.jab = null; return; } const u = J.t, m = b.mine ? 0.25 : 1, h = (u < 0.045 ? u / 0.045 : Math.exp(-(u - 0.045) * 6.5)) * J.k * m, seek = ease((u - 0.34) / 0.25) * (1 - ease((u - J.all + 0.4) / 0.4)) * (b.mine ? 0 : 1);
  if (J.part === MEETS.FACE) { p.hPitch -= 0.62 * h; p.hYaw -= J.side * 0.3 * h; p.hRoll += J.side * 0.28 * h; p.lean -= 0.1 * h; p.shrugL += 0.04 * h; p.shrugR += 0.04 * h; }
  else if (J.part === MEETS.NAPE) { p.hPitch += 0.5 * h; p.hRoll += J.side * 0.18 * h; p.lean += 0.08 * h; const d = ease(u / 0.08) * (1 - ease((u - 0.5) / 0.3)) * m; p.shrugL += 0.075 * d; p.shrugR += 0.075 * d; p.hPitch += 0.2 * d; }
  else { const d = ease(u / 0.1) * (1 - ease((u - 0.42) / 0.2)) * m; p.twist -= J.side * 0.3 * h; p.lean += 0.15 * h; p.side -= J.side * 0.08 * h; p.hPitch += 0.42 * d; }   // (he looks down at where it got him)
  if (seek > 0) { const y = clamp(wrap(J.from ? Math.atan2(J.from.x - b.x, J.from.z - b.z) - b.yaw : J.a), -1.5, 1.5); p.hYaw += (clamp(y, -1.2, 1.2) + 0.13 * Math.sin((u - 0.75) * 15) * ease((u - 0.75) / 0.1) * (1 - ease((u - 1.35) / 0.2)) - p.hYaw) * seek * 0.95; p.hPitch += 0.07 * seek; p.twist += clamp(y, -1, 1) * 0.3 * seek; if (!b.mood || b.mood.t < 0.05) b.mood = { t: 0.15, mouth: J.cross ? 'snarl' : 'pressed', lift: 0, brow: 1 }; }
}
// (left hand, out of nobody's way; never his own picture's, never a hand that holds something)
export function sore(b, a, i, g, rt) {
  const J = b.jab; if (!J || i !== 0 || b.mine || b.hold || b.load) return undefined; const u = J.t, r = b.B.headR, hc = b.k.hc, put = (x, y, z, Z, Y, pole) => { g.on = 1; g.shape = 'open'; g.fast = u < 0.35 ? 1 : 0; g.W.set(x, 0, z).applyMatrix4(rt).add(hc); g.W.y = hc.y + y; g.Z.set(...Z).applyMatrix4(rt).normalize(); g.Y.set(...Y).applyMatrix4(rt).normalize(); g.pole.set(...pole).applyMatrix4(rt); return g; };
  if (J.n > 1 && J.part !== MEETS.BODY && u < 1.1) return put(-r * 0.15, r * 0.25, r + 0.2, [-1, 0.35, 0.1], [0, 0.2, 1], [0.7, -0.9, 0.3]);
  if (u < 0.12 || u > 1.05) return undefined; const rub = 0.014 * Math.sin(u * 19);
  if (J.part === MEETS.NAPE) return put(r * 0.75, -r * 0.35 + rub, -r * 0.95, [-0.85, 0.45, -0.1], [-0.1, 0.1, -1], [1, 0.1, -0.2]);
  if (J.part === MEETS.FACE) return put(r * 0.95, -r * 0.55 + rub, r * 0.75, [-0.35, 0.9, 0.1], [0.5, 0, 0.9], [0.9, -0.8, 0.2]);
  return undefined;
}
// the hand: behind his head and out to the side, for everybody to see; before his own eyes up at the right edge of the picture. Then it goes forward, opens, and hangs again
export function aloft(b, a, i, g, rt) {
  const hurl = b.sg && b.sg.g === 'hurl' ? b.sg.t : -1; if (hurl < 0 && !(b.cock > 0.02)) return undefined; if (i === 0) return undefined; if (hurl > 0.34) return null;
  if (b.mine && b.look) { _rt.makeRotationY(b.yaw + b.look); rt = _rt; }   /* (his own hand goes with his look, not with his feet: they turn later) */ const me = b.mine, r = b.B.headR, hc = b.k.hc, n = Math.sin(b.nod), c = Math.cos(b.nod), k = hurl < 0 ? 0 : ease(hurl / 0.11), put = (x, y, z, Z, Y) => { g.on = 1; if (me) { const turn = (q) => [q[0], q[1] * c - q[2] * n, q[1] * n + q[2] * c]; [x, y, z] = turn([x, y, z]); Z = turn(Z); Y = turn(Y); } g.W.set(x, 0, z).applyMatrix4(rt).add(hc); g.W.y = hc.y + y; g.Z.set(...Z).applyMatrix4(rt).normalize(); g.Y.set(...Y).applyMatrix4(rt).normalize(); return g; };
  g.fast = hurl >= 0 ? 1 : 0; g.shape = k < 0.6 ? 'novcic' : 'open'; if (me) { const s = 0.006 * Math.sin(b.T * 2.1); put(mix(-0.24, -0.1, k), mix(-0.19, -0.13, k) + s, mix(0.42, 0.56, k), [mix(0.05, 0.1, k), mix(1, 0.25, k), mix(0.05, 1, k)], [mix(0.55, -0.2, k), mix(0.1, 1, k), mix(-0.8, -0.3, k)]); g.pole.set(-0.8, -0.7, -0.3).applyMatrix4(rt); return g; }
  put(mix(-(b.B.shW + 0.2), -0.1, k), mix(r * 1.0, r * 0.1, k), mix(-0.1, 0.52, k), [mix(0.12, 0.1, k), mix(1, 0.15, k), mix(-0.25, 1, k)], [mix(0.4, -0.3, k), mix(0.15, 1, k), mix(-1, -0.1, k)]); g.pole.set(-1, mix(-0.15, -0.6, k), mix(-0.25, -0.1, k)).applyMatrix4(rt); return g;
}
