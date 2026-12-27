// SOMEBODY BEING MADE: a walking person (people/walker.js, not changed) whose head is a mesh of its own, so it can be sculpted again many times a second while the
// body under it stays. set(record, cheap): cheap while he pulls, whole when he lets go. What is finished goes through draw.js idOf() and is an ordinary Walker.
import * as THREE from 'three';
import { Walker } from '../people/walker.js';
import { person, setCustom, forget } from './draw.js';
import { pack, clean } from './record.js';
import { makeBuild } from '../../../mau-mau/src/view/rig.js';
import { buildHead, headShape, lensGeo } from '../../../mau-mau/src/view/heads.js';
import { headMap, paintHead, TEX } from '../../../mau-mau/src/view/skins.js';
import { faceOf, faceSpots } from '../../../mau-mau/src/view/faces.js';
import { buildOne, lookOf } from '../../../mau-mau/src/view/bodies.js';
import { M as MATS } from '../../../mau-mau/src/view/mats.js';

let N = 0;
export class Live {
  constructor(scene, rec) { this.scene = scene; this.id = `~live${++N}~`; this.w = null; this.rec = null; this.key = ''; this.ms = { head: 0, paint: 0 }; this.set(rec); }
  get body() { return this.w.b; }
  // what the body is made from: a change of any of these makes him again, everything else is his head
  bodyKey(r) { return r.body + r.skin; }
  set(rec, cheap = false) {
    rec = clean(rec); const k = pack(rec) + (cheap ? 'c' : ''); if (k === this.key) return false; this.key = k; const P = person(rec, this.id); P.spec.apart = true; P.look.fine = 1.9; this.P = P;
    if (!this.w || this.bodyKey(rec) !== this.bodyKey(this.rec)) this.whole(P); else { forget(this.id, true); setCustom(this.id, P); const B = makeBuild(P.spec, 1); Object.assign(buildOne(P.spec), B); Object.assign(this.w.b.B, makeBuild(P.spec, 1)); }
    this.rec = rec; this.head(P, cheap); return true;
  }
  whole(P) {
    const was = this.w && { T: this.w.b.T, face: this.w.b.face }; if (this.w) this.drop(); forget(this.id); setCustom(this.id, P);
    const w = this.w = new Walker(this.id, '', this.scene, { seed: 3 }); w.tag.visible = false; w.shadow.visible = w.shadow2.visible = true; if (w.lens) { w.headG.remove(w.lens); w.lens = null; } if (was) { w.b.T = was.T; w.b.nextBlink = 1; }
    this.mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), w.mat); this.mesh.bind(w.body.skeleton, new THREE.Matrix4()); this.mesh.frustumCulled = false; w.root.add(this.mesh); this.lens = null;
    const step = w.b.step.bind(w.b); w.b.step = (...a) => { step(...a); if (this.mood) this.mood(w.b.face); };   // (his face when he is pulled at: page.js)
  }
  head(P, cheap) {
    const t0 = performance.now(), w = this.w, id = this.id, B = buildOne(P.spec), L = lookOf(id), my = P.face.mY, S = headShape(id, B), C = buildHead(id, B, L, P.spec.skin, P.spec.hair, my, cheap, headMap(B, S.foot).uv), g = C.build();
    // where his head stands on this neck; the bones under it know
    const b1 = w.body.skeleton, hy = B.hipY + B.l1 + B.neckBase.y + B.neck, hz = B.neckBase.z; g.translate(B.neckBase.x, hy, hz); g.computeBoundingSphere(); for (let i = 4; i < 8; i++) b1.boneInverses[i].makeTranslation(-B.neckBase.x, -hy, -hz); w.headPivot = new THREE.Vector3(B.neckBase.x, hy, hz);
    this.mesh.geometry.dispose(); this.mesh.geometry = g; this.pivot = w.headPivot; this.S = S; this.B = B;
    if (this.lens) { w.headG.remove(this.lens); this.lens.geometry.dispose(); this.lens = null; } if (L.glasses) { this.lens = new THREE.Mesh(lensGeo(id, B), GLASS()); this.lens.renderOrder = 3; w.headG.add(this.lens); }
    this.refit(P); this.ms.head = performance.now() - t0; this.paint(P, L, my, cheap); this.tris = g.index.count / 3;
  }
  // the eyes, the brows and the mouth on the new face: faces.js keeps them; here they only hear that everything under them moved
  refit(P) {
    const f = this.w.faceV, C = f.C = faceOf(this.id), S = f.S = f.F = faceSpots(P.spec, this.w.b.B), L = lookOf(this.id), R = f.R = this.B.headR, skin = new THREE.Color(P.spec.skin), c = new THREE.Color(); f.hc = S.c; f.hr = this.w.b.B.headR3; f.my = C.mY;
    for (let i = 0; i < 2; i++) { const u = f.eu[i], lid = skin.clone().multiplyScalar(0.97), bare = lid.clone(); if (C.shadow) lid.lerp(c.set(C.shadow), C.shadowK); if (C.bruise && i === 0) { lid.lerp(c.set(0x4a2050), 0.55); bare.lerp(c.set(0x4a2050), 0.55); } u.uIrisCol.value.set(C.iris); u.uLidCol.value.copy(lid); u.uSkinCol.value.copy(bare); u.uLash.value.set(C.lash, C.lashLow, C.wing, 0); f.eyes[i].position.copy(S.eyes[i]); f.eyes[i].scale.copy(S.eyeR); }
    const col = f.geo.attributes.color; f.paint(col.array, skin, S, C, L); col.needsUpdate = true; f.lu = C.lu * R * (L.lips ? 1.25 : 1); f.ll = C.ll * R * (L.lips ? 1.15 : 1); f.sig.fill(1e9);
  }
  // his skin. While he pulls, the picture is only drawn again a few times a second (it is a big one to send to the graphics card)
  paint(P, L, my, cheap) {
    const t0 = performance.now(), T = this.w.mat.map; if (!T || (cheap && t0 - (this.painted || 0) < 160)) { this.unpainted = true; return; } const x = T.image.getContext('2d');
    x.save(); x.beginPath(); x.rect(0, 0, TEX.W, TEX.HEAD); x.clip(); paintHead(x, this.id, this.B, L, P.spec.skin, P.spec.hair, my, this.S); x.restore(); T.needsUpdate = true; this.painted = t0; this.unpainted = false; this.ms.paint = performance.now() - t0;
  }
  move(dt, o) { this.w.move(dt, o, () => 0, null); this.w.tag.visible = false; }
  // a ray (world) -> the spot he points at on this head, in the head's own frame, or null
  hit(ray) {
    const inv = _m.copy(this.w.b.k.head).invert(), q = PICK.ray.copy(ray).applyMatrix4(inv); q.origin.add(this.pivot); BARE.geometry = this.mesh.geometry; const h = []; BARE.raycast(PICK, h); if (!h.length) return null; h.sort((a, b) => a.distance - b.distance); const p = h[0].point.sub(this.pivot), code = this.mesh.geometry.attributes.aCode.getX(h[0].face.a); return { p, code };
  }
  toWorld(p) { return p.clone().applyMatrix4(this.w.b.k.head); }
  drop() { const w = this.w; if (this.lens) { this.lens.geometry.dispose(); this.lens = null; } this.mesh.geometry.dispose(); w.dispose(); w.body.skeleton.dispose(); w.mat.dispose(); this.w = null; }
  show(v) { this.w.show(v); }
  dispose() { this.drop(); forget(this.id); }
}
const _m = new THREE.Matrix4(), PICK = new THREE.Raycaster(), BARE = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
let G = null; const GLASS = () => G || (G = MATS.glass({ color: 0xeaf6ff, opacity: 0.16, side: THREE.FrontSide }));
