// Round 2: everything sits where it happens on the table (left, right), a shot off the walls climbs a note a bank, a post
// rings, a fast puck hisses past, and the table breathes: its fan runs while the match does and dies when the minute is up.
// Short clacks made on the fly (no sound files): a mallet hit, a rail bounce, the puck
// landing, a goal (slot thunk and the goal light's buzzer), and a quiet room tone under it all
// (fridge, neon sign, now and then a creak or a car). Everything runs through one volume knob. Louder for harder hits. No music. And the three across the table have
// voices: gibberish made from a buzz and two vowel filters, each pitched and paced to its
// character, from where they stand (left, across, right).

// his 16 Dec 00:36: "sounds are a bit too loud": everything at 0.55 of before (about 5 dB quieter);
// the volume setting still scales it all
const MIX = 0.55;

export function createAudio(cfg) {
  let ctx = null, master = null, noise = null, amb = null, roomTimer = 0, volTimer = 0;
  const last = { hit: -1, rail: -1, land: -1, goal: -1 }, banks = new Map(); // banks: puck -> how many since a hand touched it
  let fan = null, hiss = null, vc0 = 1, vs0 = 0, GG = null;
  const seatNote = [1, 1.122, 1.26, 0.944]; // every seat's goal buzzes its own note
  const at = (x, y) => (Number.isFinite(x) && Number.isFinite(y) ? Math.max(-0.7, Math.min(0.7, (x * vc0 - y * vs0) / 1.5)) : 0);
  function bus(pan) { if (!pan || !ctx.createStereoPanner) return master; const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(master); return p; }
  // At most MAX short sounds ring at once: each one files its end time here, and a new click
  // that finds the room full is dropped (goals, voices and the heartbeat always get in).
  const MAX = 14, ends = new Float64Array(32);
  let endAt = 0;
  function take(t, dur, always) {
    let n = 0;
    for (let i = 0; i < 32; i++) if (ends[i] > t) n++;
    if (n >= MAX && !always) return false;
    ends[endAt++ & 31] = t + dur;
    return true;
  }

  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC({ latencyHint: 'interactive' });
    master = ctx.createGain(); master.gain.value = cfg.volume * MIX;
    // a fast limiter after the volume knob so a pile-up of hits can't clip
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -10; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
    master.connect(lim); lim.connect(ctx.destination);
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    amb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
    const a = amb.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    startRoom(); startTable();
  }

  // ---- the room: a fridge hum and the OPEN sign's buzz in a 4 s seamless loop (every
  // frequency is a whole number of cycles in the loop), and now and then a creak or a car.
  function startRoom() {
    const sr = ctx.sampleRate, N = Math.floor(sr * 4), buf = ctx.createBuffer(2, N, sr);
    const L = buf.getChannelData(0), R = buf.getChannelData(1), TAU = Math.PI * 2;
    // neon flicker: a few smooth dips in the buzz, back to full by the loop's end
    const dips = [[0.9, 0.05], [2.35, 0.03], [2.5, 0.04], [3.3, 0.06]];
    for (let i = 0; i < N; i++) {
      const t = i / sr;
      // fridge (50 Hz mains: 100 and 150 are what small speakers can play), slow compressor wobble
      const wob = 1 + 0.1 * Math.sin(TAU * 0.5 * t);
      const hum = (0.5 * Math.sin(TAU * 50 * t) + 0.55 * Math.sin(TAU * 100 * t + 0.6) + 0.3 * Math.sin(TAU * 150 * t + 1.1) + 0.12 * Math.sin(TAU * 200 * t)) * wob;
      let neon = 0;
      for (let k = 1; k <= 14; k++) neon += Math.sin(TAU * 100 * k * t + k * 0.7) / Math.pow(k, 0.85);
      let fl = 1; for (const [c, w] of dips) fl *= 1 - 0.7 * Math.exp(-((t - c) * (t - c)) / (2 * w * w * 0.1));
      neon *= fl;
      L[i] = hum * 0.014 + neon * 0.002;
      R[i] = hum * 0.014 + neon * 0.0033;
    }
    // a few tiny crackles of the sign
    for (const c of [0.9, 2.4, 3.3]) { const i0 = Math.floor(c * sr); for (let j = 0; j < 160; j++) { const v = (Math.random() * 2 - 1) * 0.02 * (1 - j / 160); L[i0 + j] += v; R[i0 + j] += v; } }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const g = ctx.createGain(); g.gain.value = 1;
    src.connect(g); g.connect(master); src.start();
    const next = () => {
      roomTimer = setTimeout(() => {
        if (ctx && ctx.state === 'running') { if (Math.random() < 0.55) creak(ctx.currentTime + 0.05); else car(ctx.currentTime + 0.05); }
        next();
      }, 6000 + Math.random() * 9000);
    };
    next();
    // the volume setting also moves while the game is paused
    volTimer = setInterval(() => { if (master) master.gain.value = cfg.volume * MIX; }, 200);
  }
  // the table: the fan under it (a low rush and a hum) and the hiss of a puck going by. Both follow the game (voices())
  function startTable() {
    const src = ctx.createBufferSource(); src.buffer = amb; src.loop = true; const lp = ctx.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 420; lp.Q.value = 0.5; const g = ctx.createGain(); g.gain.value = 0; src.connect(lp); lp.connect(g); g.connect(master); src.start();
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 40; const og = ctx.createGain(); og.gain.value = 0; o.connect(og); og.connect(master); o.start(); fan = { g, lp, o, og, on: false };
    const h = ctx.createBufferSource(); h.buffer = amb; h.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 1.1; const hg = ctx.createGain(); hg.gain.value = 0; const pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null; h.connect(bp); bp.connect(hg); if (pn) { hg.connect(pn); pn.connect(master); } else hg.connect(master); h.start(); hiss = { g: hg.gain, f: bp.frequency, p: pn ? pn.pan : null };
  }
  function tableSound(G) {
    const t = ctx.currentTime, on = G.match.phase === 'play';
    if (on !== fan.on) { fan.on = on; const k = on ? 0.25 : 0.55; fan.g.gain.setTargetAtTime(on ? 0.013 : 0, t, k); fan.og.gain.setTargetAtTime(on ? 0.013 : 0, t, k); fan.o.frequency.setTargetAtTime(on ? 118 : 34, t, on ? 0.3 : 0.4); fan.lp.frequency.setTargetAtTime(on ? 520 : 160, t, on ? 0.3 : 0.4); }
    let v = 0, P0 = null; for (const P of G.pucks) { if (!P.active || P.dropT > 0) continue; const q = Math.hypot(P.vx || 0, P.vy || 0); if (q > v) { v = q; P0 = P; } }
    const k = Math.max(0, Math.min(1, (v - 2.6) / 4.6)); hiss.g.cancelScheduledValues(t); hiss.g.setTargetAtTime(0.075 * k * k, t, 0.02); hiss.g.setTargetAtTime(0, t + 0.12, 0.04); // (paused: it dies by itself)
    if (P0) { hiss.f.setTargetAtTime(1100 + 1900 * k, t, 0.03); if (hiss.p) hiss.p.setTargetAtTime(at(P0.x, P0.y), t, 0.02); }
  }
  function creak(t) {
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520 + Math.random() * 300; bp.Q.value = 7;
    const g = ctx.createGain(), len = 0.35 + Math.random() * 0.35, base = 120 + Math.random() * 90, dir = Math.random() < 0.5 ? -1 : 1;
    for (let k = 0; k < 14; k++) o.frequency.setValueAtTime(base * (1 + dir * 0.35 * k / 13) * (1 + 0.08 * (Math.random() * 2 - 1)), t + k * len / 14);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045, t + len * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + len);
    o.connect(bp); bp.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.02);
  }
  function car(t) {
    const dur = 3.2, dirn = Math.random() < 0.5 ? -1 : 1;
    const src = ctx.createBufferSource(); src.buffer = amb; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(260, t); lp.frequency.linearRampToValueAtTime(800, t + dur * 0.5); lp.frequency.linearRampToValueAtTime(240, t + dur);
    const eng = ctx.createOscillator(); eng.type = 'sawtooth';
    eng.frequency.setValueAtTime(58, t); eng.frequency.linearRampToValueAtTime(74, t + dur * 0.5); eng.frequency.linearRampToValueAtTime(52, t + dur);
    const elp = ctx.createBiquadFilter(); elp.type = 'lowpass'; elp.frequency.value = 220;
    const g = ctx.createGain(), eg = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + dur * 0.5); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    eg.gain.setValueAtTime(0.0001, t); eg.gain.linearRampToValueAtTime(0.03, t + dur * 0.5); eg.gain.linearRampToValueAtTime(0.0001, t + dur);
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    src.connect(lp); lp.connect(g); eng.connect(elp); elp.connect(eg);
    if (p) { p.pan.setValueAtTime(-0.8 * dirn, t); p.pan.linearRampToValueAtTime(0.8 * dirn, t + dur); g.connect(p); eg.connect(p); p.connect(master); } else { g.connect(master); eg.connect(master); }
    src.start(t); src.stop(t + dur + 0.05); eng.start(t); eng.stop(t + dur + 0.05);
  }

  function click(t, vol, freq, q, decay, tone, toneFreq, pan = 0) {
    if (!take(t, decay + 0.03, vol > 0.9)) return; const to = bus(pan);
    const src = ctx.createBufferSource(); src.buffer = noise;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + decay);
    src.connect(bp); bp.connect(g); g.connect(to);
    src.start(t); src.stop(t + decay + 0.02);
    if (tone > 0) {
      const o = ctx.createOscillator(); o.type = 'triangle';
      o.frequency.setValueAtTime(toneFreq, t); o.frequency.exponentialRampToValueAtTime(toneFreq * 0.55, t + decay);
      const og = ctx.createGain();
      og.gain.setValueAtTime(vol * tone, t); og.gain.exponentialRampToValueAtTime(0.0005, t + decay * 0.9);
      o.connect(og); og.connect(to); o.start(t); o.stop(t + decay + 0.02);
    }
  }

  // A mallet on a puck: plastic on plastic. A sharp tick, three ringing partials (a hard "tok"), a short body. What makes a
  // hard one hard is not loudness: the tick gets sharper and splits in two (the snap), the note drops, and a low thump the
  // table answers with comes in under it. No two alike: each is a few per cent off.
  function clack(t, s, pan) {
    const k = Math.min(1, s / 5), v = Math.min(1, 0.16 + k * 0.84), dec = 0.036 + 0.05 * k, off = 1 + (Math.random() - 0.5) * 0.09, hard = Math.max(0, (k - 0.5) * 2);
    if (!take(t, dec + 0.12, false)) return; const to = bus(pan);
    const tick = (t0, a, f, d) => { const src = ctx.createBufferSource(); src.buffer = noise; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.5; const g = ctx.createGain(); g.gain.setValueAtTime(a, t0); g.gain.exponentialRampToValueAtTime(0.0005, t0 + d); src.connect(bp); bp.connect(g); g.connect(to); src.start(t0, Math.random() * 0.15); src.stop(t0 + d + 0.01); };
    tick(t, v * 0.9, 3300 + 1500 * k, 0.024); if (hard > 0) tick(t + 0.007, v * 0.55 * hard, 5200, 0.016);
    for (const [f, a, d] of [[1760 - 240 * k, 0.46, dec], [2790 - 260 * k, 0.27, dec * 0.7], [4310, 0.1 * k, dec * 0.45]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * off, t); o.frequency.exponentialRampToValueAtTime(f * off * 0.86, t + d);
      const og = ctx.createGain(); og.gain.setValueAtTime(v * a, t); og.gain.exponentialRampToValueAtTime(0.0005, t + d); o.connect(og); og.connect(to); o.start(t); o.stop(t + d + 0.02);
    }
    const b = ctx.createOscillator(), bg = ctx.createGain(), bd = 0.06 + 0.09 * k; b.type = 'triangle'; b.frequency.setValueAtTime((250 - 90 * k) * off, t); b.frequency.exponentialRampToValueAtTime(110 - 45 * hard, t + bd); bg.gain.setValueAtTime(v * (0.34 + 0.62 * k), t); bg.gain.exponentialRampToValueAtTime(0.0005, t + bd); b.connect(bg); bg.connect(to); b.start(t); b.stop(t + bd + 0.02);
  }
  // a note or two: (frequency, start, length, level, kind), sliding to f2
  function note(t, f, len, vol, type = 'sine', f2 = f, to = master) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + len + 0.02); }
  // the rubber lip: a dull tunk; each bank after a hand's touch is a step up the scale, so a trick shot sings
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
  function rail(t, e, s) {
    const id = e.puck ? e.puck.id : -1, n = banks.get(id) || 0, pan = at(e.x, e.y), v = Math.min(0.8, 0.07 + s / 6.5), f = 392 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, n)] / 12); if (s > 0.5) banks.set(id, n + 1);
    let post = false; if (GG) for (const g of GG.arena.goals) { if (!g.open) continue; const dx = e.x - g.cx, dy = e.y - g.cy, u = dx * g.nx + dy * g.ny, w = Math.abs(-dx * g.ny + dy * g.nx); if (u > -0.1 && w > g.w / 2 - 0.02 && w < g.w / 2 + 0.06) post = true; }
    click(t, v * 0.85, 1250, 1.6, 0.05, 0, 0, pan); const to = bus(pan); note(t, f, 0.075 + 0.06 * Math.min(1, s / 4), v * 0.4, 'triangle', f * 0.94, to);
    if (post && s > 1) { note(t, 2093, 0.42, 0.085, 'sine', 2080, to); note(t, 3322, 0.3, 0.05, 'sine', 3300, to); } // the post rings: that close
  }

  // The goal light's buzzer: two blunt arcade "bzzt"s, a detuned pair of squares through a
  // low-pass, after the puck has dropped.
  function buzzer(t, k = 1, vol = 0.2) {
    take(t, 0.8, true);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 1.2;
    const g = ctx.createGain(); g.gain.value = 0.0001;
    lp.connect(g); g.connect(master);
    for (const [f, a] of [[196 * k, 0.5], [201.5 * k, 0.5]]) {
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.97, t + 0.75);
      const og = ctx.createGain(); og.gain.value = a; o.connect(og); og.connect(lp); o.start(t); o.stop(t + 0.8);
    }
    for (const t0 of [0.1, 0.42]) {
      g.gain.setValueAtTime(0.0001, t + t0); g.gain.linearRampToValueAtTime(vol, t + t0 + 0.01);
      g.gain.setValueAtTime(vol, t + t0 + 0.24); g.gain.linearRampToValueAtTime(0.0001, t + t0 + 0.27);
    }
  }

  function play(events) {
    if (!ctx || ctx.state !== 'running') return;
    master.gain.value = cfg.volume * MIX;
    const t = ctx.currentTime;
    for (const e of events) {
      const s = e.strength || 0;
      if (e.type === 'hit') {
        if (s < 0.08 || t - last.hit < 0.03) continue;
        last.hit = t; if (e.puck) banks.set(e.puck.id, 0); if (banks.size > 40) banks.clear();
        clack(t, s, at(e.x, e.y));
      } else if (e.type === 'rail') {
        if (s < 0.12 || t - last.rail < 0.03) continue;
        last.rail = t;
        rail(t, e, s);
      } else if (e.type === 'land') {
        click(t, 0.35, 2200, 2, 0.05, 0.3, 1100);
      } else if (e.type === 'goal') {
        if (t - last.goal < 0.2) continue;
        last.goal = t;
        // the puck dropping into the slot: a hollow thunk and a short rattle
        take(t, 0.45, true);
        const o = ctx.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(170, t + 0.05); o.frequency.exponentialRampToValueAtTime(55, t + 0.35);
        const og = ctx.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.44, t + 0.06); og.gain.exponentialRampToValueAtTime(0.0005, t + 0.4);
        o.connect(og); og.connect(master); o.start(t); o.stop(t + 0.45);
        // it rolls away down the chute
        const p = at(e.goal ? e.goal.cx : 0, e.goal ? e.goal.cy : 0); for (const [d, v, f] of [[0.12, 0.34, 900], [0.2, 0.22, 1100], [0.27, 0.15, 820], [0.35, 0.1, 980], [0.45, 0.06, 760]]) click(t + d, v, f, 1.5, 0.1, 0, 0, p);
        if (e.own) { for (const [d, f, l] of [[0.12, 233, 0.2], [0.36, 220, 0.2], [0.6, 208, 0.55]]) note(t + d, f, l, 0.17, 'triangle', f * 0.94); } // wah, wah, waaah
        else { buzzer(t, seatNote[e.against] || 1, 0.17); if (e.revenge || e.run >= 3) for (const [d, f] of [[0.72, 523], [0.8, 659], [0.88, 784]]) note(t + d, f, 0.16, 0.085, 'square'); }
      } else if (e.type === 'count') { const n = e.n; note(t, n <= 3 ? 988 : 659, n <= 3 ? 0.13 : 0.06, n <= 3 ? 0.1 : 0.05, 'triangle'); } // the clock, quiet; the last three a step up
      else if (e.type === 'golden') { for (const [d, f] of [[0, 587], [0.16, 880]]) note(t + d, f, 0.34, 0.12, 'triangle'); }
      else if (e.type === 'bottle') { const p = 0; click(t, 0.4, 3900, 2.5, 0.05, 0, 0, p); for (const f of [2637, 3520, 4186]) note(t, f * (0.97 + Math.random() * 0.06), 0.22, 0.05); if (e.to < 0) for (let q = 0; q < 6; q++) click(t + 0.3 + Math.random() * 0.12, 0.2, 3000 + Math.random() * 4000, 3, 0.07, 0, 0, p); else note(t + (e.fly || 0.5), 1976, 0.12, 0.08); }
    }
  }

  // ---- voices
  const VOICE = { twitch: { f0: 300, syl: 0.065, wob: 0.12 }, dom: { f0: 92, syl: 0.14, wob: 0.05 }, fancy: { f0: 175, syl: 0.1, wob: 0.08 }, hoodie: { f0: 215, syl: 0.085, wob: 0.1 } };
  const VOWELS = [[730, 1090], [570, 840], [300, 870], [270, 2290], [530, 1840], [660, 1720]]; // a o u i e ae
  const lastVoice = new Map();
  // mood: 'yay' (rising), 'ugh' (falling, short), 'no' (long, sliding down), 'hup' (one bark)
  function say(who, mood, pan, when = 0) {
    const V = VOICE[who]; if (!V) return;
    const t0 = ctx.currentTime + when;
    take(t0, 0.9, true);
    if (t0 - (lastVoice.get(who) ?? -9) < 0.5) return;
    lastVoice.set(who, t0);
    const n = mood === 'hup' ? 1 : mood === 'ha' ? 4 : mood === 'ugh' ? 2 : mood === 'no' ? 3 : 3 + Math.floor(Math.random() * 2);
    const syl = V.syl * (mood === 'no' ? 1.8 : mood === 'ha' ? 1.25 : 1);
    const src = ctx.createOscillator(); src.type = 'sawtooth';
    const out = ctx.createGain(); out.gain.value = 0;
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter();
    f1.type = f2.type = 'bandpass'; f1.Q.value = 7; f2.Q.value = 9;
    const g1 = ctx.createGain(), g2 = ctx.createGain(); g1.gain.value = 1; g2.gain.value = 0.55;
    src.connect(f1); src.connect(f2); f1.connect(g1); f2.connect(g2); g1.connect(out); g2.connect(out);
    if (p) { p.pan.value = pan; out.connect(p); p.connect(master); } else out.connect(master);
    const vol = mood === 'hup' ? 0.26 : mood === 'ha' ? 0.3 : 0.4;
    for (let k = 0; k < n; k++) {
      const t = t0 + k * syl, v = VOWELS[mood === 'ha' ? 0 : Math.floor(Math.random() * VOWELS.length)], u = n > 1 ? k / (n - 1) : 0;
      const shape = mood === 'yay' ? 1 + 0.45 * u : mood === 'ugh' ? 1.1 - 0.35 * u : mood === 'no' ? 1.25 - 0.6 * u : mood === 'ha' ? 1.2 - 0.3 * u : 1.15;
      const f = V.f0 * shape * (1 + V.wob * (Math.random() * 2 - 1));
      src.frequency.setValueAtTime(f, t); src.frequency.linearRampToValueAtTime(f * (mood === 'no' ? 0.85 : 1.06), t + syl * 0.9);
      f1.frequency.setValueAtTime(v[0], t); f2.frequency.setValueAtTime(v[1], t);
      out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(vol, t + syl * 0.18); out.gain.linearRampToValueAtTime(vol * 0.7, t + syl * 0.7); out.gain.linearRampToValueAtTime(0.0001, t + syl * 0.97);
    }
    src.start(t0); src.stop(t0 + n * syl + 0.05);
  }
  // who says what, from the game's events: a goal makes the scorer cheer and the one scored on
  // groan; a knockout gets a long "nooo"; a winner cheers; a big strike now and then gets a bark
  // viewer: whose screen this is (online). Nobody hears their own voice, and the pan is from their seat.
  function voices(G, events, viewer = 0) {
    if (!ctx || ctx.state !== 'running') return;
    const va = G.players[viewer] && Number.isFinite(G.players[viewer].ang) ? -Math.PI / 2 - G.players[viewer].ang : 0, vc = Math.cos(va), vs = Math.sin(va);
    GG = G; vc0 = vc; vs0 = vs; tableSound(G);
    const panOf = (i) => { const g = G.arena.goals[i], x = g.cx * vc - g.cy * vs; return Math.max(-0.8, Math.min(0.8, x / 1.3)); };
    const who = (i) => (i !== viewer && G.players[i] ? G.players[i].who : null);
    for (const e of events) {
      if (e.type === 'goal' && e.against >= 0) {
        const out = !G.players[e.against].alive;
        if (who(e.against)) say(who(e.against), out ? 'no' : 'ugh', panOf(e.against), 0.15);
        if (e.scorer >= 0 && e.scorer !== e.against && who(e.scorer)) say(who(e.scorer), 'yay', panOf(e.scorer), 0.3);
        if (e.own) for (let i = 0; i < G.players.length; i++) if (i !== e.against && who(i) && Math.random() < 0.7) say(who(i), 'ha', panOf(i), 0.35 + Math.random() * 0.2); // an own goal: everybody else has a laugh
      } else if (e.type === 'rail' && e.strength > 1.6 && e.puck && who(e.puck.lastHitBy)) { // off the post: the one who shot it can't believe it
        for (const g of G.arena.goals) { if (!g.open || g.owner === e.puck.lastHitBy) continue; const dx = e.x - g.cx, dy = e.y - g.cy, u = dx * g.nx + dy * g.ny, w = Math.abs(-dx * g.ny + dy * g.nx); if (u > -0.1 && w > g.w / 2 - 0.02 && w < g.w / 2 + 0.06) { say(who(e.puck.lastHitBy), 'ugh', panOf(e.puck.lastHitBy), 0.1); break; } }
      } else if (e.type === 'hit' && who(e.mallet) && e.strength > 2.4 && Math.random() < 0.35) {
        say(who(e.mallet), 'hup', panOf(e.mallet));
      }
    }
    // the last ten seconds of the minute: a quiet heartbeat under the play, quicker in the last five
    const left = G.match.endsAt != null ? G.match.endsAt - G.t : 99;
    if (G.match.phase === 'play' && left <= 10) {
      const t = ctx.currentTime, gap = left <= 5 ? 0.5 : 0.8;
      if (!G._beatAt || t >= G._beatAt) {
        G._beatAt = t + gap; take(t, 0.3, true);
        for (const [d, f, v] of [[0, 62, 0.32], [0.16, 55, 0.22]]) {
          const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f, t + d); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + d + 0.12);
          const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(v, t + d + 0.015); g.gain.exponentialRampToValueAtTime(0.0005, t + d + 0.14);
          o.connect(g); g.connect(master); o.start(t + d); o.stop(t + d + 0.16);
        }
      }
    }
    if (G.match.phase === 'end' && !G._cheered) { G._cheered = true; { const t = ctx.currentTime; for (const [f, a] of [[277, 0.09], [349, 0.08], [415, 0.07]]) { note(t, f, 0.9, a, 'sawtooth', f * 0.985); } } /* the horn */ if (who(G.match.winner)) say(who(G.match.winner), 'yay', panOf(G.match.winner), 0.6); }
  }

  function stop() { clearTimeout(roomTimer); clearInterval(volTimer); banks.clear(); GG = null; if (ctx) { ctx.close().catch(() => {}); ctx = null; fan = hiss = null; } } // everything it started ends with it
  return { start, play, voices, stop, _room: { creak: (t) => creak(t), car: (t) => car(t) }, get running() { return !!ctx && ctx.state === 'running'; } };
}
