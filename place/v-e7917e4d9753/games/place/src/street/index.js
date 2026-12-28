// THE STREET outside the club: five slow pictures on a loop, to play behind the place's start menu (his 27 Dec). Not loaded by the house yet.
//   const s = createStreet({ lang: 'sr' }); s.start(renderer);  every frame: s.frame(dt);  s.setLang('en');  s.resize(w, h);  s.dispose()
// Silent by itself (the start's sound asks `door`: start/sound.js). Without `start` nothing is drawn and `frame` only moves things (the check runs it in Node).
import * as THREE from 'three';
import { createArt } from '../kit/art.js';
import { roomMat, glowMat } from '../kit/mat.js';
import { WORDS, langOf } from './words.js';
import { CAMS, SHOT, LOOP, shotAt, doorAt, enterAt, DOOR, ROPE } from './shots.js';
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
import { LAMPS } from './light.js';
import { buildWorld, buildLeaf, buildLegs, neonGeo, drawSign, CARS } from './world.js';
import { buildGround, buildShadows } from './ground.js';
import { Man, doorman, patted, enterer, bakeLine, boardInHand, cardInHand, POSES } from './people.js';

const lerp3 = (a, b, k, out) => out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
const BLACK = new THREE.MeshBasicMaterial({ color: 0x010001, toneMapped: false });
export const RENDER = { toneMapping: THREE.ACESFilmicToneMapping, exposure: 1.12 };

