// THE COLD (his 1 Jan 2027: "this view can be much more icy ... like ice has no reason to be here at all"). It comes from the mammoth and lies round him:
// one number for every spot, 1 at him and 0 in the town, and everything here asks it: the rock's colours (rock.js), snow on whatever looks up and
// rime down the rock (mat.js, FROST), the plates of ice on the sea and the slush between them (SEA_ICE, water.js), the great icicles, the towers, the mist. Sketch units.
import { SEA, LAND, SHR, TAU, rng, hsh, noise, clamp, sstep, lerp, sdPoly } from './lib.js';

const AT = [-46, 16, 15], NEAR = 11, FAR = 37;   // (him; as far as NEAR all is frozen, at FAR nothing is)
const W = { west: 0.4, up: 0.5, sea: 0.45 };   // (the cold goes farther out to sea, away from the town and up the rock than towards the town)
export const coldAt = (x, y, z) => { const dx = (x - AT[0]) * (x < AT[0] ? W.west : 1), dy = Math.max(0, y - AT[1]) * W.up, dz = (z - AT[2]) * (z > AT[2] ? W.sea : 0.75); return 1 - sstep(NEAR, FAR, Math.hypot(dx, dy, dz)); };
const f = (v) => v.toFixed(3);
export const COLD = `float coldAt(vec3 p) { vec3 d = p - vec3(${AT.map(f).join(', ')}); d.x *= d.x < 0.0 ? ${f(W.west)} : 1.0; d.y = max(0.0, d.y) * ${f(W.up)}; d.z *= d.z > 0.0 ? ${f(W.sea)} : 0.75; return 1.0 - smoothstep(${f(NEAR)}, ${f(FAR)}, length(d)); }\n`;
// in mat.js, where the stuff is known (m, c, n, uv, p, wet, far, room)
export const FROST = `
  if ((m == 4 || m == 6 || m == 14) && !room && p.x < -20.0) shine += c * vec3(0.04, 0.135, 0.25) * coldAt(p);   // (the ice has a light of its own, the evening alone makes it grey)
  if (m != 6 && m != 13 && m != 14 && !(m == 2 && abs(n.y) > 0.5) && !room && p.x < -8.0) { float k = coldAt(p); if (k > 0.01) { float a = ns(uv * 0.45 + 3.0), b = ns(uv * 1.9), q = a * 0.6 + b * 0.28 + ns(uv * 6.0) * 0.12;
    if (m == 4 || m == 2) { float run = ns(vec2(uv.x * 1.7, uv.y * 0.16 + 5.0)) * 0.6 + ns(vec2(uv.x * 5.0, uv.y * 0.5)) * 0.4, rime = smoothstep(0.78 - 0.34 * k, 0.95 - 0.3 * k, run) * smoothstep(0.1, 0.5, k); c = mix(c, vec3(0.5, 0.74, 0.95) * (0.8 + 0.4 * b), rime * 0.75); wet = max(wet, k * 0.3 * (1.0 - rime)); }
    float sn = smoothstep(0.0, 0.16, n.y - (m == 4 ? 1.02 - 0.86 * k : 1.3 - 0.75 * k) + (q - 0.5) * 0.9) * smoothstep(0.03, 0.2, k);
    c = mix(c, vec3(0.78, 0.9, 1.0) * (0.9 + 0.13 * a + 0.05 * b), sn); if (m == 4) shine += vec3(0.06, 0.12, 0.19) * sn * k; wet *= 1.0 - sn; } }`;
// in water.js, the grease of ice between the plates (p, c, d: how far the shore is)
export const SEA_ICE = `
        if (p.x < -20.0) { float t = min(length(p - vec2(-75.0, 46.0)) - 6.0, length(p - vec2(-71.0, 60.0)) - 4.4), far1 = mix(1.5, 17.0, smoothstep(-25.0, -46.0, p.x)), u = min(d / far1 + smoothstep(11.0, 14.5, d), max(0.0, t) / 8.0);
          if (u < 1.2) { float fine = 1.0 - smoothstep(0.25, 0.9, foot * 1.6), w = ns(p * 0.35 + vec2(uTime * 0.03, 0.0)) * 0.6 + mix(0.5, ns(p * 1.7 - uTime * 0.05), fine) * 0.4, g = smoothstep(u - 0.12, u + 0.2, w * 1.15) * step(0.0, d + 1.0); vec3 slush = vec3(0.16, 0.34, 0.47) * (0.75 + 0.5 * w) + sky * 0.16; c = mix(c, slush, g * 0.8 * (1.0 - 0.5 * u)); } }`;

