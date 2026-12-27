// STOP THE LIGHT as it stands there: the round table, forty lamps, the glass plate in the middle with everybody's number and the board, the button, whose hand slaps it. The game itself: rule.js.
// Own metres: its middle at 0 0, side 0 toward +z, the others on round by +x, -z, -x. Three draws and a button; everything still is in the room's one mesh.
import * as THREE from 'three';
import { word } from '../../../../kit/art.js';
import { LIGHT, SEATS, Run, gate, gateOf, posAt, lampAt } from './rule.js';
import { AT, NAMES } from './index.js';
import { recs } from './rec.js';
const PI = Math.PI, { N } = LIGHT, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const COL = [[1, 0.32, 0.06], [0.05, 0.62, 1], [0.2, 1, 0.16], [1, 0.12, 0.66]], CSS = ['#ff7a2a', '#3ac0ff', '#5aff5a', '#ff5ac8'];
const RING = 0.44, PLATE = 0.375, HUB = 0.155, TOP = AT.top, BTN = 0.062;      // the lamps' ring, the glass plate, the button's collar, how high the button stands over the top
export const SOUNDS = {
  slap: { f: ['table_slap_1', 'table_slap_2', 'table_slap_3'], dB: -17, near: 2 }, hit: { f: ['clink_1', 'clink_2', 'clink_3'], dB: -20, near: 2 }, miss: { f: ['pool/pot_1', 'pool/pot_2', 'pool/pot_3'], dB: -16, near: 2, rate: 0.75 }, pass: { f: ['pool/cue_1', 'pool/cue_2'], dB: -34, near: 1.2 }, turn: { f: ['card_flick_1', 'card_flick_2'], dB: -20, near: 1.6 }, record: { f: ['clap_lively_1'], dB: -20, near: 2.4 },
  run: { wants: 'an electric hum that rises with the speed while a light runs' }, jingle: { wants: 'four or five notes of an arcade for a hit, higher each time' }, lost: { wants: 'a falling buzz when a run ends' }, call: { wants: 'a short call now and then while nobody plays' },
};
const glowTex = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.25, '#8a8a8a'); g.addColorStop(0.6, '#1e1e1e'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };

