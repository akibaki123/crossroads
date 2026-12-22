// THE LOADER (the room round, 20 Dec): builds a slot's piece from a letter's folder (src/view/room/<a|b|c>/index.js exports `slots`), or from the
// foundation's placeholder (letter 'p') when that letter has no such slot yet. A letter's folder is imported once, by name, and only when it is
// asked for: a folder that is not there (a version that has not landed) is simply a letter that is not available, never an error on the page.
//
//   await loadLetters(['a','b','c'])      -> { a: true|false, ... } which folders exist and export `slots`
//   hasSlot(letter, name)                  -> whether that letter has built that slot
//   availableFor(name)                     -> ['p', 'a', ...] the letters that can build it, placeholder first
//   buildSlot(letter, name, opts)          -> the piece (an Object3D, a BufferGeometry, or { look, lights }); the placeholder if the letter lacks it
//   hasFree(key), buildFree(key, opts)    -> the builders' free things ('free:a1' ... 'free:c2'), or null
//   disposePiece(piece)                    -> frees a built piece's geometry, materials and textures (a flip, or leaving the room)

import * as THREE from 'three';
import { kit, fineKit, softKit } from './kit.js';
import { finish } from './fine.js';
import { PLACEHOLDER, LETTERS, DEFAULT_PICKS, slotOf, freeOf } from './slots.js';
import { placeholders } from './placeholder.js';

const MODS = {};                     // letter -> the exported `slots`, or null (not there)
const FREES = {};                    // letter -> { free1, free2 } (the walls round: each builder's two free things, outside the picker)
const PENDING = {};
export const FAILED = [];              // what threw while it was built (a placeholder stood in): the check wants none
const SOFT = new Set(['cat', 'slippers', 'socks', 'scarves', 'doily', 'calendar']);   // (no wood in these)

export function loadLetter(letter) {
  if (!LETTERS.includes(letter)) return Promise.resolve(false);
  if (letter in MODS) return Promise.resolve(!!MODS[letter]);
  return PENDING[letter] || (PENDING[letter] = import('./' + letter + '/index.js').then((m) => { MODS[letter] = m && m.slots && typeof m.slots === 'object' ? m.slots : null; FREES[letter] = { free1: m && typeof m.free1 === 'function' ? m.free1 : null, free2: m && typeof m.free2 === 'function' ? m.free2 : null }; return !!MODS[letter]; }, () => { MODS[letter] = null; return false; }));
}
export async function loadLetters(letters = LETTERS) { const out = {}; await Promise.all(letters.map(async (l) => { out[l] = await loadLetter(l); })); return out; }
export const hasSlot = (letter, name) => letter === PLACEHOLDER ? !!placeholders[name] : !!(MODS[letter] && typeof MODS[letter][name] === 'function');
export const availableFor = (name) => [PLACEHOLDER, ...LETTERS.filter((l) => hasSlot(l, name))];
export const lettersLoaded = () => LETTERS.filter((l) => MODS[l]);

export function buildSlot(letter, name, opts = {}) {
  const spec = slotOf(name); if (!spec) throw new Error('no slot ' + name);
  const fn = letter !== PLACEHOLDER && hasSlot(letter, name) ? MODS[letter][name] : placeholders[name];
  let piece;
  const his = letter !== PLACEHOLDER && letter === DEFAULT_PICKS[name] && fn !== placeholders[name];   // (his pick is built with the fine tools: fine.js)
  try { piece = fn(THREE, his ? (SOFT.has(name) ? softKit : fineKit) : kit, opts); if (his || (piece && piece.isBufferGeometry)) finish(piece); }
  catch (e) { FAILED.push(letter + '/' + name + ': ' + e.message); console.warn('[room] ' + letter + '/' + name + ' failed to build, the placeholder stands in:', e); piece = placeholders[name](THREE, kit, opts); if (piece && piece.isBufferGeometry) finish(piece); }
  return piece;
}

// the free things (the walls round): `free:a1` -> builder A's free1. Null when that builder has not made it (nothing stands in for it).
export const hasFree = (key) => { const f = freeOf(key); return !!(f && FREES[f.letter] && FREES[f.letter][f.which]); };
export function buildFree(key, opts = {}) {
  const f = freeOf(key); if (!hasFree(key)) return null;
  try { const g = FREES[f.letter][f.which](THREE, fineKit, opts); return g && g.isObject3D ? finish(g) : null; }
  catch (e) { FAILED.push(key + ': ' + e.message); console.warn('[room] ' + key + ' failed to build:', e); return null; }
}

// frees what a piece made (geometry, materials, textures). Seats' geometries are cached per slot by the caller (it frees them itself).
export function disposePiece(piece) {
  if (!piece) return;
  if (piece.isBufferGeometry) { piece.dispose(); return; }
  const root = piece.isObject3D ? piece : piece.group && piece.group.isObject3D ? piece.group : null;
  if (!root) return;
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); }
  });
}
