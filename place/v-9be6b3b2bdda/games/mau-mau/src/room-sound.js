// THE ROOM'S OWN SOUND (the room round, 20 Dec): nothing recorded, all made here (no new file to credit), played only while the room is the place.
// What a flat's living room sounds like when four people play cards in it: the wall clock's tick, the street through the window (a low noise,
// and now and then a car going by), and the neighbour knocking on the wall when the table has been loud for a while ("tiše, bre!").
// The football is NOT here: the derby is on the TV, and the stadium's recordings (the match bed, the roars) reach it through the TV's own narrow
// band (audio.js, the place's profile).
//   const R = createRoomSound(ctx, ambientOut, knockOut);  R.start(); R.stop(); R.loud(excitement 0..1); R.knock(); R.dispose();
// ambientOut: a gain node the clock and the street feed (audio.js puts it on the beds' bus, so a pause, the music knob and the radio's duck reach it);
// knockOut: where the knock goes (the table bus: it should be heard over the music).

const STREET = 0.075;   // the street's level on the ambient bus: measured at about -48 dB RMS at the output, 5 dB under the stadium's calm crowd bed

export function createRoomSound(ctx, ambientOut, knockOut) {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const R = { on: false, hot: 0, lastKnock: -999, timers: [], nodes: [], knocks: 0 };
  let noise = null;
  const noiseBuf = () => {
    if (noise) return noise;
    const n = Math.floor(ctx.sampleRate * 3), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = (w * 0.35 + last * 6) * 0.6; }   // a little brown in the white: street, not hiss
    return (noise = b);
  };
  const keep = (...n) => { R.nodes.push(...n); };

  // the wall clock: tik, tak, a second apart, a dry click through a narrow band, the "tak" a little lower
  function tick(at, hi) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf(); s.loopStart = 0;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hi ? 2300 : 1750; f.Q.value = 5;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(hi ? 0.55 : 0.42, at + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.035);
    s.connect(f); f.connect(g); g.connect(clockOut); s.start(at, rnd(0, 2), 0.05);
  }
  // the street through the window: a low noise that breathes, and a car going by every so often
  let streetG = null, lfo = null, clockOut = null, carOut = null;
  function build() {
    clockOut = ctx.createGain(); clockOut.gain.value = 0.16; clockOut.connect(ambientOut); keep(clockOut);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf(); s.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 0.4;
    streetG = ctx.createGain(); streetG.gain.value = STREET;
    s.connect(lp); lp.connect(streetG); streetG.connect(ambientOut); s.start(); keep(s, lp, streetG);
    lfo = ctx.createOscillator(); lfo.frequency.value = 0.06; const lg = ctx.createGain(); lg.gain.value = STREET * 0.35; lfo.connect(lg); lg.connect(streetG.gain); lfo.start(); keep(lfo, lg);
    carOut = ctx.createGain(); carOut.gain.value = 1; carOut.connect(ambientOut); keep(carOut);
  }
  function car() {
    const now = ctx.currentTime, dur = rnd(4, 7), s = ctx.createBufferSource(); s.buffer = noiseBuf(); s.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.6; bp.frequency.setValueAtTime(260, now); bp.frequency.linearRampToValueAtTime(rnd(650, 900), now + dur * 0.5); bp.frequency.linearRampToValueAtTime(220, now + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.28, now + dur * 0.5); g.gain.linearRampToValueAtTime(0.0001, now + dur);
    let tail = g; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); const a = rnd(0.4, 0.8) * (Math.random() < 0.5 ? -1 : 1); p.pan.setValueAtTime(a, now); p.pan.linearRampToValueAtTime(-a, now + dur); g.connect(p); tail = p; }
    s.connect(bp); bp.connect(g); tail.connect(carOut); s.start(now, rnd(0, 1.5)); s.stop(now + dur + 0.1);
  }
  // the neighbour: three dull knocks on the wall (a low thump and a short rap), once in a long while
  function knock(side) {
    if (!ctx || !knockOut) return;
    const t0 = ctx.currentTime + 0.05; R.knocks++; R.lastKnock = now();
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (pan) { pan.pan.value = side == null ? (Math.random() < 0.5 ? -0.7 : 0.7) : side; pan.connect(knockOut); }
    const dest = pan || knockOut;
    [0, 0.27, 0.52].forEach((dt, i) => {
      const t = t0 + dt + (i ? rnd(-0.02, 0.03) : 0);
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.14);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.25);
      const s = ctx.createBufferSource(); s.buffer = noiseBuf(); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
      const ng = ctx.createGain(); ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(0.4, t + 0.002); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      s.connect(lp); lp.connect(ng); ng.connect(dest); s.start(t, rnd(0, 2), 0.06);
    });
  }
  const now = () => (typeof performance !== 'undefined' ? performance.now() / 1000 : Date.now() / 1000);

  let beat = 0, lastLoud = 0;
  R.start = function () {
    if (R.on || !ctx) return; R.on = true;
    try { if (!streetG) build(); } catch { R.on = false; return; }
    streetG.gain.setTargetAtTime(STREET, ctx.currentTime, 0.5); clockOut.gain.setTargetAtTime(0.16, ctx.currentTime, 0.5);
    R.timers.push(setInterval(() => { if (!R.on) return; try { tick(ctx.currentTime + 0.03, (beat++ & 1) === 0); } catch { /* */ } }, 1000));
    const nextCar = () => { R.timers.push(setTimeout(() => { if (!R.on) return; try { car(); } catch { /* */ } nextCar(); }, rnd(14000, 38000))); };
    R.timers.push(setTimeout(() => { if (R.on) { try { car(); } catch { /* */ } } }, rnd(2500, 6000)));
    nextCar();
  };
  R.stop = function () {
    R.on = false; for (const t of R.timers) { clearInterval(t); clearTimeout(t); } R.timers.length = 0;
    try { if (streetG) { streetG.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2); clockOut.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2); } } catch { /* */ }
  };
  // the table's excitement (audio.crowd(), every frame): loud for a good while and the neighbour knocks (at most once a minute)
  R.loud = function (e) {
    if (!R.on) return; const t = now(), dt = Math.min(0.5, Math.max(0, t - lastLoud)); lastLoud = t;
    if (typeof e === 'number' && e > 0.72) R.hot += dt; else R.hot = Math.max(0, R.hot - dt * 0.5);
    if (R.hot > 5 && t - R.lastKnock > 60) { R.hot = 0; knock(); }
  };
  R.knock = knock;
  R.dispose = function () { R.stop(); for (const n of R.nodes) { try { if (n.stop) n.stop(); n.disconnect(); } catch { /* */ } } R.nodes.length = 0; streetG = null; clockOut = null; carOut = null; lfo = null; };
  return R;
}
