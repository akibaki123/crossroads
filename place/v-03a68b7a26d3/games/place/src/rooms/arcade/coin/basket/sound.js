// The basketball machine heard. The ball, the ring, the net, the slope and the motor are made (sound/made/recipes.js: Akiman, 28 Dec 13:17, "get the sounds where you need them ... for basketball"); a whistle, a horn and hands clapping are
// recordings, Mau Mau's (its CREDITS.md). MADE: what the game says happened -> the made sound; TAKES: the recordings.
import { made } from '../../../../sound/made/player.js';
const MM = '../../../../../../mau-mau/src/sound/';
export const TAKES = { throw: [MM + 'throw', 4, 0.16, 0.9], start: [MM + 'whistle', 1, 0.3, 1], end: [MM + 'airhorn', 1, 0.34, 1], record: [MM + 'clap_lively', 2, 0.5, 1] };   // [file, how many takes, how loud, its pitch]
export const MADE = { rim: 'rim', board: 'board', floor: 'floor', ball: 'ball', lip: 'lip', in: 'swish', net: 'net', take: 'palm' }, LOOPS = { roll: 'roll', slide: 'motor' };
export function sounds(get) {
  const buf = {}, last = {}, K = made(get), run = { roll: K.run(LOOPS.roll), slide: K.run(LOOPS.slide) }; let warm = false, L = null, busy = false, count = 0, t0 = -1; const on = () => { const s = get(); return s && s.on && s.ctx() ? s : null; };
  return {
    ahead() { const s = on(); if (!s) return; if (!warm) warm = K.ahead(...Object.values(MADE), ...Object.values(LOOPS)); if (busy) return; if (!L) L = Object.values(TAKES).flatMap(([f, n]) => Array.from({ length: n }, (_, i) => `${f}_${i + 1}.mp3`)).filter((f, i, a) => a.indexOf(f) === i); const f = L.shift(); if (!f) return; busy = true; fetch(new URL(f, import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + f); return r.arrayBuffer(); }).then((b) => s.ctx().decodeAudioData(b)).then((b) => { buf[f] = b; }).catch((e) => console.warn('kosarka', e)).then(() => { busy = false; }); },
    get there() { return Object.keys(buf).length; },
    // k 0..1: how hard; x z: where in the house
    hit(what, k, x, z) { if (MADE[what]) { if (k >= 0.05) K.play(MADE[what], { k, x, z }); return; } const q = TAKES[what], s = on(); if (!q || !s || k < 0.05) return; const A = s.ctx(), T = A.currentTime; if (T - t0 > 0.05) { t0 = T; count = 0; } if (count++ > 4) return; let i = 1 + ((Math.random() * q[1]) | 0); if (i === last[what] && q[1] > 1) i = i % q[1] + 1; const b = buf[`${q[0]}_${i}.mp3`]; if (!b) return; last[what] = i; const S = A.createBufferSource(), F = A.createBiquadFilter(), e = A.createGain(); S.buffer = b; S.playbackRate.value = q[3] * (0.95 + Math.random() * 0.1); F.type = 'lowpass'; F.frequency.value = 900 + 14000 * Math.min(1, k * 1.2); e.gain.value = q[2] * Math.min(1, k) ** 0.8; S.connect(F); F.connect(e); e.connect(s.spot(x, z, 1.9)); S.start(); },
    // what goes on: the balls on the slope, the hoop's motor. k 0..1, every picture
    on(what, k, x, z) { if (k > 0.02) run[what].set(null, { k, x, z, rate: 0.85 + 0.3 * k }); else if (run[what].on) run[what].end(0.15); },
  };
}
