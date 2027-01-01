// THE COIN MACHINES ONE REALLY PLAYS (his 27 Dec 21:40). One line each; a machine is a folder of its own here and touches no other file. Its place and size stay its line in places.js DUMMIES (what stops him,
// the wave), its colour, bulbs and light on the floor in dummies.js TINT / HANG; only its dark placeholder shape (LOOK) isn't drawn any more. Take the line out and the placeholder is back.
// A machine is { id: 'basket',            its name in DUMMIES
//   uses: { basket: {...} },              what E does there, as bokser.js `use`, in its own metres: middle 0 0, front toward +z, so who plays stands at +z with yaw PI. Names: its id, or beginning with it. Pure, no three.js
//   start: () => state,                   one state for the whole house, small and plain. It doesn't know who plays: whoever comes next finds it as it was left
//   rule(s, m, who, t, use),              pure: what a message did (punch.js is the pattern). Only what matters goes over the line, never every frame
//   keep: (s) => ({...}) | null,          optional: what each browser remembers (records); comes back as rule(s, { k: 'mine', ...it })
//   load: () => (its look.js, imported when the room is built) }   -> build(kit, p, T): kit in its own metres (kit/frame.js sub), p the room's pile already standing there. Gives { play: { <use>: ... }, frame(dt, t), on(m, who, t, use) }
import { basket } from './basket/index.js';
import { claw } from './claw/index.js';
import { clowns } from './clowns/index.js';
import { light } from './light/index.js';
import { whack } from './whack/index.js';
export const COIN = [basket, claw, clowns, light, whack];
export const coinOf = (use) => COIN.find((c) => c.uses[use]) || null;
