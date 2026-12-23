// SOMEBODY'S OWN SCREEN ON THE WALL, for whoever is in the cosy room. The browser asks him what (a tab, a window, the whole screen); the picture goes straight from him to each of them, over a line of its own beside the house's
// (the house's only carries the few words that bring the two browsers together: door.ev 'wall'). Who shares, and where on the wall: the room's state (rule.js casts). Nothing here runs on pictures drawn: he is in his game, his
// page is behind it for hours; what has to happen happens on a word that comes, or on a clock of two seconds.
//   ONE HEIGHT EACH: what he chose is a ceiling. LADDER: how many bits a height needs at 60; a line that can't carry it gets the next one down, frames before size, and is tried again after a while.
import { ICE } from '../../../../../mau-mau/src/net/transports.js';
export const CHOICES = [{ h: 720, f: 60 }, { h: 1080, f: 60 }, { h: 1080, f: 30 }, { h: 1440, f: 60 }], LADDER = [[1440, 18e6], [1080, 10e6], [720, 5e6], [540, 2.8e6], [360, 1.4e6], [240, 0.6e6]];
export const RULES = { SUM: 50e6, RELAY: [360, 30, 0.8e6], LOOK: 2000, WAIT: 8000, UP: 10, LOW: 3, PART: 3000 };   // bits a second for all who watch together; what goes through a relay (it is a free one with a month's limit); ms between two looks at the lines; ms till a viewer asks again; looks: before a line is tried higher, before it goes lower; letters in one word
const need = (h, f) => { const q = LADDER.find((l) => l[0] <= h) || LADDER.at(-1); return q[1] * (f > 30 ? 1 : 0.62); };
// WHAT ONE LINE GETS (pure, the check runs it): c the choice, src the height of what is shared, k how many screens are on the wall, n how many watch, L what is known of this line { rung, relay }. -> { h, f, b }
export function plan(c, src, k, n, L) {
  if (L.relay) return { h: Math.min(src, RULES.RELAY[0]), f: RULES.RELAY[1], b: RULES.RELAY[2] }; const top = Math.min(c.h, src) * (k > 2 ? 0.5 : k > 1 ? 0.67 : 1), each = RULES.SUM / Math.max(1, n), R = LADDER.filter((l) => l[0] <= top * 1.02 || l[0] === 240); let i = 0; while (i < R.length - 1 && need(R[i][0], c.f) > each * 1.05) i++;
  i = Math.min(R.length - 1, i + (L.rung || 0)); const h = Math.round(i ? R[i][0] : top), f = R[i][0] <= 240 ? Math.min(30, c.f) : c.f; return { h, f, b: Math.min(each, need(R[i][0], f)), last: i === R.length - 1 };
}
// one look at a line: a: what it is thought to carry, b: what it was given, lost: 0..1 of what was sent. Changes L.rung
export function judge(L, p, a, lost) { const tight = (a > 0 && a < p.b * 0.72) || lost > 0.08; if (tight) { L.good = 0; L.bad = (L.bad || 0) + 1; if (L.bad >= RULES.LOW && !p.last) { L.rung = (L.rung || 0) + 1; L.bad = 0; L.wait = Math.min(120, (L.wait || RULES.UP) * (L.tried ? 2 : 1)); L.tried = false; } } else { L.bad = 0; L.good = (L.good || 0) + 1; if (L.rung > 0 && L.good >= (L.wait || RULES.UP)) { L.rung--; L.good = 0; L.tried = true; } } return L; }
const fast = (sdp) => sdp.replace(/^(a=fmtp:\d+ .*)$/gm, (l) => (/apt=/.test(l) ? l : `${l};x-google-start-bitrate=3000`));   // (a line begins at 3 Mbit, not at 0.3: a sharp picture at once)
export class Share {
  // o: { door(), casts(): who is on the wall, act(m), here(): is he in the room, name(id), local: a page on this machine, say() }
  constructor(o) {
    this.o = o; this.mine = null; this.V = new Map(); this.W = new Map(); this.In = new Map(); this.busy = false; this.note = ''; this.q = 0; const P = new URLSearchParams(location.search); this.fake = o.local && P.has('fakescreen'); this.ice = o.local && (P.get('net') === 'bc' || P.has('sig')) ? { iceServers: [] } : ICE; const D = o.door(); this.told = (m) => { try { this.hear(m); } catch (e) { console.warn('[wall]', e); } }; D.on('wall', this.told); D.on('leave', ({ id }) => this.shed(id)); setInterval(() => this.look(), RULES.LOOK); addEventListener('pagehide', () => this.stop());
  }
  get can() { return this.fake || !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia); }
  get me() { const m = this.o.door().me; return m && m.id; }
  // --- he shares
  async start(c, take) {
    if (this.busy) return; if (!this.can) { this.note = 'w_nocast'; return; } this.busy = true; this.note = ''; let s = null;
    try { s = this.fake ? fakeScreen() : await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 60, max: 60 }, width: { max: 2560 }, height: { max: 1440 } }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, selfBrowserSurface: 'exclude', surfaceSwitching: 'include', monitorTypeSurfaces: 'include', systemAudio: 'exclude', windowAudio: 'window' }); } catch { /* he said no, or closed the question */ }
    this.busy = false; if (!s || !s.getVideoTracks().length) { this.note = 'w_nope'; return; } this.end(); const v = s.getVideoTracks()[0], a = s.getAudioTracks()[0] || null; try { v.contentHint = 'motion'; if (a) a.contentHint = 'music'; } catch { /* only a hint */ }
    const el = document.createElement('video'); el.muted = true; el.playsInline = true; el.srcObject = new MediaStream([v]); el.play().catch(() => {}); this.mine = { s, v, a, c, el, n: null, at: performance.now(), info: '' }; v.addEventListener('ended', () => this.stop()); this.o.act({ k: 'cast', ...(take ? { take: 1 } : {}) });
  }
  choose(c) { if (this.mine) { this.mine.c = c; for (const L of this.V.values()) { L.rung = 0; L.tried = false; L.wait = 0; } this.set(); } }
  get src() { const q = this.mine && this.mine.v.getSettings(); return { w: (q && q.width) || 1280, h: (q && q.height) || 720 }; }
  stop() { const m = this.mine; if (!m) return; const n = m.n; this.end(); if (n != null) this.o.act({ k: 'uncast', n }); }
  end() { const m = this.mine; if (!m) return; this.mine = null; for (const t of m.s.getTracks()) t.stop(); m.el.srcObject = null; for (const id of [...this.V.keys()]) this.shed(id); }
  shed(id) { const L = this.V.get(id); if (L) { this.V.delete(id); L.pc.close(); this.set(); } }
  async serve(id, key) { // somebody in the room asks for it: a line for him alone
    const m = this.mine; this.shed(id); const pc = new RTCPeerConnection(this.ice), L = { pc, key, rung: 0, relay: false, wait: 0, ice: [] }; this.V.set(id, L); pc.onicecandidate = (e) => { if (e.candidate) this.send(id, { k: 'ice', key, c: e.candidate.toJSON() }); }; pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && this.V.get(id) === L) this.shed(id); if (pc.connectionState === 'connected') this.look(); };
    const st = new MediaStream(), p = plan(m.c, this.src.h, this.o.casts().length, this.V.size, L); L.tx = pc.addTransceiver(m.v, { direction: 'sendonly', streams: [st], sendEncodings: [{ maxBitrate: p.b, maxFramerate: p.f, scaleResolutionDownBy: Math.max(1, this.src.h / p.h) }] }); if (m.a) pc.addTransceiver(m.a, { direction: 'sendonly', streams: [st], sendEncodings: [{ maxBitrate: 128000 }] });
    // H264 first: a graphics card makes it by itself, and his processor stays with his game
    try { const C = RTCRtpSender.getCapabilities('video').codecs, r = (q) => (/h264/i.test(q.mimeType) ? (/packetization-mode=1/.test(q.sdpFmtpLine || '') ? 0 : 1) : /vp8/i.test(q.mimeType) ? 2 : 3); L.tx.setCodecPreferences([...C].sort((a, b) => r(a) - r(b))); } catch { /* the browser's own order */ }
    const d = await pc.createOffer(); await pc.setLocalDescription(d); this.long(id, 'offer', key, d.sdp); this.set();
  }
  // every line gets what it can carry
  set() { const m = this.mine; if (!m) return; const k = Math.max(1, this.o.casts().length), src = this.src.h; for (const L of this.V.values()) { const p = L.p = plan(m.c, src, k, this.V.size, L), S = L.tx.sender, q = S.getParameters(); if (!q.encodings || !q.encodings.length) continue; const e = q.encodings[0], sc = Math.max(1, src / p.h); if (e.maxBitrate === p.b && e.maxFramerate === p.f && Math.abs((e.scaleResolutionDownBy || 1) - sc) < 0.01 && q.degradationPreference === 'maintain-framerate') continue; e.maxBitrate = p.b; e.maxFramerate = p.f; e.scaleResolutionDownBy = sc; q.degradationPreference = 'maintain-framerate'; S.setParameters(q).catch(() => {}); } }
  async look() {
    const m = this.mine; if (!m) { const c = !this.busy && this.o.casts().find((q) => q.by === this.me); if (c && this.lost !== c.n) { this.lost = c.n; this.o.act({ k: 'uncast', n: c.n }); } return; } const was = m.n; const c = this.o.casts().find((q) => q.by === this.me); if (c) m.n = c.n; else if (was != null || performance.now() - m.at > 6000) { this.end(); return; }   // (somebody took it off the wall: it stops here too)
    if (this.looking) return; this.looking = true; try { for (const [id, L] of this.V) { let pair = null, lost = 0, T = new Map(); const R = await L.pc.getStats(); R.forEach((s) => { T.set(s.id, s); if (s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded') pair = s; if (s.type === 'remote-inbound-rtp' && s.kind === 'video') lost = s.fractionLost || 0; if (s.type === 'outbound-rtp' && s.kind === 'video') { L.fps = s.framesPerSecond || 0; L.h = s.frameHeight || 0; } }); const loc = pair && T.get(pair.localCandidateId), rem = pair && T.get(pair.remoteCandidateId); L.relay = !!((loc && loc.candidateType === 'relay') || (rem && rem.candidateType === 'relay')); L.a = pair ? pair.availableOutgoingBitrate || 0 : 0; if (pair && L.p && !L.relay && performance.now() - m.at > 6000) judge(L, L.p, L.a, lost); if (!this.V.has(id)) continue; } } finally { this.looking = false; } this.set();
  }
  // --- he watches. casts: whose screens are on the wall; in the room he asks each of them for his, outside he lets go. Called on every picture
  watch(casts, here, vol) {
    const now = performance.now(), me = this.me, want = new Set(); for (const c of casts) { if (c.by === me) { if (this.mine) this.mine.n = c.n; else if (!this.busy && this.lost !== c.n) { this.lost = c.n; this.o.act({ k: 'uncast', n: c.n }); } continue; } if (!here) continue; const key = c.by + ' ' + c.n; want.add(key); let w = this.W.get(key); if (!w) { w = { by: c.by, n: c.n, key: null, pc: null, el: null, at: -1e9, tries: 0, t0: now }; this.W.set(key, w); }
      if (w.up && w.pc && w.pc.connectionState === 'connected') { w.tries = 0; } else if (now - w.at > RULES.WAIT * Math.min(4, 1 + Math.floor(w.tries / 3))) { w.at = now; w.tries++; this.let(w); w.key = me + (++this.q) + Math.random().toString(36).slice(2, 6); this.send(c.by, { k: 'want', key: w.key, n: c.n }); } if (w.el) { const v = Math.max(0, Math.min(1, vol)); if (Math.abs(w.el.volume - v) > 0.004) w.el.volume = v; if (w.el.paused && w.el.srcObject && now - (w.pl || 0) > 1000) { w.pl = now; w.el.play().catch(() => {}); } } }
    for (const [key, w] of this.W) if (!want.has(key)) { this.send(w.by, { k: 'bye', key: w.key }); this.let(w); this.W.delete(key); }
  }
  let(w) { if (w.pc) { w.pc.close(); w.pc = null; } w.up = false; if (w.el) { w.el.srcObject = null; w.el = null; } }
  // what is to be drawn for one of them: a video element with a picture in it, or null
  see(c) { const el = c.by === this.me ? this.mine && this.mine.el : (this.W.get(c.by + ' ' + c.n) || {}).el; return el && el.readyState >= 2 && el.videoWidth ? el : null; }
  sounds(c) { const w = this.W.get(c.by + ' ' + c.n); return !!(w && w.el && w.up && w.el.srcObject && w.el.srcObject.getAudioTracks().length); }
  stuck(c) { const w = this.W.get(c.by + ' ' + c.n); return !!w && !w.up && w.tries > 2; }
  // --- the words between two browsers, over the house's line
  send(to, m) { this.o.door().ev('wall', { to, ...m }); }
  long(to, k, key, s) { const n = Math.ceil(s.length / RULES.PART); for (let i = 0; i < n; i++) this.send(to, { k, key, i, of: n, s: s.slice(i * RULES.PART, (i + 1) * RULES.PART) }); }
  whole(m) { const id = m.id + m.key + m.k, q = this.In.get(id) || { L: [], got: 0 }; if (q.L[m.i] == null) { q.L[m.i] = String(m.s); q.got++; } if (!(m.of > 0 && m.of < 20)) return null; if (q.got < m.of) { this.In.set(id, q); if (this.In.size > 24) this.In.delete(this.In.keys().next().value); return null; } this.In.delete(id); return q.L.join(''); }
  hear(m) {
    if (!m || m.to !== this.me) return; const L = this.V.get(m.id), w = [...this.W.values()].find((q) => q.key === m.key && q.by === m.id);
    if (m.k === 'want') { if (this.mine && (this.mine.n == null || m.n === this.mine.n)) this.serve(m.id, m.key).catch((e) => console.warn('[wall] line', e)); }
    else if (m.k === 'bye') { if (L && L.key === m.key) this.shed(m.id); }
    else if (m.k === 'answer') { const s = L && L.key === m.key && this.whole(m); if (s) L.pc.setRemoteDescription({ type: 'answer', sdp: fast(s) }).then(() => { L.ok = true; for (const c of L.ice.splice(0)) L.pc.addIceCandidate(c).catch(() => {}); this.set(); }, (e) => console.warn('[wall] answer', e)); }
    else if (m.k === 'offer') { const s = w && this.whole(m); if (s) this.take(w, s).catch((e) => console.warn('[wall] offer', e)); }
    else if (m.k === 'ice') { if (L && L.key === m.key) { if (L.ok) L.pc.addIceCandidate(m.c).catch(() => {}); else L.ice.push(m.c); } else if (w) { if (w.ok && w.pc) w.pc.addIceCandidate(m.c).catch(() => {}); else (w.ice = w.ice || []).push(m.c); } }
  }
  async take(w, sdp) {
    const key = w.key, pc = w.pc = new RTCPeerConnection(this.ice), el = w.el = document.createElement('video'); w.ok = false; el.playsInline = true; el.autoplay = true; const st = new MediaStream(); pc.ontrack = (e) => { st.addTrack(e.track); el.srcObject = st; el.play().catch(() => { /* the browser wants a click first */ }); }; pc.onicecandidate = (e) => { if (e.candidate) this.send(w.by, { k: 'ice', key, c: e.candidate.toJSON() }); }; pc.onconnectionstatechange = () => { const s = pc.connectionState; if (w.pc !== pc) return; w.up = s === 'connected'; if (s === 'failed') w.at = -1e9; if (s === 'disconnected') w.at = performance.now(); };
    await pc.setRemoteDescription({ type: 'offer', sdp }); w.ok = true; for (const c of (w.ice || []).splice(0)) pc.addIceCandidate(c).catch(() => {}); const a = await pc.createAnswer(); await pc.setLocalDescription(a); if (w.key === key) this.long(w.by, 'answer', key, a.sdp);
  }
  // what he who shares is told: how many watch, at what size it goes, and to whom it goes badly
  state() { const m = this.mine; if (!m) return null; let low = null, relay = null, fps = 0; for (const [id, L] of this.V) { if (L.relay) relay = id; else if (L.rung > 0 && L.p && (!low || L.p.h < low)) low = L.p.h; fps = Math.max(fps, L.fps || 0); } return { n: [...this.V.values()].filter((L) => L.pc.connectionState === 'connected').length, low, relay, fps, h: this.src.h, sound: !!m.a, c: m.c }; }
}
// tests: a made-up screen with a clock in it (a page on this machine, ?fakescreen)
function fakeScreen() { const c = document.createElement('canvas'), P = new URLSearchParams(location.search), [w, h] = (P.get('fakescreen') || '1280x720').split('x').map(Number); c.width = w || 1280; c.height = h || 720; const x = c.getContext('2d'), hue = Math.floor(Math.random() * 360); let n = 0; const draw = () => { const W = c.width, H = c.height, t = performance.now() / 1000; x.fillStyle = `hsl(${hue},45%,22%)`; x.fillRect(0, 0, W, H); for (let i = 0; i < 14; i++) { x.fillStyle = `hsl(${hue + i * 24},80%,58%)`; x.fillRect((i * W / 9 + t * 160) % (W + 120) - 120, H * 0.62 + 60 * Math.sin(i + t), 90, 90); } x.strokeStyle = '#fff'; x.lineWidth = 8; x.strokeRect(4, 4, W - 8, H - 8); x.fillStyle = '#fff'; x.font = `900 ${H * 0.2}px Arial`; x.textAlign = 'center'; x.fillText(new Date().toISOString().slice(14, 23), W / 2, H * 0.4); x.font = `700 ${H * 0.06}px Arial`; x.fillText('frame ' + n++, W / 2, H * 0.52); }; draw(); setInterval(draw, 1000 / 30); const s = c.captureStream(30); try { const A = new AudioContext(), o = A.createOscillator(), g = A.createGain(), d = A.createMediaStreamDestination(); g.gain.value = 0.05; o.connect(g); g.connect(d); o.start(); s.addTrack(d.stream.getAudioTracks()[0]); } catch { /* no sound */ } return s; }
