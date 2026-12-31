// WHAT A MADE PERSON IS: one small plain record of numbers and names, and nothing about how it is drawn (that is draw.js: a later model redraws the same record).
//   { v: 1, start: 'm' | 'w', shape: { <name>: 0..1 }, skin, hair, hairCol, beard, eyes, glasses, hat, teeth, makeup, marks: [names], body }
// clean(x) takes anything at all and gives a whole valid record back; pack / unpack: the same in some 55 letters, for the wire, a link and as a person's id.
// The lists below only ever GROW AT THE END: pack writes a name as its place in its list.
export const V = 1;
export const SHAPE = ['headW', 'headH', 'cheeks', 'jaw', 'chin', 'eyeSize', 'eyeGap', 'eyeY', 'tired', 'browSize', 'browTilt', 'noseL', 'noseW', 'noseOut', 'earSize', 'earOut', 'mouthW', 'lips', 'crooked'];
export const CHOICE = {
  start: ['m', 'w'],   // which face he began from; nothing is locked by it (a voice may ask one day)
  skin: ['pale', 'fair', 'warm', 'olive', 'tan', 'brown', 'dark', 'deep'],
  hair: ['bald', 'buzz', 'horseshoe', 'parting', 'slick', 'mullet', 'long', 'bun', 'perm', 'bob', 'pony', 'curls', 'mohawk'],
  hairCol: ['black', 'dark', 'brown', 'ginger', 'blond', 'grey', 'white', 'plum', 'pink', 'blue', 'green'],
  beard: ['none', 'stubble', 'tache', 'broom', 'curled', 'goatee', 'full', 'long'],
  eyes: ['brown', 'hazel', 'green', 'blue', 'grey'],
  glasses: ['none', 'square', 'round', 'huge', 'dark'],
  hat: ['none', 'cap', 'beanie', 'flatcap', 'bucket', 'chef'],
  teeth: ['all', 'gap', 'gold', 'buck', 'few'],
  makeup: ['none', 'light', 'heavy'],
  body: ['hoodie', 'track', 'denim', 'blazer', 'suit', 'tiny', 'lenny', 'brock', 'dino', 'hugo', 'milo', 'walter', 'stan', 'tasha', 'rosa', 'roxy'],
};
export const MARK = ['mole', 'blackeye', 'freckles', 'scar', 'wrinkles', 'earring'];
const FALL = { start: 'm', skin: 'fair', hair: 'buzz', hairCol: 'dark', beard: 'none', eyes: 'brown', glasses: 'none', hat: 'none', teeth: 'all', makeup: 'none', body: 'track' };
const S0 = (a) => Object.fromEntries(SHAPE.map((k, i) => [k, a[i] / 100]));

// the two one starts from
export const START = {
  m: { v: V, start: 'm', shape: S0([45, 52, 32, 55, 48, 44, 45, 45, 18, 55, 52, 42, 40, 32, 28, 45, 52, 26, 0]), skin: 'fair', hair: 'parting', hairCol: 'dark', beard: 'none', eyes: 'brown', glasses: 'none', hat: 'none', teeth: 'all', makeup: 'none', marks: [], body: 'track' },
  w: { v: V, start: 'w', shape: S0([40, 50, 36, 24, 34, 54, 45, 45, 10, 28, 46, 28, 24, 26, 16, 30, 40, 58, 0]), skin: 'fair', hair: 'bob', hairCol: 'brown', beard: 'none', eyes: 'green', glasses: 'none', hat: 'none', teeth: 'all', makeup: 'light', marks: [], body: 'denim' },
};

export const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
export function clean(x) {
  const q = isObj(x) ? x : {}, start = CHOICE.start.includes(q.start) ? q.start : 'm', D = START[start], s = isObj(q.shape) ? q.shape : {}, o = { v: V, start, shape: {} };
  for (const k of SHAPE) { const n = typeof s[k] === 'number' && Number.isFinite(s[k]) ? s[k] : D.shape[k]; o.shape[k] = Math.round(Math.min(1, Math.max(0, n)) * 100) / 100; }
  for (const k in CHOICE) if (k !== 'start') o[k] = CHOICE[k].includes(q[k]) ? q[k] : isObj(x) && k in q ? FALL[k] : D[k];
  o.marks = Array.isArray(q.marks) ? MARK.filter((m) => q.marks.includes(m)) : []; return o;
}
export const same = (a, b) => pack(a) === pack(b);

