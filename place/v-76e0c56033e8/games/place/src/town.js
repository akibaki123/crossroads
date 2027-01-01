// THE WAY INTO THE CASINO TOWN (src/bay, a world of its own: bay.html) out of the passage behind Mammoth (rooms/prolaz), and back. The town is no room of the house: it is a page in a frame over it, as the games are
// (Whoever comes in with nothing left, under 10, has 1000 again: until there is a daily reward nobody is locked out of every game.)
// (door/box.js), and takes everything over: picture, mouse, keys, sound; the house stands still meanwhile (main.js: mode 'bay').
//   the floor shakes: its files are fetched · the wall begins to part, or stands open and he comes up to it: the page is made · DARK.IN m into the passage it shuts behind him (main.js: mode 'dark', src/wayin/tunnel.js) and he walks toward a crack
//   of light, as far off as the page still has to be made (`k`) · it is ready and he is there: the town's picture opens out of the crack, it has him
//   · the ice slot's lever or the EXIT board (HOUSE.home): it opens before him, he walks out into the pinball room · too far from the wall for DROP s: the page goes
// The two talk through `frame.HOUSE` (below) and what the page hands back when it is ready: { enter, close, end, say, me } (bay/main.js).
import { into, out, wrap } from './plan.js';
import { AHEAD } from './wayin/cave.js';
import { DARK, Tunnel, far } from './wayin/tunnel.js';
import { darkSound } from './wayin/sound.js';
import { build } from './door/build.js';
import { kindOf } from './bay/core/arrive.js';
export const BITE = { LEAST: 4, MOST: 8, PICTURE: 12, DARK: 11, SLOW: 0.7, LONG: 40, END: 60 };   // ms; SLOW: of the house's own time; LONG: s
export const WAY = { ROOM: 'prolaz', END: 2.4, BACK: 2.5, FADE: 0.28, DROP: 12, LATE: 60, HOME: 2.9, FROM: 8, COME: 4.6, LOOK: 0.3, STAY: 6.5, DEEP: 2.8 };   // m from the opening nobody gets past in the house; m where he comes back; s the town takes to go dark on the way back; s; s without a step forward till it is given up; m he walks by himself on the way out
//   m from the opening: who is that near when the wall begins to part has it made; who comes that near later and faces it for LOOK s; it is kept as long as he stays that near; where the others see him stand while he is in there
export const PASS = ['net', 'sig', 'srv', 'delay', 'jitter', 'log', 'crowd', 'px', 'seed', 'solo', 'nowarm', 'light'];   // (switches of the house's page that the town's knows too: tests)
export const mayGo = (p, yaw) => p[1] < -0.35 && Math.cos(yaw) < -0.2;   // p: where he is in the passage, yaw: in its own frame. He walks into it, not out of it
// is it time to make it. p, yaw: as above, also from outside; open: the wall 0..1; was: how far it was a moment ago; looked: s he has been looking at it
// the handle has been pulled and he stands there: the machine goes down and the wall opens 13 s later, so the town has those too. u: s since the pull, under 0: nothing moves (rooms/arcade/kod.js)
export const soon = (p, open, u) => open === 0 && u > 1 && p[1] >= 0 && Math.hypot(p[0], p[1]) < WAY.FROM;
export const mayLoad = (p, yaw, open, was, looked) => (p[1] < 0 ? mayGo(p, yaw) : open > 0 && was < 0.2 && was < open && Math.hypot(p[0], p[1]) < WAY.FROM) || (open > 0.9 && p[1] >= 0 && Math.hypot(p[0], p[1]) < WAY.COME && looked >= WAY.LOOK);
export const faces = (p, yaw) => Math.cos(yaw - Math.atan2(-p[0], -0.6 - p[1])) > 0.8;

