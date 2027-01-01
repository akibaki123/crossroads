// What is on his own eyes when he has been in the foam: a few bubbles at the edge of the picture that slide down and burst one after the other, and a soft haze round the rim for the blink he is down in it. The middle stays
// clear the whole time (before 1 Jan the whole picture went white). One small canvas over the picture, drawn only while something is on it.
//   const S = makeSuds(rng)   S.hit()  in he goes   S.frame(dt, under)  under: his eyes are low in the foam   S.canvas
const SIZE = 128, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
function bubble(x, X, Y, r) { // one shaded ball of foam: cream where the light is, a breath of violet below
  const g = x.createRadialGradient(X - r * 0.25, Y - r * 0.35, r * 0.1, X, Y, r); g.addColorStop(0, 'rgba(255,253,250,1)'); g.addColorStop(0.6, 'rgba(248,242,252,1)'); g.addColorStop(0.92, 'rgba(222,210,238,1)'); g.addColorStop(1, 'rgba(206,192,228,.9)'); x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill();
}
function lump(rng) { // a dab of it: small ones round the rim, big ones in the middle, so close that they run into each other
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const x = c.getContext('2d'); for (const [n, d, r] of [[17, 40, 8], [11, 27, 13], [5, 12, 19]]) for (let i = 0; i < n; i++) { const a = (i + rng.next() * 0.7) * TAU / n, q = d * (0.8 + 0.3 * rng.next()); bubble(x, 64 + Math.cos(a) * q, 64 + Math.sin(a) * q * 0.72, r * (0.7 + 0.55 * rng.next())); } return c;
}
export function makeSuds(rng) {
  const canvas = document.createElement('canvas'), x = canvas.getContext('2d'); canvas.width = 640; canvas.height = 360; if (canvas.style) canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:6;display:none'; document.body.appendChild(canvas);
  let art = null, bits = [], haze = 0, on = false;
  const S = {
    canvas, get on() { return on; },
    hit() {
      if (!art) art = [0, 1, 2, 3].map(() => lump(rng)); canvas.width = 960; canvas.height = Math.round(960 * clamp(innerHeight / innerWidth, 0.3, 2)); haze = 1; bits = [];
      for (let i = 0; i < 15; i++) { const e = i % 4, q = rng.next(), d = 0.01 + 0.13 * rng.next() ** 1.6, [u, v] = e === 0 ? [q, 1 - d] : e === 1 ? [d * 0.8, q] : e === 2 ? [1 - d * 0.8, q] : [q, d * 0.7]; bits.push({ u, v, r: 0.045 + 0.075 * rng.next(), a: Math.floor(rng.next() * 4), rot: (rng.next() - 0.5) * 0.9, t: -0.12 * rng.next(), life: 1.6 + 3 * rng.next(), run: 0.008 + 0.05 * rng.next(), v0: 0 }); }   // (most of them low and at the sides, where his own nose and cheeks would be)
    },
    frame(dt, under) {
      haze = under ? Math.min(1, haze + dt * 6) : Math.max(0, haze - dt * 2.2); if (!bits.length && haze <= 0) { if (on) { on = false; if (canvas.style) canvas.style.display = 'none'; } return; } if (!on) { on = true; if (canvas.style) canvas.style.display = 'block'; }
      const W = canvas.width, H = canvas.height; x.clearRect(0, 0, W, H);
      if (haze > 0.01) { const g = x.createRadialGradient(W / 2, H * 0.46, H * 0.3, W / 2, H * 0.5, W * 0.6); g.addColorStop(0, 'rgba(240,230,250,0)'); g.addColorStop(0.55, `rgba(236,226,248,${0.16 * haze})`); g.addColorStop(1, `rgba(226,214,242,${0.62 * haze})`); x.fillStyle = g; x.fillRect(0, 0, W, H); }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t < 0) continue; const left = b.life - b.t; if (left < -0.16) { bits.splice(i, 1); continue; }
        b.v0 += (b.run * (1 + 2 * b.t) - b.v0) * Math.min(1, dt * 3); if (b.t > 0.5) b.v += b.v0 * dt; const X = b.u * W, Y = b.v * H, R = b.r * H * Math.min(1, b.t * 9);
        if (left < 0) { const k = -left / 0.16; x.strokeStyle = `rgba(255,250,255,${0.8 * (1 - k)})`; x.lineWidth = 2; for (let j = 0; j < 7; j++) { const a = b.rot + j * TAU / 7; x.beginPath(); x.moveTo(X + Math.cos(a) * R * (0.7 + k * 0.5), Y + Math.sin(a) * R * (0.7 + k * 0.5)); x.lineTo(X + Math.cos(a) * R * (0.9 + k * 0.7), Y + Math.sin(a) * R * (0.9 + k * 0.7)); x.stroke(); } continue; }   // (it bursts)
        x.save(); x.translate(X, Y); x.rotate(b.rot); const s = R * 2 * (1 - 0.25 * b.t / b.life) / SIZE * 1.25; x.scale(s, s); x.drawImage(art[b.a], -SIZE / 2, -SIZE / 2); x.restore(); }
    },
    dispose() { bits = []; canvas.remove?.(); },
  }; return S;
}
