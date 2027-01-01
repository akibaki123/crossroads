// THE TOWN IS MADE IN BITES while he still walks about in the house (src/town.js): both pages share one thread and one graphics card, so whatever is made in one go stops the house's picture for as long (his 1 Jan: in front of the open
// Mammoth "its like a PROMAJA of lag is hitting you": the whole casino was built there, 48 stops, the longest over a second).
// Everything that builds says `await rest()` between two steps (in a hot loop `if (due()) await pause()`): when this bite has taken as long as the house allows (HOUSE.bite(), ms), the rest waits until the house has drawn its next picture.
// For the graphics card the same: `await drawn(renderer)` waits, without stopping anything, until it has done all it was given.
// Without a house (bay.html by itself, Node) nothing waits: due() is always false.
const HOUSE = (() => { try { return (typeof window !== 'undefined' && window.frameElement && window.frameElement.HOUSE) || null; } catch { return null; } })(), ON = !!(HOUSE && HOUSE.bite);
let since = ON ? performance.now() : 0;
export const due = () => ON && performance.now() - since > HOUSE.bite();
// until the house has drawn once more: its next picture first, then the bite (a message comes after the picture is handed over). A page nobody sees draws none: then a clock
const port = ON ? new MessageChannel() : null, Q = []; if (port) port.port1.onmessage = () => { const f = Q.shift(); if (f) f(); };
export const pause = () => (!ON ? Promise.resolve() : new Promise((ok) => { let gone = false; const go = () => { if (gone) return; gone = true; clearTimeout(t); Q.push(() => { since = performance.now(); ok(); }); port.port2.postMessage(0); }, t = setTimeout(go, 150); HOUSE.next(go); }));
export const rest = () => (due() ? pause() : undefined);
// at least one picture of the house, then until the card is through with what this page gave it. most: s, then it goes on anyway
export async function drawn(renderer, most = 10) {
  if (!ON) return; const gl = renderer.getContext(), f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); const t0 = performance.now(); await pause();
  while (f && !gl.isContextLost() && performance.now() - t0 < most * 1000 && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED) await pause(); if (f) gl.deleteSync(f);
}
