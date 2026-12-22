// HIGH TIDE: every sound is made here. Hits by what they hit, a sea that swells, and music that follows the flight.
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12), rnd = Math.random;
const SONGS = [ // one per hour of the day: root, chords (semitones from the root), tempo
  { root: 50, ch: [[0, 4, 7, 11], [5, 9, 12, 16], [9, 12, 16, 19], [7, 11, 14, 17]], bpm: 104 }, { root: 52, ch: [[0, 4, 7, 14], [2, 5, 9, 12], [5, 9, 12, 16], [7, 12, 14, 19]], bpm: 112 },
  { root: 45, ch: [[0, 3, 7, 10], [8, 12, 15, 19], [3, 7, 10, 14], [10, 14, 17, 20]], bpm: 108 }, { root: 47, ch: [[0, 3, 7, 14], [5, 8, 12, 15], [8, 12, 15, 19], [7, 10, 14, 17]], bpm: 100 }, { root: 42, ch: [[0, 7, 12, 15], [8, 12, 15, 20], [3, 10, 15, 19], [10, 14, 17, 22]], bpm: 116 },
];
export function createAudio() {
  let ac = null, out, mus, sfx, rev, noise, sea, seaF, whF, whG, vol = 0.8, muted = false, step = 0, nextT = 0, song = SONGS[0], heat = 0, chord = song.ch[0]; const last = {};
  function init() {
    if (ac) { ac.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.16; out = ac.createGain(); out.gain.value = muted ? 0 : vol; comp.connect(out); out.connect(ac.destination);
    mus = ac.createGain(); mus.gain.value = 0.5; mus.connect(comp); sfx = ac.createGain(); sfx.gain.value = 0.95; sfx.connect(comp);
    rev = ac.createConvolver(); const n = ac.sampleRate * 2.2 | 0, ib = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ib.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / n, 3.2); } rev.buffer = ib; const rg = ac.createGain(); rg.gain.value = 0.28; rev.connect(rg); rg.connect(comp);
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
    const loop = (type, f, q) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(sfx); s.start(0, rnd() * 2); return [g, fl]; };
    [sea, seaF] = loop('lowpass', 480, 0.4); [whG, whF] = loop('bandpass', 600, 1.4); nextT = ac.currentTime + 0.1;
  }
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const send = (g, k) => { if (!k) return; const r = ac.createGain(); r.gain.value = k; g.connect(r); r.connect(rev); };
  function tone(f, v, d, o = {}) { const t = o.t ?? ac.currentTime, s = ac.createOscillator(), g = ac.createGain(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.tt || d)); env(g, t, o.a ?? 0.002, v, d); s.connect(g); g.connect(o.dest || sfx); send(g, o.rev); s.start(t); s.stop(t + d + 0.1 + (o.a || 0)); }
  function hiss(v, d, f, q, o = {}) { const t = o.t ?? ac.currentTime, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; fl.type = o.type || 'bandpass'; fl.frequency.setValueAtTime(f, t); if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + d); fl.Q.value = q; env(g, t, o.a ?? 0.001, v, d); s.connect(fl); fl.connect(g); g.connect(o.dest || sfx); send(g, o.rev); s.start(t, rnd() * 2.5); s.stop(t + d + 0.1 + (o.a || 0)); }
  // a wooden bar: the note every scoring hit plays, climbing with the flight
  function bar(m, v, t = ac.currentTime, dest = sfx, d = 0.5) { const f = mtof(m); tone(f, v, d, { t, dest, rev: 0.5 }); tone(f * 3.93, v * 0.22, d * 0.22, { t, dest }); hiss(v * 0.25, 0.02, 2400, 1, { t, dest }); }
  const thump = (f, v, d = 0.16) => tone(f * 1.9, v, d, { to: f, tt: 0.05 });
  function bellHit(m, v) { const f = mtof(m); for (const [k, a, d] of [[0.5, 0.5, 2.8], [1, 1, 2.2], [1.19, 0.5, 1.7], [1.5, 0.35, 1.3], [2, 0.5, 1.1], [2.74, 0.25, 0.7], [3.76, 0.16, 0.4]]) tone(f * k, v * a * 0.3, d, { rev: 0.5 }); hiss(v * 0.2, 0.03, 3000, 1); }
  const metal = (f, v, d) => [1, 2.32, 3.9, 5.3].forEach((k, i) => tone(f * k, v / (i + 1.3), d / (i * 0.6 + 1), { rev: 0.25 }));
  const note = (i) => { const c = chord, k = i % c.length; return song.root + 24 + c[k] + 12 * Math.floor(i / c.length); };
  const run = (list, v, gap, d = 0.5, delay = 0) => list.forEach((i, k) => bar(note(i), v, ac.currentTime + delay + k * gap, sfx, d));
  const gate = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return false; last[k] = n; return true; };
  const FX = {
    flap() { if (gate('flap', 25)) { hiss(0.3, 0.035, 1500, 0.8); thump(85, 0.35, 0.08); } },
    flip(e, v) { thump(62, 0.55 + v * 0.45, 0.2); hiss(0.35 + v * 0.3, 0.05, 900, 0.7); tone(230, 0.18, 0.07, { type: 'triangle' }); },
    wall(e, v, S) { if (!gate('wall', 40)) return; const f = S.place.name === 'ice' ? 520 : S.place.name === 'yard' || S.place.name === 'train' ? 260 : 180; thump(f * 0.5, 0.2 + v * 0.5, 0.09); hiss(v * 0.35, 0.05, f * 6, 1.5); },
    thud(e, v) { thump(e.ice ? 300 : 110, 0.3 * v + 0.1, 0.1); hiss(0.2 * v, 0.06, 900, 1); },
    hook() { hiss(0.3, 0.09, 700, 2.5, { to: 3200 }); tone(180, 0.25, 0.12, { type: 'triangle', to: 340 }); },
    release(e, v) { hiss(0.18 + v * 0.2, 0.16, 2600, 1.6, { to: 600 }); },
    snap() { hiss(0.5, 0.09, 1800, 1); thump(150, 0.4, 0.1); },
    comet() { hiss(0.5, 0.6, 500, 0.7, { to: 3600, a: 0.05 }); thump(70, 0.7, 0.3); run([5, 6, 7, 9, 11], 0.18, 0.05, 0.8); },
    star(e) { bar(note(3 + e.n), 0.26, ac.currentTime, sfx, 0.7); },
    ring() { run([4, 6, 7, 8, 10, 12], 0.2, 0.05, 0.9); thump(60, 0.6, 0.3); },
    drop() { hiss(0.45, 0.25, 2400, 0.8, { to: 250 }); thump(110, 0.6, 0.2); },
    horn() { for (const [f, t] of [[82, 0], [82, 0.75]]) for (const k of [1, 1.5, 2]) tone(f * k, 0.3 / k, t ? 0.9 : 0.5, { t: ac.currentTime + t, type: 'triangle', a: 0.07, rev: 0.6 }); },
    nohook() { hiss(0.12, 0.05, 400, 2); },
    refill() { tone(mtof(note(4)), 0.06, 0.12, { type: 'triangle' }); },
    bump() { thump(95, 0.75, 0.16); tone(330, 0.22, 0.12, { type: 'triangle', to: 180 }); },
    lamp() { thump(120, 0.5); run([2, 4, 6], 0.24, 0.055); },
    charm() { hiss(0.25, 0.25, 1200, 0.8, { to: 4200, a: 0.02 }); run([4, 6], 0.2, 0.06); },
    crate() { thump(70, 0.8, 0.22); hiss(0.6, 0.14, 700, 0.7, { to: 260 }); for (let i = 0; i < 4; i++) hiss(0.18, 0.04, 900 + rnd() * 1400, 4, { t: ac.currentTime + 0.05 + i * 0.05 + rnd() * 0.03 }); },
    ice() { hiss(0.32, 0.1, 5200, 0.9, { to: 2600 }); for (let i = 0; i < 3; i++) tone(1900 + rnd() * 2600, 0.05, 0.09 + rnd() * 0.12, { t: ac.currentTime + i * 0.02, rev: 0.4 }); thump(160, 0.3, 0.07); },
    clank(e, v) { if (gate('clank', 45)) { metal(210 + rnd() * 30, 0.2 + 0.3 * v, 0.35); thump(80, 0.5 * v + 0.2); } },
    turn() { metal(150, 0.12, 0.2); }, tune() {},
    wagon() { metal(150, 0.5, 0.7); thump(55, 0.9, 0.3); hiss(0.5, 0.2, 500, 0.7); },
    bell(e, v) { bellHit(song.root + [12, 7, 14, 19][e.note], 0.4 + v * 0.5); thump(90, 0.3); },
    burst() { thump(60, 0.9, 0.3); hiss(0.6, 0.35, 1800, 0.6, { to: 300 }); run([3, 4, 5, 6, 7], 0.16, 0.04); },
    sun(e, v, S) { thump(42, 0.75, 0.5); tone(84, 0.5, 0.7, { type: 'triangle', rev: 0.4 }); hiss(0.4, 0.3, 400, 0.6, { type: 'lowpass' }); bellHit(song.root + 12 + Math.floor(S.place.job.have / 2) * 2, 0.35); },
    score(e, v, S) { if (e.what !== 'job' && e.what !== 'star' && gate('note', 30)) bar(note(Math.min(15, S.chain)), 0.13 + Math.min(0.12, S.chain * 0.012)); },
    bank(e) { run([4, 5, 6, 7, 8, 9].slice(0, e.chain), 0.13, 0.045); },
    splash(e) { hiss(0.9, 0.7, 2600, 0.5, { to: 300, a: 0.008, rev: 0.3 }); hiss(0.6, 1.2, 420, 0.5, { type: 'lowpass', a: 0.03 }); thump(48, 0.8, 0.35); if (e.type === 'skip') bar(note(6), 0.25); else if (!e.saved) [7, 3, 0].forEach((n, i) => tone(mtof(song.root + n), 0.22, 0.6, { t: ac.currentTime + 0.15 + i * 0.16, type: 'triangle', rev: 0.5 })); },
    open() { thump(50, 1, 0.5); run([0, 2, 4, 5, 7, 8], 0.26, 0.07, 0.9, 0.05); hiss(0.35, 0.8, 240, 0.8, { a: 0.1 }); },
    leap(e, v, S) { hiss(0.75, 2.0, 130, 0.6, { type: 'lowpass', a: 0.7, to: 420 }); hiss(0.4, 1.6, 900, 0.5, { a: 0.9, to: 3000 }); tone(36, 0.5, 1.8, { a: 0.6 }); song = SONGS[Math.max(0, Math.min(4, S.stage))]; run([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 0.13, 0.1, 0.5, 0.15); },
    arrive() { thump(50, 0.9, 0.4); hiss(0.5, 0.5, 500, 0.6); },
    gift() { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => bar(song.root + 24 + n, 0.18, ac.currentTime + 0.3 + i * 0.06, sfx, 0.8)); },
    over() { [12, 10, 7, 3, 0].forEach((n, i) => tone(mtof(song.root + n), 0.25, 1.2, { t: ac.currentTime + 0.4 + i * 0.28, type: 'triangle', rev: 0.6 })); },
  }; FX.skip = FX.splash;
  function event(e, S) { if (ac) FX[e.type]?.(e, Math.min(1, (e.v || 20) / 50), S); }
  // music: scheduled a little ahead, thicker the longer the flight and the higher the sea
  function music(on) {
    if (nextT < ac.currentTime - 0.5) nextT = ac.currentTime + 0.05; const spb = 60 / song.bpm / 4, pat = [0, 2, 1, 3, 2, 4, 3, 5];
    while (nextT < ac.currentTime + 0.14) {
      const i = step % 16, b = Math.floor(step / 16) % 4, t = nextT;
      if (i === 0) { chord = song.ch[b]; const vv = on ? 0.045 : 0.03; for (const n of chord) for (const dt of [-4, 5]) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = mtof(song.root + 12 + n); o.detune.value = dt; f.type = 'lowpass'; f.frequency.value = 500 + heat * 1100; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vv, t + 0.25); g.gain.setValueAtTime(vv, t + spb * 12); g.gain.linearRampToValueAtTime(0.0001, t + spb * 17); o.connect(f); f.connect(g); g.connect(mus); send(g, 0.6); o.start(t); o.stop(t + spb * 17.2); } }
      if (on && [0, 6, 8, 11, 14].includes(i)) { const m = song.root - 12 + chord[0] + (i === 11 ? 7 : i === 14 ? 12 : 0); tone(mtof(m), 0.34, 0.24, { t, type: 'triangle', dest: mus }); tone(mtof(m), 0.2, 0.2, { t, dest: mus }); }
      if (i % 2 === 0 && (on || i % 4 === 0)) { const q = pat[(i / 2 + b) % 8]; bar(song.root + 24 + chord[q % 4] + (q > 3 ? 12 : 0), 0.085 + 0.05 * heat, t, mus, 0.35); }
      if (on) { if (i % 8 === 0 && heat > 0.15) tone(120, 0.55, 0.16, { t, to: 45, tt: 0.06, dest: mus }); if ((i === 4 || i === 12) && heat > 0.3) hiss(0.2, 0.09, 1700, 0.8, { t, dest: mus }); if (heat > 0.05) hiss(i % 4 === 2 ? 0.08 : 0.035, 0.03, 7500, 1, { t, dest: mus }); if (heat > 0.65 && i % 2 === 1) bar(song.root + 36 + chord[(i + b) % 4], 0.05, t, mus, 0.2); }
      step++; nextT += spb;
    }
  }
  function update(S, dt, playing) {
    if (!ac || ac.state !== 'running') return; const sp = Math.hypot(S.ball.vx, S.ball.vy), lvl = Math.max(0, (S.sea - 1) / 8), tgt = playing ? Math.min(1, 0.25 + S.chain * 0.1 + (S.doorsOpen ? 0.4 : 0) + lvl * 0.35) : 0, t = ac.currentTime; heat += (tgt - heat) * Math.min(1, dt * 1.5);
    sea.gain.setTargetAtTime(0.05 + lvl * 0.2 + 0.02 * Math.sin(t * 0.7), t, 0.2); seaF.frequency.setTargetAtTime(380 + lvl * 700, t, 0.3); whG.gain.setTargetAtTime(S.mode === 'play' || S.mode === 'leap' ? Math.min(0.2, (sp / 70) ** 2 * (S.rope ? 0.42 : 0.16)) : 0, t, 0.04); whF.frequency.setTargetAtTime(300 + sp * 16, t, 0.04); music(playing);
  }
  return { init, event, update, get muted() { return muted; }, get vol() { return vol; }, set(v, m) { vol = Math.max(0, Math.min(1, v)); muted = m; if (ac) out.gain.setTargetAtTime(muted ? 0 : vol, ac.currentTime, 0.02); }, pause(p) { if (ac) p ? ac.suspend() : ac.resume(); } };
}
