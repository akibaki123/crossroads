// Every game of the bay: two lines each, in one line. A game's index.js has no three.js in it, so the keeper, the check and tools/pay.mjs read it in Node.
export const GAMES = [];
import giant from './giant/index.js'; GAMES.push(giant);
import roulette from './roulette/index.js'; GAMES.push(roulette);
import flats from './flats/index.js'; GAMES.push(flats);
import plane from './plane/index.js'; GAMES.push(plane);
import reddoor from './reddoor/index.js'; GAMES.push(reddoor);
import blackjack from './blackjack/index.js'; GAMES.push(blackjack);
import bighouse from './bighouse/index.js'; GAMES.push(bighouse);
import poker from './poker/index.js'; GAMES.push(poker);
import cougars from './cougars/index.js'; GAMES.push(cougars);
import fishing from './fishing/index.js'; GAMES.push(fishing);
import quake from './quake/index.js'; GAMES.push(quake);
import ice from './ice/index.js'; GAMES.push(ice);
import treasure from './treasure/index.js'; GAMES.push(treasure);
import longdog from './longdog/index.js'; GAMES.push(longdog);
import fruit from './fruit/index.js'; GAMES.push(fruit);
import bigwheel from './bigwheel/index.js'; GAMES.push(bigwheel);
import plinko from './plinko/index.js'; GAMES.push(plinko);
import icefishing from './icefishing/index.js'; GAMES.push(icefishing);
import bingo from './bingo/index.js'; GAMES.push(bingo);
import book from './book/index.js'; GAMES.push(book);
import lift from './lift/index.js'; GAMES.push(lift);
import pusher from './pusher/index.js'; GAMES.push(pusher);
import scratch from './scratch/index.js'; GAMES.push(scratch);
import fireball from './fireball/index.js'; GAMES.push(fireball);
import lucky6 from './lucky6/index.js'; import { OPEN } from '../../lucky6/open.js'; if (OPEN) GAMES.push(lucky6);   // (not on the friends' page before his yes: lucky6/open.js)
