// The table: a round white plastic garden table under a plain dark red cloth, a few props that belong
// at a card table with friends (an ashtray, beer bottles, a bowl of sunflower seeds with shells), kept
// out of the play area; and the two signs that stand on the cloth: the wanted symbol (a brass-rimmed medal
// by the pile, after a jack or a joker) and the penalty (a red card stood up like a tent in front of whoever owes).
// (Whose turn and which way: turn.js.)

import * as THREE from 'three';
import { spring } from './gfx.js';
import { M } from './mats.js';
import { Parts, turn, rbox, sticker, tableMat } from './table-kit.js';
import { tableSetSteps } from './table-set.js';
import { stadiumCloth } from './table-cloth.js';
import { TABLE_Y, TABLE_R, seatAngle, DECK } from './rig.js';
export { gardenChair } from './table-chair.js';
import { suitPath } from './cards.js';

const PI = Math.PI, TAU = PI * 2;

export function buildTable(scene, n, you, angleOf = (i) => seatAngle(i, n), clothMaker = null) { const g = tableSteps(scene, n, you, angleOf, clothMaker); let q; while (!(q = g.next()).done); return q.value; }
export function* tableSteps(scene, n, you, angleOf = (i) => seatAngle(i, n), clothMaker = null) { // (a step at a time inside the place: shared/seat.js)
  const root = new THREE.Group(); scene.add(root);
  const set = yield* tableSetSteps(root, n, you); yield 25;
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

  yield 15; const ya = seatAngle(you, n);
  // (in your frame: right = (cos, -sin) of your angle; toward you = (sin, cos))
  const rx = Math.cos(ya), rz = -Math.sin(ya), tx = Math.sin(ya), tz = Math.cos(ya);
  function update(dt) { if (set.update) set.update(dt); }
  // ---------------------------------------------------------------- the wanted symbol (after a jack or a joker)
  const suitTex = {};
  const mkSuitTex = (s) => suitTex[s] || (suitTex[s] = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f7f0dc'; x.beginPath(); x.arc(128, 128, 124, 0, TAU); x.fill(); x.lineWidth = 12; x.strokeStyle = '#2a2a2a'; x.beginPath(); x.arc(128, 128, 112, 0, TAU); x.stroke(); x.fillStyle = s === 'H' || s === 'D' ? '#c8141e' : '#141418'; suitPath(x, s, 128, 134, 170); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })());
  const want = new THREE.Group(); root.add(want);
  const wg = new THREE.CircleGeometry(0.077, 40); wg.rotateX(-PI / 2);
  const wTop = new THREE.Mesh(wg, M.ceramic({ map: mkSuitTex('S') })); wTop.position.y = 0.0205; want.add(wTop);
  const wBot = new THREE.Mesh(wg, M.ceramic({ map: mkSuitTex('S') })); wBot.rotation.x = PI; wBot.position.y = -0.0205; want.add(wBot);
  { const W = new Parts(), hf = [[0.0765, 0.0195], [0.0785, 0.0225], [0.0815, 0.0225], [0.085, 0.0185], [0.0852, 0.012], [0.0825, 0.0075], [0.0825, 0]]; turn(W, [...hf.map(([r, y]) => [r, -y]), ...hf.slice(0, -1).reverse()], { mat: 'metal', color: 0xffc83a, grad: 0 }, 44);
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; W.sphere(0.0042, { x: Math.sin(a) * 0.0832, y: 0, z: Math.cos(a) * 0.0832, mat: 'ceramic', color: k % 2 ? 0xd01c24 : 0xfff2d0, grad: 0 }, 7, 5); }   // (red and cream studs round its waist)
    want.add(new THREE.Mesh(W.build(), tableMat({ emissive: 0x1c1000 }))); }
  const chipPos = new THREE.Vector3(-rx * 0.3 + tx * 0.2, 0, -rz * 0.3 + tz * 0.2);   // (where a direction chip once lay by the pile: the penalty card still keeps clear of it, so it stands where it always has)
  const wantPos = new THREE.Vector3(-rx * 0.33 - tx * 0.02, TABLE_Y + 0.0255, -rz * 0.33 - tz * 0.02);
  want.position.copy(wantPos); want.visible = false;
  const ws = { flip: { x: 0, v: 0 }, cur: null, shown: 0, up: { x: 0, v: 0 } };
  yield 15;
  // ---------------------------------------------------------------- the penalty: a red tent card that sits in front of whoever owes
  const plateC = document.createElement('canvas'); plateC.width = 256; plateC.height = 160;
  const plateT = new THREE.CanvasTexture(plateC); plateT.colorSpace = THREE.SRGBColorSpace; plateT.anisotropy = 4;
  const plate = new THREE.Group(); root.add(plate);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.125), new THREE.MeshBasicMaterial({ map: plateT, transparent: true })); face.position.set(0, 0.058, 0.0315); face.rotation.x = -0.45; plate.add(face);
  { // the card it is printed on, folded at the top: two thick leaves and a paper strip that keeps them from sliding apart
    const P = new Parts(), leaf = (z, rx) => rbox(P, 0.206, 0.131, 0.003, 0.0014, { y: 0.058, z, rx, mat: 'paper', color: 0xa81420, color2: 0xd42430, grad: 0.1 }); leaf(0.0295, -0.45); leaf(-0.0295, 0.45);
    rbox(P, 0.206, 0.006, 0.0075, 0.0028, { y: 0.1165, mat: 'paper', color: 0xd42430, grad: 0 }); P.box(0.03, 0.0012, 0.092, { y: 0.0075, mat: 'paper', color: 0xf2e6cc, grad: 0 }); sticker(P, 'seven', 0.062, 0.062, { up: true, y: 0.06, z: -0.0318, rx: 0.45, ry: PI });
    plate.add(new THREE.Mesh(P.build(), tableMat({ base: 'paper' }))); }
  plate.visible = false;
  const ps = { ang: { x: 0, v: 0 }, r: { x: 0.2, v: 0 }, sig: '', pop: { x: 1, v: 0 }, faceYou: 0, drop: { x: 0, v: 0 }, n: 0 };
  const out = { slam: 0 };
  function drawPlate(big, small, diamond) {
    const x = plateC.getContext('2d'), W = 256, H = 160;
    x.clearRect(0, 0, W, H);
    { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#e42430'); g.addColorStop(1, '#a80c18'); x.fillStyle = g; } x.beginPath(); x.roundRect ? x.roundRect(4, 4, W - 8, H - 8, 22) : x.rect(4, 4, W - 8, H - 8); x.fill();
    x.lineWidth = 8; x.strokeStyle = '#ffe14a'; x.stroke(); x.lineWidth = 2; x.strokeStyle = 'rgba(90,0,8,0.55)'; x.beginPath(); x.roundRect ? x.roundRect(13, 13, W - 26, H - 26, 15) : x.rect(13, 13, W - 26, H - 26); x.stroke();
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
    // (the looks round) the deck stands by whoever deals: where that is the medal's own side it stood inside the deck, its studs through the cards. Then it goes to the pile's other side
    { const near = (k) => Math.hypot(-rx * 0.33 * k - tx * 0.02 - DECK.x, -rz * 0.33 * k - tz * 0.02 - DECK.z), sd = ws.side || 1; if (near(sd) < 0.25 && near(-sd) > 0.25) ws.side = -sd; const e = ws.shown < 0.05 ? 1 : Math.min(1, dt * 8), k = ws.side || 1; wantPos.x += (-rx * 0.33 * k - tx * 0.02 - wantPos.x) * e; wantPos.z += (-rz * 0.33 * k - tz * 0.02 - wantPos.z) * e; want.position.x = wantPos.x; want.position.z = wantPos.z; }
    want.position.y = wantPos.y + Math.sin(Math.min(PI, Math.abs(ws.flip.x % PI))) * 0.09 + Math.max(0, ws.up.x) * 0.02;
    // the penalty plate
    let owner = -1, big = '', small = '', dia = false;
    if (s && s.seats) {
      for (const st of s.seats) if (st.owes && st.owes.left > 0) { if (owner < 0 || st.seat === you || (st.seat === s.turn && owner !== you)) { /* (the game round, 22 Dec: his own first: a 10 of diamonds hits everybody, and the plate stood in front of somebody else) */ owner = st.seat; const o = st.owes; dia = o.kind === 'diamonds'; big = dia ? String(o.left) : '+' + o.left; small = o.kind === 'ten' ? 'SVI' : o.drawn ? 'vec ' + o.drawn : ''; } }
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
      const r = 0.45, clear = (a) => { const x = Math.sin(a) * r, z = Math.cos(a) * r; return Math.hypot(x - DECK.x, z - DECK.z) > 0.3 && Math.hypot(x - wantPos.x, z - wantPos.z) > 0.2 && Math.hypot(x - chipPos.x, z - chipPos.z) > 0.18; };
      let pa = ps.ang.x; for (let k = 0; k < 24 && !clear(pa); k++) pa = ps.ang.x + (k % 2 ? 1 : -1) * Math.ceil((k + 1) / 2) * 0.08;
      ps.pa = ps.pa == null ? pa : ps.pa + (pa - ps.pa) * Math.min(1, dt * 8);
      plate.position.set(Math.sin(ps.pa) * r, TABLE_Y + 0.002 + ps.drop.x, Math.cos(ps.pa) * r);
      // the plate's face looks at you (it is your sign to read), wherever it sits
      plate.rotation.y = ya;
      plate.scale.setScalar(Math.max(0.2, ps.pop.x));
    } else ps.on = false;
  }

  return { root, setCloth: (m) => set.setCloth(m), update: (dt, turn, dir, threatOn, s) => { updateSigns(dt, s); update(dt); }, out,
    // (the coin round) what stands on the cloth over the table's middle part, as circles in this screen's frame { x, z, r }: the penalty plate (a card stood up, 20 x 13 cm: a coin
    // that lands behind it is hidden), the wanted symbol's token; things.js openInFront keeps a tossed coin's landing spot clear of them
    signs: () => { const o = []; if (plate.visible) o.push({ x: plate.position.x, z: plate.position.z, h: 0.14, r: 0.13 * Math.max(0.5, ps.pop.x) }); if (want.visible) o.push({ x: want.position.x, z: want.position.z, h: 0.09, r: 0.09 }); return o; },
    dispose: () => { scene.remove(root); set.dispose(); if (set.freeMore) set.freeMore(); } };
}
