// What shines on the big house and what one does with the hands: the bell board by the gate (one big bell for the whole house, the bet, the money, the win, the free spins), the bulbs along the eaves and up the corners, the name on the roof, and the basket:
// whoever wants his money gets it as in the old streets by the sea, somebody on the first floor lets a basket down on a rope. Built of ../shine-kit/; look.js says when.
import * as THREE from 'three';
import { shineMat, piece, weld, slab, rod, ball, bar, hoop, desk } from '../shine-kit/stuff.js';
import { makeLights, along } from '../shine-kit/lights.js';
import { makeText } from '../shine-kit/text.js';
import { makeCoins } from '../shine-kit/coins.js';
import { makeHands } from '../shine-kit/hands.js';
const TILT = -0.36, AT = [2.38, 1.42, 1.86], BX = -1.92, BZ = 1.72, HIGH = 2.2, LOW = 0.72;   // the board; the basket: where it hangs, up and down
export const SOLID = [[AT[0], AT[2], 2.7, 0.9, 1.6]];
export function makeBoard(ctx, G, M) { // M: { HALF, WALL, FRONT, GATE, Y0, X, SILL, H }
  const D = desk(...AT, TILT), inn = (k) => [0, Math.sin(TILT) * k, -Math.cos(TILT) * k], P = [], on = (u, v, w, W, H2, d, c, of, r = 0.02) => P.push(piece(slab(W, H2, d, r), c, of, ...D(u, v, w), TILT)), b = (w, h, d, c, of, x, y, z, r = 0.03) => P.push(piece(slab(w, h, d, r), c, of, x, y, z));
  const GO = '#f8ae28', RED = '#c8102a', K = '#0c0814', NV = '#12206a', [gw, gh] = M.GATE;
  on(0, 0, -0.1, 2.72, 1.6, 0.2, NV, 'lacquer', 0.07); on(0, 0, -0.13, 2.84, 1.72, 0.12, GO, 'gold', 0.05); for (const s of [-1, 1]) P.push(bar([AT[0] + s * 1.0, 0, AT[2] - 0.12], [AT[0] + s * 1.0, 1.2, AT[2] - 0.2], 0.09, GO, 'gold', 10));
  for (const [u, v, w, h] of [[-0.66, 0.5, 0.62, 0.42], [-0.8, 0, 0.92, 0.42], [-0.6, -0.5, 1.32, 0.42], [0.76, 0.56, 0.8, 0.3]]) { on(u, v, 0.006, w + 0.07, h + 0.07, 0.04, GO, 'gold', 0.015); on(u, v, 0.018, w, h, 0.04, K, 'dark', 0.012); }
  const btn = (u, v, r, c, id, h = 0.12) => P.push(piece(rod(r + 0.045, 0.06, 24), GO, 'gold', ...D(u, v, 0.02), TILT + Math.PI / 2), piece(rod(r, h, 24, r * 0.88), c, 'button', ...D(u, v, 0.03 + h / 2), TILT + Math.PI / 2, 0, 0, id)); btn(-1.16, 0.5, 0.14, '#d85800', 2); btn(-0.16, 0.5, 0.14, '#d85800', 3); btn(-0.06, 0, 0.19, '#08a048', 4); btn(0.78, -0.16, 0.44, '#b80014', 1, 0.2);
  // the name on the roof
  b(5.5, 0.86, 0.14, GO, 'gold', 0, M.WALL + 0.95, M.FRONT + 0.05, 0.05); b(5.32, 0.7, 0.14, RED, 'lacquer', 0, M.WALL + 0.95, M.FRONT + 0.08, 0.04); for (const s of [-1, 1]) P.push(bar([s * 2.2, M.WALL + 0.3, M.FRONT], [s * 2.2, M.WALL + 0.6, M.FRONT], 0.04, GO, 'gold', 6));
  // gold round the gate and round all the windows
  for (const s of [-1, 1]) b(0.09, M.WALL - 2.5, 0.1, GO, 'gold', s * (M.HALF - 0.17), (M.WALL + 2.4) / 2, M.FRONT + 0.07, 0.03); b(M.HALF * 2 - 0.3, 0.09, 0.1, GO, 'gold', 0, 2.41, M.FRONT + 0.1, 0.03);
  // the basket is a `button` too (5): it goes up and down with its push
  { const W1 = '#e8a850', W2 = '#a8642a', q = (g, c, x, y, z, rx = 0) => P.push(piece(g, c, 'paint', BX + x, HIGH + y, BZ + z, rx, 0, 0, 5)); for (let i = 0; i < 4; i++) q(hoop(0.23 + i * 0.024, 0.042, 4, 14), i % 2 ? W2 : W1, 0, i * 0.075, 0, Math.PI / 2); q(rod(0.24, 0.03, 12), W2, 0, 0, 0); q(hoop(0.3, 0.02, 4, 10, Math.PI), W2, 0, 0.25, 0); q(rod(0.014, 2.0, 5), '#f4e6c4', 0, 1.55, 0); }
  let bask = 0, baskTo = 0; const H = makeHands(ctx, { spin: { at: D(0.78, -0.16, 0.12), size: [1.0, 1.0, 0.3], rx: TILT, push: inn(0.1), id: 1 }, less: { at: D(-1.16, 0.5, 0.08), size: [0.4, 0.42, 0.2], rx: TILT, push: inn(0.07), id: 2 }, more: { at: D(-0.16, 0.5, 0.08), size: [0.4, 0.42, 0.2], rx: TILT, push: inn(0.07), id: 3 }, take: { at: D(-0.06, 0, 0.08), size: [0.48, 0.46, 0.2], rx: TILT, push: inn(0.07), id: 4 }, heap: { at: [BX, LOW + 0.15, BZ], size: [0.8, 0.9, 0.8] } },
    { onOut(n) { baskTo = 1; const k = Math.min(24, 8 + Math.round(Math.sqrt(n))); ctx.wait(0.55).then(() => { if (baskTo) coins.heap([BX, LOW + 0.02, BZ, 0.9], k, 0.2, 0.03); }); }, onTaken(n, to) { coins.fly(to, 0.6); ctx.wait(0.7).then(() => { baskTo = 0; }); }, onClear() { coins.clear(); baskTo = 0; } });
  const metal = shineMat(ctx.renderer, { buttons: H.uniforms }), body = new THREE.Mesh(weld(P), metal); body.castShadow = true; G.add(body);
  const e = M.WALL + 0.02, sag = (a, q, n) => Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n; return [a + (q - a) * u, e - 0.4 * u * (1 - u), M.FRONT + 0.28]; });
  const L = makeLights(ctx, G, [{ run: 'eaves', at: [...sag(-M.HALF - 0.1, 0, 14), ...sag(0, M.HALF + 0.1, 14)], r: 0.075, c: 0xffc860 }, ...[-1, 1].map((s) => ({ run: 'side', at: along([[s * (M.HALF - 0.17), 2.6, M.FRONT + 0.15], [s * (M.HALF - 0.17), M.WALL - 0.2, M.FRONT + 0.15]], 0.4), r: 0.062, c: 0xffc860 })), { run: 'sill', at: along([[-M.HALF + 0.3, 2.41, M.FRONT + 0.18], [M.HALF - 0.3, 2.41, M.FRONT + 0.18]], 0.33), r: 0.05, c: 0xffc860 },
    { run: 'gate', at: along([[-gw - 0.09, 0.2, M.FRONT + 0.16], [-gw - 0.09, gh - 0.1, M.FRONT + 0.16]], 0.24).concat(along([[gw + 0.09, gh - 0.1, M.FRONT + 0.16], [gw + 0.09, 0.2, M.FRONT + 0.16]], 0.24)), r: 0.04, c: 0xff8a50 }, { run: 'roof', at: along([[-2.72, M.WALL + 0.55, M.FRONT + 0.18], [-2.72, M.WALL + 1.35, M.FRONT + 0.18], [2.72, M.WALL + 1.35, M.FRONT + 0.18], [2.72, M.WALL + 0.55, M.FRONT + 0.18]], 0.32, true), r: 0.06, c: 0xffd070 },
    { run: 'board', at: along([D(-1.38, 0.82, 0.02), D(1.38, 0.82, 0.02)], 0.17).concat(along([D(1.38, -0.82, 0.02), D(-1.38, -0.82, 0.02)], 0.17)), r: 0.03, c: 0xffe08a }], [{ at: [0, 0.03, 3.4], size: [11, 6.5], c: 0xffa040, k: 0.2 }]);
  const coins = makeCoins(ctx, G, { floor: 0.02, most: 120, r: 0.085 }), w = ctx.w, X = makeText(ctx, G, { most: 120, words: { name: w(['VELIKA KUĆA', 'THE BIG HOUSE']), money: w(['PARE', 'MONEY']), bet: w(['ULOG', 'BET']), win: w(['DOBITAK', 'WIN']), free: w(['BESPLATNO', 'FREE']), out: w(['UZMI', 'TAKE']), ring: w(['ZVONI', 'RING']), less: '−', more: '+' } });
  X.word('name', [0, M.WALL + 0.95, M.FRONT + 0.17], 0.8, { tint: 0xffe07a, wide: 5.0 }); const f = 0.044, small = (k, u, v, x = 0.15) => X.word(k, D(u, v, f), x, { rx: TILT, tint: 0x9ab8ff }), num = (u, v, h, wide, tint) => X.num(D(u, v, f), h, { rx: TILT, wide, tint });
  small('bet', -0.66, 0.65); small('money', -0.8, 0.15); small('win', -0.6, -0.35); const freeW = small('free', 0.76, 0.66, 0.1); const bet = num(-0.66, 0.46, 0.32, 0.56, 0xffffff), money = num(-0.8, -0.04, 0.32, 0.84, 0xffe08a), win = num(-0.6, -0.54, 0.34, 1.22, 0xffc030), free = num(0.76, 0.52, 0.2, 0.7, 0x8affb0);
  X.word('less', D(-1.16, 0.51, 0.156), 0.3, { rx: TILT, tint: 0x4a1400, off: H.off('less') }); X.word('more', D(-0.16, 0.51, 0.156), 0.3, { rx: TILT, tint: 0x4a1400, off: H.off('more') }); X.word('out', D(-0.06, 0, 0.156), 0.17, { rx: TILT, off: H.off('take'), wide: 0.33 }); X.word('ring', D(0.78, -0.16, 0.236), 0.32, { rx: TILT, off: H.off('spin'), wide: 0.76 });
  const shout = X.num([0, 5.5, M.FRONT + 1.1], 1.9, { gold: true, wide: 6.4, big: 0 }); let T = 0;
  return {
    H, L, X, coins, win, shout, spy: () => ({ mood: L.runs.eaves.mood, win: win.s, money: money.s, bet: bet.s, free: free.s, over: H.over, out: H.out }),
    frame(dt, s) { T += dt; H.frame(dt, { busy: s.busy, free: s.free }); money.set(H.money); bet.set(s.free ? s.bet : H.bet || 20); free.set(s.free ? '♪ ' + s.free : ''); freeW.look({ k: s.free ? 1 : 0.35 }); bask += (baskTo - bask) * (1 - Math.exp(-dt * 5)); H.uniforms.uPush.value[5].set(Math.sin(T * 1.7) * 0.03 * (1 - bask), (LOW - HIGH) * bask, 0);
      L.frame(dt); X.frame(); coins.frame(dt); const k = Math.min(1.3, L.level); metal.userData.uSelf.value = 0.85 + 0.35 * k; ctx.shineOn([0.62 * k, 0.42 * k, 0.2 * k], 6); },
    dispose() { ctx.shineOn(null); for (const q of [L, X, coins]) q.dispose(); for (const m of [body]) { G.remove(m); m.geometry.dispose(); } metal.dispose(); },
  };
}
