// His own screen after a rakija shot or a hit of the blunt (the gimmicks round, 17 Dec; his "if you hit drink the screen goes blurry,
// if you drink more it gets more fucked up for longer" and "if you hit weed it does something like you getting chill"). Cheap:
// one CSS filter and a tiny drift on the canvas, and a low-pass on the stadium's beds. His screen only. Each shot adds a unit of
// 'drunk' that wears off in about 45 s, each hit a unit of 'high' that wears off in about 60 s; they stack (capped), and the first
// unit is mild: the cards stay readable.
export class Tipsy {
  constructor(canvas, audio) { this.canvas = canvas; this.audio = audio; this.drunk = 0; this.high = 0; this.t = 0; this.on = false; this.hazeSet = 0; }
  drink() { this.drunk = Math.min(6, this.drunk + 1); }
  hit() { this.high = Math.min(5, this.high + 1); }
  reset() { this.drunk = 0; this.high = 0; this.apply(0, 0, 0); }
  update(dt) {
    this.t += dt;
    if (this.drunk > 0) this.drunk = Math.max(0, this.drunk - dt / 45);
    if (this.high > 0) this.high = Math.max(0, this.high - dt / 60);
    if (this.drunk <= 0.001 && this.high <= 0.001) { if (this.on) this.apply(0, 0, 0); return; }
    this.apply(this.drunk, this.high, this.t);
  }
  apply(d, h, t) {
    const c = this.canvas; if (!c || !c.style) return;
    if (d <= 0 && h <= 0) { c.style.filter = ''; c.style.transform = ''; this.on = false; this.setHaze(0); return; }
    this.on = true;
    const dd = Math.pow(d, 0.85), hh = Math.pow(h, 0.85);
    const blur = Math.min(3.2, dd * 0.9) + hh * 0.35;
    const sat = 1 + hh * 0.10, warm = Math.min(0.25, hh * 0.07), hue = Math.sin(t * 0.25) * hh * 3 - dd * 2, br = 1 + hh * 0.03;
    c.style.filter = `blur(${blur.toFixed(2)}px) saturate(${sat.toFixed(3)}) sepia(${warm.toFixed(3)}) hue-rotate(${hue.toFixed(1)}deg) brightness(${br.toFixed(3)})`;
    // a sway (drunk, a few px at most) and a slow breathing (high): tiny, so a click still lands on its card
    const sx = Math.sin(t * 0.9) * dd * 2.2, sy = Math.sin(t * 0.7 + 1) * dd * 1.4, rot = Math.sin(t * 0.6) * dd * 0.12;
    const sc = 1 + dd * 0.004 + hh * 0.008 * (1 + Math.sin(t * 0.55)) * 0.5;
    c.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
    this.setHaze(Math.min(1, hh * 0.4 + dd * 0.1));
  }
  setHaze(k) { const a = this.audio; if (a && a.setHaze && Math.abs(k - this.hazeSet) > 0.02) { this.hazeSet = k; try { a.setHaze(k); } catch (e) { /* no sound */ } } }
}
