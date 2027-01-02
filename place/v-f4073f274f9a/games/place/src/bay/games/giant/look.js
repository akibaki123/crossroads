// The giant slot as it is seen and played: candy red and gold, three drums, a lever one pulls, a wheel whole over the name in a sunburst of lamps, money that springs out of the mouth into the tray. Everything here only acts out what rules.js decided. What it is built of: ../shine-kit/.
import { rest } from '../../core/breath.js';
import * as THREE from 'three';
import { SYM, STRIPS, LINES, windowAt, alike } from './rules.js';
import { paint, wheelFace, BG } from './art.js';
import { shineMat, piece, weld, slab, rod, ball, hoop, bar, tube, desk, texOf } from '../shine-kit/stuff.js';
import { makeLights, along, round } from '../shine-kit/lights.js';
import { makeText } from '../shine-kit/text.js';
import { makeCoins } from '../shine-kit/coins.js';
import { makeHands, countUp, winSecs } from '../shine-kit/hands.js';
import { makeReels } from '../shine-kit/reels.js';
import { makeHype } from '../hype-kit/index.js';
const MID = 3.0, CW = 1.2, CH = 0.97, GAP = 0.09, HW = 2.0, TOP = MID + 1.68, BOT = MID - 1.68, WY = 5.66, WR = 0.84, TILT = -0.62, DESK = [0, 1.06, 1.12], TRAY = [0, 0.3, 1.12, 0.3];   // m: the window's middle, a cell, half its width; the wheel's middle and size; the desk with the buttons; where money falls. (The hall's ceiling hangs 6.9 over the foot: nothing of it may stand higher than 6.75)
const SLICES = [1, 2, 3, 1, 4, 2, 5, 1, 7, 2, 3, 10], BIG = [20, 100], TAU = Math.PI * 2, SLICE = TAU / 12;
// the sunburst behind the wheel: where each ray begins and ends, as long as the ceiling and the cabinet let it
const RAYS = Array.from({ length: 13 }, (_, i) => { const a = (i - 6) / 6 * 1.48, s = Math.sin(a), c = Math.cos(a), far = Math.min(2.5 / Math.max(0.01, Math.abs(s)), 1.06 / Math.max(0.01, c), 2.5); return { s, c, r0: WR + 0.24, r1: Math.max(WR + 0.24, far) }; }).filter((q) => q.r1 - q.r0 > 0.2);
export const LEVER = { at: [3.2, 1.95, 0.7], up: -0.22, down: 1.3, long: 2.05 };

