// WHAT A TABLE LEAVES ON THE GRAPHICS CARD (the code round, 22 Dec). A table is built anew every time somebody sits down or leaves, and a place every time
// it is switched; what the old one had there (its shapes, its pictures, its materials) stayed until the page was closed. Nobody who builds a thing has to
// think of it: what hung in the scenes before the change and does not after it is let go of here, whoever made it. three.js gives a shape or a picture that
// turns up again after that to the card anew by itself, so letting go of one that is kept somewhere costs one upload and breaks nothing.
//   const old = held(roots);  ...the change...;  letGo(old, held(roots))  -> how many it let go
import { SHARED } from './gfx.js';

export function held(roots, out = { geo: new Set(), mat: new Set(), tex: new Set() }) {
  for (const r of roots) if (r) r.traverse((o) => {
    if (o.geometry && o.geometry.isBufferGeometry) out.geo.add(o.geometry);
    const ms = o.material; if (!ms) return;
    for (const m of Array.isArray(ms) ? ms : [ms]) { if (out.mat.has(m)) continue; out.mat.add(m); for (const k in m) { const v = m[k]; if (v && v.isTexture) out.tex.add(v); } }
  });
  return out;
}
export function letGo(before, after) {
  let n = 0;
  for (const k of ['tex', 'geo', 'mat']) for (const x of before[k]) if (!after[k].has(x) && !SHARED.has(x)) { x.dispose(); n++; }
  return n;
}
