// His own screen after a rakija shot or a hit of the joint (the gimmicks round, 17 Dec; his 18:28 "if you drink more it gets more
// fucked up for longer", 18:29 "if you hit weed it does something like you getting chill", and 20:16: "the drink should make you a
// bit more dizzy camera a bit feeling drunk, and little less blurry shit. for weed leave the blurry shit. so that weed is blur rakija
// is less blur but more dizziness. and combined its really fucked up. so people really dont wanna do that.").
//   rakija: the camera itself sways, tilts and drifts like a drunk head (a hair of blur only)
//   weed:   the blur, a warm saturated haze, a slow breathing zoom, the crowd muffled
//   both:   far worse than the two added up: heavy blur, a big lurching sway, the colours swimming
// Each shot adds a unit of 'drunk' that wears off in about 45 s, each hit a unit of 'high' that wears off in about 60 s; they stack
// (capped). The first unit of either is mild: the cards stay readable. The sway is the camera's own (not a CSS shift of the
// canvas), so a click still lands on the card under the mouse. His screen only.

// the numbers (radians, pixels); exported for the check
export const TIPSY = {
  drunkMax: 6, highMax: 5, drunkLife: 45, highLife: 60,
  swayPerDrunk: 0.011,        // head sway per unit (the unit's ^0.85): 1 shot about 0.6°, 3 about 1.6°, 6 about 2.9°
  drunkBlur: 0.25, drunkBlurMax: 1,   // a hair of blur from rakija
  highBlur: 0.8, highBlurMax: 3,      // weed is the blur
  mixBlur: 1.6, mixSway: 1.3,          // both at once: blur and sway grow with sqrt(drunk × high)
  blurMax: 7, swayMax: 0.07,           // (the lean never passes about 8°: lurching, not upside down)
};

export function levels(d, h) {
  const dd = Math.pow(Math.max(0, d), 0.85), hh = Math.pow(Math.max(0, h), 0.85), mix = Math.sqrt(dd * hh);
  const blur = Math.min(TIPSY.blurMax, Math.min(TIPSY.drunkBlurMax, dd * TIPSY.drunkBlur) + Math.min(TIPSY.highBlurMax, hh * TIPSY.highBlur) + mix * TIPSY.mixBlur);
  const sway = Math.min(TIPSY.swayMax, dd * TIPSY.swayPerDrunk * (1 + mix * TIPSY.mixSway) + mix * 0.006);
  return { dd, hh, mix, blur, sway };
}

export class Tipsy {
  constructor(canvas, audio) { this.canvas = canvas; this.audio = audio; this.drunk = 0; this.high = 0; this.t = 0; this.on = false; this.hazeSet = 0; this.L = levels(0, 0); this.zoomed = false; }
  drink(u = 1) { this.drunk = Math.min(TIPSY.drunkMax, this.drunk + u); }   // (the drinks round: u units, what was really drunk: a quarter glass of rakija is one)
  hit() { this.high = Math.min(TIPSY.highMax, this.high + 1); }
  reset() { this.drunk = 0; this.high = 0; this.L = levels(0, 0); this.apply(0); }
  update(dt) {
    this.t += dt;
    if (this.drunk > 0) this.drunk = Math.max(0, this.drunk - dt / TIPSY.drunkLife);
    if (this.high > 0) this.high = Math.max(0, this.high - dt / TIPSY.highLife);
    if (this.drunk <= 0.001 && this.high <= 0.001) { this.L = levels(0, 0); if (this.on) this.apply(0); return; }
    this.L = levels(this.drunk, this.high);
    this.apply(this.t);
  }
  apply(t) {
    const c = this.canvas, L = this.L; if (!c || !c.style) return;
    if (L.dd <= 0 && L.hh <= 0) { c.style.filter = ''; c.style.transform = ''; this.on = false; this.setHaze(0); return; }
    this.on = true;
    const sat = 1 + L.hh * 0.10 + L.mix * 0.12, warm = Math.min(0.3, L.hh * 0.07), hue = Math.sin(t * 0.25) * (L.hh * 3 + L.mix * 14) - L.dd * 2, br = 1 + L.hh * 0.03;
    c.style.filter = `blur(${L.blur.toFixed(2)}px) saturate(${sat.toFixed(3)}) sepia(${warm.toFixed(3)}) hue-rotate(${hue.toFixed(1)}deg) brightness(${br.toFixed(3)})`;
    c.style.transform = ''; // (the sway is the camera's now: a CSS shift of the canvas moved the picture away from the mouse)
    this.setHaze(Math.min(1, L.hh * 0.4 + L.dd * 0.1 + L.mix * 0.3));
  }
  // the head: called by the view right after it aims the camera, every frame. A slow sway of yaw, pitch and a lean (rakija; much
  // more with both), and a slow breathing zoom (weed). Nothing at all when sober.
  cam(camera) {
    const L = this.L, t = this.t;
    if (L.sway > 0) {
      const A = L.sway;
      const yaw = A * (Math.sin(t * 0.47) + 0.5 * Math.sin(t * 1.13 + 1)) / 1.5;
      const pitch = A * 0.6 * Math.sin(t * 0.61 + 2);
      const roll = A * 1.7 * Math.sin(t * 0.33 + 0.5) + A * 0.4 * Math.sin(t * 0.9);
      camera.rotateY(yaw); camera.rotateX(pitch); camera.rotateZ(roll);
    }
    const z = 1 + L.hh * 0.012 * (1 + Math.sin(t * 0.55)) * 0.5 + L.mix * 0.02 * (1 + Math.sin(t * 0.8));
    if (Math.abs(z - 1) > 1e-4 || this.zoomed) { camera.zoom = z; camera.updateProjectionMatrix(); this.zoomed = Math.abs(z - 1) > 1e-4; }
  }
  setHaze(k) { const a = this.audio; if (a && a.setHaze && Math.abs(k - this.hazeSet) > 0.02) { this.hazeSet = k; try { a.setHaze(k); } catch (e) { /* no sound */ } } }
}
