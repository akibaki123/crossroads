// A LIGHTER BODY FROM AFAR. Whoever stands far off (nearer too when the house is fuller than six) is drawn from the same points with fewer triangles between them: the points are put in a grid, one of each
// cell stays, triangles that fall together go. Only the index is new, so whatever moves the points (bones, a hand's own skinning, a sleeve) goes on as it was, and a better sculpture arrives by itself.
import * as THREE from 'three';
export const FAR = { FREE: 5, IN: 3.6, OUT: 3.0, WIN: 3.2, WOUT: 2.7, AWAY: 5.5, BACK: 4.8, SHARE: 0.27, BODY: 0.45 };   // up to so many others are whole; with more, m: further than this the lighter one, nearer than that the whole one again; WIN, WOUT: the same while he sees into a third room (the hall's doors stand open); AWAY, BACK: however few there are; how much is left, and of the trunk and the head
const OF = new WeakMap(), KIND = new Map();
export function thin(geo, share = FAR.SHARE) { // the index with about that share of the triangles
  const P = geo.attributes.position, S = geo.attributes.skinIndex, C = geo.attributes.color, n = P.count, ix = geo.index ? geo.index.array : Uint32Array.from({ length: n }, (_, i) => i), want = ix.length / 3 * share, rep = new Uint32Array(n);
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const big = Math.max(x1 - x0, y1 - y0, z1 - z0) || 1;
  const at = (cell) => { const M = new Map(), out = []; for (let i = 0; i < n; i++) { const c = C ? Math.round(C.getX(i) * 3) * 16 + Math.round(C.getY(i) * 3) * 4 + Math.round(C.getZ(i) * 3) : 0, k = `${Math.floor((P.getX(i) - x0) / cell)},${Math.floor((P.getY(i) - y0) / cell)},${Math.floor((P.getZ(i) - z0) / cell)},${c},${S ? S.getX(i) : 0}`; const q = M.get(k); if (q === undefined) { M.set(k, i); rep[i] = i; } else rep[i] = q; } const seen = new Set(); for (let i = 0; i < ix.length; i += 3) { const a = rep[ix[i]], b = rep[ix[i + 1]], c = rep[ix[i + 2]]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((p, q) => p - q).join(); if (seen.has(k)) continue; seen.add(k); out.push(a, b, c); } return out; };
  let lo = big / 400, hi = big / 6, best = null; for (let k = 0; k < 7; k++) { const m = Math.sqrt(lo * hi), o = at(m); if (o.length / 3 > want) lo = m; else { hi = m; best = o; } } return best || at(hi);
}
// the light twin of a mesh's geometry: the same points (the same buffers), fewer triangles
export function twin(geo) {
  let G = OF.get(geo); if (G) return G; const A = geo.attributes, n = A.position.count, key = A.skinIndex ? null : `${n}/${geo.index ? geo.index.count : 0}`; let ix = key && KIND.get(key); if (!ix) { ix = thin(geo, A.skinIndex ? FAR.BODY : FAR.SHARE); if (key) KIND.set(key, ix); }
  G = new THREE.BufferGeometry(); for (const k in A) G.setAttribute(k, A[k]); G.setIndex(ix); G.boundingSphere = geo.boundingSphere || new THREE.Sphere(new THREE.Vector3(), 9); G.userData = { twin: true, shared: true }; OF.set(geo, G); return G;
}
