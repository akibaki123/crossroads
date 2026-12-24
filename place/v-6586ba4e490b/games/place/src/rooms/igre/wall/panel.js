// THE SETTINGS ON THE GLASS: what is on them and what each does (`press`), and how they are drawn on a sheet that touch.js holds up before him. Pictures, the shuffle, his own screen shared (share.js), others' taken off.
import { t, lang } from '../../../words.js';
import { PLACES } from './list.js';
import { shown, next, WALL } from './rule.js';
import { CHOICES } from './share.js';
import { THUMB, STRIP } from './thumbs.js';
export const SHEET = { W: 1000, H: 940 }, PAD = 20, GAP = 12, TILE = 150, ROW = 66, LOW = 54, LINE = 33;   // the sheet's own units; H: room for the longest it gets
const time = (s) => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// WHERE EVERYTHING IS (pure, the check runs it). o: { n pictures, off how many of the others' screens, vol, share: null | 'ask' | 'mine', chips, snd, lines }  ->  { items: [{ id, x, y, w, h }], text: y of the lines, h }
export function layout(o) {
  const items = [], full = SHEET.W - PAD * 2; let y = PAD; const row = (ids, h) => { const w = (full - GAP * (ids.length - 1)) / ids.length; ids.forEach((id, i) => items.push({ id, x: PAD + i * (w + GAP), y, w, h })); y += h + GAP; };
  for (let i = 0; i < o.n; i += 3) { const w = (full - GAP * 2) / 3; for (let j = i; j < Math.min(o.n, i + 3); j++) items.push({ id: 'p' + j, x: PAD + (j - i) * (w + GAP), y, w, h: TILE }); y += TILE + GAP; } row(['mix', 'cast'], ROW); const closed = y - GAP + PAD;
  if (o.off) { for (let i = 0; i < o.off; i += 2) row(['off' + i, ...(i + 1 < o.off ? ['off' + (i + 1)] : [])], LOW); if (o.vol) row(['vol', 'big'], LOW); }
  if (o.share) { row(o.share === 'ask' ? ['whole', 'one'] : [...(o.snd ? ['snd'] : []), 'stop'], ROW); row([...Array(o.chips).keys()].map((i) => 'q' + i), LOW); } const text = y; y += (o.lines || 0) * LINE; return { items, text, h: y - GAP + PAD, closed };
}
export class Panel {
  // o: { send(msg), state(), now(), me(), name(id), vol(v?) how loud he hears the others' screens 0..1, share: share.js, first() the quality he took last, kept(c), start(choice, take, how), more(kind) }
  constructor(o) { this.o = o; this.want = false; this.c = document.createElement('canvas'); this.x = this.c.getContext('2d'); this.strip = new Image(); this.strip.onload = () => { this.was = ''; }; this.strip.src = STRIP; this.was = ''; this.L = layout({ n: PLACES.length }); this.k = 0; }
  open() { this.want = !!this.o.share.mine; this.o.share.note = ''; this.size(); }
  size() { const k = Math.max(0.8, Math.min(1.7, innerHeight / 940)); if (Math.abs(k - this.k) < 0.02) return; this.k = k; this.c.width = Math.round(SHEET.W * k); this.c.height = Math.round(SHEET.H * k); this.was = ''; this.fresh = true; }
  // the others' screens on the wall; is there no place left for his
  get others() { return this.o.state().casts.filter((c) => c.by !== this.o.me()); } get full() { const L = this.o.state().casts; return L.length >= WALL.FIELDS && !L.some((c) => c.by === this.o.me()); }
  // what a press on it does. u: how far along it, 0..1
  press(id, u = 0) {
    const o = this.o, i = +id.slice(-1); if (/^p\d/.test(id)) { this.want = false; o.send({ k: 'pick', p: +id.slice(1) }); } else if (id === 'mix') { this.want = false; o.send({ k: 'mix' }); } else if (id === 'cast') { this.want = !this.want; o.share.note = ''; }
    else if (/^off\d/.test(id)) { const c = this.others[i]; if (c) o.send({ k: 'uncast', n: c.n }); } else if (id === 'big') o.big(); else if (id === 'vol') o.vol(Math.max(0, Math.min(1, (u - VOL[0]) / (VOL[1] - VOL[0])))); else if (id === 'whole') o.start(o.first(), this.full, 'monitor'); else if (id === 'one') o.start(o.first(), this.full, 'window');
    else if (/^q\d/.test(id)) { const c = this.chips[i]; o.kept(c); if (o.share.mine) o.share.choose(c); } else if (id === 'snd') o.more(o.share.gameSound ? 'game' : 'pc'); else if (id === 'stop') { o.share.stop(); this.want = false; }
  }
  // the thing the number n stands for now (its number is on it)
  by(n) { const q = this.L.items.find((q) => keyOf(q.id) === n); return q && q.id; }
  // what everything says and how it stands now; `hot`: what he points at; tint: the glass's light. true: the sheet was drawn anew
  frame(hot, tint) {
    const s = this.o.state(), now = this.o.now(), S = this.o.share, mine = S.state(), his = this.others, C = s.casts.length > 0, p = shown(s, now).p, open = this.want || !!mine, F = {};
    this.chips = CHOICES.filter((c) => c.h <= 1080 || (mine && mine.h >= 1300)); const snd = !!mine && (mine.whole || !mine.sound || this.added); this.added = !!mine && (mine.whole || !mine.sound || this.added);
    PLACES.forEach((P, i) => { F['p' + i] = { say: P.name[lang() === 'en' ? 1 : 0], on: i === p && !C && !s.sh, now: i === p && !C && !!s.sh }; }); F.mix = { say: s.sh && !C ? `${t('w_mix')} · ${t('w_next')} ${time(next(s, now) - now)}` : t('w_mix'), on: !!s.sh && !C };   /* (shuffled: the one that is on now, and when the next comes) */
    F.cast = { say: t('w_cast'), on: open }; his.forEach((c, i) => { F['off' + i] = { say: t('w_off', { n: this.o.name(c.by) }), red: true }; }); F.vol = { say: t('w_vol'), bar: this.o.vol() }; F.big = { say: `${t('w_big')} · F`, go: true }; F.whole = { say: t('w_whole'), go: true }; F.one = { say: t('w_one') }; this.chips.forEach((c, i) => { F['q' + i] = { say: `${c.h}p ${c.f}`, on: c === (mine ? mine.c : this.o.first()) }; }); F.snd = { say: S.gameSound || (mine && mine.sound) ? t('w_game') : t('w_pc'), on: !!mine && mine.sound }; F.stop = { say: t('w_stop'), red: true };
    const stuck = his.find((c) => S.stuck(c)), bad = S.note ? t(S.note) : stuck ? `${this.o.name(stuck.by)}: ${t('w_lost')}` : mine && mine.low ? t('w_weak', { h: mine.low }) : mine && mine.relay ? t('w_relay', { n: this.o.name(mine.relay) }) : '', say = bad || (mine ? `${mine.n ? t('w_seen', { n: mine.n }) : t('w_none')}${mine.sound ? '' : ' · ' + t('w_mute')}` : ''), small = !open ? '' : !mine ? t(this.full ? 'w_take' : 'w_how') : !mine.sound && mine.whole ? t(S.gameSound ? 'w_ask' : 'w_echo') : '';
    const lines = [...this.wrap(say, 800).map((q) => [q, bad ? 2 : 1]), ...this.wrap(small, 700).map((q) => [q, 0])]; this.L = layout({ n: PLACES.length, off: his.length, vol: his.length > 0, share: !open ? null : mine ? 'mine' : 'ask', chips: this.chips.length, snd, lines: lines.length });
    const T = tint.map((v) => Math.round(v * 12)), key = JSON.stringify([F, lines, hot, T, this.L.items.length, lang()]); if (key === this.was) return false; this.was = key; this.draw(F, lines, hot, tint); return true;
  }
  font(w, z) { this.x.font = `${w} ${z}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`; }
  wrap(s, w) { if (!s) return []; this.x.setTransform(1, 0, 0, 1, 0, 0); this.font(w, w > 750 ? 27 : 24); const L = []; let q = ''; for (const a of s.split(' ')) { const n = q ? q + ' ' + a : a; if (q && this.x.measureText(n).width > SHEET.W - PAD * 2 - 12) { L.push(q); q = a; } else q = n; } L.push(q); return L; }
  put(s, x, y, w, z, center) { const c = this.x; this.font(800, z); const m = c.measureText(s).width; if (m > w) this.font(800, z * w / m); c.textAlign = center ? 'center' : 'left'; c.fillText(s, center ? x + w / 2 : x, y); }
  draw(F, lines, hot, tint) {
    const c = this.x, L = this.L, k = this.k, round = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); }, m = Math.max(0.05, ...tint), rgb = tint.map((v) => Math.round(110 + 145 * Math.sqrt(v / m))).join(','); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.c.width, this.c.height); c.setTransform(k, 0, 0, k, 0, 0); c.textBaseline = 'middle';
    round(3, 3, SHEET.W - 6, L.h - 6, 26); c.fillStyle = 'rgba(8,9,17,.86)'; c.fill(); c.lineWidth = 3; c.strokeStyle = `rgba(${rgb},.55)`; c.stroke();
    for (const q of L.items) { const f = F[q.id], h = q.id === hot, n = keyOf(q.id), { x, y, w } = q; if (!f) continue;
      if (/^p\d/.test(q.id)) { const i = +q.id.slice(1); c.save(); round(x, y, w, q.h, 14); c.clip(); c.fillStyle = '#1a1c2a'; c.fillRect(x, y, w, q.h); if (this.strip.complete && this.strip.naturalWidth && i < THUMB.n) c.drawImage(this.strip, i * THUMB.w, 0, THUMB.w, THUMB.h, x, y, w, q.h); if (!h && !f.on && !f.now) { c.fillStyle = 'rgba(8,9,17,.28)'; c.fillRect(x, y, w, q.h); } c.fillStyle = h ? `rgba(${rgb},.92)` : f.on ? '#ffc35a' : 'rgba(8,9,17,.80)'; c.fillRect(x, y + q.h - 46, w, 46); c.restore(); const dark = h || f.on; this.cap(n, x + 9, y + q.h - 38, dark); c.fillStyle = dark ? '#14100c' : '#fff4de'; this.put(f.say, x + 50, y + q.h - 22, w - 60, 28); if (h || f.on || f.now) { round(x + 2, y + 2, w - 4, q.h - 4, 13); c.lineWidth = 5; c.strokeStyle = f.on || f.now ? '#ffc35a' : `rgb(${rgb})`; c.stroke(); } continue; }
      round(x, y, w, q.h, 13); const lit = h || f.on; c.fillStyle = h ? `rgb(${rgb})` : f.on ? '#ffc35a' : f.red ? '#8e2a22' : f.go ? '#2a6a5e' : 'rgba(255,244,222,.15)'; c.fill(); if (h && f.on) { c.lineWidth = 5; c.strokeStyle = '#ffc35a'; c.stroke(); } c.fillStyle = lit ? '#14100c' : '#fff4de'; const my = y + q.h / 2 + 1;
      if (q.id === 'vol') { this.put(f.say, x + 16, my, w * VOL[0] - 40, 28); const a = x + w * VOL[0], b = w * (VOL[1] - VOL[0]); c.globalAlpha = 0.35; c.fillRect(a, my - 5, b, 10); c.globalAlpha = 1; c.fillRect(a, my - 5, b * f.bar, 10); c.beginPath(); c.arc(a + b * f.bar, my, 14, 0, 7); c.fill(); continue; }
      if (n != null) { this.cap(n, x + 12, my - 17, lit); this.put(f.say, x + 58, my, w - 70, 31); } else this.put(f.say, x + 10, my, w - 20, 27, true); }
    lines.forEach(([s, a], i) => { c.fillStyle = a === 2 ? '#ff9a80' : a ? '#ffe6b8' : 'rgba(255,244,222,.82)'; c.textAlign = 'left'; this.font(a ? 800 : 700, a ? 27 : 24); c.fillText(s, PAD + 6, L.text + LINE * (i + 0.45)); });
  }
  cap(n, x, y, dark) { const c = this.x, f = c.fillStyle; if (n == null) return; c.beginPath(); c.roundRect(x, y, 34, 34, 8); c.fillStyle = dark ? 'rgba(20,16,12,.20)' : 'rgba(255,244,222,.24)'; c.fill(); c.fillStyle = dark ? '#14100c' : '#fff4de'; this.put(String(n), x, y + 18, 34, 25, true); c.fillStyle = f; }
}
const VOL = [0.32, 0.94];   // where the volume's bar begins and ends on its row
export const keyOf = (id) => { const N = PLACES.length, n = /^p\d/.test(id) ? +id.slice(1) + 1 : id === 'mix' ? N + 1 : id === 'cast' ? N + 2 : id === 'whole' || id === 'snd' ? N + 3 : id === 'one' || id === 'stop' ? N + 4 : 99; return n < 10 ? n : n === 10 ? 0 : null; };
