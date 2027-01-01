// WHAT IS DONE TO THE PLANETS, AS ONE SEES IT (change.js says how each stands): the glow and frost round them, the pieces of a blown one, the shell of light off the Sun, and what he works them with:
// the planet he has picked wears a ring, five round signs under it: flame, snowflake, turning arrow, burst, arrow back. All readable with no words. What is picked is his own; what is done is everybody's.
// Bodies are whatever list it is given ({ id, x, y, z, r }, the room's metres), so whoever moves them (trip.js now, the gravity engine later) they look as they were left.
import * as THREE from 'three';
import { t as word } from '../../words.js';
import { IDS, FEEL, level, changed, stateOf, squash, shellAt, swell } from './change.js';
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const BUTTONS = ['heat', 'cool', 'spin', 'boom', 'reset', 'age', 'heavy', 'light', 'grab', 'away', 'slow', 'stop', 'fast', 'star', 'hole'];
const at_ = (L) => L.map((n) => BUTTONS.indexOf(n));
// the signs as they stand under what is picked, three rows: what it is (heat, spin ...), where it is (weight, way, hand), and everything's (time, something new). k: what it is
const rows = (id, k) => {
  const star = k === 's' || k === 'n', hole = k === 'h';
  const a = hole ? ['reset'] : id === 'sunce' ? ['heat', 'cool', 'spin', 'boom', 'age', 'reset'] : star ? ['boom', 'reset'] : ['heat', 'cool', 'spin', 'boom', 'reset'];
  const b = ['heavy', 'light', 'grab', 'away'];
  return [a, b, ['slow', 'stop', 'fast', 'star', 'hole']].map(at_);
};
const DOTS = 180, SCARS = 1500, BEAMS = 8;
const HOME = [0, 3.9, 0];   // where the arrow back floats on its own when something has been done and nothing is picked
const COLOR = { sunce: 0xffb040, mesec: 0x9a9894, merkur: 0x96826e, venera: 0xd8aa66, zemlja: 0x3f6fae, mars: 0xbe5c30, jupiter: 0xc9a27c, saturn: 0xd8bc88, uran: 0x84c4d0, neptun: 0x3a66c8 };
const N = 90;   // pieces to a blown body
const rnd = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
const cloudBy = (h) => (h < -1 ? mix(0, 0.35, h + 2) : h < 0 ? mix(0.35, 0.6, h + 1) : h < 1 ? mix(0.6, 0.75, h) : mix(0.75, 0, h - 1));

