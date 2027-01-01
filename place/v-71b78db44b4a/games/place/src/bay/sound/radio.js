// THE TOWN'S RADIO (his 29 Dec 01:29: "mb add radio ... it will be separe from the main house so 2 different things might be being listened to"): the house's own player and stations
// (src/sound/radio.js) with a state of its own, kept by the town's keeper (S.radio, core/keeper.js), the same for everybody here. Two sets to turn it on (place.radios), loudspeakers over the street, the island
// and the hall (place.speakers). Quieter while he sits at a game, so that its own sounds are heard. Nothing plays while the town is shut; with the page hidden it plays on, and follows what the others do to it (bay/main.js).
import { createRadio } from '../../sound/radio.js';
import { shortName } from '../../../../mau-mau/src/radio.js';
export const TOWN = { LEVEL: 0.75, SEATED: 0.42, NEAR: 7.5, SET: 3, DUCK: 0.6 };   // its loudness against the house's; what is left of it at a game; m to half as loud, a loudspeaker's and a set's; s from one to the other
const H = { rooms: new Map([['hall', { doors: { d: { to: 'town', kind: 'open' } } }], ['town', { doors: { d: { to: 'hall', kind: 'open' } } }]]) };
export function townRadio({ sound, place, state }) {
  const inHall = (x, z) => { const h = place.hall; return !!h && x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1; }, at = (q, near) => ({ x: q[0], z: q[2], near, room: inHall(q[0], q[2]) ? 'hall' : 'town' });
  const boxes = [...(place.radios || []).map((q) => at(q, TOWN.SET)), ...(place.speakers || []).map((q) => at(q, TOWN.NEAR))]; if (!boxes.length) return null;
  let out = null, hiss = null, duck = 1; const ctx = () => sound.inside.ctx;
  const snd = { get on() { return !!snd.ctx(); }, ctx() { const A = ctx(); if (!A || A.state !== 'running') return null; if (!out) { out = A.createGain(); if (window.AWAY) window.AWAY.stay(out); out.connect(A.destination); } return A; }, get out() { snd.ctx(); return out; }, get level() { return sound.loudness() * TOWN.LEVEL * duck; }, spot: () => out,
    noise() { const A = ctx(); if (!hiss) { hiss = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return hiss; } };
  const R = createRadio({ snd, H, state, at: boxes[0], more: boxes.slice(1) });
  return {
    boxes, get R() { return R; }, cut: () => R.cut(), get on() { return !!(state() || {}).on; },
    frame(dt, me, seated) { const w = seated ? TOWN.SEATED : 1; duck += Math.sign(w - duck) * Math.min(Math.abs(w - duck), dt / TOWN.DUCK); if (snd.ctx()) out.gain.setTargetAtTime(snd.level, ctx().currentTime, 0.05); R.tick(dt, { x: me.x, z: me.z, yaw: me.yaw }, inHall(me.x, me.z) ? 'hall' : 'town', null); },
    // what a turn of it asks of the keeper
    ask(what, d = 1) { const S = state() || { on: 0, vol: 3 }; if (what === 'off' || !S.on) return { k: 'radio', act: 'pow', v: S.on ? 0 : 1 }; return what === 'vol' ? { k: 'radio', act: 'vol', v: Math.max(1, Math.min(6, S.vol + d)) } : { k: 'radio', act: 'next', v: R.step(1) }; },
    name() { const f = R.face(); return f.name ? shortName(f.name) : ''; },
  };
}
