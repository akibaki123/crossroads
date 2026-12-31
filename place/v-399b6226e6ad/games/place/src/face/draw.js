// HOW A RECORD IS DRAWN TODAY: record.js's numbers and names -> what Mau Mau's sculptors work from (heads.js, faces.js, bodies.js, skins.js), through their one door for
// people who are not of the twelve (custom.js). After use() a made person is a person like any other: his id is idOf(record), and Walker, Person, the bottle and the
// lips take that id. Every limit that keeps a face whole is here, in fit(): the record may say anything from 0 to 1.
import { clean, idOf, recOf } from './record.js';
import { setMaker, setCustom, forget } from '../../../mau-mau/src/view/custom.js';
import { CAST_BY_ID } from '../../../mau-mau/src/view/cast.js';
import { headOf, skullField, bendX, bendY } from '../../../mau-mau/src/view/heads.js';
import { lookOf } from '../../../mau-mau/src/view/bodies.js';
import { marksOf, wearOf } from './wear.js';

export const BODY = { hoodie: 'laki', track: 'gaga', denim: 'seka', blazer: 'cica', suit: 'kum', tiny: 'baja', lenny: 'lenny', brock: 'brock', dino: 'dino', hugo: 'hugo', milo: 'milo', walter: 'walter', stan: 'stan', tasha: 'tasha', rosa: 'rosa', roxy: 'roxy' };
export const SKIN = { pale: 0xf5d6c2, fair: 0xeebd9a, warm: 0xe0a27a, olive: 0xcf9f74, tan: 0xb98760, brown: 0x94664a, dark: 0x6e4938, deep: 0x4c3328 };
export const HAIR = { black: 0x141012, dark: 0x2c1c12, brown: 0x6b4022, ginger: 0xb4541c, blond: 0xd8a850, grey: 0x8a8682, white: 0xeae6de, plum: 0x8f55d6, pink: 0xf070a8, blue: 0x3a78d8, green: 0x3fa050 };
export const EYES = { brown: 0x5a3418, hazel: 0x8a6428, green: 0x3f8040, blue: 0x3a80c0, grey: 0x74808a };
const R = 0.156;   // every made head is this big before he pulls at it, on every body
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const HATS = { none: null, cap: 'capback', beanie: 'beanie', flatcap: 'flatcap', bucket: 'bucket', chef: 'toque' };
const UNDER = { bald: 'bare', buzz: 'short', horseshoe: 'short', parting: 'short', slick: 'short', mohawk: 'short', mullet: 'back', curls: 'bush', long: 'long', bun: 'short', perm: 'bush', bob: 'long', pony: 'back' };
const CHEST = { suit: 0.038, tiny: 0.046, brock: 0.03, dino: 0.03, stan: 0.02 };   // m: how much higher these two carry their chest
// how high the brows may stand before what is over them has to go up with them (shares of the head)
const BRIM = { capback: 0.29, beanie: 0.31, flatcap: 0.44, bucket: 0.24, toque: 0.4, slick: 0.5, mullet: 0.45, perm: 0.5, bun: 0.5, parting: 0.56, long: 0.66, buzz: 0.62, bob: 0.46, pony: 0.52, curls: 0.5 };

