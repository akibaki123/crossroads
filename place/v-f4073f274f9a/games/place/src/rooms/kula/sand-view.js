// GRAVITY AND CRASHES AS ONE SEES AND WORKS THEM (the numbers: sandbox/; how each planet is, heat and spin: change.js). Out at the planets the bodies stand where the engine has them, and this draws what trip.js and
// space.js don't have: planets and stars somebody has dropped in, black holes, craters, debris, blasts, each body's trail, where the far and the lost ones are. What he holds in his hand is here too.
// Everything is readable without a word: a trail in each body's colour, a stem down to the level of the ways, a ring round whatever is far off, a streak of light the way a lost one went.
import * as THREE from 'three';
import { bodiesAt, C } from './trip.js';
import { turnAt } from './index.js';
import { IDS } from './change.js';
import { Run } from './sandbox/run.js';
import { grain } from './sandbox/debris.js';
import { RATES } from './sandbox/share.js';
import { DT } from './sandbox/world.js';
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k;
export const COLOR = { sunce: 0xffb040, mesec: 0xc8c6c0, merkur: 0xc0a890, venera: 0xf0c070, zemlja: 0x5c9cff, mars: 0xff7040, jupiter: 0xe8c098, saturn: 0xf0d890, uran: 0x90e0f0, neptun: 0x5078ff };
const NEW = { p: 0x70e8b0, s: 0xffe080, h: 0xc890ff, n: 0xb0d0ff, c: 0x9a8c80, m: 0xc8c6c0 };
export const colorOf = (id, k) => COLOR[id] || NEW[k] || NEW.p;
const WHAT = { planet: 'p', star: 's', hole: 'h' }, CODES = ['planet', 'star', 'hole'];
export const EXTRA = 24;   // bodies beyond the nine balls of space.js
const TRAIL = 56, STEP = 0.07, TRAILS = 30, SEGS = TRAILS * TRAIL + 400, GRAINS = 220, CLOUDS = 5, CRATERS = 60, STARS = 5, HOLES = 4;
const spinRate = (id) => ({ mesec: -0.02, merkur: 0, venera: 0.05, mars: 0.02, jupiter: 0.16, saturn: 0.14, uran: 0.1, neptun: 0.1 }[id] ?? 0.1);
const spinTilt = (id) => ({ mesec: 0.03, mars: 0.44, jupiter: 0.06, saturn: 0.46, uran: 1.6, neptun: 0.5 }[id] ?? 0.06);

