// The view: the stadium, the table, the twelve, the 160 cards and your own hand. createView as
// CONTRACT.md says. The engine (or demo.js) feeds snapshots and events; the view animates them.

import { HandTrack, mix, glide } from '../net/smooth.js';
import { WhoView } from './who-view.js';
import * as THREE from 'three';
import { CAST, CAST_BY_ID } from './cast.js';
import { customOf, bodyIdOf, sweep } from './custom.js';
import { Actor, hash } from './actor.js';
import { Person, nameTex } from './people.js';
import { CardSet, faceIndex, flatMatrix, FAN_C, cardAtlas, atlasSteps } from './cards.js';
import { tableSteps } from './table.js';
import { bodySteps } from './bodies.js';
import { Q } from './mats.js';
import { HandUI } from './handui.js';
import { Flow } from './flow.js';
import { Reactions } from './reactions.js';
import { Shown } from './shown.js';
import { buildPlace, placeSteps } from './places.js'; // (the room round) the place around the table: the stadium or the room
import { cleanPlace, seatKindOf, emptySeat, gapAngle } from '../places.js';
import { seatGeo, seatMat } from './seat-kinds.js';
import { Bubbles } from './bubbles.js';
import { YouHands } from './youhands.js';
import { Tipsy } from './tipsy.js';
import { createLife } from './small-life.js'; // (22 Dec: a sneeze, a creak, the cat, the clock: silent until he picks them)
import { createEar } from '../table-ear.js'; // (22 Dec: the cards, a thing put back and the stream are heard when they are seen)
import { DrunkView } from './drunk-view.js';
import { Gimmicks } from './gimmicks.js';
import { Roll } from './roll.js'; // (the joint round: the weed tray in use, his hands at it)
import { Things } from './things.js'; // the things you take, carry, throw and knock over (the things round)
import { takeButton } from '../mouse-map.js'; // (the table-life round: which button takes a thing)
import { loadLetters } from './room/loader.js';
// what a place needs to be there before it is built (the room: its builders' versions; without them it stands on placeholders first and is built again)
export const preparePlace = (id) => (cleanPlace(id) === 'soba' ? loadLetters().catch(() => null) : Promise.resolve());
export { loadGlbLooks } from './thing-looks.js'; // (?things=glb: the swap proof)
import { buildLook } from './look.js';
import { buildTurn } from './turn.js';
import { buildCardFx } from './card-fx.js'; // (the game round, 22 Dec: what just happened, on the cloth, without a word)
import { Readable } from './readable.js';
import { lookOf, RED } from './bodies.js';
import { FAB_OF } from './fabric.js';
import { TABLE_Y, TABLE_R, DECK, CARD_T, CARD_W, CARD_H, seatAngle, viewAngle, CAM, setTableFor, arrange, makeBuild } from './rig.js';
import { spring, clamp, lambert } from './gfx.js';
import { SPOTS } from './table-set.js';
import { held, letGo } from './sweep.js'; // (the code round: what the table before this one had on the graphics card is let go of)
import { warm } from './warm.js'; // (the shaders of a game, compiled beside the menu)

const PI = Math.PI;
export { CAM };
// the ones across the table are drawn a little bigger, so they read from your seat
export function farScale(angle, va, n) {
  if (n === 2) return 1.18;
  const off = Math.abs(((angle - (va - PI)) % (2 * PI) + 3 * PI) % (2 * PI) - PI) * 180 / PI;
  return off < 20 ? (n >= 6 ? 1.1 : 1.15) : off < 50 ? (n >= 6 ? 1.03 : 1.1) : off < 75 ? 1.05 : 1.0;
} // close and low: the table fills the lower two thirds (the owner: 'im so far out the table i can barely even see the cards'); measured in test/rig-check.mjs // the director's 1.30 / 1.55 / 22 / 52, pulled back and up a little more: measured so every head is in frame at 2..6 (test/rig-check.mjs)

// POSLEDNJA KARTA's cloud is up for this seat (CONTRACT.md "The cloud"): said and on 1 card, or said with his play still to come
// (2 or more cards); a call made on 1 card after the grace is late (no cloud: he can still be caught)
export const cloudOn = (snap, st) => !!st && !!snap && snap.phase === 'play' && (!!st.saidLast || (!!st.saying && st.count >= 2));

