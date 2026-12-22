// Mau Mau's menus: the front screen, the host's lobby, and what a friend sees when he opens the link (connecting,
// the invitation, waiting for the host, errors). All of it is drawn here; main.js only says when and what to do
// (createMenu({...}) in main.js, then M.front(), M.lobby(), M.join() ...).
//
// The same plates and type as the in-game signs (index.html's SIGNAGE: dark plates, a thin amber rim, bold
// condensed capitals). Everything is sized from one unit (--u, from the window's height and width), so it
// reads the same at 1280x720, 1920x1080 and a narrow 900x700 window.
//
// The character stage is src/view/preview.js: its own small renderer, made when the menu opens (if the 3D table
// loaded at all), freed the moment the menu closes (the #menu element getting `off` is what this watches).
// Without 3D (?plain, no WebGL) the stage shows the character as a colour badge and everything else works.

import * as K from './keys.js'; // the keys as they are now, for the footer
import { CAST } from './view/cast.js';
import { PLACE_IDS, placeOf, cleanPlace } from './places.js'; // (the room round) MESTO: where the table stands
import { createMenuSound } from './menu-sound.js';
import { t as tr, onLang, getLang, setLang } from './i18n.js'; // the interface's one language (his 18 Dec 03:05): every text made with el() goes through it

// ---- what is said on screen: Serbian; the twelve have their English names (cast.js) and these lines
const WHO = {
  zoki: ['SHORT FUSE', 'Slams cards down, glares, and steams when he loses.'],
  mica: ['RUTHLESS', 'A tiny smile, then a cackle with her head thrown back.'],
  gaga: ['COCKY', 'Finger guns, leans back, arm over the chair.'],
  baja: ['HEAVY', 'Slow hands, silent wheeze. The staller.'],
  cica: ['NEAT', 'Places cards square. Slow clap, one raised brow.'],
  laki: ['TWITCHY', 'Fast, giggly and sloppy. Leaves an ace open.'],
  profa: ['PEDANT', 'Counts your cards out loud, with a finger.'],
  kum: ['LOUD', 'Bangs the table, belly laugh, hugs the air.'],
  seka: ['DEADPAN', 'Chews gum. Films you when you eat cards.'],
  deda: ['SLEEPY', 'Dozes off while you stall. Wakes up and laughs late.'],
  zile: ['METAL', 'Headbangs as the sevens stack. Devil horns for a win.'],
  sef: ['DRAMATIC', "Chef's kiss for a good play, hands on head for a bad one."],
};
const ERRORS = {
  network: ['NEMA VEZE', 'Ne mogu da stignem do servera za povezivanje. Proveri internet i probaj ponovo.'],
  gone: ['STO VIŠE NIJE OTVOREN', 'Domaćin je zatvorio sto ili je link istekao. Traži od njega novi link.'],
  timeout: ['DOMAĆIN NE ODGOVARA', 'Domaćin se nije javio na vreme. Proveri da li je još za stolom i probaj ponovo.'],
  full: ['STO JE PUN', 'Nema slobodnog mesta za još jednog igrača. Probaj ponovo ako neko izađe.'],
  closed: ['DOMAĆIN JE OTIŠAO', 'Sto je zatvoren. Traži novi link da bi opet igrali.'],
  version: ['DRUGA VERZIJA IGRE', 'Domaćin i ti imate različite verzije stranice. Neka oboje osveže stranicu, pa probaj ponovo.'],
  other: ['NE MOGU DA SE POVEŽEM', 'Veza nije uspela. Probaj ponovo; ako ne ide, traži od domaćina novi link.'],
};
export function errorKind(err) {
  if (typeof err === 'string') return ERRORS[err] ? err : 'other';
  const t = err && err.type, m = err && err.message;
  if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed' || m === 'signal') return 'network';
  if (m === 'gone' || t === 'peer-unavailable') return 'gone';
  if (m === 'timeout') return 'timeout';
  return 'other';
}

// ---- small helpers
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = tr(text); return e; }; // (the text is a Serbian key: shown in the language now chosen; names, numbers and links pass through)
const hexN = (h) => parseInt(String(h || '#999999').slice(1), 16);
const lum = (h) => { const v = hexN(h); return (0.3 * ((v >> 16) & 255) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 255; };
const shade = (h, k) => { const v = hexN(h), f = (c) => Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k)))); return `rgb(${f((v >> 16) & 255)},${f((v >> 8) & 255)},${f(v & 255)})`; };
const BY_ID = Object.fromEntries(CAST.map((c) => [c.id, c]));
const nameOf = (id) => (BY_ID[id] ? BY_ID[id].name : id);

// ---- the logo: three chunky letters drawn as thick strokes (no font needed), a sign with a drop edge, two cards behind it
function logo() {
  const M = 'M13 102V8L40 62L67 8V102', A = 'M13 102L40 8L67 102M24 79H56', U = 'M13 8V72Q13 102 40 102Q67 102 67 72V8';
  const word = (x0) => [[M, 0], [A, 92], [U, 184]].map(([d, dx]) => ({ d, x: x0 + dx }));
  const letters = [...word(66), ...word(388)];
  const layer = (stroke, w, dx, dy, extra = '') => letters.map((l) => `<path d="${l.d}" transform="translate(${l.x + dx} ${22 + dy})" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`).join('');
  const heart = 'M0 15C-20 2-17-15 0-7C17-15 20 2 0 15Z', spade = 'M0-15C16-3 19 6 9 11C5 13 2 10 2 10L4 17H-4L-2 10C-2 10-5 13-9 11C-19 6-16-3 0-15Z';
  const card = (x, y, rot, suit, col) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-29" y="-40" width="58" height="80" rx="7" fill="#f7f0dc" stroke="#0d111b" stroke-width="4"/><path d="${suit}" transform="scale(1.25) translate(0 2)" fill="${col}"/><path d="${suit}" transform="translate(-17 -27) scale(.4)" fill="${col}"/><path d="${suit}" transform="translate(17 27) rotate(180) scale(.4)" fill="${col}"/></g>`;
  return `<svg viewBox="0 0 700 168" role="img" aria-label="MAU MAU" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="mmg" x1="0" y1="14" x2="0" y2="124" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe58f"/><stop offset=".5" stop-color="#ffb627"/><stop offset="1" stop-color="#f07a1a"/></linearGradient></defs>
    <g transform="rotate(-2 350 84)">
      ${card(38, 84, -15, heart, '#d0141c')}${card(664, 78, 13, spade, '#141418')}
      <g transform="skewX(-6) translate(8 0)">
        ${layer('#06080f', 41, 3, 11)}${layer('#8a3a0e', 31, 0, 8)}${layer('#0d111b', 41, 0, 0)}${layer('url(#mmg)', 28, 0, 0)}${layer('rgba(255,255,255,.6)', 3.5, -4.5, -5)}
      </g>
    </g></svg>`;
}

const SIL = '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice"><circle cx="50" cy="40" r="19"/><path d="M10 100c0-25 17-34 40-34s40 9 40 34z"/></svg>';
const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M6 3.5v17l15-8.5z" fill="currentColor"/></svg>',
  friends: '<svg viewBox="0 0 28 24"><circle cx="9" cy="8" r="4.2" fill="currentColor"/><path d="M1 21c0-5 3.6-8 8-8s8 3 8 8z" fill="currentColor"/><circle cx="20" cy="9" r="3.4" fill="currentColor" opacity=".7"/><path d="M17.5 14.2c4-.8 9 1.4 9 6.8h-7.5c0-2.8-.6-5-1.5-6.8z" fill="currentColor" opacity=".7"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="13" rx="2.4" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16 5.5V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  note: '<svg viewBox="0 0 20 24"><path d="M7 18V4l11-2v14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="4.6" cy="18.6" rx="3.4" ry="2.8" fill="currentColor"/><ellipse cx="15.6" cy="16.6" rx="3.4" ry="2.8" fill="currentColor"/></svg>',
  warn: '<svg viewBox="0 0 24 24"><path d="M12 2.5l10.5 18.5h-21z" fill="#e2483f" stroke="#0d111b" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 9v5.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="17.4" r="1.5" fill="#fff"/></svg>',
};

