// VINDOUS 95: a PC that is off starts up under who sits down at it. His finger on the big button, a click, the fan, the disk, a beep, white lines on black, then the sky, the word and the bus (boot-pic.js)
// over a plain bar that shows what is really loading behind it; then the desktop. On it stays on for everybody; BOOT.IDLE after the last one got up it goes off by itself.
// Who stands behind him sees the same on his monitor. The room holds only when it was pressed, when it was done and since when nobody sits there (power.js); everything else is read off that.
import * as THREE from 'three';
import { BOOT, BLOCKS, PCS, blocks, clamp, ease, power } from './power.js';
import { steps, bar, PW, PH } from './boot-pic.js';
import { kitOf } from '../../sound/thump.js';
export const KEYS = 24;   // (the pulse numbers from here on: each PC's own lights)

// ---- what stands on the monitor
const LINES = [[0.0, 'SYSTEM BIOS  v2.04'], [0.05, 'CPU 133 MHz, 512K CACHE'], [0.09, ''], [0.1, 'MEM'], [0.42, ''], [0.44, 'KEYBOARD ....... OK'], [0.5, 'MOUSE .......... OK'], [0.56, 'DRIVE A: ....... 1.44 MB'], [0.62, 'DRIVE C: ....... 1275 MB'], [0.7, ''], [0.71, 'STARTING FROM C:']], RAM = 65536;
const frameKey = (age, k, ready) => { const t = age - BOOT.WAKE; return t < 0 ? 'off' : age < BOOT.SKY || !ready ? `t${LINES.filter((l) => l[0] <= t).length}m${Math.min(16, Math.floor((t - 0.1) * 52))}` : 'b' + k; };
function frame(x, w, h, age, k, pic) {
  const t = age - BOOT.WAKE; x.save(); x.setTransform(w / PW, 0, 0, h / PH, 0, 0); if (age >= BOOT.SKY && pic) { x.imageSmoothingQuality = 'high'; x.drawImage(pic, 0, 0, PW, PH); bar(x, k); x.restore(); return; }
  x.fillStyle = '#000'; x.fillRect(0, 0, PW, PH); if (t >= 0) { x.font = '600 38px "Courier New", Consolas, monospace'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#e8e8e8'; let y = 90; for (const [at, s] of LINES) { if (at > t) break; const m = Math.min(RAM, Math.floor((t - 0.1) * 52) * 4096); x.fillText(s === 'MEM' ? `MEMORY TEST : ${String(Math.max(0, m)).padStart(6)}K${m >= RAM ? ' OK' : ''}` : s, 70, y); y += 54; } if (Math.floor(t * 6) % 2 === 0) x.fillRect(70, y - 26, 22, 30); } x.restore();
}

// ---- the big button on the desk, right behind his mouse, its ring lit while the PC is on. The small red light on the monitor's edge is always on: how one finds it in the dark
const BTN = { x: -0.2, z: -0.115 };
export function buttons(p, spots, depth, top, screen) {
  for (const s of spots) { const d = depth(s); p.at(s.x, s.up || 0, s.z, s.yaw); p.box(0.1, 0.016, 0.1, { x: BTN.x, y: top + 0.008, z: d + BTN.z, color: 0xcfc6ae, mat: 'paint', gloss: 0.35 }); p.cyl(0.043, 0.045, 0.006, 20, { x: BTN.x, y: top + 0.019, z: d + BTN.z, color: 0x3a3a42, mat: 'metal' }); p.ring(0.04, 0.0032, { x: BTN.x, y: top + 0.0225, z: d + BTN.z, rx: Math.PI / 2, color: 0x7dff9a, mat: 'glow', bright: 1.2, pulse: KEYS + s.n }, 3, 20);
    p.box(0.007, 0.005, 0.003, { x: -(screen.w / 2 - 0.02), y: screen.y - screen.h / 2 - 0.0095, z: d, color: 0xff5a2a, mat: 'glow', bright: 1.7 }); p.end(); }
}

// ---- sounds, from where the PC stands; quiet
export function sounds(snd) {
  const K = kitOf(snd), go = (x, z, near, v, f) => { const s = K.ready(); if (!s) return; const A = s.ctx(), g = A.createGain(); g.gain.value = v; g.connect(s.spot(x, z, near)); f(A, g, A.currentTime + 0.004, s); };   // (v: how loud: tools/boot-sound.mjs measures it)
  return {
    click: (x, z) => go(x, z, 1.1, 1.4, (A, g, T) => { K.hiss(A, g, T, 0.02, 0.2, 1500, 1.6); K.tone(A, g, 170, T, 0.05, 'sine', 0.16, 80); K.hiss(A, g, T + 0.1, 0.016, 0.1, 2300, 2); }),
    fan: (x, z) => go(x, z, 1.0, 1.8, (A, g, T, s) => { const n = A.createBufferSource(), F = A.createBiquadFilter(), e = A.createGain(), o = A.createOscillator(), oe = A.createGain(); n.buffer = s.noise(); n.loop = true; F.type = 'bandpass'; F.Q.value = 0.9; F.frequency.setValueAtTime(130, T); F.frequency.exponentialRampToValueAtTime(760, T + 1.7); F.frequency.exponentialRampToValueAtTime(380, T + 3.6); e.gain.setValueAtTime(0.0001, T); e.gain.exponentialRampToValueAtTime(0.085, T + 1.3); e.gain.exponentialRampToValueAtTime(0.0001, T + 4.4); n.connect(F); F.connect(e); e.connect(g); o.type = 'triangle'; o.frequency.setValueAtTime(34, T); o.frequency.exponentialRampToValueAtTime(118, T + 1.9); oe.gain.setValueAtTime(0.0001, T); oe.gain.exponentialRampToValueAtTime(0.03, T + 1.2); oe.gain.exponentialRampToValueAtTime(0.0001, T + 4.4); o.connect(oe); oe.connect(g); for (const q of [n, o]) { q.start(T); q.stop(T + 4.5); } }),
    beep: (x, z) => go(x, z, 1.1, 2.4, (A, g, T) => K.tone(A, g, 988, T, 0.13, 'square', 0.03)),
    disk: (x, z, n) => go(x, z, 0.9, 1.8, (A, g, T) => { for (let i = 0, t = T; i < n; i++, t += 0.022 + Math.random() * 0.045) { K.hiss(A, g, t, 0.012, 0.07 + Math.random() * 0.05, 1300 + Math.random() * 900, 4); K.tone(A, g, 240 + Math.random() * 60, t, 0.014, 'square', 0.012); } }),
    // done: an accordion's breath, a step up into an open chord, a small bell on top. Made up here
    chord: (x, z) => go(x, z, 1.4, 2.2, (A, g, T) => { const F = A.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = 1700; F.connect(g); const reed = (f, t, d, v, f0) => { for (const c of [0.996, 1.005]) { const o = A.createOscillator(), e = A.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime((f0 || f) * c, t); if (f0) o.frequency.exponentialRampToValueAtTime(f * c, t + 0.09); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(v, t + 0.07); e.gain.linearRampToValueAtTime(v * 0.75, t + d * 0.55); e.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(e); e.connect(F); o.start(t); o.stop(t + d + 0.02); } };
      reed(196, T, 0.24, 0.02); reed(293.66, T, 0.24, 0.016); for (const [f, f0, v] of [[146.83, 0, 0.022], [220, 0, 0.017], [329.63, 293.66, 0.016], [369.99, 349.23, 0.015], [493.88, 0, 0.011]]) reed(f, T + 0.2, 1.35, v, f0); K.tone(A, g, 1479.98, T + 0.26, 0.9, 'sine', 0.022); K.tone(A, g, 1108.73, T + 0.38, 0.9, 'sine', 0.014); }),
  };
}

// ---- in the room. o: { kit, spots, canvas(w, h), sheet(spot, map, k), depth(spot), top, desk: () => { desk, at, cur } }
export function boots(o) {
  const { kit, spots } = o, r = kit.room, pu = kit.pulse, SND = sounds(kit.snd), seen = new Map(), lit = Array(PCS).fill(0), glow = Array(PCS).fill(0), said = {}, spot = spots.map((s) => { const c = Math.cos(r.yaw), n = Math.sin(r.yaw); return [r.x + s.x * c + s.z * n, r.z - s.x * n + s.z * c]; }); let mine = null, pic = null, picAt = 0;
  const D = () => kit.door(), S = () => kit.state().power, act = (k, n) => D().act(`${r.id}/power`, { k, n }), tell = (k, n) => { const t = D().now(); if (t - (said[k + n] ?? -9) < 3) return; said[k + n] = t; act(k, n); };
  // the picture is painted while the white lines run, a step a frame; kept a minute
  const paint = (t) => { picAt = t; if (!pic) { const c = document.createElement('canvas'); c.width = PW; c.height = PH; pic = { c, x: c.getContext('2d'), i: 0 }; } if (pic.i < steps.length) { pic.x.save(); steps[pic.i](pic.x); pic.x.restore(); pic.i++; } return pic.i >= steps.length ? pic.c : null; };
  // how much of what he waits for is here: our picture, and the page of the game that loads behind it (door.fetch, as he sat down)
  const loaded = () => { const v = pic ? pic.i / steps.length : 0, d = D(), X = d._ && d._.X, B = mine.game && X && X.boxes.get(`${r.id}/${mine.game}`); let g = mine.asked ? 1 : 0; if (B) { let doc = ''; try { doc = B.frame.contentWindow.location.href !== 'about:blank' ? B.frame.contentDocument.readyState : ''; } catch { /* not ours to look into */ } g = B.ready ? 1 : B.hereAt ? 0.7 : doc === 'interactive' || doc === 'complete' ? 0.5 : doc ? 0.3 : 0.1; } return g >= 1 && v >= 1 ? 1 : 0.35 * v + 0.65 * g; };
  // what is heard at which moment, once, by whoever is near; the disk rattles with every new block
  const cues = (q, age, n, k) => { const P = spot[n], was = q.last ?? age - 0.05; q.last = age; for (const [at, f] of [[BOOT.PRESS, () => { SND.click(...P); SND.fan(...P); }], [BOOT.PRESS + 0.3, () => SND.disk(...P, 5)], [BOOT.WAKE + 0.14, () => SND.beep(...P)], [BOOT.WAKE + 0.5, () => SND.disk(...P, 7)]]) if (was < at && age >= at && age - at < 0.3) f(); if (k > (q.k || 0)) { if (age - was < 0.3) SND.disk(...P, Math.min(6, 2 + k - (q.k || 0))); q.k = k; } };
  // his hand to the button and back: 0..1
  const reach = (a) => (a < 0 ? 0 : a < BOOT.PRESS ? ease(clamp(a / 0.34)) : 1 - ease(clamp((a - BOOT.PRESS - 0.08) / 0.3)));
  const useOf = (n) => kit.uses.find((u) => u.name === String(n)), ageOf = (n) => (!D() ? -1 : mine && mine.n === n ? D().now() - mine.t0 : power.age(S(), n, D().now()));
  for (const s of spots) { const U = useOf(s.n), was = U.does, y = r.y + (s.up || 0) + o.top + 0.02, W = new THREE.Vector3(), Z = new THREE.Vector3();
    U.does = (...q) => { const d = was(...q); if (!d || !d.arm) return d; const arm = d.arm; return { ...d, arm(b, a, i, g, rt) {
      const e = arm(b, a, i, g, rt), A = ageOf(s.n), k = e && i === 1 ? reach(A) : 0; if (k <= 0) return e;
      Z.set(0.05, -0.78, 0.62).applyMatrix4(rt).normalize(); W.set(BTN.x + 0.012, 0, o.depth(s) + BTN.z + 0.02).applyMatrix4(rt); W.x += U.x; W.z += U.z; W.y = y + (1 - clamp((A - 0.3) / 0.1)) * 0.03 - (A > BOOT.PRESS - 0.03 && A < BOOT.PRESS + 0.1 ? 0.007 : 0); W.addScaledVector(Z, -0.175 * (b.B.handScale || 1));
      g.W.lerp(W, k); g.W.y += Math.sin(Math.PI * k) * 0.03; g.Z.lerp(Z, k).normalize(); if (k > 0.25) g.shape = 'point'; return g; } }; }; }
  // another man's monitor while it starts
  const others = (n, age, t) => {
    let q = seen.get(n); if (!q) { const c = o.canvas(480, 270); q = { ...c, m: o.sheet(spots[n], c.t, 0.0005), key: '' }; q.m.material.color.setScalar(1.12); seen.set(n, q); } const P = age >= BOOT.WAKE ? paint(t) : null, k = S()[n].up ? BLOCKS : blocks(age, P ? 0.999 : 0.3), key = frameKey(age, k, !!P);
    if (key !== q.key) { q.key = key; frame(q.x, 480, 270, P ? age : Math.min(age, BOOT.SKY - 0.001), k, P); q.t.needsUpdate = true; } cues(q, age, n, k); };
  const close = (n, sing) => { const q = seen.get(n); if (!q) return; kit.group.remove(q.m); q.m.geometry.dispose(); q.m.material.dispose(); q.t.dispose(); seen.delete(n); if (sing) SND.chord(...spot[n]); };
  // mine: before my eyes, on the desktop's own canvas. true: still starting
  const own = () => {
    const t = D().now(), age = t - mine.t0; if (t - (mine.at ?? t) > 0.4) mine.held = t + 0.7; mine.at = t;   // (the game's page held everything still: the bar still gets to its end before his eyes)
    const H = o.desk(), P = age >= BOOT.WAKE ? paint(t) : null, L = loaded(), k = mine.full ? BLOCKS : blocks(age, P ? L : Math.min(L, 0.9)), key = frameKey(age, k, !!P); if (H.cur) H.cur.visible = false; mine.U.bare = age < BOOT.PRESS + 0.34;
    if (key !== mine.key) { mine.key = key; frame(H.desk.x, H.desk.c.width, H.desk.c.height, P ? age : Math.min(age, BOOT.SKY - 0.001), k, P); H.at.m.material.map.needsUpdate = true; } cues(mine, age, mine.n, k); if (P && age >= BOOT.SKY && !mine.asked && (mine.seen = (mine.seen || 0) + 1) > 2) { mine.asked = true; mine.game = ahead(); }
    if (k >= BLOCKS && !mine.full) { mine.full = t; act('up', mine.n); } if (mine.full ? t < mine.full + BOOT.FULL : age < BOOT.MOST || t < (mine.held || 0)) return true;
    if (!mine.full) act('up', mine.n); SND.chord(...spot[mine.n]); mine.U.bare = false; mine = null; H.at.m.material.color.setScalar(1); H.desk.dirty = true; return false; };
  // the file of the game he will most likely play comes behind it, only the file: such a page, starting, holds everything still for a second or ten, and he may well want another one (it starts when his cursor rests on its icon: build.js)
  const ahead = () => { const G = o.desk().desk.games, id = Object.keys(G).find((q) => G[q].match), d = D(); if (id && d.warm) d.warm(id); return id; };
  const eyes = () => { const a = D().now() - mine.t0, k = a < BOOT.PRESS ? ease(clamp(a / 0.26)) : 1 - ease(clamp((a - BOOT.PRESS - 0.05) / 0.36)); return { pitch: -0.42 * k, yaw: -0.3 * k }; };
  // the hum of the fans: as many as are on (from next door too)
  const fans = () => { const q = kit.snd && kit.snd(), d = D(); if (!q || !q.pcs || !d) return; let n = 0; for (const s of spots) if (power.on(S(), s.n, d.now(), false)) n++; q.pcs.k = n ? 0.3 + 0.7 * n / PCS : 0; };
  return {
    // the room as build.js made it, with the button in it
    around(A) {
      for (const s of spots) { const p = A.play[s.n], n = s.n, { start, frame: run, end, wait } = p;
        p.start = (...q) => { start.apply(p, q); const t = D().now(), on = power.on(S(), n, t, false), age = on ? power.age(S(), n, t) : 0; act('on', n); if (age < 0) { ahead(); return; } close(n); mine = { n, t0: t - age, key: '', U: useOf(n), game: null, asked: false }; if (on) mine.last = age; own(); o.desk().at.m.material.color.setScalar(1.12); };   // (it starts already, somebody pressed it and got up: he sees the rest)
        p.frame = (dt, inp) => (mine && own() ? { num: null, bar: 0, done: false, open: null, eye: eyes() } : run.call(p, dt, inp));
        p.wait = (...q) => { if (!mine) wait.apply(p, q); };
        p.end = (...q) => { if (mine) { mine.U.bare = false; mine = null; } act('left', n); end.apply(p, q); }; }
      return { ...A, desk: () => (mine ? null : A.desk()), booting: () => !!mine, lit, hear: fans,
        frame(dt, t) {
          A.frame(dt, t); const d = D(); if (!d) return; const now = d.now(), Q = S(), taken = new Set(), me = d.me && d.people.get(d.me.id); for (const p of d.people.values()) if (p.use && p.use.startsWith(r.id + '/')) taken.add(p.use.slice(r.id.length + 1));
          for (const s of spots) {
            const n = s.n, my = !!mine && mine.n === n, sits = taken.has(String(n)), on = my || power.on(Q, n, now, sits), a = my ? now - mine.t0 : on ? power.age(Q, n, now) : -1, w = on && (a < 0 || a > BOOT.PRESS) ? 1 : 0;
            if (a >= 0 && !my) others(n, a, now); else if (seen.has(n)) close(n, on && !my);
            // its lights: the case, the keys and the ring come up with the fan; the monitor's own glow (it lies over the picture and would pale it) only when the desktop is there
            lit[n] += (w - lit[n]) * Math.min(1, dt * (w ? 5 : 3)); if (lit[n] < 0.01) lit[n] = 0; glow[n] = a >= 0 ? 0 : on ? Math.min(1, glow[n] + dt * 2) : lit[n] * glow[n]; pu[10 + n] *= glow[n]; pu[KEYS + n] = lit[n] * (s.team == null ? pu[8] : s.team ? pu[7] : pu[6]);
            if (Q[n] && !my) { if (!sits && !Q[n].left) tell('left', n); else if (Q[n].left && me && me.use === `${r.id}/${n}`) tell('on', n); }   // (a closed tab says nothing: whoever is in the room says it)
          }
          fans(); if (pic && !mine && !seen.size && now - picAt > 60) pic = null;
        } };
    },
  };
}
