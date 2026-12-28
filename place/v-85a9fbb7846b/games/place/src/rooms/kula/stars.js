// THE STARS, the real ones (HYG catalogue, data/CREDITS.md) and the Milky Way as Gaia saw it. It stands by itself: anything outside this room can have the same sky (README "The room at the top"):
//   const sky = await createSky(); scene.add(sky.group); sky.set({ x, y, z, light: 1 }) ... sky.dispose()
// Round the room's own axes: y up is square to the planets' plane, the globe's axis leans toward -x: the globe of this room stands among them as the Earth does.
import * as THREE from 'three';
import { FAR, SUN_OUT, seat } from './trip.js';
export const TOWARD = (() => { // the ways of the Milky Way in the room's axes: x toward its middle, y the way it turns, z its north
  const T = 0.40909, ct = Math.cos(T), st = Math.sin(T), way = (ra, de) => { ra *= Math.PI / 180; de *= Math.PI / 180; const x = Math.cos(de) * Math.cos(ra), y = Math.cos(de) * Math.sin(ra), z = Math.sin(de), a = -y, b = z, c = -x; return new THREE.Vector3(a * ct - b * st, a * st + b * ct, c); };
  const x = way(266.405, -28.936), z = way(192.859, 27.128); x.addScaledVector(z, -x.dot(z)).normalize(); return { x, y: new THREE.Vector3().crossVectors(z, x), z }; })();
export const GAL = new THREE.Matrix3().set(TOWARD.x.x, TOWARD.y.x, TOWARD.z.x, TOWARD.x.y, TOWARD.y.y, TOWARD.z.y, TOWARD.x.z, TOWARD.y.z, TOWARD.z.z);   // (from the Milky Way's axes to the room's)

const get = (f) => fetch(f).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r; });
let kept = null;
// the catalogue: { n, dir (3 each), ly (0: not known), mag, abs, ci, names }
export function loadStars() {
  return kept || (kept = Promise.all([get(new URL('./data/stars.bin', import.meta.url)).then((r) => r.arrayBuffer()), get(new URL('./data/names.json', import.meta.url)).then((r) => r.json())]).then(([b, names]) => read(b, names)).catch((e) => { kept = null; throw e; }));
}
export function read(b, names = {}) { const V = new DataView(b), n = V.byteLength / 11, S = { n, dir: new Float32Array(n * 3), ly: new Float32Array(n), mag: new Float32Array(n), abs: new Float32Array(n), ci: new Float32Array(n), names }; for (let i = 0, p = 0; i < n; i++, p += 11) { for (let k = 0; k < 3; k++) S.dir[i * 3 + k] = V.getInt16(p + k * 2, true) / 32767; const d = V.getUint16(p + 6, true); S.ly[i] = d === 65535 ? 0 : Math.exp(d / 6000); S.mag[i] = V.getUint8(p + 8) / 25 - 2; S.ci[i] = V.getUint8(p + 9) / 100 - 0.4; S.abs[i] = V.getUint8(p + 10) / 8 - 10; } return S; }
export const LOST = 1500;   // (ly: where a star of unknown distance is drawn)
const tint = (ci, o) => { const t = Math.min(2, Math.max(-0.4, ci)), A = [[-0.4, 0.6, 0.72, 1], [0, 0.78, 0.86, 1], [0.4, 1, 0.98, 0.95], [0.8, 1, 0.88, 0.7], [1.4, 1, 0.7, 0.42], [2, 1, 0.52, 0.28]]; let i = 0; while (i < 4 && t > A[i + 1][0]) i++; const k = (t - A[i][0]) / (A[i + 1][0] - A[i][0]); for (let c = 0; c < 3; c++) o[c] = A[i][c + 1] + (A[i + 1][c + 1] - A[i][c + 1]) * k; return o; };
export const loadPic = (f, srgb = true) => new Promise((ok) => new THREE.TextureLoader().load(f.href || f, (t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; ok(t); }, undefined, () => { console.warn('kula: no picture', String(f)); ok(null); }));

// what every cloud of points here shares: how big a metre is on the screen
export const px = { value: 700 }; const _s = new THREE.Vector2(), _c = new THREE.Vector3();
export const sized = (o) => { o.onBeforeRender = (R, _, cam) => { const t = R.getRenderTarget(); if (t) _s.set(t.width, t.height); else R.getDrawingBufferSize(_s); px.value = _s.y * 0.5 * cam.projectionMatrix.elements[5]; }; return o; };

