// The twelve as bots (SPEC.md section 8). A bot only sends intents through the same path as a person
// (engine.act), and only ones the engine's own check() passes, so it never plays a wrong card and
// never accuses wrongly. It reads its own hand and what the whole table saw or heard (who forgot
// POSLEDNJA KARTA is heard by everyone); never another hand's faces.
//
//   const bots = createBots(game, { seats: [1, 2, 3], seed })
//   bots.tick(now) -> [{ seat, intent }]   what the bots do now (the caller hands each to engine.act)
//   bots.nextTime() -> host seconds of the next thing a bot will do (null: nothing planned)
//   bots.setSeats([..])                    which seats the bots play (a friend joins, a friend leaves)
//
// Where a bot puts a card on the pile comes from its own fixed sloppiness (seeded, the same every time
// for the same card and moment), never from a fresh random roll.
import { idsForBot } from './view/shared-layout.js';
import { bodyOf, tableR, CLOTH_Y, homes } from './things/table.js';   // (the table-life round: where a bot's hand is over the even table)
import { PACE } from './pace.js';
import { SOUSE } from './drunk.js';
import { check, catchable, forgotLast, topCard, identical, cardName, cardValue, mulberry, lockedIds, TIMES, SUITS, BEER, PHONE, DRINK, drunkNow, thingIds } from './engine.js';
import { TEXT_BACK } from './gimmick-lines.js';   // (the phone round: a bot's rude answer to a text)

