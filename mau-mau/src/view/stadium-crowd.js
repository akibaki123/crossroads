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
import { P, STANDS, CLUBS, aisleAt, vomAt, underScreen, rowAt, CORNERS, cornerRow, cornerAt } from './stadium-bowl.js';
import { FALL, FALL_GLSL } from './stadium-light.js';

const PI = Math.PI;

// one person: legs (part 0), torso (1), head (2), left arm (3), right arm (4), held scarf (5).
// colour slots: 0 shirt, 1 skin, 2 hair, 3 scarf, 4 trousers
function personGeometry() {
  const pos = [], nor = [], part = [], slot = [], idx = [];
  let n = 0;
  const box = (w, h, d, cx, cy, cz, p, s, taper = 1, dropBottom = (p === 0 || p === 1 || p === 2)) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const pa = g.attributes.position, na = g.attributes.normal;
    for (let i = 0; i < pa.count; i++) {
      let x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
      if (y > 0) { x *= taper; }
      pos.push(x + cx, y + cy, z + cz); nor.push(na.getX(i), na.getY(i), na.getZ(i)); part.push(p); slot.push(s);
    }
    for (let i = 0; i < g.index.count; i += 3) {
      if (dropBottom && na.getY(g.index.getX(i)) < -0.5) continue;          // the underside of a static part is never seen
      idx.push(g.index.getX(i) + n, g.index.getX(i + 1) + n, g.index.getX(i + 2) + n);
    }
    n += pa.count; g.dispose();
  };
  box(0.36, 0.46, 0.3, 0, 0.23, 0.1, 0, 4);                 // legs (from the floor to the seat)
  box(0.42, 0.53, 0.28, 0, 0.71, 0, 1, 0, 1.14);            // torso, wider at the shoulders
  box(0.44, 0.09, 0.31, 0, 0.95, 0.0, 1, 3);                // a scarf round the neck
  box(0.29, 0.31, 0.28, 0, 1.15, 0.01, 2, 1);               // head
  box(0.31, 0.09, 0.3, 0, 1.33, -0.005, 2, 2);              // hair on top
  box(0.31, 0.16, 0.06, 0, 1.24, -0.135, 2, 2);             // hair at the back
  for (const s of [-1, 1]) {
    box(0.12, 0.36, 0.13, s * 0.29, 0.75, 0, 3 + (s > 0 ? 1 : 0), 0);   // sleeve (shoulder pivot at y 0.93)
    box(0.11, 0.16, 0.12, s * 0.29, 0.49, 0, 3 + (s > 0 ? 1 : 0), 1);   // hand
  }
  box(0.92, 0.17, 0.03, 0, 1.66, 0.12, 5, 3);               // the scarf held up (only for some, only when up)
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  g.setAttribute('aSlot', new THREE.Float32BufferAttribute(slot, 1));
  g.setIndex(idx);
  return g;
}

