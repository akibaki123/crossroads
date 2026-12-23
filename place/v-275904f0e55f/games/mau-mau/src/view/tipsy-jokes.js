// The punch lines of drinking a bottle (the improvement round, 22 Dec), flat over the black on his own screen (tipsy.js runs them by its own clock):
//   OUT    Z's over the black, one eye opening half way to see the table from the cloth (that part is the camera's: tipsy.js), and on waking
//          a coaster stuck to his face that peels off. High as well: he dreams of sheep jumping over his cards; the last one says Mau Mau.
//   DEAD   the heart monitor writes MAU MAU in its last beats (in step with trip-sound.js's flatline: beeps at 0, 0.9, 1.8, the long one from 2.7),
//          then his umrlica (the death notice every Serbian lamp post has), the ambulance's blue light, and a halo while he watches from above.
// Built on first need, headless never. Text through t(): his language.
import { t as tr } from '../i18n.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
// one heartbeat of the monitor (k 0..1 of the beat) and the letters it draws instead of its last ones
const beat = (k) => (k < 0.1 ? 0.12 * Math.sin(k / 0.1 * Math.PI) : k < 0.16 ? 0 : k < 0.2 ? -0.18 * (k - 0.16) / 0.04 : k < 0.26 ? -0.18 + 1.18 * (k - 0.2) / 0.06 : k < 0.33 ? 1 - 1.4 * (k - 0.26) / 0.07 : k < 0.38 ? -0.4 + 0.4 * (k - 0.33) / 0.05 : k < 0.62 ? 0.22 * Math.sin((k - 0.38) / 0.24 * Math.PI) : 0);
const MAU = [[0, 0], [0.02, 0], [0.05, 1], [0.09, 0.25], [0.13, 1], [0.16, 0], [0.19, 0], [0.235, 1], [0.255, 0.45], [0.225, 0.45], [0.255, 0.45], [0.28, 0], [0.31, 0], [0.31, 1], [0.315, 0.2], [0.34, 0], [0.37, 0.2], [0.375, 1], [0.38, 0], [0.42, 0]];

