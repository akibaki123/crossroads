// THE MAP OF THE HOUSE. One line a room; the first is where people come in. `on` is the free door it hangs on ('room.door'), `by` its own door that goes
// there. Take a line out and the door it hung on is just a shut door. The rest of a line is for the room itself.
// Free doors now: in the corridor hodnik.games (the board games), w2, e2, end.
// `off: true`: built, but not on the map yet: only a page that asks for it has it (?pcroom), and its door stays boarded up for everybody else. Take the word out when it opens.
const LINES = [
  { room: 'stairs' },
  { room: 'arcade', on: 'stairs.down', by: 'in' },
  { room: 'cards', on: 'arcade.nook', by: 'in', place: 'stadion' },   // where the card table takes you: 'stadion' or 'soba'
  { room: 'hodnik', on: 'arcade.out', by: 'in' },
  { room: 'toilets', on: 'hodnik.wc', by: 'in' },
  { room: 'sala', on: 'hodnik.hall', by: 'in' },   // the hall: air hockey, floor for ping pong and billiards (a new table: rooms/sala/tables.js)
  { room: 'pc', on: 'arcade.next', by: 'in', off: true },   // the PCs: opens with its first game (src/door/games.js, `pc`)
];
export const MAP = LINES.filter((l) => !l.off), ALL = LINES.map(({ off, ...l }) => l);
// every room that exists (a folder in rooms/)
const names = [...new Set(MAP.map((l) => l.room))];
export async function loadRooms(map = MAP) { const o = {}; await Promise.all([...new Set([...names, ...map.map((l) => l.room)])].map(async (n) => { o[n] = (await import(`./rooms/${n}/index.js`)).default; })); return o; }
