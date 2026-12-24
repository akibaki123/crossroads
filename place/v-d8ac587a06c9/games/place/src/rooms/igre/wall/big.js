// SOMEBODY'S SCREEN OVER ALL OF HIS OWN (Akiman, 24 Dec 02:52): F, from anywhere in the cosy room, on his feet, lying or at a table, while a friend's screen is on the glass. His place in the room stays: the others go on seeing him stand or lie there.
// It is the same picture that comes for the glass (share.js), in a second <video> without sound; the sound stays the first one's. While it is up the house isn't drawn (main.js asks `on`), so all of his graphics card is free. F, Esc or Tab: back.
const TIP = 7, NAME = 3.5;   // s: how long the word of it stands when a screen comes or he sits down before one; how long the line at the top stands
const TYPES = ['mousedown', 'mouseup', 'mousemove', 'wheel', 'contextmenu'];
export class Big {
  // o: { casts(): the others' screens on the glass, see(c): its picture or null, name(id), may(): is he where he can watch, mouse (main.js), t(key, o) }
  constructor(o) { this.o = o; this.on = false; this.n = null; this.age = this.idle = 0; this.word = 0; this.had = ''; this.full = false; addEventListener('keydown', (e) => this.key(e), true); for (const k of TYPES) addEventListener(k, (e) => this.press(e), true); document.addEventListener('fullscreenchange', () => { if (this.on && this.full && !document.fullscreenElement) { this.full = false; this.close(); } });
    document.addEventListener('pointerlockchange', () => { if (this.on && !document.pointerLockElement && performance.now() - this.born > 1200) this.close(); });   // (Esc in a window that was full before)
  }
  get list() { return this.o.casts().filter((c) => this.o.see(c)); }
  key(e) {
    if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code, d = /^(?:Digit|Numpad)([1-4])$/.exec(c);
    if (!this.on) { if (c === 'KeyF' && !e.repeat && this.o.may() && this.list.length) { e.preventDefault(); e.stopImmediatePropagation(); this.open(); } return; }
    if (/^F\d+$/.test(c)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (c === 'KeyF' || c === 'Escape' || c === 'Tab') this.close(); else if (d && this.list[d[1] - 1]) this.pick(this.list[d[1] - 1].n);
  }
  press(e) { if (!this.on) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'mousemove') return; this.idle = 0; if (e.type === 'mousedown') { const L = this.list; if (L.length > 1) this.pick(L[(L.findIndex((c) => c.n === this.n) + 1) % L.length].n); } }
  pick(n) { if (n !== this.n) { this.n = n; this.idle = 0; } }
  open(n) {
    const L = this.list; if (this.on || !L.length) return; if (!this.box) { const b = this.box = document.createElement('div'); b.id = 'big'; b.style.cssText = 'position:fixed;inset:0;z-index:9;background:#000;display:none;cursor:none'; b.innerHTML = '<video muted playsinline autoplay style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain"></video><div style="position:absolute;left:50%;top:3vh;transform:translateX(-50%);padding:.35em .9em;border-radius:.6em;background:rgba(8,9,17,.72);color:#fff4de;font-weight:800;font-size:max(15px,2.1vh);white-space:nowrap;transition:opacity .5s"></div>'; document.body.appendChild(b); [this.v, this.line] = b.children; this.v.muted = true; }
    this.on = true; this.n = (L.find((c) => c.n === n) || L[0]).n; this.idle = 0; this.born = performance.now(); this.word = 0; this.o.mouse.still(); this.box.style.display = 'block'; this.frame(0);
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => { if (this.on) this.full = true; else document.exitFullscreen().catch(() => {}); }, () => { /* the window is as big as it gets */ });
  }
  // the browser takes the mouse together with its full screen when he presses Esc: no menu for that, and the room has it back at once or at his next click
  close() { if (!this.on) return; this.on = false; this.box.style.display = 'none'; this.v.srcObject = null; this.o.mouse.still(); if (this.full) { this.full = false; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } this.shut = performance.now(); setTimeout(() => { if (!this.on && !document.pointerLockElement) this.o.mouse.back(); }, 150); }
  // the mouse went from the room: was that this one's doing
  get mine() { return this.on || performance.now() - (this.shut ?? -1e9) < 600; }
  frame(dt) {
    const L = this.list, may = this.o.may(); { const h = may && L.length ? this.o.spot() + L.map((c) => c.n) : ''; if (h !== this.had) { if (h) this.word = TIP; this.had = h; } this.word = h && !this.on ? Math.max(0, this.word - dt) : 0; } if (!this.on) return; this.idle += dt;
    let c = L.find((q) => q.n === this.n); if (!c && L.length) { c = L[0]; this.pick(c.n); } this.gone = c && may ? 0 : (this.gone || 0) + dt; if (!may || this.gone > 1.5) { this.close(); return; } if (!c) return;   // (a line that comes back within a second and a half: the last picture stands)
    const s = this.o.see(c).srcObject; if (this.v.srcObject !== s) { this.v.srcObject = s; this.v.play().catch(() => {}); } const k = (x) => `<span class="cap">${x}</span>`, say = `${L.length > 1 ? L.map((q, i) => `${k(i + 1)} <span style="opacity:${q === c ? 1 : 0.55}"></span>`).join(' &nbsp; ') : '<span></span>'} &nbsp; ${k('F')} ${this.o.t('back_f')}`; if (say !== this.said || L.map((q) => q.by).join() !== this.who) { this.said = say; this.who = L.map((q) => q.by).join(); this.line.innerHTML = say; const S = [...this.line.children].filter((q) => !q.className); (L.length > 1 ? L : [c]).forEach((q, i) => { if (S[i]) S[i].textContent = this.o.name(q.by); }); } this.line.style.opacity = this.idle < NAME ? 1 : 0;
  }
}
