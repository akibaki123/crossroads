// AUTO, a real button on the machine itself (his 28 Dec): each click one step on, 5 10 15 20 25 50 100 and round again; the first click shows the number he CHOSE last, at any machine or table (kept in his browser); the right button on it puts it off (the button says so itself while it waits); the next SPIN begins the run, the button counts down what is left; a click on it while it runs: this spin is the last.
// The run ends by itself when he gets up, when the money doesn't reach, when his line breaks. Free spins go on inside it and aren't counted. It only presses his own SPIN: nothing here knows what will fall.
// A look has it with `auto: { at: [x, y, z], rx, ry, w, h, skin: { body, rim, face, ink, on, metal }, ... }` (the spot's frame, metres: the middle of its back). May be left out: gap: s between two spins; price(): what one costs, where the look keeps its own bet;
//   at and ry may be functions (a table: his own chair).
//   free: its free spins go on by themselves; many: plays may overlap (plinko); shown(): false while the machine isn't there to be pressed (the shut book); on: what it hangs on (left out: the socket).
// TABLES (29 Dec): the same button on a table (seats over 1) lays his bets again each round: createRun below, main.js tells it what lies there. The look only says where the button is; `take(bets)` in its `auto`: the bets as they are to be laid now (the plane's dials).
// ×2 (his 1 Jan): beside it on a machine where one press costs one sum, `two: { by: [to the right, up], w, h, can() }` in the look's `auto`: metres from AUTO in its own plane; the same button with ×2 on it, each click doubles the bet up to the most the machine takes (main.js; a look that keeps its own bet has `twice()`).
// BRZO (his 1 Jan): while a run of spins is on ×2 has nothing to do, so the same button then says BRZO (FAST) and puts the quick way on and off (core/show.js, FAST); lit: it is on. Kept in his browser like the number.
// WHAT HAS NO SPIN (scratch cards, coins): `next()` in the look's `auto` says what he would do now: null wait, 'none' nothing known yet (`ask: [[..], [..]]`, two lines in Serbian and in English, is then written on the button), { cost, go() } something that costs and counts, { go() } something that doesn't. go() gives what point() gives.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gloss } from '../games/shine-kit/stuff.js';
export const STEPS = [5, 10, 15, 20, 25, 50, 100], GAP = 0.35, HOLD = 0.16, START = 1.3, LAY = 0.7, LATE = 1.5;   // s between two spins; how long a lever is held down for him; START: s after his last click on it a run without a SPIN begins; LAY: s after the bets open; LATE: less than this to go: the next round
// what it counts, without a page (the check runs it). left: spins still to come; on: they run
// pick: the number he chose last, keep(n): where it is remembered
export function createAuto(pick = STEPS[0], keep = () => {}) {
  const A = {
    pick: STEPS.includes(pick) ? pick : STEPS[0], left: 0, on: false, gap: 0, up: 0, still: 0,
    step() { A.still = 0; if (A.on) { A.off(); return; } if (A.left) { A.pick = STEPS[(STEPS.indexOf(A.left) + 1) % STEPS.length]; keep(A.pick); } A.left = A.pick; },
    off() { A.left = 0; A.on = false; A.gap = A.up = 0; },
    played(cost) { if (!A.left && !A.on) return; A.on = true; if (cost > 0) A.left = Math.max(0, A.left - 1); },
    // every picture while he sits there: s: { idle: the machine waits, free: the next spin costs nothing, self: it makes its free spins itself, rich: the money reaches, gap } -> 'play' | 'poor' | null
    frame(dt, s) { if (!A.on) return null; if (!s.idle) { A.gap = 0; return null; } if (!s.free && A.left <= 0) { A.off(); return null; } if (s.free && s.self) return null; if ((A.gap += dt) < (s.gap ?? GAP)) return null; A.gap = 0; if (!s.free && !s.rich) { A.off(); return 'poor'; } return 'play'; },
  }; return A;
}
const heaps = (L) => { const M = new Map(); for (const { n, on } of L) { const k = JSON.stringify(on), h = M.get(k); if (h) h.n += n; else M.set(k, { n, on }); } return [...M.values()]; }, sumOf = (L) => L.reduce((a, b) => a + b.n, 0);
// A RUN WITHOUT A SPIN, over the same A. A table: a round is known by its number; what of his lies there is what is laid again the next time, so what he changes by hand holds. Nothing here is a clock or a dice.
export function createRun(A) {
  let L = null, laid = null, seen = null, gap = 0, sent = 0, note = '', noteT = 0; const say = (s, t) => { note = s; noteT = t; };
  const R = {
    get note() { return noteT > 0 ? note : ''; },   // ('poor' | 'none')
    click() { if (!A.left && !A.on) { L = laid = seen = null; gap = sent = 0; } noteT = 0; A.step(); },
    tick(dt) { noteT = Math.max(0, noteT - dt); A.still += dt; sent = Math.max(0, sent - dt); },
    // every picture at a table. s: { round, open: bets can be laid now, mine: his on the cloth for this round, last: his of the last round he played, gold } -> the bets to lay, or null
    round(s) {
      if (!A.left && !A.on) return null; if (s.mine.length) { L = heaps(s.mine); laid = seen = s.round; noteT = 0; if (A.still > START) A.on = true; if (A.left > 0) return null; }
      if (!s.open) { gap = 0; return null; } if (A.left <= 0) { A.off(); return null; } gap += s.dt; if (laid === s.round || A.still < (A.on ? 0 : START) || gap < LAY) return null;
      const B = L || (s.last && s.last.length ? heaps(s.last) : null); if (!B) { say('none', 0.3); return null; } if (sumOf(B) > s.gold) { A.off(); say('poor', 3); return null; }
      laid = s.round; A.on = true; return B.map((b) => ({ ...b }));
    },
    // the round is off; had: he had a bet in it. (He took all of his off again: that was his no)
    rolled(round, had) { if (!A.left && !A.on) return; if (had) A.played(1); else if (seen === round) A.off(); },
    // every picture at a thing that has next(). -> true: do it
    self(dt, q, gold) {
      if (!A.left && !A.on) return false; if (!A.on && A.still < START) return false; if (!q || sent) { gap = 0; return false; } if (q === 'none') { say('none', 0.3); return false; } if (q.cost && A.left <= 0) { A.off(); return false; }
      if ((gap += dt) < (q.gap ?? GAP)) return false; gap = 0; if (q.cost > gold) { A.off(); say('poor', 3); return false; } A.on = true; if (q.cost) sent = 2; return true;
    },
    counted() { sent = 0; },   // (the keeper has taken the money for one)
  }; return R;
}
const SKIN = { body: '#12206a', rim: '#f8ae28', face: '#0c0814', ink: '#ffe08a', on: '#ffb01a', metal: 0.5 };
export function autoButton(renderer, o) { // one draw: a plate in its rim, on it the word and the number
  const K = { ...SKIN, ...o.skin }, w = o.w, h = o.h, d = o.d ?? 0.09, c = document.createElement('canvas'); c.width = 384; c.height = Math.round(384 * h / w); const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const slab = (W, H, D, z, col) => { const r = Math.min(W, H) * 0.16, a = W / 2 - r, b = H / 2 - r, s = new THREE.Shape(); s.moveTo(-a - r, -b); s.lineTo(-a - r, b); s.quadraticCurveTo(-a - r, b + r, -a, b + r); s.lineTo(a, b + r); s.quadraticCurveTo(a + r, b + r, a + r, b); s.lineTo(a + r, -b); s.quadraticCurveTo(a + r, -b - r, a, -b - r); s.lineTo(-a, -b - r); s.quadraticCurveTo(-a - r, -b - r, -a - r, -b); const e = D * 0.22, g = new THREE.ExtrudeGeometry(s, { depth: D - e * 2, bevelEnabled: true, bevelSize: e, bevelOffset: -e, bevelThickness: e, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, z + e), n = g.attributes.position.count, k = new THREE.Color(col), C = new Float32Array(n * 3), U = new Float32Array(n * 2).fill(-1); for (let i = 0; i < n; i++) k.toArray(C, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); return g; };
  const m0 = Math.min(w, h) * 0.13, face = new THREE.PlaneGeometry(w - m0 * 2, h - m0 * 2).toNonIndexed().translate(0, 0, d + 0.006); face.setAttribute('color', new THREE.BufferAttribute(new Float32Array(face.attributes.position.count * 3).fill(1), 3));
  const g = mergeGeometries([slab(w, h, d * 0.62, 0, K.rim), slab(w - m0, h - m0, d * 0.5, d * 0.5, K.body), face]), U = { uLit: { value: 0 } }, m = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, metalness: K.metal, roughness: 0.32, envMap: gloss(renderer), envMapIntensity: 0.9 });
  m.onBeforeCompile = (s) => { s.uniforms.uLit = U.uLit; s.fragmentShader = 'uniform float uLit;\n' + s.fragmentShader.replace('#include <map_fragment>', 'bool isFace = vMapUv.x >= 0.; if (isFace) diffuseColor *= texture2D(map, vMapUv);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * (isFace ? .6 + uLit * .3 : .22 + uLit * .35);'); }; m.customProgramCacheKey = () => 'bay-auto';
  const mesh = new THREE.Mesh(g, m), box = new THREE.Box3(new THREE.Vector3(-w / 2, -h / 2, -0.02), new THREE.Vector3(w / 2, h / 2, d + 0.06)), R = new THREE.Ray(), I = new THREE.Matrix4(), V = new THREE.Vector3(), N = new THREE.Vector3(); mesh.name = 'auto'; const of = (v) => (typeof v === 'function' ? v() : v), turn = () => { mesh.rotation.set(o.rx || 0, of(o.ry) || 0, 0, 'YXZ'); N.set(0, 0, 1).applyEuler(mesh.rotation); }; turn();
  let said = '', over = false, down = 0, lit = 0, T = 0; const word = (s, y, size, col, tall = 1) => { let z = size;   // (tall: a long word on a narrow button may be drawn so many times higher than it is)
     x.font = `900 ${z}px "Arial Black", "Trebuchet MS", "DejaVu Sans", sans-serif`; const wide = x.measureText(s).width, max = c.width * 0.86; if (wide > max) { z *= max / wide; x.font = `900 ${z}px "Arial Black", "Trebuchet MS", "DejaVu Sans", sans-serif`; } x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = col; const k = Math.min(tall, size / z); x.save(); x.translate(c.width / 2, y + z * k * 0.36); x.scale(1, k); x.fillText(s, 0, 0); x.restore(); };
  const write = (n, on) => { if (o.word) { if (n + '|' + on === said) return; said = n + '|' + on; x.fillStyle = on ? K.on : K.face; x.fillRect(0, 0, c.width, c.height); word(n, c.height * 0.5, c.height * 0.72, on ? K.face : K.ink, 1.5); tex.needsUpdate = true; return; } const k = n + '|' + on; if (k === said) return; said = k; const H = c.height; x.fillStyle = on ? K.on : K.face; x.fillRect(0, 0, c.width, H); const ink = on ? K.face : K.ink; if (n === '') word('AUTO', H * 0.5, H * 0.46, ink); else if (Array.isArray(n)) { word(n[0], H * 0.28, H * 0.42, ink); word(n[1], H * 0.72, H * 0.42, ink); } else { word('AUTO', H * 0.19, H * 0.26, ink); word(String(n), H * 0.64, H * 0.66, ink); } tex.needsUpdate = true; }; write(o.word || '', false);
  return {
    mesh, get over() { return over; }, set over(v) { over = v; }, press() { down = 1; }, get text() { return said; },
    hit(ray) { if (!mesh.visible) return null; mesh.updateWorldMatrix(true, false); R.copy(ray.ray).applyMatrix4(I.copy(mesh.matrixWorld).invert()); return R.intersectBox(box, V) ? V.distanceTo(R.origin) : null; },
    frame(dt, A, mine, note = null, how = null) { T += dt; mesh.visible = !o.shown || !!o.shown(); if (!mesh.visible) return; const n = mine && (A.left || A.on) ? A.left : '', on = mine && A.on; const c = A.still % 3.6; if (mine && note && (n === '' || c > 1.4 && (c < 2.6 || !how))) write(note, on); else if (mine && how && n !== '' && !on && c > 2.4) write(how, on); else write(n, on); down *= Math.exp(-dt * 11); lit += ((mine && over ? 0.7 : on ? 0.25 + 0.15 * Math.sin(T * 5) : mine && n !== '' ? 0.3 : 0) - lit) * (1 - Math.exp(-dt * 12)); U.uLit.value = lit; if (typeof o.ry === 'function') turn(); mesh.position.set(...of(o.at)).addScaledVector(N, -down * d * 0.45); },
    // a button with a word of its own: can: it would do something now
    // (word: another one for now; on: it is lit, as AUTO while it runs)
    still(dt, can, word = o.word, on = false) { mesh.visible = !o.shown || !!o.shown(); if (!mesh.visible) return; write(word, on); down *= Math.exp(-dt * 11); lit += ((!can ? -1.3 : over ? 0.7 : 0) - lit) * (1 - Math.exp(-dt * 12)); U.uLit.value = lit; mesh.position.set(...of(o.at)).addScaledVector(N, -down * d * 0.45); },
    dispose() { mesh.removeFromParent(); g.dispose(); m.dispose(); tex.dispose(); },
  };
}
// the ×2 beside AUTO, from the same look
export function twiceButton(renderer, a) { const q = a.two, [x, y] = q.by, c = Math.cos(a.rx || 0), s = Math.sin(a.rx || 0), [X, Y, Z] = a.at; return autoButton(renderer, { at: [X + x, Y + y * c, Z + y * s], rx: a.rx, w: q.w ?? a.w, h: q.h ?? a.h, d: a.d, skin: a.skin, shown: a.shown, word: '×2' }); }
