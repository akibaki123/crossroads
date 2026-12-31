// KVALITET (the looks round, 22 Dec): NIZAK / SREDNJI / VISOK, his choice in PODEŠAVANJA and MENI, kept in his browser (settings.quality). Until he
// chooses, the game picks: a first guess from the graphics card's name, then one step down whenever the picture has been slow for some seconds,
// never up by itself (settings.qAuto remembers where it ended). Pure but for the card's name, so test/quality-check.mjs runs it in Node.
export const LEVELS = [[0, 'NIZAK'], [1, 'SREDNJI'], [2, 'VISOK']];
export const WATCH = { FPS: 32, BAD: 5, OF: 6, GRACE: 5 };   // a second is bad under FPS; BAD of the last OF seconds bad: a step down; GRACE seconds looked past after a start, a step or a gap

const ok = (q) => q === 0 || q === 1 || q === 2;
// a software renderer, then the built-in and phone chips; anything else starts at VISOK
export function guess(name) {
  const s = String(name || '');
  if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(s)) return 0;
  if (/mali|powervr|videocore|adreno.{0,6}[3-6]\d\d|intel.{0,24}(hd|uhd|gma)/i.test(s)) return 1;
  return 2;
}
export function gpuName(renderer) {
  try { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch { return ''; }
}
// fixed: a level a test asks for (?q=0|1|2) or the film mode's, which neither his settings nor the watch touch
export function createQuality({ settings, save = () => {}, apply = () => {}, gpu = '', fixed = null }) {
  const Q = { level: ok(fixed) ? fixed : ok(settings.quality) ? settings.quality : ok(settings.qAuto) ? settings.qAuto : guess(gpu) };
  let lent = false, n = 0, t = 0, skip = WATCH.GRACE, bad = [];
  const go = (q) => { if (q === Q.level) return; Q.level = q; apply(q); };
  const clear = () => { n = 0; t = 0; bad = []; skip = WATCH.GRACE; };
  Q.auto = () => !ok(fixed) && !ok(settings.quality);
  Q.set = (q) => { if (!ok(q)) return; settings.quality = q; save(settings); clear(); go(q); };
  // (from the place he walks in) a level for this visit, nothing of it kept here; anything that is no level: his own again. What he then presses in the game's menu counts
  Q.lend = (q) => { const had = lent; lent = ok(q); if (!lent && !had) return; fixed = lent ? q : null; clear(); go(lent ? q : ok(settings.quality) ? settings.quality : ok(settings.qAuto) ? settings.qAuto : guess(gpu)); };
  // once a frame: the time since the last one, s. playing: a game is on the screen. Returns the new level when it steps down
  Q.frame = (gap, playing = true) => {
    if (!Q.auto() || Q.level === 0) return null;
    if (!playing || !(gap > 0) || gap > 1) { clear(); return null; }   // (another window, the menu, a long stall: not a slow card)
    if (skip > 0) { skip -= gap; return null; }
    n++; t += gap; if (t < 1) return null;
    bad.push(n / t < WATCH.FPS); if (bad.length > WATCH.OF) bad.shift(); n = 0; t = 0;
    if (bad.filter(Boolean).length < WATCH.BAD) return null;
    clear(); const q = Q.level - 1; settings.qAuto = q; save(settings); go(q); return q;
  };
  return Q;
}
