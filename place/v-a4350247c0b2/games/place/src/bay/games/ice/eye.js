// The great moment (nine alike, pulled by a player): one eye of the mammoth opens, finds whoever pulled, he breathes out over the square, the eye shuts. He stays frozen; nothing else of him moves.
import * as THREE from 'three';
const V = THREE.Vector3, sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const TIMES = { open: 2.4, find: 3.6, breath: 6.4, cold: 7.8, shut: 13.2, end: 16 };   // s
export function eyeOf(ctx, G) {
  const place = ctx.place, SIDE = 'right', M = place && place.mammoth, ball = M && M.getObjectByName('eye_' + SIDE); if (!ball) return null;   // (the plain stand-in place has no mammoth)
  G.updateWorldMatrix(true, false); M.updateMatrixWorld(true);
  const at = ball.getWorldPosition(new V()), rest = ball.quaternion.clone(), restDir = new V(0, 1, 0).applyQuaternion(rest), up = new V(0, 1, 0), d = new V(), q = new THREE.Quaternion(), one = new THREE.Quaternion(), P = new V(), local = (v) => G.worldToLocal(v.clone());
  // looks at a point of the bay, as far as an eye turns
  const lookAt = (p, k) => { P.set(...p); ball.parent.worldToLocal(P).sub(ball.position).normalize(); const a = restDir.angleTo(P); if (a > 0.62) P.lerpVectors(restDir, P, 0.62 / a).normalize(); d.lerpVectors(restDir, P, k).normalize(); q.setFromUnitVectors(restDir, d); ball.quaternion.copy(one.copy(q).multiply(rest)); };
  // his breath: soft balls of cold out of his mouth, down over the square and away
  const n = [44, 70, 96][ctx.quality] || 70, base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); const s = new Float32Array(n * 4); for (let i = 0; i < n; i++) { s[i * 4] = i / n; for (let k = 1; k < 4; k++) s[i * 4 + k] = (Math.sin(i * (12.9 + k * 7.7) + k) * 43758.5) % 1; } g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const mouth = local(at).add(new V(1.6, -4.4, 1.6)), U = { uT: { value: -1 }, uO: { value: mouth } }, m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aS; uniform float uT; uniform vec3 uO; varying vec2 vP; varying float vA, vS; void main() { float t = uT - aS.x * 3.4, life = 6.6, u = clamp(t / life, 0.0, 1.0); vec4 r = aS * 1.0; float run = (6.5 + 9.0 * abs(r.y)) * (1.0 - exp(-max(t, 0.0) * 0.62)); vec3 o = uO + vec3(r.z * (1.5 + run * 0.55), 0.0, run); float floorY = 0.7 + abs(r.w) * 1.5; o.y = max(floorY, uO.y + r.w * 0.4 - run * 0.62 - t * 0.35) + u * u * 0.8;
      float size = 0.9 + 4.6 * sqrt(u); vP = position.xy * 2.0; vS = r.y * 9.0; vA = t < 0.0 || t > life ? 0.0 : smoothstep(0.0, 0.06, u) * (1.0 - smoothstep(0.45, 1.0, u)); vec4 mv = modelViewMatrix * vec4(o, 1.0); vA *= smoothstep(0.6, 3.0, -mv.z); mv.xy += position.xy * size; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vP; varying float vA, vS; void main() { float d = length(vP), w = sin(vP.x * 4.0 + vS) * sin(vP.y * 4.6 - vS) * 0.16, a = smoothstep(1.0, 0.15, d + w) * vA * 0.42; if (a < 0.004) discard; gl_FragColor = vec4(mix(vec3(0.62, 0.8, 0.95), vec3(0.95, 0.99, 1.0), 0.5 + 0.5 * vP.y), a);
      #include <colorspace_fragment>
    }` }), cloud = new THREE.Mesh(g, m); cloud.frustumCulled = false; cloud.visible = false; cloud.renderOrder = 6; G.add(cloud);
  const square = G.localToWorld(new V(0.5, 0, 8)).toArray();
  return {
    at: local(at), mouth,
    // who: his head, or null. snow: dust shaken off his brow. all of it in game time
    async run(who, snow) {
      const T = TIMES, open = { k: 0 }; ctx.sound('ice_eye', at.toArray()); snow();
      await ctx.stage.go(T.end, (u) => {
        const t = u * T.end, k = sm(0.2, T.open, t) * 0.9 + 0.1 * sm(T.find, T.find + 0.4, t), blink = Math.max(0, 1 - Math.abs(t - 5.3) / 0.28), shut = sm(T.shut, T.shut + 1.9, t); open.k = k * (1 - blink * 0.9) * (1 - shut); place.openEye(SIDE, open.k);
        const p = who(), far = G.localToWorld(P.clone().set(-9, 2, 16)).toArray(), a = sm(T.find - 0.9, T.find - 0.45, t) , mix = far.map((v, i) => v + (p[i] - v) * a); lookAt(mix, sm(0.5, 1.2, t) * (1 - shut * 0.8));
        U.uT.value = t - T.breath; cloud.visible = U.uT.value > 0 && U.uT.value < 10.2;
        if (t >= T.breath && !open.b) { open.b = 1; ctx.sound('ice_breath', at.toArray()); }
        if (t >= T.cold && !open.c) { open.c = 1; ctx.freeze(0.55, square); }
      }); this.rest();
    },
    rest() { place.openEye(SIDE, 0); ball.quaternion.copy(rest); cloud.visible = false; },
    dispose() { this.rest(); cloud.removeFromParent(); g.dispose(); base.dispose(); m.dispose(); },
  };
}
