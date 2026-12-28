// What one does here with his hands: the lever (E or Q, or held with the left button and pulled), the cord, the globe (held and rolled; E a pin), and out in the dark a click on a star. It speaks to main.js the way
// the cosy room's glass wall does (`wall` in what a room's build gives back): look, tip, click, key, grip. What it does goes to everybody through the door; the label at a star is only his.
import * as THREE from 'three';
import { FEEL, GLOBE, LEVER, CORD, STEPS, lever, cord, rollBy, placeOf } from './index.js';
import { MAX, C } from './trip.js';
import { t, lang } from '../../words.js';
export const PULL = 85;   // mouse counts for one step of the lever
const V = () => new THREE.Vector3(), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const ago = (ly, year = 1970 + Date.now() / 31556952e3) => { const y = Math.floor(year - ly), sr = lang() !== 'en'; if (ly > 20000) { const m = ly >= 1e6 ? [ly / 1e6, sr ? 'miliona godina' : 'million years'] : [ly / 1000, sr ? 'hiljada godina' : 'thousand years'], n = num(m[0], m[0] < 10 ? 1 : 0); return sr ? `svetlo krenulo pre ${n} ${m[1]}` : `its light left ${n} ${m[1]} ago`; } return y > 0 ? (sr ? `svetlo krenulo ${y}.` : `its light left in ${y}`) : sr ? `svetlo krenulo ${1 - y}. pre nove ere` : `its light left in ${1 - y} BC`; };
const num = (v, d) => v.toLocaleString(lang() === 'en' ? 'en' : 'sr-Latn', { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const far = (ly) => (ly >= 1e6 ? `${num(ly / 1e6, ly < 1e7 ? 1 : 0)} ${lang() === 'en' ? 'million light years' : 'miliona svetlosnih godina'}` : `${num(ly, ly < 100 ? 1 : 0)} ${lang() === 'en' ? 'light years' : 'svetlosnih godina'}`);

// Z: what the room is now: { s, k, q (the globe's turn), arm (the lever's lean) }, sky, gal: the pictures' own sums, act(use, msg), stream(q)
export function hands({ Z, sky, near, act, stream, busy, origin, tug }) {
  let on = null, held = null, acc = 0, eye = null, hit = V(), star = null, el = null, ring = null; const o = V(), d = V(), v = V(), w = V(), vel = [0, 0, 0];
  const me = { over: null, out: false, big: null, loud: () => false, get held() { return held; }, pull: 0, q: null, get star() { return star; },
    look(dt, he, free, clear) {
      if (!he || !free) { if (held) drop(); on = me.over = null; eye = null; return; } eye = he.eye; if (held) { me.over = held; return; } const cp = Math.cos(eye.pitch); o.set(eye.x, eye.y, eye.z).sub(origin); d.set(Math.sin(eye.yaw) * cp, Math.sin(eye.pitch), Math.cos(eye.yaw) * cp); on = null; if (clear === false) { me.over = null; return; }
      const by = (x, y, z, r, reach) => { v.set(x, y, z).sub(o); const l = v.length(), a = v.dot(d); return l < reach && a > 0 && v.addScaledVector(d, -a).length() < r ? l : 0; }, out = Math.sin(Z.arm), up = Math.cos(Z.arm);
      for (const h of [1, 0.55, 0.1]) if (by(lever.x + Math.cos(LEVER.a) * out * LEVER.long * h, LEVER.y + up * LEVER.long * h, lever.z + Math.sin(LEVER.a) * out * LEVER.long * h, 0.2, 2.5)) on = 'lever';
      if (!on && Z.k < 0.6 && (by(cord.x, CORD.y - 0.05, cord.z, 0.2, 2.2) || by(cord.x, CORD.y + 0.35, cord.z, 0.14, 2.2))) on = 'cord'; if (!on && Z.k >= 0.6 && by(cord.x, CORD.y - 0.05, cord.z, 0.22, 2.2)) on = 'cord';
      if (!on && Z.lid && (by(0, -0.35, (STEPS.z0 + STEPS.z1) / 2, 0.75, 3.2) || by(STEPS.x * 0.7, 0, (STEPS.z0 + STEPS.z1) / 2, 0.55, 2.8))) on = 'steps'; if (!on && Z.s < 0.03) { v.copy(o); v.y -= GLOBE.y; const b = v.dot(d), q = b * b - v.lengthSq() + GLOBE.r * GLOBE.r; if (q > 0 && -b - Math.sqrt(q) > 0 && -b - Math.sqrt(q) < 2.6) { on = 'globe'; hit.copy(v).addScaledVector(d, -b - Math.sqrt(q)); } }
      me.over = on;
    },
    // where on Earth he points, or null
    place() { return on === 'globe' || held === 'globe' ? placeOf(Z.q, hit.x, hit.y, hit.z) : null; },
    tip() { const k = (c) => `<span class="cap">${c}</span>`; if (held) return ''; return on === 'lever' ? `${Z.to < MAX ? `${k('E')} ${t('k_out')}` : ''}${Z.to > 0 ? ` &nbsp; ${k('Q')} ${t('k_in')}` : ''}` : on === 'cord' ? `${k('E')} ${t(Z.on ? 'k_open' : 'k_shut')}` : on === 'steps' ? `${k('E')} ${t('k_away')}` : on === 'globe' ? `${t('k_roll')} &nbsp; ${k('E')} ${t('k_pin')}` : ''; },
    click(e) { if (!on) return e === 'E' ? false : pick(); if (on === 'steps') { if (e === 'E') me.out = true; return true; } if (on === 'cord') { act('zavese', { k: 'cord' }); return true; } if (on === 'lever') { if (e === 'E') { act('poluga', { k: 'pull', by: 1 }); return true; } held = 'lever'; acc = 0; me.moved = 0; return true; } if (e === 'E') { const p = me.place(), mine = Z.pin(); act('globus', mine && Math.abs(mine.lat - p.lat) < 4 && Math.abs(mine.lon - p.lon) < 6 ? { k: 'pin', off: 1, lat: 0, lon: 0 } : { k: 'pin', lat: +p.lat.toFixed(3), lon: +p.lon.toFixed(3) }); return true; } if (busy()) return true; held = 'globe'; me.q = Z.q.slice(); vel.fill(0); return true; },
    key(c) { if (c === 'KeyQ' && on === 'lever') { act('poluga', { k: 'pull', by: -1 }); return true; } return false; },
    // the mouse while he holds: true = it is the thing's, not his eyes'
    grip(dt, mx, my, l) {
      if (!held) return false; if (!l) { drop(); return false; }
      if (held === 'lever') { acc += my; me.moved += Math.abs(my); while (Math.abs(acc) > PULL) { const by = Math.sign(acc); acc -= by * PULL; act('poluga', { k: 'pull', by }); } me.pull = clamp(acc / PULL, -1, 1); tug(me.pull); return true; }
      const a = mx * FEEL.ROLL, b = my * FEEL.ROLL, y = eye ? eye.yaw : 0; me.q = rollBy(me.q, y, 0, a, b); const h = Math.max(dt, 1e-3), k = 1 - Math.exp(-dt * 14), T = [-Math.cos(y) * b / h, a / h, Math.sin(y) * b / h]; for (let i = 0; i < 3; i++) vel[i] += (T[i] - vel[i]) * k; stream(me.q); return true;
    },
    frame(dt, ok) { if (!star) return; star.t += dt; if (!ok || star.t > 14) hide(); },
    // the last thing before the picture, with the camera where it is
    see(cam) { if (!star) return; cam.updateMatrixWorld(); star.at(w); w.add(origin); v.copy(w).project(cam); const inn = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1, x = (v.x * 0.5 + 0.5) * innerWidth, y = (0.5 - v.y * 0.5) * innerHeight; el.style.display = ring.style.display = inn ? '' : 'none'; ring.style.transform = `translate(${x - 11}px,${y - 11}px)`; el.style.transform = `translate(${x + (x > innerWidth - 260 ? -el.offsetWidth - 18 : 18)}px,${Math.min(y - 12, innerHeight - 74)}px)`; },
    hide: () => hide(),
  };
  function drop() { if (held === 'globe') act('globus', { k: 'roll', q: me.q.map((x) => +x.toFixed(5)), v: vel.map((x) => +clamp(x, -6, 6).toFixed(3)) }); else if (held === 'lever' && me.moved < 6) act('poluga', { k: 'pull', by: 1 }); held = null; me.q = null; me.pull = 0; acc = 0; }
  function hide() { star = null; if (el) el.style.display = ring.style.display = 'none'; }
  function show(name, ly, at, T) { if (!el) { ring = document.createElement('div'); ring.style.cssText = 'position:fixed;left:0;top:0;width:20px;height:20px;border:1px solid #ffd08a;border-radius:50%;pointer-events:none;z-index:4;opacity:.8'; el = document.createElement('div'); el.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:4;font:500 14px/1.35 system-ui,sans-serif;color:#ffe9c8;text-shadow:0 1px 3px #000,0 0 10px #000;white-space:nowrap'; document.body.append(ring, el); }
    el.textContent = ''; const L = [name || t('k_noname'), ly ? far(ly) : t('k_nofar'), ly ? ago(ly) : '']; L.forEach((s, i) => { if (!s) return; const q = document.createElement('div'); q.textContent = s; if (!i) q.style.cssText = 'font-weight:700;font-size:16px;color:#ffd08a'; el.append(q); }); el.style.display = ring.style.display = ''; star = { name, ly, at, t: 0, T }; }
  // the star nearest to where he looks, bright ones a little sooner; out among the galaxies, a galaxy
  function pick() {
    if (Z.k < 0.97 || !eye) return false; let best = null, bs = 0.034; const try1 = (x, name, ly, f, m) => { v.copy(x).sub(o); const l = v.length(); if (l < 0.2) return; const a = Math.acos(clamp(v.dot(d) / l, -1, 1)) + m; if (a < bs) { bs = a; best = [name, ly, f]; } };
    if (Z.s < 3.4) { const S = sky.data; for (let i = 0; i < S.n; i++) try1(sky.at(i, w), S.names[i] || '', S.ly[i], (q) => sky.at(i, q), Z.s > 2.6 ? 0.004 : 0.002 * Math.max(0, S.mag[i])); if (Z.s > 2.7) try1(w.set(...C), t('k_sun'), 0, (q) => q.set(...C), 0); }
    else if (Z.s > 4.5 && Z.s < 5.6) for (const g of near.named) try1(near.at(g, w), g.name, g.ly, (q) => near.at(g, q), 0);
    if (best) { show(...best); return true; } if (star) { hide(); return true; } return false;
  }
  return me;
}
