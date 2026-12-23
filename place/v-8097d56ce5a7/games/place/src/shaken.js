// His machine was shoved while he plays: the whole picture is thrown over once, the cabinet knocks, and who did it leans in at the edge he did it from,
// for a moment, as he looks now (a picture of him taken out of the room, which isn't drawn while a game is on).
import * as THREE from 'three';
import { shoveSound } from './sound/thump.js';
const N = 232; let box = null, now = null;
export function shaken({ layer, who, mine, side = 1, crowd, at, renderer, scene, snd, see, show }) {
  const s = side < 0 ? -1 : 1; layer.animate([{ transform: 'none' }, { transform: `translate(${-s * 2.6}%, 0.7%) rotate(${-s * 0.9}deg) scale(1.05)`, offset: 0.11, easing: 'ease-out' }, { transform: `translate(${s * 1.3}%, -0.3%) rotate(${s * 0.45}deg) scale(1.035)`, offset: 0.36, easing: 'ease-in-out' }, { transform: `translate(${-s * 0.5}%, 0) rotate(${-s * 0.15}deg) scale(1.015)`, offset: 0.64, easing: 'ease-in-out' }, { transform: 'none' }], { duration: 520 });
  shoveSound(snd, at.ax, at.az, 5); if (!who || !show) return; const im = face(who, crowd, at, renderer, scene, see, mine); if (!im) return;
  if (!box) { box = document.createElement('div'); box.style.cssText = 'position:fixed;z-index:14;bottom:0;pointer-events:none;width:26vh;'; box.append(document.createElement('canvas'), document.createElement('div')); box.children[0].width = box.children[0].height = N; box.children[0].style.cssText = 'width:100%;display:block;border-radius:50% 50% 0 0;border:.5vh solid #f4e6c4;border-bottom:0;box-sizing:border-box;background:#1a0f0c;'; box.children[1].style.cssText = 'position:absolute;left:0;right:0;bottom:1.2vh;text-align:center;font:900 max(15px,2.7vh) "Trebuchet MS",system-ui,sans-serif;color:#fff6e0;text-shadow:0 .3vh .8vh #000,0 0 .3vh #000;'; document.body.append(box); }
  box.children[0].getContext('2d').drawImage(im, 0, 0); box.children[1].textContent = who.name; box.style.left = s < 0 ? '3vh' : ''; box.style.right = s > 0 ? '3vh' : ''; box.style.display = 'block'; const off = `translate(${s * 60}%, 70%) rotate(${s * 28}deg)`, on = `translate(0, 0) rotate(${-s * 7}deg)`;
  if (now) now.cancel(); now = box.animate([{ transform: off }, { transform: `translate(${-s * 6}%, -5%) rotate(${-s * 11}deg)`, offset: 0.09, easing: 'ease-out' }, { transform: on, offset: 0.16 }, { transform: on, offset: 0.85, easing: 'ease-in' }, { transform: off }], { duration: 1900, fill: 'forwards' }); now.onfinish = () => { box.style.display = 'none'; }; 
}
const cam = new THREE.PerspectiveCamera(33, 1, 0.05, 30), out = document.createElement('canvas'); out.width = out.height = N;
function face(who, crowd, at, renderer, scene, see, mine) {
  try {
    for (let i = 0; i < 6; i++) see(); const w = crowd.get(who.id); if (!w) return null; const h = w.b.k.hc, ex = at.x + Math.sin(at.yaw) * 0.1, ez = at.z + Math.cos(at.yaw) * 0.1; let dx = ex - h.x, dz = ez - h.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; { const y = w.b.yaw + w.b.look; dx = dx * 0.55 + Math.sin(y); dz = dz * 0.55 + Math.cos(y); const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n; }   // (more from the front than from where he plays: his face)
    
    cam.position.set(h.x + dx * 0.95, h.y - 0.1, h.z + dz * 0.95); cam.lookAt(h.x, h.y - 0.05, h.z); w.show(true); const r = Math.min(N, renderer.domElement.width, renderer.domElement.height), k = renderer.getPixelRatio(), hid = []; if (mine && mine.root.visible) { mine.show(false); hid.push(mine); } for (const e of crowd.W.values()) if (e.w !== w && e.w.root.visible) { e.w.show(false); hid.push(e.w); }
    renderer.setViewport(0, 0, r / k, r / k); renderer.setScissor(0, 0, r / k, r / k); renderer.setScissorTest(true); renderer.render(scene, cam); const c = renderer.domElement; out.getContext('2d').drawImage(c, 0, c.height - r, r, r, 0, 0, N, N); renderer.setScissorTest(false); renderer.setViewport(0, 0, c.width / k, c.height / k); for (const q of hid) q.show(true); return out;
  } catch (e) { console.warn('shaken', e); return null; }
}