export function createView(canvas, opts = {}) { const g = viewSteps(canvas, opts); let q; while (!(q = g.next()).done); return q.value; }
export function* viewSteps(canvas, opts = {}) { // (a step at a time inside the place he walks in: shared/seat.js)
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

  let stadium = null, placeId = null, emptyChair = null; // the place around the table (view.setPlace below; view.stadium is always the current one)
  yield* atlasSteps(); yield 15;
  const cs = new CardSet(scene, overlay);
  cardAtlas();

  const view = {
    renderer, scene, overlay, camera, cast: CAST.map((c) => ({ id: c.id, name: c.name, color: c.color })),
    actors: [], persons: [], n: 0, you: 0, snap: null, T: 0, camYaw: 0, selecting: null,
    lines: opts.lines || null, audio: opts.audio || null,
  };
  let table = null, hand = new HandUI(view), flow = null, reactions = null, shown = null;
  view.bubbles = new Bubbles(scene, overlay);
  // POSLEDNJA KARTA's cloud (the mpfix round, 18 Dec): drawn from each snapshot alone, so a rebuilt table or a late joiner has it too
  const popNext = new Set(), cloudHold = {}, cloudCount = {}; let cloudFresh = false;
  const look = buildLook(scene, renderer, camera, overlay); view.lookFx = look;
  // the place around the table (the room round, CONTRACT.md "Places"): chosen before the table (setTable({ place }) does it too). A place is a
  // module (places.js): its face is what the stadium always had (orient, ball, update, event, onMatch, parts) and its own look and sound.
  view.setPlace = function (id, made = null) {
    id = cleanPlace(id);
    if (stadium && placeId === id) return stadium;
    const old = held([scene, overlay]);
    if (stadium) { if (view._actsOffMatch) { view._actsOffMatch(); view._actsOffMatch = null; } if (stadium.dispose) stadium.dispose(); }
    stadium = made || buildPlace(id, scene, placeOpts);
    placeId = id; view.stadium = view.place = stadium; view.placeId = id;
    // (the cloth round) a place that dresses the table (the room's Cloth piece): a flip in the lab redresses the table that stands
    if (stadium.onChange && stadium.clothMaker) stadium.onChange((what) => { if (what === 'cloth' && table && table.setCloth) table.setCloth(stadium.clothMaker()); });
    if (view.audio && view.audio.setPlace) view.audio.setPlace(id);
    letGo(old, held([scene, overlay]));
    return stadium;
  };
  const placeOpts = { look, view, picks: opts.roomPicks, onPicks: opts.onRoomPicks };
  view.placeId = null; yield 30;
  const youHands = new YouHands(view, overlay, scene); view.youHands = youHands;
  const gimmicks = new Gimmicks(view); view.gimmicks = gimmicks; const things = new Things(view); view.things = things; const roll = view.roll = new Roll(view); gimmicks.onCarryEnd = (P, c) => things.onCarryEnd(P, c); view.ear = createEar(view); view.life = createLife(view); const tipsy = new Tipsy(canvas, opts.audio); view.tipsy = tipsy; const drunkView = new DrunkView(view); view.drunkView = drunkView;   // (the drunk-high round: his own screen; everyone's bodies and the table's answers)
  tipsy.names = () => { const S = view.snap && view.snap.seats || [], nm = (k) => S[k] && S[k].name || ''; return { me: nm(view.you) || 'TI', others: S.map((_, k) => k).filter((k) => k !== view.you).map(nm) }; }; tipsy.say = (cat) => { const R = view.reactions, L = view.actors.filter((a) => a && !a.human); if (!R || !L.length) return; const a = L[Math.floor(Math.random() * L.length)]; R.say(a, cat, 1, { name: R.nameOf(view.you), force: true }, Math.random, 1); }; youHands.gimmick = gimmicks; // the props on the table that his hand plays with
  view.hand = hand;

  // ------------------------------------------------------------------------------------------------
  view.setTable = (o) => { for (const s of view.tableSteps(o)) void s; };
  view.tableSteps = function* ({ seats, you, place }) { // (a step at a time inside the place: shared/seat.js, seat-play.js)
    if (place != null && (cleanPlace(place) !== placeId)) view.setPlace(place);
    const old = held([scene, overlay]);
    gimmicks.cancel();
    for (const p of view.persons) if (p) p.dispose(scene);
    if (table) table.dispose();
    view.bubbles.clear(); cloudFresh = true; for (const k in cloudHold) delete cloudHold[k]; for (const k in cloudCount) delete cloudCount[k];
    const n = seats.length; view.n = n; view.you = you;
    setTableFor(n);
    view.actors = []; view.persons = [];
    const used = new Set(), specs = [];
    for (const s of seats) {
      if (s.seat === you) continue;
      const P = customOf(s.cast); let spec = P ? P.spec : CAST_BY_ID[s.cast]; if (!spec || (used.has(spec.id) && !P)) spec = CAST.find((c) => !used.has(c.id));
      used.add(spec.id); specs[s.seat] = spec;
    }
    const angles = arrange(n, you, specs.map((sp) => sp && makeBuild(sp).seatR));
    view.angles = angles;
    for (const s of seats) {
      if (s.seat === you) { view.actors[s.seat] = null; continue; }
      const spec = specs[s.seat];
      const a = new Actor(spec, s.seat, n, hash(opts.seed || 1, s.seat), you, angles[s.seat], farScale(angles[s.seat], seatAngle(you, n), n), seatKindOf(placeId, s.seat));
      a.name = s.name || spec.name; a.human = !!s.human; yield* bodySteps(spec, Q.low); yield 25;
      view.actors[s.seat] = a; view.persons[s.seat] = new Person(a, scene);
    }
    // the open seat (the room: one chair stands empty while fewer than six sit): in the gap between the last seat and seat 0, a little back from the table
    if (emptyChair) { scene.remove(emptyChair); emptyChair.material.dispose(); emptyChair = null; }
    { const es = emptySeat(placeId, n);
      if (es) {
        const full = []; for (let q = 0; q < n; q++) full[q] = q === you ? seatAngle(you, n) : angles[q];
        const th = gapAngle(full, n), R = TABLE_R + 0.34;
        emptyChair = new THREE.Mesh(seatGeo(es.kind), seatMat());
        emptyChair.matrixAutoUpdate = false; emptyChair.matrix.makeRotationY(th + PI + 0.28).setPosition(Math.sin(th) * R, 0, Math.cos(th) * R); emptyChair.matrixWorldNeedsUpdate = true; emptyChair.frustumCulled = false;
        emptyChair.userData.kind = es.kind; scene.add(emptyChair);
      } }
    yield 15; { const me = seats.find((s) => s.seat === you), sp = customOf(me && me.cast)?.spec || CAST_BY_ID[me && me.cast] || CAST[0], L = lookOf(sp.id); youHands.setLook(L.redface ? RED : sp.skin, L.sleeveCol || sp.shirt, L.sleeve ?? 1, FAB_OF[L.collar] ?? 1, bodyIdOf(sp.id)); }
    if (view.turnFx) view.turnFx.dispose(); view.turnFx = buildTurn(view, scene); if (view.cardFx) view.cardFx.dispose(); view.cardFx = buildCardFx(view, scene);
    yield 10; table = yield* tableSteps(scene, n, you, (seat) => (seat === you ? seatAngle(you, n) : angles[seat] ?? viewAngle(seat, n, you)), stadium && stadium.clothMaker ? stadium.clothMaker() : null);
    // the camera: your head
    const a = seatAngle(you, n); view.camYaw = a;
    // your head: 1.30 up, 1.55 back from the centre, looking down 22 degrees (the director's framing)
    view.eye = new THREE.Vector3(Math.sin(a) * CAM.back, CAM.up, Math.cos(a) * CAM.back);
    for (const p of view.persons) if (p && p.tag) { const e = p.a.seatM.elements, k = Math.max(1, Math.min(1.7, Math.hypot(e[12] - view.eye.x, e[14] - view.eye.z) / 1.9)); p.tag.scale.multiplyScalar(k); } // (the looks round: a name across the table is as easy to read as one beside him)
    // where the props stand (table.js puts them at the two sides, 0.4 of a half turn from you, 0.5 out)
    W.props = [a - PI * 0.4, a + PI * 0.4].map((b) => ({ x: Math.sin(b) * 0.5, z: Math.cos(b) * 0.5, r: 0.1 }));
    view.look = new THREE.Vector3(Math.sin(a) * (CAM.back - (CAM.up - TABLE_Y) / Math.tan(CAM.down)), TABLE_Y, Math.cos(a) * (CAM.back - (CAM.up - TABLE_Y) / Math.tan(CAM.down)));
    stadium.orient(a);
    yield* things.attachSteps(); yield 15; // (before the gimmicks: the bottles and the radio are its entries)
    gimmicks.attach(); roll.attach(); yield 15;
    const oldFlow = flow;
    flow = new Flow(view, cs, hand);
    // (mpfix) his cards lying on the heap waiting for the engine's word stay there when the table is rebuilt (a friend joining or
    // leaving): the new picture lost them, they went back to his hand and then flew to the pile, hopping
    if (oldFlow) { for (const [id, p] of oldFlow.pending) flow.pending.set(id, p); flow.touchSeq = oldFlow.touchSeq || 0; }
    yield 8; reactions = new Reactions(view, flow);
    shown = new Shown(view);
    view.flow = flow; view.reactions = reactions; view.pileFx = flow.fx; view.shown = shown;
    view.readable = new Readable(view, flow); // what the others do, readable from here (readable.js)
    letGo(old, held([scene, overlay])); sweep(seats.map((s) => s.cast));
    resize();
  };
  // nobody at the table (the menu): the people, the table and everything on it go; the place stays. The next setTable() builds a table as the first one did
  view.clearTable = function () {
    const old = held([scene, overlay]);
    gimmicks.cancel(); for (const p of view.persons) if (p) p.dispose(scene);
    if (table) table.dispose(); table = null; if (view.turnFx) view.turnFx.dispose(); view.turnFx = null;
    if (emptyChair) { scene.remove(emptyChair); emptyChair = null; }
    view.bubbles.clear(); view.actors = []; view.persons = []; view.n = 0; view.you = 0; view.snap = null; view.eye = null; view.look = null;
    flow = reactions = shown = null; view.flow = view.reactions = view.pileFx = view.shown = view.readable = null;
    things.attach(); gimmicks.attach(); hand.set([], null); W.actors = view.actors; W.turn = -1;
    letGo(old, held([scene, overlay]));
  };
  view.warm = (o) => warm(view, o);

  // (the online round, 22 Dec) the same people in the same chairs, only a name or who plays one of them changed (a friend sat down, dropped, came
  // back): nothing is built again. False: it has to be (view.setTable)
  view.setPeople = function ({ seats, you, place }) {
    if (!flow || view.n !== seats.length || view.you !== you || (place != null && cleanPlace(place) !== placeId)) return false;
    for (const s of seats) if (s.seat !== you && (!view.actors[s.seat] || view.actors[s.seat].spec.id !== s.cast)) return false;
    for (const s of seats) {
      const a = view.actors[s.seat], p = view.persons[s.seat]; if (!a) continue;
      if (s.name && s.name !== a.name) { a.name = s.name; const tex = nameTex(a.name, a.spec.shirt); if (view.turnFx && view.turnFx.renamed) view.turnFx.renamed(s.seat, tex); else { p.tag.material.map = tex; p.tag.material.needsUpdate = true; } }
      if (a.human && !s.human) { delete remote[s.seat]; if (a.remoteOn) { a.remoteOn = false; a.setMove(-1, 'rest', {}, 0.2); } }
      a.human = !!s.human;
    }
    return true;
  };
  // how everyone is (net/session.js `who`): away, a bad line, gone with a bot in his chair: the note on his forehead and the word over his name (who-view.js)
  view.setWho = (rows) => { if (!whoView) whoView = new WhoView(view, scene); whoView.set(rows); };
  let whoView = null;
  view.apply = function (snap) { view.snap = snap; roll.apply(snap); things.apply(snap); if (snap && snap.seats) { drunkView.apply(snap); const me = snap.seats[view.you]; tipsy.setMine(me && me.dk, snap.now, tipsy.t, !!snap.pause); } if (view.turnFx) view.turnFx.applied(); gimmicks.beerApply(snap); // (the beers: which bottles stand, his own last throw; the phones: one held that this screen never saw taken)
    if (snap && snap.seats) clouds(snap); if (flow) flow.apply(snap); if (reactions) reactions.apply(snap); if (view.readable) view.readable.apply(snap); };
  // the cloud over everyone who said it, on every screen (CONTRACT.md "The cloud"): said and on 1 card (saidLast), or said and his
  // play still to come (saying, 2 or more cards); only during play (at the round's end it would cover the winner's name on the big
  // screen, JUDGE-2 item 6). It used to be switched on by the lastcard event and off by the snapshot in the same delivery (said on 2
  // cards: never seen), and a rebuilt table (a friend joining) lost it until the next state came. His own: a plate over his fan.
  function clouds(snap) {
    const fresh = cloudFresh; cloudFresh = false;
    for (const st of snap.seats) {
      if (st.saidLast === undefined) continue;
      const on = cloudOn(snap, st), pop = popNext.has(st.seat), was = cloudCount[st.seat];
      popNext.delete(st.seat); cloudCount[st.seat] = st.count;
      if (st.seat === view.you) { view.bubbles.setMine(on, { pop: on && pop, instant: fresh }); continue; }
      const a = view.actors[st.seat]; if (!a) continue;
      const c = view.bubbles.last.get(st.seat), wasOn = !!(c && c.on);
      // drawing back up from 1 card: the cloud stays until that card is in his hand (else he shows 1 card and no cloud for a moment)
      if (!on && wasOn && snap.phase === 'play' && was != null && st.count > was) { if (!cloudHold[st.seat]) cloudHold[st.seat] = view.T + 1.5; continue; }
      if (on) delete cloudHold[st.seat]; else if (cloudHold[st.seat] && snap.phase === 'play') continue;
      delete cloudHold[st.seat];
      view.bubbles.setLast(a, on, { pop: on && pop, instant: fresh });
    }
  }
  view.event = function (ev) {
    if (ev.type === 'point' && ev.by === view.you) youHands.point(ev.target ?? -1);
    if (ev.type === 'drunk' && ev.seat === view.you) { tipsy.event(ev); if (ev.act === 'out' || ev.act === 'dead') { things.passOut(); hand.drag = null; hand.picked = []; down = null; if (gimmicks.cur) gimmicks.cancel(); } }   // (the drunk-high round: OUT or DEAD, his hand lets go of everything)
    drunkView.event(ev);
    roll.event(ev); things.event(ev); // (first: a glass a bot is about to drink from is stood up where the bot's arm will go)
    if (ev.type === 'prop') gimmicks.event(ev);
    // your own card that came back (a bounce) ends the hold your drag started (sendHoldOut below); a play ends it by itself
    if (ev.seat === view.you && (ev.type === 'bounce' || ev.type === 'play')) { if (ev.type === 'bounce' && holdOut) onIntent({ type: 'unhold' }); holdOut = false; }
    if (view.readable) view.readable.event(ev);
    if (flow) flow.event(ev); if (reactions) reactions.event(ev); if (shown) shown.event(ev); stadium.event(ev, view); look.event(ev); if (view.turnFx) view.turnFx.event(ev); if (view.cardFx) view.cardFx.event(ev); hand.event(ev);
    // he said it: the snapshot that comes with this event puts the cloud up (clouds()); this makes it the announcement, big
    if (ev.type === 'lastcard') popNext.add(ev.seat);
  };

  // ------------------------------------------------------------------------------------------------
  const W = { T: 0, cam: new THREE.Vector3(), pile: new THREE.Vector3(0, TABLE_Y, 0), deck: new THREE.Vector3(DECK.x, TABLE_Y + 0.03, DECK.z), turn: -1, actors: null, you: 0, ball: new THREE.Vector3() };
  view.W = W;
  const _hitV = new THREE.Vector3();
  const shake = { x: 0, v: 0 }, breathe = { t: 0 }; let slamAt = 0;
  let last = performance.now();
  // (the looks round 2, move) what stands on the table now, for the hands people rest on it (actor.js keepClear): x, z and how round, 5 times a second
  const STAND = []; let standAt = -9;
  function standing() {
    if (view.T - standAt < 0.2 && view.T >= standAt) return; standAt = view.T; let n = 0; const L = things.list || {};
    for (const id in L) { const T = L[id]; if (T.by >= 0 || !T.e || !T.e.group || ((T.K.h < 0.03 || T.K.flat) && T.kind !== 'phone')) continue; const p = T.e.group.position; if (Math.hypot(p.x, p.z) > TABLE_R + 0.05) continue; const o = STAND[n] || (STAND[n] = { x: 0, z: 0, r: 0 }); o.x = p.x; o.z = p.z; o.r = T.kind === 'phone' ? 0.06 : (T.K.colR || T.K.r); const s = T.e.group.scale.x || 1; o.r *= s; o.h = T.K.h * s; n++; }
    STAND.length = n; W.things = STAND;
  }
  view.frame = function (dt) {
    if (!(dt >= 0)) dt = 1 / 60; dt = Math.min(dt, 0.1);
    view.T += dt; view.dt = dt;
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
      if (view.drinkTilt) camera.rotateX(view.drinkTilt);   // (the grips round: his head tips back while he drinks: things.js HOLD.TILT)
      tipsy.cam(camera); // (a drunk head sways; a high one breathes: his 20:16)
      camera.updateMatrixWorld(true);
    }
    W.T = view.T; W.cam.copy(camera.position); W.actors = view.actors; W.you = view.you; W.turn = view.snap ? view.snap.turn : -1;
    stadium.ball(W.ball);
    standing();
    if (flow) flow.pre(dt, W);
    if (reactions) reactions.update(dt, W);
    remoteHands(); if (whoView) whoView.update(dt);
    for (const a of view.actors) if (a) a.update(dt, W);
    // a hand that slaps or a fist that pounds the table is heard when it lands, from the side of the one doing it (21 Dec, his 23:13 "it just
    // fires off randomly": the sound used to pick its own people at its own moments, not the ones he saw)
    for (const a of view.actors) if (a && a.tableHit) {
      const h = a.tableHit; a.tableHit = null; if (stadium && stadium.hit) stadium.hit(h.k * (h.fist ? 1 : 0.7)); /* (the room feels it: room/life.js) */ if (!view.audio || !view.audio.play) continue;
      const m = a.seatM ? a.seatM.elements : a.mat.elements, side = _hitV.set(m[12], 0, m[14]).applyMatrix4(camera.matrixWorldInverse).x;
      try { view.audio.play(h.fist ? 'table_bang' : 'table_slap', { gain: 0.35 + 0.6 * h.k, hit: h.k, pan: Math.max(-0.7, Math.min(0.7, side / 1.6)), seat: a.seat }); } catch (e) { /* sound is optional */ }
    }
    for (const p of view.persons) if (p) p.update(dt);
    for (const k in cloudHold) { const a = view.actors[k]; if (!a || view.T > cloudHold[k] || a.count > 1) { if (a && !(view.snap && cloudOn(view.snap, view.snap.seats[k]))) view.bubbles.setLast(a, false); delete cloudHold[k]; } }
    if (view.turnFx) view.turnFx.update(dt); if (view.cardFx) view.cardFx.update(dt);
    view.bubbles.cam = camera; view.bubbles.update(dt, view.persons); view.bubbles.updateMine(dt, mineAt());
    if (view.readable) view.readable.update(dt);
    if (flow) flow.update(dt, W);
    things.update(dt); gimmicks.update(dt); roll.update(dt); if (!opts.headless) tipsy.update(dt); drunkView.update(dt); handLag();
    sendHoldOut(); runDownWait();
    youHands.update(dt);
    hand.update(dt, cs);
    cs.commit(dt);
    if (table) { table.update(dt, W.turn, view.snap ? view.snap.dir : 1, flow ? flow.threat() : false, view.snap); if (table.out.slam) { table.out.slam = 0; slamAt = view.T + 0.3; } }
    if (slamAt && view.T >= slamAt) { slamAt = 0; view.kick(1.2); }
    stadium.update(dt, view);
    view.ear.update(dt); view.life.update(dt);
    if (!view.noRender) view.render();
    if (renderer && view.T > 3 && !tipsy.fx.built && !view.noRender) tipsy.fx.prime(renderer);   // (his drunk picture's shader, ready before the first sip)
  };
  view.kick = (k) => { shake.v += k * 6; tipsy.flinch(k); };
  view.beerRefused = (m) => gimmicks.beerRefused(m); // (the page: the engine refused his throw; his hand puts the bottle back)
  // (the phone round) his phone: is it up in front of him; a key while it is (true: the phone's); lower it (Esc's first press); a left click lowers it
  // and puts it down (index.js onDown); main.js sets view.onPhoto (a photo for the frame's list, in SOBA)
  view.phoneUp = () => things.phoneUp();
  view.phoneKey = (e) => things.phKey(e);
  view.phoneLower = () => { if (!things.phoneUp()) return false; things.phLower(true); return true; };   // (fixes3: Esc puts it back where it was taken from)
  // the things (CONTRACT.md "Things"; the glass fix): the right button pressed (down) or let go: while he holds something it drinks (held) or turns
  // the radio on/off; with his hand empty things.js rightAt (false: not the things': a card turns, the pile is squared);
  // the hint by his hand; the host's world or a friend's stream of the moving things, a refusal from the host
  view.rolling = () => roll.mine; view.rollLeave = () => roll.leave(); view.rollRefused = (m) => roll.refused(m);   // (the joint round: he is at the tray; Esc and C leave it)
  view.thingRight = (cx, cy, isDown, pretend = false) => { if (roll.mine) return true; if (isDown) pressAt(pretend ? null : performance.now()); if (!isDown) { things.rightUp(); return !!things.holding(); } if (things.holding()) return things.rightDown(); if (hand.drag || down) return false; toNdc({ clientX: cx, clientY: cy }); if (hand.pick(ndc) >= 0 || (flow && flow.deckHit(ndc))) return false; return things.rightAt(ndc.clone(), pretend ? null : performance.now()); };
  view.heldBack = () => things.heldBack(); view.phoneTypes = () => things.phoneTypes();   // (round 3: Esc with a thing in his hand; are the phone's apps open)   // (the drinks round: the right button does nothing to things while a card is dragged or pressed)
  view.thingHint = () => roll.hint() || things.hint();
  view.thingPoses = (m) => things.poses(m);
  view.thingRefused = (m) => things.refused(m);
  view.setThingsWorld = (W) => things.setWorld(W);
  // his own POSLEDNJA KARTA plate: over the top edge of the middle of his own fan (camera space -> world), clear of the buttons
  const _ms = {}, _ms2 = {}, _mw = new THREE.Vector3();
  function mineAt() {
    const n = hand.cards.length; if (!camera) return null;
    if (!n) { const t = flow && flow.mineDown() ? flow.downTop(view.you, _mw) : null; if (t) t.y += 0.09; return t; } // (the down round) over his stack while his cards lie down
    hand.layout(Math.floor((n - 1) / 2), n, _ms); hand.layout(Math.ceil((n - 1) / 2), n, _ms2);
    _mw.set((_ms.x + _ms2.x) / 2, Math.max(_ms.y, _ms2.y) + CARD_H * 0.5 + 0.05, Math.max(_ms.z, _ms2.z) + 0.004);
    return _mw.applyMatrix4(camera.matrixWorld);
  }
  // his own fan as drawn at rest, in px (CONTRACT.md "Optional, new": the page puts POSLEDNJA KARTA at its right end and DALJE above its
  // middle, so neither sits on a row's corners once the fan takes two rows or more: the fan round, 19 Dec). The slots, not the cards
  // themselves: a card under the mouse rises, and the buttons must not bob with it.
  const _hb = {}, _hbm = new THREE.Matrix4(), _hbp = new THREE.Vector3();
  view.handBox = function () {
    const n = hand.cards.length; if (!n || !camera) return null;
    const w = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height;
    camera.updateMatrixWorld();
    let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
    for (let i = 0; i < n; i++) {
      hand.layout(i, n, _hb); hand.camMatrix(_hbm, _hb.x, _hb.y, _hb.z, _hb.rot, -0.2 - _hb.row * 0.04, _hb.k);
      for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        _hbp.set(cx * CARD_W / 2, 0, cz * CARD_H / 2).applyMatrix4(_hbm).project(camera);
        const px = (_hbp.x + 1) / 2 * w, py = (1 - _hbp.y) / 2 * h;
        l = Math.min(l, px); r = Math.max(r, px); t = Math.min(t, py); b = Math.max(b, py);
      }
    }
    return { left: Math.max(0, l), right: Math.min(w, r), top: Math.max(0, t), bottom: Math.min(h, b) };
  };
  view.render = function () {
    if (!renderer) return;
    look.preRender(view);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    if (overlay.visible && !tipsy.noHands()) renderer.render(overlay, camera);
    tipsy.draw(renderer, hand.mouse);   // (drunk or high: one pass over the finished frame, tipsy-fx.js; sober nothing)
  };

  // KVALITET: 0 NIZAK, 1 SREDNJI, 2 VISOK (look.js setQuality; mats.js Q for what draws a lighter version of itself)
  view.setQuality = (q) => { view.quality = q; look.setQuality(q); resize(); };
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
  let down = null, frameHover = false;
  // how long the button that is down has been held, in seconds: by the mouse's own times where there is a real mouse (a frame at 3 a second moves the view's
  // clock 0.3 s at once, so every quick click read as a hold: the 22 Dec fix), by the view's clock for the pretend mouse. up: until it was let go
  view.pressTs = null; view.upTs = null;
  const pressAt = (ts) => { view.pressTs = ts > 0 ? ts : null; view.upTs = null; };
  view.heldFor = (t0) => (view.pressTs == null ? view.T - t0 : ((view.upTs ?? performance.now()) - view.pressTs) / 1000);
  // HOLDING (CONTRACT.md "Holding a card out of the fan"): a card carried out of your fan and kept over the table for HOLD_AFTER s
  // tells the table (intent 'hold', with how long it has been out), so that after 2 s everyone sees it. A quick play never sends one.
  const HOLD_AFTER = 0.8; let holdOut = false;
  function sendHoldOut() {
    const d = hand.drag; if (!d || d.holdSent || d.t0 == null || view.T - d.t0 < HOLD_AFTER) return;
    d.holdSent = true; holdOut = true;
    onIntent({ type: 'hold', cards: d.ids.slice(), ago: +(view.T - d.t0).toFixed(2) });
  }
  // (the drunk-high round) the real mouse, as his drawn hand has it: up to 0.25 s behind and drifting (tipsy.hand()); a click lands where the
  // solid drawn hand is. Every real input passes here (the canvas's listeners, main.js's right button through view.drawnXY); OUT or DEAD: none.
  const _bent = { x: 0, y: 0 }, realQ = []; let lastReal = null, lastDrawn = null;
  function drawn(e) {
    const H = tipsy.hand(); if (!(H.lag > 0) && !H.dx && !H.dy && !tipsy.bent) { if (tipsy.any) tipsy.bendXY(e.clientX, e.clientY, canvas.getBoundingClientRect(), _bent); return e; }
    const now = performance.now(), want = now - H.lag * 1000, r = canvas.getBoundingClientRect();
    let x = e.clientX, y = e.clientY;
    if (H.lag > 0 && realQ.length) { let i = realQ.length - 1; while (i > 0 && realQ[i - 1][0] > want) i--; const q = realQ[Math.max(0, i - 1)], q2 = realQ[i]; if (q2[0] <= want) { x = q2[1]; y = q2[2]; } else if (q[0] >= want || q === q2) { x = q[1]; y = q[2]; } else { const k = (want - q[0]) / (q2[0] - q[0]); x = q[1] + (q2[1] - q[1]) * k; y = q[2] + (q2[2] - q[2]) * k; } }
    tipsy.bendXY(x + H.dx * r.width, y + H.dy * r.height, r, _bent);   // (the picture is bent: he points at what he sees there)
    return { clientX: _bent.x, clientY: _bent.y, button: e.button, buttons: e.buttons, pointerId: e.pointerId, timeStamp: e.timeStamp, type: e.type };
  }
  function noteReal(e) { if (e.clientX == null) return; const now = performance.now(); realQ.push([now, e.clientX, e.clientY]); while (realQ.length > 2 && realQ[1][0] < now - 600) realQ.shift(); lastReal = e; }
  view.drawnXY = (e) => { const d = atHand(e); return { x: d.clientX, y: d.clientY }; };
  view.inputOff = () => tipsy.inputOff();
  // every frame: the drawn hand goes on to where the real one was (the lag), even with the mouse still
  function handLag() { const H = tipsy.hand(); if (!lastReal || !hand.mouseIn || H.off || (!(H.lag > 0) && !H.dx && !H.dy && !tipsy.bent && !handLag.was)) return; handLag.was = H.lag > 0 || !!H.dx || !!H.dy || tipsy.bent; const d = drawn(lastReal); onMoveIn({ clientX: d.clientX, clientY: d.clientY, timeStamp: performance.now() }); }
  function onMove(e) { if (tipsy.inputOff()) return; noteReal(e); onMoveIn(drawn(e)); }
  function onMoveIn(e) {
    lastDrawn = e;
    toNdc(e);
    if (view.armLocked) return; // a wheel is open: his arm stays where it was (pointing), the mouse only swings the wheel (his 20:10)
    hand.mouse.copy(ndc); hand.mouseIn = true;
    if (down && !hand.drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7 && down.id >= 0 && hand.byId.has(down.id)) {
      const ids = hand.picked.includes(down.id) ? hand.picked.slice() : [down.id];
      hand.drag = { ids, px: 0, pz: 0, vx: { x: 0, v: 0 }, t0: view.T };
      hand.hover = -1;
    }
    if (!hand.drag) hand.hover = hand.pick(ndc);
    if (flow) { flow.hoverDeck(ndc); hand.overDeck = hand.hover < 0 && !hand.drag && flow.deckHit(ndc); }
    hand.overSeat = hand.hover < 0 && !hand.drag ? view.seatAt(e.clientX, e.clientY) : -1;
    roll.move(ndc); roll.hover(hand.hover < 0 && !hand.overDeck ? ndc : null);
    things.move(e.clientX, e.clientY, ndc, e.timeStamp); things.hover(hand.hover < 0 && !hand.overDeck ? ndc : { x: 9, y: 9 });
    gimmicks.hoverAt(hand.hover < 0 && !hand.overDeck ? ndc : { x: 9, y: 9 }); // a prop under the mouse lifts a hair (never over a card or the deck)
    if (stadium && stadium.hover) { const h = !!(hand.hover < 0 && !hand.overDeck && !hand.drag && stadium.hover(ndc, camera)); if (h !== frameHover) { frameHover = h; if (!view.selecting) canvas.style.cursor = h ? 'pointer' : ''; } } // (the room: the frame is clickable)
    hand.overPerson = hand.overSeat >= 0;
    if (gimmicks.pend || things.press) gimmicks.aim(hand.overSeat); // (a seed held in his hand, or a thing (the glass fix): the person under the mouse is the one it is aimed at)
    // (the glass fix) the left button pressed or let go while the right one is down comes as a move (pointer events: only the first button is a down)
    if (e.button === 0 && e.buttons != null) { if (e.buttons & 1) onDownIn(e); else onUpIn(e); }
  }
  function onDown(e) { if (tipsy.inputOff()) return; noteReal(e); onDownIn(atHand(e)); }
  // a press or a let-go lands where the solid drawn hand is now (the last place it was drawn), not where the mouse is
  function atHand(e) { const d = drawn(e); if (d === e || !lastDrawn) return d; return { ...d, clientX: lastDrawn.clientX, clientY: lastDrawn.clientY }; }
  function onDownIn(e) {
    if (e.button === 0) hand.leftDown = true;
    pressAt(e.timeStamp);
    const TB = takeButton().button;   // (the table-life round: the things' take button from the mouse map, src/mouse-map.js; the cards are the left button's)
    if (e.button !== 0) { if (e.button === TB) { toNdc(e); if (hand.pick(ndc) < 0 && !(flow && flow.deckHit(ndc)) && things.down(ndc, e.clientX, e.clientY, e.timeStamp)) { try { canvas.setPointerCapture && e.pointerId != null && canvas.setPointerCapture(e.pointerId); } catch (err) { /* a pretend mouse */ } } } return; }
    toNdc(e);
    if (things.phLeftClick()) return;   // (the phone round: his phone up: a left click anywhere lowers it and puts it down in front of him; nothing else happens)
    const id = hand.pick(ndc);
    // (the down round) his cards lying face down: a click on them picks them up (before any prop: the stack lies nearer)
    if (roll.mine && !(id >= 0) && !(flow && flow.deckHit(ndc))) { roll.down(ndc, !!(flow && flow.mineDown() && flow.downHit(ndc))); try { canvas.setPointerCapture && e.pointerId != null && canvas.setPointerCapture(e.pointerId); } catch (err) { /* a pretend mouse */ } return; }   // (the joint round: at the tray the left button is his hands'; a quick click on his cards, which lie under the work, picks them up: roll.js)
    if (roll.mine && !(flow && flow.mineDown())) roll.leave();   // (a card or the deck with nothing laid down: he leaves the tray)
    if (id < 0 && flow && flow.mineDown() && flow.downHit(ndc)) { if (gimmicks.cur) gimmicks.cancel(); flow.setMyDown(false); return; }
    // a click on the deck while they are down picks them up and the draw goes on
    if (gimmicks.cur && (id >= 0 || (flow && flow.deckHit(ndc)))) gimmicks.cancel(); // a card or the deck: the hand is the game's again
    else if (id < 0 && !(flow && flow.deckHit(ndc)) && TB === 0 && things.down(ndc, e.clientX, e.clientY, e.timeStamp)) { try { canvas.setPointerCapture && e.pointerId != null && canvas.setPointerCapture(e.pointerId); } catch (err) { /* a pretend mouse */ } return; } // a thing on the table: taken (or, while he holds one, its use or a drag to set it down)
    else if (id < 0 && !(flow && flow.deckHit(ndc)) && roll.down(ndc)) return;   // (the tray: he takes it)
    else if (id < 0 && !(flow && flow.deckHit(ndc)) && gimmicks.click(ndc)) { try { canvas.setPointerCapture && e.pointerId != null && canvas.setPointerCapture(e.pointerId); } catch (err) { /* a pretend mouse */ } return; } // a prop on the table: a gimmick (never over a card or the deck; a prop is nearer than the person behind it)
    else if (id < 0 && !(flow && flow.deckHit(ndc)) && stadium && stadium.click && view.seatAt(e.clientX, e.clientY) < 0 && stadium.click(ndc, camera)) return; // (the room round: a click on the picture frame on the wall flips its pictures; nobody stands in the way)
    if (id < 0 && flow && flow.mineDown() && flow.deckHit(ndc) && flow.cutAt(ndc) === null) flow.setMyDown(false);
    down = { x: e.clientX, y: e.clientY, id }; hand.pressing = id >= 0;
    if (id < 0 && flow && flow.deckHit(ndc)) { const at = flow.cutAt(ndc); if (at !== null) onIntent({ type: 'cut', at }); else onIntent({ type: 'draw' }); down = null; }
    else if (id < 0 && flow && flow.fx && !hand.drag && hand.picked.length === 0 && flow.fx.pileHit(ndc)) { down.peek = flow.fx.mineDown(); } // the pile, with nothing of his picked: a peek while held (the pile round)
    try { canvas.setPointerCapture && e.pointerId != null && canvas.setPointerCapture(e.pointerId); } catch (err) { /* a pretend mouse */ }
  }
  function onUp(e) { if (tipsy.inputOff()) return; onUpIn(atHand(e)); }
  function onUpIn(e) {
    if (e.timeStamp > 0) view.upTs = e.timeStamp;
    const TB = takeButton().button;
    if (e.button != null && e.button !== 0 && e.button !== TB) return; // (the right button's own handler is the page's: throw, flip, tidy)
    if (e.button != null && e.button !== TB && things.press) return;   // (the take button holds a thing: only its let-go puts it down)
    if (e.button != null && e.button !== 0 && !things.press) return;
    hand.pressing = false; if (e.button == null || e.button === 0) hand.leftDown = false;
    if (roll.mine && roll.up()) return;
    if (things.press) { toNdc(e); let seat = e.clientX != null ? view.seatAt(e.clientX, e.clientY) : -1; toNdc(e); if (seat < 0) seat = hand.overSeat; things.up(ndc, e.timeStamp, seat); return; } // (round 3: let go, it is put down, over a person in front of him; swung, it flies)
    if (gimmicks.pend) { toNdc(e); gimmicks.release(); return; } // (the bowl: a quick click or a held seed let go)
    if (!down) return;
    if (down.peek !== undefined) { if (down.peek && flow && flow.fx) flow.fx.mineUp(); down = null; return; } // (the peek ends the moment he lets go)
    toNdc(e);
    if (hand.drag) {
      const d = hand.drag; hand.drag = null;
      const p = hand.tablePoint(ndc, TABLE_Y, new THREE.Vector3());
      if (p && Math.hypot(p.x, p.z) < TABLE_R + 0.35 && ndc.y > -0.55) { flow.dropYours(d.ids, p); youHands.slapNow(); things.cardPlayed(); }
      else { /* back into the hand: the springs carry it */ if (d.holdSent) { onIntent({ type: 'unhold' }); holdOut = false; } }
      hand.picked = [];
    } else if (down.id >= 0) {
      const i = hand.picked.indexOf(down.id);
      if (i >= 0) hand.picked.splice(i, 1); else if (hand.picked.length < 4) hand.picked.push(down.id);
    }
    down = null;
  }
  // a pretend mouse (for filming): type 'move' | 'down' | 'up' | 'rdown' | 'rup' at ndc x, y
  view.simPointer = (type, x, y) => {
    const r = canvas.getBoundingClientRect();
    const e = { clientX: r.left + (x + 1) / 2 * r.width, clientY: r.top + (1 - y) / 2 * r.height, button: 0, pointerId: 1 };
    if (type === 'move') onMove(e); else if (type === 'down') { onMove(e); onDown(e); } else if (type === 'rdown' || type === 'rup') { onMove(e); return view.thingRight(e.clientX, e.clientY, type === 'rdown', true); } else { onMove(e); onUp(e); } // (rdown, rup: the right button, as the page's handler sends it to the things)
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointerleave', () => { hand.mouseIn = false; hand.hover = -1; });
  canvas.addEventListener('pointercancel', () => { if (down && down.peek && flow && flow.fx) flow.fx.mineUp(); down = null; hand.pressing = false; if (things.press) things.up(hand.mouse.clone(), performance.now()); });
  const onBlur = () => { hand.leftDown = false; if (roll.mine) roll.release(); if (flow && flow.fx && flow.fx.peeking) { flow.fx.mineUp(); down = null; } if (things.press) { things.rightUp(); things.up(hand.mouse.clone(), performance.now()); } }; // (the release would never come: what he holds goes down where his hand is)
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
    // (the grips round: a grip's pose goes out as the stream's nearest shape: a pinch for the small things, open for the rest; the thing he holds sends its own grip)
    const sh0 = youHands.handR && youHands.handR.userData.shape || 'open', sh = /^g:(seed|joint|cigar)$/.test(sh0) ? 'pinch' : /^g:/.test(sh0) ? 'open' : sh0, holding = hand.drag ? hand.drag.ids.length : 0;
    const r2 = (v) => +v.toFixed(2); // (1 cm: the other screens smooth it; finer only sends the camera's breathing)
    if (hand.hover >= 0 && !hand.drag) { const ids = hand.cards.map((e) => e.id), i = ids.indexOf(hand.hover); return { seat: view.you, where: 'fan', x: r2(ids.length > 1 ? i / (ids.length - 1) : 0.5), z: 0, y: 0, shape: sh, holding }; }
    // a person: only once it is a point (the mouse rested on him 0.25 s: the `point` intent), so a hand waved across the table does
    // not flick from face to face on the other screens; by seat: every screen seats him in its own place
    const me = view.snap.seats && view.snap.seats[view.you], pointing = me && me.pointing != null ? me.pointing : -1;
    if (hand.overSeat >= 0 && hand.overSeat === pointing && view.actors[hand.overSeat]) return { seat: view.you, where: 'air', x: 0, z: 0, y: 0, to: hand.overSeat, shape: 'point', holding };
    const p = hand.overSeat >= 0 ? null : hand.tablePoint(hand.mouse, TABLE_Y, _mh);
    if (p && Math.hypot(p.x, p.z) < TABLE_R + 0.05) return { seat: view.you, where: hand.overDeck ? 'deck' : 'table', x: r2(clamp(p.x, -1.2, 1.2)), z: r2(clamp(p.z, -1.2, 1.2)), y: r2(TABLE_Y), shape: sh === 'point' ? 'open' : sh, holding };
    // anywhere else (over the crowd, the sky, off the table's edge, passing over a face): the hand itself, FREE, where it is relative to
    // his own eyes in his seat's frame: x his right, y up, z toward the table's middle (metres). Any body can put a hand there (the hands round)
    const a = view.camYaw, d = _mh.copy(youHands.handW).sub(camera.position), c = Math.cos(a), sn = Math.sin(a);
    return { seat: view.you, where: 'free', x: r2(d.x * c - d.z * sn), y: r2(d.y), z: r2(-d.x * sn - d.z * c), shape: sh, holding };
  };
  // his selection (the cards clicked up in his own fan), ids only, for the other screens (net/session.js 'sel')
  view.mySel = () => hand.picked.slice();
  view.setSel = (seat, ids, n) => { if (view.readable) view.readable.setSel(seat, ids, n); };
  const remote = {};
  // (the online round, 22 Dec: a hand is played back at its sender's own pace, however unevenly the line brings it: net/smooth.js. view.sinceFrame,
  // set by the page: how long after the last frame it is now, so a slow PC's frames don't count as the line's)
  view.setHand = function (seat, h) {
    if (seat === view.you || !h) return;
    const r = remote[seat] || (remote[seat] = { track: new HandTrack(), t: 0, g: {} });
    r.track.push(h, view.T + (view.sinceFrame ? view.sinceFrame() : 0));
    r.t = view.T;
  };
  // A point on the table as the SENDER's screen draws it, onto this screen. Every screen seats the others on its own arc (rig.js
  // arrange), so a point by his own cards there is somewhere else here: the angle is carried between the two seats it lies between
  // (the same share of that gap, as shared-layout.js places the props), the distance from the middle kept. The middle of the table
  // (the pile, the deck) is in the same place on every screen, so inside it the point is kept as it is; between the two it blends.
  const _thS = [], _thV = [];
  const TAU = 2 * PI, wrap = (x) => ((x % TAU) + TAU) % TAU;
  function warpFrom(sender, x, z, out) {
    const n = view.n, r = Math.hypot(x, z);
    if (n < 2 || r < 1e-4) return out.set(x, 0, z);
    const ang = arrange(n, sender);
    for (let s = 0; s < n; s++) { _thS[s] = s === sender ? seatAngle(sender, n) : ang[s]; _thV[s] = s === view.you ? seatAngle(view.you, n) : (view.actors[s] ? view.actors[s].angle : viewAngle(s, n, view.you)); }
    // angles go DOWN from seat s to seat s+1 on every screen (rig.js): find the gap this point is in
    const th = Math.atan2(x, z);
    let th2 = th;
    for (let s = 0; s < n; s++) {
      const s1 = (s + 1) % n, d = wrap(_thS[s] - _thS[s1]) || TAU, u = wrap(_thS[s] - th);
      if (u <= d + 1e-9) { const f = u / d, d2 = wrap(_thV[s] - _thV[s1]) || TAU; th2 = _thV[s] - f * d2; break; }
    }
    const w = clamp((r - 0.42) / 0.18, 0, 1), k = w * w * (3 - 2 * w); // the middle stays, the ring round it follows the seats
    const dth = Math.atan2(Math.sin(th2 - th), Math.cos(th2 - th)), a = th + dth * k;
    return out.set(Math.sin(a) * r, 0, Math.cos(a) * r);
  }
  view.warpFrom = warpFrom;
  const _wp = new THREE.Vector3(), _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3();
  // where a hand message puts his hand on THIS screen (world), for his character a; returns the seat it points at, or -1
  function placeOf(a, seat, h, out) {
    const to = Number.isInteger(h.to) ? h.to : -1, tgt = to >= 0 ? (to === view.you ? camera.position : (view.actors[to] && view.actors[to].k.hc)) : null;
    if (tgt) { out.copy(tgt); return to; } // a person: wherever this screen seats him
    if (h.where === 'fan') { // over his own cards: the hand goes along his fan as his goes along his (x is 0..1 from his left)
      const n = a.slots.length, sl = n ? a.slots[Math.max(0, Math.min(n - 1, Math.round((+h.x || 0) * (n - 1))))] : null;
      if (sl) out.set(sl.x, sl.y + 0.035, sl.z + 0.07).applyMatrix4(a.fan); else out.set(0, 0.05, 0.1).applyMatrix4(a.fan);
    } else if (h.where === 'free') { // the hand itself, from his eyes, in his seat's frame (x his right, y up, z toward the middle)
      const th = a.angle, c = Math.cos(th), sn = Math.sin(th), x = +h.x || 0, y = +h.y || 0, z = +h.z || 0;
      out.set(a.k.hc.x + x * c - z * sn, a.k.hc.y + y, a.k.hc.z - x * sn - z * c);
    } else if (h.where === 'air') out.set(+h.x || 0, +h.y || TABLE_Y + 0.3, +h.z || 0); // (an old page's hand: its own picture's point)
    else { warpFrom(seat, +h.x || 0, +h.z || 0, _wp); out.set(_wp.x, TABLE_Y + 0.05, _wp.z); }
    return -1;
  }
  // Another person's hand: the samples (about 20 a second) played back a little late (smooth.js: as late as his line needs), on a curve through the ones around that
  // moment, so a hand waved to the music comes through at its own speed and size (not smoothed away, not stepped). Over the table a
  // quick hand lifts off the cloth with its speed (a mouse is flat: a wave must not just slide on the cloth).
  const _mx = new THREE.Vector3(), _gz = new THREE.Vector3();
  // his eyes go where his hand is (his cards, the pile, whoever he points at, the crowd), unless something at the table has them
  function eyesOf(a, r, h, to, at) {
    if (view.T < (r.eyeAt || 0)) return; r.eyeAt = view.T + 0.3;
    if (a.T < a.gaze.until - 1e-6 && a.gaze.until !== r.eyeUntil) return;
    if (to >= 0) a.look(to === view.you ? 'you' : 'seat', to, 0.8, 0.75);
    else if (h.where === 'fan') a.look('own', -1, 0.8, 0.55);
    else { _gz.copy(at); if (h.where === 'free') { _gz.sub(a.k.hc).multiplyScalar(5).add(a.k.hc); _gz.y = Math.max(TABLE_Y, Math.min(3, _gz.y)); } a.look('point', -1, 0.8, 0.6, _gz); }
    r.eyeUntil = a.gaze.until;
  }
  function remoteHands() {
    for (const k in remote) {
      const a = view.actors[k], r = remote[k];
      if (!a || view.T - r.t > 1.5) { if (a && a.remoteOn) { a.remoteOn = false; a.setMove(-1, 'rest', {}, 0.2); } delete remote[k]; continue; }
      const m = r.track.at(view.T); if (!m) continue;
      if (a.task && !a.task.done) { r.g.on = false; continue; } // his own play or draw is being carried
      if (a.pileMove) { r.g.on = false; continue; } // his hand is squaring or lifting the pile (the pile round): the picture drives it, not the stream
      const s0 = { h: m.a.h, t: m.a.s }, s1 = m.b ? { h: m.b.h, t: m.b.s } : s0, u = m.u;
      const to0 = placeOf(a, +k, s0.h, _p0), to1 = placeOf(a, +k, s1.h, _p1), h = u < 0.5 ? s0.h : s1.h, to = u < 0.5 ? to0 : to1;
      const at = r.at || (r.at = new THREE.Vector3()); mix(m, (q, o) => { placeOf(a, +k, q, _mx); o.x = _mx.x; o.y = _mx.y; o.z = _mx.z; }, at); glide(r.g, at, m.bump, view.dt || 1 / 60);
      // its speed over the table (m/s), for the lift
      const same = s0.h.where === s1.h.where && (s0.h.where === 'table' || s0.h.where === 'free'), v = s1.t > s0.t && same ? _p1.distanceTo(_p0) / (s1.t - s0.t) : 0;
      r.lift = (r.lift || 0) + (clamp((v - 0.4) * 0.1, 0, h.where === 'free' ? 0 : 0.26) - (r.lift || 0)) * (1 - Math.exp(-(view.dt || 1 / 60) * 10)); // (not in the air: a wave there is already up; lifted it crossed his face, filmed 18 Dec 04:28)
      if (to >= 0) { if (!a.remoteP || a.remoteP.mode !== 'point') a.remoteP = { mode: 'point', at: new THREE.Vector3() }; a.remoteP.at.copy(to === to0 ? _p0 : _p1); a.setMove(-1, 'point', a.remoteP, a.remoteOn ? 0 : 0.3); }
      else if (h.where === 'free') { if (!a.remoteP || a.remoteP.mode !== 'free') a.remoteP = { mode: 'free', at: new THREE.Vector3() }; a.remoteP.at.copy(at); a.remoteP.at.y += r.lift; a.remoteP.shape = h.shape; a.setMove(-1, 'handFree', a.remoteP, a.remoteOn ? 0 : 0.2); }
      else {
        if (!a.remoteP || a.remoteP.mode !== 'hand') a.remoteP = { mode: 'hand', at: new THREE.Vector3() };
        a.remoteP.at.copy(at); a.remoteP.shape = h.shape; a.remoteP.lift = r.lift; a.remoteP.k = 2.2;
        { const G = a.arms[1].out.G, d = h.where === 'fan' ? 0 : Math.hypot(at.x - G.x, at.z - G.z); a.remoteP.far = a.remoteP.far ? d > 0.07 : d > 0.11; /* his hand stopped short of it, leaning as far as he can: the finger */ }
        a.setMove(-1, 'handAt', a.remoteP, a.remoteOn ? 0 : 0.2);
      }
      eyesOf(a, r, h, to, at);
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
  // (the down round) his key C: his cards go face down on the cloth in front of him, or come back into his hand. A drag or a card on its
  // way down finishes first (card play always wins): the key waits for it. Returns what it did ('down' | 'up' | 'wait' | null)
  let downWait = false;
  view.toggleDown = function () {
    if (!flow || !view.snap) return null;
    if (roll.mine) { roll.leave(); return 'up'; }   // (the joint round: C leaves the tray, his cards come up)
    if (hand.drag || hand.landing.length || hand.pressing) { downWait = true; return 'wait'; }
    const on = !flow.mineDown();
    return flow.setMyDown(on) ? (on ? 'down' : 'up') : null;
  };
  view.isDown = () => !!(flow && flow.mineDown());
  const runDownWait = () => { if (downWait && !hand.drag && !hand.landing.length && !hand.pressing) { downWait = false; view.toggleDown(); } };
  view.setSelecting = (k) => { view.selecting = k; canvas.style.cursor = k ? 'crosshair' : ''; };
  // a seat's version flipped in the room's lab: every chair of that kind takes the new geometry (the people's and the open one's)
  view.emptyChairMesh = () => emptyChair; // (the open seat's chair, for the checks)
  view.refreshSeats = function () {
    for (const p of view.persons) if (p && p.chair) p.chair.geometry = seatGeo(p.a ? p.a.sk.id : 'stadium');
    if (emptyChair) emptyChair.geometry = seatGeo(emptyChair.userData.kind);
  };
  view.dispose = function () {
    if (emptyChair) { scene.remove(emptyChair); emptyChair.material.dispose(); }
    if (view.turnFx) view.turnFx.dispose(); if (view.cardFx) view.cardFx.dispose(); view.bubbles.offLang();
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointerup', onUp);
    for (const p of view.persons) if (p) p.dispose(scene);
    look.dispose(); if (renderer) renderer.dispose();
  };
  // ---- coming back to the table (the snap round, 20 Dec; his 20:22: "when i alt tab back in the models dont snap into what they currently
  // should be doing, instead they do that thing where they play 20 moves in 3 sec, or they look stuck"). The page calls this after more than
  // about 1.5 s without frames (main.js SNAP_GAP), with the latest snapshot: every card is put where it is (a fresh Flow: no flight), and every
  // person drops what he was doing and sits as the snapshot says (his fan in his left hand, the free hand at rest, pointing if he points),
  // springs set at once. Nothing is played back. Kept: the table, the things, the props and his own hand (a glass in his fist stays there).
  view.snapTo = function (snap) {
    if (!flow || !view.n) return false;
    const old = flow;
    flow = new Flow(view, cs, hand);
    for (const [id, p] of old.pending) flow.pending.set(id, p); flow.touchSeq = old.touchSeq || 0; // (his cards on the heap, waiting for the engine's word)
    for (const [id, st] of old.stickers) { st.t = 9; flow.stickers.set(id, st); } // (the picked symbols stay on their cards; a card gone from the pile drops its own)
    if (old.flash) { old.flash.removeFromParent(); old.flash.material.dispose(); }
    reactions = new Reactions(view, flow); shown = new Shown(view);
    view.flow = flow; view.reactions = reactions; view.pileFx = flow.fx; view.shown = shown;
    view.readable = new Readable(view, flow);
    for (const a of view.actors) {
      if (!a) continue;
      a.act = null; a.task = null; a.backTo = 0; a.remoteOn = false; a.remoteP = null; a.pointAt = -1; a.lookOwn = 0; a.pileMove = null; a.downRest = false; a.fanLower = 0; a.mood.until = 0;
      a.setMove(1, 'hold', {}, 0); a.setMove(-1, 'rest', {}, 0);
    }
    for (const k in remote) delete remote[k]; // (a friend's hand comes back with his next message)
    view.bubbles.clear(); cloudFresh = true; for (const k in cloudHold) delete cloudHold[k]; for (const k in cloudCount) delete cloudCount[k]; popNext.clear();
    if (snap) {
      view.apply(snap);
      // the symbol a jack or joker picked while the page was away: on the top card, already slapped on
      const top = snap.pile && snap.pile[snap.pile.length - 1];
      if (top && snap.wantSuit && (top.rank === 'J' || top.rank === 'JK') && !flow.stickers.has(top.id)) { flow.stick(top.id, snap.wantSuit, top.rank === 'JK' ? '7' : ''); flow.stickers.get(top.id).t = 9; }
    }
    // every body at its pose now: the fans as the snapshot holds them, the springs at their targets (actor.update's `first`)
    W.actors = view.actors; W.you = view.you; W.turn = snap ? snap.turn : -1;
    flow.pre(0, W);
    for (const a of view.actors) if (a) { a.update(0, W, true); a.update(0, W, true); }
    view.snaps = (view.snaps || 0) + 1;
    return true;
  };
  view.onIntent = onIntent;
  view.cs = cs;
  yield 25; view.setPlace(opts.place, yield* placeSteps(cleanPlace(opts.place), scene, placeOpts));
  view.tableObj = () => table;
  return view;
}
