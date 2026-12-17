// The follow spot: a fake of a concert spotlight from the stadium's roof, on whoever plays (the owner, 17 Dec 16:07: "we need a
// spotlight for whoevers turn it is now on top of this yellow light and shit ... a better highlight of who plays basically").
//
//  - ONE lamp on the far roof (the real roof lamps are about 66 m behind the table, 25 m up), so every beam is the same lamp
//    swinging: a soft additive shaft rises from the lit person up and away behind him, out of the top of the picture.
//  - a warm pool on the cloth at his edge (his part of the table, clipped at the rim) and a glow behind his head and shoulders
//  - the person on the spot is lifted (body, arms, hands, chair, face parts), the others sit a little down; the level follows the
//    spot's real place while it sweeps, so the light is seen to pass over people
//  - his own turn (no body): the pool at his edge, his hands and cards lifted (the overlay lights), the shaft's edge at the top
//  - no real light, no shadow map: three draw calls (beam, cloth pool, halo; turn.js had two of them already, the pool and the halo)
//
// Who it is on is a pure function of the snapshot (focusOf), so every screen of an online table agrees.
// buildSpotlight(view, scene) -> { update(dt), seat(), dispose() }

import * as THREE from 'three';
import { TABLE_R, CLOTH_TOP } from './rig.js';
import { spring, SHARED } from './gfx.js';

const PI = Math.PI, TAU = PI * 2;
const wrap = (a) => ((a + PI) % TAU + TAU) % TAU - PI;
const mix = (a, b, t) => a + (b - a) * t;
const gauss = (d, s) => Math.exp(-(d / s) * (d / s));

// the numbers (metres, radians); tuned on stills
export const SPOT = {
  dist: 64, high: 25,          // the lamp: behind the table from his seat, up (the far roof's lamps)
  sigLamp: 0.07, sigBase: 0.3, // the beam's soft radius (a gaussian: 1/e) at the lamp and at the player
  edge: 1.5,                   // 1 soft ... 3 a crisp column
  width: 2.6,                  // the beam's width, times those (tuned live)
  beam: 0.65,                 // beam strength
  ramp: [0.9, 1.5],           // the beam is nothing under the first height and full over the second (nothing in a face)
  clear: [0.2, 0.45],         // ...and nothing within this distance of the lit head
  near: [0.7, 2.4],            // ...and nothing near the camera
  sweep: 11,                   // the spring's rate (rad/s): about 0.4 s for a hop between two people
  lift: 1.03, dim: 0.66,       // a lit person's brightness, the others' (a multiplier on the finished pixel)
  sigma: 0.34,                 // how far (rad) from the spot a seat still counts as lit
  self: { r: 0.45, y: 1.0, lat: 14, ramp: [1.55, 2.5], overlay: 0.18 }, // his own turn: where the shaft stands, how far the lamp swings sideways, where the shaft starts (only the top of the picture), the lift of his hands
  pool: 0.9,                  // the cloth pool's strength
  halo: 0.5, haloSize: 1.7,    // the glow behind the lit person's head and shoulders
};

// who the spot is on: the player on turn; a penalty being drawn: the drawer; the cut: the cutter; between: where it was
export function focusOf(s, prev = -1) {
  if (!s || !s.seats || !s.seats.length) return -1;
  const ph = s.phase;
  if (ph === 'cut') return s.cutter >= 0 ? s.cutter : prev;
  if (ph === 'deal') return prev;
  if (ph !== 'play') return -1;
  const n = s.seats.length, dir = s.dir || 1, turn = s.turn;
  const owing = (seat) => { const q = s.seats[seat], o = q && q.owes; return !!(o && o.active && o.left > 0); };
  if (turn >= 0 && owing(turn)) return turn;
  if (prev >= 0 && owing(prev)) return prev;
  if (turn >= 0) for (let k = 1; k < n; k++) { const seat = (((turn + dir * k) % n) + n) % n; if (owing(seat)) return seat; }
  return turn >= 0 ? turn : prev;
}

