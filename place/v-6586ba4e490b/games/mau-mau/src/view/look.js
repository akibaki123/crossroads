// The look: ALL light and atmosphere of the picture in one place (the look worker's file).
//
//   buildLook(scene, renderer, camera, overlay) -> { update(dt, view), event(ev), cost() }
//
// What it owns: the lights on the world and on the overlay (your own hands and cards), the renderer's tone
// mapping and exposure, the fog, the key light's shadows (the looks round, 22 Dec), and the one full-screen grade (a vignette with a warm
// centre and a cool, dark edge; one transparent quad, no post pass). It places the lights from the viewer's seat (view.camYaw):
//
//   key   the one that casts shadows: high on your right, so what stands on the table throws its shadow to the left across the cloth, where you see it
//   rim   cool, from the towers behind the people: heads and shoulders are edged in light, so the people
//         separate from the stands
//   fill  a soft warm point light on the camera side with a short reach: faces and dark shirts keep their form
//   pool  a warm point light over the cloth: the table is the brightest thing in the picture
//   hemi  a dim indigo sky and a green bounce from the grass
//   burst a coloured light from above that follows the fireworks and the flashes (stadium-fx)
//
// Shadows (KVALITET VISOK and SREDNJI): one map, drawn from the key, tight round the table and the people. What casts and what receives is
// decided here (shadowRig scan), not by who builds a thing: every opaque lit mesh of a person, the table and the things casts, every lit mesh of the
// world receives; `mesh.userData.noCast = true` keeps one out. His own arm, hand and what he carries live in the overlay, in a small copy near
// the eye (youhands.js RH.mini): each has a twin on layer SH_LAYER that only the shadow camera sees, blown up about the eye to where it looks
// to be (ghosts below), so his hand darkens the cloth under it. The soft blobs of before stay as a fainter contact; NIZAK has them alone.
//
// Value order (the squint test): the table first, the people second, the stadium third, the far stand last.

import * as THREE from 'three';
import { canvasTex } from './gfx.js';
import { softTex } from './table-set.js';
import { TABLE_Y, TABLE_R, CARD_W, CARD_H } from './rig.js';
import { M, Q, setQ, useKit, freeKit } from './mats.js';
import { cardGeo } from './cards.js';
import { RH, LIGHT } from './youhands.js';

const PI = Math.PI;

// what each place's light and air is, in one shape (CONTRACT.md "Places"; a room version's `mood` slot returns one of these as `look`):
//   { bg, fog: [color, near, far], hemi: [sky, ground, k], key: [color, k], rim: [color, k], side: [color, k], fill: [color, k], pool: [color, k, y?],
//     keyDir: [right, up, toward you] (where the key stands, from the viewer's seat), shade: how dark the key's shadow is (0..1),
//     rimEdge: [color, k] (the light at every edge, mats.js), bounce: [color, k] (what the cloth throws up on faces and hands), far: how lit the walls still are (1 = like the table), env: which
//     reflection picture (mats.js ENV), own: [sky, ground, k, key] (his own hands and cards), motes: bool, vig: [r, g, b] (the screen edge's colour), exposure }
// The stadium's is the look this file always had; setPlace(null) puts it back.
export const STADIUM_LOOK = {
  bg: 0x070a14, fog: [0x141b3a, 16, 300], hemi: [0x8fa0e0, 0x4a7840, 0.5], key: [0xffe2ba, 4.2], rim: [0xa8c4ff, 0.55], side: [0xffb98a, 0.3],
  fill: [0xffe0c4, 3.2], pool: [0xffe0b0, 0.35, 2.3], keyDir: [1.0, 1.05, 0.3], shade: 0.94, far: 1, rimEdge: [0xa9bdff, 1.0], bounce: [0xd8202c, 0.5], env: 'stadion',
  own: [0xfff4e6, 0x9a7a68, 2.3, 1.9], motes: true, vig: [60, 66, 110], exposure: 1.0,
};

// what every version of the room shares: the ceiling lamp over the table is the key (nearly overhead, a little to your right), a warm edge, the
// cloth's cream and rust thrown up. A mood (room/*/mood.js) may say its own.
export const ROOM_LOOK = {
  keyDir: [1.0, 1.0, 0.05], shade: 0.94, far: 0.72, rimEdge: [0xffd0a0, 0.85], bounce: [0xc87a48, 0.4], env: 'soba', own: [0xfff0dc, 0x9a7a5c, 2.2, 1.8],
};

