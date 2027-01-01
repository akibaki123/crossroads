// The town map as a painting: the two baked pictures (tools/bay-map-bake.mjs), and on them a picture and a name for every game of games/list.js, where spots.js has it now. A new game is on it by itself; its small picture is a line in icons.js.
import { icon, ICONS } from './icons.js';
import { TOWN_BOX, HALL_BOX } from './boxes.js';
import { SPOTS, S } from '../spots.js';
import { HALL, grow, BOAT_WAY, spline, VO, sdPoly } from '../place/lib.js';
import { MAP_BOARD } from '../place/mapboard.js';
export const W = 2560, H = 1440;
const T = { x: 34, y: 34, k: (H - 68) / (TOWN_BOX[3] - TOWN_BOX[1]) }; T.w = (TOWN_BOX[2] - TOWN_BOX[0]) * T.k; T.h = H - 68;
const C = { x: T.x + T.w + 24, y: 150 }; C.w = W - 34 - C.x; C.k = C.w / (HALL_BOX[2] - HALL_BOX[0]); C.h = (HALL_BOX[3] - HALL_BOX[1]) * C.k;
export const inHall = (x, z) => sdPoly(HALL, x / S, z / S) < 0.3;
const out = (x, z) => [T.x + (x - TOWN_BOX[0]) * T.k, T.y + (z - TOWN_BOX[1]) * T.k], hall = (x, z) => [C.x + (x - HALL_BOX[0]) * C.k, C.y + (z - HALL_BOX[1]) * C.k];
// where somebody who stands at (x, z) is on the picture: 0..1 from its left and from its top
export const where = (x, z) => { const [a, b] = inHall(x, z) ? hall(x, z) : out(x, z); return [Math.max(0.02, Math.min(0.98, a / W)), Math.max(0.03, Math.min(0.98, b / H))]; };
// the parts of the treasure wheel that are played away from it: [its picture, x, z, what it is called on the wheel, what one does there]
export const BONUS = [
  ['dig', SPOTS.dig.at[0], SPOTS.dig.at[2] + 1.3, ['MAPA', 'MAP'], ['kopaš zakopano blago u pesku', 'you dig for treasure in the sand']],
  ['marbles', VO[0] * S - 1.8, VO[1] * S + 0.4, ['VULKAN', 'VOLCANO'], ['baca stene u rupe kraj točka', 'it throws rocks into the holes by the wheel']],
  ['mine', VO[0] * S + 1.6, VO[1] * S - 6, ['RUDNIK', 'MINE'], ['biraš tunel u pećini ispod vulkana', 'you pick tunnels in the cave under the volcano']],
  ['loot', SPOTS.treasure.at[0] + 3.1, SPOTS.treasure.at[2] - 2.0, ['PLEN', 'LOOT'], ['penješ se uz merdevine na jarbolu', 'you climb the ladder up the mast']],
];
const FONT = (h) => `900 ${h}px "Trebuchet MS", system-ui, sans-serif`, mid = (L) => L.reduce((a, b) => a + b, 0) / L.length;
export function paint(x, { town, hall: room }, games, en, place) {
  const w = (p) => p[en ? 1 : 0], marks = [], solid = [], labels = [];   // (solid: circles nothing may lie on)
  // the paper
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#ecd9ac'; x.fillRect(0, 0, W, H); for (let i = 0; i < 5000; i++) { x.fillStyle = i % 2 ? 'rgba(120,70,30,.05)' : 'rgba(255,255,255,.09)'; x.fillRect((i * 7919) % W, (i * 6151) % H, 5, 2); }
  x.drawImage(town, T.x, T.y, T.w, T.h); x.strokeStyle = '#5a3018'; x.lineWidth = 7; x.strokeRect(T.x, T.y, T.w, T.h);
  { const P = grow(HALL, 0.9), go = () => { x.beginPath(); P.forEach(([a, b]) => x.lineTo(...hall(a * S, b * S))); x.closePath(); }; x.save(); go(); x.clip(); x.drawImage(room, C.x, C.y, C.w, C.h); x.restore(); x.save(); x.beginPath(); x.rect(C.x, C.y - 10, C.w, C.h + 4); x.clip(); go(); x.lineWidth = 12; x.lineJoin = 'round'; x.stroke(); x.restore(); }
  const text = (t, a, b, h, f = '#3a2018', edge = null, align = 'center') => { x.font = FONT(h); x.textAlign = align; x.textBaseline = 'middle'; x.lineJoin = 'round'; if (edge) { x.strokeStyle = edge; x.lineWidth = h * 0.26; x.strokeText(t, a, b); } x.fillStyle = f; x.fillText(t, a, b); };
  const ring = (id) => (id === 'exit' ? '#0b4a24' : '#7a3a1a');
  // ---- what is on it
  const put = (o) => { labels.push(o); for (const [a, b] of o.at) solid.push([a, b, o.r + 1]); };
  for (const g of games) { const spots = [].concat(g.onMap || g.spot).filter((s) => SPOTS[s]); if (!spots.length) continue; const s0 = SPOTS[spots[0]], room_ = inHall(s0.at[0], s0.at[2]), boat = g.id === 'bingo'; put({ id: g.id, name: w(g.title).replace(/ PRED .*/, ' PRED CRVENIM VRATIMA'), at: boat ? [out(mid(BOAT_WAY.map((q) => q[0])), mid(BOAT_WAY.map((q) => q[1])))] : spots.map((s) => (room_ ? hall : out)(SPOTS[s].at[0], SPOTS[s].at[2])), r: room_ ? 41 : 40, h: 30, room: room_, letter: w(g.title)[0] }); }
  for (const [id, a, b, name] of BONUS) put({ id, name: w(name), at: [out(a, b)], r: 27, h: 23, part: true });
  { const e = place.exit, us = place.cannons || [], bells = place.boatBells || []; if (e) put({ id: 'exit', name: w(['IZLAZ', 'EXIT']), at: [out(e[0], e[2])], r: 30, h: 30, ink: '#0b5a2c' }); us.forEach((u, i) => { if (i === 0 || i === 2) return;   /* (the three on the town's beach are one picture) */ put({ id: 'cannon', key: 'cannon' + i, name: w({ isle: ['TOP NA OSTRVO', 'CANNON TO THE ISLAND'], town: ['TOP U GRAD', 'CANNON TO TOWN'], mammoth: ['TOP KOD MAMUTA', 'CANNON TO THE MAMMOTH'] }[u.goes || 'isle']), at: [out(u.at[0], u.at[2])], r: 25, h: 21, small: true }); }); bells.forEach((q, i) => put({ id: 'bell', key: 'bell' + i, name: w(['ZA BROD', 'TO THE BOAT']), at: [out(q[0], q[2])], r: 22, h: 21, small: true })); }
  put({ id: 'cashier', name: w(['KASA', 'CASHIER']), at: [hall(SPOTS.cashier.at[0], SPOTS.cashier.at[2])], r: 27, h: 23, room: true, small: true });
  // ---- the lines under them: the boat's round, the treasure wheel to its bonuses, the casino's room to the casino
  const dots = (P, c, l, gap, shut) => { x.save(); x.lineCap = 'round'; x.setLineDash([0.1, gap]); for (const [q, m] of [['#3a1810', l + 5], [c, l]]) { x.beginPath(); P.forEach(([a, b]) => x.lineTo(a, b)); if (shut) x.closePath(); x.strokeStyle = q; x.lineWidth = m; x.stroke(); } x.restore(); };
  dots(spline(BOAT_WAY, 80, true).map(([a, b]) => out(a, b)), '#e8f6f0', 4, 14, true);
  const [tx, ty] = out(SPOTS.treasure.at[0], SPOTS.treasure.at[2]); for (const [, a, b] of BONUS) { const [p, q] = out(a, b); dots([[tx, ty], [p, q]], '#ffe14a', 9, 17); }
  const door = out(2.19, -8.6), [cx, cy] = out(2.5, -15), roomL = [C.x + 6, C.y + C.h * 0.55]; dots([[cx + 175, Math.max(cy, T.y + 46)], roomL], '#fff4d8', 7, 18);
  // you are here: a red arrow whose foot is where the board stands
  const [hx, hy] = out(MAP_BOARD.at[0], MAP_BOARD.at[2]); solid.push([hx, hy, 20], [hx, hy + 38, 26]);
  for (const o of labels) for (const [a, b] of o.at) { icon(x, o.id, a, b, o.r, o.letter, ring(o.id)); marks.push({ id: o.key || o.id, x: a, y: b, r: o.r }); }
  // ---- the names: each where it lies on nothing (below, above, beside; in one line or in more), the treasure wheel and its bonuses first (it is tight there)
  const boxes = [], cost = (b, room_) => { let n = 0; for (const q of boxes) { const u = Math.min(b[2], q[2]) - Math.max(b[0], q[0]), v = Math.min(b[3], q[3]) - Math.max(b[1], q[1]); if (u > -6 && v > -3) n += 400 + (u + 6) * (v + 3); } for (const [a, c, r] of solid) { const u = Math.max(b[0] - a, a - b[2], 0), v = Math.max(b[1] - c, c - b[3], 0), d = Math.hypot(u, v); if (d < r) n += 200 + (r - d) * 60; } const A = room_ ? [C.x, C.y - 30, C.x + C.w, C.y + C.h + 20] : [T.x + 8, T.y + 8, T.x + T.w - 8, T.y + T.h - 8]; if (b[0] < A[0] || b[1] < A[1] || b[2] > A[2] || b[3] > A[3]) n += 5000; return n; };
  const splits = (s) => { const W_ = s.split(' '), L = [[s]]; if (W_.length > 1) for (let i = 1; i < W_.length; i++) L.push([W_.slice(0, i).join(' '), W_.slice(i).join(' ')]); return L; };
  // a name that lies nearer to somebody else's picture than to its own says the wrong thing
  const gap = (b, a, c, r) => Math.hypot(Math.max(b[0] - a, a - b[2], 0), Math.max(b[1] - c, c - b[3], 0)) - r, wrong = (b, o) => { const own = Math.min(...o.at.map(([a, c]) => gap(b, a, c, o.r))); return labels.some((q) => q !== o && !(o.part && q.id === 'treasure') && q.at.some(([a, c]) => gap(b, a, c, q.r) < own - 2)) ? 350 : 0; };
  const lay = (o) => { let best = null; const n = o.at.length, ax = mid(o.at.map((q) => q[0])), ay = mid(o.at.map((q) => q[1])), froms = n > 1 ? [[ax, ay, 0], ...o.at.map((q) => [...q, o.r])] : [[...o.at[0], o.r]];
    x.font = FONT(o.h); for (const [li, L] of splits(o.name).entries()) { const wd = Math.max(...L.map((s) => x.measureText(s).width)) + 6, ht = L.length * o.h * 1.0 + 2; for (const [fi, [a, b, r]] of froms.entries()) for (const [di, far] of [4, 14, 30, 50].entries()) for (const [ci, [ux, uy]] of [[0, 1], [0, -1], [1, 0], [-1, 0], [0.12, 1], [-0.12, 1], [0.12, -1], [-0.12, -1], [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]].entries()) { const px = a + ux * (r + far + wd / 2), py = b + uy * (r + far + ht / 2), q = [px - wd / 2, py - ht / 2, px + wd / 2, py + ht / 2], c = cost(q, o.room) + wrong(q, o) + ci * 7 + di * di * 40 + fi * 9 + (wd > 230 ? wd - 230 : 0) * 0.3 + li * 2; if (!best || c < best.c) best = { c, L, px, py, q, ht }; } }
    marks.push({ id: 'name:' + (o.key || o.id), text: o.name, box: best.q, bad: best.c >= 200 && [cost(best.q, o.room), wrong(best.q, o)] }); boxes.push(best.q); best.L.forEach((s, i) => text(s, best.px, best.py - best.ht / 2 + (i + 0.5) * o.h * 1.0 + 1, o.h, o.ink || (o.part ? '#6a2a08' : o.small ? '#4a3a3a' : '#33150c'), '#fff2cf')); };
  { const s = w(['OVDE SI', 'YOU ARE HERE']); x.font = FONT(38); const wd = x.measureText(s).width; const l = Math.max(hx - wd / 2 - 14, hx - 92), q = [l, hy + 64, l + wd + 28, hy + 112]; x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 10; x.fillStyle = '#d81e1e'; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx + 30, hy + 42); x.lineTo(hx + 11, hy + 38); x.lineTo(hx + 11, hy + 68); x.lineTo(hx - 11, hy + 68); x.lineTo(hx - 11, hy + 38); x.lineTo(hx - 30, hy + 42); x.closePath(); x.fill(); x.beginPath(); x.roundRect(q[0], q[1], q[2] - q[0], q[3] - q[1], 10); x.fill(); x.restore(); text(s, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2 + 1, 38, '#fff'); boxes.push(q); marks.push({ id: 'here', text: s, box: q }); }
  { const s = w(['KAZINO', 'CASINO']); text(s, cx, cy + 66, 50, '#7a1430', '#ffe9b0'); x.font = FONT(50); const v = x.measureText(s).width; boxes.push([cx - v / 2, cy + 40, cx + v / 2, cy + 92]); void door; }
  for (const o of [...labels].sort((a, b) => (b.id === 'treasure') - (a.id === 'treasure') || (a.small ? 2 : a.part ? 0 : 1) - (b.small ? 2 : b.part ? 0 : 1) || b.at.length - a.at.length || b.name.length - a.name.length)) lay(o);
  // ---- the right side: what it is, the casino's room, what belongs to what
  const R = C.x + C.w / 2; text(w(['MAPA GRADA', 'TOWN MAP']), R, 82, 88, '#8a1f1a', '#fff2cf'); text(w(['KAZINO, UNUTRA', 'INSIDE THE CASINO']), R, C.y + C.h + 18, 32, '#7a1430', '#fff2cf');
  let y = C.y + C.h + 66; const X = C.x + 8; x.strokeStyle = '#8a5a30'; x.lineWidth = 4; x.beginPath(); x.moveTo(X, y); x.lineTo(X + C.w - 16, y); x.stroke(); y += 44;
  icon(x, 'treasure', X + 32, y + 4, 34); text(w(['TOČAK BLAGA: četiri bonusa', 'TREASURE WHEEL: four bonuses']), X + 82, y - 12, 34, '#33150c', null, 'left'); text(w(['igraju se kad točak stane na njih', 'played when the wheel stops on them']), X + 82, y + 22, 26, '#6a4028', null, 'left'); y += 74;
  for (const [id, , , name, what] of BONUS) { dots([[X + 14, y - 34], [X + 14, y]], '#ffe14a', 7, 14); icon(x, id, X + 56, y, 27); x.font = FONT(29); const v = x.measureText(w(name)).width; text(w(name), X + 98, y, 29, '#6a2a08', null, 'left'); x.font = FONT(26); text(w(what), X + 98 + Math.max(v, 120) + 16, y, 25, '#3a2018', null, 'left'); marks.push({ id: 'row:' + id, end: X + 98 + Math.max(v, 120) + 16 + (x.font = FONT(25), x.measureText(w(what)).width) }); y += 66; }
  y += 8; x.beginPath(); x.moveTo(X, y - 26); x.lineTo(X + C.w - 16, y - 26); x.strokeStyle = '#8a5a30'; x.lineWidth = 4; x.stroke(); y += 14;
  for (const [id, s] of [['cannon', ['uđi u top: baca te tamo gde piše na njemu', 'climb in: it shoots you where its sign says']], ['bell', ['zvono te vozi na bingo brod', 'the bell takes you onto the bingo boat']], ['pin', ['čioda s imenom: tvoj drugar', 'a pin with a name: a friend of yours']]]) { if (id === 'pin') pin(x, X + 32, y + 20, 22, '#2c6fc0'); else icon(x, id, X + 32, y, 26); text(w(s), X + 78, y + 1, 27, '#3a2018', null, 'left'); y += 66; }
  void ICONS; return { marks, bottom: y - 30 };
}
export function pin(x, a, b, r, c) { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a - r * 0.9, b - r * 1.1, a - r * 0.8, b - r * 1.7); x.arc(a, b - r * 1.75, r * 0.8, Math.PI, 0); x.quadraticCurveTo(a + r * 0.9, b - r * 1.1, a, b); x.fillStyle = c; x.fill(); x.lineWidth = r * 0.14; x.strokeStyle = '#fff'; x.stroke(); x.beginPath(); x.arc(a, b - r * 1.72, r * 0.32, 0, 7); x.fillStyle = '#fff'; x.fill(); }
