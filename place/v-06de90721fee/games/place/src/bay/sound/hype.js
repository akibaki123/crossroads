// What a bonus sounds like, at every machine (games/hype-kit/): the break, a hit for each thing that won it (higher each), the slam, the growing, the count, the total, the last one's beating. Made in code; nobody has listened to it.
// duck: s for which everything else that is heard goes quiet when this begins.
import { d, thump, noise, sweep, modal, coins, click, INST } from './kit.js';
const UP = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24];
const chord = (a, inst, notes, t0, len, v) => { for (const n of notes) INST[inst](a, n, t0, len, v); };
export const HYPE = {
  hype_break: d('hit', 1.1, (a) => { thump(a, 150, 30, 0.22, 1.4); noise(a, 0.03, 0.4, 0.3); sweep(a, 1400, 90, 0.8, 0.02, 0.75, 0.35, 'fall'); }, { duck: 1.4, dry: 1 }),
  hype_hit: d('win', 0.9, (a) => { thump(a, 180, 60, 0.07, 0.8); INST.bell(a, 72, 0, 0.6, 0.9); INST.bell(a, 79, 0.02, 0.6, 0.4); click(a, 2600, 0.5); }, { ladder: UP }),
  hype_slam: d('big', 2, (a) => { thump(a, 120, 32, 0.35, 1.6); noise(a, 0.08, 0.6, 0.5); chord(a, 'brass', [55, 62, 67, 71], 0, 0.9, 0.35); chord(a, 'bell', [79, 83, 86], 0.08, 1, 0.3); sweep(a, 800, 6000, 0.6, 0, 0.5, 0.12, 'fall'); }, { far: 30 }),
  hype_grow: d('win', 0.8, (a) => { thump(a, 140, 42, 0.14, 1.3); chord(a, 'brass', [60, 67, 72], 0, 0.18, 0.35); INST.glass(a, 84, 0.04, 0.5, 0.45); }, { ladder: UP, far: 22 }),
  hype_count: d('soft', 0.16, (a) => { INST.mar(a, 79, 0, 0.1, 1); click(a, 3200, 0.3); }, { ladder: UP }),
  hype_total: d('big', 2.6, (a) => { thump(a, 120, 40, 0.25, 1.2); [0, 0.14, 0.28].forEach((t, i) => chord(a, 'brass', [60 + i * 4, 67 + i * (i < 2 ? 2 : 3)], t, 0.13, 0.35)); chord(a, 'brass', [60, 67, 72, 76], 0.44, 1.1, 0.3); coins(a, 22, 0.3, 1.6, 0.25); modal(a, [1047, 1568, 2093], [0.9, 0.6, 0.4], [0.12, 0.1, 0.08], 0.44); }, { far: 30 }),
  hype_last: d('tune', 2.4, (a) => { for (let i = 0; i < 3; i++) { thump(a, 90, 40, 0.09, 1.2, i * 0.72); thump(a, 80, 38, 0.08, 0.8, i * 0.72 + 0.2); } }, { dry: 1 }),
};
// real voices, from what he picked for Mau Mau (crowd/CREDITS.md): a few, low. Loaded and brought to their level by index.js
export const RECORDED = {
  crowd_cheer: { cls: 'soft', dur: 2.6, rec: new URL('./crowd/cheer.mp3', import.meta.url), far: 22 }, crowd_roar: { cls: 'hit', dur: 3.6, rec: new URL('./crowd/roar.mp3', import.meta.url), far: 30 },
  crowd_gasp: { cls: 'soft', dur: 0.8, rec: new URL('./crowd/gasp.mp3', import.meta.url), far: 18 }, crowd_groan: { cls: 'soft', dur: 1.1, rec: new URL('./crowd/groan.mp3', import.meta.url), far: 16 },
};
