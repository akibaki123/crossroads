// THE FIRE HEARD (his 31 Dec 21:47: "cozy room could use a cozy sound of crackling fire we already have fireplace"): what goes on, a low breath of flame with small ticks in it (`hearth`, a loop that drifts in speed so that it never comes round
// the same), and over it a log that pops now and then, never at even times, now and then a few close together (`log`). Both made here (sound/made/recipes.js) and standing in the hearth: loud beside it, soft across the room, all but gone behind the shut bookcase.
import { made } from '../../sound/made/player.js';
// s till the next pop: mostly one to three seconds, sometimes seven. R: () => 0..1
export const wait = (R) => (R() < 0.22 ? 0.07 + 0.22 * R() : 0.4 - 1.9 * Math.log(1 - 0.96 * R()));
// how big a pop: mostly small
export const big = (R) => 0.16 + 0.84 * R() ** 2.4;
export function crackle(kit, x, z, R = Math.random) {
  const K = made(kit.snd), r = kit.room, c = Math.cos(r.yaw), s = Math.sin(r.yaw), at = { x: r.x + x * c + z * s, z: r.z - x * s + z * c }, loop = K.run('hearth'); let T = 0, next = 0.6, warm = false;
  return { at, frame(dt) { if (!K.on) return; if (!warm) warm = K.ahead('hearth', 'log'); T += dt; loop.set(null, { ...at, k: 1, rate: 0.985 + 0.045 * Math.sin(T * 0.071) * Math.sin(T * 0.193 + 1) }); if ((next -= dt) <= 0) { next = wait(R); K.play('log', { ...at, k: big(R), rate: 0.86 + 0.34 * R() }); } } };
}
