// TWO WHO LIVE HERE (their 1 Jan): the boss of the fishing slot's boat, who takes the whole bay for his, and the one asleep in the island's hammock. Each page sees them for itself; nothing of it goes through the house and nothing touches money.
//   const L = createLocals({ scene, cam, place, me, boss: () => the slot's view.boss or null, seated: () => spot, lang: () => 0 | 1, burnt: () => s since the lava had him, busy: () => nobody is to be bothered now });   L.frame(dt)
// How often (so that it stays a joke): the boss's two sentences once when somebody comes near, then not for QUIET s; a side remark every SIDE s while one stays; at most one cry a bonus. The sleeper speaks only when he is woken.
import { createSpeech } from './speech.js';
import { createSleeper, HAMMOCK } from './sleeper.js';
import { BOSS, SLEEPER } from './locals-lines.js';
export const TIMES = { NEAR: 9, GONE: 22, QUIET: 420, SIDE: [75, 140], FIRST: 2.9, SECOND: 3.6, AWAKE: 1.6, ZZZ: [22, 40] };
export function createLocals(o) {
  const { place, me } = o, S = createSpeech(o.scene, o.cam), man = createSleeper(place.sockets.dig ? place.sockets.dig.parent : o.scene), dist = (p) => Math.hypot(p.x - me.x, p.z - me.z), rnd = ([a, b]) => a + (b - a) * Math.random();
  const bag = (L) => { let left = []; return () => { if (!left.length) left = L.map((_, i) => i).sort(() => Math.random() - 0.5); return L[left.pop()]; }; }, side = bag(BOSS.side), mine = bag(BOSS.mine), dream = bag(SLEEPER.lines), tell = (l) => l[o.lang()];
  let T = 0, said = -1e9, here = false, next = 0, act = null, cries = 0, cryAt = -1e9, zzz = 8, woken = 0, wokenAt = -1e9;
  if (place.solidAt) place.solidAt(HAMMOCK.at[0], HAMMOCK.at[2], HAMMOCK.yaw, HAMMOCK.long * 0.86, 0.72, 0, 1.25);
  const wake = () => { if (S.on('sleeper') && T - wokenAt < 0.8) return; const l = o.burnt() < 60 && woken !== 'burnt' ? (woken = 'burnt', SLEEPER.burnt[0]) : wokenAt > 0 && T - wokenAt > 600 ? SLEEPER.again[0] : dream(), text = tell(l), secs = Math.max(3, 1.7 + text.length * 0.065); wokenAt = T; man.wake(secs + 0.3, [me.x, me.y + 1.5, me.z]); S.say('sleeper', text, man.mouth, { secs, far: 14 }); zzz = rnd(TIMES.ZZZ); };
  (place.uses = place.uses || []).push({ id: 'hammock', at: [HAMMOCK.at[0], 0.13, HAMMOCK.at[2]], r: 2.5, word: 'bay_hammock', go: wake });
  // the boss: acts one after another, each { s: how long, text, loud }
  const play = (L) => { act = { L, i: -1, t: 0 }; }, step = (dt, b) => { act.t -= dt; if (act.t > 0) return; const q = act.L[++act.i]; if (!q) { act = null; b.turn(null); return; } act.t = q.s; if (q.text) S.say('boss', q.text, () => { const h = b.head(); return [h.x, h.y + 0.28, h.z]; }, { secs: q.s - 0.1, loud: q.loud, far: 20 }); };
  return { speech: S, man, wake, get act() { return act; },
    frame(dt) {
      T += dt; man.frame(dt, o.cam); const d = Math.hypot(HAMMOCK.at[0] - me.x, HAMMOCK.at[2] - me.z); if (d < 6 && T - wokenAt > 8 && (zzz -= dt) <= 0) { zzz = rnd(TIMES.ZZZ); if (!S.on('sleeper')) S.say('sleeper', 'z z z', man.mouth, { secs: 2.4, loud: 'whisper', far: 9 }); }
      const b = o.boss(); if (b) {
        const h = b.head(), at = dist(h), near = at < TIMES.NEAR && Math.abs(h.y - me.y) < 4; if (at > TIMES.GONE) here = false;
        if (b.cries() !== cries) { if (near && T - cryAt > 90) { cryAt = T; S.say('boss', tell(mine()), () => { const q = b.head(); return [q.x, q.y + 0.28, q.z]; }, { secs: 2.4, loud: 'shout', far: 20 }); } cries = b.cries(); }
        if (act) { if (!b.free() && act.i >= 0) { act = null; b.turn(null); } else { b.turn([me.x, me.y + 1.5, me.z]); step(dt, b); } }
        else if (near && b.free() && !o.busy()) {
          if (!here) { here = true; next = T + rnd(TIMES.SIDE); if (T - said > TIMES.QUIET) { said = T; play([{ s: 0.7 }, { s: TIMES.FIRST, text: BOSS.first[0], loud: 'talk' }, { s: TIMES.SECOND, text: BOSS.first[1], loud: 'shout' }, { s: 0.8 }]); } }
          else if (T > next) { next = T + rnd(TIMES.SIDE); const t = tell(side()); play([{ s: 0.5 }, { s: Math.max(2.8, 1.6 + t.length * 0.06), text: t, loud: 'talk' }, { s: 0.5 }]); }
        }
      }
      S.frame(dt);
    } };
}
