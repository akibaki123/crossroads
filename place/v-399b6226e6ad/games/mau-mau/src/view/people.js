// A person in the picture: copies an Actor's solved skeleton into one skinned body, two arm tubes
// (rebuilt in place each frame: the only per-frame geometry), two mitten hands, and the face parts
// (googly eyes with pupils, lids, brows, mouths, tears and sweat) riding the head.

import { nameTex } from './labels.js'; export { nameTex };
import * as THREE from 'three';
import { lambert, basic, markShared } from './gfx.js';
import { buildBody, lookOf, RED } from './bodies.js';
import { seatGeo, seatMat } from './seat-kinds.js'; // (the room round) what he sits on
import { Sleeve } from './sleeves.js';
import { shapeIdOf } from './custom.js';
import { SHOULDER_R, isJacket } from './clothes.js';
import { BONES } from './heads.js';
import { M as MATS, Q } from './mats.js';
import { personHand, poseHand } from './youarm.js';
import { Face } from './faces.js';
import { layOnCloth } from './touch.js';
import { skinMap } from './skin-map.js';
import { dress, FAB_OF } from './fabric.js';
import { TABLE_Y, TABLE_R } from './rig.js';

const PI = Math.PI, TAU = PI * 2;
let LENSM = null; const LENS = () => LENSM || (LENSM = markShared(MATS.glass({ color: 0xeaf6ff, opacity: 0.16, side: THREE.FrontSide })));
const blobGeo = markShared(new THREE.PlaneGeometry(1, 1));
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();

// ------------------------------------------------------------------------------------------------
// an arm: the modelled skin of youarm.js (an upper arm and a forearm with an elbow, thicker at the top,
// tapering to a wrist that fits the hand), dressed as that character is: the sleeve ends where their
// clothes end (a hem on a tee, a cuff on a shirt or a jacket), skin after it
// (what is sewn on a sleeve, drawn sharp in the pixel: Chad's stripes down the arm, Kevin's two bands round it, the Chef's red edge. Painted on the corners of
// a 12-sided arm they were blurs, and Chad's read as a balloon's shine)
const MARKS = `#include <color_fragment>
  if (uMark > 0.5 && vFC > 0.5 && abs(vFC - 3.0) > 0.4) {
    vec2 q = vFP.xy, e = fwidth(q) + 0.0002; float w = 0.0; vec3 mc = vec3(0.93, 0.91, 0.87);
    if (uMark < 1.5) { float f = min(q.x, 0.12 - q.x); w = (1.0 - smoothstep(0.0036 - e.x, 0.0036 + e.x, abs(f - 0.0085))) * smoothstep(0.012, 0.012 + e.y * 2.0, q.y); }
    else if (uMark < 2.5) { w = (1.0 - smoothstep(0.018 - e.y, 0.018 + e.y, abs(q.y - 0.108))) + (1.0 - smoothstep(0.008 - e.y, 0.008 + e.y, abs(q.y - 0.147))); }
    else { w = smoothstep(0.522 - e.y, 0.522 + e.y, q.y); mc = vec3(0.58, 0.02, 0.03); }
    diffuseColor.rgb = mix(diffuseColor.rgb, mc, w);
  }`;