export class Town {
  // o: { H, door, save, params, renderer, cam, snd, quality() -> { ratio, game }, lang(v), keys, held(), on: { dark(), gone(), back({ x, z, yaw }), late() } }
  constructor(o) { this.o = o; this.r = o.H.rooms.get(WAY.ROOM) || null; this.f = null; this.bay = null; this.in = false; this.t0 = 0; this.idle = 0; this.times = null; this.k = 0; this.was = null; this.looked = 0; this.going = false; this.cost = 5; this.gap = 16; this.slow = +o.params.get('slow') || 0; }
  get url() { return new URL('../bay.html', import.meta.url); }
  get tunnel() { return this.tun || (this.r ? (this.tun = new Tunnel(this.r, this.o.renderer, darkSound(() => this.o.snd))) : null); }
  // what the page is told when it is made: changed since (his volume, language, face, what he carries), it is made again
  now() { const { save, door } = this.o, S = save.get('settings'); return JSON.stringify([save.get('lang'), S, save.get('has'), door.me && [door.me.name, door.me.person]]); }
  // its files into the browser's own keep, as the page's head names them (in the public folder: all of them)
  fetch() { if (this.fetched) return; this.fetched = true; fetch(this.url).then((r) => r.text()).then(async (h) => { const L = [...h.matchAll(/<link rel="(?:modulepreload|prefetch)" href="([^"]+)"/g)].map((m) => new URL(m[1], this.url).href); const one = async () => { for (let u; (u = L.shift());) await fetch(u).then((r) => r.arrayBuffer()).catch(() => {}); }; await Promise.all([one(), one(), one(), one()]); }).catch(() => {}); }
  load() {
    if (this.f) return; const { door, save, params } = this.o, f = document.createElement('iframe'), u = this.url, q = this.o.quality(), S = save.get('settings'); u.searchParams.set('room', door.code); for (const k of PASS) if (params.has(k)) u.searchParams.set(k, params.get(k)); if (door.blocked) u.searchParams.set('solo', '');
    f.HOUSE = { bite: () => this.bite(), next: (g) => requestAnimationFrame(g), build: build.at, me: { id: door.me.id, name: door.me.name, person: door.me.person }, lang: save.get('lang'), has: save.get('has'), q: q.game < 0 ? 1 : q.game, ratio: q.ratio(devicePixelRatio || 1), settings: () => save.get('settings'), set: (s) => this.o.set(s), link: () => door.link, ratioNow: () => this.o.quality().ratio(devicePixelRatio || 1), gold: () => (save.get('gold') < 10 ? 1000 : save.get('gold')), slips: () => save.get('l6'), keep: (n, l6) => { if (l6 && JSON.stringify(l6) !== JSON.stringify(save.get('l6'))) save.set({ gold: n, l6 }); else if (n !== save.get('gold')) save.set({ gold: n }); },   /* (his money and his slips in one write: a round is open in both or paid in both) */ setLang: (l) => this.o.lang(l), alone: () => door.up && ![...door.people.keys()].some((id) => id !== door.me.id && door.inBay(id)), made: (k) => { if (this.f === f && !this.slow) this.step1(k); }, ready: (b) => { const left = this.slow * 1000 - (performance.now() - this.t0); if (left > 0) { for (let i = 1; i < 12; i++) setTimeout(() => { if (this.f === f) this.step1(i / 12); }, left * i / 12); setTimeout(() => f.HOUSE && f.HOUSE.ready(b), left); return; } if (this.f !== f) return; this.bay = b; for (const n of ['keydown', 'keyup', 'blur']) f.contentWindow.addEventListener(n, (e) => this.o.on.key && this.o.on.key(n, e)); this.step1(1); this.times.ready = performance.now() - this.t0; }, home: (hand) => this.home(hand) };   // (?slow=<s>, for tests: ready no sooner than that)
    f.setAttribute('allow', 'autoplay; pointer-lock; fullscreen'); f.title = 'kazino'; f.tabIndex = -1; Object.assign(f.style, { position: 'fixed', left: 0, top: 0, width: '100%', height: '100%', border: 0, zIndex: 11, visibility: 'hidden', opacity: '0', pointerEvents: 'none', background: 'transparent', colorScheme: 'normal' });
    this.f = f; this.bay = null; this.k = 0; this.as = this.now(); this.k1 = this.t0 = performance.now(); this.times = {}; f.src = u.href; document.body.append(f); if (this.tunnel) this.tunnel.warm(this.o.cam);
  }
  // ms the town may take between two pictures of the house while it is made (bay/core/breath.js): what the house leaves of a picture's time; in the dark passage there is next to nothing to draw, so more; on a fast screen smaller bites, which come more often.
  // On a slow machine nothing is left of it, and a few ms a picture would take minutes: there it takes as long as most of what the house itself needs (SLOW), and more the longer it has already been at it (LONG s and on)
  bite() {
    if (document.hidden) return 40; const t = this.tun, c = this.cost, late = 1 + Math.max(0, Math.min(1.5, ((performance.now() - this.t0) / 1000 - BITE.LONG) / BITE.LONG)), slow = c > BITE.PICTURE - BITE.LEAST ? c * BITE.SLOW : 0;
    const b = t && t.on && t.shut ? Math.max(BITE.DARK, slow * 1.6) : this.gap < 11 ? BITE.LEAST : Math.max(BITE.LEAST, Math.min(BITE.MOST, BITE.PICTURE - c), slow); return Math.min(BITE.END, b * (slow ? late : 1));
  }
  step1(k) { if (k <= this.k) return; this.k = k; this.k1 = performance.now(); }
  // seen: his picture still shows the town; it goes dark first
  drop(seen) { const f = this.f, b = this.bay; if (!f) return; this.f = this.bay = null; this.k = 0; this.idle = 0; try { if (b) b.close(); } catch (err) { console.warn('[town]', err); } f.style.pointerEvents = 'none'; if (seen) { f.style.transition = `filter ${WAY.FADE}s linear`; f.style.filter = 'brightness(0)'; } else f.style.visibility = 'hidden'; setTimeout(() => { f.style.visibility = 'hidden'; }, WAY.FADE * 1000 + 20); setTimeout(() => { try { if (b) b.end(); } catch { /* gone */ } f.HOUSE = null; f.remove(); }, WAY.FADE * 1000 + 250); }   // (its last words still have to get out: core/line.js leave)
  // every picture while he is in the house and not in the dark. walk: his legs (walk.js), null: he sits or plays; vault: the wall (open 0..1, P: rooms/arcade/kod.js pose); eye: his eyes
  step(dt, walk, vault, eye) {
    { const n = performance.now(); if (this.at0) this.gap += (Math.min(40, n - this.at0) - this.gap) * 0.1; this.at0 = n; }
    const r = this.r; if (!r || this.in) return; const open = vault.open, was = this.was ?? open, room = walk && walk.room && walk.room.id; this.was = open; AHEAD.open = open; AHEAD.d = far(this.k); if (room === 'arcade' && (open > 0 || vault.P.quake > 0.1)) this.fetch();
    if (room !== 'arcade' && room !== r.id) { this.looked = 0; if (this.f && (this.idle += dt) > WAY.DROP) this.drop(); return; }
    const p = into(r, walk.x, walk.z), yaw = wrap(walk.yaw - r.yaw); this.looked = faces(p, yaw) ? this.looked + dt : 0; if (Math.hypot(p[0], p[1]) < WAY.STAY && open > 0 || soon(p, open, vault.P.u)) this.idle = 0; else if (this.f && (this.idle += dt) > WAY.DROP) this.drop();
    if (this.f && room !== r.id && this.as !== this.now()) this.drop();
    if (mayLoad(p, yaw, open, was, this.looked) || soon(p, open, vault.P.u)) this.load(); if (room !== r.id || this.tunnel.jaw != null) return;
    { const room = 0.1 + 0.2 * Math.max(0, 1 + p[1] / 0.7); if (p[1] < 0 && Math.abs(p[0]) > room) { const g = Math.sign(p[0]) * Math.max(room, Math.abs(p[0]) - dt * 1.2), q = out(r, g, p[1]); walk.x = q[0]; walk.z = q[1]; p[0] = g; } }   // (narrow: his eyes stay out of the rock)
    const vz = walk.vx * Math.sin(r.yaw) + walk.vz * Math.cos(r.yaw); if (p[1] < -DARK.IN && vz < -0.3) { this.load(); this.tunnel.start(eye, walk, this.k); this.times.in = performance.now(); this.k1 = performance.now(); this.o.on.dark(); return; }
    if (p[1] < -WAY.END) { const q = out(r, p[0], -WAY.END); walk.x = q[0]; walk.z = q[1]; }
  }
  // every picture in the dark. keys: { f, r, hurry }. -> his eyes, in the house's metres; null: he is out of it
  dark(dt, keys, walk) {
    const t = this.tunnel; if (!t.on) return null; if (t.through) { const b = this.bay; if (b && b.me && this.yaw0 != null) { walk.yaw = wrap(this.yaw1 + b.me.yaw - this.yaw0); walk.pitch = b.me.pitch; } }
    const at = t.step(dt, keys, walk, this.bay ? 1 : Math.min(0.97, this.k)); if (at === 'door') this.enter(walk); else if (!this.bay && performance.now() - Math.max(this.k1, this.times.in) > WAY.LATE * 1000) { this.o.on.late(); this.giveUp(); return null; }
    const e = t.eyes(); if (t.through) { const f = this.f, u = t.through; if (u >= 1 || !f) { t.on = false; t.snd.stop(0.5); if (this.plain) this.plain.remove(); if (f) Object.assign(f.style, { clipPath: '', opacity: '1', filter: '' }); this.times.dark = performance.now() - this.t0; this.going = false; this.o.on.gone(); return null; } this.o.look(e); Object.assign(f.style, { clipPath: t.clip(this.o.cam), opacity: String(Math.min(1, u / 0.3)), filter: '' }); }   // (too bright for a moment, and how the eyes get used to it: the town's own, bay/core/arrive.js)
    return e;
  }
  draw(cam) { const t = this.tunnel, back = !t.shut && t.gap > 0; t.draw(cam, back); }   // (as long as the opening behind him isn't shut the house is drawn first, main.js)
  // it opens before him on the way back, over the picture of the house
  after(dt, cam) { if (this.at0) this.cost += (Math.min(80, performance.now() - this.at0) - this.cost) * 0.1; const t = this.tun; if (t && t.jaw != null && t.opening(dt)) t.draw(cam, true, true); }
  async enter(walk) {
    const f = this.f, b = this.bay, held = this.o.held(), mouse = !!document.pointerLockElement; this.in = this.going = true; this.tunnel.through = 1e-6; this.yaw1 = walk.yaw; const y = wrap(walk.yaw - this.r.yaw - Math.PI); if (b.me) { b.me.yaw += y; b.me.pitch = walk.pitch; this.yaw0 = b.me.yaw; }   // (he looks where he looked)
    try { const s = this.plain = f.contentDocument.createElement('style'); s.textContent = 'body > :not(canvas) { opacity: 0 !important }'; f.contentDocument.head.append(s); } catch { /* its words show a moment early */ }
    f.style.clipPath = 'inset(50%)'; f.style.visibility = 'visible'; f.style.pointerEvents = 'auto';
    if (mouse) { const free = new Promise((r) => document.addEventListener('pointerlockchange', r, { once: true })); document.exitPointerLock(); await Promise.race([free, new Promise((r) => setTimeout(r, 600))]); } if (this.f !== f || !this.in) return;   // (a browser has one mouse: door/box.js)
    f.focus(); f.contentWindow.focus(); b.enter({ held: held.filter((k) => this.o.keys[k]), mouse, hand: this.o.hand ? this.o.hand() : '', light: this.light() });   // (hand: the coins or the watch he has in it, held/bay.js)
  }
  // how the light hits him out there: long and strong the first time in this browser (also for whoever had been in the town before there was any: his 1 Jan), then short; hardly at all when he was out only a moment. ?light=first: always so (a test copy)
  light() { const w = this.o.params.get('light'), known = this.o.known && this.o.known('light'), k = w || kindOf(known, (performance.now() - (this.left ?? -1e9)) / 1000); if (this.o.learn) this.o.learn('light'); return k; }
  // out again: the town's lever or its board; nothing came of it (giveUp: too long without a step, or he is stuck)
  home(hand = null) { if (!this.in || this.going) return false; this.in = false; this.leave(true, hand); return true; }
  giveUp() { const t = this.tun; if (!t || !t.on || t.through) return false; t.on = false; this.leave(false); return true; }
  leave(seen, hand = null) { if (seen) this.left = performance.now(); const r = this.r, q = out(r, 0, -WAY.BACK); this.drop(seen); this.was = null; this.looked = 0; window.focus(); this.tunnel.jaw = seen ? 0 : DARK.HOLD * 0.5; this.o.on.back({ x: q[0], z: q[1], yaw: r.yaw, hand }); }
  say(s) { if (this.in && this.bay) this.bay.say(s, 3.4); }
}
