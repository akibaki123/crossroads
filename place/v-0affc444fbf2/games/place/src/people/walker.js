// One of the twelve on his feet: Mau Mau's own Person (people.js: his head, trunk, sleeves, hands and face, imported, so better people arrive by
// themselves) with standing legs sculpted here and gait.js moving it. Mau Mau's sitting build is not touched.
import * as THREE from 'three';
import { Person, blobTex } from '../../../mau-mau/src/view/people.js';
import { CAST_BY_ID } from '../../../mau-mau/src/view/cast.js';
import { lookOf, buildBody } from '../../../mau-mau/src/view/bodies.js';
import { Clay, V, clamp, sm, mix } from '../../../mau-mau/src/view/sculpt.js';
import { torsoShape } from '../../../mau-mau/src/view/clothes.js';
import { drape } from './drape.js';
import { FAB_OF } from '../../../mau-mau/src/view/fabric.js';
import { BONES } from '../../../mau-mau/src/view/heads.js';
import { seatOf } from '../../../mau-mau/src/view/seat-kinds.js';
import { SEAT_Y } from '../../../mau-mau/src/view/rig.js';
import { Body } from './gait.js';
import { Held, bottleGoal } from './bottle.js';
import { twin } from './far.js';
import { customOf, bodyIdOf, kept } from '../../../mau-mau/src/view/custom.js';
import { plank, unstiff } from '../guests/moves.js';

const M4 = THREE.Matrix4, PI = Math.PI, GEO = kept(new Map(), (R) => R.geo.dispose()), at = (x, y, z) => new M4().makeTranslation(x, y, z);
const [TH, SH, FT] = [BONES, BONES + 2, BONES + 4], ALL = BONES + 6, HIP0 = SEAT_Y + 0.08;     // bones: thigh shin foot, left then right, after Mau Mau's

