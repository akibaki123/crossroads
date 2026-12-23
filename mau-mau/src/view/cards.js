// The 160 cards: real objects with thickness (rounded corners, cream faces with big corner marks,
// one back), all of them in ONE instanced draw call for the world and one for your own hand (drawn
// after the world with the depth cleared, so nothing ever comes between your mouse and your cards).
// Faces come from one canvas atlas (card-art.js draws them); each instance says which face it shows. A card that is moved fast bends with the air
// and springs flat (CardSet.commit reads how fast it goes: nobody has to say so).

import * as THREE from 'three';
import { markShared } from './gfx.js';
import { M, bindKit, kitKey } from './mats.js';
import { CARD_W, CARD_H, CARD_T, CLOTH_TOP } from './rig.js';
import { drawFace, drawJoker, drawBack, drawBlank, W as CW, H as CH, suitPath } from './card-art.js';
export { suitPath };

export const SUITS = ['S', 'H', 'D', 'C'], RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const JOKER = 52, BACK = 53, EDGE = 54;
// the face side of a card this screen may not know (the others' hands, a card in flight): blank card stock, not a second back
// (his 18 Dec 02:54: "cards that persons around me hold thats facing towards them should be blank on their side and not have the
// backside on both sides ... they read bad because they have 2 back sides")
export const BLANK = 55;
const COLS = 11, ROWS = 6, SC = 1.25, TW = CW * SC, TH = CH * SC;   // (SC: atlas pixels a face pixel: his own cards at 1080p are drawn about that much bigger than the faces' box)
export const faceIndex = (c) => (!c || !c.rank ? -1 : c.rank === 'JK' || c.suit === 'X' ? JOKER : SUITS.indexOf(c.suit) * 13 + RANKS.indexOf(c.rank));

let ATLAS = null;
export function cardAtlas() { const g = atlasSteps(); let q; while (!(q = g.next()).done); return q.value; }
export function* atlasSteps() { // (a step at a time inside the place: shared/seat.js)
  if (ATLAS) return ATLAS;
  const c = document.createElement('canvas'); c.width = COLS * TW; c.height = ROWS * TH;
  const x = c.getContext('2d');
  const at = (i, f) => { x.save(); x.translate((i % COLS) * TW, Math.floor(i / COLS) * TH); x.scale(SC, SC); x.beginPath(); x.rect(0, 0, CW, CH); x.clip(); f(); x.restore(); };
  for (let si = 0; si < 4; si++) for (let ri = 0; ri < 13; ri++) { if (ri % 5 === 0) yield 10; at(si * 13 + ri, () => drawFace(x, RANKS[ri], SUITS[si])); }
  at(JOKER, () => drawJoker(x)); at(BACK, () => drawBack(x));
  at(EDGE, () => { x.fillStyle = '#efe8d6'; x.fillRect(0, 0, CW, CH); });
  at(BLANK, () => drawBlank(x));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  ATLAS = markShared(t); ATLAS.userData.canvas = c;
  return ATLAS;
}

