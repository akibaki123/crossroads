// The match (stadium.js step 3): two teams of eleven chunky players, a goalkeeper in each goal and a
// referee, one instanced draw (legs, arms and head moved in the vertex shader), a ball, and four soft
// shadows under everyone (one from each floodlight tower). The game is simple steering: the nearest
// chase the ball, the one with it dribbles, passes, shoots or hoofs it; the rest hold a shape that
// slides with the ball; nobody comes near the table, and a pass whose line crosses the middle goes
// over it in the air. On a big moment at the table the nearest few stop and stare, and the referee can
// run over and show a red card toward whoever is eating.

import * as THREE from 'three';
import { rng, clamp, canvasTex } from './gfx.js';
import { P } from './stadium-bowl.js';
import { FALL, FALL_GLSL } from './stadium-light.js';

const PI = Math.PI, TAU = PI * 2, G = 9.8;
const KEEP_OUT = 7.5;      // nobody steps inside this circle round the table (chairs and a good margin: a player right behind a chair would cover the people)
const BALL_R = 0.2;        // a bit bigger than a real one, so it reads from the table

// ---------------------------------------------------------------- the player mesh
// parts: 0 body, 1 head, 2/3 thigh L/R, 4/5 arm L/R, 6 card, 7/8 shin L/R
// slots: 0 shirt, 1 shorts, 2 socks, 3 skin, 4 hair, 5 boots, 6 red, 7 trim
function playerGeometry() {
  // (17 Dec polish: the players were boxes beside the round characters; now rounded: sausage limbs, an egg head with a nose,
  // eyes and ears, a lathe-turned torso and shorts, boots, cuffs, a number block on the back. About 1.2k triangles each.)
  const pos = [], nor = [], part = [], slot = [], idx = [];
  let n = 0;
  // adds a unit-ish geometry, scaled (sx, sy, sz) then moved to (cx, cy, cz); normals follow the scale
  const put = (g, p, s, sx, sy, sz, cx, cy, cz) => {
    const pa = g.attributes.position, na = g.attributes.normal;
    for (let i = 0; i < pa.count; i++) {
      pos.push(pa.getX(i) * sx + cx, pa.getY(i) * sy + cy, pa.getZ(i) * sz + cz);
      let nx = na.getX(i) / sx, ny = na.getY(i) / sy, nz = na.getZ(i) / sz; const l = Math.hypot(nx, ny, nz) || 1;
      nor.push(nx / l, ny / l, nz / l); part.push(p); slot.push(s);
    }
    const ix = g.index;
    if (ix) for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + n);
    else for (let i = 0; i < pa.count; i++) idx.push(i + n);
    n += pa.count; g.dispose();
  };
  const box = (w, h, d, cx, cy, cz, p, s) => put(new THREE.BoxGeometry(1, 1, 1), p, s, w, h, d, cx, cy, cz);
  // a sausage along y: radii rx (side to side) and rz (front to back), total height h
  const cap = (rx, rz, h, cx, cy, cz, p, s, rad = 6) => put(new THREE.CapsuleGeometry(rx, Math.max(0.001, h - 2 * rx), 1, rad), p, s, 1, 1, rz / rx, cx, cy, cz);
  const ball = (rx, ry, rz, cx, cy, cz, p, s, w = 7, h = 5) => put(new THREE.SphereGeometry(1, w, h), p, s, rx, ry, rz, cx, cy, cz);
  const ring = (r, h, cx, cy, cz, p, s) => put(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), p, s, r, h, r, cx, cy, cz);
  const lathe = (pts, sx, sz, cx, cy, cz, p, s, seg = 8) => put(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), p, s, sx, 1, sz, cx, cy, cz);
  // shorts and hips, torso (shoulders wider than the waist, rounded off at the top)
  lathe([[0.001, -0.13], [0.17, -0.125], [0.2, -0.06], [0.205, 0.06], [0.19, 0.125], [0.001, 0.13]], 1, 0.66, 0, 0.98, 0, 0, 1);
  lathe([[0.001, -0.25], [0.17, -0.245], [0.195, -0.14], [0.2, 0.0], [0.222, 0.12], [0.236, 0.18], [0.2, 0.235], [0.1, 0.262], [0.001, 0.27]], 1, 0.6, 0, 1.33, 0, 0, 0);
  ring(0.095, 0.05, 0, 1.6, 0, 0, 7);                                       // collar
  lathe([[0.228, -0.028], [0.228, 0.028]], 1, 0.6, 0, 1.41, 0, 0, 7);        // a hoop of the trim colour across the chest
  cap(0.052, 0.052, 0.16, 0, 1.64, 0, 1, 3, 6);                              // neck
  ball(0.138, 0.158, 0.142, 0, 1.8, 0.008, 1, 3, 10, 7);                      // head
  ball(0.03, 0.03, 0.034, 0, 1.775, 0.146, 1, 3, 7, 5);                       // nose
  ball(0.021, 0.034, 0.02, -0.137, 1.79, 0, 1, 3, 6, 4); ball(0.021, 0.034, 0.02, 0.137, 1.79, 0, 1, 3, 6, 4); // ears
  ball(0.023, 0.03, 0.014, -0.052, 1.822, 0.128, 1, 5, 6, 4); ball(0.023, 0.03, 0.014, 0.052, 1.822, 0.128, 1, 5, 6, 4); // eyes (dark dots)
  // hair: a cap tipped back, so the hairline is high on the forehead and the hair runs down the back of the head to the neck
  put(new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, 1.7).rotateX(-0.6), 1, 4, 0.149, 0.168, 0.153, 0, 1.808, 0.004);
  for (const s of [-1, 1]) {
    const L = s < 0 ? 0 : 1;
    cap(0.088, 0.092, 0.44, s * 0.1, 0.72, 0, 2 + L, 3);                      // thigh (hip pivot at 0.93)
    cap(0.1, 0.1, 0.17, s * 0.1, 0.875, 0, 2 + L, 1);                         // shorts' leg
    cap(0.066, 0.07, 0.38, s * 0.1, 0.3, 0, 7 + L, 2);                        // shin and sock (knee pivot at 0.5)
    ring(0.071, 0.035, s * 0.1, 0.43, 0, 7 + L, 7);                           // sock band
    ball(0.075, 0.056, 0.145, s * 0.1, 0.055, 0.045, 7 + L, 5, 7, 5);          // boot
    ball(0.078, 0.078, 0.08, s * 0.27, 1.5, 0, 4 + L, 0, 8, 6);                // shoulder
    cap(0.066, 0.066, 0.31, s * 0.27, 1.385, 0, 4 + L, 0);                    // sleeve (shoulder pivot at 1.53)
    ring(0.07, 0.034, s * 0.27, 1.25, 0, 4 + L, 7);                           // cuff
    cap(0.046, 0.046, 0.3, s * 0.27, 1.08, 0, 4 + L, 3, 6);                   // forearm
    ball(0.055, 0.06, 0.05, s * 0.27, 0.93, 0, 4 + L, 3, 7, 5);                // hand
    box(0.012, 0.2, 0.06, s * 0.2, 0.98, 0, 0, 7);                            // the stripe down the shorts
  }
  box(0.17, 0.2, 0.012, 0, 1.36, -0.128, 0, 7);                              // a number block on the back
  box(0.045, 0.06, 0.012, -0.08, 1.44, 0.148, 0, 7);                         // a badge on the chest
  box(0.14, 0.2, 0.02, 0.27, 0.86, 0.06, 6, 6);                              // the red card, in the right hand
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
  attribute vec4 iPos;   // x y z yaw
  attribute vec4 iA;     // run phase, stride 0..1, 2 when the referee holds a card up (else 0), lean
  attribute vec4 iB;     // kick 0..1, body roll (a keeper's dive), head look (yaw), body sway
  attribute vec4 iC;     // the arms' targets: pitch and roll of the shader-left arm, then of the right
  attribute vec4 iD;     // how far the arms follow those targets (0 = swing as they run), 0, 0, 0
  attribute vec3 iShirt; attribute vec3 iShorts; attribute vec3 iSocks; attribute vec3 iSkin; attribute vec3 iHair; attribute vec3 iTrim;
  uniform vec3 uL[4]; uniform float uLight;
  varying vec3 vCol; varying float vFog;
  ${FALL_GLSL}
  mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
  mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
  mat3 rotZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
  void main(){
    vec3 p = position, nn = normal;
    float ph = iA.x, amp = iA.y, pose = iA.z, lean = iA.w;
    float sL = sin(ph), sR = sin(ph + 3.14159);
    if (aPart > 1.5 && aPart < 3.5 || aPart > 6.5) {
      bool left = (aPart < 2.5 && aPart > 1.5) || (aPart > 6.5 && aPart < 7.5);
      float s = left ? sL : sR;
      float thigh = s * 0.75 * amp;
      thigh = mix(thigh, -1.35, iD.y);
      if (!left) thigh = mix(thigh, -1.25, iB.x);           // the kick
      float knee = max(0., -cos(left ? ph : ph + 3.14159)) * 1.25 * amp * (1. - iD.y) + 0.08;
      if (!left) knee *= (1. - iB.x);
      vec3 hip = vec3(0., 0.93, 0.), kn = vec3(0., 0.5, 0.);
      if (aPart > 6.5) { mat3 K = rotX(knee); p = kn + K * (p - kn); nn = K * nn; }
      mat3 H = rotX(-thigh); p = hip + H * (p - hip); nn = H * nn;
    }
    if (aPart > 3.5 && aPart < 6.5) {
      bool left = aPart < 4.5;
      float side = left ? -1. : 1.;
      vec3 sh = vec3(side * 0.27, 1.53, 0.);
      float swing = (left ? sR : sL) * 0.7 * amp;
      float pitch = swing, roll = 0.12 + 0.1 * amp;
      pitch = mix(pitch, left ? iC.x : iC.z, iD.x); roll = mix(roll, left ? iC.y : iC.w, iD.x);
      mat3 R = rotX(-pitch) * rotZ(side * roll);
      p = sh + R * (p - sh); nn = R * nn;
    }
    if (aPart > 0.5 && aPart < 1.5) {
      vec3 nk = vec3(0., 1.62, 0.);
      mat3 R = rotY(iB.z) * rotX(0.12 - lean * 0.3); p = nk + R * (p - nk); nn = R * nn;
    }
    if (aPart > 5.5 && aPart < 6.5 && pose < 1.5 || aPart > 5.5 && aPart < 6.5 && pose > 2.5) p *= 0.0;
    // the whole body leans into the run, and rolls for a dive
    vec3 base = vec3(0., 0.5, 0.);
    mat3 Bm = rotZ(iB.y + iB.w) * rotX(lean);
    p = base + Bm * (p - base); nn = Bm * nn;
    p *= 1.42;
    vec3 wp = rotY(iPos.w) * p + iPos.xyz; nn = normalize(rotY(iPos.w) * nn);
    vec3 c = aSlot < 0.5 ? iShirt : aSlot < 1.5 ? iShorts : aSlot < 2.5 ? iSocks : aSlot < 3.5 ? iSkin : aSlot < 4.5 ? iHair : aSlot < 5.5 ? vec3(0.03) : aSlot < 6.5 ? vec3(0.9, 0.04, 0.04) : iTrim;
    float d = 0.;
    for (int i = 0; i < 4; i++) d += max(dot(nn, normalize(uL[i] - wp)), 0.) * 0.32;
    vCol = c * (0.3 + d + max(nn.y, 0.) * 0.15) * uLight * fallOf(iPos.xyz);
    vec4 mv = modelViewMatrix * vec4(wp, 1.);
    vFog = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;
const FRAG = /* glsl */`
  uniform vec3 fogColor; uniform float fogNear; uniform float fogFar;
  varying vec3 vCol; varying float vFog;
  void main(){ gl_FragColor = vec4(mix(vCol, fogColor, smoothstep(fogNear, fogFar, vFog)), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const KITS = {
  home: { shirt: 0xd0202c, shorts: 0xf2f4f8, socks: 0xd0202c, trim: 0xffffff },
  away: { shirt: 0xf2f4f8, shorts: 0x1d1d22, socks: 0xf2f4f8, trim: 0x1d1d22 }, // Partizan, black and white: white shirts with black trim and shorts, so the referee's all-black reads apart
  gkHome: { shirt: 0x9be22a, shorts: 0x1b1b1f, socks: 0x9be22a, trim: 0x1b1b1f },
  gkAway: { shirt: 0xe23a9a, shorts: 0x30264a, socks: 0xe23a9a, trim: 0xffffff },
  ref: { shirt: 0x18181c, shorts: 0x18181c, socks: 0x18181c, trim: 0xe8e040 },
};
const SKINS = [0xf0c8a0, 0xe0b088, 0xc89070, 0xa87050, 0x7a5038, 0x5a3a28, 0xf4d4b4];
const HAIRS = [0x1a1410, 0x3a2614, 0x5a3a1c, 0x8a6a3a, 0xd8c890, 0x101010, 0xc87a3a];

// 4-4-2 for a team attacking +d: x (-1..1 of the half width), d (0 own goal line .. 1 the other)
// arm targets for each pose: [shader-left arm, shader-right arm] as [pitch, roll]
const ARMS = {
  0: [[0.0, 0.2], [0.0, 0.2]],          // hanging
  1: [[-0.35, 0.75], [-0.35, 0.75]],    // hands on hips
  2: [[0.1, 0.15], [3.0, 0.1]],         // the referee's card up
  3: [[2.7, 0.45], [2.7, 0.45]],        // both arms up
  4: [[0.95, -0.6], [0.85, -0.6]],      // arms folded
  5: [[0.08, 0.18], [2.45, -0.05]],     // a hand to the head
  6: [[0.42, 0.12], [0.42, 0.12]],      // hands on knees (the body leans)
  7: [[0.0, 1.3], [0.0, 1.3]],          // arms out wide (a scorer's slide)
};
const SHAPE = [[0, 0.015], [-0.72, 0.2], [-0.26, 0.15], [0.26, 0.15], [0.72, 0.2], [-0.7, 0.44], [-0.22, 0.38], [0.22, 0.38], [0.7, 0.44], [-0.24, 0.66], [0.24, 0.66]];

export function buildMatch(root, fog, towers) {
  const R = rng(99);
  const N = 23; // 0..10 home, 11..21 away, 22 the referee
  const geo = playerGeometry();
  const att = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * s), s); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); return a; };
  const iPos = att('iPos', 4), iA = att('iA', 4), iB = att('iB', 4), iC = att('iC', 4), iD = att('iD', 4);
  const cols = {}; for (const k of ['iShirt', 'iShorts', 'iSocks', 'iSkin', 'iHair', 'iTrim']) cols[k] = att(k, 3);
  geo.instanceCount = N;
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 80);
  const uniforms = {
    uL: { value: towers.map((t) => new THREE.Vector3(t.x, t.h + 4, t.z)) }, uLight: { value: 1.0 },
    fogColor: { value: fog ? fog.color : new THREE.Color(0) }, fogNear: { value: fog ? fog.near : 1e5 }, fogFar: { value: fog ? fog.far : 2e5 },
  };
  Object.assign(uniforms, FALL);
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG }));
  mesh.frustumCulled = false; root.add(mesh);

  const C = new THREE.Color();
  const setCol = (i, k, hex) => { C.set(hex); cols[k].setXYZ(i, C.r, C.g, C.b); };
  const players = [];
  for (let i = 0; i < N; i++) {
    const team = i < 11 ? 0 : i < 22 ? 1 : 2, role = team < 2 ? i % 11 : -1;
    const kit = team === 2 ? KITS.ref : role === 0 ? (team === 0 ? KITS.gkHome : KITS.gkAway) : team === 0 ? KITS.home : KITS.away;
    setCol(i, 'iShirt', kit.shirt); setCol(i, 'iShorts', kit.shorts); setCol(i, 'iSocks', kit.socks); setCol(i, 'iTrim', kit.trim);
    const skin = SKINS[Math.floor(R() * SKINS.length)]; setCol(i, 'iSkin', skin);
    setCol(i, 'iHair', R() < 0.15 ? skin : HAIRS[Math.floor(R() * HAIRS.length)]);
    players.push({
      i, team, role, x: 0, z: 0, vx: 0, vz: 0, yaw: 0, ph: R() * TAU, amp: 0, pose: 0, lean: 0, kick: 0, roll: 0,
      speedMax: role === 0 ? 5.2 : team === 2 ? 6 : 6.4 + R() * 1.2, stare: 0, card: 0, jog: 0.8 + R() * 0.4, wander: R() * TAU, celebrate: 0,
      stride: 0.86 + R() * 0.28, side: R() < 0.5 ? -1 : 1, idlePose: 0, idleT: R() * 5, look: 0, lookT: R() * 3, lookTo: 0, spot: null,
      arm: [0, 0, 0, 0], pw: 0, sway: R() * TAU, yoff: 0, yoffT: 0, rollT: 0, possT: 0, stun: 0, runT: 0, run: null, brave: false, slide: 0, leanSet: null, dv: null,
    });
  }
  for (const k in cols) cols[k].needsUpdate = true;

  // the ball
  const ballTex = canvasTex(64, 32, (x, w, h) => { x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(i * 11 + (j % 2) * 5 + 4, j * 11 + 5, 3.2, 0, TAU); x.fill(); } });
  const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 14, 10), new THREE.MeshLambertMaterial({ map: ballTex, emissive: 0x222222 }));
  root.add(ballMesh);
  const ball = { x: 0, y: BALL_R, z: -8, vx: 0, vy: 0, vz: 0, owner: -1, lastTeam: 0, spinAxis: new THREE.Vector3(1, 0, 0), restart: null, goalT: 0, passTo: -1, air: false, shot: null, land: null };

  // shadows: four soft streaks under everyone, one from each tower
  const shTex = canvasTex(32, 64, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, h / 2); g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.scale(1, 1); x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore(); });
  const shGeo = new THREE.PlaneGeometry(1, 1); shGeo.rotateX(-PI / 2); shGeo.translate(0, 0, 0.5);
  const shadows = new THREE.InstancedMesh(shGeo, new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, opacity: 0.2, fog: true }), (N + 1) * 4);
  shadows.frustumCulled = false; shadows.renderOrder = 1; root.add(shadows);
  const tAng = towers.map((t) => t);

  // ---------------------------------------------------------------- the match
  // A small honest simulation, run from the stadium's clock (and the seed above): each team keeps a shape that slides with the
  // ball, one player carries it (dribbles in touches, passes along the ground or in the air, shoots), the nearest opponent
  // closes down and may tackle, the next one covers, the rest hold the shape, and the carrier's side makes runs. A shot is
  // decided when it is hit (goal, save, wide, post), and the keeper dives for it to match. A goal is a phase of its own: the
  // scorer runs to the corner and slides, his side piles after him, the beaten keeper lies there, the other side walks back,
  // then a kick-off beside the table (the table stands in the centre circle). Nobody crosses the table's clear radius.
  const GW = 3.66, GH = 2.44, LL = P.L, WW = P.W;
  const HARD = 3.5, SOFT = 7.2;                // the table's clear radius (nobody inside), and the radius most routes keep
  const goalZ = (team) => (team === 0 ? -LL : LL);      // a team's own goal
  const fwd = (team) => (team === 0 ? 1 : -1);           // the way a team attacks
  const KS = [-3.7, -3.4];                                // the kick-off spot, a few metres from the table
  const S = {
    t: 0, phase: 'kickoff', pt: 0, score: [0, 0], sinceGoal: 20, kickTeam: 1, decide: 1, stareT: 0,
    ref: { mode: 'follow', t: 0, target: null, whistle: false }, listeners: [], forceAt: -1, forceOn: false, lastKicker: -1, lastTeam: 0,
    scorer: -1, scoredBy: -1, beaten: -1, bulge: [0, 0], goals: [0, 0], oohT: 0, attn: 0, kickTaker: -1, shots: 0, cornerBy: -1,
  };
  const KO = [0, 0], CO = [0, 0];
  const teams = [players.slice(0, 11), players.slice(11, 22)];
  const gk = [teams[0][0], teams[1][0]];
  const ref = players[22];
  const minute = () => 1 + (Math.floor(S.t / 2) % 90);
  const emit = (type, o = {}) => { const ev = Object.assign({ type, t: S.t, minute: minute(), score: S.score.slice() }, o); for (const f of S.listeners) { try { f(ev); } catch (e) { /* a listener's fault is not the match's */ } } };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // nobody idles in the strip of pitch right behind the heads of the people at the table (the viewer looks down -z)
  // (the view's forward, in the stadium's own frame: the bowl is turned a little so the far goal sits between two heads)
  const CONE = 0.62, SIGHT = 0.5; let camAz = 0;
  // (the fixes round) where the heads at the table are, seen from the viewer, in the match's frame (stadium.js sets it every frame):
  // { cx, cz } the eye, heads [{ az, half }] (az = atan2(dx, dz) from the eye); the referee's spot keeps clear of them
  const EYE = { cx: 0, cz: 0, heads: [] };
  const outOfCone = (x, z, side) => {
    const r = Math.hypot(x, z);
    if (r < 32) { const a0 = wrap(Math.atan2(x, -z) - camAz); if (Math.abs(a0) < CONE && Math.abs(wrap(Math.atan2(x, -z) - camAz)) < CONE && (Math.cos(a0) > 0)) { const sa = camAz + (a0 === 0 ? side : Math.sign(a0)) * CONE; CO[0] = Math.sin(sa) * r; CO[1] = -Math.cos(sa) * r; return CO; } }
    CO[0] = x; CO[1] = z; return CO;
  };
  const keepOut = (x, z, r) => { const d = Math.hypot(x, z); if (d < r) { const k = r / Math.max(d, 0.01); KO[0] = x * k + (d < 0.01 ? r : 0); KO[1] = z * k; } else { KO[0] = x; KO[1] = z; } return KO; };

  // where the shape wants this player: slides with the ball, a little toward it; defenders drop, attackers push up
  function home(p) {
    const sh = SHAPE[p.role], f = fwd(p.team);
    const prog = clamp((ball.z * f + LL) / (2 * LL), 0, 1);
    const k = p.role === 0 ? 0.03 : p.role <= 4 ? 0.55 : p.role <= 8 ? 0.6 : 0.5;
    let d = clamp(sh[1] + (prog - 0.5) * k, 0.01, 0.94);
    const bx = ball.x, lane = sh[0] * WW * 0.86;
    let x = lane + (bx - lane) * (p.role === 0 ? 0.08 : 0.3);
    let z = goalZ(p.team) + f * d * 2 * LL;
    x += Math.sin(S.t * 0.3 + p.wander) * 1.5; z += Math.cos(S.t * 0.23 + p.wander) * 1.5;
    return keepOut(...outOfCone(x, z, p.side), SOFT - 1);
  }
  const nearestTo = (team, x, z, skip = -1) => {
    let best = -1, bd = 1e9;
    for (const p of teams[team]) { if (p.role === 0 || p.stare > 0 || p.i === skip) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p.i; } }
    return best;
  };
  // a point's distance to the segment a->b
  const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1); return Math.hypot(px - (ax + dx * t), pz - (az + dz * t)); };

  function take(p) {
    ball.owner = p.i; ball.shot = null; ball.passTo = -1; ball.land = null; ball.air = false; ball.vx = ball.vy = ball.vz = 0;
    S.lastTeam = p.team; p.possT = 0; p.brave = R() < 0.1; S.decide = 0.6 + R() * 1.0;
  }
  function strike(p, vx, vy, vz) {
    ball.vx = vx; ball.vy = vy; ball.vz = vz; ball.owner = -1; ball.air = vy > 1; ball.lastTeam = p.team; S.lastTeam = p.team; S.lastKicker = p.i;
    p.kick = 1; ball.spinAxis.set(-vz, 0, vx).normalize(); p.kickT = S.t;
  }
  // a pass or clearance to (tx, tz): along the ground if the line keeps clear of the table, else lofted over it
  function kickTo(p, tx, tz, lobWanted, high = 4.6) {
    let D = Math.max(1, Math.hypot(tx - ball.x, tz - ball.z));
    const near = segDist(0, 0, ball.x, ball.z, tx, tz);
    // a landing spot too close to the table moves out (the ball never lands on it)
    const lr = Math.hypot(tx, tz); if (lr < 5.5) { const k = 6 / Math.max(lr, 0.01); tx = lr < 0.01 ? 6 : tx * k; tz *= k; D = Math.max(1, Math.hypot(tx - ball.x, tz - ball.z)); }
    const lob = lobWanted || near < HARD + 2.8;
    if (lob) {
      let T = clamp(D / 15, 0.9, 3.0);
      if (near < HARD + 2.8) { const q = clamp(-((ball.x * (tx - ball.x)) + (ball.z * (tz - ball.z))) / (D * D), 0, 1); T = Math.max(T, Math.sqrt((2 * high) / (G * Math.max(0.1, q * (1 - q))))); T = Math.min(T, 3.6); }
      strike(p, (tx - ball.x) / T, (G * T) / 2, (tz - ball.z) / T); ball.land = { x: tx, z: tz, t: T };
    } else {
      const v = clamp(D * 0.95 + 6, 10, 22); strike(p, ((tx - ball.x) / D) * v, 0, ((tz - ball.z) / D) * v); ball.land = null;
    }
  }
  function pass(p, q) {
    const f = fwd(p.team);
    let D = Math.hypot(q.x - p.x, q.z - p.z); const v = clamp(D * 0.95 + 6, 10, 22), T = D / v, lead = Math.min(T, 1.3) * 0.9;
    const tx = q.x + q.vx * lead, tz = q.z + q.vz * lead;
    let blocked = false;
    for (const o of teams[1 - p.team]) if (segDist(o.x, o.z, p.x, p.z, tx, tz) < 1.9) { blocked = true; break; }
    kickTo(p, tx, tz, D > 34 || blocked || (R() < 0.08 && D > 20));
    ball.passTo = q.i;
  }
  function shoot(p) {
    const gzT = goalZ(1 - p.team), keeper = gk[1 - p.team];
    const force = S.forceOn; S.forceOn = false; S.shots++;
    let outcome;
    if (force || (S.sinceGoal > 40 && R() < 0.3)) outcome = 'goal'; else { const u = R(); outcome = u < 0.46 ? 'save' : u < 0.8 ? 'wide' : 'post'; }
    let tx, ty;
    if (outcome === 'goal') { const sd = keeper.x > 0.4 ? -1 : keeper.x < -0.4 ? 1 : (R() < 0.5 ? -1 : 1); tx = sd * (2.1 + R() * 1.3); ty = 0.35 + R() * 1.6; }
    else if (outcome === 'save') { tx = (R() - 0.5) * 4.4; ty = 0.3 + R() * 1.6; }
    else if (outcome === 'wide') { const sd = R() < 0.5 ? -1 : 1; if (R() < 0.35) { tx = (R() - 0.5) * 5; ty = GH + 0.6 + R() * 1.6; } else { tx = sd * (GW + 0.5 + R() * 2.3); ty = 0.4 + R() * 1.8; } }
    else { if (R() < 0.6) { tx = (R() < 0.5 ? -1 : 1) * GW; ty = 0.8 + R() * 0.8; } else { tx = (R() - 0.5) * 4; ty = GH; } }
    const D = Math.hypot(tx - ball.x, gzT - ball.z), v = 23 + R() * 6, T = D / v;
    strike(p, (tx - ball.x) / T, (ty - ball.y) / T + 0.5 * G * T, (gzT - ball.z) / T);
    ball.shot = { team: p.team, outcome, tx, ty, T, keeper: keeper.i, t: 0, shooter: p.i };
    ball.passTo = -1; ball.land = null;
    // the keeper dives to match: all the way for a save, short and late for a goal, a shuffle for the rest
    const dirX = Math.sign(tx - keeper.x) || 1, reach = outcome === 'save' ? tx : outcome === 'goal' ? tx * 0.45 : clamp(tx, -3, 3) * 0.7;
    keeper.dv = { x0: keeper.x, tx: reach, z0: keeper.z, tz: goalZ(1 - p.team) - Math.sign(goalZ(1 - p.team)) * 0.9, t: 0, T, dir: dirX, up: outcome === 'save' ? 1 : 0.6 };
    S.decide = 2;
  }
  function decideCarrier(p) {
    const gzT = goalZ(1 - p.team), dG = Math.hypot(p.x, p.z - gzT), f = fwd(p.team);
    let pd = 99; for (const o of teams[1 - p.team]) pd = Math.min(pd, Math.hypot(o.x - p.x, o.z - p.z));
    if (S.forceOn || (dG < 27 && Math.abs(p.x) < 21 && (p.z - gzT) * f < 0 && R() < (dG < 16 ? 0.7 : 0.36))) { shoot(p); return; }
    if (pd > 4.2 && R() < 0.5) { S.decide = 0.5 + R() * 0.9; return; }       // run on with it
    let best = null, bs = -1e9;
    for (const q of teams[p.team]) {
      if (q.i === p.i || q.role === 0 || q.stare > 0) continue;
      const ahead = (q.z - p.z) * f, D = Math.hypot(q.x - p.x, q.z - p.z);
      let open = 99; for (const o of teams[1 - p.team]) open = Math.min(open, Math.hypot(o.x - q.x, o.z - q.z));
      const sc = clamp(ahead, -10, 22) * 0.8 - (q.z - p.z) * 0.12 + Math.min(open, 10) * 0.9 - Math.abs(D - 15) * 0.3 + R() * 5 - (D < 5 ? 8 : 0) - (segDist(0, 0, p.x, p.z, q.x, q.z) < HARD + 3.2 ? 9 : 0);
      if (sc > bs) { bs = sc; best = q; }
    }
    if (best) pass(p, best); else S.decide = 0.4;
  }
  function steer(p, tx, tz, speed, dt) {
    const rin = p.brave ? HARD + 0.5 : SOFT - 1.2;
    keepOut(tx, tz, rin); tx = KO[0]; tz = KO[1];
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    let wx = 0, wz = 0;
    if (d > 0.05) { const s = Math.min(speed, d * 1.6); wx = (dx / d) * s; wz = (dz / d) * s; }
    for (const q of players) { if (q === p) continue; const ex = p.x - q.x, ez = p.z - q.z, e = ex * ex + ez * ez; if (e < 2.4 && e > 1e-4) { const k = (2.4 - e) * 1.6; wx += ex * k; wz += ez * k; } }
    // the table: a ring nobody crosses; go round it
    const r = Math.hypot(p.x, p.z), R1 = p.brave ? HARD + 1.4 : SOFT;
    if (r < R1) { const k = (R1 - r) * 3.2; wx += (p.x / r) * k; wz += (p.z / r) * k; const tg = (p.x * wz - p.z * wx) > 0 ? 1 : -1; wx += (-p.z / r) * tg * k * 0.5; wz += (p.x / r) * tg * k * 0.5; }
    const ax = wx - p.vx, az = wz - p.vz, a = Math.hypot(ax, az), amax = 9 * dt;
    if (a > amax) { p.vx += (ax / a) * amax; p.vz += (az / a) * amax; } else { p.vx = wx; p.vz = wz; }
    p.x += p.vx * dt; p.z += p.vz * dt;
    const rr = Math.hypot(p.x, p.z); if (rr < HARD) { p.x *= HARD / rr; p.z *= HARD / rr; }
    // the sight line: nobody runs across the strip of pitch behind the heads of the people at the table. Inside the cone a player is
    // slid sideways to its nearer edge (quickly, so a runner skirts it instead of cutting through), and his velocity follows.
    if (rr < 34 && rr > HARD) {
      const a0 = wrap(Math.atan2(p.x, -p.z) - camAz);
      if (Math.abs(a0) < SIGHT && Math.cos(a0) > 0) {
        if (!p.sb) p.sb = a0 >= 0 ? 1 : -1;
        const sa = camAz + p.sb * SIGHT, tx2 = Math.sin(sa) * rr, tz2 = -Math.cos(sa) * rr;
        const k = Math.min(1, dt * (3 + 9 * (1 - Math.abs(a0) / SIGHT)));
        p.x += (tx2 - p.x) * k; p.z += (tz2 - p.z) * k;
        const sx = Math.cos(sa) * p.sb, sz = Math.sin(sa) * p.sb, along = p.vx * sx + p.vz * sz; // along the edge, away from the middle
        if (along < 0) { p.vx -= sx * along * 0.5; p.vz -= sz * along * 0.5; }
      } else p.sb = 0;
    } else p.sb = 0;
    p.x = clamp(p.x, -WW - 3, WW + 3); p.z = clamp(p.z, -LL - 2.5, LL + 2.5);
  }
  function face(p, tx, tz, dt, k = 8) {
    const want = Math.atan2(tx - p.x, tz - p.z);
    p.yaw += wrap(want - p.yaw) * Math.min(1, k * dt);
  }
  // run facing the way you run when fast, the ball when slow
  const moveFace = (p, dt, k = 6) => { if (Math.hypot(p.vx, p.vz) > 1.4) face(p, p.x + p.vx, p.z + p.vz, dt, k); else face(p, ball.x, ball.z, dt, 4); };

  function restartAt(x, z, team, kind) {
    ball.x = x; ball.z = z; ball.y = BALL_R; ball.vx = ball.vy = ball.vz = 0; ball.owner = -1; ball.air = false; ball.shot = null; ball.passTo = -1; ball.land = null;
    const taker = kind === 'goalkick' ? gk[team].i : nearestTo(team, x, z);
    ball.restart = { taker, kind, t: 0, team };
  }
  function doRestart(p, kind) {
    const f = fwd(p.team);
    take(p);
    if (kind === 'goalkick') { const mates = teams[p.team].filter((q) => q.role >= 5); const q = mates[Math.floor(R() * mates.length)]; kickTo(p, q.x + (R() - 0.5) * 6, q.z + f * 5, true, 5); ball.passTo = q.i; }
    else if (kind === 'corner') { const gzT = goalZ(1 - p.team); kickTo(p, (R() - 0.5) * 9, gzT - Math.sign(gzT) * (6 + R() * 3), true, 3.5); }
    else { // a throw in
      const mates = teams[p.team].filter((q) => q.i !== p.i && q.role > 0 && Math.hypot(q.x - p.x, q.z - p.z) < 22 && Math.hypot(q.x - p.x, q.z - p.z) > 6);
      const q = mates.length ? mates[Math.floor(R() * mates.length)] : teams[p.team][6]; kickTo(p, q.x, q.z, true, 3); ball.passTo = q.i;
    }
  }

  function goalScored(team) { // `team` is the team whose goal it went into
    const by = 1 - team;
    S.score[by]++; S.sinceGoal = 0; S.phase = 'goal'; S.pt = 0; S.scoredBy = by; S.scorer = S.lastKicker >= 0 && players[S.lastKicker].team === by ? S.lastKicker : teams[by][9].i;
    S.beaten = gk[team].i; S.bulge[team] = 1; S.kickTeam = team; ball.shot = null; ball.owner = -1; ball.passTo = -1; ball.restart = null;
    const sc = players[S.scorer], s = Math.sign(goalZ(team));
    sc.celeTo = [(sc.x < 0 ? -1 : 1) * (WW - 6), s * (LL - 9)]; sc.slide = 0;
    for (const p of players) { p.celebrate = 0; }
    emit('goal', { team: by });
    emit('whistle', { why: 'goal' });
  }
  function startKickoff() {
    S.phase = 'kickoff'; S.pt = 0;
    ball.x = KS[0]; ball.z = KS[1]; ball.y = BALL_R; ball.vx = ball.vy = ball.vz = 0; ball.owner = -1; ball.air = false; ball.shot = null; ball.restart = null; ball.goalT = 0;
    const tk = teams[S.kickTeam]; S.kickTaker = tk[9].i;
    for (const p of players) { p.slide = 0; p.rollT = 0; p.yoffT = 0; p.dv = null; p.possT = 0; }
  }

  function stepBall(dt) {
    if (ball.owner >= 0) {
      const p = players[ball.owner];
      const sp = Math.hypot(p.vx, p.vz), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      // a touch every other stride: the ball runs a little ahead, then the foot catches it up
      const touch = 0.5 + 0.5 * Math.sin(p.ph * 0.5 * 2);
      const off = 0.5 + Math.min(1, sp / 3) * (0.2 + 0.4 * touch) + sp * 0.03;
      const tx = p.x + fx * off, tz = p.z + fz * off;
      ball.vx = (tx - ball.x) / Math.max(dt, 1e-3) * 0.5; ball.vz = (tz - ball.z) / Math.max(dt, 1e-3) * 0.5;
      const k = Math.min(1, dt * 14); ball.x += (tx - ball.x) * k; ball.z += (tz - ball.z) * k;
      ball.y = BALL_R + (1 - touch) * 0.07 * Math.min(1, sp / 4); ball.vy = 0;
      if (sp > 0.2) ball.spinAxis.set(-fz, 0, fx);
      return;
    }
    ball.vy -= G * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.z += ball.vz * dt;
    if (ball.y < BALL_R) { ball.y = BALL_R; if (ball.vy < -1.2) { ball.vy = -ball.vy * 0.5; ball.vx *= 0.82; ball.vz *= 0.82; } else { ball.vy = 0; ball.air = false; } }
    if (ball.y <= BALL_R + 0.01) { const f = Math.exp(-0.9 * dt); ball.vx *= f; ball.vz *= f; }
    // never on the table: a ball low down near it is pushed round it
    const r = Math.hypot(ball.x, ball.z);
    if (ball.y < 1.8 && r < HARD + 0.6) { const k = (HARD + 0.6 - r) * 30 * dt; const rr = Math.max(r, 0.01); ball.vx += (ball.x / rr) * k; ball.vz += (ball.z / rr) * k; if (r < HARD) { const vn = (ball.vx * ball.x + ball.vz * ball.z) / rr; if (vn < 0) { ball.vx -= (2 * vn * ball.x) / rr; ball.vz -= (2 * vn * ball.z) / rr; } ball.x = (ball.x / rr) * HARD; ball.z = (ball.z / rr) * HARD; } }
    // shots: the keeper's hands, the post, the net, wide
    const sh = ball.shot;
    if (sh) {
      sh.t += dt;
      const k = players[sh.keeper], gz = goalZ(1 - sh.team), s = Math.sign(gz);
      if (sh.outcome === 'save' && ((Math.hypot(ball.x - k.x, ball.z - k.z) < 1.6 && ball.y < 2.7) || (ball.z * s > LL - 0.9))) {
        ball.shot = null; emit('save', { team: 1 - sh.team });
        if (R() < 0.55) take(k); else { ball.vx = Math.sign(ball.x - k.x || 1) * (5 + R() * 5); ball.vz = -s * (5 + R() * 6); ball.vy = 3 + R() * 3; ball.owner = -1; }
        if (ball.owner === k.i) { k.pose = 3; S.decide = 1.4; }
        return;
      }
      if (ball.z * s > LL) {
        if (sh.outcome === 'goal') { /* falls through to the goal check below */ }
        else if (sh.outcome === 'post' && ball.z * s < LL + 0.7) { ball.z = s * LL; ball.vz *= -0.35; ball.vx = (ball.vx > 0 ? 1 : -1) * Math.abs(ball.vx) * -0.5 + (R() - 0.5) * 4; ball.vy = Math.abs(ball.vy) * 0.5 + 1.5; ball.shot = null; emit('nearmiss', { team: sh.team, how: 'post' }); return; }
        else { ball.shot = null; emit('nearmiss', { team: sh.team, how: 'wide' }); }
      }
    }
    const gT = ball.goalT || 0;
    for (const team of [0, 1]) {
      const gz = goalZ(team), s = Math.sign(gz);
      if (ball.z * s > LL && gT <= 0 && S.phase === 'play') {
        if (Math.abs(ball.x) < GW && ball.y < GH + 0.1 && (!sh || sh.outcome === 'goal' || sh.team === 1 - team)) { ball.goalT = 5; goalScored(team); ball.vx *= 0.1; ball.vz *= 0.12; ball.vy *= 0.2; }
        else if (ball.restart == null) {
          const corner = ball.lastTeam === team; // the defender put it out: a corner
          if (corner) { restartAt((ball.x < 0 ? -1 : 1) * (WW - 0.4), gz - s * 0.4, 1 - team, 'corner'); }
          else restartAt(clamp(ball.x * 0.3, -8, 8), gz - s * 5.5, team, 'goalkick');
        }
      }
    }
    if (ball.goalT > 0) { ball.goalT -= dt; ball.z = clamp(ball.z, -LL - 2.1, LL + 2.1); ball.x = clamp(ball.x, -GW + 0.2, GW - 0.2); }
    else if (Math.abs(ball.x) > WW + 0.4 && ball.restart == null && S.phase === 'play') restartAt(Math.sign(ball.x) * (WW + 0.2), clamp(ball.z, -LL + 2, LL - 2), 1 - ball.lastTeam, 'throw');
  }

  const CH = [-1, -1], PR = [-1, -1], CV = [-1, -1];
  function tick(dt) {
    S.t += dt; S.pt += dt; if (S.phase === 'play') S.sinceGoal += dt;
    for (const b of [0, 1]) S.bulge[b] = Math.max(0, S.bulge[b] - dt * 0.35);
    if (S.oohT > 0) S.oohT -= dt;
    const owner = ball.owner >= 0 ? players[ball.owner] : null;
    // the debug switch: a goal on demand, built from a real attack on the far goal
    if (S.forceAt >= 0 && S.t >= S.forceAt && S.phase === 'play') {
      S.forceAt = -1; S.forceOn = true;
      const q = teams[1][9]; q.stare = 0; q.x = -4 + R() * 6; q.z = -LL + 19 + R() * 3; q.yaw = PI; q.vx = q.vz = 0;
      ball.restart = null; take(q); ball.x = q.x; ball.z = q.z - 0.6; S.decide = 0.9;
    }
    // --- phases
    if (S.phase === 'kickoff' && S.pt > 3.4) {
      const tk = players[S.kickTaker];
      if (Math.hypot(tk.x - ball.x, tk.z - ball.z) < 1.6) {
        S.phase = 'play'; S.pt = 0; emit('whistle', { why: 'kickoff' }); emit('kickoff', { team: S.kickTeam });
        take(tk); S.decide = 0.5;
        const q = teams[tk.team][5 + Math.floor(R() * 4)]; pass(tk, q); S.decide = 1;
      } else if (S.pt > 9) { ball.x = tk.x + Math.sin(tk.yaw) * 0.8; ball.z = tk.z + Math.cos(tk.yaw) * 0.8; }
    }
    if (S.phase === 'goal' && S.pt > 7.5) startKickoff();
    if (ball.restart) {
      const rs = ball.restart, p = players[rs.taker]; rs.t += dt;
      if (p && p.stare <= 0) {
        steer(p, ball.x - Math.sin(p.yaw) * 0.6, ball.z - Math.cos(p.yaw) * 0.6, p.speedMax * 0.7, dt); face(p, 0.3 * ball.x, ball.z + fwd(p.team) * 10, dt);
        if (Math.hypot(p.x - ball.x, p.z - ball.z) < 1.1 && rs.t > 1.6) { const kind = rs.kind; ball.restart = null; doRestart(p, kind); }
      }
    }
    // a loose ball goes to whoever gets to it: its intended receiver first, then the nearest (an interception)
    if (!owner && !ball.restart && ball.goalT <= 0 && S.phase === 'play' && ball.y < 1.5) {
      let best = -1, bd = 1.0; const bs = Math.hypot(ball.vx, ball.vz);
      for (const p of players) {
        if (p.team === 2 || p.stare > 0) continue;
        if (p.i === S.lastKicker && S.t - (p.kickT || -9) < 0.6) continue;
        const d = Math.hypot(p.x - ball.x, p.z - ball.z);
        const reach = p.i === ball.passTo ? 1.25 : p.role === 0 ? 1.4 : 1.0;
        if (d < reach && d < bd + 0.3) {
          const rate = p.i === ball.passTo ? 9 : bs > 14 ? 1.2 : 4.5;       // a hard pass is harder to cut out
          if (R() < 1 - Math.exp(-rate * dt)) { bd = d; best = p.i; }
        }
      }
      if (best >= 0) { const p = players[best]; take(p); if (p.role === 0) { p.pose = 3; S.decide = 1.5 + R(); } }
    }
    // the carrier: pressure, tackles, decisions
    if (ball.owner >= 0) {
      const o = players[ball.owner]; o.possT += dt;
      if (o.stare > 0) { ball.owner = -1; ball.vx = Math.sin(o.yaw) * 3; ball.vz = Math.cos(o.yaw) * 3; }
      else if (S.phase === 'play') {
        for (const p of teams[1 - o.team]) {
          if (p.role === 0 || p.stare > 0 || p.stun > 0) continue;
          if (o.role !== 0 && o.possT > 0.7 && Math.hypot(p.x - o.x, p.z - o.z) < 1.15 && R() < 1 - Math.exp(-0.9 * dt)) { o.stun = 0.9; take(p); p.stun = 0.2; break; }
        }
        S.decide -= dt;
        if (ball.owner >= 0 && S.decide <= 0 && o.stun <= 0) { if (o.role === 0) { const q = teams[o.team][5 + Math.floor(R() * 6)]; kickTo(o, q.x + (R() - 0.5) * 6, q.z + fwd(o.team) * 5, true, 5); ball.passTo = q.i; } else decideCarrier(o); }
      }
    }
    const own = ball.owner >= 0 ? players[ball.owner] : null;
    // roles of this moment: the one who closes the carrier down, the one covering, who chases a loose ball
    PR[0] = PR[1] = CV[0] = CV[1] = CH[0] = CH[1] = -1;
    if (own) {
      const d = 1 - own.team;
      let a = -1, b = -1, da = 1e9, db = 1e9;
      for (const p of teams[d]) { if (p.role === 0 || p.stare > 0) continue; const dd = Math.hypot(p.x - own.x, p.z - own.z); if (dd < da) { db = da; b = a; da = dd; a = p.i; } else if (dd < db) { db = dd; b = p.i; } }
      PR[d] = a; CV[d] = b;
    } else {
      const px = ball.x + ball.vx * 0.5, pz = ball.z + ball.vz * 0.5;
      CH[0] = nearestTo(0, px, pz); CH[1] = nearestTo(1, px, pz);
    }
    // a forced goal and the card table's stare are handled as before: the stare spots first, then the rest
    for (const p of players) {
      p.kick = Math.max(0, p.kick - dt * 4); if (p.stun > 0) p.stun -= dt; else p.stun = 0;
      if (p.team === 2) { moveRef(p, dt); continue; }
      if (p.stare > 0) {
        p.stare -= dt;
        const sp = p.spot || [p.x, p.z], dd = Math.hypot(sp[0] - p.x, sp[1] - p.z);
        if (dd > 1.2) { steer(p, sp[0], sp[1], p.speedMax * 0.8, dt); face(p, p.x + p.vx, p.z + p.vz, dt, 6); p.pose = 0; }
        else { p.vx *= Math.exp(-6 * dt); p.vz *= Math.exp(-6 * dt); p.x += p.vx * dt; p.z += p.vz * dt; face(p, 0, 0, dt, 4); p.pose = p.stPose ?? 1; }
        if (p.stare <= 0) p.pose = 0;
        continue;
      }
      p.pose = 0; p.leanSet = null; p.rollT = 0; p.yoffT = 0; p.sl = 0;
      if (S.phase === 'goal') { celebMove(p, dt); continue; }
      if (S.phase === 'kickoff') { kickoffMove(p, dt); continue; }
      playMove(p, dt, own);
    }
    stepBall(dt);
  }

  function kickoffMove(p, dt) {
    if (p.dv) p.dv = null;
    if (p.i === S.kickTaker) { steer(p, ball.x - 0.7, ball.z - 0.7, 4.6, dt); face(p, ball.x, ball.z, dt, 6); return; }
    if (p.team === S.kickTeam && p.role === 10) { steer(p, ball.x + 2.4, ball.z + 0.4, 4.6, dt); face(p, ball.x, ball.z, dt, 5); return; }
    home(p); let hx = KO[0], hz = KO[1];
    if (p.role > 0) { if (p.team === 0) hz = Math.min(hz, -HARD - 1.5); else hz = Math.max(hz, HARD + 1.5); }
    const far = Math.hypot(hx - p.x, hz - p.z);
    steer(p, hx, hz, far > 6 ? p.speedMax * 0.7 : 2.4, dt);
    if (Math.hypot(p.vx, p.vz) > 1.5) face(p, p.x + p.vx, p.z + p.vz, dt, 5); else face(p, ball.x, ball.z, dt, 3);
  }
  function celebMove(p, dt) {
    const sc = players[S.scorer], pt = S.pt;
    if (p === sc) {
      if (p.slide === 0) {
        steer(p, p.celeTo[0], p.celeTo[1], 7.6, dt); face(p, p.x + p.vx, p.z + p.vz, dt, 8); p.pose = 3;
        if (Math.hypot(p.x - p.celeTo[0], p.z - p.celeTo[1]) < 5 || pt > 3.2) { p.slide = 1.2; p.sv = [p.vx, p.vz]; }
      } else if (p.slide > 0) {
        p.slide -= dt; const k = Math.exp(-2.4 * dt); p.sv[0] *= k; p.sv[1] *= k; p.vx = p.sv[0]; p.vz = p.sv[1]; p.x += p.vx * dt; p.z += p.vz * dt;
        p.yoffT = -0.62; p.leanSet = -0.55; p.pose = 7; p.sl = 1; if (p.slide <= 0) p.slide = -1;
      } else { p.vx *= Math.exp(-4 * dt); p.vz *= Math.exp(-4 * dt); p.x += p.vx * dt; p.z += p.vz * dt; p.pose = 7; p.yoffT = -0.3; face(p, 0, 0, dt, 2); }
      return;
    }
    if (p.team === S.scoredBy && p.role > 0) {
      const a = p.wander; const tx = sc.x + Math.sin(a) * 2.2, tz = sc.z + Math.cos(a) * 2.2;
      if (Math.hypot(tx - p.x, tz - p.z) > 2.5 && pt < 5.5) { steer(p, tx, tz, 6.6, dt); face(p, p.x + p.vx, p.z + p.vz, dt, 7); p.pose = 3; }
      else { p.vx *= Math.exp(-5 * dt); p.vz *= Math.exp(-5 * dt); face(p, sc.x, sc.z, dt, 5); p.pose = 3; p.x += p.vx * dt; p.z += p.vz * dt; }
      return;
    }
    if (p.i === S.beaten) { p.vx *= Math.exp(-6 * dt); p.vz *= Math.exp(-6 * dt); p.dv = null; if (pt < 5) { p.rollT = (p.side || 1) * 1.45; p.yoffT = -0.34; p.pose = 0; } else p.pose = 1; face(p, ball.x, ball.z, dt, 2); return; }
    // the others walk back, hands on hips
    home(p); steer(p, KO[0], KO[1], 1.9, dt); p.pose = 1; if (Math.hypot(p.vx, p.vz) > 0.8) face(p, p.x + p.vx, p.z + p.vz, dt, 4); else face(p, ball.x, ball.z, dt, 2);
  }
  function keeperMove(p, dt, own) {
    const gz0 = goalZ(p.team), s = Math.sign(gz0);
    if (p.dv) {
      const dv = p.dv; dv.t += dt;
      const f = clamp(dv.t / (dv.T * 0.85), 0, 1), e = 1 - (1 - f) * (1 - f);
      p.x = dv.x0 + (dv.tx - dv.x0) * e; p.z = dv.z0 + (dv.tz - dv.z0) * e; p.vx = (dv.tx - dv.x0) * 2 * (1 - f) / (dv.T * 0.85); p.vz = 0;
      p.rollT = dv.dir * 1.35 * dv.up; p.yoffT = 0.3 * Math.sin(Math.min(1, f) * PI * 0.8) - (dv.t > dv.T ? 0.28 : 0); p.pose = 3; p.rollK = 14;
      if (dv.t > dv.T + 1.5) { p.dv = null; }
      face(p, p.x, p.z - s * 10, dt, 6); return;
    }
    if (own === p) { p.pose = 3; steer(p, p.x, p.z, 2, dt); face(p, 0, 0, dt, 3); return; }
    let tx = clamp(ball.x * 0.18, -2.4, 2.4), tz = gz0 - s * 1.0;
    const bd = Math.abs(ball.z - gz0);
    if (bd < 22) { tz = gz0 - s * (1 + clamp((22 - bd) / 22, 0, 1) * 3.4); tx = clamp(ball.x * 0.35, -3.2, 3.2); }
    steer(p, tx, tz, 5, dt); face(p, ball.x, ball.z, dt, 6);
  }
  function playMove(p, dt, own) {
    if (ball.restart && ball.restart.taker === p.i) { return; }
    if (p.role === 0) { keeperMove(p, dt, own); return; }
    const f = fwd(p.team);
    // nobody stands still in the heads' view: after 1.5 s of it they jog to a new spot nearby
    if (own !== p) {
      const spd = Math.hypot(p.vx, p.vz);
      if (spd < 0.5 && inView(p)) p.stillT = (p.stillT || 0) + dt; else p.stillT = 0;
      if (p.stillT > 1.5 && !(p.nudgeT > 0)) { p.nudgeT = 2.6; const a = R() * TAU; p.nudge = [p.x + Math.sin(a) * 9, p.z + Math.cos(a) * 9]; p.stillT = 0; }
      if (p.nudgeT > 0) { p.nudgeT -= dt; steer(p, p.nudge[0], p.nudge[1], 4.2, dt); moveFace(p, dt, 5); return; }
    }
    if (own === p) {
      const gzT = goalZ(1 - p.team), dG = Math.hypot(p.x, p.z - gzT);
      let tx = p.x * 0.9, tz = p.z + f * 10;
      if (dG < 32) tx = p.x * 0.55;
      if (dG < 16) { tx = 0; tz = gzT; }
      let pr = null, pd = 6; for (const o of teams[1 - p.team]) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < pd) { pd = d; pr = o; } }
      if (pr) tx += (p.x - pr.x >= 0 ? 1 : -1) * (6 - pd) * 1.4;
      if (p.stun > 0) { steer(p, p.x, p.z, 0.5, dt); p.leanSet = -0.35; return; }
      steer(p, tx, tz, p.speedMax * 0.78, dt); moveFace(p, dt);
      return;
    }
    if (ball.passTo === p.i && !own) {
      const tgt = ball.land ? [ball.land.x, ball.land.z] : [ball.x + ball.vx * 0.55, ball.z + ball.vz * 0.55];
      steer(p, tgt[0], tgt[1], p.speedMax, dt); face(p, ball.x, ball.z, dt, 5); return;
    }
    if (own && own.team === p.team) { // support: make a run
      p.runT -= dt;
      if (p.runT <= 0 || !p.run) {
        p.runT = 2.2 + R() * 2.4; const sh = SHAPE[p.role];
        const ahead = p.role >= 9 ? 12 + R() * 8 : p.role >= 5 ? 4 + R() * 9 : -(12 + R() * 7);
        p.run = [clamp(sh[0] * WW * 0.85 + (R() - 0.5) * 9, -WW + 2, WW - 2), clamp(own.z + f * ahead, -LL + 3, LL - 3)];
      }
      steer(p, p.run[0], p.run[1], Math.hypot(p.run[0] - p.x, p.run[1] - p.z) > 7 ? p.speedMax * 0.9 : 3.2, dt); moveFace(p, dt); return;
    }
    if (own) { // the other side has it
      if (PR[p.team] === p.i) { steer(p, own.x + own.vx * 0.35, own.z + own.vz * 0.35, p.speedMax * 0.95, dt); face(p, own.x, own.z, dt, 7); return; }
      if (CV[p.team] === p.i) { const gx = 0, gz = goalZ(p.team); const k = 6 / Math.max(1, Math.hypot(gx - own.x, gz - own.z)); steer(p, own.x + (gx - own.x) * k, own.z + (gz - own.z) * k, p.speedMax * 0.85, dt); face(p, own.x, own.z, dt, 6); return; }
    } else if (CH[p.team] === p.i) { // a loose ball: the nearest goes for it
      steer(p, ball.x + ball.vx * 0.5, ball.z + ball.vz * 0.5, p.speedMax, dt); face(p, ball.x, ball.z, dt, 6); return;
    }
    home(p); let hx = KO[0], hz = KO[1];
    // nobody stands about in the view of the heads: in the camera's half of the pitch they keep drifting round their spot
    if (inView(p)) { hx += Math.sin(S.t * 0.45 + p.wander) * 6; hz += Math.cos(S.t * 0.37 + p.wander * 1.3) * 6; keepOut(hx, hz, SOFT - 1); hx = KO[0]; hz = KO[1]; }
    const far = Math.hypot(hx - p.x, hz - p.z);
    steer(p, hx, hz, far > 6 ? p.speedMax * 0.85 : 2.6 * p.jog, dt); moveFace(p, dt, 5);
  }
  const inView = (p) => { const r = Math.hypot(p.x, p.z); return r < 48 && Math.abs(wrap(Math.atan2(p.x, -p.z) - camAz)) < 0.95; };
  function moveRef(p, dt) {
    const rf = S.ref;
    if (rf.mode === 'card') {
      rf.t += dt; const [tx, tz] = rf.target, d = Math.hypot(tx - p.x, tz - p.z);
      if (d > 0.6 && rf.t < 7) { steer(p, tx, tz, 7.2, dt); face(p, tx, tz, dt); p.pose = 0; }
      else { p.vx *= 0.8; p.vz *= 0.8; face(p, 0, 0, dt, 6); p.pose = 2; if (!rf.whistle) { rf.whistle = true; rf.shown = S.t; } if (S.t - rf.shown > 2.6 || rf.t > 9) { rf.mode = 'follow'; p.pose = 0; } }
      return;
    }
    p.pose = 0;
    // the referee keeps ten metres off the table and never stops: he circles the ball at a distance
    let tx, tz;
    if (S.phase !== 'play') { tx = KS[0] + 14; tz = KS[1] - 12; }
    else { const a = S.t * 0.35; tx = ball.x + Math.sin(a) * 10; tz = ball.z - fwd(ball.lastTeam) * 6 + Math.cos(a) * 6; }
    const rr = Math.hypot(tx, tz); if (rr < 11) { const k = 11 / Math.max(rr, 0.01); tx = rr < 0.01 ? 11 : tx * k; tz *= k; }
    // (the fixes round, 21 Dec) and out of the sight line, like the footballers' spots (home), to 48 m (as far as the heads' view reaches).
    // He keeps to his own side of it: a spot in the cone goes to his side's edge, and a spot on the other side is reached round the back
    // of the table (behind the viewer), never through it (steer() pins anyone crossing to the cone's edge: that's where he stood, behind a head,
    // 58% of the time at two seats).
    { const rt = Math.hypot(tx, tz), at = wrap(Math.atan2(tx, -tz) - camAz), ap = wrap(Math.atan2(p.x, -p.z) - camAz), sp = ap >= 0 ? 1 : -1;
      let sa = null, r2 = rt;
      if (rt < 48 && Math.cos(at) > 0 && Math.abs(at) < CONE) sa = camAz + sp * CONE;
      // a spot on the other side, in front or behind: round the back on his own side (a straight run there crossed the strip close to the
      // table, 6 m behind a head), then straight behind the viewer, where his side changes, then to it
      else if ((at >= 0 ? 1 : -1) !== sp) { sa = camAz + sp * (Math.cos(ap) > -0.3 ? 2.3 : 3.1); r2 = Math.max(12, Math.min(rt, 20)); }
      if (sa != null) { tx = Math.sin(sa) * r2; tz = -Math.cos(sa) * r2; }
      // and clear of every head as the viewer sees it (at six seats the side heads sit at the cone's edge: he stood behind one 22% of the
      // time there): a spot behind a head moves out past it, away from the view's middle, at the same distance from the eye
      for (let pass = 0; pass < 2; pass++) for (const h of EYE.heads) {
        const dx = tx - EYE.cx, dz = tz - EYE.cz, d = Math.hypot(dx, dz); if (d < 2) continue;
        const ta = Math.atan2(dx, dz), m = h.half + Math.atan(0.45 / d), off = wrap(ta - h.az);
        if (Math.abs(off) >= m) continue;
        const out = Math.sign(wrap(h.az - EYE.mid)) || sp, na = h.az + out * m;
        tx = EYE.cx + Math.sin(na) * d; tz = EYE.cz + Math.cos(na) * d;
      } }
    steer(p, tx, tz, 5.2, dt); moveFace(p, dt, 4);
  }

  // the referee's red card: run to the table, behind the one eating, and show it
  const api = {
    mesh, ball, players, S, uniforms,
    setView(a) { camAz = a; },
    setEye(cx, cz, mid, heads) { EYE.cx = cx; EYE.cz = cz; EYE.mid = mid; EYE.heads = heads; },   // (the fixes round: the referee keeps clear of the heads)
    get camAz() { return camAz; },
    onMatch(fn) { S.listeners.push(fn); return () => { const i = S.listeners.indexOf(fn); if (i >= 0) S.listeners.splice(i, 1); }; },
    forceGoal(sec = 0) { S.forceAt = S.t + sec; },
    stare(n = 4, dur = 2.4) {
      const order = players.filter((p) => p.team < 2 && p.role > 0).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
      order.slice(0, n).forEach((p, k) => {
        if (Math.hypot(p.x, p.z) >= 34) return;
        const th = (0.7 + R() * 0.95) * p.side, d = 9 + R() * 8;
        p.spot = [Math.sin(th) * d, -Math.cos(th) * d];
        p.stare = dur + k * 0.3 + R() * 0.6 + d / 6;
        p.stPose = [1, 4, 5, 6, 0][Math.floor(R() * 5)];
      });
    },
    redCard(angle) {
      const rr = HARD + 0.6;
      S.ref.mode = 'card'; S.ref.t = 0; S.ref.target = [Math.sin(angle) * rr, Math.cos(angle) * rr]; S.ref.whistle = false;
    },
    celebrate(team) { for (const p of players) if (p.team === team && p.role > 0) p.celebrate = 3; },
    update(dt) {
      const n = Math.max(1, Math.ceil(dt / (1 / 30)));
      for (let i = 0; i < n; i++) tick(dt / n);
      // write the instances
      for (const p of players) {
        const sp = Math.hypot(p.vx, p.vz);
        if (p.team < 2 && p.pose === 0 && sp < 0.7) {
          p.idleT -= dt; if (p.idleT <= 0) { p.idleT = 3 + R() * 6; const u = R(); p.idlePose = u < 0.28 ? 0 : u < 0.5 ? 1 : u < 0.68 ? 4 : u < 0.84 ? 6 : 5; }
          p.pose = p.idlePose;
        }
        if (p.team === 2 && p.pose === 0 && sp < 0.7) { p.idleT -= dt; if (p.idleT <= 0) { p.idleT = 3 + R() * 5; p.idlePose = R() < 0.5 ? 1 : 0; } p.pose = p.idlePose; }
        // the head follows the ball
        const rel = wrap(Math.atan2(ball.x - p.x, ball.z - p.z) - p.yaw);
        p.lookTo = p.stare > 0 ? 0 : clamp(rel, -0.9, 0.9) * (sp > 3 ? 0.5 : 0.9);
        p.look += (p.lookTo - p.look) * Math.min(1, dt * 5);
        const A = ARMS[p.pose] || ARMS[0], mir = p.side;
        const tl = mir > 0 ? A[0] : A[1], tr = mir > 0 ? A[1] : A[0];
        const k6 = Math.min(1, dt * 7);
        p.arm[0] += (tl[0] - p.arm[0]) * k6; p.arm[1] += (tl[1] - p.arm[1]) * k6; p.arm[2] += (tr[0] - p.arm[2]) * k6; p.arm[3] += (tr[1] - p.arm[3]) * k6;
        p.pw += ((p.pose === 0 ? 0 : 1) - p.pw) * k6;
        const wantLean = p.leanSet != null ? p.leanSet : p.pose === 6 ? 0.55 : clamp(sp / 7, 0, 1) * 0.22;
        p.amp += (clamp(sp / 6.5, 0, 1) - p.amp) * Math.min(1, dt * 6);
        p.ph += dt * (2.2 + sp * 1.55) * p.stride;
        p.lean += (wantLean - p.lean) * Math.min(1, dt * 5);
        p.roll += (p.rollT - p.roll) * Math.min(1, dt * (p.rollK || 7)); p.yoff = (p.yoff || 0) + ((p.yoffT || 0) - (p.yoff || 0)) * Math.min(1, dt * 9);
        const jump = p.pose === 3 && p.role > 0 ? Math.abs(Math.sin(S.t * 7 + p.i)) * 0.25 : 0;
        iPos.setXYZW(p.i, p.x, jump + p.yoff, p.z, p.yaw);
        iA.setXYZW(p.i, p.ph, p.amp, p.pose === 2 ? 2 : 0, p.lean);
        iB.setXYZW(p.i, p.kick, p.roll, p.look, Math.sin(S.t * 0.9 + p.sway) * 0.035 * (1 - clamp(sp / 3, 0, 1)));
        iC.setXYZW(p.i, p.arm[0], p.arm[1], p.arm[2], p.arm[3]);
        p.slK = (p.slK || 0) + ((p.sl || 0) - (p.slK || 0)) * Math.min(1, dt * 12);
        iD.setXYZW(p.i, p.pw, p.slK, 0, 0);
      }
      iPos.needsUpdate = iA.needsUpdate = iB.needsUpdate = iC.needsUpdate = iD.needsUpdate = true;
      ballMesh.position.set(ball.x, ball.y, ball.z);
      const bsp = Math.hypot(ball.vx, ball.vz);
      if (bsp > 0.05) ballMesh.rotateOnWorldAxis(ball.spinAxis, (bsp * dt) / BALL_R);
      let k = 0;
      const M = _m, Q = _q, Sc = _s, Pp = _p;
      const put = (x, z, h, w) => {
        for (const t of tAng) {
          const dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz), len = h * (d / (t.h + 4)) * 1.1 + 0.4;
          Q.setFromAxisAngle(_up, Math.atan2(dx, dz)); Sc.set(w, 1, len); Pp.set(x - (dx / d) * 0.15, 0.04, z - (dz / d) * 0.15);
          M.compose(Pp, Q, Sc); shadows.setMatrixAt(k++, M);
        }
      };
      for (const p of players) put(p.x, p.z, 2.0, 0.7);
      put(ball.x, ball.z, Math.max(0.3, ball.y * 0.4), 0.35 / (1 + ball.y * 0.3));
      shadows.instanceMatrix.needsUpdate = true;
    },
  };
  // a starting line-up in shape, the kick-off beside the table
  for (const p of players) {
    if (p.team === 2) { p.x = 12; p.z = -6; continue; }
    ball.x = KS[0]; ball.z = KS[1]; home(p); p.x = KO[0] + (R() - 0.5) * 3; p.z = KO[1] + (R() - 0.5) * 3; p.yaw = p.team === 0 ? 0 : PI;
  }
  startKickoff();
  return api;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
