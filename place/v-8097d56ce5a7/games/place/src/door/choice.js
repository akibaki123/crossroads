// What he picked on a PC's desktop for a game that asks first (rooms/pc/tire.js writes it, door/index.js hands it to the game's opener): the level and which of its five tracks. Remembered in this browser.
const KEY = 'game-review/place/pick'; let kept = {}; try { kept = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { /* none */ }
export const PICK = { tire: { area: kept.tire && kept.tire.area === 'mtn' ? 'mtn' : 'reef', stretch: kept.tire && [1, 2, 3, 4, 5].includes(kept.tire.stretch) ? kept.tire.stretch : 1 } };
export function pick(id, d) { Object.assign(PICK[id], d); try { localStorage.setItem(KEY, JSON.stringify(PICK)); } catch (e) { /* full, or not allowed */ } }
