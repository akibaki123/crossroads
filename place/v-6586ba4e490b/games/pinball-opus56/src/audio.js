// Sound, all made on the fly: weight and impacts, and music whose notes climb with the chain. No voices, no beeps.
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const SONG = { // root, chords (semitones from the root), bass groove, tempo
  tin: { root: 60, ch: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], bpm: 112, tone: 'toy' },
  desk: { root: 57, ch: [[0, 4, 7], [2, 6, 9], [5, 9, 12], [4, 7, 11]], bpm: 106, tone: 'wood' },
  city: { root: 55, ch: [[0, 3, 7], [5, 8, 12], [10, 14, 17], [3, 7, 10]], bpm: 116, tone: 'wood' },
  space: { root: 53, ch: [[0, 7, 11], [4, 11, 14], [9, 12, 16], [5, 12, 16]], bpm: 122, tone: 'bell' },
};
const PENT = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10];
export function createAudio() {
  let C = null, out, fx, mus, wet, noise, muted = false, vol = 0.7, next = 0, step = 0, heat = 0, id = 'tin', tempo = 1, wind = null, rollG = null, lastHit = 0, calm = 1;
  try { const v = JSON.parse(localStorage.getItem('game-review/pinball-opus56/vol')); if (v) { vol = v.vol; muted = v.muted; } } catch {}
  const keep = () => { try { localStorage.setItem('game-review/pinball-opus56/vol', JSON.stringify({ vol, muted })); } catch {} if (out) out.gain.setTargetAtTime(muted ? 0 : vol * 0.78, C.currentTime, 0.03); };
  function init() {
    C = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); out = C.createGain(); out.gain.value = muted ? 0 : vol * 0.78;
    const k = C.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 5; k.attack.value = 0.003; k.release.value = 0.16; out.connect(k); k.connect(C.destination);
    fx = C.createGain(); fx.connect(out); mus = C.createGain(); mus.gain.value = 0.34; mus.connect(out);
    noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = C.createBuffer(2, C.sampleRate * 1.3, C.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
    const cv = C.createConvolver(); cv.buffer = ir; wet = C.createGain(); wet.gain.value = 0.22; wet.connect(cv); cv.connect(out); mus.connect(wet);
    const loop = (type, f, q) => { const s = C.createBufferSource(); s.buffer = noise; s.loop = true; const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = C.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(fx); s.start(); return { g: g.gain, f: b.frequency }; };
    wind = loop('bandpass', 700, 0.8); rollG = loop('lowpass', 210, 1);
  }
  const pan = (x) => { const p = C.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, x === undefined ? 0 : (x - 800) / 1100)); return p; };
  function thump(f0, f1, dur, g, x, t = C.currentTime) { const o = C.createOscillator(), a = C.createGain(), p = pan(x); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur * 0.7); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.003); a.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(a); a.connect(p); p.connect(fx); o.start(t); o.stop(t + dur + 0.02); }
  function hiss(type, f, q, dur, g, x, t = C.currentTime, f1 = f, w = 0) { const s = C.createBufferSource(); s.buffer = noise; const b = C.createBiquadFilter(), a = C.createGain(), p = pan(x); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.002); a.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(b); b.connect(a); a.connect(p); p.connect(fx); if (w) p.connect(wet); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.02); }
  function note(m, g, dur, tone, bus, x, t = C.currentTime) { // a struck bar: wood, toy piano or bell
    const a = C.createGain(), p = pan(x), P = tone === 'bell' ? [[1, 1, 1], [2.76, 0.28, 0.5], [5.4, 0.1, 0.25]] : tone === 'toy' ? [[1, 1, 1], [3, 0.3, 0.35], [5.1, 0.14, 0.15]] : [[1, 1, 1], [3.9, 0.22, 0.22]];
    for (const [r, l, d] of P) { const o = C.createOscillator(), k = C.createGain(); o.frequency.value = mtof(m) * r; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g * l, t + 0.004); k.gain.exponentialRampToValueAtTime(0.0006, t + dur * d); o.connect(k); k.connect(a); o.start(t); o.stop(t + dur * d + 0.02); }
    a.connect(p); p.connect(bus); if (bus === fx) p.connect(wet); }
  const MAT = { tin: [1500, 5], desk: [950, 3], city: [520, 1.4], space: [1250, 6] };
  function bang(c, x, g) { if (c === 4) { c = 3; g *= 1.5; hiss('lowpass', 120, 0.7, 1.8, g, x, undefined, 40, 1); } const [f, q] = MAT[id], k = [1, 0.72, 0.46, 0.28][c]; hiss('bandpass', f * k, q * 0.6, [0.07, 0.12, 0.3, 0.75][c], g * [0.35, 0.5, 0.75, 1][c], x, undefined, f * k * 0.45, c > 1); thump([260, 180, 110, 72][c], [120, 80, 44, 28][c], [0.09, 0.15, 0.36, 0.95][c], g * [0.3, 0.5, 0.85, 1.25][c], x); }
  const tinkle = (n, x, g, t0 = 0) => { for (let i = 0; i < n; i++) { const t = C.currentTime + t0 + Math.random() * Math.random() * 0.7; hiss('bandpass', 3200 + Math.random() * 5200, 14, 0.05 + Math.random() * 0.12, g * (0.3 + Math.random() * 0.7), x + (Math.random() - 0.5) * 700, t, undefined, 1); } };
  const scale = (n) => { const s = id === 'city' ? MIN : PENT, k = Math.min(n, 17); let m = SONG[id].root + s[k % 5] + 12 * Math.floor(k / 5); while (m > 91) m -= 12; return m; };
  const A = {
    get ctx() { return C; }, get out() { return out; },
    start() { if (!C) init(); if (C.state === 'suspended') C.resume(); next = C.currentTime + 0.1; step = 0; },
    pause(on) { if (C) on ? C.suspend() : C.resume(); },
    mute() { muted = !muted; keep(); }, volume(d) { vol = Math.max(0, Math.min(1, Math.round((vol + d) * 10) / 10)); muted = false; keep(); },
    flip() { if (!C) return; hiss('bandpass', 1900, 2, 0.03, 0.16, 800); thump(170, 90, 0.05, 0.22, 800); },
    unflip() { if (C) hiss('bandpass', 1100, 2, 0.025, 0.06, 800); },
    event(e, S) {
      if (!C || C.state !== 'running') { if (e.type === 'world' || e.type === 'out') { id = S.world.id; } return; } const t = C.currentTime, x = e.x;
      switch (e.type) {
        case 'world': id = S.world.id; break;
        case 'hand': { const g = Math.min(1, e.v / 2200); thump(210, 72, 0.1, 0.25 + g * 0.6, x); hiss('bandpass', 1300, 1.6, 0.035, 0.1 + g * 0.34, x); break; }
        case 'hit': if (t - lastHit > 0.02) { lastHit = t; const g = Math.min(1, e.v / 1800); hiss('bandpass', MAT[id][0] * 1.5, 3, 0.045, 0.12 + g * 0.4, x); thump(e.went ? 300 : 150, e.went ? 150 : 88, 0.08, 0.15 + g * 0.35, x); } break;
        case 'lean': if (e.p.c > 0) thump(96, 70, 0.16, 0.22, x); break;
        case 'tip': { heat = Math.min(1, heat + 0.09 + e.p.c * 0.05); const m = scale(e.n - 1); note(m, 0.24, 0.55, SONG[id].tone, fx, x); if (e.n > 3) note(m - 12, 0.12, 0.7, SONG[id].tone, fx, x); if (e.p.c > 1) note(m - 12, 0.18, 1.1, SONG[id].tone, fx, x); if (e.p.c >= 3) { note(m - 24, 0.3, 1.8, SONG[id].tone, fx, x); note(m - 5, 0.14, 1.4, SONG[id].tone, fx, x); hiss('lowpass', 160, 0.7, 1.0, 0.5, x, t, 420); } break; }
        case 'down': if (e.why !== 'spent') bang(e.p.c, x, e.why === 'flat' ? 0.62 : 0.5); break;
        case 'press': thump(105, 38, 0.4, 0.8, x); hiss('bandpass', 420, 3, 0.4, 0.3, x, t, 900, 1); tinkle(6, x, 0.12, 0.06); break;
        case 'glass': tinkle(2 + e.power, x, 0.1 + e.power * 0.008); hiss('highpass', 2600, 0.8, 0.05 + e.power * 0.012, 0.1 + e.power * 0.016, x); if (e.power > 3) thump(130, 40, 0.3, 0.6, x); break;
        case 'open': hiss('highpass', 1800, 0.7, 0.9, 0.42, 800, t, 5200, 1); tinkle(34, 800, 0.16); thump(100, 28, 0.9, 1.1, 800); break;
        case 'blast': thump(120, 24, 0.9, 1.2, x); hiss('lowpass', 1500, 0.6, 0.8, 0.8, x, t, 90, 1); break;
        case 'swat': thump(240, 60, 0.18, 0.8, x); break;
        case 'out': id = S.world.id; hiss('bandpass', 260, 0.8, 2.3, 0.5, 800, t, 1900, 1); for (let i = 0; i < 9; i++) note(SONG[id].root + 12 - i * 2 + (i % 2 ? 7 : 0), 0.13, 1.1, SONG[id].tone, fx, 800, t + 0.15 + i * 0.2); heat = 0.3; break;
        case 'land': thump(110, 26, 0.85, 1.25, x); hiss('lowpass', 700, 0.7, 0.4, 0.5, x, t, 100); break;
        case 'back': note(SONG[id].root + 12, 0.16, 0.7, SONG[id].tone, fx, 300, t + 0.3); note(SONG[id].root + 19, 0.16, 0.9, SONG[id].tone, fx, 300, t + 0.42); break;
        case 'serve': thump(190, 120, 0.09, 0.25, x); break;
        case 'hop': thump(150, 260, 0.09, 0.2, x); break;
        case 'lost': thump(190, 34, 0.8, 0.7, x); hiss('bandpass', 700, 1, 0.6, 0.18, x, t, 120, 1); note(SONG[id].root - 5, 0.16, 1.2, 'wood', fx, x, t + 0.25); note(SONG[id].root - 12, 0.18, 1.6, 'wood', fx, x, t + 0.5); heat = 0; break;
        case 'over': for (const [i, m] of [0, -3, -7, -12].entries()) note(SONG[id].root + m, 0.2, 1.8, SONG[id].tone, fx, 800, t + 0.7 + i * 0.28); break;
      }
    },
    frame(S, dt) {
      if (!C || C.state !== 'running') return; const t = C.currentTime; tempo = S.tempo || 1; heat = Math.max(0, heat - dt * 0.09); calm += ((S.state === 'play' ? 1 : 0.25) - calm) * Math.min(1, dt * 3);
      wind.g.setTargetAtTime(S.open && S.state === 'play' ? 0.09 : 0, t, 0.15); wind.f.setTargetAtTime(600 + Math.sin(t * 2.1) * 260, t, 0.1); rollG.g.setTargetAtTime(S.props.some((p) => p.s === 3) ? 0.35 : 0, t, 0.05);
      const s = SONG[id], beat = 60 / (s.bpm * Math.sqrt(tempo)) / 4; if (next < t - 0.2) next = t + 0.05; // music: sixteenth notes, more of them the hotter the table is
      while (next < t + 0.12) {
        const i = step % 16, bar = Math.floor(step / 16), c = s.ch[bar % 4], r = s.root, g = calm;
        const kick = (v) => { const o = C.createOscillator(), a = C.createGain(); o.frequency.setValueAtTime(120, next); o.frequency.exponentialRampToValueAtTime(42, next + 0.09); a.gain.setValueAtTime(v * g, next); a.gain.exponentialRampToValueAtTime(0.001, next + 0.16); o.connect(a); a.connect(mus); o.start(next); o.stop(next + 0.18); };
        const tick = (v, f, d) => { const b = C.createBufferSource(); b.buffer = noise; const q = C.createBiquadFilter(), a = C.createGain(); q.type = 'highpass'; q.frequency.value = f; a.gain.setValueAtTime(v * g, next); a.gain.exponentialRampToValueAtTime(0.001, next + d); b.connect(q); q.connect(a); a.connect(mus); b.start(next, Math.random()); b.stop(next + d + 0.01); };
        if (i % 8 === 0 || (i === 10 && heat > 0.3)) kick(0.85); if (i % 4 === 2) tick(0.12 + heat * 0.1, 7000, 0.035); if (i % 8 === 4) tick(0.2, 2200, 0.09); if (heat > 0.45 && i % 2 === 1) tick(0.07, 8000, 0.02);
        if ([0, 3, 6, 10, 12].includes(i)) { const o = C.createOscillator(), f = C.createBiquadFilter(), a = C.createGain(); o.type = 'triangle'; o.frequency.value = mtof(r - 24 + c[0] % 12 + (i === 6 ? 12 : i === 12 ? 7 : 0)); f.type = 'lowpass'; f.frequency.value = 420 + heat * 700; a.gain.setValueAtTime(0, next); a.gain.linearRampToValueAtTime(0.6 * g, next + 0.008); a.gain.exponentialRampToValueAtTime(0.001, next + beat * 2.6); o.connect(f); f.connect(a); a.connect(mus); o.start(next); o.stop(next + beat * 2.8); }
        if ((i % 4 === 0 || (heat > 0.2 && i % 2 === 0) || heat > 0.6) && (bar % 2 || heat > 0.15 || i < 8)) note(r + c[(i >> 1) % 3] + (heat > 0.5 && i % 4 === 3 ? 12 : 0), (0.13 + heat * 0.13) * g, 0.42, s.tone, mus, 800 + Math.sin(step) * 500, next);
        next += beat; step++;
      }
    },
  };
  return A;
}
