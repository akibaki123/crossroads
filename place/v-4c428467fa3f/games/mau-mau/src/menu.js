// Mau Mau's menus: the front screen, the host's lobby, and what a friend sees when he opens the link (connecting,
// the invitation, waiting for the host, errors). All of it is drawn here; main.js only says when and what to do
// (createMenu({...}) in main.js, then M.front(), M.lobby(), M.join() ...).
//
// THE LOOK (the looks round, 22 Dec): old matchbox labels, the same inks, frames and lettering as the in-game HUD (etiketa.js, lettering.js): the title
// is a label with the house cat looking over it, the person he picked sits on a giant matchbox in the light of the place he picked (the place itself
// is behind the whole screen, main.js menuScene), the twelve are a collector's row of small labels, IGRAJ strikes a match under the mouse.
// Everything is sized from one unit (--u, from the window's height and width), so it reads the same at 1280x720, 1920x1080 and a narrow 900x700 window.
//
// The character stage is src/view/preview.js: its own small renderer, made when the menu opens (if the 3D table
// loaded at all), freed the moment the menu closes (the #menu element getting `off` is what this watches).
// Without 3D (?plain, no WebGL) the stage shows the character as a colour badge and everything else works.

import * as K from './keys.js'; // the keys as they are now, for the footer
import { SYSTEM } from './mouse-map.js';
import { CAST } from './view/cast.js';
import { PLACE_IDS, placeOf, cleanPlace } from './places.js'; // (the room round) MESTO: where the table stands
import { installEtiketa } from './etiketa.js';
import { createMenuSound } from './menu-sound.js';
import { t as tr, onLang, getLang, setLang, pick as pickLang } from './i18n.js'; // the interface's one language (his 18 Dec 03:05): every text made with el() goes through it

