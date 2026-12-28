// What the croupier says, over his head: a word or two for what the world can't show by itself. The same size on the screen from anywhere.
import * as THREE from 'three';
import { canvas } from '../roulette-kit/stuff.js';
export function makeBubble() {
  const c = canvas(768, 112), x = c.getContext('2d'), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, sizeAttenuation: false })); m.center.set(0.5, 0); m.renderOrder = 20; m.visible = false; let left = 0, k = 0;
  return {
    mesh: m,
    // parent, [x, y, z]: his head, or over the door when he is behind it and the listener isn't
    say(text, secs, parent, at) { x.clearRect(0, 0, 768, 112); x.font = '700 44px "Trebuchet MS", system-ui, sans-serif'; const w = Math.min(740, x.measureText(text).width + 56), X = 384 - w / 2; x.fillStyle = '#fffaf0'; x.strokeStyle = '#2a1408'; x.lineWidth = 5; x.beginPath(); x.roundRect(X, 6, w, 78, 36); x.fill(); x.stroke(); x.beginPath(); x.moveTo(368, 82); x.lineTo(384, 106); x.lineTo(402, 82); x.fill(); x.stroke(); x.fillRect(371, 76, 28, 8); x.fillStyle = '#2a1408'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 384, 47, 700); map.needsUpdate = true; parent.add(m); m.position.set(...at); left = secs; },
    hush() { left = 0; },
    frame(dt) { left = Math.max(0, left - dt); k += ((left > 0 ? 1 : 0) - k) * (1 - Math.exp(-dt * 14)); m.visible = k > 0.03; m.scale.set(0.46 * k, 0.067 * k, 1); },
    dispose() { m.removeFromParent(); map.dispose(); m.material.dispose(); },
  };
}
