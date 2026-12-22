// The crowd (stadium.js step 2): thousands of chunky people, one instanced draw per stand half (so the
// halves behind the camera are culled), every movement done in the vertex shader from a few numbers:
//   uEx      excitement 0..1 (each person scales it by their own temper, the home end more)
//   uWave    (angle round the bowl, strength): a wave that travels round
//   uClap    (strength, time of the last beat): clapping along, hands meet on the beat
//   uGroan   0..1: hands on heads
//   uFlares  up to 8 lit flares (position, strength): the people near one glow red
//   uFlash   a firework's light on the whole bowl (rgb, strength)
// At rest they sway, nod, talk and now and then one stands up; as it rises they get to their feet with
// their arms going up; at full they jump, scarves held up, arms waving.

import * as THREE from 'three';
import { rng } from './gfx.js';
import { P, STANDS, CLUBS, aisleAt, vomAt, underScreen, rowAt, upRows, CORNERS, cornerRow, cornerAt } from './stadium-bowl.js';
import { FALL, FALL_GLSL } from './stadium-light.js';

const PI = Math.PI;

// one person: legs (part 0), torso (1), head (2), left arm (3), right arm (4), the scarf or the card he holds up (5).
// colour slots: 0 shirt, 1 skin, 2 hair or cap, 3 scarf, 4 trousers
// Nobody in the stands is nearer than 45 m to any seat at the table: sixteen pixels tall. So: a round head, shoulders, two arms, and a colour (about 70
// triangles low down, 40 high up and in the corners), and the numbers go into what they DO.
function personGeometry(far) {
  const pos = [], nor = [], part = [], slot = [], idx = [];
  const put = (P, F, p, s, cx, cy, cz, closed = true) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setIndex(F.flat()); g.computeVertexNormals(); const na = g.attributes.normal, n = pos.length / 3; let k = 0;
    P.forEach((v, i) => { k += na.getX(i) * (v[0] - cx) + na.getY(i) * (v[1] - cy) * 0.2 + na.getZ(i) * (v[2] - cz); }); const f = k < 0 ? -1 : 1;
    P.forEach((v, i) => { pos.push(...v); nor.push(na.getX(i) * f, na.getY(i) * f, na.getZ(i) * f); part.push(p); slot.push(typeof s === 'function' ? s(v) : s); }); for (const t of F) idx.push(...(f < 0 ? [t[0] + n, t[2] + n, t[1] + n] : [t[0] + n, t[1] + n, t[2] + n])); g.dispose(); void closed;
  };
  const rings = (R, sg, p, s, cap = true, ph = 0) => { const P = [], F = []; for (const [y, rx, rz, cx = 0, cz = 0] of R) for (let k = 0; k < sg; k++) { const a = (k / sg) * Math.PI * 2 + ph; P.push([cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz]); } for (let r = 0; r < R.length - 1; r++) for (let k = 0; k < sg; k++) { const a = r * sg + k, b = r * sg + (k + 1) % sg; F.push([a, b, a + sg], [b, b + sg, a + sg]); } if (cap) { const e = R[R.length - 1], c = P.length; P.push([e[3] || 0, e[0] + 0.02, e[4] || 0]); for (let k = 0; k < sg; k++) F.push([(R.length - 1) * sg + k, (R.length - 1) * sg + (k + 1) % sg, c]); } const m = R[Math.floor(R.length / 2)]; put(P, F, p, s, m[3] || 0, m[0], m[4] || 0); };
  const sg = far ? 4 : 6, q = Math.PI / 4;
  rings([[0, 0.2, 0.18, 0, 0.1], [0.46, 0.22, 0.2, 0, 0.08]], 4, 0, 4, false, q);                                        // legs
  rings([[0.42, 0.21, 0.16], [0.72, 0.27, 0.18], [0.9, 0.3, 0.17], [1.0, 0.13, 0.11]].slice(far ? 1 : 0), sg, 1, 0, false, far ? q : 0);     // torso, shoulders
  if (!far) rings([[0.93, 0.2, 0.19], [1.03, 0.16, 0.16]], 6, 1, 3, false);                                               // the scarf round the neck
  const hs = far ? 4 : 6, head = far ? [[1.0, 0.1, 0.1], [1.16, 0.18, 0.18], [1.31, 0.12, 0.12]] : [[1.0, 0.1, 0.1], [1.1, 0.17, 0.17], [1.22, 0.185, 0.185], [1.33, 0.12, 0.12]];
  rings(head, hs, 2, (v) => (v[1] > (far ? 1.24 : 1.28) || (v[2] < -0.05 && v[1] > 1.12) ? 2 : 1), true, far ? q : 0);
  for (const s of [-1, 1]) rings([[0.96, 0.065, 0.075, s * 0.29], [0.62, 0.06, 0.065, s * 0.3], [0.42, 0.05, 0.055, s * 0.29]], 3, 3 + (s > 0 ? 1 : 0), (v) => (v[1] < 0.55 ? 1 : 0), false, s > 0 ? 0 : Math.PI);
  { const P = [], F = []; for (let i = 0; i <= 2; i++) for (const y of [0, 1]) P.push([(i / 2 - 0.5) * 0.92, 1.575 + y * 0.17, 0.12]); for (let i = 0; i < 2; i++) { const a = i * 2; F.push([a, a + 2, a + 1], [a + 1, a + 2, a + 3]); } const n = pos.length / 3; for (const v of P) { pos.push(...v); nor.push(0, 0, 1); part.push(5); slot.push(3); } for (const t of F) idx.push(t[0] + n, t[1] + n, t[2] + n); }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1)); g.setAttribute('aSlot', new THREE.Float32BufferAttribute(slot, 1)); g.setIndex(idx);
  return g;
}

