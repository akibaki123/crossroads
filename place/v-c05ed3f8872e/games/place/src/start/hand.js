// The bouncer's right hand on the card (grip.js: the one pose), drawn once a layout into its own canvas that lies over the card: thumb on its face, fingers behind
// it (the card itself is there as a thing that only hides), the sleeve running off toward him, a soft shadow under the thumb.
import * as THREE from 'three';
import { LiveHand, MySleeve } from '../../../mau-mau/src/view/youarm.js';
import { useKit } from '../../../mau-mau/src/view/mats.js';
import { GRIP, THICK, matrixOf } from './grip.js';

export const SKIN = 0x6a432d;
export function createHand(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true }); renderer.setClearColor(0, 0); renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(18, 1, 0.1, 30);
  scene.add(new THREE.HemisphereLight(0xe8dcf0, 0x4a2a30, 1.25)); for (const [x, y, z, c, k] of [[-2, 3, 4, 0xfff0dc, 2.4], [4, -1, 2, 0xff8ab8, 1.0], [-3, 1, -3, 0xa8bcff, 1.2]]) { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); scene.add(l); }
  const M = matrixOf(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), W = new THREE.Vector3(); M.extractBasis(X, Y, Z); W.setFromMatrixPosition(M);
  const hand = new LiveHand(-1, SKIN, 1, 1); hand.pose.set(GRIP.pose);
  const E = W.clone().add(new THREE.Vector3(0.21, -0.14, -0.05)), S = E.clone().add(new THREE.Vector3(0.2, -0.2, 0.02));
  hand.wrist(E, W, X, Y, Z).apply(); hand.mesh.matrix.copy(M); hand.mesh.matrixWorldNeedsUpdate = true; scene.add(hand.mesh);
  const sleeve = new MySleeve({ sleeve: 0x17161d, cuff: 0xe9e6dc, skin: SKIN, sleeveEnd: 1.8, rSh: 0.062, rEl: 0.047, rWr: 0.029, sides: 22, seed: 3 }); sleeve.set(S, E, W, X, Y); if (sleeve.mesh.matrixAutoUpdate) sleeve.mesh.updateMatrix(); sleeve.mesh.frustumCulled = false; scene.add(sleeve.mesh);
  const card = new THREE.Mesh(new THREE.BoxGeometry(1, 1, THICK - 0.0012), new THREE.MeshBasicMaterial({ colorWrite: false })); card.renderOrder = -2; scene.add(card);
  const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(10,6,14,.55)'); g.addColorStop(1, 'rgba(10,6,14,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.034), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false })); shade.position.set(-0.024, -0.004, 0.0002); shade.rotation.z = -0.5; shade.renderOrder = -1; scene.add(shade);
  return {
    hand, scene,
    // o: w, h (CSS px of the canvas), pr, k (px of one metre of the hand), at [x, y] (where the card's right edge at the thumb is in the canvas, px),
    // top, bottom (the card's top and bottom edge, px from the canvas's top)
    draw({ w, h, pr, k, at, top, bottom }) {
      renderer.setPixelRatio(pr); renderer.setSize(w, h, false); const D = h / k / 2 / Math.tan(cam.fov * Math.PI / 360); cam.aspect = w / h; cam.position.set(0, 0, D); cam.setViewOffset(w, h, w / 2 - at[0], h / 2 - at[1], w, h); cam.updateProjectionMatrix();
      const y0 = (at[1] - top) / k, y1 = (at[1] - bottom) / k; card.scale.set(1, y0 - y1, 1); card.position.set(-0.5, (y0 + y1) / 2, -THICK / 2 - 0.0002); useKit(renderer, { place: 'soba' }); renderer.render(scene, cam);
    },
    info: () => renderer.info.render,
    dispose() { hand.dispose(); sleeve.mesh.geometry.dispose(); sleeve.mesh.material.dispose(); card.geometry.dispose(); card.material.dispose(); shade.geometry.dispose(); shade.material.dispose(); blob.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