// ------------------------------------------------------------------------------------------------
// one card's geometry: a rounded slab, face +y, top +z. aSide: 0 face, 1 back, 2 edge.
let CARD_GEO = null;
export function cardGeo() {
  if (CARD_GEO) return CARD_GEO;
  // rows from end to end (the round corners', then a few across the middle, so the card can bend): each row is its two edges
  const w = CARD_W / 2, h = CARD_H / 2, r = 0.008, seg = 4, t = CARD_T / 2, rows = [];
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI / 2; rows.push([w - r + Math.sin(a) * r, -h + r - Math.cos(a) * r, Math.sin(a), -Math.cos(a)]); }
  for (const k of [-0.5, 0, 0.5]) rows.push([w, k * h, 1, 0]);
  for (let i = seg; i >= 0; i--) { const a = i / seg * Math.PI / 2; rows.push([w - r + Math.sin(a) * r, h - r + Math.cos(a) * r, Math.sin(a), Math.cos(a)]); }
  const pos = [], nor = [], uv = [], side = [], idx = [], n = rows.length;
  for (const [face, y, ny] of [[0, t, 1], [1, -t, -1]]) {
    const base = pos.length / 3;
    for (const [rx, z] of rows) for (const s of [-1, 1]) { const x = s * rx; pos.push(x, y, z); nor.push(0, ny, 0); uv.push(face === 0 ? 0.5 - x / CARD_W : 0.5 + x / CARD_W, 0.5 + z / CARD_H); side.push(face); }
    for (let i = 0; i < n - 1; i++) { const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3; if (face === 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  }
  for (const s of [1, -1]) {   // the cut edge, down one side and the other (the two ends are the first and the last row)
    const base = pos.length / 3; for (const [rx, z, nx, nz] of rows) { pos.push(s * rx, t, z, s * rx, -t, z); nor.push(s * nx, 0, nz, s * nx, 0, nz); uv.push(0.5, 0.5, 0.5, 0.5); side.push(2, 2); }
    for (let i = 0; i < n - 1; i++) { const a = base + i * 2, b = a + 2; if (s > 0) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  for (const [i, s] of [[0, -1], [n - 1, 1]]) { const [rx, z] = rows[i], base = pos.length / 3; for (const x of [-rx, rx]) { pos.push(x, t, z, x, -t, z); nor.push(0, 0, s, 0, 0, s); uv.push(0.5, 0.5, 0.5, 0.5); side.push(2, 2); } if (s > 0) idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3); else idx.push(base, base + 2, base + 1, base + 2, base + 3, base + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.setIndex(idx);
  CARD_GEO = g;
  return g;
}

function cardMaterial(overlay) {
  const m = M.card({ map: cardAtlas(), color: 0xffffff });
  m.onBeforeCompile = (sh) => {
    bindKit(sh, m, { hook: 'kNoSh = vSide > 1.5 ? 1.0 : 0.5;' });   // (the cut edges of a stack, half a millimetre each, would shade each other in stripes; a face takes half a shadow: the pile's top card reads under his hand)
    sh.vertexShader = 'attribute float aSide;\nattribute float aFace;\nattribute float aTint;\nattribute float aBend;\nvarying float vCy;\nvarying float vTint;\nvarying float vSide;\nvarying float vInst;\nvarying vec2 vCardUv;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      float bZ = position.z * ${(2 / CARD_H).toFixed(4)}; if (aSide < 1.5) objectNormal = normalize(vec3(0.0, objectNormal.y, -objectNormal.y * aBend * 2.0 * bZ * ${(2 / CARD_H).toFixed(4)}));`).replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.y += aBend * bZ * bZ; vCy = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;`).replace('#include <uv_vertex>', `#include <uv_vertex>
      vCardUv = uv; vSide = aSide; vInst = float(gl_InstanceID);
      #ifdef USE_MAP
        float tile = aSide < 0.5 ? (aFace < 0.0 ? ${BLANK}.0 : aFace) : (aSide < 1.5 ? ${BACK}.0 : ${EDGE}.0);
        float col = mod(tile, ${COLS}.0), row = floor(tile / ${COLS}.0);
        vec2 q = aSide < 1.5 ? uv : vec2(0.5);
        vMapUv = vec2((col + 0.012 + q.x * 0.976) / ${COLS}.0, 1.0 - (row + 0.012 + (1.0 - q.y) * 0.976) / ${ROWS}.0);
      #endif
      vTint = aTint;`);
    sh.fragmentShader = 'varying float vCy;\nvarying float vTint;\nvarying float vSide;\nvarying float vInst;\nvarying vec2 vCardUv;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `{ // (polish round) a little sheen on the printed face (a card catches the light as it tilts), the cut edge a touch greyer\n        vec3 cL = normalize(vec3(0.28, 0.72, 0.62));\n        float cd = max(dot(normal, cL), 0.0);\n        outgoingLight += vec3(1.0, 0.96, 0.88) * (vSide < 1.5 ? pow(cd, 36.0) * 0.16 + pow(cd, 7.0) * 0.02 : 0.0);\n        float cH = fract(sin(vInst * 12.9898) * 43758.5453);\n        if (vSide > 1.5) { float lY = vCy * 430.0, lF = floor(lY), lK = fract(sin(lF * 78.233) * 43758.5453); outgoingLight *= (0.93 + 0.07 * cH) * (0.84 + 0.16 * mix(lK, 0.5, smoothstep(0.35, 1.2, fwidth(lY)))); }   // (a cut deck: some cards sit a hair in or out, so it is lined, softly)\n        else outgoingLight *= 0.975 + 0.05 * cH;\n        // (fix round) a card turned down to the cloth is lit by the cloth: never darker than this much of its own colour (a near fan's backs went a dark green blade)\n        outgoingLight = max(outgoingLight, diffuseColor.rgb * 0.36);\n      }\n      #include <opaque_fragment>`).replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb *= mix(vec3(1.0), vec3(1.0, 0.86, 0.55), vTint > 1.5 ? 0.0 : max(vTint, 0.0));
      // a negative tint: a soft red edge (your held card: the others can see it)
      float edgeD = min(min(vCardUv.x, 1.0 - vCardUv.x), min(vCardUv.y, 1.0 - vCardUv.y));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.12, 0.1), max(-vTint, 0.0) * (1.0 - smoothstep(0.04, 0.12, edgeD)));
      // 2 to 3: a gold edge (his own fan while it is his turn; the game round, 22 Dec), 3 to 4: that gold gone red (his time runs out)
      if (vTint > 1.5) diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(1.0, 0.70, 0.08), vec3(1.0, 0.12, 0.06), clamp(vTint - 3.0, 0.0, 1.0)) * 1.25, clamp(vTint - 2.0, 0.0, 1.0) * (1.0 - smoothstep(0.018, 0.05, edgeD)));`);
  };
  m.customProgramCacheKey = () => kitKey('mm-card' + (overlay ? 'o' : 'w'));
  return m;
}

// ------------------------------------------------------------------------------------------------
// the 160, drawn: world[id] and overlay[id] instances; a card is visible in exactly one of them
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
export class CardSet {
  constructor(scene, overlayScene) {
    const N = 160;
    const g = cardGeo().clone();
    this.faceA = new THREE.InstancedBufferAttribute(new Float32Array(N).fill(-1), 1); this.faceA.setUsage(THREE.DynamicDrawUsage);
    this.tintA = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); this.tintA.setUsage(THREE.DynamicDrawUsage);
    this.bendA = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); this.bendA.setUsage(THREE.DynamicDrawUsage); this.bend = new Float32Array(N); this.was = new Float32Array(N * 3).fill(1e9);
    g.setAttribute('aFace', this.faceA); g.setAttribute('aTint', this.tintA); g.setAttribute('aBend', this.bendA);
    this.world = new THREE.InstancedMesh(g, cardMaterial(false), N); this.world.frustumCulled = false; this.world.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.over = new THREE.InstancedMesh(g, cardMaterial(true), N); this.over.frustumCulled = false; this.over.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.world); overlayScene.add(this.over);
    this.M = Array.from({ length: N }, () => new THREE.Matrix4());
    this.layer = new Uint8Array(N); // 0 world, 1 overlay, 2 hidden
    this.face = new Int16Array(N).fill(-1);
    for (let i = 0; i < N; i++) { this.world.setMatrixAt(i, ZERO); this.over.setMatrixAt(i, ZERO); }
  }
  setFace(id, f) { if (this.face[id] !== f) { this.face[id] = f; this.faceA.setX(id, f); this.faceA.needsUpdate = true; } }
  setTint(id, t) { if (this.tintA.getX(id) !== t) { this.tintA.setX(id, t); this.tintA.needsUpdate = true; } }
  // dt (left out: nothing bends): the matrices to the card's two meshes, and each card's bend from how it moves
  commit(dt = 0) {
    for (let i = 0; i < 160; i++) {
      const L = this.layer[i];
      this.world.setMatrixAt(i, L === 0 ? this.M[i] : ZERO);
      this.over.setMatrixAt(i, L === 1 ? this.M[i] : ZERO);
      if (dt > 0) this.flex(i, this.M[i].elements, L, Math.min(dt, 0.1));
    }
    this.world.instanceMatrix.needsUpdate = true; this.over.instanceMatrix.needsUpdate = true;
  }
  // the air bends a card in quick flight: its ends stay behind the way it goes, and lift when it slides along; it is stiff, so it is flat again the
  // moment it lies. Slower than BEND.V0 (a hand's idle sway, a card rising in a fan) nothing bends
  flex(i, e, L, dt) {
    const w = this.was, k = i * 3, dx = e[12] - w[k], dy = e[13] - w[k + 1], dz = e[14] - w[k + 2]; w[k] = e[12]; w[k + 1] = e[13]; w[k + 2] = e[14];
    let want = 0; const D = Math.hypot(dx, dy, dz), v = D / dt;
    if (L < 2 && v > BEND.V0 && D < 0.6) {
      const s = Math.hypot(e[4], e[5], e[6]) || 1, nx = e[4] / s, ny = e[5] / s, nz = e[6] / s, vn = (dx * nx + dy * ny + dz * nz) / dt, f = Math.min(1, (v - BEND.V0) / 1.2);
      want = f * (-vn * BEND.PUSH + Math.sqrt(Math.max(0, v * v - vn * vn)) * BEND.LIFT * (ny < 0 ? -1 : 1)); want = Math.max(-BEND.MAX, Math.min(BEND.MAX, want));
      if (e[13] < CLOTH_TOP + 0.05 && want * ny < 0) want = 0;   // (near the cloth its ends only lift: never into the pile)
    }
    const b = this.bend[i]; if (b === 0 && want === 0) return;
    let n = b + (want - b) * (1 - Math.exp(-dt * (Math.abs(want) > Math.abs(b) ? 26 : 17))); if (Math.abs(n) < 2e-4 && want === 0) n = 0; this.bend[i] = n;
    this.bendA.setX(i, n / Math.max(0.05, Math.hypot(e[4], e[5], e[6]))); this.bendA.needsUpdate = true;
  }
}
export const BEND = { V0: 0.7, PUSH: 0.011, LIFT: 0.0065, MAX: 0.026 };   // (m/s; metres at the card's ends for each m/s; the most)

// a card lying on the table: flat, face up (or down), turned by rot about the vertical
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
// cards lying on the table are drawn a quarter bigger than the ones in hands (they must read from
// across the table; CONTRACT.md's 0.09 x 0.126 stays the engine's size for drops)
export const TABLE_SCALE = 2.0; // a card on the pile 100 px wide at 1280x720 from the wider camera
const _ts = new THREE.Vector3(TABLE_SCALE, 1, TABLE_SCALE);
export function flatMatrix(out, x, y, z, rot, faceDown = false, tiltX = 0, tiltZ = 0, scale = true) {
  _e.set(tiltX, rot, (faceDown ? Math.PI : 0) + tiltZ, 'YXZ'); _q.setFromEuler(_e);
  return out.compose(_p.set(x, y, z), _q, scale && scale.isVector3 ? scale : scale ? _ts : _s);
}
// card-local to fan-local: x_c -> -x, y_c -> +z, z_c -> +y
export const FAN_C = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
