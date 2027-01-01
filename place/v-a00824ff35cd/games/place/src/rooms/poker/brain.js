// The page that keeps the house runs the club's poker (club.js) on the door's own clock, whatever it shows; every other page's stands still and knows nothing.
import { Club } from './club.js';
import { rngOf, realSeed } from '../../bay/core/rng.js';
// room: whose table it is, its acts go to '<room>/club' (lay.js)
export function run({ door, state, room = 'poker' }) {
  const club = new Club({ rng: rngOf(realSeed()), now: () => door.now(), state, send: (m) => door.act(room + '/club', m), whisper: (id, n, d) => door.whisper(id, n, d), people: () => door.people.values(), holo: (id) => door.holoOf(id) }); let was = false;
  door.on('act', ({ use, msg, id }) => { if (use === room + '/club' && door.keeps) club.hear(id, msg); });
  door.on('tick', () => { const k = !!(door.keeps && door.me && door.people.size); if (k !== was) { was = k; club.forget(); } if (k) club.tick(); }); return club;
}