function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,236,190,1)'); g.addColorStop(0.35, 'rgba(255,214,150,0.55)'); g.addColorStop(0.7, 'rgba(255,196,120,0.16)'); g.addColorStop(1, 'rgba(255,190,110,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildSpotlight(view, scene) {
  const S = SPOT;
  // ---- the beam: a shell round the shaft, additive; every pixel of it works out how much lit air its own ray crosses (the shaft is a
  // soft gaussian column, so the edges are soft and looking along it, as we do, it is brighter): exp(-(d/sigma)^2) / sin(angle)
  const beamMat = new THREE.ShaderMaterial({
    uniforms: {
      uI: { value: 0 }, uT: { value: 0 }, uPow: { value: 1 }, uCol: { value: new THREE.Color(0xffe8c0) },
      uA: { value: new THREE.Vector3() }, uU: { value: new THREE.Vector3(0, -1, 0) }, uL: { value: 60 }, uSig: { value: new THREE.Vector2(S.sigLamp, S.sigBase) },
      uRamp: { value: new THREE.Vector2(S.ramp[0], S.ramp[1]) }, uNear: { value: new THREE.Vector2(S.near[0], S.near[1]) },
      uClear: { value: new THREE.Vector3(0, 1.4, 0) }, uClearR: { value: new THREE.Vector2(S.clear[0], S.clear[1]) },
    },
    vertexShader: 'varying vec3 vWp; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWp = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `
      uniform float uI, uT, uL, uPow; uniform vec3 uCol, uA, uU, uClear; uniform vec2 uSig, uRamp, uNear, uClearR;
      varying vec3 vWp;
      void main(){
        vec3 O = cameraPosition, r = normalize(vWp - O), c = cross(r, uU);
        float sn = max(length(c), 0.03);
        float d = abs(dot(uA - O, c)) / sn;                       // how far this ray passes from the shaft's axis
        vec3 w0 = O - uA; float b = dot(r, uU), s = (dot(uU, w0) - b * dot(r, w0)) / (sn * sn); // where along the axis it passes closest
        float sg = mix(uSig.x, uSig.y, clamp(s / uL, 0.0, 1.0));
        float q = d / sg; float g = exp(-q * q * sqrt(q * q + 0.0001) * uPow) * (1.0 - smoothstep(uL, uL + 1.2, s)); // a flat bright core and a soft skirt
        vec3 Q = uA + uU * s;                                     // that point on the axis
        float hgt = smoothstep(uRamp.x, uRamp.y, Q.y);            // nothing at head height and under
        float nr = smoothstep(uNear.x, uNear.y, distance(O, Q));  // nothing near the camera
        float cl = smoothstep(uClearR.x, uClearR.y, length((Q - uClear) * vec3(1.0, 0.7, 1.0)));  // nothing in the lit face
        float lit = clamp(0.3 / sn, 0.35, 2.5);                   // looking along the shaft there is more lit air in the way
        float dust = 0.92 + 0.08 * sin(Q.y * 3.1 + Q.x * 1.7 - uT * 0.7);
        gl_FragColor = vec4(uCol * (g * lit * hgt * nr * cl * dust * uI), 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  const beamGeo = new THREE.CylinderGeometry(S.sigLamp * 2.6, S.sigBase * 2.6, 1, 20, 1, true); beamGeo.translate(0, -0.5, 0); // the shell: top at the lamp, pointing down
  const beam = new THREE.Mesh(beamGeo, beamMat); beam.frustumCulled = false; beam.renderOrder = 4; beam.visible = false; scene.add(beam);
  // ---- the pool on the cloth: his part of the table (an ellipse wider along the rim than across it, clipped at the cloth's edge)
  const poolMat = new THREE.ShaderMaterial({
    uniforms: { uI: { value: 0 }, uCol: { value: new THREE.Color(1.0, 0.8, 0.42) }, uR: { value: TABLE_R } },
    vertexShader: 'varying vec2 vUv; varying vec3 vWp; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vWp = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `
      uniform float uI, uR; uniform vec3 uCol; varying vec2 vUv; varying vec3 vWp;
      void main(){
        vec2 q = (vUv - 0.5) * 2.0; float d = dot(q, q);
        float a = exp(-d * 3.2) * (1.0 - smoothstep(0.85, 1.0, d));
        float rim = 1.0 - smoothstep(uR - 0.05, uR - 0.005, length(vWp.xz));
        gl_FragColor = vec4(uCol * a * rim * uI, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false,
  });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), poolMat); pool.position.y = CLOTH_TOP + 0.0015; pool.renderOrder = -4; pool.frustumCulled = false; pool.visible = false; scene.add(pool);
  // ---- a glow behind the lit person's head and shoulders: the light lands ON him (a rim of light round him, joining the beam to him)
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false })); halo.renderOrder = 3; halo.visible = false; scene.add(halo);

  const st = { seat: -1, ang: null, r: 1, I: 0, snap: false, T: 0, resc: 0, sp: { x: 0, v: 0 } };
  const angleOf = (seat) => { const a = view.actors[seat]; return seat === view.you || !a ? view.camYaw : a.angle; };
  const radiusOf = (seat) => { const a = view.actors[seat]; return seat === view.you || !a ? (view.eye ? Math.hypot(view.eye.x, view.eye.z) : 1.25) : a.B.seatR; };
  // the lit person: a brightness multiplier on the finished pixel (after tone mapping: the lights are so strong that a scalar on the
  // diffuse colour was lost in the tone curve) in every material of his: body, arms, hands, chair, the head's skin and eyes. One
  // uniform per person, shared by all his materials. Not the faces' feature material: it is one for everybody.
  const U = {}, patched = new WeakSet();
  function patch(seat) {
    const p = view.persons[seat]; if (!p) return;
    const u = U[seat] || (U[seat] = { value: 1 });
    for (const o of p.all) o && o.traverse && o.traverse((m) => {
      const mt = m.material; if (!mt || m.isSprite || SHARED.has(mt) || patched.has(mt) || !mt.isMeshLambertMaterial) return;
      patched.add(mt);
      const key = mt.customProgramCacheKey(), prev = mt.onBeforeCompile;
      mt.onBeforeCompile = function (sh, r) { prev.call(this, sh, r); sh.uniforms.uSpotK = u; sh.fragmentShader = 'uniform float uSpotK;\n' + sh.fragmentShader.replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\n  gl_FragColor.rgb *= uSpotK;'); };
      mt.customProgramCacheKey = () => key + '|mm-spotk';
      mt.needsUpdate = true;
    });
  }
  const level = (seat, k) => { if (!U[seat]) patch(seat); if (U[seat]) U[seat].value = k; };
  for (let i = 0; i < view.persons.length; i++) if (view.persons[i]) patch(i);
  const lights = view.lookFx && view.lookFx.parts, base = lights && lights.oHemi ? { h: lights.oHemi.intensity, k: lights.oKey.intensity } : null;
  const _S = new THREE.Vector3(), _T = new THREE.Vector3(), _d = new THREE.Vector3(), _dn = new THREE.Vector3(), _q = new THREE.Quaternion(), _down = new THREE.Vector3(0, -1, 0);

  function update(dt) {
    st.T += dt;
    st.resc -= dt; if (st.resc <= 0) { st.resc = 0.5; for (let i = 0; i < view.persons.length; i++) if (view.persons[i]) patch(i); } // a material added late gets the multiplier too
    const s = view.snap, f = focusOf(s, st.seat), shown = f >= 0;
    if (shown && f !== st.seat) { if (st.I < 0.04) st.snap = true; st.seat = f; }
    st.I += ((shown ? 1 : 0) - st.I) * (1 - Math.exp(-dt * (shown ? 6 : 4)));
    if (st.seat < 0 || (!shown && st.I < 0.004)) {
      if (beam.visible) { beam.visible = pool.visible = halo.visible = false; for (const k in U) U[k].value = 1; if (base) { lights.oHemi.intensity = base.h; lights.oKey.intensity = base.k; } }
      return;
    }
    const tA = angleOf(st.seat), tR = radiusOf(st.seat);
    if (st.ang == null || st.snap) { st.ang = tA; st.r = tR; st.sp.v = 0; st.snap = false; }
    else { st.sp.x = wrap(st.ang - tA); spring(st.sp, 0, S.sweep * S.sweep, 2 * S.sweep, dt); st.ang = tA + st.sp.x; st.r += (tR - st.r) * (1 - Math.exp(-dt * 10)); }
    const ya = st.ang, sx = Math.sin(ya), sz = Math.cos(ya), cy = view.camYaw || 0;
    const wSelf = gauss(wrap(ya - cy), S.sigma); // how much the spot is on his own seat
    const I = st.I;
    // the lamp: far across from his seat, up; swings sideways while the spot is on him (so his own shaft leaves by the top corner, never over the pile)
    const fx = -Math.sin(cy), fz = -Math.cos(cy), rx = Math.cos(cy), rz = -Math.sin(cy), lat = S.self.lat * wSelf;
    _S.set(fx * S.dist + rx * lat, S.high, fz * S.dist + rz * lat);
    // where the axis passes: through his chest over the chair; on his own turn through the air over his part of the cloth
    const rr = mix(st.r - 0.04, S.self.r, wSelf);
    _T.set(sx * rr, mix(1.05, S.self.y, wSelf), sz * rr);
    _d.subVectors(_T, _S); const L = _d.length(); _dn.copy(_d).divideScalar(L);
    beam.position.copy(_S); beam.quaternion.setFromUnitVectors(_down, _dn); beam.scale.set(S.width, L + 2.2, S.width);
    // the clear sphere: the axis at head height
    const ty = 1.4, t = (ty - _T.y) / (_dn.y || -1e-3); // the axis point at y = 1.4 (dn.y < 0: it goes down, so t < 0 is toward the lamp)
    beamMat.uniforms.uClear.value.set(_T.x + _dn.x * t, ty, _T.z + _dn.z * t);
    beamMat.uniforms.uRamp.value.set(mix(S.ramp[0], S.self.ramp[0], wSelf), mix(S.ramp[1], S.self.ramp[1], wSelf));
    beamMat.uniforms.uA.value.copy(_S); beamMat.uniforms.uU.value.copy(_dn); beamMat.uniforms.uL.value = L; beamMat.uniforms.uSig.value.set(S.sigLamp * S.width, S.sigBase * S.width);
    beamMat.uniforms.uClearR.value.set(S.clear[0], S.clear[1]); beamMat.uniforms.uNear.value.set(S.near[0], S.near[1]);
    beamMat.uniforms.uPow.value = S.edge; beamMat.uniforms.uI.value = I * S.beam; beamMat.uniforms.uT.value = st.T;
    beam.visible = true;
    // the pool on the cloth at his edge, the footprint on the grass
    const pr = TABLE_R - 0.24;
    pool.position.set(sx * pr, CLOTH_TOP + 0.0015, sz * pr); pool.rotation.y = ya; pool.scale.set(1.25, 1, 0.95); poolMat.uniforms.uI.value = I * S.pool; pool.visible = true;
    halo.position.set(sx * (st.r + 0.2), 1.2, sz * (st.r + 0.2)); halo.scale.set(S.haloSize, S.haloSize * 0.9, 1); halo.material.opacity = I * S.halo * (1 - wSelf); halo.visible = wSelf < 0.95;
    // people: the one in the light up, the rest down; his hands and cards (the overlay) on his own turn
    for (const q of (s && s.seats) || []) {
      const seat = q.seat; if (seat === view.you || !view.persons[seat]) continue;
      const w = gauss(wrap(ya - angleOf(seat)), S.sigma);
      level(seat, mix(1, mix(S.dim, S.lift, w), I));
    }
    if (base) { const o = 1 + S.self.overlay * wSelf * I; lights.oHemi.intensity = base.h * o; lights.oKey.intensity = base.k * o; }
  }
  function dispose() {
    for (const o of [beam, pool, halo]) scene.remove(o);
    beamGeo.dispose(); beamMat.dispose(); poolMat.dispose(); halo.material.map.dispose(); halo.material.dispose();
    for (const k in U) U[k].value = 1;
    if (base) { lights.oHemi.intensity = base.h; lights.oKey.intensity = base.k; }
  }
  return { update, dispose, seat: () => (st.I > 0.05 ? st.seat : -1), state: st, meshes: [beam, pool, halo], level: (seat) => (U[seat] ? U[seat].value : 1) };
}