export async function createSky({ picture = true, marks = [] } = {}) {
  const S = await loadStars(), pic = picture ? await loadPic(new URL('./data/sky.jpg', import.meta.url)) : null, group = new THREE.Group(); group.name = 'sky';
  const n = S.n, g = new THREE.BufferGeometry(), a = new Float32Array(n * 4), c = new Uint8Array(n * 4), o = [0, 0, 0]; for (let i = 0; i < n; i++) { a[i * 4] = S.ly[i] || LOST; a[i * 4 + 1] = S.mag[i]; a[i * 4 + 2] = S.abs[i]; a[i * 4 + 3] = S.ly[i] ? 1 : 0; tint(S.ci[i], o); for (let k = 0; k < 3; k++) c[i * 4 + k] = o[k] * 255; }
  g.setAttribute('position', new THREE.BufferAttribute(S.dir, 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 4)); g.setAttribute('aC', new THREE.BufferAttribute(c, 4, true));
  for (const i of marks) a[i * 4 + 3] += 2;   // (the ones the painted dome has marked)
  const u = { uK: { value: 300 }, uO: { value: new THREE.Vector3() }, uSpin: { value: new THREE.Matrix3() }, uNear: { value: 0 }, uLight: { value: 1 }, uFine: { value: 1 }, uPaint: { value: 0 }, uE: { value: new THREE.Vector3(0, 1.5, 0) }, uCam: { value: new THREE.Vector3() }, uFar: { value: 0 }, uTrue: { value: 0 }, uMelt: { value: 0 }, uT: { value: 0 }, uPx: px, uSkyK: { value: 1 }, uPic: { value: pic }, uGal: { value: GAL.clone().transpose() } };
  // uPaint: 1 = the stars are gold paint on the dome (over the ellipsoid 0 3.7 0 of 6.6 by 3.2), 0 = where they are; uMelt: how far the dome has melted (shell.js WAY): there they have let go of it; uE: where the paint is seen from; uCam, uFar: endlessly far stars keep their place whoever walks; uTrue: painted ones in their own colour
  const stars = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aS; attribute vec4 aC; uniform float uK, uNear, uLight, uFine, uFar, uTrue, uPaint, uMelt, uT, uPx; uniform vec3 uO, uE, uCam; uniform mat3 uSpin; varying vec4 vC; varying float vR;
    void main() { float x = aS.x * uK, R = x / sqrt(1.0 + x * x / ${(FAR * FAR).toFixed(1)}); vec3 dir = uSpin * position, p = uO + dir * R + (uCam - uO) * (1.0 - R / x) * uFar; float marked = step(1.5, aS.w); float dome = 1.0, paint = 0.0, glim = 1.0;
      if (uPaint > 0.001) { vec3 e = (uE - vec3(0.0, 3.7, 0.0)) / vec3(6.6, 3.2, 6.6), d = dir / vec3(6.6, 3.2, 6.6); float A = dot(d, d), B = dot(e, d), D = B * B - A * (dot(e, e) - 1.0), w; vec3 q = uE + dir * (-B + sqrt(max(0.0, D))) / A;
        // on the dome, or on the wall or the floor in front of it: how far along the melting that spot is
        if (D > 0.0 && q.y > 3.72) { w = 10.45 + (q.y - 3.7) * 1.95; paint = uPaint * (1.0 - smoothstep(w - 0.4, w + 2.6, uMelt)); dome = smoothstep(3.72, 3.85, q.y); dome = max(dome, smoothstep(w, w + 1.5, uMelt)); }
        else { float a2 = max(dot(dir.xz, dir.xz), 1e-5), b2 = dot(uE.xz, dir.xz), t = (-b2 + sqrt(max(0.0, b2 * b2 - a2 * (dot(uE.xz, uE.xz) - 45.0)))) / a2, y = uE.y + dir.y * t; w = y > 0.0 ? 6.75 + min(y, 3.7) : length(uE.xz + dir.xz * uE.y / max(-dir.y, 1e-4)); dome = smoothstep(w, w + 1.5, uMelt); q = p; }
        p = mix(p, q, paint * paint * (3.0 - 2.0 * paint)); glim = mix(1.0 - paint, 1.0 - paint * (0.14 + 0.14 * sin(uT * (0.7 + fract(aS.x * 13.7) * 1.9) + aS.x * 50.0)), marked); }
      vec4 v = viewMatrix * modelMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999); float dist = max(0.05, -v.z);
      float b = pow(10.0, -0.4 * (aS.y - 1.0)), scr = uPx / 700.0, s0 = (1.25 + 2.6 * pow(b, 0.36)) * scr, k0 = clamp(0.2 + 1.15 * pow(b, 0.42), 0.0, 1.6);
      float L = pow(10.0, -0.4 * (aS.z - 4.8)), s1 = clamp(uPx * 0.034 * uFine * (0.55 + pow(L, 0.17)) / dist, 1.4 * scr, 26.0 * scr), k1 = uFine * clamp(0.4 + 0.4 * pow(L, 0.12), 0.0, 1.5) * smoothstep(0.25, 1.2, dist) * mix(0.5, 1.0, smoothstep(44.0, 20.0, dist)) * mix(0.55, 1.0, min(1.0, aS.w));
      float s = mix(s0, s1, uNear), k = mix(k0, k1, uNear) * uLight * dome * glim; s = mix(s, clamp(s0 * 1.5, 4.2 * scr, 10.0 * scr), paint); vR = s; gl_PointSize = max(1.0, s * 2.2);
      vec3 col = mix(vec3(1.0), aC.rgb, 0.85); vC = vec4(mix(col, vec3(1.0, 0.5, 0.12), paint * 0.92 * (1.0 - uTrue)) * k, paint); if (k < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying vec4 vC; varying float vR; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q), a = max(0.0, 1.0 - d), core = smoothstep(0.42, 0.08, d); float f = core + a * a * a * 0.45; gl_FragColor = vec4(vC.rgb * f, min(1.0, f) * vC.a);
      #include <colorspace_fragment>
    }` })); stars.frustumCulled = false; stars.renderOrder = 3; sized(stars); stars.name = 'stars';
  const milky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 v = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 40.0, 1.0); gl_Position = v; gl_Position.z = v.w * 0.99999; }',
    fragmentShader: `varying vec3 vD; uniform mat3 uSpin, uGal; uniform sampler2D uPic; uniform float uSkyK, uLight; void main() { vec3 g = uGal * (transpose(uSpin) * normalize(vD)); float l = atan(g.y, g.x), b = asin(clamp(g.z, -1.0, 1.0)); vec2 uv = vec2(fract(0.5 - l / 6.2831853), 0.5 + b / 3.1415927), a = fwidth(uv); if (a.x > 0.5) a.x = fwidth(fract(uv.x + 0.5)); vec3 c = textureGrad(uPic, uv, vec2(a.x, 0.0), vec2(0.0, a.y)).rgb; float g0 = dot(c, vec3(0.33)); c = mix(vec3(g0), c, 1.5) * smoothstep(0.004, 0.16, g0) * 0.85; gl_FragColor = vec4(c * uSkyK * uLight, 1.0);
      #include <colorspace_fragment>
    }` })); milky.frustumCulled = false; milky.renderOrder = 2; milky.visible = !!pic; milky.name = 'milky way'; group.add(milky, stars);
  return { group, stars, milky, data: S, u, SUN_OUT,
    // light 0..1; near: sizes by true brightness and distance, not as from the Earth; k: metres a light year; sky: how much of the Milky Way's picture
    set({ x, y, z, k, fine, light, near, sky, paint, melt, t } = {}) { if (x != null) u.uO.value.set(x, y, z); if (k != null) u.uK.value = k; if (fine != null) u.uFine.value = fine; if (light != null) u.uLight.value = light; if (near != null) u.uNear.value = near; if (sky != null) u.uSkyK.value = sky; if (t != null) u.uT.value = t; if (melt != null) u.uMelt.value = melt; if (paint != null) { u.uPaint.value = paint; g.setDrawRange(0, paint > 0.5 && u.uMelt.value < 0.001 ? 900 : n); } milky.visible = !!pic && u.uSkyK.value * u.uLight.value > 0.004 && (u.uPaint.value < 0.5 || u.uMelt.value > 0.001); stars.visible = u.uLight.value > 0.004; },
    // where star i is drawn now (the vertex shader's own sum), into a vector
    at(i, v) { const X = (S.ly[i] || LOST) * u.uK.value, q = seat(X); return v.set(S.dir[i * 3], S.dir[i * 3 + 1], S.dir[i * 3 + 2]).applyMatrix3(u.uSpin.value).multiplyScalar(q).add(u.uO.value).addScaledVector(_c.copy(u.uCam.value).sub(u.uO.value), (1 - q / X) * u.uFar.value); },
    dispose() { g.dispose(); stars.material.dispose(); milky.geometry.dispose(); milky.material.dispose(); if (pic) pic.dispose(); } };
}
