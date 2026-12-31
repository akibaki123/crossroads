// THE DANCER on the round stage: her two copies (near.glb 83k triangles, far.glb 30k), her moves (moves.js), her face, mouth and hair (face.js). Her one-minute show goes by the house's clock, so everybody sees the same moment of it;
// where her eyes go is each screen's own: she looks at who looks at her, if he isn't behind her. Nothing is fetched before somebody is in the entrance (the near one: in the club), and nothing of her moves while nobody sees her.
// The light on her is her own (LIGHT): the house has three lamps for people and hands them to whoever stands near, so she would change colour as one walks about.
import * as THREE from 'three';
import { makeDancer } from './moves.js';
import { makeFace, mood, makeMouth, splitHair, PARTS } from './face.js';
import { LOOP } from './moves.js';
const V = THREE.Vector3, Q = THREE.Quaternion, Y = new V(0, 1, 0), X = new V(1, 0, 0), FILES = { near: new URL('./near.glb', import.meta.url).href, far: new URL('./far.glb', import.meta.url).href };
// NEAR / BACK: nearer than this (m, from the pole) the whole her, further than that the light one again; RATE: how often she is moved for who is far
export const SEEN = { NEAR: 4.6, BACK: 5.2, RATE: 1 / 30 };
// key: from over her head, on the side of whoever looks; fill: the low lamps at the stage's edge; rim: from behind, going slowly through the colours of the stage's lamps
const LIGHT = { key: [1.0, 0.80, 0.70, 2.7], fill: [1.0, 0.62, 0.60, 1.0], rim: [[1.0, 0.34, 0.60], [0.62, 0.36, 1.0], [1.0, 0.56, 0.26]], rimK: 3.0, amb: [0.20, 0.115, 0.15], round: 14 };
const s1 = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

// ---- her light, in the shader: the three lamps of the scene are left out, these are put in
const U = { uHerDir: { value: [new V(0, 0, 1), new V(0, 0, 1), new V(0, 0, 1)] }, uHerCol: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color()] }, uHerAmb: { value: new THREE.Color(...LIGHT.amb).multiplyScalar(Math.PI) } };
const CHUNK = THREE.ShaderChunk.lights_fragment_begin.replace('NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0', '1').replace(/NUM_(POINT|SPOT|DIR|HEMI|SUN)_LIGHTS/g, '0').replace('getAmbientLightIrradiance( ambientLightColor )', 'uHerAmb')
  .replace('#if defined( RE_IndirectDiffuse )', [0, 1, 2].map((i) => `directLight.direction = uHerDir[ ${i} ]; directLight.color = uHerCol[ ${i} ]; directLight.visible = true; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );`).join('\n') + '\n#if defined( RE_IndirectDiffuse )');
