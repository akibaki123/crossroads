// Hits and goals you can feel (16 Dec round "juice"): sparks where a hard hit lands, confetti out of the
// mouth of a goal, and a faint short trail behind a fast puck. Three things, two draw calls:
//   - one InstancedMesh of 192 boxes holds every spark and every piece of confetti (a pool, reused);
//   - one ribbon mesh (one buffer, rewritten in place) holds the trail of every puck.
// Nothing here is made per frame, nothing is lit, nothing is in the way of the hand (the effects sit on
// the table or beside it, never between his mouse and his mallet), and nothing moves while paused.
// Every screen gets the same 'hit' and 'goal' events from the host, so every screen shows the same bursts.

import * as THREE from 'three';
import { FLOOR } from './room.js';

const POOL = 192;
const NH = 12, NP = NH + 1;            // trail: the head plus up to 12 older points
const TRAIL_LIFE = 0.15, TRAIL_GAP = 0.012, TRAIL_ALPHA = 0.62;

// a small fixed-seed random, so the same moment looks the same in a still and in a clip
let seed = 0x9e3779b9;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) % 100000) / 100000; };

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
const X_AXIS = new THREE.Vector3(1, 0, 0), D3 = new THREE.Vector3();
const COL = new THREE.Color(), BASE = new THREE.Color(), HSL = { h: 0, s: 0, l: 0 };
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

function starGeo() { const n = 9, p = [0, 0, 0], ix = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.2832, r = i % 2 ? 0.52 : 1; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); ix.push(0, 1 + (i + 1) % (n * 2), 1 + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; }

