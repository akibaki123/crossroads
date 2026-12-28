// AUTO, a real button on the machine itself (his 28 Dec): each click one step on, 5 10 15 20 25 and off; the next SPIN begins the run, the button counts down what is left; a click on it while it runs: this spin is the last.
// The run ends by itself when he gets up, when the money doesn't reach, when his line breaks. Free spins go on inside it and aren't counted. It only presses his own SPIN: nothing here knows what will fall.
// A look has it with `auto: { at: [x, y, z], rx, ry, w, h, skin: { body, rim, face, ink, on, metal }, ... }` (the spot's frame, metres: the middle of its back). May be left out: gap: s between two spins; price(): what one costs, where the look keeps its own bet;
//   free: its free spins go on by themselves; many: plays may overlap (plinko); shown(): false while the machine isn't there to be pressed (the shut book); on: what it hangs on (left out: the socket).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gloss } from '../games/shine-kit/stuff.js';
export const STEPS = [5, 10, 15, 20, 25], GAP = 0.35, HOLD = 0.16;   // s between two spins; how long a lever is held down for him
// what it counts, without a page (the check runs it). left: spins still to come; on: they run
export function createAuto() {
  const A = {
    left: 0, on: false, gap: 0, up: 0,
    step() { if (A.on) { A.off(); return; } A.left = STEPS[STEPS.indexOf(A.left) + 1] || 0; },
    off() { A.left = 0; A.on = false; A.gap = A.up = 0; },
    played(cost) { if (!A.left && !A.on) return; A.on = true; if (cost > 0) A.left = Math.max(0, A.left - 1); },
    // every picture while he sits there: s: { idle: the machine waits, free: the next spin costs nothing, self: it makes its free spins itself, rich: the money reaches, gap } -> 'play' | 'poor' | null
    frame(dt, s) { if (!A.on) return null; if (!s.idle) { A.gap = 0; return null; } if (!s.free && A.left <= 0) { A.off(); return null; } if (s.free && s.self) return null; if ((A.gap += dt) < (s.gap ?? GAP)) return null; A.gap = 0; if (!s.free && !s.rich) { A.off(); return 'poor'; } return 'play'; },
  }; return A;
}
const SKIN = { body: '#12206a', rim: '#f8ae28', face: '#0c0814', ink: '#ffe08a', on: '#ffb01a', metal: 0.5 };
export function autoButton(renderer, o) { // one draw: a plate in its rim, on it the word and the number
  const K = { ...SKIN, ...o.skin }, w = o.w, h = o.h, d = o.d ?? 0.09, c = document.createElement('canvas'); c.width = 384; c.height = Math.round(384 * h / w); const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const slab = (W, H, D, z, col) => { const r = Math.min(W, H) * 0.16, a = W / 2 - r, b = H / 2 - r, s = new THREE.Shape(); s.moveTo(-a - r, -b); s.lineTo(-a - r, b); s.quadraticCurveTo(-a - r, b + r, -a, b + r); s.lineTo(a, b + r); s.quadraticCurveTo(a + r, b + r, a + r, b); s.lineTo(a + r, -b); s.quadraticCurveTo(a + r, -b - r, a, -b - r); s.lineTo(-a, -b - r); s.quadraticCurveTo(-a - r, -b - r, -a - r, -b); const e = D * 0.22, g = new THREE.ExtrudeGeometry(s, { depth: D - e * 2, bevelEnabled: true, bevelSize: e, bevelOffset: -e, bevelThickness: e, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, z + e), n = g.attributes.position.count, k = new THREE.Color(col), C = new Float32Array(n * 3), U = new Float32Array(n * 2).fill(-1); for (let i = 0; i < n; i++) k.toArray(C, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); return g; };
  const m0 = Math.min(w, h) * 0.13, face = new THREE.PlaneGeometry(w - m0 * 2, h - m0 * 2).toNonIndexed().translate(0, 0, d + 0.006); face.setAttribute('color', new THREE.BufferAttribute(new Float32Array(face.attributes.position.count * 3).fill(1), 3));
  const g = mergeGeometries([slab(w, h, d * 0.62, 0, K.rim), slab(w - m0, h - m0, d * 0.5, d * 0.5, K.body), face]), U = { uLit: { value: 0 } }, m = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, metalness: K.metal, roughness: 0.32, envMap: gloss(renderer), envMapIntensity: 0.9 });
  m.onBeforeCompile = (s) => { s.uniforms.uLit = U.uLit; s.fragmentShader = 'uniform float uLit;\n' + s.fragmentShader.replace('#include <map_fragment>', 'bool isFace = vMapUv.x >= 0.; if (isFace) diffuseColor *= texture2D(map, vMapUv);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * (isFace ? .6 + uLit * .3 : .22 + uLit * .35);'); }; m.customProgramCacheKey = () => 'bay-auto';
  const mesh = new THREE.Mesh(g, m), box = new THREE.Box3(new THREE.Vector3(-w / 2, -h / 2, -0.02), new THREE.Vector3(w / 2, h / 2, d + 0.06)), R = new THREE.Ray(), I = new THREE.Matrix4(), V = new THREE.Vector3(), N = new THREE.Vector3(); mesh.name = 'auto'; mesh.rotation.set(o.rx || 0, o.ry || 0, 0, 'YXZ'); N.set(0, 0, 1).applyEuler(mesh.rotation);
  let said = '', over = false, down = 0, lit = 0, T = 0; const word = (s, y, size, col) => { let z = size; x.font = `900 ${z}px "Arial Black", "Trebuchet MS", "DejaVu Sans", sans-serif`; const wide = x.measureText(s).width, max = c.width * 0.86; if (wide > max) { z *= max / wide; x.font = `900 ${z}px "Arial Black", "Trebuchet MS", "DejaVu Sans", sans-serif`; } x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = col; x.fillText(s, c.width / 2, y + z * 0.36); };
  const write = (n, on) => { const k = n + '|' + on; if (k === said) return; said = k; const H = c.height; x.fillStyle = on ? K.on : K.face; x.fillRect(0, 0, c.width, H); const ink = on ? K.face : K.ink; if (n === '') word('AUTO', H * 0.5, H * 0.46, ink); else { word('AUTO', H * 0.19, H * 0.26, ink); word(String(n), H * 0.64, H * 0.66, ink); } tex.needsUpdate = true; }; write('', false);
  return {
    mesh, get over() { return over; }, set over(v) { over = v; }, press() { down = 1; }, get text() { return said; },
    hit(ray) { if (!mesh.visible) return null; mesh.updateWorldMatrix(true, false); R.copy(ray.ray).applyMatrix4(I.copy(mesh.matrixWorld).invert()); return R.intersectBox(box, V) ? V.distanceTo(R.origin) : null; },
    frame(dt, A, mine) { T += dt; mesh.visible = !o.shown || !!o.shown(); if (!mesh.visible) return; const n = mine && (A.left || A.on) ? A.left : '', on = mine && A.on; write(n, on); down *= Math.exp(-dt * 11); lit += ((mine && over ? 0.7 : on ? 0.25 + 0.15 * Math.sin(T * 5) : mine && n !== '' ? 0.3 : 0) - lit) * (1 - Math.exp(-dt * 12)); U.uLit.value = lit; mesh.position.set(...o.at).addScaledVector(N, -down * d * 0.45); },
    dispose() { mesh.removeFromParent(); g.dispose(); m.dispose(); tex.dispose(); },
  };
}
