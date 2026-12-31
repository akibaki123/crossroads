// The twelve (DIRECTION.md section 2). Pure data: Node reads it for the rig check.
// Numbers: h (height scale of the spine), shW (half shoulder width), belly (how far it sticks out in
// front of the hip joint), chestD (chest depth), headR + head (ellipsoid scale x y z), neck, arm (arm
// length scale), armR (upper-arm radius). Temper: k (spring stiffness scale: low = slow and heavy),
// damp (ζ scale), bounce (how big the bounces are), lean (how far they lean), lookYou (how often they
// look at the viewer), blink (blinks per second), jit (twitchiness), late (seconds they react late),
// laugh (which laugh), place (how they put a card down), fav (gestures they reach for first).

export const CAST = [
  { id: 'zoki', name: 'Gary', color: '#26447e', shirt: 0x26447e, skin: 0xe2a47c, hair: 0x2a1a10,
    h: 0.97, shW: 0.235, belly: 0.19, chestD: 0.135, headR: 0.17, head: [1.08, 0.94, 1.0], neck: 0.025, arm: 1.0, armR: 0.052,
    k: 1.15, damp: 0.9, bounce: 1.0, lean: 1.0, lookYou: 0.18, blink: 0.28, jit: 0.15, late: 0, laugh: 'bark', place: 'slap',
    fav: ['slap', 'pound', 'point'], temper: 'fuse' },
  { id: 'mica', name: 'Doris', color: '#e48ab0', shirt: 0xe48ab0, skin: 0xf1cdb6, hair: 0x8f55d6,
    h: 0.88, shW: 0.175, belly: 0.15, chestD: 0.12, headR: 0.162, head: [1.0, 1.0, 1.0], neck: 0.04, arm: 0.93, armR: 0.04,
    k: 0.95, damp: 1.0, bounce: 0.8, lean: 0.8, lookYou: 0.22, blink: 0.22, jit: 0, late: 0.25, laugh: 'cackle', place: 'neat',
    fav: ['cover', 'point', 'wipe'], temper: 'ruthless' },
  { id: 'gaga', name: 'Chad', color: '#d8282b', shirt: 0xd8282b, skin: 0xd9a07a, hair: 0x7a4a22,
    h: 1.02, shW: 0.215, belly: 0.12, chestD: 0.125, headR: 0.155, head: [0.95, 1.08, 1.0], neck: 0.06, arm: 1.04, armR: 0.046,
    k: 1.1, damp: 0.85, bounce: 1.15, lean: 1.2, lookYou: 0.35, blink: 0.25, jit: 0.1, late: 0, laugh: 'whoop', place: 'flick',
    fav: ['guns', 'chairback', 'point'], temper: 'cocky' },
  { id: 'baja', name: 'Tiny', color: '#3e9a3a', shirt: 0x3e9a3a, skin: 0xe8b28e, hair: 0x241810,
    h: 1.06, shW: 0.3, belly: 0.33, chestD: 0.2, headR: 0.118, head: [1.0, 1.05, 1.0], neck: 0.0, arm: 1.13, armR: 0.068,
    k: 0.55, damp: 1.2, bounce: 0.7, lean: 0.7, lookYou: 0.12, blink: 0.18, jit: 0, late: 0.35, laugh: 'wheeze', place: 'plop',
    fav: ['grip', 'wipe', 'point'], temper: 'heavy' },
  { id: 'cica', name: 'Karen', color: '#d9a51c', shirt: 0xd9a51c, skin: 0xf2c9a8, hair: 0x18141a,
    h: 1.0, shW: 0.18, belly: 0.11, chestD: 0.115, headR: 0.15, head: [0.92, 1.08, 1.0], neck: 0.07, arm: 1.0, armR: 0.038,
    k: 1.0, damp: 1.15, bounce: 0.6, lean: 0.8, lookYou: 0.25, blink: 0.2, jit: 0, late: 0, laugh: 'titter', place: 'square',
    fav: ['clap', 'chin', 'point'], temper: 'neat' },
  { id: 'laki', name: 'Kevin', color: '#5ab8ee', shirt: 0x5ab8ee, skin: 0xf0c09a, hair: 0x9a7038,
    h: 1.04, shW: 0.17, belly: 0.09, chestD: 0.105, headR: 0.155, head: [0.98, 1.03, 1.0], neck: 0.085, arm: 1.06, armR: 0.036,
    k: 1.6, damp: 0.75, bounce: 1.3, lean: 1.1, lookYou: 0.3, blink: 0.4, jit: 1.0, late: 0, laugh: 'giggle', place: 'toss',
    fav: ['point', 'cover', 'drum'], temper: 'twitch' },
  { id: 'profa', name: 'Nigel', color: '#8c929c', shirt: 0x8c929c, skin: 0xeec3a2, hair: 0x5a5048,
    h: 1.0, shW: 0.19, belly: 0.13, chestD: 0.12, headR: 0.16, head: [0.92, 1.12, 1.0], neck: 0.06, arm: 1.0, armR: 0.04,
    k: 1.0, damp: 1.05, bounce: 0.7, lean: 0.9, lookYou: 0.2, blink: 0.24, jit: 0, late: 0, laugh: 'huff', place: 'neat',
    fav: ['count', 'point', 'chin'], temper: 'pedant' },
  { id: 'kum', name: 'Tony', color: '#6c2d80', shirt: 0x6c2d80, skin: 0xe8927a, hair: 0x1e1612,
    h: 1.0, shW: 0.235, belly: 0.29, chestD: 0.16, headR: 0.17, head: [1.05, 1.0, 1.0], neck: 0.02, arm: 1.04, armR: 0.055,
    k: 1.0, damp: 0.85, bounce: 1.3, lean: 1.1, lookYou: 0.3, blink: 0.24, jit: 0, late: 0, laugh: 'belly', place: 'bang',
    fav: ['pound', 'hug', 'slap'], temper: 'loud' },
  { id: 'seka', name: 'Jade', color: '#7898c8', shirt: 0x7898c8, skin: 0xc98d66, hair: 0x141012,
    h: 0.98, shW: 0.19, belly: 0.12, chestD: 0.12, headR: 0.155, head: [1.0, 1.0, 1.0], neck: 0.06, arm: 1.0, armR: 0.04,
    k: 0.9, damp: 1.2, bounce: 0.5, lean: 0.7, lookYou: 0.28, blink: 0.18, jit: 0, late: 0, laugh: 'deadpan', place: 'neat',
    fav: ['phone', 'point', 'chin'], temper: 'deadpan' },
  { id: 'deda', name: 'Gramps', color: '#8a5a2e', shirt: 0x8a5a2e, skin: 0xe9b998, hair: 0xe8e4dc,
    h: 0.92, shW: 0.19, belly: 0.16, chestD: 0.13, headR: 0.162, head: [1.02, 0.98, 1.0], neck: 0.03, arm: 0.97, armR: 0.042,
    k: 0.6, damp: 1.15, bounce: 0.8, lean: 0.8, lookYou: 0.15, blink: 0.16, jit: 0, late: 0.9, laugh: 'wheeze', place: 'toss',
    fav: ['wipe', 'point', 'grip'], temper: 'doze' },
  { id: 'zile', name: 'Damien', color: '#22222a', shirt: 0x22222a, skin: 0xeec8ae, hair: 0x0e0c10,
    h: 1.05, shW: 0.2, belly: 0.11, chestD: 0.115, headR: 0.15, head: [0.95, 1.06, 1.0], neck: 0.07, arm: 1.05, armR: 0.04,
    k: 1.2, damp: 0.85, bounce: 1.25, lean: 1.1, lookYou: 0.25, blink: 0.25, jit: 0.2, late: 0, laugh: 'bark', place: 'slap',
    fav: ['horns', 'pound', 'point'], temper: 'metal' },
  { id: 'sef', name: 'Chef', color: '#f2f0ea', shirt: 0xf2f0ea, skin: 0xdba27e, hair: 0x1a1210,
    h: 1.0, shW: 0.21, belly: 0.2, chestD: 0.14, headR: 0.16, head: [1.0, 1.0, 1.0], neck: 0.05, arm: 1.0, armR: 0.046,
    k: 1.05, damp: 0.95, bounce: 1.1, lean: 1.0, lookYou: 0.3, blink: 0.24, jit: 0, late: 0, laugh: 'belly', place: 'neat',
    fav: ['kiss', 'headhand', 'point'], temper: 'drama' },
];

