// THE CLAW MACHINE ITSELF (28 Dec): its physics and rules (PART 1), its picture (2), its sounds (3) and the machine (4), made by Claude Duet as a file of its own (his order, 28 Dec) and taken in here nearly as it was.
// Changed for the house: it is a module; `logic` and `looks` can be reached; far() draws rounder things with fewer sides; dim() lets it go dark with the room; its sounds go out through the house (options.audio.out).
// How it hangs in the house, the hands and the line to friends: look.js. Its numbers of feel: FEEL.
/* eslint-disable */
/* =====================================================================
   PART 1 of 4: LOGIC. No three.js in here, only physics and rules.
   All numbers are metres, kilograms, seconds, in the machine's own space:
   origin on the floor under the middle of the cabinet, +Y up,
   +Z towards the player, +X to the player's right.
   ===================================================================== */

const FEEL = {            // the five sliders; copy new values over these
  grip: 1,                // how hard the fingers squeeze
  slippery: 1,            // how easily prizes slide out of the claw
  swing: 1,               // how long the claw keeps swinging
  speed: 1,               // how fast the motors run
  mouse: 1                // how far the claw goes per mouse movement
};
const LINK = 0.7;        // how stiffly the three fingers are tied together
const HEAD_MASS = 0.9;   // kg, heavy enough to push between prizes
const FEEL_RANGE = {
  grip: [0.4, 2.5], slippery: [0.4, 2.5], swing: [0.2, 2], speed: [0.5, 1.8], mouse: [0.3, 2.5]
};

const DIM = {
  width: 0.84, depth: 0.86, height: 2.0,   // outside
  in: 0.37,            // inner half width and half depth of the glass box
  floor: 0.80,         // where the prizes lie
  ceil: 1.62,          // underside of the roof
  rail: 1.56,          // where the cable leaves the carriage
  reach: 0.25,         // the carriage can go this far from the middle
  chute: { x0: -0.37, x1: -0.13, z0: 0.13, z1: 0.37, fence: 0.115, bottom: 0.30 },
  home: { x: -0.25, z: 0.25 },
  hatch: { x: 0.24, z: -0.24 },
  hang: 0.10,          // cable length when the claw is up
  head: { r: 0.032, h: 0.028, top: 0.045 },
  // finger outline in its own plane: r = away from the middle, y = up. Pivot is 0,0.
  finger: { pivotR: 0.028, pivotY: -0.026, open: 0.62, r: 0.0045,
    pts: [[0, 0], [0.057, -0.045], [0.052, -0.100], [-0.012, -0.146]], padW: 0.010 }
};

/* Prizes. "shape" is what the physics feels. Swap a model and keep its shape
   close to these sizes, or change the shape here to fit your model.        */
const PRIZES = {
  potato: { name: 'Grumpy Potato', mass: 0.100, shape: [['capsuleX', 0.022, 0.040, 0, 0, 0], ['ball', 0.037, 0.018, 0.008, 0]] },
  toast:  { name: 'Toast', mass: 0.060, shape: [['box', 0.046, 0.048, 0.017, 0.006, 0, 0, 0]] },
  egg:    { name: 'Nervous Egg', mass: 0.080, shape: [['ball', 0.043, 0, -0.008, 0], ['ball', 0.034, 0, 0.018, 0]] },
  cone:   { name: 'Lost Traffic Cone', mass: 0.080, shape: [['box', 0.046, 0.007, 0.046, 0.004, 0, -0.046, 0], ['cone', 0.047, 0.037, 0, 0.007, 0]] },
  tire:   { name: 'Small Tire', mass: 0.110, shape: [['discZ', 0.021, 0.054, 0.006, 0, 0, 0]] },
  sock:   { name: 'Mister Sock', mass: 0.060, shape: [['capsuleY', 0.027, 0.026, -0.014, 0.018, 0], ['capsuleX', 0.020, 0.026, 0.012, -0.032, 0]] },
  fish:   { name: 'Office Fish', mass: 0.080, shape: [['capsuleX', 0.020, 0.034, 0.012, 0, 0], ['box', 0.018, 0.030, 0.008, 0.004, -0.052, 0, 0]] },
  cactus: { name: 'Hug Cactus', mass: 0.090, shape: [['capsuleY', 0.028, 0.029, 0, 0, 0], ['capsuleY', 0.012, 0.013, -0.050, 0.012, 0], ['capsuleY', 0.012, 0.013, 0.050, 0.024, 0], ['capsuleX', 0.034, 0.011, 0, 0.002, 0]] }
};
const PRIZE_IDS = Object.keys(PRIZES);
const PRIZE_COUNT = 30;
const STEP = 1 / 120;
const AIM_TIME = 30;
const MAX_CREDITS = 5;

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

