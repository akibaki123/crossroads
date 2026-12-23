// The turn light: whoever plays stands in a column of golden light (the owner, 17 Dec 18:18, with a picture of a person standing in a glowing
// column with rising streaks: "it should be a generic fucking circle around person like this maybe a bit toned down").
// (round 3, 22 Dec: it was an open cylinder, and its far wall read as a yellow slab with two straight hard sides, a yellow box on SOBA's rug.) Now it is
// light, not a thing: nothing in it has an edge.
//  - behind him a soft glow as wide as his shoulders, brightest right behind his head and chest, thinning out sideways and upward, with fine streaks
//    and sparks rising in it. It stands behind his back, so his face, his cards and the pile have nothing in front of them
//  - round his chair a pool on the ground with a soft bright ring
//  - he is lit by it: a warm rim on hair, shoulders and arms (a term in his own materials), the others a little down
//  - when the turn passes it is ONE light that runs round behind the chairs to the next player, low and stretched on the way, and rises again behind him
//  - his own turn has no light of its own (his 17 Dec 19:20): it runs to his edge and goes out
// One mesh, one draw, no real light, no shadow.
// Who it is on is a pure function of the snapshot (focusOf), so every screen of an online table agrees.
// buildSpotlight(view, scene) -> { update(dt), seat(), dispose() }

import * as THREE from 'three';
import { SHARED } from './gfx.js';

const PI = Math.PI, TAU = PI * 2;
const wrap = (a) => ((a + PI) % TAU + TAU) % TAU - PI;
const mix = (a, b, t) => a + (b - a) * t;

export const SPOT = {
  sigma: 0.42, height: 2.35,    // the glow behind a person: how wide it is (the soft half width, metres), where it has gone
  strength: 1.2,               // overall
  pool: 0.78,                  // the ring on the ground under him: its radius (metres)
  move: 0.5,                   // seconds from one player to the next
  dim: 0.76,                   // the others' brightness (multiplier on the finished pixel)
  rim: 1.5,                    // the warm edge on him
  col: [1.0, 0.72, 0.25],
};

// who the spot is on: the player on turn, always, even while someone else draws a penalty (his 17 Dec 23:59: "highlight should be on person
// playing not on person drawing"); the cut: the cutter; between: where it was
export function focusOf(s, prev = -1) {
  if (!s || !s.seats || !s.seats.length) return -1;
  const ph = s.phase;
  if (ph === 'cut') return s.cutter >= 0 ? s.cutter : prev;
  if (ph === 'deal') return prev;
  if (ph !== 'play') return -1;
  const n = s.seats.length, dir = s.dir || 1, turn = s.turn;
  return turn >= 0 ? turn : prev;
}


