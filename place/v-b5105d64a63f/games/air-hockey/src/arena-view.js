// What Akiman sees in Crossroads: the plus-shaped table, his hand, the three across the table
// (characters.js) and the room around it (room.js). The physics (x, y) maps to three.js as
// X = x, Z = -y; his seat is at +Z, nearest the camera, and the camera stands behind his goal.
// Online, every screen is built the same way from its own seat (opts.viewer): the camera stands
// behind that seat's goal, turned to face the middle, that seat is the hand and sleeve, and the
// other three seats (his included, as the blue fourth person) are the characters.
// The look is for Akiman's eyes only: nothing in here ever moves a mallet, and nothing sits between
// his mouse and his mallet (no camera move, no blur, no post-processing).

import * as THREE from 'three';
import { DROP_TIME, tableSDF } from './arena.js';
import { look } from './looks.js';
import { createCharacters } from './characters.js';
import { createRoom } from './room.js';
import { createFx } from './fx.js';
import { createBottles } from './bottles.js';
import { Mesher, SHARED, markShared, beginCollect, endCollect, soft, tableShadow } from './gfx.js';
import { RAIL_T, RAIL_H, railGeometry, baseGeometry, paintField, createGlow } from './table-look.js';
import { gripHand, malletGeometry, WRIST } from './hand-look.js';
import { crownGeo, crownTall } from './characters.js';
import { dressPage } from './ui.js';

const PUCK_H = 0.012, MAX_PUCKS = 8, FRAME_T = 0.06; // (FRAME_T: the rail's width the camera was framed with; it stays)
export const CAMERA_SPOT = { height: 0.78, back: 0.55 };

// textures and geometry that never change are made once, not once per match
const CACHE = {};
const cached = (k, f) => CACHE[k] || (CACHE[k] = markShared(f()));

function radialTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function textCanvas(text, color, w = 256, h = 512) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.font = `900 ${text.length > 1 ? Math.round(w * 0.58) : Math.round(w * 0.82)}px system-ui, Arial Black, sans-serif`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = color; x.fillText(text, w / 2, h / 2 + 8);
  return c;
}

