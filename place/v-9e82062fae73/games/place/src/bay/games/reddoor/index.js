// THE ROULETTE BEFORE THE RED DOOR: a table on the pavement before a house whose door is wrong. The sums are rules.js; the table and the house table.js; the key machine reel.js; the croupier man.js; the hole in the house portal.js, the world behind it world.js and scenery.js; how it goes look.js. The wheel, the ball, the cloth and the chips are games/roulette-kit/.
// state: { last, seed, back, k } as the main roulette's, and while the door stands open door: { win, x, num, rest, back, pick, lead } (by chair): PICK seconds to choose a pointer: `move` 0 1 2 (core/keeper.js: late 'keep': the time runs on whoever has chosen), then `late` turns the wheel.
import { betOf, split, BETS } from '../roulette-kit/rules.js';
import { keysOf, owed, plain, settleDoor, secsOf, BALL, OPEN, PICK } from './rules.js';
const KEYS = Object.keys(BETS);
const over = (rng, state) => { const { pay, wheel } = settleDoor(rng, state.door), { door, ...rest } = state; return { pay, secs: secsOf(wheel, door.x), show: { wheel, win: door.win, x: door.x }, state: rest }; };
function pick(rng, v, state, seat) { const d = state.door; if (!d || !d.num[seat] || d.pick[seat] !== undefined || ![0, 1, 2].includes(v)) return null; d.pick[seat] = v; if (d.lead === null) d.lead = v; return { pay: {}, show: { pick: { ...d.pick }, x: d.x }, state, secs: 0, late: 'keep' }; }
function late(rng, state) { const d = state.door; for (const s in d.num) if (d.pick[s] === undefined) d.pick[s] = rng.int(3); if (d.lead === null) d.lead = d.pick[Object.keys(d.num)[0]]; return over(rng, state); }   // (his time is over: one by chance for who has said nothing, or has gone)
export default {
  id: 'reddoor', spot: 'reddoor', seats: 6, min: 1, max: 500, step: 1, stack: 1000, title: ['RULET PRED CRVENIM VRATIMA', 'RED DOOR ROULETTE'], what: ['rulet na ulici, s bonusom iza vrata', 'roulette in the street, with a bonus behind the door'],
  wait: 17, auto: true,
  okOn: (on) => typeof on === 'string' && on.length < 12 && split(on)[0] === 'a' && !!betOf(on),
  start: () => ({ last: [], seed: 1, back: 0, k: 1 }),
  roll(rng, bets, state) {
    const win = rng.int(37), keys = keysOf(rng), key = keys.find((q) => q[0] === win), s = state || {}, show = { win, keys, seed: s.seed || 1, back: s.back ? 1 : 0, k: s.k || 1 };
    const st = { last: [win, ...(s.last || [])].slice(0, 13), seed: 1 + rng.int(2 ** 31 - 2), back: s.back ? 0 : 1, k: 1 + rng.int(1e6) };
    if (!key) { const pay = {}; for (const b of bets) { const p = plain(b.on, b.n, win); if (p) pay[b.seat] = (pay[b.seat] || 0) + p; } return { pay, secs: BALL + 10.2, show, state: st }; }
    st.door = { win, x: key[1], ...owed(bets, win), pick: {}, lead: null }; const ask = Object.keys(st.door.num).map(Number);
    if (ask.length) return { pay: {}, secs: BALL + OPEN, late: PICK, show: { ...show, door: { x: key[1], ask } }, state: st };
    const R = over(rng, st); return { ...R, secs: BALL + OPEN + R.secs - 6, show: { ...show, door: { x: key[1], ask, wheel: R.show.wheel } } };
  },
  wheelLate: (s) => !!s.door,   // (for tools/pay.mjs)
  move: pick, actor: () => -1, open: (s) => !s.door, late,
  pilot: (s, rng) => (s.door && s.door.pick[0] === undefined ? rng.int(3) : null), bonus: (show) => !!show.door, bets: (rng) => 'a:' + rng.pick(KEYS),
  build: async (ctx) => (await import('./look.js')).build(ctx),
};
