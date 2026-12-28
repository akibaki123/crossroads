// The darts heard, never the same take twice running. HOOKS: every moment that has a sound: `made` its recipe (sound/made/recipes.js: Akiman, 28 Dec 13:17, "get the sounds where you need them ... for darts"), or `files`, recordings.
// `ooh` is people: no voice is ever made up here, and the two in the repo he called trash (Mau Mau's SOUND_OFF: table_ooh, crowd_ooh), so it is silent till one he likes is found.
import { made } from '../../../sound/made/player.js';
const MM = '../../../../../mau-mau/src/sound/';
export const HOOKS = {
  swish: { files: ['throw_1', 'throw_2', 'throw_3', 'throw_4'], g: 0.16, hz: 5200, near: 1.1 },
  stick: { made: 'stick' },
  wood: { files: ['wall_knock_1', 'wall_knock_2', 'wall_knock_3'], g: 0.55, hz: 3800, near: 2.4, cut: 0.2 },
  floor: { made: 'drop' },
  pull: { made: 'pull' },
  chalk: { made: 'chalk' },
  ouch: { files: ['gasp_man_1', 'gasp_man_2', 'gasp_man_3'], g: 0.5, hz: 9000, near: 2 },
  ooh: { files: [], want: 'three or four people in a small room: a short "oooh!" for a treble, a groan for a bust' },
};
export function dartSounds(get, heard = () => null) {
  const buf = {}, last = {}, L = [...new Set(Object.values(HOOKS).flatMap((h) => h.files || []))]; const K = made(get); let warm = false, i = 0, busy = false, tries = 0; const on = () => { const s = get(); return s && s.on && s.ctx() ? s : null; };
  return {
    ahead() { const s = on(), f = L[i]; if (s && !warm) warm = K.ahead('stick', 'drop', 'pull', 'chalk'); if (!s || !f || busy) return; busy = true; fetch(new URL(MM + f + '.mp3', import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + f); return r.arrayBuffer(); }).then((b) => s.ctx().decodeAudioData(b)).then((b) => { buf[f] = b; i++; tries = 0; }).catch((e) => { if (++tries > 2) { console.warn('pikado', e); i++; tries = 0; } }).then(() => { busy = false; }); },
    hit(k, v, x, z) { const s = on(), h = HOOKS[k]; if (!s || !h) return; if (h.made) { const e = heard(); K.play(h.made, { k: v, ...(e ? { x: e.x, z: e.z, lp: 400, k: v * e.k * 0.7 } : { x, z }) }); return; } if (!h.files.length) return; let q = (Math.random() * h.files.length) | 0; if (q === last[k] && h.files.length > 1) q = (q + 1) % h.files.length; const b = buf[h.files[q]]; if (!b) return; last[k] = q; const A = s.ctx(), T = A.currentTime, e = heard(), S = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(); S.buffer = b; S.playbackRate.value = 0.94 + Math.random() * 0.12; F.type = 'lowpass'; F.frequency.value = e ? 400 : h.hz * (0.8 + 0.3 * v); const G = h.g * (0.7 + 0.3 * v) * (e ? e.k * 0.7 : 1); g.gain.setValueAtTime(G, T); if (h.cut) { g.gain.setValueAtTime(G, T + h.cut * 0.5); g.gain.exponentialRampToValueAtTime(0.001, T + h.cut); } S.connect(F); F.connect(g); g.connect(e ? s.spot(e.x, e.z, h.near) : s.spot(x, z, h.near)); S.start(T); if (h.cut) S.stop(T + h.cut + 0.02); },
  };
}
