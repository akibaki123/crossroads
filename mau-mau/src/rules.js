// The PRAVILA screen: the rules of Mau Mau in plain words, over the start menu or over the game (from MENI).
// What it says is src/rules-text.js (Serbian and English, line by line); this file draws it: a panel in the game's plate style
// with a section list on the left (jump to a part), little card pictures beside the special cards, examples, fine print folded
// away, and an SR / EN switch (saved). Esc or ZATVORI closes it and puts you back where you were.
//
// It is its own layer on the page (not inside #menu, which is rebuilt, and not inside #hud, which hides), above both.
// While it is open it takes the keyboard: the game's keys do nothing (Space, arrows and PageUp/Down scroll it).
// It never pauses anything by itself: in a solo game MENI (which it is opened from) already has; online the game runs
// on, and the screen says so and shows your own clock (the `status` callback main.js passes in).
//
//   const R = createRules({ settings, save });  R.open({ status });  R.close();  R.isOpen();
//   `status()` returns null (nothing to say, the start menu), { kind: 'paused' } or { kind: 'live', cue: 'TVOJ RED 23' }.

import * as K from './keys.js';
import { SECTIONS } from './rules-text.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const SUITCH = { S: '♠', H: '♥', D: '♦', C: '♣' };
const CODE = /^(10|JK|[2-9JQKA])([SHDC])?$/;

// ---- little pieces: a card chip inside a line, a card picture, a key chip, a button name
function parseCode(code) { const m = CODE.exec(code); return m ? { rank: m[1], suit: m[2] || '' } : null; }
function chip(code) {
  const c = parseCode(code), s = el('span', 'rl-chip');
  if (c.rank === 'JK') { s.classList.add('jk'); s.textContent = '★'; return s; }
  if (c.suit === 'H' || c.suit === 'D') s.classList.add('red');
  s.append(el('b', null, c.rank));
  if (c.suit) s.append(el('i', null, SUITCH[c.suit]));
  return s;
}
function cardPic(code, small) {
  const c = parseCode(code), p = el('span', 'rl-card' + (small ? ' sm' : ''));
  if (c.rank === 'JK') {
    p.classList.add('jk'); p.append(el('span', 'cr', 'JK'), el('span', 'cs', '★'));
    return p;
  }
  if (c.suit === 'H' || c.suit === 'D') p.classList.add('red');
  const cr = el('span', 'cr'); cr.append(el('b', null, c.rank), el('i', null, SUITCH[c.suit] || ''));
  p.append(cr, el('span', 'cs', SUITCH[c.suit] || ''));
  return p;
}
function keyChip(act) { const k = el('kbd', 'rl-key', K.labelOf(act)); k.dataset.act = act; return k; }

// a line: **bold**, {7H} a card chip, {key:znak} a key's chip, [[PAUZA]] a button's name; ♥ and ♦ come out red
const TOKEN = /(\*\*[^*]+\*\*|\{[^{}]+\}|\[\[[^\]]+\]\])/;
function glyphs(text, frag) {
  for (const part of text.split(/([♥♦])/)) {
    if (!part) continue;
    if (part === '♥' || part === '♦') frag.append(el('span', 'rl-red', part)); else frag.append(document.createTextNode(part));
  }
}
function rich(str, frag = document.createDocumentFragment()) {
  for (const part of String(str).split(TOKEN)) {
    if (!part) continue;
    if (part.startsWith('**')) { const b = el('b', 'rl-b'); rich(part.slice(2, -2), b); frag.append(b); }
    else if (part.startsWith('[[')) frag.append(el('span', 'rl-btn', part.slice(2, -2)));
    else if (part.startsWith('{key:')) frag.append(keyChip(part.slice(5, -1)));
    else if (part.startsWith('{') && CODE.test(part.slice(1, -1))) frag.append(chip(part.slice(1, -1)));
    else glyphs(part, frag);
  }
  return frag;
}

