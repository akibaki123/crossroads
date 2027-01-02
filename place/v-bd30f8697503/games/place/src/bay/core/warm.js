// EVERYTHING IS READY BEFORE HE STEPS OUT (main.js, ready): shapes, pictures and shaders are with the graphics card, the first picture has been drawn. In the house it happens while he still walks about in there, so it goes in bites (breath.js):
// a shader, a few shapes or pictures, then the card is waited for, without stopping the house; a shader is begun and left to the card's own threads, and nothing is drawn with it before it is done.
import * as THREE from 'three';
import { rest, pause, drawn } from './breath.js';
import { bodySteps } from '../../../../mau-mau/src/view/bodies.js';
import { Q } from '../../../../mau-mau/src/view/mats.js';
import { CAST_BY_ID } from '../../../../mau-mau/src/view/cast.js';
import { customOf } from '../../../../mau-mau/src/view/custom.js';
// his own body, a step at a time (people/walker.js finds it made)
export function* hisBody(id) { const spec = CAST_BY_ID[id] || (customOf(id) || {}).spec || CAST_BY_ID.zoki; yield* bodySteps(spec, !!Q.low); yield* bodySteps(spec, true); }
const LAYER = 30, LOT = 32, SHARE = 8e6;   // things a bite; bytes of pictures and shapes a bite, about
const drawable = (o) => (o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.geometry;
const mats = (o) => (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []);
const sizeOf = (t) => { const i = t.image || {}; return (i.width || i.videoWidth || 0) * (i.height || i.videoHeight || 0) * (i.depth || 1) * 4 * (t.type === THREE.FloatType ? 4 : t.type === THREE.HalfFloatType ? 2 : 1) * (t.generateMipmaps ? 1.34 : 1); };
const weigh = (g) => { let n = g.index ? g.index.array.byteLength : 0; for (const k in g.attributes) n += (g.attributes[k].array || g.attributes[k].data.array).byteLength; return n; };
// the pictures of everything there is, each once
function picturesOf(scene) { const S = new Set(), add = (v) => { if (v && v.isTexture && !v.isRenderTargetTexture && v.image && v.version > 0) S.add(v); }; scene.traverse((o) => { for (const m of mats(o)) { for (const k in m) add(m[k]); if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (Array.isArray(v)) v.forEach(add); else add(v); } } }); return [...S]; }
// the lights that shine: another number of them would make every shader anew
function lightsOf(scene) { const L = []; scene.traverseVisible((o) => { if (o.isLight) L.push(o); }); return L; }
// the shaders of the small rooms that are mirrored in brass and chrome (games/*-kit/stuff.js: gloss, longdog/kit.js): begun early and waited for, so that none of those rooms stops the page for them. -> call it when everything is made
export async function mirrors(R) {
  const P = new THREE.PMREMGenerator(R), L = new Set(), s = new THREE.Scene(), box = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), cam = new THREE.PerspectiveCamera(), t = new THREE.WebGLCubeRenderTarget(4, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace }); let out = null;
  const begin = (m) => { const q = new THREE.Mesh(box.geometry, m), was = R.getRenderTarget(); R.setRenderTarget(t, 0); try { return R.compileAsync(q, cam).catch(() => {}); } finally { R.setRenderTarget(was); } };
  try { await begin(box.material); await drawn(R); s.add(box); P._renderCube = (a, b, m) => { L.add(m); }; out = P.fromScene(s, 0.01, 0.1, 10, { size: 16 }); await rest(); await Promise.race([Promise.all([...L].map(begin)), new Promise((r) => setTimeout(r, 4000))]); await drawn(R); } catch (err) { console.warn('[bay] mirrors:', err); }
  return () => { P.dispose(); if (out) out.dispose(); t.dispose(); box.geometry.dispose(); box.material.dispose(); };
}
export async function warmTown({ scene, cam, renderer: R, late = 15, few = false }) {
  // ---- where everything stands
  for (const o of [...scene.children]) { o.updateMatrixWorld(); await rest(); } await pause();
  // ---- shaders: begun a few things at a time, then waited for
  const all = []; scene.traverse((o) => { if (drawable(o)) all.push(o); }); await rest();
  const seen = new Set(), P = [], holder = new THREE.Object3D(), lights = lightsOf(scene); let lot = [];
  const begin = () => { if (!lot.length) return false; const n = R.info.programs.length, kids = scene.children; holder.children = lot; scene.children = lights; lot = []; try { P.push(R.compileAsync(holder, cam, scene).catch(() => {})); } finally { scene.children = kids; } return R.info.programs.length > n; };   // (the scene is only asked for its lights and its mist)
  const key = (o, m) => m.uuid + (o.isInstancedMesh ? 'i' : o.isBatchedMesh ? 'b' : o.isSkinnedMesh ? 's' : '') + o.receiveShadow + !!o.geometry.morphAttributes.position, take = async (q, k) => { if (seen.has(k)) return; seen.add(k); lot.push(q); if (begin()) await drawn(R); else await rest(); };   // (one new shader, then the house's picture: they are what the card's side of the browser is longest at)
  for (const o of all) await take(alone(o), mats(o).map((m) => key(o, m)).join());
  begin(); if (R.shadowMap.enabled) { const t = new THREE.WebGLRenderTarget(4, 4), to = R.getRenderTarget(); for (const o of all) if (o.castShadow && o.customDepthMaterial) { R.setRenderTarget(t); const k = 'depth' + key(o, o.customDepthMaterial); if (!seen.has(k)) { seen.add(k); lot.push(alone(o, o.customDepthMaterial)); const more = begin(); R.setRenderTarget(to); if (more) await drawn(R); } R.setRenderTarget(to); } t.dispose(); }
  await rest(); await Promise.race([Promise.all(P), new Promise((r) => setTimeout(r, late * 1000))]); await pause();
  if (few) return;   // (?nowarm, tests: two houses with a town each don't fit into the workspace's memory otherwise)
  // ---- pictures
  { let n = 0; for (const t of picturesOf(scene)) { try { R.initTexture(t); } catch (err) { console.warn('[bay] picture:', err); } if ((n += sizeOf(t)) > SHARE) { n = 0; await drawn(R); } else await rest(); } await drawn(R); }
  // ---- shapes: each drawn once, a triangle of it, into a corner of a picture nobody sees, whether it is in sight or not
  let n = 0; for (const o of all) { lot.push(o); n += weigh(o.geometry); if (lot.length >= LOT || n > SHARE) { touch(scene, cam, R, lot); lot = []; n = 0; await drawn(R); } } if (lot.length) { touch(scene, cam, R, lot); await drawn(R); }
}
// a thing without what hangs on it, for the compiler: it goes through all that is under what it gets
function alone(o, mat = null) { const q = Object.create(o); if (mat) q.material = mat; q.children = []; q.traverse = (f) => f(q); q.traverseVisible = q.traverse; return q; }
function touch(scene, cam, R, L) {
  const kids = scene.children, mask = cam.layers.mask, lights = lightsOf(scene), holder = new THREE.Object3D(), was = L.map((o) => [o, o.visible, o.frustumCulled, o.layers.mask]), shadows = R.shadowMap.needsUpdate, auto = scene.matrixWorldAutoUpdate, lm = lights.map((l) => l.layers.mask);
  const geo = [...new Set(L.map((o) => o.geometry))].filter((g) => g.setDrawRange).map((g) => [g, g.drawRange.start, g.drawRange.count]), many = L.filter((o) => o.isInstancedMesh && o.count > 1).map((o) => [o, o.count]);
  try { for (const o of L) { o.visible = true; o.frustumCulled = false; o.layers.set(LAYER); } for (const l of lights) l.layers.enable(LAYER); for (const [g] of geo) g.setDrawRange(0, 3); for (const q of many) q[0].count = 1;
    holder.children = [...lights, ...L]; scene.children = [holder]; scene.matrixWorldAutoUpdate = false; cam.layers.set(LAYER); R.shadowMap.needsUpdate = false; R.setScissorTest(true); R.setScissor(0, 0, 8, 8); R.render(scene, cam); }
  catch (err) { console.error('[bay] warm:', err); }
  finally { R.setScissorTest(false); scene.children = kids; scene.matrixWorldAutoUpdate = auto; cam.layers.mask = mask; R.shadowMap.needsUpdate = shadows; for (const [g, a, c] of geo) g.setDrawRange(a, c); for (const [o, c] of many) o.count = c; for (const [o, v, f, m] of was) { o.visible = v; o.frustumCulled = f; o.layers.mask = m; } lights.forEach((l, i) => { l.layers.mask = lm[i]; }); }
}