// ---------------------------------------------------------------------------------------------
export function createMenu(ctx) {
  const { root, settings, save } = ctx;
  injectStyles();

  // ---- the heads (rendered once by the preview; every screen reads them from here)
  const FACES = {}, waiters = [];
  const gotFace = (id, url) => { FACES[id] = url; for (let i = waiters.length - 1; i >= 0; i--) if (waiters[i].id === id) { waiters[i].set(url); waiters.splice(i, 1); } };
  // a portrait box: a colour badge with his initial until the render arrives
  function face(id, cls = '') {
    const c = BY_ID[id] || { color: '#999', name: '?' };
    const box = el('span', 'mm-face ' + cls); box.style.setProperty('--c', c.color); box.style.setProperty('--c1', shade(c.color, 0.28)); box.style.setProperty('--c0', shade(c.color, -0.35));
    // until the real head arrives (a fraction of a second on a real GPU): a head-and-shoulders shape in his colour, not a letter
    const ph = el('span', 'mm-ph'); ph.innerHTML = SIL; box.append(ph);
    const set = (url) => { const im = new Image(); im.alt = ''; im.draggable = false; im.onload = () => { box.append(im); setTimeout(() => box.classList.add('ready'), 16); }; im.src = url; };
    if (FACES[id]) set(FACES[id]); else waiters.push({ id, set });
    return box;
  }

  // ---- the stage: one preview for the page, moved into whichever screen shows a stage
  let pv = null, pvLoading = false, pvDead = false, stageHost = null, facesStarted = false, wantCast = settings.cast;
  async function wakeStage() {
    if (pv || pvLoading || pvDead || ctx.plain || !ctx.has3d()) return;
    pvLoading = true;
    try {
      const mod = await import('./view/preview.js');
      if (root.classList.contains('off')) { pvLoading = false; return; }
      // the screen that asked may have been replaced while the module loaded: take the one showing now, or a hidden one
      if (!stageHost || !stageHost.isConnected) { const holder = el('div', 'mm-hiddenstage'); root.append(holder); stageHost = holder; }
      const canvas = el('canvas', 'mm-canvas'); stageHost.prepend(canvas);
      pv = mod.createPreview(canvas, { cast: wantCast });
      pv.setCast(wantCast);
      stageHost.classList.add('live'); pv.pause(stageHost.classList.contains('mm-hiddenstage'));
      if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => pv && pv.resize()); ro.observe(canvas); pv.ro = ro; }
      if (!facesStarted) { facesStarted = true; pv.faces(gotFace); }
    } catch (err) { console.warn('menu: no 3D stage (' + (err && err.message) + ')'); pvDead = true; }
    pvLoading = false;
  }
  function attachStage(host) {
    stageHost = host;
    if (pv) { host.prepend(pv.canvas); host.classList.add('live'); pv.pause(host.classList.contains('mm-hiddenstage')); pv.resize(); } else wakeStage();
  }
  function freeStage() {
    if (pv) { if (pv.ro) pv.ro.disconnect(); pv.dispose(); pv = null; }
    pvDead = false; facesStarted = false; // a later menu (there is none today) could start over
    stageHost = null;
  }
  // the menu closing (the game starts) frees the second renderer, and lets the menu's own sound ring out and close
  new MutationObserver(() => { if (root.classList.contains('off')) { freeStage(); ms.dispose(1400); } }).observe(root, { attributes: true, attributeFilter: ['class'] });

  // ---- the menu's own sound: a tick on hover, a pop on click, a chime for IGRAJ, a little keyboard on the portraits, and a
  // quiet brass-band tune (it starts at the first click or key: browsers allow no sound before one)
  const ms = createMenuSound(settings);
  let woke = false;
  const wake = () => { if (woke || root.classList.contains('off')) return; woke = true; ms.unlock(); ms.music(!radioWasOn); }; // (the radio on: no tune under it)
  root.addEventListener('pointerdown', (e) => {
    wake();
    const b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return;
    if (b.classList.contains('mm-tile')) ms.pick(Math.max(0, CAST.findIndex((c) => c.id === b.dataset.cast)));
    else if (b.classList.contains('mm-play') || b.classList.contains('mm-start')) ms.go();
    else ms.click();
  }, true);
  root.addEventListener('keydown', () => wake(), true);
  root.addEventListener('pointerover', (e) => {
    const b = e.target.closest && e.target.closest('button'); if (!b || b.disabled || (e.relatedTarget && b.contains(e.relatedTarget))) return;
    ms.hover();
  });
  // the tune can be switched off on its own (the menu's top right); it is saved
  function musicButton() {
    const b = el('button', 'mm-music'); b.type = 'button'; b.setAttribute('aria-label', tr('MUZIKA'));
    const paint = () => { const on = settings.music !== false && !settings.muted; b.classList.toggle('off', !on); b.setAttribute('aria-pressed', String(on)); b.innerHTML = ICON.note + '<span>' + tr(on ? 'MUZIKA' : 'MUZIKA ISKLJ.') + '</span>'; };
    b.addEventListener('click', () => { settings.music = settings.music === false; save(settings); paint(); wake(); ms.refresh(); });
    paint(); return b;
  }

  // ---- the radio (the snap round, 20 Dec; his 20:22: "put option in menu to just play radio so i can chill and play music"). The table's own
  // radio (ctx.radio, main.js MENU_RADIO), with its five buttons as on the radio itself (− ⏻ + over ◀◀ ▶▶), the station's name and the volume's
  // six steps. It plays on while he stays here, and into a game he starts. While it plays, the menu's own tune is quiet.
  let radioWasOn = false;
  function radioPanel() {
    const R = ctx.radio; if (!R) return null;
    const box = el('div', 'mm-plate mm-radio'), disp = el('div', 'mm-rdisp'), name = el('span', 'mm-rname'), vol = el('span', 'mm-rvol');
    for (let i = 0; i < 6; i++) vol.append(document.createElement('i'));
    disp.append(el('span', 'mm-rtag', 'RADIO'), name, vol);
    const pad = el('div', 'mm-rpad');
    for (const [act, sym, label] of [['vdn', '−', 'Tiše'], ['pow', '⏻', 'Uključi / isključi'], ['vup', '+', 'Glasnije'], ['prev', '◀◀', 'Prethodna stanica'], ['next', '▶▶', 'Sledeća stanica']]) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'mm-rb ' + act; b.textContent = sym; b.dataset.act = act; b.title = tr(label); b.setAttribute('aria-label', tr(label));
      b.addEventListener('click', () => { R.press(act); paint(); });
      pad.append(b);
    }
    box.append(disp, pad);
    if (R.blocked) { const n = el('div', 'mm-rnote', 'Ova Claude stranica blokira prenos radija, pa ovde nijedna stanica ne dolazi. Na javnoj stranici svira:'); if (R.publicUrl) { const a = document.createElement('a'); a.href = R.publicUrl; a.target = '_blank'; a.rel = 'noopener'; a.textContent = R.publicUrl; n.append(' ', a); } box.append(n); }
    const paint = () => {
      const s = R.state(), on = !!s.on;
      const text = !on ? tr('ISKLJUČEN') : s.status === 'tune' || !s.name ? tr('TRAŽIM STANICU…') : s.status === 'none' ? tr('NEMA SIGNALA') : s.name;
      if (name.textContent !== text) name.textContent = text;
      box.classList.toggle('on', on); box.classList.toggle('none', on && s.status === 'none');
      [...vol.children].forEach((x, i) => x.classList.toggle('lit', on && i < s.vol));
      if (on !== radioWasOn) { radioWasOn = on; if (woke) ms.music(!on); } // (the brass band steps out for the station, and back when it is off)
    };
    paint();
    const timer = setInterval(() => { if (!box.isConnected) { clearInterval(timer); return; } paint(); }, 200);
    return box;
  }

  // ---- one screen at a time
  function screen(cls) {
    root.classList.add('mm'); root.classList.remove('off');
    root.innerHTML = ''; if (pv) pv.pause(true); // no stage on this screen until one is attached
    const scr = el('div', 'mm-screen ' + cls);
    root.append(el('div', 'mm-bg'), scr, musicButton());
    return scr;
  }
  function logoBox(small) { const b = el('div', 'mm-logo' + (small ? ' small' : '')); b.innerHTML = logo(); return b; }
  function bigButton(cls, text, icon) { const b = el('button', cls); b.type = 'button'; if (icon) { const i = el('span', 'mm-ico'); i.innerHTML = icon; b.append(i); } b.append(el('span', 'mm-btx', text)); return b; }
  // PRAVILA: the rules screen (src/rules.js, opened by main.js); the same button on the front, the friend's and the host's screens
  function rulesButton(cls = '') {
    const b = el('button', 'mm-rules ' + cls); b.type = 'button'; b.setAttribute('aria-label', tr('Pravila igre'));
    b.append(el('span', 'mm-q', '?'), el('span', 'mm-btx', 'PRAVILA'));
    b.addEventListener('click', () => { if (ctx.onRules) ctx.onRules(); });
    return b;
  }
  function seg(list, get, set) {
    const box = el('div', 'mm-seg'), btns = [];
    for (const [v, text] of list) {
      const b = el('button', get() === v ? 'on' : '', text); b.type = 'button'; b.setAttribute('aria-pressed', String(get() === v));
      b.addEventListener('click', () => { set(v); save(settings); for (const x of btns) { x.b.classList.toggle('on', x.v === get()); x.b.setAttribute('aria-pressed', String(x.v === get())); } });
      btns.push({ b, v }); box.append(b);
    }
    return box;
  }
  function field(label, ...kids) { const f = el('div', 'mm-field'); f.append(el('label', null, label), ...kids); return f; }
  function nameInput(placeholder, onEnter) {
    const inp = el('input'); inp.type = 'text'; inp.maxLength = 16; inp.value = settings.name || ''; inp.placeholder = tr(placeholder); inp.autocomplete = 'off'; inp.spellcheck = false;
    inp.addEventListener('input', () => { settings.name = inp.value; save(settings); });
    if (onEnter) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') onEnter(); });
    return inp;
  }

  // ---- the character picker: the stage (3D, or a badge), his name and line, the twelve portraits
  function picker({ taken = new Set(), locked = false } = {}) {
    if (taken.has(settings.cast)) settings.cast = CAST.map((c) => c.id).find((id) => !taken.has(id)) || settings.cast;
    wantCast = settings.cast;
    const col = el('section', 'mm-right');
    const stage = el('div', 'mm-stage');
    const spot = el('div', 'mm-spot'), fall = el('div', 'mm-fall'), who = el('div', 'mm-who'), hint = el('div', 'mm-hint', 'prevuci da ga okreneš · klik = slavlje');
    stage.append(spot, fall, who, hint);
    const roster = el('div', 'cast mm-roster');
    const tiles = new Map();
    const paint = () => {
      const id = settings.cast, c = BY_ID[id] || CAST[0], w = WHO[id] || ['', ''];
      who.innerHTML = '';
      const nm = el('div', 'mm-wname', c.name), tag = el('div', 'mm-wtag', w[0]); tag.style.background = c.color; tag.style.color = lum(c.color) > 0.55 ? '#10131c' : '#fff';
      who.append(nm, tag, el('div', 'mm-wline', w[1]));
      who.classList.remove('pop'); void who.offsetWidth; who.classList.add('pop');
      fall.innerHTML = ''; fall.append(face(id, 'big'));
      for (const [k, b] of tiles) { b.classList.toggle('on', k === id); b.setAttribute('aria-pressed', String(k === id)); }
    };
    for (const c of CAST) {
      const b = el('button', 'mm-tile'); b.type = 'button'; b.dataset.cast = c.id; b.setAttribute('aria-label', c.name);
      b.append(face(c.id), el('span', 'mm-tname', c.name));
      if (taken.has(c.id) || locked) b.disabled = true;
      if (taken.has(c.id)) { b.classList.add('taken'); b.append(el('span', 'mm-taken', 'ZAUZET')); }
      b.addEventListener('click', () => {
        if (b.disabled) return;
        settings.cast = c.id; wantCast = c.id; save(settings); paint();
        if (pv) pv.setCast(c.id);
      });
      tiles.set(c.id, b); roster.append(b);
    }
    paint();
    col.append(stage, roster);
    // the stage starts once it is in the page
    queueMicrotask(() => attachStage(stage));
    return col;
  }

  // ---- the keys, in the signs' own style
  function controls() {
    const box = el('footer', 'mm-keys');
    box.append(el('div', 'mm-ktitle', 'KONTROLE'));
    const row = el('div', 'mm-krow');
    // the keys as they are now (keys.js: his own, saved); in the game MENI > KONTROLE changes them
    for (const id of ['znak', 'uvreda', 'smeh', 'aplauz', 'nisi', 'last', 'dalje']) {
      const a = K.ACTIONS.find((x) => x.id === id);
      const it = el('span', 'mm-k'); it.append(el('kbd', null, K.labelOf(id)), el('b', null, a.name)); if (a.note) it.append(el('i', null, a.note)); row.append(it);
    }
    const mouse = el('div', 'mm-krow mouse');
    for (const t of ['MIŠ', 'prevuci kartu iz ruke na gomilu', 'klik na špil = vučeš', 'zadrži miš na igraču = pokazuješ na njega (Esc skida)', 'drži levi na čaši, flaši ili radiju = u ruci je, pusti = spustiš', 'uz to drži desni = piješ', 'desni na čašu = obori je', 'u izboru brojevi 1–8 biraju', 'Esc = MENI (tu menjaš tastere)']) {
      mouse.append(el(t === 'MIŠ' ? 'b' : 'span', t === 'MIŠ' ? 'mm-mlab' : 'mm-m', t));
    }
    box.append(row, mouse);
    return box;
  }

  // =============================================================================================
  // THE FRONT SCREEN
  function front({ onPlay, onFriends, note }) {
    const scr = screen('mm-front');
    const left = el('section', 'mm-left');
    left.append(logoBox());
    const play = bigButton('go mm-play', 'IGRAJ', ICON.play); play.addEventListener('click', onPlay);
    const friends = bigButton('mm-friends', 'IGRAJ SA DRUGARIMA', ICON.friends);
    const fnote = el('div', 'mm-note off');
    const say = (t) => { fnote.textContent = tr(t || ''); fnote.classList.toggle('off', !t); };
    if (note) { fnote.textContent = note; fnote.classList.remove('off'); }
    friends.addEventListener('click', () => { const msg = onFriends(); say(msg); });
    const duo = el('div', 'mm-duo'); duo.append(friends, rulesButton());
    left.append(play, duo, fnote);

    const set = el('div', 'mm-plate mm-settings');
    set.append(el('div', 'mm-ptitle', 'PODEŠAVANJA'));
    const grid = el('div', 'mm-fgrid');
    grid.append(field('NAČIN', seg([[true, 'ULETANJE'], [false, 'BEZ ULETANJA']], () => settings.uletanje, (v) => { settings.uletanje = v; })));
    // scoring, and the points target only when it is points
    const scoring = field('BODOVANJE');
    const target = el('label', 'mm-target');
    const inp = el('input'); inp.type = 'number'; inp.min = 20; inp.max = 5000; inp.step = 10; inp.value = settings.target;
    inp.addEventListener('change', () => { settings.target = Math.max(20, Math.min(5000, Math.round(Number(inp.value) || 300))); inp.value = settings.target; save(settings); });
    target.append(el('span', null, 'DO'), inp, el('span', null, 'POENA'));
    const syncTarget = () => target.classList.toggle('off', settings.scoring !== 'points');
    const scoreRow = el('div', 'mm-inline');
    scoreRow.append(seg([['wins', 'POBEDE'], ['points', 'POENI']], () => settings.scoring, (v) => { settings.scoring = v; syncTarget(); }), target);
    scoring.append(scoreRow); syncTarget();
    grid.append(scoring);
    grid.append(field('MESTO', seg(PLACE_IDS.map((id) => [id, placeOf(id).label]), () => cleanPlace(settings.place), (v) => { settings.place = v; }))); // (the room round: the stadium or the living room; the table is built in it)
    // the frame's picture (the room round): his own pictures for the frame on the living room's wall, kept in this browser; the last one is the default
    { const row = el('div', 'mm-inline'), info = el('span', 'mm-fnote'), add = el('button', null, tr('DODAJ SLIKU')), del = el('button', null, tr('OBRIŠI'));
      add.type = 'button'; del.type = 'button';
      // which frame (the walls round: the one beside the TV, or the second one over the PC, each with its own pictures)
      let which = 'S'; const pickS = el('button', 'on', tr('KOD TV-A')), pickN = el('button', null, tr('IZNAD RAČUNARA')); pickS.type = 'button'; pickN.type = 'button';
      const sync = () => { const f = ctx.frameInfo ? ctx.frameInfo() : { n: 0, max: 10, on: 0 }; info.textContent = (f.on === 0 ? tr(f.dflt || 'PORTRET') : tr('TVOJA SLIKA') + ' ' + f.on) + ' · ' + f.n + '/' + f.max; del.disabled = f.on === 0; pickS.classList.toggle('on', which === 'S'); pickN.classList.toggle('on', which === 'N'); };
      const choose = (w) => { which = w; if (ctx.onFramePick) ctx.onFramePick(w); sync(); };
      pickS.addEventListener('click', () => choose('S')); pickN.addEventListener('click', () => choose('N'));
      add.addEventListener('click', () => { if (ctx.onAddPicture) ctx.onAddPicture(sync); }); del.addEventListener('click', () => { if (ctx.onRemovePicture) ctx.onRemovePicture(sync); });
      const which2 = el('div', 'mm-seg'); which2.append(pickS, pickN);
      const box = el('div', 'mm-seg'); box.append(add, del); row.append(which2, box, info); if (ctx.onFramePick) ctx.onFramePick('S'); sync(); grid.append(field('SLIKA U RAMU', row)); }
    grid.append(field('BROJ IGRAČA', seg([2, 3, 4, 5, 6].map((n) => [n, String(n)]), () => Number(settings.seats), (v) => { settings.seats = v; })));
    grid.append(field('IME', nameInput('Tvoje ime (za drugare)')));
    if (ctx.quality && ctx.quality.get() != null) grid.append(field('KVALITET', seg(ctx.quality.levels, ctx.quality.get, ctx.quality.set))); // (how much the picture draws: src/quality.js)
    grid.append(field('JEZIK', seg([['sr', 'SRPSKI'], ['en', 'ENGLISH']], () => getLang(), (v) => setLang(v)))); // (SRPSKI / ENGLISH: one setting for every text; the screen is drawn again in it)
    set.append(grid);
    left.append(set);
    { const rp = radioPanel(); if (rp) left.append(rp); } // (the radio: the snap round)

    scr.append(left, picker(), controls());
  }

  // =============================================================================================
  // SEAT CARDS (the host's lobby, and a friend waiting)
  let lastKeys = '';
  function seatCards(seats, youSeat) {
    const wrap = el('div', 'mm-seats'), keys = []; wrap.style.setProperty('--n', Math.max(1, Math.min(6, seats.length)));
    for (const S of seats) {
      const c = BY_ID[S.cast] || { color: '#999', name: S.cast };
      const role = S.you || S.seat === youSeat ? 'TI' : S.host ? 'DOMAĆIN' : S.friend || S.human ? 'DRUGAR' : 'BOT';
      const key = `${S.seat}:${S.cast}:${role}:${S.name}`; keys.push(key);
      const card = el('div', 'mm-seat ' + (role === 'BOT' ? 'bot' : 'human')); card.style.setProperty('--c', c.color);
      if (lastKeys && !lastKeys.split('|').includes(key) && role !== 'BOT') card.classList.add('fresh');
      const nm = el('div', 'mm-sname'); nm.append(el('span', 'dot'), el('span', 'nm', S.name || c.name));
      card.append(face(S.cast, 'seatface'), nm, el('div', 'mm-ssub', (S.name && S.name !== c.name) ? c.name : '\u00a0'), el('div', 'mm-role ' + role.toLowerCase(), role));
      wrap.append(card);
    }
    lastKeys = keys.join('|');
    return wrap;
  }

  // THE HOST'S LOBBY
  function lobby({ link, seats, wait, error, onCopy, onStart, onRetry }) {
    const scr = screen('mm-lobby');
    const head = el('div', 'mm-lhead'); head.append(logoBox(true)); scr.append(head);
    const card = el('div', 'mm-plate mm-lcard');
    card.append(el('div', 'mm-ptitle', 'TVOJ STO JE OTVOREN'));
    if (error) {
      const kind = errorKind(error), e = ERRORS[kind];
      const bad = el('div', 'mm-err'); const ic = el('span', 'mm-eico'); ic.innerHTML = ICON.warn; const tx = el('div'); tx.append(el('div', 'mm-etitle', e[0]), el('div', 'mm-etext', e[1]));
      bad.append(ic, tx); card.append(bad);
      if (onRetry) { const r = bigButton('go mm-retry', 'PROBAJ PONOVO'); r.addEventListener('click', onRetry); card.append(r); }
    } else if (!link) {
      card.append(el('div', 'mm-wait', wait ? 'Pravim link …' : 'Pravim link…'));
    } else {
      card.append(el('div', 'mm-lab', 'POŠALJI DRUGARIMA OVAJ LINK'));
      const row = el('div', 'mm-link'), inp = el('input'); inp.type = 'text'; inp.readOnly = true; inp.value = link; inp.addEventListener('focus', () => inp.select());
      const b = bigButton('mm-copy', 'KOPIRAJ', ICON.copy);
      b.addEventListener('click', async () => { inp.select(); let ok = await onCopy(link); if (!ok) { try { ok = document.execCommand('copy'); } catch (e) { ok = false; } } const t = b.querySelector('.mm-btx'); t.textContent = tr(ok === false ? 'KOPIRAJ' : 'KOPIRANO'); b.classList.toggle('done', ok !== false); setTimeout(() => { t.textContent = 'KOPIRAJ'; b.classList.remove('done'); }, 1800); });
      row.append(inp, b); card.append(row);
      card.append(el('div', 'mm-lnote', 'Drugari samo otvore link i uđu: ništa ne instaliraju.'));
    }
    if (!error) {
      const lonely = !(seats || []).some((x) => x.friend);
      const lab = el('div', 'mm-lab seatslab', 'SEDIŠTA'); if (lonely) lab.append(el('span', 'mm-lonely', ' · ČEKAM DRUGARE'));
      card.append(lab, seatCards(seats || []));
      const go = bigButton('go mm-start', 'POČNI', ICON.play); go.addEventListener('click', onStart); card.append(go);
      card.append(el('div', 'mm-lnote small', 'Drugari mogu da uđu i kasnije: svako preuzme mesto jednog bota, sa njegovim kartama.'));
    }
    scr.append(card, rulesButton('lobby'));
    wakeFacesOnly();
  }
  // the lobby has no stage, but the portraits still come from the preview's renderer
  function wakeFacesOnly() {
    if (facesStarted || pv || pvDead || ctx.plain || !ctx.has3d()) return;
    const holder = el('div', 'mm-hiddenstage'); root.append(holder); attachStage(holder);
  }

  // =============================================================================================
  // THE FRIEND
  function connecting(text) {
    const scr = screen('mm-center');
    scr.append(logoBox(), el('div', 'mm-wait big', text || 'Povezujem se…'));
  }
  function error(kind, onRetry) {
    const k = errorKind(kind), e = ERRORS[k];
    const scr = screen('mm-center');
    scr.append(logoBox());
    const card = el('div', 'mm-plate mm-ecard');
    const bad = el('div', 'mm-err'); const ic = el('span', 'mm-eico'); ic.innerHTML = ICON.warn; const tx = el('div'); tx.append(el('div', 'mm-etitle', e[0]), el('div', 'mm-etext', e[1]));
    bad.append(ic, tx); card.append(bad);
    const r = bigButton('go mm-retry', 'PROBAJ PONOVO'); r.addEventListener('click', () => onRetry && onRetry()); card.append(r);
    scr.append(card);
  }

  // what the table plays by, read-only (older hosts send no mode: then only the head count)
  function chips(mode, table, place) {
    const box = el('div', 'mm-chips');
    const chip = (a, b) => { const c = el('span', 'mm-chip'); c.append(el('i', null, a), el('b', null, b)); box.append(c); };
    if (mode) { chip('NAČIN', mode.uletanje ? 'ULETANJE' : 'BEZ ULETANJA'); chip('BODOVANJE', mode.scoring === 'points' ? tr('POENI DO {n}', { n: mode.target }) : 'POBEDE'); }
    chip('IGRAČA', String(table.length));
    if (place) chip('MESTO', placeOf(place).label);
    return box;
  }
  let joinUI = null;
  function join({ host, mode, table, onJoin, place }) {
    const humans = (t) => new Set((t || []).filter((x) => x.human).map((x) => x.cast));
    const scr = screen('mm-front mm-join');
    const left = el('section', 'mm-left');
    left.append(logoBox(true));
    const inv = el('div', 'mm-invite');
    const nm = el('span', 'mm-host', host || 'Domaćin'); inv.append(nm, el('span', null, ' te zove na\u00a0Mau\u00a0Mau'));
    left.append(inv, el('div', 'mm-sub', 'Sto je spreman. Izaberi lika, upiši ime i uđi.'), rulesButton('wide'));
    const card = el('div', 'mm-plate mm-settings');
    card.append(el('div', 'mm-ptitle', 'PRAVILA STOLA'), chips(mode, table, place));
    const body = el('div', 'mm-jbody');
    card.append(body);
    left.append(card);
    const right = picker({ taken: humans(table) });
    scr.append(left, right, controls());
    const ui = { body, right, left, table, state: 'form' };
    // the form: name, UĐI
    const inp = nameInput('Tvoje ime', () => go.click());
    const go = bigButton('go mm-play mm-enter', 'UĐI', ICON.play);
    go.addEventListener('click', () => {
      if (ui.state !== 'form') return;
      const name = (inp.value || '').trim() || nameOf(settings.cast);
      ui.state = 'busy'; go.disabled = true; go.querySelector('.mm-btx').textContent = tr('ULAZIM…');
      onJoin(name, settings.cast);
    });
    ui.go = go; ui.inp = inp;
    const form = el('div', 'mm-jform'); form.append(field('IME', inp), go);
    body.append(form);
    if ((table || []).length && table.every((t) => t.human)) setTimeout(() => joinError('full', null), 0);
    joinUI = ui;
  }
  // the host's table changed while he looks (someone joined or left): taken characters follow
  function joinTable(table) {
    const ui = joinUI; if (!ui || !ui.body.isConnected) return;
    ui.table = table;
    if (ui.state === 'wait') drawWaiting(table);
    else {
      const taken = humans2(table);
      for (const b of ui.right.querySelectorAll('.mm-tile')) {
        const t = taken.has(b.dataset.cast); b.disabled = t; b.classList.toggle('taken', t);
        if (t && !b.querySelector('.mm-taken')) b.append(el('span', 'mm-taken', 'ZAUZET')); if (!t) { const x = b.querySelector('.mm-taken'); if (x) x.remove(); }
      }
      if (taken.has(settings.cast)) { const free = CAST.find((c) => !taken.has(c.id)); if (free) { const b = ui.right.querySelector(`.mm-tile[data-cast="${free.id}"]`); if (b) b.click(); } }
    }
  }
  const humans2 = (t) => new Set((t || []).filter((x) => x.human).map((x) => x.cast));
  // he is in: a waiting state with whoever is at the table
  function joinSeated(table, youSeat) {
    const ui = joinUI; if (!ui || !ui.body.isConnected || ui.state === 'wait') return;
    ui.state = 'wait'; ui.youSeat = youSeat; ui.table = table;
    for (const b of ui.right.querySelectorAll('.mm-tile')) b.disabled = true;
    ui.right.classList.add('locked');
    drawWaiting(table);
  }
  function drawWaiting(table) {
    const ui = joinUI; if (!ui) return;
    ui.body.innerHTML = '';
    const seats = (table || []).map((t) => ({ seat: t.seat, name: t.name, cast: t.cast, human: t.human, friend: t.human, host: t.seat === 0, you: t.seat === ui.youSeat })); // the host always sits in seat 0
    const w = el('div', 'mm-waiting'); w.append(el('div', 'mm-wtitle', 'ČEKAMO DA DOMAĆIN POČNE'), el('div', 'mm-dots'));
    ui.body.append(w, seatCards(seats, ui.youSeat));
  }
  function joinError(kind, onRetry) {
    const ui = joinUI; if (!ui) return error(kind, onRetry);
    const k = errorKind(kind), e = ERRORS[k];
    ui.state = 'error'; ui.body.innerHTML = '';
    const bad = el('div', 'mm-err'); const ic = el('span', 'mm-eico'); ic.innerHTML = ICON.warn; const tx = el('div'); tx.append(el('div', 'mm-etitle', e[0]), el('div', 'mm-etext', e[1]));
    bad.append(ic, tx); ui.body.append(bad);
    const r = bigButton('go mm-retry', 'PROBAJ PONOVO'); r.addEventListener('click', () => { if (onRetry) onRetry(); else location.reload(); }); ui.body.append(r);
  }

  // a language switch draws the screen that is showing again in the new language (the last call of each screen, with its arguments)
  let redraw = null;
  const keep = (fn, redrawable = true) => (...a) => { if (redrawable) redraw = () => fn(...a); return fn(...a); };
  onLang(() => { if (redraw && !root.classList.contains('off') && root.classList.contains('mm')) redraw(); });
  return { front: keep(front), lobby: keep(lobby), connecting: keep(connecting), error: keep(error), join: keep(join), joinTable, joinSeated: keep(joinSeated), joinError: keep(joinError), dispose: freeStage, errorKind };
}

