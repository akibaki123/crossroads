// What one page hears of the house's radios: Mau Mau's own player (mau-mau/src/radio.js: the stations, the retries), given one station at a time. The big radio on the counter is a
// state of the arcade ({ on, st, vol }, the same for everybody); a card table's radio is told by the page that runs the table (door.radio). Every page plays its own stream.
// NEVER TWO AT ONCE: there is one player here; from one radio to the other it goes down, stops, and comes up again. Whoever sits at the cards hears that table's radio in the
// game itself, and nothing from here while it is on; at a pinball, which has music of its own, nothing.
import { Radio, VOL_K, API_HOSTS } from '../../../mau-mau/src/radio.js';
import { kitOf } from './thump.js';
export const EAR = { LEVEL: 0.55, NEAR: 2.1, SPEAKER: 4.5, TABLE: 1.15, OUT: 0.4, IN: 0.9, OPEN: 0.72, CURTAIN: 0.5, SHUT: 0.2, NEARER: 1.3, WAIT: 0.5 };   // loudest; m to half as loud, the counter's, a loudspeaker's and a table's; s to go down, to come up; what gets through a way without a door, a curtain, a shut door; how much louder the other one must be, how long
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const radioRule = (R, act, m) => { const v = Math.round(+m.v); if (!Number.isFinite(v)) return; if (act === 'pow') R.on = v ? 1 : 0; else if (!R.on) return; else if (act === 'prev' || act === 'next') R.st = clamp(v, 0, 15); else R.vol = clamp(v, 1, 6); };
// how much of a sound in room a is left in room b (1 in the same room): the best way through the doors. open(door): 0..1
export function through(H, a, b, open) { if (a === b) return 1; const got = new Map([[a, 1]]), q = [a]; while (q.length) { const id = q.shift(), r = H.rooms.get(id); if (!r) continue; for (const n in r.doors) { const d = r.doors[n]; if (!d.to) continue; const k = got.get(id) * (d.kind === 'open' ? EAR.OPEN : d.kind === 'curtain' ? EAR.CURTAIN : (d.thick ? 0.05 : EAR.SHUT) + (EAR.OPEN - (d.thick ? 0.05 : EAR.SHUT)) * clamp(open(d), 0, 1)); if (k > (got.get(d.to) || 0) + 1e-6) { got.set(d.to, k); q.push(d.to); } } } return got.get(b) || 0; }
export const fall = (d, near) => 1 / (1 + (d / near) ** 1.7);

