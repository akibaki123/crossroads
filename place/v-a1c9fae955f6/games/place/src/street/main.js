// The street's own test page: street.html. ?lang=en · ?shot=1..5 holds one picture · ?t=<s> starts there · ?stats · ?film (the clock is the tool's).
import * as THREE from 'three';
import { createStreet } from './index.js';

const P = new URLSearchParams(location.search), canvas = document.getElementById('street'), stats = document.getElementById('stats'), btn = document.getElementById('lang');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: P.has('film') });
renderer.setPixelRatio(P.has('film') ? 1 : Math.min(2, devicePixelRatio));
const n = +P.get('shot'), street = createStreet({ lang: P.get('lang') === 'en' ? 'en' : 'sr', shot: n >= 1 && n <= 5 ? n - 1 : null });
const size = () => { renderer.setSize(innerWidth, innerHeight); street.resize(innerWidth, innerHeight); };
size(); street.start(renderer); addEventListener('resize', () => { size(); street.render(); });
const label = () => { btn.textContent = street.lang === 'sr' ? 'EN' : 'SR'; document.documentElement.lang = street.lang; };
btn.addEventListener('click', () => { street.setLang(street.lang === 'sr' ? 'en' : 'sr'); label(); street.render(); }); label();
if (P.has('t')) street.seek(+P.get('t'));
window.__street = { street, renderer };
if (P.has('film')) { btn.style.display = 'none'; window.__film = { renderer, reset: () => street.seek(0), step: (dt) => street.step(dt), render: () => street.render() }; street.render(); }
else {
  let was = performance.now();
  renderer.setAnimationLoop((now) => { const dt = Math.min(0.1, Math.max(0, (now - was) / 1000)); was = now; street.frame(dt); if (P.has('stats')) { stats.style.display = 'block'; stats.textContent = `shot ${street.shot + 1}  draws ${renderer.info.render.calls}  tris ${renderer.info.render.triangles}`; } });
}
