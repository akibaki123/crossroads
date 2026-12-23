// The stadium's bowl (stadium.js step 1): the pitch and its lines, the goals, the boards, two tiers of
// stands on all four sides with gaps at the corners, roofs, tunnels, four floodlight towers with lamp
// grids and soft beams, and the night sky. Built once; merged into a handful of meshes.
//
// Local frame (the stadium's root, turned by orient(a)): the table is at the origin, the viewer's seat
// is on +z and looks toward -z, so the FAR END (z < 0, the home end, the big screen) is what he sees.
// The pitch runs along z.

import * as THREE from 'three';
import { Mesher, lambert, basic, canvasTex, rng } from './gfx.js';
import { fallPatch, turf, FALL, FALL_GLSL } from './stadium-light.js';
import { Q } from './mats.js';
import { FIELD } from './stadium-sim.js';

const PI = Math.PI, TAU = PI * 2, clamp1 = (v) => Math.max(-1, Math.min(1, v));

// the bowl's numbers (metres). The pitch is a little short of a real one so the far end sits in the
// strip of picture above the heads at the table.
export const P = {
  L: FIELD.L, W: FIELD.W,       // (stadium-sim.js) half length (z) and half width (x) of the pitch
  board: 4.2,                   // the boards stand this far outside the lines
  low: { front: 7.5, rows: 12, d: 0.86, rise: 0.5, y0: 1.15 },   // lower tier: first row's floor at y0
  up: { rows: 14, d: 0.94, rise: 0.64, y0: 10.6, over: 1.4 },    // upper tier: overhangs the lower's back by `over`
  endHalf: 33, sideHalf: 49,    // how far each stand runs along its side (the corners stay open)
  roofY: 25.5,
};
P.lowDepth = P.low.rows * P.low.d;
P.upDepth = P.up.rows * P.up.d;
P.towers = [[-55, -70], [55, -70], [-55, 70], [55, 70]].map(([x, z]) => ({ x, z, h: 44 }));      // where the light comes from
P.masts = [[-47, -74], [47, -74], [-55, 70], [55, 70]].map(([x, z]) => ({ x, z, h: z < 0 ? 24 : 40 }));   // where the lamps are SEEN: over the far corners, inside his picture
// the far end is the open one: a lower upper tier and no roof, so the sky, the town and the lamps stand over it
export const upRows = (st) => (st === 'far' || (st && st.id === 'far') ? 8 : P.up.rows);

// the two clubs: the home end (far, what he sees) and the away end (behind him)
export const CLUBS = {
  home: { name: 'CRVENA ZVEZDA', a: 0xd0202c, b: 0xf4f6fa, c: 0x8a1420 },
  away: { name: 'PARTIZAN', a: 0x1d1d22, b: 0xf4f6fa, c: 0x7c7c84 },
};

// each stand: the line it faces, which way is "back" (away from the pitch), and its length axis
// side: 'far' (z = -L), 'near' (z = +L), 'left' (x = -W), 'right' (x = +W)
export const STANDS = [
  { id: 'far', line: P.L, half: P.endHalf, toLocal: (a, b, h) => [a, h, -b] },   // a = along (x), b = distance out (|z|)
  { id: 'near', line: P.L, half: P.endHalf, toLocal: (a, b, h) => [-a, h, b] },
  { id: 'left', line: P.W, half: P.sideHalf, toLocal: (a, b, h) => [-b, h, a] },
  { id: 'right', line: P.W, half: P.sideHalf, toLocal: (a, b, h) => [b, h, -a] },
];

// where the gaps in the rows are: aisles (stairs) and vomitories (the tunnel mouths into the tier)
export function aisleAt(stand, tier, a) {
  const step = tier === 'low' ? (stand.id === 'far' ? 22 : 11) : 12.5, w = 1.1;   // (the far end's lower tier writes with cards: few gaps in it)
  const u = ((a + 400) % step + step) % step;
  return u < w;
}
export function vomAt(stand, tier, a, row) {
  if (tier !== 'low' || row < 4 || row > 7 || stand.id === 'far') return false;
  const step = stand.id === 'far' || stand.id === 'near' ? 22 : 24.5;
  const u = ((a + 5.5 + 400) % step + step) % step;
  return u > 9.5 && u < 12.3;
}
// the big screen stands in the middle of the far stand's upper tier: no seats behind it
export const SCREEN = { w: 44, h: 6.0, y: 7.4, b: P.L + P.low.front + P.lowDepth - P.up.over - 0.45 };
export function underScreen(stand, tier, a) { return stand.id === 'far' && tier === 'up' && Math.abs(a) < SCREEN.w / 2 + 0.6; }

// the four corners join the end stands to the side stands: each is a quarter ring about (sx * (W + 3 + t), sz * (L + 3 + t))
// (t = 0 for the lower tier, 1 for the upper, which runs a metre further), turning from the end stand's direction
// (phi 0) to the side stand's (phi pi/2). cornerRow(tier, r) is that ring's radius and the row's floor height.
export const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
export const cornerC = (tier) => ({ x: P.W + 3 + (tier === 'up' ? 1 : 0), z: P.L + 3 + (tier === 'up' ? 1 : 0) });
export function cornerRow(tier, r) { const rw = rowAt(STANDS[0], tier, r); return { rho: rw.b - (P.L + 3 + (tier === 'up' ? 1 : 0)), h: rw.h }; }
export const cornerAt = (tier, sx, sz, rho, phi) => { const c = cornerC(tier); return [sx * (c.x + rho * Math.sin(phi)), sz * (c.z + rho * Math.cos(phi))]; };

// a seat's floor (row r of a tier) in the stand's own (along, out, height) terms
export function rowAt(stand, tier, r) {
  if (tier === 'low') return { b: stand.line + P.low.front + (r + 0.55) * P.low.d, h: P.low.y0 + r * P.low.rise };
  const b0 = stand.line + P.low.front + P.lowDepth - P.up.over;
  return { b: b0 + (r + 0.55) * P.up.d, h: P.up.y0 + r * P.up.rise };
}

