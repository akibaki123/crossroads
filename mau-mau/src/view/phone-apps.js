// THE PHONE'S APPS (the phone round, 21 Dec; his 20 Dec 14:30 "phones ... you can access some apps ... type with your finger while you hold it";
// 14:31 "we basically want people to stuff that warries from one click objects to whole mini games so people can have fun while they play cards";
// 14:41 "we can easily circumvent that by having keys do different things when you access the phone"). What a phone shows and what its keys do,
// with no three.js and no network: things' phone part (phone-use.js) feeds it the keys and the table's texts and sends what it asks for.
//   ui = phoneUI({ id, lit, names, you, best })     his phone's state while it is up in his hand
//   phoneKey(ui, key, now)  -> [effects]            a key (KeyboardEvent.key); effects: { type: 'app', app } | { type: 'typing', on } |
//                                                    { type: 'send', to, body } | { type: 'snap' } | { type: 'frame' } | { type: 'tap' } | { type: 'no' }
//   phoneStep(ui, dt, now)  -> [effects]            the snake's clock, the typing that went idle
//   paintUI(x, W, H, ui, o)                          his screen while it is up (o: { box, canned, names, photo, soba, now })
//   paintRest(x, W, H, o)                            a lying or carried phone's screen: the clock, the newest texts, a text just in (o.pop)
//   paintGlow(x, W, H, app)                          a phone up in someone else's hand, as everyone else sees it: its app's light, not its content
// Three apps (the rule of three for a new system's kinds): PORUKE (texts to anyone at the table), KAMERA (a photo of the table from his eyes),
// ZMIJA (the snake). The switched-off phone has none: up, it shows its battery alert.
import { t as tr } from '../i18n.js';
import { paintPhone } from './phone-screen.js';
import { TEXT_BACK } from '../gimmick-lines.js';

const TAU = Math.PI * 2;
export const APPS = ['poruke', 'kamera', 'zmija'];
export const APP_NAME = { poruke: 'PORUKE', kamera: 'KAMERA', zmija: 'ZMIJA' };
const APP_COL = { poruke: '#2f9a45', kamera: '#3a3f4a', zmija: '#101418' };
export const TEXT_MAX = 60;
// the snake: its board, its clock (s a step, faster as it grows), the store of his best
export const SNAKE = { COLS: 15, ROWS: 20, STEP0: 0.16, STEP_MIN: 0.075, FASTER: 0.004, KEY: 'game-review/mau-mau/zmija' };
// typing goes quiet after this long without a key (the others see his thumb stop)
export const TYPE_IDLE = 1.4;
// a text's words on screen: a bot's answer (gimmick-lines.js TEXT_BACK) in each screen's language; a person's as he wrote it
export const textOf = (body) => (TEXT_BACK.includes(body) ? tr(body) : String(body || ''));
const clean = (s) => String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ');

