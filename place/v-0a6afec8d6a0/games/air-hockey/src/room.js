// The room around the table (15 Dec look round: the back room, picked by the judge). Everything here
// is looks only: it reads the game (and its events) and moves lamps, signs, eyes and loose things;
// it never touches the table, the pucks or a mallet. The room's own light lives here too: steady, so
// the pucks always read the same; the mood is in the materials.
//
// Hard rules kept here: nothing animated lights or shadows the playfield (the lamps and signs are
// glowing surfaces, not lights), nothing hangs between the camera and the table, nothing on or
// beside the playfield is dark and high-contrast like a puck.

import * as THREE from 'three';
import { Mesher, lambert, basic, canvasTex, clamp, damp, spring } from './gfx.js';
import { buildBackroom } from './room-backroom.js';

export const FLOOR = -0.79;
export const ROOM = { x: 2.8, zFar: -2.8, zNear: 2.8, top: 2.3 }; // half-width, far wall, near wall (behind the camera), ceiling
const GROUND = 0x4a3a2c; // bounce colour under the hemisphere light

// the room's light (the table's own light: it never moves or flickers)
function setupLights(scene, ground) {
  scene.add(new THREE.HemisphereLight(0xffffff, ground, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(1.2, 3.0, 1.4); scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.5); fill.position.set(-2, 2, -2); scene.add(fill);
}

const pw = new THREE.Vector3();
export function createRoom(G, scene, camera, opts = {}) {
  const root = new THREE.Group(); scene.add(root);
  // online: whose screen this is (their seat stands where seat 0 does offline), and the turn from seat 0's view to theirs
  const viewer = opts.viewer || 0, yaw = opts.yaw || 0, YA = new THREE.Vector3(0, 1, 0);
  const toV = (v) => (yaw ? v.applyAxisAngle(YA, -yaw) : v), fromV = (v) => (yaw ? v.applyAxisAngle(YA, yaw) : v);
  const goals = G.arena.goals;
  setupLights(scene, GROUND);
  const state = { T: 0 };
  const rattles = [], beacons = [], barriers = [], followers = [], tickers = [];
  let tally = null;

  // ------------------------------------------------------------------ the toolbox a room builds with
  const ctx = {
    THREE, G, scene, root, camera, goals, Mesher, lambert, basic, canvasTex, FLOOR, ROOM, viewer, yaw,
    // add a merged geometry with the usual material; returns the mesh
    add(geo, mat, o = {}) { const m = new THREE.Mesh(geo, mat); m.position.set(o.x || 0, o.y || 0, o.z || 0); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); if (o.parent) o.parent.add(m); else root.add(m); return m; },
    // a flat textured panel (a wall, a sign, a board), facing +Z before ry turns it
    panel(tex, w, h, o = {}) {
      const mat = o.basic ? new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.transparent, side: o.double ? THREE.DoubleSide : THREE.FrontSide, depthWrite: !o.transparent }) : new THREE.MeshLambertMaterial({ map: tex, transparent: !!o.transparent, side: o.double ? THREE.DoubleSide : THREE.FrontSide, color: o.tint ?? 0xffffff });
      return ctx.add(new THREE.PlaneGeometry(w, h), mat, o);
    },
    // a thing that jiggles when something is hit hard: object, axis 'x'|'y'|'z' (rotation) or 'py' (bounce), amplitude, frequency, decay
    rattle(obj, o = {}) { const r = { obj, ax: o.ax || 'z', amp: o.amp ?? 0.05, freq: o.freq ?? 16, decay: o.decay ?? 4, k: 0, ph: Math.random() * 6.28, base: o.ax === 'py' ? obj.position.y : obj.rotation[o.ax || 'z'], gain: o.gain ?? 1 }; rattles.push(r); return r; },
    ticker(fn) { tickers.push(fn); },
    // eyes that follow the puck: parent group, list of [x, y, z, radius], colours
    eyes(parent, list, o = {}) {
      const white = new THREE.MeshLambertMaterial({ color: o.white ?? 0xffffff }), black = new THREE.MeshBasicMaterial({ color: o.pupil ?? 0x101018 });
      const f = { parent, eyes: list.map(([x, y, z, r]) => {
        const e = new THREE.Mesh(ballGeo, white); e.scale.setScalar(r); e.position.set(x, y, z); parent.add(e);
        const p = new THREE.Mesh(ballGeo, black); p.scale.set(r * (o.pw ?? 0.5), r * (o.ph ?? 0.5), r * 0.4); parent.add(p);
        return { e, p, x, y, z, r, sx: { x: 0, v: 0 }, sy: { x: 0, v: 0 } };
      }), turn: o.turn ?? 0, yaw: { x: 0, v: 0 }, pit: { x: 0, v: 0 }, head: o.head || null, tgt: new THREE.Vector3() };
      followers.push(f); return f;
    },
  };
  const ballGeo = new THREE.SphereGeometry(1, 12, 9);

  // ------------------------------------------------------------------ the room itself
  const spec = buildBackroom(ctx) || {};
  scene.background = new THREE.Color(spec.background ?? 0x14121c);

  // ------------------------------------------------------------------ goal lamps (a siren over each goal)
  // spec.lamp(seat, pos, normal) -> { group, dome (Mesh with own MeshBasicMaterial), rays? (Mesh) }
  const rayMat = new THREE.MeshBasicMaterial({ map: rayTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0 });
  const rayGeo = new THREE.PlaneGeometry(1, 1);
  goals.forEach((g, i) => {
    const seatCol = new THREE.Color(G.players[i].color);
    const p = defaultLampSpot(g);
    const grp = new THREE.Group(); grp.position.set(p.x, p.y, p.z); root.add(grp);
    const dome = spec.lamp ? spec.lamp(grp, seatCol, i) : defaultLamp(grp, seatCol);
    const rays = new THREE.Mesh(rayGeo, rayMat.clone()); rays.scale.set(0.7, 0.7, 1); rays.position.y = 0.06; rays.rotation.x = 0; grp.add(rays);
    const rays2 = new THREE.Mesh(rayGeo, rays.material); rays2.scale.copy(rays.scale); rays2.position.copy(rays.position); grp.add(rays2);
    rays.material.color.copy(seatCol); rays.material.opacity = 0; rays.visible = rays2.visible = false;
    beacons.push({ grp, dome, rays, rays2, col: seatCol, level: 0, t: 0 });
  });
  // beside each goal, on the side away from the camera so it never looms (his own, near the camera, goes low in the corner)
  // (worked out in the viewer's frame, then turned into the room)
  function defaultLampSpot(g, out = 0.3, side = 0.85) {
    if (g.owner === viewer) { const v = fromV(new THREE.Vector3(-1.25, 0, 0.72)); return { x: v.x, y: -0.25, z: v.z }; }
    const a = toV(new THREE.Vector3(g.cx + g.nx * out - g.ny * side, 0, -(g.cy + g.ny * out + g.nx * side))), b = toV(new THREE.Vector3(g.cx + g.nx * out + g.ny * side, 0, -(g.cy + g.ny * out - g.nx * side)));
    const ra = (v) => Math.round(v * 1e6);
    const p = fromV((ra(a.z) < ra(b.z) || (ra(a.z) === ra(b.z) && a.x > b.x) ? a : b).clone());
    return { x: p.x, y: -0.2, z: p.z };
  }
  function defaultLamp(grp, col) {
    const m = new Mesher(); m.cyl(0.04, 0.06, 0.5, 8, { y: -0.3, color: 0x555a66 }); m.cyl(0.07, 0.07, 0.03, 10, { y: -0.04, color: 0x333844 });
    grp.add(new THREE.Mesh(m.build(), lambert()));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: col }));
    grp.add(dome); return dome;
  }
  function rayTexture() {
    return canvasTex(64, 64, (x, w, h) => { const g = x.createLinearGradient(0, h / 2, w, h / 2); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, h * 0.42); x.lineTo(w, 0); x.lineTo(w, h); x.lineTo(0, h * 0.58); x.fill(); });
  }

  // ------------------------------------------------------------------ closed goals (spec.barrier builds one for a seat)
  // The dead arm is gone from the table; its mouth is now a plain rail edge. A barrier slides in
  // from the player's side and stands just outside that rail.
  const EDGE = 0.745;
  goals.forEach((g, i) => {
    if (!spec.barrier) return;
    const grp = new THREE.Group(); root.add(grp); grp.visible = false;
    grp.rotation.y = Math.atan2(g.nx, -g.ny) + Math.PI; // faces the middle: local +Z is toward the table centre
    spec.barrier(grp, i, new THREE.Color(G.players[i].color));
    barriers.push({ grp, i, nx: g.nx, ny: g.ny, t: 0, shown: false, placard: grp.userData.placard || null });
  });

  // ------------------------------------------------------------------ the tally board
  if (spec.tally) {
    const t = spec.tally(ctx);
    const cv = document.createElement('canvas'); cv.width = t.w || 512; cv.height = t.h || 256;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mesh = t.make(tex, cv);
    tally = { cv, tex, g2: cv.getContext('2d'), draw: t.draw, sig: [], t, mesh };
  }
  // the clock the board shows: seconds left in the minute (the whole minute before the start)
  function secsLeft() { return Math.max(0, Math.ceil(G.match.endsAt != null ? G.match.endsAt - G.t : G.v.matchSeconds || 60)); }
  function tallySig() { // the numbers the board shows; redraw only when one changes
    const s = tally.sig; let diff = false, k = 0;
    const put = (v) => { if (s[k] !== v) { s[k] = v; diff = true; } k++; };
    put(G.session.royales); put(secsLeft()); put(!!G.match.golden); put(G.match.phase);
    for (let i = 0; i < G.players.length; i++) { const p = G.players[i]; put(p.points || 0); put(p.name); put(G.session.wins[i] || 0); }
    return diff;
  }
  function drawTally() {
    const rows = G.players.map((p, i) => ({ who: p.who, seat: i, name: p.name, color: p.color, points: p.points || 0, scored: p.scored || 0, conceded: p.conceded || 0, wins: G.session.wins[i] || 0, me: i === viewer, top: G.match.phase === 'end' && G.match.winner === i }));
    tally.draw(tally.g2, tally.cv.width, tally.cv.height, rows, G.session.royales, tally.t, { secs: secsLeft(), phase: G.match.phase, golden: !!G.match.golden, champ: G.session.champ ?? -1, shelf: !!G.shelf });
    tally.tex.needsUpdate = true;
  }
  if (tally) { tallySig(); drawTally(); }

  // ------------------------------------------------------------------ per frame
  const tgt = new THREE.Vector3(0, 0.1, 0);
  function update(dt, paused, events = []) {
    if (paused) return;
    state.T += dt; const T = state.T;
    // events: hard hits rattle things, a goal lights the lamp over the goal that was scored on
    let kick = 0;
    for (const e of events) {
      if (e.type === 'hit' || e.type === 'rail') kick = Math.max(kick, clamp(((e.strength ?? e.speed ?? 0) - 2.2) / 5.5, 0, 1));
      else if (e.type === 'goal') {
        kick = Math.max(kick, 0.65);
        const b = beacons[e.against]; if (b) b.level = 1;
        if (tally && tallySig()) drawTally();
      }
    }
    if (kick > 0) for (const r of rattles) r.k = Math.max(r.k, kick * r.gain);
    for (const r of rattles) {
      if (r.k < 0.002) { if (r.k !== 0) { r.k = 0; if (r.ax === 'py') r.obj.position.y = r.base; else r.obj.rotation[r.ax] = r.base; } continue; }
      r.ph += dt * r.freq; r.k *= Math.exp(-r.decay * dt);
      const v = r.k * r.amp * Math.sin(r.ph);
      if (r.ax === 'py') r.obj.position.y = r.base + Math.abs(v); else r.obj.rotation[r.ax] = r.base + v;
    }
    if (tally && tallySig()) drawTally();
    // lamps
    for (const b of beacons) {
      b.level = Math.max(0, b.level - dt / 1.7);
      const on = b.level > 0.001, pulse = on ? 0.55 + 0.45 * Math.sin(T * 22) : 0;
      const s = 0.22 + 0.78 * (on ? pulse * Math.min(1, b.level * 3) : 0);
      b.dome.material.color.copy(b.col).multiplyScalar(0.28 + 0.9 * s);
      b.rays.visible = b.rays2.visible = on;
      if (on) { b.rays.material.opacity = 0.9 * Math.min(1, b.level * 2.5); b.rays.rotation.y = T * 9; b.rays2.rotation.y = T * 9 + Math.PI / 2; }
    }
    // barriers slide in when a seat is out
    for (const b of barriers) {
      const p = G.players[b.i];
      if (!p.alive) {
        if (!b.shown) {
          b.shown = true; b.t = 0;
          if (b.placard) { // the placard turns to face the camera (the stanchions stay square to the goal)
            const px = b.nx * EDGE, pz = -b.ny * EDGE;
            b.placard.rotation.y = Math.atan2(camera.position.x - px, camera.position.z - pz) - b.grp.rotation.y;
          }
        }
        b.t = Math.min(1, b.t + dt / 0.55);
        const k = 1 - (1 - b.t) * (1 - b.t) * (1 - b.t); // ease out
        const d = EDGE + (1 - k) * 0.9;
        b.grp.position.set(b.nx * d, 0, -b.ny * d); b.grp.visible = true;
      } else if (b.shown) { b.shown = false; b.grp.visible = false; }
    }
    // things with eyes follow the fastest puck (or the one that just landed)
    let best = null, bs = -1;
    for (const P of G.pucks) { if (!P.active || P.dropT > 0.3) continue; const s = Math.hypot(P.vx, P.vy) + 0.2; if (s > bs) { bs = s; best = P; } }
    if (best) tgt.set(best.x, 0.02, -best.y); else tgt.set(0, 0.02, 0);
    for (const f of followers) updateFollower(f, dt);
    for (const fn of tickers) fn(T, dt, G, events);
  }
  function updateFollower(f, dt) {
    f.parent.updateWorldMatrix(true, false);
    pw.copy(tgt); f.parent.worldToLocal(pw);
    // the whole head turns a little (f.head), the eyes slide the rest of the way
    const yawT = Math.atan2(pw.x, pw.z), pitT = Math.atan2(pw.y, Math.hypot(pw.x, pw.z));
    spring(f.yaw, clamp(yawT, -0.9, 0.9) * f.turn, 60, 9, dt); spring(f.pit, clamp(pitT, -0.5, 0.5) * f.turn * 0.6, 60, 9, dt);
    if (f.head) { f.head.rotation.y = f.yaw.x; f.head.rotation.x = -f.pit.x; }
    for (const e of f.eyes) {
      const ex = clamp((yawT - f.yaw.x) / 0.9, -1, 1), ey = clamp((pitT - f.pit.x) / 0.8, -1, 1), rho = e.r * 0.5;
      spring(e.sx, ex * rho, 280, 8, dt); spring(e.sy, ey * rho, 280, 8, dt);
      const px = clamp(e.sx.x, -rho, rho), py = clamp(e.sy.x, -rho, rho);
      e.p.position.set(e.x + px, e.y + py, e.z + Math.sqrt(Math.max(1e-6, e.r * e.r * 0.92 - px * px - py * py)));
    }
  }
  return { update, root, state, beacons, barriers };
}