export function createFx(parent, G, { rP, puckH, maxPucks }) {
  // ---- sparks and confetti: one instanced mesh ----
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const parts = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, POOL);
  parts.frustumCulled = false; parts.renderOrder = 4;
  for (let i = 0; i < POOL; i++) { parts.setMatrixAt(i, ZERO); parts.setColorAt(i, COL.setRGB(1, 1, 1)); }
  parts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parent.add(parts);
  const kind = new Uint8Array(POOL); // 0 free, 1 spark, 2 confetti
  const px = new Float32Array(POOL), py = new Float32Array(POOL), pz = new Float32Array(POOL);
  const vx = new Float32Array(POOL), vy = new Float32Array(POOL), vz = new Float32Array(POOL);
  const age = new Float32Array(POOL), life = new Float32Array(POOL);
  const sa = new Float32Array(POOL), sb = new Float32Array(POOL); // size: spark length and thickness; confetti width and height
  const ax = new Float32Array(POOL), ay = new Float32Array(POOL), az = new Float32Array(POOL); // confetti turn
  const wx = new Float32Array(POOL), wy = new Float32Array(POOL), wz = new Float32Array(POOL); // and how fast it tumbles
  const landed = new Uint8Array(POOL);
  let cursor = 0, dirty = false;
  parts.count = 0; // only the live range is drawn

  // the lowest free place (so the live range stays short); if the pool is full, the oldest is overwritten
  function take() {
    for (let i = 0; i < POOL; i++) if (!kind[i]) { if (i + 1 > parts.count) parts.count = i + 1; return i; }
    const i = cursor; cursor = (cursor + 1) % POOL; return i;
  }

  // the colour of a seat, a little lighter or darker per piece
  function shade(color, spread) {
    BASE.set(color).getHSL(HSL);
    return COL.setHSL(HSL.h + (rnd() - 0.5) * 0.03, Math.min(1, HSL.s * 1.05), Math.max(0.2, Math.min(0.78, HSL.l + (rnd() - 0.5) * spread)));
  }

  // ---- hits: sparks at the contact point, in the hitter's colour, for a hard hit only ----
  // A soft hit (under about 3.3 on this scale, about 2 in 3 of them) makes none. Hardness blends the
  // hit's strength (how hard the puck met the mallet) and its speed after it.
  function hit(e) {
    const m = G.mallets[e.mallet], pl = G.players[e.side];
    if (!m || !pl) return;
    const hard = 0.7 * (e.strength || 0) + 0.3 * 0.75 * (e.speed || 0);
    if (hard < 3.3) return;
    const power = Math.min(1, (hard - 3.3) / 3.2);
    // the contact: on the puck's rim, towards the mallet
    let dx = m.x - e.x, dy = m.y - e.y; const d = Math.hypot(dx, dy);
    let cx = e.x, cy = e.y, out = Math.atan2(-dy, -dx);
    if (d > 1e-4) { dx /= d; dy /= d; cx = e.x + dx * rP; cy = e.y + dy * rP; } else out = rnd() * 6.283;
    const n = 4 + Math.round(power * 9); print(cx, cy, power, pl.color);
    for (let k = 0; k < n; k++) {
      const i = take();
      const ang = out + (rnd() + rnd() - 1) * 1.7; // a fan away from the mallet
      const sp = (0.9 + 1.7 * rnd()) * (0.75 + 0.6 * power);
      kind[i] = 1; landed[i] = 0; age[i] = 0; life[i] = 0.2 + 0.16 * rnd() + 0.06 * power;
      px[i] = cx; py[i] = puckH * 0.6; pz[i] = -cy;
      vx[i] = Math.cos(ang) * sp; vz[i] = -Math.sin(ang) * sp; vy[i] = 0.5 + 1.1 * rnd();
      sa[i] = 0.034 + 0.03 * power + 0.012 * rnd(); sb[i] = 0.008 + 0.003 * power;
      parts.setColorAt(i, shade(pl.color, 0.16));
    }
    parts.instanceColor.needsUpdate = true; dirty = true;
  }

  // a hard hit also prints a star under the puck for a tenth of a second (one mesh, eight at most); a bank throws a few sparks
  const STARS = 8, star = new THREE.InstancedMesh(starGeo(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }), STARS), sT = new Float32Array(STARS).fill(9), sX = new Float32Array(STARS), sY = new Float32Array(STARS), sA = new Float32Array(STARS), sP = new Float32Array(STARS); let sN = 0;
  star.frustumCulled = false; star.renderOrder = 3; star.visible = false; for (let i = 0; i < STARS; i++) { star.setMatrixAt(i, ZERO); star.setColorAt(i, COL.setRGB(1, 1, 1)); } parent.add(star);
  function print(x, y, power, color) { const i = sN++ % STARS; sT[i] = 0; sX[i] = x; sY[i] = y; sA[i] = rnd() * 6.28; sP[i] = power; star.setColorAt(i, COL.set(color)); star.instanceColor.needsUpdate = true; }
  function stepStars(dt) { let on = false; for (let i = 0; i < STARS; i++) { if (sT[i] > 1) continue; sT[i] += dt; const u = sT[i] / 0.13; if (u >= 1) { sT[i] = 9; star.setMatrixAt(i, ZERO); continue; } on = true; const s = (0.045 + 0.07 * sP[i]) * (0.55 + 0.6 * Math.sqrt(u)) * (u > 0.6 ? 1 - (u - 0.6) / 0.4 * 0.7 : 1); P3.set(sX[i], 0.0018, -sY[i]); Q.setFromEuler(E.set(0, sA[i], 0)); S3.set(s, 1, s); M4.compose(P3, Q, S3); star.setMatrixAt(i, M4); } if (on || star.visible) star.instanceMatrix.needsUpdate = true; star.visible = on; }
  function bank(e, by) {
    if ((e.strength || 0) < 2.6) return; const pw = Math.min(1, (e.strength - 2.6) / 3.5), n = 2 + Math.round(4 * pw), c = by >= 0 && G.players[by] ? G.players[by].color : '#ffffff', a0 = Math.atan2(-e.y, -e.x);
    for (let k = 0; k < n; k++) { const i = take(), a = a0 + (rnd() + rnd() - 1) * 1.8, sp = 0.6 + 1.1 * rnd(); kind[i] = 1; landed[i] = 0; age[i] = 0; life[i] = 0.16 + 0.12 * rnd(); px[i] = e.x; py[i] = 0.02; pz[i] = -e.y; vx[i] = Math.cos(a) * sp; vz[i] = -Math.sin(a) * sp; vy[i] = 0.6 + 0.8 * rnd(); sa[i] = 0.024 + 0.016 * rnd(); sb[i] = 0.006; parts.setColorAt(i, shade(c, 0.2)); }
    parts.instanceColor.needsUpdate = true; dirty = true;
  }

  // ---- goals: confetti out of the mouth, in the scorer's colour, down on the floor beside the table ----
  function goal(e) {
    const g = e.goal; if (!g) return;
    const sc = G.players[e.scorer], color = sc ? sc.color : '#8d95a8';
    const n = 56;
    for (let k = 0; k < n; k++) {
      const i = take();
      const lat = (rnd() - 0.5) * g.w * 0.8;
      const o = 0.07 + 0.03 * rnd(); // starts outside the rail's outer edge: it is never over the playfield
      kind[i] = 2; landed[i] = 0; age[i] = 0; life[i] = 0.82 + 0.16 * rnd();
      const X = g.cx + g.nx * o - g.ny * lat, Y = g.cy + g.ny * o + g.nx * lat; // physics coordinates
      px[i] = X; pz[i] = -Y; py[i] = 0.03 + 0.05 * rnd();
      const out = 0.6 + 0.9 * rnd(), side = (rnd() - 0.5) * 1.2;
      vx[i] = g.nx * out - g.ny * side; vz[i] = -(g.ny * out + g.nx * side); vy[i] = 1.3 + 1.0 * rnd();
      sa[i] = 0.044 + 0.022 * rnd(); sb[i] = 0.026 + 0.014 * rnd();
      ax[i] = rnd() * 6.283; ay[i] = rnd() * 6.283; az[i] = rnd() * 6.283;
      wx[i] = (rnd() - 0.5) * 30; wy[i] = (rnd() - 0.5) * 20; wz[i] = (rnd() - 0.5) * 30;
      // a few pieces in a lighter or darker shade, so it reads as confetti and not as one splash of paint
      parts.setColorAt(i, shade(color, 0.34));
    }
    parts.instanceColor.needsUpdate = true; dirty = true;
  }

  function stepParts(dt) {
    let any = false, top = 0;
    for (let i = 0; i < POOL; i++) {
      const k = kind[i]; if (!k) continue;
      age[i] += dt;
      if (age[i] >= life[i]) { kind[i] = 0; parts.setMatrixAt(i, ZERO); any = true; continue; }
      any = true; top = i + 1;
      const left = life[i] - age[i];
      if (!landed[i]) {
        if (k === 1) { vy[i] -= 9 * dt; } else { vy[i] -= 12 * dt; const dr = Math.max(0, 1 - 1.4 * dt); vx[i] *= dr; vz[i] *= dr; vy[i] *= Math.max(0, 1 - 0.6 * dt); }
        px[i] += vx[i] * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt;
        const ground = k === 1 ? 0.003 : FLOOR + 0.002;
        if (py[i] <= ground && vy[i] < 0) {
          py[i] = ground; landed[i] = 1; vx[i] = vy[i] = vz[i] = 0;
          if (k === 2) { ax[i] = az[i] = 0; wx[i] = wy[i] = wz[i] = 0; }
        }
      }
      let s;
      if (k === 1) {
        // a streak along its way; it flattens out when it lands
        const sp = Math.hypot(vx[i], vy[i], vz[i]);
        if (sp > 1e-4) { D3.set(vx[i], vy[i], vz[i]).multiplyScalar(1 / sp); Q.setFromUnitVectors(X_AXIS, D3); }
        s = Math.min(1, left / 0.12);
        S3.set(sa[i] * (0.4 + 0.6 * s), sb[i] * s, sb[i] * s);
      } else {
        if (!landed[i]) { ax[i] += wx[i] * dt; ay[i] += wy[i] * dt; az[i] += wz[i] * dt; }
        Q.setFromEuler(E.set(ax[i], ay[i], az[i]));
        s = Math.min(1, left / 0.22);
        S3.set(sa[i] * s, 0.002, sb[i] * s);
      }
      P3.set(px[i], py[i], pz[i]);
      M4.compose(P3, Q, S3); parts.setMatrixAt(i, M4);
    }
    if (any || dirty) parts.instanceMatrix.needsUpdate = true;
    parts.count = top; dirty = false;
  }

  // ---- the trail behind a fast puck: faint, thin, gone in about a tenth of a second ----
  // One ribbon mesh for every puck. A puck's trail is its last positions (about 12 ms apart) as a
  // flat strip on the table: it starts nearly as wide as the puck and tapers to nothing, in the colour of
  // whoever hit it last (round 2: a fast shot says whose it is), and its strength follows the speed the
  // puck had there: nothing under about 2.5 m/s, full from 6.
  const NV = maxPucks * NP * 2;
  const tpos = new Float32Array(NV * 3), tcol = new Float32Array(NV * 4);
  for (let v = 0; v < NV; v++) { tcol[v * 4] = 0.13; tcol[v * 4 + 1] = 0.16; tcol[v * 4 + 2] = 0.22; }
  const idx = [];
  for (let s = 0; s < maxPucks; s++) for (let j = 0; j + 1 < NP; j++) { const a = (s * NP + j) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const tgeo = new THREE.BufferGeometry();
  tgeo.setAttribute('position', new THREE.BufferAttribute(tpos, 3).setUsage(THREE.DynamicDrawUsage));
  tgeo.setAttribute('color', new THREE.BufferAttribute(tcol, 4).setUsage(THREE.DynamicDrawUsage));
  tgeo.setIndex(idx);
  const trail = new THREE.Mesh(tgeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  trail.material.forceSinglePass = true; // one draw call, not a back-face pass and a front-face pass
  trail.frustumCulled = false; trail.renderOrder = 3; trail.visible = false;
  parent.add(trail);
  const hx = new Float32Array(maxPucks * NH), hz = new Float32Array(maxPucks * NH), ha = new Float32Array(maxPucks * NH), hs = new Float32Array(maxPucks * NH);
  const hc = new Uint8Array(maxPucks);
  const headX = new Float32Array(maxPucks), headZ = new Float32Array(maxPucks), headS = new Float32Array(maxPucks);
  const headOn = new Uint8Array(maxPucks), pid = new Float64Array(maxPucks).fill(NaN);
  const speedGain = (s) => { const t = Math.max(0, Math.min(1, (s - 2.5) / 3.5)); return t * t * (3 - 2 * t); };
  const W0 = rP * 0.78, tint = new Float32Array(maxPucks * 3).fill(0.2);

  // the view calls this once per puck per frame, where the puck is drawn (x, z in the room)
  function puck(slot, P, x, z, on) {
    const jump = hc[slot] > 0 && Math.hypot(x - headX[slot], z - headZ[slot]) > 0.7;
    if (!on || pid[slot] !== P.id || jump) hc[slot] = 0;
    pid[slot] = P.id; headOn[slot] = on ? 1 : 0;
    { const p = G.players[P.lastHitBy ?? -1]; if (p) { COL.set(p.color); tint[slot * 3] = COL.r * 0.74; tint[slot * 3 + 1] = COL.g * 0.74; tint[slot * 3 + 2] = COL.b * 0.74; } else tint[slot * 3] = tint[slot * 3 + 1] = tint[slot * 3 + 2] = 0.2; }
    headX[slot] = x; headZ[slot] = z; headS[slot] = on ? Math.hypot(P.vx || 0, P.vy || 0) : 0;
  }
  function puckOff(slot) { headOn[slot] = 0; hc[slot] = 0; pid[slot] = NaN; }

  function stepTrail(dt) {
    let shown = false;
    for (let s = 0; s < maxPucks; s++) {
      const b = s * NH, vbase = s * NP * 2;
      if (!headOn[s]) { // nothing to draw: collapse the strip
        for (let v = vbase; v < vbase + NP * 2; v++) { tpos[v * 3] = tpos[v * 3 + 1] = tpos[v * 3 + 2] = 0; tcol[v * 4 + 3] = 0; }
        continue;
      }
      // age the old points, drop the ones that are used up
      let m = hc[s];
      for (let j = 0; j < m; j++) ha[b + j] += dt;
      while (m > 0 && ha[b + m - 1] > TRAIL_LIFE) m--;
      hc[s] = m;
      // the ribbon: head, then the older points
      for (let j = 0; j < NP; j++) {
        const have = j <= m; // j = 0 is the head; j = 1..m are history 0..m-1
        const v = vbase + j * 2;
        if (!have) { // collapse onto the last point, invisible
          const l = vbase + m * 2;
          for (let q = 0; q < 2; q++) { tpos[(v + q) * 3] = tpos[(l + q) * 3]; tpos[(v + q) * 3 + 1] = tpos[(l + q) * 3 + 1]; tpos[(v + q) * 3 + 2] = tpos[(l + q) * 3 + 2]; tcol[(v + q) * 4 + 3] = 0; }
          continue;
        }
        const X = j === 0 ? headX[s] : hx[b + j - 1], Z = j === 0 ? headZ[s] : hz[b + j - 1];
        const a = j === 0 ? 0 : ha[b + j - 1], sp = j === 0 ? headS[s] : hs[b + j - 1];
        // direction from the next older point to the next newer one
        const nX = j + 1 <= m ? hx[b + j] : X, nZ = j + 1 <= m ? hz[b + j] : Z; // older neighbour
        const pX = j === 0 ? X : (j === 1 ? headX[s] : hx[b + j - 2]), pZ = j === 0 ? Z : (j === 1 ? headZ[s] : hz[b + j - 2]); // newer neighbour
        let tx = pX - nX, tz = pZ - nZ; const tl = Math.hypot(tx, tz);
        const life = Math.max(0, 1 - a / TRAIL_LIFE);
        const w = tl > 1e-5 ? W0 * (0.1 + 0.9 * life) : 0, al = TRAIL_ALPHA * speedGain(sp) * Math.pow(life, 1.3);
        if (tl > 1e-5) { tx /= tl; tz /= tl; }
        for (let q = 0; q < 2; q++) {
          const sgn = q ? 1 : -1;
          tpos[(v + q) * 3] = X - tz * w * sgn; tpos[(v + q) * 3 + 1] = 0.0016; tpos[(v + q) * 3 + 2] = Z + tx * w * sgn;
          tcol[(v + q) * 4] = tint[s * 3]; tcol[(v + q) * 4 + 1] = tint[s * 3 + 1]; tcol[(v + q) * 4 + 2] = tint[s * 3 + 2]; tcol[(v + q) * 4 + 3] = al;
          if (al > 0.004) shown = true;
        }
      }
      // keep this frame's head as the newest old point, once the last one is a few milliseconds old
      if (m === 0 || ha[b] >= TRAIL_GAP) {
        const keep = Math.min(m, NH - 1);
        if (keep > 0) { hx.copyWithin(b + 1, b, b + keep); hz.copyWithin(b + 1, b, b + keep); ha.copyWithin(b + 1, b, b + keep); hs.copyWithin(b + 1, b, b + keep); }
        hx[b] = headX[s]; hz[b] = headZ[s]; ha[b] = 0; hs[b] = headS[s]; hc[s] = keep + 1;
      }
    }
    tgeo.attributes.position.needsUpdate = true; tgeo.attributes.color.needsUpdate = true;
    trail.visible = shown; // nothing fast on the table: nothing drawn
  }

  // the view calls this once a frame, after the pucks are placed. While paused nothing moves.
  function update(dt, paused) {
    if (paused || !(dt > 0)) return;
    stepParts(dt); stepStars(dt);
    stepTrail(dt);
  }

  return { hit, goal, bank, puck, puckOff, update, parts, trail, count: () => { let n = 0; for (let i = 0; i < POOL; i++) if (kind[i]) n++; return n; },
    // for the check: where the live confetti is (room coordinates)
    live: (fn) => { for (let i = 0; i < POOL; i++) if (kind[i]) fn(kind[i], px[i], py[i], pz[i], landed[i]); } };
}
