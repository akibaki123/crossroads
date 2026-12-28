// Many things of a few shapes, drawn a shape at a time: the calls of three.js's BatchedMesh, none of its way of drawing. BatchedMesh tells each thing apart by a number the graphics card is handed draw by draw, and on Akiman's
// RX 9070 that number comes out wrong, with WEBGL_multi_draw and without it (28 Dec 2026: people of the bay standing in one another, stiff, a metre up, tiny where a glass belongs). Here a thing's place, colour and number travel with it, as in every
// InstancedMesh, and those are right on his card. No BatchedMesh in the bay: test/bay-drawid.mjs.
//   new Many(most, 0, 0, material, { who })   who: the shader gets `attribute float aWho`, the thing's own number. The two numbers in the middle are BatchedMesh's, not needed.
import * as THREE from 'three';
const FR = new THREE.Frustum(), PM = new THREE.Matrix4(), BALL = new THREE.Sphere(), IM = new THREE.Matrix4();
export class Many extends THREE.Object3D {
  constructor(most, _v, _i, material, { who = false } = {}) {
    super(); this.isBatchedMesh = true; this.type = 'Many'; this.most = most; this.material = material; this.geometry = new THREE.BufferGeometry(); this.who = who;   // (geometry: empty, for whoever disposes of one)
    this.G = []; this.of = new Int32Array(most).fill(-1); this.on = new Uint8Array(most); this.M = new Float32Array(most * 16); this.C = null; this.n = 0; this.moved = this.dyed = false; this.perObjectFrustumCulled = true;
  }
  home() { let o = this; while (o.parent) o = o.parent; return o; }
  get instanceCount() { return this.n; }
  addGeometry(g) { const c = new THREE.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); if (g.index) c.setIndex(g.index); c.computeBoundingSphere(); this.G.push({ g: c, m: null, n: 0, ball: c.boundingSphere }); this.room(this.G.length - 1, 4); return this.G.length - 1; }
  addInstance(gid) { const i = this.n++; if (i >= this.most) throw new Error('Many: more than ' + this.most); this.of[i] = gid; this.on[i] = 1; const M = this.M, o = i * 16; M[o] = M[o + 5] = M[o + 10] = M[o + 15] = 1; this.moved = this.dyed = true; return i; }
  setGeometryIdAt(i, gid) { if (this.of[i] !== gid) { this.of[i] = gid; this.moved = this.dyed = true; } return this; }
  setVisibleAt(i, on) { on = on ? 1 : 0; if (this.on[i] !== on) { this.on[i] = on; this.moved = this.dyed = true; } return this; }
  getVisibleAt(i) { return !!this.on[i]; }
  setMatrixAt(i, m) { this.M.set(m.elements, i * 16); this.moved = true; return this; }
  getMatrixAt(i, m) { return m.fromArray(this.M, i * 16); }
  setColorAt(i, c) { if (!this.C) { this.C = new Float32Array(this.most * 3).fill(1); this.G.forEach((q, k) => this.room(k, q.cap)); this.moved = true; } const o = i * 3; this.C[o] = c.r; this.C[o + 1] = c.g; this.C[o + 2] = c.b; this.dyed = true; return this; }
  // room for so many of one shape
  room(k, cap) {
    const q = this.G[k]; if (q.m) { q.m.removeFromParent(); q.m.dispose(); if (q.who) q.g.dispose(); } q.cap = Math.min(this.most, cap); const m = q.m = new THREE.InstancedMesh(q.g, this.material, q.cap); m.frustumCulled = false; m.count = 0; m.visible = false; m.matrixAutoUpdate = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (this.C) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(q.cap * 3), 3); if (this.who) { q.who = new THREE.InstancedBufferAttribute(new Float32Array(q.cap), 1); q.g.setAttribute('aWho', q.who); } this.add(m); q.m.raycast = () => {};
  }
  // seen: { cam, up, r }: who stands wholly outside this camera's picture is left out (a ball of r metres, its middle `up` over his place)
  fill() {
    const { G, of, M, C } = this; let on = this.on; for (const q of G) q.n = 0;
    if (this.seen) { const { cam, up, r } = this.seen, S = this.see || (this.see = new Uint8Array(this.most)); cam.updateMatrixWorld(); FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); BALL.radius = r; const y0 = this.position.y + up; for (let i = 0; i < this.n; i++) { if (!(S[i] = on[i])) continue; const o = i * 16; BALL.center.set(M[o + 12] + this.position.x, M[o + 13] + y0, M[o + 14] + this.position.z); if (!FR.intersectsSphere(BALL)) S[i] = 0; } on = S; this.dyed = true; }
    else if (Many.cam && this.perObjectFrustumCulled && this.home() === Many.scene) { // what is out of his picture isn't drawn, thing by thing (the big house's hundred people, when he looks past it)
      const S = this.see || (this.see = new Uint8Array(this.most)), cam = Many.cam; cam.updateMatrixWorld(); FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (let i = 0; i < this.n; i++) { if (!(S[i] = on[i])) continue; const b = G[of[i]].ball; BALL.copy(b).applyMatrix4(IM.fromArray(M, i * 16)).applyMatrix4(this.matrixWorld); BALL.radius = BALL.radius * 1.1 + 0.15; if (!FR.intersectsSphere(BALL)) S[i] = 0; } on = S; this.dyed = true; }
    for (let i = 0; i < this.n; i++) if (on[i]) G[of[i]].n++;
    for (let k = 0; k < G.length; k++) { const q = G[k]; if (q.n > q.cap) this.room(k, Math.max(q.n, q.cap * 2)); q.all = q.n; q.n = 0; }
    for (let i = 0; i < this.n; i++) if (on[i]) { const q = G[of[i]], a = q.m.instanceMatrix.array, s = i * 16, o = q.n * 16; for (let j = 0; j < 16; j++) a[o + j] = M[s + j]; if (C) { const c = q.m.instanceColor.array, u = i * 3, v = q.n * 3; c[v] = C[u]; c[v + 1] = C[u + 1]; c[v + 2] = C[u + 2]; } if (this.who) q.who.array[q.n] = i; q.n++; }
    const send = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
    for (const q of G) { const m = q.m; m.count = q.n; m.visible = q.n > 0; m.receiveShadow = this.receiveShadow; m.castShadow = this.castShadow; m.renderOrder = this.renderOrder; if (!q.n) continue; send(m.instanceMatrix, q.n); if (this.dyed) { if (C) send(m.instanceColor, q.n); if (this.who) send(q.who, q.n); } }
    this.moved = this.dyed = false;
  }
  updateMatrixWorld(force) { if (this.visible && (this.moved || this.dyed || this.seen || (Many.cam && this.perObjectFrustumCulled))) this.fill(); super.updateMatrixWorld(force); }
  static cam = null; static scene = null;   // (the page's own eye and scene: main.js)
  dispose() { for (const q of this.G) { q.m.dispose(); q.g.dispose(); } this.geometry.dispose(); }
}