// two quads in one mesh (aP: 0 the glow, turned to the eye about the vertical; 1 the pool, flat on the ground). vL: metres from his middle
const VERT = `attribute float aP; uniform vec3 uAt; uniform vec2 uSide, uBack; uniform float uS, uH, uR; varying vec3 vL; varying float vP;
void main(){ vP = aP; vec3 w;
  if (aP < 0.5) { vL = vec3(position.x * uS * 3.0, position.y * uH, 0.0); w = vec3(uAt.x + uSide.x * vL.x + uBack.x, vL.y, uAt.z + uSide.y * vL.x + uBack.y); }
  else { vL = vec3(position.x * uR * 2.0, 0.0, (position.y * 2.0 - 1.0) * uR * 2.0); w = vec3(uAt.x + vL.x, 0.021, uAt.z + vL.z); }
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`;
const FRAG = `uniform float uI, uT, uH, uS, uR, uUp; uniform vec3 uCol; varying vec3 vL; varying float vP;
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float strand(float x, float n, float t){   // soft upright strands that drift past each other: a column of light, never the same twice, no edge anywhere
  float c = x * n + 0.35 * sin(t * 0.31 + x * 3.0), i = floor(c), f = c - i; f = f * f * (3.0 - 2.0 * f);
  return mix(h1(i + n), h1(i + 1.0 + n), f); }
void main(){
  float v, white = 0.0;
  if (vP < 0.5) {
    float x = vL.x / uS, y = vL.y / uH, g = exp(-0.5 * x * x) * smoothstep(3.0, 1.9, abs(x));       // sideways: a soft bell that has ended well inside its quad
    float up = smoothstep(1.0, 0.42, y / max(uUp, 0.05)) * smoothstep(0.0, 0.12, y);
    float st = strand(vL.x, 9.0, uT) * 0.6 + strand(vL.x + 4.0, 23.0, uT * 1.7) * 0.4;
    // rising streaks: short bright dashes, each in a lane of its own, soft at both ends
    float ln = vL.x * 15.0, li = floor(ln), r = h1(li + 7.0), lane = 1.0 - smoothstep(0.03 + 0.1 * r, 0.32, abs(fract(ln) - 0.5));
    float q = fract(vL.y * (0.55 + 0.4 * r) - uT * (0.22 + 0.2 * r) + r * 9.0), dash = smoothstep(0.0, 0.3, q) * smoothstep(0.42, 0.32, q) * step(0.35, r);
    v = g * up * (0.34 + 0.42 * st) + g * up * lane * dash * 0.5;
    white = g * up * (0.25 * st + lane * dash * 0.7);
  } else {
    float d = length(vL.xz) / uR, a = atan(vL.x, vL.z);
    float ring = exp(-pow((d - 1.0) / 0.13, 2.0)), fill = exp(-d * d * 1.1) * 0.5, w = 0.8 + 0.2 * sin(a * 7.0 + uT * 0.9) * sin(a * 3.0 - uT * 0.6);
    v = (ring * 0.62 * w + fill) * smoothstep(2.0, 1.35, d); white = ring * 0.25 * w;
  }
  v = clamp(v * uI, 0.0, 1.0);
  // over the green grass plain added gold goes lime: half of it covers, half of it adds
  gl_FragColor = vec4((uCol + vec3(0.0, 0.16, 0.3) * white) * v, v * 0.55);
}`;
// what the light does to him: hair, shoulders and arms edged in gold from behind and above (his face, turned to the table, keeps its own light)
const RIM_PARS = 'uniform float uSpotK, uSpotL;\n';
const RIM = `
  { float sv = 1.0 - saturate(dot(normalize(vViewPosition), normal)); vec3 sn = inverseTransformDirection(normal, viewMatrix);
    float se = sv * sv * sv * (0.3 + 0.7 * smoothstep(-0.3, 0.6, sn.y)) + 0.03 * saturate(sn.y); se *= smoothstep(0.45, 0.8, cameraPosition.y - dot(viewMatrix[1].xyz, vViewPosition));
    outgoingLight += vec3(1.0, 0.66, 0.22) * (se * uSpotL) * (0.32 + diffuseColor.rgb); }
`;