export function phoneUI({ id, lit = true, names = [], you = 0, best = 0 } = {}) {
  const others = names.map((n, s) => s).filter((s) => s !== you);
  return { id, lit, app: 'home', sel: 0, names, you, contacts: others, to: others.length ? others[0] : -1, draft: '', typing: false, lastKey: -9, sentAt: -9, note: null,
    photo: null, snapAt: -9, snake: null, best, dirty: true };
}
const go = (ui, app, out) => { ui.app = app; ui.dirty = true; ui.note = null; if (app !== 'zmija') ui.snake = null; out.push({ type: 'app', app }); if (ui.typing) { ui.typing = false; out.push({ type: 'typing', on: false }); } };
const typed = (ui, now, out) => { ui.lastKey = now; if (!ui.typing) { ui.typing = true; out.push({ type: 'typing', on: true }); } out.push({ type: 'tap' }); };
// a key while the phone is up: what it does on this screen
export function phoneKey(ui, key, now) {
  const out = []; ui.dirty = true;
  if (!ui.lit) return out;   // (the switched-off phone: nothing but its alert)
  const k = key;
  if (ui.app === 'home') {
    if (k === '1' || k === '2' || k === '3') { go(ui, APPS[+k - 1], out); out.push({ type: 'tap' }); }
    else if (k === 'ArrowRight' || k === 'ArrowDown') { ui.sel = (ui.sel + 1) % 3; out.push({ type: 'tap' }); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp') { ui.sel = (ui.sel + 2) % 3; out.push({ type: 'tap' }); }
    else if (k === 'Enter') { go(ui, APPS[ui.sel], out); out.push({ type: 'tap' }); }
    return out;
  }
  if (ui.app === 'poruke') {
    if (k === 'Backspace') { if (ui.draft.length) { ui.draft = ui.draft.slice(0, -1); typed(ui, now, out); } else go(ui, 'home', out); return out; }
    if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'ArrowRight' || k === 'ArrowDown') {   // (who it goes to: the players' names, round and round)
      const C = ui.contacts; if (C.length) { const i = C.indexOf(ui.to), d = k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1; ui.to = C[(Math.max(0, i) + d + C.length) % C.length]; }
      out.push({ type: 'tap' }); return out;
    }
    if (k === 'Enter') {
      const body = clean(ui.draft).replace(/\s+/g, ' ').trim().slice(0, TEXT_MAX);
      if (!body || ui.to < 0) { out.push({ type: 'no' }); return out; }
      if (now - ui.sentAt < 3) { ui.note = { t: now, w: 'SAČEKAJ MALO' }; out.push({ type: 'no' }); return out; }
      ui.sentAt = now; ui.draft = ''; ui.note = { t: now, w: 'POSLATO' }; out.push({ type: 'send', to: ui.to, body }); out.push({ type: 'tap' });
      if (ui.typing) { ui.typing = false; out.push({ type: 'typing', on: false }); }
      return out;
    }
    if (k.length === 1 && ui.draft.length < TEXT_MAX) { const ch = clean(k); if (ch !== ' ' || ui.draft.length) { ui.draft += ch; typed(ui, now, out); } }
    return out;
  }
  if (ui.app === 'kamera') {
    if (k === 'Backspace') { go(ui, 'home', out); return out; }
    if (k === 'Enter' || k === ' ') { ui.snapAt = now; out.push({ type: 'snap' }); out.push({ type: 'tap' }); return out; }
    if ((k === 'r' || k === 'R') && ui.photo) { out.push({ type: 'frame' }); out.push({ type: 'tap' }); return out; }
    return out;
  }
  // the snake
  if (k === 'Backspace') { go(ui, 'home', out); return out; }
  const dir = { ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0] }[k];
  const Z = ui.snake;
  if (!Z || Z.over) { if (dir || k === 'Enter' || k === ' ') { ui.snake = newSnake(dir || [1, 0]); typed(ui, now, out); } return out; }
  if (dir) { const last = Z.q.length ? Z.q[Z.q.length - 1] : Z.dir; if (dir[0] !== -last[0] || dir[1] !== -last[1]) { if (Z.q.length < 3) Z.q.push(dir); } typed(ui, now, out); }
  return out;
}
function newSnake(dir) {
  const cx = Math.floor(SNAKE.COLS / 2), cy = Math.floor(SNAKE.ROWS / 2), body = [];
  for (let i = 0; i < 4; i++) body.push([cx - dir[0] * i, cy - dir[1] * i]);
  const Z = { body, dir, q: [], acc: 0, step: SNAKE.STEP0, score: 0, over: false, food: null };
  Z.food = foodFor(Z); return Z;
}
function foodFor(Z) {
  for (let n = 0; n < 400; n++) { const f = [Math.floor(Math.random() * SNAKE.COLS), Math.floor(Math.random() * SNAKE.ROWS)]; if (!Z.body.some((b) => b[0] === f[0] && b[1] === f[1])) return f; }
  return [0, 0];
}
// the clock: the snake moves; typing goes idle. Effects as phoneKey's, and { type: 'best', best } when he beats his best
export function phoneStep(ui, dt, now) {
  const out = [];
  if (ui.app === 'zmija' && ui.snake && !ui.snake.over) {
    const Z = ui.snake; Z.acc += dt;
    while (Z.acc >= Z.step && !Z.over) {
      Z.acc -= Z.step; if (Z.q.length) Z.dir = Z.q.shift();
      const h = Z.body[0], n = [h[0] + Z.dir[0], h[1] + Z.dir[1]];
      const hit = n[0] < 0 || n[1] < 0 || n[0] >= SNAKE.COLS || n[1] >= SNAKE.ROWS || Z.body.slice(0, -1).some((b) => b[0] === n[0] && b[1] === n[1]);
      if (hit) { Z.over = true; Z.overAt = now; out.push({ type: 'dead' }); if (Z.score > ui.best) { ui.best = Z.score; out.push({ type: 'best', best: ui.best }); } if (ui.typing) { ui.typing = false; out.push({ type: 'typing', on: false }); } break; }
      Z.body.unshift(n);
      if (n[0] === Z.food[0] && n[1] === Z.food[1]) { Z.score++; Z.food = foodFor(Z); Z.step = Math.max(SNAKE.STEP_MIN, Z.step - SNAKE.FASTER); out.push({ type: 'eat' }); } else Z.body.pop();
      ui.dirty = true;
    }
    return out;
  }
  if (ui.typing && ui.app === 'poruke' && now - ui.lastKey > TYPE_IDLE) { ui.typing = false; out.push({ type: 'typing', on: false }); }
  if (ui.note && now - ui.note.t > 1.6) { ui.note = null; ui.dirty = true; }
  return out;
}

