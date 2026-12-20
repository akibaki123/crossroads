// The keymap: what each action does, which physical key it sits on (by e.code), and what the key's chip says (the
// QWERTY letter: his words, 17 Dec 15:05, "its qwerty keyboards ... nobody uses serbian keyboard", so no layout lookup).
// Esc (MENI) and the digits 1-8 (the wheels' picks) are fixed: they cannot be given to an action.
// Saved in browser storage under its own key, only what differs from the defaults; this visit only if storage fails.
// Plain ES module, no DOM needed: the page, the front menu and the checks all import it.

const STORE = 'game-review/mau-mau/keys';

// the actions, in the order of the KONTROLE list
export const ACTIONS = [
  { id: 'znak', name: 'ZNAK', note: 'drži za izbor' },
  { id: 'uvreda', name: 'UVREDA', note: 'drži za izbor' },
  { id: 'smeh', name: 'SMEH', note: '' },
  { id: 'aplauz', name: 'APLAUZ', note: '' },
  { id: 'last', name: 'POSLEDNJA KARTA', note: '' },
  { id: 'nisi', name: 'NISI REKAO', note: 'onome na koga pokazuješ' },
  { id: 'dalje', name: 'DALJE', note: 'posle vučenja' },
  { id: 'pauza', name: 'PAUZA', note: '' },
  { id: 'spusti', name: 'SPUSTI KARTE', note: 'licem dole, opet: uzmi' }, // (the down round, 20 Dec: his cards face down on the table, both hands free)
  { id: 'ostavi', name: 'OSTAVI', note: 'ono što držiš, gde pokazuješ' },   // (the things round: what he holds goes down where he points)
];
export const DEFAULTS = { znak: 'KeyG', uvreda: 'KeyY', smeh: 'KeyH', aplauz: 'KeyU', last: 'KeyQ', nisi: 'KeyE', dalje: 'Space', pauza: 'KeyP', spusti: 'KeyC', ostavi: 'KeyF' };

const IDS = ACTIONS.map((a) => a.id);
let map = { ...DEFAULTS };
const listeners = new Set();

// keys that can never go to an action: Esc is MENI, 1-8 pick in the wheels, and the rest are the browser's or cannot be held
export function canBind(code) {
  if (typeof code !== 'string' || !code || code === 'Unidentified') return false;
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

function load() {
  try {
    const o = JSON.parse(localStorage.getItem(STORE));
    if (!o || typeof o !== 'object') return;
    const next = { ...DEFAULTS };
    for (const id of IDS) if (typeof o[id] === 'string' && canBind(o[id])) next[id] = o[id];
    if (new Set(Object.values(next)).size === IDS.length) map = next; // two actions on one key (a hand-edited store): the defaults
  } catch { /* none saved, or storage is closed */ }
}
function save() {
  try {
    const o = {};
    for (const id of IDS) if (map[id] !== DEFAULTS[id]) o[id] = map[id];
    if (Object.keys(o).length) localStorage.setItem(STORE, JSON.stringify(o)); else localStorage.removeItem(STORE);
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
export function reset() { map = { ...DEFAULTS }; save(); emit(); }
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
