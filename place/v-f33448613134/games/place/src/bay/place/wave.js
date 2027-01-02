// The great wave as it is seen (its clock and sums: core/wave.js): one mesh for the wall of water, its lip, the flood behind it and the spray off its crest, the same one bent round the casino's door when it bursts into the hall; one for what floats past him
// under water; one for what it leaves behind (fish on the tables, weed, planks). Metres. All three are made and drawn once, unseen, when the town opens, so nothing is made at the moment it comes.
import { rest } from '../core/breath.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, U } from './mat.js';
import { D } from './day.js';
import { WAVE as W } from '../core/wave.js';

// the shape across: [m behind its foot (under 0: before it), share of its height]. It hangs over: the lip is before the foot
const PRO = [[-13, 0], [-7, 0.02], [-3, 0.06], [-0.6, 0.15], [0.8, 0.3], [1, 0.46], [0.1, 0.62], [-2, 0.77], [-5.2, 0.89], [-8.6, 0.955], [-11, 0.93], [-11.4, 0.965], [-9, 1.02], [-4.5, 1.045], [1, 1.0], [6, 0.8], [12, 0.55], [20, 0.33], [32, 0.16], [52, 0.05], [90, 0.01], [170, 0]], SEG = 128, SPRAY = 230;
export function buildWave(scene) {
  const pos = [], ps = [], idx = []; let n = 0;
  PRO.forEach(([s, h], j) => { for (let i = 0; i <= SEG; i++) { pos.push(i / SEG * 2 - 1, j, 0); ps.push(s, h, 0, 0); if (j && i) { const k = j * (SEG + 1) + i; idx.push(k - SEG - 2, k, k - SEG - 1, k - SEG - 2, k - 1, k); } n++; } });
  let r = 7; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < SPRAY; i++) { const u = rnd() * 2 - 1, a = rnd(), b = rnd(); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(u, a, b); ps.push(x, y, 1, i / SPRAY); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(ps, 4)); g.setIndex(idx);
  // whose wave it is, in foam on its face
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const cx = c.getContext('2d'), map = new THREE.CanvasTexture(c); map.anisotropy = 4; let said = null;
  const name = (s) => { if (s === said) return; said = s; cx.fillStyle = '#000'; cx.fillRect(0, 0, 1024, 192); if (s) { cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.font = '900 150px "Arial Black", "DejaVu Sans", sans-serif'; const w = cx.measureText(s).width; cx.save(); cx.translate(512, 102); cx.scale(Math.min(1, 980 / w), 1); cx.fillText(s, 0, 0); cx.restore(); } map.needsUpdate = true; }; name('');
  const u = { uTime: U.uTime, uWhite: D.uWhite, uHaze: D.uHaze, uZ: { value: W.far }, uH: { value: 0 }, uL: { value: 0 }, uSea: { value: W.sea }, uIn: { value: 0 }, uRoom: { value: 0 }, uDeep: { value: 0 }, uDoor: { value: new THREE.Vector3(W.door[0], 1.79, W.door[1]) }, uName: { value: map }, uDry: { value: 0 }, uSaid: { value: 0 }, uHigh: { value: W.high } };
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: u,
    vertexShader: `attribute vec4 aS; uniform float uTime, uZ, uH, uL, uSea, uIn, uRoom, uDeep, uHigh, uDry; uniform vec3 uDoor; varying vec3 vW; varying vec4 vA; varying vec2 vQ;
      ${NOISE.replace(/float ln[^\n]*\n/, '')}
      vec3 body(float a, float s, float h) {   // a: -1..1 along it
        if (uIn > .5) { float an = a * 1.75, w = .8 + .45 * ns(vec2(an * 4. + 9., uTime * 1.6)), rr = max(0., uRoom * w - s * .16); float up = s > 0.9 && h < .9 ? max(h, .9) : h; up += (ns(vec2(rr * 1.1 - uTime * 2.6, an * rr * .8)) - .5) * .28 * step(.9, s); return vec3(uDoor.x + sin(an) * rr, uDoor.y + uDeep * up * (.88 + .2 * w), uDoor.z - cos(an) * rr); }
        float x = sign(a) * (62. * abs(a) + 700. * pow(abs(a), 4.)), k = uH / uHigh, w = .84 + .34 * ns(vec2(x * .021 + 3., uTime * .13)) + .05 * sin(x * .19 + uTime * .8), lag = 13. * (ns(vec2(x * .028 + 11., uTime * .1)) - .5) + abs(x) * .06;
        float y = uH * w * h; if (s > 0.) y = max(y, uL + (s > 6. ? (ns(vec2(x * .16, s * .15 - uTime * .9)) - .5) * .55 * min(1., uL) : 0.)); return vec3(x, uSea + y, uZ + lag + s * mix(.35, 1., k) * (s < 0. ? w : 1.)); }
      void main() { vec3 p; vQ = aS.xy;
        if (aS.z < .5) { p = body(position.x, aS.x, aS.y); float a = position.x; vA = vec4(aS.x, aS.y, uIn > .5 ? a * max(uRoom, 1.) * 1.7 : sign(a) * (62. * abs(a) + 700. * pow(abs(a), 4.)), 0.); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }
        else { float t = fract(uTime * (.55 + .5 * position.z) + aS.w * 17.), low = step(.62, position.y); float a = position.x; p = low > .5 ? body(a, -8. + 5. * position.z, .04) : body(a, -8., 1.);   // off the lip, and where it tears up the ground before it
          float big = uIn > .5 ? .07 : uH / uHigh; p += vec3((position.z - .5) * 6., low > .5 ? 9. * t - 7. * t * t : 5. * t - 9. * t * t, -(low > .5 ? 7. : 11.) * t) * big; float size = (low > .5 ? 3.4 : 2.5) * (.5 + position.z) * (.45 + 1.2 * t) * big * (big > .02 && uDry < .5 ? 1. : 0.); vA = vec4(0., t, aS.w * 40., 1.); vW = p;
          vec4 v = viewMatrix * vec4(p, 1.); v.xy += aS.xy * size; gl_Position = projectionMatrix * v; } }`,
    fragmentShader: `varying vec3 vW; varying vec4 vA; varying vec2 vQ; uniform vec3 uWhite, uHaze; uniform float uTime, uH, uIn, uSaid, uL, uHigh; uniform sampler2D uName;
      #include <common>
      ${NOISE}
      void main() { float dist = length(cameraPosition - vW);
        if (vA.w > .5) { float d = length(vQ), k = ns(vQ * 1.9 + vA.z) * .6 + ns(vQ * 4.3 - vA.z) * .4, al = smoothstep(1., .2, d + (k - .5) * 1.1) * (1. - vA.y) * smoothstep(0., .12, vA.y) * smoothstep(uIn > .5 ? .8 : 3., uIn > .5 ? 2.5 : 11., dist); if (al < .16) discard; gl_FragColor = vec4(mix(vec3(.62, .5, .6), vec3(1., .86, .82), k) * mix(vec3(1.), uWhite * vec3(1.2, 1.25, 1.15), uIn > .5 ? 0. : .6), min(1., al * 1.5));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          return; }
        float s = vA.x, h = vA.y, x = vA.z, up = h, sc = uIn > .5 ? 3. : 1.;
        // water drawn up its face in long ropes, slow because it is so big
        vec2 q = vec2(x * .16 * sc, h * 2.4 * (uIn > .5 ? .5 : 1.) - uTime * .34 * sc); float rope = ns(q * vec2(1.6, .55)) * .6 + ns(q * vec2(5.2, 1.1) + 4.) * .4, fine = ns(vec2(x * 1.7 * sc, h * 16. - uTime * 1.5));
        vec3 c = mix(vec3(.004, .035, .075), vec3(.012, .2, .25), smoothstep(.1, .8, up)); c = mix(c, vec3(.05, .5, .46), smoothstep(.55, .97, up) * step(s, .95) * (.55 + .6 * rope)); c *= .62 + .8 * rope;
        c += vec3(1., .48, .2) * smoothstep(.74, 1., up) * step(s, -1.) * .5 * (.4 + rope);   // (the sun behind the thin water of the lip)
        float veins = smoothstep(.05, .0, abs(ns(vec2(x * .33 * sc, h * 5. - uTime * .4)) - .5)) * (.12 + .4 * fine), foam = veins * smoothstep(.95, .3, up) * .6 + smoothstep(.86, .99, up + (rope - .5) * .3) * step(s, 7.) * smoothstep(.3, .62, ns(vec2(x * .21, s * .3 + uTime * .5)) * .6 + ns(vec2(x * .8, s * .9 + uTime)) * .4 + .1 * step(s, -8.)) + smoothstep(.2, .04, up + (fine - .5) * .16) * step(s, 1.) * (.5 + .4 * ns(vec2(x * .8, h * 22. - uTime * 3.)) + .45 * ns(vec2(x * 3.1, h * 70. - uTime * 7.)));
        // the back of it and the flood: churned water
        if (s > 1. || uIn > .5) { vec2 f = vW.xz * (uIn > .5 ? 1.5 : .24) + vec2(.3, uIn > .5 ? 2.2 : .7) * uTime; f += .9 * vec2(ns(f * 1.3), ns(f * 1.3 + 7.)); float a = ns(f), b = ns(f * 2.9 - uTime * .6), e = ns(f * 7.3 + 3.), lace = smoothstep(.13, .02, abs(a * .6 + b * .4 - .5)) * (.35 + .8 * e) + smoothstep(.7, .85, a) * .5; vec3 V = normalize(cameraPosition - vW); float fr = pow(1. - abs(V.y), 3.); c = mix(vec3(.025, .1, .11), vec3(.07, .2, .19), b) + mix(vec3(.6, .24, .16), vec3(.5, .12, .08), uIn) * fr * .55 * (.5 + e); foam = lace * (uIn > .5 ? .8 : mix(.8, .45, smoothstep(20., 70., dist))); }
        // near his eyes the foam is bubbles and torn threads, never a sheet: grain by the metre, wherever on it he is
        float near = 1. - smoothstep(10., 38., dist), al = 1.; { vec2 g = vec2(vW.x * .9 + vW.y * .4, vW.z * .9 - vW.y * .8) + vec2(0., uTime * 1.6); g += .5 * vec2(ns(g * 1.9), ns(g * 1.9 + 5.)); float g1 = ns(g * 1.3), g2 = ns(g * 3.7 + 2.), g3 = ns(g * 9.5 - 4.), torn = g1 * .45 + g2 * .33 + g3 * .22; foam = mix(foam, foam * (.25 + 1.1 * smoothstep(.34, .6, torn)), near); c *= 1. + near * .5 * (torn - .5);
          // its edges: torn where it runs up before the foot, thin where it runs off the ground
          if (s < -.9 && h < .12) al = smoothstep(.004, .035, h + (torn - .5) * .05); else if (s > 6. && uH * exp(-s / 17.) < 1.2 || (uIn > .5 && s > 1.)) { float y0 = uIn > .5 ? 1.79 : vW.z > 29. ? .18 : .88; al = smoothstep(.02, .42, vW.y - y0 + (torn - .5) * .3); } }
        if (uSaid > .01 && uIn < .5 && s < 1.5 && s > -6. && uH > 8.) { vec2 t = vec2(.5 - x / 92., (h - .3) / .4); if (t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1.) { t += (vec2(ns(vec2(x * .5, h * 9. - uTime)), ns(vec2(x * .5 + 9., h * 9. - uTime))) - .5) * vec2(.012, .05); foam = max(foam, texture2D(uName, t).r * uSaid * (.82 + .3 * fine)); } }
        if (uIn > .5) { float thin = 1. - smoothstep(.01, .07, vW.y - 1.79 + (fine - .5) * .03); foam = clamp(foam * .8 + thin * (.35 + .6 * ns(vW.xz * 5. + uTime * .4)), 0., 1.); al = smoothstep(.0, .012, vW.y - 1.79 + (ns(vW.xz * 3.1 - uTime * .3) - .5) * .016) * mix(.5, .94, foam); c *= 1.25; }   // (a hand deep on the floor: clear, the carpet shows through it, foam at its edge)
        c = mix(c, vec3(.88, .76, .8) * (.8 + .3 * fine), clamp(foam, 0., .95));
        if (uIn < .5) { c *= mix(vec3(1.), uWhite * vec3(1.2, 1.25, 1.15), .6); c = mix(c, uHaze * .45, smoothstep(90., 330., dist) * .55); } c *= uIn > .5 ? 1. : 1. - .25 * smoothstep(.55, .1, h) * step(s, 1.);
        if (al < .02) discard; gl_FragColor = vec4(c, al * (s > 1. && uIn < .5 && uH < .5 ? clamp(uL * 1.6, 0., 1.) : 1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'the wave'; mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.visible = false; scene.add(mesh);
  // what runs in over the casino's floor at its door: the same water, a mesh of its own, so that one sees the wall outside through the door as well
  const spill = m.clone(), own = { uIn: { value: 1 }, uDry: { value: 0 }, uSaid: { value: 0 }, uRoom: { value: 0 }, uDeep: { value: 0 } }; spill.uniforms = { ...u, ...own }; const runs = new THREE.Mesh(g, spill); runs.name = 'the spill'; runs.frustumCulled = false; runs.renderOrder = 6; runs.visible = false; scene.add(runs);
  return { mesh, runs, u, own, name, map };
}

// ---- what floats past him under water: drawn over the water's own picture (water.js buildUnder), nearer than everything else
const paint = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const C = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const bx = (w, h, d, x, y, z, c, rx = 0, rz = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).translate(x, y, z), c), rod = (a, b, r, c) => { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(); return paint(new THREE.CapsuleGeometry(r, l, 2, 7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c); };
const ball = (r, x, y, z, c, sx = 1, sy = 1, sz = 1) => paint(new THREE.SphereGeometry(r, 10, 8).scale(sx, sy, sz).translate(x, y, z), c);
const chair = (c) => [bx(0.44, 0.06, 0.44, 0, 0.46, 0, c), bx(0.42, 0.5, 0.05, 0, 0.76, -0.2, c), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => bx(0.045, 0.46, 0.045, x * 0.18, 0.22, z * 0.18, '#5a3420'))];
const person = (shirt, legs, skin, hair, k) => [rod([0, 0.72, 0], [0, 1.18, 0.02], 0.17, shirt), ball(0.13, 0, 1.52, 0.04, skin, 0.95, 1.12, 1), ball(0.137, 0, 1.565, 0.0, hair, 1, 1, 0.95), rod([-0.09, 0.68, 0], [-0.16, 0.36, 0.16 * k], 0.075, legs), rod([-0.16, 0.36, 0.16 * k], [-0.14, 0.02, -0.12], 0.06, legs), rod([0.09, 0.68, 0], [0.17, 0.4, -0.2 * k], 0.075, legs), rod([0.17, 0.4, -0.2 * k], [0.15, 0.08, -0.45], 0.06, legs), rod([-0.2, 1.18, 0], [-0.46, 1.4, 0.12], 0.055, shirt), rod([-0.46, 1.4, 0.12], [-0.6, 1.72, 0.22], 0.045, skin), rod([0.2, 1.18, 0], [0.5, 1.12, 0.2], 0.055, shirt), rod([0.5, 1.12, 0.2], [0.62, 1.38, 0.42], 0.045, skin)];
export const fishParts = (c, belly) => [ball(0.13, 0, 0, 0, c, 0.55, 0.95, 2.0), ball(0.115, 0, -0.03, 0.02, belly, 0.55, 0.85, 1.9), paint(new THREE.ConeGeometry(0.15, 0.2, 4).rotateX(Math.PI / 2).scale(0.25, 1.1, 1).translate(0, 0, -0.33), c), paint(new THREE.ConeGeometry(0.07, 0.16, 4).scale(0.3, 1, 1.2).translate(0, 0.14, -0.02), c), ball(0.024, 0.062, 0.03, 0.17, '#101014'), ball(0.024, -0.062, 0.03, 0.17, '#101014')];
const chip = (c) => [paint(new THREE.CylinderGeometry(0.075, 0.075, 0.026, 14), c), paint(new THREE.CylinderGeometry(0.05, 0.05, 0.029, 12), '#f4ead8')], card = () => [bx(0.16, 0.004, 0.24, 0, 0, 0, '#f6f0e4'), bx(0.07, 0.006, 0.07, 0, 0, 0, '#c8202a', 0, 0)];
export async function buildFlotsam(scene) {
  let r = 31; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647, all = [], put = (parts, near) => { const g = mergeGeometries(parts); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); const n = g.attributes.position.count, a = new Float32Array(n * 4), q = [rnd(), rnd(), rnd(), near + rnd()]; for (let i = 0; i < n; i++) a.set(q, i * 4); g.setAttribute('aI', new THREE.BufferAttribute(a, 4)); all.push(g); };
  for (let i = 0; i < 6; i++, await rest()) put(chair(['#a83428', '#8a5530', '#c98c4e'][i % 3]), 1); for (const p of [['#c8402e', '#2a3a5e', '#d8a080', '#2a1a10', 1], ['#2f8a5a', '#4a4a52', '#7a4a30', '#15100e', -1], ['#e0a52a', '#3f5f92', '#e8b898', '#a8742e', 1], ['#f2efe6', '#22304f', '#c89070', '#4a2c16', -1]]) put(person(...p), 2);
  await rest(); for (let i = 0; i < 34; i++, await rest()) put(chip(['#c8202a', '#2f6fb8', '#2f8a5a', '#e0a52a', '#20202a'][i % 5]), 0); for (let i = 0; i < 12; i++, await rest()) put(card(), 0); for (let i = 0; i < 6; i++) put(fishParts(['#e88a3a', '#7ab0c8', '#d8584a'][i % 3], '#f0e6d0'), 0.5);
  const g = mergeGeometries(all), u = { uTime: U.uTime, uAge: { value: 0 }, uLit: { value: 1 } }, m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: u, vertexColors: true,   // (transparent only to be drawn after the water)
    vertexShader: `attribute vec4 aI; uniform float uTime, uAge; varying vec3 vC, vN; varying float vD;
      mat3 turn(vec3 a, float t) { a = normalize(a); float c = cos(t), s = sin(t), k = 1. - c; return mat3(a.x * a.x * k + c, a.x * a.y * k + a.z * s, a.x * a.z * k - a.y * s, a.x * a.y * k - a.z * s, a.y * a.y * k + c, a.y * a.z * k + a.x * s, a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, a.z * a.z * k + c); }
      void main() { vec3 ax = aI.xyz - .5; float big = step(1., aI.w); mat3 R = turn(ax + .01, aI.x * 6.3 + uAge * (1.1 + 2.2 * aI.y) * (1. - .45 * big));
        vec3 box = big > .5 ? vec3(11., 5.4, 13.) : vec3(5., 3.4, 6.5), at = mod(aI.xyz * box * 7.3 + vec3(.5, .35 + .5 * aI.y, -3.1 - 2.4 * aI.x) * uAge * (big > .5 ? 1.15 : 1.), box) - box * .5; at.y += .22 * sin(uAge * 2. + aI.x * 9.); float l = length(at), show = smoothstep(big > .5 ? 1.7 : .45, big > .5 ? 2.5 : .8, l) * smoothstep(.5, .4, max(abs(at.x) / box.x, abs(at.z) / box.z));
        vec3 p = cameraPosition + at + R * position * show * (aI.w < .99 && aI.w > .49 ? 1.2 : 1.); vC = color; vN = R * normal; vec4 v = viewMatrix * vec4(p, 1.); vD = -v.z; gl_Position = projectionMatrix * v; gl_Position.z = gl_Position.z * .02 - .975 * gl_Position.w; }`,
    fragmentShader: `varying vec3 vC, vN; varying float vD; uniform float uTime;
      #include <common>
      void main() { vec3 n = normalize(gl_FrontFacing ? vN : -vN); float l = .3 + .7 * max(0., n.y) + .25 * max(0., n.z); vec3 c = vC * vec3(.34, .85, .82) * l; c = mix(c, vec3(.012, .15, .18), 1. - exp(-vD * .2)); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  for (const q of all) q.dispose(); const mesh = new THREE.Mesh(g, m); mesh.name = 'flotsam'; mesh.frustumCulled = false; mesh.renderOrder = 1001; mesh.visible = false; scene.add(mesh); return { mesh, u };
}

