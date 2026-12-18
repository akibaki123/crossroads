// The view: the stadium, the table, the twelve, the 160 cards and your own hand. createView as
// CONTRACT.md says. The engine (or demo.js) feeds snapshots and events; the view animates them.

import * as THREE from 'three';
import { CAST, CAST_BY_ID } from './cast.js';
import { Actor, hash } from './actor.js';
import { Person } from './people.js';
import { CardSet, faceIndex, flatMatrix, FAN_C, cardAtlas } from './cards.js';
import { buildTable } from './table.js';
import { HandUI } from './handui.js';
import { Flow } from './flow.js';
import { Reactions } from './reactions.js';
import { Shown } from './shown.js';
import { buildStadium } from './stadium.js';
import { Bubbles } from './bubbles.js';
import { YouHands } from './youhands.js';
import { Tipsy } from './tipsy.js';
import { Gimmicks } from './gimmicks.js';
import { buildLook } from './look.js';
import { buildTurn } from './turn.js';
import { Readable } from './readable.js';
import { lookOf } from './bodies.js';
import { FAB_OF } from './fabric.js';
import { TABLE_Y, TABLE_R, DECK, CARD_T, seatAngle, viewAngle, CAM, setTableFor, arrange, makeBuild } from './rig.js';
import { spring, clamp } from './gfx.js';
import { SPOTS } from './table-set.js';

const PI = Math.PI;
export { CAM };
// the ones across the table are drawn a little bigger, so they read from your seat
export function farScale(angle, va, n) {
  if (n === 2) return 1.18;
  const off = Math.abs(((angle - (va - PI)) % (2 * PI) + 3 * PI) % (2 * PI) - PI) * 180 / PI;
  return off < 20 ? (n >= 6 ? 1.1 : 1.15) : off < 50 ? (n >= 6 ? 1.03 : 1.1) : off < 75 ? 1.05 : 1.0;
} // close and low: the table fills the lower two thirds (the owner: 'im so far out the table i can barely even see the cards'); measured in test/rig-check.mjs // the director's 1.30 / 1.55 / 22 / 52, pulled back and up a little more: measured so every head is in frame at 2..6 (test/rig-check.mjs)

