// Speech bubbles: what people say (lines.js, or the text a player typed) for a few seconds, and POSLEDNJA KARTA's cloud. Reactions read with the
// bubbles off; these are extra. How they look is labels.js; this file says where they stand and for how long.
// WHERE (the looks round, 22 Dec): a bubble belongs to a mouth. Its tail ends at the speaker's cheek by the mouth, its body beside the head, always the
// same size on the screen however far he sits, and never over a face (his own or another's), another bubble, a cloud or the screen's edge: the places
// it may take (either side of the head, a little up, over the head) are weighed once when it appears, and it keeps the one it took. At most two people
// are heard at once: a third waits until the older one has been up long enough to be read, then takes its place.
import * as THREE from 'three';
import { t as tr, onLang } from '../i18n.js';
import { bubbleTex, loudOf, plateTex } from './labels.js';
export { plateTex };

const PX = 0.5 / 360;       // a texture point is half a pixel of a 720 px high screen (in NDC): a 33-point letter stands about 16 px high at 720p
const MAX_UP = 2, LIFE = (text) => Math.min(5.5, 1.5 + String(text).length * 0.055), READ = (text) => Math.min(2.4, 0.8 + String(text).length * 0.028);
const _p = new THREE.Vector3();
const over = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
// the announcement (the mpfix round, 18 Dec; his 00:34 "it also needs to be announced better"): the moment it is said the cloud
// comes in this much bigger and bounces down to its size (about 0.7 s)
export const POP = { big: 0.8, decay: 5, wobble: 11 };
export const popScale = (t) => 1 + POP.big * Math.exp(-POP.decay * t) * Math.cos(POP.wobble * t);
export class Bubbles {
  constructor(scene, overlay = null) {
    this.scene = scene; this.overlay = overlay; this.list = []; this.wait = null; this.persons = null; this.last = new Map(); this.mine = null;
    // SRPSKI / ENGLISH (his 18 Dec 03:05): the clouds already up repaint in the new language
    this.offLang = onLang(() => { const re = (c) => { if (!c || !c.s) return; const tex = plateTex(tr('POSLEDNJA KARTA!'), { finger: true }); c.s.material.map = tex; c.s.material.needsUpdate = true; if (c.h) c.w = c.h * tex.userData.aspect; }; for (const c of this.last.values()) re(c); re(this.mine); });
  }
  // POSLEDNJA KARTA: a cloud over the head for as long as on is true (index.js: the snapshot's saidLast / saying); pops in, pops
  // away. o.pop: it was just said (the announcement: big, then settles); o.instant: it was there already (a rebuilt table)
  setLast(actor, on, o = {}) {
    let c = this.last.get(actor.seat);
    if (on && !c) {
      const tex = plateTex(tr('POSLEDNJA KARTA!'), { finger: true }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
      s.renderOrder = 22; this.scene.add(s); const h = 0.15;
      c = { a: actor, s, t: 0, on: true, k: 0, w: h * tex.userData.aspect, h, big: -1 }; this.last.set(actor.seat, c);
      if (o.instant && !o.pop) { c.k = 1; c.t = 9; }
    }
    if (c) { c.on = on; if (on && o.pop) { c.big = 0; c.k = Math.max(c.k, 0.6); this.pops = (this.pops || 0) + 1; } }
  }
  // his own: a small plate over the middle of his own fan while he has said it (index.js places it; never near the two buttons,
  // which stay dead-looking: his 16 Dec rule)
  setMine(on, o = {}) {
    if (!this.overlay) return;
    let c = this.mine;
    if (on && !c) {
      const tex = plateTex(tr('POSLEDNJA KARTA!'), { finger: true }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
      s.renderOrder = 40; this.overlay.add(s); const h = 0.03;
      c = this.mine = { s, t: 0, on: true, k: 0, w: h * tex.userData.aspect, h, big: -1, at: new THREE.Vector3() };
      if (o.instant && !o.pop) { c.k = 1; c.t = 9; }
    }
    if (c) { c.on = on; if (on && o.pop) { c.big = 0; c.k = Math.max(c.k, 0.6); this.pops = (this.pops || 0) + 1; } }
  }
  updateMine(dt, at) {
    const c = this.mine; if (!c) return;
    c.t += dt; if (c.big >= 0) c.big += dt;
    c.k += ((c.on ? 1 : 0) - c.k) * Math.min(1, dt * (c.on ? 14 : 10));
    if (!c.on && c.k < 0.02) { this.overlay.remove(c.s); c.s.material.map.dispose(); c.s.material.dispose(); this.mine = null; return; }
    c.s.visible = !!at; if (!at) return; // (no fan on screen: nothing to sit over)
    const pop = c.big >= 0 ? popScale(c.big) : c.on ? 1 + 0.3 * Math.exp(-7 * c.t) * Math.sin(c.t * 26) : 1;
    c.s.position.copy(at); c.s.position.y += c.h * 0.5 * (c.k * pop);
    c.s.scale.set(c.w * c.k * pop, c.h * c.k * pop, 1);
  }
  // o.loud: 'whisper' | 'talk' | 'shout' (else from the talk's o.feeling and o.size and off the words: labels.js loudOf), o.life: seconds up;
  // a line of the talk (talk.js: o.feeling) never waits: his mouth moves with it now
  show(actor, text, o = {}) {
    if (!text) return;
    for (const b of this.list) if (b.a === actor) this.drop(b); // one at a time a person
    const up = this.list.filter((b) => !b.out);
    if (up.length >= MAX_UP) { const old = up.reduce((m, b) => (b.t > m.t ? b : m)); if (old.t < READ(old.text) && !o.feeling) { this.wait = { a: actor, text, o, until: 1.6 }; return; } this.drop(old); }
    if (this.wait && this.wait.a === actor) this.wait = null;
    const loud = loudOf(text, o), b = { a: actor, text, loud, t: 0, life: o.life || LIFE(text), side: 0, at: null, out: 0, k: 0 };
    b.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: null, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); b.s.visible = false; b.s.renderOrder = 20;
    this.scene.add(b.s); this.list.push(b);
  }
  drop(b) { if (!b.out) { b.out = 1; b.life = Math.min(b.life, b.t + 0.14); } }
  // a head on the screen: its middle, its radius (NDC; x is y over the aspect) and its distance
  head(a, cam) {
    const f = cam.projectionMatrix.elements[5], as = cam.aspect || 16 / 9; _p.copy(a.k.hc).applyMatrix4(cam.matrixWorldInverse); const d = Math.max(0.2, -_p.z);
    return { x: _p.x * f / as / d, y: _p.y * f / d, r: (a.B.headR || 0.16) * 1.12 * f / d, d, f, as };
  }
  rect(b, tip) { const T = b.tex.userData, h = b.tex.image.height * PX, w = b.tex.image.width * PX / tip.as; return { x0: tip.x - T.tip[0] * w, x1: tip.x + (1 - T.tip[0]) * w, y1: tip.y + T.tip[1] * h, y0: tip.y - (1 - T.tip[1]) * h }; }
  place(b, cam) {
    const H = this.head(b.a, cam), faces = [];
    for (const p of this.persons || []) if (p && p.a && p.a.k) { const q = this.head(p.a, cam), rx = q.r * 0.86 / q.as; faces.push({ x0: q.x - rx, x1: q.x + rx, y0: q.y - q.r * 0.9, y1: q.y + q.r * 0.85, own: p.a === b.a }); }
    for (const o of this.list) if (o !== b && o.box) faces.push(o.box);
    for (const [seat, c] of this.last) if (c.on || c.k > 0.1) { const q = this.head(c.a, cam), w = c.w * q.f / q.d / q.as / 2, up = ((this.persons || [])[seat] || {}).tagUp || 0.25, y = q.y + (up + c.h * 0.6 + 0.05) * q.f / q.d; faces.push({ x0: q.x - w, x1: q.x + w, y0: y - c.h * q.f / q.d / 2, y1: y + c.h * q.f / q.d / 2 }); }
    const tex = {}; let best = null;
    for (const side of H.x > 0 ? [-1, 1] : [1, -1]) { // (the body goes to the side `-tail`; the inner side first: the middle of the table has the room)
      const T = tex[side] = bubbleTex(b.text, b.loud, -side); // its tail points back at him
      for (const [dx, dy, cost] of [[0.94, -0.22, 0], [0.98, 0.15, 0.004], [1.22, -0.1, 0.006], [0.9, 0.55, 0.01], [1.3, 0.35, 0.012], [0.35, 1.62, 0.02], [0.35, 2.1, 0.03]]) {
        const tip = { x: H.x + side * dx * H.r / H.as, y: H.y + dy * H.r, as: H.as }, R = this.rect({ tex: T }, tip);
        const sx = Math.max(0, -0.985 - R.x0) - Math.max(0, R.x1 - 0.985), sy = -Math.max(0, R.y1 - 0.97) + Math.max(0, -0.12 - R.y0); // pushed back onto the screen, off his cards
        const Q = { x0: R.x0 + sx, x1: R.x1 + sx, y0: R.y0 + sy, y1: R.y1 + sy }; let c = cost + (Math.abs(sx) * H.as + Math.abs(sy)) * 0.5; for (const o of faces) c += over(Q, o) * (o.own ? 4 : 10);
        c += over(Q, { x0: -1, x1: -0.62, y0: 0.72, y1: 1 }) * 3 + over(Q, { x0: 0.58, x1: 1, y0: -1, y1: -0.36 }) * 6 + over(Q, { x0: -1, x1: -0.66, y0: -1, y1: -0.16 }) * 4; // (the news, his two bubbles, his turn's label)
        if (!best || c < best.c - 1e-6) best = { c, side, dx: side * dx + sx * H.as / H.r, dy: dy + sy / H.r };
      }
    }
    for (const k in tex) if (Number(k) !== best.side) tex[k].dispose();
    b.tex = tex[best.side]; b.at = best; b.s.material.map = b.tex; b.s.material.needsUpdate = true; b.s.visible = true;
  }
  update(dt, persons) {
    this.persons = persons; this.updateLast(dt, persons);
    if (this.wait) { const w = this.wait; w.until -= dt; if (w.until < 0) this.wait = null; const up = this.list.filter((b) => !b.out); if (this.wait && (up.length < MAX_UP || up.some((b) => b.t >= READ(b.text)))) { this.wait = null; this.show(w.a, w.text, w.o); } }
    const cam = this.cam;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i]; b.t += dt;
      if (b.t > b.life) { this.scene.remove(b.s); if (b.tex) b.tex.dispose(); b.s.material.dispose(); this.list.splice(i, 1); continue; }
      if (!cam) continue; if (!b.at) this.place(b, cam);
      // in with a pop out of the mouth, a shout with a shake, gone in a blink
      const pop = Math.min(1, b.t / 0.13), end = b.life - b.t < 0.14 ? (b.life - b.t) / 0.14 : 1, k = pop * (1 + (b.loud === 'shout' ? 0.34 : 0.14) * Math.sin(Math.min(1, b.t / 0.28) * Math.PI)) * end;
      const H = this.head(b.a, cam), T = b.tex.userData, u = H.d / H.f, h = b.tex.image.height * PX * u, w = h * T.aspect;
      b.box = this.box(b, H); // (where it stands, for the next one)
      const jx = b.loud === 'shout' && b.t < 0.7 ? Math.sin(b.t * 70) * 0.012 * (0.7 - b.t) : 0;
      // the middle of the sprite from its tail's end, both growing out of that point; then from the camera's frame into the world
      const tx = H.x + b.at.dx * H.r / H.as, ty = H.y + b.at.dy * H.r;
      _p.set((tx + jx) * H.as * u + (0.5 - T.tip[0]) * w * k, ty * u + (T.tip[1] - 0.5) * h * k, -H.d).applyMatrix4(cam.matrixWorld);
      b.s.position.copy(_p); b.s.scale.set(w * k, h * k, 1);
    }
  }
  box(b, H) { return this.rect(b, { x: H.x + b.at.dx * H.r / H.as, y: H.y + b.at.dy * H.r, as: H.as }); }
  updateLast(dt, persons) {
    for (const [seat, c] of this.last) {
      c.t += dt; if (c.big >= 0) c.big += dt;
      c.k += ((c.on ? 1 : 0) - c.k) * Math.min(1, dt * (c.on ? 14 : 10));
      if (!c.on && c.k < 0.02) { this.scene.remove(c.s); c.s.material.map.dispose(); c.s.material.dispose(); this.last.delete(seat); continue; }
      const pop = c.big >= 0 ? popScale(c.big) : c.on ? 1 + 0.3 * Math.exp(-7 * c.t) * Math.sin(c.t * 26) : 1, p = persons[seat];
      c.s.position.copy(c.a.k.hc); c.s.position.y += (p ? p.tagUp : 0.25) + c.h * 0.6 * Math.max(1, pop) + 0.05; // above the name tag, clear of the face (the big pop grows upward)
      // (the looks round) never cut by the screen's edge: slid back in along it
      if (this.cam) { const m = this.cam, H = this.head(c.a, m), f = m.projectionMatrix.elements; _p.copy(c.s.position).applyMatrix4(m.matrixWorldInverse); const X = 0.985 * -_p.z / f[0] - c.w * c.k * Math.max(1, pop) / 2, Y = 0.985 * H.d / f[5] - c.h * c.k * Math.max(1, pop) / 2; if (X > 0 && Y > 0) { _p.x = Math.max(-X, Math.min(X, _p.x)); _p.y = Math.min(Y, _p.y); c.s.position.copy(_p.applyMatrix4(m.matrixWorld)); } }
      c.s.scale.set(c.w * c.k * pop, c.h * c.k * pop, 1);
    }
  }
  clear() { for (const b of this.list) { this.scene.remove(b.s); if (b.tex) b.tex.dispose(); } this.list.length = 0; this.wait = null; for (const c of this.last.values()) this.scene.remove(c.s); this.last.clear(); if (this.mine) { this.overlay.remove(this.mine.s); this.mine = null; } }
}