// the numbers of the face, every one held where the rest of the face lets it be
export function fit(rec) {
  const s = rec.shape, W = mix(0.83, 1.22, s.headW), H = mix(0.84, 1.3, s.headH), k = s.crooked, c = s.cheeks, j = s.jaw;
  const base = BODY[rec.body], b0 = CAST_BY_ID[base], h0 = headOf(base), rx = R * W, ry = R * H;
  // the nose
  const nr = mix(0.085, 0.215, s.noseW), nw = mix(0.8, 1.4, s.noseW), nh = mix(0.88, 1.12, s.noseL), ny = mix(-0.24, -0.46, s.noseL), nd = mix(0.02, 0.36, s.noseOut), nose = { y: ny, r: nr, w: nw, h: nh, len: 0.22 + 0.24 * s.noseL, out: nd / nr, wing: 0.35 + 0.35 * s.noseW, up: (0.42 - s.noseL) * 1.1, stem: mix(0.55, 0.8, s.noseOut), far: nd > 0.24 };
  // the mouth under it, the chin under that
  const lu = mix(0.012, 0.075, s.lips), ll = mix(0.022, 0.105, s.lips), mY = Math.min(-0.57, ny - nr * nh - 0.075 - lu * 0.8 / H), low = -0.57 - mY, mW = mix(0.62, 1.32, s.mouthW);
  const hr = mix(0.105, 0.215, s.chin) * (1 + 0.1 * j), hy = Math.min(mix(-0.74, -0.96, s.chin), mY - 0.16 - ll * 0.6), hz = mix(0.42, 0.58, s.chin), fw = mix(0.56, 1.06, j) + 0.06 * c;
  const kr = mix(0.12, 0.42, c), hollow = Math.max(0, 0.42 - c);
  // the eyes: apart enough for the bridge between them, on the face and not round its side
  const er = mix(0.17, 0.42, s.eyeSize), erx = er * 1.06 / W, ery = er * 1.06 * 1.05 / H, ex = clamp(mix(0.24, 0.62, s.eyeGap), erx + 0.035 + 0.02 * s.noseW, Math.max(erx + 0.06, 0.74 - erx * 0.45)), bTh = mix(0.02, 0.105, s.browSize);
  const over = ery * 1.2 + bTh / H + 0.02, ey = Math.min(mix(-0.2, 0.16, s.eyeY), 0.64 - over), brow = ey + over;
  const hat = HATS[rec.hat] || null, wears = hat || rec.hair, brim = BRIM[wears] ?? 9, dy = k * bendY(ex);
  const es = mix(0.15, 0.52, s.earSize), ear = [es, -0.02 - (hat ? 0.55 * Math.max(0, es - 0.24) : 0), mix(0.05, 1.45, s.earOut)];
  // the neck is his body's, in metres, round whatever the head above it is; it is longer under a chin that would sit on the chest
  const n0 = Math.min(h0.neck[0] * b0.headR / R, 0.86 * W), n1 = h0.neck[1] * b0.headR / R, chin = (0.8 + hy - hr) * ry;
  const neck = Math.max(b0.neck ?? 0.05, (0.028 + (CHEST[rec.body] || 0) - chin - 0.075) / 0.6);
  const head = { cran: [0.87, 0.8, 0.88, 0.2, -0.1], face: [fw, 0.64 + low * 0.5, 0.7 + 0.08 * j, -0.32 - 0.08 * j - low * 0.5, 0.12 - 0.05 * j], chin: [hy, hz, hr, 1 + 0.75 * j], cheek: [0.4 + 0.1 * c + 0.05 * j, -0.33, 0.5, kr], bone: hollow > 0.05 ? 0.4 * hollow + 0.03 : 0, brow: 0.05 + 0.09 * s.browSize, browY: clamp(ey + 0.25, 0.12, 0.42), sock: 0.13 + 0.05 * hollow,
    muz: [mix(0.32, 0.46, s.mouthW), 0.24, 0.24], muzY: mY + 0.0, jowl: c > 0.45 ? (c - 0.45) * 0.72 : 0, neck: [n0, n1], neckX: W, neckZ: h0.neckZ, ear, nose, bend: k, adam: rec.start === 'm' && n0 < 0.38 && c < 0.6 ? 0.8 : 0, chinK: 0.24 };
  // skin round the eyeball, or a big eye far out would hang over the edge of the face
  { const F = skullField(head, -2); let z = 1.8; for (let i = 0; i < 60; i++) { const d = F.d(ex, ey, z, 'nose'); if (d < 0.0005 || z < 0) break; z -= d * 0.8; } const e = er * 1.06; head.pad = [ex, ey, z - e * 0.72, erx * 1.13, ery * 1.13, e * 0.94]; }
  const t = Math.max(0, s.tired - 0.12) / 0.88, a = s.browTilt - 0.5, mk = { none: 0, light: 1, heavy: 2 }[rec.makeup];
  const face = { er, ex, ey, ew: 1, eh: 1.05, dy, iris: EYES[rec.eyes], irisR: 0.62, lid0: 0.46 * t, low0: 0.24 * t, slant: a * 0.34, lash: [0.05, 0.1, 0.13][mk], wing: [0, 0.6, 1][mk], shadow: mk === 2 ? 0x6a58b0 : mk ? 0x8a5a4a : null, shadowK: 0.45,
    bLen: mix(0.21, 0.32, s.browSize), bTh, bTaper: 0.5 - 0.3 * s.browSize, bArch: rec.start === 'w' ? 0.05 : 0.025, bTilt: a * 0.8, bY: 1.2, bMax: brow + dy > brim - 0.08 ? 0.3 : 0.7, bAsym: 0.5 * k,
    mY, mW, lu, ll, mx: Math.max(-0.0078 / rx, bendX(mY) * k), mTilt: 0.11 * k, cheek: 0.9 + 0.4 * c, teeth: rec.teeth === 'all' ? '' : rec.teeth, bruise: rec.marks.includes('blackeye'), grit: a > 0.15 ? 'snarl' : 'grit' };
  const g = rec.glasses, big = g === 'huge' || g === 'dark' ? 1.36 : g === 'round' ? 1.12 : 1.2, gx = Math.min(er * 1.06 * big + 0.02, ex * W - 0.045), glass = g === 'none' ? null : { x: ex, y: ey, dy: face.dy, rx: gx, ry: Math.min(er * 1.06 * (g === 'square' ? 0.98 : g === 'dark' ? 1.05 : big), g === 'round' ? gx : 9), sq: g === 'square' ? 3.4 : g === 'dark' ? 2.6 : 2, out: er * 1.06 * 0.32 + 0.12 };
  // what is over his eyes goes up with them, and with the top of his glasses if it is a hat
  const up = clamp(Math.max(brow + dy, hat && glass ? ey + dy + (glass.ry + 0.07) / H : -1) - brim, 0, 0.4);
  return { W, H, rx, ry, neck, head, face, glass, up, hat, brow, base, b0, mk };
}

