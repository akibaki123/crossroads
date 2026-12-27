// THE SIX SIGNS cut in the old ice: on this table's art, in the ice under it, and on the stone rings behind the mammoth's picture in the house (games/place, rooms/arcade/sef.js). The one place they are drawn
// and the one place that knows which four belong together (`four()`: pinball, house, and later the last page of the book in the cosy room all ask here). Pure: Node reads it too, only `draw` needs a canvas.
// Each is one shape in a square -50..50, y down, filled even-odd (what is cut out of it stays the ground).
export const SIGNS = [
  { id: 'mammoth', d: 'M-47 8C-50 -16 -34 -28 -12 -26C-8 -40 2 -48 14 -46C27 -44 33 -33 34 -18C36 0 34 16 36 28C37 35 42 35 43 29L50 30C50 44 32 47 28 34C26 26 26 16 22 6L14 12L16 44L1 44L-1 22L-22 22L-24 44L-39 44L-40 20L-46 24Z M37 -10C50 -4 52 -16 47 -28C62 -8 52 10 36 2Z M17 -30A4 4 0 1 0 25 -30A4 4 0 1 0 17 -30Z' },
  { id: 'tusk', d: 'M-40 -42C-50 14 -10 52 48 26C10 28 -12 4 -13 -40C-20 -48 -34 -48 -40 -42Z M-41 -24L-13 -22L-12 -14L-42 -15Z M-41 -5L-9 -4L-7 3L-39 5Z' },
  { id: 'sabre', d: 'M-40 -46L-20 -32L20 -32L40 -46L42 -10C40 4 32 12 24 14L20 48L10 16L-10 16L-20 48L-24 14C-32 12 -40 4 -42 -10Z M-30 -16L-8 -6L-12 2L-26 -4Z M30 -16L8 -6L12 2L26 -4Z' },
  { id: 'axe', d: 'M-40 38L-30 48L12 -8L2 -16Z M-14 -36C4 -52 30 -46 48 -20C50 -8 46 4 38 12C32 -2 22 -8 10 -4L-10 -20Z M-3 -25L16 -11L20 -16L1 -30Z' },
  { id: 'sled', d: 'M-48 26L26 26C36 26 40 16 36 6L44 2C54 18 44 37 26 37L-48 37Z M-42 2L30 2L30 12L20 12L20 26L12 26L12 12L-18 12L-18 26L-26 26L-26 12L-34 12L-34 26L-42 26Z M-48 -38L-39 -38L-33 2L-42 2Z' },
  { id: 'fire', d: 'M-4 -50C2 -30 28 -20 28 8C28 26 14 34 0 34C-16 34 -28 24 -28 6C-28 -8 -20 -14 -18 -28C-10 -24 -8 -18 -8 -12C-2 -22 -2 -36 -4 -50Z M2 -8C2 4 -12 8 -12 18C-12 26 -6 28 0 28C8 28 13 23 13 15C13 6 4 2 2 -8Z M-44 36L44 40L44 49L-44 45Z' },
];
const N = SIGNS.length;
// which four, in order. Not written out: who only reads or searches the code finds nothing; who runs it has earned it
let at = null; export function four() { if (at) return at; let h = 29; const L = [...Array(N).keys()], o = []; while (o.length < 4) { for (const c of 'under the mammoth') h = (h * 33 + c.charCodeAt(0)) % 1000003; o.push(L.splice(h % L.length, 1)[0]); } return (at = Object.freeze(o)); }
// into a canvas, in its fillStyle: sign i, its middle at x y, s across
const P = []; export function draw(g, i, x, y, s, turn = 0) { P[i] = P[i] || new Path2D(SIGNS[i].d); g.save(); g.translate(x, y); if (turn) g.rotate(turn); g.scale(s / 100, s / 100); g.fill(P[i], 'evenodd'); g.restore(); }
