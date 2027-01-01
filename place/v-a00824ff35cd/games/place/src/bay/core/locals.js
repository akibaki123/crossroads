// TWO WHO LIVE HERE (their 1 Jan): the dude in the rowing boat who takes the whole bay for his (he comes very rarely, says one thing and is gone: visits.js, games/fishing/dude.js), and the one asleep in the island's hammock. Nothing of it touches money.
//   const L = createLocals({ scene, cam, place, me, dude: () => the slot's view.dude or null, call: (line) => asks the keeper for a visit, playing: () => he plays somewhere, fishing: () => at the fishing slot, no free spins, keep: { get, set }, lang: () => 0 | 1, burnt: () => s since the lava had him });
//   L.frame(dt)   L.visit(line): the keeper said so, on every page   L.ask(): he comes now (a test copy's key)
// The sleeper speaks only when he is woken.
import { createSpeech } from './speech.js';
import { createSleeper, HAMMOCK } from './sleeper.js';
import { SLEEPER } from './locals-lines.js';
import { createVisits, LINES } from './visits.js';
export const TIMES = { ZZZ: [22, 40] };
export function createLocals(o) {
  const { place, me } = o, S = createSpeech(o.scene, o.cam), man = createSleeper(place.sockets.dig ? place.sockets.dig.parent : o.scene), visits = createVisits(o.keep), rnd = ([a, b]) => a + (b - a) * Math.random();
  const bag = (L) => { let left = []; return () => { if (!left.length) left = L.map((_, i) => i).sort(() => Math.random() - 0.5); return L[left.pop()]; }; }, dream = bag(SLEEPER.lines), tell = (l) => l[o.lang()];
  let T = 0, cameAt = 0, zzz = 8, woken = 0, wokenAt = -1e9;
  if (place.solidAt) place.solidAt(HAMMOCK.at[0], HAMMOCK.at[2], HAMMOCK.yaw, HAMMOCK.long * 0.86, 0.72, 0, 1.25);
  const wake = () => { if (S.on('sleeper') && T - wokenAt < 0.8) return; const l = o.burnt() < 60 && woken !== 'burnt' ? (woken = 'burnt', SLEEPER.burnt[0]) : wokenAt > 0 && T - wokenAt > 600 ? SLEEPER.again[0] : dream(), text = tell(l), secs = Math.max(3, 1.7 + text.length * 0.065); wokenAt = T; man.wake(secs + 0.3, [me.x, me.y + 1.5, me.z]); S.say('sleeper', text, man.mouth, { secs, far: 14 }); zzz = rnd(TIMES.ZZZ); };
  (place.uses = place.uses || []).push({ id: 'hammock', at: [HAMMOCK.at[0], 0.13, HAMMOCK.at[2]], r: 2.5, word: 'bay_hammock', go: wake });
  const visit = (i) => { if (!LINES[i]) return; visits.came(i); const d = o.dude(); cameAt = T; if (d) d.come(i, (n, secs) => S.say('dude', LINES[n], () => { const h = d.head(); return [h.x, h.y + 0.28, h.z]; }, { secs, loud: 'talk', far: 30 })); };
  return { speech: S, man, wake, visits, visit, ask: () => o.call(visits.line()),
    frame(dt) {
      T += dt; man.frame(dt, o.cam); const d = Math.hypot(HAMMOCK.at[0] - me.x, HAMMOCK.at[2] - me.z); if (d < 6 && T - wokenAt > 8 && (zzz -= dt) <= 0) { zzz = rnd(TIMES.ZZZ); if (!S.on('sleeper')) S.say('sleeper', 'z z z', man.mouth, { secs: 2.4, loud: 'whisper', far: 9 }); }
      const v = visits.tick(dt, o.playing(), o.fishing()); if (v >= 0) o.call(v);
      if (cameAt && T - cameAt > 30) { cameAt = 0; const q = o.dude(); if (q) q.gone(); }   // (nobody looked that way, so he stood still: he was here and is gone)
      S.frame(dt);
    } };
}
