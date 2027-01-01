// The mammoth and the ice round him: Mammoth pinball's own sounds (games/pinball-classic-opus/src/audio.js: ice, crack, freeze, roar, grunt, rumble, slide, crystal, gate) and its key, D minor on bells.
// HEART: the four notes the pinball's cave plays where the heart stands (score.js, `cave`, the bells' first bar and the note that answers it).
import { d, modal, thump, noise, line, rn, SR, TAU, creak, rumble } from './kit.js';
export const HEART = '12 7 3 12', D5 = 74;
const abs = Math.abs;
const ice = (a, t = 0, v = 1) => { thump(a, 170, 60, 0.05, v, t); for (let i = 0; i < 9; i++) modal(a, [1700 + rn() * 500 + i * 330, 3900 + rn() * 900], [0.03 + 0.02 * abs(rn()), 0.02], [0.18 * v, 0.12 * v], t + 0.01 + i * i * 0.0035); noise(a, 0.012, 0.8 * v, 0.9, 0.3, t); };
const crack = (a, t0 = 0, v = 1) => { thump(a, 120, 38, 0.16, 1.2 * v, t0); for (let i = 0; i < 46; i++) { const t = rn() ** 2 * 1.2; noise(a, 0.003 + abs(rn()) * 0.01, 0.9 * v * (1 - t / 1.5), 0.9, 0.25, t0 + t); modal(a, [900 + abs(rn()) * 4200], [0.02 + abs(rn()) * 0.05], [0.16 * v * (1 - t / 1.5)], t0 + t); } noise(a, 0.25, 0.35 * v, 0.08, 0, t0); };
const freeze = (a) => { for (let i = 0; i < 40; i++) modal(a, [1400 + i * 110 + rn() * 60], [0.12], [0.1], i * 0.036 * (a.length / SR / 1.8)); noise(a, 0.7, 0.3, 0.7, 0.5, 0, 0.5); };
const beast = (a, dur, f, lp) => { let p = 0, l = 0, l2 = 0, b = 0; for (let i = 0; i < a.length; i++) { const t = i / SR, u = t / dur; if (u >= 1) break; p += f(u, t) / SR; const g = Math.tanh((2 * (p % 1) - 1 + 0.5 * Math.sin(TAU * p * 2.01) + rn() * 0.45) * (2.2 + Math.sin(t * 190) * 0.9)); l += (g - l) * lp * (0.6 + Math.sin(Math.PI * Math.min(1, u * 1.2))); l2 += (l - l2) * lp * 1.5; b += (rn() - b) * 0.015; a[i] += (l2 * 1.1 + b * 2 * Math.exp(-t * 1.2)) * Math.min(1, t * 14) * (1 - u) ** 0.8; } };
const roar = (u, t) => 175 + 230 * Math.sin(Math.min(1, u * 1.7) * Math.PI * 0.62) + 26 * Math.sin(t * 41) + 10 * rn() - 90 * Math.max(0, u - 0.6), grunt = (u) => 88 - 26 * u + rn() * 6;
const slide = (a, dur) => { let l = 0; for (let i = 0; i < a.length; i++) { const t = i / SR; l += (rn() - l) * (0.05 + 0.03 * Math.sin(t * 60)); a[i] += l * Math.min(1, t * 9) * (t < dur ? 1 : Math.exp(-(t - dur) * 14)) * 0.7; } };
const beat = (a, t, v = 1) => { thump(a, 74, 44, 0.11, v, t); thump(a, 140, 88, 0.05, v * 0.4, t); thump(a, 66, 40, 0.13, v * 0.7, t + 0.27); thump(a, 120, 80, 0.05, v * 0.25, t + 0.27); };
export const MAMMOTH = {
  // his slot
  ice_button: d('hit', 0.2, (a) => ice(a)), ice_down: d('hit', 0.7, (a) => { ice(a); creak(a, 60, 120, 0.05, 0.4, 0.3, [900, 1900, 3100]); }), ice_up: d('soft', 0.45, (a) => ice(a)), ice_stuck: d('hit', 0.3, (a) => { thump(a, 170, 70, 0.05, 1); modal(a, [290, 520, 870], [0.06, 0.05, 0.03], [0.5, 0.4, 0.3]); }),
  ice_clank: d('hit', 0.9, (a) => { ice(a); thump(a, 110, 40, 0.1, 1, 0.12); modal(a, [330, 760, 1240], [0.09, 0.06, 0.03], [0.4, 0.3, 0.2], 0.12); }),
  ice_spin: d('soft', 2.4, (a) => { rumble(a, 0, 2.65, 5, 0.05, () => 1); for (let i = 0; i < 26; i++) modal(a, [1700 + abs(rn()) * 2600], [0.02], [0.07], i * 0.1); line(a, 'glass', D5, '0 7 3 7 0 7 5 7', 0.3, 0.3, 0.2); }, { loop: 1, by: 3, max: 7 }),
  ice_stop: d('hit', 1.2, (a) => { ice(a); line(a, 'glass', D5, '0', 0.1, 0.5, 0.4); }, { steps: [0, 3, 7] }), ice_again: d('hit', 1, (a) => { creak(a, 25, 70, 0, 0.7, 0.8, [260, 610, 1300]); ice(a, 0.65, 0.7); }), ice_him: d('hit', 0.7, (a) => beast(a, 0.7, grunt, 0.07)),
  ice_freeze: d('hit', 0.9, freeze), ice_burst: d('win', 1.6, (a) => crack(a)), ice_wheel: d('hit', 3.8, (a) => { rumble(a, 0, 3.7, 6, 0.05, (u) => (1 - u) ** 0.7); for (let i = 0; i < 24; i++) { const t = 3.55 * (1 - (1 - (i + 0.5) / 24) ** (1 / 3)); modal(a, [1500, 2750, 3900], [0.02, 0.012, 0.008], [0.5, 0.35, 0.2], t); } }),
  ice_wheel_out: d('hit', 1.6, (a) => slide(a, 1.05)), ice_step: d('tune', 1.4, (a) => line(a, 'glass', D5, '0+12', 0.1, 0.5, 0.5), { steps: [0, 3, 7, 12, 15, 19] }),
  ice_win: d('win', 1.6, (a) => line(a, 'glass', D5, '0 7 12', 0.11, 0.5, 0.5)), ice_big: d('big', 3.4, (a) => { crack(a, 0, 0.35); line(a, 'brass', 50, '0+7+12 . 3+10+15 . 7+12+16', 0.2, 0.34, 0.24); line(a, 'glass', D5, '0 4 7 12 16 19 24', 0.13, 0.6, 0.4, 0.8); }),
  ice_door: d('big', 2.6, (a) => { crack(a); let k = new Float32Array(a.length); slide(k, 1.6); for (let i = 0; i < a.length; i++) a[i] += k[i]; }, { far: 34 }), ice_shut: d('big', 1.6, (a) => { thump(a, 90, 36, 0.3, 1.5); ice(a, 0.05, 0.6); noise(a, 0.2, 0.5, 0.06); }, { far: 34 }),
  icefish_crack: d('big', 2.4, (a) => { crack(a); crack(a, 0.7, 0.7); }, { far: 34 }),
  // himself
  ice_eye: d('win', 3.6, (a) => { crack(a, 0.2, 0.7); line(a, 'bell', D5, HEART, 0.32, 0.5, 0.25, 1.6); }, { far: 30 }), ice_breath: d('hit', 5, (a) => { let l = 0; for (let i = 0; i < a.length; i++) { const u = i / a.length; l += (rn() - l) * (0.02 + 0.05 * Math.sin(Math.PI * u)); a[i] = l * Math.sin(Math.PI * u ** 0.7) ** 1.5; } }, { far: 30 }),
  mammoth_heart: d('soft', 3.6, (a) => { beat(a, 0); beat(a, 1.7); }, { what: 'the mammoth\'s heart, slow, in the ice' }), mammoth_notes: d('soft', 2.6, (a) => { beat(a, 0, 0.5); line(a, 'bell', D5 - 12, HEART, 0.36, 0.5, 0.3, 0.15); }, { what: 'the heart\'s four notes from the pinball, very soft' }),
  mammoth_creak: d('soft', 1.6, (a) => { creak(a, 18, 34, 0, 0.8, 0.5, [240, 560, 1250]); ice(a, 0.75, 0.5); }, { what: 'the ice round the mammoth creaks' }), mammoth_trumpet: d('soft', 2.5, (a) => beast(a, 2.3, roar, 0.045), { what: 'the mammoth\'s trumpet, far inside the ice' }),
};
export const ROUND_HIM = [['mammoth_creak', 5], ['mammoth_heart', 5], ['mammoth_notes', 2], ['mammoth_trumpet', 1]];   // (how often each, against the others)
