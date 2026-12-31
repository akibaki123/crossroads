// The menu's own sound (17 Dec polish): little synthesised blips for hover and click, a rising chime for
// IGRAJ, and a short, quiet, looping brass-band tune under the menu. Nothing here is a recording and nothing
// here touches the game's audio (audio.js is made after the menu, and the menu's context is closed when the
// game starts). Before the first click or key press the browser lets nothing play, so everything waits for
// `unlock()`. Everything is silent when settings.muted is set, and scales with settings.volume.
//
//   const ms = createMenuSound(settings);
//   ms.unlock();      // from the first pointer or key event
//   ms.hover(); ms.click(); ms.pick(i); ms.go();
//   ms.music(true);   // the tune starts (fades in); false fades it out
//   ms.dispose();     // fade out and close
//
// Without Web Audio (Node, old browsers) every call does nothing and never throws.

const A = (n) => 440 * Math.pow(2, (n - 69) / 12);

// C Am F G | C Am Dm G, in eighth notes: melody (midi, 0 = rest), then the chord's root and triad
const BARS = [
  { m: [76, 0, 79, 76, 72, 76, 79, 0], root: 36, tri: [60, 64, 67] },
  { m: [81, 0, 76, 72, 69, 72, 76, 0], root: 33, tri: [57, 60, 64] },
  { m: [81, 0, 77, 81, 84, 81, 77, 0], root: 29, tri: [57, 60, 65] },
  { m: [83, 79, 74, 79, 83, 0, 0, 0], root: 31, tri: [59, 62, 67] },
  { m: [79, 0, 76, 79, 84, 0, 79, 0], root: 36, tri: [60, 64, 67] },
  { m: [76, 0, 72, 76, 81, 0, 76, 0], root: 33, tri: [57, 60, 64] },
  { m: [77, 81, 86, 81, 77, 0, 81, 0], root: 38, tri: [57, 62, 65] },
  { m: [79, 83, 86, 83, 79, 0, 0, 0], root: 31, tri: [59, 62, 67] },
];
const BPM = 116, EIGHTH = 60 / BPM / 2;