function armFor(id, B, look, shirt, skin, low) {
  const long = (look.sleeve ?? 1) >= 0.9, sc = new THREE.Color(look.sleeveCol || shirt), jacket = isJacket(look);
  // the cuff: a white shirt's under a blazer or a suit, a rib on a tracksuit or a hoodie, a darker band on knitwear; a tee has a hem
  const cuff = look.collar === 'blazer' ? new THREE.Color(0xfffdf6) : look.collar === 'suit' ? new THREE.Color(0xfbf4e6) : look.collar === 'polo' ? new THREE.Color(look.collarCol) : look.collar === 'denim' ? new THREE.Color(0xf6edd6) : look.collar === 'zip' ? new THREE.Color(0xf6f4ee) : look.collar === 'vest' ? new THREE.Color(0xfffdf6) : sc.clone().multiplyScalar(long ? 0.8 : 0.78);
  const band = new THREE.Color(0x15151a), stud = new THREE.Color(0xd8d8e0), white = new THREE.Color(0xfafafa), red = new THREE.Color(0xc8202a), dark = sc.clone().multiplyScalar(0.72), patch = new THREE.Color(0x5a3418), ink = new THREE.Color(0x2c4a6a).lerp(new THREE.Color(skin), 0.25), chalk = sc.clone().lerp(new THREE.Color(0xd8a8f0), 0.2);
  const paint = look.bands ? (s, u, kind) => (s > 1.66 && s < 1.92 ? (s > 1.75 && s < 1.83 && Math.round(u * 12) % 2 === 0 ? stud : band) : kind === 2 && s > 1.12 && s < 1.5 && Math.sin(s * 34 + u * TAU * 3) > 0.45 ? ink : null) // Damien's wristbands, and flames up his forearm
      : id === 'deda' ? (s, u, kind) => (kind === 0 && Math.abs(s - 1) < 0.13 && Math.abs(u - 0.75) < 0.2 ? patch : null) // Gramps's elbow patches
        : id === 'kum' ? (s, u, kind) => (kind === 0 && Math.round(u * 14) % 3 === 0 ? chalk : null)
          : id === 'seka' ? (s, u, kind) => (kind === 0 && s > 0.2 && Math.abs(u - 0.5) < 0.03 ? dark : null)
            : id === 'sef' ? (s, u, kind) => (kind === 1 ? white : null) : null;
  const arm = new Sleeve({ sides: low ? 8 : 12, step: 1.1, rSh: B.armR * 1.02, rEl: B.armR * 0.82, rWr: B.armR1, top: SHOULDER_R(B, look) * (look.collar === 'vest' ? 1.09 : 1.04), loose: { zip: 0.7, hood: 1, cardigan: 0.9, chef: 0.8, vest: 0.9, blouse: 0.55, denim: 0.6, suit: 0.45, blazer: 0.3 }[look.collar] ?? 0.3, sleeveEnd: long ? 1.9 : 2 * (look.sleeve ?? 0.4) + 0.06, sleeve: sc, cuff, skin,
    dome: SHOULDER_R(B, look) / B.upper, crush: { zip: 0.5, chef: 0.2, hood: 0.24, vest: 0.2, denim: 0.2, suit: 0.16, blazer: 0.14 }[look.collar] ?? 0.1,
    cloth: jacket ? 0.2 : long ? 0.16 : 0.12, cuffW: long ? 0.075 : 0.05, paint, muscle: look.muscle, quilt: look.quilt, fast: true, fab: FAB_OF[look.collar] ?? 1 });
  // a little of its own colour given back in the shade, so a sleeve on the far side of the light is never a black stick
  { const m = arm.mesh.material, base = m.onBeforeCompile, key = m.customProgramCacheKey, u = { uMark: { value: look.stripes ? 1 : id === 'laki' ? 2 : id === 'sef' ? 3 : 0 } };
    m.onBeforeCompile = (sh) => { base(sh); softSh(sh); Object.assign(sh.uniforms, u); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMark;').replace('#include <color_fragment>', MARKS); }; m.customProgramCacheKey = () => key() + '|soft'; }
  arm.mesh.material.emissive = sc.clone().multiplyScalar(0.06);
  return arm;
}
// the body's material: the painted picture, the cloth each part is made of (fabric.js), and a flush on the cheeks (rage, drink) or a chill on them
// SOFT: how much of the key light's shadow a person does not take (skin, cloth): full, a hat's or a hand's shadow lay on a pale sleeve as a flat grey block, and
// Damien's hair drew black smears over his face
// ... and none where it only grazes: an arm is twelve flat sides, and along the one that turns from the light its own shadow map drew that side grey to a ruler's edge
const GRAZE = `
#if NUM_DIR_LIGHTS > 0
  kNoSh = mix(1.0, kNoSh, smoothstep(0.12, 0.5, dot(normal, directionalLights[0].direction)));
#endif
`;
const SOFT = { skin: 0.6, cloth: 0.42 }, softSh = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('kA = vKA; kB = vKB;', `kA = vKA; kB = vKB; kNoSh = vFC < 0.5 ? ${SOFT.skin} : ${SOFT.cloth};${GRAZE}`); };
function bodyMat(tex) {
  const m = dress(lambert({ map: tex }), { attr: 'aCode', key: 'person' }), base = m.onBeforeCompile, u = m.userData.u = { uFlush: { value: 0 }, uFlushC: { value: new THREE.Color(0xe0261c) } };
  m.onBeforeCompile = (sh) => {
    base(sh); softSh(sh); Object.assign(sh.uniforms, u);
    sh.vertexShader = 'attribute float aBlush;\nvarying float vBl;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBl = aBlush;');
    sh.fragmentShader = 'varying float vBl; uniform float uFlush; uniform vec3 uFlushC;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.45 + uFlushC * 0.4, clamp(vBl * uFlush, 0.0, 0.85));');
  };
  return m;
}
// (fix round, 17 Dec) Contact shadows of the hands and forearms that rest on the cloth: soft dark blobs under the
// palm and along the forearm, darker the closer they are (look.js drops a faint one at the wrist; the judge could
// not see any). One instanced mesh for the whole table (one draw call), the grass blob's texture, no light.
// Every person owns 4 slots (two palms, two forearms), by seat.
const SH_SLOTS = 4, SH_SEATS = 8, _shM = new THREE.Matrix4(), _shQ = new THREE.Quaternion(), _shP = new THREE.Vector3(), _shS = new THREE.Vector3(), _shC = new THREE.Color(), _shUp = new THREE.Vector3(0, 1, 0);
const SHADOWS = new WeakMap();
function contactFor(scene) {
  let im = SHADOWS.get(scene); if (im) return im;
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); mat.userData.contact = 1;
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_INSTANCING_COLOR\n  diffuseColor.rgb = vec3(0.0); diffuseColor.a *= vColor.r;\n#endif'); };
  mat.customProgramCacheKey = () => 'mm-hand-contact';
  im = new THREE.InstancedMesh(g, mat, SH_SLOTS * SH_SEATS); im.frustumCulled = false; im.renderOrder = 2;
  _shM.makeScale(0, 0, 0); for (let i = 0; i < im.count; i++) { im.setMatrixAt(i, _shM); im.setColorAt(i, _shC.setRGB(0, 0, 0)); }
  scene.add(im); SHADOWS.set(scene, im); return im;
}
function contactBlob(im, slot, x, z, yaw, w, d, op) {
  if (op < 0.01 || x * x + z * z > (TABLE_R - 0.015) ** 2) _shM.makeScale(0, 0, 0);
  else { _shQ.setFromAxisAngle(_shUp, yaw); _shM.compose(_shP.set(x, TABLE_Y + 0.0035, z), _shQ, _shS.set(w, 1, d)); }
  im.setMatrixAt(slot, _shM); im.setColorAt(slot, _shC.setRGB(op, op, op));
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
}
const _S = new THREE.Vector3(), _E = new THREE.Vector3(), _W = new THREE.Vector3(), _d = new THREE.Vector3(), _pl = new THREE.Vector3(), _hx = new THREE.Vector3(), _hy = new THREE.Vector3(), _hz = new THREE.Vector3();
const _bs = new THREE.Vector3(), _q2 = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1);
// The hand that holds the fan grips it: the cards stand in front of the palm, their feet between the
// thumb (in front, on the faces) and the fingers (behind, flat on the backs). The rig puts the fan above
// the hand's line, so the drawn hand sits up into the cards and back behind them (hand lengths), and the
// arm is solved again to that wrist with the same bones: nothing stretches.
const GRIP = { up: 0.042, back: 0.017 };