// THE BOTS' TIMING, all in this one table (the director, 17 Dec: "bots play too fast to follow").
// His calls of 17 Dec: every one about a third longer (01:09), then 2 s slower still (02:40: "add 2
// seconds to all bot actions"; SPEC.md section 8).
// think: a normal turn, counted from the moment the turn became his (the last card landed): 4.0 to
// 6.2 s, Laki fastest, Baja and Deda slowest, never under 4.0; afterDraw: after drawing his 1 card on a
// normal turn, before he plays or passes (3.1 to 4.0 s); jump: seconds after it could (2.9 to 4.7);
// prehold: how often it takes a card out of its fan early when a jump-in or an answer is coming (shown to
// everyone after 2 s; Gary, Kevin and Chad more, Doris and Karen never); carry: seconds from deciding to the card touching the pile (the swipe: 0.45 to 0.7; the engine judges
// the play only when it lands); draw: seconds before each next grab of a penalty (1.7 to 3.0; the first grab waits FIRST_GRAB_EXTRA
// more: 2.7 to 4.0);
// accuse: how late after a missed POSLEDNJA KARTA (3.1 to 5.3); half: waits until the one drawing has
// taken about half before jumping in; aggro: how willing to throw a 7 or joker at someone (0..1);
// taunty: how often it mocks; slop: how far from the heap's middle its cards land (m); spin: how
// crooked (rad); sloppyAce: puts an ace down alone and adds its partner 4 to 6 s later; staller:
// draws penalties at the last moment.
export const BOT_NUMBERS = {
  zoki:  { prehold: 0.55, carry: 0.50, jump: [2.9, 3.41], draw: [1.7, 2.09], think: [4.12, 4.86], afterDraw: [3.23, 3.61], accuse: [3.1, 3.62], half: false, aggro: 0.9,  taunty: 0.6,  slop: 0.050, spin: 0.50 },
  mica:  { prehold: 0.00, carry: 0.60, jump: [3.41, 4.19], draw: [1.96, 2.48], think: [4.61, 5.47], afterDraw: [3.36, 3.74], accuse: [3.1, 3.75], half: true,  aggro: 1.0,  taunty: 0.8,  slop: 0.020, spin: 0.15 },
  gaga:  { prehold: 0.55, carry: 0.50, jump: [2.9, 3.54], draw: [1.83, 2.35], think: [4.12, 4.73], afterDraw: [3.1, 3.49], accuse: [3.36, 4.14], half: false, aggro: 0.85, taunty: 0.9,  slop: 0.060, spin: 0.90 },
  baja:  { prehold: 0.33, carry: 0.70, jump: [3.93, 4.7], draw: [2.35, 3.0], think: [5.47, 6.2], afterDraw: [3.61, 4.0], accuse: [4.39, 5.3], half: true,  aggro: 0.5,  taunty: 0.3,  slop: 0.040, spin: 0.30, staller: true },
  cica:  { prehold: 0.00, carry: 0.65, jump: [3.29, 3.93], draw: [2.09, 2.61], think: [4.86, 5.71], afterDraw: [3.36, 3.74], accuse: [3.23, 3.88], half: true,  aggro: 0.6,  taunty: 0.5,  slop: 0.008, spin: 0.03 },
  laki:  { prehold: 0.60, carry: 0.45, jump: [2.9, 3.16], draw: [1.7, 1.96], think: [4.0, 4.49], afterDraw: [3.1, 3.36], accuse: [3.1, 3.36], half: false, aggro: 0.8,  taunty: 0.7,  slop: 0.070, spin: 0.80, sloppyAce: true },
  profa: { prehold: 0.33, carry: 0.65, jump: [3.41, 4.06], draw: [2.22, 2.74], think: [5.1, 5.96], afterDraw: [3.49, 3.87], accuse: [3.1, 3.49], half: true,  aggro: 0.55, taunty: 0.5,  slop: 0.015, spin: 0.08 },
  kum:   { prehold: 0.33, carry: 0.55, jump: [3.03, 3.67], draw: [1.83, 2.35], think: [4.49, 5.34], afterDraw: [3.23, 3.61], accuse: [3.36, 4.39], half: false, aggro: 0.75, taunty: 0.85, slop: 0.050, spin: 0.40 },
  seka:  { prehold: 0.33, carry: 0.60, jump: [3.54, 4.44], draw: [2.35, 3.0], think: [4.98, 5.83], afterDraw: [3.36, 3.87], accuse: [3.62, 4.65], half: true,  aggro: 0.65, taunty: 0.4,  slop: 0.030, spin: 0.20 },
  deda:  { prehold: 0.33, carry: 0.70, jump: [4.06, 4.7], draw: [2.48, 3.0], think: [5.47, 6.2], afterDraw: [3.61, 4.0], accuse: [4.65, 5.3], half: false, aggro: 0.5,  taunty: 0.5,  slop: 0.060, spin: 0.50, sloppyAce: true },
  zile:  { prehold: 0.33, carry: 0.50, jump: [2.9, 3.41], draw: [1.83, 2.22], think: [4.24, 4.98], afterDraw: [3.23, 3.61], accuse: [3.36, 4.01], half: false, aggro: 0.95, taunty: 0.75, slop: 0.050, spin: 0.60 },
  sef:   { prehold: 0.33, carry: 0.55, jump: [3.16, 3.8], draw: [1.96, 2.48], think: [4.73, 5.59], afterDraw: [3.36, 3.74], accuse: [3.23, 4.01], half: true,  aggro: 0.7,  taunty: 0.8,  slop: 0.035, spin: 0.35 },
};
export const CAST_IDS = Object.keys(BOT_NUMBERS);
const FORGET = 1 / 6;
const SAY_AFTER = 1 / 3;            // of the times it remembers, how often it says it just after its card lands (the 2 s grace)
const SAY_AFTER_T = [0.35, 1.4];    // how long after the landing
const SLOPPY_BARE_ACE = 0.25; // how often a sloppy bot, on a turn where it could, commits to an ace with no cover
// the moments every bot shares
export const BOT_TIMES = {
  MIN_THINK: 4.0,          // a normal bot turn is never quicker than this
  FIRST_GRAB_EXTRA: 1,     // the first grab of a penalty waits this much more than each next one
  ACE_PARTNER_SLOPPY: [4, 6], // the sloppy ones: an open ace waits this long for its partner
  ACE_PARTNER: [2.4, 2.8], // the rest, when they do leave one open
  PICK: [2.7, 3.5],        // picking the symbol (of the time allowed)
  STALL: [0.45, 0.6],       // the staller: this share of the time allowed before each grab
  TAUNT_BACK: [2.8, 3.9],  // answering a taunt
  TAUNT: [2.5, 4.0],       // mocking someone who just ate cards
  POINT_FOR: 2.2,          // how long a bot keeps pointing at whoever it taunted or accused
  PROP_FIRST: [12, 50],    // the first stupid thing a bot does with a prop on the table (17 Dec: gimmicks), from the start of the round
  PROP_EVERY: [45, 110],   // and every so often after that (divided by 0.6 + its taunty: the mouthy ones do more)
  PROP_BACK: [2.2, 3.6],   // flicking a seed back at whoever flicked one at it
  SELECT: 0.45,            // two or more cards: they stand raised in its fan this long before the hand goes for them (readable from the other seats)
};
// turning a card round to the table (the flip round): the odds per card landed (times the bot's taunty + 0.5), and
// how long it stays turned (s). THREAT: a 7, joker or 2 of diamonds while the next player holds 3 or fewer; PLAY: the
// card it is about to play on its own turn; ANY: a 7, joker or 2 of diamonds for no reason
export const FLIP = { THREAT: 0.006, PLAY: 0.0025, ANY: 0.0005, FOR: [2.6, 4.6] };
// what a bot does with the props, and how often (sum 10): the beer, the seeds, the chips, the blunt, the phone
// the props' own random stream, apart from the brain's (the gimmicks never change the game: a game with and without them is the same game)
function prnd(B) { B.ps = (Math.imul(B.ps === undefined ? (B.seat | 0) * 7919 + 12345 : B.ps, 1664525) + 1013904223) >>> 0; return B.ps / 4294967296; }
function pbetween(B, [a, b]) { return a + (b - a) * prnd(B); }
// a bot's beer (see beerBack): how big a penalty sets it off, the chance then (times 0.6 + its taunty), how long after
export const BEER_BOT = { EATEN: 5, CHANCE: 0.2, AFTER: [1.4, 2.4] };
// (the phone round, 21 Dec; the prompt: "Bots stay simple: now and then a bot takes a lit phone, holds it up for a few seconds hunched over it, and
// puts it back. They answer texts") the phone's turn in the props' draw (the same draws, so every other prop a bot picks stays as it was): it takes a
// lit phone by it, brings it up (its snake or its messages) for UP s, lowers it and puts it back where it lay. A text a person sends a bot is answered
// now and then (CHANCE times 0.6 + its taunty) AFTER s later with a short rude line (gimmick-lines.js TEXT_BACK), to the lit phone nearest the
// sender (the engine's PHONE). Decided by a hash of the moment (no draw from the bots' streams).
export const BOT_PHONE = { UP: [2.6, 5.2], CHANCE: 0.35, AFTER: [2.5, 6] };
// (the drinks round, 21 Dec) the bots and the rakija: a swig from an empty glass becomes a pour for itself (to a proper shot; drunk, it pours on past
// the brim a moment for each unit it has had: a little spill); now and then it pours for the human next to it when his glass is low; after a big
// disaster (EATEN cards or more) it chugs from the bottle (CHUG of the time); a glass raised toward it is raised back (ANSWER s later: živeli); now and
// then (RAISE of its swigs) it raises its own toward somebody. Decided by hashes of the moment, so the bots' own dice stay as they were
export const DRINK_BOT = { BACK: 0.4, BACK_AT: [5, 14], BACK_FOR: 1.6, LOW: 0.12, FRIEND: 0.35, FRIEND_LOW: 0.3, EATEN: 5, CHUG: 0.6, CHUG_FOR: [1.4, 2.4], ANSWER: [0.5, 1.1], RAISE: 0.25, RAISE_FOR: 2.6, SPILL_PER: 0.12 };
// (the table-life round, 21 Dec; the prompt: "bots now and then spin the spinner, flick a lighter, or toss the coin when two of them argue") the
// spinner and the lighter take the two old gimmicks' turns in the props' draw (fidget, light: the same draws, so every other prop a bot picks stays
// as it was): it takes it, spins it (or lights it) a few seconds, and puts it back down. The coin: when two seats argue (one taunts or accuses the
// other and is answered inside ARGUE.WIN s), a bot of the two (else another) takes a coin and tosses it between them, at most once in ARGUE.GAP s.
// Decided by a hash of the moment (no draw from the bots' streams).
export const BOT_THING = { USE: [1.6, 2.6], PUT: 0.5 };
export const ARGUE = { WIN: 10, GAP: 40, CHANCE: 0.6 };
export const BOT_COIN_R = 0.3;   // (how far from the middle a bot's coin lands, toward the midpoint of the two who argue)
// (the chips round, 21 Dec; the prompt: "bots eat now and then, more when they're drunk or high") every bot eats a chip from the bowl every EVERY s
// (a hash of the moment picks where in that span: no draw from the bots' streams, so the card game stays the same game), that wait divided by
// 1 + DRUNK a glass in its pool (engine.js drunkNow, in glasses since the drunk-high round; at most 4 counted, SOUSE.BOT_CAP) and by HIGH more for HIGH_FOR s after its last drag of the joint; never with
// the bowl empty or in someone's hand, never while a card of its is due
export const BOT_CHIPS = { FIRST: [8, 30], EVERY: [35, 80], DRUNK: 0.35, HIGH: 1.5, HIGH_FOR: 90 };
const PROP_WEIGHTS = [['swig', 3], ['seed', 2], ['spin', 2], ['toke', 0.8], ['phone', 1.6], ['puff', 1], ['light', 0.9], ['fidget', 1.3]];
// the rude ones: they flip the middle finger back rather than wag one
const RUDE = new Set(['zoki', 'gaga', 'kum', 'zile', 'laki', 'mica']);
const MIN_THINK = BOT_TIMES.MIN_THINK; // every bot forgets POSLEDNJA KARTA 1 time in 6

// how many things a bot has planned (a thing's use is one plan: its later steps, `tail`, are not counted, so a bot using one plans as it did when
// that was one click; the phone round: the bots' choices, and their draws, stay as they were)
const sideN = (B) => { let k = 0; for (const x of B.side) if (!x.tail) k++; return k; };
const hash = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const strHash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

