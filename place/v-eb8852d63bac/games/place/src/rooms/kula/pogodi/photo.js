// THE PLACE ALL ROUND HIM: 360 photos fetched soft first, then sharp (createPhotos), and how they come: out of the dark water under his feet up to the top of the sky, a thread of gold at the edge, the way the room's own gold climbs (createShell).
// The same edge takes the room away: `cut` puts it into every shader of the room, so nothing of it needs to know of the game. The photo is as far as the sky: walking moves nobody in it. Its colours go to the screen as they are.
import * as THREE from 'three'; import { real, lost, came, pageOf } from './mly.js';
const val = (value) => ({ value });
// SHARP: how wide the sharp picture is kept (at the house's quality: low the smaller); STRIPS: it goes to the graphics card in so many pieces, one a picture, so that nothing stops
export const PHOTO = { SHARP: [4096, 5376], STRIPS: 14, SOFT_WAIT: 9000, NEXT_WAIT: 25000, POOL: 1.72 };
export const FROM = -1.3, TO = 1.22;   // the edge before it has begun and when it is through (elevation, -1 straight down, 1 straight up)

// a camera that hung aslant: from the way he looks to where that is in its picture, `up` being where the picture has its zenith (mly.js)
export const level = (up) => new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...up).normalize()))), LEVEL = new THREE.Matrix3();
export function createPhotos({ renderer, wide = () => PHOTO.SHARP[1] }) {
  const P = new Map(), jobs = []; const gl = renderer.getContext(), most = () => Math.min(renderer.capabilities.maxTextureSize, wide());
  const grab = async (from, w, wait, stop, e = null) => { const c = new AbortController(), t = setTimeout(() => c.abort(), wait); stop.push(() => c.abort()); try { const { url, up } = await real(from, !!w, { signal: c.signal }); if (up && e) e.m = level(up); const r = await fetch(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', signal: c.signal }); if (!r.ok) throw new Error(r.status); const b = await r.blob(), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; return await createImageBitmap(b, w ? { ...o, resizeWidth: w, resizeHeight: w / 2, resizeQuality: 'high' } : o); } finally { clearTimeout(t); } };
  const make = (w, h) => { const t = new THREE.DataTexture(null, w, h, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t); return t; };
  const strip = (t, b, y, n) => { const S = renderer.state; S.activeTexture(gl.TEXTURE0); S.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture); for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE], [gl.UNPACK_ALIGNMENT, 4], [gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_SKIP_PIXELS, 0], [gl.UNPACK_SKIP_ROWS, y]]) S.pixelStorei(k, v); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, b.width, n, gl.RGBA, gl.UNSIGNED_BYTE, b); S.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); S.unbindTexture(); };
  const put = (e, key, b, strips) => { const t = make(b.width, b.height), n = Math.ceil(b.height / strips); jobs.push({ e, t, b, n, y: 0, done() { b.close(); if (e.dead) return t.dispose(); e[key] = t; if (key === 'soft') { e.state = 'soft'; for (const f of e.wait.splice(0)) f(true); } else { e.state = 'sharp'; e.t = 0; } } }); };
  const api = {
    get: (id) => P.get(id),
    // -> a promise: true when the soft one is there, false when it isn't coming
    soft(id, url, wait = PHOTO.NEXT_WAIT) { let e = P.get(id); if (!e) { e = { id, m: null, soft: null, sharp: null, k: 0, state: 'on the way', wait: [], stop: [], dead: false }; P.set(id, e); grab(url, 0, wait, e.stop, e).then((b) => { if (pageOf(url)) came(); if (e.dead) b.close(); else put(e, 'soft', b, 3); }).catch(() => { if (!e.dead && pageOf(url)) lost(); e.state = 'failed'; for (const f of e.wait.splice(0)) f(false); }); } return new Promise((ok) => (e.soft ? ok(true) : e.state === 'failed' ? ok(false) : e.wait.push(ok))); },
    sharp(id, url, own = 0) { const e = P.get(id); if (!e || e.asked || !e.soft) return; e.asked = true; grab(url, own > 2048 ? Math.min(own, most()) : most(), 60000, e.stop).then((b) => { if (e.dead) b.close(); else put(e, 'sharp', b, PHOTO.STRIPS); }).catch(() => { /* the soft one stays */ }); },
    keep(ids) { for (const [id, e] of P) if (!ids.includes(id)) { e.dead = true; for (const f of e.stop) f(); if (e.soft) e.soft.dispose(); if (e.sharp) e.sharp.dispose(); P.delete(id); } },
    frame(dt) { for (const e of P.values()) if (e.sharp && e.k < 1) e.k = Math.min(1, e.k + dt / 0.5); const j = jobs[0]; if (!j) return; if (j.e.dead) { jobs.shift(); j.b.close(); j.t.dispose(); return; } const n = Math.min(j.n, j.b.height - j.y); strip(j.t, j.b, j.y, n); j.y += n; if (j.y >= j.b.height) { jobs.shift(); j.done(); } },
    get busy() { return jobs.length; },
  };
  return api;
}

