// THE HELP (his 18 Dec 00:40: "we need small ? button in the corner which at clicked shows every possible option you get when you click
// certain thing on table in a small text near the object writen what it does if its left click what if it is right click etc. and a
// short explanation for every button that is already shown on screen").
//
// The "?" button (top right) shows a tag by every clickable thing on the table (his fan, the deck, the pile, the people, each prop)
// saying what the left button, the right button and holding do, and a one-line note by every button on screen. The tags follow their
// things (projected every frame), never take a click (pointer-events none), and are his own screen only: nothing is sent.
//
// Everything said is ONE table (THINGS for the table, HUD for the buttons): thing -> lines of [input, what it does], each Serbian
// then English (it follows the PRAVILA screen's SR/EN choice). A new prop is one entry. Every line must say what the game does today.
import { getLang } from './i18n.js';
import { placeTags, nearestOnRect } from './help-layout.js';
import { gimmickOf } from './view/shared-layout.js';
import { kindOf } from './things/kinds.js';
import { linesFor, SYSTEM, HAND } from './mouse-map.js';   // (the table-life round: every thing's mouse lines come from the one mouse map)

const L = (is, ie, ts, te) => ({ i: [is, ie], t: [ts, te] });
const LEFT = ['levi klik', 'left click'], RIGHT = ['desni klik', 'right click'];
const l1 = (ts, te) => L(LEFT[0], LEFT[1], ts, te);
// a thing's lines from the mouse map (src/mouse-map.js), in its order; `swap` replaces a line's words by its act, `skip` drops acts
// (round 3) taking, putting down and throwing are the same for every thing: said once, on the slip at the top (SYSTEM); a thing's tag says only its own
const mapLines = (kind, swap = {}, keep = []) => linesFor(kind).filter((l) => !HAND.includes(l.act) || keep.includes(l.act)).map((l) => (swap[l.act] ? { i: l.i, t: swap[l.act] } : { i: l.i, t: l.t }));

