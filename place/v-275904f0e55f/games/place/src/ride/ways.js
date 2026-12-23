// Every way the bench knows, and which one it takes tonight. A way is a file in ways/: what happens. How it looks: looks/ (README.md, "The bench").
import { makeWay } from './way.js';
import { ponor } from './ways/ponor.js';
export const WAYS = { ponor: makeWay(ponor) };
export const LIST = ['ponor'];                                 // in turn: the n-th time somebody sits, the n-th of these (null: this time it is only a bench)
let only = null; export const take = (name) => { only = WAYS[name] || null; };   // (?way=<name>, for tests: always that one)
export const wayOf = (n) => { if (only) return only; const w = LIST[((n | 0) - 1 + LIST.length * 9999) % LIST.length]; return w ? WAYS[w] : null; };