export class Jokes {
  constructor(host, names) { this.host = host; this.names = names; this.acc = 1; this.kind = null; }
  build() {
    if (this.el) return true; const doc = typeof document !== 'undefined' ? document : null; if (!doc || !doc.createElement || !this.host) return false;
    const mk = (tag, css, html) => { const e = doc.createElement(tag); e.style.cssText = 'position:fixed;pointer-events:none;z-index:5;opacity:0;' + css; if (html) e.innerHTML = html; this.host.appendChild(e); return e; };
    this.el = {
      cv: mk('canvas', 'inset:0;width:100%;height:100%;'),
      blue: mk('div', 'inset:0;background:radial-gradient(ellipse 55% 90% at 0% 40%,rgba(60,120,255,0.85),rgba(40,90,255,0) 70%);mix-blend-mode:screen;'),
      blue2: mk('div', 'inset:0;background:radial-gradient(ellipse 55% 90% at 100% 40%,rgba(60,120,255,0.85),rgba(40,90,255,0) 70%);mix-blend-mode:screen;'),
      note: mk('div', 'left:50%;top:46%;width:min(82vh,86vw);box-sizing:border-box;padding:1.9vh 2.6vh 2.2vh;background:#f4f1e8;color:#111;border:0.55vh solid #111;outline:0.25vh solid #111;outline-offset:-1.5vh;box-shadow:0 2vh 6vh rgba(0,0,0,0.7);font:400 2.6vh/1.32 Georgia,"Times New Roman",serif;text-align:center;'),
      halo: mk('div', 'left:50%;top:1.5vh;width:46vh;height:9vh;margin-left:-23vh;border-radius:50%;border:1.5vh solid #ffe27a;box-sizing:border-box;box-shadow:0 0 5vh 1vh rgba(255,220,110,0.55),inset 0 0 2.5vh rgba(255,220,110,0.6);'),
      mat: mk('div', 'left:50%;top:50%;width:74vh;height:74vh;margin:-37vh 0 0 -37vh;', coaster()),
    };
    return true;
  }
  // kind: null, 'out', 'dream', 'dead'; at: seconds since it began; o: { wake: s since he woke (or -1), ghost 0..1 }
  update(kind, at, dt, o) {
    const want = kind || o.wake >= 0 || o.ghost > 0.01;
    if (!want) { if (this.shown) { this.shown = false; for (const k in this.el) this.el[k].style.opacity = 0; } this.kind = null; return; }
    if (!this.build()) return; this.shown = true; const E = this.el, op = (e, v) => { e.style.opacity = v.toFixed(3); };
    if (kind !== this.kind) { this.kind = kind; if (kind === 'dead') this.write(); }
    // the coaster: stuck to his face, then it lets go
    const w = o.wake; if (w >= 0 && w < 2.4) { const k = clamp((w - 0.85) / 1.3, 0, 1), f = k * k; op(E.mat, 1); E.mat.style.transform = `translate(${(6 + 10 * k).toFixed(1)}vh,${(-9 + 125 * f).toFixed(1)}vh) rotate(${(-14 + 70 * f + 2 * Math.sin(w * 5)).toFixed(1)}deg) rotateX(${(62 * k).toFixed(0)}deg)`; } else op(E.mat, 0);
    // the ambulance's light: a slow sweep, one side then the other (the siren starts at 4 s and lasts 9)
    const s = kind === 'dead' ? clamp((at - 4) / 2, 0, 1) * clamp((13.5 - at) / 2, 0, 1) : 0, ph = Math.sin(2 * Math.PI * 0.45 * at); op(E.blue, 0.5 * s * (0.5 + 0.5 * ph)); op(E.blue2, 0.5 * s * (0.5 - 0.5 * ph));
    // the umrlica: pasted up at 6.3 s, down at 15
    const n = kind === 'dead' ? clamp((at - 6.3) / 0.5, 0, 1) : 0, off = kind === 'dead' ? clamp((at - 15) / 0.9, 0, 1) : 0; op(E.note, n * (1 - off)); if (n > 0) E.note.style.transform = `translate(-50%,-50%) translateY(${(off * off * 60).toFixed(1)}vh) rotate(${(-1.6 + 9 * off).toFixed(2)}deg) scale(${(1.25 - 0.25 * ease(n)).toFixed(3)})`;
    // the halo: he is up there now
    op(E.halo, 0.9 * o.ghost); if (o.ghost > 0) E.halo.style.transform = `translateY(${(1.2 * Math.sin(at * 1.1)).toFixed(2)}vh) rotate(${(2.5 * Math.sin(at * 0.7)).toFixed(2)}deg)`;
    const drawn = kind === 'dead' ? at < 7.4 : kind === 'out' || kind === 'dream'; op(E.cv, drawn ? (kind === 'dead' ? clamp((7.4 - at) / 0.8, 0, 1) : clamp(at / 0.8, 0, 1) * (1 - (o.peek || 0))) : 0);
    this.acc += dt; if (!drawn || this.acc < 1 / 30) return; this.acc = 0;
    const c = E.cv, W = Math.min(1280, c.clientWidth || 960), H = Math.max(1, Math.round(W * (c.clientHeight || 540) / (c.clientWidth || 960))); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const x = c.getContext('2d'); x.clearRect(0, 0, W, H); if (kind === 'dead') monitor(x, W, H, at); else if (kind === 'dream') sheep(x, W, H, at); else zzz(x, W, H, at);
  }
  write() {
    const N = this.names ? this.names() : { me: 'TI', others: [] }, esc = (s) => String(s || '').replace(/[<>&]/g, ''), P = (s, css = '') => `<div style="${css}">${s}</div>`;
    this.el.note.innerHTML = P('♣', 'font-size:5vh;line-height:1') + P(tr('Tužnim srcem javljamo rodbini, kumovima i poveriocima da je naš dragi'), 'margin-top:0.4vh') + P(esc(N.me).toUpperCase(), 'font:700 6.4vh/1.15 Georgia,serif;letter-spacing:0.05em;margin:0.6vh 0')
      + P(tr('iznenada preminuo za kartaškim stolom, u borbi sa celom flašom rakije. Flaša je pobedila.')) + P(tr('Sahrana ne pada u obzir: igra se dalje. Vaskrsava u sledećem deljenju.'), 'margin-top:1vh;font-style:italic')
      + P(tr('OŽALOŠĆENI') + ':', 'margin-top:1.2vh;font-size:2vh;letter-spacing:0.12em') + P([...N.others.map(esc), tr('prazna flaša')].join(', '), 'font-weight:700');
  }
}
function monitor(x, W, H, at) {
  // the green line sweeping left to right: three beats with the beeps, then his last word, then flat
  const y0 = H * 0.52, A = H * 0.2, spd = W / 5.4, X = Math.min(W, at * spd), trace = (tt) => { for (const b of [0, 0.9, 1.8]) if (tt >= b - 0.09 && tt < b + 0.62) return beat((tt - b + 0.17) / 0.8); return 0; };
  x.strokeStyle = 'rgba(40,120,70,0.16)'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i <= 24; i++) { const gx = W * i / 24; x.moveTo(gx, 0); x.lineTo(gx, H); } for (let j = 0; j <= 14; j++) { const gy = H * j / 14; x.moveTo(0, gy); x.lineTo(W, gy); } x.stroke();
  const path = () => { x.beginPath(); x.moveTo(0, y0); const x1 = Math.min(X, 2.62 * spd); for (let px = 0; px <= x1; px += 2) x.lineTo(px, y0 - A * trace(px / spd));
    if (X > 2.62 * spd) { const L = W * 0.5; let from = 2.62 * spd; for (const k of [0, 1]) { for (const [u, v] of MAU) { const px = from + u * L; if (px > X) break; x.lineTo(px, y0 - A * 0.62 * v); } from += 0.46 * L; } if (X > from) x.lineTo(X, y0); } };
  x.lineJoin = 'round'; x.strokeStyle = 'rgba(60,255,130,0.22)'; x.lineWidth = H * 0.022; path(); x.stroke(); x.strokeStyle = '#7dffab'; x.lineWidth = H * 0.0065; path(); x.stroke();
  const flat = at > 2.7; x.fillStyle = flat ? '#ff6a5e' : '#7dffab'; x.font = `700 ${Math.round(H * 0.1)}px ui-monospace,Menlo,Consolas,monospace`; x.textAlign = 'right'; x.fillText(flat ? '0' : String(Math.round(52 - at * 9)), W * 0.94, H * 0.2); x.font = `700 ${Math.round(H * 0.035)}px ui-monospace,Menlo,Consolas,monospace`; x.fillText(flat ? '4,0 ‰' : '3,8 ‰', W * 0.94, H * 0.26);
}
function zzz(x, W, H, at) {
  x.textAlign = 'center'; for (let i = 0; i < 4; i++) { const k = ((at * 0.24 + i / 4) % 1), s = H * (0.05 + 0.17 * k); x.save(); x.translate(W * (0.5 + 0.17 * k + 0.02 * Math.sin(at * 1.3 + i * 2)), H * (0.66 - 0.42 * k)); x.rotate(0.22 * Math.sin(at * 0.9 + i)); x.globalAlpha = Math.sin(Math.PI * k) * 0.85; x.fillStyle = '#c9d4ff'; x.strokeStyle = '#2a3566'; x.lineWidth = s * 0.09; x.font = `900 ${Math.round(s)}px "Arial Black",Arial,sans-serif`; x.strokeText('Z', 0, 0); x.fillText('Z', 0, 0); x.restore(); }
}
function sheep(x, W, H, at) {
  // the dream: a violet night, two hills, a fence of cards; a sheep every 2.3 s; the last one stops and looks at him
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120a34'); g.addColorStop(0.6, '#4a1a66'); g.addColorStop(1, '#a03a72'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { const a = i * 2.399 + at * 0.05, r = H * 0.06 * Math.sqrt(i) * 1.5; x.fillStyle = `hsla(${(i * 37 + at * 20) % 360},90%,80%,${0.35 + 0.3 * Math.sin(at * 0.8 + i)})`; x.beginPath(); x.arc(W / 2 + Math.cos(a) * r * 1.5, H * 0.3 + Math.sin(a) * r, H * 0.004 + H * 0.004 * (i % 3), 0, 7); x.fill(); }
  const wob = (px) => H * (0.74 + 0.02 * Math.sin(px / W * 7 + at * 0.6)); x.fillStyle = '#6a2a72'; x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W; px += W / 40) x.lineTo(px, H * (0.63 + 0.05 * Math.sin(px / W * 5 + 2 - at * 0.15))); x.lineTo(W, H); x.fill();
  const gg = x.createLinearGradient(0, H * 0.7, 0, H); gg.addColorStop(0, '#3f9a5e'); gg.addColorStop(1, '#174a3e'); x.fillStyle = gg; x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W; px += W / 40) x.lineTo(px, wob(px)); x.lineTo(W, H); x.fill();
  for (let i = -2; i <= 2; i++) { const cx = W / 2 + i * H * 0.085, cy = wob(cx) - H * 0.06; x.save(); x.translate(cx, cy); x.rotate(0.05 * Math.sin(at + i)); card(x, H * 0.095, H * 0.135, '♥♠♦♣♥'[i + 2], i % 2 === 0); x.restore(); }
  const EV = 2.3, last = 5;
  for (let i = 0; i <= last; i++) { const u = (at - 0.6 - i * EV) / 3.1; if (u < 0 || (u > 1 && i < last)) continue; const stop = i === last, k = stop ? Math.min(u, 0.5) : u, X = W * (-0.12 + 1.24 * k), hop = Math.max(0, 1 - ((k - 0.5) / 0.19) ** 2), Y = wob(X) - H * 0.097 - hop * H * (stop ? 0.146 : 0.25);
    ewe(x, X, Y, H * 0.11, (1 - 2 * k) * 0.35 * (hop > 0 ? 1 : 0), at * 7 + i, stop && u > 0.42, i);
    if (!stop && k > 0.36 && k < 0.8) { x.globalAlpha = 1 - Math.abs(k - 0.58) / 0.22; x.fillStyle = '#fff2b0'; x.textAlign = 'center'; x.font = `900 ${Math.round(H * 0.12)}px Georgia,serif`; x.fillText(String(i + 1), W / 2, H * 0.24); x.globalAlpha = 1; }
    if (stop && u > 0.62) { const a = clamp((u - 0.62) / 0.12, 0, 1); x.globalAlpha = a; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(X + H * 0.3, Y - H * 0.2, H * 0.24 * a, H * 0.09 * a, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(X + H * 0.13, Y - H * 0.15); x.lineTo(X + H * 0.2, Y - H * 0.13); x.lineTo(X + H * 0.1, Y - H * 0.07); x.fill(); x.fillStyle = '#1a1030'; x.textAlign = 'center'; x.font = `900 ${Math.round(H * 0.07)}px Georgia,serif`; x.fillText('Mau Mau.', X + H * 0.3, Y - H * 0.177); x.globalAlpha = 1; } }
}
function card(x, w, h, s, red) { x.fillStyle = '#fbf6e8'; x.strokeStyle = '#20143a'; x.lineWidth = h * 0.03; x.beginPath(); if (x.roundRect) x.roundRect(-w / 2, -h / 2, w, h, w * 0.12); else x.rect(-w / 2, -h / 2, w, h); x.fill(); x.stroke(); x.fillStyle = red ? '#d8202c' : '#151515'; x.textAlign = 'center'; x.font = `${Math.round(h * 0.62)}px Georgia,serif`; x.fillText(s, 0, h * 0.21); }
function ewe(x, X, Y, r, tilt, leg, looks, i) {
  x.save(); x.translate(X, Y); x.rotate(-tilt); x.strokeStyle = '#1c1420'; x.lineWidth = r * 0.17; x.lineCap = 'round';
  for (const [lx, p] of [[-0.55, 0], [-0.3, 2], [0.3, 3], [0.55, 1]]) { x.beginPath(); x.moveTo(lx * r, r * 0.4); x.lineTo(lx * r + (looks ? 0 : Math.sin(leg + p) * r * 0.25), r * 1.05); x.stroke(); }
  x.fillStyle = ['#fff', '#ffd9ec', '#d9f0ff', '#e9ffd9', '#fff1c9', '#fff'][i % 6]; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; x.beginPath(); x.arc(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.42, r * 0.4, 0, 7); x.fill(); } x.beginPath(); x.arc(0, 0, r * 0.6, 0, 7); x.fill();
  const hx = r * 1.02, hy = -r * 0.28; x.fillStyle = '#231a2c'; x.beginPath(); x.ellipse(hx, hy, r * (looks ? 0.4 : 0.42), r * (looks ? 0.46 : 0.32), looks ? 0 : 0.35, 0, 7); x.fill(); x.beginPath(); x.ellipse(hx - r * 0.38, hy - r * 0.12, r * 0.2, r * 0.09, -0.5, 0, 7); x.fill(); if (looks) { x.beginPath(); x.ellipse(hx + r * 0.38, hy - r * 0.12, r * 0.2, r * 0.09, 0.5, 0, 7); x.fill(); }
  for (const ex of looks ? [-0.15, 0.15] : [0.1]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(hx + ex * r, hy - r * 0.08, r * 0.13, 0, 7); x.fill(); x.fillStyle = '#d8202c'; x.beginPath(); x.arc(hx + ex * r, hy - r * 0.06, r * 0.06, 0, 7); x.fill(); }
  if (looks) { x.fillStyle = '#5a6238'; x.beginPath(); x.moveTo(hx - r * 0.42, hy - r * 0.36); x.lineTo(hx - r * 0.3, hy - r * 0.72); x.lineTo(hx, hy - r * 0.58); x.lineTo(hx + r * 0.3, hy - r * 0.72); x.lineTo(hx + r * 0.42, hy - r * 0.36); x.closePath(); x.fill(); }   // (his grandfather's cap)
  x.restore();
}
function coaster() {
  const sc = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 2 * Math.PI; return `<circle cx="${(100 + 90 * Math.cos(a)).toFixed(1)}" cy="${(100 + 90 * Math.sin(a)).toFixed(1)}" r="10.4"/>`; }).join('');
  return `<svg viewBox="0 0 200 200" width="100%" height="100%" style="filter:drop-shadow(0 2vh 2vh rgba(0,0,0,0.5))"><g fill="#efe2c0">${sc}<circle cx="100" cy="100" r="91"/></g><circle cx="100" cy="100" r="82" fill="none" stroke="#b3202a" stroke-width="4"/><circle cx="100" cy="100" r="76" fill="none" stroke="#2a4a8a" stroke-width="1.6"/><ellipse cx="112" cy="106" rx="56" ry="54" fill="none" stroke="#a9763a" stroke-opacity="0.4" stroke-width="5"/>`
    + `<g font-family="Georgia,serif" text-anchor="middle" font-weight="700"><text x="100" y="78" font-size="27" fill="#b3202a">DEKINA</text><text x="100" y="96" font-size="11.5" fill="#2a4a8a" letter-spacing="3">RAKIJA</text><text x="100" y="124" font-size="14" fill="#3a2a18" font-style="italic">${tr('od sutra')}</text><text x="100" y="142" font-size="17" fill="#3a2a18" font-style="italic">${tr('ne pijem')}</text></g></svg>`;
}
