// A face that moves (round 2): one mesh per person, rewritten in place. Rigid pieces (eyeballs, pupils, lids, brows, and
// what hangs on a head: a moustache, bunches, three hairs, a monocle) each have a matrix; the mouth is one surface that
// bends between shapes, laid on the head's own skin (people-build.js HEADS). One draw call a face.
// The eyes stay what they always were: googly balls that slosh. A pupil is a cap ON its ball now, so it never leaves it.

import * as THREE from 'three';
import { Mesher } from './gfx.js';
import { Field, skin } from './clay.js';
import { frontOf } from './people-build.js';

const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;

// what a mouth can be: half width, how open, corners up (or down), leaning to one side, teeth, teeth clenched, puckered
export const MOUTHS = {
  line: { w: 0.62, open: 0, smile: 0, skew: 0, teeth: 0, grit: 0 }, grin: { w: 1.02, open: 0.62, smile: 1, skew: 0, teeth: 1, grit: 0 }, smile: { w: 0.86, open: 0, smile: 0.9, skew: 0, teeth: 0, grit: 0 },
  roar: { w: 1, open: 1.15, smile: 0.5, skew: 0, teeth: 1, grit: 0 }, O: { w: 0.42, open: 0.85, smile: 0, skew: 0, teeth: 0, grit: 0 }, gasp: { w: 0.55, open: 1.25, smile: -0.2, skew: 0, teeth: 0, grit: 0 },
  frown: { w: 0.74, open: 0, smile: -1, skew: 0, teeth: 0, grit: 0 }, wail: { w: 0.95, open: 1.05, smile: -0.95, skew: 0, teeth: 0.4, grit: 0 }, smirk: { w: 0.66, open: 0, smile: 0.55, skew: 0.9, teeth: 0, grit: 0 },
  grit: { w: 0.86, open: 0.36, smile: -0.12, skew: 0, teeth: 1, grit: 1 }, wince: { w: 0.9, open: 0.3, smile: -0.7, skew: 0.3, teeth: 1, grit: 1 }, whistle: { w: 0.24, open: 0.22, smile: 0, skew: 0.5, teeth: 0, grit: 0 },
};
const KEYS = ['w', 'open', 'smile', 'skew', 'teeth', 'grit'];
const NU = 14, ROWS = 10; // columns across the mouth, rows down it (five strips: lip, teeth, dark, tongue, lip)

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();