// ------------------------------------------------------------------------------------------------
export class Person {
  constructor(actor, scene) {
    this.a = actor; const spec = actor.spec, B = actor.B, look = lookOf(spec.id);
    this.look = look;
    const low = Q.low, built = buildBody(spec, B, low);
    this.bones = []; const inv = [];
    for (let i = 0; i < BONES; i++) { const b = new THREE.Bone(); b.matrixAutoUpdate = false; b.matrix.copy(built.bind[i]); scene.add(b); this.bones.push(b); inv.push(built.bind[i].clone().invert()); }
    this.skel = new THREE.Skeleton(this.bones, inv);
    this.mat = bodyMat(built.tex); this.k1 = built.k; actor.skin = built.skin || (built.skin = skinMap(built.geo, built.bind, B));   // (round 3: what his and his neighbours' arms stay out of)
    this.body = new THREE.SkinnedMesh(built.geo, this.mat);
    this.body.bind(this.skel, new THREE.Matrix4());
    this.body.frustumCulled = false;
    scene.add(this.body);
    this.headPivot = built.headPivot;
    this.feet = built.feet;   // the shoes' middles in the body frame (look.js drops a soft shadow under each)
    // arms and hands
    const skin = look.redface ? RED : spec.skin;
    this.skin = skin;
    this.tubes = [0, 1].map(() => armFor(shapeIdOf(spec.id), B, look, spec.shirt, skin, low)); this.gripW = [0, 0];
    for (const t of this.tubes) scene.add(t.mesh);
    this.hands = [1, -1].map((side) => { const h = personHand(side, skin, B.handScale || 1, shapeIdOf(spec.id)); h.userData.lay = layOnCloth; scene.add(h); return h; });   // (youarm.js: a LiveHand at the others' detail)
    // the chair
    this.chair = new THREE.Mesh(seatGeo(actor.sk.id), actor.sk.plastic ? dress(lambert({ side: THREE.DoubleSide }), { code: 8 }) : seatMat()); this.chair.matrixAutoUpdate = false; scene.add(this.chair);
    // the face, in the head bone's frame
    this.headG = new THREE.Group(); this.headG.matrixAutoUpdate = false; scene.add(this.headG);
    this.faceV = new Face(actor, this.headG, skin);
    if (built.lens) { // real glass in the glasses
      this.lens = new THREE.Mesh(built.lens, LENS()); this.lens.scale.setScalar(built.k); this.lens.renderOrder = 3; this.headG.add(this.lens);
    }
    // KVALITET down to NIZAK or back while he sits there: the lighter (or the full) sculpture, the same bones
    this.off = Q.onChange((q) => { const b = buildBody(spec, B, q.low); this.body.geometry = b.geo; this.mat.map = b.tex; this.mat.needsUpdate = true; });
    // blob shadow on the grass under the chair
    this.shadow = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.55 }));
    this.shadow.rotation.x = -PI / 2; this.shadow.scale.set(0.9, 0.9, 1); scene.add(this.shadow);
    this.outward = [new THREE.Vector3(), new THREE.Vector3()];
    // the name tag: small, in the shirt colour, floating over the head, always facing you
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTex(actor.name || spec.name, spec.shirt), transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    const asp = this.tag.material.map.userData.aspect; this.tag.scale.set(0.05 * asp, 0.05, 1); this.tag.renderOrder = 5; scene.add(this.tag);
    this.tagUp = B.headR3.y * ({ toque: 1.78, perm: 1.56, bun: 1.42, beanie: 1.6, mullet: 1.18, parting: 1.2 }[look.hair] || 1.16) + 0.035;
    this.all = [this.body, ...this.bones, ...this.tubes.map((t) => t.mesh), ...this.hands, this.chair, this.headG, this.shadow, this.tag];
    this.contact = contactFor(scene); this.slot0 = ((actor.seat ?? 0) % SH_SEATS) * SH_SLOTS;
  }

  update(dt) {
    const a = this.a, k = a.k, F = a.face; if (this.bigW == null) this.bigW = 0;
    // the face first (faces.js): its jaw and cheeks are bones of the body
    this.faceV.update(dt); this.mat.userData.u.uFlush.value = this.faceV.flush;
    // bones: world matrices straight from the rig (the scene root is at identity)
    const bw = this.bw || (this.bw = [k.body, k.pelvis, k.chest, k.neck, k.head, new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()]);
    bw[0] = k.body; bw[1] = k.pelvis; bw[2] = k.chest; bw[3] = k.neck; bw[4] = k.head; this.faceV.bones(k.head, bw[5], bw[6], bw[7]);
    // (the looks round 2, move) half out of his chair the thighs go down as the hips go up: lifted flat, his knees came up through the table top
    if (a.p && a.p.rise > 0.01) { const hy = a.B.hipY; bw[0] = (this.legM || (this.legM = new THREE.Matrix4())).copy(k.body).multiply(_m.makeTranslation(0, hy, 0)).multiply((this.legR || (this.legR = new THREE.Matrix4())).makeRotationX(0.62 * Math.min(1, a.p.rise))).multiply(_m.makeTranslation(0, -hy, 0)); }
    for (let i = 0; i < 2; i++) this.shoulder(i, k, a.arms[i].out, bw[8 + i]);
    for (let i = 0; i < BONES; i++) { this.bones[i].matrix.copy(bw[i]); this.bones[i].matrixWorld.copy(bw[i]); this.bones[i].matrixWorldNeedsUpdate = false; }
    this.headG.matrix.copy(k.head); this.headG.matrixWorldNeedsUpdate = true;
    this.tag.position.copy(a.k.hc); this.tag.position.y += this.tagUp;
    this.chair.matrix.copy(k.chair).multiply(_m.makeScale(a.B.chairW, 1, 1)); this.chair.matrixWorldNeedsUpdate = true;
    this.shadow.position.setFromMatrixPosition(k.seat); this.shadow.position.y = 0.004;
    // arms
    for (let i = 0; i < 2; i++) {
      const o = a.arms[i].out, side = a.arms[i].side;
      const h = this.hands[i], shape = a.arms[i].shape || 'open', hs = a.B.handScale || 1;
      _hx.copy(o.X); _hy.copy(o.Y); _hz.copy(o.Z); _S.copy(o.S); _E.copy(o.E); _W.copy(o.W);
      // the fan's hand: up into the cards and behind them, the arm solved again to that wrist
      const gw = this.gripW[i] += ((shape === 'hold' && a.count > 0 ? 1 : 0) - this.gripW[i]) * (1 - Math.exp(-(dt || 0) * 14));
      if (gw > 0.003) {
        const la = _S.distanceTo(_E), lb = _E.distanceTo(_W);
        _W.addScaledVector(_hz, GRIP.up * hs * gw).addScaledVector(_hy, GRIP.back * hs * gw);
        _d.subVectors(_W, _S); let L = _d.length(); _d.divideScalar(L || 1);
        const Lc = Math.min(Math.max(L, Math.abs(la - lb) + 0.02), (la + lb) * 0.999); if (Lc !== L) { _W.copy(_S).addScaledVector(_d, Lc); L = Lc; }
        _pl.subVectors(_E, _S); _pl.addScaledVector(_d, -_pl.dot(_d)); if (_pl.lengthSq() < 1e-8) _pl.set(0, -1, 0).addScaledVector(_d, _d.y); _pl.normalize();
        const cosA = Math.min(1, Math.max(-1, (la * la + L * L - lb * lb) / (2 * la * L)));
        _E.copy(_S).addScaledVector(_d, la * cosA).addScaledVector(_pl, la * Math.sqrt(1 - cosA * cosA));
      }
      poseHand(h, shape, dt, _E, _W, _hx, _hy, _hz, a.arms[i].mode, a.count > 0); this.tubes[i].set(_S, _E, _W, _hx, _hy);
      h.matrix.makeBasis(_hx, _hy, _hz).setPosition(_W);
      if (i === 1) { const bw = this.bigW += ((a.handBig || 0) - this.bigW) * (1 - Math.exp(-(dt || 0) * 12)); if (bw > 0.002) h.matrix.scale(_bs.setScalar(1 + bw)); } // a hand sign: bigger than life
      h.matrixWorldNeedsUpdate = true;
      // the contact shadows: under the palm, and along the forearm (only what is low over the cloth)
      if (this.contact) {
        const vis = h.visible && this.body.visible;
        _d.copy(_W).addScaledVector(_hz, 0.065 * hs); const hh = _d.y - TABLE_Y, oh = vis ? 0.8 * Math.max(0, 1 - hh / 0.13) ** 2 : 0;
        contactBlob(this.contact, this.slot0 + i * 2, _d.x, _d.z, Math.atan2(_hz.x, _hz.z), (0.085 + hh * 0.5) * hs, (0.13 + hh * 0.5) * hs, oh);
        _pl.lerpVectors(_E, _W, 0.62); const fh = _pl.y - TABLE_Y, len = Math.hypot(_W.x - _E.x, _W.z - _E.z), of = vis ? 0.6 * Math.max(0, 1 - fh / 0.1) ** 2 : 0;
        contactBlob(this.contact, this.slot0 + i * 2 + 1, _pl.x, _pl.z, Math.atan2(_W.x - _E.x, _W.z - _E.z), 0.085 + fh * 0.4, len * 0.85 + 0.05, of);
      }
    }
  }

  // a shoulder goes with its arm: it rides the joint (a shrug lifts it), turns a third of the way after the upper arm, and rises when the arm does
  shoulder(i, k, o, out) {
    const s = i ? -1 : 1; _d.subVectors(o.E, o.S).normalize(); _m.copy(k.chest).invert(); _d.transformDirection(_m); _pl.set(s * 0.32, -0.9, 0.28).normalize();
    _q.setFromUnitVectors(_pl, _d); _q2.identity().slerp(_q, 0.34); out.copy(k.chest); _hx.copy(k.sh[i]).applyMatrix4(_m); _hx.y += 0.022 * Math.max(0, _d.y + 0.25);
    return out.multiply(_m.compose(_hx, _q2, _one));
  }

  dispose(scene) { this.off(); for (const o of this.all) scene.remove(o); if (this.contact) for (let k = 0; k < SH_SLOTS; k++) contactBlob(this.contact, this.slot0 + k, 0, 0, 0, 0, 0, 0); }
}

// (a name tag's picture is labels.js nameTex: the looks round, the screen part)

let BLOB = null;
export function blobTex() {
  if (BLOB) return BLOB;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,0.65)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); BLOB = markShared(new THREE.CanvasTexture(c)); BLOB.colorSpace = THREE.SRGBColorSpace; return BLOB;
}
