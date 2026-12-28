// The basketball machine heard: recordings only. What fits is Mau Mau's (its CREDITS.md): a kicked football for a ball on wood, a whistle, a horn, hands clapping. What doesn't exist yet has its name in WANTED and is silent:
// put the files beside bilijar's (src/sound/kosarka/<name>_1.mp3 ..), a line in TAKES ('../../../../sound/kosarka/<name>'), and it is heard; nothing else changes.
const MM = '../../../../../../mau-mau/src/sound/';
export const TAKES = { board: [MM + 'kick', 2, 0.5, 0.8], floor: [MM + 'kick', 3, 0.38, 0.62], ball: [MM + 'kick', 3, 0.3, 1.1], lip: [MM + 'kick', 3, 0.3, 0.7], throw: [MM + 'throw', 4, 0.16, 0.9], start: [MM + 'whistle', 1, 0.3, 1], end: [MM + 'airhorn', 1, 0.34, 1], record: [MM + 'clap_lively', 2, 0.5, 1] };   // [file, how many takes, how loud, its pitch]
export const WANTED = { rim: 'a rubber ball on a steel ring: a dull clang with a short ring to it, 4 takes, soft to hard', in: 'the ball through a cord net, clean: a swish, 4 takes', net: 'the ball into a side net: a soft rattle, 3 takes', take: 'a palm on a rubber ball, picked up, 3 takes', roll: 'balls rolling down a wooden slope, a loop of 3 s', slide: 'the hoop\'s motor and rail while it slides, a loop' };
export function sounds(get) {
  const buf = {}, last = {}; let L = null, busy = false, count = 0, t0 = -1; const on = () => { const s = get(); return s && s.on && s.ctx() ? s : null; };
  return {
    ahead() { const s = on(); if (!s || busy) return; if (!L) L = Object.values(TAKES).flatMap(([f, n]) => Array.from({ length: n }, (_, i) => `${f}_${i + 1}.mp3`)).filter((f, i, a) => a.indexOf(f) === i); const f = L.shift(); if (!f) return; busy = true; fetch(new URL(f, import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + f); return r.arrayBuffer(); }).then((b) => s.ctx().decodeAudioData(b)).then((b) => { buf[f] = b; }).catch((e) => console.warn('kosarka', e)).then(() => { busy = false; }); },
    get there() { return Object.keys(buf).length; },
    // k 0..1: how hard; x z: where in the house
    hit(what, k, x, z) { const q = TAKES[what], s = on(); if (!q || !s || k < 0.05) return; const A = s.ctx(), T = A.currentTime; if (T - t0 > 0.05) { t0 = T; count = 0; } if (count++ > 4) return; let i = 1 + ((Math.random() * q[1]) | 0); if (i === last[what] && q[1] > 1) i = i % q[1] + 1; const b = buf[`${q[0]}_${i}.mp3`]; if (!b) return; last[what] = i; const S = A.createBufferSource(), F = A.createBiquadFilter(), e = A.createGain(); S.buffer = b; S.playbackRate.value = q[3] * (0.95 + Math.random() * 0.1); F.type = 'lowpass'; F.frequency.value = 900 + 14000 * Math.min(1, k * 1.2); e.gain.value = q[2] * Math.min(1, k) ** 0.8; S.connect(F); F.connect(e); e.connect(s.spot(x, z, 1.9)); S.start(); },
  };
}
