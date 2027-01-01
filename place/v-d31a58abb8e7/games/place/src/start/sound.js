// The start heard (Akiman, 28 Dec 13:18: "it just needs something ... that is better than no sound ... I'm not expecting much to happen while people are in the menu"): the club through its wall, a street under it, small clicks, the photo.
// All made (../sound/made/), through the sound it is handed (the house's own: no second one runs beside it). Nothing before the first press: a browser won't have it, and it comes up softly then.
import { made } from '../sound/made/player.js';
export const HOOKS = { club: 'club', street: 'street', button: 'tap', slider: 'tick', random: 'dice', photo: 'flash' };
export const WALL = { shut: 240, open: 5200, quiet: 0.42, loud: 0.8 };                       // Hz the wall lets through and how loud the club is, the door shut and open
export function startSound(snd, root, vol) {
  const K = made(() => snd), club = K.run(HOOKS.club), street = K.run(HOOKS.street); let up = 0, ticked = 0, over = false; if (snd) snd.volume(vol);
  const wake = () => { if (over || !snd) return; snd.start(); if (snd.on) K.ahead(HOOKS.button, HOOKS.slider, HOOKS.random, HOOKS.photo, HOOKS.street, HOOKS.club); };
  const press = (e) => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled) K.play(b.dataset.a === 'random' ? HOOKS.random : HOOKS.button, { rate: b.dataset.tab ? 1.15 : b.dataset.a === 'accept' || b.classList.contains('big') ? 0.82 : 1 }); }, slide = (e) => { if (e.target.type !== 'range') return; const t = performance.now(); if (t - ticked < 45) return; ticked = t; K.play(HOOKS.slider, { rate: 0.9 + 0.3 * (e.target.value - e.target.min) / (e.target.max - e.target.min) }); };
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true); root.addEventListener('click', press, true); root.addEventListener('input', slide, true);
  return {
    club, street, photo() { K.play(HOOKS.photo); }, volume(v) { if (snd) snd.volume(v); },
    // door: how far it stands open, 0..1; gone: how black it is already
    frame(dt, door, gone = 0) { if (over || !K.on) return; up = Math.min(1, up + dt / 3.5); const k = up * up * (1 - 0.6 * gone), d = Math.sqrt(door); club.set(null, { k: k * (WALL.quiet + (WALL.loud - WALL.quiet) * d), lp: WALL.shut * (WALL.open / WALL.shut) ** d }); street.set(null, { k: k * (1 - 0.7 * gone) }); },
    // the house takes over: it goes out by itself behind him
    end() { if (over) return; over = true; removeEventListener('pointerdown', wake, true); removeEventListener('keydown', wake, true); club.end(1.6); street.end(1.6); },
  };
}
