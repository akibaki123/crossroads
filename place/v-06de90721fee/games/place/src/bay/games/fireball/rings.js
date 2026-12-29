// THE NUMBERS ON THE STONES. The stones themselves always stand in the shallows (stones.js, place/stones.js); here is what happens to 149 of them when the volcano fires: the stream's light runs out from the beach through all of them,
// they glow from inside, the numbers burn through their tops like hot cracks. One draw for the glow, one for the numbers, one for the stone that rises out of the sea with the prize.
//   R.rise 0..1 how far out the light has run · R.lit 0..1 · R.mul what all prizes are times now (rewrites them) · R.flash(i, k) · R.only(i) that one shines, the others go dark (-1: all) · R.hold the winner's · R.up m it stands out · R.at(i) its top now · R.frame(dt, t)
import * as THREE from 'three';
import { makeText } from '../shine-kit/text.js';
import { piece } from '../roulette-kit/stuff.js';
import { RINGS, CAP, D } from './rules.js';
import { R as SR, UP, topOf } from './stones.js';
import { FACE, ringAt } from './table.js';
const hue = (v) => (v === D ? '#46ff96' : v >= 500 ? '#ff6ae0' : v >= 300 ? '#cf94ff' : v >= 150 ? '#7fd8ff' : v >= 100 ? '#ffe45a' : v >= 50 ? '#ffc03a' : '#ffa030');
export function makeRings(ctx, G, mat) {
  const group = new THREE.Group(), n = RINGS.length; G.add(group);
  // a stone's glow: its top (aPart 0) and a skin round it (1), a hair outside the stone; x, z in stone radii, y 1 at the top, 0 at the sea
  const pos = [], part = [], c6 = Array.from({ length: 6 }, (_, i) => [Math.sin(i * Math.PI / 3), Math.cos(i * Math.PI / 3)]); for (let i = 0; i < 6; i++) { const a = c6[i], b = c6[(i + 1) % 6]; pos.push(0, 1, 0, a[0], 1, a[1], b[0], 1, b[1]); part.push(0, 0, 0); pos.push(a[0], 1, a[1], a[0], 0, a[1], b[0], 0, b[1], a[0], 1, a[1], b[0], 0, b[1], b[0], 1, b[1]); part.push(1, 1, 1, 1, 1, 1); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1)); g.instanceCount = n;
  const at = new Float32Array(n * 4), lean = new Float32Array(n * 2), col = new Float32Array(n * 3), k = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), C = new THREE.Color(), z0 = RINGS[0].c.z, z1 = RINGS[n - 1].c.z;
  RINGS.forEach((q, i) => { at.set([q.c.x, q.c.h, q.c.z, (q.c.z - z0) / (z1 - z0)], i * 4); lean.set([q.c.lean, i * 0.37 % 1], i * 2); C.set(hue(q.v)); col.set([C.r, C.g, C.b], i * 3); }); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('aLean', new THREE.InstancedBufferAttribute(lean, 2)); g.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3)); g.setAttribute('aK', k);   // aK: its flash; 1 dark .. 0; m it stands out
  const u = { uLit: { value: 0 }, uRun: { value: 0 }, uT: { value: 0 }, uFace: { value: FACE }, uR: { value: SR } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: u, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute float aPart; attribute vec4 aAt; attribute vec2 aLean; attribute vec3 aCol, aK; uniform float uFace, uR, uRun; varying vec3 vP, vC, vK; varying float vS, vOn, vPart, vH;
      void main() { float r = uR * (aPart > .5 ? 1.004 : .93); vP = vec3(position.x, 0., position.z); vC = aCol; vK = aK; vS = aLean.y; vPart = aPart; vOn = smoothstep(aAt.w - .12, aAt.w + .02, uRun * 1.14 - .12);
        float top = aAt.y + aK.z + aLean.x * position.z * r + (aPart > .5 ? -.045 : .012), y = position.y > .5 ? top : -.02; vH = y; gl_Position = projectionMatrix * modelViewMatrix * vec4(aAt.x + position.x * r, uFace + y, aAt.z + position.z * r, 1.); }`,
    fragmentShader: `varying vec3 vP, vC, vK; varying float vS, vOn, vPart, vH; uniform float uLit, uT;
      float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float L = uLit * vOn * (1. - vK.y), F = vK.x * vOn, dark = uLit * vOn; vec3 hot = vec3(1., .2, .02), c; float a;
        if (vPart > .5) { float an = atan(vP.x, vP.z) * 3.2 + vS * 30., w = fwidth(an) * .5, v = 1. - smoothstep(.02 + w, .1 + w, abs(ns(vec2(an, vH * 2.6 + vS * 9.)) - .5)), low = exp(-max(vH, 0.) * 2.4); c = hot * (low * .95 + v * .55) * (L + F * .8) + vec3(1., .5, .1) * low * low * L * .5; a = .35 * dark; }
        else { float d = length(vP.xz), w = fwidth(d) * 1.5; vec2 q = vP.xz * 2.1 + vS * 40.; q += .5 * vec2(ns(q * 1.7), ns(q * 1.7 + 7.)); float e = abs(ns(q) - .5), cr = (1. - smoothstep(.012, .05 + w, e)) * smoothstep(.45, .75, d), rim = smoothstep(.8, 1., max(abs(vP.x) * 1.1547, abs(vP.x) * .57735 + abs(vP.z)));
          float heart = exp(-d * d * 3.2); c = hot * (cr * 1.1 + rim * .5 + heart * .22 * (.85 + .15 * sin(uT * 4. + vS * 30.))) * L + vC * F * (.25 + .9 * heart) ; a = (.62 + .1 * heart) * dark; }
        gl_FragColor = vec4(c, clamp(a, 0., 1.));
        #include <colorspace_fragment>
      }` });
  const glow = new THREE.Mesh(g, m); glow.frustumCulled = false; glow.renderOrder = 2; group.add(glow);
  // the stone that rises: the same column in the open, moved under the winner's top
  const colg = new THREE.CylinderGeometry(SR * 0.97, SR * 0.985, 4, 6).translate(0, -2, 0), col_ = piece(colg, '#7a4236', 'felt'), riser = new THREE.Mesh(col_, mat); riser.visible = false; riser.frustumCulled = false; G.add(riser);
  const X = makeText(ctx, group, { most: 640, order: 3 }), spot = (i, up = 0) => { const [x, y, z] = ringAt(i), l = RINGS[i].c.lean; return [x, y + up + 0.035, z - 0.0 * l]; }, N = RINGS.map((q, i) => X.num(spot(i), 0.74 + 0.24 * at[i * 4 + 3], { rx: -(Math.PI / 2 - Math.atan(q.c.lean)), ry: Math.PI, wide: 1.02, tint: new THREE.Color(hue(q.v)).lerp(new THREE.Color(1, 1, 1), 0.08).getHex() }));
  let mul = 0, was = '', held = -1; const R = {
    group, rise: 0, lit: 0, up: 0, N, get mul() { return mul; }, set mul(v) { if (v === mul) return; mul = v; RINGS.forEach((q, i) => N[i].set(q.v === D ? '×2' : Math.min(CAP, q.v * v))); },
    flash(i, v = 1) { k.array[i * 3] = Math.max(k.array[i * 3], v); }, only(i) { for (let q = 0; q < n; q++) k.array[q * 3 + 1] = i >= 0 && q !== i ? 1 : 0; was = ''; }, hold: -1, at: (i) => { const p = ringAt(i); if (i === R.hold) p[1] += R.up; return p; },
    frame(dt, t) { const on = R.rise > 0.01 && R.lit > 0.004; group.visible = on; const h = on && R.hold >= 0 && R.up > 0.01 ? R.hold : -1;
      riser.visible = h >= 0; if (h >= 0) { const c = RINGS[h].c; riser.position.set(c.x, FACE + c.h + R.up - 0.006, c.z); riser.rotation.x = -Math.atan(c.lean); UP.c = c; UP.h = R.up; } else if (held >= 0) { UP.c = null; UP.h = 0; } if (held >= 0 && held !== h) { k.array[held * 3 + 2] = 0; N[held].look({ at: spot(held) }); } if (h >= 0 && k.array[h * 3 + 2] !== R.up) { k.array[h * 3 + 2] = R.up; N[h].look({ at: spot(h, R.up) }); } held = h; if (!on) return;
      u.uLit.value = R.lit * (0.93 + 0.07 * Math.sin(t * 3)); u.uRun.value = R.rise; u.uT.value = t; const q = Math.exp(-dt * 2.6); for (let i = 0; i < n; i++) k.array[i * 3] = i === R.hold ? 0.22 + 0.16 * Math.sin(t * 7) : k.array[i * 3] * q; k.needsUpdate = true;
      const w = [R.lit.toFixed(1), R.rise.toFixed(2), k.array[1], k.array[4], R.hold].join(); if (w !== was) { was = w; for (let i = 0; i < n; i++) { const o = Math.min(1, Math.max(0, (R.rise * 1.14 - 0.12 - at[i * 4 + 3] + 0.12) / 0.14)); N[i].look({ k: Math.round(R.lit * o * (k.array[i * 3 + 1] ? 0.16 : 1) * 20) / 20 }); } } X.frame(); },
    dispose() { if (held >= 0) { UP.c = null; UP.h = 0; } X.dispose(); g.dispose(); m.dispose(); col_.dispose(); riser.removeFromParent(); group.removeFromParent(); },
  };
  void topOf; R.mul = 1; return R;
}