export function createBots(g, { seats = [], seed = 1 } = {}) {
  const brains = new Map();
  let logAt = g.log.length;
  function brain(s) {
    let B = brains.get(s);
    const cast = g.seats[s].cast && BOT_NUMBERS[g.seats[s].cast] ? g.seats[s].cast : CAST_IDS[s % CAST_IDS.length];
    if (!B || B.cast !== cast) {
      const key = (seed ^ strHash(cast) ^ (s * 7919)) >>> 0;
      B = { seat: s, cast, N: BOT_NUMBERS[cast], key, rnd: mulberry(key), main: null, acc: null, side: [], busyUntil: -1 };
      brains.set(s, B);
    }
    return B;
  }
  const api = { seats: [] };
  api.setSeats = (list) => { api.seats = list.slice(); for (const s of [...brains.keys()]) if (!list.includes(s)) brains.delete(s); };
  api.setSeats(seats);
  const between = (B, [lo, hi]) => lo + (hi - lo) * B.rnd();
  const debtFrom = new Map(); // seat -> who put the penalty he is paying on him
  const sign = (gest, target) => ({ type: 'taunt', kind: 'gesture', g: gest, target });
  const turnWait = (B) => (g.turnDrawn ? between(B, B.N.afterDraw) : Math.max(MIN_THINK, between(B, B.N.think)));

  // ---- a beer thrown back (the beer round, 18 Dec; the bots' share is the builder's call): at most one bot throw a deal, and only after a big
  // moment (a bot just ate BEER_BOT.EATEN or more cards, or had its ace stolen), at whoever did it to it, so the people at the table keep the
  // deal's other beer. Decided by a hash of the moment (no random number drawn: a game with and without the beers is the same game)
  let beerPlan = -1;
  // ---- (the table-life round) a thing used a moment: taken, its use on, off, put back where it lay
  const thingAt = (id) => { const T = g.things && g.things[id]; if (T && T.p) return [T.p[0], CLOTH_Y, T.p[2]]; const h = homes(g.n)[id]; return h ? [h[0], CLOTH_Y, h[1]] : null; };
  function useThing(B, id, act, now) {
    const at = thingAt(id); if (!at || !g.things[id] || g.things[id].by >= 0) return;
    const T0 = now + 0.1, dur = BOT_THING.USE[0] + (BOT_THING.USE[1] - BOT_THING.USE[0]) * hash(B.key, g.landings, 401 + g.round);
    B.side.push({ at: T0, intent: { type: 'thing', act: 'take', id } }, { at: T0 + 0.5, tail: true, intent: { type: 'thing', act, id, on: true } }, { at: T0 + 0.5 + dur, tail: true, intent: { type: 'thing', act, id, on: false } }, { at: T0 + 0.8 + dur + BOT_THING.PUT, tail: true, intent: { type: 'thing', act: 'put', id, at } });
  }
  // ---- (the phone round) a lit phone up a few seconds: its snake (hunched over it) or its messages
  function usePhone(B, id, now) {
    const at = thingAt(id); if (!at || !g.things[id] || g.things[id].by >= 0) return;
    const u = hash(B.key, g.landings, 441 + g.round), T0 = now + 0.1, dur = BOT_PHONE.UP[0] + (BOT_PHONE.UP[1] - BOT_PHONE.UP[0]) * u, app = u < 0.5 ? 'zmija' : 'poruke';
    B.side.push({ at: T0, intent: { type: 'thing', act: 'take', id } }, { at: T0 + 0.6, tail: true, intent: { type: 'thing', act: 'up', id, on: true, app, typing: app === 'zmija' } },
      { at: T0 + 0.6 + dur, tail: true, intent: { type: 'thing', act: 'up', id, on: false } }, { at: T0 + 1.1 + dur, tail: true, intent: { type: 'thing', act: 'put', id, at } });
  }
  // ---- (the phone round) a person's text to a bot: now and then a rude line back
  function textBack(e, now) {
    if (!api.seats.includes(e.to) || !(e.from >= 0) || !g.seats[e.from] || !g.seats[e.from].human) return;
    const B = brain(e.to); if (sideN(B) >= 3) return;
    if (hash(B.key, e.k || 0, 451) >= BOT_PHONE.CHANCE * (0.6 + B.N.taunty)) return;
    const line = TEXT_BACK[Math.floor(hash(B.key, e.k || 0, 453) * TEXT_BACK.length)];
    B.side.push({ at: now + BOT_PHONE.AFTER[0] + (BOT_PHONE.AFTER[1] - BOT_PHONE.AFTER[0]) * hash(B.key, e.k || 0, 457), intent: { type: 'thing', act: 'text', id: 'phone', to: e.from, body: line } });
  }
  // ---- (the table-life round) a coin tossed between two who argue
  const argued = new Map(); let coinPlan = -Infinity;
  function argue(by, target, now) {
    if (!(by >= 0) || !(target >= 0) || by === target) return;
    const back = argued.get(target + '>' + by); argued.set(by + '>' + target, now);
    if (back === undefined || now - back > ARGUE.WIN || now - coinPlan < ARGUE.GAP || g.phase !== 'play') return;
    const who = [by, target].filter((x) => api.seats.includes(x)), pool = who.length ? who : api.seats.filter((x) => x !== by && x !== target); if (!pool.length) return;
    if (hash(g.landings, by * 7 + target, 431 + g.round) >= ARGUE.CHANCE) return;
    const s = pool[Math.floor(hash(g.round, by + target, 433) * pool.length)], B = brain(s), ids = thingIds(g.n), id = ids.includes('cc' + s) ? 'cc' + s : 'coin';
    if (!g.things[id] || g.things[id].by >= 0) return;
    coinPlan = now;
    const [bx, bz] = bodyOf(s, g.n), L = Math.hypot(bx, bz), R0 = tableR(g.n) - 0.14, from = [+(bx / L * R0).toFixed(3), CLOTH_Y + 0.22, +(bz / L * R0).toFixed(3)];
    const [ax, az] = bodyOf(by, g.n), [cx, cz] = bodyOf(target, g.n), mx = (ax + cx) / 2, mz = (az + cz) / 2, ml = Math.hypot(mx, mz) || 1, rr = BOT_COIN_R, to = [+(mx / ml * rr).toFixed(3), CLOTH_Y, +(mz / ml * rr).toFixed(3)];
    B.side.push({ at: now + 0.9, intent: { type: 'thing', act: 'take', id } }, { at: now + 1.9, intent: { type: 'thing', act: 'toss', id, from, to } });
  }
  function beerBack(s, at, now) {
    if (!api.seats.includes(s) || !(at >= 0) || at === s || beerPlan === g.round || g.phase !== 'play') return;
    if (g.seats.some((S) => !S.human && Number.isFinite(S.beerAt))) return; // a bot threw one this deal already
    const B = brain(s), ids = idsForBot('beer', s, g.n).filter((id) => g.beers && g.beers[id]);
    const left = BEER.IDS.filter((id) => g.beers && g.beers[id]);
    const pool = ids.length ? ids : left; if (!pool.length || sideN(B) >= 2) return;
    if (hash(B.key, g.landings, 211 + g.round * 3) >= BEER_BOT.CHANCE * (0.6 + B.N.taunty)) return;
    beerPlan = g.round;
    B.side.push({ at: now + BEER_BOT.AFTER[0] + (BEER_BOT.AFTER[1] - BEER_BOT.AFTER[0]) * hash(B.key, g.landings, 213), intent: { type: 'prop', g: 'beer', id: pool[Math.floor(hash(B.key, g.round, 217) * pool.length)], target: at, v: 0 } });
  }
  // ---- what the table did since last time: the taunts
  function observe(now) {
    for (; logAt < g.log.length; logAt++) {
      const e = g.log[logAt];
      let victim = -1, size = 0;
      if (e.type === 'debt') { for (const t of e.targets || []) debtFrom.set(t, e.from); continue; }
      if (e.type === 'thing' && e.act === 'text') { textBack(e, now); continue; }
      if (e.type === 'paid' && e.eaten >= 3) {
        victim = e.seat; size = e.eaten;
        // the one who ate it now and then throws a sign at whoever made him (the middle finger mostly, the throat
        // slit sometimes), most of all at a person (17 Dec, the owner: "bots respond to them")
        const doer = debtFrom.get(e.seat); debtFrom.delete(e.seat);
        if (api.seats.includes(e.seat) && doer >= 0 && doer !== e.seat) {
          const B = brain(e.seat), p = Math.min(0.9, (0.12 + 0.3 * B.N.taunty) * (g.seats[doer].human ? 1.6 : 0.5) * (size >= 6 ? 1.3 : 1));
          if (B.rnd() < p && sideN(B) < 2) B.side.push({ at: now + between(B, BOT_TIMES.TAUNT_BACK) * 0.6, intent: sign(B.rnd() < (RUDE.has(B.cast) ? 0.8 : 0.55) ? 'bird' : 'slit', doer) });
        }
        if (size >= BEER_BOT.EATEN) beerBack(e.seat, doer, now);
        if (size >= DRINK_BOT.EATEN && api.seats.includes(e.seat) && hash(g.landings + 7, e.seat, 811) < DRINK_BOT.CHUG) { const B = brain(e.seat), k = hash(g.landings, e.seat, 813); const room = SOUSE.BOT_CAP - 0.25 - drunkNow(g, g.seats[e.seat]); if (B.side.length < 3 && room > 0.3) B.side.push({ at: now + 1.2 + k, intent: { type: 'thing', act: 'drink', id: 'rakija', on: true, dur: Math.min(DRINK.LEAD + room / DRINK.CHUG, DRINK_BOT.CHUG_FOR[0] + (DRINK_BOT.CHUG_FOR[1] - DRINK_BOT.CHUG_FOR[0]) * k) } }); }   // (the drunk-high round: never past its cap, SOUSE.BOT_CAP)   // (the drinks round: a big disaster, a chug from the bottle)
      }
      else if (e.type === 'thing' && e.act === 'raise' && e.on && api.seats.includes(e.target) && g.things && g.things['shot' + e.target] && g.things[e.id] && g.things[e.id].raise && g.things[e.id].raise.to === e.target) {   // (only a raise still up: one that was the answer clinked at once) // (the drinks round: živeli: a glass raised toward a bot is raised back)
        const B = brain(e.target), k = hash(Math.round(e.t * 10), e.target, 817);
        B.side.push({ at: now + DRINK_BOT.ANSWER[0] + (DRINK_BOT.ANSWER[1] - DRINK_BOT.ANSWER[0]) * k, intent: { type: 'thing', act: 'raise', id: 'shot' + e.target, on: true, target: e.by, dur: DRINK_BOT.RAISE_FOR } });
        continue;
      }
      // (fixes3, his 21 Dec 18:15 "give option to drink other peopls drink") a bot whose glass somebody drank from now and then drinks his back a few
      // seconds later (a hash decides: the bots' own random streams stay as they were)
      else if (e.type === 'thing' && e.act === 'drink' && e.on && /^shot\d$/.test(e.id || '') && +e.id.slice(4) !== e.by && api.seats.includes(+e.id.slice(4)) && g.things && g.things['shot' + e.by]) {
        const o = +e.id.slice(4), k = hash(Math.round((e.t ?? now) * 10), o, 827);
        if (k < DRINK_BOT.BACK) { const B = brain(o); if (B.side.length < 3) B.side.push({ at: now + DRINK_BOT.BACK_AT[0] + (DRINK_BOT.BACK_AT[1] - DRINK_BOT.BACK_AT[0]) * (k / DRINK_BOT.BACK), intent: { type: 'thing', act: 'drink', id: 'shot' + e.by, on: true, dur: DRINK_BOT.BACK_FOR } }); }
        continue;
      }
      else if (e.type === 'accuse') { victim = e.right ? e.target : e.by; size = e.right ? 4 : 2; argue(e.by, e.target, now); }
      else if (e.type === 'bounce') { victim = e.seat; size = 1; }
      else if (e.type === 'acesteal' && e.wins) { victim = e.from; size = 12; beerBack(e.from, e.by, now); }
      else if (e.type === 'play' && g.phase === 'play' && g.pile.length >= 5) {
        // now and then, rarely, a bot squares a messy heap (the pile round, 17 Dec: "like irl someone would adjust them"). No random numbers
        // are drawn for it (a hash of the landing and the seat decides, so the bots' own streams stay as they were)
        const mean = g.pile.reduce((a, p) => a + Math.hypot(p.x, p.z), 0) / g.pile.length;
        let sx = 0, sz = 0; for (const p of g.pile) { sx += Math.sin(p.rot); sz += Math.cos(p.rot); }
        if (mean > 0.03 || 1 - Math.hypot(sx, sz) / g.pile.length > 0.3) for (const s of api.seats) {
          const B = brain(s), h = (((g.landings * 2654435761 + s * 40503 + (g.seed | 0)) >>> 0) % 10007) / 10007;
          if (h < 0.008 && sideN(B) < 2 && !B.side.some((x) => x.intent && x.intent.type === 'tidy')) B.side.push({ at: now + 1.6 + h * 80, intent: { type: 'tidy' } });
        }
        continue;
      }
      else if (e.type === 'win') { // now and then a genuine clap for the winner
        for (const s of api.seats) { if (s === e.seat) continue; const B = brain(s); if (B.rnd() < 0.3 * B.N.taunty) B.side.push({ at: now + between(B, BOT_TIMES.TAUNT) * 0.5, intent: { type: 'taunt', kind: 'clap', target: e.seat } }); }
        continue;
      }
      else if (e.type === 'prop') { // a seed flicked at a bot: now and then it flicks one back
        if (e.g === 'seed' && api.seats.includes(e.target) && e.by !== e.target) { const B = brain(e.target); if (prnd(B) < 0.4 && sideN(B) < 2) B.side.push({ at: now + pbetween(B, BOT_TIMES.PROP_BACK), intent: { type: 'prop', g: 'seed', target: e.by, v: 0 } }); }
        continue;
      }
      if (e.type === 'taunt' && e.target >= 0 && e.by !== e.target && e.kind !== 'clap' && e.kind !== 'laugh') argue(e.by, e.target, now);   // (an insult, a sign, a point back and forth: an argument)
      if (e.type === 'taunt' && api.seats.includes(e.target) && e.by !== e.target) {
        if (e.kind === 'gesture') continue; // a sign at a bot is answered by the picture (its face and hands, the same on every screen)
        const B = brain(e.target);
        if (B.rnd() < 0.6) { const k = B.rnd(); B.side.push({ at: now + between(B, BOT_TIMES.TAUNT_BACK), intent: k < 0.4 ? { type: 'taunt', kind: 'insult', target: e.by } : k < 0.75 ? { type: 'taunt', kind: 'point', target: e.by } : sign(RUDE.has(B.cast) ? 'bird' : 'wag', e.by) }); }
        continue;
      }
      if (victim < 0) continue;
      for (const s of api.seats) {
        if (s === victim) continue;
        const B = brain(s);
        const p = B.N.taunty * Math.min(1, 0.15 + size / 12);
        if (B.rnd() < p && sideN(B) < 2) {
          const kinds = size >= 9 ? ['laugh', 'clap', 'clap', 'laugh'] : size >= 4 ? ['laugh', 'clap', 'insult', 'ok'] : ['laugh', 'clap', 'wag']; // a clap at a fresh victim is the ironic one; an OK sign at one is too, a wagged finger at a wrong card
          const kind = kinds[Math.floor(B.rnd() * kinds.length)];
          B.side.push({ at: now + between(B, BOT_TIMES.TAUNT), intent: kind === 'ok' || kind === 'wag' ? sign(kind, victim) : { type: 'taunt', kind, target: victim } });
        }
      }
    }
  }

  // ---- where this bot's card lands: its habit, plus a fixed wobble for that card at that moment
  function dropFor(B, id) {
    const a = (B.seat * 2 * Math.PI) / g.n, h1 = hash(B.key, id, g.landings), h2 = hash(B.key ^ 0x5bd1e995, id, g.landings), h3 = hash(B.key ^ 0x27d4eb2f, id, g.landings);
    const habit = 0.02 + 0.5 * B.N.slop; // it leans its cards toward its own side
    const r = B.N.slop * Math.sqrt(h1), th = h2 * 2 * Math.PI;
    return { x: Math.sin(a) * habit + r * Math.cos(th), z: Math.cos(a) * habit + r * Math.sin(th), rot: -a + (h3 - 0.5) * 2 * B.N.spin };
  }

  // ---- the moves a bot could make: every identical group (all copies, or one), and ace chains
  const hand = (s) => g.seats[s].hand.map((id) => g.cards[id]);
  function groups(s) {
    const locked = lockedIds(g, s), m = new Map();
    for (const c of hand(s)) { if (locked.includes(c.id)) continue; const k = cardName(c); if (!m.has(k)) m.set(k, []); m.get(k).push(c); }
    return m;
  }
  function aceChains(s) {
    const H = hand(s), locked = lockedIds(g, s);
    const aces = H.filter((c) => c.rank === 'A' && !locked.includes(c.id)), others = H.filter((c) => c.rank !== 'A' && !locked.includes(c.id));
    const out = [];
    for (const start of aces) {
      const R = aces.filter((a) => a !== start);
      let built = null;
      // the closer: a card of the last ace's symbol (every ace laid in between), else a jack, else a joker
      for (const L of [...R, start]) {
        const cl = others.filter((c) => c.suit === L.suit && c.rank !== 'J').sort((a, b) => cardValue(b) - cardValue(a));
        if (cl.length) { const chain = L === start ? [start] : [start, ...R.filter((a) => a !== L), L]; built = { chain, closer: cl[0] }; break; }
      }
      if (!built) { const jj = others.filter((c) => c.rank === 'J').concat(others.filter((c) => c.rank === 'JK')); if (jj.length) built = { chain: [start, ...R], closer: jj[0] }; }
      if (built) { built.all = [...built.chain, built.closer]; out.push(built); }
    }
    return out;
  }
  const can = (s, ids) => check(g, s, { type: 'play', cards: ids }).ok;
  // how much a bot likes a play (bigger is better); null: it would rather not
  function score(B, s, cards, { jump = false } = {}) {
    const H = hand(s), left = H.length - cards.length, c = cards[cards.length - 1];
    if (left === 0) return 1000;
    let v = cards.length * 4;
    const special = c.rank === '7' || c.rank === 'JK';
    if (special) v += left <= 2 ? 25 : B.N.aggro > 0.8 && jump ? 10 : -30 * (1.2 - B.N.aggro); // kept for defence
    if (c.rank === 'J') v += left <= 2 ? 15 : -18;
    if ((c.rank === '2' && (c.suit === 'C' || c.suit === 'D')) || (c.rank === '10' && c.suit === 'D')) v += 12 * B.N.aggro + 4;
    if (c.rank === '8') v += 6;
    if (c.rank === 'Q') v += 2;
    if (g.mode.scoring === 'points') v += cards.reduce((a, x) => a + cardValue(x), 0) * 0.8;
    // keep a hand that can follow: cards left of the symbol it leaves on top
    v += H.filter((x) => !cards.includes(x) && x.suit === c.suit).length * 1.5;
    if (left === 1) v += 6;
    return v;
  }
  function bestPlay(B, s, onlyIdentical) {
    const top = topCard(g), opts = [];
    for (const [, cs] of groups(s)) {
      if (cs[0].rank === 'A') continue;
      if (onlyIdentical && !identical(cs[0], top)) continue;
      for (const k of new Set([cs.length, 1])) { const pick = cs.slice(0, k); if (can(s, pick.map((c) => c.id))) opts.push({ cards: pick, v: score(B, s, pick, { jump: onlyIdentical }) }); }
    }
    for (const ch of aceChains(s)) {
      if (onlyIdentical && !identical(ch.chain[0], top)) continue;
      if (can(s, ch.all.map((c) => c.id))) opts.push({ cards: ch.all, v: score(B, s, ch.all) + 8, chain: ch });
    }
    // an open ace jumped as the last card wins
    // (an ace jumped on someone's open ace as the last card no longer wins, his 17 Dec 19:41: no bot goes for it bare)
    opts.sort((a, b) => b.v - a.v);
    return opts[0] || null;
  }
  // the intents for putting these cards down: POSLEDNJA KARTA first when it leaves one card (5 times in 6)
  function playIntents(B, s, cards) {
    const out = [];
    let after = 0;
    if (hand(s).length - cards.length === 1 && hand(s).length > 1 && B.rnd() >= FORGET) { if (B.rnd() < SAY_AFTER) after = between(B, SAY_AFTER_T); else out.push({ type: 'lastcard' }); }
    out.push({ type: 'play', cards: cards.map((c) => c.id), drop: dropFor(B, cards[0].id), ...(after ? { sayAfter: after } : {}) }); // sayAfter: the runner sends POSLEDNJA KARTA that long after the landing
    return out;
  }
  const mostHeld = (s) => { const n = { S: 0, H: 0, D: 0, C: 0 }; for (const c of hand(s)) if (n[c.suit] !== undefined && c.rank !== 'J') n[c.suit]++; let b = 'S'; for (const x of SUITS) if (n[x] > n[b]) b = x; return b; };

  // ---- what this bot wants to do now: { key, at, run } (the same key keeps its moment)
  function decide(B, s, now) {
    const S = g.seats[s];
    if (g.phase === 'cut' && g.cutter === s) return { key: 'cut' + g.round, delay: between(B, B.N.think) + 0.6, run: () => [{ type: 'cut', at: 0.3 + 0.4 * B.rnd() }] };
    if (g.phase !== 'play' || g.final || g.winner >= 0) return null;
    const L = g.landings;
    if (g.pick && g.pick.seat === s) return { key: 'pick' + L, delay: between(B, BOT_TIMES.PICK), run: () => [{ type: 'suit', suit: mostHeld(s) }] };
    const d = S.debts[0];
    if (d && d.active) {
      // an answer (a 7, a joker, a 2 of diamonds; the identical 2 of clubs or 10 of diamonds)
      if (g.chain && (g.chain.kind === 'ten' ? d.chain === g.chain : g.chain.debt === d)) {
        const top = topCard(g);
        const cands = [];
        for (const [, cs] of groups(s)) {
          if (cs[0].rank === 'A') continue;
          const all = cs.map((c) => c.id);
          if (can(s, all)) cands.push(cs); else if (can(s, [all[0]])) cands.push([cs[0]]);
        }
        // prefer a 7 over a joker on a 7; jokers last
        cands.sort((a, b) => (a[0].rank === 'JK') - (b[0].rank === 'JK') || b.length - a.length);
        const worth = d.kind !== 'seven' || d.left >= 2 || hand(s).length > 8;
        if (cands.length && worth) {
          const cs = cands[0];
          return { hold: cs, key: `ans${d.n}:${L}`, delay: identical(cs[0], top) && g.turn !== s ? between(B, B.N.jump) : between(B, B.N.jump) * 0.8, run: () => playIntents(B, s, cs) };
        }
      }
      // draw it: the staller at the last moment, the rest at their pace
      const allowed = d.drawn === 0 ? (d.kind === 'ten' ? TIMES.TEN_GRAB : TIMES.FIRST_GRAB) : TIMES.NEXT_GRAB;
      const at = B.N.staller ? d.setAt + allowed * between(B, BOT_TIMES.STALL) : now + between(B, B.N.draw) + (d.drawn === 0 ? BOT_TIMES.FIRST_GRAB_EXTRA : 0);
      return { key: `pen${d.n}:${d.drawn}:${d.left}`, at: Math.max(at, d.nextGrabAt), run: () => [{ type: 'draw' }] };
    }
    if (S.debts.length) return null;
    // its own open ace: add the next card (the sloppy ones take their time)
    if (g.openAce && g.openAce.seat === s) {
      // no cover in hand: draw for it, card after card, at the bot's penalty pace
      if (g.openAce.mustDraw) return { key: `acedraw${L}:${S.hand.length}`, delay: between(B, B.N.draw) + (g.openAce.drawn === 0 ? BOT_TIMES.FIRST_GRAB_EXTRA : 0), run: () => [{ type: 'draw' }] };
      return { key: `ace${L}:${S.hand.length}`, delay: between(B, B.N.sloppyAce ? BOT_TIMES.ACE_PARTNER_SLOPPY : BOT_TIMES.ACE_PARTNER), run: () => {
        const top = topCard(g), H = hand(s);
        const cl = H.filter((c) => c.rank !== 'A' && (c.suit === top.suit || c.rank === 'J' || c.rank === 'JK')).sort((a, b) => (a.rank === 'JK') - (b.rank === 'JK') || (a.rank === 'J') - (b.rank === 'J'));
        for (const c of cl) if (can(s, [c.id])) return playIntents(B, s, [c]);
        for (const c of H.filter((x) => x.rank === 'A')) if (can(s, [c.id])) return playIntents(B, s, [c]);
        return [];
      } };
    }
    const ul = g.mode.uletanje;
    if (g.turn === s && !g.pick && !g.openAce) {
      const best = bestPlay(B, s, false);
      if (best) {
        // the sloppy ones put an ace down alone first
        if (best.chain && B.N.sloppyAce && hash(B.key, L, 31) < 0.7 && can(s, [best.chain.chain[0].id])) return { key: `turn${L}:${g.turnDrawn}:${S.hand.length}`, delay: turnWait(B), run: () => playIntents(B, s, [best.chain.chain[0]]) };
        // the sloppy ones now and then commit to an ace with nothing to put on it (and have to draw)
        if (B.N.sloppyAce && hash(B.key, L, 47) < SLOPPY_BARE_ACE) { const bare = hand(s).find((c) => c.rank === 'A' && can(s, [c.id]) && !aceChains(s).some((ch) => ch.chain[0] === c)); if (bare) return { key: `turn${L}:${g.turnDrawn}:${S.hand.length}`, delay: turnWait(B), run: () => playIntents(B, s, [bare]) }; }
        return { key: `turn${L}:${g.turnDrawn}:${S.hand.length}`, delay: turnWait(B), run: () => playIntents(B, s, best.cards) };
      }
      return { key: `turn${L}:${g.turnDrawn}:${S.hand.length}`, delay: turnWait(B), run: () => [{ type: g.turnDrawn ? 'pass' : 'draw' }] };
    }
    // a jump-in: the identical card, any moment (ULETANJE)
    if (ul) {
      const best = bestPlay(B, s, true);
      if (best && best.v > -5) {
        const C = g.chain;
        // some choose their moment: until the one drawing has taken about half
        if (B.N.half && C && C.kind !== 'ten' && C.debt && C.debt.active && g.seats[C.debt.seat].debts.includes(C.debt) && C.debt.kind !== 'diamonds' && C.debt.drawn < C.amount / 2 && C.amount >= 4) {
          return { hold: best.cards, key: `wait${L}:${C.debt.drawn}`, at: Infinity, run: () => [] };
        }
        if (hash(B.key, L, 57) > B.N.aggro + 0.25 && best.v < 1000) return { key: 'skip' + L, at: Infinity, run: () => [] }; // lets this one go
        return { hold: best.cards, key: 'jump' + L, delay: between(B, B.N.jump), run: () => playIntents(B, s, best.cards) };
      }
    }
    return null;
  }

  // a bot points at whoever it taunts or accuses, and lowers its hand about 2 s later
  function pointAt(B, s, target, now, out) {
    if (g.seats[s].pointing !== target) out.push({ seat: s, intent: { type: 'point', target } });
    B.side = B.side.filter((x) => x.lower === undefined);
    B.side.push({ at: now + BOT_TIMES.POINT_FOR, lower: target, intent: null });
  }
  // the main move goes out; a play carries the bot's swipe time (the runner lands it then)
  function emitMain(B, s, now, out) {
    const ints = B.main.run();
    B.main.at = now + 0.8; // if it did not change the table (lost a race), think again in a moment
    for (const it of ints) {
      if (it.type === 'play') { it.beat = it.cards.length >= 2 ? BOT_TIMES.SELECT : 0; const carry = B.N.carry * (g.turn === s ? PACE.swipe : PACE.swipeRace); it.carry = carry; B.busyUntil = now + it.beat + carry + 0.02; }
      out.push({ seat: s, intent: it });
    }
  }
  // ---- turning a card round to the table (the flip round, 17 Dec, his "bots do it too sometimes"): a threat (a 7, a
  // joker or the 2 of diamonds when the next player is low), a tease (the card it is about to play on its turn), now
  // and then a joker or a 7 for no reason. One bot at a time; turned back after a few seconds, or played. Its odds
  // come from a hash of the moment (not the brain's own dice), and nothing any bot decides ever reads a shown card.
  let flipping = null, flipSeen = '';
  const flipNext = (s) => ((s + g.dir) % g.n + g.n) % g.n;
  const threat = (c) => c.rank === 'JK' || c.rank === '7' || (c.rank === '2' && c.suit === 'D');
  function flips(now, out) {
    const live = g.phase === 'play' && !g.final && g.winner < 0;
    if (flipping) {
      const F = flipping, S = g.seats[F.seat];
      if (!S || !api.seats.includes(F.seat)) { flipping = null; return; }
      if (F.pending) {
        if (!live || !S.hand.includes(F.id)) { flipping = null; return; }
        if (now >= F.at) { F.pending = false; out.push({ seat: F.seat, intent: { type: 'flip', cards: [F.id] } }); }
        return;
      }
      if (!S.shown.includes(F.id)) { flipping = null; return; } // played (or a new deal)
      if (now >= F.until) { out.push({ seat: F.seat, intent: { type: 'flip', cards: [F.id] } }); flipping = null; }
      return;
    }
    if (!live) return;
    const key = g.round + ':' + g.landings; if (key === flipSeen) return; flipSeen = key; // one chance per card landed
    if (g.seats.some((S) => !S.human && S.shown.length)) return; // never two bots at once
    const order = api.seats.slice().sort((a, b) => hash(seed, g.landings, a) - hash(seed, g.landings, b));
    for (const s of order) {
      const B = brain(s), H = hand(s); if (!H.length || g.seats[s].debts.length) continue;
      const nx = flipNext(s), low = g.seats[nx].hand.length <= 3, mood = 0.5 + B.N.taunty;
      let card = null, p = 0;
      const bad = H.filter(threat);
      if (bad.length && low) { card = bad[0]; p = FLIP.THREAT * mood; }
      else if (g.turn === s && !g.pick && !g.openAce) { const b = bestPlay(B, s, false); if (b && b.cards.length === 1 && b.cards[0].rank !== 'A') { card = b.cards[0]; p = FLIP.PLAY * mood; } }
      if (!card && bad.length) { card = bad[0]; p = FLIP.ANY * mood; }
      if (!card || hash(B.key, g.landings, 91 + g.round * 7) >= p) continue;
      const k = hash(B.key, g.landings, 93);
      flipping = { seat: s, id: card.id, pending: true, at: now + 0.7 + 0.8 * k, until: now + 0.7 + 0.8 * k + FLIP.FOR[0] + (FLIP.FOR[1] - FLIP.FOR[0]) * hash(B.key, g.landings, 95) };
      return;
    }
  }

  // (the drinks round) what a bot does with the rakija when it reaches for its glass: its own glass empty: it pours itself one; a human beside it with a
  // low glass: now and then it pours him one; rakija in its glass: now and then it raises it to somebody; else null (the plain swig)
  const glassAt = (id) => { const T = g.things && g.things[id]; if (T && T.p) return [T.p[0], 0.742, T.p[2]]; const h = homes(g.n)[id] || [0, 0]; return [h[0], 0.742, h[1]]; };
  const lvOf = (id) => (g.things && g.things[id] && typeof g.things[id].lv === 'number' ? g.things[id].lv : 1);
  const standing = (id) => { const T = g.things && g.things[id]; return !!T && T.by < 0 && !(T.p && (T.p[1] < 0.6 || Math.abs(T.p[3]) > 0.2 || Math.abs(T.p[5]) > 0.2)); };
  function pourFor(s, into) {
    const R = g.things && g.things.rakija; if (!R || R.by >= 0 || !standing('rakija') || !standing(into) || R.lv < 0.2) return null;
    const lack = Math.max(0.1, DRINK.FULL - lvOf(into)), drunk = drunkNow(g, g.seats[s]);
    return { type: 'thing', act: 'pour', id: 'rakija', on: true, into, at: glassAt(into), dur: Math.min(DRINK.MAX_DUR, DRINK.LEAD + lack / DRINK.POUR + DRINK_BOT.SPILL_PER * Math.min(6, 4 * drunk)) };   // (drunk: on past the brim a moment: a little spill; drunkNow is in glasses since the drunk-high round, SPILL_PER per quarter glass as before)
  }
  function drinkIntent(s, now) {
    const own = 'shot' + s, k = hash(g.landings * 13 + g.round, s, 821);
    if (lvOf(own) < DRINK_BOT.LOW) return pourFor(s, own);
    for (const t of [(s + 1) % g.n, (s - 1 + g.n) % g.n]) if (g.seats[t].human && lvOf('shot' + t) < DRINK_BOT.FRIEND_LOW && k < DRINK_BOT.FRIEND) return pourFor(s, 'shot' + t);
    if (k > 1 - DRINK_BOT.RAISE && standing(own)) { const others = []; for (let t = 0; t < g.n; t++) if (t !== s) others.push(t); const hum = others.filter((t) => g.seats[t].human), pool = hum.length && hash(s, g.landings, 823) < 0.7 ? hum : others; return { type: 'thing', act: 'raise', id: own, on: true, target: pool[Math.floor(hash(g.round, s + g.landings, 827) * pool.length) % pool.length], dur: DRINK_BOT.RAISE_FOR }; }
    return null;
  }
  // a pause: the bots do nothing; when it ends every moment a bot had planned moves on by its length
  // (the phone round) what a bot thinks its move over again on: the card game's events only. A thing taken, used, texted or put down, a gimmick or
  // a beer changes no card, so it no longer makes the bots draw their move again (a game with and without them stays the same game: measured, a
  // bot's beer did, once the bots' phone use moved the beers' moments)
  // (the drinks round's own rule, the same way: "the drinks' own events (a pour, a drink, a raise, živeli, a spill, a bot's timed act) do not make a
  // bot think its card move over"; both rounds merged: no thing's or gimmick's event does, a spill neither)
  const GIMMICK_EV = new Set(['prop', 'thing', 'thingrest', 'thingbump', 'thingspill']);
  let cardAt = 0, cardN = 0;
  const cardEvents = () => { for (; cardAt < g.log.length; cardAt++) if (!GIMMICK_EV.has(g.log[cardAt].type)) cardN++; return cardN; };
  let resumeAt = g.log.length;
  function shiftAll(dt) {
    for (const B of brains.values()) {
      if (B.main && Number.isFinite(B.main.at)) B.main.at += dt;
      if (B.acc && Number.isFinite(B.acc.at)) B.acc.at += dt;
      for (const x of B.side) x.at += dt;
      if (B.busyUntil > 0) B.busyUntil += dt;
    }
    if (flipping) { flipping.at += dt; flipping.until += dt; }
  }
  api.tick = (now) => {
    if (g.pause) return [];
    for (; resumeAt < g.log.length; resumeAt++) { const e = g.log[resumeAt]; if (e.type === 'resume' && e.dur > 0) shiftAll(e.dur); }
    observe(now);
    const out = [];
    for (const s of api.seats) {
      if (s < 0 || s >= g.n) continue;
      const B = brain(s);
      // the side: accusations (never wrong, never missed) and taunts
      if (g.phase === 'play' && !g.final && g.winner < 0) {
        let target = -1;
        for (let t = 0; t < g.n; t++) if (t !== s && forgotLast(g, t)) { target = t; break; } // heard at once; its 3.1-5.3 s run from the miss, so past the 2 s grace
        if (target >= 0) {
          const key = `acc${target}:${g.round}:${g.seats[target].hand[0]}`;
          if (!B.acc || B.acc.key !== key) B.acc = { key, at: now + between(B, B.N.accuse) };
          if (now >= B.acc.at && catchable(g, target) && check(g, s, { type: 'accuse', target }).ok) { pointAt(B, s, target, now, out); out.push({ seat: s, intent: { type: 'accuse', target } }); B.acc.at = Infinity; }
        } else B.acc = null;
      } else B.acc = null;
      // now and then it does something stupid with a prop on the table, never while a play is due soon (a pause: the bots do nothing at all)
      if (B.propAt === undefined) B.propAt = now + pbetween(B, BOT_TIMES.PROP_FIRST);
      if (now >= B.propAt) {
        B.propAt = now + pbetween(B, BOT_TIMES.PROP_EVERY) / (0.6 + B.N.taunty);
        if ((g.phase === 'play' || g.phase === 'roundEnd') && !g.final && now >= B.busyUntil && !(B.main && Number.isFinite(B.main.at) && B.main.at - now < 2.5) && sideN(B) < 2) {
          let r = prnd(B) * 10, gk = 'swig'; for (const [k, w] of PROP_WEIGHTS) { if ((r -= w) < 0) { gk = k; break; } }
          let target = -1; if (gk === 'toke') B.highAt = now;   // (the chips round: a drag of the joint: hungrier for a while)
          if (gk === 'seed') { const others = []; for (let t = 0; t < g.n; t++) if (t !== s) others.push(t); const humans = others.filter((t) => g.seats[t].human); const pool = humans.length && prnd(B) < 0.6 ? humans : others; target = pool[Math.floor(prnd(B) * pool.length)]; }
          const di = gk === 'swig' ? drinkIntent(s, now) : null;   // (the drinks round: a pour, for itself or a friend, or a glass raised: instead of the swig)
          if (di) B.side.push({ at: now + 0.1, intent: di });
          else { const ids = idsForBot(gk, s, g.n), r0 = prnd(B), pk = ids.length ? ids[Math.floor(r0 * ids.length)] : undefined, vv = Math.floor(prnd(B) * 12);
            if (gk === 'phone') usePhone(B, pk, now);   // (the phone round: a lit phone taken, up a few seconds, put back)
            else if (gk === 'fidget') useThing(B, 'spinner', 'spin', now);   // (the table-life round: the spinner and the lighters are things: taken and used)
            else if (gk === 'light') useThing(B, thingIds(g.n).includes('cl' + s) ? 'cl' + s : 'lighter', 'flick', now);
            else B.side.push({ at: now + 0.1, intent: { type: 'prop', g: gk, id: pk, target, v: vv } }); } // (the shared round: a bot reaches for the props near it)
        }
      }
      for (let i = 0; i < B.side.length; i++) {
        const x = B.side[i];
        if (now < x.at) continue;
        B.side.splice(i--, 1);
        if (x.lower !== undefined) { if (g.seats[s].pointing === x.lower) out.push({ seat: s, intent: { type: 'point', target: -1 } }); continue; }
        if (check(g, s, x.intent).ok) { if (x.intent.type === 'taunt' && x.intent.target >= 0) pointAt(B, s, x.intent.target, now, out); out.push({ seat: s, intent: x.intent }); }
      }
      // (the chips round) a chip now and then
      if (B.eatAt === undefined) B.eatAt = now + BOT_CHIPS.FIRST[0] + (BOT_CHIPS.FIRST[1] - BOT_CHIPS.FIRST[0]) * hash(s, 31, 977);
      if (now >= B.eatAt) {
        const high = now - (B.highAt ?? -1e9) < BOT_CHIPS.HIGH_FOR, k = 1 + BOT_CHIPS.DRUNK * Math.min(4, drunkNow(g, g.seats[s])) + (high ? BOT_CHIPS.HIGH : 0), bowl = g.things && g.things.bowl;
        B.eatAt = now + (BOT_CHIPS.EVERY[0] + (BOT_CHIPS.EVERY[1] - BOT_CHIPS.EVERY[0]) * hash(s, g.landings + g.round * 97, Math.round(now * 10))) / k;
        if (bowl && bowl.left > 0 && bowl.by < 0 && (g.phase === 'play' || g.phase === 'roundEnd' || g.phase === 'deal') && !g.final && now >= B.busyUntil && !(B.main && Number.isFinite(B.main.at) && B.main.at - now < 2) ) { const it = { type: 'thing', act: 'eat', id: 'bowl' }; if (check(g, s, it).ok) out.push({ seat: s, intent: it }); }   // (straight out, never in its side plans: those gate its other choices and their draws)
      }
      // the main move (thought over again only when something happened at the table)
      if (now < B.busyUntil) continue; // its card is in the air
      const seen = cardEvents();
      if (B.main && B.seen === seen && B.seenPhase === g.phase) { if (now >= B.main.at) emitMain(B, s, now, out); continue; }
      B.seen = seen; B.seenPhase = g.phase;
      const w = decide(B, s, now);
      // a card taken out early is put back when that chance is gone (a play ends a hold by itself)
      if (B.holdKey && !(w && w.hold && w.hold[0] && w.hold[0].id === B.holdId)) { if (g.seats[s].hold) out.push({ seat: s, intent: { type: 'unhold' } }); B.holdKey = null; B.holdId = -1; }
      if (B.holdKey && !g.seats[s].hold) { B.holdKey = null; B.holdId = -1; } // played (a play ends a hold)
      if (!w) { B.main = null; continue; }
      if (!B.main || B.main.key !== w.key) {
        B.main = { key: w.key, at: w.at != null ? w.at : now + w.delay, run: w.run };
        // now and then it takes the card out of its fan already (everyone sees it after 2 s)
        if (w.hold && w.hold.length && !B.holdKey && hash(B.key, g.landings, 71) < B.N.prehold) { out.push({ seat: s, intent: { type: 'hold', cards: w.hold.map((c) => c.id) } }); B.holdKey = w.key; B.holdId = w.hold[0].id; }
      }
      if (now >= B.main.at) emitMain(B, s, now, out);
    }
    flips(now, out);
    return out;
  };
  api.nextTime = () => {
    if (g.pause) return null;
    let t = null;
    const m = (x) => { if (x != null && Number.isFinite(x) && (t === null || x < t)) t = x; };
    for (const s of api.seats) {
      const B = brains.get(s); if (!B) { m(g.now); continue; }
      if (B.main) m(Math.max(B.main.at, B.busyUntil));
      if (B.acc) m(B.acc.at);
      for (const x of B.side) m(x.at);
    }
    if (flipping) m(flipping.pending ? flipping.at : flipping.until);
    return t;
  };
  return api;
}
