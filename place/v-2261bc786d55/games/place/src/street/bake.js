// People who only stand and wait are not drawn as people: each is set in his pose once, then his skin, clothes, hands and face are poured into ONE mesh,
// with the colour of every corner read off his own pictures. Twelve of them are one draw.
import * as THREE from 'three';

const PIX = new WeakMap(), lin = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
function pixels(tex) {
  const im = tex && tex.image; if (!im || !im.getContext) return null; let p = PIX.get(im); if (p !== undefined) return p;
  p = im.getContext('2d').getImageData(0, 0, im.width, im.height); PIX.set(im, p); return p;
}
const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color();
export class Baker {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.sway = []; this.idx = []; this.n = 0; }
  // one walker as he is now; phase: so they don't all shift their weight together
  add(w, phase) {
    w.root.updateMatrixWorld(true); w.body.skeleton.update();
    const skip = new Set([w.shadow, w.shadow2, w.tag, w.lens]); const meshes = [];
    w.root.traverseVisible((m) => { if (m.isMesh && !m.isInstancedMesh && !skip.has(m) && !m.material.transparent) meshes.push(m); });
    for (const m of meshes) this.mesh(m, w, phase);
  }
  mesh(m, w, phase) {
    const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, U = g.attributes.uv, mat = m.material, ix = g.index, count = ix ? ix.count : P.count;
    if (!N) return; const map = pixels(mat.map), eye = !!(mat.userData && mat.userData.u && mat.userData.u.uIrisCol), at = new Map();
    nm.getNormalMatrix(m.matrixWorld); const flip = m.matrixWorld.determinant() < 0, x0 = w.b.x, z0 = w.b.z;
    const put = (i) => {
      let k = at.get(i); if (k !== undefined) return k; k = this.n++; at.set(i, k);
      m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld);
      n.fromBufferAttribute(N, i); if (m.isSkinnedMesh) skinNormal(m, i, n);
      n.applyMatrix3(nm).normalize();
      if (eye) { const y = P.getY(i), z = P.getZ(i); if (y > 0.3) col.copy(mat.userData.u.uLidCol.value); else if (z > 0.83) col.copy(mat.userData.u.uIrisCol.value).multiplyScalar(0.4); else col.setRGB(0.5, 0.47, 0.44); }
      else {
        col.copy(mat.color || col.set(0xffffff)); if (mat.vertexColors && C) { col.r *= C.getX(i); col.g *= C.getY(i); col.b *= C.getZ(i); }
        if (map && U) { let u = U.getX(i), t = U.getY(i); u -= Math.floor(u); t = Math.min(1, Math.max(0, t)); const x = Math.min(map.width - 1, (u * map.width) | 0), y = Math.min(map.height - 1, ((mat.map.flipY ? 1 - t : t) * map.height) | 0), o = (y * map.width + x) * 4; col.r *= lin[map.data[o]]; col.g *= lin[map.data[o + 1]]; col.b *= lin[map.data[o + 2]]; }
      }
      this.pos.push(v.x, v.y, v.z); this.nor.push(n.x, n.y, n.z); this.col.push(col.r, col.g, col.b); this.sway.push(x0, z0, phase);
      return k;
    };
    for (let i = 0; i < count; i += 3) { const a = put(ix ? ix.getX(i) : i), b = put(ix ? ix.getX(i + 1) : i + 1), c = put(ix ? ix.getX(i + 2) : i + 2); if (flip) this.idx.push(a, c, b); else this.idx.push(a, b, c); }
  }
  // a thing somebody holds (M: where it stands), one colour, swaying as he does
  thing(g, M, c, x0, z0, phase) {
    const P = g.attributes.position, N = g.attributes.normal, ix = g.index; nm.getNormalMatrix(M);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.pos.push(v.x, v.y, v.z); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b); this.sway.push(x0, z0, phase); }
    for (let i = 0; i < ix.count; i++) this.idx.push(this.n + ix.getX(i));
    this.n += P.count; g.dispose();
  }
  // one mesh of all of them; they shift their weight a little (time: update the uniform)
  build(glows = false) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('aSway', new THREE.Float32BufferAttribute(this.sway, 3)); g.setIndex(this.idx); g.computeBoundingSphere();
    const time = { value: 0 }, m = glows ? new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) : new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { s.uniforms.uT = time; s.vertexShader = 'attribute vec3 aSway; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float k = max(0.0, position.y - 0.55); transformed.x += sin(uT * 0.83 + aSway.z * 2.3) * 0.016 * k; transformed.z += sin(uT * 0.57 + aSway.z * 4.1) * 0.009 * k; }'); };
    const mesh = new THREE.Mesh(g, m); mesh.userData.time = time; return mesh;
  }
}
const _si = new THREE.Vector4(), _sw = new THREE.Vector4(), _bm = new THREE.Matrix4(), _sum = new THREE.Vector3(), _t = new THREE.Vector3();
// a normal turned by the same bones as its point
function skinNormal(m, i, out) {
  _si.fromBufferAttribute(m.geometry.attributes.skinIndex, i); _sw.fromBufferAttribute(m.geometry.attributes.skinWeight, i); _sum.set(0, 0, 0);
  for (let k = 0; k < 4; k++) { const w = _sw.getComponent(k); if (!w) continue; const b = _si.getComponent(k); _bm.multiplyMatrices(m.skeleton.bones[b].matrixWorld, m.skeleton.boneInverses[b]); _sum.addScaledVector(_t.copy(out).transformDirection(_bm), w); }
  return out.copy(_sum).normalize();
}
