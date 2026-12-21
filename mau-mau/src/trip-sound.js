// The drunk-high round's sound (21 Dec; his 19:15 "I like how it interacts with the music, the sound that music is changing into"): the chain
// the radio and the whole mix go through on his own screen (built by audio.js, driven by src/view/tipsy.js through audio.setTrip), and the
// made one-shots (a heartbeat, the flatline, the ambulance, the whoomp, the thud, the radio sweeping backwards). Web Audio only, nothing loaded.

// the radio's part: in -> bass shelf -> low-pass -> high-pass (the hangover's tinny) -> wobble delay (its time swung by a slow LFO: the pitch
// wobbles, and sags when the LFO is pushed) -> gate -> out; an echo send; and a loop (the last half second held round and round: the dream black)
export function radioTrip(ctx, input, out) {
  const N = {};
  N.shelf = ctx.createBiquadFilter(); N.shelf.type = 'lowshelf'; N.shelf.frequency.value = 220; N.shelf.gain.value = 0;
  N.lp = ctx.createBiquadFilter(); N.lp.type = 'lowpass'; N.lp.frequency.value = 20000; N.lp.Q.value = 0.6;
  N.hp = ctx.createBiquadFilter(); N.hp.type = 'highpass'; N.hp.frequency.value = 10; N.hp.Q.value = 0.6;
  N.wob = ctx.createDelay(0.5); N.wob.delayTime.value = 0.012;
  N.lfo = ctx.createOscillator(); N.lfo.frequency.value = 0.18; N.lfoAmt = ctx.createGain(); N.lfoAmt.gain.value = 0; N.lfo.connect(N.lfoAmt); N.lfoAmt.connect(N.wob.delayTime); N.lfo.start();
  N.sag = ctx.createConstantSource ? ctx.createConstantSource() : null; if (N.sag) { N.sag.offset.value = 0; N.sag.connect(N.wob.delayTime); N.sag.start(); }
  N.gate = ctx.createGain(); N.gate.gain.value = 1;
  input.connect(N.shelf); N.shelf.connect(N.lp); N.lp.connect(N.hp); N.hp.connect(N.wob); N.wob.connect(N.gate); N.gate.connect(out);
  N.echo = ctx.createDelay(1); N.echo.delayTime.value = 0.36; N.echoFb = ctx.createGain(); N.echoFb.gain.value = 0; N.echoWet = ctx.createGain(); N.echoWet.gain.value = 0;
  N.wob.connect(N.echo); N.echo.connect(N.echoFb); N.echoFb.connect(N.echo); N.echo.connect(N.echoWet); N.echoWet.connect(out);
  N.loopIn = ctx.createGain(); N.loopIn.gain.value = 0; N.loop = ctx.createDelay(1); N.loop.delayTime.value = 0.5; N.loopFb = ctx.createGain(); N.loopFb.gain.value = 0; N.loopOut = ctx.createGain(); N.loopOut.gain.value = 0;
  N.loopLp = ctx.createBiquadFilter(); N.loopLp.type = 'lowpass'; N.loopLp.frequency.value = 900;
  N.lp.connect(N.loopIn); N.loopIn.connect(N.loop); N.loop.connect(N.loopFb); N.loopFb.connect(N.loop); N.loop.connect(N.loopLp); N.loopLp.connect(N.loopOut); N.loopOut.connect(out);
  return N;
}
// the dream loop: the last half second of the radio held, the radio itself gone; off: back as it was
export function dreamLoop(ctx, N, on) {
  if (!N) return; const t = ctx.currentTime;
  try {
    if (on) { N.loopIn.gain.setValueAtTime(1, t); N.loopIn.gain.setValueAtTime(0, t + 0.5); N.loopFb.gain.setValueAtTime(0.97, t + 0.5); N.loopOut.gain.setTargetAtTime(0.9, t + 0.45, 0.05); N.gate.gain.setTargetAtTime(0.0001, t + 0.45, 0.05); }
    else { N.loopIn.gain.setValueAtTime(0, t); N.loopFb.gain.setTargetAtTime(0, t, 0.2); N.loopOut.gain.setTargetAtTime(0, t, 0.3); N.gate.gain.setTargetAtTime(1, t + 0.2, 0.6); }
  } catch (e) { /* ignore */ }
}
// set every knob of the trip, smoothed (p: what tipsy.js asks; see audio.js setTrip)
export function applyRadioTrip(ctx, N, p) {
  if (!N) return; const t = ctx.currentTime, k = 0.35;
  try {
    N.shelf.gain.setTargetAtTime(p.bass || 0, t, k);
    N.lp.frequency.setTargetAtTime(Math.max(200, p.radioLP || 20000), t, k);
    N.hp.frequency.setTargetAtTime(Math.max(10, p.tinny ? 10 + 900 * p.tinny : 10), t, k);
    N.lfo.frequency.setTargetAtTime(p.wobHz || 0.18, t, k);
    N.lfoAmt.gain.setTargetAtTime(0.0055 * (p.wob || 0), t, k);   // (5 ms of swing at 0.2 Hz: a slow pitch wobble of about half a semitone)
    if (N.sag) N.sag.offset.setTargetAtTime(0.06 * (p.sag || 0), t, 0.5);   // (the pitch sags while the delay grows, comes back as it shrinks)
    N.echoFb.gain.setTargetAtTime(0.55 * (p.echo || 0), t, k); N.echoWet.gain.setTargetAtTime(0.6 * (p.echo || 0), t, k);
  } catch (e) { /* ignore */ }
}
// the one-shots, into `out` at time `at`
export function tripShot(ctx, out, name, o = {}) {
  const t = Math.max(ctx.currentTime, o.at || 0) + 0.01, g = o.gain ?? 1;
  const env = (node, peak, a, d, t0 = t) => { const G = ctx.createGain(); G.gain.setValueAtTime(0.0001, t0); G.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * g), t0 + a); G.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); node.connect(G); G.connect(out); return G; };
  const osc = (type, f, t0, t1) => { const O = ctx.createOscillator(); O.type = type; O.frequency.setValueAtTime(f, t0); O.start(t0); O.stop(t1); return O; };
  const noise = (dur) => { const n = Math.ceil(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; return s; };
  switch (name) {
    case 'heart': {   // lub-dub, low and felt more than heard
      for (const [dt, f, pk] of [[0, 62, 0.9], [0.22, 54, 0.6]]) { const O = osc('sine', f, t + dt, t + dt + 0.3); O.frequency.exponentialRampToValueAtTime(f * 0.6, t + dt + 0.2); env(O, pk, 0.012, 0.2, t + dt); }
      return 0.6;
    }
    case 'thud': { const O = osc('sine', 90, t, t + 0.6); O.frequency.exponentialRampToValueAtTime(35, t + 0.4); env(O, 1, 0.005, 0.5); const N = noise(0.2), F = ctx.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = 300; N.connect(F); env(F, 0.6, 0.003, 0.15); N.start(t); return 0.6; }
    case 'whoomp': { const O = osc('sine', 140, t, t + 1.4); O.frequency.exponentialRampToValueAtTime(38, t + 1.1); env(O, 0.9, 0.25, 1.0); const N = noise(1.4), F = ctx.createBiquadFilter(); F.type = 'lowpass'; F.frequency.setValueAtTime(200, t); F.frequency.exponentialRampToValueAtTime(1800, t + 0.3); F.frequency.exponentialRampToValueAtTime(120, t + 1.2); N.connect(F); env(F, 0.35, 0.3, 0.9); N.start(t); return 1.4; }
    case 'sweep': {   // the radio sweeping backwards: a swell that rises into a cut (a reversed attack), a filter dragged down
      const N = noise(1.2), F = ctx.createBiquadFilter(); F.type = 'bandpass'; F.Q.value = 2; F.frequency.setValueAtTime(3500, t); F.frequency.exponentialRampToValueAtTime(250, t + 1.0); N.connect(F);
      const G = ctx.createGain(); G.gain.setValueAtTime(0.0001, t); G.gain.exponentialRampToValueAtTime(0.5 * g, t + 0.95); G.gain.setValueAtTime(0.0001, t + 1.0); F.connect(G); G.connect(out); N.start(t); N.stop(t + 1.2);
      const O = osc('sawtooth', 900, t, t + 1.0); O.frequency.exponentialRampToValueAtTime(120, t + 1.0); const OF = ctx.createBiquadFilter(); OF.type = 'lowpass'; OF.frequency.value = 1200; O.connect(OF);
      const G2 = ctx.createGain(); G2.gain.setValueAtTime(0.0001, t); G2.gain.exponentialRampToValueAtTime(0.12 * g, t + 0.95); G2.gain.setValueAtTime(0.0001, t + 1.0); OF.connect(G2); G2.connect(out); return 1.2;
    }
    case 'flatline': {   // the monitor: three beeps, then the long one
      for (const dt of [0, 0.9, 1.8]) env(osc('sine', 1000, t + dt, t + dt + 0.2), 0.32, 0.005, 0.15, t + dt);
      const O = osc('sine', 1000, t + 2.7, t + 7), G = ctx.createGain(); G.gain.setValueAtTime(0.0001, t + 2.7); G.gain.exponentialRampToValueAtTime(0.3 * g, t + 2.72); G.gain.setValueAtTime(0.3 * g, t + 6.5); G.gain.exponentialRampToValueAtTime(0.0001, t + 7); O.connect(G); G.connect(out); return 7;
    }
    case 'siren': {   // the ambulance: a two-tone wail coming closer, then going
      const dur = o.dur || 9, O = osc('triangle', 700, t, t + dur), L = osc('square', 0.55, t, t + dur), LA = ctx.createGain(); LA.gain.value = 180; L.connect(LA); LA.connect(O.frequency);
      const F = ctx.createBiquadFilter(); F.type = 'lowpass'; F.frequency.setValueAtTime(600, t); F.frequency.linearRampToValueAtTime(2600, t + dur * 0.55); F.frequency.linearRampToValueAtTime(700, t + dur); O.connect(F);
      const G = ctx.createGain(); G.gain.setValueAtTime(0.0001, t); G.gain.exponentialRampToValueAtTime(0.22 * g, t + dur * 0.55); G.gain.exponentialRampToValueAtTime(0.0001, t + dur); F.connect(G);
      let tail = G; if (o.pan && ctx.createStereoPanner) { const P = ctx.createStereoPanner(); P.pan.value = o.pan; G.connect(P); tail = P; } tail.connect(out); return dur;
    }
    case 'breath': {   // a slow breath in (the wild layer's breathing)
      const N = noise(2.4), F = ctx.createBiquadFilter(); F.type = 'bandpass'; F.Q.value = 0.8; F.frequency.setValueAtTime(500, t); F.frequency.linearRampToValueAtTime(1300, t + 2); N.connect(F); env(F, 0.12, 1.2, 1.1); N.start(t); return 2.4;
    }
    default: return 0;
  }
}