function body() { // what never moves; ids: 2 less, 3 more
  const R = '#d00a1e', R2 = '#7a0414', G = '#ffb224', K = '#1a0510', D = desk(...DESK, TILT), P = [], b = (w, h, d, c, of, x, y, z, r = 0.05, rx = 0, id = 0) => P.push(piece(slab(w, h, d, r), c, of, x, y, z, rx, 0, 0, id));
  b(5.9, 0.16, 2.1, G, 'gold', 0, 0.08, 0.05, 0.05); b(5.7, 0.14, 1.9, K, 'dark', 0, 0.22, 0.02); b(5.2, BOT - 0.28, 1.6, R, 'lacquer', 0, (BOT + 0.28) / 2, 0, 0.08); b(5.2, 0.5, 0.62, R, 'lacquer', 0, TOP + 0.24, 0.45, 0.1); b(4.1, 0.72, 0.06, K, 'dark', 0, TOP + 0.02, 0.12); b(4.1, TOP - BOT + 0.2, 0.2, K, 'dark', 0, MID, -0.55);
  for (const s of [-1, 1]) { b(0.56, TOP - BOT + 0.1, 1.5, R, 'lacquer', s * (HW + 0.32), MID, 0, 0.1); P.push(tube([[s * 2.46, 0.45, 0.82], [s * 2.46, TOP + 0.2, 0.82]], 0.05, '#ff4a08', 'lit', 2, 8)); for (const q of [2.34, 2.58]) P.push(piece(rod(0.035, TOP - 0.25, 8), G, 'gold', s * q, (TOP + 0.65) / 2, 0.8)); for (const y of [0.45, BOT - 0.12, TOP + 0.24]) b(0.42, 0.13, 0.2, G, 'gold', s * 2.46, y, 0.82, 0.04);
    P.push(piece(ball(0.2, 16, 12), G, 'gold', s * 2.38, TOP + 0.78, 0.3), piece(rod(0.12, 0.12, 14), G, 'gold', s * 2.38, TOP + 0.6, 0.3)); }
  for (const [w, h, x, y] of [[4.24, 0.15, 0, TOP - 0.02], [4.24, 0.15, 0, BOT + 0.02], [0.15, 3.5, -HW - 0.02, MID], [0.15, 3.5, HW + 0.02, MID]]) b(w, h, 0.22, G, 'gold', x, y, 0.8, 0.06); for (const s of [-1, 1]) P.push(piece(rod(0.04, 3.3, 10), '#fff0d8', 'chrome', s * (CW + GAP) / 2, MID, 0.7));
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) P.push(piece(new THREE.ConeGeometry(0.1, 0.17, 4), k ? '#ffb02a' : '#ff2a3a', 'lit', s * (HW + 0.02), MID - k * CH, 0.93, 0, 0, s * Math.PI / 2));   // the lines' arrows
  // the name: a board of dark glass in gold; behind it the wheel's house and its rim
  b(4.3, 0.66, 0.18, G, 'gold', 0, TOP + 0.27, 0.8, 0.08); b(4.12, 0.5, 0.18, '#3a0412', 'lacquer', 0, TOP + 0.27, 0.83, 0.05); P.push(piece(rod(WR + 0.16, 0.34, 48), R2, 'lacquer', 0, WY, 0.1, Math.PI / 2), piece(hoop(WR + 0.11, 0.075, 8, 56), G, 'gold', 0, WY, 0.31), piece(hoop(WR - 0.02, 0.022, 6, 48), '#fff0d8', 'chrome', 0, WY, 0.33));
  // the sunburst: a fan of lacquer, on it a glass tube in gold for every ray, a gold ball at its end
  for (const q of RAYS) { const x = (r) => q.s * r, y = (r) => WY + q.c * r; P.push(tube([[x(q.r0), y(q.r0), 0.1], [x(q.r1), y(q.r1), 0.1]], 0.085, R2, 'lacquer', 2, 7), tube([[x(q.r0), y(q.r0), 0.19], [x(q.r1 - 0.1), y(q.r1 - 0.1), 0.19]], 0.03, '#ff7a1a', 'lit', 2, 6), piece(ball(0.085, 10, 7), G, 'gold', x(q.r1), y(q.r1), 0.15)); }
  for (const s of [-1, 1]) P.push(piece(ball(0.05, 10, 7), '#fff0d8', 'chrome', s * 0.13, WY + WR + 0.1, 0.43)); b(0.42, 0.13, 0.16, G, 'gold', 0, WY + WR + 0.1, 0.35, 0.04);   // (what holds the tongue)
  // the desk: buttons and little windows of glass
  b(4.86, 0.86, 0.34, R2, 'lacquer', ...D(0, 0, -0.17), 0.08, TILT); b(4.98, 0.09, 0.4, G, 'gold', ...D(0, -0.44, -0.16), 0.04, TILT); b(4.98, 0.07, 0.4, G, 'gold', ...D(0, 0.43, -0.16), 0.03, TILT);
  for (const [u, w] of [[-1.435, 1.79], [0.3, 0.86], [1.72, 1.2]]) { b(w + 0.1, 0.56, 0.05, G, 'gold', ...D(u, 0, 0.01), 0.025, TILT); b(w, 0.46, 0.05, K, 'dark', ...D(u, 0, 0.03), 0.02, TILT); }
  const btn = (u, r, c, id) => { const q = D(u, 0, 0); P.push(piece(rod(r + 0.05, 0.08, 24), G, 'gold', ...D(u, 0, 0.02), TILT + Math.PI / 2)); P.push(piece(rod(r, 0.16, 28, r * 0.9), c, 'button', ...D(u, 0, 0.09), TILT + Math.PI / 2, 0, 0, id)); return q; }; btn(-0.36, 0.19, '#d85000', 2); btn(0.96, 0.19, '#d85000', 3);
  // the mouth money comes from and the tray
  b(2.7, 0.34, 0.1, G, 'gold', 0, 0.58, 0.8, 0.05); b(2.44, 0.22, 0.12, K, 'dark', 0, 0.58, 0.82, 0.03); b(2.9, 0.08, 0.86, G, 'gold', 0, 0.24, 1.16, 0.03); b(2.9, 0.28, 0.09, G, 'gold', 0, 0.33, 1.57, 0.04); for (const s of [-1, 1]) b(0.09, 0.28, 0.84, G, 'gold', s * 1.42, 0.33, 1.16, 0.04); b(2.74, 0.03, 0.74, '#7a0a1a', 'velvet', 0, 0.285, 1.15, 0.01); for (const s of [-1, 1]) b(0.12, 0.22, 0.7, G, 'gold', s * 1.1, 0.12, 1.1, 0.04);
  // the lever's shoulder, on an arm
  b(0.7, 0.24, 0.3, G, 'gold', 2.75, LEVER.at[1], LEVER.at[2] - 0.05, 0.06); b(0.5, 0.5, 0.5, R, 'lacquer', 2.5, LEVER.at[1], 0.45, 0.08);
  P.push(piece(rod(0.4, 0.3, 28), G, 'gold', LEVER.at[0] - 0.2, LEVER.at[1], LEVER.at[2], 0, 0, Math.PI / 2), piece(rod(0.3, 0.44, 24), R, 'lacquer', LEVER.at[0] - 0.14, LEVER.at[1], LEVER.at[2], 0, 0, Math.PI / 2), piece(rod(0.12, 0.52, 16), '#fff0d8', 'chrome', LEVER.at[0] - 0.1, LEVER.at[1], LEVER.at[2], 0, 0, Math.PI / 2)); return weld(P);
}

