// Every picture in the house (posters, signs, playfields, backglasses) on ONE sheet, so a room stays one draw. A picture is asked for by name and drawn
// once; art.pic(name, w, h, draw) gives its rectangle on the sheet [u, v, du, dv] for Pile's `rect`. w and h in pixels of the sheet.
import * as THREE from 'three';
export const SHEET = [2048, 4096];
export function createArt([size, tall] = SHEET) {
  const c = document.createElement('canvas'); c.width = size; c.height = tall; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, size, tall);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const shelves = [], got = new Map(); let bottom = 4, timer = 0; const G = 6;
  const dirty = () => { clearTimeout(timer); timer = setTimeout(() => { timer = 0; tex.needsUpdate = true; }, 250); }; // (once, when the drawing stops: a room is built over many frames, and each time the whole sheet goes to the card)
  const place = (w, h) => { let s = shelves.filter((q) => q.h >= h && q.h <= h * 1.35 && q.x + w + G <= size).sort((a, b) => a.h - b.h)[0]; if (!s) { if (bottom + h + G > tall) { console.warn('art: the sheet is full', w, h); return [4, 4]; } s = { y: bottom, h, x: 4 }; shelves.push(s); bottom += h + G; } const X = s.x; s.x += w + G; return [X, s.y]; };
  const A = {
    tex, canvas: c, get used() { return bottom / tall; },
    pic(name, w, h, draw) {
      let r = got.get(name); if (r) return r.rect; const [px, py] = place(w, h); r = { px, py, w, h, rect: [px / size, 1 - (py + h) / tall, w / size, h / tall] }; got.set(name, r);
      if (draw) A.draw(name, draw); return r.rect;
    },
    draw(name, fn) { const r = got.get(name); if (!r) return; x.save(); x.beginPath(); x.rect(r.px, r.py, r.w, r.h); x.clip(); x.translate(r.px, r.py); fn(x, r.w, r.h); x.restore(); dirty(); },
    // a picture from a file: what `first` draws stands there until it is loaded
    file(name, url, w, h, first) { const had = got.has(name), rect = A.pic(name, w, h, first); if (!had) { const im = new Image(); im.onload = () => A.draw(name, (q) => q.drawImage(im, 0, 0, w, h)); im.src = url; } return rect; },
    has: (n) => got.has(n),
  };
  return A;
}
// letters: big, heavy, a little crooked, with an edge
export const FONT = '"Arial Black", "Archivo Black", Impact, "Segoe UI Black", system-ui, sans-serif';
export function word(x, t, cx, cy, size, col, o = {}) {
  x.save(); x.translate(cx, cy); x.rotate(o.rot || 0); x.font = `${o.style || ''} ${o.weight || 900} ${size}px ${o.font || FONT}`; x.textAlign = o.align || 'center'; x.textBaseline = 'middle'; const P = o.half ? t.split('|') : [t], gap = x.measureText(' ').width / 2, W = P.map((q) => x.measureText(q).width), w = W.reduce((n, q) => n + q, gap * (P.length - 1)); if (o.fit && w > o.fit) x.scale(o.fit / w, 1);
  const each = (f) => { if (P.length < 2) { f(t, 0); return; } x.textAlign = 'left'; let u = -w * ({ left: 0, center: 0.5, right: 1 }[o.align || 'center']); P.forEach((q, i) => { f(q, u); u += W[i] + gap; }); };   // (half: 'MAMU|TI', half a space there)
  if (o.edge) { x.lineJoin = 'round'; x.lineWidth = o.lw || size * 0.16; x.strokeStyle = o.edge; each((q, u) => x.strokeText(q, u, 0)); } x.fillStyle = col; each((q, u) => x.fillText(q, u, 0)); x.restore();
}