// ------------------------------------------------------------------------------------------------ painting (a 256-wide canvas, any height)
function wall(x, W, H, alert) {
  const g = x.createLinearGradient(0, 0, W, H); if (alert) { g.addColorStop(0, '#1c6a3a'); g.addColorStop(0.55, '#103a5a'); g.addColorStop(1, '#14082e'); } else { g.addColorStop(0, '#2a56c8'); g.addColorStop(0.55, '#5a2a9a'); g.addColorStop(1, '#14082e'); }
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = alert ? 'rgba(90,220,140,0.3)' : 'rgba(255,140,60,0.45)'; x.beginPath(); x.arc(W * 0.74, H * 0.94, W * 0.48, 0, TAU); x.fill();
}
function bar(x, W) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 0, W, 22); x.fillStyle = '#fff'; x.font = '700 14px Arial, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('21:47', 8, 11); x.textAlign = 'right'; x.fillText('4G ▮▮▮ 63%', W - 8, 11); }
function wrap(x, text, maxW, font) { x.font = font; const out = []; let line = ''; for (const w of String(text).split(' ')) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); const L = []; for (const l of out) { if (x.measureText(l).width <= maxW) { L.push(l); continue; } let s = ''; for (const ch of l) { if (x.measureText(s + ch).width > maxW) { L.push(s); s = ch; } else s += ch; } if (s) L.push(s); } return L; }
function hint(x, W, H, lines) { x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, H - 18 * lines.length - 8, W, 18 * lines.length + 8); x.fillStyle = 'rgba(255,255,255,0.92)'; x.font = '700 13px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach((l, i) => x.fillText(l, W / 2, H - 18 * (lines.length - i) + 5)); }
function icon(x, cx, cy, r, app, on) {
  x.fillStyle = APP_COL[app]; x.beginPath(); x.roundRect(cx - r, cy - r, r * 2, r * 2, r * 0.35); x.fill();
  if (on) { x.strokeStyle = '#ffe14a'; x.lineWidth = 5; x.beginPath(); x.roundRect(cx - r - 5, cy - r - 5, r * 2 + 10, r * 2 + 10, r * 0.45); x.stroke(); }
  x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 3;
  if (app === 'poruke') { x.beginPath(); x.ellipse(cx, cy - 2, r * 0.6, r * 0.45, 0, 0, TAU); x.fill(); x.beginPath(); x.moveTo(cx - r * 0.35, cy + r * 0.25); x.lineTo(cx - r * 0.5, cy + r * 0.6); x.lineTo(cx - r * 0.05, cy + r * 0.38); x.fill(); }
  else if (app === 'kamera') { x.beginPath(); x.roundRect(cx - r * 0.62, cy - r * 0.38, r * 1.24, r * 0.86, 6); x.fill(); x.fillRect(cx - r * 0.22, cy - r * 0.55, r * 0.44, r * 0.2); x.fillStyle = APP_COL.kamera; x.beginPath(); x.arc(cx, cy + r * 0.05, r * 0.28, 0, TAU); x.fill(); x.fillStyle = '#9ad0ff'; x.beginPath(); x.arc(cx, cy + r * 0.05, r * 0.16, 0, TAU); x.fill(); }
  else { x.strokeStyle = '#4ce06a'; x.lineWidth = r * 0.22; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - r * 0.55, cy + r * 0.4); x.lineTo(cx - r * 0.55, cy - r * 0.1); x.lineTo(cx + r * 0.1, cy - r * 0.1); x.lineTo(cx + r * 0.1, cy + r * 0.3); x.lineTo(cx + r * 0.5, cy + r * 0.3); x.stroke(); x.fillStyle = '#ff4a4a'; x.beginPath(); x.arc(cx + r * 0.45, cy - r * 0.45, r * 0.13, 0, TAU); x.fill(); x.lineCap = 'butt'; }
}
// one text as a bubble: who to whom, the words. Returns its height
function bubble(x, W, y, m, names, you, mine) {
  const who = m.canned ? m.canned[0] : `${names[m.from] || '?'} → ${names[m.to] || '?'}`, body = m.canned ? m.text : textOf(m.body), lines = wrap(x, body, W - 44, '700 17px Arial, sans-serif');
  const h = 28 + lines.length * 20, bx = mine ? 30 : 10;
  x.fillStyle = m.canned ? 'rgba(255,255,255,0.93)' : m.to === you ? '#fff7c8' : '#ffffff'; x.beginPath(); x.roundRect(bx, y, W - 40, h, 10); x.fill();
  x.fillStyle = m.canned ? (m.canned[2] || '#2f9a45') : m.to === you ? '#c0281e' : '#2a56c8'; x.font = '800 13px Arial, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText(String(who).slice(0, 26), bx + 8, y + 17);
  x.fillStyle = '#16161c'; x.font = '700 17px Arial, sans-serif'; lines.forEach((l, i) => x.fillText(l, bx + 8, y + 34 + i * 18));
  return h;
}
// the list a lit phone shows in PORUKE: its canned lines first, then the texts it received (oldest first)
export function messagesOf(canned, box) { return [...canned.map((c) => ({ canned: c, text: c.text || c[1] })), ...(box || [])]; }

