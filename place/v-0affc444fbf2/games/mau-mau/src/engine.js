// Mau Mau, the Serbian way one friend group plays it: the rules engine (games/mau-mau/SPEC.md).
// Pure and deterministic from a seed: no DOM, no timers of its own, no Math.random. Runs in Node.
//
//   createGame(opts)            a new match, at its first cut
//   step(game, now)             advances every clock up to `now` (turn, stall, symbol pick, open ace,
//                               the deal, the final draws, the pause between rounds); returns events
//   act(game, seat, intent, now) one player's intent: validated, then applied; returns { ok, why, events }
//   check(game, seat, intent)   the validation alone (what the bots use: they never play a wrong card)
//   snapshotFor(game, seat)     what that seat may see (never the face of a card in another hand)
//   eventFor(ev, seat)          one event as that seat may see it
//   nextTime(game)              the earliest time step() has something to do (null: nothing pending)
//
// Every card is one object { id, rank, suit } that moves between the deck, the hands and the pile.
// The deck is an ordered list of ids, bottom first, top last: cutting, dealing and drawing are
// operations on it. Which face an id carries is re-dealt at every shuffle (only face-down cards are
// shuffled), so an id seen once tells nothing after the next shuffle. Every intent goes through one
// validate-then-apply path; every event goes on an append-only log (game.log).
//
// Seats: dir 1 means "seat index increasing" (the rules' clockwise); next = seat + dir, behind = seat - dir.

// EVERY TIME ALLOWANCE OF THE RULES, in this one table (seconds). His call of 17 Dec 01:09: every
// allowance about a third longer ("everything is too quick dont have time to even process").
import { ownerOf } from './view/shared-layout.js';
import { bodyOf, homes } from './things/table.js';
import { FEEL, STEPS as ROLL_STEPS, BINS, JOINTS, isJoint, freshWork, madeOf, hitsOf, PERFECT } from './things/roll.js';   // (the joint round: the tray, the joints)
import { SOUSE, drainOver, flowOver, timeTo, poolAt } from './drunk.js';   // (the drunk-high round: the pool, OUT and DEAD)   // (the phone round: where a text goes, the lit phone nearest its receiver)

export const TIMES = {
  TURN: 45,          // a normal turn (an open ace uses the turn's time)
  PICK: 10,          // picking the symbol after a jack or a joker
  FIRST_GRAB: 12,    // stalling before the first grab of a penalty
  NEXT_GRAB: 4,      // stalling before each next grab
  TEN_GRAB: 7,       // the 10 of diamonds: one click takes everything
  GRAB_MIN: 1 / 3,   // a grab needs this long to reach the hand
  CUT: 10,           // the cutter's time to cut (then the game cuts)
  DEAL_PAUSE: 2.2,   // from the cut to the first dealt card (the view lifts and shows the start card first)
  DEAL_GAP: 0.1,     // between dealt cards (the view flicks them round one by one)
  FINAL_GAP: 0.35,   // between the game's grabs after a winner's penalty card
  FINAL_PAUSE: 0.6,  // from the winning card to the first of those grabs
  ROUND_END: 12,     // the celebration, then the next deal
  TAUNT: 1.5,
  HOLD_SHOW: 2,      // a card held out of the fan longer than this is seen by everyone (his rule of 03:41)
  HIT_GRACE: 1,      // a penalty's first grab waits this much longer (his "YOU ARE HIT" banner is up)
  AFTER_PAID: 1,     // a person's deck click this soon after his penalty is paid is not his turn's draw (his 18:08: 10 of diamonds, 3 cards came)
  GRACE: 2,          // POSLEDNJA KARTA may still be said this long after the card that leaves him on 1 lands (his call of 17 Dec 14:53)
  CARRY_TAIL: 0.4,   // a person's hand that carried a card counts as still putting it down this long after it lets go (online)
  PAUSES: 2,         // pauses each person has a round, with friends (his call of 17 Dec 14:53; alone with bots: no limit)
  RESUME_OTHERS: 45, // anyone but the one who paused may resume from this long after the pause began
};
export const SUITS = ['S', 'H', 'D', 'C'];
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const RANK_ORDER = Object.fromEntries([...RANKS, 'JK'].map((r, i) => [r, i]));
const FAN_SUIT = { S: 0, H: 1, C: 2, D: 3, X: 4 }; // black, red, black, red, jokers
export const TAUNTS = ['laugh', 'point', 'insult', 'clap', 'gesture'];
// the hand signs (17 Dec, the owner: the middle finger held 3 s, the throat slit, the OK sign, the "no no no" wag)
export const GESTURES = ['bird', 'slit', 'ok', 'wag'];
export const GESTURE_T = { bird: 3, slit: 2.4, ok: 1.8, wag: 1.8 }; // how long each is held (s)
// the table's props that can be clicked (17 Dec, the owner: "funny things to click, do around the table"): which gimmick his hand does.
// Nothing about the game: an intent { type: 'prop', g, target, v } is relayed as the event `prop` so every screen shows his hand do it.
// target = who a seed is flicked at (-1 nobody), v = a small number the gimmick uses (the phone's message, which chip).
export const PROPS = ['swig', 'seed', 'spin', 'puff', 'light', 'fidget', 'dead', 'radio', 'rtune', 'rvol', 'beer', 'glug'];   // (glug: a swig from a beer bottle held in the hand, the things round)   // (puff: the cigar; the joint is a thing since the joint round, JOINT below; light: the lighter; fidget: the spinner; radio, rtune, rvol: the radio's buttons, below; beer: a bottle thrown, below)
// THE BEERS (his 18 Dec 02:41 "make bears one time prop you can throw similarly how we throw the seeds already. so they just hit splash on someone and
// are gone for the whole round"; 02:52 "2 throws and if 1 person does it its gone. you cant throw at once. 5 second delay betwen you can throw second").
// The table's two bottles (shared-layout.js bottleA JELEN, bottleB LAV) are the deal's two throws: anyone may throw either, one person may throw both,
// but not both at once: after his throw a person waits BEER.GAP s (on the game clock; a pause stops it like every clock of the round) before he may
// throw again. Another player may throw the other bottle at once (the gap is the thrower's own). A thrown bottle is gone until the next deal.
// Intent { type: 'prop', g: 'beer', id: 'bottleA' | 'bottleB', target: seat }: refused unless that bottle still stands, the target is another seat,
// the thrower's gap has run out, the round is in its cut, deal or play (not over, not paused). Its own allowance: never PROP_GAP's, so the beers and
// the other gimmicks never hold each other up. Event prop { by, g: 'beer', id, target, v: 0, beers }. Snapshot: beers { bottleA, bottleB } (1 standing,
// 0 thrown) and seats[i].beerAt (host seconds of his last throw this deal, or null). Nothing about the card game changes.
export const BEER = { IDS: ['bottleA', 'bottleB'], GAP: 5 };
const BEER_PHASES = new Set(['cut', 'deal', 'play']);
const freshBeers = () => Object.fromEntries(BEER.IDS.map((id) => [id, 1]));
export function beerWhy(g, seat, intent) {
  const S = g.seats[seat];
  if (!BEER.IDS.includes(intent.id)) return 'id';
  if (!g.beers || !g.beers[intent.id]) return 'gone';
  { const T = g.things && g.things[intent.id]; if (T && T.by >= 0 && T.by !== seat) return 'held'; } // (the things round: a bottle in someone else's hand is his)
  if (!(Number.isInteger(intent.target) && intent.target >= 0 && intent.target < g.n && intent.target !== seat)) return 'target';
  if (g.pause) return 'paused';
  if (!BEER_PHASES.has(g.phase) || g.final || g.winner >= 0) return 'phase';
  if (g.now < S.beerAt + BEER.GAP - 1e-9) return 'gap';
  return null;
}
// THE PHONES (the phone round, 21 Dec; his 20 Dec 14:30 "phones ... you can access some apps ... type with your finger while you hold it"; 19 Dec 00:02
// "put it so other people can use other peoples phones"). The table's three phones (phone, phoneB lit; phoneC switched off) are things (THING
// below): anyone takes one, carries it, puts it down, throws it. While he holds one his use button brings it up in front of him ('up' { on, app }:
// every screen brings his hand up, hunched over it for the snake; 'typing' rides on it, never the letters), and on a lit phone he may text anyone
// at the table ('text' { to, body }: cleaned, 60 characters at most, one each PHONE.TEXT_GAP s) and snap a photo ('snap': the flash every screen
// sees; the photo itself stays on his page). A text goes to the lit phone nearest the receiver's seat as it is sent (held: its holder's seat;
// lying: where the host's physics last had it, else its home); that phone's inbox (things[id].box) keeps the last PHONE.BOX texts for the whole
// game, every screen has them (anyone may pick it up and read it; never card faces). A bot texts without a phone in its hand (from its pocket).
// The switched-off phone has no apps: up, it shows its battery alert only, and it takes no text.
export const PHONE = { LIT: ['phone', 'phoneB'], IDS: ['phone', 'phoneB', 'phoneC'], APPS: ['home', 'poruke', 'kamera', 'zmija'], TEXT_GAP: 3, BOX: 5, UP_BURST: 6, UP_RATE: 4 };
const upTokens = (g, S) => Math.min(PHONE.UP_BURST, (S.upTok ?? PHONE.UP_BURST) + Math.max(0, g.now - (S.upAt ?? -Infinity)) * PHONE.UP_RATE);
// where a phone is now on the even table: in a hand, by its holder; lying, where the physics last had it; else its home
function phoneSpot(g, id) {
  const T = g.things[id]; if (T.by >= 0) return bodyOf(T.by, g.n);
  if (T.p) return [T.p[0], T.p[2]]; const h = homes(g.n)[id]; return h ? [h[0], h[1]] : [0, 0];
}
// the lit phone a text to `to` goes to: the one nearest his seat now
export function phoneFor(g, to) {
  const [bx, bz] = bodyOf(to, g.n); let best = null, bd = Infinity;
  for (const id of PHONE.LIT) { if (!g.things[id]) continue; const [x, z] = phoneSpot(g, id), d = Math.hypot(x - bx, z - bz); if (d < bd - 1e-9) { bd = d; best = id; } }
  return best;
}
// THE RADIO ON THE TABLE (his 18 Dec 00:04 "a radion on the table and it tunes into a real serbian radio"; 00:28 "radio has 5 buttons ... volume down/up
// next/last station on/off"). One radio for the whole table: the engine keeps its state g.radio = { on, st, vol } so every screen (and a friend who
// comes in later, from the snapshot) has the same. A press sends the new value, never "one up", so nothing can drift:
//   'radio' v = 1 on / 0 off (the power button)      'rtune' v = the station's place in the list (0..15; previous and next)      'rvol' v = 1..6
// The station and the volume can only be set while it is on. Its presses have their own allowance (RADIO.BURST, refilled RADIO.RATE a second),
// apart from the other gimmicks' PROP_GAP, so quick taps of + or next all go through and leave the beer and the seeds alone.
export const RADIO = { VOLS: 6, VOL0: 3, MAX_ST: 15, BURST: 6, RATE: 5, PAUSE_MAX: 60 };
const RADIO_G = new Set(['radio', 'rtune', 'rvol']);
function radioOk(g, S, intent) {
  const v = intent.v, R = g.radio;
  if (!Number.isInteger(v) || !(intent.id === undefined || intent.id === 'radio' || /^radio[A-Z][a-z]{0,6}$/.test(intent.id))) return false;
  if (intent.g === 'radio' ? v !== 0 && v !== 1 : intent.g === 'rtune' ? !R.on || v < 0 || v > RADIO.MAX_ST : !R.on || v < 1 || v > RADIO.VOLS) return false;
  if (g.pause) return S.radioPaused < RADIO.PAUSE_MAX;
  return radioTokens(g, S) >= 1;
}
const radioTokens = (g, S) => Math.min(RADIO.BURST, S.radioTok + Math.max(0, g.now - S.radioAt) * RADIO.RATE);
// (the shared round, 17 Dec) the intent also names WHICH prop (`id`, from shared-layout.js: 'shot2', 'bowl', 'coin', 'cc1' ...): every screen has the same props in the same
// places, so the id is enough for any screen to play the click at that prop. A shot glass is drunk by its owner alone.
// THE THINGS (the things round, 20 Dec; his 14:13 "everything on the table needs to be movable ... like someone would take a radio click it move
// it somewhere else"; 14:30 "left click you take a sip of it and right click you throw where you aimed"; CONTRACT.md "Things"). The engine keeps
// who holds what and judges every take, put, throw and knock; where a thing lies is the host page's physics (src/things/world.js), which tells
// the engine where things came to rest (thingRest) so a snapshot carries the table as it is. Ids: bottleA, bottleB, shot<seat>, radio.
export const THING = { BURST: 4, RATE: 2.5, PAUSE_MAX: 60, ACTS: ['take', 'put', 'throw', 'knock', 'drink', 'spin', 'flick', 'toss', 'pour', 'raise', 'up', 'text', 'snap', 'eat', 'offer', 'tip', 'burn', 'toke', 'tap', 'light'], MAX_SP: 6 };   // (eat: the chips, CHIPS below)
// THE CHIPS (the chips round, 21 Dec; his 20 Dec 14:30 "we remove the seeds and add chips in a bowl. when people click they eat one. so the thing gets
// emptied over time."; 21 Dec 18:23 "this shit dont look like chips and the bowl is not movable"). The bowl ('bowl') is a thing: taken, carried and
// put down like the others, never thrown or flicked over (a bowl of chips flying is a mess). `left`: how many chips are in it, the same on every
// screen, CHIPS.FULL again at every deal. Act 'eat' { id: 'bowl' }: one chip out of the bowl into his mouth, from the bowl on the table (his hand
// empty) or the one in his hand; at most one a person every CHIPS.GAP s; an empty bowl is only looked into (the event's `none`). A chip thrown is
// the old seed: prop 'seed' { id: 'bowl', target } takes a chip out of the bowl (refused 'empty' when there is none, 'held' when another holds it).
// Event thing { by, act: 'eat', id: 'bowl', left, none? }; prop seed carries `left`. Snapshot things.bowl.left.
export const CHIPS = { FULL: 30, GAP: 0.9 };   // (up, text, snap: the phones, PHONE above)
// (the glass fix, 20 Dec; his 20:11 "left click hold you hold. you release the item drops"; "holding left and right click drinks if you stop right click
// the arm stops doing it") a thing is held while his left button is down; 'drink' { on } is his right button held (true) and let go (false) while he
// holds a glass of his own or a beer: everyone's screen brings his arm to his mouth and down at those moments. A knock is now his right click on a
// standing glass or bottle with an empty hand (a flick, away from him); his hand passing through one no longer knocks anything.
// (the table-life round, 21 Dec; his 01:00 "you pickup fidget spinner and you can spin it. lighter same. coin make it so you can toss on table heads
// or tails") the fidget spinner, the table's coin, the weed tray's lighter and, at two to four players, every seat's coin (cc<seat>) and lighter
// (cl<seat>) are things too. Their use is his right button while he holds one (src/mouse-map.js): 'spin' { on } and 'flick' { on } are held
// actions like 'drink' (one start, one stop: only the start costs), the spinner spins in his fingers / the lighter's flame burns while it is down;
// 'toss' { from, to } throws a coin up: the engine draws the side from its own coin stream (never the cards' dice: a toss changes no shuffle),
// the event and the snapshot carry it (side 'glava' heads, 'pismo' tails) and every screen plays the same flip that ends on it (src/things/toss.js).
// THE PLAY ROUND (22 Dec; CONTRACT.md "Playing with things"): three small acts beside the others, and the keys.
//   'offer' { on, target }  what he holds, held out to another seat: that seat (only that one) may `take` it out of his hand (the event says `from`), or eat
//                           from the bowl in it. It ends with `on: false`, when he raises it, and with anything that ends a hold. Not the phones.
//   'tip'   { on }          the spinner, spinning in his hand, up on his fingertip (or back in his fingers); the table keeps when it went up, so the event that
//                           ends it (tip off, a put, a throw, the fall) carries `secs`, how long he kept it there
//   'burn'  { at }          the flame of the lighter he holds lit, over a wet patch of rakija: that patch burns off (a fire for the eye; the cloth is dry after)
export const PLAY = { BURN_R: 0.09, BURN_MIN: 0.12, SOAK: 0.08 };   // (how near the flame must be to the patch, beyond its own radius; the least rakija that burns; the least in a thrown glass that wets the one it hits)
export const SEAT_THINGS = 5;   // (shared-layout.js seatItems: the seat coins and lighters stand by every seat only below five players)
export const thingIds = (n) => ['bottleA', 'bottleB', 'rakija', ...Array.from({ length: n }, (_, s) => 'shot' + s), 'radio', 'spinner', 'coin', 'lighter',
  ...(n < SEAT_THINGS ? Array.from({ length: n }, (_, s) => ['cc' + s, 'cl' + s]).flat() : []), ...PHONE.IDS, 'bowl', ...JOINTS, 'keys'];   // (the phone round: the three phones last, so every other thing keeps its place; the chips round: the bowl after them)