// THE CARDS IN THE STANDS: the far end's lower tier is a screen 61 seats wide and 12 rows high; everybody there has a card under the seat and holds it up
// when the choreographer whistles. crowd.write('GOOOL', fg, bg, seconds)
const GLYPH = { A: '0111010001100011111110001100011000110001', B: '11110100011000111110100011000111110', C: '01111100001000010000100001000001111', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', G: '01111100001000010011100011000101111', H: '10001100011000111111100011000110001', I: '11111001000010000100001000010011111', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001', N: '10001110011010110011100011000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011101110001', X: '10001100010101000100010101000110001', Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111',
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111', 3: '11110000010000101110000010000111110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '01110100001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110', 9: '01110100011000101111000010000101110', '+': '00000001000010011111001000010000000', '!': '00100001000010000100001000000000100', '?': '01110100010000100010001000000000100', '-': '00000000000000011111000000000000000', '#': '00100011101111111111011100111000100' };   // (# is a diamond)
GLYPH.A = '01110100011000111111100011000110001';
const CW = 61, CR = 12;

const VERT = /* glsl */`
  attribute float aPart; attribute float aSlot;
  attribute vec4 iPos;      // x y z (the floor of the seat), yaw
  attribute vec3 iShirt; attribute vec3 iSkin; attribute vec3 iHair; attribute vec3 iScarf;
  attribute vec4 iData;     // random 0..1, temper, angle round the bowl, holds a scarf (1) or not
  attribute vec3 iSeat;     // which card of the choreography is his (column, row; -1: none), how big he is
  uniform sampler2D uCards; uniform vec3 uShow;   // how far the cards are up, the sweep's front (columns), its direction
  uniform float uTime; uniform float uEx; uniform vec2 uWave; uniform vec2 uClap; uniform float uGroan;
  uniform vec4 uFlares[8]; uniform vec3 uFlareCol; uniform vec4 uFlash; uniform float uLight; uniform vec2 uEnds;
  uniform vec4 uSide; uniform vec3 uBall;   // home up, away up, home slumps, away slumps (0..1); the ball's x, z and how closely they follow it
  varying vec3 vCol; varying float vFog;
  ${FALL_GLSL}

  mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
  mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
  mat3 rotZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
  float h11(float x){ return fract(sin(x*127.1)*43758.5453); }

  void main(){
    float r = iData.x, ph = r * 6.2831, temper = iData.y;
    vec3 p = position, nn = normal; vec4 cd = vec4(0.); float hold2 = 0.;
    if (iSeat.x > -0.5 && uShow.x > 0.001) { cd = texelFetch(uCards, ivec2(int(iSeat.x + 0.5), int(iSeat.y + 0.5)), 0); hold2 = cd.a * smoothstep(0., 1., clamp((uShow.y - iSeat.x) * 0.22 - r * 0.5, 0., 1.)) * uShow.x; }
    // how worked up this one is: the global number times their temper, plus their end's own push
    float endPush = iPos.z < -40. ? uEnds.x : (iPos.z > 40. ? uEnds.y : 0.);
    // the football: the side that scored goes up, the other slumps (the home end is z < 0), and everyone's head follows the ball
    float wH = clamp(0.5 - iPos.z / 36., 0., 1.), wA = 1. - wH;
    float up = wH * uSide.x + wA * uSide.y, dn = wH * uSide.z + wA * uSide.w;
    float e = clamp(uEx * temper + endPush + (r - 0.5) * 0.08 + up * (0.55 + 0.45 * temper) - dn * 0.5, 0., 1.);
    // the wave: a bump travelling round the bowl
    float dth = atan(sin(iData.z - uWave.x), cos(iData.z - uWave.x));
    float wv = uWave.y * exp(-dth * dth * 22.);
    // at rest now and then one stands up (to see, to shout, for a beer)
    float slotT = floor(uTime / 7. + r * 13.);
    float idle = step(0.975, h11(slotT * 3.1 + r * 91.7));
    float stand = clamp(max(smoothstep(0.3, 0.6, e + (r - 0.5) * 0.18), max(wv, idle * 0.85)), 0., 1.);
    float armsUp = max(smoothstep(0.52, 0.86, e + (r - 0.5) * 0.24), wv * 0.95);
    float jumpAmt = smoothstep(0.8, 0.97, e);
    float clap = uClap.x * (1. - armsUp) * step(0.12, r);
    float beat = exp(-max(uTime - uClap.y - r * 0.05, 0.) * 11.);
    float groan = max(uGroan, dn) * (1. - wv) * (1. - up) * step(0.2, r);
    // the body: sway at rest, bounce when up, jump at full
    float lift = stand * 0.4;
    float bob = sin(uTime * (1.6 + r) + ph) * 0.018 * (1. - stand);
    float bounce = abs(sin(uTime * (4.6 + r * 1.4) + ph)) * 0.09 * e * stand;
    float jump = pow(abs(sin(uTime * (5.4 + r * 1.6) + ph)), 1.5) * 0.42 * jumpAmt;
    float sway = sin(uTime * (0.7 + r * 0.5) + ph * 2.) * 0.06 * (1. - stand) + sin(uTime * 3.3 + ph) * 0.05 * e;
    float lean = 0.06 + 0.14 * clap - 0.08 * armsUp;
    float yUp = mix(lift + bob + bounce + jump, 0.4, hold2); sway *= 1. - hold2; lean *= 1. - hold2; jump *= 1. - hold2;    // (who holds a card for the picture stands still)
    if (aPart > 0.5) {
      // the upper body turns round the hips
      vec3 hip = vec3(0., 0.46, 0.);
      if (aPart > 2.5 && aPart < 4.5) {
        // arms: roll out, then pitch forward and up, round the shoulder
        float side = aPart < 3.5 ? -1. : 1.;
        vec3 sh = vec3(side * 0.29, 0.93, 0.);
        float wave = sin(uTime * (7. + r * 3.) + ph + side) * 0.35 * armsUp * (0.4 + 0.6 * e);
        float pitch = 0.42 + 0.05 * sin(uTime + ph);
        float roll = 0.08;
        // clapping: forearms forward, hands meeting on the beat
        pitch = mix(pitch, 1.25, clap); roll = mix(roll, -0.46 + 0.36 * (1. - beat), clap);
        // groaning: hands on heads
        pitch = mix(pitch, 2.75, groan); roll = mix(roll, -0.58, groan);
        // up: a V over the head, waving
        pitch = mix(pitch, 2.85 + wave * 0.3, armsUp); roll = mix(roll, 0.32 + wave * 0.4, armsUp);
        pitch = mix(pitch, 2.05, hold2); roll = mix(roll, 0.25, hold2);
        mat3 R = rotX(-pitch) * rotZ(side * roll);
        p = sh + R * (p - sh); nn = R * nn;
      }
      if (aPart > 1.5 && aPart < 2.5) {
        // the head nods and looks round, and is thrown back when the place goes up
        vec3 nk = vec3(0., 0.99, 0.);
        float yawH = sin(uTime * 0.37 + ph * 3.) * 0.35 * (1. - e);
        float toBall = atan(sin(atan(uBall.x - iPos.x, uBall.y - iPos.z) - iPos.w), cos(atan(uBall.x - iPos.x, uBall.y - iPos.z) - iPos.w));
        yawH = mix(yawH, clamp(toBall, -1.0, 1.0), uBall.z * (0.35 + 0.6 * (1. - e)));
        float pitchH = sin(uTime * 2.1 + ph) * 0.05 - 0.25 * armsUp + 0.18 * groan;
        mat3 R = rotY(yawH) * rotX(pitchH);
        p = nk + R * (p - nk); nn = R * nn;
      }
      if (aPart > 4.5) {
        // the held scarf: only for scarf people, only when the arms go up; otherwise folded into the neck
        float hold = iData.w * armsUp;
        p.x *= max(hold, 0.001); p.y = mix(0.95, p.y + sin(uTime * 6. + ph) * 0.03, hold); p.z = mix(0., p.z, hold);
        p.y += sin(p.x * 6. + uTime * 7.) * 0.03 * hold;
        if (hold2 > 0.) { vec3 c2 = vec3(position.x * 1.06, 0.92 + (position.y - 1.575) / 0.17 * 0.62 + sin(uTime * 2.3 + ph) * 0.015, 0.36); p = mix(p, c2, hold2); }
      }
      mat3 B = rotZ(sway) * rotX(lean);
      p = hip + B * (p - hip); nn = B * nn;
      p.y += yUp;
    } else {
      // legs stretch from the floor to the risen hips
      if (p.y > 0.2) p.y += yUp;
      else p.y += jump;
      p.z -= 0.08 * stand * step(0.2, position.y);
    }
    // scale: chunky (a little bigger than life so they read from the table)
    p *= 1.22 * mix(iSeat.z, 1., hold2);
    vec3 wp = rotY(iPos.w) * p + iPos.xyz; nn = rotY(iPos.w) * nn;
    // colour
    vec3 c = aSlot < 0.5 ? iShirt : aSlot < 1.5 ? iSkin : aSlot < 2.5 ? iHair : aSlot < 3.5 ? iScarf : vec3(0.05, 0.05, 0.075);
    if (aPart > 4.5 && hold2 > 0.02) c = cd.rgb;
    // light: the floods come from high over the pitch
    vec3 L = normalize(vec3(-iPos.x * 0.6, 55., -iPos.z * 0.6));
    float dif = max(dot(nn, L), 0.);
    float shade = mix(1.0, iPos.z < -40. ? 0.86 : 0.7, smoothstep(9., 21., iPos.y));     // the upper tier sits under the roof
    float crown = max(nn.y, 0.);
    vec3 col = c * (0.30 + 0.62 * dif + 0.55 * crown * crown) * vec3(0.98, 0.98, 1.06) * uLight * shade * fallOf(iPos.xyz);
    if (aPart > 4.5 && hold2 > 0.02) col = c * 0.86 * uLight;
    // flares light the people round them
    for (int i = 0; i < 8; i++) {
      vec4 f = uFlares[i];
      if (f.w > 0.) { vec3 d = wp - f.xyz; float k = f.w / (1. + dot(d, d) * 0.035); col += uFlareCol * c * k * 2.6 + uFlareCol * k * 0.1; }
    }
    col += uFlash.rgb * uFlash.w * (0.25 + 0.5 * dif) * c;
    vec4 mv = modelViewMatrix * vec4(wp, 1.);
    vFog = -mv.z;
    // far away the colours settle toward one tone, so a block of 400 people reads as a mass and not as confetti
    float lum = dot(col, vec3(0.3, 0.59, 0.11));
    col = mix(col, vec3(lum) * vec3(1.04, 1.0, 0.94), smoothstep(30., 90., vFog) * 0.22);
    vCol = col;
    gl_Position = projectionMatrix * mv;
  }`;