// ---- what it leaves behind: fish that flap (first on the bed the sea has run off, then where the wave has thrown them), heaps of weed, planks. An instance a thing
export function buildLeft(scene, { spots, floorAt, blocked }) {
  const weed = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.2 + (i % 3) * 0.09, c = ['#2f5a34', '#3f6a2c', '#28483a'][i % 3]; weed.push(bx(0.07, 0.012, l, Math.cos(a) * l * 0.45, 0.02 + (i % 4) * 0.012, Math.sin(a) * l * 0.45, c).rotateY(0)); } weed.push(ball(0.05, 0.03, 0.03, 0.02, '#6a7a34'), ball(0.04, -0.06, 0.03, 0.05, '#6a7a34'));
  const G = [mergeGeometries(fishParts('#e07a3a', '#f4e6cc')), mergeGeometries(fishParts('#6f9fb8', '#e8eef0')), mergeGeometries(weed)], mat = new THREE.MeshLambertMaterial({ vertexColors: true }), put = [[], [], []], floor = (x, z, y) => { const f = floorAt(x, z, y); return f; };
  let r = 19; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647, on = (id, x, y, z, k = 0) => { const s = spots[id]; if (!s) return; const c = Math.cos(s.yaw), n = Math.sin(s.yaw); put[k].push([s.at[0] + x * c + z * n, s.at[1] + y, s.at[2] - x * n + z * c, rnd() * 6.3, k === 2 ? 1.6 : 1.35, 'on']); };
  on('reddoor', 0.4, 1.02, 0); on('fireball', 0.6, 1.02, 0.1, 1); on('fireball', -0.2, 0.99, 0.2, 2);   // (none on the casino's tables: in there it stays by the door)
  // on the bed of the bay while it is dry; and on the ground where it has been
  for (let i = 0; i < 400 && put[0].length + put[1].length < 40; i++) { const x = -22 + rnd() * 46, z = 1 + rnd() * 32, f = floor(x, z, W.sea); if (f && f.kind === 'water') put[i % 2].push([x, W.sea - 0.42, z, rnd() * 6.3, 1.5, 'bed']); }
  for (const [n, x0, x1, z0, z1, y] of [[26, -24, 32, -3, 20, 0.88], [5, -0.6, 5, -12.4, -9.4, 1.79], [16, -12, 18, 31, 50, 0.2]]) for (let i = 0, k = 0; i < 300 && k < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), f = floor(x, z, y); if (!f || f.kind === 'water' || Math.abs(f.y - y) > 0.35 || blocked(x, z, f.y, 0.25)) continue; const q = k % 3 === 0 ? k % 2 : 2; put[q].push([x, f.y + (q === 2 ? 0.01 : 0.07), z, rnd() * 6.3, 1.2 + rnd() * 0.7, 'on']); k++; }
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3(), E = new THREE.Euler(), group = new THREE.Group(); group.name = 'left by the wave'; const L = G.map((g, k) => { const m = new THREE.InstancedMesh(g, mat, Math.max(1, put[k].length)); m.frustumCulled = false; group.add(m); return m; }); group.visible = false; scene.add(group);
  // q: core/wave.js; hits(z): when it is over a place
  return { group, frame(q, hits) { const t = q.t, bed = q.ebb > 0.5, show = q.on && (bed || t > 12.5); group.visible = show; if (!show) return; L.forEach((m, k) => { let n = 0; for (const [x, y, z, a, s, kind] of put[k]) { const was = hits(z) + 1.3; if (kind === 'bed' ? !(bed && z < q.z - 3) : t < was) continue; const gone = kind === 'bed' ? 1 : Math.min(1, (t - was) * 2) * Math.min(1, (W.wet - t) / 2.5); if (gone <= 0) continue; const tired = kind === 'bed' ? 1 : Math.max(0, 1 - (t - was) / 26), beat = k < 2 ? Math.max(0, Math.sin(t * (2.3 + a * 0.3) + a * 5)) ** 3 * tired : 0, flap = k < 2 ? Math.sin(t * 27 + a * 9) * 0.5 * beat : 0; M.compose(P.set(x, y + beat * 0.16, z), Q.setFromEuler(E.set(0, a + flap, k < 2 ? Math.PI / 2 * 0.92 : 0, 'YXZ')), Sc.setScalar(s * gone)); m.setMatrixAt(n++, M); } m.count = n; m.instanceMatrix.needsUpdate = true; }); } };
}
