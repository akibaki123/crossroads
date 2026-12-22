// The menu's character stage: one of the twelve, built with the game's own modules (Actor, Person, the acts,
// the card set), sitting on a lit pitch-coloured podium and spinning slowly. It has its OWN small renderer
// (its own canvas, its own context), so the table's view is not touched, and it frees all of it with
// dispose() when the game starts. Whatever the face artist and the people artist change in people.js, faces.js,
// bodies.js or cast.js shows up here by itself: nothing in this file draws a person.
//
//   const P = createPreview(canvas);        // canvas: the element the stage draws into (any size, resize() follows it)
//   P.setCast('gaga');                       // swap the person on the podium (spin-in + his own celebration)
//   P.react();                               // his celebration again (a click on him does the same)
//   P.faces(onFace);                         // render every head once: onFace(id, dataURL) as each one is ready
//   P.dispose();                             // renderer, context, geometry, everything
//
// The person is a seated actor with no table (hands rest on his knees, the left one holds a fan of cards), at a
// point far from the table's origin so the rig's table collisions never touch him. The stage group turns about
// his chair; the camera, the lights and the gaze target (a fixed point in front of him, "the player") stay put.

import * as THREE from 'three';
import { useKit, freeKit } from './mats.js';
import { CAST_BY_ID } from './cast.js';
import { Actor } from './actor.js';
import { Person } from './people.js';
import { ACTS } from './acts.js';
import { MOVES } from './moves.js';
import { CardSet, FAN_C } from './cards.js';
import { SEAT_Y } from './rig.js';
import { clamp, markShared, SHARED } from './gfx.js';

const PI = Math.PI, TAU = PI * 2;
const OX = 60; // where the actor is built (metres from the rig's table, which sits at 0, 0)
const UP = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);

// a hand resting on the thigh (the rig's `rest` is flat on a table that is not here)
if (!MOVES.menuKnee) {
  MOVES.menuKnee = (A, s, t, P, o) => {
    const B = A.B, tr = clamp(B.bellyR.x * 0.36, 0.058, 0.1), lx = Math.max(tr + 0.012, B.bellyR.x * 0.5);
    A.at('seat', s * (lx + 0.045), SEAT_Y + tr * 1.95 + 0.012, 0.15 + B.belly * 0.12, o.grip);
    A.dv('seat', -s * 0.12, -0.22, 1, o.dir); A.dv('seat', 0, -1, 0, o.palm); A.dv('seat', s * 0.9, -0.2, -0.4, o.pole);
    o.shape = 'open';
  };
}

// ------------------------------------------------------------------------------------------------ the lights
function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0x9aa8e0, 0x4a6a48, 0.9));
  const key = new THREE.DirectionalLight(0xffdcae, 2.6); key.position.set(3.5, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xa8c4ff, 1.5); rim.position.set(-4, 4.5, -5); scene.add(rim);
  const side = new THREE.DirectionalLight(0xffc89a, 0.6); side.position.set(-5, 2.5, 2); scene.add(side);
  const fill = new THREE.PointLight(0xffe0c4, 9, 9, 1.0); fill.position.set(0.6, 1.6, 3.2); scene.add(fill);
  // the turntable shows every side: a warm light from behind-right keeps dark hair (Gary's fringe) reading as hair, not as a black bar
  const back = new THREE.DirectionalLight(0xffd8b0, 2.2); back.position.set(3.5, 3.5, -4.5); scene.add(back);
  const back2 = new THREE.DirectionalLight(0xffe4c8, 1.2); back2.position.set(-3.5, 2.5, -3); scene.add(back2);
}

