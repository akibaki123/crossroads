// ROOM VERSION A, slot `doily`: one crocheted doily lying flat (normal +y), round, 0.42 across: a stiffened lace of rings, scallops and picots drawn on a canvas
// and cut out by its alpha. Origin: its centre, on what it lies on (0.002 above it so it doesn't z-fight). One small textured mesh.
import { PI } from './util.js';
import { doilyTex } from './bits.js';

export function buildDoily(THREE, kit) {
  const g = new THREE.Group(); g.name = 'doily';
  const geo = new THREE.CircleGeometry(0.21, 40).rotateX(-PI / 2);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: doilyTex(kit, 512, 5), alphaTest: 0.5, side: THREE.DoubleSide, color: 0xfff6e0 }));
  mesh.position.y = 0.002; mesh.name = 'doily'; g.add(mesh);
  return g;
}
