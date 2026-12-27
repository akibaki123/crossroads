// The darts heard: recordings only, never the same take twice running. HOOKS: every moment that has a sound; `files` the recordings behind it now, `want` what is still to be found (then a file beside bilijar/'s and its name here).
// Only two are what they say (the swish, the knock on wood). The others stand in for what the repo doesn't have: Claude's pick, Akiman has not heard them.
const MM = '../../../../../mau-mau/src/sound/';
export const HOOKS = {
  swish: { files: ['throw_1', 'throw_2', 'throw_3', 'throw_4'], g: 0.16, hz: 5200, near: 1.1 },
  stick: { files: ['wall_knock_1', 'wall_knock_2', 'wall_knock_3', 'wall_knock_4'], g: 0.6, hz: 900, near: 2.2, cut: 0.11, want: 'a dart going into a sisal board: a short dry thud, 4 takes, near' },
  wood: { files: ['wall_knock_1', 'wall_knock_2', 'wall_knock_3'], g: 0.55, hz: 3800, near: 2.4, cut: 0.2 },
  floor: { files: ['coin_drop_1', 'coin_drop_3', 'coin_drop_5'], g: 0.26, hz: 3400, near: 1.8, cut: 0.7, want: 'a steel dart falling on a wooden floor and rolling still, 3 takes' },
  pull: { files: ['card_draw_1', 'card_draw_2', 'card_draw_3'], g: 0.3, hz: 2600, near: 1.4, want: 'a dart pulled out of a board: a small dry creak, 3 takes' },
  chalk: { files: [], want: 'chalk writing a number on a blackboard, 3 takes, half a second' },
  ouch: { files: ['gasp_man_1', 'gasp_man_2', 'gasp_man_3'], g: 0.5, hz: 9000, near: 2 },
  ooh: { files: [], want: 'three or four people in a small room: a short "oooh!" for a treble, a groan for a bust' },
};
export function dartSounds(get, heard = () => null) {
  const buf = {}, last = {}, L = [...new Set(Object.values(HOOKS).flatMap((h) => h.files))]; let i = 0, busy = false, tries = 0; const on = () => { const s = get(); return s && s.on && s.ctx() ? s : null; };
  return {
    ahead() { const s = on(), f = L[i]; if (!s || !f || busy) return; busy = true; fetch(new URL(MM + f + '.mp3', import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + f); return r.arrayBuffer(); }).then((b) => s.ctx().decodeAudioData(b)).then((b) => { buf[f] = b; i++; tries = 0; }).catch((e) => { if (++tries > 2) { console.warn('pikado', e); i++; tries = 0; } }).then(() => { busy = false; }); },
    hit(k, v, x, z) { const s = on(), h = HOOKS[k]; if (!s || !h || !h.files.length) return; let q = (Math.random() * h.files.length) | 0; if (q === last[k] && h.files.length > 1) q = (q + 1) % h.files.length; const b = buf[h.files[q]]; if (!b) return; last[k] = q; const A = s.ctx(), T = A.currentTime, e = heard(), S = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(); S.buffer = b; S.playbackRate.value = 0.94 + Math.random() * 0.12; F.type = 'lowpass'; F.frequency.value = e ? 400 : h.hz * (0.8 + 0.3 * v); const G = h.g * (0.7 + 0.3 * v) * (e ? e.k * 0.7 : 1); g.gain.setValueAtTime(G, T); if (h.cut) { g.gain.setValueAtTime(G, T + h.cut * 0.5); g.gain.exponentialRampToValueAtTime(0.001, T + h.cut); } S.connect(F); F.connect(g); g.connect(e ? s.spot(e.x, e.z, h.near) : s.spot(x, z, h.near)); S.start(T); if (h.cut) S.stop(T + h.cut + 0.02); },
  };
}