// snd: sound.js; H, open: the house; state: () => { on, st, vol }; at: { x, y, z, room } the big one; more: [{ x, z, room }] loudspeakers it plays out of as well; tables: [{ key, x, z, room }]; table(key, sitting) -> { on, st, vol, url, name } | null
export function createRadio({ snd, H, open = () => 0, state, at, more = [], tables = [], table = () => null, make = null, hosts = API_HOSTS, now = () => performance.now() / 1000, secure }) {
  let G = null, F = null, P = null, cur = null, level = 0, better = 0, wallAt = -9, askAt = -99, shut = true; const g = { v: 0, lp: 16000, pan: 0 }, walls = new Map(), K = kitOf(snd);
  const chain = () => { const A = snd.ctx(); if (!A || !snd.out) return null; if (!G) { F = A.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = 16000; G = A.createGain(); G.gain.value = 0; P = A.createStereoPanner(); F.connect(G); G.connect(P); P.connect(snd.out); } return A; };
  const audio = { radioInput(el) { const A = chain(); if (!A || A.state !== 'running') return null; const s = A.createMediaElementSource(el); s.connect(F); return s; }, radioVolume() {}, get volume() { return clamp(g.v * snd.level, 0, 1) * 0.35 / 0.265; }, muted: false, levels: () => ({ music: 1 }) };   // (a stream that may not be routed plays by itself, at the same loudness)
  const opt = { hosts, ...(secure != null ? { secure } : {}) }, L = new Radio({ ...opt, audio: null }), R = new Radio({ ...opt, audio, log: false, ...(make ? { makeAudio: make } : {}) }); R.vol = 6;
  const ask = () => { if (L.loading) return; if (L.list && !(L.partial && now() - askAt > 45)) return; askAt = now(); if (L.partial) L.list = null; L.load(); };
  const station = (st, url, name) => { if (url) return { url, name: name || '', alt: [] }; ask(); const l = L.list; return l && l.length ? l[((st % l.length) + l.length) % l.length] : null; };
  const wall = (a, b) => { const k = a + '>' + b, t = now(); if (t - wallAt > 0.12) { walls.clear(); wallAt = t; } if (!walls.has(k)) walls.set(k, through(H, a, b, open)); return walls.get(k); };
  const stop = () => { R.stop(); cur = null; level = 0; g.v = 0; put(0); };
  const put = (s) => { if (!G) { R.sync(); return; } const T = snd.ctx().currentTime; G.gain.setTargetAtTime(g.v, T, s); F.frequency.setTargetAtTime(g.lp, T, 0.12); P.pan.setTargetAtTime(g.pan, T, 0.1); if (!s) { G.gain.cancelScheduledValues(T); G.gain.setValueAtTime(g.v, T); } R.sync(); };
  const one = (s, vol, ear, room) => { const dx = s.x - ear.x, dz = s.z - ear.z, d = Math.hypot(dx, dz), w = wall(s.room, room); return { x: s.x, z: s.z, w, k: VOL_K[clamp(vol, 1, 6) - 1] * fall(d, s.near) * w * EAR.LEVEL, pan: clamp(-(dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / Math.max(1.2, d), -0.75, 0.75) }; };
  // one stream out of several boxes: their loudness together, the side it comes from and how dull it is by how much each gives
  const loud = (s, ear, room) => { const L = [one(s, s.vol, ear, room)]; for (const q of s.more || []) L.push(one({ ...q, near: EAR.SPEAKER }, s.vol, ear, room)); let e = 0, pan = 0, w = 0, top = L[0]; for (const l of L) { const q = l.k * l.k; e += q; pan += q * l.pan; w += q * l.w; if (l.k > top.k) top = l; } return e > 0 ? { x: top.x, z: top.z, k: Math.min(Math.sqrt(e), VOL_K[clamp(s.vol, 1, 6) - 1] * EAR.LEVEL), pan: pan / e, w: w / e } : top; };
  return {
    // ear: { x, z, yaw }, room: where he is; seat: the thing he is at (kind machine / seat) or null
    tick(dt, ear, room, seat) {
      const S0 = state() || { on: 0, st: 0, vol: 3 }, S = this.dead ? { ...S0, on: 0 } : S0, W = []; shut = !!(seat && seat.kind === 'machine'); if (S.on && !shut) ask();
      if (!shut) { if (S.on) W.push({ key: 'big', ...at, more, near: EAR.NEAR, st: S.st, vol: S.vol }); for (const t of tables) { const q = table(t.key, !!(seat && seat.table === t.key)); if (!q || !q.on) continue; if (seat && seat.table === t.key) { W.length = 0; shut = true; break; } W.push({ key: t.key, ...t, near: EAR.TABLE, st: q.st, vol: q.vol, url: q.url, name: q.name }); } }
      if (shut || !snd.on) { if (cur && (seat && seat.table || !snd.on || (level = Math.max(0, level - dt / EAR.OUT)) <= 0)) stop(); else if (cur) { g.v = cur.k * level; put(0.03); } return; }
      for (const w of W) w.l = loud(w, ear, room); W.sort((a, b) => b.l.k - a.l.k); let want = W[0] || null; const same = cur && W.find((w) => w.key === cur.key);
      if (want && same && want !== same) { better = want.l.k > same.l.k * EAR.NEARER ? better + dt : 0; if (better < EAR.WAIT) want = same; } else better = 0;
      const s = want && station(want.st, want.url, want.name);
      if (cur && s && s.url === cur.url) { cur.key = want.key; const live = R.status === 'playing'; level = clamp(level + (live ? dt / EAR.IN : -dt / 0.1), 0, 1); const l = want.l; cur.k = l.k; g.v = l.k * level; g.lp = 900 + 15000 * l.w ** 1.6; g.pan = l.pan; put(0.05); }
      else if (cur) { level = Math.max(0, level - dt / EAR.OUT); g.v = cur.k * level; put(0.03); if (level <= 0) stop(); }
      else if (s && l0(want)) { cur = { key: want.key, url: s.url, k: want.l.k }; level = 0; g.v = 0; chain(); put(0); R.list = [{ id: s.url, name: s.name, url: s.url, alt: s.alt }]; R.partial = false; R.set({ on: 1, st: 0, vol: 6 }); const q = K.ready(); if (q && q.ctx()) K.hiss(q.ctx(), q.spot(want.l.x, want.l.z, want.near), q.ctx().currentTime, 0.45, 0.05 * VOL_K[want.vol - 1], 2600, 0.6); }
    },
    // he sits down at a table whose radio is on, this moment: not a breath of the big one over it
    cut() { if (cur) stop(); },
    get vol() { const S = state(); return S ? S.vol : 3; },
    // for the big one's face
    face() { const S = state() || {}; if (!S.on) return { mode: 'off', name: '' }; const l = L.list, s = l && l.length ? l[S.st % l.length] : null; if (!l) return { mode: 'tune', name: '' }; if (!s) return { mode: 'none', name: '' }; if (cur && cur.url === s.url) return { mode: R.status === 'playing' ? 'on' : R.status === 'none' ? 'none' : 'tune', name: s.name }; return { mode: 'on', name: s.name }; },
    get count() { return L.list ? L.list.length || 1 : 12; }, step(d) { const S = state() || { st: 0 }, n = this.count; return (((S.st % n + d) % n) + n) % n; },
    debug: () => ({ cur: cur && { ...cur }, level, gain: g.v, lp: g.lp, status: R.status, routed: !!R.routed, el: !!R.el, stations: (L.list || []).map((s) => s.name), shut }), _: { R, L },
  };
  function l0(w) { return w.l.k > 0.0005; }
}
