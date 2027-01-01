// THE SHINE KIT, everything a player does on the machine itself with the mouse: a big button (or a lever), less and more. A win needs no hand: it is his at once, and when its show is over some coins jump out of the tray to him. No bar on the screen.
//   const H = makeHands(ctx, { spin: { at, size: [w, h, d], rx, push: [x, y, z], id: 1 }, less: {...}, more: {...} }, { coins, tray: [x, y, z, flat], mouth: where they come out if that isn't the tray, wide, onPaid(n, to) });   (onPaid: something else than coins out of the tray)
//   shineMat(renderer, { buttons: H.uniforms })  ... piece(shape, colour, 'button', x, y, z, rx, 0, 0, id): that piece moves and lights up with its button;  text.js: { off: H.off('spin') } the word on it goes along
//   H.bet, H.money: what its display says (money: what he has in his pocket, without a win still being shown); H.saw(p.bet) first thing in play (somebody else plays: his bet stands there)
//   the look: point: H.point, press: H.press, told: H.told, H.frame(dt, { busy, free }) every picture
// The thing under the mouse lights up, a pressed one goes in, and while a machine waits for its player the big one breathes: it is what one presses first.
import * as THREE from 'three';
import { BUTTONS } from './stuff.js';
export function makeHands(ctx, parts, o = {}) {
  const uPush = { value: Array.from({ length: BUTTONS }, () => new THREE.Vector3()) }, uGlow = { value: new Float32Array(BUTTONS) }, L = Object.entries(parts).filter((p) => p[1]).map(([k, p]) => ({ k, rx: 0, push: [0, 0, 0], ...p, in: 0, on: 0, box: new THREE.Box3(new THREE.Vector3(...p.size).multiplyScalar(-0.5), new THREE.Vector3(...p.size).multiplyScalar(0.5)) })), of = Object.fromEntries(L.map((b) => [b.k, b]));
  const R = new THREE.Ray(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), V = new THREE.Vector3(), E = new THREE.Euler(), N = o.coins; let over = null, down = null, held = false, T = 0, nud = 0, st = { busy: false, free: 0 }, lastBet = 0;
  const can = (b) => (b.can ? b.can() : b.k === 'less' || b.k === 'more' ? !st.busy && !st.free : b.k === 'spin' ? !st.busy : true);
  const hit = (ray) => { let best = null, bd = 1e9; ctx.socket.updateWorldMatrix(true, false); for (const b of L) { M.copy(ctx.socket.matrixWorld).multiply(M2.makeRotationFromEuler(E.set(b.rx, b.ry || 0, 0, 'YXZ')).setPosition(...b.at)).invert(); R.copy(ray.ray).applyMatrix4(M); if (R.intersectBox(b.box, V)) { const d = V.distanceTo(R.origin); if (d < bd) { bd = d; best = b; } } } return best; };
  const H = {
    uniforms: { uPush, uGlow }, get bet() { return ctx.mine() ? (lastBet = ctx.bet() || lastBet) : lastBet; }, saw(n) { if (n) lastBet = n; }, get money() { return ctx.money(); }, get over() { return over && over.k; }, get held() { return held; }, part: (k) => of[k], off: (k) => uPush.value[of[k].id],
    point(ray, type) {
      if (type === 'back') return null; const b = hit(ray); if (type === 'pointerup') { down = null; return null; } over = b; if (type !== 'pointerdown') return b && can(b) ? true : null; if (!b) return null; down = b; if (!can(b)) return true; ctx.sound('slot_button', ctx.at);
      if (b.k === 'spin') return 'play'; if (b.k === 'less') ctx.more(-1); else if (b.k === 'more') ctx.more(1); else if (b.go) return b.go() || true; return true;
    },
    nudge() { nud = 0.13; },   // (he clicked while it turns: the big one goes in all the same)
    press(d) { held = !!d; },
    told(e) { if (e.k !== 'paid') return; const to = ctx.socket.worldToLocal(V.set(...e.to)).toArray(); if (o.onPaid) o.onPaid(e.n, to); else if (N) N.pay(o.mouth || o.tray, coinsOf(e.n), to, { wide: (o.wide ?? 0.35) * 0.8, deep: 0.06 }); },
    frame(dt, s = {}) {
      T += dt; nud -= dt; st = { busy: false, free: 0, ...s }; const mine = ctx.mine(); if (!mine) { over = down = null; }
      for (const b of L) { const p = (down === b || (b.k === 'spin' && ((held && !b.lever) || nud > 0))) ? 1 : 0; b.in += (p - b.in) * (1 - Math.exp(-dt * (p ? 34 : 15))); if (b.id) uPush.value[b.id].set(...b.push).multiplyScalar(b.in);
        const ok = can(b), calls = b.k === 'spin' ? 0.26 + 0.26 * Math.sin(T * 3.6) : 0.04, want = !ok ? (b.k === 'spin' && mine && ctx.stage.live ? 0.08 : -0.2) : mine ? calls + (over === b ? 0.45 : 0) : b.k === 'spin' ? 0.1 : 0; b.on += (want - b.on) * (1 - Math.exp(-dt * 14)); if (b.id) uGlow.value[b.id] = Math.max(-0.24, b.on + b.in * 0.35); }
    },
  }; return H;
}
export const coinsOf = (n) => Math.min(14, 3 + Math.round(Math.log10(1 + n) * 2.4));   // how many jump out of the tray for so much money
// a number that runs up: f(n) each picture; the last third slower, as a till does
export const countUp = (ctx, a, b, secs, f) => { let was = null; return ctx.stage.go(Math.max(0.05, secs), (u) => { const e = u < 1 ? 1 - (1 - u) ** 2.2 : 1, n = Math.round(a + (b - a) * e); if (n !== was) f(was = n, u); }); };
// how long a win of so many bets is counted, s: small ones short
export const winSecs = (x) => Math.min(4.2, 0.22 + Math.log2(1 + x) * 0.42);
