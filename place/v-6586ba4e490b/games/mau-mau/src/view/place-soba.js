// THE ROOM (the room round, 20 Dec): an old Yugoslav flat's living room around the table, the second place beside the stadium.
// The face every place has (view/places.js, CONTRACT.md "Places"): { id, root, orient(a), update(dt, view), event(ev, view), ball(out),
// onMatch(fn), matchScore(), parts, dispose() }, plus what is the room's own: the slots (room/slots.js) it is made of.
//
// The room is built from SLOTS: every piece (the shell, the wall unit, the TV, the sofa, the seats, the lamps, the frame, the clock, the cat, the
// evening's mood) comes from a letter's folder (room/a|b|c/index.js, three builders' versions) or from the foundation's placeholder (room/placeholder.js).
// This file puts each piece at its place in the wall plan (room/slots.js PLAN, ROOM coordinates: x east, z south, y up), turns it into the room, joins
// the TV and the cat to the unit's spots, puts the real lights at the lamps' markers, and flips any slot live (flip(slot, letter)).
// THE REAL ROOM (the walls round, his "Real room"): the room is one room fixed to the even table, the same on every screen (slots.js REAL_YAW): seat 0
// faces the south wall (the TV) at every count and every other seat faces the wall across from its own seat. Only the lab's look buttons (`facing`)
// turn the view to another wall, for judging. (Until 21 Dec each screen turned the room so the TV was across, with a small turn per table size.)

import * as THREE from 'three';
import { obstacleBands, sightTable, seatTargets, seenFrom } from './room/sight.js';
import { separateCoplanar, dropSoups } from './room/overlap.js';
import { ROOM, PLAN, WALLS, SLOTS, SLOT_NAMES, FACING_YAW, REAL_YAW, PLACEHOLDER, LETTERS, MAX, TRI_BUDGET, FREE, DEFAULT_PICKS, slotOf, freeOf } from './room/slots.js';
import { loadLetters, buildSlot, hasSlot, availableFor, disposePiece, hasFree, buildFree } from './room/loader.js';
import { setSeatGeo } from './seat-kinds.js';
import { uncleTex, seasideTex } from './room/frame-art.js';
import { createDerby } from './room-tv.js';
import { grounds, life } from './room/life.js';
import { kindsOf, Q } from './mats.js';

const PI = Math.PI;
const SEAT_SLOTS = { kitchen: ['kitchen0', 'kitchen1', 'kitchen2'], stool: ['stool'], armchair: ['armchair'], garden: ['garden'] };
const _box = new THREE.Box3(), _v = new THREE.Vector3(), _m = new THREE.Matrix4();

// triangles in a piece (a group's meshes, or a geometry)
function trisOf(piece) {
  let t = 0;
  const g = (geo) => { if (geo) t += geo.index ? geo.index.count / 3 : (geo.attributes.position ? geo.attributes.position.count / 3 : 0); };
  if (!piece) return 0;
  if (piece.isBufferGeometry) { g(piece); return t; }
  if (piece.isObject3D) piece.traverse((o) => { if (o.isMesh) g(o.geometry); });
  return Math.round(t);
}
function sizeOf(piece) {
  if (!piece) return [0, 0, 0];
  if (piece.isBufferGeometry) { piece.computeBoundingBox(); const b = piece.boundingBox; return [b.max.x - b.min.x, b.max.z - b.min.z, b.max.y - b.min.y]; }
  _box.setFromObject(piece); if (_box.isEmpty()) return [0, 0, 0];
  return [_box.max.x - _box.min.x, _box.max.z - _box.min.z, _box.max.y - _box.min.y];
}

