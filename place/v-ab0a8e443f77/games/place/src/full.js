// At a PC the whole screen is the game's, and Ctrl+W doesn't close the tab (in Midlane it teaches a spell): full screen by script, asked for in the key press that sits him down, and with it the
// browser's keyboard lock for that one key (Chrome and Edge; elsewhere the browser keeps it, and Midlane has its O). Getting up lets go. If he leaves full screen himself, it isn't asked for again.
let ours = false, no = false;
const off = () => { try { if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); } catch { /* none */ } };
if (typeof document !== 'undefined') document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && ours) { ours = false; no = true; off(); } });
export async function full() { // -> what came of it
  if (no || !document.documentElement.requestFullscreen) return 'no'; try { if (!document.fullscreenElement) { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); ours = true; } } catch { return 'refused'; }
  try { if (navigator.keyboard && navigator.keyboard.lock) { await navigator.keyboard.lock(['KeyW']); return 'locked'; } } catch { /* the key stays the browser's */ } return 'full';
}
// in a game Esc is the game's (its settings, its pause); at the desktop it lets go of full screen and the mouse as ever. Held down it always does
export function gameKeys(on) { if (ours && navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(on ? ['KeyW', 'Escape'] : ['KeyW']).catch(() => {}); }
export function small() { off(); if (ours) { ours = false; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } }
export const fullState = () => ({ ours, no });
