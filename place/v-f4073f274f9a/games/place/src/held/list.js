// EVERYTHING ONE CAN HAVE ON HIM AND TAKE INTO HIS HAND. One entry a thing; the wheel, the hands, the friends and the buttons all read it here. (his 29 Dec 01:16: "a system that covers many different things")
//   id     its name on the line and in save.js `has`           word   its name on the screen (words.js)          icon   a flat picture, 64 by 64: <path>s; class "i" is filled with the ink, "o" is cut out of it
//   at     its place on the wheel, 0 (top) to 7, clockwise · or `group`: it shares that group's place (GROUPS) and fans out there
//   worn   it is on him and brings its own arm (the watch) · else it is held: arm(b, a, i, g, rt) is where the hands go (gait.js asks: a goal, null, or undefined: not mine)
//   pick(o), away(o)   once, as it comes out and goes · hold(o)   every picture while it is out          left(o), right(o), wheel(o, by)   the mouse; true: it was for it
//   own    its left click comes before whatever of the house he looks at (all but what lies under glass) · ask   the words under the dot till he has used it once
//   back   false: after a chair, a game, the town his hands stay empty (after a fall it comes back)
// o: { watch, guests, floor, walk(), eye }. A NEW THING: an entry here, two words in words.js, its own folder for the rest.
import { coinArm } from '../drops/arm.js';
import { gunArm } from '../gun/arm.js';
export const GROUPS = { weapons: { at: 0, word: 'h_weapons' } };
export const HANDS = { id: '', word: 'h_hands', at: 4, icon: '<path class="i" d="M20 59 18 45C12 40 7 34 6 29 6 25 10 24 13 27L19 33 17 13C17 8 23 8 24 13L27 27 27 8C27 3 33 3 34 8L35 27 38 11C39 6 45 7 44 12L42 29 47 20C49 16 55 18 53 23L47 42 45 59Z"/>' };
export const THINGS = [
  { id: 'gun', word: 'gun', group: 'weapons', arm: gunArm, own: true, back: false, ask: 'shoot', left(o) { o.guests.shoot(o.eye); return true; },
    icon: '<path class="i" d="M3 17h50v-4h5v4h3v11H36l-2 6H26L20 57H5l6-23C6 32 3 28 3 23z"/><path class="o" d="M16 21h16v5H16z"/><path class="i" d="M6 8l6 2 2 8H8zM26 32h12c0 8-4 11-13 11l1-4c5 0 8-1 8-4h-8z"/>' },
  { id: 'coins', word: 'h_coins', at: 2, arm: coinArm, ask: 'h_throw',   // (G drops and throws them, whatever is in his hand: drops/index.js press. His click stays his)
    icon: '<ellipse class="i" cx="27" cy="50" rx="19" ry="8"/><path class="i" d="M8 38a19 8 0 0 0 38 0v5a19 8 0 0 1-38 0z"/><ellipse class="i" cx="27" cy="36" rx="19" ry="8"/><circle class="i" cx="42" cy="18" r="14"/><circle class="o" cx="42" cy="18" r="10"/><path class="i" d="M39 11h6v14h-6z"/>' },
  { id: 'watch', word: 'watch', at: 6, worn: true, own: true, pick(o) { o.watch.raise(); }, hold(o) { if (!o.watch.up) o.watch.raise(); }, away(o) { o.watch.put(); }, left(o) { o.watch.press(); return true; }, right(o) { o.watch.turn(1); return true; }, wheel(o, by) { o.watch.turn(by); return true; },
    icon: '<path class="i" d="M22 2h20l3 14H19zM19 48h26l-3 14H22z"/><circle class="i" cx="32" cy="32" r="20"/><circle class="o" cx="32" cy="32" r="14"/><path class="i" d="M30 22h4v9l7 5-3 4-8-6z"/><path class="i" d="M52 28h5v8h-5z"/>' },
];
export const thing = (id) => THINGS.find((t) => t.id === id) || null;
// the eight places: null (empty), or { word, list: [things], group }. has(id): is it his
export function places(has = () => true, list = THINGS) {
  const P = Array(8).fill(null); P[HANDS.at] = { word: HANDS.word, list: [HANDS], group: null }; for (const t of list) { if (!has(t.id)) continue; const g = t.group || null, at = g ? GROUPS[g].at : t.at; if (g && P[at]) P[at].list.push(t); else P[at] = { word: t.word, list: [t], group: g }; }
  for (const p of P) if (p && p.group && p.list.length > 1) p.word = GROUPS[p.group].word; return P;
}
// made-up ones, only to try the fan (?wheeltest)
export const FAKES = ['bomba', 'praćka', 'tiganj'].map((n, i) => ({ id: 'proba' + i, name: n, group: 'weapons', icon: ['<circle class="i" cx="30" cy="38" r="20"/><path class="i" d="M36 4h6v18h-6z"/>', '<path class="i" d="M28 34 10 8l8-4 14 22L46 4l8 4-18 26v26h-8z"/>', '<circle class="i" cx="24" cy="24" r="20"/><circle class="o" cx="24" cy="24" r="14"/><path class="i" d="M36 42l6-6 20 20-6 6z"/>'][i] }));
