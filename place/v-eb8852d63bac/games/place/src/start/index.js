// THE START of the place (his 27 Dec): the menu over the street; the ID card the first doorman holds, with the man himself behind it being patted down; the photo;
// there he is; in he goes. Its sound: sound.js. Loads by itself (dynamic import), never needs the house.
//   const s = mountStart({ renderer?, canvas, lang, settings, saved: { record, name } | null, inside: [names], note: '', snd (the house's sound; without one it is silent), onLang(lang), onSettings(settings),
//                          onEnter({ record, name, settings }) });   then every frame s.frame(dt); s.resize(w, h); s.dispose()
// settings = { quality: 'auto' | 'low' | 'mid' | 'high', vol: 0..1, sens: number }; record: face/record.js.
import * as THREE from 'three';
import { createStreet, RENDER } from '../street/index.js';
import { clean, random, START, CHOICE, MARK, same } from '../face/record.js';
import { use, idOf, SKIN, HAIR, EYES } from '../face/draw.js';
import { t as faceWord, nameOf, setLang as faceLang } from '../face/words.js';
import { tr, KEYS } from './words.js';
import { CSS, FLAG } from './ui.js';
import { createPhoto } from './photo.js';
import { createBehind } from './behind.js';
import { createHand } from './hand.js';
import { startSound } from './sound.js';

const NOTE = '';   // a line from Akiman on the first screen: hidden while empty
const TABS = { t_head: ['headW', 'headH', 'cheeks', 'jaw', 'chin', 'crooked'], t_eyes: ['eyeSize', 'eyeGap', 'eyeY', 'tired', 'browSize', 'browTilt'], t_mouth: ['noseL', 'noseW', 'noseOut', 'mouthW', 'lips', 'earSize', 'earOut'], t_hair: ['hair', 'hairCol', 'beard', 'hat'], t_more: ['marks', 'skin', 'eyes', 'glasses', 'teeth', 'makeup'] };
const SLIDER_NAME = { noseW: 'e_noseW', noseL: 'e_noseL', noseOut: 'e_noseOut', mouthW: 'e_mouthW', lips: 'e_lips', earSize: 'e_earSize', earOut: 'e_earOut' };
const DOTS = { skin: SKIN, hairCol: HAIR, eyes: EYES }, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hex = (c) => '#' + c.toString(16).padStart(6, '0');
const EYES_S = 1.5, ENTER_S = 5.5;

