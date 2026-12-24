// MADE READY AHEAD (the code round, 22 Dec): the graphics card compiles a shader the first time something that needs it is drawn, and that frame stands
// still. So while the menu is up a table of six is set, everything on it is given to the compiler, and it is cleared again, all inside one turn of the page
// (no frame ever shows it); the compiling goes on by itself beside the menu. Then the same for the other two steps of KVALITET, so a step down on a
// weak card (the very moment it is struggling) finds its shaders there. three.js throws a shader away with the last material that
// uses it, and this table's go with it: each shader is counted once more, so it stays for the page's life (about 130 small ones).
// What only turns up in the middle of a game (a spark, a flash, a symbol slapped on a jack) has a stand-in here: LATER. test/warm-check.mjs plays tables
// where everybody does everything and names a kind that is in neither.
import * as THREE from 'three';
import { softTex } from './table-set.js';
import { lambert } from './gfx.js';
import { CAST } from './cast.js';
import { M } from './mats.js';

const mesh = (m, g) => new THREE.Mesh(g || new THREE.PlaneGeometry(0.01, 0.01), m), sprite = (o) => new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), transparent: true, ...o }));
const tinted = (k) => { const g = new THREE.PlaneGeometry(0.01, 0.01); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * k).fill(1), k)); return g; };
// [where: 'scene' | 'overlay', what it stands for, () => the object]
export const LATER = [
  ['scene', 'glows, clouds and marks', () => sprite({})],
  ['scene', 'a flash (no fog, its own colour)', () => sprite({ fog: false, toneMapped: false })],
  ['scene', 'the coin\'s halo, glints and trail', () => sprite({ toneMapped: false })],
  ['scene', 'the coin\'s landing rings', () => mesh(new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, toneMapped: false }))],
  ['scene', 'the side it fell on, laid over the cloth', () => mesh(new THREE.MeshBasicMaterial({ map: softTex(), transparent: true, toneMapped: false }))],
  ['scene', 'a bottle\'s broken glass', () => { const m = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.01), M.bottle({ side: THREE.DoubleSide }), 1); m.setMatrixAt(0, new THREE.Matrix4()); return m; }],
  ['scene', 'a symbol stuck on a jack or a joker', () => mesh(lambert({ map: softTex(), alphaTest: 0.4, transparent: true, vertexColors: false }))],
  ['scene', 'a dark edge drawn round a thing', () => mesh(new THREE.MeshBasicMaterial({ side: THREE.BackSide }))],
  ['scene', 'drops and splinters (a beer bursting)', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1], 3)); return new THREE.Points(g, new THREE.PointsMaterial({ map: softTex(), vertexColors: true, transparent: true })); }],
  ['overlay', 'his own glows and clouds', () => sprite({})],
  ['overlay', 'his own sparks and glints (their own colour)', () => sprite({ fog: false, toneMapped: false })],
  ['scene', 'the throat sign\'s cut on somebody else', () => mesh(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide }), tinted(3))],   // (cut.js)
  ['overlay', 'the throat sign\'s cut across his own view', () => mesh(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide }), tinted(3))],
  ['scene', 'the paper of a joint being rolled', () => mesh(lambert({ color: 0xfbf7ea, vertexColors: false, side: THREE.DoubleSide, kind: 'paper' }))],
  ['scene', 'the stream of a poured rakija', () => { const g = new THREE.PlaneGeometry(0.01, 0.01); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return mesh(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }), g); }],
];

// the first word drawn in a typeface waits for the machine to find it and every odd sign in it (half a second and more, in the middle of a card: the first
// bubble): one line of each, with the shadow the bubbles have, drawn once and given to the card
const FACES = ['800 30px "Trebuchet MS", system-ui, sans-serif', '900 54px "Trebuchet MS", "Arial Black", system-ui, sans-serif', '900 40px "Arial Black", Arial, sans-serif', '800 30px Arial, sans-serif', '700 30px Arial, sans-serif', '600 30px Arial, sans-serif'], SIGNS = 'AaČčĆćŽžŠšĐđ!?…▸✕♠♥♦♣+0123456789';
export function firstWords(R) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); if (!x) return; c.width = 512; c.height = 64 * FACES.length;
  x.shadowColor = 'rgba(0,0,0,0.35)'; x.shadowBlur = 7; x.fillStyle = '#fff'; x.strokeStyle = '#000';
  FACES.forEach((f, i) => { x.font = f; x.measureText(SIGNS); x.fillText(SIGNS, 4, 50 + 64 * i, 500); x.strokeText(SIGNS, 4, 50 + 64 * i, 500); });
  const t = new THREE.CanvasTexture(c); if (R.initTexture) { R.initTexture(t); t.dispose(); }
}

export function warm(view, { seats = 4 } = {}) {
  const R = view.renderer, t0 = performance.now(); if (!R || view.n || view.warmed) return null;
  const stand = { scene: new THREE.Group(), overlay: new THREE.Group() }; stand.scene.visible = stand.overlay.visible = false;
  for (const [w, , make] of LATER) stand[w].add(make());
  view.scene.add(stand.scene); view.overlay.add(stand.overlay);
  const table = (n) => { view.setTable({ seats: CAST.slice(0, n).map((c, i) => ({ seat: i, name: c.name, cast: c.id, human: i === 0 })), you: 0 }); view.camera.updateMatrixWorld(true); view.scene.updateMatrixWorld(true); };
  const all = () => { if (view.lookFx.preRender) view.lookFx.preRender(view); R.compile(view.scene, view.camera); R.compile(view.overlay, view.camera); };
  const q = view.quality ?? 2, n0 = R.info.programs.length, others = [2, 1, 0].filter((l) => l !== q);
  // (six, so every kind is there; then as many as he plays with: the cloth's shader has a dent for each elbow. A shader is counted before its table goes)
  for (const n of new Set([6, Math.max(2, Math.min(6, seats))])) { const had = new Set(R.info.programs); table(n); all(); for (const l of others) { view.lookFx.setQuality(l); all(); } view.lookFx.setQuality(q); for (const p of R.info.programs) if (!had.has(p) || n === 6) p.usedTimes++; }
  view.scene.remove(stand.scene); view.overlay.remove(stand.overlay);
  view.clearTable(); firstWords(R);
  view.warmed = { programs: R.info.programs.length - n0, ms: performance.now() - t0 };
  view.resize();
  return view.warmed;
}