// ---- what is said on screen: the twelve have their English names (cast.js); what each is like, [Serbian, English]
const WHO = {
  zoki: [['KRATAK FITILJ', 'Tresne kartu, prostreli te pogledom i puši se kad gubi.'], ['SHORT FUSE', 'Slams cards down, glares, and steams when he loses.']],
  mica: [['BEZ MILOSTI', 'Mali osmeh, pa kikot zabačene glave.'], ['RUTHLESS', 'A tiny smile, then a cackle with her head thrown back.']],
  gaga: [['FRAJER', 'Puca iz prstiju, zavali se, ruka preko stolice.'], ['COCKY', 'Finger guns, leans back, arm over the chair.']],
  baja: [['TEŠKAŠ', 'Spore ruke, smeje se bez glasa. Vuče igru do jutra.'], ['HEAVY', 'Slow hands, silent wheeze. The staller.']],
  cica: [['UREDNA', 'Kartu poravna pod konac. Tapše polako, jedna obrva gore.'], ['NEAT', 'Places cards square. Slow clap, one raised brow.']],
  laki: [['NERVČIK', 'Brz, kikoće se i zabrlja. Zaboravi otvorenog keca.'], ['TWITCHY', 'Fast, giggly and sloppy. Leaves an ace open.']],
  profa: [['CEPIDLAKA', 'Broji tvoje karte naglas, prstom.'], ['PEDANT', 'Counts your cards out loud, with a finger.']],
  kum: [['GLASAN', 'Lupa o sto, smeje se iz stomaka, grli vazduh.'], ['LOUD', 'Bangs the table, belly laugh, hugs the air.']],
  seka: [['LEDENA', 'Žvaće žvaku. Snima te dok vučeš karte.'], ['DEADPAN', 'Chews gum. Films you when you eat cards.']],
  deda: [['POSPAN', 'Zaspi dok razmišljaš. Probudi se i smeje sa zakašnjenjem.'], ['SLEEPY', 'Dozes off while you stall. Wakes up and laughs late.']],
  zile: [['METALAC', 'Klima glavom dok se sedmice slažu. Rogovi za pobedu.'], ['METAL', 'Headbangs as the sevens stack. Devil horns for a win.']],
  sef: [['DRAMA', 'Poljubac prstima za dobar potez, ruke na glavu za loš.'], ['DRAMATIC', "Chef's kiss for a good play, hands on head for a bad one."]],
};
const ERRORS = {
  network: ['NEMA VEZE', 'Ne mogu da stignem do servera za povezivanje. Proveri internet i probaj ponovo.'],
  gone: ['STO VIŠE NIJE OTVOREN', 'Domaćin je zatvorio sto ili je link istekao. Traži od njega novi link.'],
  timeout: ['DOMAĆIN NE ODGOVARA', 'Domaćin se nije javio na vreme. Proveri da li je još za stolom i probaj ponovo.'],
  full: ['STO JE PUN', 'Nema slobodnog mesta za još jednog igrača. Probaj ponovo ako neko izađe.'],
  closed: ['DOMAĆIN JE OTIŠAO', 'Sto je zatvoren. Traži novi link da bi opet igrali.'],
  version: ['DRUGA VERZIJA IGRE', 'Domaćin i ti imate različite verzije stranice. Neka oboje osveže stranicu, pa probaj ponovo.'],
  chair: ['TVOJE MESTO IGRA BOT', 'Domaćin ga je dao botu dok te nije bilo. Možeš odmah nazad.'],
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

// ---- the title: a matchbox label. MAU MAU painted across a sunburst, each letter a little off its line; the house cat (mau!) hangs over the top edge
// with four cards in its paw, its eyes on the mouse (logoBox moves .mm-pup), blinking now and then; the small print is a box's small print
function logo() {
  const L = [['M', 78, 4, -5], ['A', 172, -5, 3], ['U', 257, 1, -2], ['M', 379, -4, 4], ['A', 473, 5, -4], ['U', 557, -1, 5]];
  const word = (dx, dy, extra) => L.map(([ch, x, y, r]) => `<text x="${x + dx}" y="${214 + y + dy}" transform="rotate(${r} ${x} ${175 + y})" ${extra}>${ch}</text>`).join('');
  const notch = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 0 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 0 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 0 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 0 ${x + r} ${y}Z`;
  let rays = ''; for (let i = 0; i < 26; i++) { const q = (k) => { const t = k / 26 * Math.PI * 2; return `${(318 + 420 * Math.cos(t)).toFixed(1)} ${(168 + 420 * Math.sin(t)).toFixed(1)}`; }; rays += `M318 168L${q(i)}L${q(i + 0.5)}Z`; }
  const card = (x, y, rot, ch, col) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-17" y="-44" width="34" height="48" rx="4" fill="#fffaf0" stroke="#21130c" stroke-width="3"/><text x="0" y="-11" font-size="27" text-anchor="middle" fill="${col}">${ch}</text></g>`;
  const cat = `<g class="mm-cat"><g transform="translate(424 76)">${card(-20, -18, -30, '♠', '#21130c')}${card(-6, -25, -10, '♥', '#cf2a1c')}${card(9, -25, 10, '♣', '#21130c')}${card(23, -18, 30, '♦', '#cf2a1c')}</g>
    <path d="M250 84C246 52 250 30 247 6C246 -3 254 -4 259 3L281 27C300 20 336 20 355 27L377 3C382 -4 390 -3 389 6C386 30 390 52 386 84Z" fill="#21130c" stroke="#f9eed5" stroke-width="4" stroke-linejoin="round"/>
    <path d="M255 12L272 31L257 41ZM381 12L364 31L379 41Z" fill="#c4553f"/>
    <g class="mm-eyes"><ellipse cx="291" cy="50" rx="19" ry="17" fill="#f5b52a"/><ellipse cx="345" cy="50" rx="19" ry="17" fill="#f5b52a"/><g class="mm-pup"><ellipse cx="291" cy="51" rx="5.5" ry="13" fill="#21130c"/><ellipse cx="345" cy="51" rx="5.5" ry="13" fill="#21130c"/></g><path d="M268 38C280 30 300 36 314 48L314 28L268 24ZM368 38C356 30 336 36 322 48L322 28L368 24Z" fill="#21130c"/></g>
    <path d="M309 64H327L318 74Z" fill="#e58f7a"/><path d="M318 74V79M318 79C313 86 305 86 301 81M318 79C323 86 331 86 335 81" stroke="#f9eed5" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M276 66L238 60M276 73L240 77M360 66L398 60M360 73L396 77" stroke="#f9eed5" stroke-width="2.5" stroke-linecap="round"/></g>`;
  const paw = (x) => `<g transform="translate(${x} 88)"><path d="M-25 13C-28 -10 -18 -20 0 -20S28 -10 25 13C24 22 -24 22 -25 13Z" fill="#21130c" stroke="#f9eed5" stroke-width="4"/><path d="M-8 6V17M8 6V17" stroke="#f9eed5" stroke-width="3.5" stroke-linecap="round"/></g>`;
  return `<svg viewBox="-4 -14 644 296" role="img" aria-label="MAU MAU" xmlns="http://www.w3.org/2000/svg" style="font-family:var(--font);font-weight:900">
    <defs><clipPath id="mmlb"><path d="${notch(4, 78, 628, 192, 22)}"/></clipPath></defs>
    ${cat}
    <path d="${notch(4, 88, 628, 192, 22)}" fill="#21130c"/><path d="${notch(4, 78, 628, 192, 22)}" fill="#cf2a1c"/>
    <g clip-path="url(#mmlb)"><path d="${rays}" fill="#b81f14"/><path d="M0 232H640V272H0Z" fill="#234c94"/><path d="M0 230H640" stroke="#f9eed5" stroke-width="4"/></g>
    <path d="${notch(4, 78, 628, 192, 22)}" fill="none" stroke="#21130c" stroke-width="7"/><path d="${notch(15, 89, 606, 170, 22)}" fill="none" stroke="#ffdf9a" stroke-width="3.5"/>
    <g font-size="150" text-anchor="middle" transform="translate(0 6)"><g>${word(6, 9, 'fill="#21130c" stroke="#21130c" stroke-width="20" stroke-linejoin="round"')}</g><g>${word(0, 0, 'fill="#21130c" stroke="#21130c" stroke-width="16" stroke-linejoin="round"')}</g><g>${word(0, 0, 'fill="#fff3d2"')}</g></g>
    ${paw(262)}${paw(414)}
    <text x="318" y="255" font-size="21" text-anchor="middle" fill="#fff3d2" letter-spacing="3">${tr('KARTE ZA SVAĐU · 160 KOM.')}</text>
  </svg>`;
}
const MATCH = '<svg class="mm-mt" viewBox="0 0 64 40" aria-hidden="true"><rect x="2" y="24" width="44" height="7" rx="1.5" fill="#f0cf94" stroke="#21130c" stroke-width="3"/><ellipse cx="49" cy="27.5" rx="9" ry="7.5" fill="#cf2a1c" stroke="#21130c" stroke-width="3"/><g class="fl"><path d="M50 0C52 9 62 13 62 24a11 11 0 0 1-22 0C40 16 46 14 46 8c2 1 3 3 3 5 2-3 2-8 1-13z" fill="#ff6a1c" stroke="#21130c" stroke-width="2.5"/><path d="M51 15c1 4 5 5 5 9a5 6 0 0 1-10 0c0-3 4-5 5-9z" fill="#ffe27a"/></g></svg>';

const SIL = '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice"><circle cx="50" cy="40" r="19"/><path d="M10 100c0-25 17-34 40-34s40 9 40 34z"/></svg>';
const ICON = {
  play: MATCH,
  friends: '<svg viewBox="0 0 28 24"><circle cx="9" cy="8" r="4.2" fill="currentColor"/><path d="M1 21c0-5 3.6-8 8-8s8 3 8 8z" fill="currentColor"/><circle cx="20" cy="9" r="3.4" fill="currentColor" opacity=".7"/><path d="M17.5 14.2c4-.8 9 1.4 9 6.8h-7.5c0-2.8-.6-5-1.5-6.8z" fill="currentColor" opacity=".7"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="13" rx="2.4" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16 5.5V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  note: '<svg viewBox="0 0 20 24"><path d="M7 18V4l11-2v14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="4.6" cy="18.6" rx="3.4" ry="2.8" fill="currentColor"/><ellipse cx="15.6" cy="16.6" rx="3.4" ry="2.8" fill="currentColor"/></svg>',
  warn: '<svg viewBox="0 0 24 24"><path d="M12 2.5l10.5 18.5h-21z" fill="#e2483f" stroke="#0d111b" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 9v5.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="17.4" r="1.5" fill="#fff"/></svg>',
};

// ---------------------------------------------------------------------------------------------
export function createMenu(ctx) {
  const { root, settings, save } = ctx;
  installEtiketa(); injectStyles();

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
  let pv = null, pvLoading = false, pvDead = false, stageHost = null, facesStarted = false, wantCast = settings.cast, wantPlace = cleanPlace(settings.place);
  async function wakeStage() {
    if (pv || pvLoading || pvDead || ctx.plain || !ctx.has3d()) return;
    pvLoading = true;
    try {
      const mod = await import('./view/preview.js');
      if (root.classList.contains('off')) { pvLoading = false; return; }
      // the screen that asked may have been replaced while the module loaded: take the one showing now, or a hidden one
      if (!stageHost || !stageHost.isConnected) { const holder = el('div', 'mm-hiddenstage'); root.append(holder); stageHost = holder; }
      const canvas = el('canvas', 'mm-canvas'); stageHost.prepend(canvas);
      pv = mod.createPreview(canvas, { cast: wantCast, place: wantPlace });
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
    const b = el('button', 'mm-music lb'); b.type = 'button'; b.setAttribute('aria-label', tr('MUZIKA'));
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
    // the top right corner of every screen, a friend's too: the language (one setting for every text; the screen is drawn again in it) and the tune
    const top = el('div', 'mm-top'), lg = seg([['sr', 'SRPSKI'], ['en', 'ENGLISH']], () => getLang(), (v) => setLang(v)); lg.setAttribute('aria-label', tr('JEZIK')); top.append(lg, musicButton());
    root.append(el('div', 'mm-bg'), scr, top);
    return scr;
  }
  function logoBox(small) {
    const b = el('div', 'mm-logo' + (small ? ' small' : '')); b.innerHTML = logo();
    const pup = b.querySelector('.mm-pup'); let q = 0; // the cat's eyes follow the mouse (moved at most once a frame, only when the mouse moves)
    const see = (e) => { if (!b.isConnected) { window.removeEventListener('pointermove', see); return; } if (q) return; q = requestAnimationFrame(() => { q = 0; const r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width * 0.5), dy = e.clientY - (r.top + r.height * 0.2), m = Math.hypot(dx, dy) || 1, k = Math.min(1, m / 160); pup.setAttribute('transform', `translate(${(dx / m * 11 * k).toFixed(1)} ${(dy / m * 5 * k).toFixed(1)})`); }); };
    window.addEventListener('pointermove', see); return b;
  }
  function bigButton(cls, text, icon) { const b = el('button', cls + ' lb'); b.type = 'button'; if (icon) { const i = el('span', 'mm-ico'); i.innerHTML = icon; b.append(i); } b.append(el('span', 'mm-btx', text)); return b; }
  // PRAVILA: the rules screen (src/rules.js, opened by main.js); the same button on the front, the friend's and the host's screens
  function rulesButton(cls = '') {
    const b = el('button', 'mm-rules lb ' + cls); b.type = 'button'; b.setAttribute('aria-label', tr('Pravila igre'));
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
    const spot = el('div', 'mm-spot'), fall = el('div', 'mm-fall'), who = el('div', 'mm-who lb'), hint = el('div', 'mm-hint', 'prevuci da ga okreneš · klik = slavlje');
    stage.append(spot, fall, who, hint);
    const roster = el('div', 'cast mm-roster');
    const tiles = new Map();
    const paint = () => {
      const id = settings.cast, c = BY_ID[id] || CAST[0], w = pickLang(WHO[id] || [['', ''], ['', '']]);
      who.innerHTML = '';
      const nm = el('div', 'mm-wname', c.name), tag = el('div', 'mm-wtag', w[0]); tag.style.background = c.color; tag.style.color = lum(c.color) > 0.55 ? '#10131c' : '#fff';
      who.append(nm, tag, el('div', 'mm-wline', w[1]));
      who.classList.remove('pop'); void who.offsetWidth; who.classList.add('pop');
      fall.innerHTML = ''; fall.append(face(id, 'big'));
      for (const [k, b] of tiles) { b.classList.toggle('on', k === id); b.setAttribute('aria-pressed', String(k === id)); }
    };
    for (const c of CAST) {
      const b = el('button', 'mm-tile lb'); b.type = 'button'; b.dataset.cast = c.id; b.setAttribute('aria-label', c.name);
      b.append(face(c.id), el('span', 'mm-tname', c.name));
      if (taken.has(c.id) || locked) b.disabled = true;
      if (taken.has(c.id)) { b.classList.add('taken'); b.append(el('span', 'mm-taken', 'ZAUZET')); }
      b.addEventListener('click', () => {
        if (b.disabled) return;
        settings.cast = c.id; wantCast = c.id; save(settings); paint();
        if (pv) pv.setCast(c.id);
      });
      b.style.setProperty('--i', tiles.size); tiles.set(c.id, b); roster.append(b);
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
    for (const id of ['last', 'nisi', 'dalje', 'aplauz', 'smeh', 'uvreda', 'znak', 'spusti']) { // (as they lie on the keyboard: the game's row, the fooling's row)
      const a = K.ACTIONS.find((x) => x.id === id);
      const it = el('span', 'mm-k'); it.append(el('kbd', null, K.labelOf(id)), el('b', null, a.name)); if (a.note) it.append(el('i', null, a.note)); row.append(it);
    }
    const mouse = el('div', 'mm-krow mouse');
    for (const t of ['MIŠ', 'prevuci kartu na gomilu', 'klik na špil: vučeš', 'miš na igraču: njemu ide', ...SYSTEM.map((l) => l[0]), 'sve ostalo: TAB za stolom']) {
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

    const set = el('div', 'mm-plate mm-settings lb');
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
    grid.append(field('MESTO', seg(PLACE_IDS.map((id) => [id, placeOf(id).label]), () => cleanPlace(settings.place), (v) => { settings.place = v; wantPlace = cleanPlace(v); if (pv && pv.setPlace) pv.setPlace(wantPlace); if (ctx.onPlace) ctx.onPlace(); }))); // (the room round: the stadium or the living room; the table is built in it)
    grid.append(field('BROJ IGRAČA', seg([2, 3, 4, 5, 6].map((n) => [n, String(n)]), () => Number(settings.seats), (v) => { settings.seats = v; })));
    grid.append(field('IME', nameInput('Tvoje ime (za drugare)')));
    if (ctx.quality && ctx.quality.get() != null) grid.append(field('KVALITET', seg(ctx.quality.levels, ctx.quality.get, ctx.quality.set))); // (how much the picture draws: src/quality.js)
    // the frame's picture (the room round): his own pictures for the frame on the living room's wall, kept in this browser; the last one is the default
    { const row = el('div', 'mm-inline'), info = el('span', 'mm-fnote'), add = el('button', null, 'DODAJ SLIKU'), del = el('button', null, 'OBRIŠI');
      add.type = 'button'; del.type = 'button';
      // which frame (the walls round: the one beside the TV, or the second one over the PC, each with its own pictures)
      let which = 'S'; const pickS = el('button', 'on', 'KOD TV-A'), pickN = el('button', null, 'IZNAD RAČUNARA'); pickS.type = 'button'; pickN.type = 'button';
      const sync = () => { const f = ctx.frameInfo ? ctx.frameInfo() : { n: 0, max: 10, on: 0 }; info.textContent = (f.on === 0 ? tr(f.dflt || 'PORTRET') : tr('TVOJA SLIKA') + ' ' + f.on) + ' · ' + f.n + '/' + f.max; del.disabled = f.on === 0; pickS.classList.toggle('on', which === 'S'); pickN.classList.toggle('on', which === 'N'); };
      const choose = (w) => { which = w; if (ctx.onFramePick) ctx.onFramePick(w); sync(); };
      pickS.addEventListener('click', () => choose('S')); pickN.addEventListener('click', () => choose('N'));
      add.addEventListener('click', () => { if (ctx.onAddPicture) ctx.onAddPicture(sync); }); del.addEventListener('click', () => { if (ctx.onRemovePicture) ctx.onRemovePicture(sync); });
      const which2 = el('div', 'mm-seg'); which2.append(pickS, pickN);
      const box = el('div', 'mm-seg'); box.append(add, del); row.append(which2, box, info); if (ctx.onFramePick) ctx.onFramePick('S'); sync(); const f = field('SLIKA U RAMU', row); f.classList.add('wide'); grid.append(f); }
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
      const role = S.you || S.seat === youSeat ? 'TI' : S.host ? 'DOMAĆIN' : S.friend || S.human ? 'DRUGAR' : S.gone ? 'ČEKAMO GA' : 'BOT';
      const key = `${S.seat}:${S.cast}:${role}:${S.name}`; keys.push(key);
      const card = el('div', 'mm-seat lb ' + (role === 'BOT' ? 'bot' : 'human')); card.style.setProperty('--c', c.color);
      if (lastKeys && !lastKeys.split('|').includes(key) && role !== 'BOT') card.classList.add('fresh');
      const nm = el('div', 'mm-sname'); nm.append(el('span', 'nm', S.name || c.name));
      card.append(face(S.cast, 'seatface'), nm, el('div', 'mm-ssub', (S.name && S.name !== c.name) ? c.name : '\u00a0'), el('div', 'mm-role ' + role.toLowerCase().replace(/ .*/, ''), role));
      wrap.append(card);
    }
    lastKeys = keys.join('|');
    return wrap;
  }

  // THE HOST'S LOBBY
  let copied = ''; // (the link that is on his clipboard already: IGRAJ SA DRUGARIMA is one press, the link copies itself the moment it exists)
  function lobby({ link, seats, wait, error, onCopy, onStart, onRetry }) {
    const scr = screen('mm-lobby');
    const head = el('div', 'mm-lhead'); head.append(logoBox(true)); scr.append(head);
    const card = el('div', 'mm-plate mm-lcard lb');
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
      const say = el('div', 'mm-lnote', 'Drugari samo otvore link i uđu: ništa ne instaliraju.'), have = () => { say.textContent = tr('Link je već kopiran: nalepi ga drugarima. Samo otvore i uđu, ništa ne instaliraju.'); say.classList.add('done'); };
      card.append(say);
      if (copied === link) have(); else if (navigator.userActivation && navigator.userActivation.isActive && ctx.copy) ctx.copy(link).then((ok) => { if (ok) { copied = link; have(); } });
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
    const card = el('div', 'mm-plate mm-ecard lb');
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
    if (place) { wantPlace = cleanPlace(place); if (pv && pv.setPlace) pv.setPlace(wantPlace); }
    const humans = (t) => new Set((t || []).filter((x) => x.human || x.connected === false).map((x) => x.cast));
    const scr = screen('mm-front mm-join');
    const left = el('section', 'mm-left');
    left.append(logoBox(true));
    const inv = el('div', 'mm-invite');
    const nm = el('span', 'mm-host', host || 'Domaćin'); inv.append(nm, el('span', null, ' te zove na\u00a0Mau\u00a0Mau'));
    left.append(inv, el('div', 'mm-sub', 'Sto je spreman. Izaberi lika, upiši ime i uđi.'), rulesButton('wide'));
    const card = el('div', 'mm-plate mm-settings lb');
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
    else if (ui.state === 'busy') return; // (he has pressed UĐI: the person now taken is himself; it used to flip him to the next free one and save that)
    else {
      const taken = humans2(table);
      for (const b of ui.right.querySelectorAll('.mm-tile')) {
        const t = taken.has(b.dataset.cast); b.disabled = t; b.classList.toggle('taken', t);
        if (t && !b.querySelector('.mm-taken')) b.append(el('span', 'mm-taken', 'ZAUZET')); if (!t) { const x = b.querySelector('.mm-taken'); if (x) x.remove(); }
      }
      if (taken.has(settings.cast)) { const free = CAST.find((c) => !taken.has(c.id)); if (free) { const b = ui.right.querySelector(`.mm-tile[data-cast="${free.id}"]`); if (b) b.click(); } }
    }
  }
  const humans2 = (t) => new Set((t || []).filter((x) => x.human || x.connected === false).map((x) => x.cast));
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
    const seats = (table || []).map((t) => ({ seat: t.seat, name: t.name, cast: t.cast, human: t.human, friend: t.human, gone: t.connected === false, host: t.seat === 0, you: t.seat === ui.youSeat })); // the host always sits in seat 0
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
  return { faceOf: (id) => FACES[id] || '', front: keep(front), lobby: keep(lobby), connecting: keep(connecting), error: keep(error), join: keep(join), joinWaits: () => !!(joinUI && joinUI.body.isConnected), joinTable, joinSeated: keep(joinSeated), joinError: keep(joinError), dispose: freeStage, errorKind };
}

// ---------------------------------------------------------------------------------------------
// the styles (one block, made once)
function injectStyles() {
  if (document.getElementById('mm-menu-css')) return;
  const s = document.createElement('style'); s.id = 'mm-menu-css'; s.textContent = CSS; document.head.append(s);
}
const CSS = `
#menu { --u: clamp(11.5px, min(1.7vh, 1.2vw), 26px); position: fixed; inset: 0; z-index: 30; overflow: hidden; color: #f9eed5; font: 700 var(--u)/1.14 var(--font); letter-spacing: .015em; -webkit-font-smoothing: antialiased; }
#menu *, #menu *::before, #menu *::after { box-sizing: border-box; }
#menu button { font: inherit; letter-spacing: inherit; color: inherit; cursor: pointer; background: none; border: 0; }
#menu button.lb { border: 1px solid transparent; border-image: var(--lb, var(--lb-paper)) 40 fill / var(--bw, .85em) stretch; color: var(--lbc, #21130c); } #menu button:disabled { cursor: default; }
#menu button:focus-visible, #menu input:focus-visible { outline: .16em solid #f5b52a; outline-offset: .12em; }
#menu .off { display: none !important; }
/* the place behind (its own canvas) goes darker at the edges and behind the words: the light stays on the stage */
#menu .mm-bg { position: absolute; inset: 0; background: radial-gradient(ellipse 46% 62% at 71% 42%, rgba(255, 206, 120, .12), rgba(18, 9, 5, .5) 90%), linear-gradient(90deg, rgba(24, 12, 7, .72) 0%, rgba(24, 12, 7, .3) 46%, rgba(24, 12, 7, 0) 70%), linear-gradient(0deg, rgba(24, 12, 7, .7), transparent 34%); }
#menu .mm-screen { position: absolute; inset: 0; overflow-x: hidden; overflow-y: auto; padding: 1.5em 3em 1.2em; display: grid; animation: mm-in .4s ease-out both; }
@keyframes mm-in { from { opacity: 0; transform: translateY(.8em); } to { opacity: 1; transform: none; } }
/* ---- the front screen and the friend's: a left column (title, actions, settings) and a right one (the stage, the twelve) */
#menu .mm-front { grid-template-columns: minmax(0, 37em) minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; column-gap: 2.6em; row-gap: .8em; }
#menu .mm-left { display: flex; flex-direction: column; justify-content: center; gap: .62em; min-height: 0; min-width: 0; }
#menu .mm-right { display: flex; flex-direction: column; min-height: 0; min-width: 0; }
#menu .mm-keys { grid-column: 1 / -1; }
#menu .mm-logo { flex: none; width: 88%; align-self: center; margin-bottom: -.2em; }
#menu .mm-logo svg { display: block; width: 100%; height: auto; overflow: visible; }
#menu .mm-logo.small { width: 70%; }
#menu .mm-cat { animation: mmPeek .7s .25s cubic-bezier(.2, 1.4, .4, 1) backwards; transform-box: fill-box; transform-origin: 50% 100%; }
@keyframes mmPeek { from { transform: translateY(75%); } to { transform: none; } }
#menu .mm-eyes { transform-box: fill-box; transform-origin: 50% 55%; animation: mmBlink 5.2s infinite; } @keyframes mmBlink { 0%, 95%, 100% { transform: scaleY(1); } 97.5% { transform: scaleY(.06); } }
/* the buttons: IGRAJ is the loudest thing on the screen */
#menu .mm-play, #menu .mm-start, #menu .mm-retry { --lb: var(--lb-must); --bw: .5em; display: flex; align-items: center; justify-content: center; gap: .32em; width: 100%; padding: .2em .8em .36em; font-size: 3.5em; font-weight: 900; line-height: 1; letter-spacing: .05em; transition: transform .1s; }
#menu .mm-play:hover:not(:disabled), #menu .mm-start:hover, #menu .mm-retry:hover, #menu .mm-play:focus-visible, #menu .mm-start:focus-visible { --lb: var(--lb-red); --lbc: #fff6df; transform: rotate(-.8deg) scale(1.02); }
#menu .mm-play:active:not(:disabled), #menu .mm-start:active, #menu .mm-retry:active { transform: translateY(.05em); }
#menu .mm-play:disabled { --lb: var(--lb-grey); }
#menu .mm-ico svg { display: block; height: .82em; width: auto; } #menu .mm-ico .mm-mt { height: .86em; margin-right: .1em; }
#menu .mm-mt .fl { transform-box: fill-box; transform-origin: 50% 90%; transform: scale(0); transition: transform .16s cubic-bezier(.2, 1.8, .4, 1); }
#menu button:hover .mm-mt .fl, #menu button:focus-visible .mm-mt .fl { transform: scale(1.15); animation: mmFl .3s .16s steps(3) infinite; } @keyframes mmFl { 50% { transform: scale(1.02, 1.32) rotate(5deg); } }
#menu .mm-friends, #menu .mm-copy { --bw: .7em; --lb: var(--lb-blue); --lbc: #fff6df; display: flex; align-items: center; justify-content: center; gap: .5em; width: 100%; padding: .38em .8em .58em; font-size: 1.62em; font-weight: 900; line-height: 1; transition: transform .1s; }
#menu .mm-friends:hover, #menu .mm-copy:hover, #menu .mm-rules:hover, #menu .mm-music:hover { --lb: var(--lb-red); --lbc: #fff6df; transform: rotate(-.6deg) translateY(-.05em); }
#menu .mm-friends:active, #menu .mm-copy:active, #menu .mm-rules:active { transform: translateY(.06em); }
#menu .mm-duo { display: flex; gap: .5em; align-items: stretch; } #menu .mm-duo .mm-friends { flex: 1 1 auto; width: auto; min-width: 0; white-space: nowrap; }
#menu .mm-rules { --bw: .7em; display: flex; align-items: center; justify-content: center; gap: .4em; flex: none; padding: .3em .8em .5em; font-size: 1.45em; font-weight: 900; line-height: 1; transition: transform .1s; }
#menu .mm-q { display: inline-flex; align-items: center; justify-content: center; width: 1.3em; height: 1.3em; border-radius: 50%; background: #cf2a1c; color: #fff6df; } #menu .mm-rules:hover .mm-q { background: #f5b52a; color: #21130c; }
#menu .mm-rules.wide { width: 100%; } #menu .mm-rules.lobby { align-self: center; }
#menu .mm-note { padding: .5em .8em; border-left: .4em solid #cf2a1c; background: #f9eed5; color: #21130c; font-size: .95em; font-weight: 600; line-height: 1.2; word-break: break-word; }
/* the settings: the back of the box, printed small */
#menu .mm-plate { --bw: 1.5em; padding: 1.05em 1.35em 1.25em; color: #21130c; }
#menu .mm-ptitle { font-size: 1.5em; font-weight: 900; color: #cf2a1c; margin-bottom: .35em; line-height: 1; }
#menu .mm-fgrid { display: grid; grid-template-columns: minmax(0, 1.22fr) minmax(0, 1fr); gap: .5em 1.1em; }
#menu .mm-field { display: flex; flex-direction: column; gap: .16em; min-width: 0; } #menu .mm-field.wide { grid-column: 1 / -1; }
#menu .mm-field > label { font-size: .92em; font-weight: 900; color: #8c150f; line-height: 1; }
#menu .mm-inline { display: flex; align-items: center; gap: .25em .6em; flex-wrap: wrap; }
#menu .mm-seg { display: inline-flex; width: max-content; max-width: 100%; border: .13em solid #21130c; background: #fffaf0; }
#menu .mm-seg button { padding: .42em .7em .32em; font-size: 1.02em; font-weight: 800; line-height: 1; white-space: nowrap; border-left: .13em solid #21130c; } #menu .mm-seg button:first-child { border-left: 0; }
#menu .mm-seg button:hover:not(:disabled) { background: #ffe39a; } #menu .mm-seg button.on { background: #cf2a1c; color: #fff6df; font-weight: 900; } #menu .mm-seg button:disabled { color: #a89a7c; }
#menu .mm-fnote { font-size: .9em; font-weight: 600; }
#menu .mm-target { display: flex; align-items: center; gap: .3em; font-size: .95em; font-weight: 900; }
#menu input[type=text], #menu input[type=number] { width: 100%; padding: .36em .6em .28em; background: #fffaf0; color: #21130c; border: .13em solid #21130c; border-radius: 0; font: 800 1.05em/1.1 var(--font); letter-spacing: .02em; outline: none; }
#menu input[type=number] { width: 4.6em; padding: .3em .35em .22em; } #menu input:focus { background: #fff; box-shadow: 0 0 0 .13em #f5b52a; } #menu input::placeholder { color: #8d7a5a; }
/* ---- the stage: he sits on a giant matchbox, his own label hangs beside him */
#menu .mm-stage { position: relative; flex: 1 1 auto; min-height: 15em; margin: -1.5em 0 -1.4em; }
#menu .mm-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
#menu .mm-spot { display: none; }
#menu .mm-fall { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; } #menu .mm-fall .mm-face.big { width: 46%; max-width: 15em; aspect-ratio: 1; border-radius: 50%; } #menu .mm-stage.live .mm-fall { display: none; }
#menu .mm-who { --bw: 1.4em; position: absolute; left: 0; top: 2.6em; width: 17.5em; padding: 1em 1.3em 1.35em; pointer-events: none; color: #21130c; transform: rotate(-3deg); }
#menu .mm-who.pop { animation: mm-pop .4s cubic-bezier(.2, 1.4, .4, 1) both; } @keyframes mm-pop { from { transform: rotate(-14deg) scale(.7); opacity: 0; } to { transform: rotate(-3deg); opacity: 1; } }
#menu .mm-wname { font-size: 3.7em; font-weight: 900; line-height: .9; text-transform: uppercase; color: #cf2a1c; text-shadow: .025em .035em 0 #21130c; }
#menu .mm-wtag { display: inline-block; margin: .3em 0 .35em; padding: .22em .55em .12em; font-size: 1.05em; font-weight: 900; line-height: 1; border: .12em solid #21130c; }
#menu .mm-wline { font-size: 1.12em; font-weight: 600; line-height: 1.16; }
#menu .mm-hint { position: absolute; right: .4em; top: 3.8em; padding: .3em .6em .2em; background: rgba(27, 15, 9, .82); font-size: 1.15em; font-weight: 700; color: #fff6df; pointer-events: none; }
#menu .mm-hiddenstage { position: absolute; width: 4px; height: 4px; left: -9px; top: -9px; overflow: hidden; }
/* ---- the twelve: a collector's row of small labels */
#menu .mm-roster { position: relative; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: .3em .45em; flex: none; }
#menu .mm-tile { --bw: .95em; position: relative; display: flex; flex-direction: column; align-items: stretch; padding: .42em .42em .62em; text-align: center; transition: transform .12s; animation: mmTileIn .45s cubic-bezier(.2, 1.4, .4, 1) backwards; animation-delay: calc(var(--i, 0) * 35ms); }
@keyframes mmTileIn { from { transform: translateY(1.6em) rotate(6deg); opacity: 0; } to { transform: none; opacity: 1; } }
#menu .mm-tile .mm-face { width: 100%; aspect-ratio: 1.5; border: .11em solid #21130c; }
#menu .mm-tname { padding: .22em .1em 0; font-size: 1.12em; font-weight: 900; line-height: 1; text-transform: uppercase; }
#menu .mm-tile:hover:not(:disabled) { --lb: var(--lb-must); --lbc: #21130c; transform: translateY(-.3em) rotate(-2deg) scale(1.05); z-index: 2; } #menu .mm-tile:active:not(:disabled) { transform: scale(.96); }
#menu .mm-tile.on, #menu .mm-tile.on:hover:not(:disabled) { --lb: var(--lb-red); --lbc: #fff6df; transform: translateY(-.35em) rotate(-1.5deg); z-index: 1; }
#menu .mm-tile:disabled.taken { filter: grayscale(1) brightness(.6); }
#menu .mm-taken { position: absolute; left: 50%; top: 40%; transform: translate(-50%, -50%) rotate(-12deg); padding: .2em .5em .1em; border: .15em solid #cf2a1c; font-size: 1em; font-weight: 900; color: #cf2a1c; background: #f9eed5; }
#menu .mm-right.locked .mm-tile:not(.on) { opacity: .55; }
#menu .mm-face { position: relative; display: block; overflow: hidden; background: repeating-conic-gradient(from 6deg at 50% 62%, var(--c) 0 12deg, var(--c1) 12deg 24deg); }
#menu .mm-face .mm-ph { position: absolute; inset: 0; transition: opacity .3s; } #menu .mm-face .mm-ph svg { display: block; width: 100%; height: 100%; fill: rgba(33, 19, 12, .5); }
#menu .mm-face img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 48%; user-select: none; -webkit-user-drag: none; opacity: 0; transition: opacity .3s; }
#menu .mm-face.ready img { opacity: 1; } #menu .mm-face.ready .mm-ph { opacity: 0; }
/* ---- the keys: a printed strip along the bottom */
#menu .mm-keys { display: grid; grid-template-columns: auto 1fr; column-gap: 1.1em; row-gap: .28em; align-items: center; padding: .5em .9em .42em; background: rgba(27, 15, 9, .9); border-top: .16em solid #f5b52a; }
#menu .mm-ktitle { grid-row: 1 / span 2; font-size: 1.25em; font-weight: 900; color: #f5b52a; }
#menu .mm-krow { display: flex; flex-wrap: wrap; gap: .25em 1.1em; align-items: center; font-size: 1.2em; } #menu .mm-k { display: inline-flex; align-items: center; gap: .36em; white-space: nowrap; } #menu .mm-k b { font-weight: 900; } #menu .mm-k i { display: none; }
#menu .mm-krow.mouse { font-size: 1.18em; font-weight: 700; color: #fff6df; } #menu .mm-mlab { color: #f5b52a; font-weight: 900; }
#menu .mm-m::before { content: "♦"; margin-right: .4em; color: #e2503f; font-size: .8em; }
/* ---- the friend: the invitation, the rules, the form */
#menu .mm-invite { font-size: 2.7em; font-weight: 900; line-height: 1; text-transform: uppercase; text-shadow: .03em .05em 0 #21130c; } #menu .mm-host { color: #f5b52a; }
#menu .mm-sub { font-size: 1.2em; font-weight: 600; }
#menu .mm-chips { display: flex; flex-wrap: wrap; gap: .4em; margin-bottom: .8em; } #menu .mm-chip { display: inline-flex; align-items: baseline; gap: .4em; padding: .3em .6em .2em; border: .12em solid #21130c; background: #fffaf0; } #menu .mm-chip i { font-style: normal; font-weight: 600; } #menu .mm-chip b { font-weight: 900; color: #cf2a1c; }
#menu .mm-jform { display: flex; flex-direction: column; gap: .7em; } #menu .mm-enter { font-size: 2.7em; }
#menu .mm-waiting { margin-bottom: .8em; } #menu .mm-wtitle { font-size: 1.5em; font-weight: 900; color: #cf2a1c; }
#menu .mm-dots { height: .45em; margin-top: .4em; border: .1em solid #21130c; background: linear-gradient(90deg, transparent, #cf2a1c 50%, transparent) 0 0 / 40% 100% no-repeat #fffaf0; animation: mm-slide 1.3s ease-in-out infinite; }
@keyframes mm-slide { from { background-position: -40% 0; } to { background-position: 140% 0; } }
/* ---- seats: each a label, a bot's one paler than a man's */
#menu .mm-seats { display: grid; grid-template-columns: repeat(var(--n, 4), minmax(0, 1fr)); max-width: calc(var(--n, 4) * 13em); gap: .5em; }
#menu .mm-lonely { color: #234c94; animation: mm-pulse 1.4s ease-in-out infinite; }
#menu .mm-seat { --bw: 1.05em; position: relative; display: flex; flex-direction: column; align-items: stretch; padding: .55em .55em .8em; text-align: center; color: #21130c; } #menu .mm-seat.human { --lb: var(--lb-must); } #menu .mm-seat.bot { --lb: var(--lb-grey); }
#menu .mm-seat.fresh { animation: mm-fresh .6s cubic-bezier(.2, 1.6, .4, 1) both; } @keyframes mm-fresh { from { transform: scale(.6) rotate(-10deg); opacity: 0; } to { transform: none; opacity: 1; } }
#menu .mm-seat .seatface { width: 100%; aspect-ratio: 1.25; border: .11em solid #21130c; } #menu .mm-sname { padding: .3em .1em 0; font-size: 1.2em; font-weight: 900; line-height: 1; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#menu .mm-ssub { font-size: .85em; font-weight: 600; min-height: 1.15em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#menu .mm-role { position: absolute; right: .3em; top: .3em; padding: .24em .5em .14em; border: .12em solid #21130c; font-size: .9em; font-weight: 900; line-height: 1; background: #fffaf0; transform: rotate(6deg); } #menu .mm-role.ti { background: #cf2a1c; color: #fff6df; } #menu .mm-role.drugar { background: #2f7d3f; color: #fff6df; } #menu .mm-role.čekamo { background: #f5b52a; } #menu .mm-role.domaćin { background: #234c94; color: #fff6df; }
/* ---- the lobby, the waits and the errors */
#menu .mm-lobby, #menu .mm-center { display: flex; flex-direction: column; align-items: center; gap: .9em; } #menu .mm-lobby > *, #menu .mm-center > * { flex: none; }
#menu .mm-lobby > :first-child, #menu .mm-center > :first-child { margin-top: auto; } #menu .mm-lobby > :last-child, #menu .mm-center > :last-child { margin-bottom: auto; }
#menu .mm-lobby .mm-lhead .mm-logo { width: 23em; margin: 0 auto -1.1em; }
#menu .mm-lcard { width: min(54em, 100%); display: flex; flex-direction: column; gap: .55em; padding: 1.5em 1.8em 1.7em; }
#menu .mm-lcard > .mm-ptitle { font-size: 2.1em; margin: 0; text-align: center; }
#menu .mm-lab { font-size: 1.05em; font-weight: 900; color: #8c150f; } #menu .mm-link { display: flex; gap: .5em; align-items: stretch; }
#menu .mm-link input { flex: 1; min-width: 0; font: 700 1.05em ui-monospace, Consolas, monospace; letter-spacing: 0; color: #234c94; } #menu .mm-copy { width: auto; flex: none; font-size: 1.5em; } #menu .mm-copy.done { --lb: var(--lb-must); --lbc: #21130c; }
#menu .mm-lnote { font-size: 1.05em; font-weight: 600; } #menu .mm-lnote.done { font-weight: 900; color: #2f7d3f; } #menu .mm-lnote.small { font-size: .95em; }
#menu .mm-start { font-size: 3.1em; } #menu .mm-wait { font-size: 1.4em; font-weight: 900; color: #cf2a1c; } #menu .mm-wait.big { font-size: 2.6em; color: #f9eed5; text-shadow: .03em .05em 0 #21130c; animation: mm-pulse 1.4s ease-in-out infinite; } @keyframes mm-pulse { 50% { opacity: .45; } }
#menu .mm-center .mm-logo { width: 34em; max-width: 90%; } #menu .mm-ecard { width: min(42em, 100%); padding: 1.5em 1.8em 1.7em; display: flex; flex-direction: column; gap: .8em; }
#menu .mm-err { display: flex; gap: .8em; align-items: flex-start; } #menu .mm-eico svg { display: block; width: 3.4em; height: 3.4em; flex: none; } #menu .mm-etitle { font-size: 2em; font-weight: 900; line-height: 1; color: #cf2a1c; } #menu .mm-etext { margin-top: .3em; font-size: 1.2em; font-weight: 600; line-height: 1.2; } #menu .mm-retry { font-size: 2.2em; }
#menu .mm-top { position: absolute; top: .7em; right: 1em; z-index: 3; display: flex; align-items: center; gap: .6em; color: #21130c; }
#menu .mm-music { --bw: .75em; display: flex; align-items: center; gap: .4em; padding: .32em .8em .55em; font-size: 1.05em; font-weight: 900; line-height: 1; transition: transform .1s; } #menu .mm-music svg { width: 1em; height: 1.1em; color: #cf2a1c; } #menu .mm-music:hover svg { color: #fff6df; } #menu .mm-music.off { display: flex !important; --lb: var(--lb-grey); } #menu .mm-music.off svg { color: #8a7a5c; }
/* ---- the radio: a little set of red bakelite, its glass lit when it plays */
#menu .mm-plate.mm-radio { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: .3em .7em; padding: .4em .55em .5em; background: linear-gradient(180deg, #a3241a, #75130e); border: .16em solid #21130c; border-radius: .7em .7em .4em .4em; box-shadow: inset 0 .16em 0 rgba(255, 220, 190, .35), 0 .22em 0 #21130c; }
#menu .mm-rdisp { display: flex; align-items: center; gap: .6em; min-width: 0; height: 2.1em; padding: 0 .6em; background: #2a1a0c; border: .14em solid #21130c; border-radius: .3em; box-shadow: inset 0 .16em .4em rgba(0, 0, 0, .8), 0 0 0 .1em #e6c58c; }
#menu .mm-radio.on .mm-rdisp { background: linear-gradient(180deg, #ffcf66, #f0a02c); }
#menu .mm-rtag { flex: none; font-weight: 900; color: #c78a2c; } #menu .mm-rname { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 800; font-size: 1.05em; color: #a5763a; } #menu .mm-radio.on .mm-rtag { color: #8c150f; } #menu .mm-radio.on .mm-rname { color: #21130c; }
#menu .mm-radio.none .mm-rname { color: #8c150f; }
#menu .mm-rvol { flex: none; display: inline-flex; align-items: flex-end; gap: .14em; height: 1em; } #menu .mm-rvol i { display: block; width: .26em; background: rgba(33, 19, 12, .3); }
#menu .mm-radio:not(.on) .mm-rvol i { background: #5a3c1c; }
#menu .mm-rvol i:nth-child(1) { height: 30%; } #menu .mm-rvol i:nth-child(2) { height: 44%; } #menu .mm-rvol i:nth-child(3) { height: 58%; } #menu .mm-rvol i:nth-child(4) { height: 72%; } #menu .mm-rvol i:nth-child(5) { height: 86%; } #menu .mm-rvol i:nth-child(6) { height: 100%; } #menu .mm-rvol i.lit { background: #8c150f; }
#menu .mm-rpad { display: flex; gap: .3em; }
#menu .mm-rb { min-width: 2em; height: 2em; padding: 0 .4em; border: .12em solid #21130c; border-radius: .3em; background: linear-gradient(180deg, #fbf0d8, #dcc79a); color: #21130c; font-weight: 900; line-height: 1; box-shadow: 0 .16em 0 #21130c; transition: transform .06s; } #menu .mm-rb.prev, #menu .mm-rb.next { letter-spacing: -.12em; }
#menu .mm-rb.pow { background: linear-gradient(180deg, #f5b52a, #d1870f); } #menu .mm-rb:hover { filter: brightness(1.1); } #menu .mm-rb:active { transform: translateY(.13em); box-shadow: 0 .03em 0 #21130c; }
#menu .mm-rnote { grid-column: 1 / -1; font-size: .92em; font-weight: 600; color: #ffe9c2; line-height: 1.2; } #menu .mm-rnote a { color: #ffd45a; word-break: break-all; }
@media (prefers-reduced-motion: reduce) { #menu * { animation: none !important; } }
/* ---- a narrower window */
@media (max-width: 1000px) { #menu .mm-screen { padding: 1.4em 1.6em 1em; } #menu .mm-front { grid-template-columns: minmax(0, 33em) minmax(0, 1fr); column-gap: 1.6em; } #menu .mm-who { width: 14em; } #menu .mm-wname { font-size: 2.8em; } }
@media (max-width: 860px) { #menu .mm-roster { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
/* a narrow or a short window: one column that scrolls, nothing squeezed over anything */
@media (max-width: 760px), (max-height: 560px) { #menu .mm-front { display: flex; flex-direction: column; gap: 1em; } #menu .mm-front > * { flex: none; } #menu .mm-left { justify-content: flex-start; } #menu .mm-stage { flex: none; height: 26em; min-height: 0; } #menu .mm-music span { display: none; } }
`;