function createLogic(RAPIER, opts) {
  const feel = Object.assign({}, FEEL, opts.settings);
  const events = [];                       // what just happened, for looks and sounds
  const emit = (type, a, b) => { if (events.length < 200) events.push({ type, a, b }); };
  let seed = (opts.seed || 12345) >>> 0;
  const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = STEP;
  world.integrationParameters.contact_natural_frequency = 120;   // stiff contacts, so fingertips stay outside of what they hold
  world.integrationParameters.numSolverIterations = 6;
  const WALL = (1 << 16) | 0xffff, PRIZE = (2 << 16) | 0xffff, CLAW = (4 << 16) | 0x0003;

  /* ---------- walls ---------- */
  const wallBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  function wall(x0, x1, y0, y1, z0, z1, friction) {
    return world.createCollider(RAPIER.ColliderDesc.cuboid((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2)
      .setTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).setFriction(friction === undefined ? 0.5 : friction)
      .setRestitution(0.05).setCollisionGroups(WALL), wallBody);
  }
  const I = DIM.in, C = DIM.chute, F = DIM.floor, T = 0.25;   // walls are thick outwards so nothing gets through
  wall(-I - T, -I, 0, 2.4, -I - T, I + T, 0.15);
  wall(I, I + T, 0, 2.4, -I - T, I + T, 0.15);
  wall(-I - T, I + T, 0, 2.4, -I - T, -I, 0.15);
  wall(-I - T, I + T, 0, 2.4, I, I + T, 0.15);
  wall(C.x1, I + T, F - 0.45, F, -I - T, I + T, 0.7);              // floor right of the chute
  wall(-I - T, C.x1, F - 0.45, F, -I - T, C.z0, 0.7);              // floor behind the chute
  wall(-I - T, I + T, C.bottom - 0.3, C.bottom, -I - T, I + T, 0.5);
  const fenceTop = F + C.fence, fr = 0.005;
  function fence(x0, z0, x1, z1) {                                 // thin wall with a round top, nothing can balance flat on it
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = Math.abs(x1 - x0) / 2, hz = Math.abs(z1 - z0) / 2;
    world.createCollider(RAPIER.ColliderDesc.cuboid(Math.max(hx, fr), (C.fence + 0.1) / 2, Math.max(hz, fr))
      .setTranslation(cx, fenceTop - (C.fence + 0.1) / 2, cz).setFriction(0.15).setCollisionGroups(WALL), wallBody);
    const q = hx > hz ? { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } : { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
    world.createCollider(RAPIER.ColliderDesc.capsule(Math.max(hx, hz), fr).setTranslation(cx, fenceTop, cz).setRotation(q)
      .setFriction(0.15).setCollisionGroups(WALL), wallBody);
  }
  fence(C.x1, C.z0, C.x1, C.z1);
  fence(C.x0, C.z0, C.x1, C.z0);
  /* sloped edges: a prize against the glass slides back to where the claw can reach */
  const SK = 0.075;
  function skirt(x, z, rx, rz, half) {
    const a = Math.PI / 4, s = Math.sin(a / 2), c = Math.cos(a / 2), t = 0.06;
    const len = SK / Math.SQRT2;
    const q = rx ? { x: 0, y: 0, z: rx * s, w: c } : { x: -rz * s, y: 0, z: 0, w: c };
    const off = t / Math.SQRT2;
    world.createCollider(RAPIER.ColliderDesc.cuboid(rx ? len : half, t, rx ? half : len)
      .setTranslation(x + rx * off, F + SK / 2 - off, z + rz * off).setRotation(q).setFriction(0.25).setCollisionGroups(WALL), wallBody);
  }
  const m = I - SK / 2;
  skirt(m, 0, 1, 0, I);
  skirt(0, -m, 0, -1, I);
  skirt(-m, (-I + C.z0) / 2, -1, 0, (I + C.z0) / 2);
  skirt((C.x1 + I) / 2, m, 0, 1, (I - C.x1) / 2);

  /* ---------- claw ---------- */
  const home = DIM.home, H = DIM.head, FG = DIM.finger;
  const car = { x: home.x, z: home.z, vx: 0, vz: 0 };
  const target = { x: home.x, z: home.z };
  let cable = DIM.hang, tension = 0, slack = 0, claw = 0;     // claw: 0 open, 1 closed
  const headY = () => DIM.rail - cable - H.top;
  const head = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(home.x, headY(), home.z)
    .setLinearDamping(0).setAngularDamping(2.5).setCanSleep(false));
  const clawColliders = [];
  const clawCol = (d, body, mass) => { const c = world.createCollider(d.setMass(mass).setCollisionGroups(CLAW).setRestitution(0)
    .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min), body); clawColliders.push(c); return c; };
  clawCol(RAPIER.ColliderDesc.cylinder(H.h, H.r), head, HEAD_MASS);
  const fingers = [], FINGER_YAW = [Math.PI / 2, Math.PI / 2 + Math.PI * 2 / 3, Math.PI / 2 + Math.PI * 4 / 3];
  function fingerPose(i, ang) {       // finger's place in head space for a given opening angle
    const yaw = FINGER_YAW[i], cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cz = Math.cos(ang / 2), sz = Math.sin(ang / 2);
    return { p: [Math.cos(yaw) * FG.pivotR, FG.pivotY, -Math.sin(yaw) * FG.pivotR],
      q: { x: sy * sz, y: sy * cz, z: cy * sz, w: cy * cz } };       // yaw about Y, then opening about local Z
  }
  for (let i = 0; i < 3; i++) {
    const o = fingerPose(i, FG.open * 0.6);
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(home.x + o.p[0], headY() + o.p[1], home.z + o.p[2])
      .setRotation(o.q).setAngularDamping(1).setCanSleep(false).setCcdEnabled(true));
    for (let k = 0; k < 4; k++) {         // two arm pieces, then the fingertip: a pair of rods side by side, together as wide as the pad
      const n = Math.min(k, 2), a = FG.pts[n], e = FG.pts[n + 1], dx = e[0] - a[0], dy = e[1] - a[1], L = Math.hypot(dx, dy), an = (Math.atan2(dy, dx) - Math.PI / 2) / 2;
      clawCol(RAPIER.ColliderDesc.capsule(L / 2, FG.r).setRotation({ x: 0, y: 0, z: Math.sin(an), w: Math.cos(an) })
        .setTranslation((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, k < 2 ? 0 : k === 2 ? FG.padW - FG.r : FG.r - FG.padW), b, 0.016);
    }
    const yaw = FINGER_YAW[i], axis = { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) }, S = Math.SQRT1_2;
    const joint = world.createImpulseJoint(RAPIER.JointData.revoluteWithAxes({ x: o.p[0], y: o.p[1], z: o.p[2] }, { x: 0, y: 0, z: 0 }, axis, { x: 0, y: 0, z: 1 }), head, b, true);
    // both hinge frames written out by hand, so angle 0 is always "closed"
    const a1 = yaw / 2 - Math.PI / 4;
    joint.setLocalFrame1({ x: o.p[0], y: o.p[1], z: o.p[2] }, { x: 0, y: Math.sin(a1), z: 0, w: Math.cos(a1) });
    joint.setLocalFrame2({ x: 0, y: 0, z: 0 }, { x: 0, y: -S, z: 0, w: S });
    joint.setContactsEnabled(false);
    joint.setLimits(0, FG.open);
    joint.configureMotorModel(RAPIER.MotorModel.ForceBased);
    fingers.push({ b, joint, yaw });
  }

  /* ---------- prizes ---------- */
  const prizes = [];
  let nextId = 1;
  function shapeDesc(s) {
    const D = RAPIER.ColliderDesc, S = Math.SQRT1_2;
    switch (s[0]) {
      case 'ball': return D.ball(s[1]).setTranslation(s[2], s[3], s[4]);
      case 'capsuleY': return D.capsule(s[1], s[2]).setTranslation(s[3], s[4], s[5]);
      case 'capsuleX': return D.capsule(s[1], s[2]).setTranslation(s[3], s[4], s[5]).setRotation({ x: 0, y: 0, z: S, w: S });
      case 'box': return D.roundCuboid(s[1] - s[4], s[2] - s[4], s[3] - s[4], s[4]).setTranslation(s[5], s[6], s[7]);
      case 'cone': return D.cone(s[1], s[2]).setTranslation(s[3], s[4], s[5]);
      case 'discZ': return D.roundCylinder(s[1] - s[3], s[2] - s[3], s[3]).setTranslation(s[4], s[5], s[6]).setRotation({ x: S, y: 0, z: 0, w: S });
    }
    throw new Error('unknown shape ' + s[0]);
  }
  function addPrize(kind, x, y, z, q, variant) {
    const def = PRIZES[kind];
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(q || { x: 0, y: 0, z: 0, w: 1 })
      .setLinearDamping(0.15).setAngularDamping(1.2).setCcdEnabled(true));
    for (const s of def.shape) world.createCollider(shapeDesc(s).setMass(def.mass / def.shape.length).setFriction(0.7).setRestitution(0.12).setCollisionGroups(PRIZE), b);
    const p = { id: nextId++, kind, variant: variant === undefined ? Math.floor(rnd() * 4) : variant, b, chute: false, won: -1, held: false, chuting: false,
      x, y, z, qx: 0, qy: 0, qz: 0, qw: 1, px: x, py: y, pz: z, pqx: 0, pqy: 0, pqz: 0, pqw: 1, vx: 0, vy: 0, vz: 0, awake: true };
    prizes.push(p); readPose(p, true);
    return p;
  }
  function dropPrize(p) { world.removeRigidBody(p.b); prizes.splice(prizes.indexOf(p), 1); }
  function readPose(o, both) {
    const t = o.b.translation(), r = o.b.rotation();
    if (both) { o.px = t.x; o.py = t.y; o.pz = t.z; o.pqx = r.x; o.pqy = r.y; o.pqz = r.z; o.pqw = r.w; }
    else { o.px = o.x; o.py = o.y; o.pz = o.z; o.pqx = o.qx; o.pqy = o.qy; o.pqz = o.qz; o.pqw = o.qw; }
    o.x = t.x; o.y = t.y; o.z = t.z; o.qx = r.x; o.qy = r.y; o.qz = r.z; o.qw = r.w;
  }
  const rndQ = () => { const a = rnd(), b = rnd() * Math.PI * 2, c = rnd() * Math.PI * 2, s = Math.sqrt(1 - a), t = Math.sqrt(a);
    return { x: s * Math.sin(b), y: s * Math.cos(b), z: t * Math.sin(c), w: t * Math.cos(c) }; };
  const inChuteXZ = (x, z, pad) => x < C.x1 + pad && z > C.z0 - pad;

  /* ---------- rules ---------- */
  const S = { phase: 'idle', t: 0, credits: 0, aim: AIM_TIME, tilt: 0, bumps: 0, bumpT: 0, here: true, plays: 0, wins: 0, result: 0, best: 0, refill: 0, hatch: 0, pausedAim: false };
  const phase = (p) => { S.phase = p; S.t = 0; emit('phase', p); };
  let wonThisGo = 0, landed = false, stickX = 0, stickZ = 0;

  function applyFeel() {
    for (const c of clawColliders) c.setFriction(0.70 / feel.slippery);
  }
  applyFeel();
  function motors() {
    // One spring per finger. Same strength on every single go: no secret weak rounds.
    // All three hang on one plunger, like in the real thing, so they open and close together.
    const k = 0.18 * feel.grip, link = LINK;
    const mean = claw ? meanAngle() : 0;
    for (const f of fingers) {
      if (claw) f.joint.configureMotorPosition((-0.9 * k + mean * link) / (k + link), k + link, 0.07);
      else f.joint.configureMotorPosition(FG.open + 0.15, 0.25, 0.012);
    }
  }

  function insertCoin() {
    if (S.credits >= MAX_CREDITS) { emit('coinBack'); return false; }
    S.credits++; emit('coin', S.credits); return true;
  }
  function press() {                               // the big button
    if (S.phase === 'aim' && S.t > 0.25) { emit('press', true); drop(); return true; }
    emit('press', false); return false;
  }
  function drop() { slack = 0; landed = false; S.result = 0; S.best = 0; phase('down'); }
  function steer(dx, dz) {                         // metres the player asked for
    if (S.phase !== 'aim') { stickX = clamp(stickX + dx * 6, -1, 1); stickZ = clamp(stickZ + dz * 6, -1, 1); if (S.phase === 'idle') emit('deadStick'); return; }
    const lead = 0.14, R = DIM.reach;
    target.x = clamp(clamp(target.x + dx * feel.mouse, car.x - lead, car.x + lead), -R, R);
    target.z = clamp(clamp(target.z + dz * feel.mouse, car.z - lead, car.z + lead), -R, R);
  }
  function bump(dx, dz) {
    if (S.tilt > 0) return false;
    S.bumps = S.bumpT > 0 ? S.bumps + 1 : 1; S.bumpT = 2.5;
    for (const p of prizes) if (p.won < 0) p.b.applyImpulse({ x: (dx + rnd() - 0.5) * 0.22 * PRIZES[p.kind].mass, y: (0.15 + rnd() * 0.3) * PRIZES[p.kind].mass, z: (dz + rnd() - 0.5) * 0.22 * PRIZES[p.kind].mass }, true);
    head.applyImpulse({ x: dx * 0.12, y: 0, z: dz * 0.12 }, true);
    emit('bump');
    if (S.bumps >= 3) { S.tilt = 5; S.bumps = 0; emit('tilt'); if (S.phase === 'up' || S.phase === 'home') { claw = 0; motors(); } }
    return true;
  }

  const V = 0.30, A = 1.7;
  function drive(dt, tx, tz, top) {                // two motors with limited pull, so the claw swings when they start and stop
    const go = (p, v, t) => {
      const d = t - p, want = clamp(Math.sign(d) * Math.min(Math.sqrt(2 * A * 0.8 * Math.abs(d)), Math.abs(d) * 14), -top, top);
      return v + clamp(want - v, -A * feel.speed * dt, A * feel.speed * dt);
    };
    car.vx = go(car.x, car.vx, tx); car.vz = go(car.z, car.vz, tz);
    car.x += car.vx * dt; car.z += car.vz * dt;
    const R = DIM.reach;
    if (Math.abs(car.x) > R) { car.x = clamp(car.x, -R, R); car.vx = 0; }
    if (Math.abs(car.z) > R) { car.z = clamp(car.z, -R, R); car.vz = 0; }
  }

  const tmpQ = (v, q) => {                         // turn vector v by quaternion q
    const tx = 2 * (q.y * v[2] - q.z * v[1]), ty = 2 * (q.z * v[0] - q.x * v[2]), tz = 2 * (q.x * v[1] - q.y * v[0]);
    return [v[0] + q.w * tx + q.y * tz - q.z * ty, v[1] + q.w * ty + q.z * tx - q.x * tz, v[2] + q.w * tz + q.x * ty - q.y * tx];
  };
  function hangClaw(dt) {                          // a real cable: it only pulls, and it can go slack
    const p = head.translation(), q = head.rotation(), v = head.linvel(), w = head.angvel();
    const a = tmpQ([0, H.top, 0], q), ax = p.x + a[0], ay = p.y + a[1], az = p.z + a[2];
    const dx = car.x - ax, dy = DIM.rail - ay, dz = car.z - az, d = Math.hypot(dx, dy, dz) || 1e-6;
    const nx = dx / d, ny = dy / d, nz = dz / d;
    const vx = v.x + w.y * a[2] - w.z * a[1], vy = v.y + w.z * a[0] - w.x * a[2], vz = v.z + w.x * a[1] - w.y * a[0];
    const pull = (car.vx - vx) * nx + (-cableV - vy) * ny + (car.vz - vz) * nz;     // how fast it stretches
    tension = d > cable ? Math.max(0, 2200 * (d - cable) + 26 * pull) : 0;
    tension = Math.min(tension, 60);
    if (tension > 0) head.applyImpulseAtPoint({ x: nx * tension * dt, y: ny * tension * dt, z: nz * tension * dt }, { x: ax, y: ay, z: az }, true);
    // air drag on the swing, and the cable's own twist stiffness that turns the head back
    const drag = 0.9 / (0.15 + feel.swing), M = HEAD_MASS + 0.14;
    const yaw = 2 * Math.atan2(q.y, q.w), ty = -0.012 * Math.atan2(Math.sin(yaw), Math.cos(yaw)) - 0.0012 * w.y;
    head.applyImpulse({ x: -(v.x - car.vx * 0.5) * drag * M * dt, y: 0, z: -(v.z - car.vz * 0.5) * drag * M * dt }, true);
    head.applyTorqueImpulse({ x: 0, y: ty * dt, z: 0 }, true);
  }
  let cableV = 0;
  function winch(dt, want) {                       // want: metres per second, + is down
    cableV += clamp(want - cableV, -2.5 * dt, 2.5 * dt); cable += cableV * dt;
    if (cable < DIM.hang) { cable = DIM.hang; cableV = 0; }
  }
  const tipDrop = a => -(FG.pts[3][0] * Math.sin(a) + FG.pts[3][1] * Math.cos(a));     // how far the fingertips hang below the hinge
  const meanAngle = () => (api.angle(0) + api.angle(1) + api.angle(2)) / 3;
  function maxCable() {
    return DIM.rail - H.top + FG.pivotY - tipDrop(FG.open) - 0.006 - (inChuteXZ(car.x, car.z, 0.03) ? fenceTop + 0.045 : F + 0.004);
  }
  let landCable = 0;

  function step() {
    const dt = STEP; S.t += dt;
    if (S.tilt > 0) S.tilt -= dt;
    if (S.bumpT > 0) S.bumpT -= dt;
    stickX *= 0.94; stickZ *= 0.94;
    const sp = feel.speed;
    let tx = car.x, tz = car.z, top = V * sp, wantCable = 0;
    switch (S.phase) {
      case 'idle':
        tx = target.x; tz = target.z;
        if (S.credits > 0 && S.t > 0.5) { S.credits--; S.plays++; S.aim = AIM_TIME; wonThisGo = 0; target.x = car.x; target.z = car.z; phase('aim'); }
        break;
      case 'aim':
        tx = target.x; tz = target.z;
        stickX = clamp((target.x - car.x) / 0.07, -1, 1); stickZ = clamp((target.z - car.z) / 0.07, -1, 1);
        if (S.here) { const b = Math.ceil(S.aim); S.aim -= dt; const a = Math.ceil(S.aim); if (a !== b && a <= 5 && a > 0) emit('tick', a); if (S.aim <= 0) { S.aim = 0; drop(); } }
        break;
      case 'down': {
        const max = maxCable();
        wantCable = 0.26 * sp;
        if (tension < 1.2) slack += dt; else slack = Math.max(0, slack - dt * 2);
        if (cable >= max) { cable = max; cableV = 0; wantCable = 0; landed = true; }
        if (slack > 0.10) { wantCable = 0; cableV = 0; landed = true; }
        if (landed) { wantCable = 0; if (!S.landT) S.landT = S.t; if (S.t - S.landT > 0.35) { S.landT = 0; claw = 1; landCable = cable; motors(); emit('grab'); phase('grab'); } }
        break; }
      case 'grab':
        // the winch gives way while the fingers close, so the tips sweep in level under the prize instead of digging down
        wantCable = clamp((landCable - Math.max(0, tipDrop(clamp(meanAngle(), 0, FG.open)) - tipDrop(FG.open)) - cable) * 12, -0.2, 0.1);
        if (S.t > 1.0) phase('up');
        break;
      case 'up':
        wantCable = -0.24 * sp;
        if (cable <= DIM.hang + 1e-5 && S.t > 0.3) { emit('top'); phase('top'); }
        break;
      case 'top':
        if (S.t > 0.45) phase('home');
        break;
      case 'home':
        tx = home.x; tz = home.z; target.x = home.x; target.z = home.z; top = 0.24 * sp;
        if (Math.hypot(car.x - home.x, car.z - home.z) < 0.003 && Math.hypot(car.vx, car.vz) < 0.01) { if (!S.landT) S.landT = S.t; if (S.t - S.landT > 0.5) { S.landT = 0; claw = 0; motors(); emit('open'); phase('open'); } }
        break;
      case 'open':
        if (S.t > 1.5) {
          const win = wonThisGo > 0; S.result = win ? 1 : -1;
          emit(win ? 'win' : 'lose', !win && S.best > 0.12); phase('idle');
        }
        break;
    }
    if (S.phase === 'down' || S.phase === 'grab' || S.phase === 'up' || S.phase === 'top' || S.phase === 'open') { tx = car.x + car.vx * 0.05; tz = car.z + car.vz * 0.05; }
    drive(dt, tx, tz, top);
    if (claw) motors();
    winch(dt, wantCable);
    hangClaw(dt);
    world.step();
    after(dt);
  }

  function after(dt) {
    const tp = fingers.map(tipOf);
    const cx = (tp[0][0] + tp[1][0] + tp[2][0]) / 3, cy = (tp[0][1] + tp[1][1] + tp[2][1]) / 3, cz = (tp[0][2] + tp[1][2] + tp[2][2]) / 3;
    for (let i = prizes.length - 1; i >= 0; i--) {
      const p = prizes[i], asleep = p.b.isSleeping();
      if (asleep && !p.awake && !p.chute) continue;
      readPose(p, asleep); p.awake = !asleep;
      const v = p.b.linvel(), dv = Math.hypot(v.x - p.vx, v.y - p.vy + 9.81 * dt, v.z - p.vz);
      if (dv > 0.35) emit('thud', p, dv);
      p.vx = v.x; p.vy = v.y; p.vz = v.z;
      p.held = claw === 1 && Math.hypot(p.x - cx, p.y - cy - 0.02, p.z - cz) < 0.085 && S.phase !== 'grab';
      if (p.held && S.phase !== 'down') S.best = Math.max(S.best, p.y - F);
      if (p.chuting) {                             // comes down on a little parachute
        if (v.y < -0.38) p.b.applyImpulse({ x: -v.x * 0.03 * PRIZES[p.kind].mass, y: (-0.38 - v.y) * 0.2 * PRIZES[p.kind].mass, z: -v.z * 0.03 * PRIZES[p.kind].mass }, true);
        if (p.y < DIM.ceil - 0.15 && v.y > -0.2) { p.chuting = false; emit('landed', p); }
      }
      if (!p.chute && p.y < F - 0.05 && inChuteXZ(p.x, p.z, 0)) { p.chute = true; p.won = 0; wonThisGo++; S.wins++; emit('inChute', p); }
      if (p.won >= 0) { p.won += dt; }
      if (Math.abs(p.x) > I + 0.02 || Math.abs(p.z) > I + 0.02 || p.y < C.bottom - 0.05 || !(p.y < 2.3)) { emit('escaped', p); api.escaped++; dropPrize(p); }
    }
    // a prize that is lying in the bay is handed over after a moment
    for (const p of prizes) if (p.won > 1.6) { emit('prize', { id: p.id, kind: p.kind, variant: p.variant, name: PRIZES[p.kind].name, x: p.x, y: p.y, z: p.z, q: [p.qx, p.qy, p.qz, p.qw] }); dropPrize(p); break; }
    // one out, one in: the pile never runs dry
    if (S.phase === 'idle' && prizes.length < PRIZE_COUNT && car.x < 0 && car.z > 0) {
      S.refill += dt; S.hatch = Math.min(1, S.hatch + dt * 4);
      if (S.refill > 0.9) {
        S.refill = 0;
        const count = {}; for (const k of PRIZE_IDS) count[k] = 0; for (const p of prizes) count[p.kind]++;
        const low = Math.min(...PRIZE_IDS.map(k => count[k])), pick = PRIZE_IDS.filter(k => count[k] === low);
        const p = addPrize(pick[Math.floor(rnd() * pick.length)], DIM.hatch.x, DIM.ceil + 0.10, DIM.hatch.z, { x: 0, y: Math.sin(rnd() * 3), z: 0, w: 1 });
        const q = p.b.rotation(), n = Math.hypot(q.y, q.w); p.b.setRotation({ x: 0, y: q.y / n, z: 0, w: q.w / n }, true); readPose(p, true);
        p.chuting = true; emit('refill', p);
      }
    } else { S.refill = 0; const busy = prizes.some(p => p.chuting && p.y > DIM.ceil - 0.1); if (!busy) S.hatch = Math.max(0, S.hatch - dt * 2); }
    for (const f of parts) readPose(f);
  }
  const parts = [{ b: head }, { b: fingers[0].b }, { b: fingers[1].b }, { b: fingers[2].b }];
  for (const f of parts) readPose(f, true);
  function tipOf(f) { const t = f.b.translation(), v = tmpQ([FG.pts[3][0], FG.pts[3][1], 0], f.b.rotation()); return [t.x + v[0], t.y + v[1], t.z + v[2]]; }

  /* ---------- sleep: when nobody plays and nothing moves, physics costs nothing ---------- */
  let quiet = 0, lain = null;
  function resting() {
    if (S.phase !== 'idle' || S.credits > 0 || S.tilt > 0 || prizes.length < PRIZE_COUNT || S.hatch > 0) { quiet = 0; return false; }
    for (const p of prizes) if (p.awake || p.chute) { quiet = 0; return false; }
    const v = head.translation(), w = head.angvel(), still = lain && Math.hypot(v.x - lain.x, v.y - lain.y, v.z - lain.z) < 2e-5; lain = v;   // (by where it hangs: the engine calls a claw that hangs still 4 cm a second, so by its speed it never slept)
    if (!still || Math.hypot(w.x, w.y, w.z) > 0.03) { quiet = 0; return false; }
    return ++quiet > 30;
  }

  /* ---------- first fill, save, load ---------- */
  function fill() {
    const order = []; for (let i = 0; i < PRIZE_COUNT; i++) order.push(PRIZE_IDS[i % PRIZE_IDS.length]);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t; }
    let i = 0;
    for (let layer = 0; i < order.length; layer++) for (let a = 0; a < 5 && i < order.length; a++) for (let b = 0; b < 5 && i < order.length; b++) {
      const x = -0.28 + a * 0.14, z = -0.28 + b * 0.14;
      if (inChuteXZ(x, z, 0.07)) continue;
      addPrize(order[i++], x + (rnd() - 0.5) * 0.02, F + 0.09 + layer * 0.15, z + (rnd() - 0.5) * 0.02, rndQ());
    }
    for (let n = 0; n < 1200; n++) { world.step(); hangClaw(STEP); }
    for (const p of prizes) { readPose(p, true); p.awake = !p.b.isSleeping(); const v = p.b.linvel(); p.vx = v.x; p.vy = v.y; p.vz = v.z; }
    for (const f of parts) readPose(f, true);
    events.length = 0;
  }
  const R6 = v => Math.round(v * 1e6) / 1e6;
  function bodyOut(b) { const t = b.translation(), r = b.rotation(), v = b.linvel(), w = b.angvel(); return [t.x, t.y, t.z, r.x, r.y, r.z, r.w, v.x, v.y, v.z, w.x, w.y, w.z].map(R6); }
  function bodyIn(b, a) { b.setTranslation({ x: a[0], y: a[1], z: a[2] }, true); b.setRotation({ x: a[3], y: a[4], z: a[5], w: a[6] }, true); b.setLinvel({ x: a[7], y: a[8], z: a[9] }, true); b.setAngvel({ x: a[10], y: a[11], z: a[12] }, true); }
  function save() {
    return { v: 1, seed, nextId, state: Object.assign({}, S), car: [car.x, car.z, car.vx, car.vz].map(R6), target: [R6(target.x), R6(target.z)], cable: R6(cable), cableV: R6(cableV), claw, landed, landCable: R6(landCable), slack: R6(slack), wonThisGo,
      head: bodyOut(head), fingers: fingers.map(f => bodyOut(f.b)),
      prizes: prizes.map(p => ({ id: p.id, k: p.kind, n: p.variant, c: p.chute ? 1 : 0, w: R6(p.won), u: p.chuting ? 1 : 0, s: p.b.isSleeping() ? 1 : 0, b: bodyOut(p.b) })) };
  }
  function load(d) {
    if (!d || d.v !== 1 || !Array.isArray(d.prizes) || !d.head || !d.fingers) return false;
    if (d.prizes.some(p => !PRIZES[p.k] || !p.b || p.b.length !== 13 || p.b.some(n => !isFinite(n)))) return false;
    while (prizes.length) dropPrize(prizes[0]);
    seed = d.seed >>> 0; Object.assign(S, d.state); S.here = true;
    [car.x, car.z, car.vx, car.vz] = d.car; [target.x, target.z] = d.target; cable = d.cable; cableV = d.cableV; claw = d.claw; landed = d.landed; landCable = d.landCable; slack = d.slack; wonThisGo = d.wonThisGo;
    bodyIn(head, d.head); fingers.forEach((f, i) => bodyIn(f.b, d.fingers[i])); motors();
    const put = d.prizes.map(s => { const c = s.b, p = addPrize(s.k, c[0], c[1], c[2], { x: c[3], y: c[4], z: c[5], w: c[6] }, s.n); p.id = s.id; p.chute = !!s.c; p.won = s.w; p.chuting = !!s.u; p.awake = !s.s; return [p, s]; });
    // the engine has to see everything once before it can sleep, so show it a moment too short to move anything
    world.gravity = { x: 0, y: 0, z: 0 }; world.timestep = 1e-7; world.step(); world.step(); world.gravity = { x: 0, y: -9.81, z: 0 }; world.timestep = STEP;
    for (const [p, s] of put) { if (s.s) p.b.sleep(); else bodyIn(p.b, s.b); }
    for (const [p, s] of put) { readPose(p, true); p.vx = s.b[7]; p.vy = s.b[8]; p.vz = s.b[9]; }
    bodyIn(head, d.head); fingers.forEach((f, i) => bodyIn(f.b, d.fingers[i])); motors();
    nextId = d.nextId; world.propagateModifiedBodyPositionsToColliders();
    for (const f of parts) readPose(f, true);
    return true;
  }

  const api = { feel, state: S, events, prizes, parts, car, target, step, steer, press, insertCoin, bump, save, load, fill, resting, applyFeel: () => { applyFeel(); motors(); }, world, head, fingers,
    escaped: 0, get cable() { return cable; }, get winchSpeed() { return cableV; }, get tension() { return tension; }, get closed() { return claw; }, get stick() { return [stickX, stickZ]; }, addPrize, dropPrize,
    angle: i => { const q = head.rotation(), r = fingers[i].b.rotation(); const d = tmpQ([0, -1, 0], r), u = tmpQ([0, -1, 0], q), o = tmpQ([Math.cos(FINGER_YAW[i]), 0, -Math.sin(FINGER_YAW[i])], q); return Math.atan2(d[0] * o[0] + d[1] * o[1] + d[2] * o[2], d[0] * u[0] + d[1] * u[1] + d[2] * u[2]); },
    free: () => world.free() };
  motors();
  if (!opts.saved || !load(opts.saved)) fill();
  return api;
}

