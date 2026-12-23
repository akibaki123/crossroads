import { SEEN } from './way.js';
import { Rec } from './rec.js';
// What the bench sounds like, made here: a crack, the wind by how fast it falls; for the others the floor's clap, the bump at home. Quiet; nobody screams.
export function rideSound(snd) {
  let L = null, was = -1; const R = Math.random, rec = new Rec(snd);
  const start = (A) => { const mk = (type, f, q) => { const s = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(), p = A.createStereoPanner(); s.buffer = snd.noise(); s.loop = true; F.type = type; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F); F.connect(g); g.connect(p); p.connect(snd.out); s.start(0, R()); return { s, F, g, p }; }; return { low: mk('lowpass', 130, 0.7), iron: mk('bandpass', 420, 1.4), wind: mk('bandpass', 900, 0.6), clack: 0 }; };
  const blip = (A, to, f, t, d, type, g, f2) => { const o = A.createOscillator(), e = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.008); e.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(e); e.connect(to); o.start(t); o.stop(t + d + 0.02); };
  const hiss = (A, to, t, d, g, f, f2, q = 0.8) => { const s = A.createBufferSource(), F = A.createBiquadFilter(), e = A.createGain(); s.buffer = snd.noise(); F.type = 'bandpass'; F.Q.value = q; F.frequency.setValueAtTime(f, t); F.frequency.exponentialRampToValueAtTime(f2, t + d); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + Math.min(0.05, d * 0.2)); e.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(F); F.connect(e); e.connect(to); s.start(t, R()); s.stop(t + d + 0.02); };
  // the ride's own: named, from mayhem.js. Made here, but for what rec.js has a recording of (then these are only for the time it isn't there yet); nobody screams
  let BUS = null; const bus = (A) => { if (!BUS) { BUS = A.createGain(); BUS.gain.value = 0.66; BUS.connect(snd.out); } return BUS; };   // (the whole of it a little lower: it sits over everything else in the house as it is)
  const pan = (A, x) => { const p = A.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x || 0)) * 0.8; p.connect(bus(A)); setTimeout(() => p.disconnect(), 3500); return p; };
  const horn = (A, to, T, fs, d, g, f2) => { const F = A.createBiquadFilter(), e = A.createGain(); F.type = 'lowpass'; F.frequency.setValueAtTime(180, T); F.frequency.exponentialRampToValueAtTime(f2, T + d * 0.25); F.frequency.exponentialRampToValueAtTime(140, T + d); e.gain.setValueAtTime(0.0001, T); e.gain.exponentialRampToValueAtTime(g, T + 0.03); e.gain.exponentialRampToValueAtTime(0.0001, T + d); F.connect(e); e.connect(to); for (const f of fs) for (const q of [-4, 5]) { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = q; o.connect(F); o.start(T); o.stop(T + d + 0.02); } };
  const up = (A, o, k) => { const g = A.createGain(); g.gain.value = k; g.connect(o); setTimeout(() => g.disconnect(), 3500); return g; };   // (the booms and the drum over all the rest)
  const SAY = {
    drum: (A, o, T, k) => { if (k === 2) return; o = up(A, o, 1.45); blip(A, o, k ? 118 : 168, T, k ? 0.34 : 0.2, 'sine', k ? 0.34 : 0.17, k ? 46 : 84); hiss(A, o, T, 0.045, k ? 0.12 : 0.07, k ? 1100 : 1900, 500, 1); },
    boom: (A, o, T, k) => { o = up(A, o, 1.6); blip(A, o, 96, T, 0.95, 'sine', 0.5 * k, 27); blip(A, o, 150, T, 0.22, 'triangle', 0.26 * k, 50); hiss(A, o, T, 0.09, 0.34 * k, 2600, 700, 0.6); hiss(A, o, T + 0.03, 1.25, 0.24 * k, 900, 110, 0.5); horn(A, o, T, [55, 82.4, 110], 0.8, 0.07 * k, 1500); },
    portal: (A, o, T, k) => { blip(A, o, 260, T, 0.2, 'sawtooth', 0.02 * Math.min(1.4, k), 1500); hiss(A, o, T, 0.3, 0.06 * Math.min(1.4, k), 700, 4200, 1.6); },
    pass: (A, o, T, k) => { hiss(A, o, T, 0.24, 0.06 * Math.min(2.4, k), 2100, 420, 1.1); },
    clunk: (A, o, T, k) => { blip(A, o, 72, T, 0.3, 'sine', 0.42 * k, 40); for (const [f, g] of [[196, 0.1], [311, 0.07], [523, 0.05], [787, 0.03]]) blip(A, o, f, T, 0.26, 'triangle', g * k, f * 0.97); hiss(A, o, T, 0.05, 0.3 * k, 2400, 900, 1); },
    clack: (A, o, T, k) => { blip(A, o, 240, T, 0.05, 'square', 0.035 * k, 170); hiss(A, o, T, 0.03, 0.12 * k, 2800, 1700, 1.6); blip(A, o, 90, T, 0.09, 'sine', 0.1 * k, 60); }, tick: (A, o, T, k) => { blip(A, o, 1900, T, 0.03, 'triangle', 0.05 * k, 1500); },
    creak: (A, o, T, k) => { for (let i = 0; i < 9; i++) blip(A, o, 210 + 30 * Math.sin(i * 1.9), T + i * 0.045 + 0.02 * R(), 0.03, 'sawtooth', 0.03 * k, 160); }, crack: (A, o, T, k) => { for (let i = 0; i < 6; i++) { const t = T + i * 0.028 * (1 + i * 0.3); hiss(A, o, t, 0.035, (0.34 - i * 0.04) * k, 2600 - i * 260, 900, 1.2); blip(A, o, 420 - i * 40, t, 0.04, 'square', 0.05 * k, 180); } },
    breath: (A, o, T, k) => { hiss(A, o, T, 1.5, 0.12 * k, 150, 420, 0.9); hiss(A, o, T + 1.3, 1.3, 0.1 * k, 380, 120, 0.9); }, growl: (A, o, T, k) => { horn(A, o, T, [36.7, 38.9, 73.4], 1.3, 0.13 * k, 520); hiss(A, o, T, 1.2, 0.09 * k, 260, 130, 1.4); }, roar: (A, o, T, k) => { horn(A, o, T, [49, 52, 98, 147], 1.5, 0.2 * k, 1900); hiss(A, o, T, 1.4, 0.34 * k, 480, 1300, 0.7); blip(A, o, 60, T, 1.2, 'sine', 0.3 * k, 34); },
    pour: (A, o, T, k) => { hiss(A, o, T, 3.2, 0.15 * k, 1500, 500, 0.4); hiss(A, o, T + 0.5, 2.4, 0.1 * k, 420, 260, 0.6); }, wing: (A, o, T, k) => { hiss(A, o, T, 0.42, 0.34 * k, 130, 620, 0.7); blip(A, o, 66, T + 0.22, 0.4, 'sine', 0.36 * k, 34); }, whip: (A, o, T) => { hiss(A, o, T, 0.24, 0.32, 500, 3600, 0.9); },
    bolt: (A, o, T, k) => { for (let i = 0; i < 7; i++) hiss(A, o, T + i * 0.022 * (1 + R()), 0.03, 0.42 * k * (1 - i * 0.1), 5200 - i * 500, 1500, 0.7); hiss(A, o, T + 0.12, 2.2, 0.3 * k, 420, 70, 0.5); blip(A, o, 1700, T, 0.5, 'sawtooth', 0.03 * k, 90); }, zip: (A, o, T, k) => { blip(A, o, 1500, T, 0.24, 'sawtooth', 0.05 * k, 120); hiss(A, o, T, 0.34, 0.24 * k, 4800, 300, 0.9); },
    splash: (A, o, T, k) => { hiss(A, o, T, 2.6, 0.46 * k, 1900, 260, 0.35); hiss(A, o, T, 0.2, 0.4 * k, 500, 1600, 0.6); blip(A, o, 70, T, 0.8, 'sine', 0.4 * k, 30); }, freeze: (A, o, T, k) => { for (let i = 0; i < 22; i++) { const t = T + i * 0.024 + 0.02 * R(); blip(A, o, 1500 + 2600 * R(), t, 0.05, 'triangle', 0.045 * k, 900); hiss(A, o, t, 0.02, 0.12 * k, 6000, 3500, 2); } }, fire: (A, o, T, k) => { hiss(A, o, T, 1.9, 0.5 * k, 340, 900, 0.4); hiss(A, o, T + 0.05, 1.7, 0.24 * k, 2600, 700, 0.5); blip(A, o, 58, T, 1.5, 'sine', 0.3 * k, 40); },
    bite: (A, o, T) => { blip(A, o, 120, T, 0.16, 'triangle', 0.5, 40); hiss(A, o, T, 0.05, 0.5, 1700, 300, 0.8); },
  }; let next = 0;
  const OLD = new Set(['pass', 'clack']);   // (with the recorded wind and chain there is no need of them)
  return {
    rec, ahead() { rec.ahead(); },
    // a sound of a place, now: hiss(sec, loud, f, f2), blip(f, sec, loud, f2)
    puff(d, g, f, f2) { const A = snd.ctx(); if (A && snd.on) hiss(A, snd.out, A.currentTime, d, g, f, f2); }, tone(f, d, g, f2, type = 'sine') { const A = snd.ctx(); if (A && snd.on) blip(A, snd.out, f, A.currentTime, d, type, g, f2); },
    // awake already, and from somewhere under the sofa, softly: the clunk
    under() { const A = snd.ctx(); if (!A || !snd.on) return; const f = A.createBiquadFilter(), g = A.createGain(); f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0.5; f.connect(g); g.connect(snd.out); SAY.clunk(A, f, A.currentTime + 0.02, 0.6); },
    clock(k) { const A = snd.ctx(); if (A && snd.on) { blip(A, snd.out, k ? 2100 : 1700, A.currentTime, 0.02, 'square', 0.012); hiss(A, snd.out, A.currentTime, 0.02, 0.03, 3200, 2200, 2); } },
    tick(dt, { t, way, mine, at, v }) {
      const A = snd.ctx(); if (!A || !snd.on) { was = t; return; } const T = A.currentTime; if (way && mine && t < way.T.cut) { if (rec.way !== way || t < was) rec.begin(way); rec.tick(t); } else if (rec.way) rec.end(); const cross = (x) => was < x && t >= x && t - was < 0.5;
      if (way) {
        const g = () => snd.spot(at[0], at[1], 2.2), out = snd.out;
        // his: a crack of wood, the floor of his stomach, and the wind. Theirs: a crack, one hard wooden clap, nothing; later hinges and a bump, quietly
        if (mine) { const L2 = way.mayhem.sounds; if (was < 0 || t < was) next = 0; while (next < L2.length && L2[next].t <= t) { const q = L2[next++]; if (t - q.t < 0.2 && q.t >= was - 0.001 && !(rec.said.has(q) || (rec.train && OLD.has(q.n)))) SAY[q.n](A, q.x ? pan(A, q.x) : bus(A), T, q.k); } }
        if (mine) { if (cross(way.T.drop)) { hiss(A, out, T, 0.05, 0.22, 1900, 700, 1.2); blip(A, out, 88, T, 0.7, 'sine', 0.36, 30); hiss(A, out, T + 0.02, 0.9, 0.26, 260, 1500); } if (cross(way.T.sky)) hiss(A, out, T, 1.1, 0.16, 1800, 400); }
        else { const D = way.T.drop, H = way.T.home; if (cross(D)) { const o = g(); hiss(A, o, T, 0.05, 0.16, 1500, 600, 1.2); } if (cross(D + SEEN.shut[1])) { const o = g(); hiss(A, o, T, 0.06, 0.4, 1500, 420, 1.1); blip(A, o, 150, T, 0.11, 'triangle', 0.4, 70); blip(A, o, 62, T, 0.2, 'sine', 0.34, 40); } if (cross(way.T.cut + SEEN.wait)) hiss(A, g(), T, 0.45, 0.035, 500, 900, 3); if (cross(H - 0.03)) { const o = g(); blip(A, o, 95, T, 0.12, 'sine', 0.13, 52); } }
      }
      was = t; if (mine && !L) L = start(A); if (!L) return; const k = mine ? Math.min(1, v / 95) : 0, set = (n, g, f) => { L[n].g.gain.setTargetAtTime(g, T, 0.07); if (f) L[n].F.frequency.setTargetAtTime(f, T, 0.09); };
      const own = rec.train ? 0 : 1; set('low', own * 0.22 * Math.sqrt(k), 80 + 90 * k); set('iron', 0); set('wind', own * 0.2 * k ** 1.4, 400 + 1500 * k); L.wind.p.pan.setTargetAtTime(Math.sin((t || 0) * 0.9) * 0.3, T, 0.2);
      if (!mine && L.quiet !== false) L.quiet = false;
    },
  };
}
