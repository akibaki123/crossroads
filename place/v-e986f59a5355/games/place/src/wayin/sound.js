// THE SOUND IN THE DARK, made here: the rock shutting behind him, his steps and what the walls give back of them, cold wind, his own breath, far off a mammoth's; the light humming, the nearer the more. (Nobody has listened to it yet.)
import { kitOf } from '../sound/thump.js';
export function darkSound(snd) {
  const K = kitOf(snd), R = Math.random; let bus = null, wind = null, hum = null, next = 0, breathAt = 0;
  // everything goes dry to the ears and into two short echoes, a narrow hard place
  const open = () => { const s = K.ready(); if (!s) return null; if (bus) return bus; const A = s.ctx(), g = A.createGain(), wet = A.createGain(); g.connect(s.out); wet.gain.value = 0.5; g.connect(wet); for (const [d, fb, f, pan] of [[0.083, 0.42, 1500, -0.5], [0.137, 0.46, 1100, 0.5]]) { const D = A.createDelay(0.5), F = A.createBiquadFilter(), b = A.createGain(), p = A.createStereoPanner(); D.delayTime.value = d; F.type = 'lowpass'; F.frequency.value = f; b.gain.value = fb; p.pan.value = pan; wet.connect(D); D.connect(F); F.connect(b); b.connect(D); F.connect(p); p.connect(s.out); } bus = { A, g }; return bus; };
  const loop = (A, to, f, q, type, rate = 1) => { const s = A.createBufferSource(), F = A.createBiquadFilter(), e = A.createGain(); s.buffer = snd().noise(); s.loop = true; s.playbackRate.value = rate; F.type = type; F.frequency.value = f; F.Q.value = q; e.gain.value = 0; s.connect(F); F.connect(e); e.connect(to); s.start(0, R()); return { s, F, e }; };
  return {
    grind(len, out = false) { const b = open(); if (!b) return; const { A, g } = b, T = A.currentTime + 0.01; g.gain.cancelScheduledValues(T); g.gain.setValueAtTime(1, T); K.hiss(A, g, T, len, 0.4, out ? 300 : 210, 0.8, 'lowpass', out ? 160 : 420); for (let t = 0; t < len; t += 0.05 + R() * 0.06) K.hiss(A, g, T + t, 0.04, 0.12, 500 + R() * 900, 1.5); },
    thud() { const b = open(); if (!b) return; const { A, g } = b, T = A.currentTime + 0.004; K.tone(A, g, 62, T, 1.2, 'sine', 0.95, 26); K.tone(A, g, 118, T, 0.25, 'triangle', 0.35, 44); K.hiss(A, g, T, 0.2, 0.7, 300, 0.7, 'lowpass'); K.hiss(A, g, T, 0.04, 0.3, 1500, 0.9); for (let i = 0; i < 12; i++) K.hiss(A, g, T + 0.2 + R() * 1.2, 0.02, 0.05, 1800 + R() * 2600, 2); },
    step(v) { const b = open(); if (!b) return; const { A, g } = b, T = A.currentTime + 0.002, k = 0.8 + 0.12 * v; K.tone(A, g, 88 + R() * 14, T, 0.08, 'sine', 0.13 * k, 50); K.hiss(A, g, T, 0.05, 0.13 * k, 900 + R() * 300, 1); for (let i = 0; i < 4; i++) K.hiss(A, g, T + 0.01 + R() * 0.06, 0.016, 0.07 * k, 2600 + R() * 2600, 2); },
    breath() { const b = open(); if (!b) return; const { A, g } = b, T = A.currentTime + 0.01; K.hiss(A, g, T, 0.7, 0.035, 1300, 0.9, 'bandpass', 620); },
    // wind and hum go on; k: how near the light is 0..1. Now and then ice ticks; the mammoth breathes, the nearer the clearer
    frame(k) {
      const b = open(); if (!b) return; const { A, g } = b, T = A.currentTime; if (!wind) { wind = loop(A, g, 380, 3.5, 'bandpass', 0.7); hum = [220, 331.2, 497].map((f, i) => { const o = A.createOscillator(), e = A.createGain(); o.frequency.value = f; e.gain.value = 0; o.connect(e); e.connect(g); o.start(); return { o, e, v: [0.5, 0.35, 0.2][i] }; }); next = T + 1.2; breathAt = T + 2.2; }
      wind.F.frequency.setTargetAtTime(330 + 130 * Math.sin(T * 0.9) + 90 * Math.sin(T * 2.3) + 320 * k, T, 0.2); wind.e.gain.setTargetAtTime(0.10 + 0.05 * Math.sin(T * 0.7) + 0.08 * k, T, 0.3); for (const h of hum) h.e.gain.setTargetAtTime(0.03 * k * h.v, T, 0.3);
      if (T > next) { next = T + 0.8 + R() * 2.6; const f = 1500 + R() * 2200; K.tone(A, g, f, T, 0.09, 'sine', 0.03); K.tone(A, g, f * 1.52, T + 0.012, 0.05, 'sine', 0.015); }
      if (T > breathAt) { breathAt = T + 5.5 + R() * 2; const v = 0.25 + 0.35 * k; K.hiss(A, g, T, 1.6, 0.3 * v, 170, 1.2, 'lowpass', 90); K.tone(A, g, 47, T + 0.1, 1.5, 'sawtooth', 0.09 * v, 38); K.hiss(A, g, T + 1.9, 1.9, 0.22 * v, 240, 1.4, 'bandpass', 120); }
    },
    stop(s = 0.5) { if (!bus) return; const { A, g } = bus, T = A.currentTime; g.gain.cancelScheduledValues(T); g.gain.setTargetAtTime(0.0001, T, s / 3); const w = wind, h = hum; wind = hum = null; setTimeout(() => { try { if (w) w.s.stop(); if (h) for (const q of h) q.o.stop(); } catch { /* it had stopped */ } }, s * 1000 + 200); },
  };
}
