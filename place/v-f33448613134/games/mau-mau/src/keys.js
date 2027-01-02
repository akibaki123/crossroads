// The keymap: what each action does, which physical key it sits on (by e.code), and what the key's chip says (the
// QWERTY letter: his words, 17 Dec 15:05, "its qwerty keyboards ... nobody uses serbian keyboard", so no layout lookup).
// (round 3, 22 Dec; his 13:06 "do the binds however you want") the left hand rests on A S D, the right one is the mouse's: the upper row is the game
// (Q last card, E accuse, W nothing: the gap between them), the home row the fooling (A clap, S laugh, D insult, F sign: F, the finger), the thumb passes.
// The whole table, state by state: media/review/R3-binds-table.md.
// Esc (one step back, else MENI), Tab (the "?" help) and the digits 1-8 (the wheels' picks, the four symbols) are fixed: they cannot be given to an action.
// Saved in browser storage under its own key, only what differs from the defaults; this visit only if storage fails.
// Plain ES module, no DOM needed: the page, the front menu and the checks all import it.

const STORE = 'game-review/mau-mau/keys';

// the actions, in the order of the KONTROLE list and of the plates on the screen
export const ACTIONS = [
  { id: 'znak', name: 'ZNAK', note: 'točak, pa 1–4' },
  { id: 'uvreda', name: 'UVREDA', note: 'točak, pa 1–4, Z X C V' },
  { id: 'smeh', name: 'SMEH', note: '' },
  { id: 'aplauz', name: 'APLAUZ', note: '' },
  { id: 'last', name: 'POSLEDNJA KARTA', note: '' },
  { id: 'nisi', name: 'NISI REKAO', note: 'onome na koga pokazuješ' },
  { id: 'dalje', name: 'DALJE', note: 'posle vučenja' },
  { id: 'pauza', name: 'PAUZA', note: '' },
  { id: 'spusti', name: 'SPUSTI KARTE', note: 'licem dole, opet: uzmi' }, // (the down round, 20 Dec: his cards face down on the table, both hands free)
  // (the glass fix, 20 Dec: OSTAVI on F went: a thing is held only while his left button is down, so letting go puts it down)
];
export const DEFAULTS = { znak: 'KeyF', uvreda: 'KeyD', smeh: 'KeyS', aplauz: 'KeyA', last: 'KeyQ', nisi: 'KeyE', dalje: 'Space', pauza: 'KeyP', spusti: 'KeyC' };
// the keys before round 3: a map saved without its version was only what differed from these
const OLD = { znak: 'KeyG', uvreda: 'KeyY', smeh: 'KeyH', aplauz: 'KeyU', last: 'KeyQ', nisi: 'KeyE', dalje: 'Space', pauza: 'KeyP', spusti: 'KeyC' };
export const VERSION = 2;

const IDS = ACTIONS.map((a) => a.id);
let map = { ...DEFAULTS };
// AT A TABLE IN THE PLACE'S CLUB Q is the place's own key (its wheel), so POSLEDNJA KARTA is on H there (his 2 Jan 2027: "it has to be Q everywhere to make sense, swap last card with H"). Everywhere else, the friends' own link above all, it stays on Q.
// seat-play.js says so before anything is drawn. The store is the same one: what is saved is always as on the link, H there only stands for Q
let house = false, was = {};
const swapped = (m) => { const o = { ...m }; for (const id of IDS) if (o[id] === 'KeyQ') { const at = IDS.find((k) => k !== id && o[k] === 'KeyH'); if (at) o[at] = Object.values(o).includes('KeyW') ? 'KeyJ' : 'KeyW'; o[id] = 'KeyH'; } return o; };
export function atTable() { if (house) return; house = true; map = swapped(map); emit(); }
const listeners = new Set();

