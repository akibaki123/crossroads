// THE WAY IN: the start menu and the ID card (start/, a part of its own with a picture of its own), or, with ?title or should it fail, nothing (main.js then shows its plain title). While it is up the house loads behind it and is
// drawn once unseen, so that after ENTER nothing is left to wait for. What the two say to each other:
//   mountStart({ canvas, renderer, lang, settings, saved: { record, name } | null, inside: [names], note, snd, onLang, onSettings, onGo() (he has pressed the last button: the walk in begins),
//               onEnter({ record, name, settings }) }) -> { frame(dt), resize(w, h), refresh() (`inside` has changed), dispose() }
// `inside` is empty when it is handed over and fills as soon as the house has answered (the same list all the time). Tests: ?start=<file in test/>.
import * as THREE from 'three';
const local = typeof location !== 'undefined' && /^(localhost|127\.|\[?::1\]?$)/.test(location.hostname);
export async function wayIn({ params, renderer, who, ...o }) {
  const own = local && /^[\w-]+\.js$/.test(params.get('start') || '') ? '../test/' + params.get('start') : ''; let S = null, over = false; if (params.has('title')) return null;
  // the renderer is lent: it comes back as it was
  const R = renderer, grab = () => { const w = { tone: R.toneMapping, exp: R.toneMappingExposure, space: R.outputColorSpace, clear: R.autoClear, shadow: R.shadowMap.enabled, col: R.getClearColor(new THREE.Color()).clone(), a: R.getClearAlpha(), info: R.info.autoReset, rt: R.getRenderTarget(), sc: R.getScissorTest() }; return () => { R.toneMapping = w.tone; R.toneMappingExposure = w.exp; R.outputColorSpace = w.space; R.autoClear = w.clear; R.shadowMap.enabled = w.shadow; R.setClearColor(w.col, w.a); R.info.autoReset = w.info; R.setRenderTarget(w.rt); R.setScissorTest(w.sc); }; }, back = grab();
  const names = [], end = () => { if (over) return; over = true; try { S && S.dispose(); } catch (err) { console.warn('[start]', err); } back(); };
  try {
    const m = await (own ? import(own) : import('./start/index.js'));
    S = await m.mountStart({ renderer, inside: names, ...o, onEnter: (d) => { if (over) return; end(); o.onEnter(d || {}); } }); if (over) end();
  } catch (err) { back(); console.error('[start]', err); return null; }
  if (who) who().then((L) => { if (!over) names.push(...L.filter((n) => !names.includes(n))); if (!over && L.length && S.refresh) S.refresh(); }).catch(() => {});
  let ready = 0; const rt = new THREE.WebGLRenderTarget(32, 18);
  return {
    get up() { return !over; }, resize: (w, h) => { if (!over && S.resize) S.resize(w, h); }, frame(dt) { if (!over) S.frame(dt); }, end,
    // the house stands behind it (`look`: puts the camera where he will stand and shows what is seen from there): its shaders are made beside the menu, then one small picture brings everything onto the card
    warm(scene, cam, look) { if (ready || over) return; ready = 1; look(); R.compileAsync(scene, cam).catch(() => {}).then(() => { if (over) return; const his = grab(); look(); back(); R.setRenderTarget(rt); R.render(scene, cam); his(); rt.dispose(); ready = 2; }); }, get warmed() { return ready === 2; },
  };
}
