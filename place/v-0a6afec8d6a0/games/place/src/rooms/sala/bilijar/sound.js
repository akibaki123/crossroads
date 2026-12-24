// The billiard table heard: recordings only (../../../sound/bilijar, CREDITS.md), a few takes of each, never the same twice running, as loud and as bright as the hit was hard. A take that isn't there yet: silence.
// Claude's pick: Akiman has not heard them yet.
const TAKES = { ball: 5, cue: 4, rail: 3, pot: 4, break: 1 }, NEAR = { ball: 2, cue: 1.6, rail: 1.8, pot: 2, break: 2.6 };
export const FILES = Object.entries(TAKES).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => `${k}_${i + 1}`));
// how loud (gain) and how much of the high end is left (Hz) for a hit of so many m/s
export const loud = (k, v) => { const u = k === 'pot' ? 0.45 + 0.55 * Math.min(1, v / 3) : Math.min(1, v / { ball: 4.5, cue: 6, rail: 4, break: 6 }[k]); return { g: { ball: 0.95, cue: 0.8, rail: 0.7, pot: 0.85, break: 1.5 }[k] * u ** 0.75, hz: 1400 + 15000 * Math.min(1, u * 1.3) }; };
export function poolSounds(get, heard = () => null) {
  const buf = {}, last = {}; let i = 0, busy = false, tries = 0, count = 0, t0 = -1; const on = () => { const s = get(); return s && s.on && s.ctx() ? s : null; };
  return {
    // one file after the other while he is about the hall
    ahead() { const s = on(), f = FILES[i]; if (!s || !f || busy) return; busy = true; fetch(new URL('../../../sound/bilijar/' + f + '.mp3', import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + f); return r.arrayBuffer(); }).then((b) => s.ctx().decodeAudioData(b)).then((b) => { buf[f] = b; i++; tries = 0; }).catch((e) => { if (++tries > 2) { console.warn('bilijar', e); i++; tries = 0; } }).then(() => { busy = false; }); },
    get there() { return Object.keys(buf).length; },
    hit(k, v, x, z) { const s = on(); if (!s) return; const n = TAKES[k], A = s.ctx(), T = A.currentTime; if (T - t0 > 0.03) { t0 = T; count = 0; } if (count++ > 6) return; let q = 1 + ((Math.random() * n) | 0); if (q === last[k] && n > 1) q = q % n + 1; const b = buf[`${k}_${q}`]; if (!b) return; last[k] = q; const { g, hz } = loud(k, v); if (g < 0.004) return; const h = heard(), S = A.createBufferSource(), F = A.createBiquadFilter(), e = A.createGain(); S.buffer = b; S.playbackRate.value = 0.96 + Math.random() * 0.08; F.type = 'lowpass'; F.frequency.value = h ? 500 + (hz - 500) * h.k * h.k : hz; e.gain.value = g * (h ? h.k * 0.8 : 1); S.connect(F); F.connect(e); e.connect(h ? s.spot(h.x, h.z, NEAR[k]) : s.spot(x, z, NEAR[k])); S.start(); },
  };
}