const STACKS = [[-75, 46, 15, 5], [-71, 60, 7, 3.4]];   // (the two towers in the sea, as rock.js has them: x, z, h, r)
// how far out on the ice a spot of the sea is: 0 at the quay and at the towers' feet, 1 where the last floes drift
const seaOut = (x, z) => { const l = sdPoly(LAND, x, z), R = lerp(1.5, 17, sstep(-25, -46, x)); let u = Math.max(0, l) / R; for (const [a, b, , r] of STACKS) u = Math.min(u, Math.max(0, Math.hypot(x - a, z - b) - r * 1.2) / 8); return u; };

export function buildFrost(c, rock) {
  const P = c.pile('ice'), r = rng(83);
  // a spike of ice with hard edges: foot, top, how thick, its sides
  const spike = (a, b, w, col, n = 5, blunt = 0.07) => { const q = r() * TAU, V = [], R = [[0, w], [0.38, w * 0.66], [1, w * blunt]].map(([t, k]) => Array.from({ length: n }, (_, i) => { const e = q + i / n * TAU + (r() - 0.5) * 0.5, s = k * (0.8 + r() * 0.4); return [a[0] + (b[0] - a[0]) * t + Math.cos(e) * s, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + Math.sin(e) * s]; })); for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const o = (i + 1) % n; V.push(...R[j][i], ...R[j + 1][o], ...R[j][o], ...R[j][i], ...R[j + 1][i], ...R[j + 1][o]); } for (let i = 1; i + 1 < n; i++) V.push(...R[2][0], ...R[2][i + 1], ...R[2][i]); P.tris(V, col, { m: 'ice' }); };
  // ---------- the sea, frozen from the quay outwards: one sheet that has cracked into plates, the gaps wider and the plates fewer the farther out ----------
  const G = 3.3, X0 = -88, Z0 = 24, NX = 20, NZ = 15, seed = (i, j) => [X0 + (i + 0.5 + (hsh(i, j, 1) - 0.5) * 0.8) * G, Z0 + (j + 0.5 + (hsh(i, j, 2) - 0.5) * 0.8) * G], T = [], K = [], tri = (a, b, d, col) => { T.push(...a, ...b, ...d); K.push(col); }, four = (a, b, d, e, col) => { tri(a, b, d, col); tri(a, d, e, col); };
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    const [x, z] = seed(i, j), u = seaOut(x, z), land = sdPoly(LAND, x, z); if (x > -25.5 || land < -1.6 || u > 1.05 || hsh(i, j, 3) < (u - 0.3) * 1.15 || STACKS.some(([a, b, , q]) => Math.hypot(x - a, z - b) < q * 0.7)) continue;
    let poly = [[x - 4, z - 4], [x + 4, z - 4], [x + 4, z + 4], [x - 4, z + 4]]; const gap = 0.07 + u * u * 0.75 + (hsh(i, j, 4) - 0.3) * 0.12;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a || b) { const q = seed(i + a, j + b), nx = q[0] - x, nz = q[1] - z, l = Math.hypot(nx, nz), lim = l / 2 - Math.max(0.04, gap), h = ([X, Z]) => ((X - x) * nx + (Z - z) * nz) / l - lim, out = []; for (let k = 0; k < poly.length; k++) { const A = poly[k], B = poly[(k + 1) % poly.length], ha = h(A), hb = h(B); if (ha <= 0) out.push(A); if ((ha <= 0) !== (hb <= 0)) { const t = ha / (ha - hb); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); } } poly = out; if (!poly.length) break; }
    poly = poly.filter((p, k) => { const o = poly[(k + 1) % poly.length]; return Math.hypot(p[0] - o[0], p[1] - o[1]) > 0.18; }); if (poly.length < 3) continue;
    const top = SEA + 0.3 + hsh(i, j, 5) * 0.16 - u * 0.1, mx = poly.reduce((s, p) => s + p[0], 0) / poly.length, mz = poly.reduce((s, p) => s + p[1], 0) / poly.length, lie = (hsh(i, j, 6) - 0.5) * 0.05 * (1 + u), lie2 = (hsh(i, j, 7) - 0.5) * 0.05 * (1 + u), y = (p) => top + (p[0] - mx) * lie + (p[1] - mz) * lie2;
    const col = ['#cfeaf8', '#e6f5fc', '#b4dcf0', '#dcf0fa'][Math.floor(hsh(i, j, 8) * 4)], N = poly.length, inn = poly.map((p) => { const l = Math.hypot(p[0] - mx, p[1] - mz), k = 1 - Math.min(0.5, 0.26 / l); return [mx + (p[0] - mx) * k, mz + (p[1] - mz) * k]; });
    for (let k = 0; k < N; k++) { const o = (k + 1) % N, A = poly[k], B = poly[o], a = inn[k], b = inn[o]; tri([mx, top + 0.02, mz], [b[0], y(b), b[1]], [a[0], y(a), a[1]], col); four([a[0], y(a), a[1]], [b[0], y(b), b[1]], [B[0], y(B) - 0.1, B[1]], [A[0], y(A) - 0.1, A[1]], '#f2faff'); four([A[0], y(A) - 0.1, A[1]], [B[0], y(B) - 0.1, B[1]], [B[0], SEA - 0.45, B[1]], [A[0], SEA - 0.45, A[1]], '#79bbdc'); }
    // where the plates have been pushed up against each other and against the quay: broken ice
    if (u < 0.55 && land > 0.4 && hsh(i, j, 9) < 0.42) { const A = poly[0], n = 1 + Math.floor(hsh(i, j, 10) * 3); for (let k = 0; k < n; k++) P.rock(0.28 + r() * 0.34, ['#a8d4ee', '#e4f5fd', '#8cc4e4'][k % 3], A[0] + (r() - 0.5) * 0.9, top + 0.06, A[1] + (r() - 0.5) * 0.9, { m: 'ice', rx: r() * 6, ry: r() * 6, sy: 0.7 }); }
  }
  P.tris(T, K, { m: 'ice' });
  // (only to look at, like the floes: nobody swims here, main.js carries who falls in back to where he stood; on ice he could stand on he would be caught, the quay is too high)

  // ---------- the two towers: a collar of ice at the foot, icicles under a heavy cap ----------
  for (const [x, z, h, q] of STACKS) {
    const n = 13, ring = (rad, y, s) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, k = rad * (1 + 0.22 * (hsh(i, s, x) - 0.5)); return [x + Math.cos(a) * k, y + (s ? (hsh(i, s + 5, z) - 0.3) * h * 0.14 : 0), z + Math.sin(a) * k]; }), A = ring(q * 1.5, SEA - 0.3, 0), B = ring(q * 1.26, h * 0.1, 1), D = ring(q * 0.86, h * 0.26, 2), U = [], C = [];
    for (let i = 0; i < n; i++) { const o = (i + 1) % n, put = (a, b, d, e, col) => { U.push(...a, ...d, ...b, ...a, ...e, ...d); C.push(col, col); }; put(A[i], A[o], B[o], B[i], i % 3 ? '#8cc8e8' : '#b8e0f4'); put(B[i], B[o], D[o], D[i], i % 2 ? '#c4e6f6' : '#9cd0ec'); }
    P.tris(U, C, { m: 'ice' });
    // spires of ice that lean on it, the snow on its top no wider than the rock, a few icicles on its ledges
    const at = (y) => [x + y / h * 2, q * (1.1 - 0.7 * y / h)];
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r() * 0.5, l = h * (0.2 + r() * 0.34), k = q * (0.95 + r() * 0.3); spike([x + Math.cos(a) * k, SEA - 0.3, z + Math.sin(a) * k], [x + Math.cos(a) * k * (i % 2 ? 1.25 : 0.95), SEA + l, z + Math.sin(a) * k * (i % 2 ? 1.25 : 0.95)], 0.4 + l * 0.16, ['#c9eaf9', '#8ccbec', '#e2f5fd'][i % 3]); }
    P.ico(q * 0.4, '#f4fbff', x + 1.9, h + 0.05, z, { sy: 0.45, m: 'snow' }, 1);
    for (let i = 0; i < 14; i++) { const a = r() * TAU, y = h * (0.5 + r() * 0.42), l = (0.06 + r() * 0.12) * h, [ax, k] = at(y); P.cyl(0.02, 0.08 + l * 0.07, l, i % 2 ? '#d9f1fb' : '#a9d8f0', ax + Math.cos(a) * k, y - l, z + Math.sin(a) * k, { m: 'ice', rx: Math.PI, open: true }, 5); }
  }

  // small bergs frozen into the sheet, and icicles along the quay's edge
  for (const [x, z, h] of [[-65.5, 52, 3.4], [-62, 44.5, 2.4], [-54, 49, 2.0], [-79, 54, 3]]) for (let i = 0; i < 4; i++) { const a = i * 1.9 + x, k = i ? h * 0.42 : 0, l = h * (i ? 0.35 + r() * 0.3 : 1); spike([x + Math.cos(a) * k, SEA - 0.2, z + Math.sin(a) * k], [x + Math.cos(a) * k * 1.5 + (r() - 0.5) * l * 0.5, SEA + l, z + Math.sin(a) * k * 1.5 + (r() - 0.5) * l * 0.5], l * 0.5, ['#c9eaf9', '#8ccbec', '#e2f5fd', '#a8d8f0'][i], 6, 0.16); }
  for (let i = 0; i + 1 < SHR.length; i++) { const A = SHR[i], B = SHR[i + 1]; if (A[0] > -24 || A[0] < -58) continue; const ux = B[0] - A[0], uz = B[1] - A[1], L = Math.hypot(ux, uz); for (let t = r() * 0.3; t < 1; t += 0.42 / L) { const l = 0.25 + r() ** 2 * 0.95, w = 0.36; P.cyl(0.01, 0.05 + l * 0.06, l, i % 2 ? '#d9f1fb' : '#a9d8f0', A[0] + ux * t - uz / L * w, 0.96 - l, A[1] + uz * t + ux / L * w, { m: 'ice', rx: Math.PI, open: true }, 4); } }

  // ---------- the rock over him: icicles as long as a house where it hangs over ----------
  { const used = [], U = rock.unders.map((q, i) => [hsh(i, 3), q]).sort((a, b) => a[0] - b[0]); let n = 0;
    for (const [, [x, y, z]] of U) { if (n >= 120) break; const k = coldAt(x, y, z); if (k < 0.3 || y < 13 || z < -14 || used.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.5)) continue;
      const him = Math.hypot(x + 45, z - 15) < 14 ? 27 : 7, l = Math.min(y - him, (1.8 + hsh(n, 9) ** 2 * 8.5) * (0.35 + 0.65 * k)); if (l < 1.2) continue; used.push([x, z]); n++;
      P.cyl(0.02, 0.24 + l * 0.085, l, ['#d9f1fb', '#a9d8f0', '#c2e6f7'][n % 3], x, y - l + 0.7, z, { m: 'ice', rx: Math.PI, open: true }, 6); for (const s of [-1, 1]) if (l > 3) P.cyl(0.02, 0.12 + l * 0.04, l * 0.45, '#cdebf9', x + s * (0.3 + l * 0.06), y - l * 0.45 + 0.7, z + s * 0.2, { m: 'ice', rx: Math.PI, open: true }, 5); } }

  // ---------- the air: mist that crawls over the ice, more snow, the ice's own blue light on the rock round him ----------
  for (let i = 0, n = 0; i < 400 && n < 34; i++) { const x = -82 + r() * 54, z = 24 + r() * 42, u = seaOut(x, z); if (u > 1 || sdPoly(LAND, x, z) < 0.5) continue; n++; c.puff({ at: [x, SEA + 1.1 + r() * 0.5, z], size: 2.6 + r() * 2.2, color: '#a9c6ea', a: 0.34 * (1 - 0.5 * u), kind: -1, phase: r() }); }
  for (const [x, y, z, s] of [[-54, 2.2, 19, 2.6], [-55, 2, 24, 2.4], [-57, 2, 31, 2.6], [-61, 2, 37, 2.6]]) for (let k = 0; k < 2; k++) c.puff({ at: [x, y, z], size: s, color: '#a9c6ea', a: 0.26, kind: -1, phase: (k + r()) / 2 });
  for (let i = 0; i < 150; i++) c.puff({ at: [-80 + r() * 56, 12 + r() * 4, 18 + r() * 40], size: 0.06 + r() * 0.08, color: '#f4f8ff', a: 0.85, kind: 6, phase: r() });
  for (const [x, y, z, p, d] of [[-54, 18, 12, 1.3, 20], [-36, 17, 6, 1.1, 17], [-46, 30, 9, 1.5, 22], [-57, 12, 26, 1.0, 16]]) c.lamp(x, y, z, '#4fa8ff', p, d);
}