// ---- the whole thing
import * as I18N from './i18n.js';
export function createRules({ settings, save } = {}) {
  injectStyles();
  let lang = I18N.getLang(); // (the one language setting of the whole interface, i18n.js; the SR/EN here sets it)
  let rootEl = null, bodyEl = null, navEl = null, liveEl = null, statusFn = null, statusTimer = 0, returnTo = null, scrollTimer = 0;
  const api = { onClose: null };
  const L = (pair) => (lang === 'en' ? pair[1] : pair[0]);
  const T = { title: ['PRAVILA', 'RULES'], close: ['ZATVORI', 'CLOSE'], ex: ['PRIMER', 'EXAMPLE'], fine: ['SITNO SLOVO', 'FINE PRINT'], paused: ['IGRA JE PAUZIRANA DOK ČITAŠ', 'THE GAME IS PAUSED WHILE YOU READ'], live: ['IGRA TEČE DALJE', 'THE GAME KEEPS RUNNING'], keysFixed: ['STALNO', 'ALWAYS'] };

  // ---- blocks
  const lines = (items, cls) => { const ul = el('ul', cls || 'rl-list'); for (const it of items) { const li = el('li'); const pair = Array.isArray(it) ? it : it.t; li.append(rich(L(pair))); if (it.mark) li.dataset.mark = it.mark; ul.append(li); } return ul; };
  const example = (items) => { const d = el('div', 'rl-ex'); d.append(el('div', 'rl-exl', L(T.ex))); for (const it of items) { const r = el('div', 'rl-exr'); r.append(rich(L(it))); d.append(r); } return d; };
  const fine = (items) => { const d = el('details', 'rl-fine'); d.append(el('summary', null, L(T.fine))); for (const it of items) { const r = el('p'); r.append(rich(L(it))); d.append(r); } return d; };
  function block(b) {
    if (b.p) { const p = el('p', 'rl-p'); p.append(rich(L(b.p))); return p; }
    if (b.sub) return el('h3', 'rl-sub', L(b.sub));
    if (b.list) return lines(b.list);
    if (b.ex) return example(b.ex);
    if (b.fine) return fine(b.fine);
    if (b.sheet) {
      const g = el('div', 'rl-sheet');
      for (const [pics, sr, en] of b.sheet) { const it = el('div', 'rl-sh'), pc = el('div', 'rl-pics'); for (const c of pics) pc.append(cardPic(c, true)); const tx = el('div', 'rl-sht'); tx.append(rich(L([sr, en]))); it.append(pc, tx); g.append(it); }
      return g;
    }
    if (b.kv) {
      const g = el('div', 'rl-kv');
      for (const [left, sr, en] of b.kv) { const a = el('div', 'rl-kl'); a.append(rich(left)); const r = el('div', 'rl-kr'); r.append(rich(L([sr, en]))); g.append(a, r); }
      return g;
    }
    if (b.cards) {
      const g = el('div', 'rl-specials');
      for (const c of b.cards) {
        const sp = el('article', 'rl-sp'), side = el('div', 'rl-side'), pics = el('div', 'rl-pics' + (c.pics.length > 1 ? ' two' : ''));
        for (const code of c.pics) pics.append(cardPic(code));
        side.append(pics, el('div', 'rl-badge', L(c.badge)));
        const main = el('div', 'rl-spm');
        main.append(el('h3', 'rl-spt', L(c.title)), el('div', 'rl-sph', L(c.head)), lines(c.lines));
        if (c.ex) main.append(example(c.ex));
        if (c.fine) main.append(fine(c.fine));
        sp.append(side, main); g.append(sp);
      }
      return g;
    }
    if (b.keys) {
      const g = el('div', 'rl-keys');
      for (const [act, sr, en] of b.keys) {
        const a = K.ACTIONS.find((x) => x.id === act);
        const r = el('div', 'rl-krow'); const d = el('div', 'rl-kd'); d.append(rich(L([sr, en])));
        r.append(keyChip(act), el('div', 'rl-kn', a ? a.name : act), d); g.append(r);
      }
      for (const [k, sr, en] of b.fixed || []) {
        const r = el('div', 'rl-krow fixed'); const d = el('div', 'rl-kd'); d.append(rich(L([sr, en])));
        r.append(el('kbd', 'rl-key', k), el('div', 'rl-kn', L(T.keysFixed)), d); g.append(r);
      }
      if (b.note) { const n = el('p', 'rl-p small'); n.append(rich(L(b.note))); g.append(n); }
      return g;
    }
    return el('div');
  }

  // ---- the page
  function build() {
    rootEl = el('div'); rootEl.id = 'rules'; rootEl.className = 'off'; rootEl.setAttribute('role', 'dialog'); rootEl.setAttribute('aria-modal', 'true');
    const panel = el('div', 'rl-panel');
    const head = el('header', 'rl-head');
    const title = el('div', 'rl-title'); title.append(el('span', 'rl-q', '?'), el('span', 'rl-tt', ''));
    const lg = el('div', 'rl-lang');
    for (const [v, text] of [['sr', 'SR'], ['en', 'EN']]) { const b = el('button', null, text); b.type = 'button'; b.dataset.l = v; b.addEventListener('click', () => setLang(v)); lg.append(b); }
    const close = el('button', 'rl-close'); close.type = 'button'; close.append(el('span', 'rl-ct', ''), el('kbd', null, 'ESC')); close.addEventListener('click', () => closeRules());
    head.append(title, lg, close);
    liveEl = el('div', 'rl-live off');
    const main = el('div', 'rl-main');
    navEl = el('nav', 'rl-nav');
    bodyEl = el('div', 'rl-body'); bodyEl.tabIndex = 0;
    main.append(navEl, bodyEl);
    panel.append(head, liveEl, main);
    rootEl.append(panel);
    rootEl.addEventListener('pointerdown', (e) => { if (e.target === rootEl) closeRules(); }); // a click beside the panel
    rootEl.addEventListener('contextmenu', (e) => e.preventDefault());
    bodyEl.addEventListener('scroll', () => { cancelAnimationFrame(scrollTimer); scrollTimer = requestAnimationFrame(spy); }, { passive: true });
    document.body.append(rootEl);
    paint();
  }
  // (re)draw every line in the language now chosen, keeping the section he was reading
  function paint(keepId) {
    const secs = SECTIONS();
    const was = keepId || activeId();
    rootEl.lang = lang === 'en' ? 'en' : 'sr'; rootEl.dataset.lang = lang;
    rootEl.setAttribute('aria-label', L(T.title));
    rootEl.querySelector('.rl-tt').textContent = L(T.title);
    rootEl.querySelector('.rl-ct').textContent = L(T.close);
    for (const b of rootEl.querySelectorAll('.rl-lang button')) { const on = b.dataset.l === lang; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    navEl.innerHTML = ''; bodyEl.innerHTML = '';
    for (const s of secs) {
      const a = el('button', 'rl-navb', L(s.nav)); a.type = 'button'; a.dataset.id = s.id; a.addEventListener('click', () => goTo(s.id)); navEl.append(a);
      const sec = el('section', 'rl-sec'); sec.id = 'rl-' + s.id; sec.dataset.id = s.id;
      sec.append(el('h2', null, L(s.title)));
      for (const b of s.blocks) sec.append(block(b));
      bodyEl.append(sec);
    }
    if (was) { const sec = bodyEl.querySelector(`[data-id="${was}"]`); if (sec) bodyEl.scrollTop = sec.offsetTop - 4; }
    spy();
    refreshStatus();
  }
  const activeId = () => { const a = navEl && navEl.querySelector('.rl-navb.on'); return a ? a.dataset.id : null; };
  function spy() {
    if (!bodyEl) return;
    const y = bodyEl.scrollTop + 24;
    let cur = null;
    for (const sec of bodyEl.children) { if (sec.offsetTop <= y) cur = sec.dataset.id; else break; }
    for (const a of navEl.children) { const on = a.dataset.id === cur; a.classList.toggle('on', on); if (on) { a.setAttribute('aria-current', 'true'); keepVisible(a); } else a.removeAttribute('aria-current'); }
  }
  function keepVisible(a) { if (navEl.scrollHeight <= navEl.clientHeight && navEl.scrollWidth <= navEl.clientWidth) return; const r = a.getBoundingClientRect(), n = navEl.getBoundingClientRect(); if (r.top < n.top || r.bottom > n.bottom) navEl.scrollTop += (r.top < n.top ? r.top - n.top : r.bottom - n.bottom); }
  // a jump to a part: quick (a long page must not take seconds), and instant when he asked the system for less motion
  let anim = 0;
  function goTo(id) {
    const sec = bodyEl.querySelector(`[data-id="${id}"]`); if (!sec) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = bodyEl.scrollTop, to = sec.offsetTop - 4, d = to - from, t0 = performance.now(), dur = reduce ? 0 : Math.min(420, 140 + Math.abs(d) * 0.06);
    cancelAnimationFrame(anim);
    if (!dur) bodyEl.scrollTop = to;
    else { const step = (now) => { const k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; bodyEl.scrollTop = from + d * e; if (k < 1) anim = requestAnimationFrame(step); }; anim = requestAnimationFrame(step); }
    bodyEl.focus({ preventScroll: true });
  }
  function setLang(v) { I18N.setLang(v); }
  I18N.onLang((v) => { if (v === lang) return; const keep = rootEl ? activeId() : null; lang = v; if (rootEl) paint(keep); });

  // ---- the status strip: online the game goes on, and he sees his own clock; solo it says it is paused
  function refreshStatus() {
    if (!liveEl) return;
    let st = null; try { st = statusFn ? statusFn() : null; } catch { st = null; }
    if (!st) { liveEl.classList.add('off'); return; }
    liveEl.classList.remove('off'); liveEl.classList.toggle('run', st.kind === 'live');
    const text = st.kind === 'paused' ? L(T.paused) : L(T.live) + (st.cue ? ' · ' + st.cue : '');
    if (liveEl.textContent !== text) liveEl.textContent = text;
  }

  // ---- open / close, and the keyboard while it is open
  function openRules(opts = {}) {
    if (!rootEl) build();
    if (!rootEl.classList.contains('off')) return;
    statusFn = opts.status || null;
    returnTo = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    if (returnTo && returnTo.blur) returnTo.blur();
    paint(); // (the keys may have been rebound since it was last open; the status is fresh)
    rootEl.classList.remove('off');
    bodyEl.scrollTop = 0; spy();
    bodyEl.focus({ preventScroll: true });
    window.addEventListener('keydown', onKey, true);
    clearInterval(statusTimer); statusTimer = setInterval(refreshStatus, 250);
  }
  function closeRules() {
    if (!rootEl || rootEl.classList.contains('off')) return;
    rootEl.classList.add('off');
    window.removeEventListener('keydown', onKey, true);
    clearInterval(statusTimer); statusTimer = 0; statusFn = null;
    const back = returnTo; returnTo = null;
    if (back && back.isConnected && back.focus) { try { back.focus({ preventScroll: true }); } catch { /* gone */ } }
    if (api.onClose) api.onClose();
  }
  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // the browser's (Ctrl+R, Ctrl+P ...)
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) closeRules(); return; }
    if (e.code === 'Tab') { // stay inside the panel
      const f = [...rootEl.querySelectorAll('button, summary, [tabindex="0"]')].filter((x) => x.offsetParent !== null);
      if (f.length) { const i = f.indexOf(document.activeElement), n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i + 1) % f.length; f[n].focus(); e.preventDefault(); }
      e.stopImmediatePropagation(); return;
    }
    e.stopImmediatePropagation(); // the game's keys (taunts, P, Space ...) are not played from behind this screen; scrolling keys still scroll
  }
  K.onChange(() => { if (rootEl) for (const k of rootEl.querySelectorAll('kbd[data-act]')) { const t = K.labelOf(k.dataset.act); if (k.textContent !== t) k.textContent = t; } });

  api.open = openRules; api.close = closeRules; api.isOpen = () => !!rootEl && !rootEl.classList.contains('off');
  api.setLang = setLang; api.lang = () => lang;
  return api;
}

