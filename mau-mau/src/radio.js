// THE RADIO ON THE TABLE (his 18 Dec 00:04: "there is a radion on the table and it tunes into a real serbian radio when you click it";
// 00:28: "radio has 5 buttons ... volume down/up next/last station on/off").
// This file is the radio's sound: the station list, tuning, the <audio> element, its volume, and what to do when a stream will not play.
// No three.js; the view (view/gimmicks.js) sets it from the table's radio state { on, st, vol } (engine.js RADIO: every screen has the same) and
// draws its display from `status` / `name`.
//
// Where a stream can play: a plain page (the downloadable copy on localhost: http and https streams; the friends' public page: https streams only).
// Where it can not: the claude.ai test page (its policy allows media from data: and blob: only, and fetch to nowhere): there the list fetch and the
// stream both fail and the radio shows NEMA SIGNALA. Nothing here looks at the host: it tries, and falls back when it is refused.
// Nothing is ever sent anywhere: the only requests are the directory's station search (a GET) and the streams themselves.
//
// The list: the community Radio Browser directory (CORS-enabled), Serbia, MP3/AAC, checked working, no HLS, https on an https page: first the
// stations he named (PINNED: Pink Radio), then the most listened to, up to 12, those put in stationuuid order so every screen has the same list in
// the same order (st = the place in it). Two screens that fetch
// from different mirrors, or across a change in the directory's counts, can still get slightly different lists; then a friend's radio plays a
// neighbouring station now and then.
export const MAX_STATIONS = 12;
// the directory's mirrors, tried in this order on every screen (all.api is its round-robin name; the named servers after it)
export const API_HOSTS = ['all.api.radio-browser.info', 'de2.api.radio-browser.info', 'fi1.api.radio-browser.info', 'de1.api.radio-browser.info', 'nl1.api.radio-browser.info', 'at1.api.radio-browser.info'];
export const API_PATH = '/json/stations/search?countrycode=RS&order=clickcount&reverse=true&hidebroken=true&limit=100';
// stations he named, asked for by name and put first, in this order (his 18 Dec 00:54 "what about pink radio?"): the first power-on plays the
// first of them. One that has no working stream in the directory (https on an https page) is left out quietly. Add a name here to pin another.
export const PINNED = ['Pink Radio'];
export const pinPath = (name) => '/json/stations/search?name=' + encodeURIComponent(name) + '&countrycode=RS&order=clickcount&reverse=true&hidebroken=true&limit=20';
export const NO_SIGNAL = 'NEMA SIGNALA';
export const OFF_TEXT = 'ISKLJUČEN';
export const VOLS = 6;
// the six volume steps, as a part of the radio's loudest (audio.js RADIO_LEVEL; since 18 Dec 02:30 the default step 3 sits with the cards):
// -12 dB .. 0 dB, even steps to the ear
export const VOL_K = [0.25, 0.33, 0.44, 0.58, 0.76, 1];
// an <audio> element playing on its own (a stream with no CORS: no bus, no band-pass, no compressor): its volume at the loudest step, the game's
// volume at its start (0.35) and MUZIKA 1. RADIO_LEVEL (0.85) x 0.35 x the band's 1 dB, so both ways sound alike
export const DIRECT_LEVEL = 0.265;
export const TRY_SECONDS = 9;       // a stream that has not started playing by then is "no signal"
export const STATIC_MS = 400;       // the hiss between two stations

