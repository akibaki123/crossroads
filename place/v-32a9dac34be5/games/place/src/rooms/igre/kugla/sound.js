// THE MAGIC BALLS HEARD: this one, and the two between the pinball room and the tower (../../../atom/flight.js). All made (../../../sound/made/recipes.js); Akiman, 28 Dec 13:17: "the magic ball, you can make some crazy sound yourself".
// Every glass sings when one comes near. In it: one long sound that is always falling, a bell for every world he is pulled out of, tighter and tighter, and the snap. The big ones' ride is one piece laid on way.js's seconds.
import { made } from '../../../sound/made/player.js';
export const HOOKS = { near: 'orb', ride: 'pull8', world: 'world', snap: 'snap', up: 'zoom', down: 'fall', taken: 'taken', given: 'given' };
export function ballSounds(get) {
  const K = made(get), run = {}, of = (n) => run[n] || (run[n] = K.run(HOOKS[n])); let warm = false, wide = false, was = -1;
  return {
    K, ahead() { if (!warm) warm = K.ahead(HOOKS.near, HOOKS.ride, HOOKS.world, HOOKS.snap, HOOKS.taken); }, aheadBig() { if (!wide) wide = K.ahead(HOOKS.near, HOOKS.up, HOOKS.down, HOOKS.taken, HOOKS.given); },
    // the glass where it stands: glow 0..1, somebody is at it (who hears it so: d metres off); low: the tower's one is deeper
    sing(x, z, glow, d, rate = 1) { if (d < 3.2) of('near').set(null, { x, z, k: 0.55 + 0.9 * glow, rate: rate * (1 + 0.19 * glow) }); else if (of('near').on) of('near').end(0.5); },
    // his own ride. which: 'ride' (the cosy one), 'up', 'down'; t: its second; n: which world he is in now (the cosy one: they are other ones every evening, so their bells come one by one)
    ride(which, t, n = -1) { of(which).set(t); if (n >= 0 && n !== was) { if (was >= 0 && n > was) K.play(HOOKS.world, { take: Math.min(n - 1, 7), k: Math.min(1, 0.65 + n * 0.05) }); was = n; } },
    over(which) { of(which).go(); was = -1; }, stop() { for (const n of ['ride', 'up', 'down']) if (run[n] && run[n].on) run[n].end(0.12); was = -1; },
    snap() { K.play(HOOKS.snap); },
    // somebody else goes into the glass at x z, or comes out of it
    friend(gone, x, z) { K.play(gone ? HOOKS.taken : HOOKS.given, { x, z }); },
    // ... and at the cosy one, smaller
    small(gone, x, z) { K.play(gone ? HOOKS.taken : HOOKS.snap, { x, z, k: 0.5, rate: gone ? 1.3 : 1, near: 1.8 }); },
  };
}