// The outline of a shaped table: closed loops of points (physics coordinates), traced where
// the table's edge distance crosses zero on a fine grid. The longest loop is the outer edge.
const LOOPS = new Map(); // (the same table shape comes back every match)
export function shapeLoops(A, cell = 0.012) {
  const key = JSON.stringify(A.parts) + cell; if (!LOOPS.has(key)) { if (LOOPS.size > 24) LOOPS.clear(); LOOPS.set(key, traceLoops(A, cell)); } return LOOPS.get(key);
}
function traceLoops(A, cell) {
  const { x0, x1, y0, y1 } = A.bbox, nx = Math.ceil((x1 - x0) / cell) + 3, ny = Math.ceil((y1 - y0) / cell) + 3;
  // the grid is nudged off round numbers and no sample is exactly 0, so an edge that lies on a
  // grid line can't make two pieces of outline meet at one point
  const X = (i) => x0 - cell + 0.000371 + i * cell, Y = (j) => y0 - cell + 0.000613 + j * cell;
  const v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const d = tableSDF(A, X(i), Y(j)); v[j * nx + i] = Math.abs(d) < 1e-7 ? 1e-7 : d; }
  const key = (x, y) => `${Math.round(x * 1e5)},${Math.round(y * 1e5)}`;
  const next = new Map();
  const lerp = (ia, ja, ib, jb) => { const a = v[ja * nx + ia], b = v[jb * nx + ib], t = a / (a - b); return [X(ia) + (X(ib) - X(ia)) * t, Y(ja) + (Y(jb) - Y(ja)) * t]; };
  for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
    const a = v[j * nx + i] < 0, b = v[j * nx + i + 1] < 0, c = v[(j + 1) * nx + i + 1] < 0, d = v[(j + 1) * nx + i] < 0;
    const idx = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (d ? 8 : 0);
    if (idx === 0 || idx === 15) continue;
    const E = { b: () => lerp(i, j, i + 1, j), r: () => lerp(i + 1, j, i + 1, j + 1), t: () => lerp(i, j + 1, i + 1, j + 1), l: () => lerp(i, j, i, j + 1) };
    // segments go with the inside on their left (counter-clockwise round the table)
    const segs = { 1: [['l', 'b']], 2: [['b', 'r']], 3: [['l', 'r']], 4: [['r', 't']], 5: [['l', 't'], ['r', 'b']], 6: [['b', 't']], 7: [['l', 't']],
      8: [['t', 'l']], 9: [['t', 'b']], 10: [['b', 'l'], ['t', 'r']], 11: [['t', 'r']], 12: [['r', 'l']], 13: [['r', 'b']], 14: [['b', 'l']] }[idx];
    for (const [e0, e1] of segs) { const p = E[e1](), q = E[e0](); next.set(key(q[0], q[1]), p); }
  }
  const loops = [], seen = new Set();
  for (const [k0, p0] of next) {
    if (seen.has(k0)) continue;
    const loop = []; let k = k0, guard = 0;
    while (!seen.has(k) && next.has(k) && guard++ < 200000) { seen.add(k); const p = next.get(k); loop.push(p); k = key(p[0], p[1]); }
    if (loop.length > 8) loops.push(loop);
  }
  loops.sort((a, b) => b.length - a.length);
  return loops;
}
// points round the table's edge, about 1.5 cm apart (physics coordinates)
function edgePoints(A) {
  const pts = [], loop = shapeLoops(A)[0] || [];
  let last = null;
  for (const p of loop) if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= 0.012) { pts.push(p); last = p; }
  return pts;
}
// which way is out of the table at every point of its closed outline (from its neighbours along the edge, so a corner turns smoothly)
function outsOf(raw, w = 3) { const n = raw.length; return raw.map((_, i) => { const a = raw[(i - w + n) % n], b = raw[(i + w) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; }); }
// a line with the points nobody needs taken out (off the line by less than tol), none further apart than `far`
function thin(pts, tol = 0.0009, far = 0.4) {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const go = (a, b) => { const [x0, y0] = pts[a], dx = pts[b][0] - x0, dy = pts[b][1] - y0, l = Math.hypot(dx, dy), ring = l < 1e-6; let m = tol, at = -1; for (let i = a + 1; i < b; i++) { const d = ring ? Math.hypot(pts[i][0] - x0, pts[i][1] - y0) : Math.abs((pts[i][0] - x0) * dy - (pts[i][1] - y0) * dx) / l; if (d > m) { m = d; at = i; } } if (at < 0 && l > far) at = (a + b) >> 1; if (at > a && at < b) { keep[at] = 1; go(a, at); go(at, b); } };
  go(0, pts.length - 1); return pts.filter((_, i) => keep[i]);
}
// whose arm (or corner of the middle) a point is in
const seatOf = (x, y) => (Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0);

export function createArenaView(...a) { const g = arenaViewSteps(...a); for (;;) { const q = g.next(); if (q.done) return q.value; } }
// the same a step at a time (in the place it is made while he walks about: seat-play.js): every yield says about how many ms the next step is
export function* arenaViewSteps(renderer, G, opts = {}) {
  dressPage(); // (the menus' and the results' look: once a page)
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.03, 80);
  const A0 = G.arena;
  // whose screen this is: their seat, and the turn that brings it round to the bottom (seat 0's place)
  const viewer = opts.viewer || 0, yaw = viewerYaw(G, viewer);
  const YAXIS = new THREE.Vector3(0, 1, 0);
  const fromV = (v) => (yaw ? v.applyAxisAngle(YAXIS, yaw) : v); // a point in the viewer's frame (as if at seat 0) -> the room
  const toV = (v) => (yaw ? v.applyAxisAngle(YAXIS, -yaw) : v);
  const colorOf = (owner) => new THREE.Color(G.players[owner]?.color || '#888');
  const madeTex = []; beginCollect(madeTex);

  // the room around the table and the people in it (both only read the game)
  const room = createRoom(G, scene, camera, { viewer, yaw });
  yield 60;
  const people = createCharacters(G, scene, camera, { viewer, yaw, tags: !!opts.tags });
  yield 40;

  // the table: one group for everything on it
  const table = new THREE.Group(); scene.add(table);
  const HALF = Math.max(A0.bbox.x1, A0.bbox.y1), END = HALF - 0.05, ARM = (A0.parts && A0.parts[0] && A0.parts[0].hx) || END, colors = G.players.map((p) => p.color);
  const surfMat = new THREE.MeshStandardMaterial({ map: cached('surface' + colors.join(), () => paintField(HALF, ARM, END, colors)), roughness: 0.42 });
  let surf, shapeKey = '';
  function shapeGeometry() { // the playfield, from the outline
    const A = G.arena, sh = new THREE.Shape(thin(shapeLoops(A, A.coarse ? 0.02 : 0.012)[0] || [], 0.0004, 9).map(([x, y]) => new THREE.Vector2(x, y))), geo = new THREE.ShapeGeometry(sh), pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + HALF) / (2 * HALF), (pos.getY(i) + HALF) / (2 * HALF));
    geo.rotateX(-Math.PI / 2); return geo;
  }
  surf = new THREE.Mesh(shapeGeometry(), surfMat); table.add(surf); shapeKey = JSON.stringify(A0.parts);
  scene.add(new THREE.Mesh(cached('base', () => baseGeometry(END)), soft()));

  // rails: one smooth strip round the edge, with gaps at open goals; a bricked-up goal (its
  // player is out) shows as a light grey stretch of rail
  const railMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05 });
  const rails = new THREE.Mesh(new THREE.BufferGeometry(), railMat);
  table.add(rails);
  const glow = createGlow(table);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), YAX = new THREE.Vector3(0, 1, 0);
  let railVer = -1;
  function mouthOf(A, x, y, open) {
    for (const g of A.goals) {
      if (g.open !== open) continue;
      const ux = x - g.cx, uy = y - g.cy;
      const u = ux * g.nx + uy * g.ny, v = -ux * g.ny + uy * g.nx;
      if (Math.abs(u) < 0.05 && Math.abs(v) < g.w / 2) return g;
    }
    return null;
  }
  function buildRails() {
    const A = G.arena, raw = edgePoints(A); // the closed outline, without its first point again at the end
    const N = raw.length;
    const gap = raw.map(([x, y]) => !!mouthOf(A, x, y, true));
    // runs of rail between gaps, each ending exactly at a goal post
    const runs = [];
    let start = gap.indexOf(true);
    if (start < 0) { runs.push(raw.concat([raw[0]])); }
    else {
      let cur = null;
      for (let k = 1; k <= N; k++) {
        const i = (start + k) % N, j = (start + k - 1) % N;
        const edgeAt = (pIn, pOut) => { // bisect to where the gap begins
          let lo = 0, hi = 1;
          for (let it = 0; it < 20; it++) { const m = (lo + hi) / 2, x = pOut[0] + (pIn[0] - pOut[0]) * m, y = pOut[1] + (pIn[1] - pOut[1]) * m; if (mouthOf(A, x, y, true)) hi = m; else lo = m; }
          return [pOut[0] + (pIn[0] - pOut[0]) * lo, pOut[1] + (pIn[1] - pOut[1]) * lo];
        };
        if (!gap[i]) {
          if (!cur) { cur = [edgeAt(raw[j], raw[i])]; }
          cur.push(raw[i]);
        } else if (cur) { cur.push(edgeAt(raw[i], raw[j])); runs.push(cur); cur = null; }
      }
      if (cur) runs.push(cur);
    }
    const all = outsOf(raw); { const [x, y] = raw[0], [a, b] = all[0]; if (tableSDF(A, x + a * 0.01, y + b * 0.01) < 0) for (const o of all) { o[0] = -o[0]; o[1] = -o[1]; } } // (whichever way round the outline was traced)
    const near = ([x, y]) => { let b = 0, m = 1e9; for (let i = 0; i < raw.length; i++) { const d = (raw[i][0] - x) ** 2 + (raw[i][1] - y) ** 2; if (d < m) { m = d; b = i; } } return all[b]; };
    const cut = runs.map((run) => { const pts = thin(run); return { pts, outs: pts.map(near) }; });
    rails.geometry.dispose(); rails.geometry = railGeometry(cut, (x, y) => !G.shelf && !!mouthOf(A, x, y, false), seatOf, colors);
    glow.build(raw.filter((_, i) => i % 2 === 0), all.filter((_, i) => i % 2 === 0), seatOf, colors);
  }

  // per goal: a dark slot below the gap, a flash when it's scored in, a coloured crease and a coloured frame round the mouth
  const goals = A0.goals.map((g) => {
    // the slot: a dark throat behind the edge, its walls catching a little of the seat's light
    const pm = new Mesher(), cc = colorOf(g.owner), deep = 0x050507;
    // (in a goal's own frame +z is toward the field, -z out of the table)
    pm.box(g.w, 0.004, RAIL_T + 0.05, { y: -0.052, z: -0.02, color: deep, grad: 0 }); pm.box(g.w + 0.01, 0.1, 0.006, { y: -0.02, z: -RAIL_T / 2 - 0.03, color: deep, color2: cc.clone().multiplyScalar(0.5), grad: 0 }); pm.box(g.w, 0.05, 0.004, { y: -0.028, z: RAIL_T / 2 + 0.001, color: deep, grad: 0 });
    for (const sx of [-1, 1]) pm.box(0.006, 0.08, RAIL_T + 0.05, { x: sx * g.w / 2, y: -0.03, z: -0.015, color: deep, color2: cc.clone().multiplyScalar(0.55), grad: 0 });
    const pocket = new THREE.Mesh(pm.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); pocket.rotation.order = 'YXZ';
    table.add(pocket);
    const flash = new THREE.Mesh(new THREE.PlaneGeometry(g.w, 0.09), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    flash.rotation.order = 'YXZ'; table.add(flash);
    const crease = new THREE.Mesh(new THREE.RingGeometry(0.234, 0.248, 48, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color: colorOf(g.owner), transparent: true, opacity: 0.6, depthWrite: false }));
    crease.rotation.order = 'YXZ'; table.add(crease);
    // the mouth's frame in the seat's colour (steady, unlit): a bar along the outer edge of the slot and a cap on each rail end,
    // so an open goal reads at a glance from any side (a bricked-up one loses it)
    const fb = new Mesher(), lite = cc.clone().lerp(new THREE.Color(0xffffff), 0.12), low = cc.clone().multiplyScalar(0.62);
    // a painted sill level with the field, a rounded bar behind the slot, a cap on each rail's end: the way in stays open
    fb.box(g.w, 0.0016, 0.013, { y: 0.0002, z: RAIL_T / 2 - 0.007, color: cc, grad: 0 });
    fb.rod([-g.w / 2 - 0.03, 0.034, -RAIL_T / 2 - 0.034], [g.w / 2 + 0.03, 0.034, -RAIL_T / 2 - 0.034], 0.0125, { color: lite, grad: 0, seg: 10 }); fb.box(g.w + 0.06, 0.06, 0.012, { y: 0.004, z: -RAIL_T / 2 - 0.034, color: low, color2: cc, grad: 0 });
    for (const sx of [-1, 1]) { fb.box(0.028, RAIL_H + 0.02, RAIL_T + 0.036, { x: sx * (g.w / 2 + 0.016), y: 0.0135, z: -0.018, color: low, color2: cc, grad: 0 }); fb.rod([sx * (g.w / 2 + 0.016), 0.047, RAIL_T / 2 - 0.008], [sx * (g.w / 2 + 0.016), 0.047, -RAIL_T / 2 - 0.034], 0.0115, { color: lite, grad: 0, seg: 10 }); fb.sphere(0.0125, { x: sx * (g.w / 2 + 0.016), y: 0.046, z: RAIL_T / 2 - 0.008, color: cc, color2: lite, grad: 0 }, 12, 9); }
    const frame = new THREE.Mesh(fb.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); frame.rotation.order = 'YXZ';
    table.add(frame);
    return { pocket, flash, crease, frame, t: 0 };
  });
  function placeGoals(dt) {
    G.arena.goals.forEach((g, i) => {
      const o = goals[i];
      const yaw = Math.atan2(g.ny, g.nx) - Math.PI / 2; // turns the slot so its width runs along the edge
      o.pocket.visible = g.open; o.frame.visible = g.open;
      o.frame.position.set(g.cx + g.nx * RAIL_T / 2, 0, -(g.cy + g.ny * RAIL_T / 2)); o.frame.rotation.y = yaw;
      o.pocket.position.copy(o.frame.position);
      o.pocket.rotation.y = yaw;
      o.flash.position.set(g.cx - g.nx * 0.01, 0.002, -(g.cy - g.ny * 0.01));
      o.flash.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ');
      o.t = Math.max(0, o.t - dt * 1.6); o.flash.material.opacity = o.t * 0.9; o.flash.visible = o.t > 0.005; o.frame.material.color.setScalar(1 + 1.6 * o.t * (0.5 + 0.5 * Math.sin(o.t * 40)));
      o.crease.position.set(g.cx, 0.0009, -g.cy);
      o.crease.rotation.set(-Math.PI / 2, yaw + Math.PI, 0, 'YXZ');
      const p = G.players[g.owner];
      if (!p || G.arena.noCrease || G.shelf) { o.crease.visible = false; return; } // a drain (the river's end), or a place too narrow for creases
      const fade = g.open ? 0.6 : Math.max(0, 0.6 - (G.t - (p.outAt ?? G.t)) * 1.5);
      o.crease.material.opacity = fade; o.crease.visible = fade > 0.01;
    });
  }

  yield 30;
  // lines on the table: where each seat's area ends (the game says where)
  const areaLines = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.0015, 0.008), new THREE.MeshBasicMaterial({ color: 0x8a93a6, transparent: true, opacity: 0.55, depthWrite: false }), 8);
  areaLines.position.y = 0.0008; areaLines.frustumCulled = false; table.add(areaLines);
  function placeAreaLines() {
    let n = 0;
    for (const [ax, ay, bx, by] of G.arena.lines || []) {
      if (n >= 8) break;
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
      V3.set((ax + bx) / 2, 0, -(ay + by) / 2); Q.setFromAxisAngle(YAX, Math.atan2(dy, dx)); S3.set(len, 1, 1);
      M4.compose(V3, Q, S3); areaLines.setMatrixAt(n++, M4);
    }
    areaLines.count = n; areaLines.instanceMatrix.needsUpdate = true;
  }

  // blob shadows
  const shadowTex = cached('blob', radialTexture);
  const blobGeo = new THREE.PlaneGeometry(2, 2);
  function blob(r, strength) {
    const m = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: strength }));
    m.scale.set(r, r, 1); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; table.add(m); return m;
  }

  // pucks (a pool)
  const rP = G.cfg.puckRadius;
  const puckMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32 });
  // a turned puck, near black, with a pale groove; and on its top the ring of whoever touched it last
  const puckGeo = cached('puck', () => { const m = new Mesher(), v = (r, y) => new THREE.Vector2(r, y); m.add(new THREE.LatheGeometry([v(rP * 0.93, 0), v(rP * 0.985, 0.0012), v(rP, 0.003), v(rP, PUCK_H - 0.003), v(rP * 0.985, PUCK_H - 0.0008), v(rP * 0.93, PUCK_H), v(rP * 0.3, PUCK_H), v(rP * 0.27, PUCK_H - 0.0012), v(0.00001, PUCK_H - 0.0012)], 40), { color: 0x14151a, grad: 0 }); return m.build(); });
  const ringGeo = cached('puckRing', () => new THREE.RingGeometry(rP * 0.5, rP * 0.86, 40).rotateX(-Math.PI / 2).translate(0, PUCK_H + 0.0005, 0)), PALE = new THREE.Color(0xf6f6f0);
  const xrayGeo = cached('xray', () => new THREE.RingGeometry(rP * 0.82, rP * 1.08, 40).rotateX(-Math.PI / 2));
  const xrayMat = new THREE.MeshBasicMaterial({ color: look.xray, transparent: true, opacity: 0.95, depthFunc: THREE.GreaterDepth, depthWrite: false, side: THREE.DoubleSide });
  const pucks = [];
  for (let i = 0; i < MAX_PUCKS; i++) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: PALE })); g.add(new THREE.Mesh(puckGeo, puckMat)); g.add(ring);
    table.add(g);
    const xray = new THREE.Mesh(xrayGeo, xrayMat); xray.renderOrder = 20; table.add(xray);
    pucks.push({ g, ring, by: -2, pop: 0, xray, shadow: blob(rP * 1.5, 0.5) });
  }
  // sparks on a hard hit, confetti out of a goal, a faint trail behind a fast puck (fx.js: two draw calls)
  const fx = createFx(scene, G, { rP, puckH: PUCK_H, maxPucks: MAX_PUCKS });

  // mallets (one turned piece each, in their seat's colour: hand-look.js)
  const malletMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.02 });
  const mallets = G.mallets.map((m) => {
    const mesh = new THREE.Mesh(cached('mallet' + colors[m.owner], () => malletGeometry(null, colors[m.owner]).build()), malletMat);
    table.add(mesh);
    return { group: mesh, shadow: blob(m.r * 1.35, 0.55) };
  });

  const bottles = G.shelf ? createBottles(scene, G) : null; // Top Shelf (shelf.js)

  // his hand on his mallet (it holds the knob: hand-look.js), a bent forearm and a hoodie's cuff that fades out toward him
  const shade = tableShadow(G), hand = new THREE.Mesh(gripHand('skin', 1), soft()), arm = createMyArm(colors[viewer]); hand.frustumCulled = false;
  table.add(hand); table.add(arm.mesh); const handSh = shade.of(new THREE.Mesh(gripHand('glove', 1, 0, true))), armSh = shade.of(arm.mesh, true); table.add(handSh); table.add(armSh);

  // royale: the shot that knocked him out, its last 1.5 s drawn on the table in the shooter's
  // colour (it grows in over a quarter of a second, then stays while he watches)
  const deathLine = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.002, 0.012), new THREE.MeshBasicMaterial({ color: 0xffffff }), 200);
  deathLine.frustumCulled = false; deathLine.count = 0; deathLine.position.y = 0.0016; table.add(deathLine);
  const dcol = new THREE.Color(); let dcOwner = -2;
  const dlIdx = (j, L) => (j * 2 < L ? j * 2 : L - 1);
  function placeDeathLine() {
    const D = (G.deathPaths && G.deathPaths[viewer]) || (viewer === 0 ? G.deathPath : null);
    if (!D) { deathLine.count = 0; return; }
    const all = D.pts, L = all.length, NP = Math.ceil(L / 2) + (L % 2 === 0 ? 1 : 0); // every second point, and the last
    const grow = Math.min(1, (G.t - D.at) / 0.25), upto = Math.max(1, Math.round(NP * grow));
    if (D.owner !== dcOwner) { dcOwner = D.owner; dcol.set(G.players[D.owner]?.color || '#888'); }
    let n = 0;
    for (let k = Math.max(0, NP - upto - 1); k + 1 < NP && n < 200; k++) {
      const a = all[dlIdx(k, L)], b = all[dlIdx(k + 1, L)], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
      if (len < 1e-4) continue;
      V3.set((a.x + b.x) / 2, 0, -(a.y + b.y) / 2); Q.setFromAxisAngle(YAX, Math.atan2(dy, dx)); S3.set(len + 0.004, 1, 1);
      M4.compose(V3, Q, S3); deathLine.setMatrixAt(n, M4); deathLine.setColorAt(n, dcol); n++;
    }
    deathLine.count = n; deathLine.instanceMatrix.needsUpdate = true; if (deathLine.instanceColor) deathLine.instanceColor.needsUpdate = true;
  }

  // the big number in the middle (players left) and his lives
  function digitPlane(w, h) {
    const tex = new THREE.CanvasTexture(textCanvas('0', '#fff')); tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: look.scoreAlpha, polygonOffset: true, polygonOffsetFactor: -2 }));
    mesh.rotation.x = -Math.PI / 2; mesh.renderOrder = 1; table.add(mesh);
    return { mesh, tex, shown: null, flash: 0 };
  }
  function setDigit(d, text, color) { if (d.shown === text + color) return; d.shown = text + color; d.tex.image = textCanvas(text, color); d.tex.needsUpdate = true; }
  const bigNum = digitPlane(0.3, 0.6);
  { const off = fromV(new THREE.Vector3(0, 0, -0.05)); bigNum.mesh.position.set(A0.hud.x + off.x, 0.0012, -A0.hud.y + off.z); }
  bigNum.mesh.rotation.z = yaw; // reads upright from this seat
  const lifeDots = [];
  if (G.players[viewer].lives !== undefined) {
    const dotGeo = cached('dot', () => new THREE.CircleGeometry(0.022, 24));
    for (let k = 0; k < Math.max(1, G.v.lives); k++) {
      const dot = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: G.players[viewer].color, transparent: true, opacity: 0.9, depthWrite: false }));
      dot.rotation.x = -Math.PI / 2; table.add(dot); lifeDots.push(dot);
    }
  }

  // everybody's points, painted beside their goal and read from this seat: nobody has to look up at the board. A change jumps.
  const points = G.players.map((p, i) => {
    const d = digitPlane(0.2, 0.2), g = A0.goals[i], lat = i === viewer ? 1 : (i - viewer + 4) % 4 === 1 ? 1 : -1, off = 0.4 * lat; d.mesh.rotation.z = yaw; d.mesh.renderOrder = 2;
    d.mesh.position.set(g.cx - g.nx * 0.135 - g.ny * off, 0.0013, -(g.cy - g.ny * 0.135 + g.nx * off)); d.val = null; d.t = 9; d.dir = 0; d.bx = d.mesh.position.x; return d;
  });
  function placePoints(dt) {
    points.forEach((d, i) => {
      const p = G.players[i], v = p.points || 0; if (d.val !== v) { d.dir = d.val === null ? 0 : v - d.val; d.val = v; d.t = d.dir ? 0 : 9; d.tex.image = pointsCanvas(G.shelf ? String(v) : v > 0 ? '+' + v : String(v), p.color); d.tex.needsUpdate = true; }
      d.t += dt; const k = Math.max(0, 1 - d.t / 1.1), up = d.dir > 0; d.mesh.scale.setScalar(1 + (up ? 0.75 : 0.35) * k * k); d.mesh.position.x = d.bx + (d.dir < 0 ? 0.012 * k * Math.sin(d.t * 50) : 0); d.mesh.material.opacity = 0.74 + 0.26 * Math.min(1, k * 2); d.mesh.visible = p.alive || k > 0;
    });
  }
  if (G.session && G.session.champ === viewer) { // the last winner's crown: on his own screen it sits on the rail by his goal
    const g = A0.goals[viewer], c = new THREE.Mesh(crownGeo(), soft({ emissive: 0x3a2400 })), off = 0.24; c.scale.set(0.034, 0.034 * crownTall(G), 0.034); c.position.set(g.cx + g.nx * 0.045 - g.ny * off, RAIL_H, -(g.cy + g.ny * 0.045 + g.nx * off)); c.rotation.y = yaw + 0.3; table.add(c);
  }

  // camera: where he stands at his end, framing the whole table (and the faces across it) with
  // room above the far side. His position never changes during play; only its aim and zoom are
  // worked out here, once per size.
  let lastW = 16, lastH = 9;
  // (worked out in the viewer's frame, where their goal is at the bottom, then turned into the room)
  function spot() {
    const A = G.arena, g = A.goals[viewer], b = A.view || A.bbox, size = Math.max(b.x1 - b.x0, b.y1 - b.y0) / 2;
    const gv = toV(new THREE.Vector3(g.cx, 0, -g.cy));
    return fromV(new THREE.Vector3(gv.x * 0.6, CAMERA_SPOT.height + 0.4 * size, gv.z + CAMERA_SPOT.back * 0.7));
  }
  function framePoints() {
    const A = G.arena, pts = [];
    const { x0, x1, y0, y1 } = A.view || A.bbox;
    for (const x of [x0 - FRAME_T, x1 + FRAME_T]) for (const y of [y0 - FRAME_T, y1 + FRAME_T]) pts.push(new THREE.Vector3(x, RAIL_H, -y));
    pts.push(fromV(new THREE.Vector3(0, 0.3, -y1 - FRAME_T)));
    for (const p of people.framePoints(lastW / lastH)) pts.push(p); // the faces across the table stay in the picture
    return pts;
  }
  function fit() {
    camera.aspect = lastW / lastH;
    camera.position.copy(spot());
    const pts = framePoints(), eye = toV(camera.position.clone());
    let lo = Infinity, hi = -Infinity;
    for (const p0 of pts) { const p = toV(p0.clone()), a = Math.atan2(p.y - eye.y, eye.z - p.z); lo = Math.min(lo, a); hi = Math.max(hi, a); }
    camera.rotation.set((lo + hi) / 2, yaw, 0, 'YXZ'); camera.updateMatrixWorld(true);
    const inv = camera.matrixWorldInverse;
    let need = 0;
    for (const p of pts) { const q = p.clone().applyMatrix4(inv), zz = -q.z; need = Math.max(need, Math.abs(q.y / zz), Math.abs(q.x / zz) / camera.aspect); }
    camera.fov = (2 * Math.atan(need * 1.03) * 180) / Math.PI;
    camera.updateProjectionMatrix();
  }
  function setSize(w, h) { lastW = w; lastH = h; fit(); }

  const PP = { x: 0, y: 0, z: 0, drop: 0 }; // scratch, so nothing is allocated per frame
  function puckPos(P) {
    if (P.active) { const drop = P.dropT > 0 ? P.dropT / DROP_TIME : 0; PP.x = P.x; PP.y = 0.38 * drop * drop; PP.z = -P.y; PP.drop = drop; return PP; }
    const t = P.gone.t, tt = Math.min(t, 0.12), fall = Math.max(0, t - 0.05);
    PP.drop = 0;
    if (P.gone.follow) { PP.x = P.gone.x; PP.y = -4.9 * fall * fall; PP.z = -P.gone.y; return PP; }
    if (P.gone.lift) { PP.x = P.gone.x; PP.y = 0.9 * t * t + 0.25 * t; PP.z = -P.gone.y; return PP; } // taken off the table (held 7 s)
    // scored: it goes a few cm into the slot and drops inside the table, gone in 0.3 s (it used to
    // slide on past the goal and across the floor, looking like a live puck)
    const sp = Math.hypot(P.gone.vx, P.gone.vy), k = sp > 1e-6 ? Math.min(sp * tt, 0.06) / sp : 0;
    PP.x = P.gone.x + P.gone.vx * k; PP.y = -Math.min(0.08, 4.9 * fall * fall); PP.z = -(P.gone.y + P.gone.vy * k); return PP;
  }

  const tmpC = new THREE.Vector3(), SHOULDER = new THREE.Vector3();
  function update(dt, paused, events = []) {
    if (G.arenaVer !== railVer) {
      railVer = G.arenaVer;
      const k = JSON.stringify(G.arena.parts) + (G.arena.coarse ? 'c' : '');
      if (k !== shapeKey) { shapeKey = k; surf.geometry.dispose(); surf.geometry = shapeGeometry(); }
      buildRails(); placeAreaLines();
    }
    placeGoals(paused ? 0 : dt);

    // pucks
    let used = 0;
    for (const P of G.pucks) {
      if (used >= MAX_PUCKS) break;
      if (!P.active && !(P.gone && P.gone.t < (P.gone.lift || P.gone.follow ? 0.7 : 0.3))) continue;
      const o = pucks[used++];
      const p = puckPos(P);
      // held too long (7 s rule): for its last 2 s it pulses in size, faster as time runs out
      // (always visible: it can still score)
      o.g.visible = true; o.g.position.set(p.x, p.y, p.z);
      o.g.scale.setScalar(P.active && P.warn > 0 ? 1 + 0.35 * (0.5 + 0.5 * Math.sin(G.t * (10 + 26 * P.warn))) : 1);
      o.shadow.visible = P.active; o.shadow.position.set(p.x, 0.0012, p.z); o.shadow.material.opacity = 0.5 * (1 - p.drop * 0.6); o.shadow.scale.setScalar(rP * 1.5 * (1 + p.drop * 0.8));
      o.xray.visible = P.active && P.dropT <= 0; o.xray.position.set(p.x, p.y + PUCK_H + 0.001, p.z);
      { const by = P.lastHitBy ?? -1; if (by !== o.by) { o.by = by; if (by >= 0) o.pop = 1; } if (o.pop > 0) o.pop = Math.max(0, o.pop - dt * 7); const w = o.pop * 0.75; if (o.last !== w || o.lastBy !== by) { o.last = w; o.lastBy = by; o.ring.material.color.set(by >= 0 && G.players[by] ? G.players[by].color : PALE).lerp(PALE, w); } }
      fx.puck(used - 1, P, p.x, p.z, P.active && P.dropT <= 0);
    }
    for (let k = used; k < MAX_PUCKS; k++) { pucks[k].g.visible = false; pucks[k].shadow.visible = false; pucks[k].xray.visible = false; fx.puckOff(k); }

    // mallets (a mallet whose player is out sinks into the table)
    G.mallets.forEach((m, i) => {
      const o = mallets[i];
      let sink = 0;
      if (!m.on) sink = Math.min(1, (G.t - (m.offAt ?? G.t)) / 0.5);
      o.group.visible = sink < 1;
      o.group.position.set(m.x, -0.09 * sink, -m.y);
      o.shadow.visible = sink < 1; o.shadow.position.set(m.x, 0.0011, -m.y);
    });
    const m0 = G.mallets[viewer];
    hand.visible = arm.mesh.visible = handSh.visible = armSh.visible = m0.on;
    // the shoulder: below and right of his eyes, fixed in the room; the hand turns with the arm, the knob stays where the mouse is
    SHOULDER.copy(camera.position).add(fromV(tmpC.set(0.2, -0.42, 0.07)));
    { const dx = SHOULDER.x - m0.x, dz = SHOULDER.z + m0.y, ya = Math.atan2(dx, dz); hand.position.set(m0.x, 0, -m0.y); hand.rotation.y = ya; arm.place(m0.x, -m0.y, ya, SHOULDER); shade.place(handSh, hand); shade.place(armSh, null); }

    placeDeathLine();

    // score
    const hud = G.V.hud(G);
    for (const e of events) {
      if (e.type === 'goal') {
        // the goal flashes in the colour of whoever put it in (the last to touch it)
        const gi = G.arena.goals.indexOf(e.goal);
        if (gi >= 0) { goals[gi].t = 1; goals[gi].flash.material.color.set(e.scorer >= 0 ? G.players[e.scorer].color : '#8d95a8'); }
        bigNum.flash = 1;
        fx.goal(e); glow.goal(e.goal.cx, e.goal.cy, e.scorer >= 0 ? colors[e.scorer] : '#8d95a8'); // (an own goal is grey)
      } else if (e.type === 'hit') fx.hit(e);
      else if (e.type === 'bottle' && G.arena.goals[e.from]) { const g = G.arena.goals[e.from]; const by = e.by ?? e.to; glow.goal(g.cx, g.cy, by >= 0 && colors[by] ? colors[by] : '#ffffff'); }
      else if (e.type === 'rail' && e.strength > 0.5) { const by = e.puck ? e.puck.lastHitBy ?? -1 : -1; glow.hit(e.x, e.y, Math.min(1, e.strength / 5), by >= 0 && colors[by] ? colors[by] : '#e8ecff'); fx.bank(e, by); }
    }
    const endPulse = G.match.phase === 'end' ? 0.5 + 0.5 * Math.sin(G.t * 12) : 0;
    setDigit(bigNum, String(hud.big), '#3a4256');
    if (!paused) bigNum.flash = Math.max(0, bigNum.flash - dt * 1.3);
    bigNum.mesh.material.opacity = 0.22 + 0.6 * Math.max(bigNum.flash, endPulse);
    bigNum.mesh.scale.set(0.9, 1.35, 1);
    if (lifeDots.length) {
      const g = G.arena.goals[viewer], myLives = G.players[viewer].lives;
      lifeDots.forEach((d, k) => {
        const off = (k - (lifeDots.length - 1) / 2) * 0.06;
        d.position.set(g.cx - g.nx * 0.33 + (-g.ny) * off, 0.0012, -(g.cy - g.ny * 0.33 + g.nx * off));
        d.material.opacity = k < myLives ? 0.9 : 0.12;
      });
    }
    placePoints(paused ? 0 : dt);
    { const left = G.match.endsAt != null && G.match.phase === 'play' ? G.match.endsAt - G.t : 99, beat = left <= 10 ? Math.pow(Math.max(0, Math.cos((left % 1) * Math.PI * 2)), 3) : 0; if (!paused) glow.update(dt, G.t, G.match.golden ? -(0.45 + 0.35 * Math.sin(G.t * 6)) : left <= 10 && left > 0 ? (0.25 + 0.05 * (10 - left)) * beat : 0); }
    fx.update(dt, paused);
    if (bottles) bottles.update(dt, paused, events);
    people.update(dt, paused, events);
    room.update(dt, paused, events);
  }

  function render() { renderer.render(scene, camera); }

  // Frees everything this view made. A view is rebuilt every match (play.js calls this before making the next one).
  // What the module-level cache and the people's shared parts keep (SHARED) is left alone for the next view.
  let disposed = false;
  function dispose() {
    if (disposed) return; disposed = true;
    const texs = new Set(madeTex); madeTex.length = 0;
    scene.traverse((o) => {
      if (o.geometry && !SHARED.has(o.geometry)) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) {
        if (SHARED.has(m)) continue;
        for (const k in m) { const v = m[k]; if (v && v.isTexture) texs.add(v); }
        m.dispose();
      }
    });
    for (const t of texs) if (!SHARED.has(t)) t.dispose();
    scene.clear();
  }
  yield 40;
  buildRails(); placeAreaLines();
  endCollect();
  return { scene, camera, update, render, setSize, dispose, people, room, viewer, yaw, fx, glow };
}

