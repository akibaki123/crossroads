// Speech bubbles: what people say (lines.js, or the text a player typed), over their heads for a couple
// of seconds. Plain text only, drawn on a canvas. Reactions read with the bubbles off; these are extra.
import * as THREE from 'three';
import { t as tr, onLang } from '../i18n.js';

function wrap(x, text, max) {
  const words = String(text).split(/\s+/), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > max && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}
function bubbleTex(text) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const font = '800 30px "Trebuchet MS", system-ui, sans-serif';
  x.font = font;
  const lines = wrap(x, text, 330);
  const w = Math.min(400, Math.max(120, ...lines.map((l) => (x.measureText(l).width || l.length * 15) + 40))), h = 30 + lines.length * 36 + 26;
  c.width = Math.ceil(w); c.height = Math.ceil(h);
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.strokeStyle = '#1a1a1a'; x.lineWidth = 5;
  const bw = w - 8, bh = h - 30;
  // (polish round) a soft drop shadow, a faintly cool paper white, the tail leaning a little
  const body = () => { x.beginPath(); x.roundRect ? x.roundRect(4, 4, bw, bh, 22) : x.rect(4, 4, bw, bh); };
  const tail = () => { x.beginPath(); x.moveTo(w / 2 - 17, bh + 2); x.quadraticCurveTo(w / 2 - 6, h - 12, w / 2 + 8, h - 3); x.quadraticCurveTo(w / 2 + 8, bh + 12, w / 2 + 15, bh + 2); x.closePath(); };
  x.save(); x.shadowColor = 'rgba(0,0,0,0.35)'; x.shadowBlur = 7; x.shadowOffsetX = 2; x.shadowOffsetY = 4; x.fillStyle = '#fff'; body(); x.fill(); tail(); x.fill(); x.restore();
  const gr = x.createLinearGradient(0, 4, 0, bh); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#eceef8');
  x.fillStyle = gr; body(); x.fill(); tail(); x.fillStyle = '#eceef8'; x.fill();
  body(); x.stroke(); tail(); x.stroke();
  x.fillStyle = '#eceef8'; x.fillRect(w / 2 - 14, bh - 3, 28, 7);
  x.fillStyle = '#1a1a1a';
  lines.forEach((l, i) => x.fillText(l, w / 2, 4 + 20 + 15 + i * 36));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.aspect = w / h; return t;
}

// one finger raised (POSLEDNJA KARTA's sign, the same as the speaker's hand): a pictogram on the plate, so it reads without its words
function fingerIcon(x, cx, cy, s, col) {
  x.save(); x.translate(cx, cy); x.scale(s / 64, s / 64); x.fillStyle = col; x.strokeStyle = '#070d1c'; x.lineWidth = 5; x.lineJoin = 'round';
  x.beginPath(); // the fist (a rounded block) and the index finger standing out of it
  x.moveTo(-20, 4); x.lineTo(-20, 26); x.quadraticCurveTo(-20, 36, -10, 36); x.lineTo(14, 36); x.quadraticCurveTo(24, 36, 24, 26); x.lineTo(24, 8); x.quadraticCurveTo(24, 0, 16, 0);
  x.lineTo(-2, 0); x.lineTo(-2, -30); x.quadraticCurveTo(-2, -38, -9, -38); x.quadraticCurveTo(-16, -38, -16, -30); x.lineTo(-16, -2); x.quadraticCurveTo(-20, 0, -20, 4); x.closePath();
  x.stroke(); x.fill();
  x.beginPath(); x.moveTo(-2, 12); x.lineTo(22, 12); x.moveTo(-2, 22); x.lineTo(22, 22); x.lineWidth = 3; x.stroke(); // the folded fingers
  x.restore();
}
// the big one (POSLEDNJA KARTA!): the HUD's plate (dark navy panel, amber rim), bold capitals in amber; o.finger: the raised
// finger at its left end (the cloud of POSLEDNJA KARTA, the mpfix round)
export function plateTex(text, o = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const font = '900 54px "Trebuchet MS", "Arial Black", system-ui, sans-serif';
  x.font = font;
  const fw = o.finger ? 66 : 0;
  const tw = x.measureText(text).width || text.length * 32, w = Math.ceil(Math.min(760 + fw, tw + 70 + fw)), h = 122;
  c.width = w; c.height = h;
  const bh = h - 28;
  x.fillStyle = '#ffb627'; x.beginPath(); x.roundRect ? x.roundRect(3, 3, w - 6, bh, 20) : x.rect(3, 3, w - 6, bh); x.fill();
  x.beginPath(); x.moveTo(w / 2 - 20, bh); x.lineTo(w / 2, h - 2); x.lineTo(w / 2 + 20, bh); x.closePath(); x.fill();
  x.fillStyle = '#14213d'; x.beginPath(); x.roundRect ? x.roundRect(10, 10, w - 20, bh - 14, 14) : x.rect(10, 10, w - 20, bh - 14); x.fill();
  x.beginPath(); x.moveTo(w / 2 - 12, bh - 5); x.lineTo(w / 2, h - 14); x.lineTo(w / 2 + 12, bh - 5); x.closePath(); x.fill();
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 6; x.strokeStyle = '#070d1c'; x.strokeText(text, w / 2 + fw / 2, 10 + (bh - 14) / 2 + 2);
  x.fillStyle = '#ffb627'; x.fillText(text, w / 2 + fw / 2, 10 + (bh - 14) / 2 + 2);
  if (fw) fingerIcon(x, 22 + fw / 2, 10 + (bh - 14) / 2 + 4, 60, '#ffb627');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.aspect = w / h; return t;
}

