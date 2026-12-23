// THE THINGS' WORLD (the things round; CONTRACT.md "Things"): where every thing is, run on the host's page only (never in the engine).
// With Rapier (vendor/rapier, passed in as R) it is real physics on the even table: the cloth, the grass, the other props as fixed cylinders,
// every seat's body as a capsule; a held thing is out of the world. Without it (Rapier did not start) the same moves play plain: a put stands,
// a throw flies an arc and lies where it lands, a knock lays it down. Either way the engine's events drive it:
//   world.event(ev)   'thing' take/put/throw/knock, 'prop' beer (a bottle leaves for a person: out of the world till the next deal), 'prop'
//                     swig by someone whose glass is down (it is stood up first), 'newround' (the grass and the spent beers go home)
//   world.step(dt)    fixed steps of 1/60 s; world.rested (ids that came to rest this step), world.bumps ([{ id, seat, by }])
//   world.pose(id)    [x, y, z, qx, qy, qz, qw] of the cylinder's middle, or null (held, or a beer spent)
//   world.moving()    [[id, ...pose]] of everything awake
// Pure: no DOM, no three.js. Node runs it with and without Rapier.
import { KINDS, kindOf } from './kinds.js';
import { CLOTH_Y, tableR, homes, headOf, bodyOf, BODY, solidProps, homePose as homeAt, downQ, downY } from './table.js';
import { isJoint } from './roll.js';   // (the joint round)
import { thingIds } from '../engine.js';
import { tossPath } from './toss.js';

const G = 9.81, DT = 1 / 60;
export const THUMP = { MIN: 1.1, R: 0.55, UP: 1.7, TOP: 0.75, LIGHT: 0.2 };   // (the play round: from this change of speed on (m/s), this far, how fast up (and the most), things this light (kg))
export const KNOCK_WOBBLE = { TIP: 0.22, DV: 0.2 };
// (the phone round; his 20 Dec 14:47 yes to "the phone crawling when it rings") a phone a text reaches buzzes three times (at AT s, each LEN s long) and
// creeps STEP m a buzz across the cloth, turning TURN rad, the way a phone on vibrate walks: moved by the host, a little each step (a dynamic body
// pushed against the cloth's friction only shivers; this is the walk itself), never past the rim
export const BUZZ = { AT: [0, 0.42, 0.84], LEN: 0.26, STEP: 0.011, TURN: 0.09 };   // (the glass fix: a flick rocks it DV m/s back toward the flicker, and TIP s later tips it over away from him)
// the other props, as fixed shapes on the even table: how tall each kind stands (the round ones and the rectangles come from shared-layout)
// quaternion helpers [x, y, z, w]
const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qAxis = (x, y, z, ang) => { const L = Math.hypot(x, y, z) || 1, s = Math.sin(ang / 2); return [x / L * s, y / L * s, z / L * s, Math.cos(ang / 2)]; };
export const upOf = (q) => [2 * (q[0] * q[1] - q[3] * q[2]), 1 - 2 * (q[0] * q[0] + q[2] * q[2]), 2 * (q[1] * q[2] + q[3] * q[0])];   // (the body's +y in the world)
const ID_Q = [0, 0, 0, 1];
// a launch from p0 that reaches p1 in T seconds under gravity
export function launchVel(p0, p1, T) { return [(p1[0] - p0[0]) / T, (p1[1] - p0[1]) / T + 0.5 * G * T, (p1[2] - p0[2]) / T]; }
export const flightTime = (p0, p1) => Math.max(0.3, Math.min(0.8, 0.24 + 0.24 * Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2])));

