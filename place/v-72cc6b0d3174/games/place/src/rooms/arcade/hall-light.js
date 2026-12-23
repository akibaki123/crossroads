// What the hall's doors let through onto this room's floor: a little under them and through the glass, a long warm patch as they open. d: the door point (arcade.hall)
import * as THREE from 'three';
export function hallLight(kit, d) {
  if (!d.to) return { frame() {} };
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), im = x.createImageData(64, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) { const v = j / 127, u = Math.abs(i / 31.5 - 1), w = 0.62 + 0.36 * v, e = Math.max(0, Math.min(1, (w - u) / (0.05 + 0.4 * v))), k = e * e * (3 - 2 * e) * Math.pow(1 - v, 1.35), q = (j * 64 + i) * 4; im.data[q] = 255; im.data[q + 1] = 255; im.data[q + 2] = 255; im.data[q + 3] = 255 * k; } x.putImageData(im, 0, 0);   // (from the sill at the top of the picture outward: wider, softer, weaker)
  const t = new THREE.CanvasTexture(c), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, color: 0xffa850, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })), s = Math.sin(d.yaw), k = Math.cos(d.yaw); m.renderOrder = 4; m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, d.yaw, 0); kit.group.add(m);
  return { frame() { const D = d.D, o = D ? Math.min(1, D.open) : 0, L = 0.55 + 2.1 * o; m.scale.set(d.w * (1.05 + 0.5 * o), L, 1); m.position.set(d.x - s * L / 2, d.y + 0.017, d.z - k * L / 2); m.material.opacity = 0.2 + 0.34 * o; } };
}