// ---------------------------------------------------------------------------------------------
function injectStyles() {
  if (document.getElementById('mm-rules-css')) return;
  const s = document.createElement('style'); s.id = 'mm-rules-css'; s.textContent = CSS; document.head.append(s);
}
const CSS = `
#rules { --u: clamp(13px, min(2.25vh, 1.35vw), 27px); --amber: #ffb627; --rim: #e9a531; --ink: #f4f1ea; --dim: #a9b2c8; --edge: #05070c; --red: #ff5a5f;
  --font: "Bahnschrift", "DIN Condensed", "Roboto Condensed", "Arial Narrow", "Trebuchet MS", system-ui, sans-serif;
  --plate: linear-gradient(180deg, #1d2333 0%, #0d111b 100%); --led: repeating-linear-gradient(0deg, rgba(255,255,255,.028) 0 1px, transparent 1px 3px);
  position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; color: var(--ink);
  background: rgba(4, 7, 14, .76); backdrop-filter: blur(6px) brightness(.75); -webkit-backdrop-filter: blur(6px) brightness(.75);
  font: 600 var(--u)/1.32 var(--font); letter-spacing: .015em; -webkit-font-smoothing: antialiased; }
#rules.off { display: none; }
#rules *, #rules *::before, #rules *::after { box-sizing: border-box; }
#rules button { font: inherit; color: inherit; cursor: pointer; letter-spacing: inherit; }
#rules button:focus-visible, #rules summary:focus-visible { outline: .14em solid #fff; outline-offset: .12em; }
#rules .rl-body:focus { outline: none; }
.rl-panel { width: min(96vw, 68em); height: min(94vh, 60em); display: flex; flex-direction: column; overflow: hidden; border-radius: .5em;
  background: var(--led), var(--plate); border: .14em solid var(--rim); box-shadow: inset 0 1px 0 rgba(255,255,255,.13), 0 .5em 0 var(--edge), 0 1.5em 4em rgba(0,0,0,.6); animation: rlIn .2s ease-out backwards; }
@keyframes rlIn { from { transform: scale(.94) translateY(1em); opacity: 0; } to { transform: none; opacity: 1; } }
/* the head: the title, the language, the close button */
.rl-head { display: flex; align-items: center; gap: .9em; padding: .55em .9em .55em 1em; background: rgba(0,0,0,.28); border-bottom: .1em solid rgba(233,165,49,.55); flex: none; }
.rl-title { display: flex; align-items: center; gap: .6em; margin-right: auto; font-size: 1.55em; font-weight: 900; letter-spacing: .2em; color: var(--amber); line-height: 1; }
.rl-q { display: inline-flex; align-items: center; justify-content: center; width: 1.45em; height: 1.45em; border-radius: 50%; background: var(--amber); color: #14110d; font-size: .85em; letter-spacing: 0; box-shadow: 0 .08em 0 #8a5a08; }
.rl-lang { display: inline-flex; background: rgba(4,6,13,.75); border: .1em solid rgba(233,165,49,.5); border-radius: .45em; padding: .13em; gap: .13em; }
.rl-lang button { padding: .3em .75em; border: 0; border-radius: .35em; background: transparent; color: #c9d1e4; font-weight: 900; letter-spacing: .1em; }
.rl-lang button:hover { background: rgba(255,255,255,.08); }
.rl-lang button.on { background: var(--amber); color: #12151f; box-shadow: 0 .1em 0 #a8640a; }
.rl-close { display: inline-flex; align-items: center; gap: .6em; padding: .4em .8em; border-radius: .4em; border: .12em solid var(--rim); background: var(--plate); font-weight: 900; letter-spacing: .12em; box-shadow: 0 .12em 0 var(--edge); }
.rl-close:hover { filter: brightness(1.3); }
.rl-close kbd, .rl-key { display: inline-flex; align-items: center; justify-content: center; min-width: 1.5em; height: 1.4em; padding: 0 .4em; border-radius: .3em; background: #f4f1ea; color: #0d111b; font: 900 .78em/1 var(--font); letter-spacing: .04em; box-shadow: 0 .12em 0 #8d8678; flex: none; }
.rl-live { flex: none; padding: .3em 1em; font-size: .85em; font-weight: 800; letter-spacing: .14em; text-align: center; background: #2b3a63; color: #dbe5ff; border-bottom: .1em solid rgba(255,255,255,.12); }
.rl-live.run { background: #7a3a0e; color: #ffe2b8; }
.rl-live.off { display: none; }
/* the body: sections on the left, the text on the right */
.rl-main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 13.5em minmax(0, 1fr); }
.rl-nav { display: flex; flex-direction: column; gap: .3em; padding: .8em .6em .8em .8em; overflow-y: auto; border-right: .1em solid rgba(233,165,49,.35); background: rgba(0,0,0,.18); }
.rl-navb { text-align: left; padding: .42em .7em; border: .1em solid transparent; border-radius: .35em; background: transparent; color: #cfd6e6; font-weight: 800; letter-spacing: .07em; font-size: .92em; }
.rl-navb:hover { background: rgba(255,255,255,.08); }
.rl-navb.on { background: var(--amber); color: #12151f; box-shadow: 0 .1em 0 #a8640a; }
.rl-body { position: relative; overflow-y: auto; overflow-x: hidden; padding: .9em 1.5em 3em 1.3em; scroll-behavior: auto; }
.rl-sec { margin-bottom: 2em; }
.rl-sec:last-child { min-height: calc(min(94vh, 60em) - 8em); } /* (so every part, the last too, can be scrolled to the top) */
.rl-sec h2 { margin: 0 0 .7em; padding: .28em .7em; border-radius: .3em; font-size: 1.28em; font-weight: 900; letter-spacing: .13em; color: #1a1305; line-height: 1.15;
  background: repeating-linear-gradient(-45deg, rgba(0,0,0,.07) 0 .5em, transparent .5em 1em), linear-gradient(180deg, #ffd35a, #d9951a); text-shadow: 0 1px 0 rgba(255,255,255,.45); }
.rl-sub { margin: 1.1em 0 .4em; font-size: .82em; font-weight: 900; letter-spacing: .24em; color: var(--rim); }
.rl-p { margin: 0 0 .6em; max-width: 44em; } .rl-p.small { font-size: .85em; color: var(--dim); margin-top: .7em; }
.rl-list { list-style: none; margin: 0 0 .7em; padding: 0; display: flex; flex-direction: column; gap: .42em; max-width: 44em; }
.rl-list li { position: relative; padding-left: 1.25em; }
.rl-list li::before { content: ''; position: absolute; left: .15em; top: .5em; width: .42em; height: .42em; background: var(--amber); border-radius: .08em; transform: rotate(45deg); }
.rl-b { font-weight: 900; color: #fff; }
.rl-red { color: var(--red); }
.rl-btn { display: inline-block; padding: 0 .38em; border: .08em solid rgba(233,165,49,.7); border-radius: .25em; background: rgba(255,182,39,.14); color: #ffd9a0; font-weight: 900; letter-spacing: .04em; white-space: nowrap; }
.rl-chip { display: inline-flex; align-items: baseline; gap: .02em; padding: 0 .28em; border-radius: .22em; background: #fbf6ea; color: #161616; font-weight: 900; line-height: 1.25; box-shadow: 0 1px 0 rgba(0,0,0,.5); vertical-align: .04em; white-space: nowrap; }
.rl-chip i { font: normal 900 1em/1 serif; } .rl-chip.red { color: #d0141c; } .rl-chip.jk { color: #6a3bd4; }
.rl-key[data-act] { vertical-align: .08em; }
/* an example */
.rl-ex { max-width: 44em; margin: .6em 0 .8em; padding: .5em .9em .6em; border-left: .24em solid var(--amber); border-radius: 0 .35em .35em 0; background: rgba(255,182,39,.07); }
.rl-exl { font-size: .72em; font-weight: 900; letter-spacing: .24em; color: var(--rim); margin-bottom: .2em; }
.rl-exr + .rl-exr { margin-top: .3em; } .rl-exr { color: #e6e9f2; }
/* fine print, folded */
.rl-fine { max-width: 44em; margin: .4em 0 .8em; border: .08em solid rgba(255,255,255,.14); border-radius: .35em; background: rgba(255,255,255,.03); }
.rl-fine summary { cursor: pointer; padding: .3em .8em; font-size: .75em; font-weight: 900; letter-spacing: .22em; color: var(--dim); list-style: none; user-select: none; }
.rl-fine summary::-webkit-details-marker { display: none; }
.rl-fine summary::before { content: '+'; display: inline-block; width: 1.3em; color: var(--rim); }
.rl-fine[open] summary::before { content: '\\2212'; }
.rl-fine p { margin: 0; padding: .15em .9em .6em 2.2em; font-size: .92em; color: #cfd6e6; }
/* the cheat sheet and the special cards */
.rl-sheet { display: grid; grid-template-columns: repeat(auto-fit, minmax(17em, 1fr)); gap: .55em; margin: .3em 0 .5em; }
.rl-sh { display: flex; align-items: center; gap: .7em; padding: .4em .6em; border: .08em solid rgba(233,165,49,.4); border-radius: .4em; background: rgba(13,17,27,.7); }
.rl-sht { font-size: .9em; line-height: 1.25; }
.rl-pics { display: flex; align-items: center; justify-content: center; flex: none; }
.rl-sh .rl-pics { width: 4.6em; }
.rl-card { position: relative; display: inline-block; width: 3.5em; height: 4.9em; border-radius: .34em; flex: none; color: #161616; background: linear-gradient(180deg, #fffdf6, #f4ebd6); box-shadow: 0 .14em 0 rgba(0,0,0,.55), 0 .5em .8em rgba(0,0,0,.35); }
.rl-card.red { color: #d0141c; } .rl-card.jk { color: #6a3bd4; }
.rl-card .cr { position: absolute; left: .26em; top: .16em; display: flex; flex-direction: column; align-items: center; font: 900 .95em/1 var(--font); }
.rl-card .cr i { font: normal 900 .95em/1 serif; margin-top: .03em; }
.rl-card .cs { position: absolute; left: 0; right: 0; bottom: .08em; text-align: center; font: 900 2.7em/1 serif; }
.rl-card.jk .cs { bottom: .45em; font-size: 2.4em; } .rl-card.jk .cr { font-size: .75em; letter-spacing: .04em; }
.rl-card.sm { width: 2.3em; height: 3.2em; border-radius: .26em; } .rl-card.sm .cr { font-size: .78em; left: .2em; top: .12em; } .rl-card.sm .cs { font-size: 1.8em; bottom: .05em; } .rl-card.sm.jk .cs { bottom: .3em; font-size: 1.6em; }
.rl-pics.two .rl-card:first-child, .rl-sh .rl-pics .rl-card:first-child:not(:last-child) { transform: rotate(-6deg); }
.rl-pics .rl-card + .rl-card { margin-left: -.9em; transform: rotate(6deg); }
.rl-sh .rl-pics .rl-card + .rl-card { margin-left: -1.1em; }
.rl-specials { display: flex; flex-direction: column; gap: .9em; margin-top: .8em; }
.rl-sp { display: grid; grid-template-columns: 9.5em minmax(0, 1fr); gap: 1em; padding: .8em 1em .5em .8em; border: .1em solid rgba(233,165,49,.55); border-radius: .5em; background: rgba(13,17,27,.78); box-shadow: 0 .14em 0 var(--edge); }
.rl-side { display: flex; flex-direction: column; align-items: center; gap: .7em; padding-top: .2em; }
.rl-side .rl-pics { min-height: 5.4em; }
.rl-badge { padding: .12em .7em; border-radius: 99em; background: var(--amber); color: #14110d; font-size: .8em; font-weight: 900; letter-spacing: .1em; white-space: nowrap; box-shadow: 0 .1em 0 #8a5a08; }
.rl-spt { margin: 0; font-size: 1.12em; font-weight: 900; letter-spacing: .14em; color: var(--amber); line-height: 1.1; }
.rl-sph { margin: .1em 0 .55em; font-size: 1.05em; font-weight: 900; color: #fff; line-height: 1.2; }
.rl-spm .rl-list, .rl-spm .rl-ex, .rl-spm .rl-fine { max-width: none; }
/* key / value rows */
.rl-kv { display: grid; grid-template-columns: minmax(7em, max-content) minmax(0, 1fr); max-width: 44em; border: .08em solid rgba(255,255,255,.12); border-radius: .4em; overflow: hidden; margin: .2em 0 .7em; }
.rl-kl, .rl-kr { padding: .38em .7em; border-top: .08em solid rgba(255,255,255,.1); background: rgba(13,17,27,.55); }
.rl-kl { display: flex; flex-wrap: wrap; align-items: center; gap: .3em; border-right: .08em solid rgba(255,255,255,.1); }
.rl-kl:nth-child(1), .rl-kr:nth-child(2) { border-top: 0; }
.rl-keys { display: flex; flex-direction: column; gap: .3em; max-width: 46em; }
.rl-krow { display: grid; grid-template-columns: 5.2em 9em minmax(0, 1fr); align-items: center; gap: .6em; padding: .28em .7em; border-radius: .35em; background: rgba(13,17,27,.55); }
.rl-krow .rl-key { justify-self: start; } .rl-kn { font-weight: 900; letter-spacing: .08em; font-size: .88em; color: var(--rim); } .rl-kd { font-size: .95em; }
.rl-krow.fixed .rl-kn { color: var(--dim); }
/* a narrow window: the section list goes on top, one row you scroll sideways */
@media (max-width: 820px) {
  .rl-main { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
  .rl-nav { flex-direction: row; overflow-x: auto; overflow-y: hidden; border-right: 0; border-bottom: .1em solid rgba(233,165,49,.35); padding: .5em .6em; }
  .rl-navb { white-space: nowrap; flex: none; }
  .rl-sp { grid-template-columns: minmax(0, 1fr); } .rl-side { flex-direction: row; justify-content: flex-start; }
  .rl-krow { grid-template-columns: 5.2em minmax(0, 1fr); } .rl-kn { display: none; }
  .rl-close .rl-ct { display: none; }
}
@media (prefers-reduced-motion: reduce) { .rl-panel { animation: none; } }
`;