function dress(m, env) {
  m.envMap = env; m.envMapIntensity = 0.3; if (m.alphaTest > 0) m.alphaToCoverage = true; if (m.anisotropy) m.specularIntensity = 0.3;
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.fragmentShader = 'uniform vec3 uHerDir[ 3 ];\nuniform vec3 uHerCol[ 3 ];\nuniform vec3 uHerAmb;\n' + sh.fragmentShader.replace('#include <lights_fragment_begin>', CHUNK); }; m.customProgramCacheKey = () => 'her';
}
// what is mirrored in what shines on her: a dark red room with the ring of lamps over her head and two warm glows low down
function mirror() {
  const W = 64, H = 32, a = new Uint16Array(W * H * 4), h = THREE.DataUtils.toHalfFloat; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const up = (j + 0.5) / H * 2 - 1, az = (i + 0.5) / W * 6.2832, ring = Math.exp(-(((up - 0.62) / 0.09) ** 2)) * (0.45 + 0.55 * Math.max(0, Math.cos(az * 3)) ** 2) * 7, low = Math.exp(-(((up + 0.12) / 0.16) ** 2)) * Math.max(0, Math.cos(az * 2)) ** 4 * 1.8, k = (j * W + i) * 4; a[k] = h(0.16 + 0.1 * up + ring + low); a[k + 1] = h(0.05 + 0.03 * up + ring * 0.62 + low * 0.6); a[k + 2] = h(0.08 + 0.04 * up + ring * 0.68 + low * 0.45); a[k + 3] = h(1); }
  const t = new THREE.DataTexture(a, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true; return t;
}
let ENV = null, LOADER = null;
async function load(url, breath) {
  if (!LOADER) LOADER = Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js')]).then(([{ GLTFLoader }, { MeshoptDecoder }]) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder));
  const r = await fetch(url); if (!r.ok) throw new Error('dancer ' + r.status); const b = await r.arrayBuffer(); await breath(); const root = (await (await LOADER).parseAsync(b, '')).scene; await breath(); ENV = ENV || mirror();
  const done = new Set(); root.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = false; const A = o.geometry.attributes; if (!done.has(o.material)) { done.add(o.material); dress(o.material, ENV); }
    for (const k in A) { const q = A[k]; if (k === 'skinIndex' || (q.array instanceof Float32Array && !q.isInterleavedBufferAttribute)) continue; const n = new Float32Array(q.count * q.itemSize); for (let i = 0; i < q.count; i++) for (let j = 0; j < q.itemSize; j++) n[i * q.itemSize + j] = q.getComponent(i, j); o.geometry.setAttribute(k, new THREE.BufferAttribute(n, q.itemSize)); } });   // (the face moves its points itself, so they are plain numbers)
  await breath(); return root;
}
// ---- what her face does in the long show (the pole part's own moods, a smile for whoever she waves at, a kiss)
const feel = (F, T) => { const u = T % F.total, on = (a, b, c, d) => s1((u - a) / (b - a)) * (1 - s1((u - c) / (d - c))), A = mood('show', Math.min(34.9, LOOP.from + u)), B = mood('idle', T), k = s1((u - F.a) / 1.2) * (1 - s1((u - F.total + 0.6) / 0.6)), o = {}; for (const n in A) o[n] = A[n] + (B[n] - A[n]) * k;
  const near = Math.max(on(F.a + 4, F.a + 5, F.a + 6.4, F.a + 7), on(F.a + 9.4, F.a + 10, F.d, F.d + 1)); o.smile = Math.max(o.smile, 0.95 * near, 0.6 * on(F.d, F.d + 1, F.k, F.k + 1)); o.open = Math.max(o.open * (1 - k), 0.65 * near); o.calm *= 1 - near;
  const kiss = on(F.k + 1.2, F.k + 1.7, F.k + 2.7, F.k + 3.0); o.smile *= 1 - 0.8 * kiss; o.open *= 1 - kiss; o.smile = Math.max(o.smile, on(F.k + 2.9, F.k + 3.3, F.k + 4.6, F.k + 5.2)); o.wink = Math.max(on(F.a + 11.0, F.a + 11.1, F.a + 11.3, F.a + 11.48), on(F.k + 3.3, F.k + 3.4, F.k + 3.62, F.k + 3.8)); if (on(F.a + 10.8, F.a + 10.9, F.a + 11.6, F.a + 11.7) || on(F.k + 3.1, F.k + 3.2, F.k + 3.9, F.k + 4)) o.blink = 0; return o; };
const nm = (x) => x.name.replace(/^mixamorig:?/, ''), bonesOf = (root) => { root.updateMatrixWorld(true); const l = []; root.traverse((o) => { if (o.isBone) l.push({ o, n: nm(o), p: o.parent.isBone ? nm(o.parent) : null, w: o.getWorldQuaternion(new Q()), at: o.getWorldPosition(new V()) }); }); const by = {}; for (const x of l) by[x.n] = x; for (const x of l) x.up = x.p ? by[x.p] : null; return l; };