// the seated body without its bent legs, and straight ones in their place, in one mesh
function standing(spec, body, low) {
  const key = spec.id + (low ? 'L' : ''); let R = GEO.get(key); if (R) return R;
  const B = body.B, G = body.L, look = lookOf(spec.id), src = buildBody(spec, B, low).geo, c = new Clay(), pants = new THREE.Color(look.pants), y0 = HIP0 - G.drop, yk = y0 - G.thigh, ya = yk - G.shin;
  const sport = look.sport, code = sport ? 7 : ['blazer', 'suit', 'vest', 'chef'].includes(look.collar) ? 4 : FAB_OF[look.collar] === 7 ? 7 : 2, seg = low ? 8 : 12, belt = B.legX ? G.lx + G.tr * 1.12 : Math.max(B.bellyR.x * 0.92, G.lx + G.tr * 0.9, (B.hipR || 0) * 0.96), LR = look.flare ? [1.16, 1.08, 0.86, 0.74, 0.8, 0.92, 1.1] : B.hipR > 0.2 ? [1.2, 1.12, 0.94, 0.8, 0.78, 0.68, 0.78] : [1.16, 1.1, 0.94, 0.86, 0.86, 0.76, 0.9];
  for (const s of [0, 1]) {
    const sd = s ? -1 : 1, x = sd * G.lx, th = TH + s, sh = SH + s, ft = FT + s;
    const w = (px, y) => { const u = sm(y0 - 0.1, y0 + 0.05, y), kn = sm(yk + 0.055, yk - 0.055, y); return u > 0 ? [1, u * 0.85, th, 1 - u * 0.85] : [th, 1 - kn, sh, kn]; };
    const tr = G.tr, pts = [V(x * 0.96, y0 + 0.055, -0.012), V(x, y0 - G.thigh * 0.3, 0.004), V(x, y0 - G.thigh * 0.72, 0.008), V(x, yk, 0.006), V(x, yk - G.shin * 0.38, -0.012), V(x, yk - G.shin * 0.8, 0), V(x, ya + 0.012, 0.004)];
    // shorts: his own legs, and wide cloth round them to over the knee
    if (look.shorts) { const sk = new THREE.Color(spec.skin); c.lock([V(x, yk + 0.12, 0.007), V(x, yk, 0.006), V(x, yk - G.shin * 0.34, -0.014), V(x, yk - G.shin * 0.78, 0), V(x, ya + 0.0, 0.002)], [tr * 0.84, tr * 0.74, tr * 0.8, tr * 0.5, tr * 0.46], { w: (px, y) => w(px, y), code: 0, color: sk, seg, n: low ? 9 : 14, grad: 0.2 }); c.ball(V(x, ya + 0.03, 0.003), [tr * 0.54, 0.05, tr * 0.56], { bone: sh, code: 3, color: 0xf4f2ec, ws: low ? 8 : 12, hs: 5 });
      c.lock([V(x * 0.96, y0 + 0.055, -0.012), V(x, y0 - G.thigh * 0.3, 0.004), V(x, y0 - G.thigh * 0.62, 0.008), V(x, yk + 0.075, 0.008)], [tr * 1.16, tr * 1.14, tr * 1.12, tr * 1.16], { w: (px, y) => w(px, y), code, color: pants, seg, n: low ? 8 : 12, grad: 0.2, cap: -0.12 }); }
    else c.lock(pts, LR.map((q) => tr * q), { w: (px, y) => w(px, y), code, color: pants, seg, n: low ? 12 : 20, grad: 0.2, cap: 0.1, shade: (t) => 1 - (t > 0.9 ? 0.12 : 0.07 * Math.max(0, Math.sin(t * 62)) * (t > 0.44 && t < 0.62 ? 1 : 0)) });
    // sport trousers: two stripes down the outside, a rib round the ankle
    if (sport) { const R = [1.1, 1.04, 0.92, 0.86, 0.85, 0.77, 0.9]; for (const z of [-0.011, 0.011]) c.lock(pts.map((p, i) => V(p.x + sd * tr * (R[i] + 0.02), p.y, p.z + z)), [0.0052, 0.0052], { w: (px, y) => w(px, y), code: 1, color: sport, seg: 4, n: low ? 12 : 20, flat: 0.6, up: V(sd, 0, 0), grad: 0 }); c.ball(V(x, ya + 0.03, 0.003), [tr * 1.0, 0.026, tr * 1.0], { bone: sh, code: 3, color: pants.clone().multiplyScalar(0.8), ws: low ? 8 : 12, hs: 5 }); }
    // boots to the middle of the shin, laced, on a thick sole
    if (look.boots) { const bc = new THREE.Color(look.shoes), k = 1.22; c.lock([V(x, yk - G.shin * 0.42, -0.008), V(x, yk - G.shin * 0.5, -0.006), V(x, yk - G.shin * 0.8, 0), V(x, ya + 0.0, 0.004)], [tr * k * 0.98, tr * k, tr * k * 0.92, tr * k * 0.98], { bone: sh, code: 6, color: bc, seg, n: low ? 5 : 9, grad: 0.3, cap: 0.02 }); for (let q = 0; q < 4; q++) c.lock([V(x - 0.02, yk - G.shin * (0.56 + 0.11 * q), tr * k + 0.0), V(x + 0.02, yk - G.shin * (0.6 + 0.11 * q), tr * k + 0.0)], [0.003, 0.003], { bone: sh, code: 1, color: 0xe03a5a, seg: 4, n: 2 }); }
    // the shoe
    const sc = new THREE.Color(look.shoes), light = look.shoes > 0xc00000, dark = sc.clone().multiplyScalar(0.5), o = { bone: ft, code: 6, color: sc, grad: 0.3 }, f = ya - G.ankle;
    c.ball(V(x, f + 0.034, 0.066), [0.054, 0.05, 0.124], { ...o, ws: low ? 8 : 12, hs: 6 }); c.ball(V(x, f + 0.066, 0.006), [0.047, 0.056, 0.066], { ...o, ws: 9, hs: 6 });
    c.ball(V(x, f + 0.013, 0.066), [0.056, 0.013, 0.127], { bone: ft, code: 8, color: light ? 0xd8d4c8 : dark, ws: low ? 8 : 12, hs: 4 });
    if (sport) { c.ball(V(x, f + 0.02, 0.06), [0.0585, 0.021, 0.133], { bone: ft, code: 8, color: 0xffffff, ws: low ? 8 : 12, hs: 5 }); for (const q of [-1, 1]) c.lock([V(x + q * 0.05, f + 0.032, 0.1), V(x + q * 0.0535, f + 0.056, 0.055), V(x + q * 0.047, f + 0.078, 0.012)], [0.007, 0.01, 0.006], { bone: ft, code: 6, color: 0xc8202a, seg: 4, n: 5, flat: 0.5, up: V(q, 0, 0) }); c.ball(V(x, f + 0.09, -0.045), [0.022, 0.026, 0.014], { bone: ft, code: 6, color: 0xc8202a, ws: 6, hs: 4 }); }   // (a thick sole, a red flash, a red tab at the heel)
    for (let k = 0; k < 2; k++) c.lock([V(x - 0.025, f + 0.088 - k * 0.011, 0.04 + k * 0.028), V(x, f + 0.099 - k * 0.011, 0.046 + k * 0.028), V(x + 0.025, f + 0.088 - k * 0.011, 0.04 + k * 0.028)], [0.0035, 0.0035], { bone: ft, code: 1, color: light ? 0x5a5a62 : 0xb8b0a0, seg: 4, n: 3 });
  }
  // a top worn outside: his shirt itself runs on down over the tops of his legs (drape.js); a puffer ends in its last roll
  const puff = look.collar === 'puffer', D = look.hem ? drape(B, G, spec, look, torsoShape(spec.id, B, look).f, HIP0, puff) : null, sc = new THREE.Color(spec.shirt);
  if (puff) { const prof = [[0.05, 0.93], [0.03, 1.0], [0.0, 1.0], [-0.024, 0.95], [-0.034, 0.97], [-0.06, 0.96], [-0.066, 0.9], [-0.05, 0.4]]; c.sheet(low ? 20 : 34, prof.length - 1, (u, v, p) => { const t = Math.min(prof.length - 1.0001, v * (prof.length - 1)), i = t | 0, k = t - i, r = mix(prof[i][1], prof[i + 1][1], k), a = -u * PI * 2; D.ring(a, r, p); p.y = HIP0 + mix(prof[i][0], prof[i + 1][0], k); }, { bone: 1, code: FAB_OF[look.collar] ?? 1, color: sc, shade: (u, v) => (v > 0.4 ? 0.8 : 0.95) }); }
  else if (D) c.sheet(low ? 24 : 48, 3, (u, v, p) => { const q = Math.round(v * 3); D.ring(-u * PI * 2, [0.98, 0.985, 0.94, 0.45][q], p); p.y = D.y1 + [0.012, -0.002, 0.003, 0.03][q]; }, { bone: 1, code: FAB_OF[look.collar] ?? 1, color: sc, shade: (u, v) => (v > 0.5 ? 0.5 : 0.85) });
  // the seat of the trousers and the belt
  c.ball(V(0, HIP0 - 0.02, look.hem ? -0.02 : -0.012), [belt * (sport ? 1.05 : 1), 0.1, look.hem ? 0.118 : Math.max(0.115, B.bellyR.z * 0.86) * (sport ? 1.12 : 1)], { bone: 1, code, color: pants, ws: low ? 12 : 18, hs: 9 });
  if (sport && !look.hem) { const y = HIP0 + 0.026, zz = Math.max(0.118, B.bellyR.z * 0.93) * 1.05; c.put(new THREE.TorusGeometry(1, 0.05, 5, low ? 14 : 22).rotateX(PI / 2), { at: V(0, y, B.bellyC.z * 0.55), size: [belt * 1.045, 0.75, zz], bone: 1, code: 3, color: pants.clone().multiplyScalar(0.8) }); for (const q of [-1, 1]) c.lock([V(q * 0.006, y, B.bellyC.z * 0.55 + zz * 1.06), V(q * 0.016, y - 0.045, B.bellyC.z * 0.55 + zz * 1.05), V(q * 0.013, y - 0.1, B.bellyC.z * 0.55 + zz * 0.98)], [0.004, 0.0045], { bone: 1, code: 1, color: sport, seg: 4, n: 4 }); }   // (a waistband and its string)
  if (!sport && !look.hem && !['blouse', 'chef', 'crew', 'hood', 'zip', 'tee', 'turtle', 'shirt', 'vneck', 'puffer'].includes(look.collar)) { const y = HIP0 + 0.03; c.put(new THREE.TorusGeometry(1, 0.05, 5, low ? 14 : 22).rotateX(PI / 2), { at: V(0, y, B.bellyC.z * 0.55), size: [belt * 1.0, 0.24, Math.max(0.118, B.bellyR.z * 0.93)], bone: 1, code: 6, color: 0x2a1a12 }); c.put(new THREE.BoxGeometry(0.04, 0.03, 0.008), { at: V(0, y, B.bellyC.z * 0.55 + Math.max(0.118, B.bellyR.z * 0.93) * 1.05), bone: 1, code: 9, color: 0xd8b060 }); }
  const legs = c.build(), A = src.attributes, n0 = A.position.count, si = A.skinIndex.array, sw = A.skinWeight.array, ix = src.index.array, keep = [];
  const pc = pants.r + pants.g + pants.b, C = A.color.array, seat = (i) => { if (!D || si[i * 4] !== 1 || sw[i * 4] < 0.99 || A.position.array[i * 3 + 1] > HIP0 + 0.1) return false; const r = C[i * 3], g = C[i * 3 + 1], b = C[i * 3 + 2], l = r + g + b || 1; return Math.abs(r / l - pants.r / pc) + Math.abs(g / l - pants.g / pc) + Math.abs(b / l - pants.b / pc) < 0.03 && l < pc * 1.4; }, gone = (i) => (si[i * 4] === 0 && sw[i * 4] > 0.99) || seat(i);                                      // (Mau Mau's bent legs: everything that hangs on bone 0 alone; under a hanging top the seat of his trousers too)
  for (let i = 0; i < ix.length; i += 3) if (!gone(ix[i])) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  for (let i = 0; i < legs.index.count; i++) keep.push(legs.index.getX(i) + n0);
  const bum = D ? (t) => D.shape(t, n0, (i) => si[i * 4] > 2) : null;
  const g = new THREE.BufferGeometry(); for (const n in A) { const a = A[n], b = legs.attributes[n]; if (!b) continue; const t = new a.array.constructor(a.array.length + b.array.length); t.set(a.array); t.set(b.array, a.array.length); if (bum && n === 'position') bum(t); g.setAttribute(n, new THREE.BufferAttribute(t, a.itemSize, a.normalized)); } g.setIndex(keep); if (D) D.normals(g); g.computeBoundingSphere();
  const b = (x, y) => at(x, y, 0), bind = [b(G.lx, y0), b(-G.lx, y0), b(G.lx, yk), b(-G.lx, yk), b(G.lx, ya), b(-G.lx, ya)];
  R = { geo: g, bind, tris: keep.length / 3 }; GEO.set(key, R); return R;
}

