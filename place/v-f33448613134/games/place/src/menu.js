// THE SETTINGS SCREEN, the same in the house (main.js) and in the casino town (bay/main.js): Esc. (his 30 Dec: "the whole game has to have a screen you click with some settings when you are anywhere inside ... options adding up that nobody explains")
// Left: back, sound, mouse, picture, language, the link. Right: every key there is, in this place. A NEW KEY gets a line in KEYS here; what is only for Akiman (boss.js) never does.
//   const M = createMenu({ el, town, mark, get(): settings, set(part), link(), here(): [names], lang(l), back(), stuck() });   M.on, M.open(), M.close()
// el: the element it lies in; mark: the small "Esc · MENI" in the corner, a button when the mouse is free; back(): called after it has shut by his wish (the mouse goes back to the room).
import { OPEN } from './lucky6/open.js';
import { t, lang, WORDS } from './words.js';
import { LEVELS } from './quality.js';
Object.assign(WORDS, {
  m_menu: ['MENI', 'MENU'], m_sound: ['ZVUK', 'SOUND'], m_vol: ['sve zajedno', 'everything'], m_radio: ['radio', 'radio'], m_games: ['igre koje otvoriš', 'games you open'], m_room: ['kuća oko tebe', 'the house round you'], m_room2: ['grad i kazino', 'the town and casino'],
  m_rest: ['OSTALO', 'THE REST'], m_house: ['kuća (mora ista kod svih)', 'the house (the same for all)'], m_ver: ['verzija', 'version'], m_keys: ['TASTERI', 'KEYS'], m_later: ['ceo grad se crta tako tek kad sledeći put uđeš', 'the whole town looks that way from your next visit'], m_games2: ['Fliperi, stolovi i igre na računarima pišu svoje tastere kad sedneš.', 'Pinballs, tables and the PC games tell their own keys when you sit down.'],
});
// [keys, Serbian, English]; a key that has two names: 'Razmak|Space'
const both = (more, use, hurry) => [['W A S D', 'hodaj, mišem gledaj', 'walk, look with the mouse'], ['Shift', ...hurry], ['Razmak|Space', 'skoči', 'jump'], ...more, ['E / klik|E / click', ...use]];
const hands = (more) => [['Q', 'drži: sve što nosiš, mišem izaberi', 'hold: all you carry, pick with the mouse'], ['klik|click', 'koristi ono što ti je u ruci', 'use what is in your hand'], ['H', 'sat: gledaj tuđim očima', 'the watch: see through other people\'s eyes'], ['točkić|wheel', 'sat: sledeći čovek', 'the watch: the next person'], ['G', 'ispusti novčić (vredi 5)', 'drop a coin (worth 5)'], ['drži G|hold G', 'naciljaj novčićem, pusti: baci. Desni klik: odustani', 'aim with a coin, let go: throw. Right click: never mind'], ...more];
const SIGNS = [['1 – 7', 'prst, mahni, super, gotov si, no-no, tapši, pokaži', 'the finger, wave, ok, you are dead, no-no, clap, point']];
const SLIPS = OPEN ? [['T', 'tvoji listići iz kladionice, bilo gde', 'your slips from the betting shop, anywhere']] : [];   // (SREĆNIH 6)
const REST = [['Backspace', 'zaglavljen si: pomeri te u stranu', 'stuck: moves you aside'], ['Esc', 'ovaj meni', 'this menu']];
export const KEYS = {
  house: [
    [['KRETANJE', 'MOVING'], both([['C', 'drži: čučni', 'hold: crouch'], ['Razmak, C|Space, C', 'kad lebdiš: gore, dole', 'when you float: up, down']], ['koristi ono što gledaš', 'use what you look at'], ['požuri', 'hurry'])],
    [['RUKE', 'HANDS'], hands([['drži klik|hold click', 'pij, puši (kad držiš piće ili džoint)', 'drink, smoke (with one in your hand)'], ...SIGNS])],
    [['OSTALO', 'THE REST'], [['Tab', 'drži: ko je tu, veza, verzija', 'hold: who is here, lines, version'], ['O', 'drži: odmah na novu verziju', 'hold: to the new version now'], ['Tab', 'ustani, izađi iz igre', 'get up, leave a game'], ['X', 'vrati se iz daleke sobe', 'come back from a far room'], ...REST, ['Alt + F', 'koliko slika u sekundi', 'how fast it is drawn']]],
  ],
  town: [
    [['KRETANJE', 'MOVING'], both([], ['sedi, uđi, koristi', 'sit, get in, use'], ['trči', 'run'])],
    [['RUKE', 'HANDS'], hands([...SIGNS, ['Shift + 1 – 7', 'isto, dok sediš gde igra koristi brojeve', 'the same, seated where the game uses the numbers'], ['desni klik|right click', 'onom što žica pljugu: šamar', 'whoever bums a smoke off you: a slap'], ...SLIPS])],
    [['ZA IGROM', 'AT A GAME'], [['točkić ili ← →|wheel or ← →', 'ulog manji, veći', 'bet less, more'], ['klik ili Razmak|click or Space', 'igraj', 'play'], ['desni klik na AUTO|right click on AUTO', 'prekini automatsko', 'stop auto'], ['R', 'isti ulozi kao prošli put', 'the same bets as last time'], ['C', 'skini uloge', 'take the bets back'], ['F', 'udvostruči uloge', 'double the bets'], ['Tab, Esc, W', 'ustani', 'get up']]],
    [['RULET, BLEKDŽEK, POKER', 'ROULETTE, BLACKJACK, POKER'], [['V', 'rulet: druga strana stola', 'roulette: the other cloth'], ['Razmak S D F|Space S D F', 'blekdžek: karta, dosta, duplo, podeli', 'blackjack: hit, stand, double, split'], ['Razmak ↑ ↓|Space ↑ ↓', 'poker: potvrdi, više, manje', 'poker: confirm, more, less'], ['1 2 3', 'poker: pola pota, pot, sve', 'poker: half pot, pot, all in'], ['F C', 'poker: baci, pogledaj karte', 'poker: fold, look at your cards']]],
    [['DRUGE IGRE', 'OTHER GAMES'], [['F G', 'Crveni avion: uzmi prvi, drugi ulog', 'the Red Plane: cash out the first, the second bet'], ['1 2 3', 'Klikeri: koja cev; crvena vrata: koja vrata', 'Night Marbles: which pipe; Red Door: which door'], ['X C V, B, N M', 'Voćkice: u koju gajbu, drugo voće, manje ili više', 'Voćkice: which crate, another fruit, lower or higher']]],
    [['OSTALO', 'THE REST'], [['E, točkić, R|E, wheel, R', 'kod radija: druga stanica, glasnoća, ugasi', 'at the radio: next station, loudness, off'], ['N', 'poslednji zvukovi: tiše, glasnije, ugasi', 'the last sounds: quieter, louder, off'], ...REST]],
  ],
};
const CSS = `.pm { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(152vh, 94vw); max-height: 92vh; overflow: auto; box-sizing: border-box; background: var(--paper); color: var(--ink); border-radius: 1.4vh; padding: 2.6vh 3vh; box-shadow: 0 1.2vh 0 #7a4a26, 0 2.4vh 6vh rgba(0,0,0,.6); font: 800 max(13px, 1.75vh) "Trebuchet MS", "Segoe UI", system-ui, sans-serif; text-shadow: none; display: flex; gap: 3.4vh; align-items: flex-start; scrollbar-color: #a98a58 transparent; }
.pm.town { width: min(168vh, 96vw); } .pm > div { min-width: 0; } .pm .set { flex: 0 0 46vh; } .pm .keys { flex: 1; columns: 2; column-gap: 3vh; } .pm.town .keys { columns: 2; } @media (max-width: 900px), (max-aspect-ratio: 5/4) { .pm, .pm.town { flex-direction: column; width: min(70vh, 94vw); } .pm .set { flex: none; width: 100%; } .pm .keys, .pm.town .keys { columns: 1; width: 100%; } }
.pm h4 { margin: 1.9vh 0 .5vh; font-size: .86em; letter-spacing: .06em; color: var(--red); } .pm .keys section { break-inside: avoid; } .pm .keys section:first-child h4, .pm .keys section.top h4 { margin-top: 0; }
.pm .row { display: flex; justify-content: space-between; align-items: center; gap: 1.6vh; margin: .95vh 0; } .pm input[type=range] { width: 50%; accent-color: var(--red); margin: 0; } .pm .key { display: flex; gap: 1vh; margin: .62vh 0; line-height: 1.25; font-weight: 700; } .pm .key b { flex: 0 0 12.5vh; font-weight: 900; } .pm .note { font-weight: 700; opacity: .7; margin: 1.4vh 0 0; font-size: .92em; }
.pm button { font: 900 1em "Trebuchet MS", system-ui, sans-serif; border: 0; border-radius: .7vh; padding: .5em .8em; cursor: pointer; background: #e6d2a6; color: var(--ink); } .pm .go { width: 100%; font-size: 1.55em; color: #fff; background: var(--red); box-shadow: 0 .6vh 0 #6e1a14; margin-bottom: 1vh; } .pm .seg { display: flex; gap: .5vh; } .pm .seg button { padding: .4em .6em; } .pm .seg button.on { background: var(--ink); color: var(--paper); }
.pm .link { display: flex; gap: 1vh; } .pm .link input { flex: 1; min-width: 0; font: 700 .95em ui-monospace, monospace; padding: .5em; border: .25vh solid var(--ink); border-radius: .6vh; background: #fffaf0; color: var(--ink); } .pm .link button { background: #2a6a5e; color: #fff; } .pm .stuck { width: 100%; margin-top: 1.2vh; } .pm .here span:last-child { text-align: right; }
.pmark { position: absolute; right: 1.6vh; top: 1.4vh; pointer-events: auto; border: 0; background: none; padding: .3em; color: #ffeed2; opacity: .7; font: 800 max(12px, 1.5vh) "Trebuchet MS", system-ui, sans-serif; text-shadow: 0 1px 3px #000, 0 0 2px #000; cursor: pointer; } .pmark:hover { opacity: 1; } .pmark.off { display: none; }`;
export function createMenu({ el, town = false, mark = null, get, set, link, here = () => [], info = () => null, lang: say, back, stuck }) {
  let made = false, at = -9; const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), L = () => (lang() === 'en' ? 1 : 0), key = (k) => k.split('|')[k.includes('|') ? L() : 0];
  const css = () => { if (made) return; made = true; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }; css();
  const slide = (k, word, min, max, step) => `<div class="row"><span>${t(word)}</span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}"></div>`;
  function draw(note = '') {
    const S = get(), L_ = link(), who = here(), I = info(), was = el.querySelector('.pm'), top = was ? was.scrollTop : 0;
    el.innerHTML = `<div class="pm box${town ? ' town' : ''}"><div class="set"><button class="go">${t('back')}</button><h4>${t('m_sound')}</h4>${slide('vol', 'm_vol', 0, 1, 0.02)}${slide('radio', 'm_radio', 0, 1, 0.02)}${town ? '' : slide('games', 'm_games', 0, 1, 0.02)}${slide('room', town ? 'm_room2' : 'm_room', 0, 1, 0.02)}<h4>${t('m_rest')}</h4>${slide('sens', 'mouse', 0.3, 2.5, 0.05)}
<div class="row"><span>${t('quality')}</span><span class="seg">${Object.keys(LEVELS).map((q) => `<button data-q="${q}"${q === S.quality ? ' class="on"' : ''}>${t('q_' + q)}</button>`).join('')}</span></div>${note ? `<div class="note" style="margin:0">${note}</div>` : ''}<div class="row"><span>jezik / language</span><span class="seg">${[['sr', 'Srpski'], ['en', 'English']].map(([l, n]) => `<button data-l="${l}"${l === lang() ? ' class="on"' : ''}>${n}</button>`).join('')}</span></div>
${I ? `<div class="row here"><span>${t('m_house')}</span><span>${esc(I.house)}</span></div><div class="row here"><span>${t('m_ver')}</span><span>${esc(I.ver)}</span></div>` : ''}${who.length ? `<div class="row here"><span>${t('here')}</span><span>${esc(who.join(', '))}</span></div>` : ''}<div class="row" style="margin-bottom:.4vh"><span>${t('link')}</span></div><div class="link"><input readonly value="${esc(L_ || t('alone'))}"><button${L_ ? '' : ' disabled style="opacity:.4"'}>${t('copy')}</button></div><button class="stuck">${t('stuck_btn')}</button></div>
<div class="keys">${KEYS[town ? 'town' : 'house'].map(([h, R]) => `<section><h4>${h[L()]}</h4>${R.map(([k, sr, en]) => `<div class="key"><b>${key(k)}</b><span>${L() ? en : sr}</span></div>`).join('')}</section>`).join('')}${town ? '' : `<div class="note">${t('m_games2')}</div>`}</div></div>`;
    const box = el.querySelector('.pm'), q = (s) => box.querySelector(s); box.scrollTop = top; q('.go').onclick = () => { M.close(); back(); }; q('.stuck').onclick = () => { M.close(); back(); stuck(); };
    for (const i of box.querySelectorAll('input[type=range]')) { i.value = S[i.dataset.k]; i.oninput = () => set({ [i.dataset.k]: +i.value }); }
    for (const b of box.querySelectorAll('[data-q]')) b.onclick = () => { set({ quality: b.dataset.q }); draw(town ? t('m_later') : ''); }; for (const b of box.querySelectorAll('[data-l]')) b.onclick = () => { say(b.dataset.l); draw(); M.words(); };
    const li = q('.link input'), c = q('.link button'); li.onclick = () => li.select(); c.onclick = () => { const ok = () => { c.textContent = t('copied'); }, old = () => { li.select(); document.execCommand('copy'); ok(); }; if (navigator.clipboard) navigator.clipboard.writeText(li.value).then(ok, old); else old(); };
  }
  const M = {
    get on() { return el.classList.contains('on'); },
    open() { if (!M.on) at = performance.now(); draw(); el.classList.add('on'); M.show(false); }, close() { el.classList.remove('on'); },
    // Esc while it is open. (the press that let go of the mouse and opened it may come as a key too: that one doesn't shut it)
    esc() { if (!M.on || performance.now() - at < 350) return; M.close(); back(); },
    show(on) { if (mark) mark.classList.toggle('off', !on); }, words() { if (mark) mark.textContent = `Esc · ${t('m_menu')}`; },
  };
  if (mark) { mark.className = 'pmark off'; mark.tabIndex = -1; mark.onclick = () => { mark.blur(); M.open(); }; M.words(); } return M;
}
