// A game's first picture made ready without the page standing still (only inside the place; loaded by shared/seat.js: SEAT.prepare(), SEAT.shaders(), SEAT.ahead()).
// The first time three.js draws a thing it waits for that thing's shader and hands its pictures and shapes to the graphics card, all in one frame: a quarter of a second to two. Here the shaders are
// asked for a few at a time and built by the card beside the room's own frames, the pictures go over one by one, and then the things are drawn into nowhere a few at a time, each few in a gap between
// two frames of the room.
const SEAT = window.SEAT, GAP = 7; // ms of work in one gap
const isDrawn = (o) => o.isMesh || o.isPoints || o.isLine || o.isSprite, drawables = (scene) => { const L = []; scene.traverseVisible((o) => { if (isDrawn(o)) L.push(o); }); return L; };
const at = (R, t, f) => { const was = R.getRenderTarget(); R.setRenderTarget(t); try { return f(); } finally { R.setRenderTarget(was); } };
const matsOf = (o) => (Array.isArray(o.material) ? o.material : [o.material]).filter(Boolean), isTex = (t) => t && t.isTexture && !t.isRenderTargetTexture && !t.isCubeTexture;
// a stretch of small jobs, as many as fit in a gap
async function few(L, f, stop = null, ms = GAP) { for (let i = 0; i < L.length;) { await SEAT.rest(ms); if (stop && stop()) return; const t0 = performance.now(), much = SEAT.hurry ? 60 : ms * 0.6; do { try { f(L[i]); } catch (err) { console.warn('[ahead]', err); } i++; } while (i < L.length && performance.now() - t0 < much); } }
const asked = new WeakMap(); // renderer -> the materials seen in this state (a level of quality asks for all of them again: `again`)
export async function shaders(R, scene, cam, { target = null, again = false, stop = null } = {}) {
  R.debug.checkShaderErrors = false; let S = asked.get(R); if (!S || again) asked.set(R, S = new Set()); const L = [];
  scene.traverse((o) => { if (!isDrawn(o)) return; const k = matsOf(o).map((m) => m.uuid).join() + (o.isInstancedMesh ? 'i' : '') + (o.isSkinnedMesh ? 's' : '') + (o.receiveShadow ? 'r' : '') + (o.geometry && o.geometry.attributes.color ? 'c' : ''); if (!S.has(k)) { S.add(k); L.push(o); } });
  await few(L, (o) => at(R, target, () => R.compile({ traverse: (f) => f(o), traverseVisible() {} }, cam, scene)), stop);
}
export async function ahead(R, scene, cam, { target = null, list = drawables(scene) } = {}) {
  await shaders(R, scene, cam, { target }); await SEAT.built(); if (SEAT.hurry) return; // (he waits: the first picture does the rest in one go, which is quicker in all)
  const T = new Set(); for (const o of list) for (const m of matsOf(o)) { for (const k in m) if (isTex(m[k])) T.add(m[k]); for (const k in m.uniforms || {}) { const v = m.uniforms[k].value; if (isTex(v)) T.add(v); } }
  for (const t of T) { if (SEAT.hurry) return; const i = t.image; if (!i || !(i.width > 0)) continue; await SEAT.rest(4 + i.width * i.height / 4e5); try { R.initTexture(t); } catch (err) { console.warn('[ahead]', err); } }
  let masks = null; const off = () => { masks = list.map((o) => o.layers.mask); for (const o of list) o.layers.mask = 0; }, on = () => list.forEach((o, k) => { o.layers.mask = masks[k]; }), N = list.map((_, i) => i);
  for (let i = 0; i < N.length && !SEAT.hurry;) {
    await SEAT.rest(GAP + 2); const t0 = performance.now(); off();
    try { do { const o = list[i], hid = [], cull = o.frustumCulled; for (let p = o; p; p = p.parent) if (!p.visible) { p.visible = true; hid.push(p); } o.layers.mask = masks[i]; o.frustumCulled = false; try { at(R, target, () => R.render(scene, cam)); } catch (err) { console.warn('[ahead]', err); } o.layers.mask = 0; o.frustumCulled = cull; for (const p of hid) p.visible = false; i++; } while (i < N.length && performance.now() - t0 < GAP * 0.6); } finally { on(); }
  }
}
// the pinballs draw through three's EffectComposer: the first time one is asked to draw, all of the above happens instead, and the game's own frames wait until it is done
export async function prepare() {
  const [{ EffectComposer }, T] = await Promise.all([import('three/addons/postprocessing/EffectComposer.js'), import('three')]), draw = EffectComposer.prototype.render, done = new WeakSet(); let busy = false;
  EffectComposer.prototype.render = function (...a) {
    if (done.has(this) || SEAT.isReady || (!busy && SEAT.hurry)) { done.add(this); return draw.apply(this, a); } // (he is sitting there waiting: straight on)
    if (busy) return; busy = true; SEAT.hold(true);
    const C = this, R = C.renderer, P = C.passes.find((p) => p.scene && p.camera), list = P ? drawables(P.scene) : [];
    (async () => {
      try {
        if (P) await ahead(R, P.scene, P.camera, { target: C.readBuffer, list });
        const quad = new T.PlaneGeometry(2, 2), cam = new T.Camera(), last = C.passes.filter((p) => p.enabled !== false).pop();
        for (const t of [C.readBuffer, null]) { const S = new T.Scene(); for (const p of C.passes) if (p !== P && (p === last) === (t === null)) for (const v of Object.values(p)) for (const m of Array.isArray(v) ? v : [v]) if (m && m.isMaterial) S.add(new T.Mesh(quad, m)); await shaders(R, S, cam, { target: t, again: true }); } await SEAT.built();
        if (P && !SEAT.hurry) { const masks = list.map((o) => o.layers.mask); await SEAT.rest(14); for (const o of list) o.layers.mask = 0; try { draw.apply(C, a); } finally { list.forEach((o, k) => { o.layers.mask = masks[k]; }); } await SEAT.rest(12); } // (the bloom and the rest once, over an empty picture)
      } catch (err) { console.warn('[ahead]', err); }
      done.add(C); busy = false; SEAT.hold(false);
    })();
  };
}