// ------------------------------------------------------------------------------------------------ the podium
let POD_TEX = null;
function podiumTex() {
  if (POD_TEX) return POD_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  // a mown pitch seen from above: stripes, the centre circle, the centre spot under the chair
  for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#2f8a3a' : '#3a9d45'; x.fillRect(0, i * (1024 / 12), 1024, 1024 / 12 + 1); }
  x.strokeStyle = 'rgba(255,255,255,0.92)'; x.lineWidth = 14; x.beginPath(); x.arc(512, 512, 330, 0, TAU); x.stroke();
  x.beginPath(); x.moveTo(0, 512); x.lineTo(1024, 512); x.stroke();
  x.fillStyle = 'rgba(255,255,255,0.92)'; x.beginPath(); x.arc(512, 512, 22, 0, TAU); x.fill();
  const g = x.createRadialGradient(512, 512, 120, 512, 512, 520); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,10,0,0.55)');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  POD_TEX = markShared(t); return POD_TEX;
}
function softDisc(inner, outer, a0) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 128 * inner, 128, 128, 128 * outer);
  g.addColorStop(0, `rgba(255,200,90,${a0})`); g.addColorStop(1, 'rgba(255,170,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildPodium(scene) {
  const g = new THREE.Group(); scene.add(g);
  const R = 1.5;
  const top = new THREE.CircleGeometry(R, 72); top.rotateX(-PI / 2);
  const topM = new THREE.Mesh(top, new THREE.MeshLambertMaterial({ map: podiumTex() })); topM.position.y = -0.002; g.add(topM);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.05, 0.2, 72, 1, true), new THREE.MeshLambertMaterial({ color: 0x141a2c, side: THREE.DoubleSide })); wall.position.y = -0.1; g.add(wall);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(R + 0.005, 0.03, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffb627 })); lip.rotation.x = PI / 2; lip.position.y = 0.0; g.add(lip);
  const strip = new THREE.Mesh(new THREE.TorusGeometry(R + 0.045, 0.018, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffe08a })); strip.rotation.x = PI / 2; strip.position.y = -0.18; g.add(strip);
  // the glow it sits in: a soft amber ring on the floor, and a pool of light on top
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 6.2), new THREE.MeshBasicMaterial({ map: softDisc(0.45, 1, 0.55), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  glow.rotation.x = -PI / 2; glow.position.y = -0.21; g.add(glow);
  return g;
}

// dust motes drifting up through the beam
function buildMotes(scene) {
  const N = 70, pos = new Float32Array(N * 3), base = [];
  let sd = 11; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (let i = 0; i < N; i++) base.push({ r: 0.4 + rn() * 1.6, a: rn() * TAU, y: rn() * 3.2, v: 0.05 + rn() * 0.1, w: 0.2 + rn() * 0.4 });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,240,210,1)'); g.addColorStop(0.4, 'rgba(255,230,190,0.5)'); g.addColorStop(1, 'rgba(255,220,170,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: t, size: 5, sizeAttenuation: false, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  pts.frustumCulled = false; scene.add(pts);
  return (T) => { for (let i = 0; i < N; i++) { const b = base[i], y = 0.1 + ((b.y + T * b.v) % 3.4), a = b.a + T * 0.05 * b.w; pos[i * 3] = Math.cos(a) * b.r; pos[i * 3 + 1] = y; pos[i * 3 + 2] = Math.sin(a) * b.r; } geo.attributes.position.needsUpdate = true; };
}

// confetti for a cheer (a click on him, the whirl-in's celebration): ninety bits that fly up out of his hands and fall round the podium
function buildConfetti(scene) {
  const N = 90, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N);
  const palette = [[1, 0.72, 0.15], [0.95, 0.25, 0.25], [0.3, 0.55, 1], [1, 1, 1], [0.4, 0.9, 0.45], [1, 0.5, 0.8], [0.7, 0.45, 1]];
  for (let i = 0; i < N; i++) pos[i * 3 + 1] = -50;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 8, sizeAttenuation: false, vertexColors: true, depthWrite: false, fog: false }));
  pts.frustumCulled = false; scene.add(pts);
  let live = 0;
  return {
    burst() {
      for (let i = 0; i < N; i++) {
        const c = palette[(Math.random() * palette.length) | 0], a = Math.random() * TAU, r = 0.2 + Math.random() * 1.3;
        pos[i * 3] = Math.cos(a) * 0.15; pos[i * 3 + 1] = 1.3 + Math.random() * 0.3; pos[i * 3 + 2] = 0.25 + Math.sin(a) * 0.1;
        vel[i * 3] = Math.cos(a) * r; vel[i * 3 + 1] = 1.7 + Math.random() * 1.7; vel[i * 3 + 2] = Math.sin(a) * r * 0.9 + 0.4;
        col.set(c, i * 3); life[i] = 2.2 + Math.random() * 1.4;
      }
      live = 4; geo.attributes.color.needsUpdate = true;
    },
    step(dt) {
      if (live <= 0) return; live -= dt; let any = false;
      for (let i = 0; i < N; i++) {
        if (life[i] <= 0) continue; life[i] -= dt; any = true;
        vel[i * 3 + 1] -= 5.2 * dt; const k = 1 - 0.9 * dt; vel[i * 3] *= k; vel[i * 3 + 2] *= k;
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        if (pos[i * 3 + 1] < 0.02) { pos[i * 3 + 1] = 0.02; vel[i * 3] *= 0.2; vel[i * 3 + 1] = 0; vel[i * 3 + 2] *= 0.2; }
        if (life[i] <= 0) pos[i * 3 + 1] = -50;
      }
      geo.attributes.position.needsUpdate = true; if (!any) live = 0;
    },
  };
}

