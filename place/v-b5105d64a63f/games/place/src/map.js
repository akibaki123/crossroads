// THE MAP OF THE HOUSE. One line a room; the first is where people come in. `on` is the free door it hangs on ('room.door'), `by` its own door that goes
// there. Take a line out and the door it hung on is just a shut door. The rest of a line is for the room itself.
// Free doors now: prolaz.dalje (the end of the black passage behind Mammoth: the big room hangs there), sala.gallery, sala.west. They are plain wall until a room hangs there (`bricked`).
// `off: true`: built, but not on the map yet: only a page that asks for it has it (?pcroom), and its door stays boarded up for everybody else. Take the word out when it opens.
// `closed: true`: not even that in public: scripts/public-bundle.mjs leaves the room out whole.
const LINES = [
  { room: 'stairs' },
  { room: 'arcade', on: 'stairs.down', by: 'in' },
  { room: 'cards', on: 'arcade.nook', by: 'in', place: 'stadion' },   // where the card table takes you: 'stadion' or 'soba'
  { room: 'toilets', on: 'arcade.wc', by: 'in' },     // behind the bar
  { room: 'sala', on: 'arcade.hall', by: 'in' },   // the hall: air hockey, floor for ping pong and billiards (a new table: rooms/sala/tables.js)
  { room: 'igre', on: 'arcade.gore', by: 'in' },   // the cosy room, up the steps: two tables for board games, sofas, the big screen; the ride's people wake there
  { room: 'prolaz', on: 'arcade.tajna', by: 'in' },   // the passage behind Mammoth: four steps of black. Nobody sees it before the code (rooms/arcade/kod.js)
  { room: 'pc', on: 'arcade.next', by: 'in', off: true },   // the PCs: opens with its first game (src/door/games.js, `pc`)
];
// floor kept for rooms that come later, in the house's metres [x0, z0, x1, z1]: nothing else is built there (the check). casino: behind the machine wall, at the end of the passage (prolaz.dalje); gallery: behind the hall's shutter
export const KEPT = { casino: [7.7, 1.2, 17.7, 10.0], gallery: [2.3, 20.0, 10.3, 23.0] };
export const MAP = LINES.filter((l) => !l.off), ALL = LINES.map(({ off, ...l }) => l);
// every room that exists (a folder in rooms/)
const names = [...new Set(MAP.map((l) => l.room))];
export async function loadRooms(map = MAP) { const o = {}; await Promise.all([...new Set([...names, ...map.map((l) => l.room)])].map(async (n) => { o[n] = (await import(`./rooms/${n}/index.js`)).default; })); return o; }
