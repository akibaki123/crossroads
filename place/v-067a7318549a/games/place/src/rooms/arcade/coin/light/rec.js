// Recordings for the coin machines: only ones that are in the repo already (Mau Mau's, the billiards'). A name with no files is a hook: silence till somebody records it (`wants` says what).
// table: { name: { f: [files], dB: its loudest 50 ms, near: metres it stays loud, rate, wants } }
const MM = '../../../../../../mau-mau/src/sound/', POOL = '../../../../sound/bilijar/'; const BUF = new Map();
const load = (A, f) => { let q = BUF.get(f); if (!q) { q = fetch(new URL((f.startsWith('pool/') ? POOL + f.slice(5) : MM + f) + '.mp3', import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + f); return r.arrayBuffer(); }).then((b) => A.decodeAudioData(b)).then((buf) => { const d = buf.getChannelData(0), W = Math.round(buf.sampleRate * 0.05); let s = 0, m = 1e-9; for (let i = 0; i < d.length; i++) { s += d[i] * d[i]; if (i >= W) s -= d[i - W] ** 2; if (s > m) m = s; } return { buf, rms: Math.sqrt(m / W) }; }).catch((e) => { console.warn('coin', e.message); return null; }); BUF.set(f, q); } return q; };
export function recs(snd, x, z, table) {
  const S = () => { const s = typeof snd === 'function' ? snd() : snd; return s && s.on && s.ctx() ? s : null; }, last = {};
  return {
    ahead() { const s = S(); if (s) for (const n in table) for (const f of table[n].f || []) load(s.ctx(), f); return !!s; },
    play(n, k = 1, rate = 1) { const q = table[n], s = S(); if (!s || !q || !q.f || !q.f.length) return; let i = (Math.random() * q.f.length) | 0; if (i === last[n]) i = (i + 1) % q.f.length; last[n] = i; const A = s.ctx(), t = A.currentTime; load(A, q.f[i]).then((b) => { if (!b || A.currentTime - t > 0.3) return; const o = A.createBufferSource(), g = A.createGain(); o.buffer = b.buf; o.playbackRate.value = rate * (q.rate || 1) * (0.97 + Math.random() * 0.06); g.gain.value = Math.min(6, 10 ** (q.dB / 20) / b.rms) * k; o.connect(g); g.connect(s.spot(x, z, q.near || 2)); o.start(); }); },
  };
}
