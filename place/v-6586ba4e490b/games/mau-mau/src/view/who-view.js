// Who is really there (the online round, 22 Dec): a friend who is in another window, whose line is bad, or who dropped while a bot keeps his chair.
// Two signs, both on him, so nobody waits for somebody who isn't looking: a yellow note stuck on his forehead (a figure walking out of a door; for a
// bad line a broken signal; for a chair kept by a bot, a robot), and a small dark plate over his name with the word. view.setWho(rows) (index.js)
// gets net/session.js's `who` rows [seat, st, ms, ready].
import * as THREE from 'three';
import { t as tr, onLang } from '../i18n.js';

const WORD = { away: 'ODSUTAN', bad: 'LOŠA VEZA', gone: 'IGRA BOT · ČEKAMO GA' };
const TONE = { away: '#ffd23a', bad: '#ff8a4a', gone: '#9fc0ff' };
function draw(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function noteTex(st) {
  return draw(192, 192, (x) => {
    x.fillStyle = st === 'gone' ? '#bcd6ff' : '#ffe14a'; x.fillRect(0, 0, 192, 192);
    x.fillStyle = 'rgba(0,0,0,0.10)'; x.fillRect(0, 0, 192, 26);                             // (the glued edge)
    x.strokeStyle = x.fillStyle = '#1b1a22'; x.lineWidth = 15; x.lineCap = 'round'; x.lineJoin = 'round';
    const line = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
    if (st === 'away') { // out of the door, running
      x.lineWidth = 11; line(112, 172, 112, 42, 172, 42, 172, 172); x.lineWidth = 14;
      x.beginPath(); x.arc(74, 56, 15, 0, 7); x.fill();
      line(70, 84, 58, 122); line(70, 88, 96, 104); line(68, 88, 38, 96, 28, 116); line(58, 122, 82, 142, 78, 172); line(58, 122, 44, 150, 18, 152);
    } else if (st === 'bad') { // a signal cut through
      x.lineWidth = 16; for (const r of [34, 66, 98]) { x.beginPath(); x.arc(96, 152, r, -Math.PI * 0.75, -Math.PI * 0.25); x.stroke(); }
      x.beginPath(); x.arc(96, 150, 13, 0, 7); x.fill(); x.strokeStyle = '#d0141c'; x.lineWidth = 18; line(34, 44, 158, 172);
    } else { // a robot keeps the chair
      x.lineWidth = 11; x.strokeRect(38, 74, 116, 88); line(96, 74, 96, 46); x.beginPath(); x.arc(96, 42, 11, 0, 7); x.fill();
      x.fillRect(62, 98, 22, 22); x.fillRect(108, 98, 22, 22); line(66, 142, 126, 142); line(24, 104, 24, 132); line(168, 104, 168, 132);
    }
  });
}
function wordTex(st) {
  const text = tr(WORD[st]), font = '900 36px "Trebuchet MS", "Arial Black", system-ui, sans-serif', m = document.createElement('canvas').getContext('2d'); m.font = font;
  const w = Math.min(640, Math.ceil((m.measureText(text).width || 160) + 44)), t = draw(w, 56, (x) => {
    x.beginPath(); if (x.roundRect) x.roundRect(3, 3, w - 6, 50, 14); else x.rect(3, 3, w - 6, 50); x.fillStyle = 'rgba(13,17,27,0.92)'; x.fill(); x.lineWidth = 4; x.strokeStyle = TONE[st]; x.stroke();
    x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = TONE[st]; x.fillText(text, w / 2, 30);
  });
  t.userData.aspect = w / 56; return t;
}
// a sheet that curls a little at its free end
function noteGeo() { const g = new THREE.PlaneGeometry(1, 1, 1, 5), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const d = 0.5 - P.getY(i); P.setZ(i, 0.16 * d * d); } g.translate(0, -0.5, 0); g.computeVertexNormals(); return g; }
export class WhoView {
  constructor(view, scene) {
    this.v = view; this.scene = scene; this.at = {}; this.tex = {}; this.geo = noteGeo(); this.T = 0;
    onLang(() => { for (const s in this.at) { const r = this.at[s]; if (this.tex['w' + r.st]) { this.tex['w' + r.st].dispose(); delete this.tex['w' + r.st]; } } for (const s in this.at) this.dress(this.at[s]); });
  }
  map(kind, st) { const k = kind + st; return this.tex[k] || (this.tex[k] = kind === 'n' ? noteTex(st) : wordTex(st)); }
  set(rows) {
    const on = {};
    for (const [seat, st] of rows || []) if (seat !== this.v.you && WORD[st]) on[seat] = st;
    for (const s in this.at) this.at[s].on = !!on[s];
    for (const s in on) {
      let r = this.at[s];
      if (!r) {
        const note = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: 0xe8e8e8 })), word = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
        note.matrixAutoUpdate = false; note.frustumCulled = false; word.renderOrder = 6; this.scene.add(note, word); r = this.at[s] = { note, word, k: 0, st: null };
      }
      r.on = true; if (r.st !== on[s]) { r.st = on[s]; r.k = Math.min(r.k, 0.4); this.dress(r); }
    }
  }
  dress(r) { r.note.material.map = this.map('n', r.st); r.note.material.needsUpdate = true; r.word.material.map = this.map('w', r.st); r.word.material.needsUpdate = true; r.asp = r.word.material.map.userData.aspect || 4; }
  update(dt) {
    this.T += dt;
    for (const s in this.at) {
      const r = this.at[s], a = this.v.actors[s], p = this.v.persons[s];
      r.k += ((r.on ? 1 : 0) - r.k) * Math.min(1, dt * (r.on ? 7 : 11));
      if (!a || !p || (!r.on && r.k < 0.02)) { this.scene.remove(r.note, r.word); r.note.material.dispose(); r.word.material.dispose(); delete this.at[s]; continue; }
      const B = a.B, S = B.headR3.x * 0.95 * r.k, cap = OUT[a.spec.id] || 1.2, sway = 0.1 * Math.sin(this.T * 2.1 + s * 2), y = B.headC.y + B.headR3.y * 1.12, z = B.headC.z + B.headR3.z * (cap - 0.22);
      r.note.matrix.copy(a.k.head).multiply(_m.makeTranslation(0, y, z)).multiply(_m.makeRotationX(-0.3 - 0.35 * (1 - r.k) + sway * 0.4)).multiply(_m.makeRotationZ(0.09 + sway * 0.3)).multiply(_m.makeScale(S, S, S)); r.note.matrixWorldNeedsUpdate = true;
      const h = 0.045 * r.k, tg = p.tag; r.word.position.copy(tg.position); r.word.position.y += tg.scale.y * 0.5 + h * 0.62 + 0.012 + (this.v.turnFx && this.v.turnFx.nextSeat === +s ? 0.062 : 0); /* over SLEDEĆI */ r.word.scale.set(h * r.asp, h, 1);
    }
  }
}
const _m = new THREE.Matrix4(), OUT = { deda: 1.5 }; // (how far out in front of the head it hangs: over the forehead's top, clear of the eyes; Deda's peak sticks out)
