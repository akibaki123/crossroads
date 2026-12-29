// THE WAY INTO THE CASINO TOWN (src/bay, a world of its own: bay.html) out of the black passage behind Mammoth (rooms/prolaz), and back. The town is no room of the house: it is a page in a frame over it, as the games are
// (Whoever comes in with nothing left, under 10, has 1000 again: until there is a daily reward nobody is locked out of every game.)
// (door/box.js), and takes everything over: picture, mouse, keys, sound; the house stands still meanwhile (main.js: mode 'bay'). Nothing of it is loaded before the way behind Mammoth is open and he is there.
//   the wall is open and he stands in the pinball room: its files are fetched, nothing more · he walks into the black: the page is made · at END he is out, if it is ready; else he goes on walking on the spot, in the dark
//   · the ice slot's lever (games/ice, HOUSE.home): he is in the passage, walking out · back in the light for DROP s without going in: the page goes
// The two talk through `frame.HOUSE` (below) and what the page hands back when it is ready: { enter, close, end, say } (bay/main.js).
import { into, out, wrap } from './plan.js';
export const WAY = { ROOM: 'prolaz', END: 2.4, BACK: 2.5, FADE: 0.5, DROP: 12, LATE: 60, HOME: 2.9 };   // m from the wall's opening; s the two pictures melt into each other; s; s till he is told that it won't come; m he walks by himself on the way out
export const PASS = ['net', 'sig', 'delay', 'jitter', 'log', 'crowd', 'px', 'seed', 'solo'];   // (switches of the house's page that the town's knows too: tests)
export const mayGo = (p, yaw) => p[1] < -0.35 && Math.cos(yaw) < -0.2;   // p: where he is in the passage, yaw: in its own frame. He walks into it, not out of it

export class Town {
  // o: { H, door, save, params, quality() -> { ratio, game }, lang(v), keys, held(), on: { gone(), back({ x, z, yaw }), late() } }
  constructor(o) { this.o = o; this.r = o.H.rooms.get(WAY.ROOM) || null; this.f = null; this.bay = null; this.in = false; this.t0 = 0; this.idle = 0; this.told = false; this.times = null; }
  get url() { return new URL('../bay.html', import.meta.url); }
  // its files into the browser's own keep, as the page's head names them (in the public folder: all of them)
  fetch() { if (this.fetched) return; this.fetched = true; fetch(this.url).then((r) => r.text()).then(async (h) => { const L = [...h.matchAll(/<link rel="(?:modulepreload|prefetch)" href="([^"]+)"/g)].map((m) => new URL(m[1], this.url).href); const one = async () => { for (let u; (u = L.shift());) await fetch(u).then((r) => r.arrayBuffer()).catch(() => {}); }; await Promise.all([one(), one(), one(), one()]); }).catch(() => {}); }
  load() {
    if (this.f) return; const { door, save, params } = this.o, f = document.createElement('iframe'), u = this.url, q = this.o.quality(), S = save.get('settings'); u.searchParams.set('room', door.code); for (const k of PASS) if (params.has(k)) u.searchParams.set(k, params.get(k)); if (door.blocked) u.searchParams.set('solo', '');
    f.HOUSE = { me: { id: door.me.id, name: door.me.name, person: door.me.person }, lang: save.get('lang'), has: save.get('has'), q: q.game < 0 ? 1 : q.game, ratio: q.ratio(devicePixelRatio || 1), vol: S.vol, sens: S.sens, gold: () => (save.get('gold') < 10 ? 1000 : save.get('gold')), keep: (n) => { if (n !== save.get('gold')) save.set({ gold: n }); }, setLang: (l) => this.o.lang(l), alone: () => door.up && ![...door.people.keys()].some((id) => id !== door.me.id && door.inBay(id)), ready: (b) => { if (this.f !== f) return; this.bay = b; this.times.ready = performance.now() - this.t0; }, home: (hand) => this.home(hand) };
    f.setAttribute('allow', 'autoplay; pointer-lock; fullscreen'); f.title = 'kazino'; f.tabIndex = -1; Object.assign(f.style, { position: 'fixed', left: 0, top: 0, width: '100%', height: '100%', border: 0, zIndex: 11, visibility: 'hidden', opacity: '0', pointerEvents: 'none', transition: `opacity ${WAY.FADE}s`, background: 'transparent', colorScheme: 'normal' });
    this.f = f; this.bay = null; this.t0 = performance.now(); this.times = {}; this.told = false; f.src = u.href; document.body.append(f);
  }
  drop() { const f = this.f, b = this.bay; if (!f) return; this.f = this.bay = null; try { if (b) b.close(); } catch (err) { console.warn('[town]', err); } f.style.opacity = '0'; f.style.pointerEvents = 'none'; setTimeout(() => { try { if (b) b.end(); } catch { /* gone */ } f.HOUSE = null; f.remove(); }, WAY.FADE * 1000 + 250); }   // (its last words still have to get out: core/line.js leave)
  // every picture while he walks in the house. walk: his legs (walk.js); open: how far the wall is apart
  step(dt, walk, open) {
    const r = this.r; if (!r || this.in) return; const here = walk.room === r; if (open > 0.9 && walk.room && walk.room.id === 'arcade') this.fetch(); if (!here) { if (this.f && (this.idle += dt) > WAY.DROP) this.drop(); return; }
    this.idle = 0; const p = into(r, walk.x, walk.z), go = mayGo(p, wrap(walk.yaw - r.yaw)); if (go) this.load(); if (p[1] > -WAY.END) return;
    const q = out(r, p[0], -WAY.END); walk.x = q[0]; walk.z = q[1]; if (!go) return;   // (nobody gets to the end wall: he walks on the spot, his legs and steps go on)
    if (this.bay) this.enter(walk); else if (!this.told && performance.now() - this.t0 > WAY.LATE * 1000) { this.told = true; this.o.on.late(); }
  }
  async enter() {
    const f = this.f, b = this.bay, held = this.o.held(), mouse = !!document.pointerLockElement; this.in = true; this.times.dark = performance.now() - this.t0; this.o.on.gone(); f.style.visibility = 'visible'; f.style.opacity = '1'; f.style.pointerEvents = 'auto';
    if (mouse) { const free = new Promise((r) => document.addEventListener('pointerlockchange', r, { once: true })); document.exitPointerLock(); await Promise.race([free, new Promise((r) => setTimeout(r, 600))]); } if (this.f !== f || !this.in) return;   // (a browser has one mouse: door/box.js)
    f.focus(); f.contentWindow.focus(); b.enter({ held: held.filter((k) => this.o.keys[k]), mouse, hand: this.o.hand ? this.o.hand() : '' });   // (hand: the coins or the watch he has in it, held/bay.js)
  }
  home(hand = null) { if (!this.in) return false; this.in = false; const r = this.r, q = out(r, 0, -WAY.BACK); this.drop(); window.focus(); this.o.on.back({ x: q[0], z: q[1], yaw: r.yaw, hand }); return true; }
  say(s) { if (this.in && this.bay) this.bay.say(s, 3.4); }
}