// several geometries (each with its own matrix) merged into one: position, normal, uv
export function mergeGeos(parts) {
  let nv = 0, ni = 0; for (const p of parts) { nv += p.geo.attributes.position.count; ni += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni);
  const v = new THREE.Vector3(), N = new THREE.Matrix3();
  let o = 0, oi = 0;
  for (const p of parts) {
    const g = p.geo, pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv; N.getNormalMatrix(p.m);
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(p.m); pos.set([v.x, v.y, v.z], (o + i) * 3);
      if (na) { v.fromBufferAttribute(na, i).applyMatrix3(N).normalize(); nor.set([v.x, v.y, v.z], (o + i) * 3); }
      if (ua) uv.set([ua.getX(i), ua.getY(i)], (o + i) * 2);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[oi++] = g.index.getX(i) + o; else for (let i = 0; i < pa.count; i++) idx[oi++] = i + o;
    o += pa.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
  return out;
}

// ------------------------------------------------------------------------------------------------
export function buildBowl(root) { const g = bowlSteps(root); let q; while (!(q = g.next()).done); return q.value; }
export function* bowlSteps(root) { // (a step at a time inside the place: shared/seat.js)
  const R = rng(7);
  const out = { mats: [], update: null };

  // ---------------------------------------------------------------- the sky: night over a town whose lights the haze keeps
  {
    // one drawn picture round the whole sky (u: the way you look, v: how high). He sees the strip from about 13 to 18 degrees up over the far stand
    const W = 2048, H = 384, A = 116, E0 = 5, E1 = 24, vy = (deg) => H * (1 - (deg - E0) / (E1 - E0)), ux = (deg) => W * (deg / A + 0.5);   // the strip he sees: 116 degrees wide, from 5 to 24 up
    const tex = canvasTex(W, H, (x) => {
      const g = x.createLinearGradient(0, 0, 0, H), r = rng(11), S = W / A;
      g.addColorStop(0, '#0b1438'); g.addColorStop(0.3, '#17235a'); g.addColorStop(0.55, '#33397c'); g.addColorStop(0.75, '#6a4f7c'); g.addColorStop(1, '#a86a62');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 170; i++) { const yy = Math.pow(r(), 1.5) * H * 0.55, k = 0.25 + r() * 0.75; x.fillStyle = `rgba(${220 + r() * 35 | 0},${225 + r() * 30 | 0},255,${k})`; x.fillRect(r() * W, yy, r() < 0.12 ? 2 : 1, r() < 0.12 ? 2 : 1); }
      // a moon that has seen worse derbies
      { const mx = ux(-15.5), my = vy(16.9); const gg = x.createRadialGradient(mx, my, 8, mx, my, 90); gg.addColorStop(0, 'rgba(255,240,200,0.55)'); gg.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = gg; x.fillRect(mx - 90, my - 90, 180, 180); x.fillStyle = '#fff3cf'; x.beginPath(); x.arc(mx, my, 17, 0, TAU); x.fill(); x.fillStyle = 'rgba(210,190,150,0.6)'; for (const [a, b, c] of [[-5, -5, 4], [6, 2, 3.4], [-2, 8, 3]]) { x.beginPath(); x.arc(mx + a, my + b, c, 0, TAU); x.fill(); } }
      // cloud banks, warm underneath
      for (let i = 0; i < 46; i++) { const cx = r() * W, cy = vy(12 + r() * 12), rw = 90 + r() * 260, rh = 7 + r() * 16; for (const off of [0]) { x.save(); x.translate(cx + off, cy); x.scale(rw, rh); const q = x.createRadialGradient(0, 0.5, 0, 0, 0, 1); q.addColorStop(0, 'rgba(255,196,150,0.17)'); q.addColorStop(0.6, 'rgba(150,140,190,0.09)'); q.addColorStop(1, 'rgba(120,130,190,0)'); x.fillStyle = q; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore(); } }
      // the town: blocks of flats on a hill with somebody awake in every one, and the tall ones everybody knows the shape of
      const block = (deg, w, top, tone, lit = 0.4) => { const X = ux(deg), y = vy(top), h = H - y; x.fillStyle = tone; x.fillRect(X, y, w, h); for (let j = 5; j < h - 3; j += 9) for (let i = 4; i < w - 5; i += 8) if (r() < lit) { x.fillStyle = r() < 0.75 ? `rgba(255,${196 + r() * 40 | 0},${110 + r() * 60 | 0},${0.45 + r() * 0.5})` : 'rgba(160,205,255,0.6)'; x.fillRect(X + i, y + j, 3.4, 4.4); } };
      for (let d = -58; d < 58; d += 0.8 + r() * 1.5) block(d, 18 + r() * 34, 12.6 + r() * 2.4 + 0.7 * Math.sin(d * 0.16), r() < 0.5 ? '#161d40' : '#1e2550', 0.34);
      
      const mark = (deg, top, f) => { x.save(); x.translate(ux(deg), vy(top)); f(); x.restore(); };
      mark(15, 16.9, () => { x.fillStyle = '#10173a'; x.fillRect(-24, 0, 18, 300); x.fillRect(8, 9, 18, 300); x.fillRect(-24, 20, 50, 7); x.beginPath(); x.arc(-15, 0, 12, PI, 0); x.fill(); x.fillRect(-16.5, -30, 3, 20); for (let j = 0; j < 26; j++) for (const o of [-21, -13, 12, 20]) if (r() < 0.55) { x.fillStyle = 'rgba(255,212,130,0.85)'; x.fillRect(o, 30 + j * 8, 3.4, 4); } x.fillStyle = '#ff4a3a'; x.fillRect(-17, -32, 4, 4); });     // two towers and the bridge between them
      mark(24.5, 14.6, () => { x.fillStyle = '#2a3468'; x.fillRect(-46, 0, 92, 260); x.beginPath(); x.ellipse(0, 0, 34, 38, 0, PI, 0); x.fill(); for (const o of [-44, 44]) { x.beginPath(); x.ellipse(o, 2, 11, 15, 0, PI, 0); x.fill(); } x.fillStyle = '#f0cc62'; x.fillRect(-1.8, -58, 3.6, 21); x.fillRect(-7, -52, 14, 3.4); x.fillStyle = 'rgba(255,226,160,0.4)'; for (let k = -3; k <= 3; k++) { x.beginPath(); x.ellipse(k * 9, 14, 3, 8, 0, 0, TAU); x.fill(); } });      // the great dome
      mark(-27, 15.4, () => { x.fillStyle = '#141b40'; x.beginPath(); x.moveTo(-34, 200); x.lineTo(-3, 0); x.lineTo(3, 0); x.lineTo(34, 200); x.fill(); x.fillRect(-14, -8, 28, 11); x.fillRect(-2, -62, 4, 60); x.fillStyle = '#ffd27a'; for (let k = -2; k <= 2; k++) x.fillRect(k * 5.5 - 1.5, -5, 3, 4); x.fillStyle = '#ff4a3a'; x.fillRect(-2.5, -65, 5, 5); });   // the mast on the mountain
      const hz = x.createLinearGradient(0, vy(16), 0, vy(7)); hz.addColorStop(0, 'rgba(255,180,130,0)'); hz.addColorStop(1, 'rgba(255,180,130,0.34)'); x.fillStyle = hz; x.fillRect(0, vy(16), W, vy(7) - vy(16));
    });
    // the strip, and round it a plain dome that carries the same colours on
    const V = 24, p = [], uv = [], id = []; for (let k = 0; k <= V; k++) for (const e of [E0, E1]) { const a = (k / V - 0.5) * A * PI / 180, el = e * PI / 180; p.push(Math.sin(a) * Math.cos(el) * 470, Math.sin(el) * 470, -Math.cos(a) * Math.cos(el) * 470); uv.push(k / V, e === E0 ? 0 : 1); if (k < V) { const n = k * 2; id.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); } }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setIndex(id); const strip = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, fog: false, depthWrite: false })); strip.renderOrder = -9; strip.name = 'town'; root.add(strip);
    const dg = new THREE.SphereGeometry(480, 32, 40), dp = dg.attributes.position, dc = [], stops = [[-90, 0x05070c], [0, 0x5a4050], [5, 0xa86a62], [9.7, 0x6a4f7c], [13.5, 0x33397c], [18, 0x17235a], [24, 0x0b1438], [90, 0x02040c]].map(([e, c]) => [e, new THREE.Color(c)]), cc = new THREE.Color();
    for (let i = 0; i < dp.count; i++) { const e = Math.asin(clamp1(dp.getY(i) / 480)) * 180 / PI; let k = 0; while (k < stops.length - 2 && stops[k + 1][0] < e) k++; cc.copy(stops[k][1]).lerp(stops[k + 1][1], clamp1((e - stops[k][0]) / (stops[k + 1][0] - stops[k][0]))); dc.push(cc.r, cc.g, cc.b); } dg.setAttribute('color', new THREE.Float32BufferAttribute(dc, 3));
    const dome = new THREE.Mesh(dg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -10; dome.name = 'sky'; root.add(dome);
  }

  yield 30;
  // ---------------------------------------------------------------- the ground: one shader draws the mown bands, the wear, the dew and the chalk (stadium-light.js turf)
  {
    const gw = P.W * 2 + 9.4, gl = P.L * 2 + 9.4, g = new THREE.PlaneGeometry(gw, gl, 1, 1);
    const mat = turf({ L: P.L, W: P.W, GW: FIELD.GW, w: gw, l: gl }), grass = new THREE.Mesh(g, mat); grass.rotation.x = -PI / 2; grass.name = 'pitch'; root.add(grass); out.grass = grass; out.turf = mat.userData.u;
    // the concrete round it: a warm grey track behind the boards, dark under the stands
    const m = new Mesher(); m.box(150, 0.02, 150, { y: -0.3, color: 0x2a2c33, grad: 0 }); m.cyl(470, 470, 0.02, 48, { y: -0.6, color: 0x101218, grad: 0 });
    const ox = gw / 2, oz = gl / 2; for (const s of [-1, 1]) { m.box(2 * (ox + 3.4), 0.03, 3.4, { y: -0.02, z: s * (oz + 1.7), color: 0x7a4a3a, grad: 0 }); m.box(3.4, 0.03, 2 * oz, { x: s * (ox + 1.7), y: -0.02, color: 0x7a4a3a, grad: 0 }); }
    root.add(new THREE.Mesh(m.build(), fallPatch(lambert())));
    // the corner flags: a springy pole in a rubber foot and a pennant that flutters (its cloth: uTime in the flags' shader would be one more draw; it hangs)
    const f = new Mesher(); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const fx = sx * P.W, fz = sz * P.L; f.cyl(0.03, 0.04, 1.7, 6, { x: fx, y: 0.85, z: fz, rz: -sx * 0.05, color: 0xfff27a, grad: 0 }); f.cyl(0.06, 0.1, 0.09, 8, { x: fx, y: 0.045, z: fz, color: 0x1a1a1a, grad: 0 }); const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.2, 0, 0, -0.2, 0, 0.55, -0.02, 0.1, 0, 0.2, 0, 0.55, -0.02, 0.1, 0, -0.2, 0], 3)); t.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3)); f.add(t, { x: fx, y: 1.48, z: fz, ry: sx > 0 ? PI : 0, color: 0xe8261e, grad: 0 }); }
    root.add(new THREE.Mesh(f.build(), fallPatch(lambert({ emissive: 0x1c1c1c }))));
    // blades of grass where he can see blades: the ring round the table (not on NIZAK)
    const N = 2600, bg = new THREE.InstancedBufferGeometry(); { const p = [], c = [], id = []; for (let k = 0; k < 3; k++) { const a = k * 2.1, dx = Math.cos(a), dz = Math.sin(a), n = p.length / 3, w = 0.011; p.push(-dz * w + dx * 0.012, 0, dx * w + dz * 0.012, dz * w + dx * 0.012, 0, -dx * w + dz * 0.012, dx * 0.05, 1, dz * 0.05); c.push(0, 0, 1); id.push(n, n + 1, n + 2); } bg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); bg.setAttribute('aT', new THREE.Float32BufferAttribute(c, 1)); bg.setIndex(id); }
    const bp = new Float32Array(N * 4), R2 = rng(77); for (let i = 0; i < N; i++) { const r = 1.75 + Math.pow(R2(), 1.35) * 6.2, a = R2() * TAU; bp.set([Math.sin(a) * r, Math.cos(a) * r, R2() * TAU, 0.032 + R2() * 0.05], i * 4); } bg.setAttribute('iB', new THREE.InstancedBufferAttribute(bp, 4)); bg.instanceCount = N; bg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
    const bm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: out.turf.uTime }, vertexShader: `attribute float aT; attribute vec4 iB; uniform float uTime; varying float vT; varying float vK; void main(){ float c = cos(iB.z), s = sin(iB.z); vec3 p = position; p.y *= iB.w; p.x += aT * (0.02 + 0.012 * sin(uTime * 1.7 + iB.x * 1.3 + iB.y)); p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); vT = aT; vK = fract(iB.z * 7.3); gl_Position = projectionMatrix * modelViewMatrix * vec4(p + vec3(iB.x, 0.0, iB.y), 1.); }`, fragmentShader: `varying float vT; varying float vK; void main(){ vec3 c = mix(vec3(0.022, 0.115, 0.018), vec3(0.12, 0.36, 0.06) * (0.75 + 0.5 * vK), vT); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
    const blades = new THREE.Mesh(bg, bm); blades.name = 'blades'; blades.visible = !Q.low; root.add(blades); out.blades = blades;
  }

  yield 30;
  // ---------------------------------------------------------------- the goals: round posts, and a net that takes the ball
  {
    const m = new Mesher(), hw = FIELD.GW, gh = FIELD.GH, nd = FIELD.ND, r = 0.075;
    for (const s of [-1, 1]) {
      const z = s * P.L, d = nd * s; for (const sx of [-1, 1]) { m.cyl(r, r, gh, 10, { x: sx * hw, y: gh / 2, z, color: 0xffffff, grad: 0 }); m.sphere(r, { x: sx * hw, y: gh, z, color: 0xffffff, grad: 0 }, 8, 6); m.rod([sx * hw, gh, z], [sx * hw, gh, z + d * 0.42], 0.03, { color: 0xb8bec8 }); m.rod([sx * hw, gh, z + d * 0.42], [sx * hw, 0, z + d], 0.03, { color: 0xb8bec8 }); m.rod([sx * hw, 0.03, z], [sx * hw, 0.03, z + d], 0.03, { color: 0xb8bec8 }); }
      m.cyl(r, r, hw * 2, 10, { y: gh, z, rz: PI / 2, color: 0xffffff, grad: 0 }); m.rod([-hw, 0.03, z + d], [hw, 0.03, z + d], 0.03, { color: 0xb8bec8 }); m.rod([-hw, gh, z + d * 0.42], [hw, gh, z + d * 0.42], 0.025, { color: 0xb8bec8 });
    }
    out.goals = new THREE.Mesh(m.build(), fallPatch(lambert({ emissive: 0x4a4a4a }))); root.add(out.goals);
    // the netting: the roof, the slope, the two sides as one sheet a goal; uHit: where, when and how hard the ball went in
    const sheet = (s) => { const p = [], uv = [], id = [], quad = (f, nu, nv, su, sv) => { const n = p.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); p.push(q[0], q[1], q[2] * s); uv.push(i / nu * su, j / nv * sv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = n + j * (nu + 1) + i, b = a + 1, c = a + nu + 1; id.push(a, b, c, b, c + 1, c); } };
      const top = nd * 0.42, sl = Math.hypot(gh, nd - top); quad((u, v) => [-hw + 2 * hw * u, gh, top * v], 14, 2, 2 * hw, top); quad((u, v) => [-hw + 2 * hw * u, gh * (1 - v), top + (nd - top) * v], 18, 9, 2 * hw, sl); for (const sx of [-1, 1]) quad((u, v) => [sx * hw, gh * (1 - v), (top + (nd - top) * v) * u], 4, 6, nd, gh);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); return g; };
    out.nets = [];
    for (const s of [-1, 1]) {
      const U = { uHit: { value: new THREE.Vector4(0, 1, 0, 0) }, uS: { value: s }, fogColor: { value: new THREE.Color(0x141b3a) } };
      const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `uniform vec4 uHit; uniform float uS; varying vec2 vUv; void main(){ vec3 p = position; float d = length((p.xy - uHit.xy) * vec2(1., 1.15)); float k = exp(-d * d * 0.55); float in1 = smoothstep(0.15, 0.7, abs(p.z)); p.z += uS * k * uHit.z * in1; p.y += k * uHit.z * 0.18 * in1; p.x += k * uHit.z * 0.12 * sign(p.x - uHit.x) * in1; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
        fragmentShader: `varying vec2 vUv; uniform vec4 uHit; void main(){ vec2 q = vUv / 0.17, f = abs(fract(q) - 0.5), w = fwidth(q); vec2 l = clamp((f - 0.5 + 0.06 + w * 0.5) / max(w, vec2(1e-4)), 0., 1.) * clamp(0.13 / max(w, vec2(1e-4)), 0.16, 1.); float a = max(l.x, l.y); gl_FragColor = vec4(vec3(0.86, 0.89, 0.92) * (0.62 + 0.4 * abs(uHit.w)), a * 0.8);
          #include <colorspace_fragment>
        }` });
      const net = new THREE.Mesh(sheet(s), mat); net.position.set(0, 0, s * P.L); net.renderOrder = 1; net.name = 'net'; root.add(net); out.nets.push(net);          // out.nets[0] is the far goal (z < 0)
    }
    // hit(i, x, y, t): t seconds since the ball went in: it flies out, swings back, settles
    out.netHit = (i, x, y, t) => { const u = out.nets[i].material.uniforms.uHit.value; u.x = x; u.y = y; if (t < 0 || t > 3) { u.z *= 0.9; u.w = 0; return; } u.z = t < 0.12 ? 1.15 * (t / 0.12) : 1.15 * Math.exp(-(t - 0.12) * 1.9) * Math.cos((t - 0.12) * 7.5); u.w = Math.exp(-t * 2); };
  }

  yield 30;
  // ---------------------------------------------------------------- the stands: stepped concrete, seats, walls, roofs
  const standMesh = new Mesher(), dark = new Mesher(), wallMesh = new Mesher(), sail = new Mesher();
  const roofLamps = [], outLamps = [];
  const seatCols = {
    far: [CLUBS.home.a, CLUBS.home.a, CLUBS.home.b, CLUBS.home.c],
    near: [CLUBS.away.a, CLUBS.away.b, CLUBS.away.a, CLUBS.away.c],
    left: [0x8a1d2a, 0x2e3a52, 0x8a1d2a, 0x445064],
    right: [0x2e3a52, 0x8a1d2a, 0x445064, 0x8a1d2a],
  };
  // a box whose uvs run in metres (a texture tile is TILE metres), so a wall texture keeps its scale on any box
  const TILE = 6;
  const uvBox = (w, h, d) => {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, sz = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * sz[f][0] / TILE, uv.getY(i) * sz[f][1] / TILE); }
    return g;
  };
  // place a box given in stand terms: along a0..a1, out b0..b1, height h0..h1
  const sbox = (st, M, a0, a1, b0, b1, h0, h1, color, grad = 0.25, color2 = null) => {
    const [x, y, z] = st.toLocal((a0 + a1) / 2, (b0 + b1) / 2, (h0 + h1) / 2);
    const along = Math.abs(a1 - a0), out = Math.abs(b1 - b0), hh = Math.abs(h1 - h0);
    const alongX = st.id === 'far' || st.id === 'near';
    M.add(uvBox(alongX ? along : out, hh, alongX ? out : along), { x, y, z, color, color2, grad });
  };
  // a row of seats, one box from aisle to aisle (the people sit in front of them)
  const seatRun = (st, tier, r, half, b1, h, col) => {
    let from = null, c0 = null; const end = (a) => { if (from !== null && a - from > 0.3) sbox(st, standMesh, from + 0.08, a - 0.08, b1 - 0.24, b1 - 0.08, h, h + 0.46, c0, 0.35); from = null; };
    for (let a = -half; a < half; a += 1.1) { const no = aisleAt(st, tier, a + 0.55) || vomAt(st, tier, a + 0.55, r) || underScreen(st, tier, a + 0.55), c = no ? null : col(a); if (c !== c0 || no) end(a); c0 = c; if (!no && from === null) from = a; } end(half);
  };
  // the stairs between the blocks: two pale steps a row with a yellow edge
  const stairs = (st, tier, half, b0, b1, h, rise) => { for (let a = -half; a < half; a += 1.1) { if (!aisleAt(st, tier, a + 0.55) || underScreen(st, tier, a + 0.55)) continue; sbox(st, standMesh, a + 0.05, a + 1.05, b0 + 0.02, b1, h, h + 0.03, 0xb8bcc6, 0); sbox(st, standMesh, a + 0.05, a + 1.05, (b0 + b1) / 2, b1, h, h + rise * 0.5, 0xa4a8b2, 0); sbox(st, standMesh, a + 0.05, a + 1.05, b0 - 0.03, b0 + 0.06, h - 0.02, h + 0.05, 0xe8c020, 0); } };
  for (const st of STANDS) {
    yield 25; const half = st.half, cols = seatCols[st.id], rowsUp = upRows(st), open = st.id === 'far';
    // lower tier: one stepped block per row, then a seat strip per section on each tread
    for (let r = 0; r < P.low.rows; r++) {
      if (r % 4 === 3) yield 20; const { b, h } = rowAt(st, 'low', r), b0 = b - 0.55 * P.low.d, b1 = b0 + P.low.d;
      sbox(st, standMesh, -half, half, b0, b1, 0, h, 0x4a4d55, 0.5, 0x5a5e66);
      // seat backs, in coloured sections (aisles left bare)
      seatRun(st, 'low', r, half, b1, h, (a) => cols[(Math.floor((a + 200) / 5.5) + (r > 6 ? 1 : 0)) % cols.length]);
      stairs(st, 'low', half, b0, b1, h, P.low.rise);
    }
    // vomitories: dark mouths cut into the lower tier, with a little roof
    for (let a = -half; a < half; a += 0.5) {
      if (!vomAt(st, 'low', a, 5) || vomAt(st, 'low', a - 0.5, 5)) continue;
      let a1 = a; while (vomAt(st, 'low', a1 + 0.5, 5)) a1 += 0.5;
      const f = rowAt(st, 'low', 4), g2 = rowAt(st, 'low', 7);
      sbox(st, dark, a, a1 + 0.5, f.b - 0.4, g2.b + 0.4, f.h - 0.05, f.h + 0.05, 0xffffff, 0);
      sbox(st, dark, a - 0.02, a1 + 0.52, f.b - 0.45, f.b - 0.35, f.h, g2.h + 0.5, 0xffffff, 0);
      sbox(st, standMesh, a - 0.25, a - 0.05, f.b - 0.4, g2.b + 0.4, f.h, g2.h + 0.6, 0x6b6e76, 0.2);
      sbox(st, standMesh, a1 + 0.55, a1 + 0.75, f.b - 0.4, g2.b + 0.4, f.h, g2.h + 0.6, 0x6b6e76, 0.2);
    }
    // the front wall of the lower tier (banners hang on it) and the side walls of both tiers
    const lb = st.line + P.low.front;
    sbox(st, wallMesh, -half, half, lb - 0.25, lb, 0, P.low.y0 + 0.4, 0x30333a, 0.3);
    // the upper tier
    const ub = lb + P.lowDepth - P.up.over;
    for (let r = 0; r < rowsUp; r++) {
      const { b, h } = rowAt(st, 'up', r), b0 = b - 0.55 * P.up.d, b1 = b0 + P.up.d;
      sbox(st, standMesh, -half - 1, half + 1, b0, b1, P.up.y0 - 2.6, h, 0x474a52, 0.45, 0x62656e);
      seatRun(st, 'up', r, half + 1, b1, h, (a) => cols[(Math.floor((a + 200) / 6.25) + 1 + (r > 7 ? 1 : 0)) % cols.length]);
      stairs(st, 'up', half + 1, b0, b1, h, P.up.rise);
    }
    // the fascia of the upper tier (the LED ribbon goes on it), and the dark concourse under the overhang
    sbox(st, wallMesh, -half - 1, half + 1, ub - 0.3, ub, P.up.y0 - 2.75, P.up.y0 + 0.5, 0x22252c, 0.2);
    sbox(st, dark, -half, half, lb + P.lowDepth + 0.6, lb + P.lowDepth + 1.4, P.low.y0 + P.low.rows * P.low.rise - 0.4, P.up.y0 - 2.6, 0xffffff, 0.1);
    // the back wall, and the outside of the stand
    const top = rowAt(st, 'up', rowsUp - 1), back = top.b + 0.55 * P.up.d;
    sbox(st, wallMesh, -half - 1, half + 1, back, back + 0.5, 0, top.h + (open ? 1.35 : 3.2), 0x4a4e58, 0.5);
    if (open) { sbox(st, standMesh, -half - 1, half + 1, back - 0.05, back + 0.55, top.h + 1.35, top.h + 1.5, 0xc8ccd6, 0); }
    // side walls: closing each end of the stepped block
    for (const s of [-1, 1]) {
      const ae = s * (half + 1);
      // the end wall steps up with the rows, in the colours of whoever sits there
      const c1 = st.id === 'left' || st.id === 'far' ? CLUBS.home.a : 0x17171d, nS = Math.ceil(rowsUp / 2);
      for (let k = 0; k < nS; k++) { const f = rowAt(st, 'up', k * 2), g3 = rowAt(st, 'up', Math.min(rowsUp - 1, k * 2 + 1)), e0 = k ? f.b - 0.55 * P.up.d : ub - 0.3, e1 = k === nS - 1 ? back + 0.5 : g3.b + 0.45 * P.up.d; sbox(st, standMesh, ae - 0.25, ae + 0.25, e0, e1, 0, g3.h + 1.15, k % 2 ? 0xe4e6ee : c1, 0.55); sbox(st, standMesh, ae - 0.3, ae + 0.3, e0, e1, g3.h + 1.15, g3.h + 1.26, 0xf0f2f8, 0); }
      sbox(st, wallMesh, s * half - 0.2, s * half + 0.2, lb, ub, 0, P.low.y0 + (P.low.rows - 1) * P.low.rise + 0.6, 0x35383f, 0.45);
    }
    // the rails: along the front of both tiers
    for (const [e, y, bb] of [[half, P.low.y0 + 0.4, lb - 0.12], [half + 1, P.up.y0 + 0.5, ub - 0.15]]) { sbox(st, standMesh, -e, e, bb - 0.03, bb + 0.03, y + 0.5, y + 0.57, 0xd8dce6, 0); for (let a = -e; a <= e; a += 3.1) sbox(st, standMesh, a - 0.03, a + 0.03, bb - 0.03, bb + 0.03, y, y + 0.55, 0xb0b4be, 0); }
    // the roof: a slab from the back, overhanging most of the upper tier, with a deep fascia
    const roofFront = ub + 1.2, rY0 = P.roofY, rY1 = P.roofY - 1.2;
    if (!open) {
      // a white sail on steel ribs: it hangs lower at the back, so from the pitch you look up into it and see the lamps shine through
      const alongX = st.id === 'near', depth = back + 0.5 - roofFront, [x, y, z] = st.toLocal(0, (roofFront + back + 0.5) / 2, (rY0 + rY1) / 2), ang = Math.atan2(rY1 - rY0, depth);
      const tilt = st.id === 'near' ? -ang : 0, tiltZ = st.id === 'left' ? -ang : st.id === 'right' ? ang : 0;
      sail.add(new THREE.BoxGeometry(alongX ? half * 2 + 4 : depth, 0.12, alongX ? depth : half * 2 + 4), { x, y, z, rx: tilt, rz: tiltZ, color: 0xffffff, grad: 0 });
      sbox(st, standMesh, -half - 2, half + 2, roofFront - 0.25, roofFront + 0.2, rY0 - 0.75, rY0 + 0.35, 0xf0f2f8, 0.1); sbox(st, standMesh, -half - 2, half + 2, roofFront - 0.28, roofFront - 0.2, rY0 - 0.42, rY0 - 0.12, 0xd0202c, 0);
      for (let a = -half; a <= half; a += 3.2) roofLamps.push([st, a, roofFront + 0.5, rY0 - 0.85]);
      for (let a = -half - 1; a <= half + 1; a += 4.8) outLamps.push([st, a, back + 0.8, top.h + 2.6]);
      for (let a = -half; a <= half + 0.1; a += 7) {        // a rib: the beam under the sail, its mast behind and the stays over the top
        const f0 = st.toLocal(a, roofFront, rY0 - 0.35), f1 = st.toLocal(a, back + 0.4, rY1 - 1.7), m0 = st.toLocal(a, back + 0.6, top.h), m1 = st.toLocal(a, back + 2.2, rY1 + 8), md = st.toLocal(a, (roofFront + back) / 2, rY0 + 0.1);
        standMesh.rod(f0, f1, 0.16, { color: 0xc4cad6, seg: 5 }); standMesh.rod(m0, m1, 0.26, { color: 0xd4d8e2, seg: 6 }); standMesh.rod(m1, f0, 0.06, { color: 0xe8ecf4, seg: 4 }); standMesh.rod(m1, md, 0.06, { color: 0xe8ecf4, seg: 4 });
      }
    }
    // the tunnel: on the left stand, in the middle, the players come out here
    if (st.id === 'left') {
      sbox(st, dark, -2.4, 2.4, lb - 0.3, lb + 6, 0, 3.2, 0xffffff, 0);
      sbox(st, wallMesh, -2.9, 2.9, lb - 4, lb, 3.0, 3.3, 0x20232a, 0.2);
      sbox(st, wallMesh, -2.9, -2.6, lb - 4, lb, 0, 3.0, 0x6a6e76, 0.2);
      sbox(st, wallMesh, 2.6, 2.9, lb - 4, lb, 0, 3.0, 0x6a6e76, 0.2);
      // dugouts either side
      for (const s of [-1, 1]) {
        sbox(st, wallMesh, s * 8 - 3.5, s * 8 + 3.5, st.line + 3.2, st.line + 5, 0, 0.12, 0x2a2d34, 0);
        sbox(st, wallMesh, s * 8 - 3.5, s * 8 + 3.5, st.line + 4.8, st.line + 5, 0, 2.1, 0x9aa4b4, 0.2);
        sbox(st, wallMesh, s * 8 - 3.5, s * 8 + 3.5, st.line + 3.2, st.line + 5, 2.1, 2.18, 0xb8c6d8, 0.1);
        for (let k = -3; k <= 3; k++) sbox(st, standMesh, s * 8 + k - 0.3, s * 8 + k + 0.3, st.line + 4.2, st.line + 4.7, 0, 0.9, s < 0 ? CLUBS.home.a : CLUBS.away.a, 0.3);
      }
    }
  }

  yield 30;
  // ---------------------------------------------------------------- the four corners
  const arcBox = (M, tier, sx, sz, rho0, rho1, h0, h1, phi0, phi1, color, grad = 0.25, color2 = null) => {
    const c = cornerC(tier), rm = (rho0 + rho1) / 2, n = Math.max(1, Math.ceil(((phi1 - phi0) * (rho1 + 1)) / 1.4));
    for (let k = 0; k < n; k++) {
      const a0 = phi0 + (phi1 - phi0) * (k / n), a1 = phi0 + (phi1 - phi0) * ((k + 1) / n), ac = (a0 + a1) / 2;
      M.add(uvBox((a1 - a0) * rm * 1.06 + 0.06, Math.abs(h1 - h0), Math.abs(rho1 - rho0)), { x: sx * (c.x + rm * Math.sin(ac)), y: (h0 + h1) / 2, z: sz * (c.z + rm * Math.cos(ac)), ry: Math.atan2(sx * Math.sin(ac), sz * Math.cos(ac)), color, color2, grad });
    }
  };
  const HP = PI / 2;
  const cornerPal = [0x8a1d2a, 0x2e3a52, 0x445064, 0x8a1d2a, 0x2e3a52];
  for (const [sx, sz] of CORNERS) {
    yield 40;
    const cRows = sz < 0 ? 8 : P.up.rows, open = sz < 0;
    // lower tier
    const lowFront = P.low.front - 3;
    arcBox(wallMesh, 'low', sx, sz, lowFront - 0.25, lowFront, 0, P.low.y0 + 0.4, 0, HP, 0x30333a, 0.3);
    for (let r = 0; r < P.low.rows; r++) {
      const { rho, h } = cornerRow('low', r), r0 = rho - 0.55 * P.low.d, r1 = r0 + P.low.d;
      arcBox(standMesh, 'low', sx, sz, r0, r1, 0, h, 0, HP, 0x4a4d55, 0.5, 0x5a5e66);
      for (let q = 0; q < 5; q++) arcBox(standMesh, 'low', sx, sz, r1 - 0.22, r1 - 0.08, h, h + 0.42, q * HP / 5 + 0.02, (q + 1) * HP / 5 - 0.02, cornerPal[(q + (r > 6 ? 1 : 0) + (sx + 1 + sz + 1) / 2) % 5], 0.3);
    }
    const lowTop = cornerRow('low', P.low.rows - 1).rho + 0.55 * P.low.d;
    arcBox(dark, 'low', sx, sz, lowTop + 0.6, lowTop + 1.4, P.low.y0 + P.low.rows * P.low.rise - 0.4, P.up.y0 - 2.6, 0, HP, 0xffffff, 0.1);
    // upper tier
    const ubR = P.low.front + P.lowDepth - P.up.over - 4;
    arcBox(wallMesh, 'up', sx, sz, ubR - 0.3, ubR, P.up.y0 - 2.75, P.up.y0 + 0.5, 0, HP, 0x22252c, 0.2);
    for (let r = 0; r < cRows; r++) {
      const { rho, h } = cornerRow('up', r), r0 = rho - 0.55 * P.up.d, r1 = r0 + P.up.d;
      arcBox(standMesh, 'up', sx, sz, r0, r1, P.up.y0 - 2.6, h, 0, HP, 0x474a52, 0.45, 0x585b63);
      for (let q = 0; q < 6; q++) arcBox(standMesh, 'up', sx, sz, r1 - 0.24, r1 - 0.08, h, h + 0.44, q * HP / 6 + 0.02, (q + 1) * HP / 6 - 0.02, cornerPal[(q + 1 + (r > 7 ? 1 : 0) + (sx + 1 + sz + 1) / 2) % 5], 0.3);
    }
    const topRow = cornerRow('up', cRows - 1), backR = topRow.rho + 0.55 * P.up.d;
    arcBox(wallMesh, 'up', sx, sz, backR, backR + 0.5, 0, topRow.h + (open ? 1.35 : 3.2), 0, HP, 0x4a4e58, 0.5);
    if (open) { arcBox(standMesh, 'up', sx, sz, backR - 0.05, backR + 0.55, topRow.h + 1.35, topRow.h + 1.5, 0, HP, 0xc8ccd6, 0); continue; }
    // the roof over the corner, a slab with a deep front edge, and its lamps
    arcBox(wallMesh, 'up', sx, sz, ubR + 1.2, backR + 0.5, P.roofY - 0.35, P.roofY - 0.2, 0, HP, 0x8a8e98, 0.2, 0xa0a4ae);
    arcBox(wallMesh, 'up', sx, sz, ubR + 0.95, ubR + 1.4, P.roofY - 0.75, P.roofY + 0.35, 0, HP, 0xd8dce6, 0.1);
    for (let k = 0; k <= 8; k++) { const a = (k / 8) * HP, [x, z] = cornerAt('up', sx, sz, ubR + 1.7, a); roofLamps.push([null, x, z, P.roofY - 0.85]); }
  }
  yield 20; const standGeo = standMesh.build(); yield 15;
  const stands = new THREE.Mesh(standGeo, fallPatch(lambert({ color: 0x9aa0aa }))); root.add(stands);
  // the walls: concrete panels with seams and rows of lit windows (an emissive map), so a wall is never a black void
  const wallTex = canvasTex(256, 256, (x, w, h) => {
    const r = rng(41); x.fillStyle = '#d4d8de'; x.fillRect(0, 0, w, h);
    const img = x.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const k = (r() - 0.5) * 16 + (Math.floor(i / 4 / w) % 64) * 0.12; d[i] += k; d[i + 1] += k; d[i + 2] += k * 1.05; }
    x.putImageData(img, 0, 0);
    x.fillStyle = 'rgba(40,46,58,0.55)'; for (let k = 0; k < 4; k++) x.fillRect(0, k * 64, w, 3); x.fillRect(0, 0, 3, h); x.fillRect(128, 0, 3, h);
    x.fillStyle = 'rgba(255,255,255,0.18)'; for (let k = 0; k < 4; k++) x.fillRect(0, k * 64 + 3, w, 2);
  });
  const winTex = canvasTex(256, 256, (x, w, h) => {
    const r = rng(43); x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    for (const row of [30, 158]) for (let i = 0; i < 7; i++) if (r() < 0.6) { x.fillStyle = r() < 0.75 ? '#ffd490' : '#9fc4ff'; x.fillRect(i * 36 + 6, row, 22, 12); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(i * 36 + 6, row, 22, 3); }
  });
  const wallMat = fallPatch(lambert({ map: wallTex, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.85 }));
  root.add(new THREE.Mesh(wallMesh.build(), wallMat)); yield 15;
  // the concourse mouths: dark, with strips of lights along them
  const concTex = canvasTex(256, 128, (x, w, h) => {
    const r = rng(47); x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, w, h);
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(60,80,130,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { x.fillStyle = r() < 0.8 ? '#ffe2a8' : '#a8c8ff'; x.fillRect(i * 22 + 3, 40, 14, 5); x.fillStyle = 'rgba(255,226,168,0.22)'; x.fillRect(i * 22 - 2, 36, 24, 14); }
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,220,160,${0.2 + r() * 0.5})`; x.fillRect(r() * w, 60 + r() * 56, 2, 2); }
  });
  root.add(new THREE.Mesh(dark.build(), fallPatch(new THREE.MeshBasicMaterial({ map: concTex, vertexColors: true }))));
  out.stands = stands;
  // the sail: lit from below by the lamps under it, ribbed, brighter at its front edge
  root.add(new THREE.Mesh(sail.build(), fallPatch(lambert({ color: 0xb8bccb, emissive: 0x3a3f58 }))));

  yield 30;
  // ---------------------------------------------------------------- the floodlight towers, lamps and beams
  const towerM = new Mesher(), lampM = new Mesher();
  const heads = [];
  for (const t of P.masts) {
    const { x, z, h } = t, far = z < 0;
    // a tapering lattice of four legs with cross braces
    const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const w0 = 2.2, w1 = 0.8;
    const at = (k, y) => { const w = w0 + (w1 - w0) * (y / h); return [x + legs[k][0] * w, y, z + legs[k][1] * w]; };
    for (let k = 0; k < 4; k++) towerM.rod(at(k, 0), at(k, h), 0.16, { color: 0x7a7f88, seg: 5 });
    for (let y = 0; y < h - 2; y += 4) for (let k = 0; k < 4; k++) {
      towerM.rod(at(k, y), at((k + 1) % 4, y + 4), 0.06, { color: 0x666a72, seg: 4 });
      towerM.rod(at(k, y + 4), at((k + 1) % 4, y + 4), 0.06, { color: 0x666a72, seg: 4 });
    }
    // the head: a big frame facing the centre, tilted down
    const yaw = Math.atan2(-x, -z), tilt = far ? 0.22 : 0.5;
    const hc = new THREE.Vector3(x, h + (far ? 2.6 : 4.2), z);
    const fw = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    towerM.box(13, far ? 5.4 : 8, 0.6, { x: hc.x, y: hc.y, z: hc.z, ry: yaw, rx: tilt, color: 0x2a2c32, grad: 0.1 });
    towerM.rod([x, h - 0.5, z], [hc.x, hc.y - 2, hc.z], 0.25, { color: 0x6a6e76 });
    // lamps: a grid on the face, each a warm disc
    const face = new THREE.Vector3(0, -Math.sin(tilt), Math.cos(tilt)).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const upv = new THREE.Vector3().crossVectors(face, right).normalize().negate();
    for (let i = 0; i < 7; i++) for (let j = 0; j < (far ? 3 : 4); j++) {
      const p = hc.clone().addScaledVector(right, (i - 3) * 1.75).addScaledVector(upv, (j - (far ? 1 : 1.5)) * (far ? 1.6 : 1.75)).addScaledVector(face, 0.36);
      lampM.cyl(0.7, 0.62, 0.12, 10, { x: p.x, y: p.y, z: p.z, ry: yaw, rx: tilt + PI / 2, color: 0xfff6e0, color2: 0xffffff, grad: 0 });
    }
    heads.push({ c: hc, face, yaw });
    // a few service floodlights on the roof edges could go here; the towers carry the light
  }
  // lamps under the roofs' front edges and a band of light round the outside of each stand
  for (const [st, a, b, h] of roofLamps) { const [x, y, z] = st ? st.toLocal(a, b, h) : [a, h, b]; lampM.box(0.9, 0.25, 0.9, { x, y, z, color: 0xfff2d8, grad: 0 }); }
  for (const [st, a, b, h] of outLamps) { const [x, y, z] = st.toLocal(a, b, h); lampM.box(1.6, 0.5, 0.2, { x, y, z, ry: st.id === 'left' || st.id === 'right' ? PI / 2 : 0, color: 0xffc070, grad: 0 }); }
  root.add(new THREE.Mesh(towerM.build(), fallPatch(lambert())));
  const lampMat = basic({ fog: false }); out.mats.push(lampMat);
  root.add(new THREE.Mesh(lampM.build(), lampMat));
  out.lampMat = lampMat;

  // the glow round each lamp head, and the beams: soft cones in a light haze
  const glowTex = canvasTex(128, 128, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(0.15, 'rgba(255,236,200,0.55)'); g.addColorStop(0.45, 'rgba(255,220,170,0.12)'); g.addColorStop(1, 'rgba(255,220,170,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
  const glows = [];
  for (const hd of heads) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0.72 }));
    s.position.copy(hd.c).addScaledVector(hd.face, 1.2); s.scale.set(30, 22, 1); s.renderOrder = 2; root.add(s); glows.push(s);
  }
  // a column of lit haze hanging from each head down the tower (the floods are visibly ON even when the lamps are above the frame)
  const colTex = canvasTex(64, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,238,200,0.95)'); g.addColorStop(0.12, 'rgba(255,224,170,0.55)'); g.addColorStop(0.5, 'rgba(255,214,160,0.16)'); g.addColorStop(1, 'rgba(255,214,160,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'destination-in'; const gh = x.createLinearGradient(0, 0, w, 0); gh.addColorStop(0, 'rgba(0,0,0,0)'); gh.addColorStop(0.5, 'rgba(0,0,0,1)'); gh.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gh; x.fillRect(0, 0, w, h);
  });
  for (const hd of heads) {
    const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: colTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0.6 }));
    c.center.set(0.5, 0.96); c.position.copy(hd.c).addScaledVector(hd.face, 1.0); c.scale.set(20, 58, 1); c.renderOrder = 2; root.add(c); glows.push(c);
  }
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uI: { value: 1 }, uT: { value: 0 }, uCol: { value: new THREE.Color(0xffe8c0) } },
    vertexShader: `
      attribute vec3 aAxis;
      varying float vAlong; varying vec3 vWp; varying vec3 vN; varying vec3 vAxis;
      void main(){
        vAlong = uv.y;
        vec4 wp = modelMatrix * vec4(position,1.);
        vWp = wp.xyz;
        vN = mat3(modelMatrix) * normal;
        vAxis = mat3(modelMatrix) * aAxis;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    // (the view-dependent terms are worked per pixel: per vertex they were interpolated along the whole length of a
    // cone with one quad per side, and showed as big triangular patches in the sky and on the pitch)
    fragmentShader: `
      uniform float uI; uniform float uT; uniform vec3 uCol; varying float vAlong; varying vec3 vWp; varying vec3 vN; varying vec3 vAxis;
      void main(){
        vec3 v = normalize(cameraPosition - vWp);
        float vEdge = abs(dot(normalize(vN), v));          // soft at the silhouettes
        float vAx = abs(dot(normalize(vAxis), v));         // brighter looking up a beam than across it
        float dust = 0.86 + 0.14 * sin(vAlong * 46.0 - uT * 0.5);
        float core = smoothstep(0.12, 0.95, vEdge); core *= core;          // a shaft: bright down its middle, gone at its skin
        float a = core * (0.4 + 0.6 * pow(vAx, 1.3)) * (0.05 + 0.95 * pow(vAlong, 1.4)) * 0.72 * uI * dust;
        gl_FragColor = vec4(uCol * a, 1.);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  out.beamMat = beamMat;
  const beamGeo = new THREE.CylinderGeometry(0.12, 1, 1, 24, 1, true); // top small (the lamp), bottom wide; uv.y = 1 at the top
  beamGeo.translate(0, -0.5, 0);
  const beamParts = [];
  const targets = [[0, 0, 0.55, 15], [0, -22, 0.75, 17], [-18, -30, 0.55, 13], [18, 10, 0.4, 13]];
  heads.forEach((hd, i) => {
    for (let k = 0; k < 3; k++) {
      const tg = targets[(i + k) % targets.length];
      const tp = new THREE.Vector3(tg[0] * (hd.c.x > 0 ? -1 : 1) * 0.4 + (k - 1) * 9, 0, tg[1] * Math.sign(hd.c.z) * -0.2 + (k === 2 ? -Math.sign(hd.c.z) * 18 : 0));
      const from = hd.c.clone().addScaledVector(hd.face, 0.6);
      const dir = tp.clone().sub(from), len = dir.length();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
      beamParts.push({ geo: beamGeo, m: new THREE.Matrix4().compose(from, q, new THREE.Vector3(tg[3] * 0.95, len, tg[3] * 0.95)) });
    }
  });
  // all twelve beams are one mesh
  const beamG = mergeGeos(beamParts), per = beamGeo.attributes.position.count, axis = new Float32Array(per * beamParts.length * 3);
  beamParts.forEach((b, i) => { const d = new THREE.Vector3(0, -1, 0).transformDirection(b.m); for (let k = 0; k < per; k++) axis.set([d.x, d.y, d.z], (i * per + k) * 3); });
  beamG.setAttribute('aAxis', new THREE.BufferAttribute(axis, 3));
  const beams = new THREE.Mesh(beamG, beamMat); beams.renderOrder = 3; root.add(beams);

  out.glows = glows;
  out.heads = heads;
  return out;
}