/* =====================================================================
   PART 2 of 4: LOOKS. Reads the logic, never changes it.
   Swap any model through options.models (see the note in PART 4).
   ===================================================================== */

/* where each picture sits on the one 1024 x 1024 art sheet: x, y, w, h */
const ART = { marquee: [0, 0, 1024, 300], side: [2, 306, 396, 356], front: [404, 306, 400, 352], back: [2, 670, 348, 350], floor: [356, 670, 254, 254],
  deck: [616, 670, 400, 110], plate: [616, 786, 150, 200], white: [820, 320, 40, 40] };

function paintArt(doc) {
  const c = doc.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  let s = 77; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const box = (r, col) => { g.fillStyle = col; g.fillRect(r[0] - 2, r[1] - 2, r[2] + 4, r[3] + 4); };
  const clip = (r, f) => { g.save(); g.beginPath(); g.rect(r[0] - 2, r[1] - 2, r[2] + 4, r[3] + 4); g.clip(); g.translate(r[0], r[1]); f(r[2], r[3]); g.restore(); };
  const INK = '#1b1035', PINK = '#ff3d8b', TEAL = '#17d0c4', YEL = '#ffd23a', PUR = '#5a2bd0', ORG = '#ff7a2c', CREAM = '#fff3d6';
  function squiggle(x, y, w, col, lw, n) { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(x + w * i / n, y + (i % 2 ? -1 : 1) * w / n * 0.55); g.stroke(); }
  function confetti(w, h, n, size) {
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h, k = Math.floor(rnd() * 5), z = size * (0.6 + rnd() * 0.8), col = [PINK, TEAL, YEL, ORG, CREAM][Math.floor(rnd() * 5)];
      g.save(); g.translate(x, y); g.rotate(rnd() * 6.28); g.fillStyle = g.strokeStyle = col; g.lineWidth = z * 0.28; g.beginPath();
      if (k === 0) { g.moveTo(0, -z); g.lineTo(z, z * 0.8); g.lineTo(-z, z * 0.8); g.closePath(); g.fill(); }
      else if (k === 1) { g.arc(0, 0, z * 0.7, 0, 7); g.stroke(); }
      else if (k === 2) { g.arc(0, 0, z * 0.45, 0, 7); g.fill(); }
      else if (k === 3) squiggle(-z * 1.4, 0, z * 2.8, col, z * 0.3, 5);
      else g.fillRect(-z, -z * 0.2, z * 2, z * 0.4);
      g.restore();
    }
  }
  g.fillStyle = INK; g.fillRect(0, 0, 1024, 1024);
  /* big hand of a claw missing a potato: the machine's own joke */
  function clawArt(x, y, z, col) {
    g.save(); g.translate(x, y); g.scale(z, z); g.strokeStyle = INK; g.lineJoin = g.lineCap = 'round';
    const f = () => { g.beginPath(); g.moveTo(0, -190); g.lineTo(0, -60);
      for (const m of [-1, 1]) { g.moveTo(m * 16, -44); g.quadraticCurveTo(m * 92, -20, m * 74, 46); g.lineTo(m * 34, 82); } g.moveTo(0, -30); g.lineTo(0, 40); };
    f(); g.lineWidth = 36; g.stroke(); f(); g.lineWidth = 20; g.strokeStyle = col; g.stroke();
    g.fillStyle = INK; g.fillRect(-40, -84, 80, 58); g.fillStyle = col; g.fillRect(-31, -75, 62, 40); g.restore();
  }
  function spudArt(x, y, z) {
    g.save(); g.translate(x, y); g.scale(z, z); g.rotate(-0.25); g.fillStyle = INK; g.beginPath(); g.ellipse(0, 0, 76, 56, 0, 0, 7); g.fill();
    g.fillStyle = '#c98c4e'; g.beginPath(); g.ellipse(0, 0, 67, 47, 0, 0, 7); g.fill();
    for (const m of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(m * 20, -8, 14, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(m * 20 + 4, -13, 6, 0, 7); g.fill(); }
    g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(2, 19, 11, 0.1, 3.0); g.stroke(); g.restore();
  }
  clip(ART.marquee, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff2f86'); gr.addColorStop(0.55, '#ff7a2c'); gr.addColorStop(1, '#ffd23a'); g.fillStyle = gr; g.fillRect(-2, -2, w + 4, h + 4);
    g.save(); g.translate(w / 2, h * 0.62); g.fillStyle = 'rgba(255,243,214,.35)'; for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); g.beginPath(); g.moveTo(0, 0); g.lineTo(700, -60); g.lineTo(700, 60); g.fill(); } g.restore();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const L = [['A', 112], ['L', 246], ['M', 402], ['S', 720], ['T', 850], ['!', 948]];
    for (const pass of [0, 1, 2]) L.forEach((l, i) => { g.save(); g.translate(l[1], h / 2 + (i % 2 ? 12 : -8)); g.rotate((i % 2 ? 1 : -1) * 0.07); g.font = '900 210px "Arial Black", Impact, sans-serif';
      const wide = g.measureText(l[0]).width, k = Math.min(1, 150 / wide); g.scale(k, 1);
      if (pass === 0) { g.strokeStyle = INK; g.lineWidth = 44; g.strokeText(l[0], 8, 12); } if (pass === 1) { g.strokeStyle = INK; g.lineWidth = 26; g.strokeText(l[0], 0, 0); }
      if (pass === 2) { g.fillStyle = [YEL, TEAL, CREAM, TEAL, YEL, PINK][i]; g.fillText(l[0], 0, 0); } g.restore(); });
    g.fillStyle = INK; g.beginPath(); g.arc(562, h / 2, 104, 0, 7); g.fill();       // the O is a face, drawn on its own plate
  });
  clip(ART.side, (w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, PUR); gr.addColorStop(1, '#2a126e'); g.fillStyle = gr; g.fillRect(-2, -2, w + 4, h + 4);
    confetti(w, h, 60, 11); g.fillStyle = PINK; g.beginPath(); g.arc(w * 0.5, h * 0.52, 132, 0, 7); g.fill(); g.fillStyle = YEL; g.beginPath(); g.arc(w * 0.5, h * 0.52, 112, 0, 7); g.fill();
    clawArt(w * 0.5, h * 0.42, 1.05, CREAM); spudArt(w * 0.62, h * 0.78, 0.8); squiggle(16, 26, w - 32, TEAL, 9, 15); squiggle(16, h - 22, w - 32, TEAL, 9, 15);
  });
  clip(ART.front, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#17b3c9'); gr.addColorStop(1, '#0d4f9c'); g.fillStyle = gr; g.fillRect(-2, -2, w + 4, h + 4);
    confetti(w, h, 46, 10); g.fillStyle = PINK; g.fillRect(-2, h - 40, w + 4, 44); squiggle(0, h - 18, w, YEL, 8, 21);
    g.fillStyle = INK; g.fillRect(16, 104, 136, 146); g.fillStyle = YEL; g.fillRect(22, 110, 124, 134);       // frame round the prize door
    for (let i = 0; i < 3; i++) { g.fillStyle = [YEL, ORG, PINK][i]; g.beginPath(); g.moveTo(52 + i * 16, 60 + i * 14); g.lineTo(116 - i * 16, 60 + i * 14); g.lineTo(84, 92 + i * 4); g.fill(); }
  });
  clip(ART.back, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#28d3d8'); gr.addColorStop(0.5, '#8be8c8'); gr.addColorStop(1, '#ffe27a'); g.fillStyle = gr; g.fillRect(-2, -2, w + 4, h + 4);
    g.fillStyle = '#ff8a5c'; g.beginPath(); g.arc(w * 0.68, h * 0.55, 62, 0, 7); g.fill();
    g.fillStyle = '#ff5fa2'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * 70 - 40, h); g.lineTo(i * 70 + 10, h * 0.6 + (i % 2) * 28); g.lineTo(i * 70 + 62, h); g.fill(); }
    g.fillStyle = '#7a3fe0'; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(i * 62 - 50, h); g.lineTo(i * 62 - 8, h * 0.74 + (i % 3) * 16); g.lineTo(i * 62 + 34, h); g.fill(); }
    g.fillStyle = '#fff'; for (const q of [[60, 60, 1], [230, 40, 0.8], [150, 120, 0.6]]) for (const o of [[0, 0, 20], [22, 4, 15], [-22, 5, 14]]) { g.beginPath(); g.arc(q[0] + o[0] * q[2], q[1] + o[1] * q[2], o[2] * q[2], 0, 7); g.fill(); }
  });
  clip(ART.floor, (w, h) => { g.fillStyle = '#3b2a86'; g.fillRect(-2, -2, w + 4, h + 4); for (let i = 0; i < 90; i++) { g.fillStyle = ['#5a44b8', '#4a37a0', '#e85a9c', '#38b8c0'][i % 9 < 6 ? i % 2 : 2 + i % 2]; const r = 2 + rnd() * 5; g.beginPath(); g.arc(rnd() * w, rnd() * h, r, 0, 7); g.fill(); } });
  clip(ART.deck, (w, h) => { g.fillStyle = '#24144f'; g.fillRect(-2, -2, w + 4, h + 4); confetti(w, h, 26, 7); g.fillStyle = INK; g.beginPath(); g.arc(143, 55, 40, 0, 7); g.arc(276, 55, 40, 0, 7); g.fill(); g.strokeStyle = YEL; g.lineWidth = 5; for (const x of [143, 276]) { g.beginPath(); g.arc(x, 55, 40, 0, 7); g.stroke(); }
    g.fillStyle = YEL; for (let i = 0; i < 4; i++) { g.save(); g.translate(143, 55); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(0, -37); g.lineTo(7, -27); g.lineTo(-7, -27); g.fill(); g.restore(); } });
  clip(ART.plate, (w, h) => { g.fillStyle = '#c9ced8'; g.fillRect(-2, -2, w + 4, h + 4); g.strokeStyle = '#7b8496'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#10101c'; g.fillRect(w / 2 - 6, 84, 12, 62); g.strokeStyle = '#e8b93a'; g.lineWidth = 5; g.strokeRect(w / 2 - 15, 75, 30, 80);
    g.fillStyle = '#7b8496'; for (const p of [[18, 18], [w - 18, 18], [18, h - 18], [w - 18, h - 18]]) { g.beginPath(); g.arc(p[0], p[1], 6, 0, 7); g.fill(); } });
  g.fillStyle = '#fff'; g.fillRect(810, 310, 60, 60);
  return c;
}
/* the marquee's face: 0 bored, 1 watching, 2 laughing at you, 3 shocked, 4 crying because you won */
function paintFaces(doc) {
  const c = doc.createElement('canvas'); c.width = 640; c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 5; i++) {
    g.save(); g.translate(i * 128 + 64, 64); g.fillStyle = '#1b1035'; g.fillRect(-64, -64, 128, 128); g.fillStyle = ['#fff3d6', '#fff3d6', '#ffd23a', '#ffb3d1', '#9fd8ff'][i]; g.beginPath(); g.arc(0, 0, 55, 0, 7); g.fill();
    g.strokeStyle = g.fillStyle = '#1b1035'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath();
    if (i === 0) { g.moveTo(-14, 28); g.lineTo(16, 25); g.stroke(); }
    if (i === 1) { g.arc(4, 18, 14, 0.3, 2.4); g.stroke(); }
    if (i === 2) { g.arc(0, 14, 28, 0, Math.PI); g.closePath(); g.fill(); g.fillStyle = '#ff3d8b'; g.beginPath(); g.ellipse(0, 34, 15, 7, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(-18, 14, 36, 7); }
    if (i === 3) { g.ellipse(0, 28, 10, 15, 0, 0, 7); g.fill(); }
    if (i === 4) { g.arc(0, 40, 17, Math.PI + 0.3, -0.3); g.stroke(); g.fillStyle = '#1d8fff'; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * 27, 20, 6, 12, 0, 0, 7); g.fill(); } }
    if (i !== 3) { g.beginPath(); const k = i === 4 ? -7 : i === 2 ? 5 : 2; g.moveTo(-34, -34 - k); g.lineTo(-12, -34 + k); g.moveTo(34, -34 - k); g.lineTo(12, -34 + k); g.stroke(); }
    g.restore();
  }
  return c;
}
function paintGlass(doc) {
  const c = doc.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#04060a'; g.fillRect(0, 0, 128, 128);
  for (const s of [[20, 22, 0.10], [52, 7, 0.08], [104, 14, 0.06]]) { g.fillStyle = `rgba(190,220,255,${s[2]})`; g.beginPath(); g.moveTo(s[0] + 40, 0); g.lineTo(s[0] + 40 + s[1], 0); g.lineTo(s[0] - 40 + s[1], 128); g.lineTo(s[0] - 40, 128); g.fill(); }
  return c;
}

