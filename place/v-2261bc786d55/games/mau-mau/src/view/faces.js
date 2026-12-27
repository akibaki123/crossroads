// Everything on the face: the eyes (iris, pupil, catch-light, lids and lashes, drawn by one small shader
// on each eyeball), the brows and the mouth (one soft mesh per face, re-shaped in place each frame and
// laid on the sculpted head), how far the jaw and the cheeks go with it (bones of the body: heads.js), and the
// tears, sweat and steam. people.js makes one Face per person (new Face(actor, headG, skin)) and calls
// update(dt) each frame; what it draws is actor.face (actor.js writes it, the acts drive it), and the
// eyes aim at actor.gazeAt, both on the one point.
//
// Cost per face: 2 eyeballs + 1 feature mesh (+ drops while they
// fall). Geometry and materials are shared between the twelve wherever they do not differ.

import * as THREE from 'three';
import { markShared } from './gfx.js';
import { M as MATS, kind, bindKit, kitKey } from './mats.js';
import { lookOf, buildOne } from './bodies.js';
import { customOf } from './custom.js';
import { headShape, jawK, cheekK, CHEEK_AT } from './heads.js';

const PI = Math.PI, TAU = PI * 2, EZ = 0.8;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------------------------------------
// The twelve's faces. Sizes are shares of the head's radius R unless said otherwise.
//   eyes   ex, ey (where: shares of the head's half width / half height), er (radius), ew, eh (oval),
//          iris (colour), irisR / pupil (angles on the ball), up / lo (where the lids rest, radians),
//          lid0 / low0 (how closed they rest), slant (+ = outer corner up), lash, wing, shadow (lid paint)
//   brows  bLen (half length), bTh (half thickness), bTaper (thinner toward the temple), bArch, bTilt
//          (+ = angry at rest), bLift, bY (height over the eye, in eye radii), bMax (how far it may rise)
//   mouth  mY (height, share of the head's half height), mW (size), lu / ll (lip thickness), teeth
const D = {
  ex: 0.36, ey: -0.05, er: 0.29, ew: 0.97, eh: 1.06, sink: 0.5, iris: 0x5a3a22, irisR: 0.64, pupil: 0.52, up: 0.98, lo: -0.78, meet: -0.3,
  lid0: 0, low0: 0, slant: 0, lash: 0.075, lashLow: 0.03, wing: 0, shadow: null, shadowK: 0.6,
  bLen: 0.27, bTh: 0.05, bTaper: 0.45, bArch: 0.035, bTilt: 0, bLift: 0, bY: 1.3, bMax: 1, bAsym: 0, bSlit: 0,
  mY: -0.58, mW: 1, lu: 0.022, ll: 0.04, cheek: 1, blush: 0.05, teeth: '', tongue: 1, jaw: 1, grit: 'grit',
};
const CH = {
  zoki: { grit: 'shout', er: 0.27, ex: 0.38, eh: 1.0, iris: 0x5a3418, lid0: 0.08, slant: 0.05, bLen: 0.3, bTh: 0.075, bTaper: 0.15, bArch: 0.012, bTilt: 0.2, bY: 1.16, mY: -0.68, mW: 1.05, ll: 0.065, lu: 0.02 },
  mica: { grit: 'tight', ey: -0.04, er: 0.3, eh: 1.02, iris: 0x4a86a8, lash: 0.1, wing: 0.6, shadow: 0x8a6ac8, bLen: 0.25, bTaper: 0.5, bArch: 0.07, bLift: 0.2, bY: 1.45, bTh: 0.034, mY: -0.56, mW: 0.8, lu: 0.04, ll: 0.05, blush: 0.4 },
  gaga: { grit: 'snarl', er: 0.28, iris: 0x4a7a3a, lid0: 0.18, low0: 0.12, bTh: 0.06, bTaper: 0.3, bSlit: 1, bAsym: 0.3, mW: 1.1, teeth: 'gold' },
  baja: { er: 0.31, ex: 0.34, iris: 0x3a2a1a, lid0: 0.2, slant: -0.08, bLen: 0.21, bTh: 0.058, bTaper: 0.2, bArch: 0.05, bTilt: -0.16, bLift: 0.15, bY: 1.38, mW: 0.9, cheek: 1.25, blush: 0.2 },
  cica: { grit: 'tight', er: 0.275, ew: 1.05, eh: 0.96, iris: 0x2f7a4a, slant: 0.2, lash: 0.11, wing: 1, shadow: 0x7a4a3a, shadowK: 0.4, bLen: 0.3, bTh: 0.05, bTaper: 0.8, bArch: 0.03, bTilt: 0.22, bY: 1.16, bMax: 0.75, lu: 0.04, ll: 0.052, mW: 0.9 },
  laki: { er: 0.305, eh: 1.12, iris: 0x3a8ac8, irisR: 0.58, bLen: 0.24, bTh: 0.055, bArch: 0.05, bLift: 0.15, bY: 1.18, bMax: 0.7, mW: 1.05, teeth: 'buck' },
  profa: { grit: 'tight', ey: -0.04, er: 0.25, eh: 1.0, iris: 0x6a7078, lid0: 0.1, bLen: 0.26, bTh: 0.045, bTaper: 0.3, bTilt: -0.12, bArch: 0.02, bY: 1.38, bMax: 0.6, mW: 0.85 },
  kum: { grit: 'shout', er: 0.265, ex: 0.38, mY: -0.62, iris: 0x4a2a16, low0: 0.18, bLen: 0.28, bTh: 0.07, bTaper: 0.3, bArch: 0.06, bLift: 0.12, mW: 1.2, cheek: 1.35, blush: 0.45 },
  seka: { grit: 'snarl', ey: -0.06, er: 0.275, ew: 0.98, eh: 1.02, iris: 0x4a3020, lid0: 0.34, slant: 0.1, lash: 0.11, wing: 0.8, shadow: 0x3a2a44, bLen: 0.27, bTh: 0.048, bTaper: 0.5, bArch: 0.01, bLift: -0.1, bY: 1.18, bMax: 0.6, lu: 0.045, ll: 0.06 },
  deda: { er: 0.25, ex: 0.37, eh: 0.95, iris: 0x4a6c88, lid0: 0.28, slant: -0.18, bLen: 0.3, bTh: 0.08, bTaper: 0.0, bArch: 0.04, bTilt: -0.22, bY: 1.25, bMax: 0.5, mY: -0.69, ll: 0.06, teeth: 'few' },
  zile: { grit: 'shout', er: 0.28, eh: 1.04, iris: 0x4aa2dc, irisR: 0.6, shadow: 0x2a2030, shadowK: 0.42, lash: 0.1, lashLow: 0.06, bMax: 0.6, bY: 1.16, bLen: 0.27, bTh: 0.05, bTaper: 0.55, bTilt: 0.18, bArch: 0.02, mW: 1.1, tongue: 1.5 },
  sef: { grit: 'shout', er: 0.29, eh: 1.1, iris: 0x6a4420, bLen: 0.3, bTh: 0.045, bTaper: 0.65, bArch: 0.07, bLift: 0.05, bY: 1.18, bMax: 0.7, mW: 0.9 },
  bata: { grit: 'snarl', er: 0.245, ex: 0.35, eh: 0.96, iris: 0x4a6a80, lid0: 0.16, low0: 0.1, bLen: 0.27, bTh: 0.055, bTaper: 0.35, bArch: 0.01, bTilt: 0.16, bLift: -0.04, bY: 1.2, bMax: 0.6, mY: -0.64, mW: 0.95 },
};
export function faceOf(id) { return { ...D, ...(CH[id] || customOf(id)?.face || {}) }; }