export function buildLook(scene, renderer, camera, overlay) {
  const L = {};
  // ---------------------------------------------------------------- the renderer
  if (renderer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;   // keeps the saturated cartoon colours, rolls off only the highlights (lamps, flares)
    renderer.toneMappingExposure = 1.0;
  }
  // ---------------------------------------------------------------- the fog: a cool night haze that thickens with distance
  const fogCol = new THREE.Color(0x141b3a);
  if (!scene.fog) scene.fog = new THREE.Fog(fogCol, 16, 300);
  scene.fog.color.copy(fogCol); scene.fog.near = 16; scene.fog.far = 300;

  // ---------------------------------------------------------------- the lights on the world
  const own = new Set();
  const add = (l, sc = scene) => { l.userData.lookOwn = true; sc.add(l); own.add(l); return l; };
  const hemi = add(new THREE.HemisphereLight(0x8394d4, 0x4a7840, 0.7));
  const key = add(new THREE.DirectionalLight(0xffdcae, 2.3));
  const rim = add(new THREE.DirectionalLight(0xa8c4ff, 0.95));
  const SH = shadowRig(key, renderer, scene, overlay, camera);
  const side = add(new THREE.DirectionalLight(0xffc89a, 0.5));
  const burst = add(new THREE.DirectionalLight(0xffffff, 0));
  // fill: a soft warm point light on the camera side, so a face and a dark shirt never fall to a silhouette. It has a short
  // reach (a few metres), so it lights the people and the table and never the stands behind them.
  const fill = add(new THREE.PointLight(0xffe0c4, 10, 9, 1.0));
  const pool = add(new THREE.PointLight(0xffe0b0, 6, 6, 1.4)); pool.position.set(0, 2.3, 0);
  for (const l of [key, rim, side, burst]) { l.target.position.set(0, 0.7, 0); add(l.target); }

  // the overlay (your hands and cards): the same warm key from the same side, a little brighter so cards read
  const oHemi = add(new THREE.HemisphereLight(0xfff0dc, 0x7a6a58, 1.7), overlay);
  const oKey = add(new THREE.DirectionalLight(0xffe6c0, 1.4), overlay); oKey.position.set(0.5, 1, 0.7);

  // ---------------------------------------------------------------- the grade: a vignette, warm in the middle and cool and dark at the edges
  const drawVig = (x, w, h, edge) => {
    const g = x.createRadialGradient(w / 2, h / 2, w * 0.18, w / 2, h / 2, w * 0.74);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(236,236,246,1)'); g.addColorStop(1, 'rgba(' + edge[0] + ',' + edge[1] + ',' + edge[2] + ',1)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  };
  const vTex = canvasTex(256, 256, (x, w, h) => drawVig(x, w, h, STADIUM_LOOK.vig));
  const vig = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: vTex, blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
  vig.frustumCulled = false; vig.renderOrder = 9999;
  vig.onBeforeRender = (r, s, cam) => { vig.position.copy(cam.position); vig.quaternion.copy(cam.quaternion); vig.translateZ(-0.11); const hh = Math.tan(cam.fov * PI / 360) * 0.11; vig.scale.set(hh * cam.aspect, hh, 1); vig.updateMatrixWorld(true); };
  scene.add(vig);

  // ---------------------------------------------------------------- contact shadows: a soft blob under anything near the cloth or the grass
  // Cards, hands, arms and the people are other coders' objects, so this reads where they are each frame
  // (view.cs.M, view.persons[i].hands/tubes, view.actors[i].k) and drops one instanced quad under each.
  const MAXB = 360, Y0 = TABLE_Y + 0.002;
  const cgeo = new THREE.PlaneGeometry(1, 1); cgeo.rotateX(-PI / 2);
  const aOp = new THREE.InstancedBufferAttribute(new Float32Array(MAXB), 1); aOp.setUsage(THREE.DynamicDrawUsage);
  cgeo.setAttribute('aOp', aOp);
  const cmat = new THREE.MeshBasicMaterial({ map: softTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, fog: true });
  cmat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float aOp; varying float vOp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vOp = aOp;');
    sh.fragmentShader = 'varying float vOp;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.a *= vOp;');
  };
  cmat.customProgramCacheKey = () => 'mm-contact';
  const contact = new THREE.InstancedMesh(cgeo, cmat, MAXB); contact.frustumCulled = false; contact.renderOrder = 2; contact.count = 0;
  contact.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(contact);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  let nb = 0, soft = 1; // (soft: how much of the blobs is left while real shadows fall)
  const blob = (x, y, z, w, d, yaw, op) => {
    if (nb >= MAXB || op * soft < 0.01) return;
    _q.setFromAxisAngle(_up, yaw); _m.compose(_p.set(x, y, z), _q, _s.set(w, 1, d));
    contact.setMatrixAt(nb, _m); aOp.setX(nb, op * soft); nb++;
  };
  let kx = 0, kz = 0;   // the horizontal direction the key's shadow falls (away from the light), unit
  const near = [];
  function contactPass(view) {
    nb = 0;
    const R = TABLE_R - 0.012;
    const cs = view && view.cs;
    if (cs && cs.M && cs.layer) {
      // resting cards share a heap: their blobs share the opacity so a stack of forty is not black
      let k = 0; near.length = 0;
      for (let i = 0; i < 160; i++) {
        if (cs.layer[i] !== 0) continue;
        const e = cs.M[i].elements, x = e[12], y = e[13], z = e[14], h = y - Y0;
        if (h < -0.01 || h > 0.3 || x * x + z * z > R * R) continue;
        if (h < 0.02) { k++; near.push(i); continue; }
        const g = 1 - h / 0.3, yaw = Math.atan2(-e[2], e[0]), sx = Math.hypot(e[0], e[1], e[2]), sz = Math.hypot(e[8], e[9], e[10]);
        blob(x + kx * h * 0.6, Y0 + 0.0016, z + kz * h * 0.6, (CARD_W * sx + 0.03) * (1 + h * 1.2), (CARD_H * sz + 0.03) * (1 + h * 1.2), yaw, 0.32 * g * g);
      }
      if (k) {
        const per = 0.4 / (1 + (k - 1) * 0.25);
        for (const i of near) { const e = cs.M[i].elements, sx = Math.hypot(e[0], e[1], e[2]), sz = Math.hypot(e[8], e[9], e[10]); blob(e[12] + kx * 0.004, Y0 + 0.0016, e[14] + kz * 0.004, (CARD_W * sx + 0.03), (CARD_H * sz + 0.03), Math.atan2(-e[2], e[0]), per); }
      }
    }
    const ps = view && view.persons;
    if (ps) for (let i = 0; i < ps.length; i++) {
      const p = ps[i]; if (!p) continue;
      // hands and the arms resting on the cloth
      for (const hd of p.hands || []) { if (!hd.visible) continue; const e = hd.matrix.elements, h = e[13] - Y0; if (h > 0.22 || e[12] * e[12] + e[14] * e[14] > R * R) continue; const g = Math.max(0, 1 - h / 0.22); blob(e[12] + kx * h * 0.6, Y0 + 0.0016, e[14] + kz * h * 0.6, 0.13 + h * 0.4, 0.13 + h * 0.4, 0, 0.36 * g * g); }
      for (const t of p.tubes || []) { if (!t.pts) continue; for (let j = 2; j < t.pts.length; j += 3) { const q = t.pts[j], h = q.y - Y0; if (h > 0.14 || q.x * q.x + q.z * q.z > R * R) continue; const g = 1 - h / 0.14; blob(q.x + kx * h * 0.6, Y0 + 0.0016, q.z + kz * h * 0.6, 0.12, 0.12, 0, 0.3 * g * g); } }
      // the sitter's own shadow on the cloth in front of them, and on the grass: the chair and a long soft streak
      const a = view.actors && view.actors[i];
      if (a && a.k && a.k.seat) {
        const se = a.k.seat.elements, sx = se[12], sz = se[14], th = Math.atan2(sx, sz), rr = R - 0.16;
        // only where the key's shadow really falls across the cloth (the sitter between the light and the table)
        const w = -(Math.sin(th) * kx + Math.cos(th) * kz);
        if (w > 0.1 && !SH.on) blob(Math.sin(th) * (rr + 0.05) + kx * 0.14, Y0 + 0.0014, Math.cos(th) * (rr + 0.05) + kz * 0.14, 0.8, 0.9, Math.atan2(kx, kz), 0.17 * Math.min(1, w * 1.4));
        if (!SH.on) blob(sx + kx * 0.35, 0.05, sz + kz * 0.35, 1.0, 1.5, Math.atan2(kx, kz), 0.3);                                    // the long soft one on the grass
        const ch = p.chair && p.chair.matrix ? p.chair.matrix.elements : null;
        if (ch) blob(ch[12] + kx * 0.08, 0.05, ch[14] + kz * 0.08, 0.62, 0.6, Math.atan2(-se[2], se[0]), 0.45);          // under the chair
        // (the fixes round, 21 Dec) under each shoe: a soft round contact shadow, just above the highest floor rug (the room's are 9-12 mm up)
        const be = a.k.body && a.k.body.elements;
        if (be && p.feet) for (const [fx, fz] of p.feet) blob(be[0] * fx + be[8] * fz + be[12], 0.016, be[2] * fx + be[10] * fz + be[14], 0.26, 0.42, Math.atan2(be[8], be[10]), 0.6);
      }
    }
    contact.count = nb; contact.instanceMatrix.needsUpdate = true; aOp.needsUpdate = true;
  }

  // ---------------------------------------------------------------- dust: a hundred and fifty warm motes drifting up through the lamplight
  // round the table (one Points draw; positions moved on the CPU, a few hundred multiplications a frame)
  const NM = 150, mPos = new Float32Array(NM * 3), mBase = new Float32Array(NM * 4);
  {
    let sd = 7; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < NM; i++) { mBase[i * 4] = 1.7 + rn() * 5.5; mBase[i * 4 + 1] = rn() * PI * 2; mBase[i * 4 + 2] = rn() * 3.4; mBase[i * 4 + 3] = 0.03 + rn() * 0.07; }
  }
  const motesGeo = new THREE.BufferGeometry(); motesGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3).setUsage(THREE.DynamicDrawUsage));
  const dotTex = canvasTex(32, 32, (x, w, h) => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,240,210,1)'); g.addColorStop(0.4, 'rgba(255,230,190,0.5)'); g.addColorStop(1, 'rgba(255,220,170,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const motes = new THREE.Points(motesGeo, new THREE.PointsMaterial({ map: dotTex, size: 4.2, sizeAttenuation: false, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  motes.frustumCulled = false; motes.renderOrder = 2; add(motes); own.add(motes);
  let mT = 0;
  function moteStep(dt) {
    mT += dt;
    for (let i = 0; i < NM; i++) {
      const rad = mBase[i * 4], a = mBase[i * 4 + 1] + mT * 0.02 * (1 + (i % 3)), y = 0.5 + ((mBase[i * 4 + 2] + mT * mBase[i * 4 + 3]) % 3.4), w = Math.sin(mT * 0.5 + i) * 0.12;
      mPos[i * 3] = Math.cos(a) * rad + w; mPos[i * 3 + 1] = y; mPos[i * 3 + 2] = Math.sin(a) * rad + Math.cos(mT * 0.4 + i * 2) * 0.12;
    }
    motesGeo.attributes.position.needsUpdate = true;
  }
  moteStep(0);

  // ---------------------------------------------------------------- per frame
  let yaw = null, cost = 0, tmr = 0;
  const _b = new THREE.Vector3(), _r = new THREE.Vector3();
  function place(a) {
    yaw = a;
    _b.set(Math.sin(a), 0, Math.cos(a));              // from the table to you
    _r.set(Math.cos(a), 0, -Math.sin(a));             // your right
    const kd = L.place.keyDir; key.position.copy(_b).multiplyScalar(kd[2]).addScaledVector(_r, kd[0]); key.position.y = kd[1];
    oKey.position.copy(key.position); LIGHT.set(kd[0] * 0.6, kd[1], kd[2] + 0.35).normalize(); // (his own hands: the same side; LIGHT is the shade painted on them, camera space)
    key.position.setLength(6); key.position.y += 0.7;
    side.position.copy(_b).multiplyScalar(4).addScaledVector(_r, -14); side.position.y = 8;
    rim.position.copy(_b).multiplyScalar(-15).addScaledVector(_r, -5); rim.position.y = 12;
    burst.position.set(0, 30, 0);
    fill.position.copy(_b).multiplyScalar(2.6).addScaledVector(_r, -0.9); fill.position.y = 1.9;
    const hx = key.position.x, hz = key.position.z, hl = Math.hypot(hx, hz) || 1; kx = -hx / hl; kz = -hz / hl;
  }
  // ---------------------------------------------------------------- the marker over whoever he points at: lit plastic, not a flat cone
  // (youhands.js makes it as a flat yellow 4-sided cone and moves it; this swaps its look once, keeping its size and place)
  let pinDone = false;
  function dressPin(view) {
    const yh = view && view.youHands, a = yh && yh.arrow; if (!a || pinDone) return; pinDone = true;
    // a map-pin teardrop: round at the top, the point down (the mesh is turned upside down, so the profile has its point up), 0.09 m tall and wide
    const pts = [], R = 0.042, cy = -0.004;
    for (let i = 0; i <= 9; i++) { const ang = (-90 + i * (125 / 9)) * Math.PI / 180; pts.push(new THREE.Vector2(Math.max(0.0005, Math.cos(ang) * R), cy + Math.sin(ang) * R)); }
    pts.push(new THREE.Vector2(0.0005, 0.046));
    const g = new THREE.LatheGeometry(pts, 16);
    a.geometry.dispose(); a.geometry = g;
    a.material.dispose();
    a.material = M.ceramic({ color: 0xffd23a, emissive: 0x7a5200 });
    const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x1a1206, side: THREE.BackSide })); o.scale.setScalar(1.22); a.add(o);
  }
  // a place's own light and air (setPlace(look); null = the stadium's): colours and strengths of the lights, the fog and the background, the dust
  // motes, the screen's edge and the exposure. Positions of the lights stay the look's (they follow the viewer's seat).
  const kitO = { place: 'stadion', yaw: 0, rim: new THREE.Color(), bounce: new THREE.Color(), table: [0, 1, 1] };
  let motesOn = true; L.place = STADIUM_LOOK;
  L.setPlace = function (p) {
    const v = { ...STADIUM_LOOK, ...(p ? ROOM_LOOK : {}), ...(p || {}) };
    scene.background = scene.background && scene.background.isColor ? scene.background.set(v.bg) : new THREE.Color(v.bg);
    scene.fog.color.set(v.fog[0]); scene.fog.near = v.fog[1]; scene.fog.far = v.fog[2];
    hemi.color.set(v.hemi[0]); hemi.groundColor.set(v.hemi[1]); hemi.intensity = v.hemi[2] + (Q.low ? 0.12 : 0);
    for (const [l, a] of [[key, v.key], [rim, v.rim], [side, v.side], [fill, v.fill], [pool, v.pool]]) { l.color.set(a[0]); l.intensity = a[1]; }
    pool.position.y = v.pool[2] != null ? v.pool[2] : 2.3;
    motesOn = !!v.motes; motes.visible = motesOn;
    kitO.rim.set(v.rimEdge[0]).multiplyScalar(v.rimEdge[1]); kitO.bounce.set(v.bounce[0]).multiplyScalar(v.bounce[1]); kitO.place = v.env;
    oHemi.color.set(v.own[0]); oHemi.groundColor.set(v.own[1]); oHemi.intensity = v.own[2]; oKey.color.set(v.key[0]); oKey.intensity = v.own[3];
    key.shadow.intensity = v.shade;
    drawVig(vTex.image.getContext('2d'), 256, 256, v.vig); vTex.needsUpdate = true;
    if (renderer) renderer.toneMappingExposure = v.exposure;
    L.place = v; yaw = null;
  };
  // KVALITET (index.js view.setQuality): NIZAK draws no shadows and the short shader, one pixel a pixel; SREDNJI one pixel a pixel, a
  // smaller map drawn every second frame; VISOK all of it, up to two pixels a pixel on a fine screen.
  // Q (mats.js) tells everyone else. Every lit material is compiled again for its level (one hitch).
  L.setQuality = function (q) {
    const was = Q.level; setQ(q); SH.quality(Q.level); soft = SH.on ? 0.45 : 1;
    if (renderer) renderer.setPixelRatio(Math.min([1, 1, 2][Q.level], (typeof window !== 'undefined' && window.devicePixelRatio) || 1));
    side.visible = burst.visible = Q.level > 0; hemi.intensity = L.place.hemi[2] + (Q.low ? 0.12 : 0); // (NIZAK: two lights fewer on every pixel: the weak side light goes into the soft one, the fireworks do not light the table)
    if (was !== Q.level) for (const sc of [scene, overlay]) sc.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.isMeshLambertMaterial) m.needsUpdate = true; });
  };
  L.preRender = function (view) { kitO.yaw = yaw || 0; kitO.table[0] = TABLE_Y; kitO.table[1] = TABLE_R; kitO.table[2] = L.place.far; useKit(renderer, kitO); SH.preRender(view); };
  L.dispose = () => freeKit(renderer);
  L.update = function (dt, view) {
    const t0 = performance.now();
    dressPin(view);
    // the old lights (index.js) are not ours: drop them
    // (looked for again twice a second, so a light added late by someone else goes too; lights made by any look.js instance are safe)
    tmr -= dt; if (tmr <= 0) { tmr = 0.5; for (const sc of [scene, overlay]) for (const c of sc.children.slice()) if (c.isLight && !c.userData.lookOwn) sc.remove(c); }
    const a = view && view.camYaw != null ? view.camYaw : 0;
    if (yaw !== a) place(a);
    SH.scan(dt, view, soft);
    // fireworks and flashes light the whole place a little
    const fx = view && view.stadium && view.stadium.parts && view.stadium.parts.fx;
    if (fx && fx.S) { burst.color.copy(fx.S.flashCol); burst.intensity = Math.min(1.6, fx.S.flash * 1.2); }
    // the contact shadows read other people's objects (cards, hands, arms, chairs) every frame; if one of them ever changes shape
    // the shadows switch off for that frame (and say so once) rather than take the frame loop down
    if (motesOn) moteStep(dt);
    try { contactPass(view); } catch (e) { contact.count = 0; if (!L.err) { L.err = String(e && e.message || e); console.warn('look: contact shadows off:', L.err); } }
    cost = performance.now() - t0;
  };
  L.event = function (ev) {};
  L.setPlace(null);
  L.cost = () => cost;
  L.shadow = SH; L.parts = { hemi, key, rim, side, pool, fill, burst, oHemi, oKey, vig };
  return L;
}

