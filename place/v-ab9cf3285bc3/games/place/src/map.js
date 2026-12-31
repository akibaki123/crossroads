// THE MAP OF THE HOUSE. One line a room; the first is where people come in. `on` is the free door it hangs on ('room.door'), `by` its own door that goes
// there. Take a line out and the door it hung on is just a shut door. The rest of a line is for the room itself.
// Free doors now: sala.fair, sala.later, shut doors nobody opens yet. A door with `bricked` is plain wall until a room hangs there.
// `off: true`: built, but not on the map yet: only a page that asks for it by its `sw` word has it (?pcroom), and its door stays shut for everybody else. Take the word out when it opens.
// `at` instead of `on`: a room that hangs on no door, at that spot of the house's metres.
// `closed: true`: not even that in public: scripts/public-bundle.mjs leaves the room out whole.
import { attach } from './atom/place.js';   // (the two magic balls: their rooms get them here)
const LINES = [
  { room: 'stairs' },
  { room: 'ulaz', on: 'stairs.down', by: 'in' },   // the cloakroom: the counter, the bouncer, the red curtain
  { room: 'arcade', on: 'ulaz.levo', by: 'in' },   // the pinball room
  { room: 'predsoblje', on: 'ulaz.zavesa', by: 'in' },   // behind the curtain, till the club is there
  { room: 'cards', on: 'predsoblje.nook', by: 'in', place: 'stadion' },   // where the card table takes you: 'stadion' or 'soba'
  { room: 'toilets', on: 'predsoblje.wc', by: 'in' },
  { room: 'sala', on: 'arcade.hall', by: 'in' },   // the hall: air hockey, floor for ping pong and billiards (a new table: rooms/sala/tables.js)
  { room: 'igre', on: 'predsoblje.gore', by: 'in' },   // the cosy room, up the steps: two tables for board games, sofas, the big screen; the ride's people wake there
  { room: 'prolaz', on: 'arcade.tajna', by: 'in' },   // the passage behind Mammoth: four steps of black, and out of them into the casino town (src/town.js). Nobody sees it before the code (rooms/arcade/kod.js)
  { room: 'pc', on: 'arcade.next', by: 'in', off: true, sw: 'pcroom' },   // the PCs: opens with its first game (src/door/games.js, `pc`)
  { room: 'kula', at: [400, 0, 0] },   // the room at the top: it hangs on no door and stands far off; the only way in for now is ?toranj (main.js `trip`). Nothing in the house says so
];
// floor kept for rooms that come later, in the house's metres [x0, z0, x1, z1]: nothing else is built there (the check). casino: behind the pinball row, where the passage ends (nothing stands there: the way on is no room, src/town.js); fair, later: behind the hall's two shut doors
export const KEPT = { casino: [1.8, -13.81, 11.8, -5.01], fair: [6.81, 18.72, 14.81, 21.72], later: [3.3, 12.04, 5.36, 16.04] };
// THE CLUB, only to try (his 31 Dec: the empty room, to judge its size): ?klub, and nothing of it goes into the public folder (`closed`). It opens straight off the entrance, through the wall where the coats hang (rooms/ulaz), and stands on
// floor that the cosy room and Mau Mau have now: so with it the old lobby, with both of them and the toilets behind it, hangs on the hall's spare door (`moved`). Takes the word out when it opens for everybody.
const CLUB = [
], moved = { predsoblje: 'sala.fair' };
export const KLUB = CLUB.length > 0 && new URLSearchParams(globalThis.location ? globalThis.location.search : '').has('klub'), TRIES = CLUB;
const withClub = (L) => { const last = L.filter((l) => l.room === 'predsoblje' || /^predsoblje\./.test(l.on || '')); return [...L.filter((l) => !last.includes(l)), ...last.map((l) => (moved[l.room] ? { ...l, on: moved[l.room] } : l)), ...CLUB]; };
const bare = ({ off, ...l }) => l;
export const MAP = LINES.filter((l) => !l.off), ALL = LINES.map(bare);
export const mapFor = (params, club = KLUB) => ((L) => (club ? withClub(L) : L))(LINES.filter((l) => !l.off || params.has(l.sw)).map(bare));   // (the page's: each `off` room by its own word in the address)
// every room that exists (a folder in rooms/)
const names = [...new Set(MAP.map((l) => l.room))];
export async function loadRooms(map = MAP) { const o = {}; await Promise.all([...new Set([...names, ...map.map((l) => l.room)])].map(async (n) => { o[n] = (await import(`./rooms/${n}/index.js`)).default; })); return attach(o); }
