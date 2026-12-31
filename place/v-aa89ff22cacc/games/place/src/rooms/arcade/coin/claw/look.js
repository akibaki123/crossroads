// THE CLAW MACHINE in the pinball room: it stands in the house's metres, hears his mouse, has his hands on it, and is the same pile on every page (rule.js).
import * as THREE from 'three';
import { createClawMachine } from './machine.js';
import { pack, unpack } from './rule.js';
const NEAR = 2.7, V3 = THREE.Vector3, R4 = (v) => Math.round(v * 1e4) / 1e4, TALL = { stick: 0.113, button: 0.036 };   // (how high the knob and the button stand over the sill of the desk)
const DEV = typeof location !== 'undefined' && new URLSearchParams(location.search).has('feel');   // (P, the sliders: only his, with ?feel in the address)

export async function build(kit) {
  const r = kit.room, uid = `${r.id}/claw`, U = kit.uses.find((q) => q.id === uid), name = 'rapier', mod = await import(name), RAPIER = mod.default || mod, S = () => kit.state().claw;
  const cam = new THREE.Object3D(), X = new V3(), Y = new V3(0, 1, 0), Z = new V3(), M = new THREE.Matrix4(); cam.matrixAutoUpdate = false;
  // its way out into the house: how loud and from which side changes while he walks
  let bus = null; const audio = { get context() { const s = kit.snd(); return s && s.ctx(); }, out() { const s = kit.snd(), A = s.ctx(), g = A.createGain(), p = A.createStereoPanner(); g.gain.value = 0; g.connect(p); p.connect(s.out); bus = { g, p }; return g; } };
  let ended = null; const m = createClawMachine({ THREE, RAPIER, camera: cam, audio, volume: 0.62, seed: 2812, saved: S() && S().s ? unpack(S().s) : null, onResult(k) { ended = k; } });
  await m.start(kit.group, { x: r.x, y: r.y, z: r.z, turn: r.yaw });
  let L = m.logic; const me = { on: false, clicks: -1 }; L.state.here = false; const renew = (s) => { m.reset(unpack(s)); L = m.logic; };
  let seen = S() ? S().n : 0, mine = false, told = true, T = 0, tap = 9;   // mine: the go that is on is his (it was he who let the claw down); told: this page has shown how the go ended
  const send = (k) => { mine = true; const s = pack(m.save()); if (k === 'drop' || k === 'bump') renew(s); kit.door().act(uid, { k, s }); };   // (his page too goes on from what he sent: rounded alike, a world as new)
  const there = () => { for (const q of kit.door().people.values()) if (q.use === uid) return q.id; return null; }, isMe = (id) => { const D = kit.door(); return !!D.me && id === D.me.id; };

  // ---- the hands: the left palm lies on the stick's knob and goes with it, the right one over the button
  const w = new V3(), at = (n, h) => { const p = m.looks.parts[n]; w.set(0, h, 0).applyEuler(p.rotation).add(p.position); return w; };
  U.does = (id) => ({ kind: 'claw',
    pose(b, q) { q.lean += id ? 0.2 : 0.02; if (id) q.hPitch += 0.06; },
    arm(b, a, i, g, rt) {
      const k = tap < 0.05 ? tap / 0.05 : Math.exp(-(tap - 0.05) * 8), p = i ? at('buttonRing', TALL.button) : at('stick', TALL.stick); g.on = 1;
      g.W.set(p.x + (i ? 0.015 : -0.012), p.y + (i ? 0.052 - 0.022 * k : 0.034), p.z + 0.088); const c = Math.cos(r.yaw), s = Math.sin(r.yaw), x = g.W.x; g.W.x = r.x + x * c + g.W.z * s; g.W.z = r.z - x * s + g.W.z * c; g.W.y += r.y;
      g.Z.set(i ? 0.12 : -0.1, -0.16, 1).applyMatrix4(rt).normalize(); g.Y.set(0, 1, 0); g.pole.set(a.side * 0.9, -0.55, -0.35).applyMatrix4(rt); g.shape = 'flat'; return g;
    } });

  const shove = () => { if (m.bump(0, -1)) send('bump'); };
  const key = (e) => { if (!me.on || (document.getElementById('menu') || { classList: { contains: () => false } }).classList.contains('on')) return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) shove(); } if (DEV && e.code === 'KeyP' && !e.repeat) { if (m.panel()) kit.mouse.loosen(() => m.panel(false)); } };
  const play = {
    start() { me.on = true; me.clicks = -1; m.enter(); addEventListener('keydown', key); },
    frame(dt, inp) {
      if (me.clicks < 0) me.clicks = inp.clicks || 0; if (inp.dx || inp.dy) m.steer(inp.dx, inp.dy);
      if ((inp.clicks || 0) !== me.clicks) { me.clicks = inp.clicks; tap = 0; const was = m.phase, c = m.credits; m.click(); if (m.credits > c) kit.door().act(uid, { k: 'coin' }); if (was === 'aim' && m.phase === 'down') { told = false; send('drop'); } }
      if (m.phase === 'aim') kit.door().stream(uid, [R4(L.target.x), R4(L.target.z)]);
      U.how = m.phase === 'idle' && !m.credits ? 'claw_coin' : m.phase === 'aim' ? 'claw_aim' : ''; return { num: null, bar: 1 };
    },
    end() { me.on = false; removeEventListener('keydown', key); if (m.panel(false)) kit.mouse.back(); m.leave(); U.how = 'claw_coin'; if (m.phase === 'aim' || m.credits) send('off'); },
  };
  return {
    play: { claw: play }, m, me, shove,
    on(msg, id) { if (isMe(id)) return; if (msg.k === 'coin') L.insertCoin(); else if (msg.k === 'bump') { L.events.push({ type: 'bump' }); } else if (msg.k === 'drop') { L.events.push({ type: 'press', a: true }); told = false; tap = 0; } else if (msg.k === 'end' && !told) { told = true; const R = msg.s && msg.s.t; if (R) L.events.push(R.result > 0 ? { type: 'win' } : { type: 'lose', a: R.best > 0.12 }); } },
    frame(dt) {
      T += dt; tap += dt; const D = kit.door(), q = S(), e = kit.eye(); if (!D || !q) return;
      // somebody else's news: the pile as it lay on his page
      if (q.n !== seen) { seen = q.n; if (!(q.by && isMe(q.by) && mine)) { if (q.s) renew(q.s); mine = false; } }
      const id = there(), foe = id && !isMe(id); L.state.here = me.on || !!foe;
      if (foe && L.state.phase === 'aim') { const f = D.follow(uid); if (f && f.age < 1.5) { L.target.x = f.v[0]; L.target.z = f.v[1]; } if (L.state.aim < 0.4) L.state.aim = 0.4; }   // (the clock runs out on his page, not here)
      const x = e ? e.x - r.x : 0, z = e ? e.z - r.z : 2, d = Math.hypot(x, z); { const s = Math.sin(e ? e.yaw : 0), c = Math.cos(e ? e.yaw : 0); X.set(-c, 0, s); Z.set(-s, 0, -c); cam.matrixWorld.makeBasis(X, Y, Z).setPosition(e ? e.x : r.x, e && e.y !== undefined ? e.y : r.y + 1.56, e ? e.z : r.z + 2); }
      m.looks.far(d > NEAR); const P = kit.P && kit.P(); m.looks.dim(P && P.lamps < 1 ? P.lamps : 1);
      const snd = kit.snd(); if (snd && snd.on) { if (!bus && d < 6 && L.state.phase !== 'idle') m.voice(); if (bus) { const h = snd.hear(r.x, r.z, 1.7), t = snd.ctx().currentTime; bus.g.gain.setTargetAtTime(h.g, t, 0.05); bus.p.pan.setTargetAtTime(h.pan, t, 0.06); } }
      const was = m.phase; ended = null; m.update(dt); if (me.on && was === 'aim' && m.phase === 'down') { told = false; tap = 0; send('drop'); }   // (the thirty seconds were over)
      if (ended) { told = true; if (mine) send('end'); }
    },
  };
}
