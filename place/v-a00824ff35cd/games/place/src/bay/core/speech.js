// What somebody of the town says, in a bubble over his head (Mau Mau's own bubbles, its lettering): one at a time a speaker, never in the way of a click. No voices.
//   const S = createSpeech(scene, cam);   S.say(key, text, () => [x, y, z] his mouth, { secs, loud: 'talk' | 'shout' | 'whisper', far })   S.hush(key)   S.on(key)   S.frame(dt)
import * as THREE from 'three';
import { bubbleTex } from '../../../../mau-mau/src/view/labels.js';
import { loadLettering } from '../../../../mau-mau/src/lettering.js';
export function createSpeech(scene, cam) {
  loadLettering(); const L = new Map(), A = new THREE.Vector3(), B = new THREE.Vector3(), ready = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); ready.visible = false; scene.add(ready);
  const drop = (k) => { const b = L.get(k); if (!b) return; L.delete(k); b.s.removeFromParent(); b.s.material.map.dispose(); b.s.material.dispose(); };
  return {
    say(key, text, where, { secs = 0, loud = 'talk', far = 16 } = {}) { drop(key); const tex = bubbleTex(text, loud, -1), s = new THREE.Sprite(ready.material.clone()); s.material.map = tex; s.renderOrder = 31; s.visible = false; const [tx, ty] = tex.userData.tip; s.center.set(tx, 1 - ty); scene.add(s); L.set(key, { s, tx, where, t: 0, secs: secs || Math.max(2.6, 1.6 + text.length * 0.07), far, px: tex.image.height, as: tex.image.width / tex.image.height }); },
    on: (key) => L.has(key), hush: drop, list: L,
    frame(dt) { for (const [k, b] of L) { b.t += dt; if (b.t > b.secs) { drop(k); continue; }
      A.set(...b.where()); const d = Math.max(1, B.setFromMatrixPosition(cam.matrixWorld).distanceTo(A)), pop = Math.min(1, b.t / 0.16), h = b.px * 0.00085 * Math.max(1.3, d) * Math.tan(cam.fov * Math.PI / 360) / 0.7 * (pop < 1 ? pop * (1.25 - 0.25 * pop) + 0.01 : 1);   // (as large in the picture wherever he stands, so it can be read)
      b.s.visible = d < b.far; b.s.position.copy(A); b.s.scale.set(h * b.as, h, 1); { const e = cam.projectionMatrix.elements, z = -B.copy(A).applyMatrix4(cam.matrixWorldInverse).z, w = h * b.as * e[0] / z, x = B.x * e[0] / z; b.s.center.x = z > 0.3 && x < 1 ? Math.min(0.8, Math.max(b.tx, 1 - (0.985 - x) / w)) : b.tx; }   // (at the right edge of the picture it moves in, so that all of it is read)
      b.s.material.opacity = Math.min(1, (b.secs - b.t) / 0.2); } },
  };
}
