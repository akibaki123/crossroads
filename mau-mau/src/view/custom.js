// PEOPLE WHO ARE NOT ONE OF THE TWELVE (the face editor of games/place: src/face/). Everything here is looked up by a person's id; an id that starts with ~ is
// somebody made of numbers, and this says what those numbers came to: { spec (as in cast.js), head (heads.js HEADS), look (bodies.js LOOK), face (faces.js CH, whole),
// base (whose body it is), glass (where the glasses sit) }. Mau Mau knows nothing of how they are made: the maker says so with setMaker, and without one nothing here changes.
const MADE = new Map(), CACHES = []; let maker = null;
export const madeIds = () => [...MADE.keys()];
export const setMaker = (fn) => { maker = fn; };
export const isCustom = (id) => typeof id === 'string' && id[0] === '~';
export function customOf(id) { if (!isCustom(id)) return null; let P = MADE.get(id); if (!P && maker) { P = maker(id); if (P) MADE.set(id, P); } return P || null; }
export const setCustom = (id, P) => { MADE.set(id, P); return id; };
export const bodyIdOf = (id) => { const P = customOf(id); return P ? P.like || P.base : id; };
export const shapeIdOf = (id) => { const P = customOf(id); return P ? P.base : id; };   // (whose body it is; more-bodies.js: a body with no voice of its own borrows one of the twelve's, its `like`)   // (whose shoulders, pockets and stripes; and whose voice, lines, hands and habits he borrows: Actor's `id`, main.js castOf)
// every place that keeps something by a person's id says so here, so somebody who was only being made can be let go. kept(m): a Map keyed by the id or by id|...;
// the id has a ~ at its end too. head: it goes with the head alone (the editor changes that and keeps the body)
export const kept = (map, free = null, head = false) => { CACHES.push([map, free, head]); return map; };
export function forget(id, headOnly = false) { if (!isCustom(id)) return; for (const [m, free, head] of CACHES) if (head || !headOnly) for (const k of [...m.keys()]) if (k.startsWith(id)) { if (free) free(m.get(k)); m.delete(k); } MADE.delete(id); }
// everybody who was made and isn't among `keep` any more goes (a table that was laid anew)
export function sweep(keep) { const K = new Set(keep); for (const id of madeIds()) if (!K.has(id)) forget(id); }
