// C / doily (walls round): one crocheted doily lying flat (normal +y), 0.45 x 0.45 x 0.02, origin its centre, on what it lies on.
// A big round one with a scalloped edge, rings of loops, flowers and spokes drawn as lace (holes between the threads), and a small star-shaped
// one lying on top of it, turned a little, so the two layers throw a hint of depth. One textured mesh per layer (the lace is the picture).
import { PI } from './util.js';
import { doilyMesh } from './wall-util.js';

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'doily_c';
  const a = doilyMesh(THREE, kit, 0.45, 0, 0.003, 0); a.name = 'doily_big'; g.add(a);
  const b = doilyMesh(THREE, kit, 0.22, 0, 0.0095, 0); b.rotation.y = 0.3; b.name = 'doily_small'; g.add(b);
  return g;
}
export { PI };