const b36 = (n, w) => n.toString(36).padStart(w, '0');
export function pack(rec) { const r = clean(rec); return b36(V, 1) + SHAPE.map((k) => b36(Math.round(r.shape[k] * 100), 2)).join('') + Object.keys(CHOICE).map((k) => b36(CHOICE[k].indexOf(r[k]), 1)).join('') + b36(MARK.reduce((n, m, i) => n + (r.marks.includes(m) ? 1 << i : 0), 0), 3); }
export function unpack(str) { // null when it isn't one
  const n = SHAPE.length * 2, C = Object.keys(CHOICE); if (typeof str !== 'string' || str.length !== 1 + n + C.length + 3 || !/^[0-9a-z]+$/.test(str) || str[0] !== b36(V, 1)) return null;
  const o = { shape: {} }; SHAPE.forEach((k, i) => { o.shape[k] = parseInt(str.slice(1 + i * 2, 3 + i * 2), 36) / 100; }); C.forEach((k, i) => { o[k] = CHOICE[k][parseInt(str[1 + n + i], 36)]; });
  const m = parseInt(str.slice(-3), 36); o.marks = MARK.filter((_, i) => m & (1 << i)); return clean(o);
}

// his id: the record itself, so whoever hears it (a friend's page, a table) can draw him with nothing else sent. recOf: null when it is none
export const idOf = (rec) => '~' + pack(rec) + '~';
export const recOf = (id) => (typeof id === 'string' && id.length < 90 && id[0] === '~' && id.at(-1) === '~' ? unpack(id.slice(1, -1)) : null);

