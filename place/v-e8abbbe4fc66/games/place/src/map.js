// THE MAP OF THE HOUSE. One line a room; the first is where people come in. `on` is the free door it hangs on ('room.door'), `by` its own door that goes
// there. Take a line out and the door it hung on is just a shut door. The rest of a line is for the room itself.
// No free doors now. A door with `bricked` is plain wall until a room hangs there.
// `off: true`: built, but not on the map yet: only a page that asks for it by its `sw` word in the address has it, and its door stays shut for everybody else. Take both out when it opens. (None now: the PC room is open for everybody since 1 Jan 2027, an old link with ?pcroom is the same house.)
// `at` instead of `on`: a room that hangs on no door, at that spot of the house's metres.
// `closed: true`: not even that in public: scripts/public-bundle.mjs leaves the room out whole.
import { attach } from './atom/place.js';   // (the two magic balls: their rooms get them here)
const LINES = [
  { room: 'stairs' },
  { room: 'ulaz', on: 'stairs.down', by: 'in' },   // the cloakroom: the counter, the bouncer, the red curtain
  { room: 'arcade', on: 'ulaz.levo', by: 'in' },   // the pinball room
  { room: 'sala', on: 'arcade.hall', by: 'in' },   // the hall: air hockey, floor for ping pong and billiards (a new table: rooms/sala/tables.js)
  { room: 'toilets', on: 'sala.fair', by: 'in' },
  { room: 'igre', on: 'sala.later', by: 'in' },   // the cosy room, behind the bookcase: two tables for board games, sofas, the big screen; the ride's people wake there
  { room: 'prolaz', on: 'arcade.tajna', by: 'in' },   // the passage behind Mammoth: four steps of black, and out of them into the casino town (src/town.js). Nobody sees it before the code (rooms/arcade/kod.js)
  { room: 'pc', on: 'arcade.next', by: 'in' },   // the PCs (their games: src/door/games.js, `pc`)
  { room: 'klub', on: 'ulaz.desno', by: 'in' },   // the club behind the red curtain: two tables of Mau Mau, two of poker, the round bar (rooms/klub)
  { room: 'kula', at: [400, 0, 0] },   // the room at the top: it hangs on no door and stands far off; the only way in for now is ?toranj (main.js `trip`). Nothing in the house says so
];
// floor kept for a room that comes later, in the house's metres [x0, z0, x1, z1]: nothing else is built there (the check). casino: behind the pinball row, where the passage ends (nothing stands there: the way on is no room, src/town.js)
export const KEPT = { casino: [1.8, -13.81, 11.8, -5.01] };
// THE CLUB is there for everybody (his 31 Dec 21:55, "give them that too"). It opens straight off the entrance and stands on the floor the old lobby, the cosy room and Mau Mau had: the card tables are in the club, the cosy room (behind the
// bookcase) and the toilets are at the hall's two doors. The old lobby (rooms/predsoblje) and the card room (rooms/cards) are on no map any more; the bookcase, the records and the boards still come from their folders.
// KLUB: what the rooms ask to know which entrance and hall they are. ?klub and ?poker in an old link say nothing now: it is the one house.
export const KLUB = true;
const bare = ({ off, ...l }) => l;
export const MAP = LINES.filter((l) => !l.off), ALL = LINES.map(bare);
export const mapFor = (params) => LINES.filter((l) => !l.off || params.has(l.sw)).map(bare);   // (the page's: each `off` room by its own word in the address)
// every room that exists (a folder in rooms/)
const names = [...new Set(MAP.map((l) => l.room))];
export async function loadRooms(map = MAP) { const o = {}; await Promise.all([...new Set([...names, ...map.map((l) => l.room)])].map(async (n) => { o[n] = (await import(`./rooms/${n}/index.js`)).default; })); return attach(o); }