// a station's name as the display shows it ("Pink Radio | 91.3 MHz" -> "Pink Radio")
export const shortName = (n) => String(n || '').replace(/\s+/g, ' ').trim().split(/\s+[|•]\s+/)[0].trim().slice(0, 40);
// a directory row that can play here: https only on an https page, MP3 or AAC, checked OK, no HLS
function playable(r, secure) {
  if (!r || typeof r !== 'object') return null;
  const url = String(r.url_resolved || r.url || ''), codec = String(r.codec || '').toUpperCase();
  if (!/^https?:\/\//i.test(url) || (secure && !/^https:\/\//i.test(url))) return null;
  if (!(codec.startsWith('MP3') || codec.startsWith('AAC')) || r.lastcheckok === 0 || r.lastcheckok === '0') return null;
  if (r.hls === 1 || r.hls === '1' || /\.m3u8(\?|$)/i.test(url)) return null;
  const name = shortName(r.name); if (!name) return null;
  return { id: String(r.stationuuid || url), name, url };
}
// a pinned station from a by-name answer: the most listened to that can play here whose name is that name (before any " | 91.3 MHz"),
// else one whose name starts with it; null when there is none (it is left out)
export function pickPinned(rows, name, secure = true) {
  const want = String(name).toLowerCase(), L = (Array.isArray(rows) ? rows : []).map((r) => playable(r, secure)).filter(Boolean);
  return L.find((s) => s.name.toLowerCase() === want) || L.find((s) => s.name.toLowerCase().startsWith(want)) || null;
}
// the list: the pinned ones first (in their order), then the most listened to (the answer comes in that order) up to 12 in all, one per name,
// put in stationuuid order (the same on every screen)
export function pickStations(rows, secure = true, max = MAX_STATIONS, pinned = []) {
  const seen = new Set(pinned.map((s) => s.name.toLowerCase())), ids = new Set(pinned.map((s) => s.id)), out = [];
  max -= pinned.length;
  for (const r of Array.isArray(rows) ? rows : []) {
    if (out.length >= max) break;
    const s = playable(r, secure); if (!s || ids.has(s.id)) continue;
    const key = s.name.toLowerCase(); if (seen.has(key)) continue; seen.add(key);
    out.push(s);
  }
  out.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return [...pinned, ...out];
}

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

export class Radio {
  // o: audio (createAudio object, or null), fetch (default global), makeAudio (default new Audio), secure (default: the page is https), hosts, tryMs, staticMs
  constructor(o = {}) {
    this.audio = o.audio || null; this.fetch = o.fetch || (typeof fetch === 'function' ? (...a) => fetch(...a) : null);
    this.makeAudio = o.makeAudio || (() => new Audio());
    this.secure = o.secure !== undefined ? !!o.secure : (typeof location !== 'undefined' ? location.protocol === 'https:' : true);
    this.hosts = o.hosts || API_HOSTS; this.pins = o.pins || PINNED; this.tryMs = o.tryMs || TRY_SECONDS * 1000; this.staticMs = o.staticMs ?? STATIC_MS;
    this.list = null; this.loading = null;          // the stations (null until fetched)
    this.on = false; this.st = 0; this.vol = 3;      // what the radio is set to (the same on every screen)
    this.status = 'off';                             // off | tune (hiss, fetching, connecting) | playing | none (no signal)
    this.name = OFF_TEXT; this.token = 0; this.el = null; this.src = null; this.paused = false; this.wantUrl = null; this.listen = [];
    if (this.audio && this.audio.addPauseHook) this.audio.addPauseHook((on) => this.setPaused(on));
    this._level();
  }
  get stations() { return this.list || []; }
  // how many stations the dial goes round (the whole list's length before it has loaded, so a press then still moves)
  get count() { return this.list ? this.list.length : MAX_STATIONS; }
  // the station after (d = 1) or before (d = -1) this one, round the list
  step(d) { const n = this.count; return n > 0 ? (((this.st + d) % n) + n) % n : 0; }
  onChange(fn) { this.listen.push(fn); }
  _set(status, name) {
    this.status = status; this.name = name;
    // the game's sounds step back while a station plays (his 18 Dec 02:21 "nobody wanna enjoy these stupid sounds when music is on")
    if (this.audio && this.audio.radioPlaying) { try { this.audio.radioPlaying(status === 'playing'); } catch (e) { /* none */ } }
    for (const f of this.listen) { try { f(status, name); } catch (e) { /* the page's */ } }
  }
  setStations(list) { this.list = list.map((s, i) => ({ id: s.id || 's' + i, name: s.name, url: s.url })); return this.list; }

  // fetch the directory (once; every mirror in turn); an empty list is a list too
  load() {
    if (this.list) return Promise.resolve(this.list);
    if (this.loading) return this.loading;
    this.loading = (async () => {
      let found = [];
      if (this.fetch) for (const h of this.hosts) {
        try {
          const ctl = typeof AbortController === 'function' ? new AbortController() : null, to = ctl ? setTimeout(() => ctl.abort(), 6000) : 0;
          let res; try { res = await this.fetch(`https://${h}${API_PATH}`, ctl ? { signal: ctl.signal } : undefined); } finally { if (to) clearTimeout(to); }
          if (!res || !res.ok) continue;
          const rows = await res.json(), pinned = [];
          for (const nm of this.pins) {   // (the stations he named: asked for by name on the same mirror)
            try { const r = await this.fetch(`https://${h}${pinPath(nm)}`); if (r && r.ok) { const s = pickPinned(await r.json(), nm, this.secure); if (s && !pinned.some((q) => q.id === s.id)) pinned.push(s); } } catch (e) { /* left out */ }
          }
          found = pickStations(rows, this.secure, MAX_STATIONS, pinned); if (found.length) break;
        } catch (e) { /* the next mirror */ }
      }
      this.list = found; this.loading = null; return found;
    })();
    return this.loading;
  }

  // set the radio to the table's state. Returns what changed: { power: 'on' | 'off' | null, tuned, vol }
  set(state = {}) {
    const on = !!state.on, st = clamp(Math.round(Number.isFinite(state.st) ? state.st : this.st), 0, 15), vol = clamp(Math.round(Number.isFinite(state.vol) ? state.vol : this.vol), 1, VOLS);
    const out = { power: on !== this.on ? (on ? 'on' : 'off') : null, tuned: false, vol: vol !== this.vol };
    this.vol = vol; this._level();
    if (!on) { if (this.on || this.status !== 'off') this._off(); this.on = false; this.st = st; return out; }
    const was = this.on; this.on = true;
    if (!was || st !== this.st) { this.st = st; out.tuned = true; this.tune(); }
    return out;
  }
  // (for the checks and the tools) the whole state
  get state() { return { on: this.on ? 1 : 0, st: this.st, vol: this.vol }; }

  // tune to station st: the hiss, then the list (fetched once), then the stream. Resolves when it plays, or when it gave up (status 'none').
  async tune() {
    const tok = ++this.token; this._stop();
    this._set('tune', '');
    if (this.staticMs > 0) { await new Promise((r) => setTimeout(r, this.staticMs)); if (tok !== this.token) return this.status; }
    const list = await this.load(); if (tok !== this.token) return this.status;
    if (!list.length) { this._set('none', NO_SIGNAL); return this.status; }   // (no list: the directory was refused, or this page may not fetch)
    const s = list[this.st % list.length];                                      // (a friend's list may be longer than this one: round it)
    this.wantUrl = s.url;
    const ok = await this._open(s.url, tok); if (tok !== this.token) return this.status;
    this._set(ok ? 'playing' : 'none', ok ? s.name : NO_SIGNAL); return this.status;
  }
  _off() { this.token++; this._stop(); this.wantUrl = null; this._set('off', OFF_TEXT); }
  stop() { this.on = false; this._off(); }

  // one stream: first as a CORS element (so WebAudio may filter it), then plainly
  async _open(url, tok) {
    for (const cors of [true, false]) {
      if (tok !== this.token) return false;
      const ok = await this._try(url, cors, tok); if (ok) return true;
    }
    return false;
  }
  _try(url, cors, tok) {
    return new Promise((resolve) => {
      let el; try { el = this.makeAudio(); } catch (e) { resolve(false); return; }
      let done = false, timer = 0;
      const end = (ok) => {
        if (done) return; done = true; clearTimeout(timer); if (this.cancelTry === cancel) this.cancelTry = null;
        if (ok && tok === this.token) {
          this.el = el; this._route(el, cors); this._level(); if (this.paused) { try { el.pause(); } catch (e) { /* none */ } }
          // a stream that dies later (the station drops, the network goes) ends as no signal too
          const lost = () => { if (this.el === el && tok === this.token && !this.paused && this.status === 'playing') { this._stop(); this._set('none', NO_SIGNAL); } };
          el.addEventListener('error', lost); el.addEventListener('ended', lost);
          resolve(true); return;
        }
        this._kill(el); resolve(false);
      };
      const cancel = () => end(false);
      try {
        el.preload = 'none'; if (cors) el.crossOrigin = 'anonymous';
        el.addEventListener('playing', () => end(true)); el.addEventListener('error', () => end(false));
        el.volume = 0; el.src = url;
        const p = el.play(); if (p && p.catch) p.catch(() => end(false));
      } catch (e) { end(false); return; }
      timer = setTimeout(() => end(false), this.tryMs);
      this.cancelTry = cancel;
    });
  }
  // through the audio module's radio bus (tinny, its volume, MUZIKA, held by a pause, muffled by the haze) when it can take the element; else the element plays itself
  _route(el, cors) {
    this.src = null;
    if (cors && this.audio && this.audio.radioInput) { try { this.src = this.audio.radioInput(el) || null; } catch (e) { this.src = null; } }
    this.routed = !!this.src;
  }
  get k() { return VOL_K[clamp(this.vol, 1, VOLS) - 1]; }
  // the volume: on the bus when routed (the element at full), else on the element (scaled by the game's master, mute and MUZIKA)
  _level() {
    const a = this.audio;
    if (a && a.radioVolume) { try { a.radioVolume(this.k); } catch (e) { /* none */ } }
    const el = this.el; if (!el) return;
    try {
      if (this.routed) el.volume = 1;
      else { const lv = a && a.levels ? a.levels() : null, music = lv && Number.isFinite(lv.music) ? lv.music : 1; el.volume = clamp(DIRECT_LEVEL * this.k * music * (a ? (a.muted ? 0 : a.volume / 0.35) : 1.5), 0, 1); }
    } catch (e) { /* none */ }
  }
  // called each frame by the page: the master volume, the mute or MUZIKA may have changed (a plain element follows them by hand)
  sync() { if (this.el && !this.routed) this._level(); }
  _kill(el) { if (!el) return; try { el.pause(); el.removeAttribute('src'); el.load(); } catch (e) { /* none */ } }
  _stop() {
    if (this.cancelTry) { const c = this.cancelTry; this.cancelTry = null; c(); }
    if (this.src) { try { this.src.disconnect(); } catch (e) { /* none */ } this.src = null; }
    this._kill(this.el); this.el = null; this.routed = false;
  }

  // a pause silences it (his 17:58 "pause should stop music"), and resuming brings it back live (a paused live stream would play stale audio)
  setPaused(on) {
    on = !!on; if (on === this.paused) return; this.paused = on;
    const el = this.el; if (!el) return;
    try {
      if (on) el.pause();
      else if (this.wantUrl && this.status === 'playing') { el.src = this.wantUrl; const p = el.play(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { /* none */ }
  }
  // for the checks
  get playing() { return !!this.el && !this.el.paused && this.status === 'playing'; }
}