export const thingKind = (id) => (isJoint(id) ? 'joint' : id === 'bowl' ? 'bowl' : id === 'keys' ? 'keys' : PHONE.IDS.includes(id) ? 'phone' : id === 'radio' ? 'radio' : id === 'rakija' ? 'rakija' : /^bottle[AB]$/.test(id) ? 'bottle' : /^shot\d$/.test(id) ? 'glass' : id === 'spinner' ? 'spinner' : id === 'coin' || /^cc\d$/.test(id) ? 'coin' : id === 'lighter' || /^cl\d$/.test(id) ? 'lighter' : null);
// what his right button does with each kind while he holds it (the same table as src/mouse-map.js USE; the engine judges it)
export const THING_USE = { bottle: 'drink', glass: 'drink', rakija: 'drink', radio: null, spinner: 'spin', lighter: 'flick', coin: 'toss', phone: 'up', bowl: 'eat', keys: 'spin', joint: 'toke' };
export const COIN_SIDES = ['glava', 'pismo'];
const freshThings = (n) => Object.fromEntries(thingIds(n).map((id) => [id, { by: -1, p: null, dr: false, ...(thingKind(id) === 'coin' ? { side: 'glava' } : {}), ...(thingKind(id) === 'phone' ? { up: null, typ: false, ...(PHONE.LIT.includes(id) ? { box: [] } : {}) } : {}), ...(id === 'rakija' ? { lv: DRINK.BOTTLE } : /^shot/.test(id) ? { lv: 0 } : {}), ...(id === 'bowl' ? { left: CHIPS.FULL } : {}), ...(isJoint(id) ? { j: id === 'joint0' ? newJoint(PERFECT) : null } : {}) }]));   // (a phone: up = the app it shows while up in its holder's hand, or null; typ = he is typing or playing; box = a lit phone's inbox)   // (dr: its holder is drinking from it now, or spinning it, or has its flame lit; lv: how much rakija is in it, in glasses: DRINK)
// THE DRINK (the drinks round, 21 Dec; his 20 Dec 14:30 "the rakija glasses should not be instantly just full. maybe we have a bottle we pour the drink
// from ... maybe person wants to chug from bottle", "i think spilling is cool for drinks too"; 14:47, to the list of ideas (lasting spills, pouring for
// a friend, a živeli clink): "Bro, everything is a yes."). The engine keeps how much rakija is where, the same on every screen:
//   lv     each rakija glass (shot<seat>) and the bottle (rakija), in glasses: 1 is a glass to its brim (DRINK.FULL is a proper shot, 0.85 of it). The
//          glasses start empty at the start of a game; at every later deal each gets DRINK.TOP (up to FULL) and the bottle is full again (BOTTLE).
//   pour   { by, into, at, since, from } while somebody pours from the bottle (act 'pour' { on, into, at }): the rakija leaves the bottle at
//          DRINK.POUR glasses a second from LEAD s after `since` (the tip). `into`: the glass its stream lands in (its holder's screen says, when he
//          presses and whenever it changes: one start, a few changes, one stop, never a stream), else null: it lands on the cloth at `at` (the even
//          table, [x, z]). A glass over its brim overflows there. `from`: what before it has been counted already (settle).
//   drink  { since, from } while somebody drinks from what he holds ('drink' { on }): his own glass at DRINK.SIP glasses a second, the bottle (a chug)
//          at DRINK.CHUG, from LEAD s after `since` (the arm at his mouth); never more than is in it. A beer is not counted (seconds, as before).
//   spills [{ x, z, a, t }]: wet patches on the cloth (even table), a = how much (glasses), t = when it last grew; they fade over SPILL_LIFE s and go
//          at the next deal. A spill lands within MERGE of another: that one grows. The host's physics adds the rest: a glass with rakija in it that
//          goes over (a flick, a throw, a hit) spills all of it where it lies (thingSpill); the bottle lying on its side runs out onto the cloth.
//   raise  { to, since } a glass (or a beer) raised toward somebody ('raise' { on, target }): when he has his raised toward this one, živeli
//          (event thing act 'cheers'): the two glasses meet and clink on every screen.
// A bot holds a thing only for a timed act: 'pour', 'drink' or 'raise' with `dur` (s) takes it where it stands, and at the end (`auto.until`) it is
// put back where it stood. S.dk: how drunk a person is, the pool C in glasses (src/drunk.js SOUSE: it drains; a chug is felt late; OUT at 8, DEAD
// at 10 before the fuse ends; the drunk-high round, 21 Dec). drunkNow(g, S) is C now. S.zz: null, or { k: 'fuse' | 'out' | 'dead', at, end }.
export const DRINK = { FULL: 0.85, BRIM: 1, POUR: 0.5, SIP: 0.45, CHUG: 0.6, LEAD: 0.3, TOP: 0.3, BOTTLE: 10, UNIT: 0.25, BOT_SIP: 0.3, SPILL_LIFE: 150, SPILLS: 24, MERGE: 0.05, UPD_GAP: 0.1, MAX_DUR: 6, LEAK: 0.8, CHEERS_T: 2.0, BACK: 0.7 };
// THE JOINT (the joint round, 22 Dec; his 20 Dec 14:30, 14:41; src/things/roll.js has the numbers of the feel and the sums). Two things the table keeps:
//   g.tray   the weed tray: { by: the seat at it or -1, w: the work on it (roll.js freshWork: the step, how it is ground, filled, rolled), on: his hands
//            are at it this moment, at: when this step began, away: { seat: until } (a bot whose tray a person took) }. Intent { type: 'roll', act }:
//              'sit'    he takes it (nobody at it, or a bot: a person's reach wins); his cards go face down if they may (layDown); his hand must be empty;
//              'work'   { step, on, w } how far his hands have got (his own screen makes the movement, a few times a second); { done: true } ends the step.
//                       After the last one the joint is made (roll.js madeOf) and it is in his hand;
//              'leave'  the tray goes back with the work on it as it stands, his cards come up. Whatever picks his cards up ends it too (pickUp), and
//                       OUT, DEAD, a seat that changes hands (letGo), a new deal (the work is cleared).
//            Event 'roll' { seat, act: 'sit' | 'work' | 'leave' | 'made', tray, id? }. Snapshot `tray` (trayOf).
//   things.joint<k>.j   a joint: null (there is none) or { left, max (hits), lit, at (last smoked), ash (hits since the ash fell), made, on (somebody draws:
//            { since, lit }) }. Acts on 'thing', beside take, put, throw:
//              'take' takes it out of another's hand too (the event's `from`);
//              'toke' { on }   his right button: unlit, a flame for FEEL.smoke.LIGHT s, then it burns; lit, a drag: let go after DRAG s or more it is one hit (the stop's
//                              `hit`, `left`, `ash`, `fell`); by itself after LONG;
//              'light' { flame }   somebody's lighter burning at it: lit at once;     'tap'   the ash off;     'offer'   as any thing; a bot's ends after FEEL.pass.OFFER s in front of him.
//            It goes out by itself after OUT s. The last hit: BURN s later it burns the fingers that hold it: event thing 'roach' and it is gone (g.roach: how
//            many lie in the ashtray this deal).
export const newJoint = (made) => { const n = hitsOf(made); return { left: n, max: n, lit: false, at: -1, ash: 0, made, on: null }; };
export const freeJoint = (g) => JOINTS.find((id) => g.things[id] && !g.things[id].j) || null;
const freshTray = () => ({ by: -1, w: freshWork(), on: false, at: 0, away: {} });
export const trayOf = (g) => { const T = g.tray, w = T.w; return { by: T.by, on: T.on, step: w.step, u: w.u, g: w.g, load: w.load, f: w.f.map((x) => Math.round(x * 100) / 100), miss: w.miss, t: w.t, c: w.c, k: w.k }; };
const jointOf = (j) => (j ? { left: j.left, max: j.max, lit: j.lit, ash: j.ash, made: j.made, on: j.on ? { since: j.on.since, lit: j.on.lit } : null} : null);
export function rollWhy(g, seat, intent) {
  const S = g.seats[seat], T = g.tray, w = T.w;
  if (g.phase === 'lobby') return 'phase';
  if (intent.act === 'leave') return T.by === seat ? '' : 'not';
  if (intent.act === 'sit') {
    if (T.by === seat) return 'mine';
    if (T.by >= 0 && (g.seats[T.by].human || !S.human)) return 'held';
    if (!S.human && g.now < (T.away[seat] || -Infinity)) return 'away';
    if (Object.keys(g.things).some((k) => g.things[k].by === seat)) return 'full';
    return freeJoint(g) ? '' : 'many';   // (three about already)
  }
  if (intent.act !== 'work') return 'bad';
  if (T.by !== seat) return 'not';
  if (intent.step !== w.step) return 'step';
  return g.now < (T.upd ?? -9) + 0.08 - 1e-9 && !intent.done && intent.on === T.on ? 'busy' : '';
}
function applyRoll(g, seat, intent) {
  const S = g.seats[seat], T = g.tray, num = (v, a, b, d) => (Number.isFinite(v) ? Math.round(Math.max(a, Math.min(b, v)) * 1000) / 1000 : d);
  if (intent.act === 'leave') { if (S.down.length) pickUp(g, seat, 'up'); else endTray(g, seat); return; }
  if (intent.act === 'sit') {
    if (T.by >= 0) { T.away[T.by] = g.now + FEEL.pass.BOT_AWAY; endTray(g, T.by); }
    T.by = seat; T.on = false; T.at = g.now;
    if ((g.phase === 'deal' || g.phase === 'play') && S.hand.length && !S.down.length) layDown(g, seat);   // (a bot's too: it needs both hands; it leaves the tray before it plays, bots.js)
    emit(g, 'roll', { seat, act: 'sit', tray: trayOf(g) }); return;
  }
  const w = T.w, i = intent.w || {}; T.upd = g.now; T.on = !!intent.on;
  w.u = num(i.u, 0, 1, w.u); w.g = Math.max(w.g, num(i.g, 0, FEEL.grind.FINE, w.g)); w.load = num(i.load, 0, 2, w.load); w.miss = num(i.miss, 0, 3, w.miss); w.t = num(i.t, 0, 1, w.t); w.c = Math.max(w.c, num(i.c, 0, 1, w.c)); w.k = num(i.k, 0, 1, w.k);
  if (Array.isArray(i.f) && i.f.length === BINS) w.f = i.f.map((x, k) => num(x, 0, 6, w.f[k]));
  if (!intent.done) { emit(g, 'roll', { seat, act: 'work', tray: trayOf(g) }); return; }
  w.step++; w.u = 0; T.at = g.now; T.on = false;
  if (w.step < ROLL_STEPS.length) { if (w.step === 1) w.load = FEEL.fill.LOAD; emit(g, 'roll', { seat, act: 'work', next: true, tray: trayOf(g) }); return; }
  // made: it is in his hand, the tray goes back empty (its buds are never used up)
  const id = freeJoint(g), made = madeOf(w, seat); T.w = freshWork();
  if (id) { const J = g.things[id]; J.j = newJoint(made); J.by = seat; J.p = null; J.dr = false; }
  emit(g, 'roll', { seat, act: 'made', id, j: id ? jointOf(g.things[id].j) : null, tray: { ...trayOf(g), by: seat } }); endTray(g, seat); if (!S.human && S.down.length) pickUp(g, seat, 'up');   // (a person's cards wait till the new one leaves his hand: things.js)
}
// he is not at the tray any more (the work stays on it)
function endTray(g, seat) { const T = g.tray; if (!T || T.by !== seat) return; T.by = -1; T.on = false; emit(g, 'roll', { seat, act: 'leave', tray: trayOf(g) }); }
// a drag (or the flame) ends: is it a hit?
function tokeEnd(g, id) {
  const T = g.things[id], J = T.j, O = J && J.on; if (!O) return; J.on = null; T.dr = false;
  const F = FEEL.smoke, hit = J.lit && g.now - Math.max(O.since, O.lit ?? O.since) >= F.DRAG - 1e-9; let fell = false;
  if (hit) { J.left--; J.at = g.now; J.ash++; if (J.ash > F.ASH) { J.ash = 0; fell = true; } if (J.left <= 0) J.burn = g.now + F.BURN; }
  emit(g, 'thing', { by: T.by, act: 'toke', id, on: false, hit, left: J.left, lit: J.lit, ash: J.ash, fell });
}
// where a joint is put down in front of a seat (the even table): a little to his left, off his cards' place
export function frontOf(seat, n) { const [x, z] = bodyOf(seat, n), L = Math.hypot(x, z), a = Math.atan2(x, z) - 0.17, r = Math.min(0.52, L); return [Math.round(Math.sin(a) * r * 1e4) / 1e4, 0.742, Math.round(Math.cos(a) * r * 1e4) / 1e4]; }
// (the deadline list) a flame that has burnt long enough, a drag too long, one nobody smokes, one held out, the roach
function jointDue(g, L) {
  const F = FEEL.smoke;
  for (const id of JOINTS) {
    const T = g.things[id], J = T && T.j; if (!J) continue;
    if (J.burn) { L.push({ t: J.burn, run: () => { const by = T.by; T.j = null; T.by = -1; T.p = null; T.dr = false; g.roach = (g.roach || 0) + 1; emit(g, 'thing', { by, act: 'roach', id, roach: g.roach }); } }); continue; }
    if (J.on && !J.lit) L.push({ t: J.on.since + F.LIGHT, run: () => { J.lit = true; J.at = g.now; if (J.on) J.on.lit = g.now; emit(g, 'thing', { by: T.by, act: 'lit', id }); } });
    else if (J.on) L.push({ t: Math.max(J.on.since, J.on.lit ?? -Infinity) + F.LONG, run: () => tokeEnd(g, id) });
    else if (J.lit) L.push({ t: J.at + F.OUT, run: () => { J.lit = false; emit(g, 'thing', { by: T.by, act: 'dead', id }); } });
    if (T.offer && T.offer.until != null) L.push({ t: T.offer.until, run: () => { const to = T.offer.to, by = T.by; T.offer = null; if (by < 0) return; T.by = -1; emit(g, 'thing', { by, act: 'put', id, at: frontOf(to, g.n), to }); } });
  }
}
const isGlass = (id) => /^shot\d$/.test(id || '');
// ---- the drunk-high round (21 Dec): the pool. drunkNow: C now (glasses), what is still at his mouth not counted yet
const freshDk = (now) => ({ c: 0, at: now, d: [] });
export const drunkNow = (g, S) => (S.dk ? drainOver(S.dk.c, g.now - S.dk.at) : 0);
// bring the pool to now with nothing coming in (the doses no longer felt dropped)
function poolTo(g, S) { const R = S.dk || (S.dk = freshDk(g.now)); if (g.now > R.at) { R.c = drainOver(R.c, g.now - R.at); R.at = g.now; } R.d = R.d.filter((q) => g.now - q[1] < SOUSE.ABSORB); return R; }
// `amt` glasses swallowed at `rate` a second from t0 (a glass at once: rate 0): into the pool (a bot's never passes BOT_CAP)
function addDrunk(g, S, amt, rate = 0, t0 = g.now) {
  if (!(amt > 0)) return; const R = S.dk || (S.dk = freshDk(g.now));
  const s = Math.max(t0, R.at), tau = rate > 0 ? Math.min(amt / rate, Math.max(0, g.now - s)) : 0;
  if (s > R.at) R.c = drainOver(R.c, s - R.at);
  R.c = R.c + amt; if (g.now > s + tau) R.c = drainOver(R.c, g.now - s - tau); R.at = g.now;
  if (!S.human) R.c = Math.min(R.c, SOUSE.BOT_CAP);
  const tm = Math.round((s + tau / 2) * 1000) / 1000, last = R.d[R.d.length - 1];
  if (last && tm - last[1] < SOUSE.DOSE_MERGE) { last[1] = Math.round(((last[1] * last[0] + tm * amt) / (last[0] + amt)) * 1000) / 1000; last[0] = r4(last[0] + amt); } else R.d.push([r4(amt), tm]);
  R.d = R.d.filter((q) => g.now - q[1] < SOUSE.ABSORB);
  poolCheck(g, S);
}
const gone = (g, s) => { const Z = g.seats[s] && g.seats[s].zz; return !!Z && (Z.k === 'out' || Z.k === 'dead'); };
// the pool passed a line: the fuse (OUT's 5 s), DEAD (10 swallowed before the fuse ends). People only (a bot's pool stops at BOT_CAP)
function poolCheck(g, S) {
  if (!S.human || g.dkBusy) return; const c = S.dk ? S.dk.c : 0, Z = S.zz;
  if (!Z && c >= SOUSE.OUT - 1e-9) { S.zz = { k: 'fuse', at: g.now, end: g.now + SOUSE.FUSE }; emit(g, 'drunk', { seat: S.seat, act: 'fuse', end: S.zz.end, c: r4(c) }); }
  if (S.zz && S.zz.k === 'fuse' && c >= SOUSE.DEAD - 1e-9) passOut(g, S, 'dead');
}
// OUT (the fuse is over) or DEAD: whatever he holds goes down where it last stood, his drink and pour stop; his turns are the table's (SOUSE.SKIP)
function passOut(g, S, k) {
  letGo(g, S);
  S.hold = null;
  S.zz = k === 'dead' ? { k: 'dead', at: g.now, end: null } : { k: 'out', at: g.now, end: g.now + SOUSE.OUT_FOR };
  emit(g, 'drunk', { seat: S.seat, act: k, end: S.zz.end, c: r4(S.dk ? S.dk.c : 0) });
}
// whatever he holds goes down where it last stood; his drink, his pour and his raised glass stop
function letGo(g, S) {
  if (g.tray) endTray(g, S.seat);   // (the joint round: the tray goes back)
  g.dkBusy = true;
  try {
    for (const id in g.things || {}) {
      const T = g.things[id];
      if (T.pour && T.pour.by === S.seat) { endPour(g); emit(g, 'thing', { by: S.seat, act: 'pour', id, on: false, ...drinkState(g) }); }
      if (T.by !== S.seat) continue;
      if (T.drink || T.dr) { const D = T.drink; endDrink(g, id); emit(g, 'thing', { by: S.seat, act: 'drink', id, on: false, got: D && D.got ? r4(D.got) : 0, ...drinkState(g) }); }
      if (T.j) { tokeEnd(g, id); }
      T.raise = null; T.auto = null; if (T.up !== undefined) { T.up = null; T.typ = false; }
      T.by = -1; T.offer = null; T.tip = null; emit(g, 'thing', { by: S.seat, act: 'put', id, at: T.p ? [T.p[0], 0.742, T.p[2]] : null, home: !T.p, ...drinkState(g) });
    }
  } finally { g.dkBusy = false; }
}
// (the code round, 22 Dec) the seat changes hands (a friend leaves and a bot plays on, or a friend sits down in a bot's place): nothing the one before was in
// the middle of goes on without him. What he held goes down, the card held out goes back, the turned ones turn back, the pile he lifted is let go, his arm
// comes down, his laid cards are picked up, and no card of his is in the air or in a hand any more. sober: the one who sits down is (he drank nothing here).
// Returns the events every screen gets.
export function vacate(g, seat, { sober = false } = {}) {
  const S = g.seats[seat], out = [], prev = g.out; g.out = out;
  try {
    letGo(g, S);
    if (S.hold) { S.hold = null; emit(g, 'unhold', { seat }); }
    for (const id of S.shown) if (S.hand.includes(id)) emit(g, 'flip', { seat, card: { id }, on: false }); S.shown = [];
    if (S.down.length) pickUp(g, seat, 'up');
    if (S.peekN != null) { S.peekN = null; emit(g, 'peek', { by: seat, on: false }); }
    if (S.pointing >= 0) { S.pointing = -1; emit(g, 'point', { by: seat, target: -1 }); }
    S.carry = null; S.reach = null;
    if (sober) { S.dk = freshDk(g.now); S.zz = null; S.hang = -Infinity; }
  } finally { g.out = prev; }
  return out;
}
// waking from OUT: Drunk (WAKE), the rest dropped; the hangover
function wake(g, S) { const R = poolTo(g, S); R.c = SOUSE.WAKE; R.d = []; S.zz = null; S.hang = g.now + SOUSE.HANG; emit(g, 'drunk', { seat: S.seat, act: 'wake', c: R.c, hang: S.hang }); }
// what he is drinking now (a person holds one thing at a time): { id, T, D, rate, left }
function drinkingOf(g, S) {
  for (const id in g.things || {}) { const T = g.things[id]; if (T.by !== S.seat || !T.drink) continue; const beer = typeof T.lv !== 'number'; return { id, T, D: T.drink, rate: beer ? SOUSE.BEER : id === 'rakija' ? DRINK.CHUG : DRINK.SIP, left: beer ? Infinity : T.lv, start: Math.max(T.drink.from, T.drink.since + DRINK.LEAD) }; }
  return null;
}
// (the deadline list) the moments the pool crosses a line while he drinks: the cough, the fuse, DEAD; a fuse's end, waking
function drunkDue(g, L) {
  for (const S of g.seats) {
    const Z = S.zz;
    if (Z && Z.k === 'fuse') L.push({ t: Z.end, run: () => { for (const id in g.things) if (g.things[id].by === S.seat && g.things[id].drink) settleDrink(g, id); if (S.zz && S.zz.k === 'fuse') passOut(g, S, 'out'); } });
    if (Z && Z.k === 'out') L.push({ t: Z.end, run: () => wake(g, S) });
    if (!S.human || (Z && Z.k !== 'fuse')) continue;
    const x = drinkingOf(g, S); if (!x) continue;
    const R = S.dk || freshDk(g.now), s = Math.max(x.start, R.at), c0 = drainOver(R.c, s - R.at);
    const line = Z ? SOUSE.DEAD : SOUSE.OUT, tau = timeTo(c0, x.rate, line);
    if (Number.isFinite(tau) && x.rate * tau <= x.left + 1e-9) L.push({ t: Math.max(g.now, s + tau), run: () => { settleDrink(g, x.id); const S2 = g.seats[S.seat]; if ((S2.dk ? S2.dk.c : 0) < line - 1e-9) { S2.dk.c = line; } poolCheck(g, S2); } });
    if (x.id === 'rakija' && !x.D.coughed && !Z) { const need = SOUSE.COUGH_AT - (x.D.got || 0); if (need > 0 && need <= x.left + 1e-9) L.push({ t: Math.max(g.now, x.start + need / x.rate), run: () => cough(g, S, x.id) }); }
  }
}
// a chug from the bottle: at COUGH_AT glasses down, a cough; the bottle off his lips for COUGH_FOR s (every screen: the event)
function cough(g, S, id) {
  const T = g.things[id]; if (!T || !T.drink || T.by !== S.seat) return; settleDrink(g, id);
  T.drink.coughed = true; T.drink.from = g.now + SOUSE.COUGH_FOR;
  if (S.dk) S.dk.at = Math.max(S.dk.at, T.drink.from);   // (nothing burns off while he coughs: it is still the chug, so the whole bottle is the whole 10)
  emit(g, 'drunk', { seat: S.seat, act: 'cough', id, until: T.drink.from });
}
// a seat that is OUT or DEAD: the table plays a clock of his this soon after it came to him (or after he went out)
const soon = (g, seat, t, setAt) => { if (t == null || !gone(g, seat)) return t; const Z = g.seats[seat].zz; return Math.min(t, Math.max(setAt ?? -Infinity, Z.at) + SOUSE.SKIP); };
// what a screen needs to draw a person's pool at any moment (src/drunk.js poolAt): the pool, the doses, what is going down now
// (in a pause every time is given as it will be if the pause ended now: sh, as the snapshot's deadlines)
export function dkFor(g, S, sh = 0) {
  const R = S.dk || freshDk(g.now), x = drinkingOf(g, S), out = { c: r4(R.c), at: R.at + sh, d: R.d.map((q) => [q[0], q[1] + sh]) };
  if (x) { out.r = x.rate; out.from = x.start + sh; out.left = Number.isFinite(x.left) ? r4(x.left) : null; }
  if (S.zz) out.zz = { ...S.zz, at: S.zz.at + sh, ...(S.zz.end != null ? { end: S.zz.end + sh } : {}) }; if (S.hang > g.now) out.hang = S.hang + sh;
  return out;
}
export { poolAt };
// a wet patch on the cloth (the even table): a spill near another makes that one bigger
export function addSpill(g, at, a, beer = false) {   // (beer: it does not burn, the play round)
  if (!(a > 1e-4) || !Array.isArray(at) || !Number.isFinite(at[0]) || !Number.isFinite(at[1])) return;
  const L = g.spills || (g.spills = []);
  for (let i = L.length - 1; i >= 0; i--) if (g.now - L[i].t > DRINK.SPILL_LIFE) L.splice(i, 1);
  const r3 = (x) => Math.round(x * 1000) / 1000;
  const near = L.find((q) => Math.hypot(q.x - at[0], q.z - at[1]) < DRINK.MERGE);
  if (near) { near.a = r3(near.a + a); near.t = g.now; if (!beer) delete near.beer; return; }
  L.push({ x: r3(at[0]), z: r3(at[1]), a: r3(a), t: g.now, ...(beer ? { beer: true } : {}) }); if (L.length > DRINK.SPILLS) L.shift();
}
// the rakija the bottle has let out since the pour was last counted (glasses)
const pourFlow = (g, R, now = g.now) => { const P = R.pour; if (!P) return 0; const t0 = Math.max(P.from, P.since + DRINK.LEAD); return Math.max(0, Math.min(R.lv, (now - t0) * DRINK.POUR)); };
// count the pour up to now: out of the bottle, into its glass (and over its brim) or onto the cloth
function settlePour(g) {
  const R = g.things && g.things.rakija, P = R && R.pour; if (!P) return;
  const f = pourFlow(g, R); P.from = Math.max(P.from, g.now); if (!(f > 0)) return;
  R.lv = Math.max(0, R.lv - f);
  const G = P.into && g.things[P.into];
  if (G) { const room = Math.max(0, DRINK.BRIM - G.lv), inn = Math.min(f, room); G.lv = Math.min(DRINK.BRIM, G.lv + inn); addSpill(g, P.at, f - inn); }
  else addSpill(g, P.at, f);
}
// count a drink up to now: out of what he holds, into him
function settleDrink(g, id) {
  const T = g.things[id], D = T && T.drink; if (!D) return;
  const t0 = Math.max(D.from, D.since + DRINK.LEAD), dt = Math.max(0, g.now - t0); D.from = Math.max(D.from, g.now); if (!(dt > 0)) return;
  const S = g.seats[T.by]; if (!S) return;
  if (typeof T.lv !== 'number') { addDrunk(g, S, dt * SOUSE.BEER, SOUSE.BEER, t0); return; }   // (a beer: a quarter of a glass a second at his mouth)
  const rate = id === 'rakija' ? DRINK.CHUG : DRINK.SIP, amt = Math.min(T.lv, dt * rate); T.lv = Math.max(0, T.lv - amt); D.got = (D.got || 0) + amt; addDrunk(g, S, amt, rate, t0);
}
function endPour(g) { const R = g.things && g.things.rakija; if (R && R.pour) { settlePour(g); R.pour = null; } }
function endDrink(g, id) { const T = g.things[id]; if (T && T.drink) { settleDrink(g, id); T.drink = null; } T.dr = false; }
// what the drink is now, for an event: every level, the spills (so a screen that missed nothing needs no snapshot to draw it)
const r4 = (x) => Math.round(x * 1e4) / 1e4;
export function drinkState(g) {
  const lv = {}; for (const id in g.things || {}) if (typeof g.things[id].lv === 'number') lv[id] = r4(g.things[id].lv);
  return { lv, spills: (g.spills || []).filter((q) => g.now - q.t <= DRINK.SPILL_LIFE).map((q) => [q.x, q.z, q.a, q.t]) };
}
// (bots) the end of a timed act: the drink or the pour counted, the thing back where it stood (its rest pose, else its home: the event says which)
// (two steps: the pour, the drink or the raise stops for everyone, then BACK s later, his hand having brought it down there, it is put back)
function autoEnd(g, id) {
  const T = g.things[id]; if (!T || !T.auto) return;
  const by = T.by;
  if (!T.auto.back) {
    if (T.pour) { endPour(g); emit(g, 'thing', { by, act: 'pour', id, on: false, ...drinkState(g) }); }
    if (T.drink || T.dr) { const D = T.drink; endDrink(g, id); emit(g, 'thing', { by, act: 'drink', id, on: false, got: D && D.got ? r4(D.got) : 0, ...drinkState(g) }); }
    if (T.raise) { T.raise = null; emit(g, 'thing', { by, act: 'raise', id, on: false }); }
    T.auto = { until: g.now + DRINK.BACK, back: true }; return;
  }
  T.auto = null; if (by < 0) return;
  T.by = -1; T.offer = null; emit(g, 'thing', { by, act: 'put', id, at: T.p ? [T.p[0], 0.742, T.p[2]] : null, home: !T.p, ...drinkState(g) });
}
const vec3 = (a, lo = -4, hi = 4) => Array.isArray(a) && a.length >= 3 && a.slice(0, 3).every(Number.isFinite) ? a.slice(0, 3).map((x) => Math.max(lo, Math.min(hi, x))) : null;
const thingTokens = (g, S) => Math.min(THING.BURST, S.thingTok + Math.max(0, g.now - S.thingAt) * THING.RATE);
export function thingWhy(g, seat, intent) {
  const S = g.seats[seat], T = g.things && g.things[intent.id];
  if (!T || !THING.ACTS.includes(intent.act)) return 'id';
  if (g.phase === 'lobby') return 'phase';
  const kind = thingKind(intent.id);
  if ((intent.act === 'drink' || intent.act === 'spin' || intent.act === 'flick' || intent.act === 'up' || intent.act === 'offer' || intent.act === 'tip') && intent.on === false && T.by === seat) return '';   // (letting go of the right button always goes through, whatever the rate: no arm is left up, no flame left burning)
  if (kind === 'joint' && !T.j) return 'gone';
  if (intent.act === 'toke' && intent.on === false) return T.by === seat ? '' : 'not';
  if ((intent.act === 'pour' || intent.act === 'raise') && intent.on === false) return T.by === seat ? '' : 'not';   // (the same for a pour and a raised glass)
  if (intent.act === 'pour' && intent.on === true && T.pour && T.pour.by === seat) return pourAim(g, intent) || (g.now - (T.pour.upd ?? -9) < DRINK.UPD_GAP - 1e-9 ? 'busy' : '');   // (his stream moved onto or off a glass: free, a few a second at most)
  if (intent.act === 'up' || intent.act === 'text') return phoneWhy(g, seat, intent, T, S);   // (the phones' own allowances: PHONE)
  if (g.pause ? S.thingPaused >= THING.PAUSE_MAX : thingTokens(g, S) < 1) return 'busy';
  if (BEER.IDS.includes(intent.id) && !g.beers[intent.id]) return 'gone';
  const mine = Object.keys(g.things).find((k) => g.things[k].by === seat);
  if (intent.act === 'eat') {   // (the chips round) from the bowl on the table with his hand empty, or from the bowl in his hand
    if (kind !== 'bowl') return 'kind';
    if (T.by >= 0 && T.by !== seat && !(T.offer && T.offer.to === seat)) return 'held';   // (held out to him: he eats from it in the other's hand)
    if (T.by !== seat && mine) return 'full';
    return g.now < (S.eatAt ?? -Infinity) + CHIPS.GAP - 1e-9 ? 'gap' : '';
  }
  if ((kind === 'bowl' && (intent.act === 'throw' || intent.act === 'knock')) || (kind === 'joint' && intent.act === 'knock')) return 'kind';   // (never thrown, never flicked over)
  // (the drinks round) a bot's timed act: it takes the thing where it stands, if nobody has it, it stands on the cloth and his hand is free
  const auto = !S.human && Number.isFinite(intent.dur) && intent.dur > 0 && (intent.act === 'pour' || intent.act === 'drink' || intent.act === 'raise');
  if (auto && T.by !== seat) { if (T.by >= 0) return 'held'; if (mine) return 'full'; if (T.p && (T.p[1] < 0.6 || Math.abs(T.p[3]) > 0.2 || Math.abs(T.p[5]) > 0.2)) return 'down'; }
  else if ((intent.act === 'pour' || intent.act === 'raise') && T.by !== seat) return 'not';
  switch (intent.act) {
    case 'take': return T.by === seat ? 'mine' : T.by >= 0 && kind !== 'joint' && !(T.offer && T.offer.to === seat) ? 'held' : mine ? 'full' : g.tray && g.tray.by === seat ? 'tray' : '';   // (held out to him: out of the other's hand; a joint comes out of anybody's hand, held out or not: passing it)
    case 'offer': return T.by !== seat ? 'not' : kind === 'phone' ? 'kind' : intent.on !== true ? 'bad' : Number.isInteger(intent.target) && intent.target >= 0 && intent.target < g.n && intent.target !== seat ? '' : 'target';
    case 'tip': return T.by !== seat ? 'not' : kind !== 'spinner' ? 'kind' : intent.on === true ? '' : 'bad';
    case 'burn': return T.by !== seat ? 'not' : kind !== 'lighter' ? 'kind' : !T.dr ? 'out' : !vec3(intent.at, -3, 3) ? 'bad' : wetAt(g, intent.at) < 0 ? 'dry' : '';
    // (the joint round) smoked, lit at a flame, tapped: only the one in his own hand
    case 'toke': return kind !== 'joint' ? 'kind' : T.by !== seat ? 'not' : T.j.burn ? 'gone' : T.j.on ? 'busy' : intent.on === true ? '' : 'bad';
    case 'light': { const Fl = g.things[intent.flame]; return kind !== 'joint' ? 'kind' : T.by !== seat ? 'not' : T.j.lit ? 'lit' : Fl && thingKind(intent.flame) === 'lighter' && Fl.dr ? '' : 'flame'; }
    case 'tap': return kind !== 'joint' ? 'kind' : T.by !== seat ? 'not' : T.j.lit ? '' : 'out';
    case 'put': return T.by !== seat ? 'not' : vec3(intent.at) ? '' : 'bad';
    case 'throw': {
      if (T.by !== seat) return 'not';
      if (!vec3(intent.from) || !vec3(intent.to, -9, 9)) return 'bad';
      const tg = intent.target;
      if (tg !== undefined && tg !== -1 && !(Number.isInteger(tg) && tg >= 0 && tg < g.n && tg !== seat)) return 'target';
      if (thingKind(intent.id) === 'bottle' && tg >= 0) return beerWhy(g, seat, { id: intent.id, target: tg }); // (a beer at a person: today's beer, his gap and the deal's two)
      return '';
    }
    case 'spin': case 'flick': {
      if (T.by !== seat) return 'not';
      if (THING_USE[thingKind(intent.id)] !== intent.act) return 'kind';
      return typeof intent.on === 'boolean' ? '' : 'bad';
    }
    case 'toss': {
      if (thingKind(intent.id) !== 'coin') return 'kind';
      if (T.by >= 0 && T.by !== seat) return 'held';
      if (T.by < 0 && mine) return 'full';   // (one hand: a coin from the table only with his hand empty, taken and tossed in one go: a bot's)
      return vec3(intent.to, -9, 9) && (intent.from == null || vec3(intent.from)) ? '' : 'bad';
    }
    case 'drink': {
      if (T.by !== seat && !auto) return 'not';
      if (kind === 'radio' || (kind && THING_USE[kind] !== 'drink')) return 'kind';
      // (fixes3, his 21 Dec 18:15 "give option to drink other peopls drink": anyone's glass, his 17 Dec 20:14 "mine" replaced)
      if (T.pour) return 'busy';   // (the bottle: pouring or a chug, not both)
      return typeof intent.on === 'boolean' ? '' : 'bad';
    }
    case 'snap': return T.by !== seat ? 'not' : thingKind(intent.id) !== 'phone' ? 'kind' : !PHONE.LIT.includes(intent.id) ? 'dead' : !T.up ? 'down' : '';   // (a photo: on a lit phone up in his hand)
    case 'pour': {   // (the drinks round: only the rakija bottle pours; the start says where its stream lands)
      if (kind !== 'rakija') return 'kind';
      if (intent.on !== true) return 'bad';
      if (T.drink) return 'busy';
      return pourAim(g, intent);
    }
    case 'raise': {   // (živeli: a glass (anyone's, fixes3) or a beer, toward another person)
      if (kind !== 'glass' && kind !== 'bottle') return 'kind';
      const tg = intent.target;   // (fixes3: anyone's glass, as the drink)
      if (!(Number.isInteger(tg) && tg >= 0 && tg < g.n && tg !== seat)) return 'target';
      return intent.on === true ? '' : 'bad';
    }
    case 'knock': return T.by >= 0 ? 'held' : Array.isArray(intent.dir) && intent.dir.length >= 2 && intent.dir.slice(0, 2).every(Number.isFinite) && Number.isFinite(intent.sp) ? '' : 'bad';
    default: return 'id';
  }
}
// the phones' two acts of their own (PHONE): 'up' { on, app, typing } and 'text' { to, body }
function phoneWhy(g, seat, intent, T, S) {
  if (thingKind(intent.id) !== 'phone') return 'kind';
  if (intent.act === 'up') {
    if (T.by !== seat) return 'not';
    if (typeof intent.on !== 'boolean') return 'bad';
    if (intent.on && !(PHONE.APPS.includes(intent.app) && (PHONE.LIT.includes(intent.id) || intent.app === 'home'))) return 'app';   // (the switched-off phone: only its alert)
    return g.pause ? (S.thingPaused >= THING.PAUSE_MAX ? 'busy' : '') : upTokens(g, S) < 1 ? 'busy' : '';
  }
  // text
  if (!PHONE.LIT.includes(intent.id)) return 'dead';
  if (S.human && T.by !== seat) return 'not';   // (a person texts from the lit phone in his hand; a bot from its pocket)
  if (!(Number.isInteger(intent.to) && intent.to >= 0 && intent.to < g.n && intent.to !== seat)) return 'to';
  if (!cleanText(intent.body)) return 'bad';
  if (g.now < (S.textAt ?? -Infinity) + PHONE.TEXT_GAP - 1e-9) return 'gap';
  if (g.pause && S.thingPaused >= THING.PAUSE_MAX) return 'busy';
  return '';
}
// a pour's aim: `into` a glass on the table (nobody holding it), or none; `at` where the stream lands on the even table
function pourAim(g, intent) {
  if (intent.into != null && !(isGlass(intent.into) && g.things[intent.into])) return 'into';
  if (intent.into != null && g.things[intent.into].by >= 0) return 'held';
  const at = vec3(intent.at, -3, 3); return at ? '' : 'bad';
}
function applyThing(g, seat, intent) {
  const S = g.seats[seat], T = g.things[intent.id];
  const ev = { by: seat, act: intent.act, id: intent.id };
  if (intent.act === 'up') { // a phone up in his hand (the app it shows, typing or not), or down: no physics, only who sees what (PHONE)
    if (intent.on) { if (g.pause) S.thingPaused++; else { S.upTok = upTokens(g, S) - 1; S.upAt = g.now; } }
    T.up = intent.on ? intent.app : null; T.typ = !!(intent.on && intent.typing); ev.on = !!intent.on; ev.app = T.up; ev.typing = T.typ; emit(g, 'thing', ev); return;
  }
  if (intent.act === 'text') { // a text: to the lit phone nearest its receiver now, into that phone's inbox (the last PHONE.BOX), told to everyone
    if (g.pause) S.thingPaused++; S.textAt = g.now;
    const to = intent.to, id = phoneFor(g, to), body = cleanText(intent.body), B = g.things[id];
    g.textK = (g.textK || 0) + 1; const m = { from: seat, to, body, k: g.textK };
    B.box.push(m); while (B.box.length > PHONE.BOX) B.box.shift();
    emit(g, 'thing', { by: seat, act: 'text', id, via: intent.id, from: seat, to, body, k: m.k }); return;
  }
  const cost = () => { if (g.pause) S.thingPaused++; else { S.thingTok = thingTokens(g, S) - 1; S.thingAt = g.now; } };
  if (intent.act === 'eat') { cost(); S.eatAt = g.now; const none = !(T.left > 0); if (!none) T.left--; emit(g, 'thing', { ...ev, left: T.left, ...(none ? { none: true } : {}) }); return; }   // (the chips round)
  // (the drinks round) a bot's timed act takes the thing first (every screen draws it in his hand from the event's `took`)
  if (!S.human && Number.isFinite(intent.dur) && intent.dur > 0 && T.by !== seat && intent.on !== false && (intent.act === 'pour' || intent.act === 'drink' || intent.act === 'raise')) {
    T.by = seat; T.auto = { until: g.now + Math.min(DRINK.MAX_DUR, intent.dur) }; ev.took = true; ev.dur = Math.min(DRINK.MAX_DUR, intent.dur);
  }
  if (intent.act === 'drink') {
    if (intent.on) { cost(); endDrink(g, intent.id); T.drink = { since: g.now, from: g.now }; T.dr = true; ev.lv0 = typeof T.lv === 'number' ? r4(T.lv) : null; }
    else { const D = T.drink; endDrink(g, intent.id); ev.got = D && D.got ? r4(D.got) : 0; }
    ev.on = T.dr; emit(g, 'thing', { ...ev, ...drinkState(g) }); return;   // (only the start costs: the stop is free)
  }
  if (intent.act === 'offer') { T.offer = intent.on ? { to: intent.target, until: T.j && !S.human ? g.now + FEEL.pass.OFFER : null } : null; ev.on = !!intent.on; if (intent.on) { cost(); ev.target = intent.target; } emit(g, 'thing', ev); return; }
  if (intent.act === 'tip') { if (intent.on) { cost(); if (T.tip == null) T.tip = g.now; } else tipEnd(g, T, ev); ev.on = !!intent.on; emit(g, 'thing', ev); return; }
  if (intent.act === 'burn') { cost(); const i = wetAt(g, intent.at), q = g.spills[i]; g.spills.splice(i, 1); emit(g, 'thing', { ...ev, at: [q.x, q.z], a: r4(q.a), ...drinkState(g) }); return; }
  if (intent.act === 'spin' || intent.act === 'flick') { if (intent.on) cost(); T.dr = !!intent.on; ev.on = T.dr; emit(g, 'thing', ev); return; } // (the table-life round; only the start costs: the stop is free)
  if (intent.act === 'pour') {
    const at = vec3(intent.at, -3, 3), aim = { into: intent.into != null ? intent.into : null, at: at ? [r4(at[0]), r4(at[2])] : null };
    if (intent.on) {
      if (T.pour) { settlePour(g); Object.assign(T.pour, aim); T.pour.upd = g.now; ev.upd = true; }   // (his stream moved: what was poured so far went where it was)
      else { cost(); T.pour = { by: seat, ...aim, since: g.now, from: g.now, upd: g.now }; }
      Object.assign(ev, aim);
    } else endPour(g);
    ev.on = !!T.pour; emit(g, 'thing', { ...ev, ...drinkState(g) }); return;
  }
  if (intent.act === 'raise') {
    if (!intent.on) { T.raise = null; ev.on = false; emit(g, 'thing', ev); return; }
    cost(); T.offer = null; T.raise = { to: intent.target, since: g.now }; ev.on = true; ev.target = intent.target; emit(g, 'thing', ev);
    // živeli: the one he raises it to has his raised toward him already
    const other = Object.keys(g.things).find((k) => { const U = g.things[k]; return k !== intent.id && U.by === intent.target && U.raise && U.raise.to === seat; });
    if (other) {
      const U = g.things[other]; T.raise = null; U.raise = null;
      emit(g, 'thing', { by: seat, act: 'cheers', id: intent.id, with: intent.target, id2: other });
      // (a bot drinks after the clink: its timed raise becomes a drink)
      for (const [k, W] of [[intent.id, T], [other, U]]) if (W.auto && !g.seats[W.by].human && (isGlass(k) || typeof W.lv !== 'number')) { W.drink = { since: g.now + DRINK.CHEERS_T, from: g.now + DRINK.CHEERS_T }; W.dr = true; W.auto.until = Math.max(W.auto.until, g.now + DRINK.CHEERS_T + 1.6); emit(g, 'thing', { by: W.by, act: 'drink', id: k, on: true, lv0: typeof W.lv === 'number' ? r4(W.lv) : null, late: DRINK.CHEERS_T, ...drinkState(g) }); }   // (it drinks once the clink is over: every screen keeps its glass at the clink till then)
    }
    return;
  }
  if (T.j && (intent.act === 'toke' || intent.act === 'tap' || intent.act === 'light')) {   // (the joint round: JOINT above)
    const J = T.j;
    if (intent.act === 'toke') { if (!intent.on) { tokeEnd(g, intent.id); return; } cost(); T.offer = null; J.on = { since: g.now, lit: J.lit ? g.now : null }; T.dr = true; emit(g, 'thing', { ...ev, on: true, lit: J.lit }); return; }
    cost();
    if (intent.act === 'tap') { ev.ash = J.ash; J.ash = 0; emit(g, 'thing', ev); return; }
    J.lit = true; J.at = g.now; if (J.on) J.on.lit = g.now; emit(g, 'thing', { by: seat, act: 'lit', id: intent.id, flame: intent.flame }); return;
  }
  cost();
  if (T.j) { if (T.j.on) tokeEnd(g, intent.id); if (intent.act === 'take' && T.by >= 0) ev.from = T.by; }
  // taken, put, thrown or knocked: nobody drinks from it, pours from it or raises it now (what was drunk or poured so far is counted)
  if (T.drink) endDrink(g, intent.id); T.dr = false; T.raise = null; T.auto = null; T.offer = null; if (T.tip != null) tipEnd(g, T, ev);
  if (intent.id === 'rakija' && T.pour) endPour(g);
  if (T.up !== undefined && intent.act !== 'snap') { T.up = null; T.typ = false; }   // (a phone taken, put down, thrown or knocked is down: no app up)
  if (intent.act === 'snap') { emit(g, 'thing', ev); return; }   // (a photo: the flash every screen sees)
  if (intent.act === 'take') { if (T.by >= 0) ev.from = T.by; T.by = seat; }   // (from: out of that one's hand, held out to him)
  else if (intent.act === 'put') { T.by = -1; ev.at = vec3(intent.at); if (T.side) ev.side = T.side; }   // (a coin is set down the way it lay: the side up stays)
  else if (intent.act === 'toss') { // a coin up in the air: the side from the coin stream, where it lands (the even table), and the flip's own number
    T.by = -1; ev.from = intent.from == null ? null : vec3(intent.from); ev.to = vec3(intent.to, -9, 9);
    ev.was = T.side || 'glava'; T.side = COIN_SIDES[coinRnd(g) < 0.5 ? 0 : 1]; ev.side = T.side; ev.k = Math.floor(coinRnd(g) * 1e6); T.p = null; Object.assign(ev, coinCall(g, seat, ev.k));   // (k: how it flips and spins, the same on every screen)
  }
  else if (intent.act === 'knock') { ev.dir = [intent.dir[0], intent.dir[1]]; ev.sp = Math.max(0, Math.min(THING.MAX_SP, intent.sp)); }
  else { // throw
    T.by = -1; ev.from = vec3(intent.from); ev.to = vec3(intent.to, -9, 9); ev.target = Number.isInteger(intent.target) ? intent.target : -1;
    if (intent.fall === true && ev.target < 0) ev.fall = true;   // (the glass fix: let go from up high or over the grass: it falls from his fist, no throw in it)
    if (thingKind(intent.id) === 'bottle' && ev.target >= 0) { // today's beer: gone for the deal, his gap starts, today's event (with where it left his hand)
      g.beers[intent.id] = 0; S.beerAt = g.now; T.p = null;
      emit(g, 'prop', { by: seat, g: 'beer', id: intent.id, target: ev.target, v: 0, beers: { ...g.beers }, from: ev.from }); return;
    }
  }
  emit(g, 'thing', { ...ev, ...(intent.id === 'rakija' || isGlass(intent.id) ? drinkState(g) : {}) });
}
// (the drinks round) the host's physics: a glass with rakija in it went over at [x, z] (the even table): it all runs out onto the cloth there
// (amount: how much, for the bottle lying on its side and running out; a beer bottle that goes over spills a fixed splash, `beer`)
export function thingSpill(g, id, at, amount = null) {
  const T = g.things && g.things[id]; if (!T || !Array.isArray(at)) return null;
  let a = 0;
  if (typeof T.lv === 'number') { a = Math.min(T.lv, amount == null ? T.lv : Math.max(0, amount)); if (!(a > 1e-4)) return null; T.lv = Math.max(0, T.lv - a); }
  else a = Math.max(0, amount == null ? 0.6 : amount);
  addSpill(g, at, a, typeof T.lv !== 'number');
  return emit(g, 'thingspill', { id, at: [r4(at[0]), r4(at[1])], a: r4(a), ...drinkState(g) });
}
// (the play round) a toss is the table's business: `vs`, who calls it in the air (the one he points at, else one who points at him, else the number picks one), and his `call`;
// the tosser has the other side. The number is the flip's own, so nothing else is drawn; no rule depends on it (every screen plays the same faces for it)
function coinCall(g, seat, k) {
  const p = g.seats[seat].pointing, at = g.seats.findIndex((S, s) => s !== seat && S.pointing === seat), vs = p >= 0 && p !== seat ? p : at >= 0 ? at : (seat + 1 + ((k >> 4) % (g.n - 1))) % g.n;
  return { vs, call: COIN_SIDES[(k >> 1) & 1] };
}
// (the play round) the spinner off his fingertip: how long it stood there, into the event
function tipEnd(g, T, ev) { if (T.tip != null) ev.secs = r4(Math.max(0, g.now - T.tip)); T.tip = null; }
// the wet patch of rakija a flame at `at` (the even table) reaches, its place in g.spills, or -1 (drinks.js draws a patch about this wide)
function wetAt(g, at) {
  let best = -1, bd = 9; (g.spills || []).forEach((q, i) => { if (q.a < PLAY.BURN_MIN || q.beer || g.now - q.t > DRINK.SPILL_LIFE) return; const d = Math.hypot(q.x - at[0], q.z - at[2]) - 0.05 * Math.sqrt(q.a); if (d < PLAY.BURN_R && d < bd) { bd = d; best = i; } });
  return best;
}
// the coin's own stream (mulberry32, its state in the game): seeded from the game's seed, apart from the cards' (g.rs), so a toss never moves a shuffle
function coinRnd(g) { if (!Number.isInteger(g.cs)) g.cs = ((g.seed ^ 0x5bd1e995) >>> 0) || 1; g.cs = (g.cs + 0x6d2b79f5) >>> 0; let t = g.cs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
// the host's physics: these things came to rest at these poses (null: home). No rule depends on it; the snapshot carries it
export function thingRest(g, list) {
  const b = [];
  for (const [id, p] of list || []) { const T = g.things && g.things[id]; if (!T) continue; T.p = Array.isArray(p) && p.length === 7 && p.every(Number.isFinite) ? p.map((x) => Math.round(x * 1000) / 1000) : null; if (T.side && T.p) { const up = 1 - 2 * (T.p[3] * T.p[3] + T.p[5] * T.p[5]); if (Math.abs(up) > 0.7) T.side = up > 0 ? 'glava' : 'pismo'; } b.push([id, T.p]); }   // (a coin the physics turned over: the side up is the one it shows)
  return b.length ? emit(g, 'thingrest', { b }) : null;
}
// the host's physics: a thrown thing hit a person (he flinches); no rule depends on it
// (the play round) a glass or the bottle with rakija in it: that goes over him (`wet`: how much), not onto the cloth
export function thingBump(g, id, seat, by) {
  const T = g.things && g.things[id]; let wet = 0;
  if (T && typeof T.lv === 'number' && T.lv >= PLAY.SOAK) { wet = Math.min(T.lv, 1); T.lv = Math.max(0, T.lv - wet); }
  return emit(g, 'thingbump', { id, seat, by, ...(wet ? { wet: r4(wet), ...drinkState(g) } : {}) });
}
const PROP_ID = /^[A-Za-z0-9]{1,12}$/;
const propIdOk = (id, seat, g0) => id === undefined || (typeof id === 'string' && PROP_ID.test(id) && (!BEER.IDS.includes(id) || g0 === 'glug') && (ownerOf(id) < 0 || ownerOf(id) === seat)); // (a bottle is only ever thrown: the beer's own intent)
export const PROP_GAP = 0.7;    // seconds between one person's gimmicks (in a pause the clock stands still: a count instead)
export const PROP_PAUSE_MAX = 30; // gimmicks one person may send during one pause
export const TAUNT_TEXT_MAX = 60;
import { INSULTS as INSULT_LINES, isLine } from './insults.js';
// a typed taunt line: plain text, no control characters, trimmed, at most 60 characters
export const cleanText = (t) => (typeof t === 'string' ? t.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, TAUNT_TEXT_MAX) : '');
const PILE_R = 0.16; // a card let go further out is pulled in to the heap (metres from the centre)
// handling the pile (17 Dec, the owner: "when someone clicks on the cards on table they get cleaned up a bit ... like irl someone
// would adjust them"; "see what cards were thrown before ... on left click raise one or something like that to see under")
export const PILE_HAND = {
  TIDY_GAP: 2.5,   // one person's tidies are this far apart (s)
  PEEK_GAP: 0.25,  // and their peeks (a press, then another press)
  PEEK_MAX: 5,     // the most cards a hold lifts (the one under them shows)
  KEEP: 0.4,       // a tidy keeps this much of each card's mess (the rest is squared), and the floor of mess below stays
};
// a peek's count of lifted cards from an intent: a whole number 1..5, or null (an older page sends none)
const peekCount = (n) => (Number.isInteger(n) && n >= 1 && n <= 5 ? n : null);