// ------------------------------------------------------------------------------------------------ the key's shadows
export const SH_LAYER = 2;            // what only the shadow camera sees
const HALF = 1.62;                    // half the map's side, metres: the table and everyone round it (a shadow falls inside the same square its caster is in)
const FLAT = 0.2, LIFT = 0.19;       // his own arm's shadow twin: how tall it stays, how high it floats, metres
const _P = new THREE.Vector3(), _B = new THREE.Matrix4();
function shadowRig(key, renderer, scene, overlay, camera) {
  const S = { on: false, q: 2, casters: 0, ghosts: [] };
  const sh = key.shadow, c = sh.camera; c.left = c.bottom = -HALF; c.right = c.top = HALF; c.near = 3.2; c.far = 9.5; c.layers.enable(SH_LAYER);
  sh.bias = -0.0006; sh.normalBias = 0.012; sh.radius = 3.2; sh.mapSize.set(2048, 2048);
  if (renderer) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; }
  S.quality = (q) => {
    S.q = q; S.on = key.castShadow = q > 0; const n = q > 1 ? 2048 : 1024; sh.mapSize.set(n, n); sh.radius = q > 1 ? 3.2 : 1.8; tmr = 0;
    sh.autoUpdate = q > 1; sh.needsUpdate = true;
    if (!S.on) for (const g of S.ghosts) g.t.visible = false;
  };
  // who casts, who receives: looked at twice a second (things come, go and change hands), a flag on each mesh and nothing else
  const lit = (m) => m && (m.isMeshLambertMaterial || m.isMeshStandardMaterial);
  const tag = (o, cast) => { if (!o) return; o.traverse((m) => { if (!m.isMesh || !lit(m.material)) return; m.receiveShadow = true; if (cast) m.castShadow = !!m.userData.cast || (!m.userData.noCast && !m.material.transparent); }); };
  const blobs = (o, k) => o.traverse((m) => { const u = m.material && m.material.userData; if (u && u.contact != null) m.material.opacity = u.contact * k; });
  let tmr = 0;
  S.scan = (dt, view, k) => {
    tmr -= dt; if (tmr > 0 || !view) return; tmr = 0.5;
    if (!S.on) { blobs(scene, 1); return; }
    for (const o of scene.children) if (!o.isLight) tag(o, false);
    for (const p of view.persons || []) if (p) { for (const o of [p.body, p.chair, ...p.tubes.map((t) => t.mesh), ...p.hands]) if (o) o.castShadow = true; }
    const T = view.tableObj && view.tableObj(); if (T) for (const o of T.root.children) { if (o.name !== 'dress') tag(o, true); else o.traverse((m) => { if (m.isMesh && lit(m.material) && m.material.side === THREE.DoubleSide) m.castShadow = true; }); }   // (the cloth: its skirt throws the table's shadow on the floor)
    if (view.cs) view.cs.world.castShadow = true;
    blobs(scene, k);
  };
  // ---- his own hand's shadow: a twin of every opaque mesh that hangs on his hand (his left hand and fan are at the eye itself: no twin)
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); let gt = 0;
  const twin = (m) => { const t = new THREE.Mesh(m.geometry, mat); t.layers.set(SH_LAYER); t.castShadow = true; t.frustumCulled = false; t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false; scene.add(t); return t; };
  let cardTwin = null;
  let odd = false;
  S.preRender = (view) => {
    if (S.on && !sh.autoUpdate && (odd = !odd)) sh.needsUpdate = true;
    if (!S.on || !view.youHands || !view.eye) return;
    const yh = view.youHands, root = yh.group;
    if (view.T >= gt || view.T < gt - 1) {
      gt = view.T + 0.2; const seen = new Set();
      root.traverse((m) => { if (m.isMesh && lit(m.material) && !m.material.transparent && !m.userData.noCast && m !== yh.handL && m !== (yh.armL && yh.armL.mesh)) { seen.add(m); if (!S.ghosts.some((g) => g.m === m)) S.ghosts.push({ m, t: twin(m) }); } });
      for (let i = S.ghosts.length - 1; i >= 0; i--) if (!seen.has(S.ghosts[i].m)) { scene.remove(S.ghosts[i].t); S.ghosts.splice(i, 1); }
    }
    // the small copy, blown up about the eye; then pressed flat to a slab a hand over the cloth (blown up, his forearm runs under the table top, and a
    // fingertip on the cloth has no shadow at all: the eye wants the arm's dark twin beside it, a little to the left)
    const k = 1 / RH.mini; _P.setFromMatrixPosition(camera.matrixWorld); _B.makeScale(k, k, k).setPosition(_P.x * (1 - k), _P.y * (1 - k), _P.z * (1 - k)); _B.elements[5] *= FLAT; _B.elements[13] = TABLE_Y + LIFT + FLAT * (_B.elements[13] - TABLE_Y);
    if (S.ghosts.length) root.updateMatrixWorld(true);
    for (const g of S.ghosts) {
      let v = overlay.visible; for (let o = g.m; o && v; o = o.parent) v = o.visible;
      g.t.visible = v; if (!v) continue; if (g.t.geometry !== g.m.geometry) g.t.geometry = g.m.geometry;
      g.t.matrixWorld.multiplyMatrices(_B, g.m.matrixWorld);
    }
    // the card he carries
    const d = view.hand && view.hand.drag, id = d && d.ids && d.ids.length ? d.ids[0] : -1, on = id >= 0 && view.cs.layer[id] === 1;
    if (on && !cardTwin) { cardTwin = new THREE.Mesh(cardGeo(), mat); cardTwin.layers.set(SH_LAYER); cardTwin.castShadow = true; cardTwin.frustumCulled = false; cardTwin.matrixAutoUpdate = cardTwin.matrixWorldAutoUpdate = false; scene.add(cardTwin); }
    if (cardTwin) { cardTwin.visible = on; if (on) cardTwin.matrixWorld.multiplyMatrices(_B, view.cs.M[id]); }
  };
  S.quality(2);
  return S;
}
