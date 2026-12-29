// THE FIREBALL ROULETTE, on the ledge under the volcano's mouth. The sums are rules.js; the table table.js; the 149 rings on the sea rings.js; the fire and the ball in the air fire.js; how it goes look.js. The wheel, the ball, the cloth, the chips and his hand are games/roulette-kit/.
// state: { last, seed, back, k } as the main roulette's. show: { win, fires: [[number, x], ...], shot: { x, path, prize } | null }: whenever the ball lies on a burning number the volcano fires, whoever had it
import { betOf, split, BETS } from '../roulette-kit/rules.js';
import { firesOf, shotOf, settle, shotSecs, BALL, PAID } from './rules.js';
const KEYS = Object.keys(BETS);
export default {
  id: 'fireball', spot: 'fireball', seats: 5, min: 1, max: 500, step: 1, stack: 500, title: ['VATRENI RULET', 'FIREBALL ROULETTE'], what: ['rulet pod vulkanom, brojevi koji gore plaćaju više', 'roulette under the volcano, burning numbers pay more'], wait: 15, auto: true,
  big: (M, now) => !!(M.last && M.last.shot) && now < M.until,             // (the shot is seen from everywhere: acted out wherever one looks, main.js awaken)
  okOn: (on) => typeof on === 'string' && on.length < 12 && split(on)[0] === 'a' && !!betOf(on),
  start: () => ({ last: [], seed: 1, back: 0, k: 1 }),
  roll(rng, bets, state) {
    const win = rng.int(37), fires = firesOf(rng), f = fires.find((q) => q[0] === win), shot = f ? shotOf(rng, f[1]) : null, s = state || {};
    return { pay: settle(bets, win, shot), secs: BALL + (shot ? shotSecs(shot.path) : 0) + PAID, show: { win, fires, shot, seed: s.seed || 1, back: s.back ? 1 : 0, k: s.k || 1 }, state: { last: [win, ...(s.last || [])].slice(0, 13), seed: 1 + rng.int(2 ** 31 - 2), back: s.back ? 0 : 1, k: 1 + rng.int(1e6) } };
  },
  bonus: (show) => !!show.shot, bets: (rng) => 'a:' + rng.pick(KEYS),
  build: async (ctx) => (await import('./look.js')).build(ctx),
};
