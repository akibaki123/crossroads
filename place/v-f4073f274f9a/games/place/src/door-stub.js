import { GAMES } from './door/games.js';
// The door with nobody behind it: the same shape as src/door/index.js, alone, no games. For the house's own tests (?stub); &ghosts=3 puts people in who walk about.
const PEOPLE = ['mica', 'baja', 'cica', 'gaga', 'zile', 'deda', 'kum', 'sef'], NAMES = ['Mika', 'Boki', 'Ceca', 'Gagi', 'Zile'];
export function openDoor({ params, uses }) {
  if (params.has('fakepc')) GAMES.midlane.soon = false; const on = {}, emit = (n, ...a) => { for (const f of on[n] || []) f(...a); }, people = new Map(); let me = null, t0 = performance.now(), T = null, n = 0; const S = new Map(), H = new Map(), ghosts = [];
  const door = {
    me: { id: null, name: '', person: null, use: null }, link: '', code: 'stub', up: true, blocked: true, inBay: () => false, remembered: () => Promise.resolve(null), remember() {}, holo: (v) => { H.set('me', v); }, holoOf: (id) => H.get(id) || null, fakeHolo: (id, v) => H.set(id, v), away() {}, people, back: null, busy: false, game: null, now: () => T ?? (performance.now() - t0) / 1000, clock: (t) => { T = t; },
    async join({ name, person }) { me = door.me = { id: 'me', slot: 0, name, person, use: null }; people.set('me', me); const g = +(params.get('ghosts') || 0); for (let i = 0; i < g; i++) { const p = { id: 'g' + i, slot: i + 1, name: NAMES[i % 5], person: PEOPLE[(i + (+params.get('gp') || 0)) % 8], use: null, seat: null, away: false }; people.set(p.id, p); ghosts.push({ p, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, go: 0, path: null }); emit('join', { id: p.id }); } return me; },
    pose(p) { door.mine = p; }, at(id, dt) { const g = ghosts.find((q) => q.p.id === id); if (!g) return null; if (door.ghost) door.ghost(g, dt); return g; }, ghosts,
    sign() {}, async sit(id) { me.use = id; const u = uses().find((q) => q.id === id); emit('use', { id: 'me', use: id, was: null }); if (u && u.game) door.game = { use: id, ready: true, late: 0 }; return { ok: true }; }, stand() { const was = me.use; me.use = null; door.game = null; emit('use', { id: 'me', use: null, was }); }, near() {}, play(id) { door.game = { use: me.use, ready: false, late: 0 }; return true; }, match: (k) => (door.fakeMatch && door.fakeMatch(k)) || null, running: () => false, show(k) { door.k = k; }, volume() {},
    screen: (id) => (door.fake && door.fake(id)) || null, score: (id) => (door.fakeScore && door.fakeScore(id)) || null, table: (id) => (door.fakeTable && door.fakeTable(id)) || null,
    act(use, msg) { const m = { use, msg: JSON.parse(JSON.stringify(msg)), id: 'me', n: ++n, t: door.now() }; setTimeout(() => emit('act', m), 0); }, stream(k, v) { S.set(k, { id: 'me', v, at: performance.now() }); }, follow(k) { const s = S.get(k); return s ? { id: s.id, v: s.v, age: (performance.now() - s.at) / 1000 } : null; }, fakeStream: (k, id, v) => S.set(k, { id, v, at: performance.now() }),
    on(name, fn) { (on[name] || (on[name] = [])).push(fn); }, emit, watching: () => 0, debug: () => ({}), busyWith() {}, over() {}, roll: () => null, cameOver: () => 0, diag: () => '', sitting: () => [], runs: () => false, runsKeys: [], radio: () => null, chairs: () => null, tell() {}, bump() {}, toDesk() {}, ev() {},
  };
  return door;
}