// the table's things. title, lines, `far`: whether a tag may be drawn small (it is the far props that read small anyway)
export const THINGS = {
  fan: { title: ['TVOJE KARTE', 'YOUR CARDS'], lines: [
    l1('podigni / spusti (do 4)', 'lift / lower (up to 4)'),
    L('levi + vuci', 'drag', 'na sto: odigraj', 'onto the table: play'),
    L('drži iznad stola', 'hold over the table', 'ostali je vide', 'the others see it'),
    L(RIGHT[0], RIGHT[1], 'okreni kartu', 'turn the card'),
    { ...L('taster C', 'key C', 'spusti ih licem dole na sto; isti taster ili klik na njih: uzmi', 'lay them face down on the table; the same key or a click on them: pick up'), act: 'spusti' }, // (act: the key's letter follows a rebind)
  ] },
  deck: { title: ['ŠPIL', 'DECK'], lines: [
    l1('vuci kartu', 'draw a card'),
    L('levi klik pri sečenju', 'left click when cutting', 'seče gde klikneš', 'cuts where you click'),
  ] },
  pile: { title: ['GOMILA', 'PILE'], lines: [
    l1('viri ispod gornje karte', 'peek under the top card'),
    L('drži levi', 'hold left', 'viri dublje, pusti: vrate se', 'peek deeper, let go: they drop'),
    L(RIGHT[0], RIGHT[1], 'poravnaj gomilu', 'square up the pile'),
  ] },
  person: { title: ['LJUDI', 'PEOPLE'], lines: [
    L('miš miruje na njemu', 'rest the mouse on him', 'pokazuješ na njega (Esc skida)', 'you point at him (Esc stops)'),
    L('drži stvar nad njim', 'hold a thing over him', 'pružaš mu je; pustiš: pred njega; zamahneš: na njega', 'you hold it out; let go: in front of him; swing: at him'),
  ] },
  // the things (the things round, 20 Dec; the glass fix, 20 Dec: held while the left button is down, drunk with the right held, flicked over with the right)
  swig: { title: ['RAKIJA (svaka čaša)', 'RAKIJA (every glass)'], lines: [
    ...mapLines('glass', { drink: ['piješ koliko ima u njoj (i tuđu); prazna: samo pogledaš u nju', 'you drink what is in it (anyone\'s too); empty: you only look into it'] }),
    L('oborenu', 'one knocked over', 'uzmi i spusti: stoji', 'take it and set it down: it stands'),
  ] },
  // (the chips round, 21 Dec: the bowl of chips is a thing; its lines are the mouse map's)
  chips: { title: ['ČIPS', 'CHIPS'], lines: mapLines('bowl', {}, ['throw']) },
  spin: { title: ['ŽETON', 'CHIP'], lines: [
    l1('zavrti', 'spin it'),
    L('klik dok se vrti', 'click while it spins', 'ponovo je podigne', 'stands it back up'),
  ] },
  smoke: { title: ['DŽOINT / CIGARA', 'JOINT / CIGAR'], lines: [l1('povuci dim (preko stola: prvo dođe do tebe)', 'take a drag (across the table: it slides to you first)')] },
  // (the table-life round, 21 Dec: the lighters, the spinner and the coins are things: their lines are the mouse map's)
  // (kept short, two lines each: taking, putting down and throwing are the same as every thing's, said on the glass's and the beer's tags)
  light: { title: ['UPALJAČ (svaki)', 'LIGHTER (every one)'], lines: mapLines('lighter', {}) },
  keys: { title: ['KLJUČEVI', 'KEYS'], lines: mapLines('keys', { spin: ['vrtiš ih oko prsta; pusti ih dok se vrte: odlete', 'whirl them round your finger; let go while they whirl: they fly off'] }) },
  fidget: { title: ['FIDGET SPINNER', 'FIDGET SPINNER'], lines: mapLines('spinner', { spin: ['vrtiš ga u prstima (svaki pritisak brže); u punoj brzini još jedan: na vrh prsta, drži ga mišem', 'spin it in your fingers (every press faster); at full speed one more: on your fingertip, keep it up with the mouse'] }) },
  coin: { title: ['NOVČIĆ: PISMO ILI GLAVA', 'COIN: HEADS OR TAILS'], lines: mapLines('coin', { toss: ['baci ga, pismo ili glava (i zamah pa pusti)', 'toss it, heads or tails (a swing and let go too)'] }) },
  // (the phone round, 21 Dec: the phones are things: taken like every thing, the right click brings one up; while it is up the keys are its)
  phone: { title: ['TELEFON (bilo čiji)', 'PHONE (anyone\'s)'], lines: [
    ...mapLines('phone', {}, ['take', 'put']),
    L('aplikacije: 1 2 3', 'apps: 1 2 3', 'PORUKE, KAMERA, ZMIJA', 'MESSAGES, CAMERA, SNAKE'),
    L('Enter · ⌫ · Esc', 'Enter · ⌫ · Esc', 'pošalji, slikaj · nazad · vrati', 'send, photo · back · put back'),   // (two lines: a short tag (the help page: a tall one flipped between two places at 6 players); every key is in KONTROLE and the hint)
  ] },
  dead: { title: ['ISKLJUČEN TELEFON', 'SWITCHED-OFF PHONE'], lines: [l1('BATERIJA PRAZNA na tren', 'BATTERY EMPTY for a moment'), L('drži levi', 'hold left', 'ispred lica: pokaže samo bateriju', 'up at your face: it shows only the battery')] },
  // (the drinks round, 21 Dec) the rakija bottle everyone pours from (src/mouse-map.js rows pour, chug)
  rakija: { title: ['FLAŠA RAKIJE', 'RAKIJA BOTTLE'], lines: [
    ...mapLines('rakija', { pour: ['sipaš (i drugom); pomeriš li ruku, prospe se po stolnjaku', 'you pour (into anyone\'s); move your hand and it spills on the cloth'], knock: ['kucneš je i padne (i prospe se)', 'you knock it over (and it spills)'] }),
  ] },
  // the two beer bottles (the beer round, 18 Dec; src/view/beer.js): the deal's two throws
  beer: { title: ['PIVO (2 po deljenju)', 'BEER (2 a deal)'], lines: [
    ...mapLines('bottle', { drink: ['gutaš dok držiš', 'you swig while you hold it'], throw: ['poleti (ništa nije potrošeno); ka čoveku: na njega, druga tek za 5 s', 'it flies (nothing spent); toward a person: at him, the other only after 5 s'] }, ['throw']).filter((l) => l.i[0].indexOf('prazna ruka') < 0),
  ] },
  // the radio (src/view/radio-face.js: − ⏻ + over ◀◀ ▶▶): shown only when a radio prop exists in the layout; each button is a left click
  radio: { title: ['RADIO', 'RADIO'], lines: [
    L('⏻ (crveno)', '⏻ (red)', 'uključi / isključi; kreće od Pink Radija', 'on / off; starts with Pink Radio'),
    L('− i +', '− and +', 'jačina, 6 koraka', 'volume, 6 steps'),
    L('◀◀ i ▶▶', '◀◀ and ▶▶', 'prethodna / sledeća stanica (kruži)', 'previous / next station (wraps)'),
    L('isključen', 'while it is off', 'ostala četiri dugmeta ne rade', 'the other four buttons do nothing'),
    ...mapLines('radio', { radio: ['⏻', '⏻'] }),
  ] },
};
// which prop (its gimmick) is which tag
const KIND_OF_G = { swig: 'swig', seed: 'chips', spin: 'spin', toke: 'smoke', puff: 'smoke', light: 'light', fidget: 'fidget', phone: 'phone', dead: 'dead', beer: 'beer' };
const KIND_OF_THING = { bowl: 'chips', coin: 'coin', lighter: 'light', spinner: 'fidget', phone: 'phone', keys: 'keys' };
export const thingOfProp = (name) => (/^radio/.test(name || '') ? 'radio' : name === 'rakija' ? 'rakija' : name === 'phoneC' ? 'dead' : KIND_OF_THING[kindOf(name || '')] || KIND_OF_G[gimmickOf(name)] || null);
export const HELP_THINGS = Object.keys(THINGS);