// free what a person owns (the shared geometry is kept for the table's own view)
function freePerson(pe) {
  if (!pe) return;
  for (const o of pe.all) o.traverse((n) => { if (n.geometry && !SHARED.has(n.geometry)) n.geometry.dispose(); });
}

// ------------------------------------------------------------------------------------------------ one seated person, ready to act
const NEVER = 1e9;
function seatActor(spec, W) {
  const a = new Actor(spec, 1, 2, 7, 0, PI, 1);
  a.seatM.compose(_p.set(OX, 0, 0), _q.identity(), _s.set(1, 1, 1)); a.seatInv.copy(a.seatM).invert(); // faces +z, the viewer's side
  // any request for the rig's table-rest becomes a hand on the knee (acts send their arms home to `rest`)
  const setMove = a.setMove.bind(a);
  a.setMove = (side, mode, P, antic) => setMove(side, mode === 'rest' ? 'menuKnee' : mode, P, antic);
  a.setCount(6);
  a.nextFidget = NEVER;
  a.W = W;
  a.setMove(-1, 'menuKnee', {}, 0);
  a.update(0, W, true); a.update(0, W, true); a.update(0.016, W); a.update(0.016, W);
  return a;
}
function newWorld(actor) {
  const W = { T: 0, cam: new THREE.Vector3(OX, 1.3, 3.4), pile: new THREE.Vector3(OX + 0.05, 0.5, 0.9), deck: new THREE.Vector3(OX + 0.5, 0.5, 0.7), turn: -1, actors: [null, null], you: 0, ball: new THREE.Vector3(OX - 9, 2.5, 3.5), props: [] };
  W.actors[1] = actor; return W;
}

