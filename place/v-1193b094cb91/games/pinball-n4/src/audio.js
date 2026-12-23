// All sound is made here: each world has its own material and its own band. The two worlds play the same tune at once;
// the ball decides which one is in front.
export function createAudio() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)(), SR = ctx.sampleRate;
  const master = ctx.createGain(), comp = ctx.createDynamicsCompressor(), lim = ctx.createGain(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; lim.gain.value = 0.8; master.connect(comp); comp.connect(lim); lim.connect(ctx.destination);
  const nb = ctx.createBuffer(1, SR * 2, SR); { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const ir = ctx.createBuffer(2, SR * 1.6, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
  const verb = ctx.createConvolver(); verb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.22; verb.connect(wet); wet.connect(master);
  const sfx = ctx.createGain(); sfx.gain.value = 0.9; sfx.connect(master); sfx.connect(verb);
  const pan = (x) => { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, (x || 0) / 13)); p.connect(sfx); return p; };
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  function tone(dest, t, f0, f1, dur, vol, type = 'sine', att = 0.002) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + dur); env(g, t, att, vol, dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + att + 0.03); }
  function noise(dest, t, dur, vol, f0, q = 1, type = 'bandpass', f1 = f0, att = 0.001) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nb; s.loop = true; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); f.Q.value = q; env(g, t, att, vol, dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + dur + att + 0.03); }
  const hit = [ // what each world is made of
    (d, t, v) => { tone(d, t, 170, 62, 0.13, 0.55 * v); noise(d, t, 0.05, 0.5 * v, 900, 0.8); noise(d, t + 0.01, 0.16, 0.12 * v, 3200, 0.7); },
    (d, t, v) => { tone(d, t, 130 + 90 * v, 300 + 220 * v, 0.16, 0.5 * v, 'sine'); tone(d, t, 300, 120, 0.1, 0.22 * v, 'triangle'); noise(d, t, 0.03, 0.18 * v, 500, 1); },
    (d, t, v) => { tone(d, t, 420, 190, 0.07, 0.45 * v, 'triangle'); noise(d, t, 0.03, 0.4 * v, 1700, 2.5); tone(d, t + 0.03, 260, 520, 0.09, 0.12 * v); },
    (d, t, v) => { for (const [f, a, l] of [[523, 0.2, 0.5], [1318, 0.14, 0.4], [2217, 0.08, 0.28]]) tone(d, t, f, f * 0.995, l * (0.4 + v * 0.6), a * v); noise(d, t, 0.02, 0.35 * v, 3800, 1.4); tone(d, t, 140, 90, 0.07, 0.35 * v); },
    (d, t, v) => { for (const [f, a, l] of [[659, 0.2, 0.6], [988, 0.12, 0.5], [1976, 0.05, 0.35]]) tone(d, t, f * 0.86, f, l * (0.4 + v * 0.6), a * v, 'sine', 0.004); noise(d, t, 0.04, 0.2 * v, 2200, 1); },
    (d, t, v) => { noise(d, t, 0.06, 0.55 * v, 1300, 0.7); tone(d, t, 200, 110, 0.06, 0.3 * v); },
  ];
  const last = {}; const gate = (k, s) => { const t = ctx.currentTime; if (t - (last[k] ?? -9) < s) return false; last[k] = t; return true; };
  const SC = [0, 3, 5, 7, 10], mf = (n) => 440 * 2 ** ((n - 69) / 12);
  function play(e, S) {
    if (ctx.state !== 'running') return; if (e.w === 6) e = { ...e, w: 0 }; const t = ctx.currentTime + 0.001, d = pan(e.x), v = Math.min(1, (e.v ?? 8) / 20);
    switch (e.type) {
      case 'flip': noise(d, t, 0.035, 0.5, 1900, 1); tone(d, t, 210, 70, 0.07, 0.6, 'triangle'); break;
      case 'unflip': noise(d, t, 0.03, 0.16, 1100, 1); break;
      case 'shot': tone(d, t, 120, 42, 0.16, 0.9); noise(d, t, 0.05, 0.5, 700, 0.7); noise(d, t, 0.22, 0.14, 1200, 0.8, 'bandpass', 4200, 0.03); break;
      case 'wall': if (e.w < 0) { if (gate('rail', 0.05)) { tone(d, t, 240, 110, 0.06, 0.4 * v); noise(d, t, 0.03, 0.35 * v, 1500, 1); } } else if (gate('h' + e.w, 0.035)) hit[e.w](d, t, 0.25 + v * 0.75); break;
      case 'bump': hit[e.w](d, t, 0.6 + v * 0.4); tone(d, t, mf(57 + SC[(S.threads * 2) % 5]), mf(57 + SC[(S.threads * 2) % 5]), 0.16, 0.2, 'triangle'); break;
      case 'arm': case 'gear': if (gate('g', 0.05)) hit[3](d, t, 0.5 + v * 0.5); break;
      case 'pop': noise(d, t, 0.12, 0.5, [2600, 900, 1500, 4200, 5200, 1000][e.w], 1.2); if (e.w === 1) tone(d, t, 300, 1100, 0.07, 0.4); else tone(d, t, mf(76 + SC[Math.floor(Math.random() * 5)]), mf(76), 0.18, 0.12); break;
      case 'cross': { const n = Math.min(9, e.n), f = mf(64 + SC[n % 5] + 12 * Math.floor(n / 5)); tone(d, t, f * 0.75, f, 0.22, 0.13, 'sine', 0.012); noise(d, t, 0.2, 0.16, 500, 1.6, 'bandpass', 2600, 0.03); break; }
      case 'river': if (gate('r', 0.6)) noise(d, t, 0.7, 0.2, 500, 1.2, 'bandpass', 1900, 0.1); break;
      case 'tink': for (const f of [1900, 2650]) tone(d, t, f, f, 0.12, 0.13); noise(d, t, 0.03, 0.4, 3000, 2); break;
      case 'seedhit': tone(d, t, 95, 50, 0.16, 0.7); { const k = e.max - e.hp; for (const [i, s] of [0, 7, 12].entries()) tone(d, t + i * 0.02, mf(57 + k * 3 + s), mf(57 + k * 3 + s), 0.4, 0.18, 'triangle'); } break;
      case 'seed': tone(d, t, 82, 36, 0.5, 1); noise(d, t, 0.3, 0.45, 3400, 0.6, 'bandpass', 700); { const b = 57 + SC[(e.got - 1) % 5] + (e.got > 5 ? 12 : 0); [0, 7, 12, 15, 19].forEach((s, i) => { tone(d, t + i * 0.055, mf(b + s), mf(b + s), 0.9, 0.15, 'triangle'); tone(d, t + i * 0.055, mf(b + s + 12), mf(b + s + 12), 0.5, 0.05); }); } break;
      case 'guard': tone(d, t, 260, 520, 0.12, 0.45, 'triangle'); tone(d, t, 110, 55, 0.14, 0.7); break;
      case 'pin': tone(d, t, 330, 165, 0.18, 0.35); noise(d, t, 0.16, 0.3, 2400, 1, 'bandpass', 500); break;
      case 'unpin': tone(d, t, 165, 330, 0.14, 0.25); break;
      case 'cycle': tone(d, t, 400, 600, 0.06, 0.18); break;
      case 'nopin': noise(d, t, 0.03, 0.18, 700, 2); break;
      case 'serve': tone(d, t, 160, 420, 0.16, 0.35); noise(d, t, 0.12, 0.2, 900, 1); break;
      case 'shove': tone(d, t, 90, 170, 0.12, 0.6); break;
      case 'lost': tone(d, t, 220, 36, 0.8, 0.8, 'triangle'); noise(d, t, 0.6, 0.4, 1200, 0.7, 'lowpass', 90); duck(0.25, 1.2); break;
      case 'again': tone(d, t, 90, 300, 0.25, 0.6, 'triangle'); noise(d, t, 0.25, 0.25, 600, 1, 'bandpass', 2600, 0.05); break;
      case 'nest': tone(d, t, 190, 70, 0.16, 0.5); noise(d, t, 0.12, 0.2, 500, 1); break;
      case 'over': [0, -4, -9, -12].forEach((s, i) => tone(d, t + 0.35 + i * 0.22, mf(57 + s), mf(57 + s), 0.7, 0.3, 'triangle')); break;
      case 'burst': duck(0.1, 1.5); noise(d, t, 1.1, 0.5, 200, 0.8, 'bandpass', 3800, 0.55); tone(d, t, 45, 160, 0.55, 0.5, 'sine', 0.3); { const u = t + 0.6; tone(d, u, 110, 26, 1.5, 1.3); noise(d, u, 0.9, 0.9, 1600, 0.5, 'lowpass', 60); [0, 7, 12, 16, 19, 24].forEach((s, i) => { tone(d, u + 0.05 + i * 0.05, mf(50 + s), mf(50 + s), 2.2, 0.16, 'sawtooth', 0.02); }); } break;
    }
  }
  // --- the band
  const mus = ctx.createGain(); mus.gain.value = 0.5; mus.connect(master); const bus = [0, 1].map(() => { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0; g.connect(f); f.connect(mus); f.connect(verb); return { g, f }; });
  function duck(v, s) { const t = ctx.currentTime; mus.gain.cancelScheduledValues(t); mus.gain.setValueAtTime(0.5 * v, t); mus.gain.linearRampToValueAtTime(0.5, t + s); }
  const chord = [[45, 60, 64, 67], [41, 57, 60, 64], [48, 60, 64, 67], [43, 59, 62, 67]]; // Am F C G, the tune both worlds share
  function kick(d, t, v) { tone(d, t, 140, 42, 0.16, v); } function hat(d, t, v, f = 8000) { noise(d, t, 0.035, v, f, 0.8, 'highpass'); } function pl(d, t, n, len, v, type, cut) { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = type; o.frequency.value = mf(n); f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.3), t + len); f.Q.value = 2; env(g, t, 0.005, v, len); o.connect(f); f.connect(g); g.connect(d); o.start(t); o.stop(t + len + 0.05); }
  const band = [
    (d, t, i, c, sd) => { if (i % 4 === 0) kick(d, t, 0.7); if (i % 8 === 4) noise(d, t, 0.12, 0.3, 1700, 0.7); if (i % 2 === 0) pl(d, t, c[0], sd * 1.6, 0.36, 'triangle', 900); if ([0, 3, 6, 10, 12].includes(i)) pl(d, t, c[1 + (i % 3)] + 12, sd * 2.4, 0.15, 'triangle', 2600); if (i % 2) hat(d, t, 0.07); },
    (d, t, i, c, sd) => { if (i % 4 === 0) kick(d, t, 0.8); if (i % 4 === 2) hat(d, t, 0.16); const o = [0, 0, 12, 0, 0, 12, 0, 7][i % 8]; tone(d, t, mf(c[0] + o) * 0.92, mf(c[0] + o), sd * 0.9, 0.34, 'triangle'); if ([0, 3, 6, 8, 11, 14].includes(i)) { for (const n of c.slice(1)) pl(d, t, n + 12, sd * 0.8, 0.07, 'square', 1800); } },
    (d, t, i, c, sd) => { if (i % 8 === 0) kick(d, t, 0.6); if (i % 8 === 5) kick(d, t, 0.4); pl(d, t, c[1 + (i * 2 % 3)] + 12 + (i % 4 === 3 ? 12 : 0), sd * 3, 0.13, 'sine', 4000); if (i % 8 === 0) pl(d, t, c[0], sd * 7, 0.4, 'sine', 700); if (i % 3 === 0) hat(d, t, 0.07, 5000); },
    (d, t, i, c, sd) => { noise(d, t, 0.015, i % 4 === 0 ? 0.4 : 0.18, i % 2 ? 3400 : 2300, 6); if (i % 8 === 0) kick(d, t, 0.75); if (i % 4 === 0) pl(d, t, c[0] + (i % 8 ? 7 : 0), sd * 2, 0.36, 'sawtooth', 500); pl(d, t, c[1 + [0, 1, 2, 1][i % 4]] + 24, sd * 1.2, 0.07, 'triangle', 5000); },
    (d, t, i, c, sd) => { if (i === 0) for (const n of c.slice(1)) { pl(d, t, n, sd * 15, 0.1, 'sawtooth', 1100); pl(d, t, n + 12.06, sd * 15, 0.05, 'sawtooth', 1400); } if (i % 4 === 0) kick(d, t, 0.55); if (i % 2 === 0) pl(d, t, c[3 - (i / 2 % 3)] + 24, sd * 3, 0.09, 'sine', 6000); if (i % 8 === 4) noise(d, t, 0.2, 0.16, 5000, 0.6); if (i % 8 === 0) pl(d, t, c[0], sd * 6, 0.32, 'triangle', 700); },
    (d, t, i, c, sd) => { if (i % 8 === 0) pl(d, t, c[0], sd * 6, 0.3, 'triangle', 600); if (i === 4 || i === 10) pl(d, t, c[1 + (i % 3)] + 12, sd * 4, 0.16, 'triangle', 3000); if (i % 4 === 2) noise(d, t, 0.02, 0.2, 1500, 3); },
  ];
  let step = 0, next = 0, worlds = [0, 1], tempo = 112, musicOn = true, front = 0, vol = 0.8, mute = false;
  function tick() { if (ctx.state !== 'running') return; const now = ctx.currentTime; if (next < now) next = now + 0.04; while (next < now + 0.14) { const sd = 60 / tempo / 4, i = step % 16, c = chord[Math.floor(step / 16) % 4]; if (musicOn) for (let k = 0; k < 2; k++) band[worlds[k]](bus[k].g, next, i, c, sd); next += sd; step++; } }
  setInterval(tick, 40);
  // with every world on the table at once, the one under the ball plays
  function update(S, live) { // which world is in front; the pace climbs with the worlds and the chain
    const inW = S.ball.live && S.worldAt(S.ball.x, S.ball.y) === S.hand.w; front += ((inW ? 1 : 0) - front) * 0.12; const t = ctx.currentTime; { const o = S.burst ? S.burst.w : S.outer; worlds = [o === 6 ? S.pieAt(S.ball.x, S.ball.y) : o, S.hand.w]; } tempo = 108 + Math.min(30, S.n * 4) + S.threads * 1.2; const k = live ? 1 : 0.45;
    bus[0].g.gain.setTargetAtTime((0.85 - 0.6 * front) * k, t, 0.05); bus[1].g.gain.setTargetAtTime((0.12 + 0.8 * front) * k, t, 0.05); bus[0].f.frequency.setTargetAtTime(700 + 9000 * (1 - front), t, 0.05); bus[1].f.frequency.setTargetAtTime(500 + 10000 * front, t, 0.05); }
  const setV = () => master.gain.setTargetAtTime(mute ? 0 : vol, ctx.currentTime, 0.02); setV();
  return { ctx, play, update, resume: () => ctx.resume(), get vol() { return vol; }, get muted() { return mute; }, setVol(v) { vol = Math.max(0, Math.min(1, v)); mute = false; setV(); }, toggleMute() { mute = !mute; setV(); return mute; }, toggleMusic() { musicOn = !musicOn; return musicOn; } };
}