export class Face {
  constructor(who, sp, body, mat) {
    this.who = who; this.sp = sp; this.parts = {}; this.list = []; this.src = new Mesher(); this.dirty = true;
    const e = sp.eye, skinC = new THREE.Color(sp.skin), lid = skinC.clone().multiplyScalar(0.9), m = this.src;
    // balls
    for (const s of ['R', 'L']) this.add('ball' + s, (q) => q.add(new THREE.SphereGeometry(1, 16, 12), { color: 0xffffff, grad: 0 }), (c, p) => { const k = 0.9 + 0.32 * clamp(p.y * 0.5 + 0.55, 0, 1); c.setRGB(1.12 * k, 1.12 * k, 1.1 * k); });
    // pupils: a cap turned about the ball's middle; and a glint that stays where the lamp is
    const a = Math.asin(e.pr);
    for (const s of ['R', 'L']) this.add('pupil' + s, (q) => { q.add(new THREE.SphereGeometry(1.012, 18, 4, 0, PI * 2, 0, a), { rx: PI / 2, color: 0x08080c, grad: 0 }); q.add(new THREE.SphereGeometry(1.03, 10, 2, 0, PI * 2, 0, a * 0.3), { rx: PI / 2 - a * 0.42, rz: 0, ry: -a * 0.4, color: 0xffffff, grad: 0 }); }, (c) => { if (c.r > 0.5) c.setRGB(3, 3, 3); });
    // lids: half shells that turn about the ball (upper and lower); their edge is a shade darker
    const shell = (r) => (q) => q.add(new THREE.SphereGeometry(r, 16, 7, 0, PI * 2, 0, PI / 2), { grad: 0 });
    for (const s of ['R', 'L']) { this.add('up' + s, shell(1.075), (c, p) => { const k = p.y < 0.1 ? 0.5 : 0.8 + 0.25 * p.y; c.copy(lid).multiplyScalar(k); }); this.add('lo' + s, shell(1.055), (c, p) => c.copy(lid).multiplyScalar(p.y < 0.1 ? 0.62 : 0.9)); }
    if (who === 'twitch') for (const [s, x] of [['R', -1], ['L', 1]]) this.add('lash' + s, (q) => { for (const [an, len] of [[0.35, 0.34], [0.72, 0.4], [1.1, 0.34]]) { const c0 = Math.sin(an) * x, s0 = Math.cos(an); q.rod([c0 * 1.06, 0.02, s0 * 1.06], [c0 * (1.06 + len * 0.6), 0.1, s0 * (1.06 + len * 0.5)], 0.05, { color: 0x120a0c, grad: 0, seg: 5 }); q.rod([c0 * (1.06 + len * 0.6), 0.1, s0 * (1.06 + len * 0.5)], [c0 * (1.06 + len), 0.3, s0 * (1.06 + len * 0.7)], 0.034, { color: 0x120a0c, grad: 0, seg: 5 }); } });
    // brows: a soft bent bar each, thick at the nose
    const bl = (sp.browLen || 1.5) * e.R * 0.5, bt = (sp.browTh || 0.24) * e.R * 0.62;
    for (const [s, x] of [['R', -1], ['L', 1]]) this.add('brow' + s, (q) => { const f = new Field(); f.rope([[-x * bl, -0.1 * bl, 0.004], [-x * bl * 0.3, 0.1 * bl, 0.006], [x * bl * 0.4, 0.1 * bl, 0], [x * bl, -0.2 * bl, -0.3 * bl]], [bt * 1.15, bt * 1.2, bt * 0.95, bt * 0.35], { color: sp.hair, k: 0.003 }); skin(q, f, { cell: Math.max(0.0058, bt * 0.85), ao: 0 }); });
    // what hangs on this head
    for (const [k, x] of Object.entries(body.extra)) this.add(k, x.m, null, x.at);
    this.fixed = m.n;
    // the mouth, last: its points are written by hand
    const k = this.k = sp.mscale * sp.Rh / 0.14; this.mz = 0; this.field = body.field; this.map(body.field);
    this.mouth0 = m.n; for (let r = 0; r < ROWS; r++) for (let i = 0; i <= NU; i++) { m.pos.push(0, 0, 0); m.nor.push(0, 0.1, 0.995); m.col.push(0, 0, 0); m.uv.push(0, 0); m.n++; }
    for (let r = 0; r < ROWS; r += 2) for (let i = 0; i < NU; i++) { const A = this.mouth0 + r * (NU + 1) + i, B = A + NU + 1; m.idx.push(A, B, A + 1, A + 1, B, B + 1); }
    const g = m.build(); g.boundingSphere.radius = 0.6; this.geo = g; this.p0 = Float32Array.from(g.attributes.position.array); this.n0 = Float32Array.from(g.attributes.normal.array); this.c0 = Float32Array.from(g.attributes.color.array);
    this.pa = g.attributes.position.setUsage(THREE.DynamicDrawUsage); this.na = g.attributes.normal.setUsage(THREE.DynamicDrawUsage); this.ca = g.attributes.color.setUsage(THREE.DynamicDrawUsage);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.src = null;
    this.m = { ...MOUTHS.line }; this.mv = { w: 0, open: 0, smile: 0, skew: 0, teeth: 0, grit: 0 }; this.red = 0; this.mouth(1); this.lidCol = lid;
  }
  // one rigid piece: a build function (or a Mesher), a repaint, its joint
  add(name, make, paint, at) {
    const m = this.src, a = m.n; if (make instanceof Mesher) { const i0 = m.n; m.pos.push(...make.pos); m.nor.push(...make.nor); m.col.push(...make.col); m.uv.push(...make.uv); for (const i of make.idx) m.idx.push(i + i0); m.n += make.n; } else make(m);
    if (paint) for (let i = a; i < m.n; i++) { C.setRGB(m.col[i * 3], m.col[i * 3 + 1], m.col[i * 3 + 2]); P.set(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]); paint(C, P); m.col[i * 3] = C.r; m.col[i * 3 + 1] = C.g; m.col[i * 3 + 2] = C.b; }
    const q = { name, a, b: m.n, x: NaN, key: new Float64Array(10).fill(NaN), at: at || null }; this.parts[name] = q; this.list.push(q);
  }
  // how the skin lies round the mouth (its depth on a small grid, read once)
  map(f) { const [mx, my] = this.sp.mouth, k = this.k; this.gx = 13; this.gy = 13; this.g = new Float32Array(this.gx * this.gy); this.x0 = mx - 0.075 * k; this.y0 = my - 0.085 * k; this.dx = 0.15 * k / 12; this.dy = 0.125 * k / 12; for (let j = 0; j < 13; j++) for (let i = 0; i < 13; i++) this.g[j * 13 + i] = frontOf(f, this.x0 + i * this.dx, this.y0 + j * this.dy, 0.4); }
  z(x, y) { const u = clamp((x - this.x0) / this.dx, 0, 11.999), v = clamp((y - this.y0) / this.dy, 0, 11.999), i = u | 0, j = v | 0, a = u - i, b = v - j, g = this.g, o = j * 13 + i; return lerp(lerp(g[o], g[o + 1], a), lerp(g[o + 13], g[o + 14], a), b); }

  // puts a piece where it goes: position, turn (Euler YXZ), size. Untouched pieces cost nothing.
  put(name, x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) {
    const q = this.parts[name]; if (!q) return; const K = q.key; if (K[0] === x && K[1] === y && K[2] === z && K[3] === rx && K[4] === ry && K[5] === rz && K[6] === sx && K[7] === sy && K[8] === sz) return;
    K[0] = x; K[1] = y; K[2] = z; K[3] = rx; K[4] = ry; K[5] = rz; K[6] = sx; K[7] = sy; K[8] = sz;
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz)); const e = M.elements, p = this.p0, n = this.n0, o = this.pa.array, w = this.na.array, ix = 1 / (sx * sx), iy = 1 / (sy * sy), iz = 1 / (sz * sz);
    for (let i = q.a * 3, z1 = q.b * 3; i < z1; i += 3) {
      const a = p[i], b = p[i + 1], c = p[i + 2]; o[i] = e[0] * a + e[4] * b + e[8] * c + e[12]; o[i + 1] = e[1] * a + e[5] * b + e[9] * c + e[13]; o[i + 2] = e[2] * a + e[6] * b + e[10] * c + e[14];
      const d = n[i] * ix, f = n[i + 1] * iy, g = n[i + 2] * iz; w[i] = (e[0] * d + e[4] * f + e[8] * g) * sx; w[i + 1] = (e[1] * d + e[5] * f + e[9] * g) * sx; w[i + 2] = (e[2] * d + e[6] * f + e[10] * g) * sx;
    }
    this.dirty = true;
  }
  // the mouth goes toward a shape; stiff enough to snap, loose enough to wobble
  toward(name, dt, extra = 0) {
    const T = MOUTHS[name] || MOUTHS.line; let mv = 0; const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (const k of KEYS) { const t = T[k] + (k === 'open' ? extra : 0); for (let i = 0; i < n; i++) { this.mv[k] += (520 * (t - this.m[k]) - 26 * this.mv[k]) * h; this.m[k] += this.mv[k] * h; } mv += Math.abs(this.mv[k]) + Math.abs(t - this.m[k]) * 4; }
    if (mv > 0.004) this.mouth();
  }
  mouth() {
    const { w, open, smile, skew, teeth, grit } = this.m, k = this.k, [mx, my] = this.sp.mouth, p = this.pa.array, n = this.na.array, c = this.ca.array, W = Math.max(0.12, w) * 0.05 * k, H = Math.max(0, open) * 0.05 * k, T = 0.0052 * k, th = clamp(teeth, 0, 1), gr = clamp(grit, 0, 1);
    for (let i = 0; i <= NU; i++) {
      const u = i / NU * 2 - 1, env = Math.pow(Math.max(0, 1 - u * u), 0.55), x = mx + u * W + skew * 0.008 * k, mid = my + smile * 0.024 * k * (u * u - 0.38) + skew * u * 0.012 * k + H * 0.18;
      const yU = mid + H * 0.22 * env, yL = mid - H * 0.95 * env, op = yU - yL, lip = T * (0.35 + 0.65 * env), tee = Math.min(op, (0.011 * k) * th * (0.4 + 0.6 * env)) * (1 - gr) + op * 0.47 * gr, tongue = gr > 0.5 ? op * 0.47 : op * 0.42 * env;
      const ys = [yU + lip, yU, yU, yU - tee, yU - tee, yL + tongue, yL + tongue, yL, yL, yL - lip];
      const line = gr > 0.5 && i % 2 ? 0.55 : 1;
      for (let r = 0; r < ROWS; r++) {
        const o = (this.mouth0 + r * (NU + 1) + i) * 3, y = ys[r], in3 = r > 0 && r < ROWS - 1 ? 0.0012 : 0; p[o] = x; p[o + 1] = y; p[o + 2] = this.z(x, y) + 0.0034 * k - in3 + (r === 0 || r === ROWS - 1 ? -0.0024 * k : 0);
        n[o] = u * 0.3; n[o + 1] = 0.15; n[o + 2] = 0.94;
        let R, G, B; const s = r >> 1;
        if (s === 0 || s === 4) { R = 0.2; G = 0.035; B = 0.04; } else if (s === 1) { R = G = 1.15 * line; B = 1.05 * line; } else if (s === 2) { R = 0.06; G = 0.008; B = 0.012; } else if (gr > 0.5) { R = G = 1.0 * line; B = 0.92 * line; } else { R = 0.62; G = 0.12; B = 0.14; }
        c[o] = R; c[o + 1] = G; c[o + 2] = B;
      }
    }
    this.dirty = true; this.colDirty = true;
  }
  // the lids go red with the face
  blush(red) { if (Math.abs(red - this.red) < 0.03) return; this.red = red; for (const s of ['upR', 'upL', 'loR', 'loL']) { const q = this.parts[s]; for (let i = q.a * 3; i < q.b * 3; i += 3) { this.ca.array[i + 1] = this.c0[i + 1] * (1 - 0.42 * red); this.ca.array[i + 2] = this.c0[i + 2] * (1 - 0.5 * red); } } this.colDirty = true; }
  // one eye: where it is, its size, where the pupil turns (yaw, pitch), how shut the lids are from above and below, their tilt (angry > 0)
  eye(side, x, y, z, R, yaw, pitch, up, lo, tilt, small = 1) {
    const s = side < 0 ? 'R' : 'L'; this.put('ball' + s, x, y, z, 0, 0, 0, R); this.put('pupil' + s, x, y, z, -pitch, yaw, 0, R * (small < 1 ? 1.002 : 1), R * (small < 1 ? 1.002 : 1), R); void small;
    // the edge's height on the ball: 1.25 rad up when wide open, -0.35 when shut
    const eu = lerp(1.35, -0.28, clamp(up, 0, 1)), el = lerp(-1.35, -0.26, clamp(lo, 0, 1)); this.put('up' + s, x, y, z, -eu, 0, side * -tilt * 0.0 + (side < 0 ? -tilt : tilt), R); this.put('lo' + s, x, y, z, PI - el, 0, 0, R);
    if (this.parts['lash' + s]) this.put('lash' + s, x, y, z, -eu, 0, side < 0 ? -tilt : tilt, R);
  }
  flush() { if (this.dirty) { this.pa.needsUpdate = true; this.na.needsUpdate = true; this.dirty = false; } if (this.colDirty) { this.ca.needsUpdate = true; this.colDirty = false; } }
}
