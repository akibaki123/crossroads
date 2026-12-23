// THE MAP OF THE HOUSE. One line a room; the first is where people come in. `on` is the free door it hangs on ('room.door'), `by` its own door that goes
// there. Take a line out and the door it hung on is just a shut door. The rest of a line is for the room itself.
// Free doors now: arcade.back (air hockey goes there in round 2), arcade.next.
export const MAP = [
  { room: 'stairs' },
  { room: 'arcade', on: 'stairs.down', by: 'in' },
  { room: 'cards', on: 'arcade.nook', by: 'in', place: 'stadion' },   // where the card table takes you: 'stadion' or 'soba'
  { room: 'toilets', on: 'arcade.wc', by: 'in' },
];
// every room that exists (a folder in rooms/)
const names = [...new Set(MAP.map((l) => l.room))];
export async function loadRooms(map = MAP) { const o = {}; await Promise.all([...new Set([...names, ...map.map((l) => l.room)])].map(async (n) => { o[n] = (await import(`./rooms/${n}/index.js`)).default; })); return o; }
