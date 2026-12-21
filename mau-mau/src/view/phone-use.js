// THE PHONE YOU ACTUALLY USE (the phone round, 21 Dec; his 20 Dec 14:30 "phones ... you can access some apps ... type with your finger while you hold
// it"; 14:41 "we can easily circumvent that by having keys do different things when you access the phone ... My biggest concern is making it fun for
// people when they play multiplayer"; 19 Dec 00:02 "put it so other people can use other peoples phones"). Methods of things.js's Things (installed
// by Object.assign, as thing-uses.js), so the three phones are things like the beers, and this is what a phone does beyond being carried:
//   - (fixes3, his 21 Dec 18:17 "this animation is awful. lets just skip it. when you hold left click phone goes to you like pic 2 so you dont have to
//     hold left and right button") his left button held on one brings it straight up in front of him, its screen to him (gimmicks.js SETUPS.carry's
//     `pu`, at once, held by its lower part: grips.js phoneUp); let go and it goes back where he took it from (it slides home). While it is up the
//     mouse no longer moves his hand, every key is the phone's (main.js asks phoneKey first; Esc puts it back first), his thumb taps the glass as he
//     types (the grip's 'tap' pose, grips.js fitTap). He never throws a phone (his 18:18-18:19). The cards do not wait.
//   - (fixes3, his 18:15 "bring back random message how it has been but save this shit as an option ... if you can have the option to click to show
//     these 3 things also") up, a lit phone shows one of the old canned messages (gimmicks.js MESSAGES, picked at random each time, on the old
//     screen, phone-screen.js), the texts that reached it above it; his right click flips to the three apps and back (Backspace on the apps' home
//     too). The apps' code stays: they come back into the default view later (his "when we add more shit later").
//   - the apps (phone-apps.js): PORUKE, a text to anyone at the table ('text': the host sends it to the lit phone nearest the receiver, it buzzes,
//     creeps over the cloth and lights up with it on every screen); KAMERA, a photo from his eyes (a small render of his view, his own page only;
//     in SOBA, R puts it in the frame's list, main.js onPhoto) and the flash everyone sees ('snap'); ZMIJA, the snake (best in browser storage).
//   - everyone else's: his hand brings it up to his face (fun-acts.js PhoneUp, hunched over the snake), his thumb tapping while he types or plays
//     (the 'up' act's typing, never the letters), its screen a glow of the app, not what is on it; the flash; the buzz and the text arriving.
//   - the switched-off phone: a quick click still wakes it with its battery alert (his 18 Dec 00:03); held up, it shows only that.
import * as THREE from 'three';
import { phoneUI, phoneKey, phoneStep, paintUI, paintRest, paintGlow, SNAKE, textOf } from './phone-apps.js';
import { paintPhone, paintMsgs } from './phone-screen.js';
import { PHONE_KIND, phoneFace } from './thing-looks.js';
import { MESSAGES, msgText } from './gimmicks.js';
// a white soft dot (table-set.js softTex is black: it only gives alpha to its own shaders, so an additive sprite of it shows nothing)
let DOT = null;
// a ring (a phone ringing: the light round it reads from across the table, the text off)
let RING = null;
const ringTex = () => { if (RING) return RING; const n = 64, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), al = Math.max(0, 1 - Math.abs(r - 0.78) / 0.14) ** 1.5 + 0.35 * Math.max(0, 1 - r) ** 2, i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.min(1, al)); } RING = new THREE.DataTexture(d, n, n); RING.needsUpdate = true; return RING; };
const softTex = () => { if (DOT) return DOT; const n = 32, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), al = Math.max(0, 1 - r) ** 2, i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * al); } DOT = new THREE.DataTexture(d, n, n); DOT.needsUpdate = true; return DOT; };
import { GRIPS } from './grips.js';
import { PROP_ACTS } from './acts.js';
import { CLOTH_Y } from '../things/table.js';