// the buttons on screen: `el` = [data-help] of the element; act = the key chip that follows a rebind; chip = a fixed chip; dir = the side its note takes
export const HUD = [
  { el: 'menu', chip: 'ESC', dir: [0, 1], t: ['zvuk, tasteri, pravila, izlaz', 'sound, keys, rules, leave'] },
  { el: 'sound', dir: [0, 1], t: ['klik: zvuk uklj/isklj; pređi mišem: jačina, zvuci, ljudi (kašalj, smeh...), muzika', 'click: sound on/off; hover: volume, sounds, people (coughs, laughs...), music'] },
  { el: 'pause', act: 'pauza', dir: [0, 1], t: ['pauziraj igru (online: 2 po ruci)', 'pause the game (online: 2 a hand)'] },
  { el: 'help', chip: 'TAB', dir: [-1, 1], t: ['ova pomoć (isti taster ili Esc zatvara)', 'this help (the same key or Esc closes)'] },
  { el: 'znak', act: 'znak', dir: [1, 0], t: ['točak sa 4 znaka: broj 1–4 ili klik', 'wheel of 4 signs: 1–4 or a click'] },
  { el: 'uvreda', act: 'uvreda', dir: [1, 0], t: ['točak sa 8 uvreda: 1–4, Z X C V ili klik, ENTER svoja', 'wheel of 8 insults: 1–4, Z X C V or click, ENTER your own'] },
  { el: 'smeh', act: 'smeh', dir: [1, 0], t: ['smeh, onom na koga pokazuješ', 'laugh, at whoever you point at'] },
  { el: 'aplauz', act: 'aplauz', dir: [1, 0], t: ['aplauz, onom na koga pokazuješ', 'clap, at whoever you point at'] },
  { el: 'last', act: 'last', dir: [1, 0], t: ['reci to kad ti ostaje jedna karta', 'say it when you are down to one card'] },
  { el: 'nisi', act: 'nisi', dir: [1, 0], t: ['uhvati onog na koga pokazuješ: vuče 2', 'catch whoever you point at: he takes 2'] },
  { el: 'dalje', act: 'dalje', dir: [0, -1], t: ['posle vučenja: završi potez', 'after drawing: end your turn'] },
  { el: 'copy', dir: [0, 1], t: ['kopira link za drugare', 'copies the link for friends'] },
  { el: 'suit', dir: [0, -1], t: ['izaberi simbol koji sledeći mora da odigra: 1–4 ili klik', 'pick the symbol the next card must follow: 1–4 or a click'] },
  { el: 'resume', dir: [0, 1], t: ['nastavi igru', 'resume the game'] },
  { el: 'again', dir: [1, 0], t: ['nova igra za isti sto', 'a new game at the same table'] },
  { el: 'wheel', dir: [0, 1], t: ['taster ili zamah + klik bira; Esc zatvara', 'a key or swing + click picks; Esc closes'] },
];