// his own body without what hangs from his head: long hair goes partly with the chest (heads.js `hang`), and would lie across his own picture when he bends over a table
function bald(g) { const si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, ix = g.index.array, keep = [], hair = (i) => { for (let k = 0; k < 4; k++) if (si[i * 4 + k] === 4 && sw[i * 4 + k] > 0) return true; return false; }; for (let i = 0; i < ix.length; i += 3) if (!hair(ix[i]) && !hair(ix[i + 1]) && !hair(ix[i + 2])) keep.push(ix[i], ix[i + 1], ix[i + 2]); const q = new THREE.BufferGeometry(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(keep); q.boundingSphere = g.boundingSphere; return q; }

export class Walker extends Person {
  // o: { low: the lighter sculpture, me: true = his own body (no head, no name) }
  constructor(castId, name, scene, o = {}) {
    const spec = CAST_BY_ID[castId] || customOf(castId)?.spec || CAST_BY_ID.zoki, body = new Body(spec, o.seed || 1), root = new THREE.Group(); scene.add(root);
    const actor = { spec, id: bodyIdOf(spec.id), B: body.B, sk: seatOf('stadium'), name, seat: 0, skin: null, k: body.k, p: body.p, arms: body.arms, count: 0, handBig: 0, face: body.face, T: 0, red: 0, W: null, drunk: 0, gazeAt: new THREE.Vector3() };
    super(actor, root); this.actor = actor; this.body2 = body; this.root = root; this.scene0 = scene; this.off(); this.off = () => {};
    const S = standing(spec, body, !!o.low), b0 = buildBody(spec, body.B, !!o.low);
    for (const x of [this.chair, this.contact, ...this.bones]) if (x) root.remove(x); this.contact = null;
    root.remove(this.body); this.bones2 = []; const inv = [];
    for (let i = 0; i < ALL; i++) { const q = new THREE.Bone(); q.matrixAutoUpdate = false; this.bones2.push(q); inv.push((i < BONES ? b0.bind[i] : S.bind[i - BONES]).clone().invert()); }
    this.mat.map = b0.tex; this.body = new THREE.SkinnedMesh(o.me ? bald(S.geo) : S.geo, this.mat); this.body.bind(new THREE.Skeleton(this.bones2, inv), new M4()); this.body.frustumCulled = false; root.add(this.body); this.tris = S.tris;
    for (const h of this.hands) h.userData.lay = null;
    this.shadow.material.opacity = 0.7; this.shadow.renderOrder = 1; this.shadow2 = new THREE.Mesh(this.shadow.geometry, new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.55 })); this.shadow2.rotation.x = -PI / 2; root.add(this.shadow2); this.shadow.rotation.order = this.shadow2.rotation.order = 'YXZ';
    this.me = !!o.me; body.mine = this.me; if (this.me) { this.headG.visible = false; this.tag.visible = false; }
    this.fan = null; this.held = new Held(root); body.holdGoal = bottleGoal; root.traverse((q) => { q.frustumCulled = false; });
  }
  get b() { return this.body2; }
  sign(g, at) { this.body2.sign(g, at); }
  // o { x y z yaw pitch }: where he is; floor(x, z); does: what he is at (gait.js)
  move(dt, o, floor, does) {
    const b = this.body2, a = this.actor; if (b.felled) plank(b, b.felled.dir, b.felled.k); else { if (b.stiff) unstiff(b); b.step(dt, o, floor, does); } a.T = b.T; a.handBig = b.handBig; a.count = does && does.cards ? does.cards : 0; a.drunk = b.drunk > 0.3 || b.lie > 0 || b.lw > 0 ? { lv: b.drunk, out: b.lie > 0.4 || b.lw > 0.6, k: Math.max(b.lie, b.lw) } : 0; a.drunkRed = 0.9 * Math.max(0, Math.min(1, (b.drunk - 1.2)));
    this.gripW = [0, 0]; super.update(dt);
    if (this.bones2) {
      const B2 = this.bones2; for (let i = 0; i < BONES; i++) B2[i].matrixWorld.copy(this.bw[i]);
      for (let i = 0; i < 2; i++) { const l = b.legs[i]; B2[TH + i].matrixWorld.copy(l.th); B2[SH + i].matrixWorld.copy(l.sh); B2[FT + i].matrixWorld.copy(l.ft); }
      if (this.me) { for (const i of [3, 4, 5, 6, 7]) B2[i].matrixWorld.copy(this.bw[2]).multiply(_t.makeTranslation(0, b.B.neckBase.y - 0.05, b.B.neckBase.z)).multiply(_s.makeScale(0, 0, 0)); }
      for (const q of B2) q.matrixWorldNeedsUpdate = false;
    }
    // (lying back he sees his legs and nothing else of himself: trunk, arms, hands and buttons are where his eyes look through)
    if (this.me && !!this.legsOnly !== !!this.wasLegs) { this.wasLegs = !!this.legsOnly; for (const o of this.root.children) if (o !== this.body && o !== this.shadow && o !== this.shadow2) { if (this.wasLegs) { o.userData.kept = o.visible; o.visible = false; } else if (o.userData.kept !== undefined) { o.visible = o.userData.kept; delete o.userData.kept; } }   /* (and back: till 31 Dec 2026 his arms stayed away for good after the wing, the parachute and lying down, and the watch stood on nothing) */ }
    if (this.me && this.legsOnly) { for (const o of this.root.children) if (o !== this.body && o !== this.shadow && o !== this.shadow2) o.visible = false; if (this.bones2) for (let i = 0; i < BONES; i++) this.bones2[i].matrixWorld.copy(this.bw[0]).multiply(_s.makeScale(0, 0, 0)); }
    if (this.me) this.body.visible = b.kneel < 0.2 && !this.bare;   // (bent over the bowl his own shoulders are in his eyes: only his hands are seen)
    this.held.draw(this, b.hold && b.fw < 0.3 && b.sit < 0.3 && b.lie < 0.2 && !b.lw ? b.hold : null, dt);
    const lit = 1 - b.sit * 0.6; const gy = b.up || b.lw ? floor(o.x, o.z) ?? o.y : o.y; this.shadow.position.set((b.legs[0].x + b.legs[1].x) / 2, gy + 0.012, (b.legs[0].z + b.legs[1].z) / 2); this.shadow.rotation.set(-PI / 2, b.yaw, 0); this.shadow.scale.set(0.72 + 0.2 * b.lie, 0.66 + 1.1 * b.lie, 1); if (b.felled) { const q = b.felled, k = q.k; this.shadow.position.x += q.dir[0] * 0.8 * k; this.shadow.position.z += q.dir[1] * 0.8 * k; this.shadow.rotation.y = Math.atan2(q.dir[0], q.dir[1]); this.shadow.scale.y += 1.2 * k; } if (b.lw > 0) { const P = b.k.pelvis.elements, C = b.k.hc, w = b.lw, dx = C.x - P[12], dz = C.z - P[14]; this.shadow.position.x += (P[12] + dx * 0.3 - this.shadow.position.x) * w; this.shadow.position.z += (P[14] + dz * 0.3 - this.shadow.position.z) * w; this.shadow.position.y = (floor(this.shadow.position.x, this.shadow.position.z) ?? gy) + 0.012; this.shadow.scale.y += 0.9 * w * Math.min(1, Math.hypot(dx, dz) / 0.6); if (Math.hypot(dx, dz) > 0.2) this.shadow.rotation.y = Math.atan2(dx, dz); } if (b.fw > 0) { const w = b.fw, s = Math.sin(b.yaw), c = Math.cos(b.yaw); this.shadow.position.x += (o.x - s * 0.1 - this.shadow.position.x) * w; this.shadow.position.z += (o.z - c * 0.1 - this.shadow.position.z) * w; this.shadow.scale.y += 0.75 * w; this.shadow2.visible = w < 0.5 && !this.light; } else if (this.wasFour) this.shadow2.visible = !this.light; this.wasFour = b.fw > 0; this.shadow.material.opacity = 0.62 * lit * (b.up ? 0.75 : 1); this.shadow.visible = !(this.light && b.sit > 0.9) && !b.float;
    const l = b.legs[b.legs[0].up ? 1 : 0]; this.shadow2.position.set(l.x + Math.sin(l.yaw) * 0.05, (b.up ? floor(l.x, l.z) ?? l.y : l.y) + 0.014, l.z + Math.cos(l.yaw) * 0.05); this.shadow2.rotation.set(-PI / 2, l.yaw, 0); this.shadow2.scale.set(0.2, 0.4, 1); this.shadow2.material.opacity = b.sit > 0.5 && b.sitTo && b.sitTo.rest ? 0 : 0.6 * lit;   /* (feet on a rail throw none there) */ if (b.float) { this.shadow2.visible = false; this.floated = true; } else if (this.floated) { this.floated = false; this.shadow2.visible = !this.light; }
    return this;
  }
  update(dt) { if (this.bones2) this.move(dt, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, () => 0, null); else super.update(dt); }
  // the lighter body for whoever is some metres off in a full house (far.js): the same points, fewer triangles
  far(on) { if (this.light === !!on) return; this.light = !!on; const L = this.whole || (this.whole = [this.body, ...this.tubes.map((t) => t.mesh), ...this.hands.flatMap((h) => { const a = []; h.traverse((q) => { if (q.isMesh) a.push(q); }); return a; }), ...(() => { const a = []; this.headG.traverse((q) => { if (q.isMesh && q !== this.lens) a.push(q); }); return a; })()].map((m) => [m, m.geometry])); for (const [m, g] of L) m.geometry = on ? twin(g) : g; this.shadow2.visible = !on; }
  // where a room has no light at all (shape.dark, plan.js inDark): black, only his eyes are left of him
  dim(on) { if (this.dark === !!on) return; this.dark = !!on; const eyes = this.headG.children.slice(0, 2); this.root.traverse((m) => { if (!m.isMesh || (m.material.isMeshBasicMaterial && m.material !== BLACK)) return;   /* (the black itself is such a one: without this whoever had been in the dark stayed black) */ const M = m.userData.lit || (m.userData.lit = m.material); m.material = on && !eyes.includes(m) ? BLACK : M; }); this.tag.visible = !on && !this.me; }
  show(v) { this.shown = v; this.root.visible = v && !this.unseen; }
  see(v) { this.unseen = !v; this.root.visible = v && this.shown !== false; }   // (is he where the eyes look: house.js draw, last thing before the picture)
  // taken into a ball of glass, or let out of it (atom/): q { k: 0 whole .. 1 gone, x y z: the ball }; null: himself again. All of him is drawn thin and small into that spot, turning
  vanish(q) {
    const r = this.root; if (!q) { if (this.lost) { this.lost = false; r.matrixAutoUpdate = true; r.position.set(0, 0, 0); r.quaternion.identity(); r.scale.set(1, 1, 1); r.updateMatrix(); r.traverse((m) => { if (m.isSkinnedMesh) m.bindMode = 'attached'; }); } return; } if (!this.lost) { this.lost = true; r.traverse((m) => { if (m.isSkinnedMesh) { m.bindMode = 'detached'; m.bindMatrixInverse.copy(m.bindMatrix).invert(); } }); }
    if (q.k >= 1) { this.show(false); return; } const k = q.k * q.k * (3 - 2 * q.k), s = Math.max(0.001, (1 - k) ** 1.6), a = 2.6 * k * k, w = Math.max(0.001, s * (1 - 0.45 * Math.sin(PI * k))), dx = this.b.x - q.x, dz = this.b.z - q.z, u = Math.min(1, k * 1.4); r.matrixAutoUpdate = false;
    r.matrix.makeTranslation(q.x, q.y, q.z).multiply(_t.makeRotationY(a)).multiply(_s.makeScale(w, s, w)).multiply(_t.makeTranslation(-q.x - dx * u * 0.6, -q.y, -q.z - dz * u * 0.6)); r.matrixWorldNeedsUpdate = true;
  }
  dispose() { this.far(false); this.held.dispose(); this.scene0.remove(this.root); for (const h of this.hands) h.traverse((q) => { if (q.geometry && !q.geometry.userData.shared) q.geometry.dispose?.(); }); for (const t of this.tubes) t.mesh.geometry.dispose(); this.tag.material.map.dispose?.(); this.tag.material.dispose(); this.shadow2.material.dispose(); }
}
const _t = new M4(), _s = new M4();
const BLACK = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
