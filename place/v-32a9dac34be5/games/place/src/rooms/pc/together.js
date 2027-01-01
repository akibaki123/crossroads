// Things that each turn on their own, drawn in one go (eleven chairs would be eleven draws): the movers' shapes copied into one mesh, where each stands; `put(i)` again
// after movers[i] has been turned or moved. The movers stay, unseen, as the ones that are turned. Each mover is one mesh with one material and nothing hung on it.
import * as THREE from 'three';
export function together(group, movers) {
  if (movers.some((m) => m.children.length || m.material !== movers[0].material)) return null;   // (not that kind: they are left as they are)
  const geos = movers.map((m) => m.geometry), all = new THREE.BufferGeometry(), first = [0], index = [];
  for (const g of geos) first.push(first[first.length - 1] + g.attributes.position.count);
  for (const [name, a] of Object.entries(geos[0].attributes)) { const out = new a.array.constructor(first[geos.length] * a.itemSize); geos.forEach((g, i) => out.set(g.attributes[name].array, first[i] * a.itemSize)); all.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize, a.normalized)); }
  geos.forEach((g, i) => { if (g.index) for (const k of g.index.array) index.push(k + first[i]); else for (let k = first[i]; k < first[i + 1]; k++) index.push(k); }); all.setIndex(index);
  const P = all.attributes.position, N = all.attributes.normal, v = new THREE.Vector3(), mesh = new THREE.Mesh(all, movers[0].material); mesh.matrixAutoUpdate = false;
  const put = (i) => { const m = movers[i], g = geos[i].attributes; m.updateMatrix(); for (let k = 0, to = first[i]; to < first[i + 1]; k++, to++) { v.fromBufferAttribute(g.position, k).applyMatrix4(m.matrix); P.setXYZ(to, v.x, v.y, v.z); if (N) { v.fromBufferAttribute(g.normal, k).applyQuaternion(m.quaternion); N.setXYZ(to, v.x, v.y, v.z); } } P.needsUpdate = true; if (N) N.needsUpdate = true; };
  movers.forEach((m, i) => { put(i); m.visible = false; }); all.computeBoundingSphere(); all.boundingSphere.radius += 0.3; group.add(mesh); return { put, mesh };
}
