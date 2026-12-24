// ROOM VERSION A: small helpers shared by every slot of this version (nothing here touches the room or the game).
// Everything is a pure function of (THREE, kit): no state in the module, so a flip can build a piece again.

// a tiny seeded random (mulberry32), local so a build never depends on what kit.rnd is
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// the colours of this version (taken from his concept picture: warm peach walls, dark walnut, green fabric, red rugs)
export const C = {
  walnut: 0x4a2b1f, walnut2: 0x5e3827, walnutLight: 0x7a4a30, walnutDark: 0x2e1a12, inside: 0x35201a,
  brass: 0xc99a3c, brassDark: 0x8d6a22, white: 0xf1ead8, cream: 0xe9dcb8,
  beech: 0xb87a45, beechDark: 0x8d5731, pine: 0xc9955c, pineDark: 0xa6733e,
  plastic: 0xf2f0e8, plasticShade: 0xcfcdc2,
  green: 0x4f7a4a, beige: 0xd9c29a, leather: 0xc9b48c, leatherDark: 0xa38c63,
};

// a box with rounded edges and corners (a cushion, a puffy arm): w h d, radius r, seg per side. Returns a BufferGeometry with normals.
export function roundBox(THREE, w, h, d, r, seg = 4) {
  const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2);
  const p = g.attributes.position, hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
    v.sub(c); if (v.lengthSq() > 1e-12) v.normalize().multiplyScalar(r); v.add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// replace a geometry's UVs by a projection of its position onto the plane its normal faces most (world metres / tile):
// a pattern keeps its size on every face of a merged piece (a sofa's fabric), whatever the face's size
export function planarUV(THREE, geo, tile) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); } else if (ax >= az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

// a pile of flat quads (walls, rug, floor) with UVs from world position: add(p0, p1, p2, p3, axisU, axisV, tile)
// p0..p3 go round the quad; the UV is the position on axes axisU/axisV ('x' 'y' 'z') in tiles. Normal from the winding (counter-clockwise = facing out).
export class Quads {
  constructor(THREE) { this.T = THREE; this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.col = []; this.n = 0; }
  add(p0, p1, p2, p3, au, av, tile = 1, col = [1, 1, 1], uvo = [0, 0]) {
    const T = this.T, a = new T.Vector3(...p0), b = new T.Vector3(...p1), c = new T.Vector3(...p2);
    const nrm = b.clone().sub(a).cross(c.clone().sub(b)).normalize();
    const ix = { x: 0, y: 1, z: 2 };
    for (const p of [p0, p1, p2, p3]) {
      this.pos.push(...p); this.nor.push(nrm.x, nrm.y, nrm.z);
      this.uv.push(p[ix[au]] / tile + uvo[0], p[ix[av]] / tile + uvo[1]); this.col.push(...col);
    }
    this.idx.push(this.n, this.n + 1, this.n + 2, this.n, this.n + 2, this.n + 3); this.n += 4;
    return this;
  }
  build() {
    const T = this.T, g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx); g.computeBoundingSphere();
    return g;
  }
}

// a textured material (the vertex colours still multiply it): map, plus any three.js material options
export const texMat = (THREE, map, o = {}) => new THREE.MeshLambertMaterial({ map, vertexColors: true, ...o });

// a named empty child
export function marker(THREE, parent, name, x = 0, y = 0, z = 0, data = null) {
  const o = new THREE.Object3D(); o.name = name; o.position.set(x, y, z); if (data) Object.assign(o.userData, data); parent.add(o); return o;
}

// a mesh from a Mesher with the kit's vertex-colour material, named
export function meshOf(THREE, kit, mesher, name, mat) {
  const m = new THREE.Mesh(mesher.build(), mat || kit.lambert()); m.name = name; return m;
}

export const PI = Math.PI, TAU = Math.PI * 2;
