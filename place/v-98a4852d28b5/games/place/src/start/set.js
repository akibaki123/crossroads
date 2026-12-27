// WHERE HE STANDS behind the card and after the photo: the street outside the club itself (street/: the black front, the neon, the padded door, the wet pavement),
// only the stretch a picture can see. Drawn first, through the same camera moved there, with the street's own tone mapping.
import * as THREE from 'three';
import { createArt } from '../kit/art.js';
import { roomMat, glowMat } from '../kit/mat.js';
import { WORDS, langOf } from '../street/words.js';
import { LAMPS } from '../street/light.js';
import { DOOR } from '../street/shots.js';
import { buildWorld, buildLeaf, neonGeo } from '../street/world.js';
import { buildGround, buildShadows } from '../street/ground.js';
import { RENDER } from '../street/index.js';

// his spot on the pavement: right of the door, the neon's pink on the stones to his left, the rope behind
export const SPOT = { x: 1.15, z: 2.3 };
const HALF = 8, TOP = 3.7;

// only the triangles of a street geometry that are near his spot (the rest of the block is never in these pictures)
function near(geo) {
  const P = geo.attributes.position, idx = geo.index, n = idx ? idx.count : P.count, keep = [];
  for (let i = 0; i < n; i += 3) {
    const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
    const x = (P.getX(a) + P.getX(b) + P.getX(c)) / 3, y = (P.getY(a) + P.getY(b) + P.getY(c)) / 3, z = (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3;
    if (Math.abs(x - SPOT.x) < HALF && y < TOP && z > -1.5 && z < 4.3) keep.push(a, b, c);   // (no kerb: see below)
  }
  const g = new THREE.BufferGeometry();
  for (const name in geo.attributes) { const from = geo.attributes[name], k = from.itemSize, to = new from.array.constructor(keep.length * k); for (let i = 0; i < keep.length; i++) for (let j = 0; j < k; j++) to[i * k + j] = from.array[keep[i] * k + j]; g.setAttribute(name, new THREE.BufferAttribute(to, k, from.normalized)); }
  g.computeBoundingSphere(); geo.dispose(); return g;
}

export function createSet(lang) {
  const L = langOf(lang), scene = new THREE.Scene(); scene.background = new THREE.Color(0x05070e);
  const cam = new THREE.PerspectiveCamera();
  const art = createArt([1024, 512]), mat = roomMat(art.tex), glow = glowMat(mat);
  { const uL = mat.uniforms.uL.value, uC = mat.uniforms.uLc.value; LAMPS.filter((l) => l.shine).forEach((l, i) => { uL[i].set(l.x, l.y, l.z, l.size); uC[i].set(l.c.r, l.c.g, l.c.b).multiplyScalar(l.power * 1.6); }); }
  const world = buildWorld(art, WORDS[L]); scene.add(new THREE.Mesh(near(world.geo), mat)); { const g = new THREE.Mesh(near(world.glow), glow); g.renderOrder = 4; scene.add(g); }
  const ground = buildGround(WORDS[L]); scene.add(ground.mesh);
  // the kerb and the road would lie right under the eye of one who looks down from this spot: here it is pavement all the way
  { const m = ground.mesh.material, P = ground.mesh.geometry.attributes.position; m.fragmentShader = m.fragmentShader.replace('step(p.y, 4.5)', 'step(p.y, 99.0)').replace('abs(p.y - 5.0)', 'abs(p.y - 99.0)'); for (let i = 0; i < P.count; i++) if (P.getY(i) < -0.05) P.setY(i, 0); }
  const neonMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.36, 0.66), toneMapped: false }), neon = new THREE.Mesh(neonGeo(WORDS[L].club), neonMat); neon.position.set(0, 2.76, 0.06); scene.add(neon);
  for (const s of [1, -1]) { const m = new THREE.Mesh(buildLeaf(s), mat); m.position.set(-s * DOOR.half, 0, -0.06); scene.add(m); }
  // the soft dark under him, and under the one on his knees
  let shade = null;
  return {
    scene, cam,
    under(list) { if (shade) { scene.remove(shade); shade.geometry.dispose(); shade.material.dispose(); } shade = buildShadows(list.map(([x, z, w, d, a]) => [x + SPOT.x, z + SPOT.z, w, d, a])); scene.add(shade); },
    // behind the picture that `from` will draw
    render(renderer, from) {
      cam.matrixAutoUpdate = true; cam.position.set(from.position.x + SPOT.x, from.position.y, from.position.z + SPOT.z); cam.quaternion.copy(from.quaternion); cam.updateMatrixWorld(); cam.projectionMatrix.copy(from.projectionMatrix); cam.projectionMatrixInverse.copy(from.projectionMatrixInverse);
      renderer.toneMapping = RENDER.toneMapping; renderer.toneMappingExposure = RENDER.exposure; renderer.setRenderTarget(null); renderer.render(scene, cam);
    },
    dispose() { scene.traverse((o) => o.geometry?.dispose()); for (const m of [mat, glow, neonMat]) m.dispose(); if (shade) shade.material.dispose(); ground.dispose(); art.tex.dispose(); scene.clear(); },
  };
}
