// A GAME WITH WEBRTC OF ITS OWN, over the house's server (1 Jan 2027: Midlane on the PCs; D2's Brave has no WebRTC at all). The game's file stays as its own repo gives it: in its frame it finds another RTCPeerConnection, which needs
// no network of its own (a description is only a name on the server, the two channels are one line there), and the way two pages find each other (window.midlaneOnline.services, the game's own door for it) is the server too.
// Only what the game uses: two channels agreed beforehand (negotiated), one of them quick, one sure; offer, answer, no candidates.
const rand = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
const sdpOf = (name, k) => ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', `a=ice-ufrag:${name}`, 'a=ice-pwd:house', `a=fingerprint:sha-256 ${Array(32).fill('00').join(':')}`, `a=setup:${k}`, ''].join('\r\n'), nameOf = (sdp) => (/^a=ice-ufrag:(.*)$/m.exec(sdp || '') || [])[1];

export function peerOver(W) {
  return class {
    constructor() { this.ch = []; this.L = null; this.connectionState = 'new'; this.iceGatheringState = 'complete'; this.localDescription = null; this.name = 'l-' + rand(16); this.held = null; this.shut = false; }
    createDataChannel(label) {
      const P = this, c = { label, readyState: 'connecting', binaryType: 'arraybuffer', bufferedAmountLowThreshold: 0, quick: !P.ch.length, full: 0,
        get bufferedAmount() { const f = !!P.L && P.L.congested(); if (f && c.quick && !c.full) c.full = setInterval(() => { if (P.shut || !P.L || !P.L.congested()) { clearInterval(c.full); c.full = 0; if (!P.shut && c.onbufferedamountlow) c.onbufferedamountlow({}); } }, 20); return f ? 1 : 0; },   // (1: something waits; the game keeps its newest word and sends it when told there is room)
        send(d) { if (c.readyState !== 'open' || !P.L) throw new Error('not open'); if (c.quick && typeof d === 'string') P.L.sendRt(d); else P.L.sendCtl(typeof d === 'string' ? { s: d } : { b: b64(ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(d)) }); },
        close() { P.close(); } };
      P.ch.push(c); return c;
    }
    async createOffer() { return { type: 'offer', sdp: sdpOf(this.name, 'actpass') }; }
    async createAnswer() { return { type: 'answer', sdp: sdpOf(this.name, 'active') }; }
    async setLocalDescription(d) {
      if (d.type === 'offer') { const h = await W.open(this.name, { onLink: (l) => { l.onCtl = (m) => { if (m.hi !== 1) return; if (this.L || this.shut) { l.close(); return; } l.sendCtl({ ok: 1 }); this.stand(l); }; } }); if (this.shut) h.close(); else this.held = h; }   // (the first who answers; to the others nothing ever opened)
      this.localDescription = d;
      if (d.type === 'answer') { const l = await W.dial(this.to); if (this.shut) { l.close(); return; } l.onCtl = (m) => { if (m.ok === 1 && !this.L && !this.shut) this.stand(l); }; this.try = l; l.sendCtl({ hi: 1 }); }
    }
    async setRemoteDescription(d) { if (d.type === 'offer') { this.to = nameOf(d.sdp); if (!/^l-\w+$/.test(this.to || '')) throw new Error('another way'); } }
    stand(l) {
      this.L = l; const [q, s] = this.ch, got = (c, data) => { if (c && c.onmessage && !this.shut) c.onmessage({ data }); };
      l.onCtl = (m) => got(s, m.b !== undefined ? un64(m.b) : m.s); l.onRt = (d) => got(q, d); l.onClose = () => this.end(true);
      this.connectionState = 'connected'; for (const c of this.ch) c.readyState = 'open'; setTimeout(() => { if (!this.shut) for (const c of this.ch) if (c.onopen) c.onopen({}); }, 0);
      if (this.held) { const h = this.held; this.held = null; h.close(); }
    }
    end(tell) { if (this.shut) return; this.shut = true; if (this.held) this.held.close(); const l = this.L || this.try; if (l) l.close(); this.connectionState = 'closed'; for (const c of this.ch) { clearInterval(c.full); c.readyState = 'closed'; } if (tell) for (const c of this.ch) if (c.onclose) c.onclose({}); }
    close() { this.end(false); }
  };
}
// how two pages find each other: the game gives a topic, a role (host or guest) and a name; what it says to a name comes to whoever holds it
export function serviceOver(W) {
  return ({ topic, role, name = role[0], hear, state }) => {
    const at = (n) => `m-${topic}-${n}`, out = new Map(); let h = null, shut = false;
    W.open(at(name), { onLink: (l) => { l.onCtl = (m) => { if (!shut && m && typeof m.sdp === 'string') hear({ kind: m.kind, sdp: m.sdp, sid: String(m.sid), from: String(m.from) }); }; } }).then((x) => { if (shut) x.close(); else { h = x; state(true); } }, () => { if (!shut) state(false); });
    return {
      async send(g) { const to = g.to || (role === 'host' ? 'g' : 'h'); let p = out.get(to); if (!p) { p = W.dial(at(to)); out.set(to, p); p.then((l) => { l.onClose = () => { if (out.get(to) === p) out.delete(to); }; if (shut) l.close(); }, () => out.delete(to)); } try { const l = await p; if (!shut) l.sendCtl({ kind: g.kind, sdp: g.sdp, sid: g.sid, from: name }); } catch { /* nobody there: the game says it again */ } },
      close() { shut = true; if (h) h.close(); for (const p of out.values()) p.then((l) => l.close(), () => {}); out.clear(); },
    };
  };
}
export function rtcOver(win, W) { win.RTCPeerConnection = peerOver(W); win.midlaneOnline = { ...win.midlaneOnline, services: { house: serviceOver(W) } }; }
