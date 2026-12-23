// Who plays DERBI JADNIKA (the looks round, 22 Dec): twenty-two invented men, a referee, two linesmen, and three who weren't invited.
// Red with white stripes against white with black; nobody's crest, nobody's real name.
import { rng } from './gfx.js';

export const KITS = {
  home: { shirt: 0xd0121e, shirt2: 0xf4f4f6, shorts: 0xf2f2f4, socks: 0xd0121e, pat: 1 },
  away: { shirt: 0xf4f4f6, shirt2: 0x0b0b0d, shorts: 0x111114, socks: 0x111114, pat: 2 },
  gkHome: { shirt: 0x7fd21e, shirt2: 0x16381a, shorts: 0x16381a, socks: 0x7fd21e, pat: 3, gloves: 1 },
  gkAway: { shirt: 0xf0469a, shirt2: 0x3a1250, shorts: 0x3a1250, socks: 0xf0469a, pat: 3, gloves: 1 },
  ref: { shirt: 0x14141a, shirt2: 0xf2e21e, shorts: 0x14141a, socks: 0x14141a, pat: 4 },
  line: { shirt: 0xf2d21e, shirt2: 0x14141a, shorts: 0x14141a, socks: 0x14141a, pat: 4 },
  robe: { shirt: 0x7a4ac8, shirt2: 0xf0e8ff, shorts: 0x7a4ac8, socks: 0xf2c6a2, pat: 5 },          // the man who came out in his bathrobe and underpants
  steward: { shirt: 0xff7a10, shirt2: 0xf4f4d0, shorts: 0x22262e, socks: 0x22262e, pat: 5 },
};
// name on the screen when he scores; style 0 bald, 1 short, 2 mohawk, 3 ponytail, 4 a bush; beard 0 none, 1 stubble, 2 moustache, 3 beard
const A = (name, num, style, beard, belly, hair, skin, o = {}) => ({ name, num, style, beard, belly, hair, skin, ...o });
const BLK = 0x17110c, BRN = 0x4a2e18, GRY = 0x9a948c, BLD = 0xe2c26a, RED = 0xb8481c;
const PALE = 0xf2c6a2, TAN = 0xdca27a, OLIVE = 0xc48a5e, DARK = 0x7a4a30, DEEP = 0x573422;
export const SQUAD = [
  // Crvena zvezda: keeper, back four, midfield four, two up front
  A('BOJLER', 1, 0, 2, 1.1, BLK, PALE), A('ŠPORET', 2, 1, 1, 0.3, BRN, TAN), A('TRAKTOR', 5, 0, 3, 0.8, BLK, OLIVE), A('KREDENAC', 4, 1, 3, 0.5, RED, PALE), A('BIDON', 3, 4, 0, 0.1, BLK, DARK),
  A('MIKSER', 7, 2, 0, 0, BLD, TAN), A('KUM', 8, 1, 2, 0.7, GRY, PALE), A('PROFESOR', 6, 0, 1, 0.1, GRY, PALE), A('LEPTIR', 11, 3, 0, 0, BRN, OLIVE), A('KLADIVO', 9, 1, 3, 0.2, BLK, TAN), A('ČUDO', 10, 4, 0, 0, RED, PALE),
  // Partizan
  A('KAPIJA', 1, 3, 3, 0.4, BLK, TAN), A('BAGER', 2, 1, 0, 0.6, BRN, PALE), A('FRIŽIDER', 6, 0, 0, 1.2, BLK, PALE), A('ŽILET', 4, 2, 1, 0, BLK, OLIVE), A('PIŠTOLJ', 3, 1, 2, 0, BLK, TAN),
  A('RAKETA', 7, 1, 0, 0, BLD, PALE), A('MAJSTOR', 8, 4, 2, 0.3, BRN, TAN), A('ZET', 5, 1, 1, 0.5, BLK, DEEP), A('PAPUČA', 11, 3, 0, 0, RED, PALE), A('TOP', 9, 0, 3, 0.2, BLK, DARK), A('SARMA', 10, 1, 2, 1.0, BRN, PALE),
  A('SUDIJA', 0, 0, 2, 0.5, BLK, PALE), A('', 0, 1, 0, 0.2, BRN, TAN), A('', 0, 1, 2, 0.4, GRY, PALE),
  A('', 0, 4, 3, 1.3, GRY, PALE), A('', 0, 0, 1, 0.9, BLK, TAN), A('', 0, 1, 2, 0.6, BRN, PALE),
];
export const kitOf = (i) => (i === 22 ? KITS.ref : i < 22 ? (i % 11 === 0 ? (i ? KITS.gkAway : KITS.gkHome) : i < 11 ? KITS.home : KITS.away) : i < 25 ? KITS.line : i === 25 ? KITS.robe : KITS.steward);
export function lookOf(i) {
  const s = SQUAD[i % SQUAD.length], R = rng(300 + i); R();
  return { ...kitOf(i % SQUAD.length), ...s, boots: i === 25 ? 0 : i < 22 ? Math.floor(R() * 4) : 0, head: 1.13 + R() * 0.1 };
}
export const heightOf = (i) => { const R = rng(900 + i); R(); return i % 11 === 0 && i < 22 ? 1.04 : 0.94 + R() * 0.12; };
