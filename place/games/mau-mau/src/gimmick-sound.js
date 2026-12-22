// The gimmicks' sounds (17 Dec). No recording of a beer being swigged, a lighter, a spinning chip or a phone is in ./sound/, so
// these are made: short noise and tone shapes, the way the 7s' tension tone is. audio.js plays them through the table bus.
//   gl_glug gl_burp gl_clunk   the beer: a swallow, the burp, the bottle put down
//   gl_tick gl_flick           a seed picked up, a seed flicked; also a chip's click
//   gl_crunch                  a potato chip bitten (the chips round)
//   gl_spin                    a chip spun: a rattle that speeds up and ends in a buzz (2.7 s, matches gimmicks.js SPIN)
//   gl_inhale gl_exhale gl_cough   the blunt: the drag (the ember crackles), the breath out, the cough of whoever got it
//   gl_lighter gl_lighter_off  the flint and the flame, the little lid
//   gl_buzz gl_ping            the phone: it vibrates twice, a notification
//   gl_shutter                 the phone's camera (the phone round, 21 Dec)
//   gl_whoosh gl_splash        a beer thrown (the beer round, 18 Dec): the air it cuts, the bottle bursting on the one hit
//   gl_lastbell                not a gimmick: POSLEDNJA KARTA (the mpfix round, 18 Dec), made the same way: a boxing ring's bell
//                              struck twice, ding-ding, "the last round", from the speaker's side
export const GIM_SOUNDS = ['gl_shutter', 'gl_whoosh', 'gl_splash', 'gl_lastbell', 'gl_glug', 'gl_burp', 'gl_clunk', 'gl_tick', 'gl_flick', 'gl_spin', 'gl_inhale', 'gl_exhale', 'gl_cough', 'gl_lighter', 'gl_lighter_off', 'gl_buzz', 'gl_ping', 'gl_whirr', 'gl_ring', 'gl_clink', 'gl_clack', 'gl_rattle', 'gl_static', 'gl_crunch'];
const SET = new Set(GIM_SOUNDS);
let NOISE = null;
function noise(ctx) {
  if (NOISE && NOISE.sampleRate === ctx.sampleRate) return NOISE;
  const n = Math.floor(ctx.sampleRate * 1.5), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  let s = 12345; for (let i = 0; i < n; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = (s / 4294967296) * 2 - 1; }
  NOISE = b; return b;
}
export function gimSynth(ctx, out, name, o = {}) {
  if (!SET.has(name)) return false;
  const t0 = (Number.isFinite(o.at) ? Math.max(ctx.currentTime, o.at) : ctx.currentTime) + 0.002, G = (o.gain ?? 1), vary = (k) => 1 + (Math.random() * 2 - 1) * k, P = o.pitch ?? 1, V = vary(0.018);   // (22 Dec: no two the same: a hair higher or lower, and a different ring)
  // building blocks
  const env = (g, t, a, hold, r, peak) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.setValueAtTime(Math.max(0.0002, peak), t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + r); };
  const tone = (type, f0, f1, t, dur, peak, a = 0.005, dest = out) => {
    const os = ctx.createOscillator(); os.type = type; os.frequency.setValueAtTime(f0, t); os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain(); env(g, t, a, 0, dur, peak * G); os.connect(g); g.connect(dest); os.start(t); os.stop(t + a + dur + 0.05); return os;
  };
  const puff = (t, dur, peak, fType, f0, f1, q = 1, a = 0.004, hold = 0) => {
    const s = ctx.createBufferSource(); s.buffer = noise(ctx); s.loop = true; s.loopStart = Math.random() * 0.5;
    const f = ctx.createBiquadFilter(); f.type = fType; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = ctx.createGain(); env(g, t, a, hold, dur, peak * G * (fType === 'bandpass' ? 4.5 / Math.sqrt(q) : 1.6)); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + a + hold + dur + 0.05); return g;
  };
  switch (name) {
    case 'gl_lastbell': { // a bronze ring bell: inharmonic partials (a struck plate), the high ones dying first, a metal tick on each strike
      for (const d of [0, 0.16]) {
        for (const [m, a, dur] of [[1, 0.46, 1.25], [2.32, 0.3, 0.8], [4.25, 0.16, 0.5], [6.63, 0.08, 0.28]]) tone('sine', 640 * m * P, 636 * m * P, t0 + d, dur, a, 0.0015);
        puff(t0 + d, 0.03, 0.4, 'bandpass', 4600 * P, 3200 * P, 2.5, 0.0008);
      }
      break;
    }
    case 'gl_glug': { // a swallow: a low bubble that drops, a second smaller one on its tail
      tone('sine', 330 * P, 120 * P, t0, 0.13, 0.5, 0.012); tone('sine', 250 * P, 110 * P, t0 + 0.1, 0.1, 0.35, 0.01);
      puff(t0, 0.16, 0.08, 'lowpass', 900, 300, 0.7, 0.02); break;
    }
    case 'gl_burp': { // a pulse train that falls in pitch, wobbling, through a low-pass
      const os = ctx.createOscillator(); os.type = 'sawtooth'; os.frequency.setValueAtTime(115 * P, t0); os.frequency.exponentialRampToValueAtTime(62 * P, t0 + 0.55);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 27; const lg = ctx.createGain(); lg.gain.value = 14; lfo.connect(lg); lg.connect(os.frequency);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t0); f.frequency.exponentialRampToValueAtTime(260, t0 + 0.55); f.Q.value = 2.5;
      const g = ctx.createGain(); env(g, t0, 0.03, 0.22, 0.32, 0.55 * G); os.connect(f); f.connect(g); g.connect(out); os.start(t0); lfo.start(t0); os.stop(t0 + 0.7); lfo.stop(t0 + 0.7); break;
    }
    case 'gl_clunk': { tone('sine', 170 * P, 55, t0, 0.14, 0.7, 0.003); puff(t0, 0.05, 0.18, 'bandpass', 1400, 700, 1.2, 0.002); break; }
    case 'gl_crunch': { // (the chips round) a bite of a potato chip: a dry snap, then a burst of small crackles falling off, a low thud of the jaw
      puff(t0, 0.03, 0.75, 'bandpass', 3800 * P, 2600 * P, 1.4, 0.001); tone('sine', 140 * P, 90, t0, 0.05, 0.25, 0.002);
      for (let k = 0; k < 9; k++) { const d = 0.012 + k * 0.016 + Math.random() * 0.01; puff(t0 + d, 0.012 + Math.random() * 0.012, 0.55 * (1 - k / 11), 'bandpass', (2600 + Math.random() * 2600) * P, (1800 + Math.random() * 1500) * P, 2.2, 0.001); }
      break; }
    case 'gl_tick': { puff(t0, 0.025, 0.7, 'bandpass', 3200 * P, 2400 * P, 3, 0.001); tone('sine', 1900 * P, 1300 * P, t0, 0.02, 0.22, 0.001); break; }
    case 'gl_whoosh': { puff(t0, 0.32, 0.5, 'bandpass', 500 * P, 2400 * P, 1.6, 0.06); break; } // (a bottle thrown: the air it cuts)
    case 'gl_splash': { // (a bottle bursting on someone: the glass knock, the beer slapping out, the fizz after)
      tone('sine', 210 * P, 70, t0, 0.12, 0.6, 0.002); puff(t0, 0.06, 0.5, 'bandpass', 3200 * P, 1800 * P, 1.4, 0.001);
      puff(t0 + 0.01, 0.28, 0.9, 'lowpass', 2600 * P, 500, 0.8, 0.004); puff(t0 + 0.12, 0.7, 0.22, 'highpass', 5200 * P, 7000 * P, 0.7, 0.05);
      break;
    }
    case 'gl_flick': { puff(t0, 0.09, 0.3, 'bandpass', 1800 * P, 5200 * P, 2.2, 0.003); break; }
    case 'gl_spin': { // a chip spun on a table: ticks at the precession's rate, ever faster, a buzz at the end
      const T = 2.7; let t = 0.05;
      while (t < T - 0.35) {
        const u = t / T, dec = 1 - Math.pow(1 - u, 0.55), rate = 2 * (2.2 + 26 * dec * dec * dec);
        puff(t0 + t, 0.012, (0.14 + 0.1 * dec) * 1, 'bandpass', 2400, 2000, 4, 0.0008); tone('sine', 1250, 1100, t0 + t, 0.02, 0.03 + 0.05 * dec, 0.001);
        t += 1 / Math.min(70, rate);
      }
      puff(t0 + T - 0.35, 0.4, 0.2, 'bandpass', 1900, 1200, 3, 0.1, 0.1); tone('sine', 1500, 900, t0 + T - 0.3, 0.38, 0.05, 0.08); break;
    }
    case 'gl_inhale': { puff(t0, 0.55, 0.22, 'bandpass', 900, 2800, 1.2, 0.2, 0.15); for (let k = 0; k < 9; k++) puff(t0 + 0.05 + k * 0.07 + Math.random() * 0.03, 0.012, 0.1, 'bandpass', 3500, 3000, 2, 0.001); break; }
    case 'gl_exhale': { puff(t0, 0.9, 0.2, 'highpass', 1400, 900, 0.5, 0.12, 0.35); puff(t0, 0.9, 0.12, 'bandpass', 600, 300, 0.7, 0.1, 0.3); break; }
    case 'gl_cough': { for (const [d, p] of [[0, 1], [0.2, 0.8], [0.38, 0.6]]) { tone('sawtooth', 190 * P, 120 * P, t0 + d, 0.09, 0.35 * p, 0.005); puff(t0 + d, 0.1, 0.3 * p, 'bandpass', 1100, 700, 1.5, 0.004); } break; }
    case 'gl_lighter': { puff(t0, 0.012, 0.35, 'bandpass', 4200, 4000, 5, 0.001); tone('square', 3800, 3000, t0, 0.02, 0.1, 0.001); puff(t0 + 0.07, 0.35, 0.16, 'lowpass', 1500, 500, 0.7, 0.05, 0.1); break; }
    case 'gl_lighter_off': { tone('sine', 2500, 2300, t0, 0.07, 0.14, 0.002); puff(t0, 0.015, 0.2, 'bandpass', 4000, 3600, 5, 0.001); break; }
    case 'gl_buzz': { for (const d of [0, 0.19]) { const os = ctx.createOscillator(); os.type = 'square'; os.frequency.value = 150 * V; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; const g = ctx.createGain(); env(g, t0 + d, 0.01, 0.1, 0.03, 0.2 * G); os.connect(f); f.connect(g); g.connect(out); os.start(t0 + d); os.stop(t0 + d + 0.2); } break; }
    // (the phone round) a phone camera's shutter: two quick clicks with a breath of noise between
    case 'gl_shutter': { puff(t0, 0.018, 0.7, 'bandpass', 3800, 2600, 2, 0.001); tone('square', 1900, 1200, t0, 0.012, 0.12, 0.001); puff(t0 + 0.02, 0.09, 0.18, 'highpass', 5000, 3000, 0.6, 0.004); puff(t0 + 0.11, 0.02, 0.6, 'bandpass', 3200, 2200, 2, 0.001); tone('square', 1600, 1000, t0 + 0.11, 0.012, 0.1, 0.001); break; }
    case 'gl_ping': { tone('sine', 880 * V, 880 * V, t0, 0.2, 0.22, 0.004); tone('sine', 1320 * V, 1320 * V, t0 + 0.11, 0.3, 0.2, 0.004); break; }
    // (the props round, 20:14) the fidget spinner's whirr: a short grain of filtered noise, its pitch given by the speed; played over and over while it spins
    case 'gl_whirr': { puff(t0, 0.11, 0.22, 'bandpass', 520 * P, 640 * P, 2.2, 0.012); tone('sine', 150 * P, 140 * P, t0, 0.1, 0.1, 0.012); break; }
    // a coin's flick ring, then the clack when it lies down, then the little ring-out
    case 'gl_clink':   // (živeli's glasses: the same ring under its own name, so the coin's can be off while this stays: his grades, 21 Dec)
    case 'gl_ring': { tone('sine', 2400 * V, 2350 * V, t0, 0.5 * vary(0.2), 0.2, 0.002); tone('sine', 3620 * V * vary(0.012), 3580 * V, t0, 0.32 * vary(0.25), 0.11 * vary(0.35), 0.002); tone('sine', 5100 * V * vary(0.015), 5050 * V, t0, 0.18 * vary(0.3), 0.06 * vary(0.45), 0.002); break; }
    case 'gl_clack': { puff(t0, 0.02, 0.8, 'bandpass', 2600, 1800, 2, 0.001); tone('sine', 1300, 900, t0, 0.03, 0.3, 0.001); puff(t0 + 0.05, 0.018, 0.5, 'bandpass', 2300, 1600, 2, 0.001); tone('sine', 1150, 800, t0 + 0.05, 0.03, 0.2, 0.001); tone('sine', 2900, 2880, t0 + 0.07, 0.35, 0.09, 0.002); break; }
    // one tick of the coin's rattle (the caller plays it as often as the disc precesses)
    case 'gl_rattle': { puff(t0, 0.016, 0.6, 'bandpass', 3000 * P, 2400 * P, 3, 0.001); tone('sine', 2100 * P, 1600 * P, t0, 0.014, 0.2, 0.001); break; }
    // the radio between two stations: a burst of hiss with pops and a whistle that slides (0.4 s; o.pitch > 1 = a little longer/higher)
    case 'gl_static': {
      puff(t0, 0.42, 0.13, 'bandpass', 2400 * P, 1500 * P, 0.6, 0.01, 0.12); puff(t0, 0.4, 0.05, 'highpass', 4200, 3000, 0.5, 0.01, 0.12);
      for (let k = 0; k < 9; k++) puff(t0 + 0.02 + Math.random() * 0.34, 0.012 + Math.random() * 0.012, 0.16, 'bandpass', 1500 + Math.random() * 3000, 1200, 2, 0.001);
      tone('sine', 700 * P, 2100 * P, t0 + 0.04, 0.3, 0.05, 0.02); break;
    }
    default: return false;
  }
  return true;
}