// where a pixel looks, and where along the edge's way that lies. The edge is a little torn, as the room's own is
export const edge = { zGR: val(new THREE.Matrix3()), zGV: val(new THREE.Vector2(1, 1)), zCov: val(FROM), zGo: val(0) };
const EDGE = `uniform mat3 zGR; uniform vec2 zGV; uniform float zCov, zGo; float zh(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float zn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(zh(i), zh(i + vec3(1, 0, 0)), f.x), mix(zh(i + vec3(0, 1, 0)), zh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(zh(i + vec3(0, 0, 1)), zh(i + vec3(1, 0, 1)), f.x), mix(zh(i + vec3(0, 1, 1)), zh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
vec3 zdir() { return normalize(zGR * vec3(gl_FragCoord.xy * zGV * 2.0 - 1.0, 1.0)); } float zway(vec3 d) { return asin(clamp(d.y, -1.0, 1.0)) * 0.63662 + (zn(d * 3.3 + 7.0) - 0.5) * 0.17 + (zn(d * 12.0) - 0.5) * 0.05; }
vec3 zgold(float w) { return vec3(1.0, 0.66, 0.22) * (exp(-w * 75.0) * 0.8 + exp(-w * 16.0) * 0.12); }`;
// into every shader of `root` but those in `not`: what the edge has passed isn't drawn, and the room glows where it is next
export function cut(root, not = []) {
  let n = 0; const go = (o) => { if (not.includes(o)) return; for (const m of [].concat(o.material || [])) { if (!m.isShaderMaterial || m.userData.cut) continue; m.userData.cut = true; n++; for (const k in edge) m.uniforms[k] = edge[k]; const s = m.fragmentShader, i = s.search(/void\s+main\s*\(\s*\)\s*\{/), j = s.indexOf('{', i) + 1, e = s.lastIndexOf('}'); m.fragmentShader = `${s.slice(0, i)}${EDGE}\n${s.slice(i, j)} float zw = 1.0; if (zGo > 0.5) { zw = zway(zdir()) - zCov; if (zw < 0.0) discard; }${s.slice(j, e)} ${m.transparent ? '' : 'if (zGo > 0.5) gl_FragColor.rgb += zgold(zw);'} }${s.slice(e + 1)}`; m.needsUpdate = true; } for (const c of o.children) go(c); }; go(root); return n;
}

export function createShell({ drops, earth }) {
  const u = { ...edge, uDrop: drops.uDrop, uMap: earth.uMap, uTurn: val(new THREE.Vector4(0, 0, 0, 1)), uA: val(null), uAs: val(null), uB: val(null), uBs: val(null), uAk: val(0), uBk: val(0), uAm: val(LEVEL), uBm: val(LEVEL), uNew: val(TO), uEye: val(new THREE.Vector3()), uFoot: val(0), uT: val(0), uC: val(new THREE.Vector3(0, 1.2, 0)), uR: val(1.75), uSeen: val(1) };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, depthWrite: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.999995, 1.0); }', fragmentShader: `${EDGE} uniform sampler2D uA, uAs, uB, uBs, uMap; uniform mat3 uAm, uBm; uniform float uAk, uBk, uNew, uFoot, uT, uR, uSeen; uniform vec3 uEye, uC; uniform vec4 uTurn, uDrop[20];
    vec2 uv(vec3 d) { return vec2(fract(0.5 - (atan(d.x, d.z) - 3.14159265) / 6.2831853), acos(clamp(d.y, -1.0, 1.0)) / 3.14159265); }
    vec3 pa(vec3 d) { vec2 q = uv(uAm * d); vec3 c = textureLod(uA, q, 0.0).rgb; return uAk > 0.0 ? mix(c, textureLod(uAs, q, 0.0).rgb, uAk) : c; } vec3 pb(vec3 d) { vec2 q = uv(uBm * d); vec3 c = textureLod(uB, q, 0.0).rgb; return uBk > 0.0 ? mix(c, textureLod(uBs, q, 0.0).rgb, uBk) : c; }
    vec3 back(vec3 v) { vec3 q = -uTurn.xyz; return v + 2.0 * cross(q, cross(q, v) + uTurn.w * v); }
    void main() { vec3 d = zdir(); float w = zway(d); if (w > zCov) discard; float n = w - uNew;
      // the new place where the edge has been; right under it everything is bent, as things are at the top of water
      vec3 s = d; float bend = exp(-abs(n) * 22.0) * step(uNew, ${(TO - 0.01).toFixed(2)}); s = normalize(s + vec3(0.0, -0.10 * bend * (0.6 + 0.4 * sin(d.x * 21.0 + d.z * 17.0 + uT * 3.0)), 0.0)); vec3 c = n < 0.0 ? pb(s) : pa(s); c += zgold(abs(n)) * step(uNew, ${(TO - 0.01).toFixed(2)}) + zgold(zCov - w) * step(zCov, ${(TO - 0.01).toFixed(2)});
      // THE WATER under his feet: dark and round, over the car, its stickers and its banners. It mirrors the place and the Earth
      if (d.y < -0.2) { float h = uEye.y - uFoot; vec3 p = uEye + d * (h / -d.y); vec2 a = p.xz - uEye.xz; float r = length(a), rim = max(${PHOTO.POOL.toFixed(2)}, h * 1.06) + 0.05 * sin(atan(a.y, a.x) * 3.0 + uT * 0.21) + 0.035 * sin(atan(a.y, a.x) * 5.0 - uT * 0.17);
        float k = smoothstep(rim, rim - 0.16, r); if (k > 0.0) { vec2 g = vec2(sin(p.x * 3.1 + uT * 0.7) + sin(p.z * 4.3 - uT * 0.5), sin(p.z * 3.7 - uT * 0.6) + sin(p.x * 4.9 + uT * 0.45)) * 0.004; float crest = 0.0;
          for (int i = 0; i < 20; i++) if (uDrop[i].w > 0.002) { vec2 q = p.xz - uDrop[i].xy; float l = max(length(q), 0.02), t = uDrop[i].z, x = l - 0.05 - t * 0.42, z = uDrop[i].w * exp(-t * 0.75) * exp(-x * x * 26.0) / (1.0 + l * 0.7), y = cos(x * 30.0); g += q / l * y * z * 0.12; crest += y * z; }
          vec3 nn = normalize(vec3(-g.x, 1.0, -g.y)), e = reflect(d, nn); e.y = abs(e.y) + 1e-3; float fr = 0.34 + 0.66 * pow(1.0 - max(0.0, dot(-d, nn)), 3.0); vec3 m = pb(normalize(vec3(e.x, max(e.y, 0.06), e.z))); if (n > 0.0) m = pa(normalize(vec3(e.x, max(e.y, 0.06), e.z)));
          vec3 q = uC - p; float t = dot(q, e), m2 = dot(q, q) - t * t; if (t > 0.0 && m2 < uR * uR) { vec3 o = normalize(e * (t - sqrt(uR * uR - m2)) - q), b = back(o); m = pow(textureLod(uMap, vec2(fract(atan(-b.z, b.x) / 6.2831853 + 0.5), asin(clamp(b.y, -1.0, 1.0)) / 3.1415927 + 0.5), 2.0).rgb, vec3(0.45)); }
          vec3 deep = mix(vec3(0.015, 0.03, 0.055), vec3(0.055, 0.09, 0.13), r / rim); vec3 o = mix(deep, m, fr) + max(0.0, crest) * vec3(0.10, 0.14, 0.18) + vec3(0.5, 0.62, 0.72) * 0.22 * smoothstep(0.05, 0.0, abs(r - rim + 0.13)); c = mix(c, o, k); } }
      gl_FragColor = vec4(c, 1.0); }` })); m.frustumCulled = false; m.renderOrder = -20; m.name = 'the place'; m.visible = false;
  // dark water under everybody else's feet, so that they stand on something
  const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2); const spots = new THREE.InstancedMesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...edge }, vertexShader: 'varying vec2 vQ; void main() { vQ = uv * 2.0 - 1.0; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 vQ; ${EDGE} void main() { if (zway(zdir()) > zCov) discard; float r = length(vQ), a = smoothstep(1.0, 0.72, r); gl_FragColor = vec4(mix(vec3(0.02, 0.035, 0.06), vec3(0.28, 0.36, 0.42), smoothstep(0.7, 0.88, r)), a * 0.86); }` }), 12); spots.count = 0; spots.frustumCulled = false; spots.renderOrder = 1; spots.name = 'water underfoot'; spots.visible = false;
  const _v = new THREE.Vector2(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4();
  return { m, spots, u,
    // the last thing before the picture: the camera where it is
    see(renderer, cam) { cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(_x, _y, _z); const t = Math.tan(cam.fov * Math.PI / 360) / cam.zoom; edge.zGR.value.set(_x.x * t * cam.aspect, _y.x * t, -_z.x, _x.y * t * cam.aspect, _y.y * t, -_z.y, _x.z * t * cam.aspect, _y.z * t, -_z.z); renderer.getDrawingBufferSize(_v); edge.zGV.value.set(1 / _v.x, 1 / _v.y); u.uEye.value.copy(cam.position); },
    set(a, b) { const put = (e, t, s, k, m) => { u[m].value = (e && e.m) || LEVEL; u[t].value = e ? e.soft : null; u[s].value = e && e.sharp ? e.sharp : e ? e.soft : null; u[k].value = e && e.sharp ? e.k : 0; }; put(a || b, 'uA', 'uAs', 'uAk', 'uAm'); put(b || a, 'uB', 'uBs', 'uBk', 'uBm'); },
    feet(L) { let n = 0; for (const p of L) { if (n > 11) break; spots.setMatrixAt(n++, _m.makeScale(1.25, 1, 1.25).setPosition(p.x, p.y + 0.004, p.z)); } spots.count = n; spots.instanceMatrix.needsUpdate = true; },
  };
}