export function buildRoom(scene, opts = {}) {
  const look = opts.look || null;                               // look.js: setPlace(look), parts.pool
  const root = new THREE.Group(); root.name = 'soba'; scene.add(root);
  const S = {
    a: 0, facing: 'real', n: 0, T: 0, ready: false, catMood: 'sleep', catT: 0, catIdle: 40,
    want: {},                                                  // what he picked, slot -> letter (only what he chose)
    cur: {},                                                   // slot -> { letter, obj, holder, info }
    seatGeo: {},                                               // seat kind id -> its geometry (freed on a flip)
    listeners: [], changed: [], goals: [0, 0], err: null,
    updaters: [], tvPos: null, moodLights: null,
    pics: { S: null, N: null }, picMesh: { S: null, N: null }, frame2: null,   // the two frames' pictures (the walls round)
    free: {}, freeWant: {},                                    // the free things: key -> { obj, holder, on, spot, where }; his on/off
  };
  for (const [k, v] of Object.entries(opts.picks || {})) { if (freeOf(k)) S.freeWant[k] = v; else S.want[k] = v; }

  // ---------------------------------------------------------------------------------------------------------- placing
  // a piece standing against a wall (or on the floor / hanging at a height): its back touches the wall, a floor piece's lowest point stands on y = 0
  function onWall(piece, key) {
    const p = PLAN[key], w = WALLS[p.wall], h = new THREE.Group();
    h.rotation.y = w.yaw; const [x, z] = w.at(p.along); h.position.set(x, 0, z);
    piece.updateMatrixWorld(true); _box.setFromObject(piece);
    if (!_box.isEmpty()) { piece.position.z -= _box.min.z; if (p.floor) piece.position.y -= _box.min.y; }
    if (p.y != null) piece.position.y += p.y;
    if (p.y != null && !_box.isEmpty()) { const over = _box.max.y + p.y - (ROOM.h - 0.015); if (over > 0) { piece.position.y -= over; (S.lowered || (S.lowered = {}))[key] = +over.toFixed(3); } }   // a hung piece too tall for its spot comes down to stay under the ceiling
    h.add(piece); return h;
  }
  const meshMinY = (piece) => {   // the lowest vertex of a piece's meshes (not its sprites and halos: their boxes reach further than what is there)
    let mn = Infinity; piece.updateMatrixWorld(true);
    piece.traverse((o) => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const pos = o.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { _v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); if (_v.y < mn) mn = _v.y; } });
    return mn;
  };
  const holderAt = (piece, x, z, yaw, mode) => {   // mode 'floor': lowest point on the floor; 'top': highest point at the ceiling
    const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = yaw || 0;
    piece.updateMatrixWorld(true); _box.setFromObject(piece);
    if (!_box.isEmpty()) { if (mode === 'floor') piece.position.y -= _box.min.y; else if (mode === 'top') { let dy = ROOM.h - _box.max.y; const lo = PLAN.ceiling && PLAN.ceiling.lowest; if (lo != null) { const mn = meshMinY(piece); if (mn + dy < lo) dy = lo - mn; } piece.position.y += dy; } }   // (a cord longer than the ceiling allows goes up into it: the lamp's lowest rim stays over the line of sight)
    h.add(piece); return h;
  };

  S.root = root; S.ground = grounds(S);
  // ---------------------------------------------------------------------------------------------------------- the slots
  function letterFor(slot) {
    const w = S.want[slot];
    if (w && (w === PLACEHOLDER || hasSlot(w, slot))) return w;
    const d = DEFAULT_PICKS[slot]; if (d && hasSlot(d, slot)) return d;   // nothing chosen: his default pick
    for (const l of LETTERS) if (hasSlot(l, slot)) return l;   // ... else the first version that has it
    return PLACEHOLDER;
  }
  function unmount(slot) {
    const c = S.cur[slot]; if (!c) return;
    if (c.holder) { if (c.holder.parent) c.holder.parent.remove(c.holder); }
    if (c.obj) disposePiece(c.obj);
    if (c.extra) for (const e of c.extra) { if (e.parent) e.parent.remove(e); for (const w of ['S', 'N']) if (e === S.picMesh[w]) S.picMesh[w] = null; if (e === S.frame2Holder) { S.frame2 = null; S.frame2Holder = null; S.picMesh.N = null; } disposePiece(e); }
    delete S.cur[slot];
  }
  const record = (slot, letter, obj, holder, extra) => {
    kindsOf(obj, slot); for (const e of extra || []) kindsOf(e, slot);
    S.cur[slot] = { letter, obj, holder, extra, info: { tris: trisOf(obj), size: sizeOf(obj), letter } };
    const lim = MAX[slot] || null, info = S.cur[slot].info; info.warn = [];
    if (info.tris > (slot === 'shell' ? TRI_BUDGET.shell : TRI_BUDGET.piece)) info.warn.push(info.tris + ' triangles');
    if (lim && slotOf(slot) && info.size[0] > lim[0] * 1.05) info.warn.push('wider than ' + lim[0] + ' m');
    return S.cur[slot];
  };
  // two surfaces at the same depth fight for the pixel and flicker (his 20 Dec 23:39-23:43 "glitching", "flickering"): every piece the room builds is put through
  // overlap.js's separateCoplanar once, against itself and against what it stands on or hangs from (the shell; the TV and the cat: the unit), so the later surface sits
  // 1.2 mm over the earlier one. What it found is in the piece's info (`sep`), and `check.mjs places` finds the faults again on what the room really shows.
  const fixObj = (obj, against, name) => {   // (the walls round: the same pass on what is not a slot's own piece: frame 2, the doilies, the socks, the free things)
    if (globalThis.__MM_NOSEP || S.quick || !obj || !obj.isObject3D) return null;
    try { root.updateMatrixWorld(true); const ag = against.map((k) => (typeof k === 'string' ? S.cur[k] && S.cur[k].obj : k)).filter((o) => o && o.isObject3D); return separateCoplanar(root, obj, ag); }
    catch (e) { console.warn('[room] coplanar pass failed for ' + name, e); return null; }
  };
  const fix = (slot, against) => {
    if (globalThis.__MM_NOSEP || S.quick) return;   // (quick: the placeholders of the first second; tests only: the room as the builders drew it, to see the flicker the pass removes)
    const c = S.cur[slot]; if (!c || !c.obj || !c.obj.isObject3D) return;
    try { root.updateMatrixWorld(true); const ag = against.map((k) => S.cur[k] && S.cur[k].obj).filter((o) => o && o.isObject3D); c.info.sep = separateCoplanar(root, c.obj, ag); }
    catch (e) { console.warn('[room] coplanar pass failed for ' + slot, e); }
  };
  // where a marker of the unit stands, in the unit's HOLDER's frame (the TV and the cat are the holder's children, not part of the unit's own piece)
  const unitMarker = (name, dflt) => {
    const u = S.cur.wallunit; if (!u) return dflt.clone();
    const m = u.obj.getObjectByName(name); if (!m) return dflt.clone();
    u.holder.updateWorldMatrix(true, false); m.updateWorldMatrix(true, false);
    _m.copy(u.holder.matrixWorld).invert().multiply(m.matrixWorld);
    return _v.setFromMatrixPosition(_m).clone();
  };
  const markerPos = (obj, name) => { const m = obj && obj.getObjectByName(name); return m || null; };

  // a piece that is taller than the room the unit gives it is scaled down to fit (the lab mixes versions: any TV in any unit's niche, any cat on any top).
  // The room above a point: the unit's own meshes straight up (the niche's slab), or the ceiling.
  const _up = new THREE.Raycaster(), _o = new THREE.Vector3(), _dn = new THREE.Vector3(0, 1, 0);
  function roomAbove(unitObj, at, dxs, dzs) {
    let best = Infinity; if (!unitObj) return best;
    unitObj.updateWorldMatrix(true, true);
    for (const dx of dxs) for (const dz of dzs) {
      _o.copy(at); _o.x += dx; _o.z += dz; _up.set(_o, _dn); _up.far = 3;
      for (const h of _up.intersectObject(unitObj, true)) { const m = h.object.material; if (m && m.transparent && m.opacity < 0.5) continue; best = Math.min(best, h.distance); break; }
    }
    return best;
  }
  const heightAbove = (piece, y) => { _box.setFromObject(piece); return _box.isEmpty() ? 0 : _box.max.y - y; };
  function fitUnder(piece, y, avail, gap, more = 0) {   // scale the piece (about its origin) so it, and `more` (its stretch), stands under `avail` metres above `y`
    const h = heightAbove(piece, y) + more; if (h > 0 && avail < Infinity && h > avail - gap) piece.scale.multiplyScalar(Math.max(0.5, (avail - gap) / h));
    return piece.scale.x;
  }
  function mountShell(letter) {
    const g = buildSlot(letter, 'shell'); const h = new THREE.Group(); h.add(g); root.add(h); record('shell', letter, g, h);
    fix('shell', []); if (S.bulk) return;      // (the room's first building: every piece is still to come and is put against this shell as it is mounted)
    for (const k of ['wallunit', 'sofa', 'frame', 'clock']) fix(k, ['shell']);   // a new shell: every piece against it again
    for (const k of ['ceil', 'fl']) { const c = S.cur.lamps; if (c && c[k]) { try { root.updateMatrixWorld(true); separateCoplanar(root, c[k], [g]); } catch (e) { /* the lamp stands as built */ } } }
    for (const k of ['tv', 'cat']) fix(k, ['wallunit', 'shell']);
  }
  function mountUnit(letter) {
    const g = buildSlot(letter, 'wallunit'); const h = onWall(g, 'wallunit'); root.add(h); record('wallunit', letter, g, h); fix('wallunit', ['shell']); if (S.bulk) return;
    mountTv(S.cur.tv ? S.cur.tv.letter : letterFor('tv'));      // the TV and the cat stand on this unit's spots: put them again
    mountCat(S.cur.cat ? S.cur.cat.letter : letterFor('cat'));
  }
  function mountTv(letter) {
    unmountSlot('tv');
    const g = buildSlot(letter, 'tv'); const u = S.cur.wallunit;
    g.position.copy(unitMarker('tvSpot', new THREE.Vector3(0.25, 0.8, 0)));
    (u ? u.holder : root).add(g);
    if (u) { root.updateMatrixWorld(true); const at = new THREE.Vector3().setFromMatrixPosition(g.matrixWorld); at.y += 0.04; const up = roomAbove(u.obj, at, [-0.25, 0, 0.25], [-0.1, 0.05, 0.15]); S.tvFit = { avail: up, scale: fitUnder(g, at.y - 0.04, up + 0.04, 0.01) }; }   // the set fits the niche's height
    const sc = g.getObjectByName('screen'), tvScreen = sc && sc.userData && sc.userData.w ? makeScreen(sc) : null;
    S.tvScreen = tvScreen;
    if (tvScreen) { if (!S.derby) { S.derby = createDerby(); S.derby.onMatch((ev) => { if (ev.type === 'goal') { S.goals = ev.score.slice(); setCat('eye', 3.5); if (S.life) S.life.tell('goal', 1); } for (const f of S.listeners) { try { f(ev); } catch (e) { /* a listener's fault is not the room's */ } } }); } S.derby.draw(tvScreen.ctx, tvScreen.canvas.width, tvScreen.canvas.height, true); tvScreen.tex.needsUpdate = true; }
    // the screen's glow on the room: a cool light a little in front of the picture (it flashes on a goal)
    { const L = new THREE.PointLight(0x9fc4ff, 3.4, 3.6, 1.4); L.position.set(sc ? sc.position.x : 0, sc ? sc.position.y : 0.25, (sc ? sc.position.z : 0.25) + 0.35); g.add(L); S.tvLight = L; }
    record('tv', letter, g, null, tvScreen ? [tvScreen.mesh] : null); fix('tv', ['wallunit', 'shell']);
    S.tvPos = null;
  }
  function mountCat(letter) {
    unmountSlot('cat');
    const g = buildSlot(letter, 'cat'); const u = S.cur.wallunit;
    g.position.copy(unitMarker('catSpot', new THREE.Vector3(0.85, 2.3, 0)));
    (u ? u.holder : root).add(g);
    root.updateMatrixWorld(true); { const y0 = new THREE.Vector3().setFromMatrixPosition(g.matrixWorld).y; S.catFit = { y0, scale: fitUnder(g, y0, ROOM.h - 0.01 - y0, 0, 0.04) }; }   // a cat on a tall unit is scaled to stand under the ceiling (0.04: its stretch)
    record('cat', letter, g, null); fix('cat', ['wallunit', 'shell']);
    if (g.userData.setMood) g.userData.setMood('sleep');
  }
  function mountSofa(letter) { const g = buildSlot(letter, 'sofa'); const h = onWall(g, 'sofa'); root.add(h); record('sofa', letter, g, h); fix('sofa', ['shell']); }
  function mountLamps(letter) {
    const g = buildSlot(letter, 'lamps'), ceil = g.getObjectByName('ceiling'), fl = g.getObjectByName('floor'), tris0 = trisOf(g);
    const holders = [];
    if (ceil) { g.remove(ceil); const h = holderAt(ceil, PLAN.ceiling.at[0], PLAN.ceiling.at[1], 0, 'top'); root.add(h); holders.push(h); }
    if (fl) { g.remove(fl); const p = PLAN.floorlamp, h = holderAt(fl, p.at[0], p.at[1], p.yaw, 'floor'); root.add(h); holders.push(h);
      const fm = fl.getObjectByName('floorLight'); const L = new THREE.PointLight(0xffb36b, 5, 5, 1.3); if (fm) { L.position.set(0, 0, 0.45); fm.add(L); } else { L.position.set(0, 1.4, 0); fl.add(L); } S.floorLight = L; }   // a step out from the shade: a light this close to the wall blew its patch out
    S.ceilMarker = ceil ? ceil.getObjectByName('ceilingLight') || ceil : null;
    record('lamps', letter, g, null, holders); S.cur.lamps.ceil = ceil; S.cur.lamps.fl = fl; S.cur.lamps.info.tris = tris0;
    { const sh = S.cur.shell && S.cur.shell.obj; for (const o of [ceil, fl]) if (o && sh) { try { root.updateMatrixWorld(true); separateCoplanar(root, o, [sh]); } catch (e) { /* as built */ } } }
  }
  function mountPicture(slot, letter, key) {
    const g = buildSlot(letter, slot), h = onWall(g, key); root.add(h); record(slot, letter, g, h); fix(slot, ['shell']);
    if (slot === 'frame') {
      const pm = g.getObjectByName('picture'); if (pm) setFramePicture(pm, 'S');
      // the second frame (the walls round, his "picture here ... and its gonna hold different picture"): a second copy of the picked frame on the north
      // wall over the PC, holding its own pictures (S.pics.N)
      const g2 = buildSlot(letter, slot), h2 = onWall(g2, 'frame2'); root.add(h2); S.cur.frame.extra = (S.cur.frame.extra || []).concat([h2]); S.frame2 = g2; S.frame2Holder = h2;
      const pm2 = g2.getObjectByName('picture'); if (pm2) setFramePicture(pm2, 'N');
      fixObj(g2, ['shell'], 'frame2');
    }
    if (slot === 'clock') { S.hour = g.getObjectByName('hourHand'); S.minute = g.getObjectByName('minuteHand'); }
  }
  // ---- the walls round (21 Dec): the new pieces on their walls (room/slots.js PLAN), the doilies on the TV and the sofa, the socks on the radiator
  const ON_WALL = ['door', 'pc', 'slippers', 'scarves', 'plates', 'antlers', 'phone', 'calendar', 'stove'];
  function mountOnWall(slot, letter) { const g = buildSlot(letter, slot), h = onWall(g, slot); root.add(h); record(slot, letter, g, h); fix(slot, ['shell']); }
  // the room box of an object (ROOM coordinates: the room's own turn undone), from its meshes
  const _rt = new THREE.Box3(), _rm = new THREE.Matrix4(), _ri = new THREE.Matrix4();
  function roomBox(obj, out = new THREE.Box3()) {
    out.makeEmpty(); if (!obj) return out; obj.updateWorldMatrix(true, true); _ri.copy(root.matrixWorld).invert();
    obj.traverse((o) => { if (o.isMesh && o.geometry && o.visible !== false) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _rm.multiplyMatrices(_ri, o.matrixWorld); _rt.copy(o.geometry.boundingBox).applyMatrix4(_rm); out.union(_rt); } });
    return out;
  }
  S.roomBox = roomBox;
  // the highest surface of `obj` straight under a room point (x, z) (a ray from above), or null
  const _dr = new THREE.Raycaster(), _down = new THREE.Vector3(0, -1, 0), _p3 = new THREE.Vector3();
  function topAt(obj, x, z) {
    root.updateMatrixWorld(true); _p3.set(x, ROOM.h + 0.5, z).applyMatrix4(root.matrixWorld); _down.set(0, -1, 0); _dr.set(_p3, _down); _dr.far = ROOM.h + 1;
    for (const h of _dr.intersectObject(obj, true)) { const m = h.object.material; if (h.object.visible === false || (m && m.transparent && m.opacity < 0.5)) continue; return h.point.clone().applyMatrix4(_ri.copy(root.matrixWorld).invert()); }
    return null;
  }
  // the doily: copies of the picked one on the TV's top and on the sofa's back (each lies flat where a ray from above lands)
  function mountDoily(letter) {
    unmount('doily');
    const holders = [], made = [];
    const put = (obj, pts, yaw) => {
      if (!obj) return; let best = null;
      for (const [x, z] of pts) { const q = topAt(obj, x, z); if (q && (!best || q.y > best.y + 0.005)) best = q; }
      if (!best) return;
      const g = buildSlot(letter, 'doily'), h = new THREE.Group(); h.position.copy(best); h.rotation.y = yaw; g.position.y += 0.001; h.add(g); root.add(h); holders.push(h); made.push(g); fixObj(g, [obj, 'shell'], 'doily');
    };
    const tv = S.cur.tv && S.cur.tv.obj; if (tv) { const b = roomBox(tv); const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2; put(tv, [[cx, cz], [cx - 0.05, cz], [cx + 0.05, cz], [cx, cz - 0.05]], WALLS.S.yaw); }
    const so = S.cur.sofa && S.cur.sofa.obj; if (so) { const b = roomBox(so), cz = (b.min.z + b.max.z) / 2, pts = []; for (let x = b.min.x + 0.03; x < b.min.x + 0.4; x += 0.03) pts.push([x, cz]); put(so, pts, WALLS.W.yaw); }
    if (!made.length) { S.cur.doily = { letter, obj: null, holder: null, extra: [], info: { tris: 0, size: [0, 0, 0], letter, warn: [] } }; return; }
    record('doily', letter, made[0], null, holders); S.cur.doily.copies = made;
  }
  // the socks: on the picked shell's `radiatorTop` (the middle of its radiator's top front edge), else the plan's spot (the placeholder radiator's)
  function mountSocks(letter) {
    unmount('socks');
    const g = buildSlot(letter, 'socks'), h = new THREE.Group(), sh = S.cur.shell && S.cur.shell.obj, mk = sh && sh.getObjectByName('radiatorTop');
    if (mk) { root.updateMatrixWorld(true); mk.updateWorldMatrix(true, false); const q = new THREE.Vector3().setFromMatrixPosition(mk.matrixWorld).applyMatrix4(_ri.copy(root.matrixWorld).invert()); h.position.copy(q); S.socksAt = 'radiatorTop'; }
    else { const p = PLAN.socks; h.position.set(ROOM.w / 2 - p.inset, p.y, p.along); S.socksAt = 'plan'; }
    h.rotation.y = WALLS.E.yaw; h.add(g); root.add(h); record('socks', letter, g, h); fix('socks', ['shell']);
  }
  // ---- the free things (each builder's two, outside the picker; the lab turns each on or off): at the builder's proposed spot when it fits there,
  // else where the walls are still emptiest (the four walls end up about even)
  const CORNERS = { NE: [1, -1], NW: [-1, -1], SE: [1, 1], SW: [-1, 1] };
  const WALL_ALIAS = { n: 'N', north: 'N', s: 'S', south: 'S', e: 'E', east: 'E', w: 'W', west: 'W' };
  // places nothing may stand: the door and the way in, the window and the radiator, the hanging rug
  const KEEP_CLEAR = [
    new THREE.Box3(new THREE.Vector3(-2.32, 0, -3.1), new THREE.Vector3(-1.45, 2.4, -2.15)),  // in front of the door's leaf (it swings in)
    new THREE.Box3(new THREE.Vector3(2.4, 0, -1.0), new THREE.Vector3(3.1, 2.4, 1.0)),       // the window, the radiator, the curtains
    new THREE.Box3(new THREE.Vector3(-3.1, 0.9, -1.05), new THREE.Vector3(-2.85, 2.45, 1.05)),  // the hanging rug over the sofa
  ];
  const TABLE_CLEAR = 1.95;     // no corner of a free thing's footprint nearer the middle than this (the people and their chairs)
  function occupied(skip) {
    const out = KEEP_CLEAR.slice();
    for (const [k, c] of Object.entries(S.cur)) {
      if (k === 'shell' || k === 'mood' || !c || SEAT_SLOTS[k]) continue;
      for (const o of [c.holder, ...(c.extra || [])]) if (o && o.isObject3D && o.parent === root) { const b = roomBox(o); if (!b.isEmpty()) out.push(b); }
      if (k === 'tv' || k === 'cat') { const b = roomBox(c.obj); if (!b.isEmpty()) out.push(b); }
    }
    for (const [k, f] of Object.entries(S.free)) if (k !== skip && f.holder && f.on && f.spot) { const b = roomBox(f.holder); if (!b.isEmpty()) out.push(b); }
    return out;
  }
  const overlap = (o, b) => Math.min(o.max.x, b.max.x) - Math.max(o.min.x, b.min.x) > 0.02 && Math.min(o.max.y, b.max.y) - Math.max(o.min.y, b.min.y) > 0.02 && Math.min(o.max.z, b.max.z) - Math.max(o.min.z, b.min.z) > 0.02;
  function fits(b, occ) {
    if (b.isEmpty() || b.min.x < -ROOM.w / 2 - 0.02 || b.max.x > ROOM.w / 2 + 0.02 || b.min.z < -ROOM.d / 2 - 0.02 || b.max.z > ROOM.d / 2 + 0.02 || b.max.y > ROOM.h - 0.01 || b.min.y < -0.01) return false;
    // the footprint's nearest point to the middle
    const nx = Math.max(b.min.x, Math.min(0, b.max.x)), nz = Math.max(b.min.z, Math.min(0, b.max.z));
    if (Math.hypot(nx, nz) < TABLE_CLEAR) return false;
    return !occ.some((o) => overlap(o, b));
  }
  // put a free thing's holder at a spot: { wall, along, y } (y: the back's centre for a wall thing; none: on the floor) or { corner }
  function setSpot(f, spot) {
    const h = f.holder, g = f.obj; g.position.set(0, 0, 0); h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); h.updateMatrixWorld(true);
    g.updateMatrixWorld(true); _box.setFromObject(g); const b0 = _box.clone();
    if (spot.corner) { const [sx, sz] = CORNERS[spot.corner], r = Math.max(b0.max.x - b0.min.x, b0.max.z - b0.min.z) * 0.5 + 0.04; h.rotation.y = Math.atan2(-sx, -sz); h.position.set(sx * (ROOM.w / 2 - r), 0, sz * (ROOM.d / 2 - r)); g.position.y = -b0.min.y; g.position.x = -(b0.min.x + b0.max.x) / 2; g.position.z = -(b0.min.z + b0.max.z) / 2; }
    else { const w = WALLS[spot.wall], [x, z] = w.at(spot.along); h.rotation.y = w.yaw; h.position.set(x, 0, z); g.position.z = -b0.min.z; g.position.y = spot.y != null ? spot.y : -b0.min.y; }
    f.spot = spot; h.updateMatrixWorld(true);
  }
  function placeFree(key, onlyProposal = false) {
    const f = S.free[key]; if (!f || !f.obj) return false;
    f.spot = null; const occ = occupied(key), pr = (f.obj.userData && f.obj.userData.proposal) || {};
    const want = String(pr.wall || '').trim(), corner = CORNERS[want.toUpperCase()] ? want.toUpperCase() : null, wall = WALL_ALIAS[want.toLowerCase()] || null;
    const ok = (spot) => { setSpot(f, spot); return fits(roomBox(f.holder), occ); };
    const y = pr.y != null && isFinite(+pr.y) ? +pr.y : undefined;
    if (corner && ok({ corner })) { f.where = 'proposal'; return true; }
    if (wall && isFinite(+pr.along) && ok({ wall, along: +pr.along, y })) { f.where = 'proposal'; return true; }
    if (onlyProposal) { f.spot = null; return false; }
    // ... else slid along its own wall, the nearest free spot within a metre (it stays where its builder meant it, near enough)
    if (wall && isFinite(+pr.along)) for (let d = 0.1; d <= 1.0001; d += 0.1) for (const sg of [1, -1]) { const al = +pr.along + sg * d; if (Math.abs(al) <= 2.95 && ok({ wall, along: +al.toFixed(2), y })) { f.where = 'slid'; return; } }
    // the emptiest wall first (the fewest pieces standing against it), then along it the spot furthest from what is there
    const near = (b, w) => (w === 'N' ? b.min.z < -ROOM.d / 2 + 1 : w === 'S' ? b.max.z > ROOM.d / 2 - 1 : w === 'W' ? b.min.x < -ROOM.w / 2 + 1 : b.max.x > ROOM.w / 2 - 1);
    const walls = ['N', 'S', 'E', 'W'].map((w) => [w, occ.filter((b) => near(b, w)).length]).sort((p, q) => p[1] - q[1]);
    for (const [w] of walls) {
      let best = null, bs = -1;
      for (let al = -2.5; al <= 2.5001; al += 0.1) { if (!ok({ wall: w, along: al, y })) continue; const c = roomBox(f.holder).getCenter(new THREE.Vector3()); let d = 9; for (const o of occ) if (near(o, w)) d = Math.min(d, o.distanceToPoint(c)); if (d > bs) { bs = d; best = al; } }
      if (best != null) { setSpot(f, { wall: w, along: +best.toFixed(2), y }); f.where = 'emptiest'; return; }
    }
    for (const c of Object.keys(CORNERS)) if (ok({ corner: c })) { f.where = 'emptiest'; return; }
    setSpot(f, { corner: 'NE' }); f.where = 'forced';
  }
  function unmountFree(key) { const f = S.free[key]; if (!f) return; if (f.holder && f.holder.parent) f.holder.parent.remove(f.holder); if (f.obj) disposePiece(f.obj); f.obj = null; f.holder = null; f.spot = null; }
  function mountFree(key, later = false) {
    const f = S.free[key] || (S.free[key] = { on: true }); unmountFree(key);
    f.on = S.freeWant[key] !== 'off';
    if (!hasFree(key)) return;
    const g = buildFree(key); if (!g) return;
    const h = new THREE.Group(); h.add(g); root.add(h); f.obj = g; f.holder = h; h.visible = f.on;
    f.info = { tris: trisOf(g), size: sizeOf(g), warn: [] }; const lim = MAX.free;
    if (f.info.tris > TRI_BUDGET.piece) f.info.warn.push(f.info.tris + ' triangles');
    if (f.info.size[0] > lim[0] * 1.05 || f.info.size[1] > lim[1] * 1.05 || f.info.size[2] > lim[2] * 1.05) f.info.warn.push('bigger than ' + lim.join(' x ') + ' m');
    f.name = (g.userData.proposal && g.userData.proposal.name) || key;
    f.info.sep = fixObj(g, [], key);                 // (within itself here; against the wall once it stands at its spot: placeFree)
    if (f.on && !later) placeFree(key);
  }
  // every builder's proposal first, then the ones whose spot was taken (so one thing moved never pushes another off its own proposed spot)
  function placeFrees() {
    const on = FREE.filter((f) => S.free[f.key] && S.free[f.key].obj && S.free[f.key].on).map((f) => f.key);
    for (const k of on) S.free[k].spot = null;
    const left = on.filter((k) => !placeFree(k, true)); for (const k of left) placeFree(k);
    for (const k of on) { const f = S.free[k]; if (f.obj && f.spot) fixObj(f.obj, ['shell'], k); }   // (a free thing's back against the wall it stands at)
  }
  function setFree(key, on) {
    if (!freeOf(key)) return false; const f = S.free[key] || (S.free[key] = { on: true });
    S.freeWant[key] = on ? 'on' : 'off'; f.on = !!on;
    if (f.holder) { f.holder.visible = f.on; if (f.on) placeFree(key); if (S.ready) S.ground.build(); }
    for (const fn of S.changed) fn('free', key);
    if (opts.onPicks) opts.onPicks({ ...S.want, ...S.freeWant });
    return true;
  }
  // the table's cloth: not a thing in the room but what the table wears. The piece is `{ dress(group, ctx), tris }`; the view (index.js) dresses the table with it
  // (`clothMaker()`), now and on every flip ('cloth' change). The look stays inside the table's own sizes: the top at TABLE_Y + 0.002, the radius, the drop.
  function mountCloth(letter) {
    const piece = buildSlot(letter, 'cloth'); S.cloth = piece;
    S.cur.cloth = { letter, obj: null, holder: null, info: { tris: piece && piece.tris || 0, size: [0, 0, 0], letter, warn: [] } };
    for (const fn of S.changed) fn('cloth');
  }
  function mountMood(letter) {
    const r = buildSlot(letter, 'mood'); const look0 = r && r.look ? r.look : null;
    if (S.moodLights) { root.remove(S.moodLights); S.moodLights = null; }
    if (r && r.lights && r.lights.isObject3D) { let n = 0; r.lights.traverse((o) => { if (!o.isLight) return; if (/tv|floor/i.test(o.name) || ++n > 2) { o.visible = false; o.intensity = 0; } });   // (the looks round: the TV and the floor lamp have their own lights below, once: every light costs every pixel)
    root.add(r.lights); S.moodLights = r.lights; }
    if (look && look0) look.setPlace(look0);
    S.cur.mood = { letter, obj: null, holder: null, info: { tris: 0, size: [0, 0, 0], letter, warn: [] } }; S.moodSpec = look0;
  }
  function mountSeats(slot, letter) {
    const kinds = SEAT_SLOTS[slot];
    for (const id of kinds) { const old = S.seatGeo[id]; const g = buildSlot(letter, slot, { variant: kinds.length > 1 ? kinds.indexOf(id) : 0 }); S.seatGeo[id] = g; setSeatGeo(id, g); if (old && old !== g) old.dispose(); }
    S.cur[slot] = { letter, obj: S.seatGeo[kinds[0]], holder: null, info: { tris: trisOf(S.seatGeo[kinds[0]]), size: sizeOf(S.seatGeo[kinds[0]]), letter, warn: [] } };
    const info = S.cur[slot].info, lim = MAX[slot]; if (info.tris > TRI_BUDGET.piece) info.warn.push(info.tris + ' triangles'); if (lim && info.size[0] > lim[0] * 1.05) info.warn.push('wider than ' + lim[0] + ' m');
    for (const fn of S.changed) fn('seats', slot);
  }
  function unmountSlot(slot) { if (slot === 'tv') { S.tvScreen = null; S.tvLight = null; } if (S.cur[slot]) { const c = S.cur[slot]; if (c.obj && c.obj.parent) c.obj.parent.remove(c.obj); unmount(slot); } }

  function mount(slot, letter) {
    if (SEAT_SLOTS[slot]) return mountSeats(slot, letter);
    switch (slot) {
      case 'shell': unmount('shell'); return mountShell(letter);
      case 'wallunit': unmountSlot('wallunit'); return mountUnit(letter);
      case 'tv': return mountTv(letter);
      case 'cat': return mountCat(letter);
      case 'sofa': unmount('sofa'); return mountSofa(letter);
      case 'lamps': unmount('lamps'); return mountLamps(letter);
      case 'frame': unmount('frame'); return mountPicture('frame', letter, 'frame');
      case 'clock': unmount('clock'); return mountPicture('clock', letter, 'clock');
      case 'cloth': return mountCloth(letter);
      case 'mood': return mountMood(letter);
      case 'doily': return mountDoily(letter);
      case 'socks': return mountSocks(letter);
      default: if (ON_WALL.includes(slot)) { unmount(slot); return mountOnWall(slot, letter); } return null;
    }
  }

  // ---------------------------------------------------------------------------------------------------------- the TV's screen and the frame's picture
  // a plane at the `screen` marker (w x h from its userData), facing +z, showing a canvas the room draws (the derby: room/tv.js, later)
  function makeScreen(marker) {
    const w = marker.userData.w, h = marker.userData.h, cw = 320, ch = Math.max(64, Math.round(cw * h / w));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false }));
    marker.add(mesh);
    const api = { mesh, canvas: c, tex, w, h, ctx: c.getContext('2d'), marker };
    return api;
  }
  // the frame's picture: the invented portrait (null) or a JPEG data URL; shown cover-fitted into the version's picture opening (it keeps its own
  // proportions and the opening crops it). The picture outlives a flip of the frame slot (S.pic), so a new frame holds the same picture.
  function fitCover(tex, ta, pa) {
    tex.repeat.set(1, 1); tex.offset.set(0, 0);
    if (ta > pa) { tex.repeat.x = pa / ta; tex.offset.x = (1 - tex.repeat.x) / 2; } else { tex.repeat.y = ta / pa; tex.offset.y = (1 - tex.repeat.y) / 2; }
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  // two frames (the walls round): 'S' on the south wall (today's list, the invented uncle by default) and 'N' over the PC (its own list, the invented
  // seaside photo by default). S.pics[w]: null = that frame's own default, else a JPEG data URL.
  const isDefault = (t) => !!t && (t === S.uncle || t === S.seaside);
  function showPicture(w, tex, pw, ph) {
    const m = S.picMesh[w]; if (!m) { if (!isDefault(tex)) tex.dispose(); return; }
    const p = m.geometry.parameters, old = m.material.map; fitCover(tex, pw / ph, p.width / p.height);
    m.material.map = tex; m.material.needsUpdate = true; if (old && old !== tex && !isDefault(old)) old.dispose();
  }
  function applyPicture(w) {
    if (w == null) { applyPicture('S'); applyPicture('N'); return; }
    const src = S.pics[w]; if (!S.picMesh[w]) return;
    if (!src) { if (w === 'S') { if (!S.uncle) S.uncle = uncleTex(); showPicture(w, S.uncle, 256, 320); } else { if (!S.seaside) S.seaside = seasideTex(); showPicture(w, S.seaside, 256, 320); } return; }
    if (typeof Image === 'undefined') return;                  // (headless: no picture decoding)
    const im = new Image(); im.onload = () => { if (S.pics[w] !== src || !S.picMesh[w]) return; const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; showPicture(w, t, im.naturalWidth || im.width, im.naturalHeight || im.height); };
    im.src = src;
  }
  function setFramePicture(marker, w) {
    const pw = marker.userData.w || 0.3, ph = marker.userData.h || 0.4;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: null, toneMapped: false, fog: false }));
    mesh.material.color.setScalar(0.82);          // a printed photo in lamplight, not a lamp
    marker.add(mesh); if (w === 'S' && S.cur.frame) S.cur.frame.extra = [mesh];
    S.picMesh[w] = mesh; applyPicture(w);
  }
  const _ray = new THREE.Raycaster();
  // which frame (if any) a screen point is over: 'S', 'N' or null
  const overFrame = (ndc, camera) => {
    if (!camera) return null; root.updateMatrixWorld(true); _ray.setFromCamera(ndc, camera);
    const f = S.cur.frame && S.cur.frame.obj, f2 = S.frame2; let best = null, bd = Infinity;
    for (const [w, o] of [['S', f], ['N', f2]]) { if (!o) continue; const h = _ray.intersectObject(o, true)[0]; if (h && h.distance < bd) { bd = h.distance; best = w; } }
    return best;
  };

  // ---------------------------------------------------------------------------------------------------------- flipping
  function flip(slot, letter) {
    if (!slotOf(slot)) return false;
    if (letter !== PLACEHOLDER && !hasSlot(letter, slot)) return false;
    S.want[slot] = letter; mount(slot, letter); after(slot);
    root.updateMatrixWorld(true);
    for (const fn of S.changed) fn('flip', slot);
    if (opts.onPicks) opts.onPicks({ ...S.want });
    return true;
  }
  // what stands on another piece follows it: the doilies on the TV and the sofa, the socks on the shell's radiator; the free things keep clear of all
  function after(...slots) {
    if (slots.some((k) => ['tv', 'wallunit', 'sofa'].includes(k)) && S.cur.doily) mount('doily', S.cur.doily.letter);
    if (slots.includes('shell') && S.cur.socks) mount('socks', S.cur.socks.letter);
    if (S.ready) { placeFrees(); S.ground.build(); }
  }
  const LATE = ['tv', 'cat', 'doily', 'socks'];    // (these stand on other pieces: put after them)
  function mountAll() {
    for (const s of SLOTS) { if (LATE.includes(s.name)) continue; mount(s.name, letterFor(s.name)); }
    root.updateMatrixWorld(true);
  }

  // ---------------------------------------------------------------------------------------------------------- what must be seen
  // From every seat at every count the high things on the wall it faces are seen whole over the heads (room/sight.js, check.mjs places): their sample
  // points in ROOM coordinates.
  const _tb = new THREE.Box3();
  const roomPts = (obj, kind) => {   // sample points of a piece in ROOM coordinates: a marker's face (w x h, 5 x 3 or 3 x 3), or the dial of a clock (its middle and two rings)
    root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), pts = [];
    if (kind === 'marker') {
      const w = obj.userData.w, h = obj.userData.h, nx = obj.userData.nx || 5, ny = obj.userData.ny || 3; obj.updateWorldMatrix(true, false);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = new THREE.Vector3((i / (nx - 1) - 0.5) * w, (j / (ny - 1) - 0.5) * h, 0).applyMatrix4(obj.matrixWorld).applyMatrix4(inv); pts.push([q.x, q.y, q.z]); }
    } else {
      // the clock's face is the dial round its hands' pivot (the pendulum and the case hang below and round it): the middle, a ring half way and a ring at the edge
      const hh = obj.getObjectByName('hourHand'), mh = obj.getObjectByName('minuteHand'); obj.updateWorldMatrix(true, true);
      if (!hh) { _tb.setFromObject(obj); if (_tb.isEmpty()) return pts; const q = _tb.getCenter(new THREE.Vector3()).applyMatrix4(inv); pts.push([q.x, q.y, q.z]); return pts; }
      let r = 0.1; if (mh) { _tb.setFromObject(mh); r = Math.min(0.12, Math.max(0.05, (_tb.max.y - _tb.min.y) * 0.95)); }
      const c = new THREE.Vector3().setFromMatrixPosition(hh.matrixWorld), ex = new THREE.Vector3().setFromMatrixColumn(obj.matrixWorld, 0).normalize(), ey = new THREE.Vector3().setFromMatrixColumn(obj.matrixWorld, 1).normalize();
      const push = (q) => { q.applyMatrix4(inv); pts.push([q.x, q.y, q.z]); };
      push(c.clone());
      for (const rr of [r / 2, r]) for (let k = 0; k < 8; k++) push(c.clone().addScaledVector(ex, rr * Math.cos(k * Math.PI / 4)).addScaledVector(ey, rr * Math.sin(k * Math.PI / 4)));
    }
    return pts;
  };
  // a wall piece's face: 5 x 3 points over its box, 10% in from the edges, half way into its depth (the antlers' tips and the plates' rims included),
  // in the piece's own frame (its holder's: the wall's turn), so a piece hung square to its wall is sampled square
  const _ib = new THREE.Box3(), _hm = new THREE.Matrix4();
  function facePts(holder, piece) {
    const pts = []; if (!holder || !piece) return pts; root.updateMatrixWorld(true); holder.updateMatrixWorld(true);
    const hinv = new THREE.Matrix4().copy(holder.matrixWorld).invert(); _ib.makeEmpty();
    piece.traverse((o) => { if (o.isMesh && o.geometry && o.visible !== false) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _hm.multiplyMatrices(hinv, o.matrixWorld); _rt.copy(o.geometry.boundingBox).applyMatrix4(_hm); _ib.union(_rt); } });
    if (_ib.isEmpty()) return pts;
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), w = _ib.max.x - _ib.min.x, h = _ib.max.y - _ib.min.y, z = (_ib.min.z + _ib.max.z) / 2 + (_ib.max.z - _ib.min.z) * 0.25;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const q = new THREE.Vector3(_ib.min.x + w * (0.1 + 0.8 * i / 4), _ib.min.y + h * (0.1 + 0.8 * j / 2), z).applyMatrix4(holder.matrixWorld).applyMatrix4(inv); pts.push([q.x, q.y, q.z]); }
    return pts;
  }
  // every high thing there is (slots.js HIGH): the TV's picture, both frames' pictures, the clock's dial, the plates, the antlers, the calendar, the scarves
  function targets() {
    const out = [], tv = S.tvScreen && S.tvScreen.marker, fr = S.cur.frame && S.cur.frame.obj.getObjectByName('picture'), fr2 = S.frame2 && S.frame2.getObjectByName('picture'), ck = S.cur.clock && S.cur.clock.obj;
    if (tv) out.push({ name: 'tv', pts: roomPts(tv, 'marker') });
    if (fr && fr.userData.w) out.push({ name: 'frame', pts: roomPts(fr, 'marker') });
    if (fr2 && fr2.userData.w) out.push({ name: 'frame2', pts: roomPts(fr2, 'marker') });
    if (ck) out.push({ name: 'clock', pts: roomPts(ck, 'dial') });
    for (const k of ['plates', 'antlers', 'calendar', 'scarves']) { const c = S.cur[k]; if (c && c.holder) out.push({ name: k, pts: facePts(c.holder, c.obj) }); }
    return out;
  }
  // the object each target is drawn by (the real-mesh check leaves it out of what can hide it)
  S.targetObj = (name) => (name === 'frame2' ? S.frame2Holder : name === 'tv' ? S.cur.tv && S.cur.tv.obj : S.cur[name] && (S.cur[name].holder || S.cur[name].obj));
  // the ceiling lamp hangs over the table, on the line of sight to the far wall: its shade counts as an obstacle (as wide, band by band, as its mesh reaches)
  const _lv = new THREE.Vector3();
  function lampObstacles() {
    const c = S.cur.lamps && S.cur.lamps.ceil; if (!c) return [];
    root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), pts = [];
    c.traverse((o) => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || o.visible === false) return;
      const pos = o.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / 400)); o.updateWorldMatrix(true, false);
      for (let i = 0; i < pos.count; i += step) { _lv.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); pts.push([_lv.x, _lv.y, _lv.z]); } });
    return obstacleBands(pts, 0.04, 0.01);
  }
  S.obstacles = lampObstacles;
  // what seat `you` of `n` sees of its targets (the model: the people as measured cylinders, the lamp band by band), and the whole table of seats and counts
  S.sightFor = (n, you = 0) => { const ex = lampObstacles(), shares = {}; for (const t of seatTargets(you, n, targets())) shares[t.name] = +seenFrom(you, n, t, ex).toFixed(2); return { shares }; };
  S.sightTable = () => sightTable(targets, lampObstacles());
  S.targets = targets;
  // the real room's yaw (the same on every screen), or a look button's wall across the table (the lab)
  const yawNow = () => (S.facing === 'real' || FACING_YAW[S.facing] == null ? REAL_YAW : S.a + FACING_YAW[S.facing]);
  function applyYaw() { root.rotation.y = yawNow(); root.updateMatrixWorld(true); }

  // ---------------------------------------------------------------------------------------------------------- the cat's moods
  // asleep on the wall unit; a goal on the TV or a row at the table opens an eye, a won round stretches it, and now and then it stretches anyway
  function setCat(m, secs) {
    const c = S.cur.cat && S.cur.cat.obj; if (!c || !c.userData || !c.userData.setMood) return;
    if ((S.catMood === 'stretch' || S.catMood === 'walk' || S.catMood === 'startle') && S.catT > 0.5 && (m === 'eye' || (m === 'startle' && S.catMood !== 'stretch'))) return;   // a stretch is not cut short by a look
    try { c.userData.setMood(m); } catch { /* a version's fault is not the room's */ }
    S.catMood = m; S.catT = m === 'sleep' ? 0 : secs || 3; S.catIdle = 35 + Math.random() * 55;
  }
  function roomEvent(ev) {
    switch (ev.type) {
      case 'win': setCat('stretch', 5); S.ground.party = 6; S.life.tell('win', 1); break;
      case 'accuse': case 'lastcard': case 'bounce': case 'taunt': case 'acesteal': setCat('eye', 2.5); break;
      case 'play': if (ev.stack >= 3 || (ev.kind === 'seven' && ev.stack >= 2)) setCat('eye', 3); break;
      default: break;
    }
  }
  // KVALITET crossing into NIZAK or out of it: the pieces with a lighter version of themselves are built again, one every few frames so the game never stops
  let wasLow = Q.low; const redo = [];
  const offQ = Q.onChange((q) => { if (q.low === wasLow) return; wasLow = q.low; redo.length = 0; redo.push('kitchen', 'stool', 'armchair', 'garden', 'shell', 'wallunit', 'sofa', 'frame', 'clock', 'door', 'pc', 'stove', 'phone', 'plates', 'antlers', 'scarves', 'slippers', ...FREE.map((f) => f.key), 'end'); });
  let redoT = 0;
  function redoStep(dt) { if (!redo.length || !S.ready) return; redoT -= dt; if (redoT > 0) return; redoT = 0.12; const k = redo.shift(); if (k === 'end') { after('shell', 'wallunit', 'sofa'); root.updateMatrixWorld(true); dropSoups(); } else if (freeOf(k)) mountFree(k); else if (S.cur[k]) mount(k, S.cur[k].letter); }
  S.offQ = offQ; S.redo = redo;
  S.life = life(S, { setCat, grounds: S.ground });
  function catTick(dt) {
    if (!S.cur.cat) return;
    if (S.catT > 0) { S.catT -= dt; if (S.catT <= 0) { S.catT = 0; setCat('sleep'); } }
    else { S.catIdle -= dt; if (S.catIdle <= 0) { const c = S.cur.cat.obj.userData; if (c.walkTime && Math.random() < 0.6) setCat('walk', c.walkTime); else setCat('stretch', 3); } }
  }

  // ---------------------------------------------------------------------------------------------------------- per frame
  const _pw = new THREE.Vector3();
  function update(dt, view) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    S.T += dt;
    const n = view && view.n ? view.n : S.n;
    if (n && n !== S.n) { S.n = n; applyYaw(); }
    // the clock
    if (S.hour || S.minute) { const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60; if (S.hour) S.hour.rotation.z = -((d.getHours() % 12) + m / 60) / 12 * PI * 2; if (S.minute) S.minute.rotation.z = -m / 60 * PI * 2; }
    // the ceiling lamp's light is the table's warm pool (look.js's `pool`), put where the lamp's marker is
    if (look && S.ceilMarker) { S.ceilMarker.getWorldPosition(_pw); const pool = look.parts.pool; pool.position.set(_pw.x, _pw.y, _pw.z); }
    if (S.derby) { S.derby.update(dt); if (S.tvScreen && S.derby.draw(S.tvScreen.ctx, S.tvScreen.canvas.width, S.tvScreen.canvas.height)) S.tvScreen.tex.needsUpdate = true; if (S.tvLight) S.tvLight.intensity = 3.4 + 0.5 * Math.sin(S.T * 9.3) * Math.sin(S.T * 3.1) + S.derby.flash * 3.5; }
    if (S.moodLights && S.moodLights.userData && S.moodLights.userData.update) S.moodLights.userData.update(dt);   // C's TV light flicker lives here
    catTick(dt); redoStep(dt); S.life.update(dt, view); S.ground.update(dt);
    for (const c of Object.values(S.cur)) { const o = c.obj; if (o && o.isObject3D && o.userData && o.userData.update) o.userData.update(dt); }
    for (const k in S.free) { const f = S.free[k], o = f.on && f.obj; if (o && o.userData.update) o.userData.update(dt); }   // (until 22 Dec nobody called these: the tree's bulbs, the dog's breath and the fish stood still)
    if (S.cur.lamps) for (const k of ['ceil', 'fl']) { const o = S.cur.lamps[k]; if (o && o.userData && o.userData.update) o.userData.update(dt); }
    if (t0) S.cost = performance.now() - t0;
  }

  // ---------------------------------------------------------------------------------------------------------- the face
  const face = {
    id: 'soba', root,
    orient(a) { S.a = a; applyYaw(); },
    ball(out) { const t = S.cur.tv && S.cur.tv.obj; if (t) { t.updateWorldMatrix(true, false); return out.setFromMatrixPosition(t.matrixWorld).add(_v.set(0, 0.25, 0)); } return out.set(0, 1, -3); },
    update, event(ev, view) { if (ev) roomEvent(ev); },
    onMatch(fn) { S.listeners.push(fn); return () => { const i = S.listeners.indexOf(fn); if (i >= 0) S.listeners.splice(i, 1); }; },
    // (the looks round) a hand on the table and a huge laugh, felt by the room: room/life.js
    hit: (k, side) => S.life.hit(k, side), laugh: (size) => S.life.laugh(size),
    matchScore: () => (S.derby ? S.derby.match.S.score.slice() : S.goals.slice()),
    cost: () => S.cost || 0,
    // the lab
    slots: SLOTS, flip, picks: () => ({ ...S.want, ...S.freeWant }), effective() { const o = {}; for (const s of SLOTS) o[s.name] = S.cur[s.name] ? S.cur[s.name].letter : PLACEHOLDER; return o; }, current: (slot) => (S.cur[slot] ? S.cur[slot].letter : PLACEHOLDER),
    available: (slot) => availableFor(slot), info: (slot) => (S.cur[slot] ? S.cur[slot].info : null),
    facing: () => S.facing, setFacing(w) { if (w !== 'real' && FACING_YAW[w] == null) return; S.facing = w; applyYaw(); for (const fn of S.changed) fn('facing', w); },
    onChange(fn) { S.changed.push(fn); return () => { const i = S.changed.indexOf(fn); if (i >= 0) S.changed.splice(i, 1); }; },
    setPicks(p) {
      const ks = Object.keys(p || {}).filter((k) => slotOf(k)).sort((x, y) => LATE.indexOf(x) - LATE.indexOf(y));   // (what stands on another piece after it)
      const done = []; for (const k of ks) { const l = p[k]; S.want[k] = l; if (l === PLACEHOLDER || hasSlot(l, k)) { mount(k, l); done.push(k); } }
      if (done.length) after(...done);   // (once, when every piece stands: a whole line of picks used to place the free things again after each of its 25 pieces)
      for (const k of Object.keys(p || {})) if (freeOf(k)) setFree(k, p[k] !== 'off');
      root.updateMatrixWorld(true); dropSoups(); for (const fn of S.changed) fn('picks');
    },
    ready: null,
    // the frame on the wall: what it shows (null = the invented portrait), and a click on it (the page flips the pictures: main.js)
    setPicture(src, w = 'S') { if (w !== 'N') w = 'S'; S.pics[w] = src || null; applyPicture(w); },
    picture: (w = 'S') => S.pics[w === 'N' ? 'N' : 'S'],
    frameHit: overFrame,
    click(ndc, camera) { const w = overFrame(ndc, camera); if (!w) return false; S.life.straighten(w); if (S.onPicture) S.onPicture(w); return true; },
    hover: (ndc, camera) => !!overFrame(ndc, camera),
    // the free things (the walls round): each builder's two, on or off in the lab
    frees: () => FREE.map((f) => { const x = S.free[f.key] || {}; return { key: f.key, has: hasFree(f.key), on: S.freeWant[f.key] !== 'off', name: x.name || f.key, info: x.info || null, where: x.where || null, spot: x.spot || null }; }),
    setFree,
    onPicture(fn) { S.onPicture = fn; },
    clothMaker: () => (S.cloth && S.cloth.dress) || null,
    parts: { S },
    dispose() {
      for (const s of SLOT_NAMES) { if (SEAT_SLOTS[s]) { for (const id of SEAT_SLOTS[s]) { setSeatGeo(id, null); if (S.seatGeo[id]) S.seatGeo[id].dispose(); } } else if (S.cur[s]) unmount(s); }
      if (S.moodLights) root.remove(S.moodLights);
      S.offQ(); S.ground.dispose(); if (S.derby) S.derby.dispose();
      if (S.tvScreen) { S.tvScreen.tex.dispose(); S.tvScreen.mesh.geometry.dispose(); S.tvScreen.mesh.material.dispose(); }
      for (const w of ['S', 'N']) { const m = S.picMesh[w]; if (m) { if (m.material.map && !isDefault(m.material.map)) m.material.map.dispose(); m.geometry.dispose(); m.material.dispose(); S.picMesh[w] = null; } }
      if (S.uncle) { S.uncle.dispose(); S.uncle = null; } if (S.seaside) { S.seaside.dispose(); S.seaside = null; }
      for (const k of Object.keys(S.free)) unmountFree(k);
      scene.remove(root);
      if (look) { look.setPlace(null); look.parts.pool.position.set(0, 2.3, 0); }
    },
  };
  // everything stands at once on the placeholders (the room works before any version lands); then the letters' folders load and what is there replaces them
  // (a second room in one page finds the folders loaded: what it builds first is what stays)
  const early = LETTERS.some((l) => hasSlot(l, 'shell')); S.quick = !early; mountAll(); mountTv(letterFor('tv')); mountCat(letterFor('cat')); mount('doily', letterFor('doily')); mount('socks', letterFor('socks')); root.updateMatrixWorld(true); S.quick = false;
  face.ready = loadLetters(LETTERS).then((got) => {
    S.letters = got; S.bulk = !early;
    for (const s of SLOTS) { if (LATE.includes(s.name)) continue; const want = letterFor(s.name); if (!early || want !== (S.cur[s.name] ? S.cur[s.name].letter : null)) mount(s.name, want); }
    for (const nm of LATE) { const want = letterFor(nm); if (!early || nm === 'doily' || nm === 'socks' || want !== (S.cur[nm] ? S.cur[nm].letter : null)) mount(nm, want); } S.bulk = false;   // (the doilies and the socks again: what they lie on may have changed)
    root.updateMatrixWorld(true);
    for (const f of FREE) mountFree(f.key, true);
    placeFrees();
    root.updateMatrixWorld(true); S.ready = true; dropSoups(); S.ground.build();
    for (const fn of S.changed) fn('ready');
    return got;
  });
  return face;
}
