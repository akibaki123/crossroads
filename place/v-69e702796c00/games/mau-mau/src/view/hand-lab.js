// THE HAND LAB (?handlab): any pose on both of his hands, every joint on a slider, the grips with their things, and the roll between thumb and
// fingers; whose hands they are, and how far the wrist bends. A test page: nothing in the game uses it. Drag to turn, wheel to come closer;
// KOPIRAJ puts the pose's 18 numbers on the clipboard (youarm.js POSES takes them as they are). Tools read window.__lab.
import * as THREE from 'three';
import { LiveHand, MySleeve, POSES, rollPose, rollAt } from './youarm.js';
import { GRIPS, SPECS } from './grips.js';
import { lookFor } from './thing-looks.js';
import { HELD } from '../things/kinds.js';
import { CAST, CAST_BY_ID } from './cast.js';
import { lookOf } from './bodies.js';
import { useKit } from './mats.js';

const NAMES = ['kažiprst 1', 'kažiprst 2', 'kažiprst 3', 'srednji 1', 'srednji 2', 'srednji 3', 'domali 1', 'domali 2', 'domali 3', 'mali 1', 'mali 2', 'mali 3', 'raširi', 'palac: u stranu', 'palac: ka dlanu', 'palac: okret', 'palac 2', 'palac 3'];
const RANGE = (i) => (i === 12 ? [0, 2.4] : i === 13 ? [-0.6, 1.4] : i === 14 ? [-0.5, 1.6] : i === 15 ? [-3.5, 0] : i > 15 ? [-0.3, 1.4] : i % 3 === 0 ? [-0.4, 1.7] : [0, 1.9]);
export function handLab(root = document.body) {
  const q = new URLSearchParams(location.search); root.innerHTML = '';
  const css = document.createElement('style'); css.textContent = 'body{margin:0;background:#3a4656;overflow:hidden}#hl{position:fixed;right:0;top:0;bottom:0;width:270px;overflow:auto;background:rgba(16,18,24,.86);color:#f2ead6;font:12px system-ui;padding:8px;box-sizing:border-box}#hl label{display:flex;gap:6px;align-items:center;margin:1px 0}#hl label span{width:104px}#hl input[type=range]{flex:1;min-width:0}#hl select,#hl button{background:#2a2e3a;color:#fff;border:1px solid #6a5a3a;border-radius:4px;padding:3px 6px;margin:2px 0;font:inherit}'; root.append(css);
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); root.append(r.domElement); r.toneMapping = THREE.NeutralToneMapping; useKit(r, { place: 'soba' });
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.01, 10); scene.background = new THREE.Color(0x4a5a6c); scene.add(new THREE.HemisphereLight(0xfff0dc, 0x7a6a62, 1.5)); const sun = new THREE.DirectionalLight(0xfff0d8, 2); scene.add(sun);
  const st = { who: q.get('who') || 'zoki', pose: q.get('pose') || 'open', grip: q.get('grip') || '', roll: q.has('roll') ? +(q.get('roll') || 0) : -1, spin: q.has('spin'), bx: 0, by: 0, same: true, p: [new Float32Array(18), new Float32Array(18)], yaw: +(q.get('yaw') ?? 0.4), pitch: +(q.get('pitch') ?? 0.5), d: +(q.get('d') ?? 0.75), t: 0 };
  let H = [], things = [], arms = []; const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.16, 14), new THREE.MeshLambertMaterial({ color: 0xf8f4e6 })); scene.add(paper);
  const X = [0.11, -0.11];   // (seen from behind, +X is to his left)
  function build() {
    for (const h of H) { scene.remove(h.mesh); h.dispose(); } for (const a of arms) { scene.remove(a.mesh); a.mesh.geometry.dispose(); }
    const sp = CAST_BY_ID[st.who] || CAST[0], L = lookOf(sp.id), sk = L.redface ? 0xe48270 : sp.skin;
    H = [1, -1].map((s) => { const h = new LiveHand(s, sk, 1, 1, sp.id); scene.add(h.mesh); return h; });
    arms = [1, -1].map((s) => { const a = new MySleeve({ rSh: 0.06, rEl: 0.044, rWr: 0.0265, sleeveEnd: 1.875, sleeve: new THREE.Color(L.sleeveCol || sp.shirt), cuff: new THREE.Color(L.sleeveCol || sp.shirt).lerp(new THREE.Color(1, 1, 1), 0.5), skin: sk, cloth: 0.17, sides: 22, from: 0.9, seed: s }); a.col.set(a.col0); scene.add(a.mesh); return a; });
  }
  function setPose() {
    for (const t of things) scene.remove(t); things = [];
    if (st.grip && GRIPS[st.grip]) { const G = GRIPS[st.grip], thing = SPECS[st.grip].thing; st.p.forEach((p) => p.set(POSES[G.pose]));
      const mk = () => { if (!HELD[thing]) return lookFor(thing === 'bottle' ? 'bottleB' : thing); const S = HELD[thing].shape, g = new THREE.Group(), m = new THREE.Mesh(S.lathe ? new THREE.LatheGeometry(S.lathe.map((v) => new THREE.Vector2(v[0], v[1])), 20) : new THREE.BoxGeometry(...S.box[1].map((v) => v * 2)), new THREE.MeshLambertMaterial({ color: 0xf4f0e4 })); if (S.box) m.position.set(...S.box[0]); g.add(m); return g; };
      const o = mk(); if (o) { o.quaternion.copy(G.q); o.position.copy(G.t).add(new THREE.Vector3(X[1], 0, 0)); o.scale.setScalar(G.s); scene.add(o); things.push(o); }
    } else st.p.forEach((p) => p.set(POSES[st.pose] || POSES.open)); ui();
  }
  const el = document.createElement('div'); el.id = 'hl'; root.append(el); let hold = 0; // (0 both hands, 1 the left, 2 the right)
  function ui() {
    el.innerHTML = ''; const row = (t, c) => { const l = document.createElement('label'), s = document.createElement('span'); s.textContent = t; l.append(s, c); el.append(l); return c; };
    const sel = (opts, v, f) => { const s = document.createElement('select'); for (const o of opts) { const e = document.createElement('option'); e.value = e.textContent = o; s.append(e); } s.value = v; s.onchange = () => f(s.value); return s; };
    const rng = (lo, hi, v, f) => { const s = document.createElement('input'); s.type = 'range'; s.min = lo; s.max = hi; s.step = 0.01; s.value = v; s.oninput = () => f(+s.value); return s; };
    row('ko', sel(CAST.map((c) => c.id), st.who, (v) => { st.who = v; build(); })); row('poza', sel(Object.keys(POSES).filter((n) => !n.startsWith('g:')), st.pose, (v) => { st.pose = v; st.grip = ''; st.roll = -1; setPose(); })); row('hvat', sel(['', ...Object.keys(GRIPS)], st.grip, (v) => { st.grip = v; st.roll = -1; setPose(); }));
    row('ruka', sel(['obe', 'leva', 'desna'], ['obe', 'leva', 'desna'][hold], (v) => { hold = ['obe', 'leva', 'desna'].indexOf(v); ui(); })); row('motanje', rng(0, 1, Math.max(0, st.roll), (v) => { st.roll = v; st.spin = false; }));
    const b = document.createElement('button'); b.textContent = 'MOTAJ'; b.onclick = () => { st.spin = !st.spin; st.roll = st.spin ? 0 : -1; }; const c = document.createElement('button'); c.textContent = 'KOPIRAJ'; c.onclick = () => navigator.clipboard && navigator.clipboard.writeText(JSON.stringify(Array.from(st.p[hold === 1 ? 0 : 1], (v) => +v.toFixed(3)))); el.append(b, ' ', c);
    row('zglob levo-desno', rng(-0.6, 0.6, st.bx, (v) => { st.bx = v; })); row('zglob gore-dole', rng(-0.6, 0.6, st.by, (v) => { st.by = v; }));
    for (let i = 0; i < 18; i++) row(NAMES[i], rng(...RANGE(i), st.p[hold === 1 ? 0 : 1][i], (v) => { st.roll = -1; if (hold !== 2) st.p[0][i] = v; if (hold !== 1) st.p[1][i] = v; }));
  }
  const _x = new THREE.Vector3(1, 0, 0), _y = new THREE.Vector3(0, 1, 0), _z = new THREE.Vector3(0, 0, 1), W = new THREE.Vector3(), E = new THREE.Vector3(), S = new THREE.Vector3(), at = new THREE.Vector3(), ax = new THREE.Vector3(), rp = new Float32Array(18); let last = 0;
  function frame(now, dt = null) {
    dt = dt ?? Math.min(0.05, (now - last) / 1000 || 0); last = now; st.t += dt; const w = innerWidth, h = innerHeight; if (r.domElement.width !== w || r.domElement.height !== h) { r.setSize(w, h); cam.aspect = w / h; cam.setViewOffset(w, h, 135, 0, w, h); }
    const u = st.spin ? 0.5 - 0.5 * Math.cos(st.t * 3.4) : st.roll, rolling = u >= 0; if (rolling) rollPose(u, rp);
    H.forEach((L, i) => { const m = i ? -1 : 1; L.towardPose(rolling ? rp : st.p[i], dt, dt ? 24 : 0); W.set(X[i], 0, 0); L.fore.set(Math.sin(st.bx) * m, Math.sin(st.by), Math.cos(st.bx) * Math.cos(st.by)).normalize(); L.apply(); L.mesh.matrix.makeTranslation(W.x, 0, 0); E.set(W.x - Math.sin(st.bx) * m * 0.27, -Math.sin(st.by) * 0.27, -0.27 * Math.cos(st.bx)); S.copy(E).add(new THREE.Vector3(m * 0.1, -0.2, -0.1)); arms[i].set(S, E, W, _x, _y); });
    paper.visible = rolling; if (rolling) { rollAt(H[1], at, ax); paper.position.copy(at); paper.position.x += X[1]; paper.quaternion.setFromUnitVectors(_y, ax).multiply(new THREE.Quaternion().setFromAxisAngle(_y, u * 6)); }
    void _z; cam.position.set(Math.sin(st.yaw) * Math.cos(st.pitch), Math.sin(st.pitch), -Math.cos(st.yaw) * Math.cos(st.pitch)).multiplyScalar(st.d).add(at.set(0, 0, 0.06)); cam.lookAt(0, 0, 0.06); sun.position.copy(cam.position).add(new THREE.Vector3(-0.4, 1.2, 0)); r.render(scene, cam);
  }
  let drag = null; r.domElement.onpointerdown = (e) => { drag = [e.clientX, e.clientY]; }; window.addEventListener('pointerup', () => { drag = null; }); window.addEventListener('pointermove', (e) => { if (!drag) return; st.yaw += (e.clientX - drag[0]) * 0.008; st.pitch = Math.max(-1.5, Math.min(1.5, st.pitch + (e.clientY - drag[1]) * 0.008)); drag = [e.clientX, e.clientY]; }); r.domElement.onwheel = (e) => { st.d = Math.max(0.25, Math.min(2, st.d * Math.exp(e.deltaY * 0.001))); };
  build(); setPose(); const loop = (n) => { frame(n); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  return (window.__lab = { st, frame, setPose, build, get hands() { return H; } });
}