export function createMenuSound(settings) {
  const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
  let ctx = null, master = null, musicBus = null, noiseBuf = null, timer = null, wantMusic = false, playing = false, step = 0, nextT = 0, lastHover = 0, dead = false;
  const level = () => (settings.muted ? 0 : Math.max(0, Math.min(1, settings.volume == null ? 0.6 : settings.volume)));

  function ensure() {
    if (dead || !AC) return false;
    if (!ctx) {
      try {
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0.5;
        const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
        master.connect(comp); if (globalThis.AWAY) globalThis.AWAY.stay(comp); comp.connect(ctx.destination);   // (the tune has a timer of its own: it plays on with the page hidden)
        musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      } catch { ctx = null; dead = true; return false; }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }
  // one note: an oscillator with a quick attack and an exponential fall
  function tone(freq, t, dur, { type = 'sine', gain = 0.1, to = null, bus = master, lp = 0, att = 0.004 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = o;
    if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); out = f; }
    out.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(t, dur, { gain = 0.1, hp = 0, lp = 0, bus = master } = {}) {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = noiseBuf;
    g.gain.setValueAtTime(Math.max(0.0002, gain), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = s;
    if (hp) { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; out.connect(f); out = f; }
    if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; out.connect(f); out = f; }
    out.connect(g); g.connect(bus); s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.02);
  }
  const ok = () => level() > 0 && ensure() && ctx.state !== 'closed';

  // ---- the tune: scheduled a little ahead, eighth by eighth
  function schedule() {
    if (!ctx || !playing) return;
    const lv = level();
    musicBus.gain.setTargetAtTime(wantMusic && settings.music !== false ? 0.55 * lv : 0, ctx.currentTime, 0.4);
    while (nextT < ctx.currentTime + 0.25) {
      const bar = BARS[Math.floor(step / 8) % BARS.length], i = step % 8, t = nextT;
      const n = bar.m[i];
      if (n) tone(A(n), t, EIGHTH * 1.7, { type: 'square', gain: 0.03, lp: 2400, bus: musicBus, att: 0.01 });
      if (n) tone(A(n) * 2.003, t, EIGHTH * 1.2, { type: 'triangle', gain: 0.012, bus: musicBus });
      if (i === 0 || i === 4) { tone(A(i === 0 ? bar.root : bar.root + 7), t, EIGHTH * 1.9, { type: 'triangle', gain: 0.1, bus: musicBus, lp: 600 }); tone(70, t, 0.12, { gain: 0.16, to: 40, bus: musicBus }); }
      if (i === 2 || i === 6) {
        for (const m of bar.tri) tone(A(m), t, EIGHTH * 0.9, { type: 'square', gain: 0.016, lp: 1500, bus: musicBus });
        noise(t, 0.1, { gain: 0.05, hp: 1800, bus: musicBus });
      }
      noise(t, 0.03, { gain: 0.012, hp: 7000, bus: musicBus });
      nextT += EIGHTH; step++;
    }
  }
  function startLoop() {
    if (playing || !ensure()) return;
    playing = true; step = 0; nextT = ctx.currentTime + 0.08;
    timer = setInterval(schedule, 40); schedule();
  }

  return {
    unlock() { if (level() > 0) ensure(); else if (AC && !ctx) ensure(); if (wantMusic) startLoop(); },
    hover() {
      const now = performance.now(); if (now - lastHover < 55 || !ok()) return; lastHover = now;
      const t = ctx.currentTime; tone(1180, t, 0.05, { type: 'triangle', gain: 0.05 * level() * 2, to: 1500 });
    },
    click() {
      if (!ok()) return; const t = ctx.currentTime, v = level() * 2;
      noise(t, 0.05, { gain: 0.1 * v, hp: 2200 }); tone(420, t, 0.09, { type: 'square', gain: 0.05 * v, to: 250, lp: 1800 });
    },
    // a portrait: the twelve go up a pentatonic ladder, so the roster sounds like a little keyboard
    pick(i = 0) {
      if (!ok()) return; const t = ctx.currentTime, v = level() * 2, P = [0, 2, 4, 7, 9];
      const n = 64 + P[i % 5] + 12 * Math.floor((i % 12) / 5);
      tone(A(n), t, 0.22, { type: 'triangle', gain: 0.09 * v }); tone(A(n + 12), t, 0.14, { type: 'sine', gain: 0.035 * v });
      noise(t, 0.04, { gain: 0.06 * v, hp: 3000 });
    },
    // IGRAJ: a rising run and a crowd-ish whoosh
    go() {
      if (!ok()) return; const t = ctx.currentTime, v = level() * 2;
      [72, 76, 79, 84].forEach((n, k) => tone(A(n), t + k * 0.065, 0.3, { type: 'square', gain: 0.05 * v, lp: 2600 }));
      noise(t, 0.5, { gain: 0.05 * v, hp: 900, lp: 5000 });
    },
    music(on) {
      wantMusic = !!on;
      if (wantMusic && ctx && ctx.state !== 'closed') startLoop();
      if (ctx && musicBus) musicBus.gain.setTargetAtTime(wantMusic && settings.music !== false ? 0.55 * level() : 0, ctx.currentTime, 0.4);
    },
    refresh() { if (ctx && musicBus) musicBus.gain.setTargetAtTime(wantMusic && settings.music !== false ? 0.55 * level() : 0, ctx.currentTime, 0.3); if (wantMusic && ctx) startLoop(); },
    dispose(fadeMs = 500) {
      wantMusic = false; playing = false; if (timer) { clearInterval(timer); timer = null; }
      if (ctx && musicBus) musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      const c = ctx; ctx = null; dead = false;
      if (c) setTimeout(() => { try { c.close(); } catch { /* already closed */ } }, fadeMs);
    },
  };
}
