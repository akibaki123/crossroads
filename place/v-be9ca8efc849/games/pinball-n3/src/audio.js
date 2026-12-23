// Sound: every hit is a struck thing (wood, tin, skin, glass) tuned to the music, the chain climbs the scale, the band grows with the sun and the day.
export function createAudio() {
  let ac = null, master, bus, mus, filt, comp, noiseB, vol = 0.7, muted = false, bar = 0, next = 0, step = 0, state = { sun: 0.5, day: 1, phase: 'title', slow: 1, dusk: 0, chain: 0 };
  try { const s = JSON.parse(localStorage.getItem('game-review/pinball-n3/sound') || '{}'); if (s.vol !== undefined) vol = s.vol; muted = !!s.muted; } catch {}
  const save = () => { try { localStorage.setItem('game-review/pinball-n3/sound', JSON.stringify({ vol, muted })); } catch {} };
  const SC = [0, 3, 5, 7, 10], ROOT = 45, f = (m) => 440 * 2 ** ((m - 69) / 12); const chords = [0, -4, 3, -2]; const deg = (i) => SC[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);
  function init() {
    if (ac) { ac.resume(); return; } ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; bus = ac.createGain(); mus = ac.createGain(); mus.gain.value = 0.42; filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 900; mus.connect(filt); filt.connect(comp); bus.connect(comp); comp.connect(master); master.connect(ac.destination); master.gain.value = muted ? 0 : vol;
    noiseB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; next = ac.currentTime + 0.1;
  }
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  function tone(type, fr, t, v, d, out = bus, to = 0, a = 0.002) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(fr, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, a, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + a + 0.05); }
  function noise(t, v, d, fr, q = 1, type = 'bandpass', out = bus, to = 0) { const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter(); s.buffer = noiseB; s.loop = true; b.type = type; b.frequency.setValueAtTime(fr, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; env(g, t, 0.002, v, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.8); s.stop(t + d + 0.05); }
  const thud = (t, v, fr = 120) => { tone('sine', fr, t, v, 0.16, bus, fr * 0.38); noise(t, v * 0.35, 0.05, 900, 0.7); };
  const mallet = (m, t, v, d = 0.35) => { tone('sine', f(m), t, v, d); tone('sine', f(m) * 3.93, t, v * 0.28, d * 0.25); noise(t, v * 0.25, 0.02, 3200, 0.8); };
  const tin = (m, t, v, d = 0.4) => { for (const [r, k] of [[1, 1], [2.76, 0.45], [5.4, 0.22]]) tone('triangle', f(m) * r, t, v * k * 0.6, d / Math.sqrt(r)); };
  const VOICE = { bell: (m, t, v) => { tin(m - 12, t, v * 0.9, 1.6); tin(m, t, v * 0.5, 1.2); }, mirror: (m, t, v) => { tin(m + 12, t, v * 0.4, 0.3); tin(m + 12, t + 0.09, v * 0.25, 0.4); }, forge: (m, t, v) => { tin(m + 5, t, v * 0.8, 0.22); noise(t, v * 0.6, 0.05, 3800, 2); thud(t, v * 0.6, 100); }, crown: (m, t, v) => { [0, 2, 4].forEach((q, i) => mallet(m + deg(q), t + i * 0.04, v * 0.4, 0.5)); }, pop: (m, t, v) => { thud(t, v * 0.9, 150); mallet(m, t, v * 0.6); }, paddle: (m, t, v) => { noise(t, v * 0.6, 0.06, 1500, 1.2); mallet(m - 12, t, v * 0.9, 0.22); }, cannon: (m, t, v) => { thud(t, v, 90); }, ring: (m, t, v) => { noise(t, v * 0.4, 0.2, 900, 2, 'bandpass', bus, 4200); tin(m + 12, t, v * 0.3, 0.25); }, spark: (m, t, v) => { tin(m + 12, t, v * 0.5, 0.3); noise(t, v * 0.35, 0.12, 6000, 1.5); }, lens: (m, t, v) => { tone('sine', f(m + 12), t, v * 0.4, 0.7); tone('sine', f(m + 19), t + 0.03, v * 0.3, 0.7); }, warp: (m, t, v) => { tone('sine', f(m + 12), t, v * 0.5, 0.35, bus, f(m - 5)); noise(t, v * 0.2, 0.3, 2400, 3, 'bandpass', bus, 300); }, drum: (m, t, v) => { tone('sine', 160, t, v, 0.22, bus, 70); noise(t, v * 0.6, 0.09, 380, 0.8); }, bank: (m, t, v) => { mallet(m - 12, t, v * 0.6, 0.5); tin(m, t, v * 0.2, 0.15); }, relay: (m, t, v) => { noise(t, v * 0.5, 0.14, 4200, 4); tone('sawtooth', f(m), t, v * 0.12, 0.12); tin(m + 7, t, v * 0.3, 0.2); } };
  let lastSpark = 0, nNow = 0, tNow = 0;
  function ev(e) {
    if (!ac || muted) return; const t = ac.currentTime; if (t - tNow > 0.03) { tNow = t; nNow = 0; } if (nNow++ > 7) return; const key = ROOT + 12 + chords[Math.floor(bar / 2) % 4];
    if (e.type === 'pay') {
      if (e.src === 'spark') { if (t - lastSpark < 0.045) return; lastSpark = t; tin(key + 12 + deg(Math.floor(Math.random() * 7)), t, 0.035, 0.12); return; }
      if (e.src === 'burn' || e.src === 'bird' || e.src === 'rock') { mallet(key + 12, t, 0.2); return; }
      const m = key + deg((e.chain || 1) - 1), v = Math.min(0.42, 0.2 + Math.sqrt((e.f || 0)) * 0.5) * (e.src === 'ball' || e.src === 'late' ? 1 : 0.45); if (e.p) Object.keys(e.p.traits).forEach((k, i) => VOICE[k](m, t + i * 0.035, v * (i ? 0.7 : 1)));
      if (e.fired) { noise(t, 0.16, 0.08, 2600, 0.6); mallet(m + 12, t + 0.04, 0.2); } if (e.big) { [0, 2, 4, 5].forEach((q, i) => mallet(m + deg(q), t + 0.05 + i * 0.045, 0.2, 0.5)); thud(t, 0.5, 80); }
    }
    if (e.type === 'flip') { noise(t, 0.16, 0.035, 1100, 0.8); tone('sine', 190, t, 0.14, 0.05, bus, 90); }
    if (e.type === 'flipHit') { const v = Math.min(0.5, 0.1 + e.v * 0.014); thud(t, v, 135); noise(t, v * 0.5, 0.03, 2300, 0.7); }
    if (e.type === 'wall') { const v = Math.min(0.24, e.v * 0.012); noise(t, v, 0.03, 1300, 1.2); tone('sine', 250, t, v * 0.8, 0.05, bus, 150); if (e.rub) tone('sine', 170, t, 0.2, 0.16, bus, 430); }
    if (e.type === 'knock') { thud(t, e.got ? 0.65 : 0.25, e.got ? 105 : 80); if (e.got) noise(t, 0.3, 0.16, 500, 0.6, 'lowpass'); }
    if (e.type === 'shoot') { tone('sine', 130, t, 0.8, 0.3, bus, 38); noise(t, 0.5, 0.22, 1400, 0.5, 'lowpass', bus, 200); }
    if (e.type === 'catch') noise(t, 0.2, 0.08, 600, 1);
    if (e.type === 'warp') { tone('sine', 220, t, 0.25, 0.25, bus, 900); }
    if (e.type === 'arc') noise(t, 0.12, 0.09, 5200, 5);
    if (e.type === 'pick') { tone('sine', 300, t, 0.14, 0.07, bus, 480); } if (e.type === 'drop') { thud(t, 0.5, 110); noise(t, 0.2, 0.06, 2000, 1); }
    if (e.type === 'fuse') { thud(t, 0.7, 70); [0, 2, 3, 5, 7].forEach((q, i) => tin(key + deg(q), t + 0.04 + i * 0.05, 0.16, 0.7)); } if (e.type === 'poor' || e.type === 'full') { tone('sine', 110, t, 0.3, 0.12, bus, 80); tone('sine', 98, t + 0.1, 0.3, 0.14, bus, 70); }
    if (e.type === 'burn') { noise(t, 0.6, 1.1, 300, 0.5, 'lowpass', bus, 2600); [0, 2, 4, 5, 7, 9].forEach((q, i) => mallet(key + deg(q), t + i * 0.07, 0.18, 0.6)); }
    if (e.type === 'noon') { thud(t, 0.9, 60); [0, 2, 4, 5, 7, 9, 10].forEach((q, i) => { tin(key + deg(q), t + i * 0.08, 0.2, 1.2); mallet(key + deg(q) - 12, t + i * 0.08, 0.18, 0.9); }); noise(t, 0.25, 1.4, 3000, 0.4, 'highpass'); }
    if (e.type === 'rush') { noise(t, 0.55, 1.2, 400, 0.5, 'lowpass', bus, 5000); thud(t, 1, 55); [0, 4, 5, 9, 10, 14].forEach((q, i) => tin(key + deg(q), t + i * 0.06, 0.24, 1.4)); } if (e.type === 'floor') { thud(t, 0.4, 160); mallet(key + 12, t, 0.2); }
    if (e.type === 'thump') { tone('sine', 78, t, 1, 0.6, bus, 26); noise(t, 0.7, 0.4, 260, 0.6, 'lowpass'); }
    if (e.type === 'lost') { tone('sine', 220, t, 0.35, 0.7, bus, 48); noise(t, 0.2, 0.5, 400, 0.6, 'lowpass'); } if (e.type === 'spawn') { tone('sine', 300, t, 0.12, 0.3, bus, 900); }
    if (e.type === 'dusk') { [0, -2, -5].forEach((q, i) => tone('triangle', f(key - 12 + q), t + i * 0.28, 0.3, 0.7)); } if (e.type === 'saved') { [0, 3, 5, 7].forEach((q, i) => mallet(key + deg(q), t + i * 0.07, 0.25, 0.6)); }
    if (e.type === 'over') { [0, -2, -4, -7, -12].forEach((q, i) => tone('triangle', f(key - 12 + q), t + i * 0.3, 0.28, 1.1)); }
    if (e.type === 'meteorWarn') { noise(t, 0.18, 3.6, 300, 1.4, 'bandpass', bus, 2600); } if (e.type === 'impact') { tone('sine', 90, t, 1, 0.7, bus, 24); noise(t, 0.9, 0.6, 700, 0.5, 'lowpass', bus, 90); } if (e.type === 'rockHit' || e.type === 'rockBreak') { noise(t, 0.4, 0.12, 700, 1); mallet(key + 12, t, 0.2); }
    if (e.type === 'bird') { for (let i = 0; i < 6; i++) noise(t + i * 0.13, 0.12, 0.08, 700, 1.4); } if (e.type === 'stolen') noise(t, 0.3, 0.3, 900, 1.5, 'bandpass', bus, 2200); if (e.type === 'shoo') { for (let i = 0; i < 5; i++) noise(t + i * 0.06, 0.2, 0.06, 1000 + i * 200, 1.5); }
    if (e.type === 'shade') tone('sine', 82, t, 0.25, 2.2, bus, 55, 0.6); if (e.type === 'lesson') { mallet(key + 12, t, 0.2, 0.6); mallet(key + 19, t + 0.12, 0.2, 0.8); } if (e.type === 'law') [0, 4, 7].forEach((q, i) => tin(key + deg(q), t + i * 0.06, 0.2, 0.8)); if (e.type === 'crack') noise(t, 0.4, 0.2, 2600, 2); if (e.type === 'bankLost') tone('sine', 400, t, 0.2, 0.5, bus, 90);
  }
  // the band: 16 steps a bar; more players join as the days go by; the sun opens the sound, dusk leaves only the pulse
  function music() {
    if (!ac) return; const bpm = 104 + Math.min(10, state.day) * 3.2, S = 60 / bpm / 4; const quiet = state.phase === 'title' || state.phase === 'over'; filt.frequency.setTargetAtTime(state.dusk > 0 ? 260 : (300 + 5200 * Math.pow(Math.max(0, Math.min(1, state.sun)), 1.3)) * (state.slow < 0.9 ? 0.35 : 1), ac.currentTime, 0.12); mus.gain.setTargetAtTime(quiet ? 0.26 : 0.42, ac.currentTime, 0.3);
    if (next < ac.currentTime - 0.5) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.12) {
      const t = next + (step % 2 ? S * 0.12 : 0), ch = chords[Math.floor(bar / 2) % 4], d = state.day, r = ROOT + ch; const s = step % 16;
      if (state.dusk > 0) { if (s % 8 === 0 || s % 8 === 2) tone('sine', 62, t, 0.8, 0.18, comp, 40); } else {
        if (s % 4 === 0 || (d >= 4 && s === 10) || (d >= 7 && s === 14)) tone('sine', 118, t, quiet ? 0.25 : 0.6, 0.16, mus, 42);
        if (d >= 2 && (s === 4 || s === 12)) { noise(t, 0.3, 0.11, 1700, 0.7, 'bandpass', mus); tone('triangle', 190, t, 0.22, 0.07, mus, 130); }
        if (s % 2 === 0 || d >= 5) noise(t, s % 4 === 2 ? 0.13 : 0.055, 0.03, 8500, 1, 'highpass', mus);
        const bp = [0, null, null, 0, null, null, 7, null, 0, null, 10, null, 0, null, 7, 5][s]; if (bp !== null) { tone('sawtooth', f(r - 12 + bp), t, 0.24, S * 1.7, mus); tone('sine', f(r - 12 + bp), t, 0.35, S * 2, mus); }
        if (d >= 3 && [0, 3, 6, 8, 11, 14].includes(s)) for (const q of [12, 15, 19]) tone('triangle', f(r + q), t, 0.075, S * 1.4, mus);
        if (d >= 6 || state.chain >= 5 || state.rush) { const a = deg([0, 2, 4, 5, 7, 5, 4, 2][(s >> 1) % 8]); if (s % 2 === 0) tone('square', f(r + 12 + a), t, 0.045, S * 1.2, mus); }
        if (d >= 9 && s === 0 && bar % 2 === 0) for (const q of [0, 7, 12]) tone('sawtooth', f(r + 12 + q), t, 0.05, S * 26, mus, 0, 0.4);
      }
      step++; if (step % 16 === 0) bar++; next += S;
    }
  }
  return { init, ev, music, state, get muted() { return muted; }, get vol() { return vol; }, mute() { muted = !muted; if (master) master.gain.value = muted ? 0 : vol; save(); }, volume(d) { vol = Math.max(0, Math.min(1, Math.round((vol + d) * 10) / 10)); muted = false; if (master) master.gain.value = vol; save(); }, suspend(x) { if (ac) x ? ac.suspend() : ac.resume(); } };
}