export function buildSpotlight(view, scene) {
  const S = SPOT;
  const geo = new THREE.BufferGeometry(); { const p = [], k = []; for (const a of [0, 1]) for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { p.push(x, y, 0); k.push(a); } geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('aP', new THREE.Float32BufferAttribute(k, 1)); }
  const U = { uI: { value: 0 }, uT: { value: 0 }, uH: { value: S.height }, uS: { value: S.sigma }, uR: { value: S.pool }, uUp: { value: 1 }, uAt: { value: new THREE.Vector3() }, uSide: { value: new THREE.Vector2(1, 0) }, uBack: { value: new THREE.Vector2() }, uCol: { value: new THREE.Color(...S.col) } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'turn light'; mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false; scene.add(mesh);
  const st = { seat: -1, I: 0, T: 0, resc: 0, a: 0, r: 1.2, from: null, m: 1 };
  const angleOf = (seat) => { const a = view.actors[seat]; return seat === view.you || !a ? view.camYaw : a.angle; };
  const radiusOf = (seat) => { const a = view.actors[seat]; return seat === view.you || !a ? (view.eye ? Math.hypot(view.eye.x, view.eye.z) : 1.25) : a.B.seatR; };
  // on his own materials: how bright he is (uSpotK) and how much of the light is on him (uSpotL); two uniforms per person (not the faces' shared
  // feature material)
  const P = {}, patched = new WeakSet();
  function patch(seat) {
    const p = view.persons[seat]; if (!p) return;
    const u = P[seat] || (P[seat] = { k: { value: 1 }, l: { value: 0 } });
    for (const o of p.all) o && o.traverse && o.traverse((m) => {
      const mt = m.material; if (!mt || m.isSprite || SHARED.has(mt) || patched.has(mt) || !mt.isMeshLambertMaterial) return;
      patched.add(mt);
      const key = mt.customProgramCacheKey, prev = mt.onBeforeCompile;
      mt.onBeforeCompile = function (sh, r) { prev.call(this, sh, r); sh.uniforms.uSpotK = u.k; sh.uniforms.uSpotL = u.l; sh.fragmentShader = RIM_PARS + sh.fragmentShader.replace('#include <opaque_fragment>', RIM + '#include <opaque_fragment>').replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\n  gl_FragColor.rgb *= uSpotK;'); };
      mt.customProgramCacheKey = () => key.call(mt) + '|mm-spotk';
      mt.needsUpdate = true;
    });
  }
  const level = (seat, k, l) => { if (!P[seat]) patch(seat); if (P[seat]) { P[seat].k.value = k; P[seat].l.value = l; } };
  for (let i = 0; i < view.persons.length; i++) if (view.persons[i]) patch(i);
  const LIT = [];   // how much of the light is on each seat, eased

  function update(dt) {
    st.T += dt; U.uT.value = st.T % 1000;
    st.resc -= dt; if (st.resc <= 0) { st.resc = 0.5; for (let i = 0; i < view.persons.length; i++) if (view.persons[i]) patch(i); }
    const s = view.snap, f = focusOf(s, st.seat);
    if (f >= 0 && f !== st.seat) {
      // off to the next one: from where it is now, the way play goes round (seats' angles go down from s to s+1)
      if (st.seat < 0 || st.I < 0.05) { st.from = null; st.m = 1; } else {
        const d = wrap(angleOf(f) - st.a), dir = s && s.dir ? -s.dir : 0; let way = d;
        if (dir && Math.sign(d) !== dir && Math.abs(d) > PI * 0.55) way = d + dir * TAU;   // (nearly across: let it run the way the chevrons run)
        st.from = { a: st.a, r: st.r, d: way }; st.m = 0;
      }
      st.seat = f;
    }
    const on = f >= 0 ? 1 : 0;
    st.I += (on - st.I) * (1 - Math.exp(-dt * 9)); if (st.I < 0.004 && !on) st.I = 0;
    st.m = Math.min(1, st.m + dt / S.move);
    let you = 0, arrive = 1;
    if (st.seat >= 0) {
      const a1 = angleOf(st.seat), r1 = radiusOf(st.seat) + (st.seat === view.you ? 0 : 0.1);
      if (st.from && st.m < 1) { const e = st.m * st.m * (3 - 2 * st.m); st.a = st.from.a + st.from.d * e; st.r = mix(st.from.r, r1, e); arrive = e; } else { st.a = a1; st.r = r1; st.from = null; }
      // (none on his own turn, and none in his face when it runs past behind his eye)
      you = 1 - THREE.MathUtils.smoothstep(Math.abs(wrap(st.a - (view.camYaw || 0))), 0.35, 0.95); if (st.seat === view.you) you = Math.max(you, THREE.MathUtils.smoothstep(st.m, 0.5, 1));
    }
    const run = Math.sin(PI * (st.m < 1 ? st.m : 1)), I = st.I * (1 - you);   // (run: 0 standing, 1 half way)
    mesh.visible = I > 0.004;
    if (mesh.visible) {
      const sx = Math.sin(st.a), sz = Math.cos(st.a), x = sx * st.r, z = sz * st.r, ex = view.eye ? view.eye.x : 0, ez = view.eye ? view.eye.z : 0, dl = Math.hypot(x - ex, z - ez) || 1, dx = (x - ex) / dl, dz = (z - ez) / dl;
      U.uAt.value.set(x, 0, z); U.uSide.value.set(-dz, dx); U.uBack.value.set(dx * 0.3, dz * 0.3);
      const far = THREE.MathUtils.smoothstep(dl, 1.5, 2.6);   // (across the table he is small and stands between two others: more of it)
      U.uI.value = I * S.strength * (1 + (s && s.seats && s.seats.length > 4 ? 0.5 : 0.1) * far); U.uUp.value = 1 - 0.55 * run; U.uH.value = mix(S.height, 1.95, far);   // (and it ends under the big screen, which hangs right over those heads)
      U.uS.value = S.sigma * (1 + 0.7 * run);
    }
    for (const q of (s && s.seats) || []) {
      const seat = q.seat; if (seat === view.you || !view.persons[seat]) continue;
      const near = seat === st.seat ? (st.from ? THREE.MathUtils.smoothstep(arrive, 0.55, 1) : 1) : 0, want = near * on;
      LIT[seat] = (LIT[seat] || 0) + (want - (LIT[seat] || 0)) * (1 - Math.exp(-dt * 14));
      level(seat, mix(mix(1, S.dim, st.I), 1, LIT[seat]), LIT[seat] * S.rim);
    }
  }
  function dispose() {
    scene.remove(mesh); mat.dispose(); geo.dispose();
    for (const k in P) { P[k].k.value = 1; P[k].l.value = 0; }
  }
  return { update, dispose, seat: () => (st.I > 0.05 ? st.seat : -1), state: st, meshes: [mesh], level: (seat) => (P[seat] ? P[seat].k.value : 1) };
}
