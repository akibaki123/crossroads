// The table: a round white plastic garden table under a plain dark red cloth, a few props that belong
// at a card table with friends (an ashtray, beer bottles, a bowl of sunflower seeds with shells), kept
// out of the play area; the turn marker (a chunky token that slides round to whoever's turn it is, and
// turns into a threat when a penalty hangs over them) and the direction chip by the pile (flips over
// when a queen lands).

import * as THREE from 'three';
import { Mesher, lambert, spring } from './gfx.js';
import { buildTableSet } from './table-set.js';
import { stadiumCloth } from './table-cloth.js';
import { TABLE_Y, TABLE_R, seatAngle, DECK } from './rig.js';
export { gardenChair } from './table-chair.js';
import { suitPath } from './cards.js';

const PI = Math.PI, TAU = PI * 2;

export function buildTable(scene, n, you, angleOf = (i) => seatAngle(i, n), clothMaker = null) {
  const root = new THREE.Group(); scene.add(root);
  const set = buildTableSet(root, n, you);
  // the cloth, the legs and the shadow ring on the grass (table-cloth.js); the stains sit in your frame, clear of the pile and the deck
  {
    const ya0 = seatAngle(you, n), tx0 = Math.sin(ya0), tz0 = Math.cos(ya0), rx0 = Math.cos(ya0), rz0 = -Math.sin(ya0);
    const at = (u, v) => [rx0 * u + tx0 * v, rz0 * u + tz0 * v];
    const dh0 = (x, z, pad) => Math.abs(x - DECK.x) < 0.114 + pad && Math.abs(z - DECK.z) < 0.082 + pad;
    const sA0 = dh0(...at(-0.5, 0.2), 0.12) || dh0(...at(-0.62, -0.04), 0.05) || dh0(...at(-0.5, 0.4), 0.06) || dh0(...at(0.5, 0.22), 0.07) || dh0(...at(0.62, -0.16), 0.05) || dh0(...at(0.4, 0.4), 0.06) ? 1 : -1;
    const own = [], keep = (o) => { own.push(o); return o; };
    // (the room round) the cloth, the legs and the shadow are one group a place may redress: `clothMaker(group, ctx)` (the room's Cloth piece, room/cloth/*.js) draws its own
    // in the same frame, the same sizes (the top at TABLE_Y + 0.002, the radius, the drop); null = the red gingham on white plastic legs of the stadium
    let dressG = null;
    const dress = (maker) => {
      if (dressG) { root.remove(dressG); for (const o of own.splice(0)) if (o && o.dispose) o.dispose(); }
      dressG = new THREE.Group(); dressG.name = 'dress'; root.add(dressG);
      (maker || stadiumCloth)(dressG, { n, you, seatAng: (i) => angleOf(i), keep, at, sA0 });
    };
    dress(clothMaker);
    set.setCloth = dress;
    set.freeMore = () => { for (const o of own) if (o && o.dispose) o.dispose(); };
  }

  // ---------------------------------------------------------------- the turn marker and the direction chip
  const mk = new Mesher();
  mk.cyl(0.045, 0.048, 0.018, 24, { y: 0.009, color: 0xe8b020, color2: 0xffd84a, grad: 0.25 });
  mk.cyl(0.036, 0.036, 0.004, 24, { y: 0.019, color: 0xfff0a0, grad: 0 });
  mk.cone(0.022, 0.04, 3, { y: 0.023, z: 0.012, rx: PI / 2, sy: 0.3, color: 0x8a5a08, grad: 0 }); // an arrow pointing at the player (+z)
  const marker = new THREE.Group(); const markerM = new THREE.Mesh(mk.build(), lambert({ emissive: 0x3a2800 })); markerM.scale.setScalar(1.7); marker.add(markerM); root.add(marker);
  const tm = new Mesher(); // the threat: a red spiked ring with a fuse-lit bomb
  tm.cyl(0.05, 0.053, 0.02, 24, { y: 0.01, color: 0xb01018, color2: 0xe02a2a, grad: 0.25 });
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; tm.cone(0.012, 0.03, 4, { x: Math.sin(a) * 0.056, y: 0.012, z: Math.cos(a) * 0.056, rx: PI / 2, ry: a, color: 0x2a0a0a, grad: 0 }); }
  tm.sphere(0.026, { y: 0.045, color: 0x1a1a1e, grad: 0.2 });
  tm.cyl(0.004, 0.004, 0.02, 5, { y: 0.075, x: 0.006, rz: -0.4, color: 0xc8b090, grad: 0 });
  const threat = new THREE.Mesh(tm.build(), lambert({ emissive: 0x400000 })); threat.visible = false; threat.scale.setScalar(1.7); marker.add(threat);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd040 })); spark.position.set(0.01, 0.087, 0); threat.add(spark);
  // direction chip: a round chip with a curved arrow; the other face shows the arrow the other way
  const chip = new THREE.Group(); root.add(chip);
  const chipTex = (cw) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#f4efe2'; x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.fill(); x.strokeStyle = '#1d4c9c'; x.lineWidth = 6; x.beginPath(); x.arc(64, 64, 56, 0, TAU); x.stroke(); x.strokeStyle = '#141418'; x.lineWidth = 13; x.lineCap = 'round'; x.beginPath(); x.arc(64, 64, 32, cw ? -2.4 : -0.74, cw ? 1.6 : 3.88); x.stroke(); const a = cw ? 1.6 : -0.74, ex = 64 + Math.cos(a) * 32, ey = 64 + Math.sin(a) * 32, d = cw ? 1 : -1; x.fillStyle = '#141418'; x.beginPath(); x.moveTo(ex + Math.cos(a) * 18, ey + Math.sin(a) * 18); x.lineTo(ex - Math.cos(a) * 18, ey - Math.sin(a) * 18); x.lineTo(ex + Math.cos(a + d * PI / 2) * 22, ey + Math.sin(a + d * PI / 2) * 22); x.closePath(); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const cg = new THREE.CircleGeometry(0.07, 32); cg.rotateX(-PI / 2);
  const faceA = new THREE.Mesh(cg, new THREE.MeshLambertMaterial({ map: chipTex(true) })); faceA.position.y = 0.0061; chip.add(faceA);
  const faceB = new THREE.Mesh(cg, new THREE.MeshLambertMaterial({ map: chipTex(false) })); faceB.rotation.x = PI; faceB.position.y = -0.0061; chip.add(faceB);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 32, 1, true), new THREE.MeshLambertMaterial({ color: 0x1d4c9c })); chip.add(rim);
  // the chip sits by the pile, on the side of the table away from the deck, toward you
  const ya = seatAngle(you, n);
  // (in your frame: right = (cos, -sin) of your angle; toward you = (sin, cos))
  const rx = Math.cos(ya), rz = -Math.sin(ya), tx = Math.sin(ya), tz = Math.cos(ya);
  const chipPos = new THREE.Vector3(-rx * 0.3 + tx * 0.2, TABLE_Y + 0.006, -rz * 0.3 * -1 * -1 + tz * 0.2);
  chipPos.set(-rx * 0.3 + tx * 0.2, TABLE_Y + 0.006, -rz * 0.3 + tz * 0.2);
  chip.position.copy(chipPos); chip.rotation.y = ya; chip.visible = false; // which way: turn.js's chevron ring
  const st = { ang: { x: angleOf(0), v: 0 }, threat: 0, dir: 1, flip: { x: 0, v: 0 }, hop: { x: 0, v: 0 }, lastTurn: -1 };
  let T = 0;
  function update(dt, turn, dir, threatOn) {
    T += dt; if (set.update) set.update(dt);
    if (turn >= 0) {
      const want = angleOf(turn);
      // the marker slides the short way round
      let d = want - st.ang.x; d = ((d + PI) % TAU + TAU) % TAU - PI;
      if (turn !== st.lastTurn && st.lastTurn >= 0) st.hop.v += 2.2;
      st.lastTurn = turn;
      spring(st.ang, st.ang.x + d, 40, 11, dt);
    }
    spring(st.hop, 0, 120, 9, dt);
    const r = 0.53;
    marker.position.set(Math.sin(st.ang.x) * r, TABLE_Y + 0.001 + Math.max(0, st.hop.x) * 0.02, Math.cos(st.ang.x) * r);
    marker.rotation.y = st.ang.x;
    marker.visible = false; // whose turn: turn.js (a pool of light, the tag, the chevron ring); no chip slides any more
    st.threat += ((threatOn ? 1 : 0) - st.threat) * Math.min(1, dt * 8);
    threat.visible = false; markerM.visible = true; // the tent card says it; no bomb
    const pulse = threat.visible ? (1 + 0.12 * Math.max(0, Math.sin(T * 9))) * (1 + Math.min(1.3, (ps.n || 0) * 0.055)) : 1; // the bomb grows with what is owed
    marker.scale.setScalar(pulse);
    spark.scale.setScalar(0.7 + 0.6 * Math.random());
    // the chip flips over (a toss: up, over, down)
    spring(st.flip, dir < 0 ? PI : 0, 60, 9, dt);
    chip.rotation.set(st.flip.x, ya, 0, 'YXZ');
    chip.position.y = chipPos.y + Math.sin(Math.min(PI, Math.abs(st.flip.x % PI))) * 0.06;
  }
  // ---------------------------------------------------------------- the wanted symbol (after a jack or a joker)
  const suitTex = {};
  const mkSuitTex = (s) => suitTex[s] || (suitTex[s] = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f7f0dc'; x.beginPath(); x.arc(128, 128, 124, 0, TAU); x.fill(); x.lineWidth = 12; x.strokeStyle = '#2a2a2a'; x.beginPath(); x.arc(128, 128, 112, 0, TAU); x.stroke(); x.fillStyle = s === 'H' || s === 'D' ? '#c8141e' : '#141418'; suitPath(x, s, 128, 134, 170); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })());
  const want = new THREE.Group(); root.add(want);
  const wg = new THREE.CircleGeometry(0.085, 40); wg.rotateX(-PI / 2);
  const wTop = new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ map: mkSuitTex('S') })); wTop.position.y = 0.0225; want.add(wTop);
  const wBot = new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ map: mkSuitTex('S') })); wBot.rotation.x = PI; wBot.position.y = -0.0225; want.add(wBot);
  want.add(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.045, 40, 1, true), new THREE.MeshLambertMaterial({ color: 0xe8b020, emissive: 0x2a1800 })));
  const wantPos = new THREE.Vector3(rx * 0.0 - tx * 0.0, 0, 0).set(-rx * 0.33 - tx * 0.02, TABLE_Y + 0.023, -rz * 0.33 - tz * 0.02);
  want.position.copy(wantPos); want.visible = false;
  const ws = { flip: { x: 0, v: 0 }, cur: null, shown: 0, up: { x: 0, v: 0 } };
  // ---------------------------------------------------------------- the penalty: a red tent card that sits in front of whoever owes
  const plateC = document.createElement('canvas'); plateC.width = 256; plateC.height = 160;
  const plateT = new THREE.CanvasTexture(plateC); plateT.colorSpace = THREE.SRGBColorSpace; plateT.anisotropy = 4;
  const plate = new THREE.Group(); root.add(plate);
  const pm = new Mesher();
  pm.box(0.2, 0.004, 0.13, { color: 0xffffff, grad: 0 }); // placeholder slab (the face is a textured plane)
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.125), new THREE.MeshBasicMaterial({ map: plateT })); face.position.set(0, 0.058, 0.03); face.rotation.x = -0.45; plate.add(face);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.125), new THREE.MeshLambertMaterial({ color: 0x9a1018 })); back.position.set(0, 0.058, -0.03); back.rotation.set(0.45, PI, 0); plate.add(back);
  plate.visible = false;
  const ps = { ang: { x: 0, v: 0 }, r: { x: 0.2, v: 0 }, sig: '', pop: { x: 1, v: 0 }, faceYou: 0, drop: { x: 0, v: 0 }, n: 0 };
  const out = { slam: 0 };
  function drawPlate(big, small, diamond) {
    const x = plateC.getContext('2d'), W = 256, H = 160;
    x.clearRect(0, 0, W, H);
    x.fillStyle = '#c81420'; x.beginPath(); x.roundRect ? x.roundRect(4, 4, W - 8, H - 8, 22) : x.rect(4, 4, W - 8, H - 8); x.fill();
    x.lineWidth = 8; x.strokeStyle = '#ffe14a'; x.stroke();
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (diamond) { x.fillStyle = '#fff'; suitPath(x, 'D', 78, 80, 104); x.fill(); x.font = '900 88px "Arial Black", Arial, sans-serif'; x.fillText(big, 178, 84); }
    else { x.font = `900 ${big.length > 3 ? 84 : 104}px "Arial Black", Arial, sans-serif`; x.fillText(big, W / 2, small ? 70 : 84); }
    if (small) { x.font = '900 34px "Arial Black", Arial, sans-serif'; x.fillStyle = '#ffe14a'; x.fillText(small, W / 2, 132); }
    plateT.needsUpdate = true;
  }
  function updateSigns(dt, s) {
    // wanted symbol
    const ww = s && s.wantSuit && s.phase === 'play' ? s.wantSuit : null;
    if (ww && ww !== ws.cur) { const fresh = !ws.cur; ws.cur = ww; (fresh ? wTop : (ws.flip.x < PI / 2 ? wBot : wTop)).material.map = mkSuitTex(ww); (fresh ? wTop : (ws.flip.x < PI / 2 ? wBot : wTop)).material.needsUpdate = true; if (!fresh) { ws.target = ws.flip.x < PI / 2 ? PI : 0; ws.up.v += 3; } else { ws.target = 0; ws.flip.x = 0; wTop.material.map = mkSuitTex(ww); } }
    if (!ww) ws.cur = null;
    ws.shown += ((ww ? 1 : 0) - ws.shown) * Math.min(1, dt * 10);
    spring(ws.flip, ws.target || 0, 70, 10, dt); spring(ws.up, 0, 120, 10, dt);
    want.visible = ws.shown > 0.02; want.scale.setScalar(Math.max(0.001, ws.shown));
    want.rotation.set(ws.flip.x, ya, 0, 'YXZ');
    want.position.y = wantPos.y + Math.sin(Math.min(PI, Math.abs(ws.flip.x % PI))) * 0.09 + Math.max(0, ws.up.x) * 0.02;
    // the penalty plate
    let owner = -1, big = '', small = '', dia = false;
    if (s && s.seats) {
      for (const st of s.seats) if (st.owes && st.owes.left > 0) { if (owner < 0 || st.seat === s.turn) { owner = st.seat; const o = st.owes; dia = o.kind === 'diamonds'; big = dia ? String(o.left) : '+' + o.left; small = o.kind === 'ten' ? 'SVI' : o.drawn ? 'vec ' + o.drawn : ''; } }
      if (owner < 0 && s.debt && s.debt.total > 0) { owner = (s.debt.targets || [])[0] ?? -1; dia = s.debt.kind === 'diamonds'; big = dia ? String(s.debt.total) : '+' + s.debt.total; small = s.debt.kind === 'ten' ? 'SVI' : ''; }
    }
    const sig = owner + '|' + big + '|' + small;
    if (sig !== ps.sig) {
      const wasYou = ps.sig.split('|')[0] === String(you);
      if (owner >= 0) { drawPlate(big, small, dia); ps.pop.v += 4; }
      // a penalty landing on YOU: the card slams down in front of you from above
      if (owner === you && !wasYou) { ps.drop.x = 0.55; ps.drop.v = 0; ps.on = false; out.slam = 1; }
      ps.sig = sig;
    }
    ps.n = owner >= 0 ? parseInt(big, 10) || 1 : 0;
    plate.visible = owner >= 0;
    if (owner >= 0) {
      const want = angleOf(owner); let d = want - ps.ang.x; d = ((d + PI) % TAU + TAU) % TAU - PI;
      if (!ps.on) { ps.ang.x = want; d = 0; ps.on = true; }
      spring(ps.ang, ps.ang.x + d, 45, 11, dt); spring(ps.pop, 1, 160, 9, dt);
      // the drop: falls, hits, a small bounce
      if (ps.drop.x > 0 || ps.drop.v !== 0) { ps.drop.v -= 9.8 * dt * 1.4; ps.drop.x += ps.drop.v * dt; if (ps.drop.x < 0) { ps.drop.x = 0; ps.drop.v = Math.abs(ps.drop.v) > 0.8 ? -ps.drop.v * 0.3 : 0; if (ps.drop.v === 0) ps.drop.x = 0; } }
      // on the cloth between the pile and whoever owes, on their side: clear of the pile (cards reach
      // ~0.3 from the centre), the deck, the symbol token and the chip (the director: never over the pile)
      const r = 0.45, clear = (a) => { const x = Math.sin(a) * r, z = Math.cos(a) * r; return Math.hypot(x - DECK.x, z - DECK.z) > 0.3 && Math.hypot(x - wantPos.x, z - wantPos.z) > 0.2 && Math.hypot(x - chipPos.x, z - chipPos.z) > 0.18 && (!marker.visible || Math.hypot(x - marker.position.x, z - marker.position.z) > 0.15); };
      let pa = ps.ang.x; for (let k = 0; k < 24 && !clear(pa); k++) pa = ps.ang.x + (k % 2 ? 1 : -1) * Math.ceil((k + 1) / 2) * 0.08;
      ps.pa = ps.pa == null ? pa : ps.pa + (pa - ps.pa) * Math.min(1, dt * 8);
      plate.position.set(Math.sin(ps.pa) * r, TABLE_Y + 0.002 + ps.drop.x, Math.cos(ps.pa) * r);
      // the plate's face looks at you (it is your sign to read), wherever it sits
      plate.rotation.y = ya;
      plate.scale.setScalar(Math.max(0.2, ps.pop.x));
    } else ps.on = false;
  }

  return { root, setCloth: (m) => set.setCloth(m), update: (dt, turn, dir, threatOn, s) => { updateSigns(dt, s); update(dt, turn, dir, threatOn); }, out, marker, chip,
    // (the coin round) what stands on the cloth over the table's middle part, as circles in this screen's frame { x, z, r }: the penalty plate (a card stood up, 20 x 13 cm: a coin
    // that lands behind it is hidden), the wanted symbol's token, the direction chip; things.js openInFront keeps a tossed coin's landing spot clear of them
    signs: () => { const o = []; if (plate.visible) o.push({ x: plate.position.x, z: plate.position.z, h: 0.14, r: 0.13 * Math.max(0.5, ps.pop.x) }); if (want.visible) o.push({ x: want.position.x, z: want.position.z, h: 0.09, r: 0.09 }); if (chip.visible) o.push({ x: chip.position.x, z: chip.position.z, h: 0.04, r: 0.06 }); return o; },
    dispose: () => { scene.remove(root); set.dispose(); if (set.freeMore) set.freeMore(); } };
}