export class Dancer {
  // o: { at: [x y z] in the world, group: what she is drawn in, breath: a frame goes by, blob: the texture of a soft shadow }
  constructor(o) { this.o = o; this.at = new V(...o.at); this.hold = new THREE.Group(); this.hold.position.copy(this.at); o.group.add(this.hold); this.C = {}; this.asked = {}; this.girl = null; this.acc = 0; this.fresh = true; this.gaze = { y: 0, p: 0 }; this.locks = []; this.tip = new V(); this.tv = new V(); this.eye = new V(); this.head = new V(this.at.x, this.at.y + 1.55, this.at.z); this.head0 = this.head.clone(); this.hip = new V();
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: o.blob, transparent: true, depthWrite: false, opacity: 0.6 })); this.blob.rotation.x = -Math.PI / 2; this.blob.visible = false; this.blob.renderOrder = 1; this.hold.add(this.blob); }
  // which: 'far' | 'near'. Fetched once; a line that broke is tried again after a while
  want(which) {
    if (this.asked[which]) return; this.asked[which] = true; const br = this.o.breath;
    load(FILES[which], br).then(async (root) => { splitHair(root); await br(); const L = bonesOf(root); if (!this.girl) { const rest = {}, par = {}; for (const x of L) { rest[x.n] = x.at; par[x.n] = x.p; } this.rest = rest; const g = makeDancer(rest, par); await g.ready(br); g.pose('tour', 40); await br(); this.girl = g; this.F = g.tourParts(); }
      const c = { root, bones: L, face: () => {}, mouth: () => {} }; if (which === 'near') { let skin = null, head = null; root.traverse((o) => { if (o.isSkinnedMesh && o.name === 'Face') skin = o; if (o.isBone && /Head$/.test(o.name)) head = o; }); if (head) c.mouth = makeMouth(head); if (skin) { c.face = makeFace(skin, [this.rest.LeftEye, this.rest.RightEye]); await br(); } root.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial && !o.material.envMap) dress(o.material, ENV); o.frustumCulled = false; }); }
      root.traverse((o) => { if (o.isMesh) o.onBeforeRender = (r, sc, cam) => this.lit(cam); }); root.visible = false; this.hold.add(root); if (this.o.warm) await this.o.warm(root); this.C[which] = c; }).catch((e) => { console.warn('dancer', e); setTimeout(() => { this.asked[which] = false; }, 15000); });
  }
  get ready() { return !!this.C.far || !!this.C.near; }
  // her light for one pair of eyes, whoever's they are
  lit(cam) { const d = U.uHerDir.value, c = U.uHerCol.value, e = cam.matrixWorld.elements, h = this.head, w = _a.set(e[12] - h.x, 0, e[14] - h.z); if (w.lengthSq() < 1e-6) w.set(0, 0, 1); w.normalize(); _b.set(w.z, 0, -w.x);
    d[0].copy(w).multiplyScalar(0.75).addScaledVector(_b, 0.55).addScaledVector(Y, 0.95); d[1].copy(w).addScaledVector(_b, -0.35).addScaledVector(Y, -0.30); d[2].copy(w).multiplyScalar(-1).addScaledVector(_b, -0.55).addScaledVector(Y, 0.55); for (const q of d) q.normalize().transformDirection(cam.matrixWorldInverse);
    const R = LIGHT.rim, t = (this.T || 0) / LIGHT.round * R.length, i = Math.floor(t) % R.length, k = s1((t % 1) * 1.6), a = R[i], b = R[(i + 1) % R.length], P = Math.PI / 3; c[0].setRGB(...LIGHT.key.slice(0, 3)).multiplyScalar(LIGHT.key[3] * P); c[1].setRGB(...LIGHT.fill.slice(0, 3)).multiplyScalar(LIGHT.fill[3] * P); c[2].setRGB(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k).multiplyScalar(LIGHT.rimK * P); }
  // now: the house's clock; eye: whose eyes (x y z), seen: is the stage in the picture
  frame(dt, now, eye, seen) {
    if (!this.girl || !this.ready || !seen) { this.fresh = true; return; } const d = Math.hypot(eye.x - this.at.x, eye.z - this.at.z), was = this.close; this.close = d < (was ? SEEN.BACK : SEEN.NEAR); const c = (this.close && this.C.near) || this.C.far || this.C.near, o = c === this.C.near ? this.C.far : this.C.near; if (o) o.root.visible = false; const now2 = !c.root.visible; c.root.visible = true; if (now2) this.fresh = this.fresh || !this.P;
    this.acc += dt; if (c === this.C.far && !this.fresh && !now2 && this.acc < SEEN.RATE) return; const st = Math.min(this.acc, 0.1); this.acc = 0; this.T = now; const P = this.pose(now, st, eye, c); this.P = P;
    const q1 = _q1, q2 = _q2; for (const x of c.bones) { q2.copy(P.W[x.n]).multiply(x.w); if (x.up) { q1.copy(P.W[x.p]).multiply(x.up.w).invert(); x.o.quaternion.copy(q1.multiply(q2)); } else { x.o.quaternion.copy(q2); x.o.position.copy(P.hip); } }
    this.head.copy(P.P.Head).add(this.at); const h = P.hip, up = Math.max(0, Math.min(P.P.LeftFoot.y, P.P.RightFoot.y) - 0.1); this.blob.visible = true; this.blob.position.set((P.P.LeftFoot.x + P.P.RightFoot.x + h.x) / 3, 0.012, (P.P.LeftFoot.z + P.P.RightFoot.z + h.z) / 3); const w = 0.75 + up * 0.5; this.blob.scale.set(w, w, 1); this.blob.material.opacity = 0.62 / (1 + up * 2.2);
  }
  // the moves, then what isn't in them: her eyes and head go a little to who looks, her hair hangs and swings
  pose(t, dt, eye, c) {
    const P = this.girl.pose('tour', t), W = P.W, at0 = P.P, rest = this.rest, fe = feel(this.F, t), fresh = this.fresh; c.face(fe); c.mouth(fe.open || 0); const off = (b) => _a.copy(rest[b]).sub(rest.Head);
    _b.set(eye.x, eye.y, eye.z).sub(this.at).sub(_c.copy(at0.LeftEye).add(at0.RightEye).multiplyScalar(0.5)).applyQuaternion(_q1.copy(W.Head).invert()); const y = Math.atan2(_b.x, _b.z), p = Math.atan2(_b.y, Math.hypot(_b.x, _b.z)), seen = Math.abs(y) < 1.05, lim = (v, m) => m * Math.tanh(v / m), k = fresh ? 1 : 1 - Math.exp(-dt * 5), G = this.gaze; G.y += ((seen ? y : 0) - G.y) * k; G.p += ((seen ? p : 0) - G.p) * k;
    const hy = lim(G.y * 0.45, 0.26), hp = lim(G.p * 0.4, 0.12), ey = lim(G.y - hy, 0.20) + fe.ex * (seen ? 0.35 : 1), ep = lim(G.p - hp, 0.10) + fe.ey * (seen ? 0.35 : 1); W.Head = W.Head.clone().multiply(_q1.setFromAxisAngle(Y, hy)).multiply(_q2.setFromAxisAngle(X, -hp));
    for (const b of ['LeftEye', 'RightEye', 'HairSwing']) { if (!rest[b]) continue; at0[b] = at0.Head.clone().add(off(b).applyQuaternion(W.Head)); W[b] = W.Head.clone(); } for (const b of ['LeftEye', 'RightEye']) W[b].multiply(_q1.setFromAxisAngle(Y, ey)).multiply(_q2.setFromAxisAngle(X, -ep));
    const tip = this.tip, tv = this.tv, want = _a.copy(HANG).applyQuaternion(W.Head).multiplyScalar(0.7).addScaledVector(Y, -0.048).setLength(0.16).add(at0.HairSwing); if (fresh || tip.distanceTo(want) > 0.3) { tip.copy(want); tv.set(0, 0, 0); } for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; i < n; i++) { tv.addScaledVector(_b.copy(want).sub(tip), 150 * h).multiplyScalar(Math.exp(-7.5 * h)); tip.addScaledVector(tv, h); }
    _b.copy(tip).sub(at0.HairSwing).normalize(); _q1.setFromUnitVectors(_a.copy(HANG).applyQuaternion(W.Head).normalize(), _b); const a = 2 * Math.acos(Math.min(1, Math.abs(_q1.w))), most = 0.24 * Math.tanh(a / 0.24); if (a > 1e-4) _q1.slerp(_q2.identity(), 1 - most / a); W.HairSwing = _q1.clone().multiply(W.Head);
    for (let i = 0; i < PARTS; i++) { const n = 'Hair' + i; if (!rest[n]) continue; const s = this.locks[i] ||= { p: new V(), v: new V() }, an = (i + 0.5) / PARTS * Math.PI * 2, o = at0[n] = at0.Head.clone().add(off(n).applyQuaternion(W.Head)), out = _d.set(Math.sin(an), 0, Math.cos(an)).applyQuaternion(W.Head), rst = _e.copy(HANG).applyQuaternion(W.Head), aim = _f.copy(rst).multiplyScalar(0.72).addScaledVector(Y, -0.045).setLength(0.16).add(o);
      if (fresh || s.p.distanceTo(aim) > 0.3) { s.p.copy(aim); s.v.set(0, 0, 0); } const K = 125 + 60 * ((i * 0.37) % 1), D = 6.2 + 2.5 * ((i * 0.61) % 1); for (let j = 0, m = Math.max(1, Math.ceil(dt / 0.008)), h = dt / m; j < m; j++) { s.v.addScaledVector(_b.copy(aim).sub(s.p), K * h).multiplyScalar(Math.exp(-D * h)); s.p.addScaledVector(s.v, h); }
      _b.copy(s.p).sub(o); const base = _b.dot(out) - rst.dot(out); _b.addScaledVector(out, (base < 0 ? Math.max(base, -0.010) : 0.075 * Math.tanh(base / 0.075)) - base).normalize(); _q1.setFromUnitVectors(rst.normalize(), _b); const g = 2 * Math.acos(Math.min(1, Math.abs(_q1.w))), mo = 0.5 * Math.tanh(g / 0.5); if (g > 1e-4) _q1.slerp(_q2.identity(), 1 - mo / g); W[n] = _q1.clone().multiply(W.Head); }
    this.fresh = false; return P;
  }
  dispose() { this.o.group.remove(this.hold); }
}
const HANG = new V(0, -0.16, 0), _a = new V(), _b = new V(), _c = new V(), _d = new V(), _e = new V(), _f = new V(), _q1 = new Q(), _q2 = new Q();
