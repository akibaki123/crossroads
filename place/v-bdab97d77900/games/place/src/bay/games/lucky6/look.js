// SREĆNIH 6 at one of its places, for bay/main.js: he sits down, and what he sees, points at and presses is town.js's, which also draws the screens and everybody's slips. (Two at a table: each has his own form on his own page.)
import { the } from './town.js';
export async function build(ctx) {
  const T = the(), none = { restore() {}, async play() {}, frame() {}, point: () => null, dispose() {} }; if (!T) return none;
  return { ...none, get cam() { return T.cam(ctx.spot); }, point: (rc, type) => (ctx.mine() ? T.point(rc, type) : null), wheel: (d) => T.wheel(d), go: () => { T.screen(); return {}; } };   // (Space, Enter: up to the screen and back)
}