export function createView(canvas, opts = {}) {
  const onIntent = opts.onIntent || (() => {});
  // headless (the rig check times frame(dt) in Node): everything but the renderer
  const renderer = opts.headless ? null : new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!opts.film, powerPreference: 'high-performance' });
  if (renderer) {
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.autoClear = false;
  }
  const scene = new THREE.Scene(), overlay = new THREE.Scene();
  scene.background = new THREE.Color(0x070a14);
  const camera = new THREE.PerspectiveCamera(CAM.fov, 16 / 9, 0.05, 600);
  // lights, tone, fog and contact shadows: look.js (the look worker's) owns them, world and overlay

  const stadium = buildStadium(scene);
  const cs = new CardSet(scene, overlay);
  cardAtlas();

  const view = {
    renderer, scene, overlay, camera, cast: CAST.map((c) => ({ id: c.id, name: c.name, color: c.color })),
    actors: [], persons: [], n: 0, you: 0, snap: null, T: 0, camYaw: 0, selecting: null,
    lines: opts.lines || null, audio: opts.audio || null,
  };
  let table = null, hand = new HandUI(view), flow = null, reactions = null, shown = null;
  view.bubbles = new Bubbles(scene); const lastUntil = {};
  const look = buildLook(scene, renderer, camera, overlay); view.lookFx = look;
  const youHands = new YouHands(view, overlay, scene); view.youHands = youHands;
  const gimmicks = new Gimmicks(view); view.gimmicks = gimmicks; const tipsy = new Tipsy(canvas, opts.audio); view.tipsy = tipsy; youHands.gimmick = gimmicks; // the props on the table that his hand plays with
  view.hand = hand;

  // ------------------------------------------------------------------------------------------------
  view.setTable = function ({ seats, you }) {
    gimmicks.cancel();
    for (const p of view.persons) if (p) p.dispose(scene);
    if (table) table.dispose();
    view.bubbles.clear();
    const n = seats.length; view.n = n; view.you = you;
    setTableFor(n);
    view.actors = []; view.persons = [];
    const used = new Set(), specs = [];
    for (const s of seats) {
      if (s.seat === you) continue;
      let spec = CAST_BY_ID[s.cast]; if (!spec || used.has(spec.id)) spec = CAST.find((c) => !used.has(c.id));
      used.add(spec.id); specs[s.seat] = spec;
    }
    const angles = arrange(n, you, specs.map((sp) => sp && makeBuild(sp).seatR));
    view.angles = angles;
    for (const s of seats) {
      if (s.seat === you) { view.actors[s.seat] = null; continue; }
      const spec = specs[s.seat];
      const a = new Actor(spec, s.seat, n, hash(opts.seed || 1, s.seat), you, angles[s.seat], farScale(angles[s.seat], seatAngle(you, n), n));
      a.name = s.name || spec.name; a.human = !!s.human;
      view.actors[s.seat] = a; view.persons[s.seat] = new Person(a, scene);
    }
    { const me = seats.find((s) => s.seat === you), sp = CAST_BY_ID[me && me.cast] || CAST[0], L = lookOf(sp.id); youHands.setLook(L.redface ? 0xe48270 : sp.skin, L.sleeveCol || sp.shirt, L.sleeve ?? 1, FAB_OF[L.collar] ?? 1); }
    if (view.turnFx) view.turnFx.dispose(); view.turnFx = buildTurn(view, scene);
    table = buildTable(scene, n, you, (seat) => (seat === you ? seatAngle(you, n) : angles[seat] ?? viewAngle(seat, n, you)));
    // the camera: your head
    const a = seatAngle(you, n); view.camYaw = a;
    // your head: 1.30 up, 1.55 back from the centre, looking down 22 degrees (the director's framing)
    view.eye = new THREE.Vector3(Math.sin(a) * CAM.back, CAM.up, Math.cos(a) * CAM.back);
    // where the props stand (table.js puts them at the two sides, 0.4 of a half turn from you, 0.5 out)
    W.props = [a - PI * 0.4, a + PI * 0.4].map((b) => ({ x: Math.sin(b) * 0.5, z: Math.cos(b) * 0.5, r: 0.1 }));
    view.look = new THREE.Vector3(Math.sin(a) * (CAM.back - (CAM.up - TABLE_Y) / Math.tan(CAM.down)), TABLE_Y, Math.cos(a) * (CAM.back - (CAM.up - TABLE_Y) / Math.tan(CAM.down)));
    stadium.orient(a);
    gimmicks.attach();
    flow = new Flow(view, cs, hand);
    reactions = new Reactions(view, flow);
    shown = new Shown(view);
    view.flow = flow; view.reactions = reactions; view.pileFx = flow.fx; view.shown = shown;
    view.readable = new Readable(view, flow); // what the others do, readable from here (readable.js)
    resize();
  };

  view.apply = function (snap) { view.snap = snap; if (view.turnFx) view.turnFx.applied();
    if (snap && snap.seats) for (const st of snap.seats) { const a = view.actors[st.seat]; if (!a || st.saidLast === undefined) continue; const on = !!st.saidLast && snap.phase === 'play'; view.bubbles.setLast(a, on); lastUntil[st.seat] = on ? Infinity : 0; } /* the cloud only during play: at the round's end it would cover the winner's name on the big screen (JUDGE-2 item 6) */ if (flow) flow.apply(snap); if (reactions) reactions.apply(snap); if (view.readable) view.readable.apply(snap); };
  view.event = function (ev) {
    if (ev.type === 'point' && ev.by === view.you) youHands.point(ev.target ?? -1);
    if (ev.type === 'prop') gimmicks.event(ev);
    // your own card that came back (a bounce) ends the hold your drag started (sendHoldOut below); a play ends it by itself
    if (ev.seat === view.you && (ev.type === 'bounce' || ev.type === 'play')) { if (ev.type === 'bounce' && holdOut) onIntent({ type: 'unhold' }); holdOut = false; }
    if (view.readable) view.readable.event(ev);
    if (flow) flow.event(ev); if (reactions) reactions.event(ev); if (shown) shown.event(ev); stadium.event(ev, view); look.event(ev); if (view.turnFx) view.turnFx.event(ev);
    // he said it: a plate over his head that cannot be missed, for the moment he says it (nothing stays after)
    // (the cloud stays while the snapshot's seats[i].saidLast is true; until the engine sends that flag, 2.5 s)
    if (ev.type === 'lastcard') { const a = view.actors[ev.seat]; if (a) { view.bubbles.setLast(a, true); lastUntil[ev.seat] = view.T + 2.5; } }
  };

  // ------------------------------------------------------------------------------------------------
  const W = { T: 0, cam: new THREE.Vector3(), pile: new THREE.Vector3(0, TABLE_Y, 0), deck: new THREE.Vector3(DECK.x, TABLE_Y + 0.03, DECK.z), turn: -1, actors: null, you: 0, ball: new THREE.Vector3() };
  view.W = W;
  const shake = { x: 0, v: 0 }, breathe = { t: 0 }; let slamAt = 0;
  let last = performance.now();
  view.frame = function (dt) {
    if (!(dt >= 0)) dt = 1 / 60; dt = Math.min(dt, 0.1);
    view.T += dt;
    look.update(dt, view);
    // the camera: your head breathes a few millimetres and takes a small knock on big moments
    breathe.t += dt;
    spring(shake, 0, 260, 9, dt);
    if (view.camOverride) { view.camOverride(camera, view); camera.updateMatrixWorld(true); }
    else if (view.eye) {
      const a = view.camYaw;
      camera.position.copy(view.eye);
      camera.position.y += Math.sin(breathe.t * 1.6) * 0.003;
      camera.position.x += Math.cos(a) * Math.sin(breathe.t * 0.7) * 0.002;
      camera.lookAt(view.look.x, view.look.y + shake.x * 0.012, view.look.z);
      camera.rotateZ(shake.x * 0.006);
      tipsy.cam(camera); // (a drunk head sways; a high one breathes: his 20:16)
      camera.updateMatrixWorld(true);
    }
    W.T = view.T; W.cam.copy(camera.position); W.actors = view.actors; W.you = view.you; W.turn = view.snap ? view.snap.turn : -1;
    stadium.ball(W.ball);
    if (flow) flow.pre(dt, W);
    if (reactions) reactions.update(dt, W);
    remoteHands();
    for (const a of view.actors) if (a) a.update(dt, W);
    for (const p of view.persons) if (p) p.update(dt);
    for (const k in lastUntil) if (lastUntil[k] !== Infinity && view.T > lastUntil[k] && view.actors[k]) { view.bubbles.setLast(view.actors[k], false); delete lastUntil[k]; }
    if (view.turnFx) view.turnFx.update(dt);
    view.bubbles.cam = camera; view.bubbles.update(dt, view.persons);
    if (view.readable) view.readable.update(dt);
    if (flow) flow.update(dt, W);
    gimmicks.update(dt); if (!opts.headless) tipsy.update(dt);
    sendHoldOut();
    youHands.update(dt);
    hand.update(dt, cs);
    cs.commit();
    if (table) { table.update(dt, W.turn, view.snap ? view.snap.dir : 1, flow ? flow.threat() : false, view.snap); if (table.out.slam) { table.out.slam = 0; slamAt = view.T + 0.3; } }
    if (slamAt && view.T >= slamAt) { slamAt = 0; view.kick(1.2); }
    stadium.update(dt, view);
    if (!view.noRender) view.render();
  };
  view.kick = (k) => { shake.v += k * 6; };
  view.render = function () {
    if (!renderer) return;
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    if (overlay.visible) renderer.render(overlay, camera);
  };

  function resize() {
    const w = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height;
    if (renderer) renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the whole table in frame on narrow windows: widen the vertical field of view
    camera.fov = camera.aspect >= 16 / 9 ? CAM.fov : Math.min(80, 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(CAM.fov / 2)) * (16 / 9) / camera.aspect)));
    camera.updateProjectionMatrix();
  }
  view.resize = resize;

  // ------------------------------------------------------------------------------------------------
  // the pointer: your cards, the deck, the cut, people (accusing / taunting)
  const ndc = new THREE.Vector2(), ray = new THREE.Raycaster();
  const toNdc = (e) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); return ndc; };
  let down = null;
  // HOLDING (CONTRACT.md "Holding a card out of the fan"): a card carried out of your fan and kept over the table for HOLD_AFTER s
  // tells the table (intent 'hold', with how long it has been out), so that after 2 s everyone sees it. A quick play never sends one.
  const HOLD_AFTER = 0.8; let holdOut = false;
  function sendHoldOut() {
    const d = hand.drag; if (!d || d.holdSent || d.t0 == null || view.T - d.t0 < HOLD_AFTER) return;
    d.holdSent = true; holdOut = true;
    onIntent({ type: 'hold', cards: d.ids.slice(), ago: +(view.T - d.t0).toFixed(2) });
  }
  function onMove(e) {
    toNdc(e);
    if (view.armLocked) return; // a wheel is open: his arm stays where it was (pointing), the mouse only swings the wheel (his 20:10)
    hand.mouse.copy(ndc); hand.mouseIn = true;
    if (down && !hand.drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7 && down.id >= 0) {
      const ids = hand.picked.includes(down.id) ? hand.picked.slice() : [down.id];
      hand.drag = { ids, px: 0, pz: 0, vx: { x: 0, v: 0 }, t0: view.T };
      hand.hover = -1;
    }
    if (!hand.drag) hand.hover = hand.pick(ndc);
    if (flow) { flow.hoverDeck(ndc); hand.overDeck = hand.hover < 0 && !hand.drag && flow.deckHit(ndc); }
    hand.overSeat = hand.hover < 0 && !hand.drag ? view.seatAt(e.clientX, e.clientY) : -1;
    gimmicks.hoverAt(hand.hover < 0 && !hand.overDeck ? ndc : { x: 9, y: 9 }); // a prop under the mouse lifts a hair (never over a card or the deck)
    hand.overPerson = hand.overSeat >= 0;
    if (gimmicks.pend) gimmicks.aim(hand.overSeat); // (a seed held in his hand: the person under the mouse is the one it is aimed at)
  }
  function onDown(e) {
    if (e.button !== 0) return;
    toNdc(e);
    const id = hand.pick(ndc);
    if (gimmicks.cur && (id >= 0 || (flow && flow.deckHit(ndc)))) gimmicks.cancel(); // a card or the deck: the hand is the game's again
    else if (id < 0 && !(flow && flow.deckHit(ndc)) && gimmicks.click(ndc)) { try { canvas.setPointerCapture && e.pointerId != null && canvas.setPointerCapture(e.pointerId); } catch (err) { /* a pretend mouse */ } return; } // a prop on the table: a gimmick (never over a card or the deck; a prop is nearer than the person behind it)
    down = { x: e.clientX, y: e.clientY, id }; hand.pressing = id >= 0;
    if (id < 0 && flow && flow.deckHit(ndc)) { const at = flow.cutAt(ndc); if (at !== null) onIntent({ type: 'cut', at }); else onIntent({ type: 'draw' }); down = null; }
    else if (id < 0 && flow && flow.fx && !hand.drag && hand.picked.length === 0 && flow.fx.pileHit(ndc)) { down.peek = flow.fx.mineDown(); } // the pile, with nothing of his picked: a peek while held (the pile round)
    try { canvas.setPointerCapture && e.pointerId != null && canvas.setPointerCapture(e.pointerId); } catch (err) { /* a pretend mouse */ }
  }
  function onUp(e) {
    hand.pressing = false;
    if (gimmicks.pend) { toNdc(e); gimmicks.release(); return; } // (the bowl: a quick click or a held seed let go)
    if (!down) return;
    if (down.peek !== undefined) { if (down.peek && flow && flow.fx) flow.fx.mineUp(); down = null; return; } // (the peek ends the moment he lets go)
    toNdc(e);
    if (hand.drag) {
      const d = hand.drag; hand.drag = null;
      const p = hand.tablePoint(ndc, TABLE_Y, new THREE.Vector3());
      if (p && Math.hypot(p.x, p.z) < TABLE_R + 0.35 && ndc.y > -0.55) { flow.dropYours(d.ids, p); youHands.slapNow(); }
      else { /* back into the hand: the springs carry it */ if (d.holdSent) { onIntent({ type: 'unhold' }); holdOut = false; } }
      hand.picked = [];
    } else if (down.id >= 0) {
      const i = hand.picked.indexOf(down.id);
      if (i >= 0) hand.picked.splice(i, 1); else if (hand.picked.length < 4) hand.picked.push(down.id);
    }
    down = null;
  }
  // a pretend mouse (for filming): type 'move' | 'down' | 'up' at ndc x, y
  view.simPointer = (type, x, y) => {
    const r = canvas.getBoundingClientRect();
    const e = { clientX: r.left + (x + 1) / 2 * r.width, clientY: r.top + (1 - y) / 2 * r.height, button: 0, pointerId: 1 };
    if (type === 'move') onMove(e); else if (type === 'down') { onMove(e); onDown(e); } else { onMove(e); onUp(e); }
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointerleave', () => { hand.mouseIn = false; hand.hover = -1; });
  canvas.addEventListener('pointercancel', () => { if (down && down.peek && flow && flow.fx) flow.fx.mineUp(); down = null; hand.pressing = false; });
  const onBlur = () => { if (flow && flow.fx && flow.fx.peeking) { flow.fx.mineUp(); down = null; } }; // (the release would never come)
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('blur', onBlur); // (headless checks have no window events)
  // the right button on the pile tidies it (main.js's right-button handler calls this; false when the click was on something else)
  view.pileRight = function (cx, cy) {
    if (!flow || !flow.fx || hand.drag || !view.snap) return false;
    toNdc({ clientX: cx, clientY: cy });
    if (hand.pick(ndc) >= 0 || flow.deckHit(ndc) || !flow.fx.pileHit(ndc)) return false;
    onIntent({ type: 'tidy' }); return true;
  };

  // who is under the mouse (client px): generous, the whole upper body, the head (hats and hair too) and
  // the name tag of each person; -1 over the table, the cards on it, the deck and your own cards
  const _sp = new THREE.Vector3(), _sq = new THREE.Vector3(), _sc = new THREE.Vector3(), _sn = new THREE.Vector3();
  view.seatAt = function (cx, cy) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    if (hand.pick(ndc) >= 0) return -1; // your own cards
    if (flow && flow.deckHit(ndc)) return -1;
    ray.setFromCamera(ndc, camera);
    // where the ray meets the table top (if it does, before reaching a person, it is the table)
    const o = ray.ray.origin, d = ray.ray.direction;
    let tTable = Infinity;
    if (d.y < -1e-4) { const t = (TABLE_Y - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t; if (x * x + z * z < (TABLE_R + 0.03) ** 2) tTable = t; }
    const asp = camera.aspect, px = (p) => { _sq.copy(p).project(camera); return _sq; };
    let best = -1, bd = Infinity;
    for (const a of view.actors) {
      if (!a || a.seat === view.you) continue;
      const P = view.persons[a.seat], hc = a.k.hc, dist = o.distanceTo(hc);
      if (tTable < dist - 0.25) continue; // the table is in front of them here
      const m = px(hc), mx = m.x * asp, my = m.y, scale = 1 / (dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))); // ndc per metre
      const qx = ndc.x * asp, qy = ndc.y;
      let hit = false;
      // the head, hair and hat
      const hr = a.B.headR * 1.55 * scale; if (Math.hypot(qx - mx, qy - (my + a.B.headR * 0.25 * scale)) < hr) hit = true;
      // the name tag over the head
      if (!hit && P && P.tag) { _sp.copy(hc); _sp.y += P.tagUp; const t = px(_sp), tw = P.tag.scale.x * 0.6 * scale, th = P.tag.scale.y * 0.8 * scale; if (Math.abs(qx - t.x * asp) < tw && Math.abs(qy - t.y) < th) hit = true; }
      // the upper body: a capsule from the neck down to the table's edge, as wide as the shoulders
      if (!hit) {
        _sn.copy(hc); _sn.y -= a.B.headR * 1.1; const n1 = px(_sn), nx = n1.x * asp, ny = n1.y;
        _sc.setFromMatrixPosition(a.k.chest); _sc.y = Math.max(TABLE_Y + 0.02, _sc.y - 0.22); const c1 = px(_sc), bx = c1.x * asp, by = c1.y;
        const vx = bx - nx, vy = by - ny, L2 = vx * vx + vy * vy || 1e-9, u = Math.max(0, Math.min(1, ((qx - nx) * vx + (qy - ny) * vy) / L2));
        const ex = nx + vx * u - qx, ey = ny + vy * u - qy;
        if (Math.hypot(ex, ey) < a.B.shW * 1.25 * scale) hit = true;
      }
      if (hit && dist < bd) { bd = dist; best = a.seat; }
    }
    return best;
  };
  // ---- everyone's right hand, online (CONTRACT.md 'Everyone's right hand')
  const _mh = new THREE.Vector3();
  view.myHand = function () {
    if (!view.snap || hand.mouseIn === false) return null;
    const sh = youHands.handR && youHands.handR.userData.shape || 'open', holding = hand.drag ? hand.drag.ids.length : 0;
    const r2 = (v) => +v.toFixed(3);
    if (hand.hover >= 0 && !hand.drag) { const ids = hand.cards.map((e) => e.id), i = ids.indexOf(hand.hover); return { seat: view.you, where: 'fan', x: r2(ids.length > 1 ? i / (ids.length - 1) : 0.5), z: 0, y: 0, shape: sh, holding }; }
    if (hand.overSeat >= 0 && view.actors[hand.overSeat]) { const h = view.actors[hand.overSeat].k.hc; return { seat: view.you, where: 'air', x: r2(h.x), z: r2(h.z), y: r2(h.y), shape: 'point', holding }; }
    const p = hand.tablePoint(hand.mouse, TABLE_Y, _mh); if (!p) return null;
    return { seat: view.you, where: hand.overDeck ? 'deck' : 'table', x: r2(clamp(p.x, -1.2, 1.2)), z: r2(clamp(p.z, -1.2, 1.2)), y: r2(TABLE_Y), shape: sh === 'point' ? 'open' : sh, holding };
  };
  // his selection (the cards clicked up in his own fan), ids only, for the other screens (net/session.js 'sel')
  view.mySel = () => hand.picked.slice();
  view.setSel = (seat, ids, n) => { if (view.readable) view.readable.setSel(seat, ids, n); };
  const remote = {};
  view.setHand = function (seat, h) {
    if (seat === view.you || !h) return;
    remote[seat] = { h, t: view.T };
  };
  function remoteHands() {
    for (const k in remote) {
      const a = view.actors[k], r = remote[k];
      if (!a || view.T - r.t > 1.5) { if (a && a.remoteOn) { a.remoteOn = false; a.setMove(-1, 'rest', {}, 0.2); } delete remote[k]; continue; }
      if (a.task && !a.task.done) continue; // his own play or draw is being carried
      if (a.pileMove) continue; // his hand is squaring or lifting the pile (the pile round): the picture drives it, not the stream
      const h = r.h, at = r.at || (r.at = new THREE.Vector3());
      if (h.where === 'fan') { // over his own cards: the hand goes along his fan as his goes along his (x is 0..1 from his left)
        const n = a.slots.length, sl = n ? a.slots[Math.max(0, Math.min(n - 1, Math.round((+h.x || 0) * (n - 1))))] : null;
        if (sl) at.set(sl.x, sl.y + 0.035, sl.z + 0.07).applyMatrix4(a.fan); else at.set(0, 0.05, 0.1).applyMatrix4(a.fan);
      }
      else at.set(+h.x || 0, h.where === 'air' ? +h.y || TABLE_Y + 0.3 : TABLE_Y + 0.05, +h.z || 0);
      if (h.where === 'air' || h.shape === 'point') { if (!a.remoteP || a.remoteP.mode !== 'point') a.remoteP = { mode: 'point', at: new THREE.Vector3(), full: true }; a.remoteP.at.copy(at); a.setMove(-1, 'point', a.remoteP, a.remoteOn ? 0 : 0.3); }
      else { if (!a.remoteP || a.remoteP.mode !== 'hand') a.remoteP = { mode: 'hand', at: new THREE.Vector3() }; a.remoteP.at.copy(at); a.remoteP.shape = h.shape; a.setMove(-1, 'handAt', a.remoteP, a.remoteOn ? 0 : 0.2); }
      a.remoteOn = true; a.backTo = 0; a.nextFidget = view.T + 2; // his own hand: no idle fidgets over it
    }
  }
  // ---- the help's anchors (help.js, his "?" button): where each clickable thing is on the screen now, in client px.
  // { k: 'deck' | 'pile' | 'person' | 'prop' | 'radio', name?, x, y, d (metres from the eye), vis (inside the picture) }
  const _hp = new THREE.Vector3();
  view.helpPoints = function () {
    const out = [], w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || !view.eye) return out;
    camera.updateMatrixWorld(true); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    const add = (v, k, name, key) => {
      _hp.copy(v).project(camera);
      const x = (_hp.x + 1) / 2 * w, y = (1 - _hp.y) / 2 * h;
      out.push({ k, name, key: key || name || k, x, y, d: camera.position.distanceTo(v), vis: _hp.z > -1 && _hp.z < 1 && x > 6 && x < w - 6 && y > 6 && y < h - 6 });
    };
    add(W.deck, 'deck'); add(_hp.set(0, TABLE_Y + 0.02, 0).clone(), 'pile');
    for (const a of view.actors) if (a && a.k && a.k.hc) add(_hp.copy(a.k.hc).add({ x: 0, y: -0.05, z: 0 }).clone(), 'person', undefined, 'p' + a.seat);
    for (const e of gimmicks.props()) {
      if (!e.name || e.other) continue;
      const p = e.group ? e.group.position : e.home; if (!p) continue;
      add(_hp.set(p.x, p.y + ((e.hit && e.hit.h) || 0.06) * 0.6, p.z).clone(), 'prop', e.name);
    }
    const items = SPOTS.items || {};
    for (const id in items) if (items[id] && items[id].kind === 'radio' && !(gimmicks.gim && gimmicks.gim[id])) add(_hp.set(items[id].x, TABLE_Y + 0.05, items[id].z).clone(), 'prop', 'radio');
    return out;
  };
  // which of his own cards is under the mouse (client px), for the right button's turn (the flip round); -1 while a card
  // of his is being dragged, thrown or is landing
  view.cardAt = function (cx, cy) {
    if (hand.drag || hand.pressing || hand.landing.length) return -1;
    const r = canvas.getBoundingClientRect();
    return hand.pick(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1));
  };
  view.setSelecting = (k) => { view.selecting = k; canvas.style.cursor = k ? 'crosshair' : ''; };
  view.dispose = function () {
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointerup', onUp);
    for (const p of view.persons) if (p) p.dispose(scene);
    if (renderer) renderer.dispose();
  };
  view.onIntent = onIntent;
  view.cs = cs; view.stadium = stadium;
  view.tableObj = () => table;
  return view;
}