const _r = new THREE.Vector3();
// the announcement (the mpfix round, 18 Dec; his 00:34 "it also needs to be announced better"): the moment it is said the cloud
// comes in this much bigger and bounces down to its size (about 0.7 s)
export const POP = { big: 0.8, decay: 5, wobble: 11 };
export const popScale = (t) => 1 + POP.big * Math.exp(-POP.decay * t) * Math.cos(POP.wobble * t);
export class Bubbles {
  constructor(scene, overlay = null) {
    this.scene = scene; this.overlay = overlay; this.list = []; this.last = new Map(); this.mine = null;
    // SRPSKI / ENGLISH (his 18 Dec 03:05): the clouds already up repaint in the new language
    this.offLang = onLang(() => { const re = (c) => { if (!c || !c.s) return; const tex = plateTex(tr('POSLEDNJA KARTA!'), { finger: true }); c.s.material.map = tex; c.s.material.needsUpdate = true; if (c.h) c.w = c.h * tex.userData.aspect; }; for (const c of this.last.values()) re(c); re(this.mine); });
  }
  // POSLEDNJA KARTA: a cloud over the head for as long as on is true (index.js: the snapshot's saidLast / saying); pops in, pops
  // away. o.pop: it was just said (the announcement: big, then settles); o.instant: it was there already (a rebuilt table)
  setLast(actor, on, o = {}) {
    let c = this.last.get(actor.seat);
    if (on && !c) {
      const tex = plateTex(tr('POSLEDNJA KARTA!'), { finger: true }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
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
      const tex = plateTex(tr('POSLEDNJA KARTA!'), { finger: true }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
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
  // o.plate: the big plate bubble (POSLEDNJA KARTA!), o.life: seconds up
  show(actor, text, o = {}) {
    if (!text) return;
    for (const b of this.list) if (b.a === actor) b.t = Math.max(b.t, b.life - 0.15); // one at a time
    const tex = o.plate ? plateTex(text) : bubbleTex(text);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
    s.renderOrder = o.plate ? 22 : 20; this.scene.add(s);
    const h = o.plate ? 0.15 : 0.085 + 0.03 * Math.max(0, Math.round((tex.image.height - 92) / 36));
    this.list.push({ a: actor, s, t: 0, life: o.life || 2.2 + Math.min(2, text.length * 0.035), w: h * tex.userData.aspect, h, up: 0, plate: !!o.plate });
  }
  update(dt, persons) {
    this.updateLast(dt, persons);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i]; b.t += dt;
      if (b.t > b.life) { this.scene.remove(b.s); b.s.material.map.dispose(); b.s.material.dispose(); this.list.splice(i, 1); continue; }
      const pop = Math.min(1, b.t / 0.12), out = b.t > b.life - 0.2 ? (b.life - b.t) / 0.2 : 1;
      const k = b.plate ? Math.min(1, b.t / 0.09) * (1 + 0.32 * Math.exp(-7 * b.t) * Math.sin(b.t * 26)) * out : pop * (1 + 0.15 * Math.sin(Math.min(1, b.t / 0.25) * Math.PI)) * out;
      const p = persons[b.a.seat], L = this.last.get(b.a.seat);
      b.s.position.copy(b.a.k.hc); b.s.position.y += (p ? p.tagUp : 0.25) + b.h * 0.6 + 0.04;
      // beside the POSLEDNJA KARTA cloud, never over it
      if (L && L.k > 0.05) { const cam = this.cam; if (cam) { _r.setFromMatrixColumn(cam.matrixWorld, 0); b.s.position.addScaledVector(_r, (L.w + b.w) / 2 + 0.02); } }
      b.s.scale.set(b.w * k, b.h * k, 1);
    }
  }
  updateLast(dt, persons) {
    for (const [seat, c] of this.last) {
      c.t += dt; if (c.big >= 0) c.big += dt;
      c.k += ((c.on ? 1 : 0) - c.k) * Math.min(1, dt * (c.on ? 14 : 10));
      if (!c.on && c.k < 0.02) { this.scene.remove(c.s); c.s.material.map.dispose(); c.s.material.dispose(); this.last.delete(seat); continue; }
      const pop = c.big >= 0 ? popScale(c.big) : c.on ? 1 + 0.3 * Math.exp(-7 * c.t) * Math.sin(c.t * 26) : 1, p = persons[seat];
      c.s.position.copy(c.a.k.hc); c.s.position.y += (p ? p.tagUp : 0.25) + c.h * 0.6 * Math.max(1, pop) + 0.05; // above the name tag, clear of the face (the big pop grows upward)
      c.s.scale.set(c.w * c.k * pop, c.h * c.k * pop, 1);
    }
  }
  clear() { for (const b of this.list) this.scene.remove(b.s); this.list.length = 0; for (const c of this.last.values()) this.scene.remove(c.s); this.last.clear(); if (this.mine) { this.overlay.remove(this.mine.s); this.mine = null; } }
}
