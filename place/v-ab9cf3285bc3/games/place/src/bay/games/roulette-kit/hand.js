// THE ROULETTE KIT, his hand: all he does at a cloth with the mouse. His chips stand before him (cards-kit/purse.js); a chip in the hand is laid where he clicks or lets go, the right button takes one of his up again (or puts the hand down),
// a bone disc lays last round's bets again, one with x2 on it lays as much again on all that lies there of his (up to the most a place takes), another takes all of his off; what lies there of his has a gold ring and its sum. Quiet keys: R or Space again, F double, C off.
//   const hand = makeHand(ctx, { group, chips, cloth, cols, look: () => ({ open, seat, piles, id, at0 }), at(i), y, r, size, tag(on) }): look(): may he lay, his chair, the piles on the cloth (Map on -> pile), id a name for where his chips stand now
//   hand.point(ray, type) hand.key(code) hand.go() hand.wheel(d) for the game's look · hand.hover the bet under the pointer · hand.frame(dt) before chips.frame · hand.closed(mine) no more bets · hand.home(k) where chips he won go to · hand.won(n)
import * as THREE from 'three';
import { Signs } from '../cards-kit/cards.js';
import { makePurse } from '../cards-kit/purse.js';
import { inChips } from './chips.js';
import { split } from './rules.js';
const VALS = [1, 5, 10, 50, 100, 500], OWN = 16;
// a purse (cards-kit/purse.js) out of this kit's chips; o: what makePurse takes, chips, colour() of his chips
export function chipPurse({ chips, colour, ...o }) { const S0 = o.r / chips.r, show = (p) => { p.s = p.y < -5 ? 0 : p.size; chips.touch(); }; return makePurse({ ...o, put: (n, x, h, z, v) => { const p = chips.add(x, h, z, (v ? Array(n / v).fill(v) : inChips(n, 7)).map((q) => [q, colour()])); p.size = v ? S0 : S0 * 1.04; p.moved = () => show(p); show(p); return p; }, drop: (p) => chips.drop(p) }); }
export function makeHand(ctx, { group, chips, cloth, cols, look, at, y, r, size = 0.1, tag, most = 1e9 }) {
  const signs = new Signs(group, 4 + OWN), big = () => ctx.machine(), mine = () => big().bets.filter((b) => b.who === ctx.me), sumOf = (l) => l.reduce((a, b) => a + b.n, 0), go = (h) => ({ ask: h }), chunks = (l) => l.flatMap(({ on, n }) => { const o = []; for (; n > 0; n -= 500) o.push({ on, n: Math.min(500, n) }); return o; });
  const purse = chipPurse({ discs: ['again', 'double', 'clear'], group, chips, signs, vals: VALS, at, y, r, size, colour: () => cols(Math.max(0, look().seat)) });
  let hover = null, last = [], won = 0, nagged = false, twice = null, T = 0; const PL = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), R = new THREE.Ray(), inv = new THREE.Matrix4(), hit = new THREE.Vector3();
  const again = () => { const n = sumOf(last); if (!n || n > ctx.purse()) { purse.nag(); return true; } won = 0; return go({ k: 'play', bets: chunks(last) }); }, clear = () => (mine().length ? go({ k: 'back', all: true }) : true), lay = (on) => { won = 0; nagged = true; return go({ k: 'play', bets: [{ on, n: purse.sum }] }); };
  // x2: what lies there of his once more. A second click before the first one lies (the line is slow) is the same click
  const more = () => mine().map(({ on, n }) => ({ on, n: Math.min(n, most - n) })).filter((b) => b.n > 0), can2 = () => { const n = sumOf(more()); return n > 0 && n <= ctx.purse(); };
  const double = () => { if (!mine().length) return true; if (!can2()) { purse.nag(); return true; } if (twice && twice.b === sumOf(mine()) && T < twice.t) return true; twice = { b: sumOf(mine()), t: T + 1.2 }; won = 0; return go({ k: 'play', bets: chunks(more()) }); };
  const H = {
    purse, get hover() { return hover; }, get last() { return last; },
    over(h) { hover = h; },
    point(ray, type) {
      const L = look(); if (!L.open) { hover = null; purse.over(null); return null; } const c = cloth.at(ray, group), on = c ? c.cloth + ':' + c.on : null; R.copy(ray.ray).applyMatrix4(inv.copy(group.matrixWorld).invert()); PL.constant = -y; const p = R.intersectPlane(PL, hit); const hot = p ? purse.over(p.x, p.z) : purse.over(null); hover = hot === null ? on : null;
      if (type === 'back') { const b = hover && mine().find((q) => q.on === hover); if (b) return go({ k: 'back', on: b.on, n: Math.min(b.n, purse.sum || b.n) }); purse.back(); return null; }
      if (type === 'pointerdown') { const d = purse.down(); if (d === 'take') { ctx.sound('bet', ctx.at); return null; } if (d === 'again') return again(); if (d === 'double') return double(); if (d === 'clear') return clear(); if (hover) { if (purse.sum) return lay(hover); purse.nag(); } return null; }
      if (type === 'pointerup') return purse.up() && hover && purse.sum ? lay(hover) : null;
      return hot !== null || (hover && purse.sum) ? {} : null;   // (a pointing finger, nothing more)
    },
    key(code) { if (code === 'KeyR') return look().open ? again() : true; if (code === 'KeyC') return look().open ? clear() : true; if (code === 'KeyF') return look().open ? double() : true; return null; },
    go: () => (look().open && !mine().length ? again() : true), wheel(d) { if (look().open) purse.wheel(d); return true; },
    closed(l) { if (l.length) last = l.map(({ on, n }) => ({ on, n })); won = 0; hover = null; nagged = false; }, won(n) { won = n; }, home: (k = 0) => at(1 + (k % 3) * 1.1),
    frame(dt) {
      T += dt; const L = look(), me = ctx.mine(), l = me ? mine() : []; purse.begin(dt); if (!me) { hover = null; nagged = false; won = 0; } const open = me && L.open, snap = open && hover && purse.sum ? (() => { const [x, z] = cloth.spot(...split(hover)), u = L.piles.get(hover); return [x, y + (u ? u.k.length : 0) * chips.h, z]; })() : null;
      let i = 0; if (me) for (const p of L.piles.values()) { const b = p.on && L.mine.find((q) => q.on === p.on); if (!b) continue; purse.ring(p.x, y + 0.0015, p.z, chips.r * 1.08, 0.95); if (i < OWN && !(snap && hover === p.on)) signs.set(4 + i++, String(L.mine.reduce((a, q) => a + (q.on === p.on ? q.n : 0), 0)), p.x, y + p.k.length * chips.h + chips.r * 0.5, p.z + chips.r * 1.3, 'on', size * 0.66); } for (; i < OWN; i++) signs.set(4 + i, '');
      purse.frame(dt, { on: me, open, gold: ctx.purse(), at0: L.id + '|' + L.seat, can: { again: last.length > 0 && !l.length && sumOf(last) <= ctx.purse(), double: can2(), clear: l.length > 0 }, snap, tip: hover ? tag(hover) : '', won, nag: !nagged && !l.length });
      signs.mesh.visible = me;
    },
    // (for the tests: where a thing to touch is, in the table's frame)
    spot(what) { const [x, z] = typeof what === 'number' ? at(VALS.indexOf(what)) : purse.discAt(what); return [x, y + 0.01, z]; },
    dispose() { purse.dispose(); signs.dispose(); },
  };
  return H;
}
