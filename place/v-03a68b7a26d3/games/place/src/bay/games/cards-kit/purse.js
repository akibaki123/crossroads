// HIS OWN CHIPS AT A TABLE, the same way of taking and holding them everywhere (both roulettes, blackjack, the plane's stand). A pile of each worth stands before him, only what he can pay; a click takes one into his hand, one more click one more,
// the wheel changes how much; the hand goes with the pointer (or a chip is dragged straight to its place); the right button puts it down again. Beside the piles a bone disc or two (last round's bets again, all of mine off), his money, what he has won.
//   const p = makePurse({ group, renderer, signs, slot, vals, at, y, r, put, drop, most, step, discs }): signs: a Signs of cards.js, slot: the first of four of its places; at(i) -> [x, z] where pile i stands (discs and numbers lie on the same line: i -1.3 and so on);
//     put(n, x, y, z, v) -> a pile worth n (v: made only of chips of that worth, so many: n / v), drop(pile): the table's own chips; discs: ['again', 'double', 'clear'];
//     tall: chips a pile at most; disc(k), plate(0 his money, 1 what he won) -> [x, z] when they don't lie on the piles' line
//   p.over(x, z) the pointer on the table's top, null: gone · p.down() -> 'take' | 'again' | 'double' | 'clear' | null · p.up() -> true: a chip was dragged from its pile · p.wheel(d) · p.begin(dt) first, then p.ring() and p.mark() as many as wanted, then p.frame() · p.back() all of the hand down · p.sum what is in the hand
//   p.frame(dt, { on: he sits there, open: he can lay, gold, can: { again, clear }, snap: [x, y, z] the place the hand is over, won, nag }) every picture · p.ring(x, y, z, r, k, 0xcolour) in it: a soft ring of light on the table
import * as THREE from 'three';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let ART = null; function art() { // six pictures: a ring of light, a pool of light, the arrow that comes round again, the little rake, a hand that waves, x2
  if (ART) return ART; const c = canvas(1536, 256), x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round';
  { const g = x.createRadialGradient(128, 128, 78, 128, 128, 126); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.36, 'rgba(255,255,255,.25)'); g.addColorStop(0.46, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(255,255,255,1)'); g.addColorStop(0.7, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
  { const g = x.createRadialGradient(384, 128, 4, 384, 128, 126); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.5, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(256, 0, 256, 256); }
  for (const k of [2, 3, 5]) { const X = k * 256 + 128; x.fillStyle = '#f1e4c6'; x.beginPath(); x.arc(X, 128, 118, 0, 7); x.fill(); x.strokeStyle = '#9c7a48'; x.lineWidth = 7; x.beginPath(); x.arc(X, 128, 112, 0, 7); x.stroke(); }
  x.strokeStyle = x.fillStyle = '#1f6a4a'; x.lineWidth = 24; x.beginPath(); x.arc(640, 130, 58, -0.35, 4.3); x.stroke(); x.save(); x.translate(640 + Math.cos(-0.35) * 58, 130 + Math.sin(-0.35) * 58); x.rotate(-0.42); x.beginPath(); x.moveTo(-38, 10); x.lineTo(38, 10); x.lineTo(2, -40); x.closePath(); x.fill(); x.restore();
  x.save(); x.translate(896, 128); x.rotate(0.6); x.strokeStyle = '#6a3518'; x.lineWidth = 16; x.beginPath(); x.moveTo(0, -84); x.lineTo(0, 30); x.stroke(); x.fillStyle = '#a3222a'; x.beginPath(); x.roundRect(-62, 24, 124, 34, 9); x.fill(); x.restore();
  x.save(); x.translate(1152, 128); x.fillStyle = x.strokeStyle = '#fff'; x.beginPath(); x.roundRect(-34, -8, 68, 66, 24); x.fill(); x.lineWidth = 15; for (const [a, b, d, e] of [[-26, 0, -34, -48], [-9, -4, -12, -68], [9, -4, 11, -66], [26, 0, 32, -44], [30, 38, 58, 8]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); } x.lineWidth = 9; for (const s of [-1, 1]) for (const r of [84, 104]) { x.beginPath(); x.arc(0, 0, r, s > 0 ? -0.5 : Math.PI - 0.5, s > 0 ? 0.5 : Math.PI + 0.5); x.stroke(); } x.restore();
  x.fillStyle = '#8a5a00'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 128px "Arial Black", "Trebuchet MS", "DejaVu Sans", sans-serif'; x.fillText('×2', 1408, 134, 176);
  ART = new THREE.CanvasTexture(c); ART.colorSpace = THREE.NoColorSpace; ART.anisotropy = 8; return ART;
}
const N = 40, CELL = { ring: 0, pool: 1, again: 2, clear: 3, palm: 4, double: 5 };
export function makePurse({ group, signs, slot = 0, vals, at, y, r, put, drop, most = 500, step = 1, discs = ['again', 'clear'], first = vals.length, size = 0.12, disc = null, plate = null, tall = 6 }) {
  const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), look = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2), tint = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); look.setUsage(THREE.DynamicDrawUsage); tint.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aLook', look); g.setAttribute('aTint', tint);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { m: { value: art() } }, vertexShader: 'attribute vec2 aLook; attribute vec3 aTint; varying vec2 u; varying float a; varying vec3 c; void main() { u = vec2((aLook.x + .004 + uv.x * .992) / 6., uv.y); a = aLook.y; c = aTint; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D m; varying vec2 u; varying float a; varying vec3 c; void main() { vec4 t = texture2D(m, u); gl_FragColor = vec4(t.rgb * c, t.a * a); }' });
  const mesh = new THREE.InstancedMesh(g, mat, N); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.count = 0; group.add(mesh); const M4 = new THREE.Matrix4(), col = new THREE.Color();
  let k = 0, sum = 0, hot = null, px = null, drag = false, L = [], held = null, key = '', T = 0, gold = 0, nag = 0, lift = 0; const discAt = (d) => (disc ? disc(discs.indexOf(d)) : at(first + 0.12 + discs.indexOf(d) * 1.02)), room = () => Math.floor(Math.min(most, gold) / step) * step;
  const quad = (cell, x, h, z, s, a, c = 0xffffff, turn = 0) => { if (k >= N || a <= 0) return; M4.makeRotationY(turn).scale(new THREE.Vector3(s, 1, s)).setPosition(x, h, z); mesh.setMatrixAt(k, M4); look.setXY(k, CELL[cell], a); col.set(c).convertLinearToSRGB(); tint.setXYZ(k++, col.r, col.g, col.b); };
  const P = {
    mesh, vals, get sum() { return sum; }, set sum(n) { sum = n; key = ''; }, get hot() { return hot; }, get px() { return px; }, get held() { return held; }, at, discAt,
    over(x, z) { hot = null; px = x === null || x === undefined ? null : [x, z]; if (!px) return null; vals.forEach((v, i) => { const [a, b] = at(i); if (v <= gold - sum && Math.hypot(a - x, b - z) < r * 1.18) hot = i; }); for (const d of discs) { const [a, b] = discAt(d); if (P.can && P.can[d] && Math.hypot(a - x, b - z) < r * 1.25) hot = d; } return hot; },
    down() { drag = false; if (hot === null) return null; if (typeof hot === 'string') return hot; const v = vals[hot]; if (sum + v > room()) return null; sum += v; drag = true; key = ''; return 'take'; },
    up() { const d = drag; drag = false; return d && hot === null; }, back() { sum = 0; key = ''; }, nag() { nag = 1; },
    wheel(d) { const L_ = vals.filter((v) => v <= room()); if (!L_.length) return; if (d > 0) sum = L_.find((v) => v > sum) ?? Math.max(sum, L_[L_.length - 1]); else sum = [...L_].reverse().find((v) => v < sum) ?? L_[0]; key = ''; },
    ring(x, h, z, s, a, c = 0xffd98a) { quad('ring', x, h, z, s * 1.62, a, c); },
    mark(cell, x, h, z, s, a, c = 0xffffff, turn = 0) { quad(cell, x, h, z, s, a, c, turn); },   // (any of the five, turned)
    begin(dt) { k = 0; T += dt; },
    frame(dt, o) {
      gold = o.gold; P.can = o.on && o.open ? o.can || {} : null; if (!o.on) { sum = 0; hot = null; px = null; } if (sum > room()) sum = Math.max(0, room()); if (!o.open) { hot = null; drag = false; } nag = Math.max(0, nag - dt * 1.4);
      const live = o.on && o.open, show = live ? sum : 0, q = o.on ? [gold, show, o.at0 || ''].join() : ''; if (q !== key) { key = q; for (const p of L) drop(p[0]); L = []; if (held) drop(held); held = null; if (o.on) { vals.forEach((v, i) => { const n = Math.min(tall, Math.floor((gold - show) / v)); if (n < 1) return; const [x, z] = at(i); L.push([put(n * v, x, y, z, v), i]); }); if (show) held = put(show, 0, -9, 0); } }
      for (const [p, i] of L) { const w = live && hot === i ? r * 0.3 : 0; if (Math.abs(p.y - y - w) > 1e-4) { p.y += (y + w - p.y) * (1 - Math.exp(-dt * 22)); p.moved && p.moved(); } }
      if (held) { const s = o.snap || (px ? [px[0], y, px[1]] : null); lift += ((o.snap ? r * 0.55 : r * 1.5) - lift) * (1 - Math.exp(-dt * 18)); held.y = s ? s[1] + lift : -9; if (s) { held.x = s[0]; held.z = s[2] - (o.snap ? 0 : r * 1.5); } held.moved && held.moved(); }
      const S = (i, text, x, h, z, kind, sz = size) => signs.set(slot + i, text, x, h, z, kind, sz), [mx, mz] = plate ? plate(0) : at(-1.35); S(0, o.on ? String(gold) : '', mx, y + r * 0.5, mz, 'n', size * 1.15);
      { const [wx, wz] = plate ? plate(1) : [mx, mz - r * 1.9]; S(1, o.on && o.won ? '+' + o.won : '', wx, y + r * 0.9, wz, 'good', size * 1.25); }
      S(2, live && held && (o.snap || px) ? (o.tip ? `${sum} · ${o.tip}` : '' + sum) : '', held ? held.x : 0, held ? held.y + r * 0.9 : 0, held ? held.z - r * 1.35 : 0, 'on', size * (o.tip ? 1.2 : 1));
      if (live) { // what to touch: nothing in his hand and nothing laid: the piles call, one after another; what lies under the pointer shines
        const calls = !sum && o.nag !== false; L.forEach(([, i], j) => { const [x, z] = at(i), u = calls ? 0.28 + 0.4 * Math.max(0, Math.sin(T * 3.4 - j * 0.55)) + nag * 0.5 * Math.abs(Math.sin(T * 16)) : 0, h = hot === i ? 1 : u; if (h > 0.02) quad('ring', x, y + 0.0012, z, r * 1.62, Math.min(1, h), hot === i ? 0xfff0c0 : 0xffcf6a); });
        for (const d of discs) if (P.can[d]) { const [x, z] = discAt(d), on = hot === d; quad('pool', x + 0.004, y + 0.0008, z + 0.006, r * 1.35, 0.55, 0x000000); quad(d, x, y + (on ? r * 0.25 : r * 0.08), z, r * (on ? 1.12 : 1), 1, on ? 0xffffff : 0xe4dccb); } }
      mesh.count = k; mesh.instanceMatrix.needsUpdate = look.needsUpdate = tint.needsUpdate = true;
    },
    dispose() { mesh.removeFromParent(); g.dispose(); mat.dispose(); mesh.dispose(); },
  };
  return P;
}
