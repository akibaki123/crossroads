// What he picked on a PC's desktop for a game that asks first (rooms/pc/tire.js writes it, door/index.js hands it to the game's opener). Remembered in this browser.
const KEY = 'game-review/place/pick'; let kept = {}; try { kept = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { /* none */ }
// Tire's levels: what its folder holds. Matrix needs data/MM_DATA.js from its maker; when that file is there, a line here is all it takes
export const LEVELS = [['reef', 'REEF'], ['mtn', 'MOUNTAIN']];
export const PICK = { tire: { area: LEVELS.some(([k]) => kept.tire && kept.tire.area === k) ? kept.tire.area : 'reef' } };
export function pick(id, d) { Object.assign(PICK[id], d); try { localStorage.setItem(KEY, JSON.stringify(PICK)); } catch (e) { /* full, or not allowed */ } }
// a ride: the whole level, its five stretches in one go, another one every time (his 23 Dec 23:53: "auto 5 stretch set thats about 20 mins per each place random seed and thats it")
export const ride = () => ({ ...PICK.tire, all: true, track: 1 + Math.floor(Math.random() * 999999) });