export function mountStart({ renderer = null, canvas, lang = 'sr', settings = {}, saved = null, inside = [], note = '', snd = null, onLang = () => {}, onSettings = () => {}, onEnter = () => {}, onGo = () => {}, step = null } = {}) {   // onGo: he has pressed the last button and walks in now (the mouse can be asked for only at a press)
  use();
  let L = lang === 'en' ? 'en' : 'sr', S = { quality: 'auto', vol: 0.8, sens: 1, ...settings }, W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight, dead = false;
  const own = !renderer; if (own) renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const ratio = () => { const d = globalThis.devicePixelRatio || 1; return S.quality === 'low' ? Math.min(d, 1) * 0.65 : S.quality === 'mid' ? Math.min(d, 1) : S.quality === 'high' ? Math.min(d, 2) : Math.min(d, 1.5); };
  const sized = () => { renderer.setPixelRatio(ratio()); renderer.setSize(W, H, false); };
  sized(); renderer.info.autoReset = false;
  const street = createStreet({ lang: L }); street.start(renderer); faceLang(L);

  // ---- the page over the picture
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const root = document.createElement('div'); root.className = 'ig-start'; (canvas.parentElement || document.body).appendChild(root);
  const el = (tag, cls, txt, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (tag === 'button') e.type = 'button'; if (to) to.appendChild(e); return e; };
  const btn = (cls, txt, on, to) => { const b = el('button', cls, txt, to); b.onclick = on; return b; };
  const T = (k) => tr(L, k);
  const stageEl = el('div', '', null, root), menuEl = el('div', 'menu', null, root), underEl = el('div', 'under', null, root), black = el('div', 'black', null, root), flash = el('div', 'flash', null, root), heard = startSound(snd, root, S.vol);

  let phase = 'menu', at = 0, rec = clean(saved ? saved.record : START.m), name = saved ? String(saved.name || '').slice(0, 14) : '', has = !!saved, hist = [], tab = 't_head', bodyMode = false, settingsOpen = false, asking = false, done = false;
  let photo = null, behind = null, hand = null, mini = null, card = null, L0 = null;

  // ---- the menu
  const flags = () => { const d = el('div', 'flags', null, menuEl); for (const l of ['sr', 'en']) { const b = btn(l === L ? 'on' : '', null, () => setLang(l), d); b.innerHTML = FLAG[l]; b.dataset.lang = l; b.setAttribute('aria-label', l === 'sr' ? 'Srpski' : 'English'); b.setAttribute('aria-pressed', l === L); } };
  function menu() {
    menuEl.innerHTML = ''; if (mini) { mini.dispose(); mini = null; }
    const n = note || NOTE; if (n) el('p', 'note', n, menuEl);
    if (has) {
      const m = el('div', 'mine', null, menuEl); m.dataset.t = T('card'); const c = el('canvas', '', null, m); el('b', '', name, m);
      mini = createPhoto({ renderer, canvas: c, record: rec, onRecord: () => rec, before() {} }); mini.freeze();
      btn('big', T('goin'), () => goIn(c), menuEl).dataset.a = 'goin';
    } else { flags(); btn('big', T('go'), () => begin(), menuEl).dataset.a = 'go'; }
    if (inside && inside.length) el('p', 'inside', `${T('inside')}: ${inside.join(', ')}`, menuEl);
    if (has) flags();
    if (asking) { const a = el('div', 'ask', T('sure'), menuEl), d = el('div', '', null, a); btn('', T('yes'), () => { asking = false; has = false; rec = clean(START.m); name = ''; hist = []; menu(); begin(); }, d).dataset.a = 'yes'; btn('', T('no'), () => { asking = false; menu(); }, d).dataset.a = 'no'; }
    else { const row = el('div', '', null, menuEl); row.style.display = 'flex'; row.style.gap = '10px'; btn('small', T('settings'), () => openSettings(true), row).dataset.a = 'settings'; if (has) btn('small', T('newCard'), () => { asking = true; menu(); }, row).dataset.a = 'new'; }
    el('p', 'flashes', T('flashes'), menuEl);
  }
  let veil = null;
  function openSettings(on) {
    settingsOpen = on; if (veil) { veil.remove(); veil = null; } if (!on) return;
    veil = el('div', 'veil', null, root); const p = el('div', 'panel', null, veil); el('h2', '', T('settings'), p);
    const change = (k, v) => { S = { ...S, [k]: v }; if (k === 'vol') heard.volume(v); if (k === 'quality') { sized(); street.resize(W, H); } onSettings({ ...S }); };
    el('h3', '', T('quality'), p); const q = el('div', 'q', null, p); for (const v of ['auto', 'low', 'mid', 'high']) btn(S.quality === v ? 'on' : '', T('q_' + v), () => { change('quality', v); for (const b of q.children) b.classList.toggle('on', b.dataset.v === v); }, q).dataset.v = v;
    for (const [k, word, min, max, stp] of [['vol', 'volume', 0, 1, 0.02], ['sens', 'mouse', 0.3, 2.5, 0.05]]) { const l = el('label', 'r', T(word), p), i = el('input', '', null, l); i.type = 'range'; i.min = min; i.max = max; i.step = stp; i.value = S[k]; i.dataset.k = k; i.oninput = () => change(k, +i.value); }
    el('h3', '', T('keys'), p); const tb = el('table', '', null, p); for (const [k, sr, en] of KEYS) { const r = el('tr', '', null, tb); el('td', '', k.split('|')[L === 'en' && k.includes('|') ? 1 : 0], r); el('td', '', L === 'en' ? en : sr, r); }
    btn('x', T('close'), () => openSettings(false), p); veil.addEventListener('pointerdown', (e) => { if (e.target === veil) openSettings(false); });
  }
  function setLang(l) { L = l; faceLang(l); street.setLang(l); document.documentElement.lang = l; menu(); if (settingsOpen) openSettings(true); onLang(l); }

  // ---- the record
  const remember = () => { const a = hist.at(-1); if (!a || !same(a, rec)) { hist.push(rec); if (hist.length > 60) hist.shift(); } if (card) card.undo.disabled = false; };
  function change(q, cheap = false) {
    const was = rec; rec = clean({ ...rec, ...q, shape: { ...rec.shape, ...(q.shape || {}) } }); if (photo) photo.set(rec);
    if (behind && (was.body !== rec.body || was.skin !== rec.skin)) behind.set(rec); if (!cheap) sync(); else syncSliders(); return rec;
  }
  function become(r) { rec = clean(r); if (photo) photo.set(rec); if (behind) behind.set(rec); sync(); }
  function undo() { let r = hist.pop(); while (r && same(r, rec)) r = hist.pop(); if (r) become(r); card.undo.disabled = !hist.length; }

  // ---- the card
  function buildCard() {
    stageEl.innerHTML = ''; const wrap = el('div', 'wrap', null, stageEl), c = el('div', 'idc', null, wrap), head = el('header', '', '', c), body = el('div', 'body', null, c);
    const pic = el('div', 'pic', null, body), shot = el('canvas', '', null, pic), dragW = el('small', '', '', pic);
    const who = el('div', 'who', null, body), nameF = el('label', 'field', null, who), nameW = el('span', '', '', nameF), input = el('input', 'name', null, nameF); nameF.style.flex = '1'; input.maxLength = 14; input.autocomplete = 'off'; input.spellcheck = false; input.value = name;
    input.oninput = () => { name = input.value.slice(0, 14); input.classList.remove('miss'); }; input.onkeydown = (e) => { if (e.key === 'Enter') accept(); e.stopPropagation(); };
    const sexF = el('div', 'field', null, who), sexW = el('span', '', '', sexF), sex = el('div', 'sex', null, sexF);
    for (const g of CHOICE.start) btn('', '', () => { if (rec.start === g) return; remember(); become(START[g]); }, sex).dataset.g = g;
    const tabs = el('div', 'tabs', null, body), rows = el('div', 'rows', null, body), foot = el('footer', '', null, c);
    const rnd = btn('', '', () => { remember(); become(random()); }, foot), un = btn('', '', undo, foot), ok = btn('ok', '', accept, foot); rnd.dataset.a = 'random'; un.dataset.a = 'undo'; ok.dataset.a = 'accept'; un.disabled = !hist.length;
    const thumb = el('canvas', 'thumbhand', null, wrap);
    const left = btn('arrow', '◀', () => bodyStep(-1), stageEl), right = btn('arrow', '▶', () => bodyStep(1), stageEl), bodyName = el('div', 'bodyname', '', stageEl); left.dataset.a = 'prev'; right.dataset.a = 'next';
    c.addEventListener('pointerdown', () => { if (bodyMode) { bodyMode = false; layout(); } }, true);
    card = { wrap, c, head, shot, input, rows, tabs, sex, thumb, left, right, bodyName, undo: un, rnd, ok, nameW, sexW, dragW };
    words(); rowsBuild();
  }
  function words() {
    const k = card; k.head.textContent = T('card'); k.nameW.textContent = T('name'); k.sexW.textContent = T('sex'); k.dragW.textContent = T('drag'); k.rnd.textContent = T('random'); k.undo.textContent = T('undo'); k.ok.textContent = T('accept');
    for (const b of k.sex.children) { b.textContent = T(b.dataset.g); b.classList.toggle('on', rec.start === b.dataset.g); }
    k.left.setAttribute('aria-label', T('prev')); k.right.setAttribute('aria-label', T('next')); k.tabs.innerHTML = ''; for (const id in TABS) btn(id === tab ? 'on' : '', T(id), () => { tab = id; words(); rowsBuild(); }, k.tabs).dataset.tab = id;
  }
  const label = (k) => (SLIDER_NAME[k] ? T(SLIDER_NAME[k]) : ['browSize', 'browTilt'].includes(k) ? `${faceWord('brows', 'G')}: ${faceWord(k, 'S').toLowerCase()}` : faceWord(k, 'S'));
  function rowsBuild() {
    const R = card.rows; R.innerHTML = '';
    for (const k of TABS[tab]) {
      const row = el('div', 'row', null, R); row.dataset.k = k;
      if (!CHOICE[k] && k !== 'marks') { el('span', '', label(k), row); const i = el('input', '', null, row); i.type = 'range'; i.min = 0; i.max = 100; i.setAttribute('aria-label', label(k)); let held = false; i.oninput = () => { if (!held) { remember(); held = true; } change({ shape: { [k]: +i.value / 100 } }, true); }; i.onchange = () => { held = false; change({}); }; continue; }
      el('span', '', k === 'marks' ? faceWord('marks', 'C') : faceWord(k, 'C'), row);
      if (DOTS[k] || k === 'marks') { const d = el('div', 'chips', null, row); for (const v of k === 'marks' ? MARK : CHOICE[k]) { const b = btn(DOTS[k] ? 'c' : '', DOTS[k] ? '' : nameOf(k, v), () => { remember(); change(k === 'marks' ? { marks: rec.marks.includes(v) ? rec.marks.filter((m) => m !== v) : [...rec.marks, v] } : { [k]: v }); }, d); b.dataset.v = v; if (DOTS[k]) { b.style.background = hex(DOTS[k][v]); b.setAttribute('aria-label', v); } } }
      else { const d = el('div', 'step', null, row), go = (s) => { remember(); const list = CHOICE[k]; change({ [k]: list[(list.indexOf(rec[k]) + s + list.length) % list.length] }); }; btn('', '◀', () => go(-1), d); el('b', '', '', d); btn('', '▶', () => go(1), d); }
    }
    R.scrollTop = 0; sync();
  }
  function syncSliders() { if (!card) return; for (const row of card.rows.children) { const i = row.querySelector('input'); if (i && document.activeElement !== i) i.value = Math.round(rec.shape[row.dataset.k] * 100); } }
  function sync() {
    if (!card) return; syncSliders(); for (const b of card.sex.children) b.classList.toggle('on', rec.start === b.dataset.g);
    for (const row of card.rows.children) { const k = row.dataset.k, b = row.querySelector('b'); if (b) b.textContent = nameOf(k, rec[k]); for (const c of row.querySelectorAll('.chips button')) { const on = k === 'marks' ? rec.marks.includes(c.dataset.v) : rec[k] === c.dataset.v; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); } }
    card.bodyName.textContent = `${T('body')}: ${nameOf('body', rec.body)}`;
  }
  function bodyStep(s) { remember(); bodyMode = true; const l = CHOICE.body; change({ body: l[(l.indexOf(rec.body) + s + l.length) % l.length] }); layout(); }

  // where the card lies for this window, and the hand on it
  function layout() {
    // (tall and square windows: the upright card, with room left beside it for his hand: its thumb and the back of it)
    if (!card) return; const stacked = W / H < 1.25, dw = stacked ? 440 : 740, dh = stacked ? 612 : 462, k = stacked ? (W / H < 0.65 ? 1900 : 2250) : 2900, room = stacked ? k * 0.076 : 0;
    const s = stacked ? Math.min(H * 0.6 / dh, (W - 8) / (dw + room), 1.7) : Math.min(H * 0.575 / dh, W * 0.62 / dw, 1.7);
    const left = stacked ? clamp(W * 0.45 - dw * s / 2, 4, W - 4 - (dw + room) * s) : W * 0.45 - dw * s / 2, top = H - dh * s - H * 0.022;
    card.wrap.classList.toggle('stacked', stacked); card.wrap.style.width = dw + 'px'; card.wrap.style.height = dh + 'px';
    const sink = phase === 'reveal' ? H - top + 80 : bodyMode ? H * 0.79 - top : 0; card.wrap.style.transform = `translate(${left}px, ${top + sink}px) scale(${s}) rotate(-0.8deg)`;
    card.at = { left, top, s, dw, dh, stacked };
    const key = [dw, k, s.toFixed(3), ratio()].join();
    if (key !== L0) {
      L0 = key; const thumbY = stacked ? dh - 34 : dh - 44, x0 = dw - 210, y0 = thumbY - 230, cw = 820, ch = 700;
      Object.assign(card.thumb.style, { left: x0 + 'px', top: y0 + 'px', width: cw + 'px', height: ch + 'px' });
      hand.draw({ w: cw, h: ch, pr: Math.min(2, ratio() * s), k, at: [dw - x0, thumbY - y0], top: -y0, bottom: dh - y0 });
    }
    // where his feet may be in the picture behind
    if (behind && phase === 'card') behind.look(bodyMode ? 'body' : 'card', bodyMode ? 0.75 : clamp(top / H + 0.035, 0.4, 0.52));
    const showArrows = phase === 'card'; for (const e of [card.left, card.right, card.bodyName]) e.hidden = !showArrows;
  }
  // the arrows stand beside the body, wherever the look has it
  const _p = new THREE.Vector3();
  function arrows() {
    if (!card || phase !== 'card' || !behind.man) return; const chin = behind.chin.y, px = (x, y) => { _p.set(x, y, 0).project(behind.cam); return [(_p.x * 0.5 + 0.5) * W, (0.5 - _p.y * 0.5) * H]; };
    const top = card.at.top + (bodyMode ? H * 0.79 - card.at.top : 0), [, yMid] = px(0, chin * 0.5), y = clamp(yMid, 40, top - 40);
    const [xl] = px(-0.95, chin * 0.5), [xr] = px(1.3, chin * 0.5); card.left.style.left = clamp(xl, 34, W - 34) + 'px'; card.right.style.left = clamp(xr, 34, W - 34) + 'px'; card.left.style.top = card.right.style.top = y + 'px';
    const [nx] = px(-0.95, chin * 0.5); card.bodyName.style.left = clamp(nx, 70, W - 70) + 'px'; card.bodyName.style.top = y + 34 + 'px';
  }

  // ---- the steps
  function under() {
    underEl.innerHTML = ''; if (phase !== 'reveal') return; btn('big', T('go'), () => goIn(photo.live ? card.shot : null), underEl).dataset.a = 'enter'; btn('small', T('backCard'), back, underEl).dataset.a = 'back';
  }
  function begin() { phase = 'eyes'; at = 0; openSettings(false); menuEl.hidden = true; if (mini) { mini.dispose(); mini = null; } street.eyes(); }
  function toCard() {
    phase = 'card'; at = 0; bodyMode = false; street.loop();
    if (!hand) { buildCard(); hand = createHand(card.thumb); behind = createBehind({ lang: L }); behind.resize(W / H); behind.set(rec); photo = createPhoto({ renderer, canvas: card.shot, record: rec, before: remember, onRecord: change }); }
    layout(); behind.look('card', null, true); card.input.focus({ preventScroll: true });
  }
  function accept() {
    if (phase !== 'card') return; name = card.input.value.trim().slice(0, 14); card.input.value = name; if (!name) { if (bodyMode) { bodyMode = false; layout(); } card.input.classList.add('miss'); card.input.placeholder = T('needName'); card.input.focus(); return; }
    phase = 'flash'; at = 0; heard.photo(); photo.freeze(); card.input.blur(); card.input.disabled = true; flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); behind.set(rec);
  }
  function reveal() { phase = 'reveal'; at = 0; bodyMode = false; behind.look('reveal'); layout(); under(); }
  function back() { phase = 'card'; card.input.disabled = false; photo.thaw(); under(); behind.look('card'); layout(); }
  function goIn(pic) {
    if (phase === 'enter') return; onGo(); phase = 'enter'; at = 0; openSettings(false); menuEl.hidden = true; underEl.innerHTML = '';
    // (his picture as it is, for the card in the doorman's hand; then the card's own things go, before the same man is made again at the door)
    const copy = document.createElement('canvas'); if (pic && pic.width) { copy.width = pic.width; copy.height = pic.height; copy.getContext('2d').drawImage(pic, 0, 0); }
    leaveCard(); if (mini) { mini.dispose(); mini = null; } street.enter(idOf(rec), copy.width ? copy : null); nodBig();
  }
  // the doorman at the door: head well down to the card, up to the man, one deep nod; the card in his hand bigger
  function nodBig() {
    const B = street.men[1], was = B.does.pose, step = (u, from, long) => clamp((u - from) / long, 0, 1);
    B.does.pose = (b, p) => { was(b, p); const u = B.o.u, down = 1 - step(u, 1.0, 0.35), nod = u > 1.65 && u < 2.55 ? Math.sin((u - 1.65) / 0.9 * Math.PI) ** 2 : 0, old = u > 1.7 && u < 2.6 ? Math.sin((u - 1.7) / 0.45 * Math.PI) ** 2 : 0; p.hPitch += 0.22 * down + 0.62 * nod - 0.3 * old; p.lean += 0.14 * nod; };
    street.script.card.scale.set(1.4, 1.4, 1);
  }
  function leaveCard() { if (photo) photo.dispose(); if (behind) behind.dispose(); if (hand) hand.dispose(); photo = behind = hand = card = null; L0 = null; stageEl.innerHTML = ''; }

  const onKey = (e) => { if (e.key !== 'Escape') return; if (settingsOpen) openSettings(false); else if (asking) { asking = false; menu(); } else if (bodyMode) { bodyMode = false; layout(); } };
  addEventListener('keydown', onKey);
  const streetDraw = (dt) => { renderer.toneMapping = RENDER.toneMapping; renderer.toneMappingExposure = RENDER.exposure; renderer.setViewport(0, 0, W, H); street.frame(dt); };

  document.documentElement.lang = L; menu(); street.resize(W, H);
  const api = {
    frame(dt) {
      if (dead) return; dt = Math.min(0.1, Math.max(0, dt || 0)); at += dt; renderer.info.reset(); heard.frame(dt, phase === 'menu' || phase === 'enter' ? street.door : 0, phase === 'enter' ? clamp((at - 4.5) / 0.8, 0, 1) : 0);
      if (phase === 'menu') { if (mini) mini.frame(dt); streetDraw(dt); }
      else if (phase === 'eyes') { streetDraw(dt); if (at >= EYES_S) toCard(); }
      else if (phase === 'card' || phase === 'flash' || phase === 'reveal') {
        photo.frame(dt); behind.step(dt); behind.aim(dt, W, H); behind.render(renderer); arrows();
        if (phase === 'flash' && at >= 0.42) reveal();
      } else if (phase === 'enter') {
        streetDraw(dt); black.style.opacity = clamp((at - 4.5) / 0.8, 0, 1);
        if (at >= ENTER_S && !done) { done = true; black.style.opacity = 1; onEnter({ record: clean(rec), name, settings: { ...S } }); }
      }
    },
    refresh() { if (!dead && phase === 'menu') menu(); },   // `inside` has changed
    resize(w, h) { if (dead) return; W = w; H = h; sized(); street.resize(w, h); if (behind) { behind.resize(w / h); layout(); } if (mini) mini.thaw(), mini.freeze(); },
    dispose() {
      if (dead) return; dead = true; heard.end(); removeEventListener('keydown', onKey); leaveCard(); if (mini) mini.dispose(); mini = null; street.dispose(); root.remove(); style.remove(); renderer.setViewport(0, 0, W, H); renderer.info.autoReset = true; if (own) { renderer.dispose(); renderer.forceContextLoss(); }
    },
    // (for the page's own ?step and the tests)
    get phase() { return phase; }, get at() { return at; }, get body() { return bodyMode; }, get record() { return rec; }, get name() { return name; }, get parts() { return { street, photo, behind, hand, renderer, card }; },
    jump(to) { if (to === 'card' || to === 'body' || to === 'reveal' || to === 'enter') { menuEl.hidden = true; if (!name) name = 'Akiman'; toCard(); if (to === 'body') bodyStep(1); if (to === 'reveal' || to === 'enter') { card.input.value = name; accept(); at = 9; reveal(); photo.frame(0); if (to === 'enter') goIn(card.shot); } } },
  };
  if (step) api.jump(step);
  return api;
}
