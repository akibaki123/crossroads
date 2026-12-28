// PLINKO, everything that glows, in one draw: the pins' heads, the balls (a glass marble with a lamp in it, always turned to the eye), their tails, the cups' beams, rings and stars. Put anew every picture. Kinds: 0 glow, 1 ball, 2 beam (stands up from its place), 3 star, 4 ring, 5 pin.
import * as THREE from 'three';
export function makeSparks(max = 620) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), D = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); for (const a of [A, C, D]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAt', A); g.setAttribute('aC', C); g.setAttribute('aD', D); g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false, vertexShader: `attribute vec4 aAt, aC; attribute vec2 aD; varying vec2 vU; varying vec4 vC; varying vec2 vD; void main() { vU = position.xy; vC = aC; vD = aD; vec4 p;
      if (abs(aD.x - 2.) < .5) p = modelViewMatrix * vec4(aAt.xyz + vec3(position.x * aAt.w, (position.y * .5 + .5) * aD.y, 0.), 1.); else if (abs(aD.x - 4.) < .5) p = modelViewMatrix * vec4(aAt.xyz + vec3(position.xy * aAt.w, 0.), 1.); else { p = modelViewMatrix * vec4(aAt.xyz, 1.); p.xy += position.xy * aAt.w; } gl_Position = projectionMatrix * p; }`, fragmentShader: `varying vec2 vU; varying vec4 vC; varying vec2 vD;
void main() { float k = vD.x, d = length(vU), a = 0.; vec3 c = vC.rgb, o = vec3(0.); float s = vC.a;
  if (k < .5) { float q = max(0., 1. - d); o = c * (q * q * .75 + pow(q, 6.) * .8) * s; }
  else if (k < 1.5) { float r = d / .5; a = smoothstep(1.02, .94, r); vec2 n = vU / .5; float z = sqrt(max(0., 1. - r * r)); float core = exp(-dot(n - vec2(.08, -.1), n - vec2(.08, -.1)) * 2.6), rim = pow(1. - z, 2.), sw = .5 + .5 * sin(n.x * 5. + n.y * 3. + vD.y + sin(n.y * 6. + vD.y) * 1.2);
    vec3 b = c * (.34 + .75 * core) + mix(c, vec3(1.), .55) * core * .5 + c * sw * .22 * z + vec3(1.) * rim * .22; b += vec3(1.) * smoothstep(.34, .12, length((n - vec2(-.36, .42)) * vec2(1., 1.3))) * .95; b += c * smoothstep(.5, .1, length((n - vec2(.4, -.5)) * vec2(1., 1.4))) * .5; o = b * a * s; float h = max(0., 1. - d); o += c * pow(h, 2.4) * .6 * s * (1. - a * .85); a *= s; }
  else if (k < 2.5) { float y = vU.y * .5 + .5, w = max(0., 1. - abs(vU.x)); o = c * pow(w, .7) * pow(1. - y, 1.7) * s; }
  else if (k < 3.5) { float q = max(0., 1. - d), f = max(0., 1. - abs(vU.x) * 9. ) * q + max(0., 1. - abs(vU.y) * 9.) * q; o = mix(c, vec3(1.), .5) * (f * .8 + pow(q, 5.)) * s; }
  else if (k < 4.5) { o = c * smoothstep(.16, .0, abs(d - .82)) * s; }
  else { float r = d / .3; a = smoothstep(1.06, .9, r); vec2 n = vU / .3; vec3 b = mix(c, vec3(1.), .35 + .5 * smoothstep(1., .1, r)) * (.55 + .7 * s) + smoothstep(.5, .1, length(n - vec2(-.3, .35))) * .4; o = b * a + c * pow(max(0., 1. - d), 2.2) * (.22 + .9 * s); }
  gl_FragColor = vec4(o, a);
  #include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 4; const K = new THREE.Color(), cols = new Map(); let n = 0; const of = (c) => { let k = cols.get(c); if (!k) cols.set(c, k = new THREE.Color(c)); return k; }; void K;
  return { mesh, put(kind, x, y, z, r, c, k = 1, extra = 0) { if (n >= max || k <= 0.004) return; const q = of(c); A.setXYZW(n, x, y, z, r); C.setXYZW(n, q.r, q.g, q.b, k); D.setXY(n, kind, extra); n++; }, done() { g.instanceCount = n; n = 0; A.needsUpdate = C.needsUpdate = D.needsUpdate = true; }, dispose() { mesh.removeFromParent(); g.dispose(); mat.dispose(); } };
}