export async function build(ctx) {
  const G = ctx.socket, own = [], add = (g, m) => { const q = new THREE.Mesh(g, m); own.push(q); G.add(q); return q; }, at = ctx.at, S = ctx.stage, D = desk(...DESK, TILT), n = [0, -Math.sin(TILT), Math.cos(TILT)], inn = (k) => n.map((x) => -x * k);
  await rest();
  const L = makeLights(ctx, G, [
    { run: 'frame', at: along([[-2.17, BOT - 0.12, 0.93], [-2.17, TOP + 0.02, 0.93], [2.17, TOP + 0.02, 0.93], [2.17, BOT - 0.12, 0.93]], 0.2), r: 0.047, c: 0xffd070 }, { run: 'wheel', at: round(0, WY, 0.4, WR + 0.11, 24).filter((q) => q[1] > TOP + 0.68 && Math.abs(q[0]) > 0.15), r: 0.04, c: 0xffd070 }, { run: 'name', at: along([[-2.1, TOP + 0.55, 0.92], [2.1, TOP + 0.55, 0.92]], 0.21), r: 0.04, c: 0xff5a3a }, { run: 'tray', at: along([[-1.4, 0.48, 1.6], [1.4, 0.48, 1.6]], 0.2), r: 0.034, c: 0xffd070 },
    ...RAYS.map((q) => ({ run: 'rays', at: [0.34, 0.62, 0.9].map((u) => { const r = q.r0 + (q.r1 - q.r0) * u; return [q.s * r, WY + q.c * r, 0.24]; }), r: 0.036, c: 0xffe08a })),
    ...[-1, 1].map((s) => ({ run: 'side', at: along([[s * 2.72, 0.5, 0.72], [s * 2.72, TOP + 0.5, 0.72]], 0.24), r: 0.045, c: 0xff7a2a })),
  ], [{ at: [0, 0.03, 2.2], size: [9.5, 7], c: 0xff6a1a, k: 0.3 }, { at: [0, 3.6, -0.86], size: [12, 11], c: 0xff5a14, k: 0.24, wall: true }]);
  await rest();
  const coins = makeCoins(ctx, G, { floor: 0.02, most: 110, r: 0.1 }), chute = [0, 0.58, 1.34];   // (out of the mouth, clear of the desk over it)
  await rest();
  const H = makeHands(ctx, { spin: { at: [LEVER.at[0], 3.1, 0.5], size: [0.95, 2.9, 1.8], id: 1, lever: true }, less: { at: D(-0.36, 0, 0.1), size: [0.46, 0.5, 0.3], rx: TILT, push: inn(0.07), id: 2 }, more: { at: D(0.96, 0, 0.1), size: [0.46, 0.5, 0.3], rx: TILT, push: inn(0.07), id: 3 } }, { coins, tray: TRAY, mouth: [0, 0.42, 1.34], wide: 1.0 });
  await rest();
  const metal = shineMat(ctx.renderer, { buttons: H.uniforms }), base = add(body(), metal); base.castShadow = base.receiveShadow = true;
  await rest();
  const lever = add(weld([piece(rod(0.075, LEVER.long, 14, 0.055), '#fff6e8', 'chrome', 0, LEVER.long / 2, 0), piece(rod(0.13, 0.12, 16), '#ffb224', 'gold', 0, LEVER.long - 0.3, 0), piece(ball(0.34, 24, 18), '#cc0010', 'button', 0, LEVER.long, 0, 0, 0, 0, 1)]), metal); lever.position.set(...LEVER.at); let bent = 0, bow = 0;
  await rest();
  const R = makeReels(ctx, G, { strips: [STRIPS], rows: 3, cell: [CW, CH], gap: GAP, over: 0.2, bow: 2.1, count: SYM.length, bg: BG, paint, at: [0, MID, 0.66], hot: '#ffd040', lit: 1.02 });
  await rest();
  const wheel = add(new THREE.CircleGeometry(WR - 0.02, 48), new THREE.MeshBasicMaterial({ map: texOf(wheelFace(SLICES), ctx.renderer), toneMapped: false })); wheel.position.set(0, WY, 0.315);
  // the tongue its pegs bend: red, its tip on the number that counts
  await rest();
  const flap = add(weld([piece(new THREE.ConeGeometry(0.1, 0.34, 4), '#ff2a2a', 'lit', 0, -0.17, 0, Math.PI), piece(rod(0.05, 0.1, 12), '#ffb224', 'gold', 0, 0, 0, Math.PI / 2)]), metal); flap.position.set(0, WY + WR + 0.06, 0.45); flap.scale.z = 0.4; let bend = 0, spun = 0;
  // the shared bonus shape (hype-kit/), for nine alike: dark, the nine light one by one, the wheel, the times stands huge
  await rest();
  const HK = makeHype(ctx, G, { board: [0, MID, 1.5], w: 3.0, top: [0, WY + WR + 0.5, 0], behind: 2.4, raysZ: -0.1, hot: '#c01810', lamp: [1.2, 0.5, 0.15], rays: '#ffc040' });
  await rest();
  const X = makeText(ctx, G, { words: { name: ctx.w(['VELIKI SLOT', 'THE GIANT']), huge: ctx.w(['VELIKI DOBITAK', 'BIG WIN']), bet: ctx.w(['ULOG', 'BET']), money: ctx.w(['PARE', 'MONEY']), win: ctx.w(['DOBITAK', 'WIN']), less: '−', more: '+' } });
  const sign = X.word('name', [0, TOP + 0.265, 0.93], 0.6, { tint: 0xffd25a, wide: 3.7 }), huge = X.word('huge', [0, TOP + 0.265, 0.935], 0.6, { tint: 0xffffff, wide: 3.9, big: 0 }); const small = (k, u) => X.word(k, D(u, 0.155, 0.062), 0.15, { rx: TILT, tint: 0xffa860 }); small('money', -1.435); small('bet', 0.3); small('win', 1.72);
  const num = (u, wide, tint) => X.num(D(u, -0.055, 0.064), 0.33, { rx: TILT, wide, tint }), money = num(-1.435, 1.66, 0xffe08a), bet = num(0.3, 0.76, 0xffffff), win = num(1.72, 1.1, 0xffc030);
  X.word('less', D(-0.36, 0.02, 0.168), 0.4, { rx: TILT, tint: 0x3a0a04, off: H.off('less') }); X.word('more', D(0.96, 0.02, 0.168), 0.4, { rx: TILT, tint: 0x3a0a04, off: H.off('more') });
  const shout = X.num([0, MID, 1.5], 1.25, { gold: true, wide: 5.2, k: 1, big: 0 }); let busy = false, T = 0, idleAt = 6, bigOn = 0, lean = 0, leanTo = 0;
  const cellsOf = (l) => LINES[l].map((k, r) => r * 3 + k), pop = (s, secs = 0.3) => { shout.set(s); return S.go(secs, (u) => shout.look({ big: u < 1 ? 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2 : 1 })); }, away = () => S.go(0.18, (u) => shout.look({ big: 1 - u }));
  const reel = (r, to, secs, o) => { const N = STRIPS[r].length, p0 = R.p[r], k = (((p0 - to) % N) + N) % N, far = k + N * Math.max(1, Math.round((secs * 17 - k) / N)); return { secs, at: (d) => { R.p[r] = to + d; }, hit: () => { R.p[r] = to; ctx.sound('giant_stop', at); }, ...o, f: (u) => { const e = u < 0.86 ? u / 0.86 * 0.94 : 0.94 + 0.06 * (1 + 2.2 * ((u - 0.86) / 0.14 - 1) ** 3 + 1.2 * ((u - 0.86) / 0.14 - 1) ** 2); R.p[r] = u >= 1 ? to : p0 - far * Math.max(0, e); } }; };
  const calm = () => { L.mood('idle'); L.hue(null); L.spill(0, 0xff6a1a, 0.3); L.spill(1, 0xff5a14, 0.24); R.dim = 0; R.hot(null); R.line(null); sign.look({ big: 1 }); huge.look({ big: 0 }); bigOn = 0; leanTo = 0; };
  // while the wheel turns he looks up at it, near; then back
  let up = 0, upTo = 0; const cam = { at: [0, 0, 0], look: [0, 0, 0], sway: 0.35 }, V0 = ctx.view, W3 = (a, x, y, z) => { a[0] = at[0] + x; a[1] = at[1] + y; a[2] = at[2] + z; }, near0 = [0.1, 5.05, 3.1], look0 = [0, 5.5, 0], near1 = [0.75, 3.05, 4.5], look1 = [0.75, 3.15, 0], t3 = [0, 0, 0];   // (near1: when the third drum makes him wait, he leans in to it)
  const view = {
    get cam() { if (up < 0.002 && lean < 0.002) return null; for (let i = 0; i < 3; i++) { cam.at[i] = V0.at[i]; cam.look[i] = V0.look[i]; } for (const [k, a, b] of [[lean, near1, look1], [up, near0, look0]]) { const e = k * k * (3 - 2 * k); W3(t3, ...a); for (let i = 0; i < 3; i++) cam.at[i] += (t3[i] - cam.at[i]) * e; W3(t3, ...b); for (let i = 0; i < 3; i++) cam.look[i] += (t3[i] - cam.look[i]) * e; } return cam; },
    auto: { at: [2.98, 1.06, 1.0], rx: TILT, w: 0.86, h: 0.62, d: 0.16, two: { by: [0, -0.64], h: 0.56 }, skin: { body: '#c00a1c', rim: '#ffb224', face: '#1a0510' } },
    sway: 0.35, hot: [lever], hands: H, solid: [[0, 1.15, 3.4, 0.9, 1.2]], point: H.point, told: H.told, spy: () => ({ mood: L.runs.frame.mood, win: win.s, money: money.s, bet: bet.s, over: H.over }),
    nudge() { bent = 0.45; S.wait(0.12).then(() => { bent = 0; }); },   // (a click while it turns: the lever jerks)
    press(down) { H.press(down); bent = down ? 1 : 0; ctx.sound(down ? 'giant_down' : 'giant_up', at); },
    clank() { ctx.sound('giant_clank', at); },                                         // (held down: the secret behind it is hung in here)
    async play(show, who, p) {
      busy = true; H.saw(p.bet); calm(); win.set(''); shout.look({ big: 0 }); L.mood('spin'); if (who !== ctx.me) { bent = 1; S.wait(0.35).then(() => { bent = 0; }); } ctx.sound('giant_spin', at); await S.wait(0.1);
      // two reels that would make a dear line: the third one takes its time, and the lamps hold their breath
      const W = show.at.map((i, r) => windowAt(r, i)), hotOf = LINES.filter((l) => alike([W[0][l[0]], W[1][l[1]]]) >= 6).flatMap((l) => [l[0], 3 + l[1]]), near = hotOf.length > 0;
      await S.reels(show.at.map((to, r) => reel(r, to, 1.0 + r * 0.42 + (r === 2 && near ? 0.95 : 0), r === 2 && near && { tease: true, from: 1.42, hold: () => { L.mood('tease'); L.hue(0xff3a1a, 'rays', 'side'); leanTo = 1; R.hot(hotOf, 0.7); ctx.sound('giant_near', at); } }))); R.hot(null); L.hue(null); leanTo = 0; if (near) ctx.shake(show.lines.length ? 0.1 : 0.04);
      if (show.again >= 0) { L.mood('tease'); L.hue(0xff4a10, 'frame', 'side'); ctx.sound('giant_again', at); leanTo = show.again === 2 ? 1 : 0.4; const held = []; for (let r = 0; r < 3; r++) if (r !== show.again) for (let k = 0; k < 3; k++) held.push(r * 3 + k); R.hot(held, 0.8); for (const i of held) coins.spark([R.x(Math.floor(i / 3)), R.y(i % 3), 0.95], 3, [0xffd040, 0xff6a10], 2); await S.wait(0.65); await S.reels([reel(show.again, show.to, 2.1, { tease: true, from: 0 })]); R.hot(null); L.hue(null); leanTo = 0; }
      if (show.lines.length) {
        const all = [...new Set(show.lines.flatMap(([l]) => cellsOf(l)))], times = p.pay / Math.max(1, p.bet), big = times >= BIG[0], base = show.x ? p.pay / show.x : p.pay; let on = true; R.dim = 1; R.hot(all); L.mood(big ? 'big' : times > 1 ? 'win' : 'idle'); L.spill(0, 0xffc040, big ? 0.7 : 0.45);
        // what won is struck drum by drum, each higher; gold jumps off it there and nowhere else
        if (times > 1 && !show.x) await S.part(async () => { for (let r = 0; r < 3; r++) { ctx.sound('hype_hit', at, { note: r * 2 + (big ? 3 : 0), vol: big ? 0.8 : 0.45 }); for (const i of all) if (Math.floor(i / 3) === r) coins.spark([R.x(r), R.y(i % 3), 0.95], big ? 9 : 5, [0xffffff, 0xffd040, 0xff8a2a], big ? 3.2 : 2.2, 0.5); await S.wait(0.11); } });
        (async () => { for (let i = 0; on; i++) { const [l] = show.lines[i % show.lines.length]; R.line(LINES[l], [0xffffff, 0xffe04a, 0x5affc0, 0xff8ad0, 0x8ac8ff][l]); await S.wait(0.42); if (stage0(S)) break; } R.line(null); })();
        if (show.x) { ctx.cheer(0.45); await HK.hush(0.9); for (let i = 0; i < 9; i++) { HK.mark([R.x(Math.floor(i / 3)), R.y(i % 3), 1.0], 0.96, i); await ctx.wait(i < 8 ? 0.16 : 0.5); } await countUp(ctx, 0, base, 0.7, (v) => win.set(v)); await pop(base); await S.wait(0.35); L.mood('off', 0, 'side', 'name', 'tray'); L.mood('tease', 0, 'frame'); L.mood('spin', 0, 'wheel'); upTo = 1; const Q = SLICES.map((v, i) => [v, i]).filter((q) => q[0] === show.x), i = Q[Math.floor(ctx.rng.next() * Q.length)][1], a0 = wheel.rotation.z % TAU, a1 = TAU * 5 + i / SLICES.length * TAU; away();
          L.mood('spin', 0, 'rays'); let peg = Math.floor(a0 / SLICE + 0.5); await S.go(4.6, (u) => { wheel.rotation.z = a0 + (a1 - a0) * (1 - (1 - u) ** 3); const q = Math.floor(wheel.rotation.z / SLICE + 0.5); if (q !== peg) { peg = q; spun = 1; ctx.sound('bigwheel_clack', at, { vol: 0.5 + 0.5 * u }); } }); L.mood('big'); L.mood('win', 0, 'wheel'); coins.spark([0, WY + WR - 0.2, 0.7], 26, [0xffffff, 0xffd040, 0xff5a3a], 4, 0.6); await S.wait(0.75); upTo = 0; HK.unmark(); await HK.slam({ big: '×' + show.x, under: `${base} × ${show.x} = ${p.pay}` }, 1.7); HK.off(); }
        await S.part(async () => { ctx.sound(big ? 'giant_big' : 'giant_win', at); if (big) ctx.cheer(times >= BIG[1] ? 1 : 0.6); const secs = winSecs(times); if (times >= 2) coins.fountain(chute, Math.min(90, Math.round(5 + times * 1.5)), secs, Math.min(1, times / 24), { wide: 1.1, v: 1.0, spread: 1.2 }); if (big) { bigOn = 1; HK.share(Math.min(3, secs)); ctx.shake(0.16); }
        if (times >= 5) pop('0', 0.25); await countUp(ctx, 0, p.pay, secs, (v) => { win.set(v); if (times >= 5) { shout.set(v); if (big) shout.look({ rz: Math.sin(T * 14) * 0.025 }); } }); }); await S.part(() => S.wait(big ? 1.5 : times >= 5 ? 0.7 : 0.4)); shout.look({ rz: 0 }); if (times >= 5) away(); on = false; R.line(null);
      }
      calm(); busy = false;
    },
    idle(dt) { idleAt -= dt; if (idleAt < 0) { idleAt = 7 + ctx.rng.next() * 6; L.mood('spin', 1.1, 'wheel'); L.mood('spin', 1.6, 'name', 'rays'); const a = wheel.rotation.z, k = 1 + ctx.rng.int(3); S.go(1.4, (u) => { if (!busy) wheel.rotation.z = a + k * TAU / 12 * (1 - (1 - u) ** 3); }); } },
    frame(dt) {
      T += dt; HK.frame(dt, T); up += clampUp(upTo - up, dt * 1.5); bow += (bent - bow) * (1 - Math.exp(-dt * (bent ? 16 : 9))); bend += (spun * 0.62 - bend) * (1 - Math.exp(-dt * 30)); spun *= Math.exp(-dt * 14); flap.rotation.z = -bend; lean += clampUp(leanTo - lean, dt * (leanTo > lean ? 1.1 : 2.2)); if (bigOn) { const k = (T * 1.6) % 1 < 0.72; sign.look({ big: 0 }); huge.look({ big: (k ? 1 : 0.94) + 0.04 * Math.sin(T * 13), tint: [0xffffff, 0xffe27a, 0xff9a5a][Math.floor(T * 5) % 3] }); } lever.rotation.x = LEVER.up + (LEVER.down - LEVER.up) * bow; H.frame(dt, { busy }); money.set(H.money); bet.set(H.bet || 5);
      R.frame(dt); L.frame(dt); X.frame(); coins.frame(dt); const k = Math.min(1.3, L.level); metal.userData.uSelf.value = 0.85 + 0.35 * k; ctx.shineOn([0.95 * k, 0.42 * k, 0.16 * k], 5.5);
    },
    restore(state) { busy = false; upTo = up = lean = 0; calm(); shout.look({ big: 0 }); win.set(''); (state.at || [0, 0, 0]).forEach((p, r) => { R.p[r] = p; }); R.still(); },
    dispose() { HK.dispose(); ctx.shineOn(null); for (const m of [L, X, coins, R]) m.dispose(); for (const m of own) { G.remove(m); m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); m.material.dispose(); } },
  }; return view;
}
const clampUp = (d, m) => Math.max(-m, Math.min(m, d));
const stage0 = (S) => S.fast;   // (a page nobody looks at rushes: nothing may go round for ever)
