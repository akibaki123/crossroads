// Foam, and what else is light in the air up there: round blobs that turn to whoever looks, shaded as little balls, one draw. The heap in the container gives way where somebody falls into it and closes again; the rest flies, lands, shrinks.
//   F.burst([x, y, z], n, { v, up, way: [x, z] })   F.dent(x, z)   F.sit(list of [x, y, z, r])  what sits on somebody this picture (call every frame before F.frame)   F.leaf(...)
import * as THREE from 'three';
import { BIN, X1 } from './shape.js';
const MOST = 460;
export function makeFoam(ctx, G) {
  const rnd = () => ctx.rng.next(), g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(2, 2), A = (n, d) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * d), d); a.usage = THREE.DynamicDrawUsage; g.setAttribute(n, a); return a; }; g.index = p.index; g.setAttribute('position', p.attributes.position); const at = A('aP', 4), col = A('aC', 3);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uS: { value: new THREE.Vector3(-0.35, 0.5, 0.78).normalize() } }, vertexShader: `attribute vec4 aP; attribute vec3 aC; varying vec2 v; varying vec3 vC, vS; varying float vR, vZ, vW; uniform vec3 uS; void main() { vW = aP.w; v = position.xy; vC = aC; vR = aP.x * 7. + aP.z * 5.; vS = normalize(mat3(viewMatrix) * uS); vec4 p = modelViewMatrix * vec4(aP.xyz, 1.); vW *= smoothstep(.18, .6, length(p.xyz)); p.xy += position.xy * vW; vZ = p.z; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec2 v; varying vec3 vC, vS; varying float vR, vZ, vW; uniform mat4 projectionMatrix; void main() { float a = atan(v.y, v.x), e = .985 + .015 * sin(a * 9. + vR); float d = length(v) / e; if (d > 1.) discard; vec3 n = vec3(v, sqrt(max(0., 1. - d * d))); { float z = min(-.08, vZ + n.z * vW); gl_FragDepth = clamp((projectionMatrix[2][2] * z + projectionMatrix[3][2]) / -z * .5 + .5, 0., 1.); } n = normalize(n + .2 * vec3(sin(v.y * 7. + vR), sin(v.x * 6. - vR * 2.), 0.)); float l = max(0., dot(n, vS)), t = .5 + .5 * n.y; vec3 c = vC * (mix(vec3(.72, .62, .84), vec3(1., .96, 1.), t) * .72 + vec3(1., .88, .72) * l * .5) * 1.22; c += .25 * smoothstep(.86, .99, dot(n, normalize(vS + vec3(.0, .2, .8)))); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; G.add(m);
  const heap = [], fly = [], W = new THREE.Color(0xffffff), T = []; let dents = [], sat = [];
  { const nx = 8, nz = 12; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const u = (i + 0.5) / nx, w = (j + 0.5) / nz, k = Math.sin(u * 3.14) * Math.sin(w * 3.14); heap.push({ x: BIN.x0 + 0.17 + u * (BIN.x1 - BIN.x0 - 0.34) + (rnd() - 0.5) * 0.12, z: BIN.z0 + 0.17 + w * (BIN.z1 - BIN.z0 - 0.34) + (rnd() - 0.5) * 0.1, y: 0.8 + 0.1 * k + rnd() * 0.05, r: 0.15 + 0.07 * rnd() + 0.03 * k, ph: rnd() * 6, c: 0.93 + rnd() * 0.07, d: 0 }); } }
  const F = {
    mesh: m, get n() { return fly.length; },
    burst([x, y, z], n, { v = 2.6, up = 4.6, way = [0, 1], r = 0.12 } = {}) { for (let i = 0; i < n; i++) { const a = (rnd() - 0.5) * 2.5, s = Math.sin(a), c = Math.cos(a), w = v * (0.25 + rnd()); if (fly.length > MOST - 130) fly.shift(); fly.push({ x: x + (rnd() - 0.5) * 0.7, y: y + rnd() * 0.2, z: z + (rnd() - 0.5) * 0.6, vx: (way[0] * c + way[1] * s) * w, vz: (way[1] * c - way[0] * s) * w, vy: up * (0.35 + rnd() * 0.75), r: r * (0.45 + rnd()), g: 9, t: 0, life: 5 + rnd() * 7, c: W, k: 0.96 }); } },
    dent(x, z) { dents.push({ x, z, t: 0 }); }, sit(L) { sat = L; }, clear() { fly.length = 0; dents = []; },
    leaf(x, y, z, vx, vz, c, r = 0.035) { fly.push({ x, y, z, vx, vz, vy: 0.2, r, g: 0.25, t: 0, life: 2.6, c: new THREE.Color(c), k: 0.8, air: 1 }); },
    frame(dt, t) {
      let n = 0; const put = (x, y, z, r, c, k) => { if (n >= MOST) return; at.setXYZW(n, x, y, z, r); col.setXYZ(n++, c.r * k, c.g * k, c.b * k); }; for (const d of dents) d.t += dt; dents = dents.filter((d) => d.t < 3.2);
      for (const h of heap) { let y = h.y + 0.012 * Math.sin(t * 1.3 + h.ph), x = h.x, z = h.z; for (const d of dents) { const X = h.x - d.x, Z = h.z - d.z, l = Math.hypot(X, Z) + 0.01, k = Math.exp(-l * l * 5) * Math.min(1, d.t * 14) * (d.t < 1.6 ? 1 : Math.max(0, 1 - (d.t - 1.6) / 1.5)); y -= 0.42 * k; const w = Math.exp(-((l - d.t * 3) ** 2) * 9) * Math.max(0, 1 - d.t); y += 0.24 * w; } put(x, y, z, h.r, W, h.c); }
      for (let i = fly.length - 1; i >= 0; i--) { const b = fly[i]; b.t += dt; if (b.t > b.life) { fly.splice(i, 1); continue; } if (!b.lie) { const drag = Math.exp(-dt * (b.air ? 0.2 : 1.1)); b.vx *= drag; b.vz *= drag; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.x < -1.72 && b.z < 1.75 && !b.air) { b.x = -1.72; b.vx *= -0.2; } if (!b.air && b.x < X1 && b.x > BIN.x0 && b.z < BIN.z1 && b.y < 0.95 && b.vy < 0) { b.t = b.life; } if (!b.air && b.x > X1 - 0.1 && b.x < 1.75 && b.z < 3.05 && b.y < 1.25) { b.x = Math.min(b.x, X1 - 0.1); b.vx = 0; } if (b.y < b.r * 0.55 && b.vy < 0) { b.y = b.r * 0.55; b.lie = true; } } const s = Math.min(1, (b.life - b.t) / (b.lie ? 3 : 0.6)); put(b.x, b.lie ? b.y * s : b.y, b.z, b.r * s, b.c, b.k); }
      for (const q of sat) put(q[0], q[1], q[2], q[3], W, 0.98); g.instanceCount = n; at.needsUpdate = col.needsUpdate = true;
    },
    dispose() { G.remove(m); g.dispose(); m.material.dispose(); },
  }; void T; return F;
}