export const CAST_BY_ID = Object.fromEntries(CAST.map((c) => [c.id, c]));

// Somebody who never sits at this table: the bouncer of games/place (people/bouncer.js; his 24 Dec 00:15). 1.88 m, 100 kg, all of it above the belt: `leg` how thick
// his legs are, `tall` how long. Found by his id like the others, but in no list: nobody can pick him.
Object.defineProperty(CAST_BY_ID, 'bata', { value: { id: 'bata', name: '', color: '#e8e6de', shirt: 0xe9e6dc, skin: 0xe0a27c, hair: 0x2a1c14,
  h: 1.235, shW: 0.285, waist: 0.8, belly: 0.115, chestD: 0.17, headR: 0.137, head: [1.0, 1.02, 1.0], neck: 0.0, arm: 1.12, armR: 0.07, leg: 0.042, tall: 1.225,
  k: 0.7, damp: 1.2, bounce: 0.7, lean: 0.7, lookYou: 0.2, blink: 0.16, jit: 0, late: 0.2, laugh: 'huff', place: 'plop', fav: ['point'], temper: 'heavy' } });
// The two at the door of the street outside the club (games/place/src/street; his 27 Dec): `bata`'s build in black suits. In no list: nobody can pick them.
for (const [id, skin, hair] of [['straza1', 0x6a432d, 0x120c0a], ['straza2', 0x55342a, 0x0e0a08]]) Object.defineProperty(CAST_BY_ID, id, { value: { ...CAST_BY_ID.bata, id, color: '#101014', shirt: 0x101015, skin, hair, leg: 0.1, waist: 0.9, belly: 0.13, armR: 0.072, temper: 'heavy' } });
// Ten more bodies for made people (more-bodies.js, 30 Dec): in no list of the twelve either.
import { MORE } from './more-bodies.js';
for (const id in MORE) Object.defineProperty(CAST_BY_ID, id, { value: MORE[id] });