// the face parts' sizes and spots, in the head bone's frame (index 0 = his left, +x). Everything is measured on the sculpted head (heads.js), at the
// person's own size k
export function faceSpots(spec, B) {
  const k = B.k || 1, B1 = buildOne(spec), H = headShape(spec.id, B1), r = B.headR3, R = B.headR, c = B1.headC.clone().multiplyScalar(k), C = faceOf(spec.id), L = lookOf(spec.id);
  const er = R * C.er * 1.06, z = (x, y) => H.front.at(x / k, y / k) * k;
  const eye = (sx) => { const x = sx * C.ex * r.x, y = c.y + C.ey * r.y + (C.dy || 0) * sx * r.y; return new THREE.Vector3(x, y, z(x, y) - er * C.sink); };
  return {
    er, c, z, eyes: [eye(1), eye(-1)], eyeR: new THREE.Vector3(er * C.ew, er * C.eh, er * EZ), // a flattened ball: it bulges less from the side seats
    mouthY: c.y + C.mY * r.y, mx: (C.mx || 0) * r.x, mw: R * C.mW,
    browCol: L.browCol ?? (L.tache === 'white' || L.hair === 'flatcap' ? 0xf4f0e8 : spec.id === 'mica' ? 0x5a2f8c : new THREE.Color(spec.hair).multiplyScalar(0.6).getHex()),
    lips: L.lips || 0,
  };
}

// ------------------------------------------------------------------------------------------------
// shared geometry and materials
const eyeGeo = markShared(new THREE.SphereGeometry(1, 13, 11, 0, PI)); // the front half of a ball (the back is in the head)
const dropGeo = markShared(new THREE.SphereGeometry(1, 8, 6));
const FEAT_MAT = markShared(MATS.skin({ vertexColors: true }));
FEAT_MAT.onBeforeCompile = (sh) => bindKit(sh, FEAT_MAT, { hook: 'kNoSh = 0.6;' }); FEAT_MAT.customProgramCacheKey = () => kitKey('mm-feat');   // (a face takes less of the key's shadow: people.js SOFT)
const TEAR_MAT = markShared(new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.9 }));
const SWEAT_MAT = markShared(new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.85 }));
const STEAM_MAT = markShared(new THREE.MeshBasicMaterial({ color: 0xf4f4f4, transparent: true, opacity: 0.75, depthWrite: false }));

// The eye: a white ball with the iris, the pupil and two catch-lights painted where it looks, the two
// lids cutting it (skin, lit like skin, with a lash line along each edge and the upper lid's shadow on
// the ball). All in the fragment shader of one Lambert material, so an eye is one draw call and its
// edges stay clean at any size.
function eyeMaterial() {
  const m = MATS.ceramic({ color: 0xffffff }); // (a wet ball; its lids are skin: the hook below)
  const u = m.userData.u = {
    uGaze: { value: new THREE.Vector3(0, 0, 1) }, uHi: { value: new THREE.Vector3(0.3, 0.4, 0.86) },
    uLid: { value: new THREE.Vector4(0.98, -0.86, 0, 0) },     // upper edge, lower edge (radians up from straight ahead), their slants
    uIris: { value: new THREE.Vector4(0.6, 0.3, 0.14, 0) },    // iris, pupil, catch-light (chord radii)
    uLash: { value: new THREE.Vector4(0.07, 0.03, 0, 0) },     // upper line, lower line, wing at the outer corner
    uRed: { value: 0 }, uIrisCol: { value: new THREE.Color() }, uShut: { value: 0 }, uSkinCol: { value: new THREE.Color() }, uLidCol: { value: new THREE.Color() }, uLashCol: { value: new THREE.Color(0x1c1012) },
    uSide: { value: 1 },
  };
  m.onBeforeCompile = (sh) => {
    bindKit(sh, m, { hook: 'kNoSh = 0.6; kA = mix(vec4(0.10, 22.0, 0.015, 0.16), vec4(0.5, 160.0, 0.16, 0.0), eyeBall); kB = vec4(0.22, 0.1 * (1.0 - eyeBall), 0.0, mix(5.0, 1.5, eyeBall));' });
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vEye = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vEye;
        uniform vec3 uGaze; uniform vec3 uHi; uniform vec4 uLid; uniform vec4 uIris; uniform vec4 uLash;
        uniform vec3 uIrisCol; uniform vec3 uLidCol; uniform vec3 uLashCol; uniform vec3 uSkinCol; uniform float uSide, uRed, uShut; float eyeBall;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 eyeEmis = vec3(0.0);
        {
          vec3 p = normalize(vEye);
          float xs = p.x * uSide;                                  // -1 at the nose .. +1 at the temple
          float th = atan(p.y, max(p.z, 0.0001));                  // how far up the ball, round its side-to-side axis
          float upA = uLid.x + uLid.z * xs, loA = uLid.y + uLid.w * xs;
          // an eye has corners: toward them the lids come together (the ball's own cut into the face is ragged, and stays under skin), and a shut eye's line sags
          float cr = smoothstep(0.6, 1.0, abs(xs)), md = mix(loA, upA, 0.4);
          loA = mix(loA, md, cr); upA = mix(upA, md, cr);
          float sag = 0.2 * uShut * (xs * xs - 0.3); loA += sag; upA += sag;
          float upE = max(upA, loA);                               // shut: the upper lid lies on the lower one
          float aa = fwidth(th) * 1.1 + 0.0005;
          float open = smoothstep(-aa, aa, upE - th) * smoothstep(-aa, aa, th - loA);
          // the ball
          float dG = length(p - uGaze), aw = fwidth(dG) * 1.1 + 0.0005;
          vec3 col = vec3(0.92, 0.91, 0.87) * (1.0 - 0.3 * smoothstep(0.5, 1.0, length(p.xy)));
          col = mix(col, col * vec3(1.0, 0.42, 0.36), uRed * smoothstep(0.25, 0.95, dG));   // (bloodshot: rage, and a long night)
          float lowr = clamp(0.5 - (p.y - uGaze.y) / (2.0 * uIris.x), 0.0, 1.0);
          vec3 ic = uIrisCol * (0.5 + 1.0 * lowr * lowr) * (1.0 - 0.78 * smoothstep(uIris.x * 0.72, uIris.x * 0.98, dG));
          col = mix(col, ic, 1.0 - smoothstep(uIris.x - aw, uIris.x + aw, dG));
          col = mix(col, vec3(0.006, 0.005, 0.012), 1.0 - smoothstep(uIris.y - aw, uIris.y + aw, dG));
          col *= mix(vec3(0.5, 0.48, 0.6), vec3(1.0), smoothstep(0.0, 0.45, upE - th));     // the upper lid's shadow
          float hi = 1.0 - smoothstep(uIris.z - aw, uIris.z + aw, length(p - uHi));
          vec3 h2 = normalize(uGaze * 2.0 - uHi);
          hi = max(hi, 0.55 * (1.0 - smoothstep(uIris.z * 0.45 - aw, uIris.z * 0.45 + aw, length(p - h2))));
          // the lids and their lash lines
          float wU = uLash.x * (1.0 + uLash.z * smoothstep(0.1, 0.9, xs)) * (1.0 + 0.35 * uShut);
          float lineU = smoothstep(-aa, aa, th - (upE - wU * 0.35)) * (1.0 - smoothstep(-aa, aa, th - (upE + wU)));
          lineU *= 1.0 - smoothstep(0.84, 0.95, abs(xs)) * (1.0 - 0.6 * uShut);
          float lineL = smoothstep(-aa, aa, th - (loA - uLash.y)) * (1.0 - smoothstep(-aa, aa, th - (loA + uLash.y * 0.2)));
          // shut, long lashes lie on the cheek: a few points under the line, longer toward the temple
          float tooth = abs(fract(xs * 3.6 + 0.25) - 0.5) * 2.0, lashL = uLash.z * uShut * (0.05 + 0.2 * smoothstep(-0.5, 0.75, xs)) * smoothstep(0.92, 0.8, abs(xs));
          lineU = max(lineU, smoothstep(-aa, aa, upE - th) * step(0.001, lashL) * (1.0 - smoothstep(-aa, aa, (upE - th) - lashL * smoothstep(0.25, 1.0, tooth))));
          // the lid: painted (if she paints) from the lashes up, thinning out into skin; the fold it opens at; under the line it is only skin
          float upL = th - upE, fold = exp(-pow((th - 0.64 + 0.25 * xs * xs) / 0.1, 2.0)) * smoothstep(0.25, 0.6, 0.7 - upE);
          vec3 lid = mix(uSkinCol, uLidCol, step(0.0, upL) * (1.0 - smoothstep(0.1, 0.75, upL))) * (1.0 - 0.2 * smoothstep(0.22, 0.0, upL) * step(0.0, upL)) * (1.0 - 0.2 * fold * (1.0 - smoothstep(0.6, 0.9, abs(xs)))) * (1.0 - 0.14 * uShut * smoothstep(0.3, 0.0, -upL) * step(upL, 0.0));
          vec3 c = mix(lid, col, open);
          c = mix(c, mix(uSkinCol, uLashCol, 0.55), lineL * (1.0 - uShut));
          c = mix(c, uLashCol, lineU);
          diffuseColor.rgb = c;
          float ball = open * (1.0 - lineU) * (1.0 - lineL); eyeBall = ball;
          eyeEmis = col * 0.3 * ball + vec3(1.0) * hi * ball;
        }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += eyeEmis;');
  };
  m.customProgramCacheKey = () => kitKey('mm-eye-4');
  return m;
}

