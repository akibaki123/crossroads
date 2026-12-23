// Air hockey in the hall: the game is Crossroads (games/air-hockey; its side of this is src/seat-play.js there). Four sides, four places; side k + 1 stands on the right of side k, as in the game.
export const END = 1.24, WIDE = 0.64, TOP = 0.79, STAND = 1.5;   // from the middle to the outside of the rail, half an arm's width, how high the field is (the game's own numbers), where a person stands
export const COLORS = [0x2f6fe0, 0xd9363e, 0xf08a24, 0xd8b21c];
const side = (k) => [[0, 1], [1, 0], [0, -1], [-1, 0]][k], uses = {};
for (let k = 0; k < 4; k++) { const [x, z] = side(k); uses[k] = { kind: 'machine', game: 'crossroads', table: true, seat: k, title: 'VAZDUŠNI HOKEJ', at: [x * 0.98, 0.86, z * 0.98], stand: [x * STAND, z * STAND], yaw: Math.atan2(-x, -z), size: 0.5, reach: 2.0, hands: { w: 0.3 }, bot: ['laki', 'mica', 'baja', 'profa'][k], nod: -0.5,
  view: { y: 2.06, out: STAND - 1.56, pitch: -0.771, fov: 71 } }; }   // (his eyes end where the game's own are: arena-view.js CAMERA_SPOT; the room turns into the game round a table that stays)
// who has won how many matches. The bots' are what is up on the board for a start
export const ROWS = 6;   // on the board
const START = [['Fancy', 9], ['Big Dom', 6], ['Twitch', 4]], clean = (n) => String(n ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14), order = (s) => { s.top.sort((a, b) => b.n - a.n || (a.bot || 0) - (b.bot || 0)); };
export const rule = (s, m, who, t) => {
  if (!m || typeof m !== 'object') return;
  if (m.k === 'won') { const n = clean(m.name); if (!n) return; s.n++; s.last = { name: n, t, human: m.human ? 1 : 0 }; if (!m.human) return; let q = s.top.find((x) => !x.bot && x.name === n); if (!q) s.top.push(q = { name: n, n: 0 }); q.n = Math.min(9999, q.n + 1); order(s); if (s.top.length > 24) s.top.length = 24; }
  else if (Array.isArray(m.top)) { for (const r of m.top.slice(0, 24)) { const n = clean(r && r.name), k = r && r.n | 0; if (!n || !(k > 0)) continue; const q = s.top.find((x) => !x.bot && x.name === n); if (!q) s.top.push({ name: n, n: Math.min(9999, k) }); else q.n = Math.max(q.n, Math.min(9999, k)); } order(s); if (s.top.length > 24) s.top.length = 24; }
};
export default {
  id: 'hokej', uses, rule,
  solids: [[-WIDE, -END, WIDE, END, 0.86, 0.5], [-END, -WIDE, END, WIDE, 0.86, 0.5]],
  lights: [
    { at: [0, 1.98, 0], color: 0xffe2b8, power: 3.0, down: 0.1, soft: 0.12, size: 0.1, pulse: 2 },
    { at: [0, 0.98, 0], color: 0x8ad0ff, power: 0.62, soft: 0.5, size: 0.3, pulse: 3, far: 4.5, free: 1, shine: 0 },   // the white field throws it back up: on the ceiling, on the faces
  ],
  state: () => ({ n: 0, last: null, top: START.map(([name, n]) => ({ name, n, bot: 1 })) }),
  keep: (s) => { const top = s.top.filter((q) => !q.bot); return top.length ? { top } : null; },
  build: (kit, T) => import('./build.js').then((m) => m.build(kit, T)),
};
