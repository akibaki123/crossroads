// How fast the people at the table move (the speed round, 17 Dec; his words 18:10: "make all human moves a little bit slower ...
// imagine how people would play in irl ... too fast so its tough to read people emotions"). ONE table: to say "faster" or "slower"
// later, change a number here. 1 = how it was before the round. Aimed at about 1.3 to 1.5 times the old times, motion by motion.
// Not touched: his own hand (it follows his mouse), his own throws, a friend's real landing time, the engine's clocks, the
// hold times of the hand signs (GESTURE_T in engine.js).
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
const off = !!(q && q.get('pace') === '1'); // ?pace=1 plays the old speeds (for before/after clips and checks)
const on = (x) => (off ? 1 : x);
export const PACE = {
  arm: on(1.5),        // how much slower a character's hand follows where it is told to go (the spring: reach, hand signs up and down, a point)
  head: on(1.7),        // a head turning to look at someone
  body: on(1.3),       // leaning, shrugging, a body's reaction
  moveClock: on(1.3),   // the timed hand moves (the pumps of a finger, a clap, the tidy and the peek hands)
  actClock: on(1.3),    // the timed acts (a laugh, a groan, an answer to a sign), their length too
  swipe: on(1.4),       // a bot's swipe, from its hand setting off to its card touching the heap (BOT_NUMBERS.carry times this)
  swipeRace: on(1.1),   // the same in a jump-in race: a person is fast there
  signArm: on(2),       // the hand of a hand sign (middle finger, OK, wag, throat) going up, on top of `arm`: a person's hand takes about half a second
  signRise: on(1.35),   // the hand sign going up (the sign's own envelope; the hold stays as GESTURE_T says)
  signFall: on(1.5),    // and down
};
// a character that is not him moves at the pace; his own seat's body keeps the old speed
export const paceFor = (you, seat, x) => (seat === you ? 1 : x);
