// What is heard: only recordings that are here already, all CC0 (sound/ride/CREDITS.md, sound/bilijar): the cord is a billiard ball's click, the lever a ball's knock on the cushion and a chain,
// the trip and the melting the wind of the ride, low. The cloth itself makes no sound: no recording here fits it. Nothing is made up here; nothing sounds in the dark while nothing moves.
export function sounds(kit) {
  const S = () => kit.snd(), at = { x: kit.room.x, z: kit.room.z }, BUF = new Map(), A = () => { const s = S(); return s && s.on ? s.ctx() : null; };
  const URLS = { chain: new URL('../../sound/ride/chain.mp3', import.meta.url), wind: new URL('../../sound/ride/wind.mp3', import.meta.url), knock: new URL('../../sound/bilijar/rail_1.mp3', import.meta.url), tick: new URL('../../sound/bilijar/ball_1.mp3', import.meta.url) };
  const get = (n) => { let q = BUF.get(n); if (!q) { const a = A(); if (!a) return Promise.resolve(null); q = fetch(URLS[n]).then((r) => r.arrayBuffer()).then((b) => a.decodeAudioData(b)).then((buf) => { const d = buf.getChannelData(0); let s = 0; for (let i = 0; i < d.length; i += 7) s += d[i] * d[i]; return { buf, rms: Math.sqrt(s / (d.length / 7)) || 1e-3 }; }).catch(() => null); BUF.set(n, q); } return q; };
  const play = (n, dB, { rate = 1, x = at.x, z = at.z, from = 0, dur = 0, lp = 0 } = {}) => { const a = A(); if (!a) return; const t0 = a.currentTime; get(n).then((q) => { if (!q || a.currentTime - t0 > 1) return; const s = a.createBufferSource(), g = a.createGain(), T = a.currentTime, D = dur || q.buf.duration / rate; s.buffer = q.buf; s.playbackRate.value = rate; const v = Math.min(5, 10 ** (dB / 20) / q.rms); g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(v, T + Math.min(0.05, D * 0.2)); g.gain.setValueAtTime(v, T + D * 0.6); g.gain.linearRampToValueAtTime(0.0001, T + D); let o = s; if (lp) { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); o = f; } o.connect(g); g.connect(S().spot(x, z, 4)); s.start(T, from); s.stop(T + D + 0.05); }); };
  let loop = null, wasK = null, zapAt = -9;
  return {
    cord() { play('tick', -28, { rate: 0.7 }); play('knock', -26, { rate: 0.5 }); }, lever() { play('knock', -30, { rate: 0.62 }); play('chain', -40, { rate: 0.7, from: 1, dur: 0.7, lp: 1400 }); }, pin() { play('tick', -36, { rate: 1.6 }); },
    // a world blown up: the cushion's knock, very low and long; the Sun: lower, with the ride's wind under it
    boom(big) { play('knock', big ? -19 : -24, { rate: big ? 0.22 : 0.34, lp: 700 }); if (big) play('wind', -27, { rate: 0.35, dur: 5, lp: 500 }); },
    // a laser burning, anybody's: the ride's wind, short and high, over and over while it lasts
    zap(t) { if (t - zapAt < 0.22 && t >= zapAt) return; zapAt = t; play('wind', -33, { rate: 2.8, dur: 0.34, from: 1, lp: 2600 }); },
    // the guessing game: he locks, the last ten seconds, the answer
    lock() { play('knock', -30, { rate: 0.9 }); }, tick(n) { play('tick', n > 3 ? -40 : -35, { rate: n > 3 ? 1.15 : 1.35 }); }, answer() { play('knock', -33, { rate: 0.55 }); },
    frame(dt, { k, s, v }) {
      const moving = wasK != null && Math.abs(k - wasK) > 1e-5; wasK = k;
      const a = A(); if (!a) return; const want = Math.min(1, Math.abs(v) * 2.4 + (moving ? 0.5 : 0)); if (!loop && want > 0.02) { loop = { g: null }; get('wind').then((q) => { if (!q || !loop) return; const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); n.buffer = q.buf; n.loop = true; n.playbackRate.value = 0.45; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; n.connect(f); f.connect(g); g.connect(S().out); n.start(); loop.g = g; loop.f = f; loop.n = n; loop.k = 10 ** (-33 / 20) / q.rms; }); }
      if (loop && loop.g) { loop.g.gain.setTargetAtTime(want * loop.k, a.currentTime, 0.35); loop.f.frequency.setTargetAtTime(240 + 420 * want, a.currentTime, 0.4); loop.n.playbackRate.setTargetAtTime(0.4 + 0.25 * want + 0.02 * s, a.currentTime, 0.5); }
    },
    off() { if (loop && loop.n) { try { loop.n.stop(); } catch { /* not begun */ } } loop = null; wasK = null; },
  };
}
