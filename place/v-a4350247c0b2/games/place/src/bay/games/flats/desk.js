// What shines on the flats and what one does with the hands: the bell board before the door (the big bell, the bet, the money, the letterbox an envelope comes out of), the neon up the corners, the bulbs round the three floors one plays on and round the board on the roof.
// Built of ../shine-kit/; look.js says when.
import * as THREE from 'three';
import { shineMat, piece, weld, slab, rod, ball, bar, desk } from '../shine-kit/stuff.js';
import { makeLights, along } from '../shine-kit/lights.js';
import { makeText } from '../shine-kit/text.js';
import { makeCoins } from '../shine-kit/coins.js';
import { makeHands } from '../shine-kit/hands.js';
const TILT = -0.5, AT = [0.05, 0.86, 1.98], SLOT = -0.98;
export const SOLID = [[0.05, 1.95, 3.5, 0.5, 1.2]];
export function makeBoard(ctx, G, M) { // M: { W, H, G: where the first floor begins, PY, Z, x0, x1: the reels' sides, D: the measures }
  const D = desk(...AT, TILT), inn = (k) => [0, Math.sin(TILT) * k, -Math.cos(TILT) * k], P = [], b = (w, h, d, c, of, x, y, z, r = 0.02, rx = 0, rz = 0) => P.push(piece(slab(w, h, d, r), c, of, x, y, z, rx, 0, rz)), on = (u, v, w, W, H2, d, c, of, r) => b(W, H2, d, c, of, ...D(u, v, w), r, TILT);
  const TQ = '#00858e', CH = '#e8f0ff', GO = '#f8ae28', K = '#0a0a18', RED = '#e80a28', y0 = M.G - 0.02, y1 = M.G + M.PY * 3 + 0.02, z = M.Z + 0.045;
  // round the three floors: a frame of chrome and red lacquer
  for (const x of [M.x0 - 0.045, M.x1 + 0.045]) { b(0.13, y1 - y0 + 0.2, 0.12, RED, 'lacquer', x, (y0 + y1) / 2, z, 0.03); b(0.04, y1 - y0 + 0.26, 0.15, GO, 'gold', x + (x < 0 ? -0.07 : 0.07), (y0 + y1) / 2, z, 0.015); } b(M.x1 - M.x0 + 0.24, 0.13, 0.14, RED, 'lacquer', (M.x0 + M.x1) / 2, y1 + 0.035, z, 0.03); b(M.x1 - M.x0 + 0.34, 0.04, 0.17, GO, 'gold', (M.x0 + M.x1) / 2, y1 + 0.115, z, 0.015);
  // neon up both corners, to the roof and round its edge
  const tube = (a, q, c) => P.push(bar(a, q, 0.035, c, 'lit', 8)); for (const s of [-1, 1]) { tube([s * (M.W / 2 + 0.03), 0.1, M.Z + 0.04], [s * (M.W / 2 + 0.03), M.H + 0.06, M.Z + 0.04], '#f00060'); for (const f of [0, 3, 6, 9]) b(0.09, 0.06, 0.12, CH, 'chrome', s * (M.W / 2 + 0.02), M.D.floor(f), M.Z + 0.03, 0.02); } tube([-M.W / 2, M.H + 0.08, M.Z + 0.07], [M.W / 2, M.H + 0.08, M.Z + 0.07], '#00d8e8');
  // the board on the roof: a frame
  for (const [w, h, x, y] of [[3.2, 0.07, 0, M.H + 1.14], [3.2, 0.07, 0, M.H + 0.34], [0.07, 0.86, -1.57, M.H + 0.74], [0.07, 0.86, 1.57, M.H + 0.74]]) b(w, h, 0.14, GO, 'gold', x, y, 0.8, 0.02);
  // the bell board, on two legs
  for (const s of [-1, 1]) { P.push(bar([AT[0] + s * 1.45, 0, AT[2] - 0.06], [AT[0] + s * 1.45, 0.78, AT[2] - 0.08], 0.06, CH, 'chrome', 12)); P.push(piece(rod(0.15, 0.05, 18, 0.12), CH, 'chrome', AT[0] + s * 1.45, 0.025, AT[2] - 0.06)); } on(0, 0, -0.09, 3.5, 0.64, 0.18, TQ, 'lacquer', 0.05); on(0, 0, -0.1, 3.58, 0.72, 0.1, CH, 'chrome', 0.04);
  for (let i = 0; i < 12; i++) { const u = -1.32 + i * 0.185; on(u + 0.03, 0.235, 0.004, 0.11, 0.055, 0.02, i % 5 === 2 ? '#ffb020' : '#fff0c8', 'lit', 0.008); P.push(piece(rod(0.018, 0.03, 10), GO, 'gold', ...D(u - 0.05, 0.235, 0.012), TILT + Math.PI / 2)); }
  for (const [u, w] of [[SLOT, 0.62], [-0.14, 0.42], [0.68, 0.64]]) { on(u, -0.045, 0.004, w + 0.06, 0.37, 0.03, CH, 'chrome', 0.012); on(u, -0.045, 0.012, w, 0.31, 0.03, K, 'dark', 0.01); }
  const btn = (u, v, r, c, id, h = 0.09) => P.push(piece(rod(r + 0.03, 0.04, 28), GO, 'gold', ...D(u, v, 0.012), TILT + Math.PI / 2), piece(rod(r, h, 28, r * 0.88), c, 'button', ...D(u, v, 0.02 + h / 2), TILT + Math.PI / 2, 0, 0, id)); btn(-0.49, -0.045, 0.095, '#d85800', 2); btn(0.21, -0.045, 0.095, '#d85800', 3); btn(-1.5, -0.03, 0.14, '#08a048', 4); btn(1.37, 0, 0.23, '#b80018', 1, 0.12);
  on(1.37, 0, 0.0, 0.58, 0.58, 0.03, GO, 'gold', 0.02);
  // the letterbox under it
  b(0.8, 0.3, 0.16, TQ, 'lacquer', AT[0] + SLOT, 0.46, AT[2] + 0.02, 0.03); b(0.62, 0.05, 0.03, K, 'dark', AT[0] + SLOT, 0.53, AT[2] + 0.095, 0.008); b(0.7, 0.03, 0.05, CH, 'chrome', AT[0] + SLOT, 0.575, AT[2] + 0.11, 0.01);
  const letter = [AT[0] + SLOT, 0.5, AT[2] + 0.05]; let env = 0, envTo = 0, flyTo = null, flyT = 0;
  const H = makeHands(ctx, { spin: { at: D(1.37, 0, 0.08), size: [0.52, 0.52, 0.2], rx: TILT, push: inn(0.06), id: 1 }, less: { at: D(-0.49, -0.045, 0.06), size: [0.24, 0.3, 0.14], rx: TILT, push: inn(0.045), id: 2 }, more: { at: D(0.21, -0.045, 0.06), size: [0.24, 0.3, 0.14], rx: TILT, push: inn(0.045), id: 3 }, take: { at: D(-1.5, -0.03, 0.06), size: [0.34, 0.36, 0.14], rx: TILT, push: inn(0.045), id: 4 }, heap: { at: [letter[0], 0.55, letter[2] + 0.2], size: [0.7, 0.36, 0.5] } },
    { onOut() { envTo = 1; flyTo = null; }, onTaken(n, to) { env = 1; flyTo = to; flyT = 0; }, onClear() { envTo = 0; } });
  const metal = shineMat(ctx.renderer, { buttons: H.uniforms }), body = new THREE.Mesh(weld(P), metal); body.castShadow = true; G.add(body);
  const E = (() => { const L = [piece(slab(0.52, 0.018, 0.34, 0.004), '#fff6e2', 'paint', 0, 0, 0)]; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) L.push(piece(slab(0.035, 0.02, 0.02, 0.002), i % 2 ? '#e01a30' : '#1a4ae0', 'paint', -0.23 + i * 0.0575, 0.001, s * 0.163)); L.push(piece(slab(0.4, 0.014, 0.1, 0.003), '#18b060', 'paint', 0.02, -0.004, 0.19), piece(slab(0.4, 0.014, 0.1, 0.003), '#40d080', 'paint', -0.02, 0.008, 0.18), piece(rod(0.045, 0.02, 14), '#e01a30', 'button', 0, 0.012, 0.02)); return new THREE.Mesh(weld(L), metal); })(); E.visible = false; G.add(E);
  const fr = 0.2, xs = [M.x0 - 0.045, M.x1 + 0.045], L = makeLights(ctx, G, [{ run: 'frame', at: along([[xs[0], y0, z + 0.085], [xs[0], y1 + 0.035, z + 0.085], [xs[1], y1 + 0.035, z + 0.085], [xs[1], y0, z + 0.085]], fr), r: 0.034, c: 0xffe08a }, { run: 'roof', at: along([[-1.57, M.H + 0.34, 0.9], [-1.57, M.H + 1.14, 0.9], [1.57, M.H + 1.14, 0.9], [1.57, M.H + 0.34, 0.9]], 0.22, true), r: 0.04, c: 0xffd070 },
    ...[-1, 1].map((s) => ({ run: 'edge', at: along([[s * (M.W / 2 - 0.09), y1 + 0.35, M.Z + 0.07], [s * (M.W / 2 - 0.09), M.H - 0.1, M.Z + 0.07]], 0.36), r: 0.04, c: 0x5ae8ff })), { run: 'desk', at: along([D(-1.72, 0.33, 0.02), D(1.72, 0.33, 0.02)], 0.15), r: 0.02, c: 0xffe08a }],
  [{ at: [0, 0.03, 3.0], size: [7.5, 5.4], c: 0xff4a9a, k: 0.2 }]);
  const coins = makeCoins(ctx, G, { floor: 0.02, most: 120, r: 0.065 }), w = ctx.w, X = makeText(ctx, G, { words: { money: w(['PARE', 'MONEY']), bet: w(['ULOG', 'BET']), win: w(['DOBITAK', 'WIN']), out: w(['UZMI', 'TAKE']), ring: w(['ZVONI', 'RING']), less: '−', more: '+' } });
  const small = (k, u) => X.word(k, D(u, 0.065, 0.032), 0.1, { rx: TILT, tint: 0x7ae8f0 }), num = (u, wide, tint) => X.num(D(u, -0.09, 0.033), 0.21, { rx: TILT, wide, tint }); small('money', SLOT); small('bet', -0.14); small('win', 0.68); const money = num(SLOT, 0.56, 0xffe08a), bet = num(-0.14, 0.37, 0xffffff), win = num(0.68, 0.58, 0xffc030);
  X.word('less', D(-0.49, -0.04, 0.114), 0.2, { rx: TILT, tint: 0x4a1400, off: H.off('less') }); X.word('more', D(0.21, -0.04, 0.114), 0.2, { rx: TILT, tint: 0x4a1400, off: H.off('more') }); X.word('out', D(-1.5, -0.03, 0.114), 0.12, { rx: TILT, off: H.off('take'), wide: 0.24 }); X.word('ring', D(1.37, 0, 0.144), 0.16, { rx: TILT, off: H.off('spin'), wide: 0.39 });
  const shout = X.num([(M.x0 + M.x1) / 2, M.G + 1.3, M.Z + 0.75], 0.85, { gold: true, wide: 3.4, big: 0 }); let glow = 1;
  return {
    H, L, X, coins, win, shout, hues(a, k) { L.spill(0, a, k); }, spy: () => ({ mood: L.runs.frame.mood, win: win.s, money: money.s, bet: bet.s, over: H.over, out: H.out }),
    frame(dt, s) { // s: { busy, bet: the bet of a bonus that runs or 0, dark: 0..1 the power is out }
      H.frame(dt, { busy: s.busy, free: s.bet }); money.set(H.money); bet.set(s.bet || H.bet || 4); env += (envTo - env) * (1 - Math.exp(-dt * 7)); if (flyTo) { flyT += dt / 0.5; const u = Math.min(1, flyT), e = u * u; E.position.set(letter[0] + (flyTo[0] - letter[0]) * e, 0.53 + (flyTo[1] - 0.53) * e, letter[2] + 0.26 + (flyTo[2] - letter[2] - 0.26) * e); E.rotation.x = 0.35 - e; if (u >= 1) { flyTo = null; env = envTo = 0; } } else { E.position.set(letter[0], 0.53 + 0.03 * env, letter[2] - 0.18 + 0.44 * env); E.rotation.x = 0.35 * env; } E.visible = env > 0.02;
      L.frame(dt); X.frame(); coins.frame(dt); const k = Math.min(1.3, L.level); glow += ((s.dark ? 0.12 : 0.85 + 0.35 * k) - glow) * (1 - Math.exp(-dt * 9)); metal.userData.uSelf.value = glow; ctx.shineOn([0.6 * k, 0.24 * k, 0.4 * k], 4.5);
    },
    dispose() { ctx.shineOn(null); for (const q of [L, X, coins]) q.dispose(); for (const m of [body, E]) { G.remove(m); m.geometry.dispose(); } metal.dispose(); },
  };
}
