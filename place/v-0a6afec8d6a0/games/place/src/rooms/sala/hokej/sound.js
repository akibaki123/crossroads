// The table as those who stand round it hear it: the air, the puck off a rail and off a mallet, a goal. Made here (no files), quiet; whoever plays hears the game's own instead. snd: sound/sound.js
// heard(): null = he is in the room; else { x, z, k }: he is outside, it all comes from that doorway, k of it (house.js)
export function hokejSounds(get, x, z, heard = () => null) {
  let air = null; const on = () => { const s = get(); return s && s.on && s.ctx() ? s : null; }, R = Math.random;
  const place = (s, px, pz, near) => { const h = heard(); if (!h) return s.spot(px, pz, near); const A = s.ctx(), g = A.createGain(), F = A.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = 500 + 6000 * h.k * h.k; g.gain.value = h.k * 0.8; F.connect(g); g.connect(s.spot(h.x, h.z, near)); return F; };
  const blip = (s, g, f, t, d, type, v, f2) => { const A = s.ctx(), o = A.createOscillator(), e = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(v, t + 0.003); e.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(e); e.connect(g); o.start(t); o.stop(t + d + 0.02); };
  return {
    // the blower: k 0..1, ears: how far he is
    air(k) { const s = on(); if (!s) return; const A = s.ctx(); if (!air) { if (k < 0.01) return; const n = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(); n.buffer = s.noise(); n.loop = true; F.type = 'bandpass'; F.frequency.value = 420; F.Q.value = 0.5; g.gain.value = 0; n.connect(F); F.connect(g); g.connect(s.out); n.start(); air = g; } const L = s.ears, h = heard(), d = h ? Math.hypot(h.x - L.x, h.z - L.z) + 0.8 : Math.hypot(x - L.x, z - L.z); air.gain.setTargetAtTime(0.075 * k * (h ? h.k * 0.5 : 1) / (1 + (d / 1.6) ** 1.8), A.currentTime, 0.15); },
    click(k, px, pz) { const s = on(); if (!s) return; const g = place(s, px, pz, 1.5), t = s.ctx().currentTime; blip(s, g, 900 + R() * 260, t, 0.035, 'triangle', 0.05 + 0.13 * k, 420); blip(s, g, 205 + R() * 40, t, 0.05, 'sine', 0.05 + 0.1 * k, 120); },
    goal() { const s = on(); if (!s) return; const g = place(s, x, z, 2.2), t = s.ctx().currentTime; blip(s, g, 150, t, 0.16, 'sine', 0.2, 70); for (const [i, f] of [523, 659, 784].entries()) blip(s, g, f, t + 0.09 + i * 0.08, 0.2, 'square', 0.022); },
    end() { const s = on(); if (!s) return; const g = place(s, x, z, 2.6), t = s.ctx().currentTime; for (const q of [0, 0.32]) { blip(s, g, 196, t + q, 0.26, 'sawtooth', 0.045); blip(s, g, 294, t + q, 0.26, 'sawtooth', 0.035); } },
  };
}
