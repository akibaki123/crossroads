// What exists in the game: parts, lands, laws, days. Pure data, shared by the sim and the picture.
export const BALL_R = 0.42, G = 15, MAXV = 38;

// kind: name, colour, body ('solid' | 'pass' | 'catch'), pay at strength 1, a line on what it does, the note it plays
export const KINDS = {
  pop:    { name: 'POPPER',   col: 0xff4b3e, body: 'solid', pay: 20, tip: 'kicks the ball away. click: a blast' },
  paddle: { name: 'PADDLE',   col: 0x2f7bff, body: 'solid', pay: 18, tip: 'a turning arm. click: it whips round' },
  cannon: { name: 'CANNON',   col: 0x3b3f5c, body: 'catch', pay: 16, tip: 'swallows the ball, aims at your hand. click: fire' },
  ring:   { name: 'BOOSTER',  col: 0x19d3e6, body: 'pass',  pay: 15, tip: 'the ball flies through faster; pays by speed' },
  spark:  { name: 'SPARKLER', col: 0xffd21f, body: 'solid', pay: 10, tip: 'throws sparks that hit your other parts' },
  lens:   { name: 'LENS',     col: 0xff5fc4, body: 'pass',  pay: 8,  tip: 'heats the ball: its next 3 hits pay double' },
  warp:   { name: 'WARP',     col: 0x8a3dff, body: 'catch', pay: 14, tip: 'swallows the ball, drops it at your hand' },
  drum:   { name: 'DRUM',     col: 0xff9a1f, body: 'solid', pay: 12, tip: 'every 4th hit is a huge one' },
  bank:   { name: 'BATTERY',  col: 0x2fc46b, body: 'solid', pay: 34, tip: 'saves up. click: cash in. lose the ball: gone' },
  bell:   { name: 'BELL',     col: 0xffc21a, body: 'solid', pay: 14, tip: 'rings: every part is fresh, all pay +50% for 3 s' },
  mirror: { name: 'MIRROR',   col: 0x9fd8ff, body: 'solid', pay: 6,  tip: 'pays again what the last part paid' },
  forge:  { name: 'FORGE',    col: 0xd2472a, body: 'solid', pay: 12, tip: 'every hit makes its nearest part stronger for good' },
  crown:  { name: 'CROWN',    col: 0xf7e06a, body: 'solid', pay: 9,  tip: 'pays by the length of your chain, squared' },
  relay:  { name: 'RELAY',    col: 0xe8ecff, body: 'solid', pay: 10, tip: 'sets off every part near it' },
};
export const KIND_IDS = Object.keys(KINDS);
// which kinds the belt can bring from which day
export const UNLOCK = { pop: 1, paddle: 1, cannon: 1, spark: 1, ring: 1, lens: 2, warp: 1, drum: 2, bank: 3, relay: 3, bell: 4, mirror: 5, forge: 6, crown: 8 };

export const LANDS = {
  moon:   { name: 'MOON',   col: 0x9aa4d8, tip: 'the ball floats: a third of the gravity' },
  gold:   { name: 'GOLD',   col: 0xf2b52b, tip: 'parts here pay double, the ball falls heavy' },
  hive:   { name: 'HIVE',   col: 0xe8743b, tip: 'every hit here throws a spark' },
  echo:   { name: 'ECHO',   col: 0x9b6be0, tip: 'every hit here pays again a moment later' },
  wind:   { name: 'WIND',   col: 0x3fc1a8, tip: 'a wind that turns every 4 s; parts here pay +50%' },
  rubber: { name: 'RUBBER', col: 0xef5d86, tip: 'the walls here throw the ball back harder' },
};
export const LAND_IDS = Object.keys(LANDS);

export const LAWS = {
  hand:   { name: 'LONG HAND',    tip: 'your knock reaches further and heats the ball' },
  chain:  { name: 'UNBROKEN',     tip: 'a flipper only halves your chain' },
  beams:  { name: 'TWO BEAMS',    tip: 'a second sunbeam walks the table' },
  clock:  { name: 'OVERCLOCK',    tip: 'parts you click in time pay x4, not x2' },
  storm:  { name: 'SPARK STORM',  tip: 'sparks live twice as long and pay full' },
  lean:   { name: 'LEAN MACHINE', tip: 'every empty socket: all pay +20%' },
  crowd:  { name: 'BIG FAMILY',   tip: 'every part on the table: all pay +7%' },
  burn:   { name: 'BURN BRIGHT',  tip: 'a burnt part gives twice, and all pay +12% for good' },
  night:  { name: 'NIGHT SHIFT',  tip: 'while the sun is low, all pay x2.5' },
  high:   { name: 'HIGH NOON',    tip: 'while the sun is high, all pay x1.8' },
  heavy:  { name: 'IRON BALL',    tip: 'a bigger ball: hits pay by its speed' },
  giant:  { name: 'GIANTS',       tip: 'fusing gives a third more' },
};
export const LAW_IDS = Object.keys(LAWS);

