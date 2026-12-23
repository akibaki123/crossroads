// THE PANEL the remote opens, at the left edge of his own screen: the pictures, the shuffle, his own screen shared (share.js). The mouse is his while it is there; everything on it has a key too.
import { t, lang } from '../../../words.js';
import { PLACES } from './list.js';
import { shown, next, WALL } from './rule.js';
import { CHOICES } from './share.js';
const CSS = `#wall { position: fixed; left: 2.2vh; top: 50%; transform: translate(-106%, -50%); z-index: 11; width: max(236px, 33vh); max-height: 96vh; overflow-y: auto; scrollbar-width: none; box-sizing: border-box; background: var(--paper); color: var(--ink); border-radius: 1.2vh; padding: 1.7vh; box-shadow: 0 .9vh 0 #7a4a26, 0 2vh 5vh rgba(0,0,0,.55); font-weight: 800; font-size: max(13px, 1.75vh); opacity: 0; pointer-events: none; transition: transform .16s ease-out, opacity .12s; cursor: default; }
#wall.on { opacity: 1; transform: translate(0, -50%); pointer-events: auto; }
#wall button { display: flex; align-items: center; gap: .55em; width: 100%; box-sizing: border-box; font: inherit; text-align: left; color: var(--ink); background: #e6d2a6; border: 0; border-radius: .6vh; padding: .42em .6em; margin: 0 0 .5vh; cursor: pointer; } #wall button:hover { background: #f0dfb8; } #wall button.on { background: var(--red); color: #fff; } #wall button.now { box-shadow: inset 0 0 0 .28vh var(--red); background: #f4e2c0; } #wall button.dark { background: #2a6a5e; color: #fff; }
#wall button i { font-style: normal; font-weight: 900; min-width: 1.35em; text-align: center; border-radius: .3em; background: rgba(28,15,10,.13); } #wall button.on i, #wall button.dark i { background: rgba(255,255,255,.22); }
#wall .gap { height: 1vh; } #wall .tv { display: none; background: #efe0ba; border-radius: .8vh; padding: 1vh; margin-top: .3vh; } #wall.yt .tv { display: block; }
#wall .row { display: flex; gap: .6vh; align-items: center; } #wall .row button { justify-content: center; margin-bottom: .6vh; } #wall input[type=range] { flex: 1; min-width: 0; accent-color: var(--red); }
#wall button.chip { justify-content: center; padding: .42em .1em; font-size: .88em; white-space: nowrap; } #wall .say { min-height: 1.25em; line-height: 1.25; } #wall .say.bad { color: #9a1c14; } #wall .foot { font-size: max(11px, 1.35vh); opacity: .72; font-weight: 700; margin-top: .5vh; } #wall .foot a { color: inherit; }`;
const time = (s) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, q = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${q}` : `${m}:${q}`; };
export class Panel {
  // o: { send(msg), state(), now(), me(), name(id), shut(), vol(v?) how loud he hears the others' screens 0..1, share: share.js, start(choice, take) }
  constructor(o) {
    this.o = o; this.on = false; this.want = false; const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); const B = this.box = document.createElement('div'); B.id = 'wall'; document.body.append(B);
    const el = (tag, cls, up = B) => { const e = document.createElement(tag); if (cls) e.className = cls; up.append(e); return e; }, btn = (key, f, up = B, cls = '') => { const b = el('button', cls, up); b.type = 'button'; b.innerHTML = `<i>${key}</i><span></span>`; b.onclick = () => { f(); b.blur(); this.frame(); }; b.say = (s) => { const q = b.lastChild; if (q.textContent !== s) q.textContent = s; }; return b; };
    this.pics = PLACES.map((P, i) => btn(i + 1, () => this.pick(i))); el('div', 'gap'); this.mix = btn(PLACES.length + 1, () => this.key(PLACES.length + 1)); this.cast = btn(PLACES.length + 2, () => this.key(PLACES.length + 2));
    const V = this.V = el('div', 'tv'); this.whole = btn('↵', () => this.o.start(this.o.first(), this.full, 'monitor'), V, 'dark'); this.one = btn('·', () => this.o.start(this.o.first(), this.full, 'window'), V); this.r1 = el('div', 'row', V); this.qs = CHOICES.map((c) => { const b = btn('', () => this.quality(c), this.r1, 'chip'); b.firstChild.remove(); return b; });
    this.snd = btn('♪', () => this.o.share.more(this.o.share.gameSound ? 'game' : 'pc'), V); this.off = btn('×', () => { this.o.share.stop(); this.want = false; }, V); this.r2 = el('div', 'row', V); this.vl = el('span', '', this.r2); this.vol = el('input', '', this.r2); Object.assign(this.vol, { type: 'range', min: 0, max: 1, step: 0.02, value: o.vol() }); this.vol.oninput = () => o.vol(+this.vol.value); this.offs = [0, 1, 2, 3].map((i) => btn('×', () => { const c = this.others[i]; if (c) this.o.send({ k: 'uncast', n: c.n }); }, V)); this.line = el('div', 'say', V); this.foot = el('div', 'foot', V);
    this.shut = btn('Q', () => o.shut(), B); this.shut.style.marginTop = '1vh'; this.words();
  }
  words() { PLACES.forEach((P, i) => this.pics[i].say(P.name[lang() === 'en' ? 1 : 0])); CHOICES.forEach((c, i) => { this.qs[i].say = null; this.qs[i].textContent = `${c.h}p ${c.f}`; }); this.whole.say(t('w_whole')); this.one.say(t('w_one')); this.off.say(t('w_stop')); this.vl.textContent = t('w_vol'); this.shut.say(t('w_shut')); }
  open() { this.on = true; this.want = !!this.o.share.mine; this.o.share.note = ''; this.words(); this.box.classList.add('on'); this.frame(); }
  close() { this.on = false; this.box.classList.remove('on'); if (this.box.contains(document.activeElement)) document.activeElement.blur(); }
  // the others' screens on the wall; is there no place left for his
  get others() { return this.o.state().casts.filter((c) => c.by !== this.o.me()); } get full() { const L = this.o.state().casts; return L.length >= WALL.FIELDS && !L.some((c) => c.by === this.o.me()); }
  pick(i) { this.want = false; this.o.send({ k: 'pick', p: i }); }
  // before he shares: how good it goes out (kept for the next time); while he does, it changes there and then
  quality(c) { this.o.kept(c); if (this.o.share.mine) this.o.share.choose(c); }
  // n: 1.. the number on the button. true: it was one of ours
  key(n) { const N = PLACES.length; if (n < 1 || n > N + 2) return false; if (n <= N) this.pick(n - 1); else if (n === N + 1) { this.want = false; this.o.send({ k: 'mix' }); } else { this.want = !this.want; this.o.share.note = ''; } this.frame(); return true; }
  code(e) { const d = /^(?:Digit|Numpad)(\d)$/.exec(e.code); if (d) return this.key(+d[1]); if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { const n = PLACES.length; this.pick((shown(this.o.state(), this.o.now()).p + (e.code === 'ArrowDown' ? 1 : n - 1)) % n); return true; } if (e.code === 'Enter' && this.want && !this.o.share.mine) { this.o.start(this.o.first(), this.full, 'monitor'); return true; } return false; }
  frame() {
    if (!this.on) return; const s = this.o.state(), now = this.o.now(), S = this.o.share, mine = S.state(), his = this.others, C = s.casts.length > 0, p = shown(s, now).p, cls = (b, k, n = 'on') => { if (b['k' + n] !== k) { b['k' + n] = k; b.classList.toggle(n, k); } }, see = (e, k) => { const d = k ? '' : 'none'; if (e.style.display !== d) e.style.display = d; };
    this.pics.forEach((b, i) => { cls(b, i === p && !C && !s.sh); cls(b, i === p && !C && !!s.sh, 'now'); }); cls(this.mix, !!s.sh && !C); this.mix.say(s.sh && !C ? `${t('w_mix')} · ${t('w_next')} ${time(next(s, now) - now)}` : t('w_mix')); /* (shuffled: the one that is on now, and when the next comes) */
    cls(this.cast, C); this.cast.say(his.length === 1 && !mine ? t('w_his', { n: this.o.name(his[0].by) }) : t('w_cast')); cls(this.box, this.want || !!mine, 'yt'); if (!this.want && !mine) return;
    see(this.whole, !mine); see(this.one, !mine); CHOICES.forEach((c, i) => { see(this.qs[i], c.h <= 1080 || !!(mine && mine.h >= 1300)); cls(this.qs[i], c === (mine ? mine.c : this.o.first())); }); see(this.off, !!mine); see(this.snd, !!mine && (mine.whole || !mine.sound || this.added)); if (mine) { this.added = mine.whole || !mine.sound || this.added; cls(this.snd, mine.sound); this.snd.say(S.gameSound || mine.sound ? t('w_game') : t('w_pc')); } else this.added = false;
    see(this.r2, his.length > 0); this.offs.forEach((b, i) => { see(b, !!his[i]); if (his[i]) b.say(t('w_off', { n: this.o.name(his[i].by) })); }); const f = !mine ? t(this.full ? 'w_take' : 'w_how') : !mine.sound && mine.whole ? t(S.gameSound ? 'w_ask' : 'w_echo') : ''; if (this.foot.textContent !== f) this.foot.textContent = f;
    const stuck = his.find((c) => S.stuck(c)), bad = S.note ? t(S.note) : stuck ? `${this.o.name(stuck.by)}: ${t('w_lost')}` : mine && mine.low ? t('w_weak', { h: mine.low }) : mine && mine.relay ? t('w_relay', { n: this.o.name(mine.relay) }) : ''; this.tell(bad || (mine ? `${mine.n ? t('w_seen', { n: mine.n }) : t('w_none')}${mine.sound ? '' : ' · ' + t('w_mute')}` : ''), !!bad);
  }
  tell(q, bad) { if (this.line.textContent !== q) this.line.textContent = q; if (this.line.bad !== bad) { this.line.bad = bad; this.line.classList.toggle('bad', bad); } }
  get rect() { return this.on ? this.box.getBoundingClientRect() : null; }
}