export function createStreet({ lang = 'sr', shot = null } = {}) {
  let L = langOf(lang), held = shot, t = 0, cur = -1, renderer = null, aspect = 16 / 9, dead = false;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05070e); const camera = new THREE.PerspectiveCamera(41, aspect, 0.05, 90);
  // the people's light (the built things have theirs worked in)
  scene.add(new THREE.HemisphereLight(0x7884b8, 0x2a1c20, 1.15));
  const point = (color, k, x, y, z, far = 9) => { const l = new THREE.PointLight(color, k, far, 1.6); l.position.set(x, y, z); scene.add(l); return l; };
  point(0xff4a9c, 2.6, 0, 2.6, 0.9, 6); point(0xffb060, 27, 5.55, 4.2, 4.0, 16); point(0xffd0b0, 2.8, 1.6, 2.95, 1.55, 5); point(0xff9cc8, 2.0, -1.8, 2.95, 1.7, 5);
  const key = new THREE.DirectionalLight(0xbcc8ff, 0.55); key.position.set(-3, 4, 6); scene.add(key);
  const fill = new THREE.DirectionalLight(0xfff0e0, 0); fill.position.set(-2, 2.4, 5); scene.add(fill);   // (a soft light from the camera's side, in the pictures that need one)
  const inside = point(0xffd8c0, 0, 0, 1.7, -0.75, 7);

  const art = createArt([1024, 512]), mat = roomMat(art.tex), glow = glowMat(mat);
  { const uL = mat.uniforms.uL.value, uC = mat.uniforms.uLc.value; LAMPS.filter((l) => l.shine).forEach((l, i) => { uL[i].set(l.x, l.y, l.z, l.size); uC[i].set(l.c.r, l.c.g, l.c.b).multiplyScalar(l.power * 1.6); }); }
  const still = (geo, m = mat) => { const q = new THREE.Mesh(geo, m); q.matrixAutoUpdate = false; return q; };
  const world = buildWorld(art, WORDS[L]); scene.add(still(world.geo)); { const g = still(world.glow, glow); g.renderOrder = 4; scene.add(g); }
  const ground = buildGround(WORDS[L]); scene.add(ground.mesh);
  // the neon, both spellings; one shows
  const neonMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.36, 0.66), toneMapped: false });
  const neon = {}; for (const l of ['sr', 'en']) { const m = new THREE.Mesh(neonGeo(WORDS[l].club), neonMat); m.position.set(0, 2.76, 0.06); m.visible = l === L; neon[l] = m; scene.add(m); }
  // the two leaves of the door
  const leaves = [1, -1].map((s) => { const m = new THREE.Mesh(buildLeaf(s), mat); m.position.set(-s * DOOR.half, 0, -0.06); scene.add(m); return { m, s }; });
  // what is behind them: light, and nothing to see
  const burst = new THREE.Group(); scene.add(burst);
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 52, 4, 64, 64, 78); g.addColorStop(0, '#fffdf8'); g.addColorStop(0.35, '#ffe2d0'); g.addColorStop(0.7, '#ff6aa8'); g.addColorStop(1, '#3a0c28'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; return q; })();
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.55), new THREE.MeshBasicMaterial({ map: glowTex, toneMapped: false })); back.position.set(0, 1.26, -1.5); burst.add(back);
  const hazeMat = new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uK; varying vec2 vU; void main() { vec2 q = (vU - 0.5) * vec2(2.0, 2.0); float a = max(0.0, 1.0 - length(q)); gl_FragColor = vec4(vec3(1.0, 0.72, 0.68) * a * a * uK, 1.0); }' });
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.8), hazeMat); haze.position.set(0, 1.4, 0.12); haze.renderOrder = 6; scene.add(haze);

  // the people
  const line = bakeLine(); scene.add(...line.meshes);
  const A = doorman('door', scene, 11), B = doorman('list', scene, 13), P = patted(scene), E = enterer(scene), men = [A, B, P, E];
  const blacked = []; E.w.root.traverse((m) => { if (m.isMesh && m !== E.w.shadow && m !== E.w.shadow2 && !m.material.transparent) blacked.push([m, m.material]); });
  let black = false; const silhouette = (on) => { if (on === black) return; black = on; for (const [m, was] of blacked) m.material = on ? BLACK : was; };
  const legs = still(buildLegs().geometry((x, y, z, nx, ny, nz, o) => { const k = 0.22 + 0.9 * Math.max(0, -nz) + 0.35 * Math.max(0, ny) + 0.9 * Math.abs(nx) ** 3; o[0] = k * 1.1; o[1] = k * 0.75; o[2] = k * 0.95; return o; })); legs.position.set(0.3, 0, 2.68); legs.updateMatrix(); scene.add(legs);
  scene.add(buildShadows([...line.shadows, ...CARS.map((c) => [c.x, c.z, Math.abs(Math.cos(c.ry)) > 0.5 ? 2.6 : 1.1, Math.abs(Math.cos(c.ry)) > 0.5 ? 1.1 : 2.6, 0.82, c.y || 0]), ...ROPE.posts.map((x) => [x, ROPE.z, 0.24, 0.24, 0.6])]));

  // who stands where in each picture
  const stage = [
    () => { A.put(-1.34, 0.72, 0.16, POSES.post(A.o)); B.put(1.42, 0.72, -0.14, POSES.list(B.o)); P.hide(); E.hide(); },
    () => { B.put(1.46, 0.8, 0.95, POSES.list(B.o)); A.put(-1.34, 0.72, 0.6, POSES.post(A.o)); P.hide(); E.hide(); },
    () => { P.put(0.08, 1.52, 0.05, POSES.spread(P.o)); A.put(-0.62, 1.2, 1.25, POSES.pat(A.o, P.o)); B.put(1.42, 0.72, -0.5, POSES.list(B.o)); E.hide(); },
    () => { A.put(-1.34, 0.72, 0.3, POSES.post(A.o)); B.put(1.42, 0.72, -0.14, POSES.list(B.o)); P.hide(); E.hide(); },
    () => { A.put(-1.4, 0.64, 0.55, POSES.post(A.o)); B.put(1.44, 0.68, -0.6, POSES.post(B.o)); P.hide(); E.put(-0.12, 1.55, Math.PI - 0.05, null); },
  ];
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), head = new THREE.Vector3();
  function lens(fov) { const k = 16 / 9 / aspect; camera.aspect = aspect; camera.fov = k > 1 ? Math.min(78, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * k) * 180 / Math.PI) : fov; camera.updateProjectionMatrix(); legs.scale.x = Math.min(1, Math.max(0.78, aspect / 0.9)); legs.updateMatrix(); }
  // (a narrow window: her feet come a little closer, so both shoes stay near the edges)
  // THE START's own two pieces (start/index.js), played over the same street: eyes(), the first doorman close, looking half at the ground; enter(id, pic), our man at
  // the door: the other one looks at the card in his hand, at him, nods him in, the door opens, he goes into the light. null again: the five pictures.
  let script = null;
  const dropScript = () => { if (!script) return; if (script.man) script.man.dispose(); if (script.card) { scene.remove(script.card); script.card.geometry.dispose(); for (const m of script.card.material) m.dispose(); script.tex.dispose(); } script = null; };
  const SIDE = { x: 0.1, z: 1.48 }, HOLD = { x: -1.02, z: 0.86 };
  function begin(kind, id, pic) {
    dropScript(); silhouette(false); P.hide(); E.hide(); legs.visible = false; cur = -1; script = { kind, u: 0 };
    if (kind === 'eyes') { A.put(-1.34, 0.72, 0.25, POSES.post(A.o)); A.o.pitch = -0.4; B.hide(); B.board.visible = false; fill.intensity = 1.0; lens(27); for (let i = 0; i < 16; i++) A.move(0.05, 0); return; }
    A.put(1.34, 0.72, -0.35, POSES.post(A.o));
    const base = POSES.list(B.o), yaw = Math.atan2(SIDE.x - HOLD.x, SIDE.z - HOLD.z);
    B.put(HOLD.x, HOLD.z, yaw - 0.25, { ...base, list: false, pose(b, p) { const u = B.o.u, down = 1 - Math.min(1, Math.max(0, (u - 1.0) / 0.5)), nod = u > 1.7 && u < 2.6 ? Math.sin((u - 1.7) / 0.45 * Math.PI) ** 2 : 0; p.hPitch += 0.34 * down + 0.3 * nod - 0.04; p.hYaw += 0.22 * (1 - down); } });
    B.board.visible = false;
    const c = document.createElement('canvas'); c.width = 200; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#e4eeee'; x.fillRect(0, 0, 200, 300); x.fillStyle = '#a32a3c'; x.fillRect(160, 0, 40, 300);
    if (pic) { x.save(); x.translate(80, 90); x.rotate(-Math.PI / 2); x.drawImage(pic, -68, -64, 136, 128); x.restore(); } x.fillStyle = '#2a454c'; for (let i = 0; i < 4; i++) x.fillRect(40 + i * 28, 176, 8, 100);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const side = new THREE.MeshBasicMaterial({ color: 0xcfdada }), face = new THREE.MeshBasicMaterial({ map: tex });
    script.tex = tex; script.card = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.006), [side, side, side, side, side, face]); scene.add(script.card);
    script.man = new Man(id, scene, 31); script.man.put(SIDE.x, SIDE.z, yaw + Math.PI, null); fill.intensity = 0.9; lens(34);
  }
  function play() {
    const u = script.u;
    if (script.kind === 'eyes') { for (const q of leaves) q.m.rotation.y = 0; back.visible = haze.visible = false; inside.intensity = 0; ground.setDoor(0); return; }
    const open = ease((u - 2.45) / 0.8); for (const q of leaves) q.m.rotation.y = q.s * open * DOOR.swing;
    back.visible = open > 0.002; inside.intensity = open * 14; hazeMat.uniforms.uK.value = open * 0.62; haze.visible = open > 0.01; ground.setDoor(open);
    const E2 = script.man, k = Math.min(1, Math.max(0, (u - 2.9) / 2.2)), a = Math.min(1, k / 0.45), b = Math.max(0, (k - 0.3) / 0.7), yaw0 = Math.atan2(HOLD.x - SIDE.x, HOLD.z - SIDE.z);
    E2.o.x = SIDE.x * (1 - ease(a)); E2.o.z = SIDE.z - 2.4 * b * b * 0.3 - 2.4 * b * 0.7; const turn = ease(Math.min(1, Math.max(0, (u - 2.6) / 0.5))); E2.o.yaw = yaw0 + (Math.PI * (yaw0 > 0 ? 1 : -1) - yaw0) * turn;
    if (open > 0.5 && E2.o.z < 0.55) E2.w.root.traverse((m) => { if (m.isMesh && !m.material.transparent) m.material = BLACK; }); if (E2.o.z < -0.95) E2.hide();
  }
  function scriptCamera() {
    const u = script.u;
    if (script.kind === 'eyes') { head.setFromMatrixPosition(A.w.b.k.head); head.copy(A.w.b.k.hc); const k = ease(u / 1.6), d = 1.02 - 0.3 * k, a = A.o.yaw - 0.12; camera.position.set(head.x + Math.sin(a) * d, head.y - 0.14, head.z + Math.cos(a) * d); aim.set(head.x, head.y - 0.03, head.z); }
    else { const k = ease(u / 5.4); camera.position.set(0.95 - 0.35 * k, 1.66, 3.75 - 0.3 * k); aim.set(-0.5 + 0.35 * k, 1.34, 0.85 - 0.25 * k); }
    camera.lookAt(aim); camera.updateMatrixWorld();
  }
  function set() {
    const s = held == null ? shotAt(t) : { i: held, t: ((t % SHOT) + SHOT) % SHOT }, i = s.i, u = s.t, k = u / SHOT, C = CAMS[i];
    if (i !== cur) { cur = i; silhouette(false); stage[i](); B.board.visible = B.does.list === true; fill.intensity = i === 3 ? 0.9 : i === 2 ? 0.8 : i === 0 ? 0.5 : 0; lens(C.fov); }
    legs.visible = i === 2;
    const open = i === 4 ? doorAt(u) : 0; for (const q of leaves) q.m.rotation.y = q.s * open * DOOR.swing;
    back.visible = open > 0.002; inside.intensity = open * 14; hazeMat.uniforms.uK.value = open * 0.62; haze.visible = open > 0.01; ground.setDoor(open);
    if (i === 4) { const e = enterAt(u); E.o.x = e.x; E.o.z = e.z; E.o.yaw = e.yaw; silhouette(open > 0.22); if (e.z < -0.95) E.hide(); else E.w.show(true); }
    return { i, u, k };
  }
  function cameraAt(i, k) {
    const C = CAMS[i], e = k * 0.82 + 0.18 * k * k * (3 - 2 * k);
    if (i === 3) { head.setFromMatrixPosition(A.w.b.k.head); head.copy(A.w.b.k.hc); const a = A.o.yaw - 0.62 + 0.36 * e, d = 0.98 - 0.16 * e; camera.position.set(head.x + Math.sin(a) * d, head.y - 0.05 + 0.02 * e, head.z + Math.cos(a) * d); aim.set(head.x, head.y - 0.012, head.z); }
    else { camera.position.copy(lerp3(C.at[0], C.at[1], e, eye)); lerp3(C.look[0], C.look[1], e, aim); }
    camera.lookAt(aim); camera.updateMatrixWorld();
  }
  const _m = new THREE.Matrix4();
  const api = {
    scene, camera, CAMS, phones: line.phones,
    get lang() { return L; }, get t() { return t; }, get shot() { return cur; }, get door() { return script ? (script.kind === 'enter' ? ease((script.u - 2.45) / 0.8) : 0) : cur === 4 ? doorAt(held == null ? shotAt(t).t : t % SHOT) : 0; }, men,
    start(r) { renderer = r; if (r) { r.toneMapping = RENDER.toneMapping; r.toneMappingExposure = RENDER.exposure; const s = r.getSize(new THREE.Vector2()); api.resize(s.x, s.y); } return api; },
    resize(w, h) { aspect = w / Math.max(1, h); if (cur >= 0) lens(CAMS[cur].fov); },
    // time goes by dt seconds, and the picture is drawn if a renderer was given
    eyes() { begin('eyes'); api.step(0); }, enter(id, pic) { begin('enter', id, pic); api.step(0); }, loop() { if (!script) return; dropScript(); B.hide(); cur = -1; api.step(0); }, get script() { return script; },
    step(dt) { if (dead) return; if (script) { script.u += dt; play(); A.move(dt, script.u); if (script.kind === 'enter') { B.move(dt, script.u); cardInHand(B, script.card, 0.1, 0.006); if (script.man.w.shown) script.man.move(dt, script.u); } scriptCamera(); for (const m of line.meshes) m.userData.time.value = t += dt; return; } t = (t + dt) % (LOOP * 1000); const s = set(); for (const m of men) if (m.w.shown) m.move(dt, s.u); if (B.board.visible) boardInHand(B); for (const m of line.meshes) m.userData.time.value = t; cameraAt(s.i, s.k); },
    render() { if (renderer && !dead) renderer.render(scene, camera); },
    frame(dt) { api.step(dt); api.render(); },
    seek(s) { t = s; cur = -1; api.step(0); },
    setShot(i) { held = i == null ? null : i; cur = -1; if (i != null) t = 0; api.step(0); },
    setLang(l) {
      L = langOf(l); for (const k in neon) neon[k].visible = k === L; art.draw('apoteka', (x, w, h) => drawSign(x, w, h, WORDS[L].pharmacy)); art.tex.needsUpdate = true; ground.redraw(WORDS[L]);
    },
    dispose() {
      if (dead) return; dead = true; dropScript(); for (const m of men) m.dispose(); const seen = new Set();
      scene.traverse((o) => { if (o.geometry && !o.geometry.userData.shared && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); } });
      for (const m of [mat, glow, neonMat, hazeMat, back.material, ...line.meshes.map((m) => m.material)]) m.dispose(); art.tex.dispose(); glowTex.dispose(); ground.dispose(); scene.clear();
    },
  };
  api.step(0); return api;
}