export function createWorld({ n, R = null, ids = thingIds(n), walls = null }) { // walls: { r, top } (the room round, places.js): a ring of invisible walls at r and a ceiling at top; null = none
  const W = { n, rapier: !!R, rested: [], bumps: [], T: 0, acc: 0, things: {} };
  const H = homes(n), TR = tableR(n);
  const homePose = (id) => { if (isJoint(id)) return homeAt(id, n); const K = KINDS[kindOf(id)], h = H[id] || [0, 0], q = h[2] ? [0, Math.sin(h[2] / 2), 0, Math.cos(h[2] / 2)] : [0, 0, 0, 1]; return [h[0], CLOTH_Y + K.h / 2 + (K.flat ? 0.0005 : 0.003), h[1], ...q]; };   // (3 mm up: a tall cylinder set exactly on the cloth got a bad first contact, measured: it dropped 5 cm and slid 2; a flat thing half a mm; h[2]: a lighter's turn)
  // a flat thing's shape in Rapier, as drawn (kinds.js): the lighter a box, the spinner its hub and lobes, the coin a disc; the rest upright cylinders
  // (the radio: the cylinder round its box's corners, kinds.js; its box turns to face each eye, so no one box is right for every screen)
  const colliders = (R, K) => {
    const d = (desc) => desc.setRestitution(K.bounce).setFriction(K.friction).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS);
    if (K.box) return [d(R.ColliderDesc.cuboid(K.box[0], K.box[1], K.box[2]).setTranslation(K.boxAt[0], K.boxAt[1] - K.h / 2, K.boxAt[2])).setMass(K.mass)];
    if (K.parts) { const m = K.mass / K.parts.length; return K.parts.map(([x, z, r, y0, y1]) => d(R.ColliderDesc.cylinder((y1 - y0) / 2, r).setTranslation(x, (y0 + y1) / 2 - K.h / 2, z)).setMass(m)); }
    return [d(R.ColliderDesc.cylinder(K.h / 2, K.colR || K.r)).setMass(K.mass)];
  };
  // how a thing is set down: upright; a coin the side up it had (the engine's `side` on the put)
  const putQ = (ev) => (isJoint(ev.id) ? downQ(ev.id, ev.at[0], ev.at[2]) : ev.side === 'pismo' ? [1, 0, 0, 0] : [0, 0, 0, 1]);
  for (const id of ids) W.things[id] = { id, K: KINDS[kindOf(id)], on: true, held: -1, spent: false, by: -1, flying: 0, still: 0, awake: false, pose: homePose(id), bumped: false };
  // (the joint round) a joint at home lies on the tray (a prop whose box is taller than its bed), so it is only a place there, no body (park); one that isn't made yet is nowhere
  const park = (T) => { T.pose = homePose(T.id); T.on = true; T.held = -1; T.awake = false; T.fly = null; T.parked = true; const b = bodies[T.id]; if (b) b.setEnabled(false); };
  // ---------------------------------------------------------------------------------------------- Rapier
  let world = null, eq = null; const byHandle = new Map(), bodies = {};
  if (R) {
    world = new R.World({ x: 0, y: -G, z: 0 }); world.timestep = DT; eq = new R.EventQueue(true);
    const fixed = (desc, tag) => { const c = world.createCollider(desc); if (tag) byHandle.set(c.handle, tag); return c; };
    fixed(R.ColliderDesc.cylinder(0.02, TR).setTranslation(0, CLOTH_Y - 0.02, 0).setFriction(0.7).setRestitution(0.15));          // the cloth
    fixed(R.ColliderDesc.cuboid(30, 0.1, 30).setTranslation(0, -0.1, 0).setFriction(0.9).setRestitution(0.1));                      // the grass
    fixed(R.ColliderDesc.cylinder(0.36, 0.05).setTranslation(0, 0.37, 0));                                                          // the table's leg
    if (walls) { // (the room: a thing that is thrown hard stays in the room: 16 slabs round the table and a ceiling)
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; fixed(R.ColliderDesc.cuboid(walls.r * 0.2, 1.5, 0.1).setTranslation(Math.sin(a) * (walls.r + 0.1), 1.5, Math.cos(a) * (walls.r + 0.1)).setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }).setRestitution(0.2).setFriction(0.5)); }
      fixed(R.ColliderDesc.cuboid(walls.r + 0.5, 0.1, walls.r + 0.5).setTranslation(0, walls.top + 0.1, 0).setRestitution(0.2));
    }
    // the other props that stand 2 cm or more, as fixed shapes where the layout puts them on the even table (table.js solidProps)
    for (const S of solidProps(n)) {
      if (S.thing) continue;   // (the phone round: a phone is a body of its own, below)
      if (S.r !== undefined) fixed(R.ColliderDesc.cylinder(S.h / 2, S.r).setTranslation(S.x, CLOTH_Y + S.h / 2, S.z).setFriction(0.6));
      else fixed(R.ColliderDesc.cuboid(S.hx, S.h / 2, S.hz).setTranslation(S.x, CLOTH_Y + S.h / 2, S.z).setRotation({ x: 0, y: Math.sin(S.yaw / 2), z: 0, w: Math.cos(S.yaw / 2) }).setFriction(0.6));   // (table-set.js turns a prop's x to (cos yaw, -sin yaw): a turn of +yaw about the vertical; it was turned the other way, so the phones and the tray lay mirrored in the physics)
    }
    // every seat's body: a thrown thing bounces off him (and he flinches: bumps)
    for (let s = 0; s < n; s++) { const [x, z] = bodyOf(s, n), hh = (BODY.y1 - BODY.y0) / 2; fixed(R.ColliderDesc.capsule(hh, BODY.r).setTranslation(x, BODY.y0 + hh, z).setRestitution(0.3).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), { seat: s }); }
    for (const id of ids) {
      const T = W.things[id], K = T.K, p = T.pose;
      const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p[0], p[1], p[2]).setRotation({ x: p[3], y: p[4], z: p[5], w: p[6] }).setCcdEnabled(true).setLinearDamping(0.05).setAngularDamping(0.35).setCanSleep(true));
      for (const desc of colliders(R, K)) { const c = world.createCollider(desc, b); byHandle.set(c.handle, { id }); }
      bodies[id] = b;
    }
  }
  const joints0 = () => { for (const id in W.things) if (isJoint(id)) { const T = W.things[id]; if (id === 'joint0') { T.none = false; park(T); } else { T.none = true; T.held = -1; off(T); } } };
  // (the play round, 22 Dec; his "with physics everything is much more fun") something heavy comes down on the cloth: the light things round it hop, more the harder it
  // lands and the nearer they are; straight up a centimetre or two, so nothing leaves its place, and never what somebody holds
  function thump(T, dv) {
    const t = B(T.id).translation(), f = Math.min(1, (dv - THUMP.MIN) / 3) * Math.min(1, T.K.mass / 0.7);
    for (const id in W.things) {
      const U = W.things[id]; if (U === T || !U.on || U.held >= 0 || U.K.mass > THUMP.LIGHT || U.toss || U.knock || U.awake) continue; const b = B(id), p = b.translation(), d = Math.hypot(p.x - t.x, p.z - t.z); if (d > THUMP.R || p.y < CLOTH_Y - 0.05) continue;
      const k = f * (1 - d / THUMP.R), m = U.K.mass, w = U.K.flat ? 1 : 0.25, h = ((id.charCodeAt(0) * 31 + id.length * 17 + Math.floor(W.T * 60)) % 100) / 100 - 0.5; if (k < 0.05) continue;
      b.wakeUp(); U.awake = true; U.still = 0; b.setLinvel({ x: 0, y: Math.min(THUMP.TOP, THUMP.UP * k), z: 0 }, true); b.setAngvel({ x: 2.2 * k * w * h, y: 3 * k * w * -h, z: 2.2 * k * w * (0.5 - Math.abs(h)) }, true); void m;
    }
  }
  const B = (id) => bodies[id];
  const readPose = (T) => { const b = B(T.id); if (!b || T.parked) return T.pose; const t = b.translation(), q = b.rotation(); T.pose = [t.x, t.y, t.z, q.x, q.y, q.z, q.w]; return T.pose; };
  function place(T, pose, vel = null, ang = null) {
    T.pose = pose.slice(); T.vy = null; T.on = true; T.parked = false; T.none = false; T.still = 0; T.awake = true; T.knock = null;
    const b = B(T.id); if (!b) return;
    b.setEnabled(true); b.setTranslation({ x: pose[0], y: pose[1], z: pose[2] }, true); b.setRotation({ x: pose[3], y: pose[4], z: pose[5], w: pose[6] }, true);
    b.setLinvel(vel ? { x: vel[0], y: vel[1], z: vel[2] } : { x: 0, y: 0, z: 0 }, true); b.setAngvel(ang ? { x: ang[0], y: ang[1], z: ang[2] } : { x: 0, y: 0, z: 0 }, true); b.wakeUp();
  }
  function off(T) { T.on = false; T.parked = false; T.awake = false; T.fly = null; T.knock = null; T.toss = null; const b = B(T.id); if (b) b.setEnabled(false); }
  joints0();
  W.pose = (id) => { const T = W.things[id]; return T && T.on ? (B(id) ? readPose(T) : T.pose).slice() : null; };
  W.home = (id) => homePose(id);
  W.upright = (id) => { const T = W.things[id]; if (!T) return false; const p = W.pose(id); return !!p && upOf(p.slice(3))[1] > 0.9 && p[1] > CLOTH_Y - 0.05; };
  // set from a rest pose the engine knows (a host whose page was reloaded never needs it; the tests use it)
  W.set = (id, pose) => { const T = W.things[id]; if (T) { place(T, pose || homePose(id)); T.awake = false; } };
  // ---------------------------------------------------------------------------------------------- the engine's events
  W.event = (ev) => {
    if (!ev) return;
    if (ev.type === 'newround') { if (ev.round === 1) joints0(); for (const id in W.things) { const T = W.things[id]; if (T.held >= 0 || T.none || T.parked) continue; if (isJoint(id)) { const p = W.pose(id); if (!p || p[1] < 0.5) { park(T); W.rested.push(id); } continue; } const p = W.pose(id); if (T.spent || !p || p[1] < 0.5) { T.spent = false; place(T, homePose(id)); settle(T); } } return; }
    if (ev.type === 'prop' && ev.g === 'beer') { const T = W.things[ev.id]; if (T) { T.held = -1; T.spent = true; off(T); } return; }
    if (ev.type === 'prop' && ev.g === 'swig' && /^shot\d$/.test(ev.id || '')) { // his glass is down or gone off the cloth: it is stood up first (on the cloth where it lies, else at home)
      const T = W.things[ev.id]; if (!T || T.held >= 0 || W.upright(ev.id)) return;
      const p = W.pose(ev.id), onCloth = p && p[1] > CLOTH_Y - 0.05 && Math.hypot(p[0], p[2]) < TR - 0.04;
      place(T, onCloth ? [p[0], CLOTH_Y + T.K.h / 2 + 0.003, p[2], 0, 0, 0, 1] : homePose(ev.id)); settle(T); return;
    }
    if (ev.type === 'roll') { if (ev.act === 'made' && ev.id) { const T = W.things[ev.id]; T.none = false; T.held = ev.seat; off(T); } return; }   // (the joint round: a new one, in his hand)
    if (ev.type !== 'thing') return;
    const T = W.things[ev.id]; if (!T) return;
    if (isJoint(ev.id)) { if (ev.act === 'roach') { T.none = true; T.held = -1; off(T); return; } if (!['take', 'put', 'throw'].includes(ev.act)) return; if (ev.act === 'put' && ev.home) { park(T); W.rested.push(ev.id); return; } }
    if (ev.act === 'text') { if (T.held < 0 && T.on) { const r = ((ev.k || 1) * 2654435761 >>> 0) / 4294967296; T.buzz = { t0: W.T, a: r * Math.PI * 2, tw: (r < 0.5 ? -1 : 1) }; T.awake = true; T.still = 0; } return; }   // (the phone round: a text arrived: it buzzes and creeps, BUZZ)
    if (ev.act === 'up' || ev.act === 'snap') return;   // (a phone up in a hand, a photo: nothing in the physics)
    if (ev.act === 'take') { T.held = ev.by; off(T); return; }
    if (ev.act === 'put' && ev.home) { T.held = -1; place(T, homePose(ev.id)); W.rested.push(ev.id); if (!R) settle(T); return; }   // (the drinks round: a bot's timed act puts it back at its home)
    if (ev.act === 'put') { T.held = -1; const a = ev.at || [0, CLOTH_Y, 0]; place(T, [a[0], Math.max(a[1], 0) + downY(ev.id) + (T.K.flat ? 0.0005 : 0.003), a[2], ...putQ(ev)]); W.rested.push(ev.id); if (!R) settle(T); return; }
    if (ev.act === 'toss') { // (the table-life round) a coin tossed: it plays the toss's one path (src/things/toss.js) out of the world, then lies where the path ends, a body again
      const from = ev.from || (T.on ? W.pose(ev.id) : null) || homePose(ev.id);
      off(T); T.held = -1; T.by = ev.by; T.toss = { P: tossPath({ ...ev, from }, n), t0: W.T }; return;
    }
    if (ev.act === 'throw') {
      T.held = -1; T.by = ev.by; T.bumped = false; T.target = ev.target;
      const p0 = ev.from, p1 = ev.to.slice(); if (ev.target < 0 && p1[1] < CLOTH_Y + 0.05 && Math.hypot(p1[0], p1[2]) < TR) p1[1] = CLOTH_Y + T.K.r + 0.01; // (aimed at the cloth: its middle comes down a radius above it)
      const Tf = flightTime(p0, p1), v = ev.fall ? [0, 0, 0] : launchVel(p0, p1, Tf), hd = Math.hypot(v[0], v[2]) || 1, sp = ev.fall ? 0 : T.K.spin;   // (fall: let go from his fist, it only drops)
      place(T, [p0[0], p0[1], p0[2], ...downQ(ev.id, p0[0], p0[2])], v, [-v[2] / hd * sp, 0, v[0] / hd * sp]);
      if (!R) T.fly = { p0: p0.slice(), p1, t: 0, T: ev.fall ? Math.sqrt(Math.max(0, 2 * (p0[1] - p1[1])) / G) || 0.05 : Tf, v, target: ev.target };
      return;
    }
    if (ev.act === 'knock') { // (the glass fix: a flick of his finger, on purpose) a short wobble first, then it tips over, away from him
      if (T.held >= 0 || !T.on || T.K.flat) return;   // (a flat thing lies already)
      const sp = Math.min(6, ev.sp || 0), d = ev.dir || [1, 0], L = Math.hypot(d[0], d[1]) || 1;
      T.by = ev.by; T.bumped = true; T.knock = { at: W.T + KNOCK_WOBBLE.TIP, sp, dx: d[0] / L, dz: d[1] / L };
      if (R) { const b = B(T.id), t = b.translation(), m = T.K.mass; b.wakeUp(); T.awake = true; T.still = 0; b.applyImpulseAtPoint({ x: -T.knock.dx * m * KNOCK_WOBBLE.DV, y: 0, z: -T.knock.dz * m * KNOCK_WOBBLE.DV }, { x: t.x, y: t.y + T.K.h * 0.45, z: t.z }, true); }   // (the wobble: it rocks back toward him a hair)
    }
  };
  // the tip itself, KNOCK_WOBBLE.TIP s after the flick
  function tipNow(T) {
    const K = T.knock; T.knock = null; if (T.held >= 0 || !T.on) return;
    if (B(T.id)) { const b = B(T.id), t = b.translation(), m = T.K.mass, dv = Math.min(0.8, Math.max(0.4, 0.2 * K.sp)); b.wakeUp(); T.awake = true; T.still = 0; b.applyImpulseAtPoint({ x: K.dx * m * dv, y: m * 0.25, z: K.dz * m * dv }, { x: t.x, y: t.y + T.K.h * 0.4, z: t.z }, true); }   // (it tips over and slides a little: never launched across the table)
    else if (K.sp / T.K.tip > 0.8) { const p = W.pose(T.id), lie = qAxis(K.dz, 0, -K.dx, Math.PI / 2); T.pose = [p[0] + K.dx * T.K.h * 0.5, CLOTH_Y + T.K.r, p[2] + K.dz * T.K.h * 0.5, ...lie]; W.rested.push(T.id); }
  }
  function settle(T) { T.awake = false; T.still = 0; W.rested.push(T.id); }
  // ---------------------------------------------------------------------------------------------- the clock
  W.step = (dt) => {
    W.acc = Math.min(W.acc + Math.max(0, dt), 2);   // (a slow host keeps real time: up to 2 s of steps in one frame, as the view's clock)
    while (W.acc >= DT - 1e-9) { W.acc -= DT; W.T += DT; tick(); }
  };
  // a buzzing phone's walk (BUZZ), this step
  function buzzStep(T) {
    const t = W.T - T.buzz.t0, on = BUZZ.AT.some((a) => t >= a && t < a + BUZZ.LEN); if (t > BUZZ.AT[BUZZ.AT.length - 1] + BUZZ.LEN) { T.buzz = null; if (!R) settle(T); return; }
    if (!on || T.held >= 0 || !T.on) return;
    const p = W.pose(T.id), k = DT / BUZZ.LEN, a = T.buzz.a + 0.6 * Math.sin(t * 7), r0 = Math.hypot(p[0], p[2]) || 1, rx = p[0] / r0, rz = p[2] / r0;
    let ux = Math.sin(a), uz = Math.cos(a); const out = ux * rx + uz * rz;
    if (out > 0 && r0 > TR - 0.14) { ux -= 2 * out * rx; uz -= 2 * out * rz; }   // (near the rim it walks along it or in, never off the table: phones lie near the rim)
    const dx = ux * BUZZ.STEP * k, dz = uz * BUZZ.STEP * k;
    if (Math.hypot(p[0] + dx, p[2] + dz) > TR - 0.045 || p[1] > CLOTH_Y + 0.05) return;   // (at the rim, or not on the cloth: it only buzzes)
    const dq = qAxis(0, 1, 0, T.buzz.tw * BUZZ.TURN * k), q = qMul(dq, p.slice(3)), jig = 0.0004 * Math.sin(W.T * 160);
    const np = [p[0] + dx, p[1] + jig, p[2] + dz, ...q];
    const b = B(T.id); if (b) { b.setTranslation({ x: np[0], y: np[1], z: np[2] }, true); b.setRotation({ x: q[0], y: q[1], z: q[2], w: q[3] }, true); b.wakeUp(); } else T.pose = np;
    T.awake = true; T.still = 0;
  }
  function tick() {
    for (const id in W.things) { const T = W.things[id]; if (T.buzz) buzzStep(T); }
    for (const id in W.things) { const T = W.things[id]; if (T.knock && W.T >= T.knock.at) tipNow(T); if (T.toss && W.T - T.toss.t0 >= T.toss.P.T) { const p = T.toss.P.pose(T.toss.P.T); T.toss = null; p[1] += 0.0005; place(T, p); if (!R) settle(T); } }
    if (world) {
      world.step(eq);
      eq.drainCollisionEvents((h1, h2, started) => {
        if (!started) return; const a = byHandle.get(h1), b = byHandle.get(h2); const th = a && a.id ? a : b && b.id ? b : null, ps = a && a.seat !== undefined ? a : b && b.seat !== undefined ? b : null;
        if (!th || !ps) return; const T = W.things[th.id]; if (!T || T.bumped || T.by === ps.seat) return;
        const v = B(T.id).linvel(); if (Math.hypot(v.x, v.y, v.z) < 0.8) return;
        T.bumped = true; W.bumps.push({ id: T.id, seat: ps.seat, by: T.by });
      });
      for (const id in W.things) {
        const T = W.things[id]; if (!T.on || !T.awake) continue;
        const b = B(id), v = b.linvel(), w = b.angvel();
        if (T.K.mass > 0.4) { const u = T.vy ?? v.y; if (v.y - u > THUMP.MIN && Math.hypot(b.translation().x, b.translation().z) < TR && b.translation().y > CLOTH_Y - 0.02 && W.T - (T.thumpAt ?? -9) > 0.25) { T.thumpAt = W.T; thump(T, v.y - u); } T.vy = v.y; }
        { const t0 = b.translation(), low = t0.y < (Math.hypot(t0.x, t0.z) < TR ? CLOTH_Y : 0) + (T.K.flat ? 0.02 : T.K.r) + 0.012; if (low !== T.low) { T.low = low; b.setLinearDamping(low ? 1.2 : 0.05); b.setAngularDamping(low ? 4 : 0.35); } } // (lying on the cloth or the grass it rolls to a stop, as on a real cloth; in the air it flies free)
        if (b.isSleeping()) { T.awake = false; readPose(T); W.rested.push(id); continue; }
        // (the table-life round: a bottle lying on the grass after hitting a glass was measured creeping 2.5 cm a second for good, never "still"
        // by the first test: lying low and that slow for a second, it is stopped where it is)
        const sp = Math.hypot(v.x, v.y, v.z), sw = Math.hypot(w.x, w.y, w.z), slow = sp < 0.03 && sw < 0.08, creep = T.low && sp < 0.06 && sw < 2.0;
        if ((slow || creep) && !T.knock) { if ((T.still += DT) > (slow ? 0.4 : 1.0)) { if (!slow) { b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); } T.awake = false; readPose(T); W.rested.push(id); } } else T.still = 0;   // (rested: Rapier puts it to sleep by itself; putting it to sleep by hand let it sink into the cloth and slide aside)
        const t = b.translation(); if (t.y < -1 || Math.hypot(t.x, t.z) > 12) { if (isJoint(id)) { park(T); W.rested.push(id); continue; } place(T, homePose(id)); settle(T); }   // (fell through the world: home)
      }
      return;
    }
    // plain: an arc, then it lies where it lands (on the cloth, or on the grass past the rim); at a person it drops at his edge
    for (const id in W.things) {
      const T = W.things[id], F = T.fly; if (!F) continue;
      F.t += DT; const u = Math.min(1, F.t / F.T);
      T.pose = [F.p0[0] + F.v[0] * F.t, F.p0[1] + F.v[1] * F.t - 0.5 * G * F.t * F.t, F.p0[2] + F.v[2] * F.t, ...T.pose.slice(3)];
      if (u >= 1) {
        T.fly = null;
        if (F.target >= 0 && !T.bumped) { T.bumped = true; W.bumps.push({ id, seat: F.target, by: T.by }); const [bx, bz] = bodyOf(F.target, n), L = Math.hypot(bx, bz); F.p1 = [bx / L * (TR - 0.08), CLOTH_Y, bz / L * (TR - 0.08)]; }
        const onCloth = Math.hypot(F.p1[0], F.p1[2]) < TR - 0.02, hd0 = Math.hypot(F.v[0], F.v[2]), hd = hd0 || 1, up = T.K.tip > 2 || T.K.flat || hd0 < 1e-6, lie = up ? ID_Q : qAxis(F.v[2] / hd, 0, -F.v[0] / hd, Math.PI / 2), r = up ? downY(id) : T.K.r;   // (a plain fall lands standing)
        T.pose = [F.p1[0], (onCloth ? CLOTH_Y : 0) + r, F.p1[2], ...(isJoint(id) ? downQ(id, F.p1[0], F.p1[2]) : lie)]; W.rested.push(id);
      }
    }
  }
  W.moving = () => { const out = []; for (const id in W.things) { const T = W.things[id]; if (T.on && (T.awake && (world || T.fly || T.buzz))) out.push([id, ...W.pose(id)]); } return out; };
  W.tossing = (id) => { const T = W.things[id]; return T && T.toss ? { P: T.toss.P, t: W.T - T.toss.t0 } : null; };
  W.isMoving = (id) => { const T = W.things[id]; return !!(T && T.on && T.awake && (world || T.fly || T.buzz)); };
  W.drain = () => { const r = [...new Set(W.rested)], b = W.bumps; W.rested = []; W.bumps = []; return { rested: r, bumps: b }; };
  W.body = (id) => bodies[id] || null;   // (tests: the Rapier body)
  W.dispose = () => { if (world) { world.free(); world = null; } if (eq) { eq.free(); eq = null; } };
  return W;
}
export { headOf };
