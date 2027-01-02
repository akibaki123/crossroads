// THE HOLOGRAM WATCH AT A TABLE THAT IS A GAME OF ITS OWN over the room (Mau Mau in the club: uses with `cheat: 1`; its half: games/mau-mau/src/cheat.js). While he sits there nothing of the house is drawn, so his hologram is laid over the
// game, and what it shows is the small picture every seated player's page makes of itself anyway (door/index.js pictures): the friend's own screen, his cards too. Only people at the same table can be looked at; bots have nothing to see.
// The rule is cheat.js, the same as at the poker tables. It is judged on the one page that runs the table, which then tells the game: ten cards for the cheat, one for a finger at nobody.
import { Cheats } from './cheat.js';
import { TableWheel } from '../held/table.js';
import { lang } from '../words.js';
const w = (a, b) => (lang() === 'en' ? b : a), esc = (s) => String(s ?? '').replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]), cap = (k) => `<b style="border:1px solid #9fe6ff;border-radius:4px;padding:0 6px;color:#eaffff">${k}</b>`;
// which seat of the game somebody of the house has, and who of the house has a seat: from what the table tells the house (door.chairs: the chairs alone, no cards)
export const seatsOf = (door, use, key) => { const C = door.chairs(key), M = new Map(); if (C) for (const P of door.sitting(key)) { const u = use(P.use); if (!u) continue; const k = C.indexOf(u.seat); if (k >= 0) M.set(P.id, k); } return M; };
// the judge of every table this page runs (pure but for the door: test/house-cheat.mjs)
export class Judge {
  constructor({ door, use }) { this.door = door; this.use = use; this.C = new Cheats({ now: () => door.now(), holo: (id) => door.holoOf(id) }); this.paid = new Map(); }
  people() { const P = new Map(); for (const key of this.door.runsKeys) for (const p of this.door.sitting(key)) { const u = this.use(p.use); if (u && u.cheat) P.set(p.id, { table: key }); } return P; }
  step() { this.C.step(this.people()); }
  round(key) { this.C.round(key); }
  point(by, at, key) { const P = this.people(), a = P.get(by); if (!a || a.table !== key) return null; const S = seatsOf(this.door, this.use, key), x = S.get(by), y = S.get(at); if (x == null || y == null || this.door.now() - (this.paid.get(at) ?? -99) < 6) return null; const how = this.C.point(by, at, P); if (how === 'caught') { this.paid.set(at, this.door.now());   /* (two who point at once: ten cards, not twenty; and he has the time to put it away) */ this.door.toTable(key, 'fine', { seat: y, by: x }); } else if (how === 'wrong') this.door.toTable(key, 'fine', { seat: x, by: y, wrong: 1 }); return how; }
}
export class TableWatch {
  constructor({ door, use, sound = null, held = null }) { Object.assign(this, { door, use, sound }); this.ring = held && new TableWheel({ held, over: 14, up: () => this.up, set: (on) => this.set(on) }); this.J = new Judge({ door, use }); this.up = false; this.t = null; this.told = ''; this.at = -9; this.sat = null; this.satAt = 0; door.on('tablewatch', (d) => this.heard(d)); door.on('tablepoint', (d) => { if (door.runs(d.key)) this.J.point(d.id, d.at, d.key); }); door.on('tick', () => this.tick()); }
  get key() { const g = this.door.busy && this.door.game, u = g && this.use(g.use); return u && u.cheat ? u.table : null; }
  mates(key = this.key) { const me = this.door.me.id; return key ? this.door.sitting(key).filter((p) => p.id !== me) : []; }
  heard(d) {
    if (d.k === 'round') { this.J.round(d.key); return; } if (!d.here) return;
    if (d.k === 'q') this.wheel(d); else if (d.k === 'turn') this.turn(d.by); else if (d.k === 'caught') this.set(false);
    else if (d.k === 'point') { const at = [...seatsOf(this.door, this.use, d.key)].find(([, k]) => k === d.seat); if (!at) return; const m = { key: d.key, at: at[0] }; if (this.door.runs(d.key)) this.J.point(this.door.me.id, m.at, m.key); else this.door.ev('tablepoint', m); }
  }
  // the wheel over the game: Q and the mouse are told by the game's page (mau-mau/src/cheat.js): down, where the mouse is, a click, Q let go
  wheel(d) { const R = this.ring; if (!R) return; if (d.on) R.open(); if (d.x !== undefined) R.at(d.x, d.y, d.h || innerHeight); const t = performance.now(), dt = Math.min(0.1, (t - (d.on ? t : this.ringT || t)) / 1000); this.ringT = t; R.step(dt); if (d.click) R.down(); if (d.up) R.close(); if (d.off) R.cancel(); }
  set(on) { if (this.up === on || (on && !this.mates().length)) return; this.up = on; const L = this.mates(); if (on && !L.some((p) => p.id === this.t)) this.t = L.length ? L[0].id : null; this.tell(); }
  turn(by) { if (!this.up) return; const L = this.mates(); if (!L.length) return; const i = L.findIndex((p) => p.id === this.t); this.t = L[(i + by + L.length) % L.length].id; this.tell(); }
  tell() { this.door.holo(this.up ? { t: this.t, o: 1 } : null); this.at = -9; }
  // ---- some times a second
  tick() {
    const D = this.door, t = D.now(), key = D.me ? this.key : null; this.J.step(); if (key !== this.sat) { if (this.sat && this.up) { this.up = false; D.holo(null); } if (this.ring) this.ring.cancel(); this.sat = key; this.satAt = t; this.toldK = ''; }
    if (!key) { this.box && this.show(null); return; } if (t - this.at < 0.1) return; this.at = t; const L = this.mates(key); if (this.up && !L.some((p) => p.id === this.t)) { if (L.length) { this.t = L[0].id; D.holo({ t: this.t, o: 1 }); } else this.set(false); }
    // to the game: who beside him has his open, and what is in it
    const S = seatsOf(D, this.use, key), list = []; let other = null; for (const p of L) { const h = D.holoOf(p.id); if (!h || !h.o || !S.has(p.id)) continue; const q = D.people.get(h.t), mine = h.t === D.me.id, s = q && q.use && !mine ? D.screen(q.use) : null; other = p; list.push({ seat: S.get(p.id), img: s && s.live ? s.img : null, n: s && s.live ? s.n : -1 }); }
    const k = JSON.stringify([this.up, list.map((q) => [q.seat, q.n])]); if (k !== this.toldK) { this.toldK = k; D.tell('holos', { up: this.up, list }); }
    this.show({ t, other, people: L.length });
  }
  show(o) {
    const D = document; if (!this.box) { if (!o) return; const b = this.box = D.createElement('div'); b.style.cssText = 'position:fixed;inset:0;z-index:12;pointer-events:none;font:600 15px/1.4 "Trebuchet MS",system-ui,sans-serif;color:#d8f6ff;text-shadow:0 1px 3px #001018'; b.innerHTML = '<div style="position:absolute;right:2.2vw;bottom:23vh;width:min(38vw,560px);transform-origin:50% 100%;transition:transform .16s,opacity .16s"><canvas width="320" height="180" style="display:block;width:100%;border-radius:12px;border:2px solid #7fe0ff;box-shadow:0 0 28px #4ac8ff99,inset 0 0 24px #4ac8ff55;background:#04141c"></canvas><div class="n" style="position:absolute;left:12px;top:9px;padding:1px 10px;border-radius:8px;background:rgba(4,16,24,.78)"></div></div><div class="h" style="position:absolute;left:50%;top:9vh;transform:translateX(-50%);padding:5px 16px;border-radius:10px;background:rgba(4,16,24,.74);white-space:nowrap"></div>'; D.body.append(b); [this.pane, this.hint] = b.children; this.pic = this.pane.children[0]; this.name = this.pane.children[1]; this.pn = -1; }
    this.box.style.display = o ? 'block' : 'none'; if (!o) return; this.pane.style.opacity = this.up ? 1 : 0; this.pane.style.transform = this.up ? 'scaleY(1)' : 'scaleY(.02)';
    if (this.up) { const p = this.door.people.get(this.t), s = p && p.use ? this.door.screen(p.use) : null, x = this.pic.getContext('2d'); this.name.textContent = p ? p.name : '?'; if (s && s.live) { if (s.n !== this.pn || this.pt !== this.t) { this.pn = s.n; x.drawImage(s.img, 0, 0, 320, 180); x.fillStyle = 'rgba(110,220,255,.07)'; for (let y = 0; y < 180; y += 3) x.fillRect(0, y, 320, 1); } } else { this.pn = -1; for (let i = 0; i < 260; i++) { x.fillStyle = Math.random() < 0.5 ? '#0c3a4c' : '#04141c'; x.fillRect(Math.random() * 320, Math.random() * 180, 9, 3); } } this.pt = this.t; }
    let h = ''; if (o.other) h = `${esc(o.other.name)} ${w('vara!', 'is cheating!')} &nbsp; ${w('miš na njega, pa', 'mouse on them, then')} ${cap('X')}`;   // (nobody is told that he could: only who sees it done)
    if (h !== this.hw) { this.hw = h; this.hint.innerHTML = h; this.hint.style.opacity = h ? 1 : 0; }
  }
}