export function createSand({ sol, earth, tinker, door, key, state, day, snd }) {
  const G = new THREE.Group(); G.name = 'gravity'; const run = new Run();
  const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Vector3(), _d = new THREE.Vector3(), _o = new THREE.Vector3(), Z_ = new THREE.Vector3(0, 0, 1), col = new THREE.Color();
  const CS = [0, 1, 2], rel = (p) => [p[0] - C[0], p[1] - C[1], p[2] - C[2]];

  // --- ribbons: trails, stems, the levels of the ways, the streak after a lost one. One draw
  const rg = new THREE.BufferGeometry(), rp = new THREE.BufferAttribute(new Float32Array(SEGS * 12), 3), rc = new THREE.BufferAttribute(new Float32Array(SEGS * 12), 3), rv = new Float32Array(SEGS * 4), ri = [];
  for (let i = 0; i < SEGS; i++) { rv.set([-1, 1, -1, 1], i * 4); const o = i * 4; ri.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
  rp.setUsage(THREE.DynamicDrawUsage); rc.setUsage(THREE.DynamicDrawUsage); rg.setAttribute('position', rp); rg.setAttribute('aC', rc); rg.setAttribute('aV', new THREE.BufferAttribute(rv, 1)); rg.setIndex(ri);
  const lines = new THREE.Mesh(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute float aV; attribute vec3 aC; varying float vV; varying vec3 vC; void main() { vV = aV; vC = aC; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying float vV; varying vec3 vC; void main() { gl_FragColor = vec4(vC * (1.0 - vV * vV), 1.0);
      #include <colorspace_fragment>
    }` })); lines.frustumCulled = false; lines.renderOrder = 3; lines.name = 'their trails'; G.add(lines);

  // --- craters: caps laid on the body's own ball
  const cg = new THREE.PlaneGeometry(2, 2, 12, 12), cSize = new THREE.InstancedBufferAttribute(new Float32Array(CRATERS), 1), cHot = new THREE.InstancedBufferAttribute(new Float32Array(CRATERS), 1); cSize.setUsage(THREE.DynamicDrawUsage); cHot.setUsage(THREE.DynamicDrawUsage); cg.setAttribute('aS', cSize); cg.setAttribute('aH', cHot);
  const craters = new THREE.InstancedMesh(cg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute float aS, aH; varying vec2 vQ; varying float vH; void main() { vQ = position.xy; vH = aH; vec3 p = normalize(vec3(position.xy * tan(min(1.1, aS * 0.95)), 1.0)) * 1.014; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0); }',
    fragmentShader: `varying vec2 vQ; varying float vH; void main() { float a = atan(vQ.y, vQ.x), d = length(vQ) * (1.0 + 0.07 * sin(a * 7.0) + 0.05 * sin(a * 13.0 + 2.0)); if (d > 1.0) discard; float rim = smoothstep(0.55, 0.72, d) * smoothstep(0.98, 0.8, d), bowl = smoothstep(0.72, 0.5, d), rays = smoothstep(0.75, 0.95, d) * step(0.7, sin(a * 9.0));
      vec3 c = mix(vec3(0.04, 0.025, 0.02), vec3(0.55, 0.45, 0.36), rim); c = mix(c, vec3(0.9, 0.34, 0.03), vH * smoothstep(0.5, 0.1, d)); c += vec3(0.45, 0.14, 0.0) * vH * rim; gl_FragColor = vec4(c, max(max(bowl * 0.82, rim * 0.95), rays * 0.4) * smoothstep(1.0, 0.93, d));
      #include <colorspace_fragment>
    }` }), CRATERS); craters.count = 0; craters.frustumCulled = false; craters.renderOrder = 4; craters.name = 'craters'; G.add(craters);

  // --- debris: little lumps, hot ones glowing
  const grains = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), GRAINS * CLOUDS); grains.setColorAt(0, new THREE.Color(1, 1, 1)); grains.count = 0; grains.frustumCulled = false; grains.name = 'debris'; G.add(grains);
  // --- blasts
  const ball = new THREE.SphereGeometry(1, 48, 30), waves = Array.from({ length: 4 }, () => { const u = { uA: { value: 0 }, uC: { value: new THREE.Color() } }, m = new THREE.Mesh(ball, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN, vW; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vN, vW; uniform float uA; uniform vec3 uC; void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW))); gl_FragColor = vec4(uC * (0.04 + 0.7 * f * f * f) * uA, 1.0);
      #include <colorspace_fragment>
    }` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 7; m.userData.u = u; G.add(m); return m; });
  // --- stars somebody added (or a planet grown into one): the Sun's own picture
  const stars = Array.from({ length: STARS }, () => { const u = { uC: { value: new THREE.Vector3() }, uR: { value: new THREE.Vector3(0.3, 2, 1) }, uT: sol.su.uT, uHeat: { value: 0 }, uSq: { value: new THREE.Vector2(1, 1) }, uTurn: { value: 0 }, uOld: { value: 0 } }, m = new THREE.Mesh(sol.sun.geometry, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: sol.sun.material.vertexShader, fragmentShader: sol.sun.material.fragmentShader })); m.visible = false; m.frustumCulled = false; m.renderOrder = 4; m.userData.u = u; G.add(m); return m; });
  // --- black holes: a black ball in a bright swirling rim
  const hu = { uT: { value: 0 } }, holes = Array.from({ length: HOLES }, () => { const m = new THREE.Mesh(sol.sun.geometry, new THREE.ShaderMaterial({ uniforms: hu, transparent: true, vertexShader: 'varying vec2 vQ; void main() { vQ = position.xy; vec4 v = viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); v.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * v; }',
    fragmentShader: `varying vec2 vQ; uniform float uT; void main() { float d = length(vQ), a = atan(vQ.y, vQ.x); if (d > 1.0) discard; float core = smoothstep(0.37, 0.34, d), ring = exp(-pow((d - 0.42) / 0.05, 2.0)), disc = smoothstep(1.0, 0.45, d) * smoothstep(0.37, 0.5, d) * (0.55 + 0.45 * sin(a * 3.0 + d * 26.0 - uT * 4.0));
      vec3 c = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.92, 0.75), ring) * (1.0 - core); gl_FragColor = vec4(c, max(core, min(1.0, ring + disc)));
      #include <colorspace_fragment>
    }` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 5; G.add(m); return m; });

  const trails = new Map(), others = new Map(), held = new Map(), flashes = [];
  let out = null, w = 0, mine = null, sentNova = -9, T = 0, lastHome = null, was = null, spinT = 0;
  const me = { G, run, get held() { return mine; }, get out() { return out; }, get w() { return w; }, extra: [], holes: [], lights: [] };
  const send = (m) => { const t = door().now(); door().act(key, run.act(state().box, m, day(t), t)); };
  me.send = send;   // (any act of the engine, the box started if need be: what a panel of exact values would call)

  // --- every picture, before anything is drawn: the engine's places go into trip.js's picture (ship), by how much of the planets' level shows (weight)
  me.frame = (dt, t, ship, weight) => {
    T += dt; w = weight; const S = state().box, H = bodiesAt(2, day(t), t);
    const home = lastHome = [{ id: 'sunce', ...H.sun }, ...H.planets, { id: 'mesec', ...H.moon }].map((b) => ({ id: b.id, x: b.x - C[0], y: b.y - C[1], z: b.z - C[2], r: b.r }));
    holds(dt, t);
    out = run.frame(S, t, home); spinT = S ? S.z / 1000 + out.tick * DT : t;
    const byId = new Map(out.bodies.map((b) => [b.id, b]));
    me.extra = []; me.holes = []; me.lights = [];
    const fixed = [['sunce', ship.sun], ['mesec', ship.moon], ...ship.planets.map((p) => [p.id, p])];
    for (const [id, o] of fixed) {
      const b = byId.get(id); o.gone = false; o.k = null; o.lit = id === 'sunce'; o.hole = false; o.of = id === 'mesec' ? 'zemlja' : null; o.times = 1; o.craters = null; o.hot = 0;
      if (w <= 0) continue;
      if (!b) { o.r = mix(o.r, 0, w); o.gone = w > 0.5; if (id === 'sunce') ship.sun.on = mix(ship.sun.on, 0, w); continue; }
      o.x = mix(o.x, C[0] + b.x, w); o.y = mix(o.y, C[1] + b.y, w); o.z = mix(o.z, C[2] + b.z, w);
      if (!out.on) continue;
      o.k = b.k; o.lit = b.lit; o.times = b.times; o.craters = b.craters; o.hot = b.hot * w; o.of = b.of;
      o.r = mix(o.r, b.r, w);
      if (b.k === 'h') { o.hole = true; o.r = mix(o.r, b.r, w); me.holes.push({ id, x: o.x, y: o.y, z: o.z, r: o.r }); if (id === 'sunce') ship.sun.on = mix(ship.sun.on, 0, w); }
      else if (id === 'sunce') { ship.sun.glow = mix(ship.sun.glow, b.k === 'n' ? 1.1 : 2.9 * b.r / 0.7, w); }
      if (b.lit && b.k !== 'h') me.lights.push(o);
    }
    if (out.on && w > 0.02) for (const b of out.bodies) if (!IDS.includes(b.id)) {
      const o = { id: b.id, k: b.k, x: C[0] + b.x, y: C[1] + b.y, z: C[2] + b.z, r: b.r * w, lit: b.lit, times: b.times, craters: b.craters, hot: b.hot * w, hole: b.k === 'h', gone: false, of: b.of };
      me.extra.push(o); if (o.hole) me.holes.push(o); else if (o.lit) me.lights.push(o);
    }
    // what is in somebody's hand and isn't in the system yet: a new one
    if (w > 0.5) for (const [who, h] of held) if (h.what) me.extra.push({ id: 'ghost:' + who, k: WHAT[h.what], x: C[0] + h.p[0], y: C[1] + h.p[1], z: C[2] + h.p[2], r: h.what === 'planet' ? 0.1 : h.what === 'star' ? 0.7 : 0.27, lit: h.what === 'star', times: 1, craters: null, hot: 0, hole: h.what === 'hole', gone: false, ghost: true });
    for (const o of me.extra) if (o.ghost) { if (o.hole) me.holes.push(o); else if (o.lit) me.lights.push(o); }
    ship.extra = me.extra; ship.spinT = spinT; ship.loose = out.on ? w : 0;
    // the light of the whole picture comes from the Sun, or from whatever else still shines
    const sun = me.lights.find((o) => o === ship.sun) || me.lights.find((o) => !o.ghost); ship.light = w > 0.5 && out.on ? sun || null : ship.sun; ship.dim = w > 0.5 && out.on && !sun ? 0.35 : 1;
    // a Sun gone old blows up in gravity too, when it has fallen in
    { const q = state().pl && state().pl.sunce; if (w > 0.5 && q && q.n && q.b[0] && t >= q.b[1] && t - sentNova > 2.5 && (!S || (byId.get('sunce') && byId.get('sunce').k === 's'))) { sentNova = t; send({ k: 'blow', id: 'sunce' }); } }
    // now and then the world as it stands, for who comes late
    if (S) { const m = run.mark(S, t); if (m) door().act(key, m); }
    // what has just happened: a flash and a sound
    for (const e of out.ev) { if (w < 0.5) continue; const big = ['nova', 'holes', 'stars', 'eaten'].includes(e.k); if (['smash', 'merge', 'hit', 'burnt', 'ash', 'nova', 'stars', 'eaten', 'holes', 'new', 'lights'].includes(e.k)) flashes.push({ x: C[0] + (e.px ?? e.x), y: C[1] + (e.py ?? e.y), z: C[2] + (e.pz ?? e.z), r: Math.max(0.18, e.s || e.r || 0.2), k: e.k, t0: T });
      if (big || e.k === 'smash') snd.boom(big); else if (e.k === 'merge' || e.k === 'burnt' || e.k === 'ash') snd.boom(false); else if (e.k === 'hit' || e.k === 'new') snd.pin(); }
    if (was && !S) trails.clear(); was = S ? S.z : 0;
  };

  // --- HANDS. What he holds hangs before his eyes; the others see it by the stream kula/drzi/<him>: [what, x, y, z] (what: a body's number, or -1 -2 -3 a new planet, star, hole)
  const codeOf = (id) => (IDS.includes(id) ? IDS.indexOf(id) : 100 + +id.slice(1)), idOf = (c) => (c < 100 ? IDS[c] : 'x' + (c - 100));
  function holds(dt, t) {
    const d = door(); held.clear();
    if (mine) { if (w < 0.5) me.cancel(); else { const e = tinker.eyeAt; if (e) { const p = CS.map((i) => e.o[i] + e.d[i] * mine.dist), l = Math.hypot(...rel(p)), q = l > 12 ? 12 / l : 1; mine.p = rel(p).map((v) => v * q); held.set(d.me ? d.me.id : 'me', mine); if (d.me) d.stream(`kula/drzi/${d.me.id}`, [mine.what ? -1 - CODES.indexOf(mine.what) : codeOf(mine.id), ...mine.p.map((v) => +v.toFixed(2))]); } } }
    for (const p of d.people.values()) { if (d.me && p.id === d.me.id) continue; const f = d.follow(`kula/drzi/${p.id}`); if (!f || !f.v || f.v.length !== 4 || f.age > 0.7) continue; const c = f.v[0], h = { p: f.v.slice(1) }; if (c < 0) h.what = CODES[-1 - c]; else h.id = idOf(c); if (h.what || h.id) held.set(p.id, h); }
    for (const h of held.values()) if (h.id) { others.set(h.id, t + 0.5); run.hold(h.id, { x: h.p[0], y: h.p[1], z: h.p[2] }); }
    for (const [id, till] of others) if (t > till) { run.hold(id, null); others.delete(id); }   // (half a second more: the act that lets it go is on its way)
  }
  me.cancel = () => { mine = null; };
  // set down where it is: from there it goes round
  me.down = () => { if (!mine || !mine.p) return; const p = mine.p.map((v) => +v.toFixed(3)); send(mine.what ? { k: 'put', what: mine.what, p } : { k: 'set', id: mine.id, p }); mine = null; };
  // thrown where he looks. Looking at a body: at where it will be when this gets there
  me.throw = () => {
    if (!mine || !mine.p) return; const e = tinker.eyeAt; if (!e) return; const p = mine.p, at = [C[0] + p[0], C[1] + p[1], C[2] + p[2]]; let dir = e.d.slice(), speed = 1.3, best = 0.16;
    for (const b of (out ? out.bodies : [])) { if (b.id === mine.id || b.k === 'c') continue; const v = [C[0] + b.x - e.o[0], C[1] + b.y - e.o[1], C[2] + b.z - e.o[2]], l = Math.hypot(...v); if (l < mine.dist * 0.8) continue; const a = Math.acos(clamp((v[0] * e.d[0] + v[1] * e.d[1] + v[2] * e.d[2]) / l)) - Math.atan(b.r / l);
      if (a < best) { best = a; speed = 3.5; const far = Math.hypot(C[0] + b.x - at[0], C[1] + b.y - at[1], C[2] + b.z - at[2]), tt = far / speed, to = [C[0] + b.x + (b.vx || 0) * tt - at[0], C[1] + b.y + (b.vy || 0) * tt - at[1], C[2] + b.z + (b.vz || 0) * tt - at[2]], n = Math.hypot(...to) || 1; dir = to.map((q) => q / n); } }
    const v = dir.map((q) => +(q * speed).toFixed(3)), q = p.map((x) => +x.toFixed(3)); send(mine.what ? { k: 'put', what: mine.what, p: q, v } : { k: 'throw', id: mine.id, p: q, v }); mine = null;
  };

  // --- THE SIGNS that are gravity's (change-view.js draws them; hands.js says which was pressed). -> true: it was one
  const bodyNow = (id) => (out ? out.bodies.find((b) => b.id === id) : null);
  me.rate = () => (state().box ? state().box.c.r : 1);
  me.press = (k, id) => {
    const b = bodyNow(id), t = door().now();
    if (k === 'reset') { if (state().box) send({ k: 'reset' }); mine = null; return false; }   // (false: change.js puts its own back too)
    if (k === 'boom') { send({ k: 'blow', id }); return false; }
    if (k === 'heavy' || k === 'light') { const star = id === 'sunce' || (b && b.k === 's'), f = star ? 2 : 6, x = (state().box && b ? b.times : 1); send({ k: 'mass', id, x: +(k === 'heavy' ? x * f : x / f).toPrecision(6) }); snd.pin(); return true; }
    if (k === 'away') { send({ k: 'gone', id }); snd.pin(); return true; }
    if (k === 'slow' || k === 'fast' || k === 'stop') { const r = me.rate(), to = k === 'stop' ? (r ? 0 : 1) : (k === 'fast' ? RATES.find((v) => v > r) : [...RATES].reverse().find((v) => v > 0 && v < r)) ?? (k === 'fast' ? Math.max(r, RATES[RATES.length - 1]) : RATES[1]); send({ k: 'rate', r: to }); snd.pin(); return true; }
    if (k === 'grab') { const e = tinker.eyeAt, q = tinker.bodies.get(id); if (e && q) { mine = { id, dist: clamp(Math.hypot(q.x - e.o[0], q.y - e.o[1], q.z - e.o[2]), 1.0 + q.r, 3.2 + q.r), p: null, t }; snd.pin(); } return true; }
    if (k === 'star' || k === 'hole') { mine = { what: k, dist: 3.2, p: null, t }; snd.pin(); return true; }
    return false;
  };

  // the model matrix of an added one (space.js draws it)
  const ix = new Map(), M = new THREE.Matrix4();
  me.matrixOf = (id, to) => { const i = ix.get(id); if (i == null) return false; sol.balls.getMatrixAt(i, to); return true; };

  // --- after space.js has put its own: everything else
  me.draw = (dt, t, ship, C_, eye, glow) => {
    const on = out && w > 0.02; G.visible = on; ix.clear();
    // added planets and pieces: more balls of the same kind
    let n = 0, ns = 0, nh = 0;
    for (const o of me.extra) {
      if (o.hole) continue;
      if (o.lit) continue;
      if (n >= EXTRA) break; const piece = o.k === 'c', c = C_[o.id], seed = +o.id.replace(/\D/g, '') || 1, kind = piece ? 0 : o.ghost ? 6 : [3, 1, 6, 2, 7][seed % 5];
      const heat = Math.max(c ? c.heat : 0, o.hot * 1.3), r = Math.max(1e-5, o.r * (c ? c.size : 1)); _e.set(piece ? seed : 0, spinT * (piece ? 1.3 : 0.1) + (c ? c.turn : 0), 0.06, 'ZYX');
      _m.compose(_v.set(o.x, o.y, o.z), _q.setFromEuler(_e), _s.set(r * (c ? c.eq : 1), r * (c ? c.pol : piece ? 0.7 : 1), r * (c ? c.eq : 1)));
      sol.extra(n, _m, kind, heat, c ? c.blur : 0, (c ? c.light : 1) * ship.dim); ix.set(o.id, 8 + n); n++;
    }
    sol.extras(on ? n : 0);
    // stars: added ones, and a planet grown heavy enough to shine
    for (const o of on ? me.lights : []) { if (o === ship.sun || ns >= STARS) continue; const m = stars[ns++], u = m.userData.u; m.visible = true; u.uC.value.set(o.x, o.y, o.z); u.uR.value.set(o.r, o.r * 3.4, w); u.uHeat.value = o.k === 'n' ? 1.6 : 0; m.position.set(0, 0, 0); }
    for (let i = ns; i < STARS; i++) stars[i].visible = false;
    for (const o of on ? me.holes : []) { if (nh >= HOLES) break; const m = holes[nh++]; m.visible = true; m.position.set(o.x, o.y, o.z); m.scale.setScalar(Math.max(1e-4, o.r * 2.7)); }
    for (let i = nh; i < HOLES; i++) holes[i].visible = false; hu.uT.value = (spinT % 1000);
    // craters
    let nc = 0; const rate = Math.max(0.25, me.rate());
    if (on) for (const [id, o] of [['sunce', ship.sun], ['mesec', ship.moon], ...ship.planets.map((p) => [p.id, p]), ...me.extra.map((p) => [p.id, p])]) {
      if (!o.craters || !o.craters.length || o.gone || o.lit || o.hole || !(o.r > 0.01)) continue; const isE = id === 'zemlja'; if (isE) { if (!earth.G.visible) continue; earth.G.updateMatrix(); M.copy(earth.G.matrix); } else if (IDS.includes(id)) { sol.balls.getMatrixAt(['mesec', 'merkur', 'venera', 'mars', 'jupiter', 'saturn', 'uran', 'neptun'].indexOf(id), M); } else if (!me.matrixOf(id, M)) continue;
      for (const cr of o.craters) { if (nc >= CRATERS) break; const age = (out.tick - cr[4]) * DT;
        // the way to it as it was in the room when it was hit, turned back by how the body had turned then
        if (isE) { const q = turnAt(state().g, t - age / rate); _r.makeRotationFromQuaternion(_q.set(...q)).invert(); } else if (IDS.includes(id)) { _e.set(0, (spinT - age) * spinRate(id), spinTilt(id), 'ZYX'); _r.makeRotationFromEuler(_e).invert(); } else { _e.set(0, (spinT - age) * 0.1, 0.06, 'ZYX'); _r.makeRotationFromEuler(_e).invert(); }
        _n.set(cr[0], cr[1], cr[2]).applyMatrix4(_r).normalize(); _r.makeRotationFromQuaternion(_q.setFromUnitVectors(Z_, _n)); craters.setMatrixAt(nc, _m.multiplyMatrices(M, _r)); cSize.setX(nc, cr[3]); cHot.setX(nc, clamp(o.hot * 1.2) * Math.exp(-age / 14)); nc++; }
    }
    craters.count = nc; craters.visible = nc > 0; if (nc) craters.instanceMatrix.needsUpdate = cSize.needsUpdate = cHot.needsUpdate = true;
    // debris
    let ng = 0; const g = {};
    if (on) for (const q of out.clouds) { const host = q.host; if (!host) continue; const H = { x: C[0] + host.x, y: C[1] + host.y, z: C[2] + host.z, r: host.r }; const many = q.c.k === 'ring' ? GRAINS : q.c.k === 'disc' ? 180 : GRAINS;
      for (let i = 0; i < many && ng < GRAINS * CLOUDS; i++) { grain(q.c, H, i, q.secs, g); if (g.alpha <= 0.01) continue; const size = (0.009 + 0.008 * g.size * g.size) * g.alpha * w * (q.c.k === 'burst' ? 1.6 : 1); _e.set(i, i * 2.3 + T * 0.7, 0); _m.compose(_v.set(g.x, g.y, g.z), _q.setFromEuler(_e), _s.setScalar(Math.max(1e-5, size))); grains.setMatrixAt(ng, _m); const k = clamp(g.hot), f = 0.6 + 0.4 * ((i * 37) % 11) / 11; grains.setColorAt(ng, col.setRGB(mix(0.42, 1.0, k) * f, mix(0.34, 0.42, k) * f, mix(0.28, 0.06, k) * f)); ng++; } }
    grains.count = ng; grains.visible = ng > 0; if (ng) grains.instanceMatrix.needsUpdate = grains.instanceColor.needsUpdate = true;
    // blasts
    for (let i = 0; i < waves.length; i++) { const v = on ? out.waves[i] : null, m = waves[i], a = v && v.k !== 'ripple' ? clamp(1 - v.r / 14) * clamp(v.r * 3) * Math.min(1, v.p + 0.3) * w : 0; m.visible = a > 0.004; if (!m.visible) continue; m.position.set(C[0] + v.x, C[1] + v.y, C[2] + v.z); m.scale.setScalar(Math.max(0.05, v.r)); m.userData.u.uA.value = a; m.userData.u.uC.value.setRGB(1.0, v.k === 'nova' ? 0.75 : 0.9, v.k === 'nova' ? 0.5 : 0.8); }
    ribbons(ship, eye, glow, on);
    // flashes; rings round the far ones; the one in a hand
    if (on) {
      for (let i = flashes.length - 1; i >= 0; i--) { const f = flashes[i], a = T - f.t0, life = f.k === 'new' || f.k === 'lights' ? 1.6 : 1.3; if (a > life) { flashes.splice(i, 1); continue; } const k = Math.sin(Math.PI * clamp(a / life)) ** 0.7; glow(f.x, f.y, f.z, f.r * (1.6 + 4 * a), f.k === 'new' ? [0.4, 1, 0.8] : [1, 0.6, 0.25], k * 0.8, f.k === 'new' || f.k === 'lights' ? 1 : 0); }
      if (out.on && eye) for (const o of [ship.sun, ship.moon, ...ship.planets, ...me.extra]) { if (o.gone || o.k === 'c' || !(o.r > 0.01)) continue; const d = Math.hypot(o.x - eye[0], o.y - eye[1], o.z - eye[2]), far = clamp((d - 6) / 3); if (far <= 0) continue; col.set(colorOf(o.id, o.k)); glow(o.x, o.y, o.z, Math.max(o.r * 2.2, d * 0.022), [col.r, col.g, col.b], 0.85 * far * w, 1); }
      for (const [who, h] of held) { const o = h.id ? [ship.sun, ship.moon, ...ship.planets].find((q, i) => (i === 0 ? 'sunce' : i === 1 ? 'mesec' : q.id) === h.id) || me.extra.find((q) => q.id === h.id) : me.extra.find((q) => q.id === 'ghost:' + who); if (o) glow(o.x, o.y, o.z, o.r * (o.lit ? 1.25 : 1.9) + 0.05, [1, 0.9, 0.6], o.lit ? 0.35 : 0.8, 1); }
    }
  };

  // trails in each one's colour, a stem down to the level of the ways, the three rings of that level, a streak the way a lost one went
  function ribbons(ship, eye, glow, on) {
    let n = 0; const ex = eye ? eye[0] : 0, ey = eye ? eye[1] : 2, ez = eye ? eye[2] : 0;
    const seg = (a, b, wa, wb, c, ka, kb) => { if (n >= SEGS) return; _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _o.set(ex - a[0], ey - a[1], ez - a[2]); _n.crossVectors(_d, _o); const l = _n.length(); if (l < 1e-9) return; _n.multiplyScalar(1 / l); const o = n * 4;
      for (let k = 0; k < 4; k++) { const p = k < 2 ? a : b, s = (k % 2 ? 1 : -1) * (k < 2 ? wa : wb), q = k < 2 ? ka : kb; rp.setXYZ(o + k, p[0] + _n.x * s, p[1] + _n.y * s, p[2] + _n.z * s); rc.setXYZ(o + k, c.r * q, c.g * q, c.b * q); } n++; };
    const live = new Set();
    if (on && out.on) {
      const all = [ship.moon, ...ship.planets, ...me.extra], ids = ['mesec', ...ship.planets.map((p) => p.id), ...me.extra.map((p) => p.id)];
      all.unshift(ship.sun); ids.unshift('sunce');
      let nt = 0;
      all.forEach((o, i) => {
        const id = ids[i]; if (o.gone || o.ghost || !(o.r > 0.005) || nt >= TRAILS) return; live.add(id); nt++;
        let L = trails.get(id); if (!L) trails.set(id, (L = [])); const p = [o.x, o.y, o.z], last = L[L.length - 1];
        if (!last) L.push(p); else { const d = Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]); if (d > 1.2) { L.length = 0; L.push(p); } else if (d > STEP) { L.push(p); if (L.length > (o.k === 'c' ? 14 : TRAIL)) L.shift(); } }
        col.set(colorOf(id, o.k)); const k = (o.k === 'c' ? 0.4 : 1) * w, wide = o.k === 'c' ? 0.008 : clamp(o.r * 0.18, 0.022, 0.05);
        for (let j = 1; j <= L.length; j++) { const a = L[j - 1], b = j === L.length ? p : L[j], u = (j - 1) / L.length, v = j / L.length; seg(a, b, wide * u, wide * v, col, k * u, k * v); }
        // off the level: a stem down to it, and its foot
        if (o.k !== 'c' && Math.abs(o.y - C[1]) > 0.35) { const foot = [o.x, C[1], o.z]; seg(foot, p, 0.006, 0.006, col, 0.5 * w, 0.2 * w); glow(foot[0], foot[1], foot[2], 0.07, [col.r, col.g, col.b], 0.7 * w, 1); }
      });
      col.setRGB(0.35, 0.5, 0.9); for (const R of [2.5, 5, 8.6]) { const many = 72; let was = null; for (let j = 0; j <= many; j++) { const a = j / many * Math.PI * 2, p = [C[0] + Math.cos(a) * R, C[1], C[2] + Math.sin(a) * R]; if (was) seg(was, p, 0.005, 0.005, col, 0.22 * w, 0.22 * w); was = p; } }
      for (const [id, x, y, z] of out.lost) { col.set(colorOf(id, 'p')); const at = (r) => [C[0] + x * r, C[1] + y * r, C[2] + z * r]; seg(at(9.5), at(16), 0.004, 0.05, col, 0.1 * w, 0.9 * w); const h = at(16), d = Math.hypot(h[0] - ex, h[1] - ey, h[2] - ez); glow(h[0], h[1], h[2], Math.max(0.3, d * 0.022), [col.r, col.g, col.b], w, 1); glow(h[0], h[1], h[2], 0.14, [col.r, col.g, col.b], w, 2); const back = [0.3, 0.6]; for (const q of back) { const s = at(16 - q * 2); glow(s[0], s[1], s[2], 0.09, [col.r, col.g, col.b], (1 - q) * w, 2); } }
    }
    for (const id of trails.keys()) if (!live.has(id) && on) trails.delete(id);
    rg.setDrawRange(0, n * 6); lines.visible = n > 0; if (n) rp.needsUpdate = rc.needsUpdate = true;
  }
  return me;
}