// keys that can never go to an action: Esc is MENI, 1-8 pick in the wheels, and the rest are the browser's or cannot be held
export function canBind(code) {
  if (typeof code !== 'string' || !code || code === 'Unidentified') return false;
  if (house && code === 'KeyQ') return false;
  if (code === 'Escape' || code === 'Tab' || code === 'ContextMenu' || code === 'NumLock' || code === 'CapsLock' || code === 'ScrollLock') return false;
  if (/^(Digit|Numpad)[1-8]$/.test(code)) return false;
  if (/^(Shift|Control|Alt|Meta|OS)(Left|Right)?$/.test(code) || /^F\d{1,2}$/.test(code)) return false;
  return true;
}
// the wheel pick a key is: Digit1-8 and Numpad1-8 give 0..7, anything else -1
export function digitOf(code) {
  const m = /^(?:Digit|Numpad)([1-8])$/.exec(code || '');
  return m ? Number(m[1]) - 1 : -1;
}
// in an open wheel the row under the resting hand picks too: Z X C V are 5 to 8 (5-8 are out of a left hand's reach). A key he gave to an action of the
// game stays that action's, but C (cards down) waits while a wheel is open
const LOW = ['KeyZ', 'KeyX', 'KeyC', 'KeyV'];
const lowFree = (code) => { const a = actionOf(code); return !a || a === 'spusti'; };
export function wheelPick(code) { const d = digitOf(code), i = LOW.indexOf(code); return d >= 0 ? d : i >= 0 && lowFree(code) ? 4 + i : -1; }
// what the wheel's option i (0..7) says on its chip: the key that is nearest his hand
export const pickLabel = (i) => (i >= 4 && LOW[i - 4] && lowFree(LOW[i - 4]) ? labelOfCode(LOW[i - 4]) : String(i + 1));

function load() {
  try {
    const o = JSON.parse(localStorage.getItem(STORE));
    if (!o || typeof o !== 'object') return;
    // (saved before round 3: he had made the keys his own: all of them stay where he knows them, the untouched ones too)
    const next = { ...(o.v === VERSION ? DEFAULTS : OLD) };
    for (const id of IDS) if (typeof o[id] === 'string' && canBind(o[id])) next[id] = o[id];
    if (new Set(Object.values(next)).size === IDS.length) { map = next; was = { ...next }; if (o.v !== VERSION) save(); } // two actions on one key (a hand-edited store): the defaults
  } catch { /* none saved, or storage is closed */ }
}
function save() {
  try {
    const o = {};
    const own = { ...DEFAULTS, ...was }, sw = house ? swapped(own) : null; for (const id of IDS) { const v = sw && map[id] === sw[id] ? own[id] : map[id]; if (v !== DEFAULTS[id]) o[id] = v; }
    if (Object.keys(o).length) localStorage.setItem(STORE, JSON.stringify({ ...o, v: VERSION })); else localStorage.removeItem(STORE);
  } catch { /* this visit only */ }
}
function emit() { for (const fn of [...listeners]) { try { fn(); } catch (err) { console.warn(err); } } }

export const keyOf = (action) => map[action] || null;
export const actionOf = (code) => IDS.find((id) => map[id] === code) || null;
export const all = () => ({ ...map });

// Give an action a key. A key another action holds is swapped: that action takes this one's old key.
// Returns false (and changes nothing) for an unknown action or a key that cannot be bound.
export function set(action, code) {
  if (!IDS.includes(action) || !canBind(code)) return false;
  if (map[action] === code) return true;
  const other = actionOf(code);
  if (other) map[other] = map[action];
  map[action] = code;
  save(); emit();
  return true;
}
export function reset() { was = {}; map = house ? swapped(DEFAULTS) : { ...DEFAULTS }; save(); emit(); }
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// ---- the chip text
const NAMES = {
  Space: 'SPACE', Enter: 'ENTER', NumpadEnter: 'ENTER', Backspace: 'BKSP', Escape: 'ESC', Tab: 'TAB', Delete: 'DEL', Insert: 'INS',
  Home: 'HOME', End: 'END', PageUp: 'PGUP', PageDown: 'PGDN', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  CapsLock: 'CAPS', ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', ControlLeft: 'CTRL', ControlRight: 'CTRL', AltLeft: 'ALT', AltRight: 'ALT',
  NumpadAdd: 'NUM +', NumpadSubtract: 'NUM −', NumpadMultiply: 'NUM *', NumpadDivide: 'NUM /', NumpadDecimal: 'NUM .',
};
// the QWERTY print of the punctuation keys
const PUNCT = { Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Backquote: '`', Comma: ',', Period: '.', Slash: '/', IntlBackslash: '<' };
export function labelOfCode(code) {
  if (!code) return '?';
  if (NAMES[code]) return NAMES[code];
  let m = /^Key([A-Z])$/.exec(code); if (m) return m[1];
  m = /^Digit(\d)$/.exec(code); if (m) return m[1];
  m = /^Numpad(\d)$/.exec(code); if (m) return 'NUM ' + m[1];
  return PUNCT[code] || code.replace(/^Key|^Digit/, '').toUpperCase();
}
export const labelOf = (action) => labelOfCode(map[action]);
load();
