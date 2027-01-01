// All sound is made here from oscillators and noise; no files.
export function createAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  const master = ctx.createGain(); master.gain.value = 0.72;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
  const post = ctx.createGain(); post.gain.value = 0.85; // headroom: the compressor's make-up gain can push a pile-up of sounds past full scale
  master.connect(comp); comp.connect(post); post.connect(ctx.destination);
  const fx = window.AWAY ? window.AWAY.dim(ctx) : ctx.createGain(); fx.connect(master); // (the table's own sounds die away while the page is hidden; the music, which has a timer, plays on: shared/away.js)
  const nbuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  { const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const out = (x) => { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, ((x ?? 800) - 800) / 900)); p.connect(fx); return p; };

  function tone(f0, f1, dur, vol, type = 'sine', x, delay = 0) {
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out(x)); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, q = 1, x, delay = 0, type = 'bandpass') {
    const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = nbuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out(x)); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  // the magnet's hum
  const hum = ctx.createOscillator(), hum2 = ctx.createOscillator(), humF = ctx.createBiquadFilter(), humG = ctx.createGain();
  hum.type = 'sawtooth'; hum2.type = 'square'; hum.frequency.value = 55; hum2.frequency.value = 110.7;
  humF.type = 'lowpass'; humF.frequency.value = 300; humF.Q.value = 6; humG.gain.value = 0;
  hum.connect(humF); hum2.connect(humF); humF.connect(humG); humG.connect(fx); hum.start(); hum2.start();

  // a small driving loop: bass and an arp, quiet under the table
  let sound = true;
  let music = true, step = 0, nextT = 0, tempo = 118, hot = false;
  const musG = ctx.createGain(); musG.gain.value = 0.36; musG.connect(master);
  const bass = [45, 45, 57, 45, 45, 55, 45, 57, 41, 41, 53, 41, 43, 43, 55, 50];
  const arp = [69, 72, 76, 81, 76, 72, 79, 76, 65, 69, 72, 77, 67, 71, 74, 79];
  const mf = (n) => 440 * 2 ** ((n - 69) / 12);
  function note(f, t, dur, vol, type, cut) {
    const o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.setValueAtTime(cut, t); fl.frequency.exponentialRampToValueAtTime(Math.max(80, cut * 0.25), t + dur); fl.Q.value = 4;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(musG); o.start(t); o.stop(t + dur + 0.02);
  }
  function tick() {
    if (ctx.state !== 'running') return;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.15) {
      const sd = 60 / (hot ? tempo * 1.18 : tempo) / 4;
      if (music) {
        const bar = Math.floor(step / 16) % 4, i = step % 16;
        const tr = [0, 0, -4, -2][bar];
        if (i % 2 === 0 || i === 7 || i === 15) note(mf(bass[(i >> 1) + (bar % 2) * 8] + tr * 0 - 12), nextT, sd * 1.7, 0.7, 'sawtooth', hot ? 900 : 520);
        if (i % 4 === 0) { // kick
          const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, nextT); o.frequency.exponentialRampToValueAtTime(40, nextT + 0.12);
          g.gain.setValueAtTime(0.9, nextT); g.gain.exponentialRampToValueAtTime(0.0001, nextT + 0.16); o.connect(g); g.connect(musG); o.start(nextT); o.stop(nextT + 0.2);
        }
        if (i % 4 === 2) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nbuf; f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(hot ? 0.3 : 0.16, nextT); g.gain.exponentialRampToValueAtTime(0.0001, nextT + 0.05); s.connect(f); f.connect(g); g.connect(musG); s.start(nextT, Math.random()); s.stop(nextT + 0.06); }
        if (hot || (bar % 2 === 1 ? i % 2 === 0 : i % 4 === 0 || i === 6 || i === 11)) note(mf(arp[(i + bar * 4) % 16]), nextT, sd * 1.4, 0.22, 'square', 2400);
      }
      nextT += sd; step++;
    }
  }
  setInterval(tick, 40);

  const A = {
    ctx, out: post,
    resume() { if (ctx.state !== 'running') ctx.resume(); },
    setHum(on, pull) { const t = ctx.currentTime; humG.gain.setTargetAtTime(on ? 0.05 + 0.16 * pull : 0, t, 0.03); hum.frequency.setTargetAtTime(55 + 70 * pull, t, 0.05); hum2.frequency.setTargetAtTime(110.7 + 141 * pull, t, 0.05); humF.frequency.setTargetAtTime(260 + 1500 * pull, t, 0.05); },
    setHot(h) { hot = h; },
    toggleMusic() { music = !music; return music; },
    toggleSound() { sound = !sound; master.gain.setTargetAtTime(sound ? 0.72 : 0, ctx.currentTime, 0.02); return sound; },
    flip(x) { noise(0.05, 0.5, 900, 0.8, x); tone(150, 60, 0.07, 0.5, 'triangle', x); },
    flipDown(x) { noise(0.03, 0.14, 500, 0.8, x); },
    flipHit(x, v) { const k = Math.min(1, v / 1500); tone(220, 90, 0.08, 0.25 + 0.4 * k, 'triangle', x); noise(0.04, 0.2 + 0.3 * k, 1800, 1, x); },
    wall(x, v) { const k = Math.min(1, v / 1400); noise(0.035, 0.08 + 0.3 * k, 1400 + 1800 * k, 1.5, x); tone(320, 180, 0.04, 0.06 + 0.12 * k, 'sine', x); },
    bumper(x, i) { const f = [392, 494, 587][i % 3]; tone(f * 2, f, 0.14, 0.4, 'square', x); tone(90, 45, 0.12, 0.6, 'sine', x); noise(0.06, 0.35, 3000, 1, x); },
    rock(x, i) { const f = [523, 698, 622, 784][i % 4]; tone(f * 2, f * 1.5, 0.09, 0.3, 'square', x); tone(120, 60, 0.08, 0.4, 'sine', x); },
    sling(x) { tone(700, 240, 0.09, 0.35, 'sawtooth', x); noise(0.05, 0.4, 2400, 2, x); },
    target(x, i) { const f = [659, 784, 988][i % 3]; tone(f, f, 0.25, 0.35, 'triangle', x); tone(f * 2, f * 2, 0.18, 0.15, 'sine', x); },
    dud(x) { tone(240, 200, 0.06, 0.2, 'triangle', x); },
    bank(x) { [659, 784, 988, 1319].forEach((f, i) => tone(f, f, 0.2, 0.3, 'triangle', x, i * 0.06)); },
    coreBonk(x) { tone(140, 70, 0.2, 0.5, 'sine', x); tone(420, 300, 0.1, 0.15, 'square', x); },
    coreOpen() { tone(110, 880, 0.9, 0.35, 'sawtooth'); noise(0.9, 0.25, 800, 3); [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.3, 0.3, 'square', 800, 0.5 + i * 0.09)); },
    multiball() { [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, f, 0.28, 0.35, 'square', 800, i * 0.08)); tone(60, 30, 1.2, 0.7, 'sine'); noise(1.2, 0.3, 500, 0.7); },
    jackpot() { [1047, 1319, 1568, 2093, 1568, 2093].forEach((f, i) => tone(f, f, 0.2, 0.35, 'square', 800, i * 0.06)); tone(80, 40, 0.6, 0.7, 'sine'); noise(0.5, 0.35, 4000, 0.7); },
    star(x, up) { [880, 1109, 1319, up ? 1760 : 1319].forEach((f, i) => tone(f, f, 0.16, 0.28, 'triangle', x, i * 0.045)); if (up) [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, f, 0.25, 0.3, 'square', x, 0.2 + i * 0.07)); },
    warp(x) { tone(200, 1800, 0.22, 0.3, 'sawtooth', x); noise(0.25, 0.3, 2500, 4, x); tone(1800, 300, 0.25, 0.25, 'sine', 1600 - x, 0.1); },
    kickCatch(x) { tone(180, 120, 0.08, 0.4, 'triangle', x); },
    kick(x) { tone(120, 900, 0.25, 0.4, 'sawtooth', x); noise(0.2, 0.5, 700, 1, x); tone(70, 40, 0.2, 0.7, 'sine', x); },
    launch(x) { tone(90, 35, 0.3, 0.8, 'sine', x); noise(0.25, 0.5, 600, 0.8, x); tone(300, 1400, 0.2, 0.2, 'sawtooth', x); },
    eject(x) { tone(500, 150, 0.15, 0.4, 'square', x); },
    spin(x, n) { for (let i = 0; i < n; i++) tone(1500 - i * 40, 1200, 0.03, 0.15, 'square', x, i * 0.045 * (1 + i * 0.12)); },
    clack(x, v) { tone(1900, 1500, 0.03, 0.3, 'sine', x); noise(0.02, 0.3, 5000, 2, x); },
    drain(x) { tone(330, 55, 0.9, 0.5, 'sawtooth', x); tone(220, 40, 1.0, 0.4, 'sine', x); },
    saved(x) { [523, 784, 1047].forEach((f, i) => tone(f, f, 0.15, 0.3, 'triangle', x, i * 0.07)); },
    punch(x, n) { tone(900, 70, 0.22, 0.5, 'sawtooth', x); tone(110, 40, 0.25, n ? 0.8 : 0.4, 'sine', x); noise(0.15, 0.5, 1200, 0.7, x); },
    zeroG() { tone(880, 110, 1.4, 0.4, 'sine'); tone(440, 1760, 1.2, 0.2, 'triangle'); noise(1.4, 0.3, 3000, 6); [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, f, 0.4, 0.2, 'sine', 800, 0.3 + i * 0.12)); },
    zeroEnd() { tone(1200, 150, 0.5, 0.3, 'sawtooth'); tone(60, 40, 0.4, 0.6, 'sine', 800, 0.35); },
    magOn(x) { tone(160, 520, 0.12, 0.2, 'sawtooth', x); },
    magOff(x) { tone(420, 140, 0.1, 0.14, 'sawtooth', x); },
    magDead(x) { tone(110, 55, 0.35, 0.45, 'square', x); },
    over() { [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.97, 0.5, 0.35, 'sawtooth', 800, i * 0.22)); },
    start() { [262, 392, 523, 784].forEach((f, i) => tone(f, f, 0.18, 0.3, 'square', 800, i * 0.07)); },
  };
  return A;
}