// --- the five signs, drawn once a level
function sign(k, lv, dim) {
  if (k > 5) return more(k, lv, dim);
  const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'), col = ['#ff8a2a', '#8fd4ff', '#ffd45a', '#ff5348', '#ffffff', '#ff9a6a'][k]; g.globalAlpha = dim ? 0.3 : 1;
  g.beginPath(); g.arc(80, 80, 74, 0, 7); g.fillStyle = 'rgba(10,8,24,0.82)'; g.fill(); g.lineWidth = 7; g.strokeStyle = col; g.stroke(); g.fillStyle = col; g.lineCap = g.lineJoin = 'round';
  const line = (w, ...p) => { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); };
  if (k === 0) { g.beginPath(); g.moveTo(84, 26); g.bezierCurveTo(90, 54, 122, 62, 116, 96); g.bezierCurveTo(112, 118, 98, 128, 80, 128); g.bezierCurveTo(56, 128, 42, 112, 44, 92); g.bezierCurveTo(46, 74, 60, 68, 60, 50); g.bezierCurveTo(72, 58, 76, 68, 76, 76); g.bezierCurveTo(88, 66, 90, 46, 84, 26); g.fill(); g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(82, 78); g.bezierCurveTo(100, 96, 102, 120, 80, 122); g.bezierCurveTo(60, 120, 62, 102, 72, 94); g.bezierCurveTo(76, 90, 82, 86, 82, 78); g.fill(); }
  if (k === 1) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, p = (r, da = 0) => [80 + Math.cos(a + da) * r, 80 + Math.sin(a + da) * r]; line(9, [80, 80], p(50)); line(7, p(46, 0.3), p(32), p(46, -0.3)); }
  if (k === 2) { g.lineWidth = 12; g.strokeStyle = col; g.beginPath(); g.arc(80, 76, 38, 0.5, 5.4); g.stroke(); const a = 5.4, x = 80 + Math.cos(a) * 38, y = 76 + Math.sin(a) * 38; g.beginPath(); g.moveTo(x + 26, y + 12); g.lineTo(x - 14, y + 14); g.lineTo(x + 8, y - 22); g.fill(); g.lineWidth = 6; g.beginPath(); g.ellipse(80, 76, 17, 9 + (2 - lv) * 4, 0, 0, 7); g.stroke(); }
  if (k === 3) { g.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2 - 1.57, r = i % 2 ? 24 : i % 4 ? 44 : 56; g[i ? 'lineTo' : 'moveTo'](80 + Math.cos(a) * r, 80 + Math.sin(a) * r); } g.fill(); g.fillStyle = '#ffd45a'; g.beginPath(); g.arc(80, 80, 15, 0, 7); g.fill(); }
  if (k === 4) { line(13, [58, 54], [100, 54]); g.beginPath(); g.arc(98, 78, 24, -1.57, 1.57); g.stroke(); line(13, [98, 102], [60, 102]); g.beginPath(); g.moveTo(34, 54); g.lineTo(66, 30); g.lineTo(66, 78); g.fill(); }
  if (k === 5) { line(10, [54, 34], [106, 34]); line(10, [54, 118], [106, 118]); line(7, [62, 38], [62, 52], [98, 100], [98, 114]); line(7, [98, 38], [98, 52], [62, 100], [62, 114]); g.beginPath(); g.moveTo(66, 114); g.lineTo(80, 92); g.lineTo(94, 114); g.fill(); }
  const dots = k === 5 ? 3 : k < 3 ? 2 : 0;
  if (lv > 0) for (let i = 0; i < dots; i++) { g.beginPath(); g.arc(80 + (i - (dots - 1) / 2) * 28, 142, 9, 0, 7); g.fillStyle = i < lv ? col : 'rgba(10,8,24,0.9)'; g.fill(); g.lineWidth = 3; g.strokeStyle = col; g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// gravity's signs: a weight (up, down), a hand, a cross, slower, stop / go, faster, a new star and a new black hole with a plus. (Exact values are for a panel, later: every act takes any number)
function more(k, lv, dim) {
  const n = BUTTONS[k], c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'), col = { heavy: '#e0b0ff', light: '#e0b0ff', grab: '#8fffb0', away: '#ff5348', slow: '#ffffff', stop: '#ffffff', fast: '#ffffff', star: '#ffe080', hole: '#c890ff' }[n]; g.globalAlpha = dim ? 0.3 : 1;
  g.beginPath(); g.arc(80, 80, 74, 0, 7); g.fillStyle = 'rgba(10,8,24,0.82)'; g.fill(); g.lineWidth = 7; g.strokeStyle = col; g.stroke(); g.fillStyle = col; g.lineCap = g.lineJoin = 'round';
  const line = (w, ...p) => { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); }, fill = (...p) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); }, dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  if (n === 'heavy' || n === 'light') { fill([34, 122], [48, 68], [92, 68], [106, 122]); g.lineWidth = 10; g.strokeStyle = col; g.beginPath(); g.arc(70, 58, 12, 0, 7); g.stroke(); if (n === 'heavy') { line(11, [122, 112], [122, 56]); fill([104, 62], [122, 34], [140, 62]); } else { line(11, [122, 42], [122, 96]); fill([104, 90], [122, 118], [140, 90]); } }
  if (n === 'grab') { dot(80, 50, 17); g.lineWidth = 13; g.strokeStyle = col; g.beginPath(); g.moveTo(36, 72); g.bezierCurveTo(40, 120, 66, 126, 80, 126); g.bezierCurveTo(94, 126, 120, 120, 124, 72); g.stroke(); line(13, [80, 126], [80, 142]); }
  if (n === 'away') { line(17, [50, 50], [110, 110]); line(17, [110, 50], [50, 110]); }
  if (n === 'slow') { fill([78, 46], [30, 80], [78, 114]); fill([130, 46], [82, 80], [130, 114]); }
  if (n === 'fast') { fill([30, 46], [78, 80], [30, 114]); fill([82, 46], [130, 80], [82, 114]); if (lv > 0) { g.font = 'bold 30px system-ui'; g.textAlign = 'center'; g.fillText('x' + [1, 2, 4, 8, 16][Math.min(4, lv)], 80, 144); } }
  if (n === 'stop') { if (lv > 0) fill([56, 40], [122, 80], [56, 120]); else { g.fillRect(50, 46, 22, 68); g.fillRect(90, 46, 22, 68); } }
  if (n === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - 1.57, r = i % 2 ? 19 : 46; g[i ? 'lineTo' : 'moveTo'](68 + Math.cos(a) * r, 90 + Math.sin(a) * r); } g.fill(); }
  if (n === 'hole') { g.lineWidth = 11; g.strokeStyle = col; g.beginPath(); g.ellipse(68, 90, 52, 19, -0.3, 0, 7); g.stroke(); g.fillStyle = '#000'; dot(68, 90, 27); g.lineWidth = 5; g.stroke(); g.beginPath(); g.arc(68, 90, 27, 0, 7); g.strokeStyle = '#fff'; g.stroke(); }
  if (n === 'star' || n === 'hole') { line(12, [120, 26], [120, 62]); line(12, [102, 44], [138, 44]); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const ringTex = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.strokeStyle = '#ffe2a8'; g.lineWidth = 5; g.shadowColor = '#ffb040'; g.shadowBlur = 10; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(128, 128, 116, i * Math.PI / 2 + 0.22, (i + 1) * Math.PI / 2 - 0.22); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

export function createChange({ sol, matrixOf }) {
  const G = new THREE.Group(); G.name = 'changing planets';
  // soft lights and rings, one draw: aP [middle, half size], aC [colour, kind: 0 a halo, 1 a ring, 2 a puff]
  const M = 640, ig = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(2, 2); ig.index = quad.index; ig.setAttribute('position', quad.attributes.position);
  const aP = new THREE.InstancedBufferAttribute(new Float32Array(M * 4), 4), aC = new THREE.InstancedBufferAttribute(new Float32Array(M * 4), 4); aP.setUsage(THREE.DynamicDrawUsage); aC.setUsage(THREE.DynamicDrawUsage); ig.setAttribute('aP', aP); ig.setAttribute('aC', aC);
  const halos = new THREE.Mesh(ig, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 aP, aC; varying vec2 vQ; varying vec4 vC; void main() { vQ = position.xy; vC = aC; vec4 v = viewMatrix * modelMatrix * vec4(aP.xyz, 1.0); v.xy += position.xy * aP.w; gl_Position = projectionMatrix * v; vC.rgb *= 0.15 + 0.85 * smoothstep(0.8, 2.6, -v.z / max(0.001, aP.w)); }',
    fragmentShader: `varying vec2 vQ; varying vec4 vC; void main() { float d = length(vQ); if (d > 1.0) discard; float a = vC.w < 0.5 ? pow(1.0 - d, 1.7) + 0.45 * smoothstep(0.55, 0.36, d) * smoothstep(0.2, 0.36, d) : vC.w < 1.5 ? exp(-pow((d - 0.8) / 0.09, 2.0)) + 0.25 * smoothstep(0.8, 0.3, d) * smoothstep(0.0, 0.3, d) : (1.0 - d * d) * (1.0 - d * d); gl_FragColor = vec4(vC.rgb * a, 1.0);
      #include <colorspace_fragment>
    }` })); halos.frustumCulled = false; halos.renderOrder = 6; halos.name = 'their glow'; G.add(halos);
  // the pieces
  const rg = new THREE.IcosahedronGeometry(1, 0); { const p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.7 + 0.6 * rnd(Math.round(p.getX(i) * 9) + 17 * Math.round(p.getY(i) * 9), Math.round(p.getZ(i) * 9)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } rg.computeVertexNormals(); }
  const hot = new THREE.InstancedBufferAttribute(new Float32Array(IDS.length * N), 1); hot.setUsage(THREE.DynamicDrawUsage); rg.setAttribute('aHot', hot);
  const rocks = new THREE.InstancedMesh(rg, new THREE.ShaderMaterial({ uniforms: { uSun: { value: new THREE.Vector3() } }, vertexShader: 'attribute float aHot; varying vec3 vN, vW, vC; varying float vH; void main() { vH = aHot; vC = instanceColor; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vN, vW, vC; varying float vH; uniform vec3 uSun; void main() { vec3 n = normalize(vN); float d = max(0.0, dot(n, normalize(uSun - vW))); float face = fract(n.x * 3.7 + n.y * 5.1 + n.z * 2.3); vec3 c = vC * (0.06 + 0.5 * d) * (0.55 + 0.7 * face) + mix(vec3(0.6, 0.05, 0.0), vec3(1.0, 0.42, 0.06), vH) * vH * (0.2 + 0.9 * face * face); gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }), IDS.length * N); rocks.setColorAt(0, new THREE.Color(1, 1, 1)); rocks.count = 0; rocks.frustumCulled = false; rocks.name = 'pieces'; G.add(rocks);
  // the Sun's shell
  const su = { uA: { value: 0 }, uBlue: { value: 0 } }, shell = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.ShaderMaterial({ uniforms: su, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN, vW; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vN, vW; uniform float uA, uBlue; void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW))); gl_FragColor = vec4(mix(mix(vec3(1.0, 0.5, 0.18), vec3(1.0, 0.9, 0.7), f), mix(vec3(0.45, 0.35, 1.0), vec3(0.8, 0.95, 1.0), f), uBlue) * (0.09 + 0.5 * f * f) * (1.0 + 0.35 * uBlue) * uA, 1.0);
      #include <colorspace_fragment>
    }` })); shell.frustumCulled = false; shell.renderOrder = 7; shell.name = 'the Sun going'; shell.visible = false; G.add(shell);
  // what a laser has burnt: dots run together along the line, lying on the body (char under, the glow cooling to a red scar)
  const sg = new THREE.PlaneGeometry(2, 2), sHot = new THREE.InstancedBufferAttribute(new Float32Array(SCARS), 1); sHot.setUsage(THREE.DynamicDrawUsage); sg.setAttribute('aHot', sHot);
  const scarMat = (frag, blending) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending,
    vertexShader: 'attribute float aHot; varying vec2 vQ; varying float vH; void main() { vQ = position.xy; vH = aHot; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vQ; varying float vH; void main() { float d = length(vQ); if (d > 1.0) discard; ${frag}
      #include <colorspace_fragment>
    }` });
  const scars = new THREE.InstancedMesh(sg, scarMat('gl_FragColor = vec4(0.02, 0.0, 0.0, 0.62 * smoothstep(1.0, 0.4, d));', THREE.NormalBlending), SCARS), embers = new THREE.InstancedMesh(sg, scarMat('float c = smoothstep(0.55, 0.0, d); gl_FragColor = vec4(mix(vec3(0.34, 0.035, 0.0), vec3(0.75, 0.42, 0.14), vH) * c, 1.0);', THREE.AdditiveBlending), SCARS);
  embers.instanceMatrix = scars.instanceMatrix; for (const [m, o, n] of [[scars, 5, 'burnt lines'], [embers, 6, 'their glow']]) { m.count = 0; m.frustumCulled = false; m.renderOrder = o; m.name = n; G.add(m); }
  // the beams: a ribbon each, turned to whoever looks
  const bg = new THREE.BufferGeometry(), bp = new THREE.BufferAttribute(new Float32Array(BEAMS * 12), 3), bv = new Float32Array(BEAMS * 4), bi = []; bp.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < BEAMS; i++) { bv.set([-1, 1, -1, 1], i * 4); const o = i * 4; bi.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } bg.setAttribute('position', bp); bg.setAttribute('aV', new THREE.BufferAttribute(bv, 1)); bg.setIndex(bi);
  const beamMesh = new THREE.Mesh(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute float aV; varying float vV; void main() { vV = aV; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying float vV; void main() { float v = vV * vV; gl_FragColor = vec4(vec3(1.0, 0.16, 0.08) * exp(-v * 4.0) * 0.8 + vec3(1.0, 0.85, 0.7) * exp(-v * 40.0), 1.0);
      #include <colorspace_fragment>
    }` })); beamMesh.frustumCulled = false; beamMesh.renderOrder = 8; beamMesh.name = 'laser beams'; beamMesh.visible = false; G.add(beamMesh);
  // the ring round what he has picked (and fainter round what he looks at), the signs under it
  const flat = (map) => new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })), rt = ringTex(), ring = flat(rt), over = flat(rt); ring.renderOrder = over.renderOrder = 20; over.material.opacity = 0.9;
  const TEX = new Map(), tex = (k, lv, dim) => { const n = k * 100 + lv * 2 + +dim; let t = TEX.get(n); if (!t) TEX.set(n, (t = sign(k, lv, dim))); return t; };
  const btns = BUTTONS.map((_, k) => { const s = flat(tex(k, 0, false)); s.renderOrder = 21; G.add(s); s.visible = false; return s; }); G.add(ring, over); ring.visible = over.visible = false;

  const bodies = new Map(), C = {}, _M = new THREE.Matrix4(), _L = new THREE.Matrix4(), _I = new THREE.Matrix4(), _n = new THREE.Vector3(), Z_ = new THREE.Vector3(0, 0, 1), _o = new THREE.Vector3(), _d = new THREE.Vector3(), cut = { id: null, last: null, out: [], at: 0, fresh: 1 }, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), col = new THREE.Color(), right = [1, 0, 0];
  let list = IDS, anchor = null, e0o = [0, 0, 0];
  const me = { G, C, btns, bodies, eyeAt: null, sand: null, extra: null, fire: null, beams: [], send: null, stream: null, sel: null, hover: null, btn: -1, on: false, S: null, mark: null,   // (mark: { x, y, z, r }, something else looked at that wants the ring: hands.js)
    // how each stands now; writes how hot and big the Sun is into ship. w: how much of it shows (1 out at the planets). -> { [id]: { heat, turn, eq, pol, blur, size, light, apart, age, spin } }
    sense(S, t, ship, w) {
      me.S = S; me.on = w > 0.9; bodies.clear(); for (const b of [{ ...ship.sun, id: 'sunce' }, { ...ship.moon, id: 'mesec' }, ...ship.planets]) bodies.set(b.id, b);
      for (const b of ship.extra || []) if (!b.ghost && b.k !== 'c') bodies.set(b.id, b);
      list = [...IDS, ...(ship.extra || []).filter((b) => !b.ghost && b.k === 'p').map((b) => b.id)];
      const sun = bodies.get('sunce'), o = {}; let ofSun = null;
      for (const id of list) {
        const b = bodies.get(id), d = Math.hypot(b.x - sun.x, b.y - sun.y, b.z - sun.z); stateOf(S, id, t, d, o); const q = squash(mix(0, o.spin, w)), c = C[id] || (C[id] = {});
        c.heat = o.heat * w; c.spin = o.spin * w; c.turn = (o.turn % (Math.PI * 2)) * w; c.eq = q.eq; c.pol = q.pol; c.blur = clamp(o.spin * w - 0.6); c.apart = o.apart * w; c.age = o.age; c.old = o.old * w; c.nova = o.nova; c.fall = o.fall * w; c.size = 1 - sm(c.apart / 0.12); c.light = 1; if (id === 'sunce') ofSun = c;
      }
      const gone = sm(ofSun.apart / 0.5); for (const id of list) if (id !== 'sunce') C[id].light = (1 - 0.72 * gone) * (1 + 0.12 * ofSun.heat);
      ofSun.size = 1; const a0 = Math.floor(ofSun.old), grown = mix(FEEL.SIZE[a0], FEEL.SIZE[Math.min(FEEL.AGES - 1, a0 + 1)], ofSun.old - a0), big = (1 + (ofSun.heat > 0 ? 0.22 : 0.17) * ofSun.heat) * grown * (1 - 0.82 * ofSun.fall); sun.r *= big * (1 - 0.88 * sm(ofSun.apart / 0.12)); ship.sun.r = sun.r; ship.sun.glow *= (1 - 0.08 * Math.max(0, ofSun.heat)) * (1 + 0.3 * (grown - 1)) * (1 - 0.6 * ofSun.fall) * (1 - 0.72 * sm(ofSun.apart / 0.12));
      sol.su.uHeat.value = ofSun.heat; sol.su.uSq.value.set(ofSun.eq, ofSun.pol); sol.su.uTurn.value = ofSun.turn + t * 0.02; sol.su.uOld.value = clamp(ofSun.old / (FEEL.AGES - 1)) * (1 - ofSun.fall);
      return C;
    },
    cloud: (t) => cloudBy(C.zemlja ? C.zemlja.heat : 0) * (0.9 + 0.1 * Math.sin(t / 13)),
    // the lights, the pieces, the shell; eye: his, the room's metres
    draw(t, ship, eye, yaw) {
      let n = 0, nr = 0; const glow = (x, y, z, r, c, k, kind = 0) => { if (n >= M || k < 0.004) return; aP.setXYZW(n, x, y, z, r); aC.setXYZW(n, c[0] * k, c[1] * k, c[2] * k, kind); n++; }, sun = bodies.get('sunce');
      let shellA = 0;
      for (let j = 0; j < list.length; j++) {
        const id = list[j], b = bodies.get(id), c = C[id]; if (!b || !c || ship.out < 0.5 || b.gone || b.hole) continue; const r = b.r * (id === 'sunce' ? 1 : c.eq), whole = 1 - sm(c.apart / 0.12), h = c.heat, isSun = id === 'sunce';
        if (!isSun) {
          if (h > 0.02) glow(b.x, b.y, b.z, r * 2.5, [1, 0.24, 0.03], sm(h / 2) * 0.55 * whole);
          if (h < -0.02) { glow(b.x, b.y, b.z, r * 2.6, [0.35, 0.65, 1], sm(-h / 2) * 0.6 * whole); for (let i = 0; i < 14; i++) { const a = rnd(i, j) * 6.283 + t * (0.1 + 0.1 * rnd(i, 3)), y = rnd(i, j + 9) * 2 - 1, q = Math.sqrt(1 - y * y), R = r * (1.2 + 0.5 * rnd(i, j + 5)); glow(b.x + Math.cos(a) * q * R, b.y + y * R, b.z + Math.sin(a) * q * R, r * 0.07, [0.8, 0.92, 1], sm(-h - 0.6) * whole * (0.45 + 0.35 * Math.sin(t * 1.3 + i * 2.1)), 2); } }
          // steam while the seas boil off (the Earth), dust blown off what is molten
          const steam = id === 'zemlja' ? clamp(1 - Math.abs(h - 0.9) / 0.9) : clamp((h - 1.2) / 0.8) * 0.5;
          if (steam > 0.02) for (let i = 0; i < 18; i++) { const u = (t * (0.13 + 0.07 * rnd(i, 1)) + rnd(i, j)) % 1, a = rnd(i, j + 2) * 6.283, y = rnd(i, j + 4) * 1.6 - 0.8, q = Math.sqrt(1 - y * y), R = r * (1.3 + u * 1.2); glow(b.x + Math.cos(a) * q * R, b.y + y * R + u * r * 0.5, b.z + Math.sin(a) * q * R, r * (0.14 + 0.3 * u), id === 'zemlja' ? [0.8, 0.82, 0.86] : [0.8, 0.45, 0.3], steam * 0.035 * Math.sin(u * Math.PI) * whole, 2); }
        }
        // flung flat: what it throws off round its middle
        if (c.spin > 1.02 && whole > 0.5) for (let i = 0; i < 44; i++) { const a = rnd(i, j) * 6.283 + t * (3.2 - 1.6 * rnd(i, 7)), R = r * (1.12 + 0.75 * rnd(i, j + 11)); glow(b.x + Math.cos(a) * R, b.y + (rnd(i, 5) - 0.5) * r * 0.12, b.z + Math.sin(a) * R, r * (0.05 + 0.05 * rnd(i, 8)), isSun ? [1, 0.7, 0.3] : [1, 0.86, 0.62], sm(c.spin - 1) * 0.75, 2); }
        if (c.apart > 0.001 && j < IDS.length) {
          const age = c.age < 0 ? 9 : c.age, base = b.r, heat = c.age < 0 ? c.apart * 0.3 : Math.exp(-age / 6) * 0.9 + 0.1, flatten = mix(1, 0.3, sm(age / 7)); col.set(COLOR[id]);
          for (let i = 0; i < N; i++) {
            const y = rnd(i, j + 1) * 2 - 1, q = Math.sqrt(1 - y * y), a = rnd(i, j + 2) * 6.283 + Math.min(age, 1e4) * 0.11 * (1.3 - rnd(i, 4)) % 6.283, far = base * (0.25 + 0.75 * rnd(i, 6)) + base * c.apart * (0.5 + 3.4 * rnd(i, j + 3) ** 1.6) * (isSun ? 1.5 : 1), size = base * (0.045 + 0.25 * rnd(i, j + 4) ** 4) * sm(c.apart / 0.06) * (isSun ? 0.6 : 1);
            _e.set(rnd(i, 9) * 6 + age * (rnd(i, 10) - 0.5), rnd(i, 11) * 6 + age * (rnd(i, 12) - 0.5), 0); _m.compose(_v.set(b.x + Math.cos(a) * q * far, b.y + y * far * flatten, b.z + Math.sin(a) * q * far), _q.setFromEuler(_e), _s.setScalar(Math.max(1e-5, size))); rocks.setMatrixAt(nr, _m); rocks.setColorAt(nr, col); hot.setX(nr, clamp(heat * (0.4 + 1.2 * rnd(i, 13)) * (isSun ? 1.6 : 1))); nr++;
          }
          glow(b.x, b.y, b.z, base * (isSun ? 1.3 : 2.4), isSun ? [0.75, 0.85, 1] : [1, 0.42, 0.12], c.apart * (isSun ? 0.9 - 0.4 * c.nova : 0.25 + 0.55 * Math.exp(-age / 3)));
          // its own blow: a ring of light that swells out once
          if (c.age >= 0 && age < 4) glow(b.x, b.y, b.z, base * (2 + 11 * (1 - Math.exp(-age / 1.1))), [1, 0.72, 0.4], sm(age / 0.45) * (1 - sm((age - 0.8) / 3.2)) * 0.8 * sm(c.apart * 4) * (isSun ? 1 - 0.4 * c.nova : 1), 1);
          su.uBlue.value = isSun ? c.nova : su.uBlue.value;
          if (isSun && c.nova && c.age > 0) for (let i = 0; i < DOTS; i++) { const y = rnd(i, 21) * 2 - 1, q = Math.sqrt(1 - y * y), a = rnd(i, 22) * 6.283 + t * 0.03 * (rnd(i, 23) - 0.3), R = (0.7 + 3.6 * Math.cbrt(rnd(i, 24))) * (1 - Math.exp(-c.age / 3)) * c.apart, hue = i % 3; glow(b.x + Math.cos(a) * q * R, b.y + y * R * 0.55, b.z + Math.sin(a) * q * R, 0.18 + 0.55 * rnd(i, 25) ** 2, hue === 0 ? [1, 0.25, 0.6] : hue === 1 ? [0.2, 0.75, 0.85] : [0.55, 0.35, 1], 0.06 * sm(c.age / 3) * c.apart, 2); }
          if (isSun && c.age >= 0) { shellA = swell(c.age); shell.scale.setScalar(Math.max(0.05, shellAt(c.age))); shell.position.set(b.x, b.y, b.z); }
        }
      }
      shell.visible = shellA > 0.003; su.uA.value = shellA; me.swell = shellA;
      rocks.count = nr; rocks.visible = nr > 0; if (nr) { rocks.instanceMatrix.needsUpdate = rocks.instanceColor.needsUpdate = hot.needsUpdate = true; G.updateWorldMatrix(true, false); rocks.material.uniforms.uSun.value.set(sun.x, sun.y, sun.z).applyMatrix4(G.matrixWorld); }
      me.lines(t, eye, yaw, glow); if (me.extra) me.extra(glow);
      ig.instanceCount = n; aP.needsUpdate = aC.needsUpdate = true; halos.visible = n > 0;
      me.signs(eye, yaw);
    },
    // the lines burnt into the bodies, the beams (his own: me.fire, the others': me.beams), and what his own cuts
    lines(t, eye, yaw, glow) {
      let ns = 0;
      for (const id of list) {
        const L = me.S && me.S[id] && me.S[id].burn, c = C[id]; if (!L || !L.length || !c || !me.on || c.apart > 0.01 || !bodies.has(id) || bodies.get(id).gone || bodies.get(id).hole || !matrixOf(id, _M)) continue;
        for (let i = 0; i < L.length && ns < SCARS; i++) {
          const p = L[i], q = i + 1 < L.length && !L[i + 1][4] ? L[i + 1] : null, gap = q ? Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) : 0, steps = q && gap < 0.6 ? Math.max(1, Math.ceil(gap / 0.028)) : 1;
          for (let k = 0; k < steps && ns < SCARS; k++) { const u = k / steps; _n.set(p[0], p[1], p[2]); if (q) _n.set(mix(p[0], q[0], u), mix(p[1], q[1], u), mix(p[2], q[2], u)); _n.normalize(); _q.setFromUnitVectors(Z_, _n); _L.compose(_v.copy(_n).multiplyScalar(1.008), _q, _s.set(0.075, 0.075, 0.075)); scars.setMatrixAt(ns, _L.premultiply(_M)); sHot.setX(ns, Math.exp(-Math.max(0, t - p[3]) / 5)); ns++; }
        }
      }
      scars.count = embers.count = ns; scars.visible = embers.visible = ns > 0; if (ns) scars.instanceMatrix.needsUpdate = sHot.needsUpdate = true;
      const beams = me.on ? me.beams.slice(0, BEAMS - 1) : [], F = me.on && me.fire;
      if (F) {   // where his own hits: the nearest body along the look (in each body's own round, so a flat one is hit where it is seen)
        let best = 14, hit = null, at = null; for (const id of list) { const c = C[id], q = bodies.get(id); if (!c || c.apart > 0.01 || !q || q.gone || q.hole || !matrixOf(id, _M)) continue; _I.copy(_M).invert(); _o.set(...F.o).applyMatrix4(_I); _d.set(F.o[0] + F.d[0], F.o[1] + F.d[1], F.o[2] + F.d[2]).applyMatrix4(_I).sub(_o); const a = _d.lengthSq(), b = _o.dot(_d), k = b * b - a * (_o.lengthSq() - 1); if (k < 0) continue; const s = (-b - Math.sqrt(k)) / a; if (s > 0 && s < best) { best = s; hit = id; at = _o.clone().addScaledVector(_d, s).normalize(); } }
        const to = [0, 1, 2].map((i) => F.o[i] + F.d[i] * best), r = [-Math.cos(F.yaw), 0, Math.sin(F.yaw)], from = [0, 1, 2].map((i) => F.o[i] + F.d[i] * 0.45 + r[i] * 0.17 - (i === 1 ? 0.15 : 0));
        beams.push({ from, to }); if (me.stream) me.stream([...to.map((v) => +v.toFixed(3)), 1]); cut.to = to;
        const id = hit === 'sunce' ? null : hit; if (cut.id !== id) { me.flush(); cut.id = id; cut.last = null; cut.fresh = 1; }
        if (id && (!cut.last || at.distanceTo(cut.last) > 0.07)) { if (cut.last && at.distanceTo(cut.last) > 0.6) cut.fresh = 1; cut.out.push([+at.x.toFixed(3), +at.y.toFixed(3), +at.z.toFixed(3), cut.fresh]); cut.fresh = 0; cut.last = at.clone(); }
        if (cut.out.length >= FEEL.BATCH || (cut.out.length && t - cut.at > 0.25)) { me.flush(); cut.at = t; }
      } else { if (cut.id) { me.flush(); cut.id = cut.last = null; } if (cut.to && me.stream) me.stream([...cut.to.map((v) => +v.toFixed(3)), 0]); cut.to = null; }   // (and the others are told it is off)
      for (let i = 0; i < BEAMS; i++) {
        const B = beams[i]; if (!B) { for (let k = 0; k < 4; k++) bp.setXYZ(i * 4 + k, 0, 0, 0); continue; }
        _d.set(B.to[0] - B.from[0], B.to[1] - B.from[1], B.to[2] - B.from[2]); _o.set(eye ? eye[0] : 0, eye ? eye[1] + (eye.up || 0) : 2, eye ? eye[2] : 0).sub(_v.set(...B.from)); _n.crossVectors(_d, _o).normalize().multiplyScalar(0.022);
        [B.from, B.from, B.to, B.to].forEach((p, k) => { const s = k % 2 ? 1 : -1; bp.setXYZ(i * 4 + k, p[0] + _n.x * s, p[1] + _n.y * s, p[2] + _n.z * s); });
        glow(B.to[0], B.to[1], B.to[2], 0.13, [1, 0.5, 0.2], 0.55, 2); for (let k = 0; k < 9; k++) { const u = (t * (1.7 + rnd(k, 31)) + rnd(k, i + 32)) % 1, a = rnd(k, 33) * 6.283, y = rnd(k, 34) * 2 - 1, q = Math.sqrt(1 - y * y), R = u * 0.2; glow(B.to[0] + Math.cos(a) * q * R, B.to[1] + y * R, B.to[2] + Math.sin(a) * q * R, 0.016, [1, 0.75, 0.35], 1 - u, 2); }
      }
      beamMesh.visible = beams.length > 0; if (beams.length) bp.needsUpdate = true;
    },
    flush() { if (cut.id && cut.out.length && me.send) me.send(cut.id, cut.out.splice(0, FEEL.BATCH)); cut.out.length = 0; },
    // what a body is: 's' star, 'h' black hole, 'p' planet, 'm' the Moon, 'n' what is left of a star
    kindOf(id) { const b = bodies.get(id); return (b && b.k) || (id === 'sunce' ? 's' : id === 'mesec' ? 'm' : 'p'); },
    nameOf(id) { const k = me.kindOf(id); return word(k === 'h' ? 'k_b_hole' : k === 'n' ? 'k_b_rest' : id[0] === 'x' ? (k === 's' ? 'k_b_newstar' : 'k_b_newplanet') : 'k_b_' + id); },
    // where he looks from: the ring, and the signs under the picked one (so far under it, so big, whatever the distance; while his eyes are among them they stay put, though the planet goes on)
    signs(eye, yaw) {
      const at = (id) => { const b = id && bodies.get(id); if (!b || b.gone || !eye) return null; const x = b.x - eye[0], y = b.y - eye[1], z = b.z - eye[2], l = Math.hypot(x, y, z); return l > 0.05 ? { b, l, d: [x / l, y / l, z / l], r: b.r * (id === 'sunce' || !C[id] ? 1 : C[id].eq) } : null; };
      if (!me.on) me.sel = me.hover = null;
      let q = at(me.sel); if (!q || q.l > 40) { me.sel = null; q = null; }
      const wear = (s, q, k) => { s.visible = !!q; if (q) { s.position.set(q.b.x, q.b.y, q.b.z); const v = 2 * Math.max(q.r * (C[q.b.id] && C[q.b.id].apart > 0.1 ? 2 : 1.3), q.l * 0.032) * k; s.scale.set(v, v, 1); } };
      wear(ring, q, 1); wear(over, me.hover && me.hover !== me.sel ? at(me.hover) : null, 1); over.renderOrder = 20;
      if (me.mark) { const m = me.mark; over.visible = true; over.position.set(m.x, m.y, m.z); over.scale.set(m.r * 2.4, m.r * 2.4, 1); }
      const hide = () => { for (const s of btns) s.visible = false; };
      const put = (k, p, size, lv, dim) => { const s = btns[k], v = size * (me.btn === k ? 1.3 : 1), t = tex(k, lv, dim); s.visible = true; s.position.set(...p); s.scale.set(v, v, 1); if (s.material.map !== t) s.material.map = t; if (me.btn === k) { over.visible = true; over.position.set(...p); over.scale.set(v * 1.3, v * 1.3, 1); over.renderOrder = 22; } };
      const sandOn = !!(me.sand && me.sand.out && me.sand.out.on), rate = me.sand ? me.sand.rate() : 1, holding = !!(me.sand && me.sand.held);
      if (holding) { hide(); return; }
      if (!q) { hide(); anchor = null; if (me.on && eye && (changed(me.S) || sandOn)) put(4, HOME, Math.hypot(HOME[0] - eye[0], HOME[1] - eye[1], HOME[2] - eye[2]) * 0.07, 0, false); return; }
      // the anchor: where the signs hang from. It follows the body, unless he is looking among them
      const e0 = me.eyeAt; if (!(anchor && anchor.id === q.b.id && e0 && anchor.near(e0.d))) anchor = null;
      let A = anchor;
      if (!A) { const d = q.d; let rx = -d[2], rz = d[0], rl = Math.hypot(rx, rz); if (rl > 0.25) { right[0] = rx / rl; right[1] = 0; right[2] = rz / rl; } else if (yaw != null) { right[0] = -Math.cos(yaw); right[2] = Math.sin(yaw); }
        const R = right.slice(), up = [R[1] * d[2] - R[2] * d[1], R[2] * d[0] - R[0] * d[2], R[0] * d[1] - R[1] * d[0]], a = clamp(Math.atan(q.r / q.l) + 0.13, 0.23, 0.42), D = clamp(q.l - q.r - 0.05, 0.85, 30);
        A = { id: q.b.id, d, R, up, a, D, near: (l) => btns.some((s) => { if (!s.visible) return false; const v = [s.position.x - e0o[0], s.position.y - e0o[1], s.position.z - e0o[2]], n = Math.hypot(...v) || 1; return Math.acos(clamp((v[0] * l[0] + v[1] * l[1] + v[2] * l[2]) / n, -1, 1)) < 0.085; }) };
        anchor = A; }
      if (e0) e0o = e0.o;
      hide();   // (not before the line above: it asks where the signs stand)
      const { d, R, up, a, D } = A, L = level(me.S, q.b.id), any = changed(me.S) || sandOn;
      rows(q.b.id, me.kindOf(q.b.id)).forEach((row, line) => row.forEach((k, slot) => {
        const down = line < 2 ? a + line * 0.098 : -(a + 0.02), e = [0, 1, 2].map((i) => d[i] * Math.cos(down) - up[i] * Math.sin(down) + R[i] * (slot - (row.length - 1) / 2 + (k === 4 ? 0.3 : 0)) * 0.098), el = Math.hypot(...e);
        const n = BUTTONS[k], lv = n === 'heat' ? Math.max(0, L.h) : n === 'cool' ? Math.max(0, -L.h) : n === 'spin' ? L.s : n === 'age' ? L.a : n === 'fast' ? Math.max(0, Math.min(4, Math.round(Math.log2(rate || 1)))) : n === 'stop' ? +!rate : 0;
        put(k, [0, 1, 2].map((i) => eye[i] + e[i] / el * D), D * 0.082, lv, k === 4 ? !any : line === 0 && L.gone);
      }));
    },
    // what the line from o along d is on: a sign, or a body. -> 'btn' | 'planet' | null
    aim(o, d) {
      me.hover = null; me.btn = -1; if (!me.on) return null;
      const off = (x, y, z) => { const v = [x - o.x, y - o.y, z - o.z], l = Math.hypot(...v); return [Math.acos(clamp((v[0] * d.x + v[1] * d.y + v[2] * d.z) / (l || 1), -1, 1)), l]; };
      let best = 9; btns.forEach((s, k) => { if (!s.visible) return; const [a, l] = off(s.position.x, s.position.y, s.position.z); if (a < s.scale.x / l * 0.56 && a < best) { best = a; me.btn = k; } });
      if (me.btn >= 0) return 'btn';
      for (const [id, b] of bodies) { if (b.gone) continue; const c = C[id], [a, l] = off(b.x, b.y, b.z), r = b.r * (id === 'sunce' || !c ? 1 : c.eq) * (c && c.apart > 0.1 ? 2.2 : 1), size = Math.max(Math.asin(Math.min(1, r / l)), 0.03); if (l < 40 && a < size && a / size < best) { best = a / size; me.hover = id; } }
      return me.hover ? 'planet' : null;
    },
    off() { me.sel = me.hover = me.mark = me.fire = null; me.btn = -1; },
  };
  return me;
}
