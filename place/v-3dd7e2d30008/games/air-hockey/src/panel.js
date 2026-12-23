// The mouse and sound settings he sets stay set between visits (browser storage, this game's key).

import { STORAGE_KEY } from './config.js';

export function loadSaved() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch { return {}; }
}
