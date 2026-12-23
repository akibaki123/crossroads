// DUSK. The abyss at the end of a day, and where the ride goes from there: shade.js is the light, land.js, sleeper.js, air.js the island; dragon.js she; shed.js what falls off her; bolts.js the storm;
// worlds.js the row of portals; ceiling.js the sea overhead; hill.js, maw.js the end; fury.js, toys.js all the rest, everywhere. Places, sizes and seconds come from the way and its acts; this only draws.
import * as THREE from 'three';
import { U } from './shade.js';
import { land } from './land.js';
import { sleeper } from './sleeper.js';
import { her } from './dragon.js';
import { shed } from './shed.js';
import { hill } from './hill.js';
import { fury, COLOURS } from './fury.js';
import { toys } from './toys.js';
import { maw } from './maw.js';
import { bolts } from './bolts.js';
import { worlds, SKY } from './worlds.js';
import { ceiling } from './ceiling.js';
import { WORLDS, O as ROW, SPEED as ROWV } from '../../acts/row.js';
import { ease } from '../../way.js';
import { rocks, flyers, clouds, motes, skyDome, rails } from './air.js';
export default async function dusk(kit) {
  const { way: W, breath } = kit, D = W.d.things, one = (k) => D.find((q) => q.kind === k), all = (k) => D.filter((q) => q.kind === k), sun = new THREE.Vector3(...one('sky').sun).normalize(), T = { sky: { sun: sun.toArray() }, land: one('land'), crater: one('crater'), sleeper: one('sleeper') };
  U.uSun.value.copy(sun); U.uSea.value = T.land.at[1]; U.uFire.value.set(T.crater.at[0], T.crater.at[1] + 10, T.crater.at[2], 2600);
  // when each act begins (s), and what belongs to the island: gone while he is somewhere else
  const at = (n) => { const q = W.acts.find((a) => a.name === n); return q ? W.T.drop + q.t0 : 1e9; }, act = (n) => W.acts.find((a) => a.name === n), L0 = W.T.line, t4 = at('climb'), tE = W.T.cut, tM = tE - 1.02, isle = [], kitI = { ...kit, add: (m, a, z) => { const q = kit.add(m, a, z); isle.push(q); return q; } }, early = { ...kitI, add: (m, a, z) => kitI.add(m, a, z ?? L0 - 0.9) };
  skyDome(kit); const G = await land(kitI, T); await breath(); const R = act('rise'), A4 = act('climb'), ring = { m: null }; await sleeper({ ...kit, add: (m) => (ring.m = kitI.add(m)) }, T.sleeper, G); await breath();
  const D1 = await her(kit), off = shed(kitI, D1, R, T.land.at[1], L0 + 2.6, L0 + 9.2), C = R.body(0), does = {}, E = new THREE.Vector3(); await breath();
  await rocks(early, all('rock')); await breath(); const fly = await flyers(early, all('flyer')); await breath(); await clouds(early, one('clouds')); await breath(); await rails(kitI, one('track').from, one('track').to); await breath();
  const pal = await flyers({ ...kit, add: (m) => kit.add(m, t4 + 6, tE) }, [{ at: [0, 0, 0], r: 0, turn: 0, start: 0, size: 31, tint: 1 }]), how = {}; await breath(); await hill(kit, A4, t4, tE); await breath();
  const pM = W.pose(tM, {}), pE = W.pose(tE - 0.01, {}), inside = maw(kit, pM.y - 4, pE.y - 46, pE.x, pE.z - 1.2, tM, tE + 0.2); await breath();
  const rage = await fury(kit, W, T); await breath(); const fall = await toys(kit); await breath();
  const zap = act('storm') ? await bolts(kit, act('storm'), at('storm')) : null; await breath(); const six = act('row') ? await worlds(kit, act('row'), WORLDS, ROW, ROWV, at('row')) : null; await breath(); const roof = act('deep') ? await ceiling(kit, act('deep'), D1, at('deep')) : null; await breath();
  const ice = motes(kit, { n: 520, wide: 26, tall: 60, up: -1.6, size: 0.035, color: [0.85, 0.9, 1.2], top: -33, hole: 1.5, seed: 5 }), sparks = motes(kit, { n: 260, wide: 60, tall: 110, up: 7, size: 0.11, color: [2.6, 0.8, 0.12], top: -33, hole: 2.4, seed: 91 });
  const v = [0, 0, 0], a = {}, b = {}, bang = {}, h1 = new THREE.Vector3(1, 1, 1), h2 = new THREE.Vector3(1, 1, 1), hi = new THREE.Color(0.32, 0.32, 0.62), lo = new THREE.Color(0.3, 0.14, 0.14), hi1 = new THREE.Color(), lo1 = new THREE.Color(), sky = new THREE.Color(0.35, 0.16, 0.3), key = { dir: sun.toArray(), color: new THREE.Color(1, 0.62, 0.34), power: 1.5 }, fire = { dir: [0, -1, 0.05], color: new THREE.Color(1, 0.36, 0.08), power: 0 }, back = { dir: [-sun.x, 0.3, -sun.z], color: new THREE.Color(0.5, 0.45, 1), power: 0.35 };
  const hue = (c, o) => { const [r, g, b1] = COLOURS[c], m = 0.3 * r + 0.55 * g + 0.15 * b1; return o.set(r / m, g / m, b1 / m).clampScalar(0.35, 2.2).multiplyScalar(0.68).addScalar(0.32); };   // (what a boom does to the sky till the next one)
  let alt = null;
  return { far: 9000, inverse(m) { U.uInv.value.copy(m); },
    frame(t) {
      U.uT.value = t; G.coarse(t < W.T.out); W.pose(t, a); W.pose(t + 0.01, b); const s = Math.sin(a.pitch), c = Math.cos(a.pitch), f = 0.17 * c + 1.2 * s; U.uEye.value.set(a.x + Math.sin(a.yaw) * f, a.y + 1.2 * c - 0.17 * s, a.z + Math.cos(a.yaw) * f); E.copy(U.uEye.value); v[0] = (b.x - a.x) * 100; v[1] = (b.y - a.y) * 100; v[2] = (b.z - a.z) * 100; if (Math.hypot(...v) > 200) v.fill(0); U.uSpd.value = t > L0 && W.act(t).act.alt === 'deep' ? 0 : Math.hypot(...v); ice(v); sparks(v); fly(t);
      const now = W.act(t), A = now.act, u = now.u, H = W.mayhem;
      // the sky: the evening's, or another place's
      alt = t > L0 && A.alt ? (A.alt === 'row' ? SKY[WORLDS[A.world(u)]] : SKY[A.alt === 'deep' ? 'sea' : A.alt]) : null; U.uAlt.value = alt ? 1 : 0; U.uSunK.value = alt ? alt[3] : 1; if (alt) { U.uSkA.value.set(...alt[0]); U.uSkB.value.set(...alt[1]); U.uSkC.value.set(...alt[2]); for (const q of isle) q.visible = false; } U.uSea.value = alt ? -9000 : T.land.at[1];
      H.boom(t, bang); if (bang.h) { const c = COLOURS[bang.h.c], i = H.hits.indexOf(bang.h); U.uBang.value.set(...c).multiplyScalar((A.alt === 'row' ? 0.2 : A.alt === 'storm' ? 0.24 : 0.45) * bang.k);   // (in the row each new world is a flash already)
        hue(bang.h.c, h2); if (i > 0) hue(H.hits[i - 1].c, h1); else h1.set(1, 1, 1); U.uHue.value.lerpVectors(h1, h2, Math.min(1, bang.age / 0.25)); } else { U.uBang.value.set(0, 0, 0); U.uHue.value.set(1, 1, 1); }
      rage(t, !alt); fall(H, t, t > W.T.out && t < tM); D1.only(t < L0 + 2.2 || A.name === 'climb'); ring.m.visible = ring.m.visible && (t < L0 + 4.2 || t > t4 + 5); does.whip = 0; does.wet = null; does.heat = 0; does.here = true; A.does(u, does); C.ref = undefined; if (A.body) A.body(u, C);
      if (A.name === 'rise') { const l = ease((t - T.sleeper.looks) / 0.4); does.lids = l * (1 - 0.9 * Math.exp(-(((t - T.sleeper.looks - 1.6) / 0.09) ** 2))); does.breath = Math.sin(t * 1.1); off(u); }
      if (A.name === 'storm') zap(u); if (A.name === 'row') six(u); if (A.name === 'deep') roof(u, C);
      if (A.name === 'climb') { if (t >= tM) { inside.shut(A.shut(u)); G.m.visible = ring.m.visible = false; } const f = A.friend(u, how), q = pal.list[0]; q.m.visible = !!f; if (f) { q.m.position.set(...f.p); q.m.rotation.set(f.pitch, f.yaw, f.roll, 'YXZ'); q.m.scale.setScalar(31); q.u.uBeat.value = f.beat; } }
      D1.m.visible = !!A.body && does.here && t < tM; U.uDark.value = does.dark; U.uRed.value = 0.75 * Math.min(1, does.whip || 0); if (A.body) D1.set(C, does, E, A.big || 1);
    },
    // the light on the people
    light(t, p) {
      const n = 1 - U.uDark.value, B = U.uBang.value; if (alt) { const [h, s, g, k] = alt; key.color.setRGB(1, 0.8, 0.6); key.power = 1.2 * k; fire.power = 0; back.color.setRGB(0.3 + B.x, 0.3 + B.y, 0.4 + B.z); back.power = 0.4 + 1.5 * bang.k; return { sky, hi: hi1.setRGB(0.05 + s[0] * 0.7 + B.x * 0.6, 0.05 + s[1] * 0.7 + B.y * 0.6, 0.08 + s[2] * 0.7 + B.z * 0.6), lo: lo1.setRGB(0.03 + h[0] * 0.4 + g[0] * 0.3, 0.03 + h[1] * 0.4 + g[1] * 0.3, 0.05 + h[2] * 0.4 + g[2] * 0.3), lamps: [key, fire, back] }; }
      const d = Math.max(20, p.y - T.crater.at[1]), r = Math.min(1, does.whip || 0); back.color.setRGB(0.5, 0.45, 1); fire.power = Math.min(2.4, 9000 / (d * d + 2500) * Math.max(0, 1 - Math.hypot(p.x, p.z) / 260)) * n; key.power = 1.5 * n; back.power = 0.35 * n; key.color.setRGB(1, 0.62 - 0.5 * r, 0.34 - 0.3 * r); return { sky, hi: hi1.copy(hi).multiplyScalar(0.06 + 0.94 * n), lo: lo1.copy(lo).multiplyScalar(0.06 + 0.94 * n), lamps: [key, fire, back] };
    }, free() {} };
}