const VERT = /* glsl */`
  attribute float aPart; attribute float aSlot;
  attribute vec4 iPos;      // x y z (the floor of the seat), yaw
  attribute vec3 iShirt; attribute vec3 iSkin; attribute vec3 iHair; attribute vec3 iScarf;
  attribute vec4 iData;     // random 0..1, temper, angle round the bowl, holds a scarf (1) or not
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
    vec3 p = position, nn = normal;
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
    float yUp = lift + bob + bounce + jump;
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
    p *= 1.22;
    vec3 wp = rotY(iPos.w) * p + iPos.xyz; nn = rotY(iPos.w) * nn;
    // colour
    vec3 c = aSlot < 0.5 ? iShirt : aSlot < 1.5 ? iSkin : aSlot < 2.5 ? iHair : aSlot < 3.5 ? iScarf : vec3(0.13, 0.13, 0.16);
    // light: the floods come from high over the pitch
    vec3 L = normalize(vec3(-iPos.x * 0.6, 55., -iPos.z * 0.6));
    float dif = max(dot(nn, L), 0.);
    float shade = mix(1., 0.62, smoothstep(9., 21., iPos.y));     // the upper tier sits under the roof
    vec3 col = c * (0.34 + 0.72 * dif) * uLight * shade * fallOf(iPos.xyz);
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
    col = mix(col, vec3(lum) * vec3(1.04, 1.0, 0.94), smoothstep(16., 62., vFog) * 0.42);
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
const NEUTRAL = [0x2a2d36, 0x3a3f4c, 0x5a5f6a, 0x7a2a2a, 0x2b4a3a, 0x6a5a3a, 0x8a8f98, 0xd8d8d0, 0x1a1a1e, 0x4a3a5a, 0x9a3a22, 0x2f5a8a, 0xc8a040, 0x3a6a8a];
const SKIN = [0xf0c8a0, 0xe0b088, 0xc89070, 0xa87050, 0x7a5038, 0xf4d4b4, 0xd8a884];
const HAIR = [0x1a1410, 0x3a2614, 0x5a3a1c, 0x8a6a3a, 0xb8b0a0, 0x2a2a2a, 0xc87a3a, 0x101010];

export function buildCrowd(root, fog) {
  const R = rng(1234);
  const geo0 = personGeometry();
  const uniforms = {
    uTime: { value: 0 }, uEx: { value: 0.15 }, uWave: { value: new THREE.Vector2(0, 0) }, uClap: { value: new THREE.Vector2(0, -99) },
    uGroan: { value: 0 }, uFlares: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uFlareCol: { value: new THREE.Color(1.0, 0.25, 0.18) },
    uFlash: { value: new THREE.Vector4(0, 0, 0, 0) }, uLight: { value: 0.68 }, uEnds: { value: new THREE.Vector2(0, 0) },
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
  const emit = (list) => {
    const n = list.length;
  const g = new THREE.InstancedBufferGeometry();
  for (const k of ['position', 'normal', 'aPart', 'aSlot']) g.setAttribute(k, geo0.attributes[k]);
  g.setIndex(geo0.index);
  const iPos = new Float32Array(n * 4), iShirt = new Float32Array(n * 3), iSkin = new Float32Array(n * 3), iHair = new Float32Array(n * 3), iScarf = new Float32Array(n * 3), iData = new Float32Array(n * 4);
  const jitter = (c, k) => { col.set(c); const v = 1 + (R() - 0.5) * k; col.r *= v; col.g *= v; col.b *= v; return col; };
  list.forEach((o, i) => {
    iPos.set([o.x, o.y, o.z, o.yaw], i * 4);
    iShirt.set(jitter(o.shirt, 0.15).toArray(), i * 3); iSkin.set(jitter(o.skin, 0.1).toArray(), i * 3);
    iHair.set(jitter(o.hair, 0.1).toArray(), i * 3); iScarf.set(jitter(o.scarf, 0.1).toArray(), i * 3);
    iData.set([o.r, o.temper, o.theta, o.holder], i * 4);
  });
  g.setAttribute('iPos', new THREE.InstancedBufferAttribute(iPos, 4));
  g.setAttribute('iShirt', new THREE.InstancedBufferAttribute(iShirt, 3));
  g.setAttribute('iSkin', new THREE.InstancedBufferAttribute(iSkin, 3));
  g.setAttribute('iHair', new THREE.InstancedBufferAttribute(iHair, 3));
  g.setAttribute('iScarf', new THREE.InstancedBufferAttribute(iScarf, 3));
  g.setAttribute('iData', new THREE.InstancedBufferAttribute(iData, 4));
  g.instanceCount = n;
  // bounds for culling: the box of the seats, grown by a person's reach
  const bb = new THREE.Box3(); for (const o of list) bb.expandByPoint(new THREE.Vector3(o.x, o.y, o.z));
  bb.expandByScalar(2.5); g.boundingBox = bb; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = true;
  root.add(mesh); groups.push(mesh);
  };
  for (const st of STANDS) {
    for (const halfSign of [-1, 1]) {
      const list = [];
      for (const tier of ['low', 'up']) {
        const rows = tier === 'low' ? P.low.rows : P.up.rows, half = st.half + (tier === 'up' ? 1 : 0);
        for (let r = 0; r < rows; r++) {
          const { b, h } = rowAt(st, tier, r);
          for (let a = -half + 0.55; a < half; a += 1.1) {
            if (Math.sign(a) !== halfSign) continue;
            if (aisleAt(st, tier, a) || vomAt(st, tier, a, r) || underScreen(st, tier, a)) continue;
            // a few empty seats (more high up and at the ends of the rows): never a full flat wall
            const empty = 0.04 + (tier === 'up' ? 0.05 : 0) + (Math.abs(a) > st.half - 4 ? 0.2 : 0);
            if (R() < empty) continue;
            const [x, y, z] = st.toLocal(a + (R() - 0.5) * 0.18, b + 0.12 + (R() - 0.5) * 0.08, h);
            // everyone faces the middle (the table), not just square to the stand
            const yaw = Math.atan2(-x, -z) + (R() - 0.5) * 0.25;
            // which club: the home end blue and white, the away end orange and black, the sides mixed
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
            list.push({ x, y, z, yaw, shirt, skin, hair, scarf, r: R(), temper, theta, holder, tier });
            all.push({ x, y, z, tier, stand: st.id });
          }
        }
      }
      emit(list);
    }
  }
  // the four corners: quarter rings between the end stands and the side stands, thinned a little (fewer triangles)
  for (const [sx, sz] of CORNERS) {
    const list = [];
    for (const tier of ['low', 'up']) {
      const rows = tier === 'low' ? P.low.rows : P.up.rows;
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
    emit(list);
  }
  return { uniforms, groups, all, count: all.length, mat };
}