// a record -> everything about him (custom.js says what). id: his name in the caches
export function person(rec, id) {
  rec = clean(rec); const Q = fit(rec), l0 = lookOf(Q.base), skin = SKIN[rec.skin], hair = HAIR[rec.hairCol], light = rec.hairCol === 'white' || rec.hairCol === 'grey' || rec.hairCol === 'blond';
  const look = {}; for (const k of ['pants', 'shoes', 'sleeve', 'sleeveCol', 'collar', 'collarCol', 'stripes', 'pads', 'lapel', 'flower', 'tie', 'bands', 'apron', 'kerchief', 'sport', 'muscle', 'print', 'ink', 'plain', 'shorts', 'quilt', 'flare', 'boots', 'hem', 'hemCol']) if (l0[k] !== undefined) look[k] = l0[k];   // his clothes, and nothing of whoever wears them in Mau Mau
  const capCol = { cap: 0x2f5fb8, flatcap: 0x6a5a48 }[rec.hat], L = { ...look, scalp: true, hair: Q.hat || (rec.hair === 'buzz' ? 'crop' : rec.hair), earsUnder: Q.hat ? ['long', 'back', 'bush'].includes(UNDER[rec.hair]) && rec.hair !== 'pony' : ['long', 'bob', 'perm', 'curls'].includes(rec.hair), under: Q.hat ? UNDER[rec.hair] : null, own: rec.hair, bare: rec.hair === 'bald' || rec.hair === 'horseshoe' || rec.hair === 'mohawk' || rec.hair === 'buzz' || (!!Q.hat && UNDER[rec.hair] === 'short'), capCol, beanie: 0xb8322a, hatUp: Q.up,
    tache: { tache: 'big', broom: 'white', curled: 'thin' }[rec.beard], beard: rec.beard, stubble: rec.beard === 'stubble', shadow: rec.beard === 'full' || rec.beard === 'long' ? 0.8 : rec.beard === 'goatee' ? 0.35 : 0, glasses: Q.glass ? rec.glasses : null, frame: { square: 0x241c18, round: 0xc8a040, huge: 0xa0268e, dark: 0x101014 }[rec.glasses],
    lips: Q.mk === 2 ? 0xb82038 : Q.mk ? 0xc4606a : null, browCol: hairShade(hair, light ? 0.8 : 0.62), mx: Q.face.mx, mTilt: Q.face.mTilt * 0.5, tx: clamp(Q.head.face[0] * 1.04, 0.62, 1), rosy: Q.mk ? 0.42 : 0.24, fold: rec.marks.includes('wrinkles') ? 0.7 : 0.12 + 0.3 * rec.shape.tired, earring: null };
  L.marks = marksOf(rec, Q); L.wear = wearOf(rec, Q);
  const c = Q.b0, spec = { ...c, id, name: '', skin, hair, headR: R, head: [Q.W, Q.H, 1], neck: Q.neck };
  return { rec, spec, head: Q.head, face: Q.face, look: L, base: Q.base, like: Q.b0.like, glass: Q.glass };
}
const hairShade = (h, k) => (Math.round(((h >> 16) & 255) * k) << 16) | (Math.round(((h >> 8) & 255) * k) << 8) | Math.round((h & 255) * k);

// his id: the record itself, so whoever hears it (a friend's page, a table) can draw him with nothing else sent
export { idOf, recOf };
export function use() { setMaker((id) => { const r = recOf(id); return r && person(r, id); }); }
export { setCustom, forget };
