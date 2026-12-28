// FIRE of every size in one draw: tongues, glow, smoke, sparks, all turned to the eye.
//   F.put(kind, x, y, z, size, a, seed, hue) this picture only (kind 0 a tongue standing on x y z, 1 a glow, 2 smoke, 3 a spark) · F.throw(kind, x, y, z, vx, vy, vz, size, life, o) it flies by itself · F.frame(dt, t)
import * as THREE from 'three';
const MAX = 420;
export function makeFire(G) {
  const g = new THREE.InstancedBufferGeometry(), A = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), L = [], u = { uT: { value: 0 } }; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aA', A); g.setAttribute('aB', B); g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: u, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec4 aA, aB; varying vec2 vU; varying vec4 vB; void main() { vU = position.xy; vB = aB; vec4 p = modelViewMatrix * vec4(aA.xyz, 1.); vec2 q = position.xy; if (aB.x < .5) { q.x *= .62; q.y += .82; } p.xy += q * aA.w; gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec2 vU; varying vec4 vB; uniform float uT; float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float k = vB.x, a = vB.y, s = vB.z, d = length(vU); vec3 c; float al;
        if (k < .5) { vec2 q = vU; q.x += .5 * (q.y + 1.) * (ns(vec2(q.x * 1.5 + s * 9., q.y * 1.6 - uT * 3.4 + s * 40.)) - .5); float y = q.y * .5 + .5, w = 1.55 * pow(max(y, .001), .5) * pow(max(0., 1. - y), 1.15) + .015, e = 1. - abs(q.x) / w; if (e < 0. || y > .99) discard; float t = clamp(e * 1.3 + .25 - y * .55, 0., 1.); c = mix(vec3(1., .16, .02), vec3(1., .5, .06), smoothstep(.05, .4, t)); c = mix(c, vec3(1., .92, .55), smoothstep(.45, .95, t)); al = smoothstep(0., .3, e) * a; gl_FragColor = vec4(c * al, al * .85); }
        else if (d > 1.) discard;
        else if (k < 1.5) { al = pow(1. - d, 5.) * a; gl_FragColor = vec4(mix(vec3(1., .3, .03), vec3(1., .85, .5), al) * al, al * .12); }
        else if (k < 2.5) { float w = ns(vU * 2.2 + s * 40. + uT * .3) * .65 + ns(vU * 5. - s * 13.) * .35; al = a * smoothstep(1., .25, d + (w - .5) * .9); c = mix(vec3(.2, .14, .19), vec3(1., .42, .12), vB.w) * (.75 + .5 * w); gl_FragColor = vec4(c * al, al); }
        else { al = smoothstep(1., .2, d) * a; gl_FragColor = vec4(mix(vec3(1., .35, .05), vec3(1., .9, .5), a) * al, al * .4); }
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; G.add(mesh); let n = 0;
  const F = {
    mesh, put(kind, x, y, z, size, a = 1, seed = 0, w = 0) { if (n >= MAX || a <= 0.01 || size <= 0) return; A.setXYZW(n, x, y, z, size); B.setXYZW(n++, kind, a, seed, w); },
    throw(kind, x, y, z, vx, vy, vz, size, life, o = {}) { if (L.length < 300) L.push({ kind, x, y, z, vx, vy, vz, size, life, t: 0, g: 0, grow: 0, drag: 0, a: 1, seed: Math.random(), hot: 0, ...o }); }, clear() { L.length = 0; },
    begin(dt, t) { n = 0; u.uT.value = t % 1000; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t >= p.life) { L.splice(i, 1); continue; } const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const q = p.t / p.life; F.put(p.kind, p.x, p.y, p.z, p.size * (1 + p.grow * q), p.a * (1 - q) * Math.min(1, p.t * 14 + 0.3), p.seed, p.hot * (1 - q)); } },
    end() { g.instanceCount = n; mesh.visible = n > 0; A.needsUpdate = B.needsUpdate = true; }, dispose() { mesh.removeFromParent(); g.dispose(); m.dispose(); },
  };
  return F;
}