// ---------------------------------------------------------------------------------------------
// EVERY PLACE A CARD CAN BE (the down round, 20 Dec; his 13:53 "build something that doesnt need rewriting everything if tomorrow
// i was to add to"). A declaration: where each place keeps its ids, whether it is a place of its own ('own') or a part of a hand
// ('part': its cards are still in seats[s].hand for every rule), and who may see the faces of its cards. snapshotFor gives a face
// only where this lets that screen see it (visibleTo), eventFor strips what MOMENTS says, and the leak test (test/leak-check.mjs)
// checks every face that goes to any screen against both. A card is seen by a screen when ANY place holding it lets it (a part
// only ever widens who sees). A cheat later (under the table, between the legs, up a sleeve, snatched, two stuck together) takes the
// card OUT of the hand into a place of its own: one more line here, with its `ids` and `sees`.
//   ids(g, s)        the ids in that place (per seat for a seat's places: s is the seat)
//   sees(g, s, v)    may screen v (a seat, or -1: a spectator) see the faces of that place's cards
const ownerOrRevealed = (g, s, v) => v === s || !!g.reveal;
export const PLACES = [
  { name: 'deck', kind: 'own', keep: 'g.deck below its seen top (bottom first)', ids: (g) => g.deck.slice(0, g.deck.length - g.seenTop), sees: () => false },
  { name: 'deckSeen', kind: 'own', keep: 'the top g.seenTop ids of g.deck (put back after a 2 of diamonds hunt, face up)', ids: (g) => g.deck.slice(g.deck.length - g.seenTop), sees: () => true },
  { name: 'pile', kind: 'own', keep: 'g.pile (an open ace included)', ids: (g) => g.pile.map((p) => p.id), sees: () => true },
  { name: 'hand', kind: 'own', perSeat: true, keep: 'seats[s].hand', ids: (g, s) => g.seats[s].hand, sees: ownerOrRevealed },
  { name: 'hold', kind: 'part', of: 'hand', perSeat: true, keep: 'seats[s].hold.ids (held out ready; shown after TIMES.HOLD_SHOW)', ids: (g, s) => (g.seats[s].hold ? g.seats[s].hold.ids : []), sees: (g, s, v) => v === s || !!(g.seats[s].hold && g.seats[s].hold.shown) },
  { name: 'shown', kind: 'part', of: 'hand', perSeat: true, keep: 'seats[s].shown (turned round to the table)', ids: (g, s) => g.seats[s].shown, sees: () => true },
  { name: 'down', kind: 'part', of: 'hand', perSeat: true, keep: 'seats[s].down (laid face down in front of him; key C)', ids: (g, s) => g.seats[s].down, sees: ownerOrRevealed },
];
// the ids whose faces screen v may know right now (a Uint8Array of 160: 1 = may see)
export function visibleTo(g, v) {
  const out = new Uint8Array(g.cards.length);
  for (const P of PLACES) {
    if (P.perSeat) { for (let s = 0; s < g.n; s++) if (P.sees(g, s, v)) for (const id of P.ids(g, s)) out[id] = 1; }
    else if (P.sees(g, -1, v)) for (const id of P.ids(g)) out[id] = 1;
  }
  return out;
}
// MOMENTS: a card moving between places is seen (in the event that moves it) by 'all' or by the event's seat only ('owner').
// A function decides per event. An event type not listed here has its faces stripped for every screen but its seat's owner.
export const MOMENTS = {
  cut: 'all', start: 'all', play: 'all', putback: 'all', revealed: 'all', flip: 'all', reveal: 'all', flight: 'all',
  // a card thrown wrong lands face up on the pile before it goes back (real life; the feed names it): everyone saw it
  bounce: 'all',
  draw: (ev) => (ev.shown ? 'all' : 'owner'), dealt: 'owner',
  // a bot's swipe: its cards are in the air from `from` (picked up in its fan before that, ids only): faces then come in `flight`
  reach: (ev) => (ev.from != null && ev.from > ev.t ? 'owner' : 'all'),
};