/* one shape made of many coloured pieces, so a whole thing is one draw call */
function createBuilder(THREE) {
  const pos = [], nor = [], uv = [], col = [], tint = [], idx = [];
  const W = [(ART.white[0] + 20) / 1024, 1 - (ART.white[1] + 20) / 1024], C = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  const B = {
    add(geo, color, o = {}) {
      const m = o.m || new THREE.Matrix4(), P = geo.attributes.position, N = geo.attributes.normal, base = pos.length / 3; nm.getNormalMatrix(m);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i); const paint = typeof color === 'function' ? color(v.x, v.y, v.z) : color; C.set(paint);
        v.applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push(W[0], W[1]); col.push(C.r, C.g, C.b); tint.push(o.tint || 0);
      }
      const I = geo.index; if (I) for (let i = 0; i < I.count; i++) idx.push(base + I.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(base + i);
      geo.dispose(); return B;
    },
    at(geo, color, x, y, z, o = {}) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new THREE.Vector3(o.sx || o.s || 1, o.sy || o.s || 1, o.sz || o.s || 1)); return B.add(geo, color, { m, tint: o.tint }); },
    /* flat four-corner panel, corners anticlockwise from bottom left as you look at it; art = [name, u0, v0, u1, v1] in 0..1 of that picture, v up */
    quad(a, b, c, d, color, art) {
      const base = pos.length / 3, e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      n.set(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]).normalize(); C.set(color || '#ffffff');
      const T = art ? ART[art[0]] : null, u0 = art && art.length > 1 ? art.slice(1) : [0, 0, 1, 1], cs = [[u0[0], u0[1]], [u0[2], u0[1]], [u0[2], u0[3]], [u0[0], u0[3]]];
      [a, b, c, d].forEach((p, i) => { pos.push(p[0], p[1], p[2]); nor.push(n.x, n.y, n.z); col.push(C.r, C.g, C.b); tint.push(0);
        if (T) uv.push((T[0] + cs[i][0] * T[2]) / 1024, 1 - (T[1] + (1 - cs[i][1]) * T[3]) / 1024); else uv.push(W[0], W[1]); });
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3); return B;
    },
    /* box from corner to corner; skip lists faces nobody can see: any of 'l r d u b f' */
    box(x0, x1, y0, y1, z0, z1, color, skip = '') {
      const q = (k, a, b, c, d) => { if (!skip.includes(k)) B.quad(a, b, c, d, color); };
      q('f', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); q('b', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
      q('l', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); q('r', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
      q('u', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); q('d', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); return B;
    },
    done() {
      const g = new THREE.BufferGeometry(); const f = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k);
      g.setAttribute('position', f(pos, 3)); g.setAttribute('normal', f(nor, 3)); g.setAttribute('uv', f(uv, 2)); g.setAttribute('color', f(col, 3)); g.setAttribute('tint', f(tint, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g;
    }
  };
  return B;
}
function roundBox(THREE, w, h, d, r, s = 3) {
  const g = new THREE.BoxGeometry(w * 2, h * 2, d * 2, s, s, s), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), N = new THREE.Vector3();
  const snap = (x, e) => { const t = Math.round((x / e + 1) / 2 * s), k = e - r; return t === 0 ? -e : t === s ? e : s === 3 ? (t === 1 ? -k : k) : x; };   // ribs exactly where the rounding starts
  for (let i = 0; i < p.count; i++) { v.set(snap(p.getX(i), w), snap(p.getY(i), h), snap(p.getZ(i), d)); c.set(clamp(v.x, r - w, w - r), clamp(v.y, r - h, h - r), clamp(v.z, r - d, d - r)); N.subVectors(v, c); if (N.lengthSq() < 1e-12) N.fromBufferAttribute(n, i); N.normalize(); v.copy(c).addScaledVector(N, r); p.setXYZ(i, v.x, v.y, v.z); n.setXYZ(i, N.x, N.y, N.z); }
  return g;
}
/* smooth skin over a stack of balls: exactly the outline the physics uses */
function hullLathe(THREE, balls, seg = 18, rings = 12) {
  const pts = [], nr = []; for (let i = 0; i <= rings; i++) { const a = -Math.PI / 2 + Math.PI * i / rings, nx = Math.cos(a), ny = Math.sin(a); let best = -1, q; for (const b of balls) { const s = b[1] * ny + b[0]; if (s > best) { best = s; q = b; } } pts.push(new THREE.Vector2(Math.max(0, q[0] * nx), q[1] + q[0] * ny)); nr.push([nx, ny]); }
  const g = new THREE.LatheGeometry(pts, seg), n = g.attributes.normal; for (let i = 0; i <= seg; i++) for (let j = 0; j <= rings; j++) { const k = i * (rings + 1) + j, a = i / seg * Math.PI * 2; n.setXYZ(k, nr[j][0] * Math.sin(a), nr[j][1], nr[j][0] * Math.cos(a)); }
  return g;
}

/* ---------- the prizes' faces and bodies; eyes = [x, y, z, radius], they look along +Z ---------- */
const TINTS = {
  potato: ['#ffffff', '#f3d9c0', '#ffd9b8', '#e8e0c0'], toast: ['#ffffff', '#ffe9c0', '#f6d6b0', '#ffffff'], egg: ['#ffc4dc', '#bfe6ff', '#d6f5b8', '#ffe9a0'], cone: ['#ffffff', '#ffffff', '#ffffff', '#ffffff'],
  tire: ['#ffd23a', '#ff5fa2', '#28d3d8', '#9be15d'], sock: ['#ff5f6d', '#4c8dff', '#2fc48d', '#b45cff'], fish: ['#38b6ff', '#ff9d3a', '#8be04e', '#ff7ab8'], cactus: ['#52c45a', '#35b58a', '#7cc93f', '#4bbf74']
};
const EYES = {
  potato: [[-0.012, 0.022, 0.036, 0.011], [0.014, 0.024, 0.036, 0.012]], toast: [[-0.016, 0.010, 0.017, 0.010], [0.016, 0.010, 0.017, 0.010]], egg: [[-0.014, 0.014, 0.032, 0.012], [0.014, 0.014, 0.032, 0.010]],
  cone: [[-0.010, 0.006, 0.0175, 0.0095], [0.010, 0.006, 0.0175, 0.0095]], tire: [[-0.013, 0.007, 0.0215, 0.011], [0.013, 0.007, 0.0215, 0.011]], sock: [[-0.024, 0.030, 0.021, 0.0095], [-0.003, 0.030, 0.021, 0.0095]],
  fish: [[0.016, 0.012, 0.031, 0.011], [0.037, 0.012, 0.030, 0.011]], cactus: [[-0.011, 0.020, 0.025, 0.0095], [0.011, 0.020, 0.025, 0.0095]]
};
function buildPrize(THREE, kind) {
  const B = createBuilder(THREE), INK = '#241338';
  const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), cap = (hh, r, a = 14) => hullLathe(THREE, [[r, -hh], [r, hh]], a, 11);
  const smile = (x, y, z, r, up, w = 0.0022) => B.at(new THREE.TorusGeometry(r, w, 5, 8, Math.PI * 0.8), INK, x, y, z, { rz: up ? Math.PI * 1.1 : Math.PI * 0.1 });
  const X = { rz: Math.PI / 2 };
  switch (kind) {
    case 'potato':
      B.at(cap(0.022, 0.040, 16), (x, y, z) => (Math.sin(x * 190 + 1) * Math.sin(y * 170) * Math.sin(z * 180) > 0.45 ? '#8a5a2c' : '#c08a4c'), 0, 0, 0, { ...X, tint: 1 }).at(ball(0.037), '#c48f52', 0.018, 0.008, 0, { tint: 1 });
      B.at(new THREE.BoxGeometry(0.019, 0.005, 0.005), INK, -0.013, 0.0345, 0.0245, { rz: -0.35, rx: -0.5 }).at(new THREE.BoxGeometry(0.019, 0.005, 0.005), INK, 0.016, 0.0365, 0.0255, { rz: 0.35, rx: -0.5 }); smile(0.001, -0.004, 0.0405, 0.009, false); break;
    case 'toast':
      B.at(roundBox(THREE, 0.046, 0.048, 0.017, 0.006), (x, y, z) => (Math.abs(z) > 0.0165 && Math.abs(x) < 0.0405 && Math.abs(y) < 0.0425 ? '#f7dca0' : '#b8702e'), 0, 0, 0, { tint: 1 });
      B.at(roundBox(THREE, 0.013, 0.010, 0.003, 0.0025), '#ffe04a', 0.018, 0.032, 0.0185, { rz: 0.3 }); smile(0, -0.006, 0.0172, 0.011, true); B.at(ball(0.005, 8, 6), '#ff8fa8', -0.029, -0.003, 0.0155, { sz: 0.5 }).at(ball(0.005, 8, 6), '#ff8fa8', 0.029, -0.003, 0.0155, { sz: 0.5 }); break;
    case 'egg':
      B.at(hullLathe(THREE, [[0.043, -0.008], [0.034, 0.018]], 18, 14), (x, y, z) => (y < -0.012 + 0.006 * Math.sign(Math.sin(Math.atan2(z, x) * 9)) ? '#ffffff' : '#fff6ea'), 0, 0, 0, { tint: 1 });
      smile(0, -0.012, 0.0415, 0.007, false); B.at(ball(0.0042, 8, 6), '#58c4ff', 0.026, 0.028, 0.0195, { sy: 1.4 }); break;
    case 'cone': {
      B.at(roundBox(THREE, 0.046, 0.007, 0.046, 0.004), '#2c2f3a', 0, -0.046, 0);
      const r = y => 0.037 * (0.054 - y) / 0.094; for (const s of [[-0.040, -0.014, '#ff6a1f'], [-0.014, 0.018, '#fff7ea'], [0.018, 0.038, '#ff6a1f'], [0.038, 0.0515, '#ff6a1f']]) B.at(new THREE.CylinderGeometry(r(s[1]), r(s[0]), s[1] - s[0], 16, 1, true), s[2], 0, (s[0] + s[1]) / 2, 0);
      B.at(ball(0.0035, 8, 6), '#ff6a1f', 0, 0.0505, 0); B.at(new THREE.TorusGeometry(0.0045, 0.002, 5, 10), INK, 0, -0.011, 0.0265, { rx: -0.36 }); break; }
    case 'tire': {
      const p = [[0.024, 0.0165], [0.030, 0.0195], [0.040, 0.021], [0.048, 0.021], [0.0523, 0.0193], [0.054, 0.015], [0.054, 0.005], [0.0525, 0.003], [0.0525, -0.003], [0.054, -0.005], [0.054, -0.015], [0.0523, -0.0193], [0.048, -0.021], [0.040, -0.021], [0.030, -0.0195], [0.024, -0.0165]].map(q => new THREE.Vector2(q[0], q[1])).reverse();
      B.at(new THREE.LatheGeometry(p, 24), (x, y, z) => { const r = Math.hypot(x, z); return r < 0.041 && r > 0.029 ? '#f4f1e6' : Math.round(Math.atan2(z, x) / (Math.PI / 12)) % 2 && r > 0.0522 ? '#14151a' : '#2e3038'; }, 0, 0, 0, { rx: Math.PI / 2 });
      B.at(ball(0.0265, 16, 8), '#ffffff', 0, 0, 0, { sz: 0.72, tint: 1 }).at(new THREE.CylinderGeometry(0.0252, 0.0252, 0.0300, 20), '#e6e6e6', 0, 0, 0, { rx: Math.PI / 2, tint: 1 }); smile(0, -0.003, 0.0195, 0.010, true); break; }
    case 'sock':
      B.at(cap(0.027, 0.026), '#ffffff', -0.014, 0.018, 0, { tint: 1 }).at(cap(0.020, 0.026), (x, y) => (y < -0.022 ? '#ffe04a' : '#ffffff'), 0.012, -0.032, 0, { ...X, tint: 1 });
      for (const y of [-0.004, 0.044]) B.at(new THREE.CylinderGeometry(0.0272, 0.0272, 0.007, 14, 1, true), '#fff6e6', -0.014, y, 0); B.at(new THREE.CylinderGeometry(0.0272, 0.0272, 0.012, 14, 1, true), '#ffe04a', 0.026, -0.032, 0, X);
      B.at(ball(0.0055, 8, 6), '#ffb08a', -0.0135, 0.019, 0.026); for (const m of [-1, 1]) B.at(ball(0.008, 8, 6), '#3a2216', -0.0135 + m * 0.0075, 0.010, 0.025, { sx: 1.25, sy: 0.55, sz: 0.55, rz: -m * 0.35 }); break;
    case 'fish':
      B.at(cap(0.020, 0.034, 16), (x, y, z) => (x > 0.010 ? '#fff0d8' : Math.sin(y * 260) > 0.75 ? '#dfe9f5' : '#ffffff'), 0.012, 0, 0, { ...X, tint: 1 }).at(roundBox(THREE, 0.018, 0.030, 0.008, 0.004), '#ffffff', -0.052, 0, 0, { tint: 1 }).at(roundBox(THREE, 0.016, 0.008, 0.004, 0.003), '#ffffff', 0.002, 0.0305, 0, { tint: 1, rz: -0.12 });
      smile(0.031, -0.002, 0.0325, 0.006, false, 0.002); B.at(roundBox(THREE, 0.0055, 0.0045, 0.003, 0.002), '#e5263d', 0.029, -0.014, 0.0315, { rx: 0.35 }).at(roundBox(THREE, 0.0065, 0.0095, 0.0025, 0.002), '#e5263d', 0.029, -0.0245, 0.0255, { rx: 0.75 }); break;
    case 'cactus':
      B.at(cap(0.028, 0.029), (x, y, z) => (Math.round(Math.atan2(z, x) / (Math.PI / 7)) % 2 ? '#ffffff' : '#cfe6c4'), 0, 0, 0, { tint: 1 });
      B.at(cap(0.012, 0.013, 10), '#ffffff', -0.050, 0.012, 0, { tint: 1 }).at(cap(0.012, 0.013, 10), '#ffffff', 0.050, 0.024, 0, { tint: 1 }).at(cap(0.034, 0.011, 10), '#eaf5e4', 0, 0.002, 0, { ...X, tint: 1 });
      for (let i = 0; i < 5; i++) B.at(ball(0.0065, 8, 6), '#ff5fa8', Math.cos(i * 1.257) * 0.0085, 0.0535, Math.sin(i * 1.257) * 0.0085, { sy: 0.6 }); B.at(ball(0.005, 8, 6), '#ffe04a', 0, 0.0545, 0); smile(0, 0.007, 0.0288, 0.008, true); break;
  }
  return B.done();
}

