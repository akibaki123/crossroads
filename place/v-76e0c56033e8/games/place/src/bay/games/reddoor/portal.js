// THE HOLE IN THE HOUSE: whatever stands in another scene, seen through the doorway from where the eye really is. The other scene is drawn into a picture of the screen's size, only where the doorway is, and that picture is laid over a box behind the door; once the eye is through, over everything.
//   const p = createPortal({ renderer, scene, camera, group, high }); p.look(world.scene) · p.on(bool) · p.flare, p.k  how much bare light, how bright · p.inside() -> the eye is behind the doorway · p.frame() · p.toWorld(v) / p.ray(ray)
import { drawn } from '../../core/breath.js';
import * as THREE from 'three';
import { DOOR, ROOM } from './table.js';
export function createPortal({ renderer, scene, camera, group, high }) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: high ? 4 : 0 }), vcam = new THREE.PerspectiveCamera(); vcam.matrixAutoUpdate = false; rt.scissorTest = true;
  const u = { uMap: { value: rt.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uFlare: { value: 1 }, uK: { value: 0 }, uT: { value: 0 } }, frag = `uniform sampler2D uMap; uniform vec2 uRes; uniform float uFlare, uK, uT; void main() { vec2 q = gl_FragCoord.xy / uRes; vec3 c = texture2D(uMap, q).rgb; gl_FragColor = vec4(mix(c, vec3(1.7, 1.25, .72), uFlare) * uK, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
  const M = ROOM, g = new THREE.BufferGeometry(); { const O = [], v = []; for (let i = 0; i <= 10; i++) { const a = -0.02 + i / 10 * 2.1; O.push([M.x + Math.cos(a) * M.r, M.z0 - Math.max(0, Math.sin(a)) * M.r]); } O.push([O[10][0], M.z0]); const y0 = 0.001, y1 = M.y1; O.forEach((p, i) => { const q = O[i + 1]; if (!q) return; v.push(p[0], y0, p[1], q[0], y0, q[1], q[0], y1, q[1], p[0], y0, p[1], q[0], y1, q[1], p[0], y1, p[1]); for (const y of [y0, y1]) v.push(M.x, y, M.z0, p[0], y, p[1], q[0], y, q[1]); }); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); }   // (just what the leaf needs to swing in: the town's own wall stands close behind)
  const shell = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: frag })), f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); shell.visible = false; group.add(shell);
  const full = new THREE.Mesh(f, new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: frag })); full.frustumCulled = false; full.renderOrder = 1e6; full.visible = false; scene.add(full);
  let other = null, hid = null, lit = false; const door = new THREE.Matrix4().makeTranslation(DOOR.x, DOOR.sill, DOOR.z), A = new THREE.Matrix4(), I = new THREE.Matrix4(), s2 = new THREE.Vector2(), c4 = new THREE.Vector4(), v = new THREE.Vector3(), PM = new THREE.Matrix4(), corners = [[-1, 0], [1, 0], [-1, 1], [1, 1]];
  const place = () => I.copy(A.multiplyMatrices(group.matrixWorld, door)).invert();
  function draw(r, cam, all) {
    if (!other) return; r.getDrawingBufferSize(s2); if (rt.width !== s2.x || rt.height !== s2.y) { rt.setSize(s2.x, s2.y); rt.scissorTest = true; } u.uRes.value.copy(s2); place(); vcam.fov = cam.fov; vcam.aspect = cam.aspect; vcam.near = 0.1; vcam.far = 900; vcam.updateProjectionMatrix(); vcam.matrix.multiplyMatrices(I, cam.matrixWorld); vcam.matrixWorldNeedsUpdate = true;
    let x0 = 0, y0 = 0, x1 = s2.x, y1 = s2.y; if (!all) { PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(A); let a = 1, b = 1, c = -1, d = -1, ok = true; for (const [q, h] of corners) { c4.set(q * DOOR.w / 2, h * DOOR.h, 0, 1).applyMatrix4(PM); if (c4.w < 0.05) { ok = false; break; } a = Math.min(a, c4.x / c4.w); c = Math.max(c, c4.x / c4.w); b = Math.min(b, c4.y / c4.w); d = Math.max(d, c4.y / c4.w); } if (ok) { x0 = Math.max(0, Math.floor((a + 1) / 2 * s2.x) - 2); x1 = Math.min(s2.x, Math.ceil((c + 1) / 2 * s2.x) + 2); y0 = Math.max(0, Math.floor((b + 1) / 2 * s2.y) - 2); y1 = Math.min(s2.y, Math.ceil((d + 1) / 2 * s2.y) + 2); if (x1 <= x0 || y1 <= y0) return; } }
    rt.scissor.set(x0, y0, x1 - x0, y1 - y0); const was = r.getRenderTarget(), au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; if (!lit) { r.shadowMap.needsUpdate = true; lit = true; } r.setRenderTarget(rt); r.state.buffers.depth.setMask(true); r.render(other, vcam); r.setRenderTarget(was); r.shadowMap.autoUpdate = au;
  }
  shell.onBeforeRender = (r, s, cam) => draw(r, cam, false); full.onBeforeRender = (r, s, cam) => draw(r, cam, true);
  const shut = (yes) => { if (yes && !hid) { hid = scene.children.filter((c) => c !== full && c.visible && !c.isLight); for (const c of hid) c.visible = false; full.visible = true; } else if (!yes && hid) { for (const c of hid) c.visible = true; hid = null; full.visible = false; } };   // (inside, nothing of the town is drawn)
  const P = {
    u, set flare(x) { u.uFlare.value = x; }, set k(x) { u.uK.value = x; }, look(s) { other = s; }, get through() { return !!hid; },
    on(yes) { shell.visible = yes; if (!yes) shut(false); },
    // his eye: past the doorway's plane or not (only for who may go in)
    frame(may) { if (!shell.visible) return; v.copy(camera.position).applyMatrix4(place()); shut(may && v.z < 0.02 && v.z > -400); },
    ray(ray, out) { return out.copy(ray).applyMatrix4(place()); },
    // everything made ready while nobody waits for it: programs, buffers, its one shadow
    async warm() { const was = renderer.getRenderTarget(); vcam.position.set(0, 0, 0); renderer.setRenderTarget(rt); let p = null; try { p = renderer.compileAsync(other, vcam); } finally { renderer.setRenderTarget(was); } await p; await drawn(renderer); const n = renderer.shadowMap.needsUpdate; shell.visible = true; p = renderer.compileAsync(shell, camera, scene); shell.visible = false; await p; full.visible = true; p = renderer.compileAsync(full, camera, scene); full.visible = false; await p; await drawn(renderer); lit = true; draw(renderer, camera, true); await drawn(renderer); lit = false; draw(renderer, camera, true); await drawn(renderer); if (n || !renderer.shadowMap.autoUpdate) renderer.shadowMap.needsUpdate = true; },   // (the town's own still shadow is drawn once more: ours may have taken its turn)
    dispose() { shut(false); shell.removeFromParent(); full.removeFromParent(); g.dispose(); f.dispose(); shell.material.dispose(); full.material.dispose(); rt.dispose(); },
  }; return P;
}
