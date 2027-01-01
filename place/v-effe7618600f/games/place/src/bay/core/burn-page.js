// The lava's burn on the page (the rule: burn.js): who hops, what one hears and sees of it. He himself: thrown off, the edge of the picture warm, his shoes smoke; a friend or one of the crowd: the hiss and the smoke where they are. Nothing of it goes through the house: every page sees it in where they stand.
//   const B = createBurn({ scene, place, me, sound(name, at), shake(k), free(): he may be thrown now });   B.frame(dt, friends, height, fov) after his step      B.singe(x, y, z) somebody else's foot      B.warm 0..1
import { Puffs } from '../../people/smoke.js';
import { BURN, offIt } from './burn.js';
const SMOKE = { speed: 0.35, spread: 0.9, life: 1.5, from: 0.05, to: 0.34, alpha: 0.42, up: 0.9, drag: 1.1, jit: 0.16, color: [0.3, 0.27, 0.26] }, SPARK = { speed: 1.5, spread: 1.3, life: 0.45, from: 0.022, to: 0.006, alpha: 1, up: -3, drag: 0.6, hard: 1, jit: 0.14, color: [1, 0.5, 0.1] }, UP = { x: 0, y: 1, z: 0 };
export const WARM = 'radial-gradient(ellipse at 50% 42%,rgba(255,120,20,0) 46%,rgba(255,96,10,.34) 78%,rgba(255,60,0,.7) 100%)';
export function createBurn(o) {
  const { place, me } = o, puffs = new Puffs(o.scene), cool = [me.x, me.z], F = new Map(); let warm = 0, rest = 0, smoke = 0, each = 0, kick = 0, roll = 0, edge = null, heard = 0;
  const hiss = (x, y, z, own) => { if (own) { x += Math.sin(me.yaw) * 0.5; z += Math.cos(me.yaw) * 0.5; } puffs.put({ x, y: y + 0.06, z }, UP, own ? 9 : 7, SMOKE); puffs.put({ x, y: y + 0.05, z }, UP, 10, SPARK); if (own || heard <= 0) { o.sound('burn', own ? undefined : [x, y, z]); if (!own) heard = 0.35; } };
  const B = {
    since: 1e9, get warm() { return warm; }, hops: 0, puffs,
    singe(x, y, z) { hiss(x, y, z, false); },
    frame(dt, friends, height, fov) {
      B.since += dt; rest = Math.max(0, rest - dt); heard = Math.max(0, heard - dt); if (!place.hot) return;
      const slip = !!me.slip, down = me.on || slip || me.landed > 0;   // (also the blink between landing and the next jump)
      if (down && !me.path && !me.wet && !me.ride && o.free()) {
        if (!place.hot(me.x, me.z, me.y)) { if (me.on && !place.hot(me.x, me.z, me.y, 0.1)) { cool[0] = me.x; cool[1] = me.z; } }
        else if (rest <= 0) {
          warm = 1; B.since = 0; smoke = BURN.SHOW; kick = 1; rest = slip ? 0.5 : BURN.AGAIN; hiss(me.x, me.y, me.z, true); o.shake(0.4); const h = slip ? null : offIt({ place, hot: place.hot, x: me.x, z: me.z, y: me.y, from: cool });
          if (h) { B.hops++; rest += h.secs; me.carry({ points: [['me'], [h.at[0], h.at[1] + me.sink, h.at[2]]], secs: h.secs, arc: h.arc, look: false }); }
        }
      }
      // his head goes over to a side and back, and once more when he lands: ow, ow
      if (kick > 0 || roll) { kick = Math.max(0, kick - dt * 1.1); const r = kick > 0 ? Math.sin((1 - kick) * 17) * 0.09 * kick : 0; me.roll = (me.roll || 0) - roll + r; roll = r; }
      if (smoke > 0) { smoke -= dt; if ((each -= dt) <= 0) { each = 0.07; puffs.put({ x: me.x + Math.sin(me.yaw) * 0.55, y: me.y + 0.25, z: me.z + Math.cos(me.yaw) * 0.55 }, UP, 2, SMOKE); } }
      for (const f of friends) { let e = F.get(f.id); if (!e) F.set(f.id, e = { rest: 0, smoke: 0, each: 0 }); e.rest -= dt; if (e.rest <= 0 && place.hot(f.x, f.z, f.y)) { e.rest = 0.6; e.smoke = BURN.SHOW; hiss(f.x, f.y, f.z, false); } if (e.smoke > 0) { e.smoke -= dt; if ((e.each -= dt) <= 0) { e.each = 0.1; puffs.put({ x: f.x, y: f.y + 0.1, z: f.z }, UP, 1, SMOKE); } } }
      const was = warm; warm = Math.max(0, warm - dt * 1.15); if (was > 0) { if (!edge) { edge = document.createElement('div'); edge.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:19;opacity:0;background:${WARM}`; document.body.appendChild(edge); } edge.style.opacity = (warm * (2 - warm)).toFixed(3); }
      puffs.update(dt, height, fov);
    },
  };
  return B;
}
