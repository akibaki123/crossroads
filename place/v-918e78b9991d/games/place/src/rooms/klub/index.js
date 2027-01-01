// THE CLUB (?klub, map.js CLUB) with its four tables (tables.js), the dancer on the round stage (dancer/), stools round the bar and who sits on them (bar.js, guests.js). Straight in from the entrance through the red curtain; the round stage with the bar round it, the band's stage at the far end, the
// passage to the toilets. Every number, and where the dancer and the rest go later: plan.js. The look: build.js, hall.js (the passage), draw.js (what they draw with).
import { fences } from '../../kit/uneven.js';
import { ORIGIN, OUT, HIGH, C, spot, STAGE, BAR, BAND, LATER, PASS, rows } from './plan.js';
import { uses as tables, rounds, POKER } from './tables.js';
import { uses as seats, rounds as stools } from './bar.js';
import { start as pokerStart, rule as pokerRule, seatOf } from '../poker/club.js';
import { vuce } from '../cards/vuce.js';
import cards from '../cards/index.js';
const L = ([x, z]) => [x - ORIGIN[0], z - ORIGIN[1]], out = OUT.map(L);
const doors = { in: { at: [0, 0], face: 'e', w: 1.7, h: 2.1, kind: 'curtain' } };
// what stops him: the bar from outside and from behind it and at its two ends, the band's stage in front
const ring = (r, s) => { const n = 40, a0 = BAR.gate + BAR.half, w = 360 - 2 * BAR.half; return Array.from({ length: n }, (_, i) => { const a = a0 + w * i / n, b = a0 + w * (i + 1) / n, m = (a + b) / 2 * Math.PI / 180; return [...L(spot(a, r)), ...L(spot(b, r)), Math.sin(m) * s, Math.cos(m) * s, false, BAR.h]; }); };
const end = (a, s) => { const t = a * Math.PI / 180; return [...L(spot(a, BAR.in)), ...L(spot(a, BAR.out)), Math.cos(t) * s, -Math.sin(t) * s, false, BAR.h]; };
const front = BAND.front.map((q) => L(BAND.at(...q))), band = front.slice(1).map((b, i) => { const a = front[i], m = Math.hypot(b[0] - a[0], b[1] - a[1]); let n = [-(b[1] - a[1]) / m, (b[0] - a[0]) / m]; if (n[0] * BAND.U[0] + n[1] * BAND.U[1] > 0) n = [-n[0], -n[1]]; return [...a, ...b, ...n, false, BAND.y]; });
const l = (at, y, color, power, o = {}) => { const [x, z] = L(at); return { at: [x, y, z], color, power, soft: 0.08, size: 0.1, far: 11, ...o }; };
export default {
  shape: {
    height: HIGH, floor: rows().map((f) => ({ ...f, r: [f.r[0] - ORIGIN[0], f.r[1] - ORIGIN[1], f.r[2] - ORIGIN[0], f.r[3] - ORIGIN[1]] })), doors,
    fences: [...fences(out, doors), ...ring(BAR.out, 1), ...ring(BAR.in, -1), end(BAR.gate - BAR.half, 1), end(BAR.gate + BAR.half, -1), ...band],
    rounds: [[...L(C), STAGE.r, STAGE.y], ...rounds, ...stools],
  },
  uses: { ...tables, ...seats }, seatOf, poker: POKER, brain: () => import('../poker/brain.js'),
  // the poker's part (rooms/poker/club.js: its own words come as `klub/club`) and Mau Mau's records, the same ones as in the old nook: each browser finds what it kept there under that room's name (`as`)
  state: () => ({ poker: pokerStart(), vuce: vuce.start() }), rule(s, use, m, who, t) { if (use === 'club') pokerRule(s.poker, use, m); else if (use === 'vuce') vuce.rule(s.vuce, m, t); },
  keep: { ...cards.keep, as: 'cards' },
  sheet: [1024, 2900], tint: 0x2a0c16, ambient: { lo: [0.1, 0.05, 0.075], hi: [0.12, 0.06, 0.1] },
  lights: [
    l(C, 3.1, 0xffb0c0, 9, { far: 12 }), ...[[0, 0xff5a8a], [120, 0xa050ff], [240, 0xff7a40]].map(([a, c]) => l(spot(a, 4.3), 2.9, c, 3.6)),                                            // over the stage and round it
    ...LATER.mau.map((q) => l(q, 2.0, 0xffa860, 2.6, { far: 7 })), ...LATER.poker.map((q) => l(q.at, 2.0, 0xffc890, 2.6, { far: 7 })),                                                       // the lamps where the tables go
    ...[[-1.3, 0.5, 0x60a0ff, 3.4], [1.2, 0.5, 0xffb070, 3.4], [0, 2.0, 0x8070ff, 2.6]].map(([p, d, c, w]) => l(BAND.at(p, d), 3.0, c, w, { far: 7 })),                                      // the band's
    l(spot(60, 7.5), 1.9, 0xff5a7a, 1.8, { far: 7 }), l(spot(-33, 5.9), 1.7, 0xff5a8a, 1.6, { far: 6 }), l(spot(153, 5.9), 1.7, 0xa060ff, 1.8, { far: 6 }), l(spot(52, 6.1), 2.3, 0xff6a80, 2.0, { far: 6 }), l([-3.5, 3.0], 2.6, 0xff5a90, 2.6, { far: 6 }),
    ...((x, z) => [l([x, z - 1.15], 2.35, 0xffb070, 1.9, { far: 4 }), l([x, z + 0.7], 2.35, 0xffc080, 2.4, { far: 5 }), l([x - 0.9, z + 0.7], 1.9, 0xffa0a0, 0.8, { far: 3 }), l([x + 1.2, z + 0.7], 1.9, 0xa0c0ff, 0.8, { far: 3 })])((PASS[1][0] + PASS[6][0]) / 2, PASS[1][1]),   // the passage
  ],
  build: () => import('./build.js'),
};
