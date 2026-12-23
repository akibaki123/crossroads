// THE PLACES (the room round, 20 Dec; CONTRACT.md "Places"): the registry of the places a table can stand in, and the one door into them.
//   buildPlace(id, scene, { look, view, picks, onPicks }) -> a face: { id, root, orient(a), update(dt, view), event(ev, view), ball(out), onMatch(fn)->off,
//   matchScore(), parts, dispose() }  (what stadium.js always returned, plus an id and a dispose)
// The ids and what is pure about a place (its seats, its walls) are src/places.js. A later place is one more entry there and one more case here.

import { stadiumSteps } from './stadium.js';
import { buildRoom } from './place-soba.js';
import { cleanPlace } from '../places.js';

export function buildPlace(id, scene, opts = {}) { const g = placeSteps(id, scene, opts); let q; while (!(q = g.next()).done); return q.value; }
export function* placeSteps(id, scene, opts = {}) { // (a step at a time inside the place he walks in: shared/seat.js)
  id = cleanPlace(id);
  if (id === 'soba') { yield 200; return buildRoom(scene, opts); }
  const st = yield* stadiumSteps(scene);        // today's stadium, exactly as it was
  st.id = 'stadion';
  st.dispose = () => {
    scene.remove(st.root); if (st.off) st.off();
    st.root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); }
    });
  };
  return st;
}