// ------------------------------------------------------------------------------------------------
// The feature mesh: two brows, then the mouth (lips, the dark inside, teeth, tongue), then the lines
// between the teeth and the single-tooth patches. One fixed set of triangles, shared by every face;
// each face owns its positions, normals and colours.
const NB = 12, NS = 6, BROW_V = (NB + 1) * NS;
const NC = 18, ROWS = 18, MOUTH_V = (NC + 1) * ROWS;
const NSEP = 7, NSLOT = 8;
const MOUTH0 = 2 * BROW_V, SEP0 = MOUTH0 + MOUTH_V, SLOT0 = SEP0 + NSEP * 4, NV = SLOT0 + NSLOT * 4;
// mouth rows, top to bottom of each layer
// (the dark inside has five rows, C0 .. C1 with CA CB CC between, so it follows the curve of the chin)
const U0 = 0, U1 = 1, U2 = 2, C0 = 3, C1 = 4, T0 = 5, T1 = 6, B0 = 7, B1 = 8, G0 = 9, G1 = 10, L2 = 11, L1 = 12, L0 = 13, CA = 14, CB = 15, CC = 16, TM = 17;
const STRIPS = [[U0, U1], [U1, U2], [C0, CA], [CA, CB], [CB, CC], [CC, C1], [T0, TM], [TM, T1], [B0, B1], [G0, G1], [L2, L1], [L1, L0]];
const SEP_T = [-0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.66], SLOT_T = [-0.88, -0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.66, 0.88];
let FEAT_INDEX = null;
function featIndex() {
  if (FEAT_INDEX) return FEAT_INDEX;
  const ix = [];
  for (let b = 0; b < 2; b++) for (let j = 0; j < NB; j++) for (let k = 0; k < NS; k++) {
    const a = b * BROW_V + j * NS + k, b2 = b * BROW_V + j * NS + (k + 1) % NS, c = a + NS, d = b2 + NS;
    ix.push(a, b2, c, b2, d, c);
  }
  for (const [r0, r1] of STRIPS) for (let i = 0; i < NC; i++) {
    const a = MOUTH0 + i * ROWS + r0, b = a + ROWS, c = MOUTH0 + i * ROWS + r1, d = c + ROWS;
    ix.push(a, c, b, b, c, d);
  }
  for (let q = 0; q < NSEP + NSLOT; q++) { const a = SEP0 + q * 4; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  FEAT_INDEX = markShared(new THREE.BufferAttribute(new Uint16Array(ix), 1));
  return FEAT_INDEX;
}

// The mouths. Numbers are shares of the mouth's own size (about the head's radius): w half width, x
// shift, cL / cR the corners up (+) or down (his left / his right), up / dn how far the lips part above
// and below the line, pu / pd how square the opening is (2 round, 6 a box), skew (the upper lip lifted
// on one side), lu / ll lip thickness, prot how far the lips stick out, ends (1 = lips keep their
// thickness to the corners: a round mouth), tU / tL teeth (upper / lower, height), tg tongue (height),
// tgOut (tongue past the lower lip), wave (a wobble along the line), line (how thick the closed line).
const MK = ['w', 'x', 'y', 'cL', 'cR', 'up', 'dn', 'pu', 'pd', 'skew', 'lu', 'll', 'prot', 'ends', 'tU', 'tL', 'tg', 'tgOut', 'wave', 'line', 'sep'];
const M0 = { w: 0.37, x: 0, y: 0, cL: 0, cR: 0, up: 0, dn: 0, pu: 2, pd: 2, skew: 0, lu: 1, ll: 1, prot: 1, ends: 0, tU: 0, tL: 0, tg: 0, tgOut: 0, wave: 0, line: 1, sep: 0 };
const MOUTHS = {
  line: () => ({}),
  pressed: () => ({ w: 0.33, cL: -0.025, cR: -0.025, lu: 0.5, ll: 0.6, line: 0.75 }),
  smile: () => ({ w: 0.45, cL: 0.15, cR: 0.15 }),
  smirk: () => ({ w: 0.41, x: 0.05, cL: 0.2, cR: -0.015 }),
  grin: (op) => ({ w: 0.52, cL: 0.2, cR: 0.2, up: 0.015, dn: 0.1 + 0.07 * op, pu: 1.4, pd: 1.7, tU: 0.4 }),
  frown: () => ({ w: 0.4, cL: -0.17, cR: -0.17, y: 0.04 }),
  wobble: () => ({ w: 0.4, cL: -0.15, cR: -0.15, y: 0.04, wave: 1, ll: 1.3 }),
  pout: () => ({ w: 0.28, cL: -0.1, cR: -0.1, y: 0.05, lu: 1.3, ll: 2.4, prot: 1.9, ends: 0.5 }),
  o: (op) => ({ w: 0.2 + 0.06 * op, up: 0.06 + 0.04 * op, dn: 0.08 + 0.16 * op, lu: 0.8, ll: 0.9, prot: 1.15, ends: 1 }),
  open: (op) => ({ w: 0.33, cL: 0.03, cR: 0.03, up: 0.03 + 0.03 * op, dn: 0.07 + 0.22 * op, tU: 0.07, tg: 0.1 }),
  laugh: (op) => ({ w: 0.5, cL: 0.15, cR: 0.15, up: 0.025, dn: 0.14 + 0.26 * op, pu: 1.3, pd: 2.3, tU: 0.1, tg: 0.17 }),
  grit: () => ({ w: 0.48, cL: -0.05, cR: -0.05, up: 0.1, dn: 0.11, pu: 5, pd: 5, tU: 0.098, tL: 0.098, sep: 1 }),
  chew: (op, T) => ({ w: 0.31, x: 0.02 * Math.sin(T * 3.7), cL: 0.03 * Math.sin(T * 3.7), cR: -0.03 * Math.sin(T * 3.7), dn: 0.015 + 0.07 * op, tU: 0.02 }),
  // new ones
  sneer: (op) => ({ w: 0.42, cL: -0.02, cR: -0.09, up: 0.07 + 0.03 * op, dn: 0.02, pu: 1.6, skew: 0.9, tU: 0.3 }),
  kiss: () => ({ w: 0.12, up: 0.012, dn: 0.012, lu: 2.0, ll: 2.0, prot: 2.4, ends: 1 }),
  bleh: (op) => ({ w: 0.36, cL: 0.06, cR: 0.06, up: 0.02, dn: 0.14 + 0.08 * op, tU: 0.06, tg: 0.2, tgOut: 0.75 + 0.25 * op }),
  snarl: (op) => ({ w: 0.45, x: 0.03, cL: 0.02, cR: -0.13, up: 0.1 + 0.03 * op, dn: 0.05, pu: 1.8, pd: 3, skew: 0.85, tU: 0.3, tL: 0.03, sep: 1 }),
  shout: (op) => ({ w: 0.4, cL: -0.09, cR: -0.09, up: 0.1, dn: 0.2 + 0.1 * op, pu: 3.2, pd: 2.2, tU: 0.075, tL: 0.055, tg: 0.07 }),
  // despair at the sky: as open as a laugh, but the corners hang and the lip shakes
  howl: (op) => ({ w: 0.37, cL: -0.2, cR: -0.2, y: 0.06, up: 0.12, dn: 0.17 + 0.16 * op, pu: 2.2, pd: 3.4, tU: 0.045, tL: 0.05, tg: 0.1, wave: 0.35, ll: 1.3 }),
  tight: () => ({ w: 0.29, cL: -0.085, cR: -0.085, y: 0.03, lu: 0.45, ll: 0.55, line: 0.85 }),
  aw: (op) => ({ w: 0.27, cL: -0.03, cR: -0.03, up: 0.05, dn: 0.26 + 0.16 * op, pu: 2.2, pd: 2.2, tU: 0.06, tg: 0.12, ends: 0.6 }),
};
export const MOUTH_KINDS = Object.keys(MOUTHS);

const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _c = new THREE.Color(), _c2 = new THREE.Color();
let SZ = 0, NX = 0, NY = 0, NZ = 1; // what surf() returns

export class Face {
  constructor(actor, headG, skin) {
    this.a = actor; const spec = actor.spec, B = actor.B, L = lookOf(spec.id);
    const C = this.C = faceOf(spec.id), S = this.S = this.F = faceSpots(spec, B), R = this.R = B.headR;
    this.hc = S.c; this.hr = B.headR3; this.map = new Float32Array(65); this.my = C.mY; this.flush = 0; this.cu = 0; this.co = 0; this.cs = 1;
    const skinC = new THREE.Color(skin);
    // --- the eyes
    this.eyes = []; this.eu = [];
    const lidC = skinC.clone().multiplyScalar(0.97), bare = lidC.clone(); if (C.shadow) lidC.lerp(_c.set(C.shadow), C.shadowK);
    for (let i = 0; i < 2; i++) {
      const mat = eyeMaterial(), u = mat.userData.u;
      u.uIrisCol.value.set(C.iris); u.uLidCol.value.copy(lidC); u.uSkinCol.value.copy(bare); u.uSide.value = i ? -1 : 1;
      u.uLash.value.set(C.lash, C.lashLow, C.wing, 0); if (C.bruise && i === 0) { u.uLidCol.value.lerp(_c.set(0x4a2050), 0.55); u.uSkinCol.value.lerp(_c.set(0x4a2050), 0.55); }
      const e = new THREE.Mesh(eyeGeo, mat); e.position.copy(S.eyes[i]); e.scale.copy(S.eyeR); headG.add(e);
      this.eyes.push(e); this.eu.push(u);
    }
    this.gy = 0; this.gp = 0; this.jx = 0; this.jy = 0; this.nextDart = 0; this.gInit = false;
    // --- the brows and the mouth: one mesh
    this.pos = new Float32Array(NV * 3); this.nor = new Float32Array(NV * 3);
    const col = new Float32Array(NV * 3);
    const g = this.geo = new THREE.BufferGeometry();
    this.posA = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.norA = new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.posA); g.setAttribute('normal', this.norA); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(featIndex());
    this.paint(col, skinC, S, C, L);
    this.feat = new THREE.Mesh(g, FEAT_MAT); this.feat.frustumCulled = false; headG.add(this.feat);
    this.lu = C.lu * R * (L.lips ? 1.25 : 1); this.ll = C.ll * R * (L.lips ? 1.15 : 1);
    this.mp = { ...M0 }; this.mt = { ...M0 }; this.mInit = false;
    this.bx = new Float32Array(NB + 1); this.by = new Float32Array(NB + 1);
    this.sig = new Float32Array(MK.length + 10).fill(1e9);
    this.jd = 0; this.smile = 0; this.redK = 0; this.fwd = 0;
    // --- tears, sweat, steam
    this.drops = [];
    for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(dropGeo, i < 4 ? TEAR_MAT : SWEAT_MAT); d.visible = false; headG.add(d); this.drops.push({ m: d, t: 9, side: i % 2 ? 1 : -1, kind: i < 4 ? 'tear' : 'sweat' }); }
    for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(dropGeo, STEAM_MAT); d.visible = false; headG.add(d); this.drops.push({ m: d, t: 9, side: i % 2 ? 1 : -1, kind: 'steam' }); }
  }

  // the colours of the feature mesh (they never change)
  paint(col, skinC, S, C, L) {
    const set = (i, c, k = 1) => { col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; };
    const brow = new THREE.Color(S.browCol);
    for (let b = 0; b < 2; b++) for (let j = 0; j <= NB; j++) for (let k = 0; k < NS; k++) set(b * BROW_V + j * NS + k, brow, k === 1 || k === 2 ? 1.12 : k === 0 || k === 3 ? 0.95 : 0.7);
    const lip = L.lips ? new THREE.Color(L.lips) : skinC.clone().lerp(_c.set(0x7a3430), 0.3);
    const lipHi = L.lips ? lip.clone().lerp(_c.set(0xffffff), 0.12) : lip.clone().multiplyScalar(1.04);
    const cavTop = new THREE.Color(0x12030a), cavBot = new THREE.Color(0x4a0c16), tooth = new THREE.Color(0xffffff), toothLo = new THREE.Color(0xd6d2c6), tng = new THREE.Color(0xf0707a), tngLo = new THREE.Color(0xc8455a);
    const few = C.teeth === 'few';
    for (let i = 0; i <= NC; i++) {
      const o = MOUTH0 + i * ROWS;
      set(o + U0, lip, 0.9); set(o + U1, lipHi); set(o + U2, lip, 0.8);
      set(o + L2, lip, 0.85); set(o + L1, lipHi, 1.05); set(o + L0, lip, 0.8);
      set(o + C0, cavTop); set(o + C1, cavBot); set(o + CA, _c2.copy(cavTop).lerp(cavBot, 0.2)); set(o + CB, _c2.copy(cavTop).lerp(cavBot, 0.5)); set(o + CC, _c2.copy(cavTop).lerp(cavBot, 0.8));
      set(o + T0, few ? cavTop : toothLo); set(o + T1, few ? cavTop : tooth, 1.1); set(o + TM, few ? cavTop : tooth); set(o + B0, tooth, 1.05); set(o + B1, toothLo);
      set(o + G0, tng); set(o + G1, tngLo);
    }
    const sepC = new THREE.Color(0x8c8678);
    for (let q = 0; q < NSEP; q++) for (let k = 0; k < 4; k++) set(SEP0 + q * 4 + k, sepC);
    // single teeth: Gaga's gold one, Laki's two big front ones, Deda's last two
    this.slots = new Uint8Array(NSLOT);
    const gold = new THREE.Color(0xf2b81e), big = new THREE.Color(0xffffff);
    for (let q = 0; q < NSLOT; q++) {
      let c = tooth, on = 0;
      if (C.teeth === 'gold' && q === 5) { c = gold; on = 1; }
      if (C.teeth === 'buck' && (q === 3 || q === 4)) { c = big; on = 2; }
      if (C.teeth === 'gap' && q === 3) { c = cavTop; on = 1; }
      if (few && (q === 2 || q === 5)) { c = toothLo; on = 1; }
      this.slots[q] = on;
      for (let k = 0; k < 4; k++) set(SLOT0 + q * 4 + k, c, k < 2 ? 0.92 : 1.08);
    }
  }

  // The jaw and the cheeks are bones of the body's mesh (heads.js says which skin goes with them): a mouth that opens takes the chin down with it, a grin
  // pushes the cheeks up and out.
  bones(head, jaw, cl, cr) {
    jaw.copy(head).multiply(_m.makeTranslation(0, -this.jd, -0.12 * this.jd));
    const k = this.cs, r = this.hr, cy = this.hc.y + (this.my + CHEEK_AT[1]) * r.y, cz = this.hc.z + CHEEK_AT[2] * r.z;
    for (let i = 0; i < 2; i++) { const cx = (i ? -1 : 1) * CHEEK_AT[0] * r.x; (i ? cr : cl).copy(head).multiply(_m.makeScale(k, k, k).setPosition(cx * (1 - k), cy * (1 - k) + this.cu, cz * (1 - k) + this.co)); }
  }
  // which height of the resting face is at which height now (the jaw down by jd), asked once per frame and read by surf
  jawMap() {
    const m = this.map, r = this.hr.y, jd = this.jd / r;
    for (let i = 0; i <= 64; i++) { const y = -1.5 + i * 2.5 / 64; let a = y, b = y + jd; for (let k = 0; k < 9; k++) { const q = (a + b) / 2; if (q - jd * jawK(q, 0.8, this.my) > y) b = q; else a = q; } m[i] = (a + b) / 2; }
  }
  depth(x, y) {
    const c = this.hc, r = this.hr, jd = this.jd; let ny = (y - c.y) / r.y, dz = 0;
    if (jd > 1e-4) { const f = clamp((ny + 1.5) * 25.6, 0, 63.999), i = f | 0; const q = this.map[i] + (this.map[i + 1] - this.map[i]) * (f - i); dz = -0.12 * jd * jawK(q, 0.8, this.my); ny = q; }
    let z = this.S.z(x, c.y + ny * r.y);
    if (this.cs > 1.002) { const w = cheekK(x / r.x, ny, (z - c.z) / r.z, this.my) * 0.9; if (w > 0) dz += w * (this.co + (this.cs - 1) * (z - c.z - CHEEK_AT[2] * r.z)); }
    return z + dz;
  }
  // The face's surface straight in front of (x, y): the sculpted head with its jaw and cheeks where they are now, and (for the brows) the eyeballs. Sets SZ
  // and the normal NX, NY, NZ.
  surf(x, y, eyes) {
    const e = 0.0035; let z = this.depth(x, y), nx = (this.depth(x - e, y) - this.depth(x + e, y)) / (2 * e), ny = (this.depth(x, y - e) - this.depth(x, y + e)) / (2 * e), nz = 1;
    if (eyes) {
      const er = this.S.eyeR, pp = this.popNow - 1, kx = 1.02 + pp * 0.5, ky = 1.02 + pp * 1.2, k = 1.02 + pp * 0.35;
      for (let i = 0; i < 2; i++) {
        const q0 = this.S.eyes[i], hx = (x - q0.x) / (er.x * kx), hy = (y - q0.y) / (er.y * ky), q = 1 - hx * hx - hy * hy;
        if (q > 0) { const s = Math.sqrt(q), ze = q0.z + er.z * k * s; if (ze > z) { z = ze; nx = hx / er.x; ny = hy / er.y; nz = s / er.z; } }
      }
    }
    const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz); SZ = z; NX = nx * l; NY = ny * l; NZ = nz * l;
  }
  // a vertex at (x, y), w above the surface, its normal leaning by (tx, ty) across the surface
  put(i, x, y, w, tx, ty, eyes) {
    this.surf(x, y, eyes);
    const p = this.pos, n = this.nor, o = i * 3;
    p[o] = x + NX * w; p[o + 1] = y + NY * w; p[o + 2] = SZ + NZ * w + (eyes ? 0 : w * (1 - NZ));
    let ax = NX + tx, ay = NY + ty, az = NZ + this.fwd; const l = 1 / Math.sqrt(ax * ax + ay * ay + az * az);
    n[o] = ax * l; n[o + 1] = ay * l; n[o + 2] = az * l;
  }

  update(dt) {
    const a = this.a, F = a.face, C = this.C, S = this.S, R = this.R, er = S.er;
    const pop = this.popNow = F.pop || 1;
    // --- the mouth's shape: toward the kind the acts ask for (shapes blend, they never pop)
    const mt = this.mt, mp = this.mp, mk = MOUTHS[F.mouth === 'grit' ? C.grit : F.mouth] || MOUTHS.line, want = mk(clamp(F.open, 0, 1.3), a.T);
    for (const k of MK) mt[k] = want[k] ?? M0[k];
    // drunk: one lid gives up before the other, the eyes argue, the mouth wanders; asleep: the jaw hangs and goes with the breath
    const dz = a.drunk, dk = this.dk = dz ? clamp(((dz.lv || 0) - 2.8) / 1.8, 0, 1) : 0, zz = this.zz = dz && dz.out ? clamp(dz.k ?? 1, 0, 1) : 0;
    if (zz > 0.02) { const br = 0.5 + 0.5 * Math.sin(a.T * 1.7), Z = { w: 0.23, x: 0.05, cL: -0.06, cR: -0.02, up: 0.035, dn: 0.1 + 0.07 * br, ends: 0.8, tg: 0.1, tU: 0.03 }; for (const k of MK) mt[k] = mix(mt[k], Z[k] ?? M0[k], zz); }
    else if (dk > 0) { mt.x += 0.035 * dk * Math.sin(a.T * 0.9); mt.cL += 0.05 * dk; mt.cR -= 0.05 * dk; }
    if ((F.mside || 1) < 0) { const t = mt.cL; mt.cL = mt.cR; mt.cR = t; mt.x = -mt.x; mt.skew = -mt.skew; }
    const kk = this.mInit ? 1 - Math.exp(-dt * 22) : 1; this.mInit = true;
    for (const k of MK) mp[k] += (mt[k] - mp[k]) * kk;
    const smile = this.smile = clamp((mp.cL + mp.cR) / 0.3, -1, 1), grin = Math.max(0, smile);
    this.jd = clamp(mp.dn - 0.1, 0, 0.36) * 0.75 * S.mw * C.jaw;
    this.cu = (0.075 * grin - 0.015 * Math.max(0, -smile)) * R; this.co = 0.05 * grin * R * C.cheek; this.cs = 1 + 0.16 * grin * C.cheek; this.jawMap();
    // --- the eyes: both on the one point (actor.gazeAt), quick darts, lids that follow the look
    let ty = 0, tp = 0, dist = 2;
    _m.copy(a.k.head).invert();
    if (a.gazeAt) {
      _v.copy(a.gazeAt).applyMatrix4(_m); _v.y -= S.eyes[0].y; _v.z -= S.eyes[0].z;
      dist = _v.length(); ty = Math.atan2(_v.x, Math.max(_v.z, 0.05)); tp = Math.atan2(_v.y, Math.hypot(_v.x, Math.max(_v.z, 0.05)));
    } else { ty = (F.px[0] + F.px[1]) * 0.375; tp = (F.py[0] + F.py[1]) * 0.325; }
    ty = clamp(ty, -0.62, 0.62); tp = clamp(tp, -0.5, 0.42);
    if (!this.gInit) { this.gy = ty; this.gp = tp; this.gInit = true; }
    const gk = 1 - Math.exp(-dt * 40); this.gy += (ty - this.gy) * gk; this.gp += (tp - this.gp) * gk;
    this.nextDart -= dt; if (this.nextDart <= 0) { this.nextDart = 0.35 + Math.random() * 1.1; this.jx = (Math.random() - 0.5) * 0.07; this.jy = (Math.random() - 0.5) * 0.04; }
    const verg = clamp(Math.atan2(Math.abs(S.eyes[0].x), dist), 0, 0.1) + 0.17 * dk * (0.6 + 0.4 * Math.sin(a.T * 0.8));
    // the catch-light: on the key light's side of the iris (the floods behind and above your seat), the same side in both eyes
    const cam = a.W && a.W.cam;
    if (cam) { const bl = Math.hypot(cam.x, cam.z) || 1, bx = cam.x / bl, bz = cam.z / bl; _v2.set(bx * 14 + bz * 7, 17, bz * 14 - bx * 7).normalize().transformDirection(_m); } else _v2.set(0.35, 0.7, 0.6).normalize();
    const wide = clamp((pop - 1) * 2.4, 0, 1);
    for (let i = 0; i < 2; i++) {
      const u = this.eu[i], side = i ? -1 : 1;
      const yaw = this.gy + this.jx - side * verg, pit = this.gp + this.jy, cp = Math.cos(pit);
      const g = u.uGaze.value.set(Math.sin(yaw) * cp / C.ew, Math.sin(pit) / C.eh, Math.cos(yaw) * cp / EZ).normalize();
      // the catch-light sits a little off the iris's middle, toward the light
      const h = u.uHi.value.copy(_v2).addScaledVector(g, -_v2.dot(g)); if (h.lengthSq() < 1e-4) h.set(0.3, 0.9, 0); h.normalize().multiplyScalar(0.34).add(g).normalize();
      const ir = C.irisR * (1 - 0.24 * wide);
      u.uIris.value.set(2 * Math.sin(ir / 2), 2 * Math.sin(ir * C.pupil * (1 - 0.25 * wide) / 2), 0.15, 0);
      // lids
      const bl = F.brow[i], sq = clamp(F.squeeze, 0, 1), sqs = sq * sq * (3 - 2 * sq);
      const lid = clamp(F.lid[i] + C.lid0 * (1 - F.lid[i]) - 0.35 * wide + (i === 0 ? 0.24 : 0.04) * dk + zz, 0, 1); u.uRed.value = Math.max(0.55 * dk, 0.45 * this.redK);
      const low = clamp(F.low[i] + C.low0 + 0.28 * grin, 0, 1);
      let lo = C.lo + low * 0.72 - 0.12 * wide, up = C.up + 0.3 * wide + 0.5 * Math.min(0, pit) + 0.25 * Math.max(0, pit);
      lo = mix(lo, Math.max(lo, C.meet), sstep(0.5, 1, lid)); up = mix(up, lo - 0.03, lid);   // (the lids meet where it shows, low on the ball: it was under the cheek, and a shut eye was a smooth ball)
      lo = mix(lo, 0.3, sqs); up = mix(up, lo - 0.1, sqs);
      const shut = u.uShut.value = 1 - sstep(0.02, 0.3, up - lo);
      const tilt = clamp(bl.tilt + C.bTilt * 0.5, -1, 1);
      u.uLid.value.set(up, lo, (C.slant + tilt * 0.3) * (1 - sqs), C.slant * 0.5 * (1 - sqs));
      u.uLash.value.x = C.lash * (1 + 0.7 * sqs);
      this.eyes[i].scale.set(S.eyeR.x * (1 + (pop - 1) * 0.5), S.eyeR.y * (1 + (pop - 1) * 1.2), S.eyeR.z * (1 + (pop - 1) * 0.35) * (1 - 0.13 * shut)); // popped eyes grow on the face, not out of it
    }
    // --- the brows and the mouth: rebuilt only when something moved
    const sg = this.sig; let moved = 0, n = 0;
    const chk = (v) => { if (Math.abs(sg[n] - v) > 2e-4) moved = 1; sg[n++] = v; };
    for (const k of MK) chk(mp[k]);
    chk(mp.wave > 0.02 ? a.T : 0);
    const mouthMoved = moved; moved = 0;
    chk(F.brow[0].lift); chk(F.brow[0].tilt); chk(F.brow[1].lift); chk(F.brow[1].tilt); chk(pop); chk(dk);
    if (moved) { const dl = F.brow[0].lift - F.brow[1].lift; for (let i = 0; i < 2; i++) this.buildBrow(i, i ? -1 : 1, F.brow[i], pop, Math.max(0, i ? dl : -dl)); }
    if (mouthMoved) this.buildMouth(a.T);
    if (moved || mouthMoved) { this.posA.needsUpdate = true; this.norA.needsUpdate = true; }
    // --- cheeks and jaw
    const red = this.redK += ((a.red ? 1 : 0) - this.redK) * Math.min(1, dt * 5); if (a.red) a.red = Math.max(0, a.red - dt * 2.5);
    this.flush = Math.max(red, 0.8 * (a.drunkRed || 0));   // (the drunk-high round: pink cheeks from Warm)
    // --- tears (laughing), sweat (eating cards), steam
    this.updateDrops(dt, F);
  }

  // a brow: a soft bar lying on the forehead (and over the top of the eyeball when it comes down)
  buildBrow(bi, side, bl, pop, cocked) { // cocked: how far the OTHER brow is raised above this one
    const C = this.C, S = this.S, R = this.R, e = S.eyes[bi];
    const tilt = clamp(bl.tilt + C.bTilt + 0.45 * cocked, -1.2, 1.2), ang = Math.max(0, tilt), sad = Math.max(0, -tilt);
    let lift = bl.lift + C.bLift + (bi === 0 ? C.bAsym : 0) + (bi ? 0.55 : -0.2) * (this.dk || 0) + (pop - 1) * 1.2 - 0.55 * cocked; lift = Math.min(lift, C.bMax + Math.max(0, C.bLift));
    const len = C.bLen * R * (1 - 0.06 * ang), th = C.bTh * R, hD = Math.min(th * 0.6, 0.03 * R);
    const cx = e.x - side * (0.04 * ang + 0.03 * sad) * R, cy = e.y + S.eyeR.y * C.bY + (lift > 0 ? lift * 0.14 : lift * 0.11) * R - 0.03 * ang * R;
    const arch = C.bArch * R * (1 + 0.7 * Math.max(0, lift)) * (1 - 0.6 * ang) + 0.02 * R * sad;
    const X = this.bx, Y = this.by;
    for (let j = 0; j <= NB; j++) {
      const u = j / NB, s = side > 0 ? 2 * u - 1 : 1 - 2 * u; // -1 at the nose .. +1 at the temple
      X[j] = cx + side * s * len;
      Y[j] = cy + arch * (1 - s * s) + tilt * len * (0.62 * s - 0.24) * 0.95 - sad * 0.05 * R * (s > 0 ? s * s : 0) + ang * 0.03 * R * (s < 0 ? -s * s : 0);
    }
    for (let j = 0; j <= NB; j++) {
      const u = j / NB, s = side > 0 ? 2 * u - 1 : 1 - 2 * u;
      const j0 = Math.max(0, j - 1), j1 = Math.min(NB, j + 1);
      let tx = X[j1] - X[j0], ty = Y[j1] - Y[j0]; const tl = 1 / (Math.hypot(tx, ty) || 1); tx *= tl; ty *= tl;
      const px = -ty, py = tx; // up across the brow
      const end = j === 0 || j === NB ? 0 : Math.sqrt(Math.max(0, 1 - s ** 6));
      let hT = th * (1 - C.bTaper * (s + 1) / 2) * end;
      if (C.bSlit && bi === 1 && Math.abs(s - 0.42) < 0.09) hT *= 0.12; // Gaga's shaved slit
      const hd = hD * Math.min(1, end * 1.4);
      for (let k = 0; k < NS; k++) {
        const an = (k / NS) * TAU, ca = Math.cos(an), sa = Math.sin(an);
        const x = X[j] + px * ca * hT, y = Y[j] + py * ca * hT;
        this.put(bi * BROW_V + j * NS + k, x, y, hd * (1 + sa) + 0.0006, 0, 0, true);
        // the normal: round the bar
        const o = (bi * BROW_V + j * NS + k) * 3, n = this.nor;
        let ax = px * ca + NX * sa * 1.4, ay = py * ca + NY * sa * 1.4, az = NZ * sa * 1.4 - (px * NX + py * NY) * ca * 0.5; const l = 1 / (Math.sqrt(ax * ax + ay * ay + az * az) || 1);
        n[o] = ax * l; n[o + 1] = ay * l; n[o + 2] = az * l;
      }
    }
  }

  // the mouth: lips, the dark inside, teeth, tongue, on the curve of the face (and of the dropped jaw)
  buildMouth(T) {
    const p = this.mp, S = this.S, M = S.mw, R = this.R, k = R / 0.16;
    const y0 = S.mouthY + p.y * M, x0 = p.x * M + (S.mx || 0), tip = (this.C.mTilt || 0) * M, W = p.w * M, LINE = 0.013 * M * p.line;
    const lipW = 0.0058 * k * p.prot;
    let cU = 0, cL = 0; // the opening's top and bottom at the middle (for the tongue)
    for (let i = 0; i <= NC; i++) {
      const t = -1 + (2 * i) / NC, at = Math.abs(t), o = MOUTH0 + i * ROWS;
      const base = y0 + (t > 0 ? p.cL : p.cR) * Math.pow(at, 1.7) * M + (p.wave > 0.02 ? p.wave * 0.02 * M * Math.sin(t * 7.5 + T * 28) : 0) + tip * t;
      const lt = Math.sqrt(Math.max(0, 1 - t * t));
      const upT = p.up * M * (1 - Math.pow(at, p.pu)) * (1 + p.skew * t), dnT = p.dn * M * (1 - Math.pow(at, p.pd));
      const yU = base + LINE * lt + upT, yL = base - LINE * lt - dnT, x = x0 + t * W;
      if (i === NC / 2) { cU = yU; cL = yL; }
      const taper = mix(Math.pow(Math.max(0, 1 - Math.pow(at, 2.6)), 0.7), lt > 0 ? Math.min(1, lt * 3) : 0, p.ends);
      const lipU = this.lu * p.lu * taper * (1 - 0.22 * Math.exp(-(t * t) / 0.03)), lipL = this.ll * p.ll * taper;
      const wE = 0.003 * k, wc = lipW * Math.min(1, taper * 1.5);
      // lips
      const xo = (t < 0 ? -1 : 1) * p.ends * at * at * at * (lipU + lipL) * 0.5; // a round mouth: the lips go round the sides too
      this.put(o + U0, x + xo, yU + lipU, 0.0005, 0, 0.9); this.put(o + U1, x + xo * 0.5, yU + lipU * 0.45, wE + wc, 0, 0.25); this.put(o + U2, x, yU, wE, 0, -0.7);
      this.put(o + L2, x, yL, wE, 0, 0.7); this.put(o + L1, x + xo * 0.5, yL - lipL * 0.5, wE + wc * 1.2, 0, -0.1); this.put(o + L0, x + xo, yL - lipL, 0.0005, 0, -0.9);
      // the inside
      this.put(o + C0, x, yU, 0.0012 * k, 0, 0); this.put(o + C1, x, yL, 0.0012 * k, 0, 0);
      this.put(o + CA, x, yU + (yL - yU) * 0.25, 0.0012 * k, 0, 0); this.put(o + CB, x, yU + (yL - yU) * 0.5, 0.0012 * k, 0, 0); this.put(o + CC, x, yU + (yL - yU) * 0.75, 0.0012 * k, 0, 0);
      const open = yU - yL; this.fwd = 1.2;
      const tU = Math.min(open, p.tU * M * (1 - 0.25 * at * at)), tL = Math.min(Math.max(0, open - tU - (p.tU > 0 && p.tL > 0 ? 0.012 * M : 0)), p.tL * M);
      this.put(o + T0, x, yU, 0.003 * k, 0, 0.2); this.put(o + TM, x, yU - tU * 0.5, 0.0032 * k, 0, 0); this.put(o + T1, x, yU - tU, 0.003 * k, 0, -0.15);
      this.put(o + B0, x, yL + tL, 0.0028 * k, 0, 0.15); this.put(o + B1, x, yL, 0.0028 * k, 0, 0); this.fwd = 0;
    }
    this.fwd = 1.2;
    // the tongue: a mound on the floor of the mouth; out over the lip when it is stuck out
    const openC = cU - cL, tgH = Math.min(Math.max(0, openC - 0.02 * M) * 0.62, p.tg * M * this.C.tongue), out = p.tgOut * 0.16 * M * this.C.tongue;
    for (let i = 0; i <= NC; i++) {
      const t = -1 + (2 * i) / NC, o = MOUTH0 + i * ROWS, c1 = (o + C1) * 3, yL = this.pos[c1 + 1], x = x0 + t * W;
      const f = Math.max(0, 1 - (t / 0.66) * (t / 0.66)), fy = Math.sqrt(f);
      this.put(o + G0, x, yL + tgH * fy, (0.0042 + (out > 0 ? 0.003 : 0)) * k, 0, 0.3);
      this.put(o + G1, x, yL - out * f, (0.0055 + (out > 0 ? 0.009 : 0)) * k, 0, -0.3);
    }
    // lines between the teeth (they show when the teeth are bared), and the single teeth
    const colY = (t, row) => { const f = (t + 1) / 2 * NC, i = Math.min(NC - 1, Math.floor(f)), u = f - i, a = (MOUTH0 + i * ROWS + row) * 3 + 1; return this.pos[a] + (this.pos[a + ROWS * 3] - this.pos[a]) * u; };
    const colX = (t) => x0 + t * W;
    for (let q = 0; q < NSEP; q++) {
      const t = SEP_T[q], hw = (p.sep > 0.05 || q === 3 ? 0.012 : 0.006) * (this.C.teeth === 'buck' && q === 3 ? 1.6 : 1), b = SEP0 + q * 4;
      const yt = colY(t, T0), yb = colY(t, T1), on = yt - yb > 0.004 * M && this.C.teeth !== 'few' ? 1 : 0;
      this.put(b, colX(t - hw * on), yt, 0.0036 * k, 0, 0); this.put(b + 1, colX(t + hw * on), yt, 0.0036 * k, 0, 0); this.put(b + 2, colX(t - hw * on), yb, 0.0036 * k, 0, 0); this.put(b + 3, colX(t + hw * on), yb, 0.0036 * k, 0, 0);
    }
    for (let q = 0; q < NSLOT; q++) {
      const b = SLOT0 + q * 4, kind = this.slots[q], t0 = SLOT_T[q] + 0.012, t1 = SLOT_T[q + 1] - 0.012;
      const few = this.C.teeth === 'few';
      const yt0 = colY(t0, T0), yt1 = colY(t1, T0);
      // a single tooth hangs from the upper lip into the opening (Deda's two, Laki's long front ones); Gaga's gold one fills its place
      const openHere = Math.max(0, colY((t0 + t1) / 2, C0) - colY((t0 + t1) / 2, C1));
      const h = !kind ? 0 : few ? Math.min(openHere * 0.8, 0.075 * M) : kind === 2 ? Math.min(openHere * 0.9, Math.max(colY((t0 + t1) / 2, T0) - colY((t0 + t1) / 2, T1), 0) * 1.5 + (openHere > 0.02 * M ? 0.035 * M : 0)) : Math.max(0, colY((t0 + t1) / 2, T0) - colY((t0 + t1) / 2, T1));
      const w = 0.004 * k;
      this.put(b, colX(t0), yt0, w, 0, 0); this.put(b + 1, colX(t1), yt1, w, 0, 0); this.put(b + 2, colX(t0), yt0 - h, w, 0, 0); this.put(b + 3, colX(t1), yt1 - h, w, 0, 0);
    }
    this.fwd = 0;
  }

  updateDrops(dt, F) {
    const S = this.S, er = S.er, B = this.a.B;
    for (const d of this.drops) {
      d.t += dt;
      const want = d.kind === 'tear' ? F.tears : d.kind === 'steam' ? F.steam : F.sweat;
      const life = d.kind === 'tear' ? 0.9 : d.kind === 'steam' ? 1.0 : 1.4;
      if (d.t > life && want > 0.2 && Math.random() < dt * (d.kind === 'tear' ? 3 : d.kind === 'steam' ? 6 : 1.5) * want) { d.t = 0; d.r = 0.6 + Math.random() * 0.5; }
      if (d.t > life) { d.m.visible = false; continue; }
      const u = d.t / life;
      d.m.visible = true;
      if (d.kind === 'tear') {
        const e = S.eyes[d.side > 0 ? 0 : 1];
        // out of the outer corner, a hop outward, then down the cheek and off
        d.m.position.set(e.x + d.side * er * (0.9 + u * 0.9), e.y - er * 0.4 - u * u * 0.16, e.z + er * 0.2 - u * 0.05);
        d.m.scale.set(0.011, 0.016 * (1 + u * 0.4), 0.011).multiplyScalar(d.r);
      } else if (d.kind === 'steam') { // puffs out of the ears, rising and swelling
        d.m.position.set(d.side * B.headR3.x * (1.05 + u * 0.4), B.headC.y + u * 0.22, B.headC.z - 0.02);
        d.m.scale.setScalar((0.025 + u * 0.05) * d.r); d.m.material.opacity = 0.75 * (1 - u);
      } else {
        d.m.position.set(d.side * B.headR3.x * 0.82, B.headC.y + B.headR3.y * (0.55 - u * 0.5), B.headC.z + B.headR3.z * 0.5);
        d.m.scale.set(0.012, 0.018, 0.012).multiplyScalar(d.r);
      }
    }
  }
}