const FRAG = /* glsl */`
  uniform vec3 fogColor; uniform float fogNear; uniform float fogFar;
  varying vec3 vCol; varying float vFog;
  void main(){
    float f = smoothstep(fogNear, fogFar, vFog);
    gl_FragColor = vec4(mix(vCol, fogColor, f), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// shirt colours: the two clubs, and everybody else
const NEUTRAL = [0x23283a, 0x2e3650, 0x454d66, 0x5a2030, 0x23405a, 0x39405a, 0x6e7690, 0x1c2030, 0x3a3258, 0x2f5a8a, 0xc89a38, 0x2c4a78];
const SKIN = [0xf0c8a0, 0xe0b088, 0xc89070, 0xa87050, 0x7a5038, 0xf4d4b4, 0xd8a884];
const HAIR = [0x1a1410, 0x3a2614, 0x5a3a1c, 0x8a6a3a, 0xb8b0a0, 0x2a2a2a, 0xc87a3a, 0x101010];

export function buildCrowd(root, fog, low = false) {
  const R = rng(1234);
  const geoLow = personGeometry(false), geoFar = personGeometry(true);
  const cardData = new Uint8Array(CW * CR * 4), cards = new THREE.DataTexture(cardData, CW, CR, THREE.RGBAFormat); cards.minFilter = cards.magFilter = THREE.NearestFilter; cards.needsUpdate = true;
  const uniforms = {
    uTime: { value: 0 }, uEx: { value: 0.15 }, uWave: { value: new THREE.Vector2(0, 0) }, uClap: { value: new THREE.Vector2(0, -99) },
    uGroan: { value: 0 }, uFlares: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uFlareCol: { value: new THREE.Color(1.0, 0.25, 0.18) },
    uFlash: { value: new THREE.Vector4(0, 0, 0, 0) }, uCards: { value: cards }, uShow: { value: new THREE.Vector3(0, 0, 1) }, uLight: { value: 0.95 }, uEnds: { value: new THREE.Vector2(0, 0) },
    uSide: { value: new THREE.Vector4(0, 0, 0, 0) }, uBall: { value: new THREE.Vector3(0, 0, 0.3) },
    fogColor: { value: fog ? fog.color : new THREE.Color(0) }, fogNear: { value: fog ? fog.near : 1e5 }, fogFar: { value: fog ? fog.far : 2e5 },
  };
  Object.assign(uniforms, FALL);
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG });
  const col = new THREE.Color();
  const groups = [];
  const all = []; // every seat (for flares, flashes)
  const pick = (arr) => arr[Math.floor(R() * arr.length)];
  // friends sit together: half of the people take their colour from a patch of the stand (a smooth-ish hash of
  // where they sit), so the colour comes in clumps and runs of the same shirt, not salt and pepper
  const patch = (x, y, z, k) => { const h = Math.sin(Math.floor(x / 5.5) * 12.9898 + Math.floor(z / 5.5) * 78.233 + Math.floor(y / 2.5) * 37.719 + k) * 43758.5453; return h - Math.floor(h); };
  const mixU = (x, y, z) => (R() < 0.55 ? patch(x, y, z, 1) : R());
  // build one instanced draw from a list of people
  const emit = (list, geo0) => {
    const n = list.length; if (!n) return; const writes = list[0].col >= 0; if (!writes) for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }   // (NIZAK keeps the first of them: mixed, it thins evenly)
  const g = new THREE.InstancedBufferGeometry();
  for (const k of ['position', 'normal', 'aPart', 'aSlot']) g.setAttribute(k, geo0.attributes[k]);
  g.setIndex(geo0.index);
  const iPos = new Float32Array(n * 4), iShirt = new Float32Array(n * 3), iSkin = new Float32Array(n * 3), iHair = new Float32Array(n * 3), iScarf = new Float32Array(n * 3), iData = new Float32Array(n * 4), iSeat = new Float32Array(n * 3);
  const jitter = (c, k) => { col.set(c); const v = 1 + (R() - 0.5) * k; col.r *= v; col.g *= v; col.b *= v; return col; };
  list.forEach((o, i) => {
    iPos.set([o.x, o.y, o.z, o.yaw], i * 4);
    iShirt.set(jitter(o.shirt, 0.15).toArray(), i * 3); iSkin.set(jitter(o.skin, 0.1).toArray(), i * 3);
    iHair.set(jitter(o.hair, 0.1).toArray(), i * 3); iScarf.set(jitter(o.scarf, 0.1).toArray(), i * 3);
    iData.set([o.r, o.temper, o.theta, o.holder], i * 4); iSeat.set([o.col ?? -1, o.row ?? -1, 0.9 + o.r * 0.24], i * 3);
  });
  g.setAttribute('iPos', new THREE.InstancedBufferAttribute(iPos, 4));
  g.setAttribute('iShirt', new THREE.InstancedBufferAttribute(iShirt, 3));
  g.setAttribute('iSkin', new THREE.InstancedBufferAttribute(iSkin, 3));
  g.setAttribute('iHair', new THREE.InstancedBufferAttribute(iHair, 3));
  g.setAttribute('iScarf', new THREE.InstancedBufferAttribute(iScarf, 3));
  g.setAttribute('iData', new THREE.InstancedBufferAttribute(iData, 4)); g.setAttribute('iSeat', new THREE.InstancedBufferAttribute(iSeat, 3));
  g.instanceCount = n;
  // bounds for culling: the box of the seats, grown by a person's reach
  const bb = new THREE.Box3(); for (const o of list) bb.expandByPoint(new THREE.Vector3(o.x, o.y, o.z));
  bb.expandByScalar(2.5); g.boundingBox = bb; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
  const lo = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'aPart', 'aSlot']) lo.setAttribute(k, geoFar.attributes[k]); lo.setIndex(geoFar.index); for (const k of ['iPos', 'iShirt', 'iSkin', 'iHair', 'iScarf', 'iData', 'iSeat']) lo.setAttribute(k, g.attributes[k]); lo.instanceCount = writes ? n : Math.round(n * 0.66); lo.boundingBox = g.boundingBox; lo.boundingSphere = g.boundingSphere;
  const mesh = new THREE.Mesh(low ? lo : g, mat); mesh.frustumCulled = true; mesh.userData.lod = [g, lo];
  root.add(mesh); groups.push(mesh);
  };
  for (const st of STANDS) {
    for (const halfSign of [-1, 1]) {
      for (const tier of ['low', 'up']) {
      const list = [];
        const rows = tier === 'low' ? P.low.rows : upRows(st), half = st.half + (tier === 'up' ? 1 : 0);
        for (let r = 0; r < rows; r++) {
          const { b, h } = rowAt(st, tier, r);
          for (let a = -half + 0.55; a < half; a += 1.1) {
            if (Math.sign(a) !== halfSign) continue;
            if (aisleAt(st, tier, a) || vomAt(st, tier, a, r) || underScreen(st, tier, a)) continue;
            // a few empty seats (more high up and at the ends of the rows): never a full flat wall
            const empty = st.id === 'far' && tier === 'low' ? 0.012 : 0.04 + (tier === 'up' ? 0.05 : 0) + (Math.abs(a) > st.half - 4 ? 0.2 : 0);
            if (R() < empty) continue;
            const [x, y, z] = st.toLocal(a + (R() - 0.5) * 0.18, b + 0.12 + (R() - 0.5) * 0.08, h);
            // everyone faces the middle (the table), not just square to the stand
            const yaw = Math.atan2(-x, -z) + (R() - 0.5) * 0.25;
            // which club: the home end red and white, the away end black and white, the sides mixed
            let shirt, scarf, temper = 0.8 + R() * 0.4;
            const u = mixU(x, y, z);
            if (st.id === 'far') { shirt = u < 0.58 ? CLUBS.home.a : u < 0.8 ? CLUBS.home.b : u < 0.88 ? CLUBS.home.c : pick(NEUTRAL); scarf = R() < 0.6 ? CLUBS.home.b : CLUBS.home.a; temper += 0.12; }
            else if (st.id === 'near') { shirt = u < 0.55 ? CLUBS.away.a : u < 0.8 ? CLUBS.away.b : pick(NEUTRAL); scarf = R() < 0.5 ? CLUBS.away.b : CLUBS.away.a; temper += 0.08; }
            else {
              const homeSide = z < 0 ? 0.42 : 0.18, awaySide = z < 0 ? 0.12 : 0.36;
              shirt = u < homeSide ? (R() < 0.7 ? CLUBS.home.a : CLUBS.home.b) : u < homeSide + awaySide ? (R() < 0.7 ? CLUBS.away.a : CLUBS.away.b) : pick(NEUTRAL);
              scarf = R() < 0.5 ? shirt : pick(NEUTRAL);
            }
            const skin = pick(SKIN), hair = R() < 0.12 ? skin : R() < 0.1 ? (st.id === 'near' ? CLUBS.away.a : CLUBS.home.a) : pick(HAIR); // a few bald, a few painted
            const holder = R() < (st.id === 'far' ? 0.3 : 0.12) ? 1 : 0;
            const theta = Math.atan2(x, z);
            list.push({ x, y, z, yaw, shirt, skin, hair, scarf, r: R(), temper, theta, holder, tier, col: st.id === 'far' && tier === 'low' ? Math.round((a + half - 0.55) / 1.1) : -1, row: r });
            all.push({ x, y, z, tier, stand: st.id });
          }
        }
      emit(list, st.id !== 'near' && tier === 'low' ? geoLow : geoFar);
      }
    }
  }
  // the four corners: quarter rings between the end stands and the side stands, thinned a little (fewer triangles)
  for (const [sx, sz] of CORNERS) {
    const list = [];
    for (const tier of ['low', 'up']) {
      const rows = tier === 'low' ? P.low.rows : sz < 0 ? 8 : P.up.rows;
      for (let r = 0; r < rows; r++) {
        const { rho, h } = cornerRow(tier, r), step = 1.1 / (rho + 0.4);
        for (let phi = step * 0.6; phi < PI / 2 - step * 0.3; phi += step) {
          if (R() < 0.42 + (tier === 'up' ? 0.08 : 0)) continue;
          const [x, z] = cornerAt(tier, sx, sz, rho + 0.12 + (R() - 0.5) * 0.08, phi + (R() - 0.5) * 0.02), y = h;
          const yaw = Math.atan2(-x, -z) + (R() - 0.5) * 0.25;
          const u = mixU(x, y, z), home = sz < 0 ? 0.4 : 0.14, away = sz < 0 ? 0.12 : 0.4;
          const shirt = u < home ? (R() < 0.7 ? CLUBS.home.a : CLUBS.home.b) : u < home + away ? (R() < 0.7 ? CLUBS.away.a : CLUBS.away.b) : pick(NEUTRAL);
          const scarf = R() < 0.5 ? shirt : pick(NEUTRAL);
          const skin = pick(SKIN), hair = R() < 0.12 ? skin : pick(HAIR);
          list.push({ x, y, z, yaw, shirt, skin, hair, scarf, r: R(), temper: 0.85 + R() * 0.4, theta: Math.atan2(x, z), holder: R() < 0.12 ? 1 : 0, tier });
          all.push({ x, y, z, tier, stand: 'corner' });
        }
      }
    }
    emit(list, geoFar);
  }
  // behind the far goal: photographers on their stools, ball boys, two stewards with their backs to the football
  { const list = []; for (let i = 0; i < 26; i++) { const side = i < 20, x = side ? -24 + i * 2.5 + (R() - 0.5) * 1.2 : (i % 2 ? 1 : -1) * (P.W + 5.6), z = side ? -(P.L + 5.5) : -10 - (i - 20) * 4.2, boy = i % 5 === 2, st2 = i % 7 === 5; if (side && Math.abs(x) < 1) continue; const yaw = Math.atan2(-x * 0.6, -z) + (st2 ? PI : 0); list.push({ x, y: boy || st2 ? 0.05 : -0.42, z, yaw, shirt: boy ? 0xffd21e : st2 ? 0xff6a10 : pick([0x1c2436, 0x2a3040, 0x14181f]), skin: pick(SKIN), hair: pick(HAIR), scarf: boy ? 0xffd21e : 0x14181f, r: R(), temper: st2 ? 0 : 0.35, theta: 9, holder: 0, tier: 'track' }); all.push({ x, y: 0, z, tier: 'track', stand: 'track' }); all.push({ x: x + 0.3, y: 0, z, tier: 'track', stand: 'track' }); } emit(list, geoLow); }
  // write(text, fg, bg, secs): the choreography; it runs from one end of the stand to the other and comes down by itself
  const C2 = new THREE.Color(), W = { t: 0, T: 0, up: 0, text: '' };
  function write(text, fg = '#ffffff', bg = '#c4101c', secs = 7) {
    text = String(text).toUpperCase().replace(/Š/g, 'S').replace(/[ČĆ]/g, 'C').replace(/Ž/g, 'Z').replace(/Đ/g, 'DJ').slice(0, 10); W.t = 0; W.T = secs; W.text = text;
    const rgb = (h) => { C2.set(h); return [C2.r * 255, C2.g * 255, C2.b * 255]; }, B = rgb(bg), F = rgb(fg), x0 = Math.floor((CW - (text.length * 6 - 1)) / 2);
    for (let r = 0; r < CR; r++) for (let c = 0; c < CW; c++) { const o = (r * CW + c) * 4, y = 7 - r, k = c - x0, n = Math.floor(k / 6), g = GLYPH[text[n]]; const on = k >= 0 && n < text.length && k % 6 < 5 && y >= 0 && y < 7 && g && g[y * 5 + (k % 6)] === '1'; const v = on ? F : B; cardData[o] = v[0]; cardData[o + 1] = v[1]; cardData[o + 2] = v[2]; cardData[o + 3] = r > 9 ? 0 : 255; }
    cards.needsUpdate = true;
  }
  function update(dt) { W.t += dt; const on = W.t < W.T; W.up += ((on ? 1 : 0) - W.up) * Math.min(1, dt * (on ? 12 : 5)); if (!on && W.up < 0.01) W.up = 0; uniforms.uShow.value.set(W.up, W.t * 62, 1); }
  return { uniforms, groups, all, count: all.length, mat, write, update, W, setLow(q) { for (const m of groups) m.geometry = m.userData.lod[q ? 1 : 0]; } };
}