// ------------------------------------------------------------------------------------------------
export function createPreview(canvas, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  renderer.setPixelRatio(dpr());

  const scene = new THREE.Scene();
  addLights(scene);
  buildPodium(scene);
  const motes = buildMotes(scene);
  const confetti = buildConfetti(scene);
  const spin = new THREE.Group(); scene.add(spin);               // turns about the chair
  const inner = new THREE.Group(); inner.position.set(-OX, 0, 0); spin.add(inner); // the actor's coordinates (built at x = OX)
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  const cards = new CardSet(inner, new THREE.Scene());

  const S = { id: null, actor: null, person: null, W: null, T: 0, ang: 0, vel: 0, auto: true, nextGaze: 0, nextGesture: 4, back: 0, nextFlourish: 9, intro: 0, drag: null, raf: 0, dead: false, last: 0, held: 0 };
  const AUTO_W = 0.5; // rad/s at the back; slower near the front so he lingers facing you

  function setCast(id, o = {}) {
    const spec = CAST_BY_ID[id]; if (!spec) return;
    if (S.person) { S.person.dispose(inner); freePerson(S.person); S.person = null; }
    S.id = id; S.W = newWorld(null);
    S.actor = seatActor(spec, S.W); S.W.actors[1] = S.actor;
    S.person = new Person(S.actor, inner); S.person.tag.visible = false;
    S.person.update(0);
    S.actor.look('you', 0, 3.5, 0.85);
    S.T = 0; S.nextGaze = 0; S.nextGesture = 4 + Math.random() * 2; S.back = 0; S.nextFlourish = 8 + Math.random() * 4;
    if (!o.instant) { S.intro = 1; S.ang = S.ang - TAU * 0.9; S.vel = 0; S.auto = false; S.autoAt = 2.6; S.cheer = 0.45; } // a whirl in, landing facing you, then his celebration
    else { S.ang = 0; S.auto = true; }
  }
  function react(kind = 'win') {
    const a = S.actor; if (!a) return;
    if (kind === 'win') { a.act = ACTS.win.make(a, { seed: Math.floor(Math.random() * 1e6), streak: 0, dur: 3.4 }); confetti.burst(); }
    else a.act = ACTS.did.make(a, { size: 2, target: 0, seed: Math.floor(Math.random() * 1e6), cocky: 0 });
    a.act.pri = 5;
  }

  // ---- the picture
  function fit() {
    const w = canvas.clientWidth || 600, h = canvas.clientHeight || 600;
    renderer.setPixelRatio(dpr()); renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // the whole seated person (and his hat) in a tall frame; a narrow stage backs the camera off
    const need = 2.15, fovV = 28 * PI / 180, dh = (need / 2) / Math.tan(fovV / 2), dw = (1.75 / 2) / (Math.tan(fovV / 2) * camera.aspect);
    S.dist = Math.max(dh, dw);
    camera.fov = 28; camera.updateProjectionMatrix();
    camera.position.set(0, 1.5, S.dist); camera.lookAt(0, 0.86, 0);
  }

  function gesture(a) {
    const sp = a.spec, tm = sp.temper, r = Math.random(), R = a.arms[1];
    let m = 'menuKnee', P = {};
    if (tm === 'cocky' && r < 0.55) m = 'chairback';
    else if (tm === 'neat' && r < 0.6) { m = 'fanTwo'; P = { sort: true }; }
    else if (tm === 'pedant' && r < 0.5) m = 'forehead';
    else if (tm === 'drama' && r < 0.5) m = 'dismiss';
    else if (tm === 'deadpan' && r < 0.45) m = 'phone';
    else if (tm === 'twitch' && r < 0.5) m = 'dismiss';
    else if (r < 0.28) m = 'fanTwo', P = { sort: true };
    else if (r < 0.42) m = 'shrug';
    else if (r < 0.52) m = 'chairback';
    if (m === 'menuKnee' && R.mode === 'menuKnee') return;
    a.setMove(-1, m, P, 0.25);
    S.back = m === 'menuKnee' ? 0 : S.T + 1.6 + Math.random() * 1.2;
    if (m === 'fanTwo') a.look('own', -1, 1.6, 0.6);
  }
  function gazeAndGestures(a) {
    // eyes: mostly on you, now and then his own cards, the pile, the match
    if (a.T >= a.gaze.until) {
      const r = Math.random();
      if (r < 0.62) a.look('you', 0, 1.4 + Math.random() * 2.2, 0.8);
      else if (r < 0.78) a.look('own', -1, 0.8 + Math.random() * 1.1, 0.55);
      else if (r < 0.9) a.look('pile', -1, 0.7 + Math.random(), 0.6);
      else a.look('away', -1, 0.9 + Math.random() * 0.8, 0.7);
    }
    if (!a.act) {
      if (S.back && S.T > S.back) { S.back = 0; a.setMove(-1, 'menuKnee', {}, 0.2); }
      if (S.T > S.nextGesture) { S.nextGesture = S.T + 4 + Math.random() * 4; gesture(a); }
      if (S.T > S.nextFlourish && !S.intro) { S.nextFlourish = S.T + 11 + Math.random() * 7; react('did'); }
    }
    a.nextFidget = NEVER;
  }

  function tick(dt) {
    S.T += dt; const a = S.actor; if (!a) return;
    // the turn: slow, slower while he faces you; a quick whirl in after a pick; a drag turns him by hand
    if (S.drag) { S.vel = 0; }
    else if (S.intro) {
      const want = 0; // facing you
      const k = 1 - Math.exp(-dt * 3.2); S.ang += (want - S.ang) * k; // eases out of the whirl
      if (Math.abs(S.ang - want) < 0.02) { S.ang = want; S.intro = 0; }
      if (S.cheer > 0) { S.cheer -= dt; if (S.cheer <= 0) { S.cheer = 0; react('win'); } }
      if (!S.intro) S.autoAt = S.T + 2.2;
    } else if (S.auto) {
      if (S.T > S.autoAt) { const f = 0.35 + 0.65 * (1 - Math.cos(S.ang)) / 2; S.ang += AUTO_W * f * dt * (a.act ? 0.45 : 1); }
    } else if (S.T > (S.autoAt || 0)) S.auto = true;
    if (S.ang > TAU) S.ang -= TAU; if (S.ang < -TAU) S.ang += TAU;
    spin.rotation.y = S.ang;
    gazeAndGestures(a);
    S.W.T = S.T;
    a.update(dt, S.W);
    S.person.update(dt);
    // the fan of cards in his left hand
    for (let i = 0; i < 160; i++) cards.layer[i] = 2;
    for (let i = 0; i < a.count; i++) {
      const sl = a.slots[Math.min(i, a.slots.length - 1)]; _e.set(0, 0, sl.ang); _q.setFromEuler(_e);
      _m.compose(_p.set(sl.x, sl.y, sl.z), _q, _s).multiply(FAN_C); cards.M[i].multiplyMatrices(a.fan, _m); cards.layer[i] = 0;
    }
    cards.commit();
    motes(S.T); confetti.step(dt);
  }
  function frame() {
    if (S.dead) return;
    S.raf = requestAnimationFrame(frame);
    const now = performance.now() / 1000, dt = Math.min(0.1, now - (S.last || now)); S.last = now;
    if (document.hidden || S.paused) return;
    if (!S.dist) fit();
    tick(dt);
    useKit(renderer); renderer.render(scene, camera);
  }

  // ---- hand control: a drag turns him, a click is a cheer
  const onDown = (e) => { S.drag = { x: e.clientX, moved: 0, ang: S.ang }; try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* */ } };
  const onMove = (e) => { if (!S.drag) return; const dx = e.clientX - S.drag.x; S.drag.moved = Math.max(S.drag.moved, Math.abs(dx)); S.intro = 0; S.ang = S.drag.ang + dx * 0.012; };
  const onUp = () => { const d = S.drag; S.drag = null; if (!d) return; if (d.moved < 5) react('win'); S.auto = false; S.autoAt = S.T + 2.4; };
  canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp);
  canvas.style.touchAction = 'none'; canvas.style.cursor = 'grab';

  // ---- every head, once: a small portrait per person (transparent, so the tile colour shows behind). Each has
  // the face he pulls most: the portrait is as much him as the model is.
  const PORTRAIT = {
    zoki: { mouth: 'grit', brow: 0.55, lift: 0.0, open: 0.4 }, mica: { mouth: 'smirk', lid: 0.3, lift: 0.25, asym: 0.5 },
    gaga: { mouth: 'smirk', lid: 0.18, lift: 0.45, asym: 0.4 }, baja: { mouth: 'smile', lid: 0.1, lift: 0.2 },
    cica: { mouth: 'smirk', lift: 0.35, asym: 0.9, lid: 0.2 }, laki: { mouth: 'laugh', open: 0.7, lift: 0.4 },
    profa: { mouth: 'line', lift: 0.35, lid: 0.05 }, kum: { mouth: 'laugh', open: 0.95, lift: 0.3, lid: 0.15 },
    seka: { mouth: 'line', lid: 0.42, lift: 0.0 }, deda: { mouth: 'smile', lid: 0.35, lift: 0.1 },
    zile: { mouth: 'grit', brow: 0.35, lift: 0.1, open: 0.4 }, sef: { mouth: 'smile', lift: 0.55, lid: 0.1 },
  };
  const FRAME = { sef: { dy: 0.16, half: 0.42 }, mica: { dy: 0.05, half: 0.32 }, cica: { dy: 0.05, half: 0.32 }, baja: { dy: 0.0, half: 0.34 }, kum: { dy: 0.02, half: 0.34 }, zoki: { dy: 0.02, half: 0.32 } };
  function faces(onFace, size = 220) {
    const ids = Object.keys(CAST_BY_ID); let i = 0;
    const fs = new THREE.Scene(); addLights(fs);
    const fcam = new THREE.PerspectiveCamera(18, 1, 0.1, 40);
    const out = document.createElement('canvas'); out.width = out.height = size; const ox = out.getContext('2d');
    const one = () => {
      if (S.dead) return;
      if (i >= ids.length) { fs.clear(); return; }
      const id = ids[i++], spec = CAST_BY_ID[id];
      try {
        const W = newWorld(null), a = seatActor(spec, W); W.actors[1] = a;
        const g = new THREE.Group(); g.position.set(-OX, 0, 0); fs.add(g);
        const pe = new Person(a, g); pe.tag.visible = false;
        const pt = PORTRAIT[id] || {};
        a.look('you', 0, 1e6, 0.9); a.nextBlink = 1e9; a.blinkT = 9; a.nextShift = 1e9;
        const m = a.mood; m.mouth = pt.mouth || 'smile'; m.until = 1e9; m.brow = pt.brow || 0; m.lift = pt.lift || 0; m.lid = pt.lid || 0; m.low = 0.2; m.open = pt.open ?? 0.5; m.asym = pt.asym || 0; m.mside = 1;
        for (let k = 0; k < 80; k++) { a.nextBlink = 1e9; a.blinkT = 9; a.update(1 / 60, W); }
        pe.update(0);
        for (const o of pe.tubes) o.mesh.visible = false; // heads only: no arms, no hands, no chair, no fan
        for (const h of pe.hands) h.visible = false; pe.chair.visible = false; pe.shadow.visible = false;
        const hc = a.k.hc, fr = FRAME[id] || { dy: 0.03, half: 0.3 };
        const cy = hc.y + fr.dy, dist = fr.half / Math.tan(9 * PI / 180);
        fcam.position.set(0, cy + 0.02, dist); fcam.lookAt(0, cy, 0);
        renderer.setPixelRatio(1); renderer.setSize(size, size, false);
        useKit(renderer); renderer.render(fs, fcam);
        ox.clearRect(0, 0, size, size); ox.drawImage(renderer.domElement, 0, 0, size, size);
        const url = out.toDataURL('image/png');
        pe.dispose(g); freePerson(pe); fs.remove(g);
        renderer.setPixelRatio(dpr()); fit();
        onFace(id, url);
      } catch (err) { console.warn('preview: face of ' + id + ' failed', err); }
      setTimeout(one, 0);
    };
    setTimeout(one, 20);
  }

  function dispose() {
    S.dead = true; cancelAnimationFrame(S.raf);
    canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp);
    if (S.person) { S.person.dispose(inner); freePerson(S.person); S.person = null; }
    scene.traverse((o) => { if (o.geometry && !SHARED.has(o.geometry)) o.geometry.dispose(); });
    freeKit(renderer); renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) { /* already gone */ }
  }

  setCast(opts.cast || 'zoki', { instant: true });
  fit();
  S.raf = requestAnimationFrame(frame);
  return { renderer, canvas, scene, camera, setCast, react, faces, resize: fit, pause: (on) => { S.paused = !!on; S.last = 0; }, dispose, get id() { return S.id; }, _S: S };
}
