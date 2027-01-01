// What one does here with his hands: the lever (E or Q, or held with the left button and pulled), the cord, the globe (held and rolled; leaning over it: pogodi/), and out in the dark a click on a star. It speaks to main.js the way
// the cosy room's glass wall does (`wall` in what a room's build gives back): look, tip, click, key, grip. What it does goes to everybody through the door; the label at a star is only his.
import * as THREE from 'three';
import { FEEL, GLOBE, LEVER, CORD, STEPS, STAIRS, BALL, lever, cord, rollBy, placeOf } from './index.js';
import { MAX, C } from './trip.js';
import { t, lang } from '../../words.js';
import { BUTTONS } from './change-view.js';
// THE WHEEL OUT IN SPACE: down is out, up is in. The first notch sets off for the next level; rolled on past PER, the one after it, and so on. PER: wheel units a level (a notch is about 100); LEAST: less than this is a brush of a touchpad; REST: ms without a roll that ends one go
export const WHEEL = { PER: 375, LEAST: 40, REST: 450 };
export function wheeler() {
  let acc = 0, dir = 0, base = 0, last = -1e9;
  // d: the wheel's deltaY; to: where the trip is headed now; now: ms -> the level to head for, or null
  return (d, to, now) => { if (!d) return null; const way = Math.sign(d); if (now - last > WHEEL.REST || way !== dir) { acc = 0; dir = way; base = to; } last = now; acc += Math.min(120, Math.abs(d)); if (acc < WHEEL.LEAST) return null; const want = Math.max(0, Math.min(MAX, base + way * Math.ceil(acc / WHEEL.PER))); return want === to || (want - to) * way < 0 ? null : want; };
}
export const PULL = 85, LASER = 0.28;   // s: the click held on a world this long is the laser   // mouse counts for one step of the lever
const V = () => new THREE.Vector3(), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const ago = (ly, year = 1970 + Date.now() / 31556952e3) => { const y = Math.floor(year - ly), sr = lang() !== 'en'; if (ly > 20000) { const m = ly >= 1e6 ? [ly / 1e6, sr ? 'miliona godina' : 'million years'] : [ly / 1000, sr ? 'hiljada godina' : 'thousand years'], n = num(m[0], m[0] < 10 ? 1 : 0); return sr ? `svetlo krenulo pre ${n} ${m[1]}` : `its light left ${n} ${m[1]} ago`; } return y > 0 ? (sr ? `svetlo krenulo ${y}.` : `its light left in ${y}`) : sr ? `svetlo krenulo ${1 - y}. pre nove ere` : `its light left in ${1 - y} BC`; };
const num = (v, d) => v.toLocaleString(lang() === 'en' ? 'en' : 'sr-Latn', { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const far = (ly) => (ly >= 1e6 ? `${num(ly / 1e6, ly < 1e7 ? 1 : 0)} ${lang() === 'en' ? 'million light years' : 'miliona svetlosnih godina'}` : `${num(ly, ly < 100 ? 1 : 0)} ${lang() === 'en' ? 'light years' : 'svetlosnih godina'}`);

// Z: what the room is now: { s, k, q (the globe's turn), arm (the lever's lean) }, sky, gal: the pictures' own sums, act(use, msg), stream(q)
export function hands({ Z, sky, near, act, stream, busy, origin, tug, pair, tinker, sand }) {
  const G = { g: 0, far: 2, p: [0, 0, 0], v: [0, 0, 0], t: 0 }; let on = null, held = null, acc = 0, eye = null, hit = V(), star = null, el = null, ring = null; const o = V(), d = V(), v = V(), w = V(), vel = [0, 0, 0];
  const named = []; let seen = null, seenT = 0; const roll = wheeler();
  let zap = null;   // (the click held on a world: a short one picks it, held on it is the laser)
  const me = { sign: null, head: null, over: null, out: false, big: null, loud: () => false, get held() { return held; }, get galaxy() { return held === 'galaxy' ? G : null; }, pull: 0, q: null, get star() { return star; }, get yaw() { return eye ? eye.yaw : null; },
    look(dt, he, free, clear) {
      // where his head is, whichever way it is turned (the eyes themselves come forward as he looks down: signs hung off them would run from him)
      if (he) me.head = [he.x - origin.x, he.eye.y - origin.y, he.z - origin.z];
      if (!he || !free) { if (held) drop(); on = me.over = null; eye = null; tinker.eyeAt = null; tinker.hover = tinker.mark = null; me.sign = null; seen = null; tinker.btn = -1; if (!he) tinker.off(); return; } eye = he.eye; const cp = Math.cos(eye.pitch); o.set(eye.x, eye.y, eye.z).sub(origin); d.set(Math.sin(eye.yaw) * cp, Math.sin(eye.pitch), Math.cos(eye.yaw) * cp); tinker.eyeAt = { o: [o.x, o.y, o.z], d: [d.x, d.y, d.z] };   // (where he looks from and along: the laser, what is in his hand)
      if (sand.held) { on = me.over = 'carry'; tinker.hover = tinker.mark = null; tinker.btn = -1; me.sign = null; return; }
      if (held) { me.over = held; return; } on = null; tinker.hover = tinker.mark = null; me.sign = null; tinker.btn = -1; if (clear === false) { me.over = null; return; }
      const by = (x, y, z, r, reach) => { v.set(x, y, z).sub(o); const l = v.length(), a = v.dot(d); return l < reach && a > 0 && v.addScaledVector(d, -a).length() < r ? l : 0; }, out = Math.sin(Z.arm), up = Math.cos(Z.arm);
      for (const h of [1, 0.55, 0.1]) if (by(lever.x + Math.cos(LEVER.a) * out * LEVER.long * h, LEVER.y + up * LEVER.long * h, lever.z + Math.sin(LEVER.a) * out * LEVER.long * h, 0.2, 2.5)) on = 'lever';
      if (!on && Z.k < 0.6 && (by(cord.x, CORD.y - 0.05, cord.z, 0.2, 2.2) || by(cord.x, CORD.y + 0.35, cord.z, 0.14, 2.2))) on = 'cord'; if (!on && Z.k >= 0.6 && by(cord.x, CORD.y - 0.05, cord.z, 0.22, 2.2)) on = 'cord';
      if (STAIRS && !on && Z.lid && (by(0, -0.35, (STEPS.z0 + STEPS.z1) / 2, 0.75, 3.2) || by(STEPS.x * 0.7, 0, (STEPS.z0 + STEPS.z1) / 2, 0.55, 2.8))) on = 'steps'; if (!on && Z.s < 0.03) { v.copy(o); v.y -= GLOBE.y; const b = v.dot(d), q = b * b - v.lengthSq() + GLOBE.r * GLOBE.r; if (q > 0 && -b - Math.sqrt(q) > 0 && -b - Math.sqrt(q) < 2.6) { on = 'globe'; hit.copy(v).addScaledVector(d, -b - Math.sqrt(q)); } }
      if (!on) on = tinker.aim(o, d);
      if (!on && pair.on() > 0.5) for (let g = 0; g < 2; g++) { const c = pair.core(g); if (by(c.x, c.y, c.z, 0.55, 8)) { on = 'galaxy'; G.g = g; } }
      me.over = on;
      // out there, what he looks at has an outline: the lever, the cord and the magic ball draw their lines, the rest wears the ring; a star with a name says it
      if (Z.k >= 0.6) {
        if (on === 'lever' || on === 'cord') me.sign = on; else if (by(BALL.x, 1.0, BALL.z, 0.25, 2.8)) { me.sign = 'kugla'; tinker.mark = { x: BALL.x, y: 1.0, z: BALL.z, r: 0.22 }; }
        if (on === 'globe') tinker.mark = { x: 0, y: GLOBE.y, z: 0, r: GLOBE.r };
        if (on === 'galaxy') { const c = pair.core(G.g); tinker.mark = { x: c.x, y: c.y, z: c.z, r: 0.55 }; }
        if ((seenT -= dt) <= 0) { seenT = 0.15; seen = on || me.sign ? null : named_(); }
        const behind = () => { if (Z.s >= 0.03) return false; v.copy(o); v.y -= GLOBE.y; const b = v.dot(d); return b < 0 && b * b - v.lengthSq() + GLOBE.r * GLOBE.r > 0; };   // (no star's name through the Earth)
        if (on || me.sign || behind()) seen = null; else if (seen) { seen.at(w); tinker.mark = { x: w.x, y: w.y, z: w.z, r: Math.hypot(w.x - o.x, w.y - o.y, w.z - o.z) * 0.018 }; }
      } else seen = null;
    },
    // the mouse wheel out in space (pogodi's wall passes it on). Not with a world in his hand (it would be left behind)
    get travels() { return Z.k >= 1 && !sand.held; },
    travel(d) { const to = roll(d, Z.to, performance.now()); if (to != null) act('poluga', { k: 'wheel', to }); },
    // where on Earth he points, or null
    place() { return on === 'globe' || held === 'globe' ? placeOf(Z.q, hit.x, hit.y, hit.z) : null; },
    tip() { const k = (c) => `<span class="cap">${c}</span>`; if (held) return ''; if (on === 'carry') return t('k_carry'); const out = Z.k >= 0.6, body = (id) => tinker.nameOf(id), say = (n) => (out ? `<b style="color:#ffd08a">${n}</b> &nbsp; ` : ''); const b = tinker.sel && tinker.bodies.get(tinker.sel), bn = on === 'btn' ? BUTTONS[tinker.btn] : null; return on === 'lever' ? say(t('k_lever')) + `${Z.to < MAX ? `${k('E')} ${t('k_out')}` : ''}${Z.to > 0 ? ` &nbsp; ${k('Q')} ${t('k_in')}` : ''}` : on === 'cord' ? say(t('k_cord')) + `${k('E')} ${t(Z.on ? 'k_open' : 'k_shut')}` : on === 'steps' ? `${k('E')} ${t('k_away')}` : on === 'globe' ? say(body('zemlja')) + t('k_roll') : on === 'galaxy' ? say(t('k_galaxy')) + t('k_throw') : on === 'planet' ? say(body(tinker.hover)) + `${k('E')} ${t(tinker.hover === 'sunce' && tinker.kindOf('sunce') === 's' ? 'k_pick_sun' : tinker.kindOf(tinker.hover) === 'p' || tinker.kindOf(tinker.hover) === 'm' ? 'k_pick' : 'k_pick_it')}${tinker.kindOf(tinker.hover) === 's' || tinker.kindOf(tinker.hover) === 'h' || tinker.kindOf(tinker.hover) === 'n' ? '' : ` &nbsp; ${t('k_laser')}`}` : on === 'btn' ? say(b ? body(tinker.sel) : '') + `${k('E')} ${t(bn === 'stop' && !sand.rate() ? 'k_pl_go' : 'k_pl_' + bn)}` : seen ? say(seen.name) : ''; },
    click(e) { if (on === 'carry') { if (e === 'E') sand.down(); else sand.throw(); return true; } if (on === 'planet') { if (e === 'E') { tinker.sel = tinker.hover; return true; } held = 'laser'; zap = { id: tinker.hover, t: 0 }; return true; } if (on === 'btn') { const k = BUTTONS[tinker.btn]; if (!sand.press(k, tinker.sel)) { if (k === 'reset') act('planeta', { k }); else if (tinker.sel) act('planeta', { k, id: tinker.sel }); } return true; } if (!on) { if (tinker.sel && e !== 'E') { tinker.sel = null; return true; } return e === 'E' ? false : pick(); } if (on === 'steps') { if (e === 'E') me.out = true; return true; } if (on === 'cord') { act('zavese', { k: 'cord' }); return true; } if (on === 'galaxy') { const c = pair.core(G.g); G.p = [c.x, c.y, c.z]; G.v = [0, 0, 0]; G.t = 0; if (e === 'E') { throwIt(); return true; } held = 'galaxy'; v.copy(c).add(origin); G.far = clamp(Math.hypot(v.x - eye.x, v.y - eye.y, v.z - eye.z), 1.3, 5); return true; } if (on === 'lever') { if (e === 'E') { act('poluga', { k: 'pull', by: 1 }); return true; } held = 'lever'; acc = 0; me.moved = 0; return true; } if (busy()) return true; held = 'globe'; me.q = Z.q.slice(); vel.fill(0); return true; },
    key(c) { if (c === 'KeyQ' && on === 'lever') { act('poluga', { k: 'pull', by: -1 }); return true; } return false; },
    // the mouse while he holds: true = it is the thing's, not his eyes'
    grip(dt, mx, my, l) {
      if (!held) return false; if (!l) { drop(); return false; }
      // the laser: held past a moment it fires where he looks, and his eyes and flight stay his
      if (held === 'laser') { zap.t += dt; if (zap.t > LASER && eye) { const cp = Math.cos(eye.pitch); tinker.fire = { o: [eye.x - origin.x, eye.y - origin.y, eye.z - origin.z], d: [Math.sin(eye.yaw) * cp, Math.sin(eye.pitch), Math.cos(eye.yaw) * cp], yaw: eye.yaw }; } return false; }
      // the galaxy hangs before his eyes, which stay his: he looks and flies, and it comes with him
      if (held === 'galaxy') { if (!eye) return false; const cp = Math.cos(eye.pitch), h = Math.max(dt, 1e-3), k = 1 - Math.exp(-dt * 10), to = [eye.x - origin.x + Math.sin(eye.yaw) * cp * G.far, eye.y - origin.y + Math.sin(eye.pitch) * G.far, eye.z - origin.z + Math.cos(eye.yaw) * cp * G.far], q = 1 - Math.exp(-dt * 9); for (let i = 0; i < 3; i++) { const was = G.p[i]; G.p[i] += (to[i] - G.p[i]) * q; G.v[i] += ((G.p[i] - was) / h - G.v[i]) * k; } G.t += dt; pair.stream([G.g, ...G.p.map((x) => +x.toFixed(2))]); return false; }
      if (held === 'lever') { acc += my; me.moved += Math.abs(my); while (Math.abs(acc) > PULL) { const by = Math.sign(acc); acc -= by * PULL; act('poluga', { k: 'pull', by }); } me.pull = clamp(acc / PULL, -1, 1); tug(me.pull); return true; }
      const a = mx * FEEL.ROLL, b = my * FEEL.ROLL, y = eye ? eye.yaw : 0; me.q = rollBy(me.q, y, 0, a, b); const h = Math.max(dt, 1e-3), k = 1 - Math.exp(-dt * 14), T = [-Math.cos(y) * b / h, a / h, Math.sin(y) * b / h]; for (let i = 0; i < 3; i++) vel[i] += (T[i] - vel[i]) * k; stream(me.q); return true;
    },
    frame(dt, ok) { if (!star) return; star.t += dt; if (!ok || star.t > 14) hide(); },
    // the last thing before the picture, with the camera where it is
    see(cam) { if (!star) return; cam.updateMatrixWorld(); star.at(w); w.add(origin); v.copy(w).project(cam); const inn = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1, x = (v.x * 0.5 + 0.5) * innerWidth, y = (0.5 - v.y * 0.5) * innerHeight; el.style.display = ring.style.display = inn ? '' : 'none'; ring.style.transform = `translate(${x - 11}px,${y - 11}px)`; el.style.transform = `translate(${x + (x > innerWidth - 260 ? -el.offsetWidth - 18 : 18)}px,${Math.min(y - 12, innerHeight - 74)}px)`; },
    hide: () => hide(),
  };
  // let go: it flies on as the hand was going; let go of without a swing it goes at the other one, a little past its side
  function throwIt() { let vel = G.v.slice(); if (Math.hypot(...vel) < 0.25) { const c = pair.core(1 - G.g), d = [c.x - G.p[0], c.y - G.p[1], c.z - G.p[2]], l = Math.hypot(...d) || 1; vel = [d[0] / l * 0.5 - d[2] / l * 0.2, d[1] / l * 0.5, d[2] / l * 0.5 + d[0] / l * 0.2]; } const s = Math.min(1, 1.6 / (Math.hypot(...vel) || 1)); act('baci', { k: 'throw', g: G.g, p: G.p.map((x) => +x.toFixed(3)), v: vel.map((x) => +(x * s).toFixed(3)) }); }
  function drop() { if (held === 'laser') { if (zap.t <= LASER) tinker.sel = zap.id; tinker.fire = null; zap = null; } if (held === 'galaxy') throwIt(); if (held === 'globe') act('globus', { k: 'roll', q: me.q.map((x) => +x.toFixed(5)), v: vel.map((x) => +clamp(x, -6, 6).toFixed(3)) }); else if (held === 'lever' && me.moved < 6) act('poluga', { k: 'pull', by: 1 }); held = null; me.q = null; me.pull = 0; acc = 0; }
  function hide() { star = null; if (el) el.style.display = ring.style.display = 'none'; }
  function show(name, ly, at, T) { if (!el) { ring = document.createElement('div'); ring.style.cssText = 'position:fixed;left:0;top:0;width:20px;height:20px;border:1px solid #ffd08a;border-radius:50%;pointer-events:none;z-index:4;opacity:.8'; el = document.createElement('div'); el.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:4;font:500 14px/1.35 system-ui,sans-serif;color:#ffe9c8;text-shadow:0 1px 3px #000,0 0 10px #000;white-space:nowrap'; document.body.append(ring, el); }
    el.textContent = ''; const L = [name || t('k_noname'), ly ? far(ly) : t('k_nofar'), ly ? ago(ly) : '']; L.forEach((s, i) => { if (!s) return; const q = document.createElement('div'); q.textContent = s; if (!i) q.style.cssText = 'font-weight:700;font-size:16px;color:#ffd08a'; el.append(q); }); el.style.display = ring.style.display = ''; star = { name, ly, at, t: 0, T }; }
  // a star (or out among the galaxies a galaxy) with a name, right where he looks
  function named_() {
    let best = null, bs = 0.016; const try1 = (x, name, f) => { v.copy(x).sub(o); const l = v.length(); if (l < 0.2) return; const a = Math.acos(clamp(v.dot(d) / l, -1, 1)); if (a < bs) { bs = a; best = { name, at: f }; } };
    if (Z.s < 3.4) { const S = sky.data; if (!named.length) for (let i = 0; i < S.n; i++) if (S.names[i]) named.push(i); for (const i of named) try1(sky.at(i, w), S.names[i], (q) => sky.at(i, q)); }
    else if (Z.s > 4.5 && Z.s < 5.6) for (const g of near.named) try1(near.at(g, w), g.name, (q) => near.at(g, q));
    return best;
  }
  // the star nearest to where he looks, bright ones a little sooner; out among the galaxies, a galaxy
  function pick() {
    if (Z.k < 0.97 || !eye) return false; let best = null, bs = 0.034; const try1 = (x, name, ly, f, m) => { v.copy(x).sub(o); const l = v.length(); if (l < 0.2) return; const a = Math.acos(clamp(v.dot(d) / l, -1, 1)) + m; if (a < bs) { bs = a; best = [name, ly, f]; } };
    if (Z.s < 3.4) { const S = sky.data; for (let i = 0; i < S.n; i++) try1(sky.at(i, w), S.names[i] || '', S.ly[i], (q) => sky.at(i, q), Z.s > 2.6 ? 0.004 : 0.002 * Math.max(0, S.mag[i])); if (Z.s > 2.7) try1(w.set(...C), t('k_sun'), 0, (q) => q.set(...C), 0); }
    else if (Z.s > 4.5 && Z.s < 5.6) for (const g of near.named) try1(near.at(g, w), g.name, g.ly, (q) => near.at(g, q), 0);
    if (best) { show(...best); return true; } if (star) { hide(); return true; } return false;
  }
  return me;
}
