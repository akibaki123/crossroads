// The ball heard: recordings the house has already (../../../sound/ride/wind.mp3, ../../../sound/bilijar/ball_2.mp3; their CREDITS.md), no sound made up. Quiet air while he is pulled out, lighter the further out he is, gone at once
// at the snap, and one click of ball on ball there. Only he hears it. Claude's pick: Akiman has not heard it yet.
const FILES = { wind: 'ride/wind', click: 'bilijar/ball_2' }, LOUD = { wind: 0.15, click: 0.3 };
export function ballSounds(get) {
  const buf = {}, L = Object.keys(FILES); let i = 0, busy = false, tries = 0, air = null; const on = () => { const s = get(); return s && s.on && s.ctx() ? s : null; };
  return {
    ahead() { const s = on(), f = L[i]; if (!s || !f || busy) return; busy = true; fetch(new URL(`../../../sound/${FILES[f]}.mp3`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + f); return r.arrayBuffer(); }).then((b) => s.ctx().decodeAudioData(b)).then((b) => { buf[f] = b; i++; tries = 0; }).catch((e) => { if (++tries > 2) { console.warn('kugla', e); i++; tries = 0; } }).then(() => { busy = false; }); },
    // k: how loud 0..1, u: how far through 0..1
    pull(k, u) { const s = on(); if (!s || !buf.wind) return; const A = s.ctx(), T = A.currentTime; if (!air) { const S = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(); S.buffer = buf.wind; S.loop = true; S.loopStart = 0.1; S.loopEnd = buf.wind.duration - 0.1; F.type = 'lowpass'; F.frequency.value = 300; g.gain.value = 0; S.connect(F); F.connect(g); g.connect(s.out); S.start(0, 0.1); air = { S, F, g }; } air.g.gain.setTargetAtTime(LOUD.wind * k, T, 0.08); air.F.frequency.setTargetAtTime(350 + 2600 * u, T, 0.1); air.S.playbackRate.setTargetAtTime(0.75 + 0.5 * u, T, 0.1); },
    stop() { if (!air) return; const { S, g } = air, A = get().ctx(), T = A.currentTime; air = null; g.gain.cancelScheduledValues(T); g.gain.setTargetAtTime(0, T, 0.02); S.stop(T + 0.15); S.onended = () => g.disconnect(); },
    snap() { const s = on(); if (!s || !buf.click) return; const A = s.ctx(), S = A.createBufferSource(), g = A.createGain(); S.buffer = buf.click; S.playbackRate.value = 0.8; g.gain.value = LOUD.click; S.connect(g); g.connect(s.out); S.start(); },
  };
}
