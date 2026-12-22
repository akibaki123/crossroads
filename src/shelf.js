// Top Shelf (22 Dec): the second game on the same table. The goals are shut; along each player's
// whole end wall stands a shelf of bottles. A puck that hits a bottle knocks it off, and it flies to
// the shelf of whoever shot it. After the minute most bottles wins. The more you have, the wider
// a target you are; with none left nobody can hurt you and you steal your way back.
// Pure rules (no window): the check runs them in Node. The picture is bottles.js.

export const SLOTS = 7;            // places on a shelf
export const PITCH = 0.128;        // from one place to the next: seven fill the straight part of the end wall
export const START = [1, 2, 4, 5];    // where each player's bottles stand at the start
export const KNOCK = 0.9;          // how hard into the wall (m/s) a puck must be going to knock one off
const REACH = 0.066;               // how far off a bottle's middle the puck's middle can be and still hit it
export const FLY = 0.75;           // seconds a stolen bottle is in the air
const ORDER = [3, 2, 4, 1, 5, 0, 6]; // a shelf fills from the middle out

export const slotAt = (k) => (k - (SLOTS - 1) / 2) * PITCH;
// where a place is on the table's edge
export function slotSpot(G, seat, k) {
  const g = G.arena.goals[seat], v = slotAt(k);
  return { x: g.cx - g.ny * v, y: g.cy + g.nx * v, nx: g.nx, ny: g.ny };
}
export function newShelf() {
  return { cap: SLOTS, has: [0, 1, 2, 3].map(() => { const a = new Array(SLOTS).fill(false); for (const k of START) a[k] = true; return a; }), air: [], stolen: [0, 0, 0, 0], lost: [0, 0, 0, 0] };
}
const standing = (S, seat) => S.has[seat].reduce((n, b) => n + (b ? 1 : 0), 0);
// how many a player has: standing, and on the way to them
export const bottles = (S, seat) => standing(S, seat) + S.air.reduce((n, a) => n + (a.to === seat ? 1 : 0), 0);

// the free place a new one will stand on: the middle first; none if the shelf is full
function freeSlot(S, seat) {
  for (const k of ORDER) if (!S.has[seat][k] && !S.air.some((a) => a.to === seat && a.toSlot === k)) return k;
  return -1;
}
// which of this seat's bottles a puck at (x, y) on the end wall is on (-1: none)
export function bottleHit(G, seat, x, y) {
  const g = G.arena.goals[seat], ux = x - g.cx, uy = y - g.cy;
  if (ux * g.nx + uy * g.ny < -(G.cfg.puckRadius + 0.012)) return -1;
  const v = -ux * g.ny + uy * g.nx, has = G.shelf.has[seat];
  let best = -1, bd = REACH;
  for (let k = 0; k < SLOTS; k++) if (has[k]) { const d = Math.abs(v - slotAt(k)); if (d < bd) { bd = d; best = k; } }
  return best;
}
// A bottle comes off `from`'s shelf; `to` is whoever gets it (-1, or their shelf is full: it smashes).
export function knockOff(G, from, slot, to, events, extra = {}) {
  const S = G.shelf; if (!S.has[from][slot]) return null;
  S.has[from][slot] = false; S.lost[from]++;
  const toSlot = to >= 0 && to !== from ? freeSlot(S, to) : -1;
  if (to >= 0 && to !== from) S.stolen[to]++;
  if (toSlot >= 0) S.air.push({ from, slot, to, toSlot, at: G.t + FLY });
  const e = { type: 'bottle', from, slot, by: to, to: toSlot >= 0 ? to : -1, toSlot, fly: FLY, ...extra };
  events.push(e);
  return e;
}
// bottles in the air land
export function shelfTick(G) {
  const S = G.shelf;
  for (let i = S.air.length - 1; i >= 0; i--) if (G.t >= S.air[i].at) { const a = S.air[i]; S.air.splice(i, 1); S.has[a.to][a.toSlot] = true; }
}
// what the bots aim at: every standing bottle, as a narrow goal in the end wall
export function shelfAims(G) {
  const out = [];
  for (let s = 0; s < 4; s++) for (let k = 0; k < SLOTS; k++) if (G.shelf.has[s][k]) { const p = slotSpot(G, s, k); out.push({ owner: s, slot: k, w: PITCH, open: true, cx: p.x, cy: p.y, nx: p.nx, ny: p.ny }); }
  return out;
}
// the wire: a shelf as one number a seat
export const packShelf = (S) => S.has.map((a) => a.reduce((n, b, k) => n | (b ? 1 << k : 0), 0));
export function unpackShelf(S, masks) { masks.forEach((m, s) => { for (let k = 0; k < SLOTS; k++) S.has[s][k] = !!(m & (1 << k)); }); }