// ---------------------------------------------------------------------------------------------
// randomness: mulberry32, its state kept in the game (so a game is a plain object, copyable)
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function rnd(g) { g.rs = (g.rs + 0x6d2b79f5) >>> 0; let t = g.rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const rint = (g, n) => Math.floor(rnd(g) * n);
function shuffleArr(g, a) { for (let i = a.length - 1; i > 0; i--) { const j = rint(g, i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

// ---------------------------------------------------------------------------------------------
// cards
export const isJoker = (c) => c.rank === 'JK';
export const identical = (a, b) => !!a && !!b && a.rank === b.rank && a.suit === b.suit; // jokers: rank JK, suit X
export const cardName = (c) => (c.rank === 'JK' ? 'JK' : c.rank + c.suit);
export function cardValue(c) { const r = c.rank; if (r === 'A' || r === '10' || r === 'J' || r === 'Q' || r === 'K' || r === 'JK') return 10; return Number(r); }
export const fanOrder = (a, b) => FAN_SUIT[a.suit] - FAN_SUIT[b.suit] || RANK_ORDER[a.rank] - RANK_ORDER[b.rank] || a.id - b.id;
const penaltyKind = (c) => (c.rank === '7' || c.rank === 'JK' ? 'seven' : c.rank === '2' && c.suit === 'D' ? 'diamonds' : c.rank === '2' && c.suit === 'C' ? 'clubs' : c.rank === '10' && c.suit === 'D' ? 'ten' : null);
export const grabFor = (left) => Math.max(1, Math.ceil(left / 8));
const huntGrab = (drawn) => (drawn < 6 ? 1 : drawn < 12 ? 2 : 3);

const closerFitsAce = (c, ace) => c.rank !== 'A' && (c.rank === 'J' || c.rank === 'JK' || c.suit === ace.suit);

// ---------------------------------------------------------------------------------------------
// a new match
// opts: { seats: n | [{ name, cast, human }], uletanje = true, scoring = 'wins' | 'points', target = 300, seed, now = 0 }
export function createGame(opts = {}) {
  const list = Array.isArray(opts.seats) ? opts.seats : Array.from({ length: opts.seats || 4 }, (_, i) => ({ name: 'Seat ' + (i + 1) }));
  const n = list.length;
  if (n < 2 || n > 6) throw new Error('2 to 6 seats');
  const seed = (opts.seed ?? 1) >>> 0;
  const now = opts.now || 0;
  const g = {
    seed, rs: seed || 0x9e3779b9, n,
    mode: { uletanje: opts.uletanje !== false, scoring: opts.scoring === 'points' ? 'points' : 'wins', target: opts.target > 0 ? Math.round(opts.target) : 300 },
    cards: [], deck: [], seenTop: 0, pile: [],
    seats: list.map((s, i) => ({
      seat: i, name: String(s.name ?? 'Seat ' + (i + 1)), cast: s.cast || null, human: !!s.human, connected: s.connected !== false,
      hand: [], debts: [], wins: 0, points: 0, place: 1, streak: 0, said: false, missed: false, accusedAt: -1, tauntUntil: -1, propUntil: -1, propsPaused: 0, radioTok: RADIO.BURST, radioAt: -Infinity, radioPaused: 0, beerAt: -Infinity, pointing: -1, hold: null, shown: [], down: [], thingTok: THING.BURST, thingAt: -Infinity, thingPaused: 0,
      graceUntil: -Infinity, reach: null, carry: null, pausesUsed: 0,
      dk: freshDk(now), zz: null, hang: -Infinity, // (the drunk-high round: his pool, OUT / DEAD, the hangover's end)
    })),
    phase: 'cut', dir: 1, turn: -1, dealer: 0, cutter: 0, first: 0,
    wantSuit: null, pick: null, turnDeadline: null, turnSetAt: 0, turnWarn: 0, turnDrawn: false,
    chain: null, ten: null, openAce: null, blocked: -1, landings: 0,
    round: 1, winner: -1, winHow: null, reveal: null, final: null, nextAt: null, cutDeadline: null, deal: null,
    now, log: [], out: null, debtSeq: 0, maxOwed: 0,
    radio: { on: 0, st: 0, vol: RADIO.VOL0 }, // the table's radio (see RADIO)
    beers: freshBeers(), // the deal's two bottles still standing (see BEER)
    tray: freshTray(), roach: 0, // (the joint round: the weed tray and who is at it, the roaches in the ashtray)
    things: freshThings(n), // who holds each thing and where it last came to rest (see THING)
    spills: [], // the wet patches on the cloth (see DRINK)
    pause: null, held: [], // a pause ({ by, since }); accusations held through someone's putting a card down and his 2 s grace
  };
  // 3 decks of 52 and 4 jokers; which id carries which face is shuffled too
  const faces = [];
  for (let d = 0; d < 3; d++) for (const s of SUITS) for (const r of RANKS) faces.push({ rank: r, suit: s });
  for (let j = 0; j < 4; j++) faces.push({ rank: 'JK', suit: 'X' });
  shuffleArr(g, faces);
  g.cards = faces.map((f, id) => ({ id, rank: f.rank, suit: f.suit }));
  g.deck = shuffleArr(g, g.cards.map((c) => c.id));
  setRoles(g, rint(g, n)); // round 1: the dealer is picked by the shuffle's seed
  g.cutDeadline = now + TIMES.CUT;
  return g;
}
function setRoles(g, dealer) { g.dealer = dealer; g.cutter = (dealer - 1 + g.n) % g.n; g.first = (dealer + 1) % g.n; }
export const nextOf = (g, s) => (s + g.dir + g.n) % g.n;
export const behindOf = (g, s) => (s - g.dir + g.n) % g.n;
export const topCard = (g) => (g.pile.length ? g.cards[g.pile[g.pile.length - 1].id] : null);
export const lockedIds = (g, seat) => { const d = g.seats[seat].debts[0]; return d && d.active ? d.ids : []; };
// he went to 1 card without saying POSLEDNJA KARTA (what the whole table heard); catchable once his 2 s grace is over
export const forgotLast = (g, seat) => g.seats[seat].missed && g.seats[seat].hand.length === 1;
export const catchable = (g, seat) => forgotLast(g, seat) && !(g.seats[seat].graceUntil > g.now);
// more than one person at the table: pauses are counted and others wait 45 s to resume (alone with bots: neither)
export const pauseLimited = (g) => g.seats.filter((S) => S.human).length >= 2;

// the given ids, face-down and unseen, become the deck in a new order with their faces re-dealt
function shuffleInto(g, ids) {
  const faces = ids.map((id) => ({ rank: g.cards[id].rank, suit: g.cards[id].suit }));
  shuffleArr(g, faces);
  ids.forEach((id, k) => { g.cards[id].rank = faces[k].rank; g.cards[id].suit = faces[k].suit; });
  g.deck = shuffleArr(g, ids.slice());
  g.seenTop = 0;
}

// ---------------------------------------------------------------------------------------------
// events
function emit(g, type, fields) { const ev = { type, t: g.now, ...fields }; g.log.push(ev); if (g.out) g.out.push(ev); return ev; }
const pub = (c) => ({ id: c.id, rank: c.rank, suit: c.suit });

// ---------------------------------------------------------------------------------------------
// the deck
// the top card off the deck (the pile under its top is shuffled in when it runs out); -1: nothing left
function drawTop(g) {
  if (!g.deck.length) reshuffle(g);
  if (!g.deck.length) return -1;
  const id = g.deck.pop();
  if (g.seenTop > 0) g.seenTop--;
  return id;
}
function reshuffle(g) {
  // keep the top card, and an open ace chain with the card under it (it may go back to a hand)
  let keepFrom = g.pile.length - 1;
  if (g.openAce) keepFrom = Math.min(keepFrom, Math.max(0, g.openAce.pileAt - 1));
  if (keepFrom <= 0) return;
  const moved = g.pile.slice(0, keepFrom).map((p) => p.id);
  g.pile = g.pile.slice(keepFrom);
  if (g.openAce) g.openAce.pileAt -= keepFrom;
  shuffleInto(g, g.deck.concat(moved));
  emit(g, 'reshuffle', { ids: moved, deckCount: g.deck.length });
}
function giveCards(g, seat, ids) { const S = g.seats[seat]; for (const id of ids) { S.hand.push(id); if (S.down.length) S.down.push(id); } // (laid down: a card the game gives him joins the stack)
  if (S.hand.length !== 1) { S.missed = false; S.saidLast = false; } }

// ---------------------------------------------------------------------------------------------
// clocks: what step() does next
function dueList(g) {
  const L = [];
  if (g.pause) return L; // every clock of the round stands still
  if (g.phase === 'cut' && g.cutDeadline != null) L.push({ t: soon(g, g.cutter, g.cutDeadline, g.cutDeadline - TIMES.CUT), run: () => doCut(g, 0.3 + 0.4 * rnd(g)) });   // (the drunk-high round: OUT or DEAD, the table cuts for him: soon)
  if (g.things) jointDue(g, L);
  drunkDue(g, L);   // (the drunk-high round: the cough, the fuse, OUT, DEAD, waking, on time on every screen)
  if (g.phase === 'deal' && g.deal) L.push({ t: g.deal.at, run: () => dealOne(g) });
  if (g.phase === 'roundEnd' && g.nextAt != null) L.push({ t: g.nextAt, run: () => newRound(g) });
  for (const S of g.seats) { const h = S.hold; if (h && !h.shown) L.push({ t: h.since + TIMES.HOLD_SHOW, run: () => { h.shown = true; emit(g, 'revealed', { seat: S.seat, cards: h.ids.map((id) => pub(g.cards[id])) }); } }); }
  for (const id in g.things || {}) { const T = g.things[id]; if (T.auto) L.push({ t: T.auto.until, run: () => autoEnd(g, id) }); }   // (the drinks round: a bot's timed pour, chug or raise ends)
  if (g.phase !== 'play') return L;
  if (g.final) { L.push({ t: g.final.at, run: () => finalGrab(g) }); return L; }
  for (const h of g.held) { const t = heldDue(g, h); if (t != null) L.push({ t, run: () => resolveHeld(g, h) }); }
  if (g.pick) L.push({ t: soon(g, g.pick.seat, g.pick.deadline, g.pick.deadline - TIMES.PICK), run: () => resolvePick(g, g.pick.seat, mostHeld(g, g.pick.seat), true) });
  if (g.openAce && g.openAce.mustDraw && g.openAce.drawDeadline != null) {
    const A = g.openAce, d = soon(g, A.seat, A.drawDeadline, A.setAt);
    if (gone(g, A.seat)) A.warn = 3;
    if (!(A.warn & 1) && d - 3 > A.setAt) L.push({ t: d - 3, run: () => { A.warn |= 1; emit(g, 'stall', { seat: A.seat, left: 3, what: 'ace' }); } });
    else if (!(A.warn & 2) && d - 1 > A.setAt) L.push({ t: d - 1, run: () => { A.warn |= 3; emit(g, 'stall', { seat: A.seat, left: 1, what: 'ace' }); } });
    L.push({ t: Math.max(d, g.now), run: () => aceDraw(g, true) });
  }
  if (g.turn >= 0 && g.turnDeadline != null) {
    const d = soon(g, g.turn, g.turnDeadline, g.turnAt ?? g.turnSetAt);
    if (gone(g, g.turn)) g.turnWarn = 3;   // (nobody to warn)
    if (!(g.turnWarn & 1) && d - 3 > g.turnSetAt) L.push({ t: d - 3, run: () => { g.turnWarn |= 1; emit(g, 'stall', { seat: g.turn, left: 3, what: 'turn' }); } });
    else if (!(g.turnWarn & 2) && d - 1 > g.turnSetAt) L.push({ t: d - 1, run: () => { g.turnWarn |= 3; emit(g, 'stall', { seat: g.turn, left: 1, what: 'turn' }); } });
    L.push({ t: d, run: () => turnTimeout(g) });
  }
  for (const S of g.seats) {
    const d = S.debts[0];
    if (!d || !d.active) continue;
    if (d.clicks > 0) L.push({ t: Math.max(d.nextGrabAt, g.now), run: () => { d.clicks--; grab(g, S.seat, false); } });
    if (gone(g, S.seat)) { L.push({ t: Math.max(soon(g, S.seat, d.deadline, d.actAt ?? d.setAt), d.nextGrabAt), run: () => grab(g, S.seat, true) }); continue; }
    if (!(d.warn & 1) && d.deadline - 3 > d.setAt) L.push({ t: d.deadline - 3, run: () => { d.warn |= 1; emit(g, 'stall', { seat: S.seat, left: 3, what: d.kind }); } });
    else if (!(d.warn & 2) && d.deadline - 1 > d.setAt) L.push({ t: d.deadline - 1, run: () => { d.warn |= 3; emit(g, 'stall', { seat: S.seat, left: 1, what: d.kind }); } });
    L.push({ t: Math.max(d.deadline, d.nextGrabAt), run: () => grab(g, S.seat, true) });
  }
  return L;
}
export function nextTime(g) { let t = null; for (const x of dueList(g)) if (t === null || x.t < t) t = x.t; return t; }

export function step(g, now) {
  const out = []; const prev = g.out; g.out = out;
  try {
    for (let guard = 0; guard < 100000; guard++) {
      let best = null;
      for (const x of dueList(g)) if (x.t <= now && (!best || x.t < best.t)) best = x;
      if (!best) break;
      g.now = Math.max(g.now, best.t);
      best.run();
    }
    g.now = Math.max(g.now, now);
  } finally { g.out = prev; }
  return out;
}

// ---------------------------------------------------------------------------------------------
// the cut and the deal
function doCut(g, at) {
  const L = g.deck.length;
  at = Math.min(0.9, Math.max(0.1, Number.isFinite(at) ? at : 0.5));
  const k = Math.min(L - 1, Math.max(1, Math.round(at * L))); // how many cards are lifted off the top
  const lifted = g.deck.slice(L - k), rest = g.deck.slice(0, L - k);
  const startId = lifted.shift(); // the bottom card of the lifted part
  g.deck = lifted.concat(rest); // the lifted part goes under: the cut is complete
  g.seenTop = 0;
  const c = g.cards[startId];
  g.pile = [{ id: startId, x: 0, z: 0, rot: (rnd(g) - 0.5) * 0.6, by: g.cutter }];
  g.cutDeadline = null;
  emit(g, 'cut', { seat: g.cutter, card: pub(c), at });
  g.phase = 'deal';
  g.deal = { k: 0, total: 6 * g.n, at: g.now + TIMES.DEAL_PAUSE };
}
function dealOne(g) {
  const D = g.deal;
  const seat = (g.first + (D.k % g.n)) % g.n; // one at a time, going round from the first player (dir 1)
  const id = drawTop(g);
  if (id >= 0) { g.seats[seat].hand.push(id); if (g.seats[seat].down.length) g.seats[seat].down.push(id); emit(g, 'dealt', { seat, id, card: pub(g.cards[id]) }); }
  D.k++;
  if (D.k >= D.total) { g.deal = null; startPlay(g); } else D.at = g.now + TIMES.DEAL_GAP;
}
// the start card acts (his table, 16 Dec 23:13)
function startPlay(g) {
  g.phase = 'play';
  g.landings = 1; // the start card landed
  const c = topCard(g), first = g.first;
  let turn = first;
  if (c.rank === '7') singleDebt(g, 'seven', 3, 1, g.cutter, first);
  else if (c.rank === 'JK') { g.pick = { seat: g.cutter, deadline: g.now + TIMES.PICK }; singleDebt(g, 'seven', 3, 1, g.cutter, first); }
  else if (c.rank === 'J') g.pick = { seat: g.cutter, deadline: g.now + TIMES.PICK };
  else if (c.rank === '8') { g.blocked = first; turn = nextOf(g, first); emit(g, 'block', { seat: first, by: g.cutter }); }
  else if (c.rank === 'Q') { if (g.n > 2) { g.dir = -g.dir; emit(g, 'reverse', { dir: g.dir, by: g.cutter }); turn = g.cutter; } }
  else if (c.rank === '2' && c.suit === 'D') singleDebt(g, 'diamonds', 1, 1, g.cutter, first);
  else if (c.rank === '2' && c.suit === 'C') singleDebt(g, 'clubs', 4, 1, g.cutter, g.dealer);
  else if (c.rank === '10' && c.suit === 'D') tenStack(g, g.cutter, 1);
  setTurn(g, turn);
  emit(g, 'start', { card: pub(c), turn: g.turn, dir: g.dir });
}

// ---------------------------------------------------------------------------------------------
// turns
function setTurn(g, seat) {
  g.turn = seat; g.turnDrawn = false; g.turnWarn = 0; g.turnSetAt = g.now; g.turnAt = g.now;   // (turnAt: when the turn came to him; an OUT seat's turn is played SKIP s after it, his grabs first)
  g.turnDeadline = g.seats[seat].debts.length || g.pick ? null : g.now + TIMES.TURN;
  emit(g, 'turn', { seat });
}
function startTurnClock(g) {
  if (g.turn < 0 || g.final || g.pick || g.seats[g.turn].debts.length) return;
  if (g.openAce && g.openAce.seat === g.turn) return aceClock(g);
  g.turnDeadline = g.now + TIMES.TURN; g.turnSetAt = g.now; g.turnWarn = 0;
}
function turnTimeout(g) {
  const s = g.turn;
  g.turnDeadline = null;
  if (g.openAce && g.openAce.seat === s) return aceAutoCover(g);
  if (!g.turnDrawn) { const id = drawTop(g); if (id >= 0) { giveCards(g, s, [id]); emit(g, 'draw', { seat: s, cards: [pub(g.cards[id])], shown: false, why: 'timeout', forced: true, eaten: 1 }); } }
  emit(g, 'pass', { seat: s, forced: true });
  setTurn(g, nextOf(g, s));
}
// ---------------------------------------------------------------------------------------------
// the open ace (his call of 17 Dec 02:45): putting an ace down commits him. He covers it with a card
// that fits it; holding none, he draws card after card (each draw with a penalty grab's allowance)
// until he holds one. The ace never goes back to the hand.
// what he could put on the open ace now, one card at a time (a joker or an ace is no cover as his last card)
export function aceCovers(g, seat) {
  const top = topCard(g), H = g.seats[seat].hand;
  return H.filter((id) => { const c = g.cards[id]; if (c.rank === 'A') return H.length >= 2; if (!closerFitsAce(c, top)) return false; return !(c.rank === 'JK' && H.length === 1); });
}
// which clock runs for the open ace: his turn's while he holds a cover, a draw's while he must draw
function aceClock(g) {
  const A = g.openAce; if (!A || g.final) return;
  const has = aceCovers(g, A.seat).length > 0;
  if (has) {
    if (A.mustDraw || g.turnDeadline == null) { g.turnDeadline = g.now + Math.max(A.mustDraw ? A.turnLeft : TIMES.TURN, TIMES.NEXT_GRAB); g.turnSetAt = g.now; g.turnWarn = 0; }
    A.mustDraw = false; A.drawDeadline = null;
  } else if (!A.mustDraw) {
    A.turnLeft = g.turnDeadline != null ? Math.max(0, g.turnDeadline - g.now) : TIMES.TURN;
    g.turnDeadline = null;
    A.mustDraw = true; A.drawDeadline = g.now + (A.drawn ? TIMES.NEXT_GRAB : TIMES.FIRST_GRAB); A.setAt = g.now; A.warn = 0;
  }
}
// one card off the deck for the open ace (his click, or the game's when the allowance runs out)
function aceDraw(g, forced) {
  const A = g.openAce, s = A.seat;
  const id = drawTop(g);
  if (id < 0) { // deck and pile both empty: the ace stays on the table with no owner; the turn passes
    g.openAce = null; g.turnDeadline = null;
    emit(g, 'pass', { seat: s, forced: true, why: 'nocards' });
    return setTurn(g, nextOf(g, s));
  }
  giveCards(g, s, [id]); A.drawn++;
  emit(g, 'draw', { seat: s, cards: [pub(g.cards[id])], shown: true, why: 'ace', forced: !!forced, eaten: A.drawn }); // shown to everyone (his 17 Dec 19:42)
  // a cover now: his turn's clock goes on (with what was left of it); none: the next draw's allowance
  if (aceCovers(g, s).length) aceClock(g);
  else { A.mustDraw = true; A.drawDeadline = g.now + TIMES.NEXT_GRAB; A.setAt = g.now; A.warn = 0; }
}
// his turn's time ran out while he holds a cover: the game puts the first one on the ace for him
function aceAutoCover(g) {
  const A = g.openAce, s = A.seat, H = g.seats[s].hand;
  const ids = aceCovers(g, s).sort((a, b) => (g.cards[a].rank === 'A') - (g.cards[b].rank === 'A') || fanOrder(g.cards[a], g.cards[b]));
  if (!ids.length) return aceClock(g);
  const r = validatePlay(g, s, [ids[0]]);
  if (!r.ok) { emit(g, 'pass', { seat: s, forced: true }); g.openAce = null; return setTurn(g, nextOf(g, s)); }
  void H;
  applyPlay(g, s, r, { x: 0, z: 0, rot: 0 }, true);
  if (g.openAce && g.openAce.seat === s && g.turnDeadline != null) { g.turnDeadline = g.now + TIMES.NEXT_GRAB; g.turnSetAt = g.now; g.turnWarn = 0; } // another ace: a short clock for it
}
function mostHeld(g, seat) {
  const n = { S: 0, H: 0, D: 0, C: 0 };
  for (const id of g.seats[seat].hand) { const c = g.cards[id]; if (n[c.suit] !== undefined && c.rank !== 'J') n[c.suit]++; }
  let best = 'S'; for (const s of SUITS) if (n[s] > n[best]) best = s;
  return best;
}
function resolvePick(g, seat, suit, forced) {
  g.pick = null; g.wantSuit = suit;
  emit(g, 'suit', { seat, suit, forced: !!forced });
  startTurnClock(g);
}

// ---------------------------------------------------------------------------------------------
// penalties
function newDebt(g, seat, kind, left, chain) {
  return { n: ++g.debtSeq, seat, kind, left, drawn: 0, grab: kind === 'ten' ? left : kind === 'diamonds' ? 1 : grabFor(left), active: false, deadline: null, setAt: 0, warn: 0, ids: [], born: g.landings, chain, clicks: 0, nextGrabAt: 0 };
}
function addDebt(g, seat, d) {
  const S = g.seats[seat];
  S.debts.push(d);
  if (d.kind !== 'diamonds') g.maxOwed = Math.max(g.maxOwed, d.left);
  if (S.debts[0] === d) activate(g, seat);
  if (g.turn === seat) g.turnDeadline = null; // his turn waits until he has paid
}
function activate(g, seat) {
  const d = g.seats[seat].debts[0]; if (!d || d.active) return;
  d.active = true; d.deadline = g.now + TIMES.HIT_GRACE + (d.kind === 'ten' ? TIMES.TEN_GRAB : TIMES.FIRST_GRAB); d.setAt = g.now; d.warn = 0; d.clicks = 0;
  d.nextGrabAt = g.now; d.actAt = g.now;   // (actAt: the drunk-high round, an OUT seat's grabs come one after another from SKIP s after it)
}
function removeDebt(g, d) {
  const S = g.seats[d.seat], i = S.debts.indexOf(d);
  if (i < 0) return false;
  S.debts.splice(i, 1);
  if (d.chain && d.chain.kind === 'ten') { if (d.chain.debts[d.seat] === d) d.chain.debts[d.seat] = null; }
  if (i === 0) { if (S.debts.length) activate(g, d.seat); else if (d.seat === g.turn) startTurnClock(g); }   // (his own: another's payment leaves the clock of the one on turn alone)
  return true;
}
const inQueue = (g, d) => !!d && g.seats[d.seat].debts.includes(d);
// one target (7/joker, 2 of diamonds, 2 of clubs): `rest` is what was not yet paid and moves on
function singleDebt(g, kind, amount, cards, from, target) {
  const prev = g.chain && g.chain.kind === kind ? g.chain : null;
  const chain = { kind, stack: (prev ? prev.stack : 0) + cards, amount, from, target, debt: null };
  const d = newDebt(g, target, kind, amount, chain);
  chain.debt = d;
  g.chain = chain;
  addDebt(g, target, d);
  emit(g, 'debt', { kind, stack: chain.stack, total: amount, from, targets: [target], left: { [target]: amount } });
}
function moveSingle(g, kind, perCard, cards, from, target) {
  let rest = 0;
  if (g.chain && g.chain.kind === kind && inQueue(g, g.chain.debt)) { rest = g.chain.debt.left; removeDebt(g, g.chain.debt); }
  singleDebt(g, kind, rest + perCard * cards, cards, from, target);
}
// the 10 of diamonds: a stack; the latest player owes nothing, everyone else the total minus what he drew for it
function tenStack(g, from, cards) {
  let T = g.ten && g.ten.debts.some((d) => inQueue(g, d)) ? g.ten : null;
  if (!T) T = { kind: 'ten', stack: 0, total: 0, from, drawn: new Array(g.n).fill(0), debts: new Array(g.n).fill(null) };
  T.stack += cards; T.total += 2 * cards; T.from = from;
  g.ten = T; g.chain = T;
  const left = {};
  for (let i = 0; i < g.n; i++) {
    const d = T.debts[i];
    if (i === from) { if (inQueue(g, d)) removeDebt(g, d); T.debts[i] = null; continue; }
    const owe = T.total - T.drawn[i];
    if (owe <= 0) continue;
    left[i] = owe;
    if (inQueue(g, d)) { d.left = owe; d.grab = owe; d.born = g.landings; g.maxOwed = Math.max(g.maxOwed, owe); }
    else { const nd = newDebt(g, i, 'ten', owe, T); T.debts[i] = nd; addDebt(g, i, nd); }
  }
  emit(g, 'debt', { kind: 'ten', stack: T.stack, total: T.total, from, targets: Object.keys(left).map(Number), left });
}
// one grab off the deck for the seat's first penalty (forced: the game takes it for him)
function grab(g, seat, forced) {
  const S = g.seats[seat], d = S.debts[0];
  if (!d || !d.active) return;
  const why = forced && !g.final ? 'timeout' : g.final ? 'final' : d.kind;
  if (d.kind === 'diamonds') {
    const k = huntGrab(d.drawn), took = [], back = [];
    for (let j = 0; j < k; j++) {
      const id = drawTop(g); if (id < 0) break;
      if (d.left > 0) { took.push(id); if (g.cards[id].suit === 'D') d.left--; } else back.push(id);
    }
    // the cards after the diamond that completed it go back on top of the deck, in the same order, seen
    for (let j = back.length - 1; j >= 0; j--) g.deck.push(back[j]);
    g.seenTop = Math.min(g.deck.length, g.seenTop + back.length);
    giveCards(g, seat, took); d.ids.push(...took); d.drawn += took.length;
    if (took.length) emit(g, 'draw', { seat, cards: took.map((id) => pub(g.cards[id])), shown: true, why, forced: !!forced || !!g.final, eaten: d.drawn, kind: d.kind });
    if (back.length) emit(g, 'putback', { seat, cards: back.map((id) => pub(g.cards[id])) });
    if (!took.length && d.left > 0) return dropDebt(g, d);
  } else {
    const k = d.kind === 'ten' ? d.left : Math.min(d.grab, d.left), took = [];
    for (let j = 0; j < k; j++) { const id = drawTop(g); if (id < 0) break; took.push(id); }
    giveCards(g, seat, took); d.ids.push(...took); d.drawn += took.length; d.left -= took.length;
    if (d.kind === 'ten') d.chain.drawn[seat] += took.length;
    if (took.length) emit(g, 'draw', { seat, cards: took.map((id) => pub(g.cards[id])), shown: false, why, forced: !!forced || !!g.final, eaten: d.drawn, kind: d.kind });
    if (took.length < k) return dropDebt(g, d);
  }
  if (d.left <= 0) {
    S.paidAt = g.now; // (a click still on its way to the deck must not become his turn's draw: TIMES.AFTER_PAID)
    emit(g, 'paid', { seat, kind: d.kind, eaten: d.drawn });
    removeDebt(g, d);
  } else {
    d.deadline = g.now + TIMES.NEXT_GRAB; d.setAt = g.now; d.warn = 0; d.nextGrabAt = g.now + TIMES.GRAB_MIN;
  }
}
// deck and pile both empty: whatever is still owed is dropped
function dropDebt(g, d) { g.seats[d.seat].paidAt = g.now; emit(g, 'paid', { seat: d.seat, kind: d.kind, eaten: d.drawn, dropped: d.left }); d.left = 0; removeDebt(g, d); }

// ---------------------------------------------------------------------------------------------
// the pause (SPEC 10) and the 2-second grace with its held accusations (SPEC 6)
// what a pause refuses (a play bounces): everything that moves the round on
const FROZEN = new Set(['play', 'draw', 'pass', 'suit', 'cut', 'lastcard', 'accuse']);
// every clock of the round moves on by dt (a pause has ended): each carries on from where it stopped
function shiftClocks(g, dt) {
  if (!(dt > 0)) return;
  const sh = (o, k) => { if (o && Number.isFinite(o[k])) o[k] += dt; };
  sh(g, 'cutDeadline'); sh(g.deal, 'at'); sh(g, 'nextAt'); sh(g.final, 'at'); sh(g.pick, 'deadline');
  sh(g, 'turnDeadline'); sh(g, 'turnSetAt'); sh(g, 'turnAt');
  if (g.openAce) { sh(g.openAce, 'drawDeadline'); sh(g.openAce, 'setAt'); }
  for (const S of g.seats) {
    for (const d of S.debts) { sh(d, 'deadline'); sh(d, 'setAt'); sh(d, 'nextGrabAt'); sh(d, 'actAt'); }
    sh(S.hold, 'since'); sh(S, 'graceUntil'); sh(S.reach, 'lands'); sh(S.carry, 'endAt'); sh(S, 'beerAt');
    sh(S.dk, 'at'); if (S.dk) for (const q of S.dk.d) q[1] += dt; sh(S.zz, 'at'); sh(S.zz, 'end'); sh(S, 'hang');   // (the drunk-high round: the pool stands still in a pause too)
  }
  if (!pauseLimited(g)) for (const id of JOINTS) { const J = g.things && g.things[id] && g.things[id].j; if (J) { sh(J, 'at'); sh(J, 'burn'); sh(J.on, 'since'); sh(J.on, 'lit'); sh(g.things[id].offer, 'until'); } }   // (the joint round)
  if (!pauseLimited(g)) for (const id in g.things || {}) { const T = g.things[id]; sh(T.auto, 'until'); for (const o of [T.pour, T.drink]) if (o) { sh(o, 'since'); sh(o, 'from'); } } // (the drinks round: alone with bots a pause stops the pour and the drink with the picture)
}
// he is putting cards down that would leave him on exactly 1: a bot's card between its reach and its landing,
// a person's card in his right hand (online) and for CARRY_TAIL after it lets go
function puttingDown(g, seat) {
  const S = g.seats[seat], n = S.hand.length, C = S.carry;
  if (S.reach && n - S.reach.n === 1) return true;
  if (C && C.n > 0) return n - C.n === 1;
  return !!C && n === 2 && g.now < C.endAt; // it has just let go of one of two: the play is on its way
}
const graceOn = (g, seat) => g.seats[seat].hand.length === 1 && g.seats[seat].graceUntil > g.now;
// when a held accusation is judged: once he is not putting a card down any more and his 2 s are over (null: not yet known)
function heldDue(g, h) {
  const S = g.seats[h.target], n = S.hand.length, C = S.carry;
  if (S.reach && n - S.reach.n === 1) return null; // his card is in the air: judged after it lands (or comes back)
  if (C && C.n > 0 && n - C.n === 1) return null; // in his hand still
  let t = g.now;
  if (C && C.n === 0 && n === 2 && C.endAt > g.now) t = Math.max(t, C.endAt);
  if (n === 1 && S.graceUntil > g.now) t = Math.max(t, S.graceUntil);
  return t;
}
function resolveHeld(g, h) {
  const i = g.held.indexOf(h); if (i >= 0) g.held.splice(i, 1);
  if (g.phase !== 'play' || g.final) return;
  judge(g, h.by, h.target);
}
// NISI REKAO judged now: right when he is on 1 card without having said it and his 2 s are over
function judge(g, by, target) {
  const right = catchable(g, target);
  emit(g, 'accuse', { by, target, right });
  if (right) {
    const T = g.seats[target]; T.missed = false;
    handed(g, target, 2);
  }
}
// n cards the game itself puts into somebody's hand. more: { cheat: who caught him } or { finger: at whom he pointed for nothing } (`fine`): those don't come through the air, they are there
function handed(g, seat, n, more = null) {
  const took = []; for (let k = 0; k < n; k++) { const id = drawTop(g); if (id >= 0) took.push(id); }
  giveCards(g, seat, took);
  if (g.openAce && g.openAce.seat === seat) aceClock(g);
  if (took.length) emit(g, 'draw', { seat, cards: took.map((id) => pub(g.cards[id])), shown: false, why: 'caught', forced: true, eaten: took.length, ...more });
}
// a bot has started putting n cards down; they land at `lands` (the runner judges the play then): the reach event
export function reach(g, seat, ev) { g.seats[seat].reach = { n: ev.n, lands: ev.lands }; g.log.push(ev); return ev; }
// of these cards of his, the ones turned round to the table (public already): a reach or a hold names them, so the
// picture takes that card out of the fan and not another
export function shownOf(g, seat, ids) { const S = g.seats[seat]; return S && Array.isArray(ids) ? ids.filter((id) => S.shown.includes(id)) : []; }
// a person's right hand carries n cards (online, from the hand he sends; 0: it let go)
export function setCarry(g, seat, n) {
  const S = g.seats[seat]; if (!S) return;
  n = Math.max(0, Math.round(Number(n) || 0));
  if (n > 0) S.carry = { n, endAt: Infinity };
  else if (S.carry && S.carry.n > 0) S.carry = { n: 0, endAt: g.now + TIMES.CARRY_TAIL };
}

// ---------------------------------------------------------------------------------------------
// intents
export function act(g, seat, intent, now) {
  const out = step(g, now);
  const prev = g.out; g.out = out;
  let r;
  try {
    g.now = Math.max(g.now, now);
    if (intent && intent.carried && g.seats[seat]) g.seats[seat].reach = null; // the bot's card has come down (or back)
    r = validate(g, seat, intent);
    if ((r.ok || r.bounce) && UP_FIRST.has(intent.type) && g.seats[seat].down.length) pickUp(g, seat, intent.type);
    if (r.ok) apply(g, seat, intent, r);
    else if (r.bounce) emit(g, 'bounce', { seat, cards: r.cards.map(pub), why: intent.carried ? 'beaten' : r.why }); // a bot's card that was in the air when the table changed
  } finally { g.out = prev; }
  return { ok: r.ok, why: r.ok ? null : r.why, events: out };
}
export function check(g, seat, intent) { return validate(g, seat, intent); }

function validate(g, seat, intent) {
  const no = (why) => ({ ok: false, why });
  if (!intent || typeof intent !== 'object' || !(seat >= 0 && seat < g.n)) return no('bad');
  const S = g.seats[seat];
  if (gone(g, seat)) return no('out');   // (the drunk-high round: OUT or DEAD, nothing he does counts)
  if (g.pause && FROZEN.has(intent.type)) return intent.type === 'play' ? validatePlay(g, seat, intent.cards) : no('paused');
  switch (intent.type) {
    case 'pause':
      if (!S.human) return no('bot');
      if (g.pause) return no('paused');
      if (!['cut', 'deal', 'play', 'roundEnd'].includes(g.phase)) return no('phase');
      return pauseLimited(g) && S.pausesUsed >= TIMES.PAUSES ? no('none left') : { ok: true };
    case 'resume': {
      if (!g.pause) return no('none');
      if (!S.human) return no('bot');
      const P = g.pause;
      return seat === P.by || !pauseLimited(g) || !g.seats[P.by].human || g.now >= P.since + TIMES.RESUME_OTHERS - 1e-9 ? { ok: true } : no('wait');
    }
    case 'cut': return g.phase === 'cut' && seat === g.cutter ? { ok: true } : no('turn');
    // CAUGHT WITH THE HOLOGRAM WATCH (his 31 Dec: "you get 10 cards teleported to your hand"), only at the club's tables in the place: the page that runs the table says it (seat-play.js), it is no word of a friend's (net/session.js INTENTS)
    case 'fine': return g.pause ? no('paused') : g.phase === 'play' && !g.final && S.hand.length && intent.n >= 1 && intent.n <= 10 ? { ok: true } : no('phase');
    case 'say': return cleanText(intent.text) && (intent.target === -1 || (Number.isInteger(intent.target) && intent.target >= 0 && intent.target < g.n && intent.target !== seat)) && !(g.now < S.sayUntil) ? { ok: true } : no('soon');   // (the online round: a plain line to one or to all, not an insult)
    case 'taunt': return TAUNTS.includes(intent.kind) && (intent.kind !== 'gesture' || GESTURES.includes(intent.g)) && (intent.target === -1 || (intent.target >= 0 && intent.target < g.n && intent.target !== seat)) && g.now >= S.tauntUntil ? { ok: true } : no('taunt');
    case 'prop': if (intent.g === 'beer') { const why = beerWhy(g, seat, intent); return why ? no(why) : { ok: true }; }
      if (intent.g === 'glug') { const T = g.things && g.things[intent.id]; if (!BEER.IDS.includes(intent.id) || !T || T.by !== seat) return no('not'); } // (a swig of beer: from the bottle in his own hand)
      else if (intent.g === 'swig' && ownerOf(intent.id) >= 0) { const T = g.things && g.things[intent.id]; if (T && T.by >= 0 && T.by !== seat) return no('held'); } // (his glass in someone else's hand)
      if (RADIO_G.has(intent.g)) return radioOk(g, S, intent) ? { ok: true } : no('radio');
      if (intent.g === 'seed') { const T = g.things && g.things.bowl; if (T && T.by >= 0 && T.by !== seat) return no('held'); if (T && !(T.left > 0)) return no('empty'); }   // (the chips round: a chip thrown comes out of the bowl)
      return PROPS.includes(intent.g) && propIdOk(intent.id, seat, intent.g) && (intent.target === undefined || intent.target === -1 || (Number.isInteger(intent.target) && intent.target >= 0 && intent.target < g.n && intent.target !== seat)) && (g.pause ? S.propsPaused < PROP_PAUSE_MAX : g.now >= S.propUntil) ? { ok: true } : no('prop');
    case 'roll': { const why = g.tray ? rollWhy(g, seat, intent) : 'bad'; return why ? no(why) : { ok: true }; }   // (the joint round)
    case 'thing': { const why = thingWhy(g, seat, intent); return why ? no(why) : { ok: true }; }
    case 'point': return intent.target === -1 || (Number.isInteger(intent.target) && intent.target >= 0 && intent.target < g.n && intent.target !== seat) ? { ok: true } : no('bad');
    // handling the pile: allowed any time (a pause included), never changes a rule. A tidy squares the landed cards (server-side:
    // every screen gets the same pile); a peek is only seen (an event), a hold lifts the top cards' edge for as long as it lasts
    case 'tidy': return g.pile.length >= 2 && g.now >= (S.tidyUntil ?? -Infinity) ? { ok: true } : no('tidy');
    // (the fixes round, 21 Dec) a peek carries how many cards his clicks or his hold have lifted (n, 1..5): a new count while his peek is up
    // is passed on at once (no gap: at most five a peek), so every screen lifts the same cards he does
    case 'peek': return intent.on === false || (S.peekN != null && peekCount(intent.n) != null && peekCount(intent.n) !== S.peekN) || (g.pile.length >= 2 && g.now >= (S.peekAt ?? -Infinity) + PILE_HAND.PEEK_GAP) ? { ok: true } : no('peek');
    case 'lastcard': return g.phase === 'play' && !g.final ? { ok: true } : no('phase');
    case 'accuse':
      if (g.phase !== 'play' || g.final) return no('phase');
      if (!(intent.target >= 0 && intent.target < g.n) || intent.target === seat) return no('bad');
      if (S.accusedAt === g.landings || g.held.some((h) => h.by === seat)) return no('used'); // one accusation per card landed (a held one counts)
      return { ok: true };
    case 'suit': return g.phase === 'play' && g.pick && g.pick.seat === seat && SUITS.includes(intent.suit) ? { ok: true } : no('turn');
    case 'pass':
      if (g.phase !== 'play' || g.final || g.turn !== seat || g.pick || S.debts.length || g.openAce) return no('turn');
      return g.turnDrawn ? { ok: true } : no('draw first');
    case 'draw': {
      if (g.phase !== 'play' || g.final) return no('phase');
      const d = S.debts[0];
      if (d && d.active) return { ok: true, penalty: true };
      if (g.openAce && g.openAce.seat === seat) return aceCovers(g, seat).length ? no('cover') : { ok: true, aceDraw: true }; // he draws for his ace only while he holds no cover
      if (g.turn !== seat || g.pick || g.openAce || g.turnDrawn) return no('turn');
      // his penalty cards are still coming in: a click now was meant for them (or the clock took them first), not for his turn's card
      if (S.human && S.paidAt != null && g.now - S.paidAt < TIMES.AFTER_PAID - 1e-9) return no('just paid');
      return { ok: true };
    }
    case 'hold': {
      if (g.phase !== 'play' || g.final) return no('phase');
      const ids = intent.cards;
      if (!Array.isArray(ids) || !ids.length || ids.length > 8 || new Set(ids).size !== ids.length || !ids.every((id) => S.hand.includes(id))) return no('bad');
      return { ok: true };
    }
    case 'unhold': return S.hold ? { ok: true } : no('none');
    case 'flip': { // a card of his own hand turned round to the table (the flip round, 17 Dec 16:06): any moment of a round, a pause too
      if (g.phase !== 'deal' && g.phase !== 'play') return no('phase');
      const ids = intent.cards;
      return Array.isArray(ids) && ids.length === 1 && S.hand.includes(ids[0]) ? { ok: true } : no('bad');
    }
    // laid face down in front of him / picked up (the down round, key C): any moment of a deal or play, a pause too (like flip); people only
    case 'down': if (g.phase !== 'deal' && g.phase !== 'play') return no('phase'); if (!S.human) return no('bot'); return S.hand.length && !S.down.length ? { ok: true } : no(S.down.length ? 'down' : 'none');
    case 'up': return S.down.length ? { ok: true } : no('none');
    case 'play': return validatePlay(g, seat, intent.cards);
    default: return no('bad');
  }
}

// one validation for every play: who may put these cards down now, and as what
function validatePlay(g, seat, ids) {
  const S = g.seats[seat];
  if (!Array.isArray(ids) || !ids.length || ids.length > 8) return { ok: false, why: 'bad' };
  const set = new Set(ids);
  if (set.size !== ids.length || !ids.every((id) => S.hand.includes(id))) return { ok: false, why: 'bad' };
  const cards = ids.map((id) => g.cards[id]);
  const bounce = (why) => ({ ok: false, why, bounce: true, cards });
  if (g.pause) return bounce('paused');
  if (g.phase !== 'play' || g.final) return bounce('turn');
  const locked = lockedIds(g, seat);
  if (cards.some((c) => locked.includes(c.id))) return bounce('locked');
  // shape: aces first (an ace chain), then one group of identical cards (the closer, or the whole play)
  let na = 0; while (na < cards.length && cards[na].rank === 'A') na++;
  const group = cards.slice(na);
  if (group.some((c) => c.rank === 'A')) return bounce('fit');
  if (group.length && !group.every((c) => identical(c, group[0]))) return bounce('fit');
  if (group.length > (isJoker(group[0] || {}) ? 4 : 3)) return bounce('fit');
  const top = topCard(g), first = cards[0], ul = g.mode.uletanje;
  const ident = identical(first, top);
  const myTurn = g.turn === seat;
  let kind;
  if (S.debts.length) {
    // the one who owes plays nothing but an answer to the penalty he has reached
    const d = S.debts[0];
    if (na || !d.active || !g.chain || !(d.chain === g.chain && (g.chain.kind === 'ten' || g.chain.debt === d))) return bounce('locked');
    let ans = false;
    if (d.kind === 'seven') ans = (myTurn || (ul && ident)) && (first.rank === '7' || first.rank === 'JK'); // any 7 or a joker, on a 7 or a joker (his correction, 03:00)
    else if (d.kind === 'diamonds') ans = (myTurn || (ul && ident)) && first.rank === '2' && first.suit === 'D';
    else ans = ul && ident; // clubs and ten: only the identical card, jumped in
    if (!ans) return bounce('locked');
    kind = 'answer';
  } else if (g.openAce) {
    if (g.openAce.seat === seat) {
      if (!na && !closerFitsAce(first, top)) return bounce('fit');
      kind = 'acecont';
    } else {
      if (!(ul && ident)) return bounce('turn');
      kind = 'steal';
    }
  } else if (g.pick) {
    if (!(ul && ident)) return bounce('turn');
    kind = 'jump';
  } else if (ul && ident) kind = 'jump'; // identical to the top: anyone, any moment (ULETANJE)
  else if (myTurn) {
    if (!fits(g, first, top)) return bounce('fit');
    kind = 'turn';
  } else return bounce('turn');
  // the ace: never alone; started only with a complete chain in hand
  const after = S.hand.filter((id) => !set.has(id)).map((id) => g.cards[id]);
  // a joker is never the last card (his rule of 17 Dec): alone, several, an ace chain's closer or a jump-in
  if (!after.length && cards[cards.length - 1].rank === 'JK') return bounce('joker');
  let win = after.length === 0, steal = false;
  if (na) {
    const lastAce = cards[na - 1];
    if (group.length) { if (!closerFitsAce(group[0], lastAce)) return bounce('ace'); }
    // an ace never finishes, a jump-in included (his 17 Dec 19:41); laid as his last card (19:42) it lies open and he draws,
    // each card shown, until he finds one that goes on it
    else win = false;
  }
  return { ok: true, kind, na, group, cards, jump: kind === 'steal' || (kind === 'jump' || kind === 'answer') && !myTurn, win, steal };
}
// a clap at someone is ironic when the most recent thing that happened to him in the last 12 s was bad
// (he drew, a card of his bounced, he was blocked), genuine when it was good (he hit someone with a
// penalty card or an 8, jumped in, said POSLEDNJA KARTA, won) or nothing happened
export const CLAP_WINDOW = 12;
function clapIsIronic(g, target) {
  for (let i = g.log.length - 1; i >= 0; i--) {
    const e = g.log[i];
    if (e.t < g.now - CLAP_WINDOW) break;
    if ((e.type === 'draw' || e.type === 'bounce' || e.type === 'block') && e.seat === target) return true;
    if (e.type === 'play' && e.seat === target && (e.jump || ['7', 'JK', '8'].includes(e.cards.at(-1).rank) || (e.cards.at(-1).rank === '2' && 'CD'.includes(e.cards.at(-1).suit)) || (e.cards.at(-1).rank === '10' && e.cards.at(-1).suit === 'D'))) return false;
    if ((e.type === 'lastcard' || e.type === 'win') && e.seat === target) return false;
  }
  return false;
}
// a card fits the top (the jack and the joker are their own rule)
export function fits(g, c, top) {
  if (!top) return true;
  if (c.rank === 'JK') return top.rank !== 'J';
  if (c.rank === 'J') return top.rank !== 'J' && top.rank !== 'JK';
  if (top.rank === 'JK') return c.rank === '7' || (!!g.wantSuit && c.suit === g.wantSuit); // a joker is the 7 of the symbol it took
  if (top.rank === 'J') return !!g.wantSuit && c.suit === g.wantSuit;
  return c.suit === top.suit || c.rank === top.rank;
}

function apply(g, seat, intent, r) {
  const S = g.seats[seat];
  switch (intent.type) {
    case 'cut': return doCut(g, Number(intent.at));
    case 'fine': return handed(g, seat, Math.round(intent.n), intent.wrong ? { finger: intent.by } : { cheat: intent.by });
    case 'say': { S.sayUntil = g.now + 1; emit(g, 'say', { seat, target: intent.target, text: cleanText(intent.text) }); break; }
    case 'taunt': { S.tauntUntil = g.now + TIMES.TAUNT; const line = intent.kind === 'insult' && isLine(intent.line) ? intent.line : null; // (a numbered line of the wheel: its own Serbian text, whatever `text` says; each screen shows it in its own language)
      const text = line != null ? INSULT_LINES[line][0] : intent.kind === 'insult' ? cleanText(intent.text) : ''; emit(g, 'taunt', { by: seat, target: intent.target, kind: intent.kind, text: text || null, ...(line != null ? { line } : {}), ...(intent.kind === 'clap' && intent.target >= 0 ? { ironic: clapIsIronic(g, intent.target) } : {}), ...(intent.kind === 'gesture' ? { g: intent.g, dur: GESTURE_T[intent.g] } : {}) }); return; }
    case 'thing': return applyThing(g, seat, intent);
    case 'roll': return applyRoll(g, seat, intent);
    case 'point': S.pointing = intent.target; emit(g, 'point', { by: seat, target: intent.target }); return;
    case 'tidy': S.tidyUntil = g.now + PILE_HAND.TIDY_GAP; tidyPile(g); emit(g, 'tidy', { by: seat }); return;
    case 'peek': {
      const n = peekCount(intent.n), more = intent.on !== false && S.peekN != null && n != null && n !== S.peekN;
      if (intent.on !== false && !more) S.peekAt = g.now;
      S.peekN = intent.on === false ? null : n ?? S.peekN ?? 1;
      emit(g, 'peek', { by: seat, on: intent.on !== false, ...(intent.on !== false && n != null ? { n } : {}) }); return;
    }
    case 'lastcard':
      // inside his 2 s grace after the card that left him on 1: said in time (his cloud comes up)
      if (forgotLast(g, seat) && S.graceUntil > g.now) { S.missed = false; S.saidLast = true; } else S.said = true;
      emit(g, 'lastcard', { seat }); return;
    case 'accuse': {
      S.accusedAt = g.landings;
      // at someone putting a card down, or inside his 2 s grace: held, and judged when they are over (no event now)
      if (puttingDown(g, intent.target) || graceOn(g, intent.target)) { g.held.push({ by: seat, target: intent.target, at: g.now }); return; }
      return judge(g, seat, intent.target);
    }
    case 'prop': {
      if (intent.g === 'beer') { // a bottle thrown: gone for the deal; his gap starts (BEER)
        g.beers[intent.id] = 0; S.beerAt = g.now; { const T = g.things && g.things[intent.id]; if (T) { T.by = -1; T.p = null; } } // (a bot's throw: from where it lies)
        emit(g, 'prop', { by: seat, g: 'beer', id: intent.id, target: intent.target, v: 0, beers: { ...g.beers } }); return;
      }
      if (RADIO_G.has(intent.g)) { // the radio: its own allowance; the new state on the event, so every screen sets the same
        if (g.pause) S.radioPaused++; else { S.radioTok = radioTokens(g, S) - 1; S.radioAt = g.now; }
        const R = g.radio; if (intent.g === 'radio') R.on = intent.v; else if (intent.g === 'rtune') R.st = intent.v; else R.vol = intent.v;
        emit(g, 'prop', { by: seat, g: intent.g, id: typeof intent.id === 'string' ? intent.id : 'radio', target: -1, v: intent.v, radio: { ...R } }); return;
      }
      if (intent.g === 'swig' && isGlass(intent.id) && g.things && g.things[intent.id]) { // (the drinks round: a bot's swig drinks what is in its glass)
        const T = g.things[intent.id], amt = Math.min(T.lv || 0, DRINK.BOT_SIP); T.lv = Math.max(0, (T.lv || 0) - amt); addDrunk(g, S, amt);
        if (g.pause) S.propsPaused++; else S.propUntil = g.now + PROP_GAP; emit(g, 'prop', { by: seat, g: 'swig', id: intent.id, target: -1, v: 0, got: r4(amt), ...drinkState(g) }); return;
      }
      if (intent.g === 'seed' && g.things && g.things.bowl) { const B = g.things.bowl; B.left = Math.max(0, B.left - 1); if (g.pause) S.propsPaused++; else S.propUntil = g.now + PROP_GAP; emit(g, 'prop', { by: seat, g: 'seed', id: 'bowl', target: Number.isInteger(intent.target) ? intent.target : -1, v: Number.isFinite(intent.v) ? Math.max(0, Math.min(15, Math.round(intent.v))) : 0, left: B.left }); return; }   // (the chips round: a chip out of the bowl)
      if (g.pause) S.propsPaused++; else S.propUntil = g.now + PROP_GAP; emit(g, 'prop', { by: seat, g: intent.g, ...(typeof intent.id === 'string' ? { id: intent.id } : {}), target: Number.isInteger(intent.target) ? intent.target : -1, v: Number.isFinite(intent.v) ? Math.max(0, Math.min(15, Math.round(intent.v))) : 0 }); return; }
    case 'pause': {
      const lim = pauseLimited(g);
      for (const T of g.seats) { T.propsPaused = 0; T.radioPaused = 0; T.thingPaused = 0; }
      if (lim) S.pausesUsed++;
      g.pause = { by: seat, since: g.now };
      emit(g, 'pause', { by: seat, left: lim ? TIMES.PAUSES - S.pausesUsed : null });
      return;
    }
    case 'resume': {
      const dur = Math.max(0, g.now - g.pause.since);
      g.pause = null;
      shiftClocks(g, dur);
      emit(g, 'resume', { by: seat, dur });
      return;
    }
    case 'suit': return resolvePick(g, seat, intent.suit, false);
    case 'pass': emit(g, 'pass', { seat, forced: false }); setTurn(g, nextOf(g, seat)); return;
    case 'draw': {
      if (r.aceDraw) return aceDraw(g, false);
      if (r.penalty) {
        const d = S.debts[0];
        if (g.now >= d.nextGrabAt && d.clicks === 0) grab(g, seat, false);
        else d.clicks = Math.min(d.clicks + 1, 8); // too fast: taken as soon as the last grab has reached the hand
        return;
      }
      g.turnDrawn = true;
      const id = drawTop(g);
      if (id >= 0) { giveCards(g, seat, [id]); emit(g, 'draw', { seat, cards: [pub(g.cards[id])], shown: false, why: 'turn', forced: false, eaten: 1 }); }
      return;
    }
    case 'hold': { // (in a pause its 2 s start when the pause ends) `ago`: the card has been out of his fan that long already (his screen tells it after a short beat, so a quick play never sends one): its 2 s count from when it left
      const ago = Math.min(1.5, Math.max(0, Number(intent.ago) || 0));
      S.hold = { ids: intent.cards.slice(), since: (g.pause ? g.pause.since : g.now) - ago, shown: false }; emit(g, 'hold', { seat, n: S.hold.ids.length, shown: shownOf(g, seat, S.hold.ids) }); return;
    }
    case 'unhold': S.hold = null; emit(g, 'unhold', { seat }); return;
    case 'flip': { // toggles; turned out, its face is everyone's (the event carries it), turned back it carries only the id
      const id = intent.cards[0], on = !S.shown.includes(id);
      S.shown = on ? [...S.shown, id] : S.shown.filter((x) => x !== id);
      emit(g, 'flip', { seat, card: on ? pub(g.cards[id]) : { id }, on });
      return;
    }
    case 'down': return layDown(g, seat);
    case 'up': return pickUp(g, seat, 'up');
    case 'play': return applyPlay(g, seat, r, intent.drop);
  }
}
// LAID FACE DOWN (the down round, 20 Dec; his 14:30 "put cards on the table facing down while you do some of these stuff"). His whole hand
// goes onto the cloth in front of him, face down; it is still his hand for every rule (PLACES: down, a part of the hand). A card held out
// goes back first, a card turned round turns back. Cards the game gives him meanwhile join the stack (giveCards, dealOne).
function layDown(g, seat) {
  const S = g.seats[seat];
  if (S.hold) { S.hold = null; emit(g, 'unhold', { seat }); }
  for (const id of S.shown) emit(g, 'flip', { seat, card: { id }, on: false });
  S.shown = [];
  S.down = S.hand.slice().sort((a, b) => fanOrder(g.cards[a], g.cards[b]));
  emit(g, 'down', { seat, n: S.down.length });
}
function pickUp(g, seat, why) {
  const S = g.seats[seat], n = S.down.length;
  S.down = [];
  emit(g, 'up', { seat, n, why });
  if (g.tray) endTray(g, seat);   // (the joint round: his cards back in his hand, his hands are off the tray)
}
// a play, a hold, a turn of a card or his own draw while his cards lie down picks them up first: card play always wins
const UP_FIRST = new Set(['play', 'hold', 'flip', 'draw']);

function applyPlay(g, seat, r, drop, auto = false) {
  const S = g.seats[seat], ids = r.cards.map((c) => c.id), before = S.hand.length;
  S.hold = null; // a play ends any hold
  if (S.shown.length) S.shown = S.shown.filter((id) => !r.cards.some((c) => c.id === id)); // a turned card played lands face up as any other
  S.hand = S.hand.filter((id) => !ids.includes(id));
  if (S.down.length) S.down = S.down.filter((id) => !ids.includes(id));
  // where it lies: where the hand let it go, pulled in to the heap
  let x = Number(drop && drop.x) || 0, z = Number(drop && drop.z) || 0, rot = Number(drop && drop.rot) || 0;
  const d0 = Math.hypot(x, z); if (d0 > PILE_R) { x *= PILE_R / d0; z *= PILE_R / d0; }
  const pileAt = g.pile.length;
  // a joker takes the symbol in force under it (his correction of 17 Dec 03:00): the last ace laid in
  // the same bundle, the symbol picked on a jack or taken by a joker, else the card's own symbol
  const under = topCard(g);
  const jokerSuit = r.na ? r.cards[r.na - 1].suit : !under ? null : (under.rank === 'J' || under.rank === 'JK') ? (g.wantSuit || null) : under.suit;
  ids.forEach((id, k) => g.pile.push({ id, x: x + k * 0.014 * Math.cos(rot), z: z - k * 0.014 * Math.sin(rot), rot: rot + k * 0.09, by: seat }));
  g.landings++;
  g.blocked = -1;
  // POSLEDNJA KARTA: a play that leaves exactly one card needs the call first
  S.missed = S.hand.length === 1 && !S.said && before > 1;
  S.graceUntil = S.hand.length === 1 && before > 1 ? g.now + TIMES.GRACE : -Infinity; // 2 s to say it still (his call of 17 Dec 14:53)
  S.carry = null; S.reach = null;
  S.saidLast = S.hand.length === 1 && (S.said || (S.saidLast && before === 1)); // the cloud over his head (public)
  // the call is spent by this play, unless it only laid aces that wait for their partner: then it carries on to the
  // card that closes them (his 17:45: said it, laid an ace and its partner, and was caught)
  if (!(r.na && !r.group.length)) S.said = false;
  g.pick = null;
  const wasOpen = g.openAce;
  const closes = !!(r.na && r.group.length) || (r.kind === 'acecont' && r.group.length > 0);
  emit(g, 'play', { seat, cards: r.cards.map(pub), drop: { x, z, rot }, jump: r.jump, left: S.hand.length, closes, kind: r.kind, ...(auto ? { forced: true } : {}), ...(r.group.length && r.group[0].rank === 'JK' ? { jokerSuit } : {}) });
  if (r.kind === 'steal') emit(g, 'acesteal', { by: seat, from: wasOpen.seat, wins: r.steal });
  if (r.steal) { g.openAce = null; g.chain = null; g.wantSuit = null; return win(g, seat, 'acesteal'); }
  // his 17 Dec 19:47 answer: an ace laid as someone's last card, jumped on before he drew for it, leaves him with nothing:
  // he wins (the ace is no longer his to cover)
  if (r.kind === 'steal' && wasOpen && g.seats[wasOpen.seat].hand.length === 0) { g.openAce = null; g.chain = null; g.wantSuit = null; return win(g, wasOpen.seat, 'acetaken'); }
  // ends on an ace: the chain lies open, the turn stays with its owner
  if (r.na && !r.group.length) {
    const pa = r.kind === 'acecont' || r.kind === 'steal' ? wasOpen.pileAt : pileAt;
    // a steal: the first owner stops (what he drew for it stays his); the jumper is committed now
    g.openAce = { seat, pileAt: pa, mustDraw: false, drawDeadline: null, drawn: r.kind === 'acecont' ? wasOpen.drawn : 0, turnLeft: TIMES.TURN, setAt: g.now, warn: 0 };
    g.chain = null; g.wantSuit = null;
    if (g.turn !== seat || r.kind === 'steal') setTurn(g, seat);
    aceClock(g);
    emit(g, 'openace', { seat, mustDraw: g.openAce.mustDraw });
    return;
  }
  g.openAce = null;
  const eff = r.group, c = eff[0], k = eff.length;
  g.wantSuit = null;
  const pk = penaltyKind(c);
  // a card that does not carry the live penalty on closes it (an ace landing on it closes it too)
  if (r.na || !g.chain || g.chain.kind !== pk) g.chain = null;
  if (pk === 'seven') moveSingle(g, 'seven', 3, k, seat, nextOf(g, seat));
  else if (pk === 'diamonds') moveSingle(g, 'diamonds', 1, k, seat, nextOf(g, seat));
  else if (pk === 'clubs') moveSingle(g, 'clubs', 4, k, seat, behindOf(g, seat));
  else if (pk === 'ten') tenStack(g, seat, k);
  if (c.rank === 'J') g.pick = { seat, deadline: g.now + TIMES.PICK };
  if (c.rank === 'JK') g.wantSuit = jokerSuit; // nobody picks: it is the 7 of that symbol
  if (c.rank === 'Q' && g.n > 2 && k % 2 === 1) { g.dir = -g.dir; emit(g, 'reverse', { dir: g.dir, by: seat }); }
  if (S.hand.length === 0) { g.pick = null; return win(g, seat, 'normal'); }
  let t = nextOf(g, seat);
  if (c.rank === '8') { g.blocked = t; emit(g, 'block', { seat: t, by: seat }); t = nextOf(g, t); }
  setTurn(g, t);
}

// ---------------------------------------------------------------------------------------------
// the end of a round
function win(g, seat, how) {
  g.winner = seat; g.winHow = how;
  emit(g, 'win', { seat, how });
  // only the winning card's penalty is drawn (the game hands it over); everything else owed is dropped
  for (const S of g.seats) S.debts = S.debts.filter((d) => d.born === g.landings);
  for (const S of g.seats) { const d = S.debts[0]; if (d) { d.active = true; d.deadline = Infinity; } }
  g.pick = null; g.openAce = null; g.turn = -1; g.turnDeadline = null;
  g.held = []; // no accusing once the round is won
  g.final = { at: g.now + TIMES.FINAL_PAUSE };
}
function finalGrab(g) {
  for (let k = 1; k <= g.n; k++) {
    const s = (g.winner + k * g.dir + g.n * 8) % g.n, S = g.seats[s];
    if (!S.debts.length) continue;
    const d = S.debts[0]; d.active = true; d.deadline = Infinity; d.nextGrabAt = 0;
    grab(g, s, true);
    g.final.at = g.now + TIMES.FINAL_GAP;
    return;
  }
  finishRound(g);
}
function finishRound(g) {
  g.final = null;
  for (const S of g.seats) { S.hold = null; S.down = []; } // (the reveal turns every hand up)
  const w = g.winner;
  const reveal = g.seats.map((S) => ({ seat: S.seat, hand: S.hand.map((id) => pub(g.cards[id])), points: S.seat === w ? -20 : S.hand.reduce((a, id) => a + cardValue(g.cards[id]), 0) }));
  g.reveal = reveal;
  emit(g, 'reveal', { hands: reveal });
  for (const S of g.seats) {
    S.debts = [];
    if (S.seat === w) { S.wins++; S.streak++; } else S.streak = 0;
    S.points += reveal[S.seat].points;
  }
  placeSeats(g);
  emit(g, 'score', { seats: g.seats.map((S) => ({ seat: S.seat, wins: S.wins, points: S.points, place: S.place, round: reveal[S.seat].points })) });
  g.phase = 'roundEnd';
  g.nextAt = g.now + TIMES.ROUND_END;
  if (g.mode.scoring === 'points' && g.seats.some((S) => S.points >= g.mode.target)) {
    g.phase = 'matchEnd'; g.nextAt = null;
    emit(g, 'matchend', { order: g.seats.slice().sort((a, b) => a.place - b.place || a.seat - b.seat).map((S) => S.seat) });
  }
}
function placeSeats(g) {
  const key = (S) => (g.mode.scoring === 'points' ? S.points : -S.wins);
  const sorted = g.seats.slice().sort((a, b) => key(a) - key(b));
  sorted.forEach((S, i) => { S.place = i > 0 && key(sorted[i - 1]) === key(S) ? sorted[i - 1].place : i + 1; });
}
function newRound(g) {
  const all = [];
  for (const S of g.seats) { all.push(...S.hand); S.hand = []; S.debts = []; S.said = false; S.missed = false; S.saidLast = false; S.accusedAt = -1; S.hold = null; S.shown = []; S.down = []; S.graceUntil = -Infinity; S.reach = null; S.carry = null; S.pausesUsed = 0; S.beerAt = -Infinity; }
  if (g.tray) { if (g.tray.by >= 0) endTray(g, g.tray.by); g.tray = freshTray(); g.roach = 0; }   // (the joint round: the tray home, half-made work cleared, the ashtray emptied; the joints about stay)
  g.held = []; g.beers = freshBeers(); // (the two beers stand again, nobody's gap runs)
  for (const id in g.things || {}) { const T = g.things[id]; if (T.p && T.p[1] < 0.5) T.p = null; } // (things: what lies on the grass goes home; a spent beer's place was cleared when it was thrown)
  // (the drinks round) every glass a little rakija more (a game's first deal starts them empty), a full bottle, the cloth dry again
  if (g.things) { endPour(g); for (const id in g.things) { const T = g.things[id]; if (isGlass(id) && g.round > 0) { if (T.drink) settleDrink(g, id); T.lv = Math.max(T.lv || 0, Math.min(DRINK.FULL, (T.lv || 0) + DRINK.TOP)); } if (id === 'rakija') T.lv = DRINK.BOTTLE; if (id === 'bowl') T.left = CHIPS.FULL; } g.spills = []; }
  for (const p of g.pile) all.push(p.id);
  all.push(...g.deck);
  g.pile = []; g.deck = [];
  shuffleInto(g, all);
  setRoles(g, (g.dealer + 1) % g.n); // the old first player deals, the old dealer cuts
  g.dir = 1; g.turn = -1; g.turnDeadline = null; g.wantSuit = null; g.pick = null; g.chain = null; g.ten = null; g.openAce = null;
  g.blocked = -1; g.winner = -1; g.winHow = null; g.reveal = null; g.final = null; g.nextAt = null; g.landings = 0;
  g.round++;
  g.phase = 'cut'; g.cutDeadline = g.now + TIMES.CUT;
  emit(g, 'newround', { dealer: g.dealer, cutter: g.cutter, first: g.first, round: g.round });
  // (the drunk-high round) DEAD sat the deal out: back at Loose (AFTER_DEAD), the hangover
  for (const S of g.seats) if (S.zz && S.zz.k === 'dead') { const R = poolTo(g, S); R.c = SOUSE.AFTER_DEAD; R.d = []; S.zz = null; S.hang = g.now + SOUSE.HANG; emit(g, 'drunk', { seat: S.seat, act: 'back', c: R.c, hang: S.hang }); }
}
// a fresh match at the same table (the page's "play again")
export function newMatch(g, now) {
  const out = []; const prev = g.out; g.out = out;
  g.now = Math.max(g.now, now);
  for (const S of g.seats) { S.wins = 0; S.points = 0; S.place = 1; S.streak = 0; S.dk = freshDk(g.now); S.zz = null; S.hang = -Infinity; }   // (the drunk-high round: a new game, everyone sober)
  for (const id in g.things || {}) if (isGlass(id)) { g.things[id].lv = 0; if (g.things[id].drink) g.things[id].drink.from = g.now; } // (the drinks round: a new game, the glasses empty)
  for (const id of JOINTS) if (g.things[id]) { const T = g.things[id]; T.j = id === 'joint0' ? newJoint(PERFECT) : null; T.by = -1; T.p = null; T.dr = false; }   // (a new game: one rolled joint on the tray, unlit)
  g.round = 0; newRound(g);
  g.out = prev; return out;
}
// seats change hands (online: a friend takes a bot's seat, a bot takes a leaver's): name, cast, human
export function setSeat(g, seat, { name, cast, human, connected } = {}) {
  const S = g.seats[seat];
  if (name != null) S.name = String(name); if (cast != null) S.cast = cast; if (human != null) S.human = !!human; if (connected != null) S.connected = !!connected;
}

// ---------------------------------------------------------------------------------------------
// what one seat may see
export function snapshotFor(g, seat = -1) {
  const me = seat >= 0 && seat < g.n ? g.seats[seat] : null;
  const top = topCard(g);
  const chainInfo = () => {
    const C = g.chain; if (!C) return null;
    if (C.kind === 'ten') return { kind: 'ten', stack: C.stack, total: C.total, from: C.from, targets: C.debts.map((d, i) => (inQueue(g, d) ? i : -1)).filter((i) => i >= 0) };
    return { kind: C.kind, stack: C.stack, total: C.amount, from: C.from, targets: inQueue(g, C.debt) ? [C.target] : [] };
  };
  const locked = me ? lockedIds(g, seat) : [];
  // in a pause every deadline is given as it will be if the pause ended now, so deadline - now stays the same
  const sh = g.pause ? g.now - g.pause.since : 0, at = (t) => (t == null ? t : t + sh);
  const lim = pauseLimited(g);
  // every face goes through the places' word (PLACES): a card this screen may not see where it lies is its id only
  const vis = visibleTo(g, seat), F = (id) => (vis[id] ? pub(g.cards[id]) : { id });
  return {
    phase: g.phase,
    mode: { ...g.mode },
    now: g.now,
    dir: g.dir, turn: g.turn, dealer: g.dealer, cutter: g.cutter, first: g.first,
    top: top ? pub(top) : null, wantSuit: g.wantSuit, pickingSuit: g.pick ? g.pick.seat : -1, pickDeadline: g.pick ? at(g.pick.deadline) : null,
    pile: g.pile.map((p) => ({ ...F(p.id), x: p.x, z: p.z, rot: p.rot, by: p.by })),
    deckCount: g.deck.length,
    deckSeen: g.deck.slice(g.deck.length - g.seenTop).reverse().map(F),
    seats: g.seats.map((S) => {
      const d = S.debts[0];
      return {
        seat: S.seat, name: S.name, cast: S.cast, human: S.human, connected: S.connected,
        count: S.hand.length, ids: S === me ? S.hand.slice().sort((a, b) => fanOrder(g.cards[a], g.cards[b])) : S.hand.slice(),
        owes: d ? { kind: d.kind, left: d.left, grab: d.kind === 'diamonds' ? huntGrab(d.drawn) : d.kind === 'ten' ? d.left : d.grab, deadline: d.active && Number.isFinite(d.deadline) ? at(d.deadline) : null, drawn: d.drawn, active: d.active, queued: S.debts.length - 1 } : null,
        blocked: g.blocked === S.seat, wins: S.wins, points: S.points, place: S.place, streak: S.streak, pointing: S.pointing,
        saidLast: !!S.saidLast && S.hand.length === 1,
        saying: !!S.said, // he said POSLEDNJA KARTA and the call waits for his next play (public: everyone heard it; the cloud, CONTRACT.md)
        pauses: S.human && lim ? TIMES.PAUSES - S.pausesUsed : null,
        down: S.down.filter((id) => S.hand.includes(id)).length, // how many of his cards lie face down in front of him (a count only: the down round)
        beerAt: Number.isFinite(S.beerAt) ? at(S.beerAt) : null, // his last beer thrown this deal (host seconds; in a pause as if it ended now)
        shown: S.shown.filter((id) => S.hand.includes(id)).map(F), // turned round to the table: every screen sees them (the flip round)
        dk: dkFor(g, S, sh), // (the drunk-high round: his pool, what is going down, OUT / DEAD, the hangover; src/drunk.js poolAt draws it at any moment)
        holding: S.hold ? { n: S.hold.ids.length, since: at(S.hold.since), ...(g.now - S.hold.since > TIMES.HOLD_SHOW - 1e-9 && S.hold.shown ? { faces: S.hold.ids.map(F) } : {}) } : null,
      };
    }),
    debt: chainInfo(),
    openAce: g.openAce ? { seat: g.openAce.seat, deadline: at(g.openAce.mustDraw ? g.openAce.drawDeadline : g.turnDeadline), mustDraw: !!g.openAce.mustDraw, drawn: g.openAce.drawn } : null,
    turnDeadline: at(g.turnDeadline), cutDeadline: g.phase === 'cut' ? at(g.cutDeadline) : null, nextRoundAt: g.phase === 'roundEnd' ? at(g.nextAt) : null,
    pause: g.pause ? { by: g.pause.by, since: g.pause.since, othersAt: g.pause.since + TIMES.RESUME_OTHERS } : null, pauseLimit: lim ? TIMES.PAUSES : null,
    you: me ? { seat, hand: me.hand.slice().sort((a, b) => fanOrder(g.cards[a], g.cards[b])).map((id) => ({ ...pub(g.cards[id]), locked: locked.includes(id), ...(me.shown.includes(id) ? { shown: true } : {}) })), said: me.said, drawn: g.turn === seat && g.turnDrawn } : null,
    round: g.round, winner: g.winner, winHow: g.winHow, reveal: g.reveal ? g.reveal.map((r) => ({ seat: r.seat, hand: r.hand.slice(), points: r.points })) : null,
    landings: g.landings,
    radio: g.radio ? { ...g.radio } : null,
    tray: g.tray ? trayOf(g) : null, roach: g.roach || 0,   // (the joint round)
    beers: { ...(g.beers || freshBeers()) },
    things: Object.fromEntries(Object.entries(g.things || {}).map(([id, T]) => [id, { by: T.by, p: T.p ? T.p.slice() : null, dr: !!T.dr, ...(T.offer ? { offer: T.offer.to } : {}), ...(T.tip != null ? { tip: Math.max(0, r4(g.now - T.tip)) } : {}), ...(T.side ? { side: T.side } : {}), ...(T.up !== undefined ? { up: T.up, typ: !!T.typ } : {}), ...(T.box ? { box: T.box.map((m) => ({ ...m })) } : {}),
      ...(T.j !== undefined ? { j: jointOf(T.j) } : {}),   // (the joint round)
      ...(typeof T.left === 'number' ? { left: T.left } : {}),   // (the chips round: the chips in the bowl)
      ...(typeof T.lv === 'number' ? { lv: r4(T.lv) } : {}), // (the drinks round: how much rakija is in it, the pour from the bottle, the drink from it, a raised glass)
      ...(T.pour ? { pour: { by: T.pour.by, into: T.pour.into, at: T.pour.at, since: T.pour.since, from: T.pour.from } } : {}),
      ...(T.drink ? { drink: { since: T.drink.since, from: T.drink.from } } : {}),
      ...(T.raise ? { raise: { to: T.raise.to, since: T.raise.since } } : {}),
      ...(T.auto ? { until: T.auto.until } : {}) }])),
    spills: drinkState(g).spills, // (the drinks round: the wet patches on the cloth, [x, z, a, t])
  };
}
// an event as one seat may see it: the faces of cards drawn into another hand are stripped
// (the down round) who sees an event's faces is MOMENTS' word: 'all', or 'owner' (the event's seat); an event type MOMENTS does not
// list is 'owner' too, so a new event never leaks by being forgotten. Stripped: `cards` become ids, `card` goes (as `dealt` always did)
export function eventFor(ev, seat) {
  const m = MOMENTS[ev.type], who = typeof m === 'function' ? m(ev) : m || 'owner';
  if (who === 'all' || ev.seat === seat) return ev;
  if (!ev.cards && !ev.card && !ev.hands) return ev;
  const out = { ...ev };
  if (Array.isArray(ev.cards)) out.cards = ev.cards.map((c) => ({ id: c.id }));
  if (ev.card) delete out.card;
  if (ev.hands) delete out.hands;
  return out;
}
// TIDY: every landed card is squared toward a neat stack, each keeping a little of its own mess (so it never looks like a
// machine did it) and the order untouched: x and z toward the heap's middle (and a hair of a per-card offset), the heading
// toward the pile's mean heading. It is the engine that moves the numbers, so every screen shows the same pile; the view only
// eases the cards there. Pure and deterministic (no random numbers drawn: the id decides each card's leftover mess).
export function tidyPile(g) {
  const P = g.pile, n = P.length; if (n < 2) return;
  let sx = 0, sz = 0; for (const p of P) { sx += Math.sin(p.rot); sz += Math.cos(p.rot); }
  const mean = Math.atan2(sx, sz), K = PILE_HAND.KEEP;
  const wrap = (d) => ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  for (const p of P) {
    const h = (((p.id * 7919) % 97) / 97 - 0.5), h2 = (((p.id * 104729) % 89) / 89 - 0.5); // -0.5..0.5, fixed per card
    const tx = h * 0.016, tz = h2 * 0.016, tr = mean + h * 0.25 + h2 * 0.1; // the leftover mess: about a centimetre, a few degrees
    p.x = Math.round((tx + (p.x - tx) * K) * 1e4) / 1e4; p.z = Math.round((tz + (p.z - tz) * K) * 1e4) / 1e4;
    p.rot = Math.round((tr + wrap(p.rot - tr) * K) * 1e4) / 1e4;
  }
}
// every card accounted for (the check's invariant): deck + hands + pile hold each of the 160 ids once
export function census(g) {
  const seen = new Array(g.cards.length).fill(0);
  for (const id of g.deck) seen[id]++;
  for (const p of g.pile) seen[p.id]++;
  for (const S of g.seats) for (const id of S.hand) seen[id]++;
  return seen.every((x) => x === 1) && g.cards.length === 160;
}
// a table that waited in the lobby starts its clocks now (only the cut's clock runs before the deal)
export function startClock(g, now) {
  g.now = now;
  if (g.phase === 'cut') g.cutDeadline = now + TIMES.CUT;
}