// the fixed order the table grows in; what noon brings
export const NOON = ['land', 'law', 'land', 'law', 'land', 'law', 'land', 'law', 'law'];
export const LAST_DAY = 10;
export const TUNE = { floor: 0.18, grow: [3.6, 4, 3.6, 3.2, 2.9, 2.7, 2.5, 2.4, 2.3], cap0: 820, secs: 180, secsD: 6, vG: 1.72, gulp: 0.12, age: 160 };
const capOf = (d) => { let c = TUNE.cap0; for (let i = 0; i < d - 1; i++) c *= TUNE.grow[Math.min(i, TUNE.grow.length - 1)]; return c; };
export const day = (d) => ({
  cap: capOf(d),
  secs: Math.max(60, TUNE.secs - TUNE.secsD * d),            // full sun to nothing with no hits
  lost: Math.min(0.2, 0.08 + 0.015 * d),        // of the sun, for a lost ball
  v: Math.pow(TUNE.vG, d - 1),                     // the strength of parts the belt brings
  sockets: Math.min(15, 6 + d),
  shade: d >= 3, meteor: d >= 5, bird: d >= 7, eclipse: d >= LAST_DAY,
});
export const tier = (v) => Math.max(1, Math.floor(Math.log2(Math.max(1, v)) * 0.9) + 1);
export const short = (n) => { n = Math.round(n); if (n < 10000) return String(n); const u = ['', 'K', 'M', 'B', 'T', 'Q']; let i = 0; let x = n; while (x >= 1000 && i < 5) { x /= 1000; i++; } return (x < 10 ? x.toFixed(2) : x < 100 ? x.toFixed(1) : x.toFixed(0)) + u[i]; };

// every pair of behaviours has a name; finding them all is a hunt that lasts many games
const NAMES = {
  'cannon+pop': 'CLOWN GUN', 'paddle+pop': 'BOXER', 'pop+ring': 'TRAMPOLINE', 'pop+spark': 'FIREWORK', 'lens+pop': 'HOT CAP', 'pop+warp': 'JACK IN THE HOLE', 'drum+pop': 'KETTLE', 'bank+pop': 'PIGGY', 'pop+relay': 'DOORBELL',
  'cannon+paddle': 'WINDMILL GUN', 'paddle+ring': 'PROPELLER', 'paddle+spark': 'PINWHEEL', 'lens+paddle': 'HOT BLADE', 'paddle+warp': 'WHIRLPOOL', 'drum+paddle': 'DRUMSTICK', 'bank+paddle': 'DYNAMO', 'paddle+relay': 'SWITCHBLADE',
  'cannon+ring': 'RAIL GUN', 'cannon+spark': 'SHOTGUN', 'cannon+lens': 'FLARE GUN', 'cannon+warp': 'GHOST GUN', 'cannon+drum': 'WAR DRUM', 'bank+cannon': 'BANK JOB', 'cannon+relay': 'STARTER PISTOL',
  'ring+spark': 'CATHERINE WHEEL', 'lens+ring': 'AFTERBURNER', 'ring+warp': 'WORMHOLE', 'drum+ring': 'HI-HAT', 'bank+ring': 'TOLL GATE', 'relay+ring': 'TRIPWIRE',
  'lens+spark': 'PRISM', 'spark+warp': 'COMET NEST', 'drum+spark': 'CRACKERJACK', 'bank+spark': 'SLOT MACHINE', 'relay+spark': 'STORM CLOUD',
  'lens+warp': 'BLACK SUN', 'drum+lens': 'GONG', 'bank+lens': 'GREENHOUSE', 'lens+relay': 'LIGHTHOUSE', 'drum+warp': 'BOTTOMLESS DRUM', 'bank+warp': 'VAULT', 'relay+warp': 'SWITCHBOARD',
  'bank+drum': 'JACKPOT', 'drum+relay': 'MARCHING BAND', 'bank+relay': 'POWER PLANT',
};
const LATE = { bell: 'ALARM', mirror: 'TWIN', forge: "SMITH'S", crown: 'KING' }, LI = Object.keys(LATE);
for (const a of LI) for (const b in KINDS) if (a !== b && !(LI.includes(b) && LI.indexOf(b) < LI.indexOf(a))) NAMES[[a, b].sort().join('+')] = LATE[a] + ' ' + KINDS[b].name;
export const PAIRS = Object.keys(NAMES).length;
export const pairsOf = (tr) => { const k = Object.keys(tr).sort(), o = []; for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) o.push(k[i] + '+' + k[j]); return o; };
export const nameOf = (tr) => { const k = Object.keys(tr); if (k.length === 1) return KINDS[k[0]].name; const p = pairsOf(tr); if (k.length === 2) return NAMES[p[0]] || p[0]; return 'GRAND ' + NAMES[p[(k.join('').length) % 3]]; };
export const pairName = (p) => NAMES[p];