// ---------------------------------------------------------------------------------------------
// the styles (one block, made once)
function injectStyles() {
  if (document.getElementById('mm-menu-css')) return;
  const s = document.createElement('style'); s.id = 'mm-menu-css'; s.textContent = CSS; document.head.append(s);
}
const CSS = `
#menu { --u: clamp(11.5px, min(1.7vh, 1.2vw), 26px); --amber: #ffb627; --rim: #e9a531; --ink: #f4f1ea; --dim: #a9b2c8; --edge: #05070c;
  --font: "Bahnschrift", "DIN Condensed", "Roboto Condensed", "Arial Narrow", "Trebuchet MS", system-ui, sans-serif;
  --plate: linear-gradient(180deg, #1d2333 0%, #0d111b 100%);
  position: fixed; inset: 0; z-index: 30; overflow: hidden; color: var(--ink); font: 700 var(--u)/1.15 var(--font); font-stretch: condensed; letter-spacing: .02em; -webkit-font-smoothing: antialiased; }
#menu *, #menu *::before, #menu *::after { box-sizing: border-box; }
#menu button { font: inherit; font-stretch: inherit; letter-spacing: inherit; color: inherit; cursor: pointer; }
#menu button:disabled { cursor: default; }
#menu button:focus-visible, #menu input:focus-visible { outline: .15em solid #fff; outline-offset: .15em; }
#menu .off { display: none !important; }
#menu .mm-bg { position: absolute; inset: 0; backdrop-filter: blur(5px) brightness(.62) saturate(1.2); -webkit-backdrop-filter: blur(5px) brightness(.62) saturate(1.2);
  background: radial-gradient(ellipse 60% 70% at 72% 46%, rgba(255,184,80,.16), transparent 70%), linear-gradient(90deg, rgba(7,10,19,.78) 0%, rgba(7,10,19,.42) 40%, rgba(7,10,19,.12) 100%), radial-gradient(ellipse at 50% 50%, transparent 52%, rgba(0,0,0,.6) 100%); }
#menu .mm-screen { position: absolute; inset: 0; overflow-x: hidden; overflow-y: auto; padding: 2.6em 3.4em 1.9em; display: grid; animation: mm-in .45s ease-out both; }
@keyframes mm-in { from { opacity: 0; transform: translateY(.8em); } to { opacity: 1; transform: none; } }
/* ---- the front screen and the friend's: a left column (logo, actions, settings) and a right one (the stage, the twelve) */
#menu .mm-front { grid-template-columns: minmax(0, 37em) minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; column-gap: 3em; row-gap: 1.2em; }
#menu .mm-left { display: flex; flex-direction: column; justify-content: center; gap: .85em; min-height: 0; min-width: 0; }
#menu .mm-right { display: flex; flex-direction: column; gap: .8em; min-height: 0; min-width: 0; }
#menu .mm-keys { grid-column: 1 / -1; }
#menu .mm-logo svg { display: block; width: 100%; height: auto; filter: drop-shadow(0 .35em .6em rgba(0,0,0,.55)); }
#menu .mm-logo.small { width: 62%; }
#menu .mm-go, #menu .go { display: block; }
#menu .mm-play, #menu .mm-start, #menu .mm-retry { display: flex; align-items: center; justify-content: center; gap: .6em; width: 100%; padding: .5em 1em; border: 0; border-radius: .5em;
  background: linear-gradient(180deg, #ffd25a 0%, #ffb627 55%, #f09a14 100%); color: #12151f; font-size: 2.3em; font-weight: 900; letter-spacing: .08em; box-shadow: 0 .14em 0 #a8640a, 0 .5em 1.2em rgba(255,150,20,.28); transition: transform .08s, filter .15s; }
#menu .mm-play:hover:not(:disabled), #menu .mm-start:hover, #menu .mm-retry:hover { filter: brightness(1.08); transform: translateY(-.04em); }
#menu .mm-play:active:not(:disabled), #menu .mm-start:active, #menu .mm-retry:active { transform: translateY(.1em); box-shadow: 0 .04em 0 #a8640a; }
#menu .mm-play:disabled { filter: grayscale(.5) brightness(.8); }
#menu .mm-ico svg { display: block; height: .8em; width: auto; }
#menu .mm-friends, #menu .mm-copy { display: flex; align-items: center; justify-content: center; gap: .6em; width: 100%; padding: .55em 1em; background: var(--plate); color: var(--ink); border: .12em solid var(--rim); border-radius: .5em;
  font-size: 1.45em; font-weight: 800; letter-spacing: .08em; box-shadow: 0 .1em 0 var(--edge); transition: background .15s, transform .08s; }
#menu .mm-friends:hover, #menu .mm-copy:hover { background: linear-gradient(180deg, #2a3350, #141a2b); }
#menu .mm-friends:active, #menu .mm-copy:active { transform: translateY(.08em); }
#menu .mm-friends .mm-ico svg { height: .95em; color: var(--amber); }
/* PRAVILA: a plate with an amber "?" disc; on the front it sits beside IGRAJ SA DRUGARIMA */
#menu .mm-duo { display: flex; gap: .6em; align-items: stretch; }
#menu .mm-duo .mm-friends { flex: 1 1 auto; width: auto; min-width: 0; }
#menu .mm-rules { display: flex; align-items: center; justify-content: center; gap: .5em; flex: none; padding: .55em .9em; background: var(--plate); color: var(--ink); border: .12em solid var(--rim); border-radius: .5em;
  font-size: 1.2em; font-weight: 800; letter-spacing: .08em; box-shadow: 0 .1em 0 var(--edge); transition: background .15s, transform .08s; }
#menu .mm-rules:hover { background: linear-gradient(180deg, #2a3350, #141a2b); } #menu .mm-rules:active { transform: translateY(.08em); }
#menu .mm-q { display: inline-flex; align-items: center; justify-content: center; width: 1.45em; height: 1.45em; border-radius: 50%; background: var(--amber); color: #14110d; font-weight: 900; font-size: .95em; letter-spacing: 0; box-shadow: 0 .08em 0 #8a5a08; }
#menu .mm-rules.wide { width: 100%; font-size: 1.35em; } #menu .mm-rules.lobby { align-self: center; }
#menu .mm-note { padding: .5em .8em; border-left: .22em solid var(--amber); background: rgba(13,17,27,.82); border-radius: .35em; font-size: .9em; font-weight: 600; color: #ffd9a0; line-height: 1.25; }
/* the plates */
#menu .mm-plate { background: rgba(13,17,27,.86); border: .12em solid var(--rim); border-radius: .55em; padding: .85em 1.05em 1em; box-shadow: 0 .14em 0 var(--edge), 0 .8em 1.6em rgba(0,0,0,.35); }
#menu .mm-ptitle { font-size: .8em; letter-spacing: .22em; color: var(--rim); margin-bottom: .7em; }
#menu .mm-fgrid { display: flex; flex-wrap: wrap; gap: .8em 1.3em; }
#menu .mm-field { display: flex; flex-direction: column; gap: .35em; min-width: 0; }
#menu .mm-field > label { font-size: .78em; letter-spacing: .16em; color: var(--dim); }
#menu .mm-field:nth-child(2), #menu .mm-field:nth-child(3), #menu .mm-field:nth-child(4) { }
#menu .mm-fgrid .mm-field:nth-child(3), #menu .mm-fgrid .mm-field:nth-child(4) { flex: 1 1 100%; }
#menu .mm-inline { display: flex; align-items: center; gap: .6em; flex-wrap: wrap; }
#menu .mm-seg { display: inline-flex; width: max-content; max-width: 100%; background: rgba(4,6,13,.75); border: .1em solid rgba(233,165,49,.5); border-radius: .5em; padding: .15em; gap: .15em; }
#menu .mm-seg button { padding: .5em .8em; border: 0; border-radius: .38em; background: transparent; color: #c9d1e4; font-size: .95em; font-weight: 800; letter-spacing: .07em; white-space: nowrap; transition: background .12s, color .12s; }
#menu .mm-seg button:hover { background: rgba(255,255,255,.08); }
#menu .mm-seg button:disabled { opacity: .4; pointer-events: none; }
#menu .mm-fnote { color: var(--dim); font-size: .85em; letter-spacing: .08em; }
#menu .mm-seg button.on { background: var(--amber); color: #12151f; box-shadow: 0 .1em 0 #a8640a; }
#menu .mm-seg.num button { min-width: 2.1em; padding: .5em .5em; text-align: center; }
#menu .mm-target { display: flex; align-items: center; gap: .4em; color: var(--dim); font-size: .85em; letter-spacing: .1em; }
#menu input[type=text], #menu input[type=number] { width: 100%; padding: .5em .7em; background: rgba(4,6,13,.8); color: #fff; border: .1em solid rgba(233,165,49,.5); border-radius: .45em; font: 700 1.05em var(--font); font-stretch: condensed; letter-spacing: .04em; outline: none; }
#menu input[type=number] { width: 5em; padding: .35em .45em; }
#menu input:focus { border-color: var(--amber); box-shadow: 0 0 0 .12em rgba(255,182,39,.3); }
#menu input::placeholder { color: #66708a; }
/* ---- the stage */
#menu .mm-stage { position: relative; flex: 1 1 auto; min-height: 15em; border-radius: .7em; overflow: hidden; }
#menu .mm-spot { position: absolute; inset: 0; background: radial-gradient(ellipse 44% 56% at 50% 60%, rgba(255,214,140,.2), rgba(255,214,140,0) 72%); pointer-events: none; }
#menu .mm-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; -webkit-mask-image: linear-gradient(180deg, #000 82%, transparent 99%); mask-image: linear-gradient(180deg, #000 82%, transparent 99%); }
#menu .mm-fall { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }
#menu .mm-fall .mm-face.big { width: 46%; max-width: 15em; aspect-ratio: 1; border-radius: 50%; }
#menu .mm-stage.live .mm-fall { display: none; }
#menu .mm-who { position: absolute; left: 0; top: 0; padding: .3em .4em; pointer-events: none; text-shadow: 0 .08em .4em rgba(0,0,0,.7); max-width: 55%; }
#menu .mm-who.pop > * { animation: mm-pop .35s ease-out both; }
#menu .mm-who.pop > *:nth-child(2) { animation-delay: .05s; } #menu .mm-who.pop > *:nth-child(3) { animation-delay: .1s; }
@keyframes mm-pop { from { opacity: 0; transform: translateX(-.6em); } to { opacity: 1; transform: none; } }
#menu .mm-wname { font-size: 3.1em; font-weight: 900; line-height: .95; letter-spacing: .04em; text-transform: uppercase; color: #fff; -webkit-text-stroke: .02em rgba(0,0,0,.4); }
#menu .mm-wtag { display: inline-block; margin: .35em 0 .4em; padding: .15em .6em; border-radius: .3em; font-size: .85em; letter-spacing: .16em; text-shadow: none; box-shadow: 0 .1em 0 rgba(0,0,0,.5); }
#menu .mm-wline { font-size: 1.05em; font-weight: 600; line-height: 1.25; color: #e4e8f2; max-width: 22em; letter-spacing: .01em; }
#menu .mm-hint { position: absolute; right: .7em; bottom: .5em; font-size: .78em; letter-spacing: .1em; color: rgba(255,255,255,.55); pointer-events: none; }
#menu .mm-hiddenstage { position: absolute; width: 4px; height: 4px; left: -9px; top: -9px; overflow: hidden; }
/* ---- the twelve portraits */
#menu .mm-roster { display: grid; grid-template-columns: repeat(6, 1fr); gap: .5em; }
#menu .mm-tile { position: relative; display: flex; flex-direction: column; align-items: stretch; padding: 0; border: .14em solid rgba(255,255,255,.16); border-radius: .55em; overflow: hidden; background: #0d111b; text-align: center; transition: transform .12s, border-color .12s, box-shadow .12s; }
#menu .mm-tile:hover:not(:disabled) { transform: translateY(-.15em); border-color: rgba(255,255,255,.5); }
#menu .mm-tile.on { border-color: var(--amber); box-shadow: 0 0 0 .14em rgba(255,182,39,.45), 0 .4em 1em rgba(0,0,0,.5); transform: translateY(-.2em); }
#menu .mm-tile .mm-face { width: 100%; aspect-ratio: 1.2; border-radius: 0; }
#menu .mm-tname { padding: .28em .2em; background: rgba(6,9,17,.9); font-size: .85em; font-weight: 800; letter-spacing: .09em; text-transform: uppercase; color: #fff; }
#menu .mm-tile.on .mm-tname { background: var(--amber); color: #12151f; }
#menu .mm-tile:disabled.taken { filter: grayscale(1) brightness(.55); }
#menu .mm-taken { position: absolute; left: 50%; top: 38%; transform: translate(-50%, -50%) rotate(-10deg); padding: .1em .5em; border: .12em solid #fff; border-radius: .3em; font-size: .78em; letter-spacing: .12em; color: #fff; background: rgba(0,0,0,.55); }
#menu .mm-right.locked .mm-tile:not(.on) { opacity: .5; }
#menu .mm-face { position: relative; display: block; overflow: hidden; background: radial-gradient(ellipse at 50% 30%, var(--c1), var(--c) 55%, var(--c0)); }
#menu .mm-face .mm-ph { position: absolute; inset: 0; transition: opacity .3s; }
#menu .mm-face .mm-ph svg { display: block; width: 100%; height: 100%; fill: rgba(0,0,0,.26); }
#menu .mm-face:not(.ready)::after { content: ""; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgba(255,255,255,.2) 50%, transparent 65%) -100% 0 / 220% 100% no-repeat; animation: mm-shimmer 1.6s ease-in-out infinite; }
@keyframes mm-shimmer { to { background-position: 100% 0; } }
#menu .mm-face img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 30%; user-select: none; -webkit-user-drag: none; opacity: 0; transition: opacity .3s; }
#menu .mm-face.ready img { opacity: 1; }
#menu .mm-face.ready .mm-ph { opacity: 0; }
/* ---- the keys */
#menu .mm-keys { background: rgba(13,17,27,.82); border: .1em solid rgba(233,165,49,.55); border-radius: .5em; padding: .55em .9em .6em; display: grid; grid-template-columns: auto 1fr; column-gap: 1em; row-gap: .3em; align-items: center; }
#menu .mm-ktitle { grid-row: 1 / span 2; font-size: .8em; letter-spacing: .24em; color: var(--rim); writing-mode: horizontal-tb; }
#menu .mm-krow { display: flex; flex-wrap: wrap; gap: .3em 1.3em; align-items: center; font-size: .86em; }
#menu .mm-k { display: inline-flex; align-items: center; gap: .4em; white-space: nowrap; }
#menu .mm-k b { letter-spacing: .07em; font-weight: 800; }
#menu .mm-k i { font-style: normal; font-weight: 600; color: var(--dim); letter-spacing: .02em; }
#menu kbd { display: inline-flex; align-items: center; justify-content: center; min-width: 1.5em; height: 1.5em; padding: 0 .4em; border-radius: .3em; background: #f4f1ea; color: #0d111b; font: 900 .9em var(--font); font-stretch: condensed; box-shadow: 0 .12em 0 #8d8678; }
#menu .mm-krow.mouse { font-size: .82em; color: #c3cadb; font-weight: 600; }
#menu .mm-mlab { color: var(--rim); letter-spacing: .16em; font-weight: 800; }
#menu .mm-m::before { content: ""; display: inline-block; width: .3em; height: .3em; margin-right: .55em; background: var(--rim); border-radius: 50%; vertical-align: .12em; }
/* ---- the friend: the invitation, the rules, the form */
#menu .mm-invite { font-size: 2.2em; font-weight: 900; line-height: 1.05; letter-spacing: .03em; text-transform: uppercase; text-shadow: 0 .06em .3em rgba(0,0,0,.6); }
#menu .mm-host { color: var(--amber); }
#menu .mm-sub { font-size: 1.05em; font-weight: 600; color: #d3d9e8; letter-spacing: .02em; }
#menu .mm-chips { display: flex; flex-wrap: wrap; gap: .4em; margin-bottom: .8em; }
#menu .mm-chip { display: inline-flex; align-items: baseline; gap: .5em; padding: .28em .7em; background: rgba(255,255,255,.07); border-radius: .35em; font-size: .9em; }
#menu .mm-chip i { font-style: normal; color: var(--dim); letter-spacing: .12em; font-size: .85em; }
#menu .mm-chip b { letter-spacing: .06em; }
#menu .mm-jform { display: flex; flex-direction: column; gap: .7em; }
#menu .mm-enter { font-size: 2em; }
#menu .mm-waiting { margin-bottom: .8em; }
#menu .mm-wtitle { font-size: 1.15em; letter-spacing: .1em; color: var(--amber); }
#menu .mm-dots { height: .35em; margin-top: .5em; border-radius: 9em; background: linear-gradient(90deg, transparent 0, var(--amber) 50%, transparent 100%) 0 0 / 40% 100% no-repeat, rgba(255,255,255,.12); animation: mm-slide 1.3s ease-in-out infinite; }
@keyframes mm-slide { from { background-position: -40% 0, 0 0; } to { background-position: 140% 0, 0 0; } }
/* ---- seats */
#menu .mm-seats { display: grid; grid-template-columns: repeat(var(--n, 4), minmax(0, 1fr)); max-width: calc(var(--n, 4) * 13em); gap: .6em; }
#menu .mm-lonely { color: var(--amber); animation: mm-pulse 1.4s ease-in-out infinite; }
#menu .mm-seat { position: relative; display: flex; flex-direction: column; align-items: stretch; background: rgba(255,255,255,.05); border: .12em solid rgba(255,255,255,.14); border-radius: .5em; overflow: hidden; border-top: .3em solid var(--c); }
#menu .mm-seat.human { background: rgba(255,182,39,.1); border-color: rgba(255,182,39,.5); border-top-color: var(--c); }
#menu .mm-seat.fresh { animation: mm-fresh .6s cubic-bezier(.2,1.6,.4,1) both; }
@keyframes mm-fresh { from { transform: scale(.7); opacity: 0; } to { transform: none; opacity: 1; } }
#menu .mm-seat .seatface { width: 100%; aspect-ratio: 1.3; }
#menu .mm-sname { display: flex; align-items: center; gap: .45em; padding: .4em .55em 0; font-size: 1em; font-weight: 900; letter-spacing: .05em; text-transform: uppercase; white-space: nowrap; }
#menu .mm-sname .nm { overflow: hidden; text-overflow: ellipsis; }
#menu .mm-sname .dot { flex: none; width: .7em; height: .7em; border-radius: 50%; background: var(--c); border: .1em solid rgba(255,255,255,.85); }
#menu .mm-ssub { padding: .05em .55em .5em 1.7em; font-size: .78em; font-weight: 600; color: var(--dim); letter-spacing: .08em; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-height: 1.3em; }
#menu .mm-role { position: absolute; right: .35em; top: .35em; padding: .12em .5em; border-radius: .3em; font-size: .72em; letter-spacing: .14em; background: rgba(6,9,17,.85); color: #fff; }
#menu .mm-role.ti { background: var(--amber); color: #12151f; } #menu .mm-role.drugar { background: #3fae5a; color: #06150b; } #menu .mm-role.domaćin { background: #e9eefc; color: #12151f; } #menu .mm-role.bot { color: var(--dim); }
/* ---- the lobby, the waits and the errors */
#menu .mm-lobby, #menu .mm-center { display: flex; flex-direction: column; align-items: center; gap: 1.2em; }
#menu .mm-lobby > *, #menu .mm-center > * { flex: none; }
#menu .mm-lobby > :first-child, #menu .mm-center > :first-child { margin-top: auto; }
#menu .mm-lobby > :last-child, #menu .mm-center > :last-child { margin-bottom: auto; }
#menu .mm-lobby .mm-lhead .mm-logo { width: 22em; margin: 0 auto; }
#menu .mm-lcard { width: min(52em, 100%); display: flex; flex-direction: column; gap: .75em; padding: 1.2em 1.4em 1.3em; }
#menu .mm-lab { font-size: .8em; letter-spacing: .2em; color: var(--dim); }
#menu .mm-lab.seatslab { margin-top: .3em; }
#menu .mm-link { display: flex; gap: .6em; align-items: stretch; }
#menu .mm-link input { flex: 1; min-width: 0; font: 700 1.05em ui-monospace, "Cascadia Mono", Consolas, monospace; letter-spacing: 0; padding: .45em .7em; color: var(--amber); }
#menu .mm-copy { width: auto; flex: none; font-size: 1.3em; padding: .4em 1em; }
#menu .mm-copy.done { background: #2f7a45; border-color: #6fd08c; }
#menu .mm-lnote { font-size: .95em; font-weight: 600; color: #cfd6e6; letter-spacing: .01em; }
#menu .mm-lnote.small { font-size: .8em; color: var(--dim); }
#menu .mm-start { font-size: 2.4em; margin-top: .1em; }
#menu .mm-wait { font-size: 1.2em; letter-spacing: .08em; color: var(--amber); }
#menu .mm-wait.big { font-size: 1.8em; margin-top: .6em; animation: mm-pulse 1.4s ease-in-out infinite; }
@keyframes mm-pulse { 50% { opacity: .45; } }
#menu .mm-center .mm-logo { width: 30em; max-width: 90%; }
#menu .mm-ecard { width: min(40em, 100%); padding: 1.1em 1.3em 1.3em; display: flex; flex-direction: column; gap: .9em; }
#menu .mm-err { display: flex; gap: .8em; align-items: flex-start; padding: .2em 0 .2em; }
#menu .mm-eico svg { display: block; width: 3em; height: 3em; flex: none; }
#menu .mm-etitle { font-size: 1.8em; font-weight: 900; letter-spacing: .06em; color: #ff8a80; }
#menu .mm-etext { margin-top: .3em; font-size: 1.2em; font-weight: 600; line-height: 1.3; color: #dde2ee; letter-spacing: .01em; }
#menu .mm-retry { font-size: 1.7em; }

/* ---- 17 Dec polish B: the menu moves. The logo bobs, IGRAJ has a shine that sweeps across it now and then, the portraits
   drop in one after another and wobble under the mouse, the stage's light breathes; and the tune's switch. */
#menu .mm-logo { animation: mmBob 4.6s ease-in-out infinite; transform-origin: 50% 70%; }
@keyframes mmBob { 0%, 100% { transform: translateY(0) rotate(0); } 50% { transform: translateY(-.3em) rotate(-.7deg); } }
#menu .mm-play, #menu .mm-start { position: relative; overflow: hidden; }
#menu .mm-play::after, #menu .mm-start::after { content: ''; position: absolute; top: -10%; bottom: -10%; left: -45%; width: 26%; transform: skewX(-22deg); pointer-events: none;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,.6), transparent); animation: mmShine 3.6s ease-in-out 1s infinite; }
@keyframes mmShine { 0%, 60% { left: -45%; } 100% { left: 150%; } }
#menu .mm-tile { animation: mmTileIn .45s cubic-bezier(.2,1.4,.4,1) backwards; }
#menu .mm-tile:nth-child(1) { animation-delay: .05s; } #menu .mm-tile:nth-child(2) { animation-delay: .09s; } #menu .mm-tile:nth-child(3) { animation-delay: .13s; }
#menu .mm-tile:nth-child(4) { animation-delay: .17s; } #menu .mm-tile:nth-child(5) { animation-delay: .21s; } #menu .mm-tile:nth-child(6) { animation-delay: .25s; }
#menu .mm-tile:nth-child(7) { animation-delay: .29s; } #menu .mm-tile:nth-child(8) { animation-delay: .33s; } #menu .mm-tile:nth-child(9) { animation-delay: .37s; }
#menu .mm-tile:nth-child(10) { animation-delay: .41s; } #menu .mm-tile:nth-child(11) { animation-delay: .45s; } #menu .mm-tile:nth-child(12) { animation-delay: .49s; }
@keyframes mmTileIn { from { transform: translateY(1.4em) scale(.85); opacity: 0; } to { transform: none; opacity: 1; } }
#menu .mm-tile:hover:not(:disabled) { transform: translateY(-.28em) rotate(-1.4deg) scale(1.04); box-shadow: 0 .5em .9em rgba(0,0,0,.45); z-index: 2; }
#menu .mm-tile:active:not(:disabled) { transform: translateY(0) scale(.96); }
#menu .mm-spot { animation: mmSpot 5s ease-in-out infinite; }
@keyframes mmSpot { 0%, 100% { opacity: .75; } 50% { opacity: 1; } }
#menu .mm-seg button { transition: background .12s, transform .1s; } #menu .mm-seg button:active { transform: scale(.94); }
#menu .mm-music { position: absolute; top: 1.1em; right: 1.4em; z-index: 3; display: flex; align-items: center; gap: .5em; padding: .35em .8em; border-radius: .4em; border: .12em solid var(--rim); background: var(--plate); color: var(--ink);
  font-size: .9em; letter-spacing: .1em; box-shadow: 0 .14em 0 var(--edge); transition: transform .12s, filter .12s; }
#menu .mm-music svg { width: 1.1em; height: 1.1em; color: var(--amber); } #menu .mm-music:hover { filter: brightness(1.25); transform: translateY(-.06em); }
#menu .mm-music.off { opacity: .65; } #menu .mm-music.off svg { color: #7c869c; }
/* ---- the radio (the snap round): one plate, the display (RADIO, the station, six volume steps) over the five buttons */
#menu .mm-radio { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: .5em .9em; padding: .6em .9em .65em; }
#menu .mm-rdisp { display: flex; align-items: center; gap: .6em; min-width: 0; padding: .35em .6em; border-radius: .35em; background: #120d06; border: .1em solid #3a2a12; box-shadow: inset 0 .1em .4em rgba(0,0,0,.7); }
#menu .mm-rtag { flex: none; font-size: .72em; letter-spacing: .22em; color: var(--rim); }
#menu .mm-rname { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 800 1.05em ui-monospace, "Cascadia Mono", Consolas, monospace; letter-spacing: .02em; color: #6b4a1c; }
#menu .mm-radio.on .mm-rname { color: #ffcf6a; text-shadow: 0 0 .5em rgba(255,180,60,.55); }
#menu .mm-radio.none .mm-rname { color: #ff6a48; text-shadow: 0 0 .5em rgba(255,90,56,.5); }
#menu .mm-rvol { flex: none; display: inline-flex; align-items: flex-end; gap: .14em; height: 1em; }
#menu .mm-rvol i { display: block; width: .26em; background: #3a2a12; border-radius: .06em; }
#menu .mm-rvol i:nth-child(1) { height: 30%; } #menu .mm-rvol i:nth-child(2) { height: 44%; } #menu .mm-rvol i:nth-child(3) { height: 58%; }
#menu .mm-rvol i:nth-child(4) { height: 72%; } #menu .mm-rvol i:nth-child(5) { height: 86%; } #menu .mm-rvol i:nth-child(6) { height: 100%; }
#menu .mm-rvol i.lit { background: #ffcf6a; box-shadow: 0 0 .3em rgba(255,180,60,.6); }
#menu .mm-rpad { display: grid; grid-template-columns: repeat(6, 1.05em); gap: .3em; font-size: 1.15em; }
#menu .mm-rb { grid-column: span 2; height: 1.6em; padding: 0; border: 0; border-radius: .3em; background: linear-gradient(180deg, #3a3530, #221f1b); color: #e9e2d2; font-weight: 900; line-height: 1; box-shadow: 0 .12em 0 #0b0a08; transition: transform .06s, filter .12s; }
#menu .mm-rb.prev, #menu .mm-rb.next { grid-column: span 3; font-size: .8em; height: 2em; letter-spacing: -.08em; }
#menu .mm-rb.pow { background: linear-gradient(180deg, #d8372a, #9c1c14); color: #fff; }
#menu .mm-radio.on .mm-rb.pow { box-shadow: 0 .12em 0 #0b0a08, 0 0 .6em rgba(255,80,40,.6); }
#menu .mm-rb:hover { filter: brightness(1.25); } #menu .mm-rb:active { transform: translateY(.1em); box-shadow: 0 .03em 0 #0b0a08; }
#menu .mm-rnote { grid-column: 1 / -1; font-size: .8em; font-weight: 600; color: #ffd9a0; line-height: 1.25; letter-spacing: .01em; }
#menu .mm-rnote a { color: var(--amber); word-break: break-all; }
@media (max-width: 760px) { #menu .mm-music { top: .5em; right: .6em; padding: .3em .5em; } #menu .mm-music span { display: none; } }
@media (prefers-reduced-motion: reduce) { #menu .mm-logo, #menu .mm-spot, #menu .mm-play::after, #menu .mm-start::after, #menu .mm-tile { animation: none; } }
/* ---- a narrower window: four portraits to a row */
@media (max-width: 1000px) {
  #menu .mm-screen { padding: 2em 2.2em 1.4em; }
  #menu .mm-front { grid-template-columns: minmax(0, 32em) minmax(0, 1fr); column-gap: 2em; }
  #menu .mm-wname { font-size: 2.5em; }
  #menu .mm-wline { font-size: .95em; }
}
@media (max-width: 860px) {
  #menu .mm-roster { grid-template-columns: repeat(4, 1fr); }
}
/* a narrow or a short window: one column that scrolls, nothing squeezed over anything */
@media (max-width: 760px), (max-height: 560px) {
  #menu .mm-front { display: flex; flex-direction: column; gap: 1.2em; }
  #menu .mm-front > * { flex: none; }
  #menu .mm-left { justify-content: flex-start; }
  #menu .mm-stage { flex: none; height: 24em; min-height: 0; }
  #menu .mm-logo.small { width: 70%; }
}
`;