const V = THREE.Vector3;
// a text in pops up on the phone it reached for POP s; the photo's size; how long his thumb stays on the glass at a tap; how fast the phone comes up
export const PHONE_T = { POP: 6, PHOTO: [256, 192], TAP: 0.18, UP: 0.32, DOWN: 0.24, BLINK: 0.5, TAPS: 7 };
// each lit phone's canned lines (his own, 17 Dec 22:00: "lerdi: kakva je dzeja? :)", "ortak: jel imas 10 soma do utorka?? gori mi", "murija: znamo
// de si", "mama: GDE SI UMIREM OD BRIGE"): the first in its PORUKE, before the texts it receives (gimmicks.js MESSAGES keeps the words, both languages)
const CANNED = { phone: [1, 3], phoneB: [7, 8] };
const _a = new V(), _b = new V();
const store = () => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } };

export const phoneMethods = {
  // ---------------------------------------------------------------------------------------------- per phone
  phInit(T) {
    const kind = PHONE_KIND[T.id] || 'lit';
    T.e.screen = phoneFace(T.e.group, kind);
    T.ph = { kind, lit: kind !== 'off', box: [], pop: null, up: null, typ: false, key: '', act: null, glow: null };
  },
  phCanned(id) { return (CANNED[id] || []).map((i) => { const m = MESSAGES[i]; return Object.assign([m[0], m[1], m[2]], { text: this.phMsgText(m) }); }); },
  phMsgText(m) { return msgText(m); },
  phNames() { const v = this.v, S = v.snap && v.snap.seats; return S ? S.map((s) => s.name) : (v.actors || []).map((a, i) => (a ? a.name || 'P' + (i + 1) : 'P' + (i + 1))); },
  // ---------------------------------------------------------------------------------------------- his own
  phoneUp() { const M = this.mine; return !!(M && M.up); },
  phMine() { const M = this.mine; return M && this.list[M.id] && this.list[M.id].kind === 'phone' ? M : null; },
  // his right button while he holds a phone: up, or down (true: it was the phone's)
  // (fixes3) while it is up his right button flips between the message and the three apps; a phone in his hand not up (a take not yet answered) comes up
  phToggle() { const M = this.phMine(); if (!M || M.state === 'throwing') return !!M; if (M.up) this.phFlip(); else this.phRaise(); return true; },
  // the message <-> the apps (the table hears 'home' for the message: everyone else sees a phone's glow, never what is on it)
  phFlip() {
    const M = this.phMine(), ui = this.ui, v = this.v; if (!M || !M.up || !ui || !ui.lit) return;
    ui.msg = !ui.msg; ui.dirty = true; ui.note = null;
    if (ui.typing) ui.typing = false;
    ui.app = 'home'; ui.snake = null; ui.sel = 0;
    v.onIntent({ type: 'thing', act: 'up', id: M.id, on: true, app: 'home', typing: false });
    this.sfx('gl_tick', { gain: 0.3, pitch: 1.8 }); this.log.push({ T: v.T, mine: ui.msg ? 'phoneMsg' : 'phoneApps', id: M.id });
  },
  phRaise() {
    const M = this.phMine(), v = this.v; if (!M || M.up) return;
    const T = this.list[M.id], st = store(); let best = 0; try { best = +(st && st.getItem(SNAKE.KEY)) || 0; } catch { /* none */ }
    M.up = true; M.pu = 1; M.tapAt = -9;   // (fixes3: up at once, his "lets just skip it")
    { const P = this.gm && this.gm.cur; if (P && P.g === 'carry' && P.e === M.e) P.pu = 1; }   // (no frame of it lying in his palm)
    this.ui = phoneUI({ id: M.id, lit: T.ph.lit, names: this.phNames(), you: v.you, best });
    this.ui.msg = T.ph.lit; this.ui.canned = Math.floor(Math.random() * MESSAGES.length); this.ui.upAt = v.T;   // (fixes3: the message first, one of the old canned ones at random)
    this.ui.alert = T.ph.kind === 'alert';
    if (this.phPhoto) this.ui.photo = this.phPhoto;
    if (this.ui.to < 0 || !this.ui.contacts.includes(this.ui.to)) this.ui.to = this.ui.contacts[0] ?? -1;
    if (this.phLastTo >= 0 && this.ui.contacts.includes(this.phLastTo)) this.ui.to = this.phLastTo;
    v.onIntent({ type: 'thing', act: 'up', id: M.id, on: true, app: 'home' });
    this.sfx('gl_tick', { gain: 0.4, pitch: 1.6 }); this.log.push({ T: v.T, mine: 'phoneUp', id: M.id });
    if (!T.ph.lit && this.gm && this.gm.deadPhone) this.gm.deadPhone(T.e);   // (the switched-off phone: only its alert)
  },
  // down (fixes3): back where he took it from (it slides home from his hand: things.js drop); put false: only lowered (the checks)
  phLower(put = true) {
    const M = this.phMine(), v = this.v; if (!M || !M.up) return;
    M.up = false; M.pu = 0; const ui = this.ui; this.ui = null;
    if (ui) this.phLastTo = ui.to;
    v.onIntent({ type: 'thing', act: 'up', id: M.id, on: false });
    this.log.push({ T: v.T, mine: 'phoneDown', id: M.id, put: !!put });
    if (put) { const f = M.from; if (f) this.putEven([f[0], CLOTH_Y, f[1]], 'phone'); else this.putAt(this.homeScreen(M.id), 'phone'); }
  },
  // the switched-off phone clicked (lifted and let go at once): it wakes with its battery alert on every screen (the gimmick 'dead', as before)
  phDead(id) { const T = this.list[id]; if (!T || !this.gm) return; this.gm.deadPhone(T.e); this.v.onIntent({ type: 'prop', g: 'dead', id, target: -1, v: 0 }); this.log.push({ T: this.v.T, mine: 'dead', id }); },
  // a left click anywhere while it is up: down, and put down in front of him (nothing else: his hand is busy)
  phLeftClick() { if (!this.phoneUp()) return false; this.press = null; this.phLower(true); return true; },
  // the cloth in front of him, a little to his right: where a phone he lowers is set down
  phFront() {
    const cam = this.v.camera.position, L = Math.hypot(cam.x, cam.z) || 1, ux = cam.x / L, uz = cam.z / L, r = this.TR - 0.17;
    return new V(ux * r - uz * 0.13, CLOTH_Y, uz * r + ux * 0.13);
  },
  // a key while it is up (main.js): true when the phone took it (every key does, while it is up)
  phKey(e) {
    const M = this.phMine(), ui = this.ui, v = this.v; if (!M || !M.up || !ui) return false;
    if (e.repeat && !/^(Arrow|Backspace)/.test(e.key)) return true;
    if (ui.msg) return true;   // (fixes3: the message: the keys do nothing but stay the phone's)
    if (ui.app === 'home' && e.key === 'Backspace' && ui.lit) { this.phFlip(); return true; }   // (the apps' home: back to the message)
    this.phEffects(phoneKey(ui, e.key, v.T));
    return true;
  },
  phEffects(L) {
    const M = this.phMine(), ui = this.ui, v = this.v; if (!M || !ui) return;
    for (const f of L) {
      if (f.type === 'app' || f.type === 'typing') v.onIntent({ type: 'thing', act: 'up', id: M.id, on: true, app: ui.app, typing: ui.typing });
      else if (f.type === 'send') { v.onIntent({ type: 'thing', act: 'text', id: M.id, to: f.to, body: f.body }); this.phLastTo = f.to; this.sfx('gl_whoosh', { gain: 0.25, pitch: 2.2 }); this.log.push({ T: v.T, mine: 'text', id: M.id, to: f.to, body: f.body }); }
      else if (f.type === 'snap') { const p = this.phSnap(); if (p) { ui.photo = this.phPhoto = p; } v.onIntent({ type: 'thing', act: 'snap', id: M.id }); this.log.push({ T: v.T, mine: 'snap', id: M.id, photo: !!p }); }
      else if (f.type === 'frame') { const ok = this.phFrame(); ui.note = { t: v.T, w: ok ? 'U RAMU JE' : 'RAM JE U SOBI' }; }
      else if (f.type === 'tap') { M.tapAt = v.T; this.sfx('gl_tick', { gain: 0.16, pitch: 2.4 }); }
      else if (f.type === 'no') this.sfx('gl_tick', { gain: 0.3, pitch: 0.6 });
      else if (f.type === 'eat') this.sfx('gl_tick', { gain: 0.35, pitch: 1.9 });
      else if (f.type === 'dead') this.sfx('gl_clunk', { gain: 0.3, pitch: 0.6 });
      else if (f.type === 'best') { try { const st = store(); if (st) st.setItem(SNAKE.KEY, String(f.best)); } catch { /* full */ } }
    }
  },
  // the photo: his view, once, into a small target, read back (the page's drawing buffer is never kept); a canvas, or null headless
  phSnap() {
    const v = this.v, R = v.renderer; if (!R || !v.scene || !v.camera || typeof document === 'undefined') return null;
    const [W, H] = PHONE_T.PHOTO;
    try {
      const rt = this._rt || (this._rt = new THREE.WebGLRenderTarget(W, H)); rt.texture.colorSpace = THREE.SRGBColorSpace;
      const cam = v.camera, a0 = cam.aspect; cam.aspect = W / H; cam.updateProjectionMatrix();
      const prev = R.getRenderTarget(); R.setRenderTarget(rt); R.clear(); R.render(v.scene, cam); R.setRenderTarget(prev);
      cam.aspect = a0; cam.updateProjectionMatrix();
      const px = new Uint8Array(W * H * 4); R.readRenderTargetPixels(rt, 0, 0, W, H, px);
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), img = x.createImageData(W, H);
      for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);   // (the target's rows go up)
      x.putImageData(img, 0, 0); return c;
    } catch (err) { if (typeof console !== 'undefined') console.warn('photo', err); return null; }
  },
  // the photo into the frame's list (in SOBA; main.js onPhoto keeps it as one of his pictures): true when it went
  phFrame() {
    const v = this.v, p = this.phPhoto; if (!p || v.placeId !== 'soba' || !v.onPhoto) return false;
    let url = null; for (const q of [0.85, 0.7, 0.55]) { try { url = p.toDataURL('image/jpeg', q); } catch { url = null; } if (url && url.length < 120000) break; }
    return !!(url && v.onPhoto(url));
  },
  // ---------------------------------------------------------------------------------------------- the table's word
  phEvent(ev, T, mine) {
    const v = this.v;
    if (ev.act === 'up') { if (!mine) this.phRemoteUp(T, ev.by, !!ev.on, ev.app, !!ev.typing); return true; }
    if (ev.act === 'text') { this.phText(T, ev); return true; }
    if (ev.act === 'snap') { this.phFlash(T, ev.by, mine); return true; }
    if (ev.act === 'take' || ev.act === 'put' || ev.act === 'throw' || ev.act === 'knock') { if (T.ph.up) this.phRemoteUp(T, T.ph.upBy ?? ev.by, false); if (mine && ev.act !== 'take' && this.mine && this.mine.id === T.id && this.mine.up) { this.mine.up = false; this.ui = null; } }
    void v; return false;
  },
  phSnapApply(T, st) {
    if (!T.ph) return;
    if (Array.isArray(st.box)) { const was = T.ph.box.length ? T.ph.box[T.ph.box.length - 1].k : 0; T.ph.box = st.box.map((m) => ({ ...m })); const k = T.ph.box.length ? T.ph.box[T.ph.box.length - 1].k : 0; if (k !== was) T.ph.key = ''; }
    if (T.by >= 0 && T.by !== this.v.you) { const up = st.up || null; if (up !== T.ph.up || !!st.typ !== T.ph.typ) this.phRemoteUp(T, T.by, !!up, up, !!st.typ); }
    else if (T.ph.up && T.by !== this.v.you) this.phRemoteUp(T, T.ph.upBy ?? -1, false);
  },
  // somebody else's phone up (or down): his hand to his face, hunched for the snake; his thumb tapping while he types
  phRemoteUp(T, by, on, app = 'home', typing = false) {
    const v = this.v, P = T.ph; P.up = on ? app || 'home' : null; P.typ = !!(on && typing); P.upBy = on ? by : -1; P.key = '';
    const a = by >= 0 && by !== v.you ? v.actors[by] : null;
    if (!on) { const act = P.act; P.act = null; if (act && act.stop) act.stop(); return; }
    if (!a || !PROP_ACTS.phoneUp) return;
    if (P.act && !P.act.ended && a.act === P.act) { P.act.app = P.up; return; }
    const act = PROP_ACTS.phoneUp.make(a, { app: P.up, gesture: !!a.human, seed: (v.T * 1000) | 0 }); a.act = act; act.pri = 2.5; P.act = act;
    this.log.push({ T: v.T, ev: 'phoneUp', id: T.id, by, app: P.up });
  },
  // a text reached this phone (every screen): into its inbox, it buzzes (the host's physics walks it over the cloth) and lights up with it
  phText(T, ev) {
    const v = this.v, P = T.ph, m = { from: ev.from ?? ev.by, to: ev.to, body: ev.body, k: ev.k };
    if (!P.box.some((x) => x.k === m.k)) { P.box.push(m); while (P.box.length > 5) P.box.shift(); }
    P.pop = { m, t0: v.T }; P.key = '';
    const pan = this.panOf(T.by >= 0 ? T.by : ev.to);
    this.sfx('gl_buzz', { gain: 0.75, pan }); if (this.gm) { this.gm.later(0.42, () => this.sfx('gl_buzz', { gain: 0.6, pan })); this.gm.later(0.7, () => this.sfx('gl_ping', { gain: 0.45, pan })); }
    if (this.ui && this.mine && this.mine.id === T.id) { this.ui.dirty = true; this.ui.newMsg = { t: v.T, m }; }   // (his own phone up: the text's banner over whatever app is open)
    // the one it is for looks at it (a bot, a friend's character); the sender grins at him
    const a = ev.to !== v.you ? v.actors[ev.to] : null, s = (ev.from ?? ev.by) !== v.you ? v.actors[ev.from ?? ev.by] : null;
    try { if (a && (!a.act || a.act.ended || (a.act.pri || 0) < 1)) { const p = T.e.group.getWorldPosition(new V()); a.look('point', -1, 1.4, 0.15, p); } if (s && s !== a && (!s.act || s.act.ended || (s.act.pri || 0) < 1)) this.gm.later(0.6, () => s.look('seat', ev.to, 1.2, 0.1)); } catch { /* no look */ }
    this.log.push({ T: v.T, ev: 'text', id: T.id, from: m.from, to: m.to, k: m.k });
  },
  // a photo taken (every screen): a white flash from that phone, the shutter
  phFlash(T, by, mine) {
    const v = this.v; let p;
    if (mine && this.gm && this.gm.cur && this.gm.cur.e === T.e && this.gm.cur.mini) { const w = this.heldWorld(this.gm.cur, {}); p = new V(w.x, w.y + 0.04, w.z); }
    else p = T.e.group.getWorldPosition(new V()).add(_a.set(0, 0.03, 0));
    const f = this._phFlash || (this._phFlash = (() => { if (!v.scene) return null; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false, fog: false })); sp.renderOrder = 30; sp.visible = false; v.scene.add(sp); return sp; })());
    if (f) { f.position.copy(p); f.visible = true; f.t = 0; f.mine = !!mine; }
    this.sfx('gl_shutter', { gain: 0.8, pan: this.panOf(by) });
    if (!mine) { const a = v.actors[by]; void a; }
    this.log.push({ T: v.T, ev: 'snap', id: T.id, by, mine: !!mine });
  },
  // ---------------------------------------------------------------------------------------------- every frame
  stepPhones(dt) {
    const v = this.v, M = this.phMine();
    if (M) {
      M.pu = M.up ? Math.min(1, (M.pu || 0) + dt / PHONE_T.UP) : Math.max(0, (M.pu || 0) - dt / PHONE_T.DOWN);
      const P = this.gm && this.gm.cur && this.gm.cur.g === 'carry' && this.gm.cur.e === M.e ? this.gm.cur : null;
      if (P) { P.pu = M.pu; P.tap = M.up && v.T - (M.tapAt ?? -9) < PHONE_T.TAP; P.typing = !!(M.up && this.ui && this.ui.typing); P.msg = !!(M.up && this.ui && (this.ui.msg || !this.ui.lit)); }
      if (M.up && this.ui) { this.phEffects(phoneStep(this.ui, dt, v.T)); if (this.ui.typing && this.ui.app === 'zmija' && v.T - (M.tapAt ?? -9) > 0.22) M.tapAt = v.T; }   // (the snake: his thumb going all the time)
    }
    if (this._phFlash && this._phFlash.visible) { const f = this._phFlash; f.t += dt; const k = Math.max(0, 1 - f.t / 0.22); f.material.opacity = k; f.scale.setScalar(0.25 + 0.9 * (1 - k) + (f.mine ? 0 : 0.4)); if (k <= 0) f.visible = false; }
    for (const id in this.list) { const T = this.list[id]; if (T.ph) { this.phPaint(T); this.phBuzzGlow(T); } }
  },
  // a phone a text just reached: a light round it that throbs while it buzzes and pulses slowly while the text is new (it has to read from across the
  // table with the text off: the phone is a few fingers wide over there)
  phBuzzGlow(T) {
    const v = this.v, P = T.ph, pop = P.pop && v.T - P.pop.t0 < PHONE_T.POP ? P.pop : null;
    if (!pop && !P.bglow) return;
    if (!P.bglow) { if (!v.scene) return; P.bglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex(), color: 0xd8f2ff, transparent: true, depthWrite: false, toneMapped: false, fog: false, opacity: 0 })); P.bglow.renderOrder = 7; v.scene.add(P.bglow); }
    const g = P.bglow; g.visible = !!pop && !(this.mine && this.mine.id === T.id && this.mine.up); if (!g.visible) return;
    const t = v.T - pop.t0, buzz = t < 1.15 ? 0.6 + 0.4 * Math.abs(Math.sin(t * 38)) : 0, slow = 0.35 + 0.25 * Math.sin(t * 4), k = Math.max(buzz, slow) * Math.min(1, (PHONE_T.POP - t) / 0.6);
    T.e.group.getWorldPosition(g.position); g.position.y += 0.045;
    const d = Math.max(0.6, v.camera.position.distanceTo(g.position)), grow = t < 1.15 ? (t * 2.6) % 1 : (t * 0.8) % 1; g.scale.setScalar(0.11 * d * (0.6 + 0.9 * grow)); g.material.opacity = Math.min(1, 1.4 * k) * (1 - 0.6 * grow);   // (rings going out from it: fast while it buzzes, slow while the text is new)
  },
  // the screen this phone shows now (painted only when what it shows changed)
  phPaint(T) {
    const v = this.v, P = T.ph, sc = T.e.screen; if (!sc || !sc.canvas) return;
    if (!P.lit) { // the switched-off phone: dark, its alert up in his hand (gimmicks.js deadPhone blinks it on a click)
      const mineUp = this.mine && this.mine.id === T.id && this.mine.up, key = mineUp ? 'battery' : 'off';
      if (sc.busy && !mineUp) return;
      if (key !== P.key) { P.key = key; paintPhone(sc.canvas.getContext('2d'), sc.canvas.width, sc.canvas.height, null, 0, key); sc.tex.needsUpdate = true; }
      return;
    }
    const x = sc.canvas.getContext('2d'), W = sc.canvas.width, H = sc.canvas.height;
    if (this.mine && this.mine.id === T.id && this.mine.up && this.ui && this.ui.msg) {   // (fixes3: the old screen with a canned message, the texts in above it)
      const ui = this.ui, t = v.T - (ui.upAt ?? v.T), key = 'msg:' + ui.canned + ':' + P.box.length + ':' + (t < 0.4 ? Math.floor(t * 30) : 'p');
      if (ui.dirty || key !== P.key) { P.key = key; ui.dirty = false; const m = MESSAGES[ui.canned % MESSAGES.length]; paintMsgs(x, W, H, { who: m[0], text: msgText(m), color: m[2] }, P.box.slice(-2).reverse().map((b) => ({ who: (this.phNames()[b.from] || '?').toUpperCase(), text: textOf(b.body), color: '#2a6ad8' })), t); sc.tex.needsUpdate = true; }
      return;
    }
    if (this.mine && this.mine.id === T.id && this.mine.up && this.ui) {
      const ui = this.ui, blink = Math.floor(v.T / PHONE_T.BLINK), key = 'ui:' + blink;
      const banner = ui.newMsg && v.T - ui.newMsg.t < 3.4;
      if (ui.dirty || ((ui.app === 'poruke' || banner) && key !== P.key) || (ui.app === 'kamera' && v.T - ui.snapAt < 0.4)) { P.key = key; ui.dirty = false; paintUI(x, W, H, ui, { box: P.box, canned: this.phCanned(T.id), photo: this.phPhoto, soba: v.placeId === 'soba', now: v.T, alert: P.kind === 'alert', banner: banner && ui.app !== 'poruke' ? ui.newMsg.m : null, names: this.phNames() }); sc.tex.needsUpdate = true; }
      return;
    }
    if (P.up && T.by >= 0 && T.by !== v.you) { const key = 'glow:' + P.up; if (key !== P.key) { P.key = key; paintGlow(x, W, H, P.up); sc.tex.needsUpdate = true; } return; }
    const pop = P.pop && v.T - P.pop.t0 < PHONE_T.POP ? P.pop : null, pt = pop ? v.T - pop.t0 : 0;
    if (P.kind === 'alert' && !P.box.length && !pop) { // (the alert phone with nothing in: its BUKIRAJ TURU card, three quick blinks once a minute, as before)
      const q = (v.T + 7) % 60, on = q < 1.2 && (q % 0.4) < 0.2, key = 'alert:' + on;
      if (key !== P.key) { P.key = key; paintPhone(x, W, H, null, on ? 1 : 0, 'alert'); sc.tex.needsUpdate = true; }
      return;
    }
    const key = 'rest:' + P.box.length + ':' + (P.box.length ? P.box[P.box.length - 1].k : 0) + ':' + (pop ? (pt < 0.4 ? 'p' + Math.floor(pt * 30) : 'p') : '');
    if (key !== P.key) { P.key = key; paintRest(x, W, H, { box: P.box, canned: this.phCanned(T.id), names: this.phNames(), pop: pop ? { m: pop.m, t: pt } : null, alert: P.kind === 'alert' }); sc.tex.needsUpdate = true; }
  },
  // the pose of a remote holder's hand on a phone this frame: the grip; while it is up his thumb resting beside the screen, tapping while he types
  phShape(T, G) {
    const P = T.ph; if (!P || !P.up || !G.tapPose) return G.pose;
    if (!P.typ) return G.restPose;
    return Math.floor(this.v.T * PHONE_T.TAPS + (T.by || 0) * 0.37) % 2 ? G.tapPose : G.restPose;
  },
  // the screen's light on the face of whoever holds one up (from across the table its face is not seen: its glow is)
  phGlows(dt) {
    for (const id in this.list) {
      const T = this.list[id], P = T.ph; if (!P) continue;
      const a = P.up && T.by >= 0 && T.by !== this.v.you ? this.v.actors[T.by] : null, k = a ? 1 : 0;
      P.glowK = (P.glowK || 0) + (k - (P.glowK || 0)) * Math.min(1, dt * 6);
      if (!P.glow && P.glowK > 0.02 && this.v.scene) { P.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: P.up === 'zmija' ? 0x7aff9a : 0xa8c8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, opacity: 0 })); P.glow.renderOrder = 7; this.v.scene.add(P.glow); }
      if (!P.glow) continue;
      P.glow.visible = P.glowK > 0.02; if (!P.glow.visible) continue;
      const hold = a || this.v.actors[P.upBy]; if (!hold) { P.glow.visible = false; continue; }
      P.glow.material.color.set(P.up === 'zmija' ? 0x7aff9a : 0xa8c8ff);
      P.glow.position.copy(T.e.group.position).lerp(hold.k.hc, 0.55); P.glow.scale.setScalar(0.32); P.glow.material.opacity = 0.7 * P.glowK;
    }
  },
  // (the checks) what this screen has of a phone now
  phoneState(id) { const T = this.list[id]; if (!T || !T.ph) return null; return { by: T.by, up: T.ph.up, typ: T.ph.typ, box: T.ph.box.length, pop: !!(T.ph.pop && this.v.T - T.ph.pop.t0 < PHONE_T.POP), mine: !!(this.mine && this.mine.id === id), mineUp: !!(this.mine && this.mine.id === id && this.mine.up), app: this.ui && this.mine && this.mine.id === id ? (this.ui.msg ? 'msg' : this.ui.app) : null, act: !!(T.ph.act && !T.ph.act.ended) }; },
  phDispose() { for (const id in this.list) { const P = this.list[id].ph; if (P && P.glow) { P.glow.removeFromParent(); P.glow.material.dispose(); P.glow = null; } if (P && P.bglow) { P.bglow.removeFromParent(); P.bglow.material.dispose(); P.bglow = null; } } if (this._phFlash) { this._phFlash.removeFromParent(); this._phFlash = null; } if (this._rt) { this._rt.dispose(); this._rt = null; } },
};
export { GRIPS };
