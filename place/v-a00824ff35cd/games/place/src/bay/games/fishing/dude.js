// THE DUDE IN THE ROWING BOAT: comes round the island, drifts up to where you sit, bumps, stares, says one thing and is gone again. A joke of the town's, in no game and in no free spins; when he comes: core/visits.js, what he says: LINES there.
// An old man sits back in a small square boat (their 1 Jan: "i wish he looked more like this"). He does nothing at all: the boat glides by itself, only his head turns after you, before he says it and until he is out of sight. Then he pushes off with his one oar. Keep him that still, it is the joke.
// He is drawn with the slot's own pieces (look.js gives its hands for it: put, person, span), in the slot's metres: +z to the player, y 0 the pier's planks.
import * as THREE from 'three';
// his way: from behind the island, past its end, round behind the slot's back, out beside it and right up to whoever sits there (their 1 Jan: "should come near where you play"); he may cover nothing of the slot, its buttons end at x 2.9. x, z in the slot's metres. Another island: another first half
export const WAY = [[2.15, -27.4], [-2.96, -23.7], [-5.4, -17.7], [-4.72, -12.15], [-2.1, -7.95], [0.4, -6.1], [3.0, -4.7], [4.5, -3.0], [4.0, -0.8], [3.5, 1.6]];
export const SPEED = 4.2, TIMES = { LOOK: 1.1, SAY: 3.1, AFTER: 0.9 }, TURN = 1.1, NECK = 1.75;      // (how fast his head turns, and how far, rad)
const TAU = Math.PI * 2, wrap = (a) => a - TAU * Math.round(a / TAU), clamp = (v, m) => Math.max(-m, Math.min(m, v)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const HIPS = [0.42, 0.37, 0.06], HAND = [[0.22, 0.5, -0.43], [0.97, 0.43, 0.36]], FEET = [[-0.32, 0.12, -0.02], [-0.24, 0.12, -0.24]], OAR = [[0.38, 0.85, -0.24], [-0.2, -0.22, -0.92]], PUSH = 0.9;   // in his boat (its bow -x): he leans back across it, one arm out along the edge behind him, the other over the near edge with the oar under it
export function createDude({ put, person, span, SEA, player = [0, 1.6, 4.85], splash = () => {} }) {
  const curve = new THREE.CatmullRomCurve3(WAY.map(([x, z]) => V(x, 0, z))), long = curve.getLength(), END = curve.getPointAt(1), rest = Math.atan2(player[0] - END.x, player[2] - END.z) + Math.PI / 2 - 0.65, P = V(), T = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = V(1, 1, 1), mouth = V(), a = V(), b = V();
  const D = { phase: '', line: 0, s: 0, v: 0, t: 0, h: 0, look: 0, wake: 0, bump: 0, fast: 1, said: null }, B = { p: V(), yaw: 0, lean: -0.16, twist: 0, hp: 0.1, hy: 0, hand: [V(), V()], foot: [V(), V()] }, WEAR = { body: 'dcoat', head: 'dface', arm: 'darm', fore: 'dhand', thigh: 'dthigh', shin: 'dshin' };
  const at = (v, [x, y, z]) => v.set(x, y, z).applyMatrix4(M), head = () => mouth;
  // which way the boat points at s: along the way, and at its end broadside on to the player
  const course = (s) => { curve.getTangentAt(Math.min(1, Math.max(0, s / long)), T); const h = Math.atan2(T.x, T.z), u = Math.max(0, 1 - (long - s) / 4); return h + wrap(rest - h) * u * u * (3 - 2 * u); };
  return {
    D, head, get here() { return !!D.phase; }, long,
    come(line, said) { if (D.phase) return; Object.assign(D, { phase: 'in', line, said, s: 0, v: SPEED, t: 0, look: 0, wake: 0, bump: 0, fast: 1, h: course(0) }); },
    away() { if (D.phase && D.phase !== 'out') { D.phase = 'out'; D.t = PUSH / 2; D.fast = 2; } },       // (three bells: somebody else's turn, and that one's boat needs the water)
    gone() { D.phase = ''; },
    frame(dt, t) {
      if (!D.phase) return false; D.t += dt;
      if (D.phase === 'in') { D.v = Math.min(SPEED, 0.45 + Math.sqrt(2 * 2.2 * Math.max(0, long - D.s))); D.s += D.v * dt; if (D.s >= long - 0.03) { D.s = long; D.v = 0; D.phase = 'say'; D.t = 0; D.bump = 1; } }
      else if (D.phase === 'say') { D.v = 0; if (D.said && D.t > TIMES.LOOK) { const f = D.said; D.said = null; f(D.line, TIMES.SAY); } if (D.t > TIMES.LOOK + TIMES.SAY + TIMES.AFTER) { D.phase = 'out'; D.t = 0; } }
      else { if (D.t > PUSH / 2) D.v += (-SPEED * 1.1 * D.fast - D.v) * (1 - Math.exp(-dt * 0.9)); D.s += D.v * dt; if (D.s <= 0) { D.phase = ''; return false; } }      // (back the way he came, the same way round: the boat has no front, and so he need not take his eyes off you)
      D.h += clamp(wrap(course(D.s) - D.h), dt * 2.2); curve.getPointAt(Math.min(1, D.s / long), P); P.y = SEA + Math.sin(t * 1.4) * 0.02; D.bump *= Math.exp(-dt * 2.2); const knock = D.bump * Math.sin(D.t * 9), push = D.phase === 'out' && D.t < PUSH ? Math.sin(Math.PI * D.t / PUSH) : 0;
      M.compose(P, Q.setFromEuler(E.set(Math.sin(t * 1.1) * 0.03, D.h + Math.PI / 2, Math.sin(t * 0.9) * 0.02 + knock * 0.07, 'YXZ')), one); put('dboat', M); span('oar', at(a, [OAR[0][0] - push * 0.1, OAR[0][1], OAR[0][2] - push * 0.12]).clone(), at(b, [OAR[1][0] - push * 0.55, OAR[1][1], OAR[1][2] - push * 0.1]).clone());      // (one shove against the piles)
      D.wake += Math.abs(D.v) * dt; if (D.wake > 0.9) { D.wake = 0; at(b, [D.v > 0 ? -1.05 : 1.05, 0, 0]); splash(b.x, SEA, b.z); }
      // he: sits across it, his front to the near side; his head comes round slowly and stays on the player
      B.yaw = D.h - Math.PI / 2; at(B.p, HIPS); D.look += clamp(clamp(wrap(Math.atan2(player[0] - P.x, player[2] - P.z) - B.yaw), NECK) - D.look, dt * TURN); B.twist = clamp(D.look, 0.3); B.hy = D.look - B.twist;
      for (const i of [0, 1]) { at(B.hand[i], HAND[i]); at(B.foot[i], FEET[i]); } at(B.hand[0], [HAND[0][0] - push * 0.14, HAND[0][1], HAND[0][2] - push * 0.03]);
      person(WEAR, B); mouth.set(B.p.x, B.p.y + 1.02, B.p.z); return true;
    },
  };
}
