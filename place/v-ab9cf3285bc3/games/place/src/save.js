// WHAT THE HOUSE REMEMBERS OF HIM, all of it here and nowhere else: who he is (his made face), his name, his language, his settings, where he stood. Kept in this browser, in one piece:
//   (geo: the guessing game: marks, the places he has seen, a bit a place, by the list `era`; seen, how that was kept on 28 Dec, till the list is there to turn it into marks; bad, #number or a photo's own id; rounds, how many places he likes a game to have)
//   { v: 1, record | null (face/record.js), person (one of the twelve, who never made a face), name, lang, settings: { quality, vol, sens, and under vol: room (the house and town round him), radio, games (those he opens) }, spot: { room, x, z, yaw, pitch, at } | null (spot.js), known: ['mammoth', ...] what he has learned himself, gold: his play money (whole; somebody new has GOLD),
//     l6: his slips of SREĆNIH 6 (src/lucky6/book.js; always written together with gold),
//     floor: his pocket's name and what he has thrown and been given that isn't settled yet (drops/purse.js),
//     has: what he owns of what one can take into his hand (held/list.js): 'all' (for now everybody), or a list of its ids }
// A server can take the browser's place: only read() and write() below know where it lies. Whatever is found there, broken, old or half, comes out whole; without storage, or with it full, he is remembered for this visit.
// This module comes before every other of the page: where the browser forbids storage altogether (even to ask is an error) it puts an empty one in its place, for whoever asks after it.
import { clean, isObj, TWELVE } from './face/record.js';
import { clean as slipsOf } from './lucky6/book.js';
export const GOLD = 1000, V = 1, KEY = 'game-review/place/me', QUALITY = ['auto', 'low', 'mid', 'high'];
if (typeof window !== 'undefined') for (const n of ['localStorage', 'sessionStorage']) try { void window[n].length; } catch {
  const M = new Map(), S = { getItem: (k) => (M.has(String(k)) ? M.get(String(k)) : null), setItem(k, v) { M.set(String(k), String(v)); }, removeItem(k) { M.delete(String(k)); }, clear() { M.clear(); }, key: (i) => [...M.keys()][i] ?? null, get length() { return M.size; } }; try { Object.defineProperty(window, n, { configurable: true, value: S }); } catch { /* it stays forbidden */ }
}
const num = (v, a, b, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d), str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) : '');
export const settingsOf = (x) => { const q = isObj(x) ? x : {}; return { quality: QUALITY.includes(q.quality) ? q.quality : 'auto', vol: num(q.vol, 0, 1, 0.8), sens: num(q.sens, 0.3, 2.5, 1), room: num(q.room, 0, 1, 1), radio: num(q.radio, 0, 1, 1), games: num(q.games, 0, 1, 1) }; };
const spotOf = (x) => (isObj(x) && typeof x.room === 'string' && [x.x, x.z, x.yaw].every((v) => typeof v === 'number' && Math.abs(v) < 1e4) ? { room: x.room.slice(0, 40), x: x.x, z: x.z, yaw: x.yaw, pitch: num(x.pitch, -1.35, 1.2, 0), at: num(x.at, 0, 1e14, 0) } : null);
const floorOf = (x) => { const q = isObj(x) ? x : {}, id = (v) => typeof v === 'string' && /^[a-z0-9]{1,40}$/.test(v); return { id: id(q.id) ? q.id : '', out: Array.isArray(q.out) ? q.out.filter((c) => isObj(c) && id(c.i) && typeof c.k === 'string' && Array.isArray(c.a) && Array.isArray(c.b)).slice(-60).map((c) => ({ i: c.i, k: c.k.slice(0, 12), v: num(c.v, 0, 1e6, 0), p: String(c.p).slice(0, 40), a: c.a.slice(0, 3), b: c.b.slice(0, 3) })) : [], got: Array.isArray(q.got) ? q.got.filter(id).slice(-700) : [] }; };
const geoOf = (x) => { const q = isObj(x) ? x : {}; return { seen: typeof q.seen === 'string' && /^(?:[0-9a-f]{6}){0,6000}$/.test(q.seen) ? q.seen : '', marks: typeof q.marks === 'string' && /^[\w-]{0,30000}$/.test(q.marks) ? q.marks : '', era: typeof q.era === 'string' && /^\w{0,8}$/.test(q.era) ? q.era : '', bad: Array.isArray(q.bad) ? [...new Set(q.bad.filter((k) => typeof k === 'string' && /^(?:[0-9a-f-]{36}|#\d{1,6})$/.test(k)))].slice(-600) : [], rounds: Math.round(num(q.rounds, 1, 50, 20)) }; };
const hasOf = (x) => (Array.isArray(x) ? [...new Set(x.filter((k) => typeof k === 'string' && /^[a-z0-9]{1,20}$/.test(k)))].slice(0, 200) : 'all');
export const whole = (x) => { const q = isObj(x) ? x : {}; return { v: V, record: isObj(q.record) && isObj(q.record.shape) ? clean(q.record) : null, person: typeof q.person === 'string' && Object.hasOwn(TWELVE, q.person) ? q.person : null, name: str(q.name, 14), lang: q.lang === 'en' ? 'en' : 'sr', settings: settingsOf(q.settings), spot: spotOf(q.spot), known: Array.isArray(q.known) ? [...new Set(q.known.filter((k) => typeof k === 'string' && /^[a-z]{1,20}$/.test(k)))].slice(0, 40) : [], geo: geoOf(q.geo), gold: Number.isSafeInteger(q.gold) && q.gold >= 0 ? q.gold : GOLD, floor: floorOf(q.floor), has: hasOf(q.has), l6: slipsOf(q.l6) }; };
export function openSave(st) {
  const read = (k) => { try { return JSON.parse(st().getItem(k)); } catch { return null; } }, write = (v) => { try { st().setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } };
  // before 27 Dec each thing lay under a key of its own (person, name, lang, vol, sens)
  const old = () => { const g = (k) => read('game-review/place/' + k); return { person: g('person'), name: g('name'), lang: g('lang'), settings: { vol: g('vol'), sens: g('sens') } }; };
  const found = read(KEY); let D = whole(isObj(found) ? found : old());
  return {
    get: (k) => D[k], all: () => D, kept: true,
    set(o) { D = whole({ ...D, ...o, settings: { ...D.settings, ...(o.settings || {}) } }); this.kept = !this.shut && write(D); return this.kept; },
  };
}
export const save = openSave(() => localStorage);   // (shut: another tab has the house now, nothing is written from here: onetab.js)
