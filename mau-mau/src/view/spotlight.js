// The turn light: a translucent golden pillar of light round whoever plays (the owner, 17 Dec 18:18, with a picture of a person
// standing in a glowing column: "it should be a generic fucking circle around person like this maybe a bit toned down").
// Our own shader: an open cylinder, additive, from the floor up past the head, a soft bright base, faint streaks drifting upward,
// brighter at the silhouette edge so it reads as a column and stays thin where you look through it (face and cards stay readable).
//  - two meshes (one fading out, one fading up: about 0.4 s when the turn passes), no real light, no shadow
//  - his own turn: a curtain of the same light rising from his edge of the table, brightest at the bottom of the picture
//  - the others get a small dim so the lit one stands out
// Who it is on is a pure function of the snapshot (focusOf), so every screen of an online table agrees.
// buildSpotlight(view, scene) -> { update(dt), seat(), dispose() }

import * as THREE from 'three';
import { TABLE_R, CLOTH_TOP } from './rig.js';
import { SHARED } from './gfx.js';

const PI = Math.PI, TAU = PI * 2;
const wrap = (a) => ((a + PI) % TAU + TAU) % TAU - PI;
const mix = (a, b, t) => a + (b - a) * t;

export const SPOT = {
  radius: 0.52, height: 2.2,   // the pillar round a person (metres)
  strength: 0.85,              // overall (toned down: face and cards stay clear)
  rate: 9,                     // fade rate (1/s): about 0.4 s to change over
  dim: 0.88,                   // the others' brightness (multiplier on the finished pixel)
  self: { r: 0.9, h: 0.6, arc: 1.0, strength: 0.7 }, // his own turn: the curtain's radius round the table's centre, height, half-width (rad), strength
  col: [1.0, 0.76, 0.28],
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


const VERT = `varying vec3 vL; varying vec3 vN; varying vec3 vW;
void main(){ vL = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `uniform float uI, uT, uH, uBase, uArc, uDir, uK; uniform vec3 uCol; varying vec3 vL; varying vec3 vN; varying vec3 vW;
float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
void main(){
  float a = atan(vL.x, vL.z);
  float y = vL.y * uH;                               // metres up the pillar
  float arc = 1.0 - smoothstep(uArc * 0.55, uArc, abs(mod(a - uDir + 3.14159265, 6.2831853) - 3.14159265));
  float N = 16.0, cell = floor((a + 3.14159265) / 6.2831853 * N), h = hash(cell);
  float col = 1.0 - smoothstep(0.1, 0.42, abs(fract((a + 3.14159265) / 6.2831853 * N) - 0.5));
  float s = smoothstep(0.55, 1.0, sin(6.2831853 * (y * 0.55 - uT * (0.14 + 0.1 * h) + h * 7.0)) * 0.5 + 0.5) * col * (0.4 + 0.6 * h);
  vec3 V = normalize(cameraPosition - vW);
  float edge = pow(1.0 - abs(dot(normalize(vec3(vN.x, 0.0, vN.z)), V)), 1.6);   // thicker light at the silhouette: a column
  float up = (1.0 - smoothstep(0.55, 1.0, vL.y)) * smoothstep(0.0, 0.04, vL.y);  // fades out at the top
  float base = exp(-y * 2.6) * 0.9;                                              // the soft bright base
  // the wall between him and whoever looks keeps to its rim and foot: it lay over his face and cards like milk (22 Dec); the far wall, behind him, carries the light
  float v = (gl_FrontFacing ? 0.03 + 0.4 * edge * edge * edge + 0.1 * s + base * 0.2 : 0.3 + 0.55 * edge + 0.6 * s + base) * up * arc;
  gl_FragColor = vec4(uCol * v * uI * uK, 1.0);
}`;

export function buildSpotlight(view, scene) {
  const S = SPOT;
  const geo = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true); geo.translate(0, 0.5, 0);
  const mk = () => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uI: { value: 0 }, uT: { value: 0 }, uH: { value: 1 }, uBase: { value: 0 }, uArc: { value: PI }, uDir: { value: 0 }, uK: { value: 1 }, uCol: { value: new THREE.Color(...S.col) } },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; scene.add(m);
    return { m, mat, seat: -1, I: 0 };
  };
  const P = [mk(), mk()];
  const st = { seat: -1, I: 0, T: 0, resc: 0 };
  const angleOf = (seat) => { const a = view.actors[seat]; return seat === view.you || !a ? view.camYaw : a.angle; };
  const radiusOf = (seat) => { const a = view.actors[seat]; return seat === view.you || !a ? (view.eye ? Math.hypot(view.eye.x, view.eye.z) : 1.25) : a.B.seatR; };
  // the others a little down: a multiplier on the finished pixel, one uniform per person (not the faces' shared feature material)
  const U = {}, patched = new WeakSet();
  function patch(seat) {
    const p = view.persons[seat]; if (!p) return;
    const u = U[seat] || (U[seat] = { value: 1 });
    for (const o of p.all) o && o.traverse && o.traverse((m) => {
      const mt = m.material; if (!mt || m.isSprite || SHARED.has(mt) || patched.has(mt) || !mt.isMeshLambertMaterial) return;
      patched.add(mt);
      const key = mt.customProgramCacheKey, prev = mt.onBeforeCompile;
      mt.onBeforeCompile = function (sh, r) { prev.call(this, sh, r); sh.uniforms.uSpotK = u; sh.fragmentShader = 'uniform float uSpotK;\n' + sh.fragmentShader.replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\n  gl_FragColor.rgb *= uSpotK;'); };
      mt.customProgramCacheKey = () => key.call(mt) + '|mm-spotk';
      mt.needsUpdate = true;
    });
  }
  const level = (seat, k) => { if (!U[seat]) patch(seat); if (U[seat]) U[seat].value = k; };
  for (let i = 0; i < view.persons.length; i++) if (view.persons[i]) patch(i);

  function place(p) {
    const seat = p.seat, you = seat === view.you;
    p.m.visible = true;
    p.mat.uniforms.uT.value = st.T;
    if (you) { p.m.visible = false; return; } // his own turn has no light of its own (his 19:20: "i dont like how the light looks when its my turn"); TVOJ RED and the yellow glow at his edge say it
    if (false) {
      const cy = view.camYaw || 0;
      p.m.position.set(0, CLOTH_TOP, 0); p.m.scale.set(S.self.r, S.self.h, S.self.r);
      p.mat.uniforms.uH.value = S.self.h; p.mat.uniforms.uArc.value = S.self.arc; p.mat.uniforms.uDir.value = cy; p.mat.uniforms.uK.value = S.self.strength;
    } else {
      const a = angleOf(seat), r = radiusOf(seat) + 0.12;
      p.m.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); p.m.scale.set(S.radius, S.height, S.radius);
      p.mat.uniforms.uH.value = S.height; p.mat.uniforms.uArc.value = PI * 2; p.mat.uniforms.uDir.value = 0; p.mat.uniforms.uK.value = S.strength;
    }
  }

  function update(dt) {
    st.T += dt;
    st.resc -= dt; if (st.resc <= 0) { st.resc = 0.5; for (let i = 0; i < view.persons.length; i++) if (view.persons[i]) patch(i); }
    const s = view.snap, f = focusOf(s, st.seat);
    if (f >= 0) st.seat = f;
    // the pillar for the focus: reuse the one already on it, else the one with the least light (the other keeps fading out)
    if (f >= 0 && !P.some((p) => p.seat === f)) { const p = P[0].I <= P[1].I ? P[0] : P[1]; p.seat = f; }
    const k = 1 - Math.exp(-dt * S.rate);
    let any = false;
    for (const p of P) {
      p.I += ((p.seat === f && f >= 0 ? 1 : 0) - p.I) * k;
      if (p.I < 0.004 && p.seat !== f) { p.seat = -1; p.m.visible = false; p.I = 0; continue; }
      if (p.seat < 0) continue;
      place(p); p.mat.uniforms.uI.value = p.I; any = true;
    }
    st.I = Math.max(P[0].I, P[1].I);
    for (const q of (s && s.seats) || []) {
      const seat = q.seat; if (seat === view.you || !view.persons[seat]) continue;
      const lit = P.reduce((m, p) => (p.seat === seat ? Math.max(m, p.I) : m), 0);
      level(seat, mix(S.dim, 1, lit) * 1 + 0 * (any ? 0 : 0) + (any ? 0 : 1 - S.dim) * (1 - st.I));
    }
  }
  function dispose() {
    for (const p of P) { scene.remove(p.m); p.mat.dispose(); }
    geo.dispose();
    for (const k in U) U[k].value = 1;
  }
  return { update, dispose, seat: () => (st.I > 0.05 ? st.seat : -1), state: st, meshes: P.map((p) => p.m), level: (seat) => (U[seat] ? U[seat].value : 1) };
}