/* ---------- the machine lights itself, so it looks the same in any room and costs the same on any PC ---------- */
function createInsideMaterial(THREE, shared, o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), shared), fog: true, side: o.side || THREE.FrontSide,
    defines: Object.assign({}, o.metal ? { METAL: 1 } : null, o.outside ? { OUTSIDE: 1 } : null),
    vertexShader: `
      attribute vec3 color; attribute float tint;
      uniform mat4 uToMachine; varying vec3 vCol; varying vec3 vP; varying vec3 vN; varying vec3 vE; varying vec2 vUv2; uniform vec3 uEye;
      #include <common>
      #include <fog_pars_vertex>
      #include <logdepthbuf_pars_vertex>
      void main() {
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
          m = m * instanceMatrix;
        #endif
        vCol = color; vUv2 = uv;
        #ifdef USE_INSTANCING_COLOR
          vCol = mix(color, color * instanceColor, tint);
        #endif
        mat4 L = uToMachine * m; vP = (L * vec4(position, 1.0)).xyz; vN = mat3(L) * normal; vE = uEye - vP;
        vec4 mvPosition = viewMatrix * m * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <logdepthbuf_vertex>
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform sampler2D uArt; uniform float uDim; uniform vec3 uLight; uniform vec3 uClaw; uniform float uSpot; varying vec3 vCol; varying vec3 vP; varying vec3 vN; varying vec3 vE; varying vec2 vUv2;
      #include <common>
      #include <fog_pars_fragment>
      #include <logdepthbuf_pars_fragment>
      void main() {
        #include <logdepthbuf_fragment>
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 e = normalize(vE);
        vec3 base = vCol * texture2D(uArt, vUv2).rgb;
        #ifdef OUTSIDE
          float up = 0.62 + 0.30 * n.y + 0.22 * n.z; vec3 c = base * up;
        #else
          vec3 l = normalize(vec3(0.0, 1.68, 0.16) - vP);
          float d = max(0.0, (dot(n, l) + 0.35) / 1.35);
          float ao = mix(0.58, 1.0, smoothstep(0.795, 0.88, vP.y)); ao = vP.y < 0.79 ? 0.42 : ao;        // deep in the pile is darker
          float r = length(vP.xz - uClaw.xz), under = step(vP.y, uClaw.y) * max(0.0, n.y);
          float shade = 1.0 - under * (0.80 * (1.0 - smoothstep(0.022, 0.044, r)) * 0.6);   // the claw's own shadow
          vec3 c = base * uLight * (0.50 * (0.4 + 0.6 * shade) + 0.80 * d * shade) * ao;
          c += (base * 1.15 + vec3(0.10, 0.075, 0.03)) * uSpot * under * (1.0 - smoothstep(0.088, 0.104, r)) * (0.35 + 0.65 * smoothstep(0.012, 0.030, r));   // lamp in the claw: the lit ring is exactly where the fingers come down
          c += vec3(0.55, 0.40, 0.08) * uSpot * under * (1.0 - smoothstep(0.0015, 0.004, abs(r - 0.101)));
          c += base * 0.20 * pow(1.0 - max(0.0, dot(n, e)), 3.0) * ao;                                   // soft fuzzy edge
        #endif
        #ifdef METAL
          float b = reflect(-e, n).y; c = base * mix(vec3(0.16, 0.13, 0.26), vec3(1.0, 0.98, 0.94), smoothstep(-0.25, 0.75, b)); c += vec3(0.55) * smoothstep(0.86, 0.96, b); c += vec3(0.25, 0.05, 0.18) * smoothstep(0.35, 0.0, abs(b + 0.35));
        #endif
        gl_FragColor = vec4(c * uDim, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
}

function createLooks(THREE, logic, options) {
  const doc = options.document || document, models = options.models || {};
  const root = new THREE.Group(); root.name = 'claw-machine';
  const trash = [];                                    // everything that must be freed in remove()
  const keep = x => { trash.push(x); return x; };
  const tex = (cv, mip) => { const t = keep(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (!mip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t; };
  const art = tex(paintArt(doc), true), faces = tex(paintFaces(doc)), glassT = tex(paintGlass(doc), true); faces.repeat.set(1 / 5, 1);
  const shared = { uDim: { value: 1 }, uToMachine: { value: new THREE.Matrix4() }, uArt: { value: art }, uLight: { value: new THREE.Color(1, 1, 1) }, uClaw: { value: new THREE.Vector3() }, uSpot: { value: 0 }, uEye: { value: new THREE.Vector3(0, 1.6, 1.4) } };
  const inside = keep(createInsideMaterial(THREE, shared)), metal = keep(createInsideMaterial(THREE, shared, { metal: true })), outside = keep(createInsideMaterial(THREE, shared, { outside: true })), outside2 = keep(createInsideMaterial(THREE, shared, { outside: true, side: THREE.DoubleSide }));
  const body = keep(new THREE.MeshLambertMaterial({ map: art, vertexColors: true, emissive: 0xffffff, emissiveMap: art, emissiveIntensity: 0.22 }));
  body.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); };
  const lit = keep(new THREE.MeshBasicMaterial({ map: art, vertexColors: true }));
  const glassM = keep(new THREE.MeshBasicMaterial({ map: glassT, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const parts = {};
  /* every moving or fixed part goes through here, so any of them can be replaced: models.head = yourObject3D */
  function part(name, geo, mat, parent) {
    let o; const own = models[name];
    if (own) { o = typeof own === 'function' ? own(THREE) : own; geo && geo.dispose(); o.userData.clawForeign = true; }
    else { o = new THREE.Mesh(keep(geo), mat); }
    const g = new THREE.Group(); g.name = name; g.add(o); (parent || root).add(g); parts[name] = g; return g;
  }
  const Bd = () => createBuilder(THREE), F = DIM.floor, C = DIM.chute, X = 0.42, Zb = -0.43, Zf = 0.43;
  const INK = '#1b1035', PINK = '#ff3d8b', TEAL = '#17d0c4', YEL = '#ffd23a', DARK = '#120b24';

  /* ----- cabinet, outside ----- */
  { const b = Bd(), H = 0.80, y0 = 0.06, dx0 = -0.355, dx1 = -0.145, dy0 = 0.325, dy1 = 0.555;
    b.box(-0.385, 0.385, 0, y0, -0.395, 0.395, '#0c0818', 'ud');
    b.quad([-X, y0, Zf], [X, y0, Zf], [X, y0, Zb], [-X, y0, Zb], DARK);     // underside, seen only from the floor
    b.quad([X, y0, Zf], [X, y0, Zb], [X, H, Zb], [X, H, Zf], '#ffffff', ['side']); b.quad([-X, y0, Zb], [-X, y0, Zf], [-X, H, Zf], [-X, H, Zb], '#ffffff', ['side']);
    b.quad([X, y0, Zb], [-X, y0, Zb], [-X, 1.62, Zb], [X, 1.62, Zb], INK);
    const u = x => (x + X) / (2 * X), v = y => (y - y0) / (H - y0), fq = (xa, xb, ya, yb) => b.quad([xa, ya, Zf], [xb, ya, Zf], [xb, yb, Zf], [xa, yb, Zf], '#ffffff', ['front', u(xa), v(ya), u(xb), v(yb)]);
    fq(-X, X, y0, dy0); fq(-X, dx0, dy0, dy1); fq(dx1, X, dy0, dy1); fq(-X, X, dy1, H);
    b.quad([dx0, dy0, 0.372], [dx1, dy0, 0.372], [dx1, dy0, Zf], [dx0, dy0, Zf].slice(), YEL);                               // door tunnel
    b.quad([dx0, dy0, Zf], [dx0, dy1, Zf], [dx0, dy1, 0.372], [dx0, dy0, 0.372], YEL); b.quad([dx1, dy0, 0.372], [dx1, dy1, 0.372], [dx1, dy1, Zf], [dx1, dy0, Zf], YEL); b.quad([dx0, dy1, Zf], [dx1, dy1, Zf], [dx1, dy1, 0.372], [dx0, dy1, 0.372], YEL);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const xa = sx < 0 ? -X : 0.379, xb = sx < 0 ? -0.379 : X, za = sz < 0 ? Zb : 0.379, zb = sz < 0 ? -0.379 : Zf; b.box(xa, xb, H, 1.62, za, zb, sz > 0 ? PINK : '#a02a78', 'ud' + (sz < 0 ? 'b' : '')); }
    b.box(-0.379, 0.379, H, F + 0.018, 0.386, 0.424, TEAL, 'dlr'); b.box(0.386, 0.414, H, F + 0.018, -0.379, 0.379, TEAL, 'dfb'); b.box(-0.414, -0.386, H, F + 0.018, -0.379, 0.379, TEAL, 'dfb');
    // roof box with the leaning sign
    const p = [[Zb, 1.62], [0.436, 1.62], [0.486, 1.965], [0.466, 1.995], [Zb, 1.995]], w = 0.428;
    b.quad([-w, 1.62, Zb], [w, 1.62, Zb], [w, 1.62, 0.436], [-w, 1.62, 0.436], INK);
    b.quad([-w, p[2][1], p[2][0]], [w, p[2][1], p[2][0]], [w, p[3][1], p[3][0]], [-w, p[3][1], p[3][0]], PINK); b.quad([-w, 1.995, p[3][0]], [w, 1.995, p[3][0]], [w, 1.995, Zb], [-w, 1.995, Zb], PINK); b.quad([w, 1.62, Zb], [-w, 1.62, Zb], [-w, 1.995, Zb], [w, 1.995, Zb], INK);
    for (const s of [-1, 1]) { const q = (a, c2, d, e) => s > 0 ? b.quad(a, c2, d, e, '#7a2ccf') : b.quad(c2, a, e, d, '#7a2ccf'); q([s * w, 1.62, 0.436], [s * w, 1.62, Zb], [s * w, 1.965, Zb], [s * w, 1.965, 0.486]); q([s * w, 1.965, 0.486], [s * w, 1.965, Zb], [s * w, 1.995, Zb], [s * w, 1.995, 0.466]); }
    // control desk
    const D = [[Zf, 0.66], [0.590, 0.715], [0.600, 0.745], [Zf, 0.795]], dw = 0.40; const dq = (i, j, col, a) => b.quad([-dw, D[i][1], D[i][0]], [dw, D[i][1], D[i][0]], [dw, D[j][1], D[j][0]], [-dw, D[j][1], D[j][0]], col, a);
    dq(0, 1, DARK); dq(1, 2, YEL); dq(2, 3, '#ffffff', ['deck']);
    for (const s of [-1, 1]) { const t = D.map(q => [s * dw, q[1], q[0]]); s > 0 ? b.quad(t[1], t[0], t[3], t[2], PINK) : b.quad(t[0], t[1], t[2], t[3], PINK); }
    b.box(0.115, 0.265, 0.40, 0.60, Zf, 0.442, '#8b93a5', 'bf'); b.quad([0.115, 0.40, 0.442], [0.265, 0.40, 0.442], [0.265, 0.60, 0.442], [0.115, 0.60, 0.442], '#ffffff', ['plate']);
    b.box(-0.372, -0.355 + 0.0, 0.31, 0.57, Zf, 0.440, INK, 'b').box(-0.145, -0.128, 0.31, 0.57, Zf, 0.440, INK, 'b').box(-0.355, -0.145, 0.555, 0.57, Zf, 0.440, INK, 'blr').box(-0.355, -0.145, 0.31, 0.325, Zf, 0.440, INK, 'blr');
    part('cabinet', b.done(), body); }

  /* ----- lit panels: sign and ceiling tubes ----- */
  { const b = Bd(), z = y => 0.436 + (y - 1.62) * 0.05 / 0.345 + 0.004, a = 1.640, c = 1.945;
    b.quad([-0.405, a, z(a)], [0.405, a, z(a)], [0.405, c, z(c)], [-0.405, c, z(c)], '#ffffff', ['marquee']);
    for (const s of [-1, 1]) b.box(s * 0.30 - 0.016, s * 0.30 + 0.016, 1.598, 1.612, -0.10, 0.33, '#fffbe6', 'u');
    part('sign', b.done(), lit); }

  /* ----- inside of the glass box ----- */
  { const b = Bd(), W = 0.373, fy = F - 0.0008, SK = 0.075, i0 = W - SK, top = 1.614, hx = DIM.hatch.x, hz = DIM.hatch.z, hh = 0.085, R = '#ffffff';
    const fl = (x0, x1, z0, z1) => b.quad([x0, fy, z1], [x1, fy, z1], [x1, fy, z0], [x0, fy, z0], R, ['floor', (x0 + W) / (2 * W), (z0 + W) / (2 * W), (x1 + W) / (2 * W), (z1 + W) / (2 * W)]);
    fl(C.x1, i0, -i0, i0); fl(-i0, C.x1, -i0, C.z0);
    const sk = '#ff8a3c', yT = fy + SK;       // sloped edges, corners mitred
    b.quad([i0, fy, -i0], [i0, fy, i0], [W, yT, W], [W, yT, -W], sk); b.quad([-i0, fy, -i0], [i0, fy, -i0], [W, yT, -W], [-W, yT, -W], '#ff9d4a');
    b.quad([-i0, fy, C.z0], [-i0, fy, -i0], [-W, yT, -W], [-W, yT, C.z0], sk); b.quad([i0, fy, i0], [C.x1, fy, i0], [C.x1, yT, W], [W, yT, W], '#ff9d4a');
    const G2 = 0.3765, yb = F - 0.012, back = '#d9632a';      // what you see of the slopes from outside, through the glass
    b.quad([C.x1, yb, G2], [G2, yb, G2], [G2, yT, G2], [C.x1, yT, G2], back); b.quad([G2, yb, G2], [G2, yb, -G2], [G2, yT, -G2], [G2, yT, G2], back); b.quad([-G2, yb, -G2], [-G2, yb, C.z0], [-G2, yT, C.z0], [-G2, yT, -G2], back);
    b.quad([C.x1, yT, G2], [G2, yT, G2], [W, yT, W], [C.x1, yT, W], YEL); b.quad([W, yT, W], [G2, yT, G2], [G2, yT, -G2], [W, yT, -W], YEL); b.quad([-G2, yT, C.z0], [-W, yT, C.z0], [-W, yT, -W], [-G2, yT, -G2], YEL);
    const cx = C.x1 + 0.0025, cz2 = C.z0 - 0.0025; b.quad([cx, fy, i0], [cx, fy, G2], [cx, yT, G2], [cx, yT, W], sk); b.quad([-G2, fy, cz2], [-i0, fy, cz2], [-W, yT, cz2], [-G2, yT, cz2], sk);      // ends of the slopes, just clear of the fence panes
    b.quad([-W, F, W], [-W, F, C.z0], [-G2, F + 0.019, C.z0], [-G2, F + 0.019, W], '#ff9d2a'); b.quad([C.x1, F, 0.372], [-W, F, 0.372], [-W, F + 0.019, G2], [C.x1, F + 0.019, G2], '#ff9d2a');
    b.quad([-0.379, yT, -W], [0.379, yT, -W], [0.379, top, -W], [-0.379, top, -W], '#dcdcdc', ['back']);
    // ceiling with a square hole for new prizes, and a dark box above it
    const cq = (x0, x1, z0, z1) => b.quad([x0, top, z0], [x1, top, z0], [x1, top, z1], [x0, top, z1], '#6a55c8'); cq(-0.379, hx - hh, -W, 0.379); cq(hx + hh, 0.379, -W, 0.379); cq(hx - hh, hx + hh, -W, hz - hh); cq(hx - hh, hx + hh, hz + hh, 0.379);
    const y2 = 1.86; b.quad([hx - hh, top, hz + hh], [hx - hh, top, hz - hh], [hx - hh, y2, hz - hh], [hx - hh, y2, hz + hh], INK); b.quad([hx + hh, top, hz - hh], [hx + hh, top, hz + hh], [hx + hh, y2, hz + hh], [hx + hh, y2, hz - hh], INK);
    b.quad([hx - hh, top, hz - hh], [hx + hh, top, hz - hh], [hx + hh, y2, hz - hh], [hx - hh, y2, hz - hh], INK); b.quad([hx + hh, top, hz + hh], [hx - hh, top, hz + hh], [hx - hh, y2, hz + hh], [hx + hh, y2, hz + hh], INK); b.quad([hx - hh, y2, hz - hh], [hx + hh, y2, hz - hh], [hx + hh, y2, hz + hh], [hx - hh, y2, hz + hh], INK);
    // chute, down to the prize door
    const y0 = C.bottom - 0.001, a = -W, e = C.x1 - 0.0005, f = C.z0 + 0.0005, cz = 0.372, cY = '#ffcf33', cO = '#ff9d2a';
    b.quad([a, y0, cz], [e, y0, cz], [e, y0, f], [a, y0, f], '#ff5f9e'); b.quad([a, y0, cz], [a, y0, f], [a, F, f], [a, F, cz], cO); b.quad([e, y0, f], [e, y0, cz], [e, F - 0.001, cz], [e, F - 0.001, f], cO); b.quad([a, y0, f], [e, y0, f], [e, F - 0.001, f], [a, F - 0.001, f], cY);
    b.quad([e, y0, cz], [a, y0, cz], [a, 0.325, cz], [e, 0.325, cz], cY); b.quad([e, 0.555, cz], [a, 0.555, cz], [a, F, cz], [e, F, cz], cY); b.quad([-0.355, 0.325, cz], [a, 0.325, cz], [a, 0.555, cz], [-0.355, 0.555, cz], cY); b.quad([e, 0.325, cz], [-0.145, 0.325, cz], [-0.145, 0.555, cz], [e, 0.555, cz], cY);
    // fence rail and foot
    const yF = F + C.fence, tube = (x0, z0, x1, z1, y, r, col) => { const L = Math.hypot(x1 - x0, z1 - z0); b.at(new THREE.CylinderGeometry(r, r, L, 8, 1, true), col, (x0 + x1) / 2, y, (z0 + z1) / 2, Math.abs(x1 - x0) > Math.abs(z1 - z0) ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 }); };
    tube(C.x1, C.z0, C.x1, 0.373, yF, 0.0052, YEL); tube(-0.373, C.z0, C.x1, C.z0, yF, 0.0052, YEL); b.at(new THREE.SphereGeometry(0.0054, 8, 6), YEL, C.x1, yF, C.z0);
    b.box(C.x1 - 0.0045, C.x1 + 0.0045, F - 0.0004, F + 0.012, C.z0 + 0.0045, 0.373, PINK, 'dfb'); b.box(-0.373, C.x1 + 0.0045, F - 0.0004, F + 0.012, C.z0 - 0.0045, C.z0 + 0.0045, PINK, 'dl');
    part('inside', b.done(), inside);
    const r = Bd(); for (const s of [-1, 1]) r.box(s * 0.352 - 0.010, s * 0.352 + 0.010, 1.574, 1.594, -0.372, 0.378, '#d8dce8', 'b'); part('rails', r.done(), metal); }

  /* ----- glass: light only adds on top, so the panes can never fight or sort wrongly ----- */
  { const b = Bd(), G = 0.381, y0 = F + 0.018, y1 = 1.62, U = (a, c, d, e, col) => { const n = Bd(); b.quad(a, c, d, e, col); };
    U([-0.379, y0, G], [0.379, y0, G], [0.379, y1, G], [-0.379, y1, G], '#ffffff'); U([G, y0, 0.379], [G, y0, -0.379], [G, y1, -0.379], [G, y1, 0.379], '#ffffff'); U([-G, y0, -0.379], [-G, y0, 0.379], [-G, y1, 0.379], [-G, y1, -0.379], '#ffffff');
    const yF = F + C.fence - 0.005, a = F + 0.012; U([C.x1, a, 0.373], [C.x1, a, C.z0], [C.x1, yF, C.z0], [C.x1, yF, 0.373], '#ffe08a'); U([-0.373, a, C.z0], [C.x1, a, C.z0], [C.x1, yF, C.z0], [-0.373, yF, C.z0], '#ffe08a');
    const g = b.done(), uv = g.attributes.uv; for (let q = 0; q < uv.count / 4; q++) [[0, 0], [1, 0], [1, 1], [0, 1]].forEach((c, i) => uv.setXY(q * 4 + i, c[0], c[1]));
    const gl = part('glass', g, glassM); gl.children[0].renderOrder = 5; }

  /* ----- gantry, claw ----- */
  { const b = Bd(); b.box(-0.350, 0.350, 1.580, 1.600, -0.012, 0.012, '#cfd4e2'); part('bridge', b.done(), metal); }
  { const b = Bd(); b.at(roundBox(THREE, 0.045, 0.026, 0.040, 0.008), PINK, 0, 0.026, 0).at(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 12), '#3a3150', 0, -0.004, 0); for (const s of [-1, 1]) b.at(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 12), YEL, s * 0.02, 0.026, 0.0425, { rx: Math.PI / 2 }); part('carriage', b.done(), inside); }
  { const b = Bd(); b.at(new THREE.CylinderGeometry(0.0032, 0.0032, 1, 6, 1, true), '#4b4660', 0, -0.5, 0); part('cable', b.done(), inside); }
  { const b = Bd(), h = DIM.head; b.at(new THREE.CylinderGeometry(h.r, h.r, h.h * 2 - 0.008, 20), '#e6e9f2', 0, 0, 0).at(new THREE.CylinderGeometry(h.r - 0.006, h.r, 0.004, 20, 1), '#e6e9f2', 0, h.h - 0.002, 0).at(new THREE.CylinderGeometry(h.r, h.r - 0.006, 0.004, 20, 1), '#e6e9f2', 0, -h.h + 0.002, 0).at(new THREE.CylinderGeometry(0.006, 0.014, 0.018, 12), '#e6e9f2', 0, h.h + 0.009, 0).at(new THREE.CylinderGeometry(h.r + 0.0016, h.r + 0.0016, 0.010, 20, 1, true), '#ff5f9e', 0, 0.010, 0);
    for (const y of FINGER_YAWS) b.at(roundBox(THREE, 0.008, 0.008, 0.008, 0.002), '#aab0c2', Math.cos(y) * 0.027, -0.026, -Math.sin(y) * 0.027, { ry: y }); part('head', b.done(), metal); }
  for (let i = 0; i < 3; i++) { const b = Bd(), P = DIM.finger.pts, r = DIM.finger.r;
    for (let k = 0; k < 3; k++) { const p = P[k], q = P[k + 1], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
      if (k < 2) b.at(new THREE.CylinderGeometry(r, r, L, 8, 1, true), '#dfe3ee', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0, { rz: an - Math.PI / 2 }); else b.at(roundBox(THREE, L / 2 + 0.0035, r, DIM.finger.padW, 0.0035), '#dfe3ee', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0, { rz: an });
      if (k < 2) b.at(new THREE.SphereGeometry(r * 1.12, 10, 8), '#dfe3ee', q[0], q[1], 0); }
    // it has been through a lot
    if (i === 0) b.at(roundBox(THREE, 0.009, 0.0052, 0.0056, 0.0015), '#f2b98a', 0.0545, -0.074, 0, { rz: Math.PI / 2 + 0.09 });
    part('finger' + (i + 1), b.done(), metal); }

  /* ----- stick, button, coin, prize door, hatch, parachute, face ----- */
  const deckY = z => 0.795 - (z - 0.43) * 0.05 / 0.17;
  { const b = Bd(); b.at(new THREE.CylinderGeometry(0.010, 0.024, 0.016, 16), '#0f0a1e', 0, 0.007, 0).at(new THREE.CylinderGeometry(0.0055, 0.0055, 0.07, 10, 1, true), '#c8ccd8', 0, 0.045, 0).at(new THREE.SphereGeometry(0.021, 18, 12), '#ff2f4f', 0, 0.092, 0); const g = part('stick', b.done(), outside); g.position.set(-0.114, deckY(0.515) + 0.001, 0.515); }
  const lampM = keep(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  { const b = Bd(); b.at(new THREE.CylinderGeometry(0.038, 0.041, 0.012, 24), '#f4f1e6', 0, 0.005, 0); const g = part('buttonRing', b.done(), outside); g.position.set(0.152, deckY(0.515) + 0.001, 0.515); g.rotation.x = 0.286;
    const c = new THREE.LatheGeometry([[0.029, 0.008], [0.029, 0.020], [0.024, 0.026], [0.012, 0.0285], [0.0001, 0.029]].map(p => new THREE.Vector2(p[0], p[1])), 24); part('button', c, lampM, g); }
  { const b = Bd(); b.at(new THREE.CylinderGeometry(0.0125, 0.0125, 0.0025, 18), (x, y, z) => (Math.hypot(x, z) < 0.009 ? '#ffd76a' : '#e0a52a'), 0, 0, 0, { rz: Math.PI / 2 }); part('coin', b.done(), outside).visible = false; }
  const flapM = keep(new THREE.MeshBasicMaterial({ color: 0x3a1f7a, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
  { const g = part('door', new THREE.PlaneGeometry(0.204, 0.222).translate(0, -0.112, 0), flapM); g.position.set(-0.25, 0.552, 0.418); }
  for (const s of [-1, 1]) { const b = Bd(); b.box(s < 0 ? 0 : -0.0845, s < 0 ? 0.0845 : 0, 0, 0.004, -0.0835, 0.0835, YEL); const g = part(s < 0 ? 'hatchLeft' : 'hatchRight', b.done(), inside); g.position.set(DIM.hatch.x + s * 0.0848, 1.6165, DIM.hatch.z); }
  { const b = Bd(); b.at(new THREE.SphereGeometry(0.062, 16, 6, 0, Math.PI * 2, 0, Math.PI * 0.42), (x, y, z) => (Math.floor(Math.atan2(z, x) / (Math.PI / 4) + 8.01) % 2 ? '#ffffff' : '#ff3d8b'), 0, 0, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; b.at(new THREE.CylinderGeometry(0.0007, 0.0007, 0.094, 4, 1, true), '#fff3d6', Math.cos(a) * 0.029, -0.028, Math.sin(a) * 0.029, { rz: -Math.cos(a) * 0.62, rx: Math.sin(a) * 0.62 }); }
    part('parachute', b.done(), keep(createInsideMaterial(THREE, shared, { side: THREE.DoubleSide }))).visible = false; }
  const lean = Math.atan2(0.05, 0.345), faceZ = 0.436 + 0.1725 * 0.05 / 0.345 + 0.009;
  { const g = part('face', new THREE.CircleGeometry(0.073, 28), keep(new THREE.MeshBasicMaterial({ map: faces }))); g.position.set(0.0395, 1.7925, faceZ); g.rotation.x = lean; }

  /* ----- bulbs: one draw call, colours change ----- */
  const bulbs = []; const sz = y => 0.436 + (y - 1.62) * 0.05 / 0.345 + 0.004;
  for (let i = 0; i < 15; i++) bulbs.push([-0.413 + i * 0.059, 1.955, sz(1.955), 0.0085]);
  for (let i = 0; i < 5; i++) bulbs.push([0.4155, 1.90 - i * 0.055, sz(1.90 - i * 0.055), 0.0085]);
  for (let i = 0; i < 15; i++) bulbs.push([0.413 - i * 0.059, 1.6305, sz(1.6305), 0.0085]);
  for (let i = 0; i < 5; i++) bulbs.push([-0.4155, 1.68 + i * 0.055, sz(1.68 + i * 0.055), 0.0085]);
  const RING = bulbs.length;
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) bulbs.push([s * 0.40, 1.52 - i * 0.105, 0.430, 0.008]);
  const POST = bulbs.length;
  for (let i = 0; i < 5; i++) bulbs.push([0.142 + i * 0.024, 0.633, 0.430, 0.006]);       // coins waiting
  for (let i = 0; i < 3; i++) bulbs.push([0.190, 0.585 - i * 0.014, 0.442, 0.0042]);       // arrow into the slot
  const bulbMesh = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(1, 6, 4)), keep(new THREE.MeshBasicMaterial()), bulbs.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Pv = new THREE.Vector3(), Sv = new THREE.Vector3(), col = new THREE.Color(), one = new THREE.Vector3(1, 1, 1), Z3 = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3(0, 1, 0);
  bulbs.forEach((b, i) => { bulbMesh.setMatrixAt(i, M.compose(Pv.set(b[0], b[1], b[2]), Q.identity(), Sv.setScalar(b[3]))); bulbMesh.setColorAt(i, col.set('#ffffff')); });
  bulbMesh.name = 'bulbs'; bulbMesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0.4), 1.1); root.add(bulbMesh);

  /* ----- prizes: one draw call per kind; eyes: two for all of them together ----- */
  const boxSphere = new THREE.Sphere(new THREE.Vector3(0, 1.0, 0), 0.95), kinds = {}, prizeGeo = {};
  for (const k of PRIZE_IDS) {
    if (models.prizes && models.prizes[k]) { kinds[k] = { own: models.prizes[k], pool: new Map() }; continue; }
    const g = prizeGeo[k] = keep(buildPrize(THREE, k)), m = new THREE.InstancedMesh(g, inside, PRIZE_COUNT + 2); m.name = 'prize-' + k; m.count = 0; m.setColorAt(0, col.set('#ffffff')); m.boundingSphere = boxSphere; root.add(m); kinds[k] = { mesh: m };
  }
  // in the house: rounder things have fewer sides for whoever stands far from it (looks.far)
  const Coarse = Object.assign({}, THREE, { SphereGeometry: function (r, a, b, ...q) { return new THREE.SphereGeometry(r, Math.max(5, a >> 1), Math.max(3, b >> 1), ...q); }, LatheGeometry: function (p, n) { return new THREE.LatheGeometry(p.filter((q, i) => i % 2 === 0 || i === p.length - 1), Math.max(6, n >> 1)); }, TorusGeometry: function (r, w, a, b, ...q) { return new THREE.TorusGeometry(r, w, 3, 4, ...q); }, CylinderGeometry: function (a, b, h, n, ...q) { return new THREE.CylinderGeometry(a, b, h, Math.max(5, n >> 1), ...q); } }), fine = {}, coarse = {};
  for (const k in prizeGeo) { fine[k] = prizeGeo[k]; coarse[k] = keep(buildPrize(Coarse, k)); }
  const EYE_MAX = (PRIZE_COUNT + 2) * 2 + 2, eyeW = new THREE.InstancedMesh(keep(eyeGeo('#ffffff', 10, 7)), inside, EYE_MAX), eyeP = new THREE.InstancedMesh(keep(eyeGeo('#120a20', 7, 5)), inside, EYE_MAX);
  function eyeGeo(c, a, b) { return Bd().at(new THREE.SphereGeometry(1, a, b), c, 0, 0, 0).done(); }
  for (const m of [eyeW, eyeP]) { m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 1.2); root.add(m); } eyeW.name = 'eyes'; eyeP.name = 'pupils';
  const eyeFine = [eyeW.geometry, eyeP.geometry], eyeCoarse = [keep(eyeGeo('#ffffff', 6, 4)), keep(eyeGeo('#120a20', 5, 3))]; let isFar = false, dimmed = 1; const own = [];
  root.traverse((o) => { const m = o.material; if (m && !m.isShaderMaterial && m !== lampM && m.color && !own.some((q) => q.m === m)) own.push({ m, c: m.color.clone(), e: m.emissiveIntensity }); });
  function far(on) { if (on === isFar) return; isFar = on; for (const k in fine) if (kinds[k].mesh) kinds[k].mesh.geometry = (on ? coarse : fine)[k]; [eyeW, eyeP].forEach((m, i) => { m.geometry = (on ? eyeCoarse : eyeFine)[i]; }); }
  function dim(k) { shared.uDim.value = k; if (k === dimmed) return; dimmed = k; for (const q of own) { q.m.color.copy(q.c).multiplyScalar(k); if (q.e !== undefined) q.m.emissiveIntensity = q.e * k; } }

  /* ---------- moving it all ---------- */
  const light = shared.uLight.value, wantLight = new THREE.Color(1, 1, 1), look = new THREE.Vector3(), eyeLocal = shared.uEye.value, V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), Q2 = new THREE.Quaternion();
  let time = 0, show = null, showT = 0, faceN = 0, stickX = 0, stickZ = 0, btn = 0, doorA = 0, doorV = 0, coinT = -1, blink = 0, hold = 0, chute = null, chuteT = 0, shake = 0;
  const lerp = (a, b, t) => a + (b - a) * t;
  function place(g, o, f) { g.position.set(lerp(o.px, o.x, f), lerp(o.py, o.y, f), lerp(o.pz, o.z, f)); Q.set(o.pqx, o.pqy, o.pqz, o.pqw); Q2.set(o.qx, o.qy, o.qz, o.qw); g.quaternion.copy(Q).slerp(Q2, f); }
  function onEvent(e) {
    if (e.type === 'win') { show = 'win'; showT = 4.5; } if (e.type === 'lose') { show = e.a ? 'almost' : 'lose'; showT = e.a ? 3.2 : 2.2; } if (e.type === 'tilt') { show = 'tilt'; showT = 5; }
    if (e.type === 'coin') coinT = 0; if (e.type === 'press') btn = 1; if (e.type === 'prize') doorV = 7; if (e.type === 'refill') { chute = e.a; chuteT = 1; } if (e.type === 'bump') shake = 1; if (e.type === 'deadStick') hold = 0.6;
  }
  function update(dt, f, camera) {
    time += dt; showT -= dt; if (showT <= 0) show = null; hold -= dt;
    const S = logic.state, ph = S.phase;
    root.updateWorldMatrix(true, false); shared.uToMachine.value.copy(root.matrixWorld).invert();
    if (camera) eyeLocal.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(shared.uToMachine.value); else eyeLocal.set(0, 1.6, 1.4);
    /* claw and gantry */
    const names = ['head', 'finger1', 'finger2', 'finger3']; for (let i = 0; i < 4; i++) place(parts[names[i]], logic.parts[i], f);
    const h = parts.head, cx = logic.car.x, cz = logic.car.z; parts.carriage.position.set(cx, DIM.rail, cz); parts.bridge.position.z = cz;
    V1.set(0, DIM.head.top, 0).applyQuaternion(h.quaternion).add(h.position); V2.set(cx, DIM.rail, cz); const d = V1.distanceTo(V2); parts.cable.position.copy(V2); parts.cable.quaternion.setFromUnitVectors(up, V2.clone().sub(V1).normalize()); parts.cable.scale.set(1, d, 1);
    shared.uClaw.value.set(h.position.x, h.position.y - 0.05, h.position.z);
    shared.uSpot.value += ((ph === 'aim' || ph === 'down' || ph === 'grab' ? 1 : 0) - shared.uSpot.value) * (1 - Math.exp(-dt * 7));
    /* stick, button, coin, door, hatch */
    const st = logic.stick, k = 1 - Math.exp(-dt * 16); stickX += (st[0] - stickX) * k; stickZ += (st[1] - stickZ) * k; parts.stick.rotation.set(0.286 + stickZ * 0.38, 0, -stickX * 0.38);
    btn = Math.max(0, btn - dt * 6); parts.button.position.y = -0.009 * btn; const can = ph === 'aim'; col.setHSL(0.36, 0.95, can ? 0.42 + 0.16 * Math.sin(time * 7) : 0.10); if (S.tilt > 0) col.setHSL(0, 1, 0.3); lampM.color.copy(col).multiplyScalar(dimmed);
    if (coinT >= 0) { coinT += dt / 0.42; const c = parts.coin; c.visible = coinT < 1.15; const t = Math.min(1, coinT); c.position.set(lerp(0.30, 0.190, t), lerp(0.80, 0.499, t) + 0.12 * Math.sin(t * Math.PI), lerp(0.85, 0.455, t) - Math.max(0, coinT - 1) * 0.16); c.rotation.set(t < 1 ? t * 19 : 0, 0, 0); if (coinT > 1.15) coinT = -1; }
    doorV += (-doorA * 90 - doorV * 5) * dt; doorA += doorV * dt; if (doorA < 0) { doorA = 0; doorV *= -0.35; } parts.door.rotation.x = -Math.min(1.3, doorA);
    parts.hatchLeft.rotation.z = -S.hatch * 1.45; parts.hatchRight.rotation.z = S.hatch * 1.45;
    if (chute && chute.chuting) chuteT = 1; else chuteT = Math.max(0, chuteT - dt * 1.8);
    if (!chute || !logic.prizes.includes(chute)) { chute = logic.prizes.find(p => p.chuting) || null; }
    parts.parachute.visible = !!chute && chuteT > 0.02 && chute.y < DIM.ceil + 0.02; if (chute) { parts.parachute.position.set(lerp(chute.px, chute.x, f), lerp(chute.py, chute.y, f) + 0.118 + (1 - chuteT) * 0.05, lerp(chute.pz, chute.z, f)); parts.parachute.scale.set(1 + (1 - chuteT) * 0.5, Math.max(0.05, chuteT), 1 + (1 - chuteT) * 0.5); parts.parachute.rotation.set(Math.sin(time * 3) * 0.10, time * 0.4, Math.cos(time * 2.3) * 0.10); }
    /* a bump rocks the whole cabinet a few millimetres */
    shake = Math.max(0, shake - dt * 2.5); root.userData.rock = shake > 0 ? Math.sin(time * 48) * shake * shake * 0.012 : 0;
    /* prizes and what they look at: the claw if it moves, otherwise you */
    const idle = ph === 'idle'; look.set(h.position.x, h.position.y - 0.08, h.position.z); blink += dt;
    let e = 0; const seen = {}; for (const id in kinds) seen[id] = 0;
    for (const p of logic.prizes) {
      Pv.set(lerp(p.px, p.x, f), lerp(p.py, p.y, f), lerp(p.pz, p.z, f)); Q.set(p.pqx, p.pqy, p.pqz, p.pqw); Q2.set(p.qx, p.qy, p.qz, p.qw); Q.slerp(Q2, f); M.compose(Pv, Q, one);
      const K = kinds[p.kind];
      if (K.own) { let o = K.pool.get(p.id); if (!o) { o = typeof K.own === 'function' ? K.own(THREE, p) : K.own.clone(true); K.pool.set(p.id, o); root.add(o); } o.position.copy(Pv); o.quaternion.copy(Q); o.userData.seen = time; continue; }
      const n = seen[p.kind]++; K.mesh.setMatrixAt(n, M); K.mesh.setColorAt(n, col.set(TINTS[p.kind][p.variant % 4]));
      const T = idle ? eyeLocal : look, near = !idle && Math.hypot(p.x - look.x, p.z - look.z) < 0.10, scare = p.held ? 1.3 : near ? 1.16 : 1, shut = ((blink + p.id * 1.37) % 4.3) < 0.13 && !p.held ? 0.12 : 1;
      Q2.copy(Q).invert(); V2.copy(T).sub(Pv).applyQuaternion(Q2);
      for (const E of EYES[p.kind]) e = eye(E, V2, M, e, scare, shut);
    }
    for (const id in kinds) { const K = kinds[id]; if (K.mesh) { K.mesh.count = seen[id]; K.mesh.instanceMatrix.needsUpdate = true; K.mesh.instanceColor.needsUpdate = true; } else for (const [pid, o] of K.pool) if (o.userData.seen !== time) { root.remove(o); K.pool.delete(pid); } }
    /* the sign's face */
    faceN = show === 'win' ? 4 : show === 'lose' || show === 'almost' ? 2 : S.phase === 'home' && logic.prizes.some(p => p.held) ? 3 : idle ? 0 : 1; faces.offset.x = faceN / 5;
    M.makeRotationX(lean); M.setPosition(0.0395, 1.7925, faceZ); V2.copy(idle ? eyeLocal : look).sub(V1.set(0.0395, 1.80, faceZ)); if (!idle) V2.z = Math.max(V2.z + 0.55, 0.1);
    const j = show === 'almost' || show === 'lose' ? Math.sin(time * 24) * 0.003 : 0; for (const s of [-1, 1]) e = eye([s * 0.026, 0.018 + j, 0.002, 0.0175], V2, M, e, 1, (blink % 5.1) < 0.14 ? 0.1 : 1, 0.45);
    eyeW.count = eyeP.count = e; eyeW.instanceMatrix.needsUpdate = eyeP.instanceMatrix.needsUpdate = true;
    /* lights */
    paintBulbs(S, ph); wantLight.setRGB(1, 1, 1); if (show === 'win') wantLight.setHSL((time * 0.35) % 1, 0.75, 0.68); if (show === 'tilt') wantLight.setRGB(1.0, 0.28, 0.24); if (show === 'lose' || show === 'almost') wantLight.setRGB(0.62, 0.62, 0.85); light.lerp(wantLight, 1 - Math.exp(-dt * 6));
  }
  const eM = new THREE.Matrix4(), eQ = new THREE.Quaternion(), eP2 = new THREE.Vector3(), eS = new THREE.Vector3();
  function eye(E, dir, m, n, big, shut, flat = 1) {
    const r = E[3] * big; eQ.identity(); eM.compose(eP2.set(E[0], E[1], E[2]), eQ, eS.set(r, r * shut, r * flat)).premultiply(m); eyeW.setMatrixAt(n, eM);
    V1.copy(dir).sub(eP2).normalize(); const a = Math.hypot(V1.x, V1.y), lim = 0.62; if (a > lim) { V1.x *= lim / a; V1.y *= lim / a; } const z = Math.sqrt(1 - V1.x * V1.x - V1.y * V1.y);   // pupils slide but never leave the front of the eye
    eP2.set(E[0] + V1.x * r * 0.62, E[1] + V1.y * r * 0.62 * shut, E[2] + z * r * 0.62 * flat); eM.compose(eP2, eQ, eS.set(r * 0.52, r * 0.52 * shut, r * 0.52 * flat)).premultiply(m); eyeP.setMatrixAt(n, eM); return n + 1;
  }
  const HOT = ['#ffd23a', '#ff3d8b', '#17d0c4', '#ff7a2c'].map(c => new THREE.Color(c)), OFF = new THREE.Color('#3a2238');
  function paintBulbs(S, ph) {
    const beat = Math.floor(time * (show === 'win' ? 9 : ph === 'aim' ? 4 : 2.2));
    for (let i = 0; i < RING; i++) {
      let on, c = HOT[i % 4];
      if (show === 'win') { on = (i + beat) % 3 !== 0; c = HOT[(i + beat) % 4]; } else if (show === 'tilt') { on = Math.floor(time * 2.5) % 2 === 0; c = HOT[1]; } else if (show === 'lose' || show === 'almost') on = i > RING * (1 - showT / 2.2);
      else if (ph === 'aim') { on = i < RING * S.aim / AIM_TIME; c = S.aim < 6 ? HOT[Math.floor(time * 2.5) % 2 ? 1 : 0] : HOT[0]; }      // the ring of bulbs is the clock
      else on = (i + beat) % 4 === 0 || (i + beat) % 4 === 1; bulbMesh.setColorAt(i, on ? c : OFF);
    }
    for (let i = RING; i < POST; i++) { const n = (i - RING) % 7; let on = (n + 700 - beat) % 4 === 0; if (ph === 'down' || ph === 'grab') on = (n + 700 - Math.floor(time * 10)) % 3 === 0; if (ph === 'up') on = (n + Math.floor(time * 10)) % 3 === 0; if (show === 'win') on = (n + beat) % 2 === 0; bulbMesh.setColorAt(i, on ? HOT[2] : OFF); }
    for (let i = 0; i < 5; i++) bulbMesh.setColorAt(POST + i, i < S.credits ? HOT[0] : OFF);
    const want = ph === 'idle' && S.credits === 0, a = Math.floor(time * (hold > 0 ? 9 : 4)) % 4; for (let i = 0; i < 3; i++) bulbMesh.setColorAt(POST + 5 + i, want && a === i ? HOT[hold > 0 ? 1 : 0] : OFF);
    bulbMesh.instanceColor.needsUpdate = true;
  }
  /* a won prize as its own ordinary object, for the player's hands or a shelf; it shares nothing with the machine */
  function makePrize(kind, variant) {
    if (kinds[kind].own) { const o = kinds[kind].own; return typeof o === 'function' ? o(THREE, { kind, variant }) : o.clone(true); }
    const b = Bd(), W = '#ffffff', g = buildPrize(THREE, kind), c = g.attributes.color, t = g.attributes.tint, T = new THREE.Color(TINTS[kind][variant % 4]); for (let i = 0; i < c.count; i++) if (t.getX(i) > 0.5) c.setXYZ(i, c.getX(i) * T.r, c.getY(i) * T.g, c.getZ(i) * T.b);
    for (const E of EYES[kind]) { b.at(new THREE.SphereGeometry(E[3], 10, 7), W, E[0], E[1], E[2]).at(new THREE.SphereGeometry(E[3] * 0.52, 8, 6), '#120a20', E[0], E[1] + E[3] * 0.1, E[2] + E[3] * 0.62); }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x222222 }), o = new THREE.Group(); o.add(new THREE.Mesh(g, mat), new THREE.Mesh(b.done(), mat)); o.name = 'won-' + kind; return o;
  }
  function remove() {
    root.removeFromParent(); for (const id in kinds) if (kinds[id].pool) kinds[id].pool.clear();
    root.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); for (const t of trash) t.dispose(); trash.length = 0; root.clear();
  }
  return { root, parts, update, onEvent, makePrize, remove, far, dim };
}
const FINGER_YAWS = [Math.PI / 2, Math.PI / 2 + Math.PI * 2 / 3, Math.PI / 2 + Math.PI * 4 / 3];

/* =====================================================================
   PART 3 of 4: SOUNDS. Everything is made here, there are no sound files.
   ===================================================================== */
function createSounds(options) {
  const given = options.audio || null;                 // a THREE.AudioListener, an AudioContext, or nothing
  let ctx = null, own = false, out = null, pan = null, noise = null, motor = null, whirr = null, dead = false, live = 0, volume = options.volume === undefined ? 0.8 : options.volume;
  const last = {};
  function open() {                                    // called from the player's first click, browsers want that
    if (dead) return false;
    if (!ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (given) ctx = given.context || given; else { if (!AC) return false; ctx = new AC(); own = true; }
      out = ctx.createGain(); out.gain.value = volume;
      const dest = given && given.out ? given.out() : given && given.getInput ? given.getInput() : ctx.destination;   // (out: the house's own way out, look.js)
      if (given && given.getInput) { pan = ctx.createPanner(); pan.panningModel = 'equalpower'; pan.distanceModel = 'inverse'; pan.refDistance = 1.2; pan.rolloffFactor = 1.6; out.connect(pan); pan.connect(dest); } else out.connect(dest);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); let s = 1; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823 - 1; }
      motor = drone(62, 'sawtooth', 420); whirr = drone(140, 'square', 700);
    }
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    return true;
  }
  function drone(f, type, cut) { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), l = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = o2.type = type; o.frequency.value = f; o2.frequency.value = f * 1.507; l.type = 'lowpass'; l.frequency.value = cut; g.gain.value = 0; o.connect(l); o2.connect(l); l.connect(g); g.connect(out); o.start(); o2.start(); return { o, o2, g, f }; }
  const ready = () => ctx && !dead && ctx.state === 'running' && live < 22;
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(f, d, o = {}) {
    if (!ready()) return; const t = ctx.currentTime + (o.at || 0), s = ctx.createOscillator(), g = ctx.createGain(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d);
    if (o.wob) { const w = ctx.createOscillator(), k = ctx.createGain(); w.frequency.value = o.wob; k.gain.value = f * 0.03; w.connect(k); k.connect(s.frequency); w.start(t); w.stop(t + d + 0.1); }
    let n = s; if (o.cut) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = o.cut; s.connect(l); n = l; }
    env(g, t, o.a || 0.004, o.v || 0.2, d); n.connect(g); g.connect(out); live++; s.onended = () => { live--; g.disconnect(); }; s.start(t); s.stop(t + d + 0.08);
  }
  function hiss(d, o = {}) {
    if (!ready()) return; const t = ctx.currentTime + (o.at || 0), s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; l.type = o.type || 'lowpass'; l.frequency.setValueAtTime(o.f || 400, t); if (o.to) l.frequency.exponentialRampToValueAtTime(o.to, t + d); l.Q.value = o.q || 0.8;
    env(g, t, o.a || 0.003, o.v || 0.3, d); s.connect(l); l.connect(g); g.connect(out); live++; s.onended = () => { live--; g.disconnect(); }; s.start(t, Math.random() * 0.4); s.stop(t + d + 0.08);
  }
  const every = (k, ms) => { const n = Date.now(); if (n - (last[k] || 0) < ms) return false; last[k] = n; return true; };
  const VOICE = { potato: 0.55, toast: 1.1, egg: 1.7, cone: 0.9, tire: 0.45, sock: 0.8, fish: 1.35, cactus: 1.2 };
  const squeak = (k, v) => { const f = 620 * (VOICE[k] || 1); tone(f, 0.09, { to: f * 1.7, type: 'triangle', v }); tone(f * 1.6, 0.13, { to: f * 0.8, type: 'triangle', v: v * 0.8, at: 0.09 }); };
  let heldBefore = null;
  function onEvent(e) {
    if (!ctx) return;
    switch (e.type) {
      case 'coin': tone(3100, 0.10, { v: 0.10, at: 0.40 }); tone(4170, 0.16, { v: 0.09, at: 0.43 }); hiss(0.05, { type: 'bandpass', f: 3500, v: 0.16, at: 0.44 }); for (let i = 0; i < 4; i++) tone(2300 - i * 240, 0.05, { v: 0.06, at: 0.52 + i * 0.055 }); [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.09, { type: 'square', v: 0.045, cut: 2600, at: 0.72 + i * 0.085 })); break;
      case 'coinBack': tone(2600, 0.1, { v: 0.1 }); tone(1900, 0.2, { v: 0.1, at: 0.08 }); break;
      case 'press': hiss(0.03, { f: 1800, v: 0.35 }); tone(e.a ? 190 : 110, 0.07, { v: 0.35, type: 'triangle' }); if (e.a) tone(660, 0.12, { to: 330, type: 'square', v: 0.05, cut: 2200, at: 0.03 }); break;
      case 'deadStick': if (every('ds', 900)) { hiss(0.03, { f: 900, v: 0.2 }); tone(220, 0.10, { type: 'square', v: 0.03, cut: 900 }); } break;
      case 'grab': hiss(0.05, { type: 'bandpass', f: 1300, v: 0.45 }); tone(95, 0.12, { v: 0.5, type: 'triangle' }); hiss(0.4, { type: 'bandpass', f: 2600, to: 1200, v: 0.05, q: 6 }); break;
      case 'open': hiss(0.05, { type: 'bandpass', f: 1900, v: 0.4 }); tone(150, 0.09, { v: 0.35, type: 'triangle' }); break;
      case 'top': hiss(0.06, { f: 500, v: 0.6 }); tone(74, 0.16, { v: 0.5, type: 'triangle' }); tone(1250, 0.05, { v: 0.05 }); break;
      case 'tick': tone(e.a <= 2 ? 1250 : 950, 0.05, { type: 'square', v: 0.07, cut: 3000 }); break;
      case 'thud': if (every('th', 28)) { const v = clamp((e.b - 0.3) * 0.22, 0.02, 0.5); hiss(0.07, { f: 260 + e.b * 160, v }); if (e.b > 1.0 && every('sq', 220)) squeak(e.a.kind, clamp(e.b * 0.03, 0.02, 0.09)); } break;
      case 'inChute': for (let i = 0; i < 4; i++) hiss(0.06, { f: 420 - i * 60, v: 0.42 - i * 0.07, at: 0.03 + i * 0.09 }); break;
      case 'win': [[523, 0], [659, 0.11], [784, 0.22], [1047, 0.33], [988, 0.55], [1047, 0.66], [1319, 0.80]].forEach(n => { tone(n[0], 0.2, { type: 'square', v: 0.075, cut: 3200, at: n[1] }); tone(n[0] / 2, 0.2, { type: 'triangle', v: 0.10, at: n[1] }); }); [300, 280, 250, 210].forEach((f, i) => tone(f, 0.28, { to: f * 0.8, type: 'sawtooth', v: 0.07, cut: 800, wob: 7, at: 1.35 + i * 0.27 })); break;   // the machine sobs about it
      case 'lose': if (e.a) [[311, 0, 0.26], [294, 0.32, 0.26], [277, 0.64, 0.26], [262, 0.96, 0.95]].forEach(n => tone(n[0], n[2], { type: 'sawtooth', v: 0.12, cut: 1050, a: 0.04, wob: n[2] > 0.5 ? 6 : 0, at: n[1], to: n[2] > 0.5 ? n[0] * 0.92 : 0 })); else for (let i = 0; i < 4; i++) tone(340 - i * 34, 0.10, { to: 210 - i * 20, type: 'sawtooth', v: 0.09, cut: 1200, a: 0.015, at: i * 0.15 }); break;      // wah wah, or a short ha ha
      case 'bump': hiss(0.14, { f: 170, v: 0.9 }); tone(58, 0.2, { v: 0.6 }); hiss(0.2, { type: 'bandpass', f: 2400, v: 0.06, at: 0.03 }); break;
      case 'tilt': for (let i = 0; i < 6; i++) tone(i % 2 ? 480 : 640, 0.24, { type: 'square', v: 0.08, cut: 1500, at: i * 0.26 }); break;
      case 'prize': hiss(0.12, { f: 900, v: 0.25 }); tone(130, 0.1, { v: 0.2, type: 'triangle', at: 0.16 }); squeak(e.a.kind, 0.10); break;
      case 'refill': tone(520, 0.9, { to: 230, v: 0.05, type: 'triangle', wob: 5 }); hiss(0.05, { f: 1200, v: 0.25 }); break;
    }
  }
  function update(logic, dt, place) {
    if (!ctx || dead) return; const t = ctx.currentTime, v = Math.hypot(logic.car.vx, logic.car.vz);
    motor.g.gain.setTargetAtTime(Math.min(1, v / 0.25) * 0.085, t, 0.03); motor.o.frequency.setTargetAtTime(48 + v * 130, t, 0.04); motor.o2.frequency.setTargetAtTime((48 + v * 130) * 1.507, t, 0.04);
    const w = Math.abs(logic.winchSpeed), down = logic.winchSpeed > 0; whirr.g.gain.setTargetAtTime(Math.min(1, w / 0.2) * 0.045, t, 0.03); whirr.o.frequency.setTargetAtTime((down ? 105 : 150) + w * 160, t, 0.05); whirr.o2.frequency.setTargetAtTime(((down ? 105 : 150) + w * 160) * 1.26, t, 0.05);
    const held = logic.state.phase === 'up' || logic.state.phase === 'home' ? logic.prizes.find(p => p.held) : null; if (held && held !== heldBefore) squeak(held.kind, 0.09); if (!held && heldBefore && logic.state.phase === 'home') tone(700, 0.35, { to: 180, v: 0.08, type: 'triangle' }); heldBefore = held || null;
    if (pan && place) { if (pan.positionX) { pan.positionX.value = place.x; pan.positionY.value = place.y; pan.positionZ.value = place.z; } else pan.setPosition(place.x, place.y, place.z); }
  }
  function quiet() { if (ctx && motor) { const t = ctx.currentTime; motor.g.gain.setTargetAtTime(0, t, 0.02); whirr.g.gain.setTargetAtTime(0, t, 0.02); } }
  function remove() { dead = true; if (!ctx) return; for (const d of [motor, whirr]) { d.o.stop(); d.o2.stop(); d.o.disconnect(); d.o2.disconnect(); d.g.disconnect(); } out.disconnect(); if (pan) pan.disconnect(); if (own && ctx.close) ctx.close(); ctx = null; }
  return { open, onEvent, update, quiet, remove, setVolume: v => { volume = v; if (out) out.gain.value = v; } };
}

/* =====================================================================
   PART 4 of 4: THE MACHINE. This is the only thing your game talks to.

   const claw = createClawMachine({ THREE, RAPIER, camera });
   await claw.start(scene, { x: 0, y: 0, z: -3, turn: 0 });
   claw.update(dt);                  // every frame, dt in seconds
   claw.remove();                    // frees everything

   Playing:  claw.steer(mouseMoveX, mouseMoveY)   claw.click()   claw.bump()
             claw.enter()   claw.leave()   claw.hit(raycaster)
   Keeping:  claw.save() gives plain data; pass it back as options.saved
   ===================================================================== */
function createClawMachine(options) {
  const { THREE, RAPIER } = options;
  if (!THREE || !RAPIER) throw new Error('createClawMachine needs { THREE, RAPIER }');
  let logic = null, looks = null, sounds = null, box = null, left = 0, gone = false, panel = null, thrown = [], lastSave = options.saved || null;
  const camera = options.camera || null, right = new THREE.Vector3(), M = new THREE.Matrix4(), where = new THREE.Vector3();
  const MAX_STEPS = 10;                                // after a stall the game slows for a moment instead of choking
  const say = (name, data) => { const f = options[name]; return f ? f(data) : undefined; };

  const machine = {
    object: new THREE.Group(),                         // move and turn this one
    size: { width: DIM.width, height: DIM.height, depth: 1.03 },
    settings: Object.assign({}, FEEL, options.settings),
    get ready() { return !!logic; }, get logic() { return logic; }, get looks() { return looks; },
    /* 'idle' = wants a coin, 'aim' = you steer, anything else = the claw is busy */
    get phase() { return logic ? logic.state.phase : 'off'; },
    get credits() { return logic ? logic.state.credits : 0; },

    async start(parent, place) {
      if (place) { machine.object.position.set(place.x || 0, place.y || 0, place.z || 0); machine.object.rotation.y = place.turn || 0; }
      if (RAPIER.init) await RAPIER.init();
      if (gone || logic) return machine;               // removed while loading, or started twice
      logic = createLogic(RAPIER, { settings: machine.settings, saved: lastSave, seed: options.seed || (Math.random() * 1e9) >>> 0 });
      machine.settings = logic.feel;
      looks = createLooks(THREE, new Proxy({}, { get: (_, k) => logic[k] }), options);   // (through a window: reset() puts another logic behind it)
      sounds = createSounds(options);
      box = looks.root; machine.object.name = 'claw machine'; machine.object.add(box); parent.add(machine.object);
      machine.object.updateMatrixWorld(true); looks.update(0, 1, camera);
      return machine;
    },

    update(dt) {
      if (!logic) return;
      dt = Math.min(Math.max(dt || 0, 0), 0.25);
      if (logic.resting()) { left = 0; if (logic.events.length) flush(); }
      else {
        left += dt; let n = 0;
        while (left >= STEP && n < MAX_STEPS) { logic.step(); left -= STEP; n++; }
        if (left >= STEP) left = 0;
        flush();
      }
      looks.update(dt, left / STEP, camera); box.position.x = box.userData.rock || 0;
      sounds.update(logic, dt, where.setFromMatrixPosition(machine.object.matrixWorld).add(right.set(0, 1.2, 0)));
      for (const t of thrown) { t.age += dt; const o = t.o; o.position.z += dt * 0.55; o.position.y += dt * (0.9 - t.age * 1.6); o.rotation.y += dt * 5; o.scale.setScalar(Math.max(0.001, Math.min(1, (1.4 - t.age) * 3))); if (t.age > 1.4) { scrap(o); t.done = true; } }
      if (thrown.length) thrown = thrown.filter(t => !t.done);
    },

    remove() {
      if (gone) return; gone = true;
      if (logic) lastSave = logic.save();
      machine.panel(false); for (const t of thrown) scrap(t.o); thrown = [];
      if (sounds) sounds.remove(); if (looks) looks.remove(); if (logic) logic.free();
      machine.object.removeFromParent(); logic = looks = sounds = box = null;
      return lastSave;
    },

    /* mouse movement in pixels, straight from event.movementX / movementY */
    steer(px, py) {
      if (!logic) return; const k = 0.0011; let x = px * k, z = py * k;
      if (camera) {                                    // right on the mouse is right on the screen, also when you look in from the side
        M.copy(machine.object.matrixWorld).invert(); right.setFromMatrixColumn(camera.matrixWorld, 0).transformDirection(M); const L = Math.hypot(right.x, right.z) || 1, c = right.x / L, s = right.z / L;
        const a = x * c - z * s, b = x * s + z * c; x = a; z = b;
      }
      logic.steer(x, z);
    },
    /* one click does the obvious thing: pay if it wants a coin, drop the claw if you are aiming */
    click() {
      if (!logic) return; sounds.open();
      const S = logic.state;
      if (S.phase === 'idle' && S.credits === 0) return machine.coin();
      return logic.press();
    },
    coin() {
      if (!logic) return false; sounds.open();
      if (say('takeCoin') === false) { logic.events.push({ type: 'deadStick' }); return false; }   // your game can say no: the player is broke
      return logic.insertCoin();
    },
    /* a shove. Three quick ones and the alarm goes off */
    bump(px = 0, pz = -1) { if (!logic) return false; sounds.open(); const L = Math.hypot(px, pz) || 1; return logic.bump(px / L, pz / L); },
    enter() { if (logic) logic.state.here = true; },   // somebody stands at the machine: the clock runs
    /* the same pile in a brand new world. Two pages that do this with the same data play out the very same drop, to the last digit; load() into an old world does not (2 of 16 ended otherwise, 28 Dec) */
    reset(data) { if (!logic) return false; const was = logic, ev = was.events.splice(0), next = createLogic(RAPIER, { settings: was.feel, saved: data }); logic = next; machine.settings = next.feel; next.events.push(...ev.filter((e) => !(e.a && e.a.b))); was.free(); left = 0; return true; },
    voice() { if (sounds) sounds.open(); },            // (in the house the sound is open already: a friend's go is heard too)
    leave() { if (logic) { logic.state.here = false; sounds.quiet(); } },   // nobody there: the clock waits, all stays as it is

    /* what is the player pointing at? 'coin', 'button', 'stick', 'glass', 'cabinet' or null */
    hit(ray, far = 2.2) {
      if (!looks) return null; const list = ['button', 'buttonRing', 'stick', 'glass', 'cabinet', 'sign'].map(n => looks.parts[n]);
      const h = ray.intersectObjects(list, true).find(q => q.distance < far); if (!h) return null; let o = h.object; while (o && !looks.parts[o.name]) o = o.parent; const n = o.name;
      if (n === 'cabinet') { const p = box.worldToLocal(h.point.clone()); return p.x > 0.10 && p.x < 0.28 && p.y > 0.38 && p.y < 0.65 && p.z > 0.4 ? 'coin' : 'cabinet'; }
      return n === 'buttonRing' ? 'button' : n === 'sign' ? 'cabinet' : n;
    },

    /* the same model on its own, for a shelf or the player's hands */
    makePrize(kind, variant) { return looks ? looks.makePrize(kind, variant || 0) : null; },
    save() { return logic ? logic.save() : lastSave; },
    setVolume(v) { if (sounds) sounds.setVolume(v); },
    /* the hidden panel: true, false, or nothing to flip it */
    panel(on) {
      const open = !!panel; if (on === undefined) on = !open; if (on === open || (on && !logic)) return open;
      if (!on) { panel.remove(); panel = null; return false; }
      const D = options.document || document, names = { grip: 'Grip', slippery: 'Slippery', swing: 'Swing', speed: 'Motor speed', mouse: 'Mouse' };
      panel = D.createElement('div'); panel.style.cssText = 'position:fixed;right:16px;top:16px;z-index:99999;width:250px;padding:14px 16px;background:#1b1035;color:#fff3d6;font:14px/1.3 system-ui,sans-serif;border:2px solid #ffd23a;border-radius:10px;user-select:none';
      for (const k of Object.keys(names)) {
        const row = D.createElement('label'), val = D.createElement('span'), inp = D.createElement('input'); row.style.cssText = 'display:block;margin-bottom:9px'; row.textContent = names[k] + ' '; val.style.cssText = 'float:right;font-variant-numeric:tabular-nums';
        inp.type = 'range'; inp.min = FEEL_RANGE[k][0]; inp.max = FEEL_RANGE[k][1]; inp.step = 0.05; inp.value = logic.feel[k]; inp.style.cssText = 'display:block;width:100%;margin:3px 0 0;accent-color:#ff3d8b'; inp.setAttribute('data-feel', k);
        const show = () => { val.textContent = Number(inp.value).toFixed(2); }; show(); inp.addEventListener('input', () => { logic.feel[k] = Number(inp.value); logic.applyFeel(); show(); say('onSettings', Object.assign({}, logic.feel)); }); row.append(val, inp); panel.append(row);
      }
      const b = D.createElement('button'); b.textContent = 'Copy settings'; b.style.cssText = 'width:100%;padding:8px;border:0;border-radius:6px;background:#ffd23a;color:#1b1035;font:600 14px system-ui,sans-serif;cursor:pointer';
      b.addEventListener('click', async () => { const text = 'settings: ' + JSON.stringify(logic.feel); let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { const t = D.createElement('textarea'); t.value = text; panel.append(t); t.select(); try { ok = D.execCommand('copy'); } catch (e2) { /* shown below instead */ } t.remove(); } b.textContent = ok ? 'Copied' : text; setTimeout(() => { b.textContent = 'Copy settings'; }, 1500); });
      panel.append(b); (D.body || D.documentElement).append(panel); return true;
    }
  };

  function scrap(o) { o.removeFromParent(); o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); }
  function flush() {
    const list = logic.events.splice(0);
    for (const e of list) {
      looks.onEvent(e); sounds.onEvent(e);
      if (e.type === 'prize') {
        const p = e.a, o = looks.makePrize(p.kind, p.variant); box.add(o); o.position.set(p.x, p.y, p.z); o.quaternion.set(p.q[0], p.q[1], p.q[2], p.q[3]);
        // from here on the object belongs to your game; with no onWin it hops out and vanishes
        if (options.onWin) { machine.object.parent.attach(o); options.onWin({ kind: p.kind, name: p.name, variant: p.variant, object: o }); } else thrown.push({ o, age: 0 });
      }
      if (e.type === 'win') say('onResult', 'win'); if (e.type === 'lose') say('onResult', e.a ? 'almost' : 'lose');
    }
  }
  return machine;
}
createClawMachine.prizes = PRIZES; createClawMachine.size = DIM;

export { createClawMachine, createLogic, DIM, AIM_TIME };