export function build(kit, p) {
  const r = kit.room, uid = NAMES.map((n) => `${r.id}/${n}`), snd = recs(kit.snd, r.x, r.z, SOUNDS);
  // ---- what stands still
  p.cyl(0.36, 0.44, 0.1, 28, { y: 0.05, color: 0x141420, mat: 'metal' }); p.cyl(0.4, 0.3, 0.62, 28, { y: 0.41, color: 0x1e2a6a, mat: 'lacquer', gloss: 0.85, open: true }); p.lathe([[0.4, 0.71], [0.52, 0.8], [0.545, 0.84], [0.55, 0.88], [0.535, TOP + 0.016], [0.5, TOP + 0.016], [0.49, TOP]], 40, { color: 0xc8ccd6, mat: 'chrome' });
  p.add(new THREE.RingGeometry(PLATE, 0.492, 40, 1), { y: TOP, rx: -PI / 2, color: 0x0c0c18, mat: 'lacquer', gloss: 0.9 }); p.lathe([[PLATE + 0.004, TOP - 0.004], [PLATE + 0.004, TOP + 0.007], [PLATE - 0.006, TOP + 0.007], [PLATE - 0.006, TOP - 0.01]], 40, { color: 0xb08a30, mat: 'chrome' });
  p.lathe([[HUB + 0.012, TOP - 0.012], [HUB + 0.01, TOP + 0.012], [HUB - 0.008, TOP + 0.02], [HUB - 0.014, TOP + 0.004]], 28, { color: 0xd0d4dc, mat: 'chrome' });
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) * PI / 4; p.rod([Math.sin(a) * 0.312, 0.12, Math.cos(a) * 0.312], [Math.sin(a) * 0.405, 0.7, Math.cos(a) * 0.405], 0.007, { color: 0xffe0a0, mat: 'glow', bright: 1.1, pulse: 32, seg: 4 }); }
  for (let k = 0; k < 4; k++) { p.at(0, 0, 0, k * PI / 2); const s = kit.art.pic('stop-svetlo', 256, 100, (x, w, h) => { x.fillStyle = '#10163e'; x.fillRect(0, 0, w, h); word(x, 'STOP', w / 2, h * 0.54, h * 0.82, '#ffe27a', { fit: w * 0.86, edge: '#b0281e' }); }); p.at(0, 0.45, 0.362, 0, 0.16); p.flat(0.3, 0.117, { mat: 'artglow', rect: s, bright: 0.9, pulse: 32 }); p.end().end(); }
  // ---- what changes
  const G = new THREE.Group(); G.position.set(r.x, r.y, r.z); G.rotation.y = r.yaw; kit.group.add(G);
  const at = (i, y, R = RING) => { const a = i / N * PI * 2; return new THREE.Matrix4().makeTranslation(Math.sin(a) * R, y, Math.cos(a) * R); };
  const dome = new THREE.SphereGeometry(0.0255, 9, 3, 0, PI * 2, 0, PI / 2); dome.scale(1, 0.55, 1); const lamps = new THREE.InstancedMesh(dome, new THREE.MeshBasicMaterial(), N), halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.17).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), N), C = new THREE.Color(0, 0, 0);
  for (let i = 0; i < N; i++) { lamps.setMatrixAt(i, at(i, TOP + 0.001)); halo.setMatrixAt(i, at(i, TOP + 0.02)); lamps.setColorAt(i, C); halo.setColorAt(i, C); } halo.renderOrder = 5; for (const m of [lamps, halo]) { m.computeBoundingSphere(); G.add(m); }
  const c = document.createElement('canvas'), W = 768; c.width = c.height = W; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const plate = new THREE.Mesh(new THREE.RingGeometry(HUB, PLATE, 40, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: tex })); plate.position.y = TOP - 0.002; G.add(plate);
  const cap = new THREE.LatheGeometry([[HUB - 0.016, -0.03], [HUB - 0.016, 0.03], [HUB - 0.024, 0.043], [0.09, 0.056], [0, BTN]].map(([a, b]) => new THREE.Vector2(a, b)), 26); { const q = cap.attributes, n = q.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = 0.35 + 0.65 * clamp(q.normal.getY(i) * 0.75 + q.normal.getZ(i) * 0.18 + 0.25, 0, 1); col.fill(k, i * 3, i * 3 + 3); } cap.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const btn = new THREE.Mesh(cap, new THREE.MeshBasicMaterial({ vertexColors: true })); G.add(btn);

  // ---- the plate: a quarter for each side, right way up for who stands there. His number while he plays and after, else the board
  let was = '', T = 0; const num = [0, 0, 0, 0].map(() => ({ v: null, on: false }));
  const drawPlate = (S) => {
    const L = S.top.slice(0, 3), k = JSON.stringify([num, L]); if (k === was) return; was = k; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#080a1c'; x.fillRect(0, 0, W, W); const u = W / 2 / PLATE;
    for (let s = 0; s < SEATS; s++) { x.setTransform(1, 0, 0, 1, W / 2, W / 2); x.rotate(-s * PI / 2); const q = num[s], y0 = HUB * u, y1 = PLATE * u, my = (y0 + y1) / 2;
      x.save(); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, y1, PI / 4 + 0.03, PI * 3 / 4 - 0.03); x.closePath(); x.clip(); x.fillStyle = q.v != null ? ['#3a1204', '#04243a', '#0a3208', '#36082a'][s] : '#101436'; x.fillRect(-W, 0, W * 2, W); x.restore();
      if (q.v != null) word(x, String(q.v), 0, my + 6, 172, q.on ? CSS[s] : '#fff2d0'); else L.forEach((e, i) => { const y = y0 + 48 + i * 52, w = 128 + i * 26; word(x, String(e.v), w, y, 46, '#ffd24a', { align: 'right' }); word(x, e.name, -w, y, 38, e.bot ? '#9aa0d0' : '#ffffff', { align: 'left', fit: w * 2 - 76 }); }); }
    tex.needsUpdate = true;
  };
  // ---- how it goes. me: my own run (rule.js Run), foe: whose hand is where
  const me = { s: -1, R: null, clicks: -1, inside: false }, hand = [0, 1, 2, 3].map(() => ({ t: 9, k: 0 })), flash = [0, 0, 0, 0], rgb = new Float32Array(N * 3), pressed = { t: 9 }; let sweep = { t: 9, s: 0 };
  const U = uid.map((id) => kit.uses.find((q) => q.id === id)), who = () => { const D = kit.door(), o = [null, null, null, null]; for (const q of D.people.values()) { const s = uid.indexOf(q.use); if (s >= 0) o[s] = q.id; } return o; };
  const add = (i, a, k) => { i = ((i % N) + N) % N; rgb[i * 3] += a[0] * k; rgb[i * 3 + 1] += a[1] * k; rgb[i * 3 + 2] += a[2] * k; }, WHITE = [1, 0.95, 0.85];
  function paint() {
    const S = kit.state().light, D = kit.door(), now = D.now(), P = kit.P(), dim = P && P.lamps < 1 ? P.lamps : 1, there = who(); rgb.fill(0.012); let busy = false;
    for (let s = 0; s < SEATS; s++) {
      const mine = s === me.s, q = S.seat[s], R = me.R, here = mine || !!there[s], on = mine ? R.st === 'run' || R.st === 'hold' : here && q.on && q.id === there[s], lv = mine ? R.lv : here && (q.on || q.id === there[s]) ? q.lv : 0; if (here) busy = true; if (on) num[s].v = lv; else num[s].v = here && (mine ? R.st === 'over' : q.id === there[s] && now - q.t < 20 && q.lv + q.t > 0) ? lv : null; num[s].on = !!on;
      const over = mine ? R.st === 'over' : !q.on, [g, w] = gate(s, mine && R.st === 'hold' ? lv - 1 : lv); if (here) for (let i = 0; i < w; i++) add(g + i, COL[s], 0.62 + 1.1 * flash[s]);   // (the gate he has just hit stays till the light goes on: then the next one)
      const l = mine ? R.drawn() : lampAt(posAt(q, now)), d = mine ? R.d : q.d, stands = mine ? R.st === 'hold' : on && now - q.t < q.h;
      if (on) { add(l, WHITE, 2.2); if (!stands) for (let i = 1; i < 6; i++) add(l - d * i, COL[s], 1.1 * 0.62 ** i); else for (const i of [-1, 1]) add(l + i, WHITE, 0.3); }
      else if ((mine ? R.n > 0 : !!q.id) && over) { const t = mine ? R.t : now - q.t; add(l, WHITE, t < 1.6 ? 1.1 + 0.9 * Math.cos(t * PI * 2 * 1.5) : 0.28); add(l, COL[s], 0.3); }   // (where a run died it stays lit, for whoever comes)
    }
    if (!busy) { const u = now * 9, k = Math.floor(now / 6) % 2; for (let s = 0; s < SEATS; s++) for (let i = 0; i < 5; i++) add(Math.floor((k ? -u : u) + s * 10) + (k ? i : -i), COL[s], 0.8 * 0.6 ** i); }
    if (sweep.t < 0.6) for (let i = 0; i < N; i++) add(i, COL[sweep.s], 0.5 * Math.sin(PI * sweep.t / 0.6) ** 2);   // (somebody turned my light round: his colour goes over the ring once)
    for (let i = 0; i < N; i++) { C.setRGB(rgb[i * 3] * dim, rgb[i * 3 + 1] * dim, rgb[i * 3 + 2] * dim); lamps.setColorAt(i, C); C.multiplyScalar(0.55); halo.setColorAt(i, C); } lamps.instanceColor.needsUpdate = halo.instanceColor.needsUpdate = true;
    const wait = me.R ? me.R.st === 'idle' || (me.R.st === 'over' && me.R.t > LIGHT.REST) : !busy, b = wait ? 0.75 + 0.45 * Math.sin(now * PI * 2 * 1.1) : 0.42; btn.material.color.setRGB(1.25 * b * dim, 0.09 * b * dim, 0.05 * b * dim); btn.position.y = TOP + 0.002 - 0.026 * (pressed.t < 0.06 ? pressed.t / 0.06 : Math.exp(-(pressed.t - 0.06) * 9)); drawPlate(S);
  }
  const slam = (s) => { hand[s].t = 0; pressed.t = 0; snd.play('slap'); }, told = (m, S) => { if (m.k !== 'stop') return; if (m.ok) { flash[m.s] = 1; snd.play('hit', 1, Math.min(2, 0.85 + 0.06 * m.lv)); } else snd.play('miss'); if (S && S.last && S.last.place === 1) snd.play('record'); };
  U.forEach((u, s) => { u.does = (id) => ({ kind: 'light',
    pose(b, q) { const h = hand[s], d = h.t < 0.4 ? Math.exp(-h.t * 9) : 0; q.lean += id ? 0.34 + 0.05 * d : 0.02; q.twist += 0.16; if (id) q.hPitch += 0.1; },
    // right hand over the button, flat, coming in from his own side; the left one on the rim
    arm(b, a, i, g, rt) { const h = hand[s], k = h.t < 0.05 ? ease(h.t / 0.05) : Math.exp(-(h.t - 0.05) * 7), y = TOP + BTN + 0.018 + 0.075 * (1 - k) - 0.02 * k * (h.t < 0.3 ? 1 : 0), D = AT.stand; g.on = 1; const P = i ? [-0.1, y + 0.012, D - 0.225] : [0.465, TOP + 0.05, D - 0.36]; g.W.set(P[0], 0, P[2]).applyMatrix4(rt); g.W.x += b.x; g.W.z += b.z; g.W.y = r.y + P[1]; g.Z.set(i ? 0.3 : -0.35, i ? -0.06 : -0.2, 1).applyMatrix4(rt).normalize(); g.Y.set(0, 1, 0); g.pole.set(a.side * 0.9, -0.45, -0.25).applyMatrix4(rt); g.shape = i ? 'flat' : 'rest'; return g; } }); });
  const play = Object.fromEntries(NAMES.slice(0, SEATS).map((n, s) => [n, {
    start() { me.s = s; me.R = new Run(s); me.R.n = 0; me.clicks = -1; snd.ahead(); },
    frame(dt, inp) {
      const R = me.R, D = kit.door(), nm = D.me ? D.me.name : ''; if (me.clicks < 0) me.clicks = inp.clicks || 0;
      if ((inp.clicks || 0) !== me.clicks) { me.clicks = inp.clicks; const m = R.press(); slam(s); if (m) { D.act(uid[s], { ...m, name: nm }); if (m.k === 'stop') { told({ ...m, ok: R.st === 'hold' }); } } }   // (judged by the picture before this one: the one he saw)
      const m = R.step(dt); if (m) { D.act(uid[s], m); snd.play('turn'); } const inside = R.st === 'run' && gateHas(s, R); if (inside && !me.inside) snd.play('pass'); me.inside = inside; paint();
      const h = hand[s].t; U[s].how = R.st === 'run' || R.st === 'hold' ? '' : 'lt_how'; return { num: null, bar: 1, eye: { pitch: h < 0.4 ? -0.012 * Math.exp(-h * 10) : 0 } };
    },
    end() { U[s].how = 'lt_how'; kit.door().act(uid[s], { k: 'off', s }); me.s = -1; me.R = null; },
  }]));
  const gateHas = (s, R) => { const [g, w] = gate(s, R.lv), l = R.lamp; return ((l - g) % N + N) % N < w; };
  return {
    play, me: () => me, lamps, hand,
    on(m, id, t) { const D = kit.door(), S = kit.state().light, own = D.me && id === D.me.id; if (m.k === 'mine' || !(m.s >= 0 && m.s < SEATS)) return; if (own) { if (m.k === 'stop' && S.last && S.last.place === 1) snd.play('record'); return; } if (m.k === 'go' || m.k === 'stop') slam(m.s); if (m.k === 'stop' && S.last && S.last.t === t) { told({ ...m, ok: S.last.ok }, S); if (S.last.ok && me.R && (me.R.st === 'run' || me.R.st === 'hold')) { me.R.shove(); sweep = { t: 0, s: m.s }; } } },
    frame(dt) { T += dt; for (const h of hand) h.t += dt; pressed.t += dt; sweep.t += dt; for (let s = 0; s < SEATS; s++) flash[s] *= Math.exp(-dt * 4); if (!me.R) paint(); },
  };
}