export function createHelp({ layer, lines, getView, getHandBox, keys, settings, hudEl, onToggle }) {
  const svgNS = 'http://www.w3.org/2000/svg';
  const prev = new Map(); // id -> where the tag stood last frame
  let open = false, built = null, tags = [], lastKey = '', lastSegs = [], lastSig = '', lastPos = null;
  const lang = () => (getLang() === 'en' ? 1 : 0);
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  let sys = null;   // the slip at the top: the one way every thing works
  function build() {
    layer.querySelectorAll('.hp-tag, .hp-sys').forEach((n) => n.remove());
    const g = lang(); tags = [];
    sys = mk('div', 'hp-sys'); sys.appendChild(mk('div', 'hp-h', ['SVAKA STVAR NA STOLU', 'EVERY THING ON THE TABLE'][g])); for (const l of SYSTEM) { const [a, b] = l[g].split(': '), r = mk('div', 'hp-l'); r.append(mk('b', null, a + ': '), document.createTextNode(b)); sys.appendChild(r); } layer.appendChild(sys);
    const add = (id, kind, titleText, bodyNodes) => {
      const d = mk('div', 'hp-tag ' + kind); d.dataset.id = id;
      if (titleText) d.appendChild(mk('div', 'hp-h', titleText));
      for (const n of bodyNodes) d.appendChild(n);
      layer.appendChild(d); tags.push({ id, kind, el: d, w: 0, h: 0 });
    };
    for (const k of HELP_THINGS) {
      const T = THINGS[k], rows = T.lines.map((ln) => { const r = mk('div', 'hp-l'); r.append(mk('b', null, (ln.act && keys && keys.labelOf ? ['taster ', 'key '][g] + keys.labelOf(ln.act) : ln.i[g]) + ': '), document.createTextNode(ln.t[g])); return r; });
      add(k, 'thing', T.title[g], rows);
    }
    for (const H of HUD) {
      const r = mk('div', 'hp-l');
      if (H.act || H.chip) { const kb = mk('kbd', null, H.chip || keys.labelOf(H.act)); if (H.act) kb.dataset.act = H.act; r.append(kb, document.createTextNode(' ')); }
      r.appendChild(document.createTextNode(H.t[g]));
      add('hud-' + H.el, 'note', null, [r]);
    }
    built = { g, keys: JSON.stringify(keys.all()) };
    // measure (the layer is shown, the tags are not wrapped to the screen yet)
    for (const t of tags) { const r = t.el.getBoundingClientRect(); t.w = Math.ceil(r.width); t.h = Math.ceil(r.height); }
  }

  const svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('class', 'hp-lines'); layer.appendChild(svg);
  const visible = (e) => { if (!e || e.classList.contains('off')) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; };

  function update() {
    if (!open) return;
    if (hudEl.classList.contains('off')) { close(); return; }
    const W = window.innerWidth, H = window.innerHeight, g = lang();
    if (!built || built.g !== g || built.keys !== JSON.stringify(keys.all()) || lastKey !== W + 'x' + H) { lastKey = W + 'x' + H; build(); prev.clear(); }
    const scale = Math.max(0.8, Math.min(1.25, H / 720)) ; void scale;
    const view = getView(), pts = view && view.helpPoints ? view.helpPoints() : [];
    // the table's things: anchors per tag (a kind with several members, a coin at every seat, gets one tag and a line to each)
    const anchors = {};
    for (const p of pts) {
      if (!p.vis) continue;
      const k = p.k === 'prop' ? thingOfProp(p.name) : p.k; if (!k || !THINGS[k]) continue;
      (anchors[k] || (anchors[k] = [])).push(p);
    }
    const hb = getHandBox && getHandBox();
    if (hb) anchors.fan = [{ x: (hb.left + hb.right) / 2, y: hb.top + 6, d: 1 }];
    // the buttons: their rectangles are fixed things the tags keep off
    const btn = {}, obstacles = [];
    for (const e of document.querySelectorAll('[data-help]')) {
      if (!visible(e)) continue; const r = e.getBoundingClientRect();
      btn[e.dataset.help] = { x: r.left, y: r.top, w: r.width, h: r.height }; obstacles.push(btn[e.dataset.help]);
    }
    if (sys) { const r = sys.getBoundingClientRect(); obstacles.push({ x: r.left, y: r.top, w: r.width, h: r.height }); }
    for (const e of [document.getElementById('cue')]) if (visible(e)) { const r = e.getBoundingClientRect(); obstacles.push({ x: r.left, y: r.top, w: r.width, h: r.height }); }
    if (hb) obstacles.push({ x: hb.left, y: hb.top + 14, w: hb.right - hb.left, h: H - hb.top, only: 'thing' });
    const items = [], cx = W / 2, cy = H * 0.55;
    for (const t of tags) {
      let a = null, dir = [0, -1], gap = 10, lns = [];
      if (t.kind === 'thing') {
        const A = anchors[t.id]; if (!A || !A.length) { t.show = false; continue; }
        // the tag hangs on the nearest one, but keeps the one it hung on unless another is clearly nearer (people sway: no hopping between them)
        a = A.reduce((m, p) => (p.d < m.d ? p : m));
        { const keep = A.find((p) => p.key === t.anchorKey); a = keep && keep.d < a.d + 0.3 ? keep : a; t.anchorKey = a.key; }
        lns = A.slice().sort((p, q) => p.d - q.d).slice(0, 4);
        if (t.id === 'fan') dir = [0, -1];
        else { const dx = (a.x - cx) / W * 2, dy = (a.y - cy) / H * 2, m = Math.hypot(dx, dy) || 1; dir = [dx / m, dy / m]; }
        t.k = t.k === 0.86 ? (a.d > 1.8 ? 0.86 : 1) : (a.d > 2.0 ? 0.86 : 1); // (with a margin, so a prop on the border does not flip its size)
      } else {
        const key = t.id.slice(4), b = btn[key]; if (!b) { t.show = false; continue; }
        const H0 = HUD.find((h) => h.el === key); dir = H0.dir;
        a = { x: b.x + b.w / 2 + dir[0] * b.w / 2, y: b.y + b.h / 2 + dir[1] * b.h / 2 }; gap = 6; lns = [{ x: b.x + b.w / 2, y: b.y + b.h / 2, box: b }]; t.k = 1;
      }
      t.show = true; t.a = a; t.lns = lns;
      // last frame's place is kept while it still stands near its thing (a leader no longer than ~170 px) and on the screen
      const w = t.w * t.k, hh = t.h * t.k, pv = prev.get(t.id);
      let start = null;
      if (pv) { const dx = Math.max(pv.x - a.x, 0, a.x - (pv.x + w)), dy = Math.max(pv.y - a.y, 0, a.y - (pv.y + hh)), still = pv.ax != null && Math.hypot(a.x - pv.ax, a.y - pv.ay) < 3; if ((Math.hypot(dx, dy) <= 170 || still) && pv.x >= 4 && pv.y >= 4 && pv.x + w <= W - 4 && pv.y + hh <= H - 4) start = pv; }   // (the drinks round: a tag whose thing has not moved stays where it stood, however far it was pushed: with one more tag a crowded corner re-placed a far one from scratch and back, frame after frame, measured)
      items.push({ kind: t.kind, t, ax: a.x, ay: a.y, w, h: hh, dir, gap, start });
    }
    // the notes of the top row (MENI, sound, PAUZA) hang as a staircase, the rightmost button's highest: every line drops straight down, none crosses
    { let y = 0; const row = items.filter((it) => it.t.kind === 'note' && it.dir[1] > 0.5 && ['hud-menu', 'hud-sound', 'hud-pause'].includes(it.t.id)).sort((p, q) => q.ax - p.ax);
      for (const it of row) { const b = it.t.lns[0].box; y = Math.max(y, b.y + b.h + 8); if (!it.start) it.start = { x: Math.max(4, b.x), y }; y += it.h + 6; } }
    // (the phone round: measured, with six at the table the pushing apart could cycle with nothing moving: the deck's tag flipping between two
    // places every frame, the chips' and the seeds' creeping 8 px a frame. While no anchor, size or obstacle has moved a pixel, the last places stay)
    const sig = items.map((it) => `${it.t.id}:${Math.round(it.ax)},${Math.round(it.ay)},${Math.round(it.w)},${Math.round(it.h)}`).join('|') + '#' + obstacles.map((o) => `${Math.round(o.x)},${Math.round(o.y)},${Math.round(o.w)},${Math.round(o.h)}`).join('|');
    let pos = sig === lastSig && lastPos && lastPos.length === items.length ? lastPos.map((p) => ({ ...p })) : placeTags(items, obstacles, { x: 4, y: 4, w: W - 8, h: H - 8 });
    lastSig = sig; lastPos = pos.map((p) => ({ ...p }));
    // notes stand in the order of their buttons whatever the pushing did (the same column, top to bottom as the buttons): swap the heights
    const notes = items.map((it, i) => ({ it, i })).filter((o) => o.it.t.kind === 'note' && o.it.dir[0] > 0.5);
    for (const grp of [...new Set(notes.map((o) => Math.round(o.it.ax / 8)))]) {
      const G = notes.filter((o) => Math.abs(Math.round(o.it.ax / 8) - grp) <= 0);
      const byAnchor = G.slice().sort((p, q) => p.it.ay - q.it.ay), ys = G.map((o) => pos[o.i].y).sort((p, q) => p - q);
      byAnchor.forEach((o, k) => { pos[o.i] = { x: pos[o.i].x, y: ys[k] }; });
    }
    items.forEach((it, i) => prev.set(it.t.id, { x: pos[i].x, y: pos[i].y, ax: it.ax, ay: it.ay }));
    for (const t of tags) if (!t.show) prev.delete(t.id);
    const segs = []; lastSegs = segs;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    items.forEach((it, i) => {
      const t = it.t, p = pos[i], r = { x: p.x, y: p.y, w: it.w, h: it.h };
      t.el.style.transform = `translate(${p.x}px, ${p.y}px) scale(${t.k})`; t.el.style.display = '';
      const end = (q, n) => (q.box ? nearestOnRect({ x: q.box.x, y: q.box.y, w: q.box.w, h: q.box.h }, n.x, n.y) : q); // (a line ends at the button's edge, never through its word)
      t.rect = r; segs.push(...t.lns.map((q) => { const n = nearestOnRect(r, q.x, q.y), e = end(q, n); return { id: t.id, hud: t.kind === 'note', x1: n.x, y1: n.y, x2: e.x, y2: e.y }; }));
      for (const q of t.lns) {
        const n = nearestOnRect(r, q.x, q.y), ln = document.createElementNS(svgNS, 'line');
        ln.setAttribute('x1', n.x); ln.setAttribute('y1', n.y); { const e = end(q, n); ln.setAttribute('x2', e.x); ln.setAttribute('y2', e.y); } svg.appendChild(ln);
        if (!q.box) { const c = document.createElementNS(svgNS, 'circle'); c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); c.setAttribute('r', 3); svg.appendChild(c); }
      }
    });
    for (const t of tags) if (!t.show) { t.el.style.display = 'none'; t.rect = null; }
  }
  function show() { if (open) return; open = true; prev.clear(); lastSig = ''; lastPos = null; layer.classList.remove('off'); hudEl.classList.add('help-on'); build(); update(); onToggle && onToggle(true); }
  function close() { if (!open) return; open = false; layer.classList.add('off'); hudEl.classList.remove('help-on'); onToggle && onToggle(false); }
  return {
    toggle() { open ? close() : show(); }, close, update, isOpen: () => open,
    rects() { return tags.filter((t) => t.show && t.rect).map((t) => ({ id: t.id, ...t.rect })); },
    segs() { return lastSegs.slice(); },
    ids() { return tags.filter((t) => t.show).map((t) => t.id); },
  };
}