// ---- a believable weirdo: the twelve as records (read off heads.js and faces.js by eye), and somebody with the nose of one of them and the jaw of another
const P = (start, a, hair, hairCol, beard, eyes, skin, o = {}) => ({ start, shape: S0([...a, 0]), hair, hairCol, beard, eyes, skin, ...o });
export const TWELVE = {
  zoki: P('m', [75, 30, 50, 95, 45, 35, 50, 45, 25, 80, 80, 35, 75, 25, 30, 50, 65, 40], 'horseshoe', 'black', 'tache', 'brown', 'warm', { marks: ['wrinkles'] }),
  mica: P('w', [50, 50, 45, 30, 15, 50, 40, 50, 0, 20, 35, 25, 30, 20, 15, 40, 20, 55], 'perm', 'plum', 'none', 'blue', 'pale', { glasses: 'huge', makeup: 'heavy', marks: ['mole'] }),
  gaga: P('m', [30, 70, 25, 75, 80, 40, 45, 45, 35, 55, 50, 50, 40, 30, 15, 40, 70, 20], 'mullet', 'brown', 'stubble', 'green', 'warm', { teeth: 'gold' }),
  baja: P('m', [45, 50, 80, 85, 45, 55, 35, 45, 40, 50, 30, 20, 50, 15, 15, 50, 40, 20], 'buzz', 'dark', 'stubble', 'brown', 'fair'),
  cica: P('w', [20, 70, 10, 25, 45, 35, 45, 45, 10, 45, 75, 40, 10, 40, 10, 30, 40, 55], 'bun', 'black', 'none', 'green', 'fair', { makeup: 'heavy', marks: ['earring', 'mole'] }),
  laki: P('m', [40, 55, 20, 20, 35, 50, 45, 45, 0, 50, 40, 30, 25, 35, 50, 90, 65, 15], 'curls', 'ginger', 'none', 'blue', 'fair', { hat: 'cap', teeth: 'buck', marks: ['freckles'] }),
  profa: P('m', [20, 80, 20, 15, 10, 20, 50, 50, 20, 35, 35, 75, 20, 60, 30, 50, 30, 15], 'parting', 'grey', 'none', 'grey', 'fair', { glasses: 'square' }),
  kum: P('m', [70, 50, 90, 85, 40, 30, 50, 45, 30, 70, 50, 35, 95, 40, 20, 40, 90, 30], 'slick', 'black', 'none', 'brown', 'warm'),
  seka: P('w', [50, 50, 35, 30, 35, 35, 45, 40, 65, 40, 55, 30, 30, 20, 10, 25, 50, 70], 'long', 'black', 'none', 'brown', 'tan', { hat: 'beanie', makeup: 'light', marks: ['earring'] }),
  deda: P('m', [60, 40, 45, 50, 45, 15, 45, 45, 60, 90, 20, 90, 70, 50, 80, 70, 50, 40], 'horseshoe', 'white', 'broom', 'blue', 'fair', { hat: 'flatcap', teeth: 'few', marks: ['wrinkles'] }),
  zile: P('m', [25, 65, 0, 20, 60, 40, 40, 45, 30, 50, 70, 65, 15, 45, 15, 25, 70, 25], 'long', 'black', 'goatee', 'blue', 'pale'),
  sef: P('m', [50, 50, 55, 55, 35, 45, 40, 45, 10, 35, 50, 50, 50, 40, 30, 50, 45, 20], 'buzz', 'dark', 'curled', 'hazel', 'warm', { hat: 'chef' }),
};
const GROUP = [['headW', 'headH'], ['cheeks', 'jaw', 'chin'], ['eyeSize', 'eyeGap', 'eyeY', 'tired'], ['browSize', 'browTilt'], ['noseL', 'noseW', 'noseOut'], ['earSize', 'earOut'], ['mouthW', 'lips']];
// rnd: () => 0..1; start: keep to one kind of face, or nothing for either
export function random(rnd = Math.random, start = null) {
  const pick = (a) => a[Math.min(a.length - 1, (rnd() * a.length) | 0)], g = start || pick(CHOICE.start), all = Object.values(TWELVE), own = all.filter((p) => p.start === g), other = all.filter((p) => p.start !== g);
  // three of them: two of his own kind; every part of the face comes whole from one, a little of a second in it, and then further from the middle than it was
  const A = pick(own), B = pick(own), C = pick(rnd() < 0.35 ? other : own), o = { start: g, shape: {} }, far = 0.95 + 0.65 * rnd(), star = pick(GROUP.slice(1));
  for (const G of GROUP) { const p = pick([A, B, C]), q = pick([A, B, C]), t = rnd() * 0.35, k = far * (G === star ? 1.5 : 1); for (const n of G) o.shape[n] = 0.45 + (p.shape[n] * (1 - t) + q.shape[n] * t - 0.45) * k + (rnd() - 0.5) * 0.12; }
  if (g === 'w') { o.shape.jaw = Math.min(o.shape.jaw, 0.6); o.shape.browSize *= 0.8; }
  o.shape.crooked = rnd() < 0.3 ? rnd() * 0.7 : rnd() * 0.18;
  const H = pick([A, B]), F = pick([A, B, C]); o.hair = rnd() < 0.55 ? H.hair : pick(g === 'w' ? ['long', 'bun', 'perm', 'bob', 'pony', 'curls', 'bob', 'pony'] : ['bald', 'buzz', 'horseshoe', 'parting', 'slick', 'mullet', 'long', 'curls', 'mohawk']);
  o.hairCol = rnd() < 0.6 ? H.hairCol : pick(['black', 'dark', 'brown', 'brown', 'ginger', 'blond', 'grey']); if (g === 'm' && ['plum', 'pink', 'blue', 'green'].includes(o.hairCol) && rnd() < 0.8) o.hairCol = 'brown';
  o.beard = g === 'w' ? 'none' : rnd() < 0.5 ? pick([A, B]).beard : pick(CHOICE.beard); o.eyes = F.eyes; o.skin = rnd() < 0.55 ? H.skin : pick(CHOICE.skin);
  o.glasses = rnd() < 0.3 ? pick(CHOICE.glasses.slice(1)) : 'none'; o.hat = rnd() < 0.25 ? pick(CHOICE.hat.slice(1)) : 'none'; o.teeth = rnd() < 0.3 ? pick(CHOICE.teeth.slice(1)) : 'all'; o.makeup = g === 'w' ? pick(['none', 'light', 'light', 'heavy']) : 'none';
  o.marks = MARK.filter((m) => rnd() < (m === 'blackeye' ? 0.07 : m === 'earring' ? (g === 'w' ? 0.4 : 0.08) : m === 'wrinkles' ? (['grey', 'white'].includes(o.hairCol) ? 0.8 : 0.08) : 0.14));
  o.body = pick(g === 'w' ? ['denim', 'blazer', 'denim', 'blazer', 'hoodie', 'track', 'tasha', 'rosa', 'roxy', 'tasha', 'rosa', 'roxy'] : ['hoodie', 'track', 'suit', 'tiny', 'denim', 'lenny', 'brock', 'dino', 'hugo', 'milo', 'walter', 'stan']); return clean(o);
}
// what came in from outside (a friend's page, an old browser's storage) -> a person who can be drawn: one of the twelve, a made one written the one way we write him, or, for anything
// else, one of the twelve picked by `key` (his id in the house), so every screen shows the same one
export function personOf(x, key = '') {
  if (typeof x === 'string' && Object.hasOwn(TWELVE, x)) return x; const r = recOf(x); if (r) return idOf(r);
  let h = 7; for (const c of String(key)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const L = Object.keys(TWELVE); return L[h % L.length];
}