// the digits beside a goal: a fat number with a white edge, so it reads on the pale field
function pointsCanvas(text, color) {
  const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'); x.font = `900 ${text.length > 2 ? 78 : 104}px "Trebuchet MS", "Arial Black", system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.lineWidth = 16; x.strokeStyle = 'rgba(255,255,255,0.95)'; x.strokeText(text, 80, 86); x.fillStyle = '#' + new THREE.Color(color).multiplyScalar(0.72).getHexString(); x.fillText(text, 80, 86); return c;
}

// His arm: one tube from the wrist to a cuff and a hoodie's sleeve, bent toward his shoulder, fading out before it could hide his goal.
const ARM_R = 14, ARM_T = [[0, 0.0195, 0], [0.09, 0.02, 0], [0.18, 0.0225, 0], [0.27, 0.0245, 0], [0.27, 0.0315, 3], [0.278, 0.0345, 1], [0.32, 0.0355, 1], [0.365, 0.0342, 1], [0.38, 0.0368, 2], [0.45, 0.0412, 2], [0.52, 0.0385, 2], [0.6, 0.043, 2], [0.7, 0.041, 2], [0.85, 0.045, 2], [1, 0.045, 2]];
function createMyArm(color) {
  const N = ARM_T.length, pos = new Float32Array(N * ARM_R * 3), nor = new Float32Array(N * ARM_R * 3), col = new Float32Array(N * ARM_R * 4), idx = [], c = new THREE.Color(color), skin = new THREE.Color(0xe6ae88), pal = [skin, c.clone().multiplyScalar(0.62), c.clone().multiplyScalar(0.8), c.clone().multiplyScalar(0.18)];
  for (let i = 0; i < N; i++) for (let k = 0; k < ARM_R; k++) { const [t, , q] = ARM_T[i], o = (i * ARM_R + k) * 4, p = pal[q], rib = q === 1 ? (k % 2 ? 0.88 : 1.1) : 1, u = Math.max(0, Math.min(1, (t - 0.5) / 0.5)); col[o] = p.r * rib; col[o + 1] = p.g * rib; col[o + 2] = p.b * rib; col[o + 3] = 1 - u * u * (3 - 2 * u); }
  for (let i = 0; i + 1 < N; i++) for (let k = 0; k < ARM_R; k++) { const a = i * ARM_R + k, b = i * ARM_R + (k + 1) % ARM_R, d = a + ARM_R, e = b + ARM_R; idx.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), na = new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, soft({ transparent: true })); mesh.frustumCulled = false; mesh.renderOrder = 8;
  const S = new THREE.Vector3(), A = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), Tn = new THREE.Vector3(), Rr = new THREE.Vector3(), Bb = new THREE.Vector3(), LEN = 0.47;
  return { mesh, place(x, z, ya, shoulder) {
    const sy = Math.sin(ya), cy = Math.cos(ya), dz = WRIST.dir[2], dy = WRIST.dir[1]; S.set(x + sy * (WRIST.at[2] + 0.012), WRIST.at[1] + 0.005, z + cy * (WRIST.at[2] + 0.012)); D.subVectors(shoulder, S).normalize();
    A.set(S.x + sy * dz * 0.1, S.y + dy * 0.1, S.z + cy * dz * 0.1); P.copy(S).addScaledVector(D, LEN); C.copy(P).addScaledVector(D, -0.16); const E = P.clone();
    Rr.set(cy, 0, -sy);
    for (let i = 0; i < N; i++) {
      const [t, r] = ARM_T[i], u = 1 - t; P.set(0, 0, 0).addScaledVector(S, u * u * u).addScaledVector(A, 3 * u * u * t).addScaledVector(C, 3 * u * t * t).addScaledVector(E, t * t * t); Tn.set(0, 0, 0).addScaledVector(S, -u * u).addScaledVector(A, u * u - 2 * u * t).addScaledVector(C, 2 * u * t - t * t).addScaledVector(E, t * t).normalize();
      Rr.addScaledVector(Tn, -Rr.dot(Tn)).normalize(); Bb.crossVectors(Tn, Rr); for (let k = 0; k < ARM_R; k++) { const a = k / ARM_R * Math.PI * 2, c0 = Math.cos(a), s0 = Math.sin(a), nx = Rr.x * c0 + Bb.x * s0, ny = Rr.y * c0 + Bb.y * s0, nz = Rr.z * c0 + Bb.z * s0, o = (i * ARM_R + k) * 3; pos[o] = P.x + nx * r; pos[o + 1] = P.y + ny * r; pos[o + 2] = P.z + nz * r; nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz; }
    }
    pa.needsUpdate = true; na.needsUpdate = true;
  } };
}

// The turn (about the room's up axis) from seat 0's view to seat `viewer`'s: 0 for seat 0.
export function viewerYaw(G, viewer) {
  if (!viewer) return 0;
  const p = G.players[viewer];
  return p && Number.isFinite(p.ang) ? p.ang + Math.PI / 2 : 0;
}