export function paintUI(x, W, H, ui, o = {}) {
  x.save(); x.setTransform(W / 256, 0, 0, W / 256, 0, 0); H = H * 256 / W; W = 256;
  x.textBaseline = 'middle';
  if (!ui.lit) { x.restore(); paintPhone(x, x.canvas ? x.canvas.width : 256, x.canvas ? x.canvas.height : 528, null, 0, 'battery'); return; }
  if (ui.app === 'home') {
    wall(x, W, H, o.alert); bar(x, W);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '800 58px Arial, sans-serif'; x.fillText('21:47', W / 2, 92); x.font = '600 16px Arial, sans-serif'; x.fillText(tr('čet 17. dec'), W / 2, 130);
    APPS.forEach((a, i) => { const cx = 52 + i * 76, cy = 250; icon(x, cx, cy, 28, a, ui.sel === i); x.fillStyle = '#fff'; x.font = '800 13px Arial, sans-serif'; x.textAlign = 'center'; x.fillText(`${i + 1} ${tr(APP_NAME[a])}`, cx, cy + 46); });
    hint(x, W, H, [tr('1 · 2 · 3 ili strelice + Enter'), tr('desni klik ili Esc = spusti')]);
  } else if (ui.app === 'poruke') {
    x.fillStyle = '#eef1f4'; x.fillRect(0, 0, W, H); bar(x, W);
    x.fillStyle = APP_COL.poruke; x.fillRect(0, 22, W, 36); x.fillStyle = '#fff'; x.font = '800 18px Arial, sans-serif'; x.textAlign = 'left'; x.fillText(tr('PORUKE'), 12, 40); x.font = '700 12px Arial, sans-serif'; x.textAlign = 'right'; x.fillText(tr('⌫ nazad'), W - 10, 40);
    // the compose bar at the bottom: who it goes to, what he writes
    const cy0 = H - 118;
    // the texts, newest at the bottom, as many as fit over the compose bar
    const L = messagesOf(o.canned || [], o.box || []); let y = cy0 - 8; const hs = [];
    x.save(); x.beginPath(); x.rect(0, 58, W, cy0 - 58); x.clip();
    for (let i = L.length - 1; i >= 0 && y > 58; i--) { const lines = wrap(x, L[i].canned ? L[i].text : textOf(L[i].body), W - 44, '700 17px Arial, sans-serif'); const h = 28 + lines.length * 20; y -= h + 8; hs.push([i, y]); }
    for (const [i, yy] of hs) bubble(x, W, yy, L[i], ui.names, ui.you, !L[i].canned && L[i].from === ui.you);
    x.restore();
    x.fillStyle = '#fff'; x.fillRect(0, cy0, W, H - cy0); x.fillStyle = '#c8ccd2'; x.fillRect(0, cy0, W, 1.5);
    x.fillStyle = '#20202a'; x.font = '800 14px Arial, sans-serif'; x.textAlign = 'left'; x.fillText(tr('ZA:'), 10, cy0 + 18);
    x.fillStyle = '#2a56c8'; x.font = '800 16px Arial, sans-serif'; x.textAlign = 'center'; x.fillText(`◀ ${ui.names[ui.to] || '—'} ▶`, W / 2 + 14, cy0 + 18);
    x.fillStyle = '#f2f3f6'; x.beginPath(); x.roundRect(8, cy0 + 34, W - 16, 46, 10); x.fill(); x.strokeStyle = '#b8bcc4'; x.lineWidth = 1.5; x.stroke();
    const dl = wrap(x, ui.draft + ((o.now || 0) % 1 < 0.55 ? '|' : ' '), W - 34, '700 17px Arial, sans-serif').slice(-2);
    x.fillStyle = ui.draft ? '#16161c' : '#8a8e96'; x.font = '700 17px Arial, sans-serif'; x.textAlign = 'left';
    if (!ui.draft) x.fillText(tr('kucaj poruku…'), 16, cy0 + 57); else dl.forEach((l, i) => x.fillText(l, 16, cy0 + 48 + i * 18 + (dl.length === 1 ? 9 : 0)));
    x.fillStyle = '#8a8e96'; x.font = '700 11px Arial, sans-serif'; x.textAlign = 'right'; x.fillText(`${ui.draft.length}/${TEXT_MAX}`, W - 12, cy0 + 90);
    x.textAlign = 'left'; x.fillText(tr('Enter šalje · strelice = kome'), 10, cy0 + 90);
    if (ui.note) { x.fillStyle = ui.note.w === 'POSLATO' ? 'rgba(47,154,69,0.95)' : 'rgba(192,40,30,0.95)'; x.beginPath(); x.roundRect(W / 2 - 70, cy0 - 40, 140, 30, 15); x.fill(); x.fillStyle = '#fff'; x.font = '800 14px Arial, sans-serif'; x.textAlign = 'center'; x.fillText(tr(ui.note.w), W / 2, cy0 - 25); }
  } else if (ui.app === 'kamera') {
    x.fillStyle = '#050608'; x.fillRect(0, 0, W, H); bar(x, W);
    const pw = W - 16, ph = pw * 0.75, py = 70;
    if (o.photo) { try { x.drawImage(o.photo, 8, py, pw, ph); } catch { /* none */ } }
    else { x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 2; x.strokeRect(8, py, pw, ph); x.beginPath(); x.moveTo(W / 2 - 14, py + ph / 2); x.lineTo(W / 2 + 14, py + ph / 2); x.moveTo(W / 2, py + ph / 2 - 14); x.lineTo(W / 2, py + ph / 2 + 14); x.stroke(); }
    const fl = Math.max(0, 1 - ((o.now || 0) - ui.snapAt) / 0.35); if (fl > 0) { x.fillStyle = `rgba(255,255,255,${fl})`; x.fillRect(0, 0, W, H); }
    x.fillStyle = '#fff'; x.font = '800 18px Arial, sans-serif'; x.textAlign = 'center'; x.fillText(tr('KAMERA'), W / 2, 46);
    x.beginPath(); x.arc(W / 2, py + ph + 70, 30, 0, TAU); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#050608'; x.beginPath(); x.arc(W / 2, py + ph + 70, 24, 0, TAU); x.stroke();
    if (ui.note) { x.fillStyle = 'rgba(47,154,69,0.95)'; x.beginPath(); x.roundRect(W / 2 - 80, py + ph - 40, 160, 30, 15); x.fill(); x.fillStyle = '#fff'; x.font = '800 14px Arial, sans-serif'; x.fillText(tr(ui.note.w), W / 2, py + ph - 25); }
    hint(x, W, H, [tr('Enter = slikaj'), o.photo ? (o.soba ? tr('R = stavi u ram') : tr('(ram je u SOBI)')) : tr('⌫ nazad')]);
  } else {
    // the snake
    x.fillStyle = '#0c1410'; x.fillRect(0, 0, W, H); bar(x, W);
    const c = 16, bw = SNAKE.COLS * c, bh = SNAKE.ROWS * c, bx = (W - bw) / 2, by = 62, Z = ui.snake;
    x.fillStyle = '#4ce06a'; x.font = '800 16px Arial, sans-serif'; x.textAlign = 'left'; x.fillText(`${tr('ZMIJA')}  ${Z ? Z.score : 0}`, 10, 44); x.textAlign = 'right'; x.fillStyle = '#c8e8c8'; x.font = '700 13px Arial, sans-serif'; x.fillText(`${tr('rekord')} ${ui.best}`, W - 10, 44);
    x.fillStyle = '#16241a'; x.fillRect(bx, by, bw, bh); x.strokeStyle = '#4ce06a'; x.lineWidth = 2; x.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);
    if (Z) {
      x.fillStyle = '#ff4a4a'; x.beginPath(); x.arc(bx + Z.food[0] * c + c / 2, by + Z.food[1] * c + c / 2, c * 0.38, 0, TAU); x.fill();
      Z.body.forEach((b, i) => { x.fillStyle = i ? '#3cc05a' : '#b8ff6a'; x.fillRect(bx + b[0] * c + 1, by + b[1] * c + 1, c - 2, c - 2); });
      if (Z.over) { x.fillStyle = 'rgba(0,0,0,0.65)'; x.fillRect(bx, by + bh / 2 - 40, bw, 80); x.fillStyle = '#fff'; x.font = '800 22px Arial, sans-serif'; x.textAlign = 'center'; x.fillText(tr('KRAJ'), W / 2, by + bh / 2 - 12); x.font = '700 13px Arial, sans-serif'; x.fillText(tr('strelica ili Enter = opet'), W / 2, by + bh / 2 + 16); }
    } else { x.fillStyle = '#fff'; x.font = '800 16px Arial, sans-serif'; x.textAlign = 'center'; x.fillText(tr('strelica = kreni'), W / 2, by + bh / 2); }
    hint(x, W, H, [tr('strelice ili WASD'), tr('⌫ nazad')]);
  }
  if (o.banner) { // a text came to this very phone while another app is open: a banner over the top, 3 s
    const m = o.banner, nm = o.names || ui.names, l = wrap(x, textOf(m.body), W - 28, '700 14px Arial, sans-serif')[0] || '';
    x.fillStyle = 'rgba(20,22,30,0.94)'; x.beginPath(); x.roundRect(6, 26, W - 12, 52, 10); x.fill();
    x.fillStyle = '#7fd0ff'; x.font = '800 12px Arial, sans-serif'; x.textAlign = 'left'; x.fillText(`${nm[m.from] || '?'} → ${nm[m.to] || '?'}`, 14, 42);
    x.fillStyle = '#fff'; x.font = '700 14px Arial, sans-serif'; x.fillText(l, 14, 63);
  }
  x.restore();
}
// a lit phone lying, or in a hand but not up: the clock and its newest texts; a text just in pops up over it (o.pop: { m, t }); o.names: the seats' names
export function paintRest(x, W, H, o = {}) {
  x.save(); x.setTransform(W / 256, 0, 0, W / 256, 0, 0); H = H * 256 / W; W = 256;
  wall(x, W, H, o.alert); x.textBaseline = 'middle';
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '800 62px Arial, sans-serif'; x.fillText('21:47', W / 2, 92); x.font = '600 16px Arial, sans-serif'; x.fillText(tr('čet 17. dec'), W / 2, 130);
  const box = o.box || [], rows = box.length ? box.slice(-3).reverse().map((m) => [`${o.names ? o.names[m.from] || '?' : '?'} → ${o.names ? o.names[m.to] || '?' : '?'}`, textOf(m.body), '#2a56c8']) : (o.canned || []).slice(0, 2).map((c) => [c[0], c.text || c[1], c[2]]);
  rows.forEach((r, i) => { const y = 172 + i * 62; x.fillStyle = 'rgba(255,255,255,0.94)'; x.beginPath(); x.roundRect(8, y, W - 16, 54, 9); x.fill(); x.fillStyle = r[2] || '#2f9a45'; x.beginPath(); x.arc(26, y + 27, 9, 0, TAU); x.fill();
    x.fillStyle = '#20202a'; x.textAlign = 'left'; x.font = '800 13px Arial, sans-serif'; x.fillText(String(r[0]).slice(0, 24), 42, y + 17); x.font = '700 14px Arial, sans-serif'; const l = wrap(x, r[1], W - 60, '700 14px Arial, sans-serif'); x.fillText(l[0] + (l.length > 1 ? '…' : ''), 42, y + 38); });
  if (o.pop) {
    const m = o.pop.m, t = o.pop.t, sc = 1 + 0.06 * Math.max(0, Math.sin(Math.min(1, t * 3) * Math.PI));
    x.save(); x.translate(W / 2, 300); x.scale(sc, sc); x.translate(-W / 2, -300);
    const lines = wrap(x, textOf(m.body), W - 40, '800 22px Arial, sans-serif').slice(0, 5), h = 70 + lines.length * 28;
    x.fillStyle = 'rgba(0,0,0,0.4)'; x.beginPath(); x.roundRect(10, 214, W - 16, h, 14); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.roundRect(6, 208, W - 12, h, 14); x.fill();
    x.fillStyle = '#c0281e'; x.beginPath(); x.roundRect(6, 208, W - 12, 48, [14, 14, 0, 0]); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = '800 15px Arial, sans-serif'; x.fillText(`${tr('ZA')} ${o.names ? o.names[m.to] || '?' : '?'}`.toUpperCase(), 16, 224); x.font = '700 13px Arial, sans-serif'; x.fillText(`${tr('od')} ${o.names ? o.names[m.from] || '?' : '?'}`, 16, 244);
    x.fillStyle = '#16161c'; x.font = '800 22px Arial, sans-serif'; lines.forEach((l, i) => x.fillText(l, 16, 278 + i * 28));
    x.restore();
  }
  x.fillStyle = 'rgba(255,255,255,0.12)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(160, 0); x.lineTo(0, 290); x.closePath(); x.fill();
  x.restore();
}
// a phone up in someone else's hand: its app's light (the snake a green glow, the messages white, the camera dark with its lens), not what is on it
export function paintGlow(x, W, H, app) {
  x.save(); x.setTransform(W / 256, 0, 0, W / 256, 0, 0); H = H * 256 / W; W = 256;
  x.fillStyle = app === 'zmija' ? '#0c1410' : app === 'kamera' ? '#050608' : app === 'poruke' ? '#eef1f4' : '#3a3a9a'; x.fillRect(0, 0, W, H);
  if (app === 'zmija') { const g = x.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W); g.addColorStop(0, 'rgba(76,224,106,0.6)'); g.addColorStop(1, 'rgba(76,224,106,0.05)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  else if (app === 'home' || !app) wall(x, W, H, false);
  icon(x, W / 2, H / 2, 46, APPS.includes(app) ? app : 'poruke', false);
  x.restore();
}
