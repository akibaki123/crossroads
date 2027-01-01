// The dog himself: one skinned mesh made here (skins drawn round bones, 1 draw) and how he moves. His own frame: x along the wall to the right, y up from the shelf he stands on, z out to the player; x 0 is the left edge of the window in his
// belly, which is `len` long. What lies between his hips and his chest only gets longer. pose in numbers (see `now`), all of it goes softly to `to`; what springs (ears, tail, tag) springs by itself.
import * as THREE from 'three';
import { Heap, skin, cone, melt, shiny, clamp, mix, sm } from './kit.js';
export const CW = 0.535, CH = 0.56, MID = 1.35, LEN0 = CW * 3;                           // m: a cell, the middle of the window over the shelf, how long the belly is with three reels
const V = THREE.Vector3, D = 0.42, HY = 0.98, R = 0.4;                                  // his body: half as deep, half as high, how round
export const front = (y) => { const a = Math.abs(y - MID) - (HY - R); return a <= 0 ? D : D - R + Math.sqrt(Math.max(0.0004, R * R - a * a)); };   // how far out his side is, at a height
const XC = LEN0 + 0.2, H0 = [XC + 0.5, 2.62, 0.2], N0 = [XC + 0.2, 2.02, 0.05];
// ---- bones: [name, its parent, where it begins in his frame as he stands]
const HH = (x, y, z) => [H0[0] + x, H0[1] + y, H0[2] + z];
const B = [['hips', null, [0, 0, 0]], ['chest', null, [LEN0, 0, 0]], ['neck', 'chest', N0], ['head', 'neck', H0], ['jaw', 'head', HH(0, -0.17, 0.16)], ['lidL', 'head', HH(0.17, 0.12, 0.3)], ['lidR', 'head', HH(-0.17, 0.12, 0.3)], ['browL', 'head', HH(0.17, 0.27, 0.34)], ['browR', 'head', HH(-0.17, 0.27, 0.34)],
  ['earL', 'head', HH(0.3, 0.2, -0.04)], ['ear2L', 'earL', HH(0.43, -0.12, -0.02)], ['earR', 'head', HH(-0.3, 0.2, -0.04)], ['ear2R', 'earR', HH(-0.43, -0.12, -0.02)],
  ['tail0', 'hips', [-0.5, 1.95, 0]], ['tail1', 'tail0', [-0.68, 2.14, 0]], ['tail2', 'tail1', [-0.82, 2.36, 0]], ['tail3', 'tail2', [-0.9, 2.6, 0]],
  ['legHF', 'hips', [-0.34, 0.55, 0.27]], ['pawHF', 'legHF', [-0.37, 0.14, 0.3]], ['legHB', 'hips', [-0.34, 0.55, -0.22]], ['pawHB', 'legHB', [-0.37, 0.14, -0.22]], ['legFF', 'chest', [XC + 0.22, 0.6, 0.27]], ['pawFF', 'legFF', [XC + 0.22, 0.14, 0.3]], ['legFB', 'chest', [XC + 0.22, 0.6, -0.22]], ['pawFB', 'legFB', [XC + 0.22, 0.14, -0.22]]];
const ID = Object.fromEntries(B.map((b, i) => [b[0], i])), AT = Object.fromEntries(B.map((b) => [b[0], b[2]]));
const lin = (h) => new THREE.Color(h).toArray(), RED = lin('#b4511c'), DEEP = lin('#6e2a10'), TAN = lin('#eda552'), CREAM = lin('#ffe0b0'), EAR = lin('#5a200e'), PINK = lin('#e8808a'), INK = lin('#140a0a'), MOUTH = lin('#6a1524'), blend = (a, b, t) => { t = clamp(t); return [0, 1, 2].map((i) => mix(a[i], b[i], t)); };

async function flesh() {
  const h = new Heap(), rb = (x, y, z, x0, x1) => { const cx = (x0 + x1) / 2, qx = Math.max(Math.abs(x - cx) - ((x1 - x0) / 2 - R), 0), qy = Math.max(Math.abs(y - MID) - (HY - R), 0), qz = Math.max(Math.abs(z) - (D - R), 0); return Math.hypot(qx, qy, qz) - R; };
  // the body with thighs, shoulders, the breast and the neck; its middle is the same all along
  const L = []; const a = (b, p, q, r0, r1, k = 0.12) => L.push([ID[b], p, q, r0, r1, k]);
  for (const s of [1, -1]) { const F = s > 0 ? 'F' : 'B', o = s > 0 ? 0 : 0.05; a('hips', [-0.46, 0.86, s * (0.17 - o)], [-0.4, 0.62, s * (0.2 - o)], 0.33, 0.25, 0.2); a('legH' + F, [-0.34, 0.5, s * (0.27 - o)], [-0.4, 0.16, s * (0.28 - o)], 0.2, 0.135, 0.12); a('chest', [XC + 0.24, 0.9, s * (0.17 - o)], [XC + 0.24, 0.62, s * (0.2 - o)], 0.31, 0.22, 0.2); a('legF' + F, [XC + 0.22, 0.55, s * (0.27 - o)], [XC + 0.2, 0.16, s * (0.28 - o)], 0.18, 0.135, 0.12);
    for (const [leg, x] of [['H', -0.37], ['F', XC + 0.22]]) { const p = 'paw' + leg + F, z = s * (0.29 - o); a(p, [x, 0.1, z], [x + 0.12, 0.085, z], 0.135, 0.12, 0.08); for (const t of [-1, 0, 1]) a(p, [x + 0.17, 0.075, z + t * 0.075], [x + 0.23 - Math.abs(t) * 0.02, 0.062, z + t * 0.082], 0.066, 0.056, 0.02); } }
  a('chest', [XC + 0.24, 1.2, 0.02], [XC + 0.3, 1.65, 0.04], 0.42, 0.4, 0.3); a('neck', [XC + 0.2, 1.95, 0.05], [XC + 0.43, 2.45, 0.15], 0.42, 0.33, 0.25);
  { const t = ['tail0', 'tail1', 'tail2', 'tail3'], e = [-0.9, 2.86, 0]; t.forEach((n, i) => a(n, AT[n], i < 3 ? AT[t[i + 1]] : e, 0.14 - i * 0.026, 0.115 - i * 0.026, i ? 0.03 : 0.16)); }
  const f = (x, y, z) => { let d = rb(x, y, z, -0.56, LEN0 + 0.6); for (const q of L) d = melt(d, cone(q, x, y, z), q[5]); return d; };
  const S = await skin(f, [-1.2, -0.06, -0.62], [LEN0 + 1.2, 3.02, 0.68], 0.102);
  S.idx = S.idx.filter((_, i, L) => { const t = i - i % 3; return ![0, 1, 2].every((k) => { const o = L[t + k] * 3; return S.pos[o + 2] < -0.2 && S.pos[o + 1] > 0.75 && S.pos[o + 1] < 2.15; }); });   // (his other side lies against the wall)
  const w = ([x, y, z]) => { const M = {}, put = (b, v) => { M[b] = (M[b] || 0) + v; }, u = clamp((x - 0.02) / (LEN0 - 0.04)), body = Math.max(0.01, rb(x, y, z, -0.56, LEN0 + 0.6) + 0.05) ** -4; put(ID.hips, body * (1 - u)); put(ID.chest, body * u); for (const q of L) { const d = Math.max(0.01, cone(q, x, y, z) + 0.05); if (d < 0.35 && !(q[0] === ID.neck && y < 1.9)) put(q[0], d ** -4); } const o = Object.entries(M).map(([b, v]) => [+b, v]).sort((p, q) => q[1] - p[1]).slice(0, 4), s = o.reduce((p, q) => p + q[1], 0); return o.map(([b, v]) => [b, v / s]); };
  h.raw(S.pos, S.nor, S.idx, ([x, y, z], n) => { let c = blend(RED, DEEP, sm(0.45, 1, n[1]) * sm(1.7, 2.3, y) * 0.8); c = blend(c, TAN, sm(0.9, 0.3, y) * 0.85); if (x > XC) c = blend(c, CREAM, sm(0.25, 0.8, n[0] * 0.8 + n[2] * 0.25) * sm(2.35, 1.9, y) * sm(0.6, 1.1, y)); c = blend(c, CREAM, sm(0.3, 0.12, y) * 0.75); if (x < XC + 0.1) c = blend(c, DEEP, sm(1.9, 2.3, y) * sm(0.2, 0.8, n[1]) * 0.6);   // (a darker saddle; the tip of the tail is light, so that the eye has something to follow)
    if (x < -0.6 && y > 2.0) { c = blend(c, DEEP, sm(2.1, 2.45, y) * 0.5); c = blend(c, CREAM, sm(2.62, 2.74, y)); } if (z < -0.05 && y < 0.7) c = blend(c, DEEP, 0.55); return c; }, [0, 0.42, 0, 1], w);
  // the head: he looks along +z in it (the head bone turns him)
  const G = [], g = (b, p, q, r0, r1, k = 0.08) => G.push([ID[b], HH(...p), HH(...q), r0, r1, k]);
  g('head', [0, 0.06, -0.08], [0, 0.03, 0.08], 0.4, 0.37); g('head', [0, -0.05, 0.25], [0, -0.1, 0.74], 0.235, 0.15, 0.16); for (const s of [-1, 1]) { g('head', [s * 0.1, -0.13, 0.35], [s * 0.075, -0.15, 0.7], 0.15, 0.12, 0.08); g('browL', [s * 0.13, 0.27, 0.22], [s * 0.2, 0.25, 0.2], 0.09, 0.075, 0.08); }
  const eyeHole = (x, y, z) => Math.min(...[-1, 1].map((s) => Math.hypot(x - H0[0] - s * 0.17, y - H0[1] - 0.12, z - H0[2] - 0.31) - 0.108)), hf = (x, y, z) => { let d = 9; for (const q of G) d = melt(d, cone(q, x, y, z), q[5]); return Math.max(d, -eyeHole(x, y, z)); };
  const K = await skin(hf, HH(-0.5, -0.45, -0.55), HH(0.5, 0.56, 0.98), 0.055);
  h.raw(K.pos, K.nor, K.idx, (p, n) => { const x = p[0] - H0[0], y = p[1] - H0[1], z = p[2] - H0[2], s = Math.abs(x); let c = blend(RED, DEEP, sm(0.3, 0.95, n[1]) * 0.65 * sm(0.45, 0.2, z)); c = blend(c, CREAM, sm(0.24, 0.5, z) * sm(0.03, -0.1, y)); c = blend(c, TAN, sm(0.25, 0.4, z) * sm(0.2, 0.0, y) * 0.55); c = blend(c, TAN, sm(0.085, 0.05, Math.hypot(s - 0.17, y - 0.3)) * sm(0.1, 0.2, z)); if (Math.hypot(s - 0.17, y - 0.12, z - 0.31) < 0.116) c = blend(c, EAR, 0.75); if (n[1] < -0.6 && z > 0.35) c = blend(c, MOUTH, 0.9); return c; }, [0, 0.4, 0, 1], (p) => { const y = p[1] - H0[1], z = p[2] - H0[2], b = sm(0.2, 0.3, y) * sm(0.05, 0.2, z), l = p[0] > H0[0] ? 1 : 0; return [[ID.head, 1 - b], [l ? ID.browL : ID.browR, b]]; });
  // the jaw, tongue, teeth
  { const J = [[0, HH(0, -0.27, 0.16), HH(0, -0.29, 0.62), 0.13, 0.1, 0.05]], E = (x, y, z) => Math.max(cone(J[0], x, y, z), y - H0[1] + 0.225), Q = await skin(E, HH(-0.22, -0.46, -0.02), HH(0.22, -0.16, 0.78), 0.055); h.raw(Q.pos, Q.nor, Q.idx, (p, n) => (n[1] > 0.5 ? MOUTH : blend(CREAM, TAN, 0.25)), [0, 0.45, 0, 0.7], () => [[ID.jaw, 1]]); }
  const S1 = new THREE.SphereGeometry(1, 14, 10), S2 = new THREE.SphereGeometry(1, 8, 6), pb = (b) => ({ bone: ID[b] });
  h.add(S1, PINK, { ...pb('jaw'), r: 0.25, e: 0.12, s: [0.085, 0.022, 0.24], at: HH(0, -0.215, 0.5) }); for (const s of [-1, 1]) h.add(new THREE.ConeGeometry(0.022, 0.07, 6), CREAM, { ...pb('jaw'), r: 0.2, at: HH(s * 0.075, -0.2, 0.62) });
  // nose, eyes, lids
  h.add(S1, INK, { ...pb('head'), r: 0.12, s: [0.105, 0.078, 0.07], at: HH(0, -0.02, 0.885) }); for (const s of [-1, 1]) h.add(S2, '#000000', { ...pb('head'), r: 0.6, s: [0.022, 0.016, 0.02], at: HH(s * 0.045, -0.035, 0.94) });
  for (const s of [-1, 1]) { const e = HH(s * 0.17, 0.12, 0.3), l = s > 0 ? 'lidL' : 'lidR', dir = new V(s * 0.16, 0.0, 1).normalize(), on = (r, o) => [e[0] + dir.x * r + (o ? o[0] : 0), e[1] + dir.y * r + (o ? o[1] : 0), e[2] + dir.z * r];
    h.add(S1, '#fff8ee', { ...pb('head'), r: 0.12, e: 0.12, s: 0.112, at: e }); const disc = (r, rad, col, k, o) => { const c = new THREE.SphereGeometry(rad, 16, 4, 0, 6.2832, 0, 1.2).scale(1, 0.32, 1).rotateX(Math.PI / 2); c.userData.n = 1; c.computeVertexNormals(); h.add(c, col, { ...pb('head'), ...k, rot: [0, s * 0.16, 0], at: on(r, o) }); };
    disc(0.09, 0.083, '#a8560e', { r: 0.08, e: 0.6 }); disc(0.099, 0.06, '#050202', { r: 0.05 }); h.add(S2, '#ffffff', { ...pb('head'), e: 1.6, s: 0.021, at: on(0.106, [s * 0.0 + 0.03, 0.034]) }); h.add(S2, '#ffffff', { ...pb('head'), e: 0.9, s: 0.008, at: on(0.108, [-0.022, -0.024]) });
    h.add(new THREE.SphereGeometry(0.127, 14, 6, 0, 6.2832, 0, 1.62), (p) => blend(DEEP, RED, 0.45), { bone: ID[l], r: 0.4, fur: 0.4, rot: [-1.05, 0, 0], at: e });   // (drawn open: a cap over the top and back of the eye; the lid bone rolls it down)
  }
  // ears: long flat drops, two bones each
  for (const s of [-1, 1]) { const k = s > 0 ? 'L' : 'R', p0 = HH(s * 0.27, 0.23, -0.05), p1 = HH(s * 0.44, -0.1, 0.0), p2 = HH(s * 0.46, -0.52, 0.06), E = [[0, p0, p1, 0.1, 0.19, 0.1], [0, p1, p2, 0.19, 0.2, 0.1]], nx = Math.cos(0.18), sq = (x, y, z) => { const d = E.map((q) => { const [, a, b, r0, r1] = q, l = (b[1] - a[1]) || 1, u = clamp((y - a[1]) / l), cx = mix(a[0], b[0], u), cz = mix(a[2], b[2], u); void nx; return Math.hypot((x - cx) / 0.27, y - clamp(y, Math.min(a[1], b[1]), Math.max(a[1], b[1])), z - cz) - mix(r0, r1, u); }); return melt(d[0], d[1], 0.05); };
    const Q = await skin((x, y, z) => sq(x, y, z) * 0.6, [Math.min(p0[0], p2[0]) - 0.1, p2[1] - 0.26, p0[2] - 0.26], [Math.max(p0[0], p2[0]) + 0.1, p0[1] + 0.16, p2[2] + 0.28], 0.055);
    h.raw(Q.pos, Q.nor, Q.idx, (p, n) => (n[0] * s < -0.3 ? blend(EAR, PINK, 0.35) : blend(EAR, RED, 0.18 + sm(-0.1, 0.25, p[1] - H0[1]) * 0.5)), [0, 0.36, 0, 0.8], (p) => { const u = sm(0.05, -0.3, p[1] - H0[1]); return [[ID['ear' + k], 1 - u], [ID['ear2' + k], u]]; }); }
  // the collar: red leather, gold studs, the ring for the tag
  const T = new THREE.TorusGeometry(0.4, 0.062, 7, 26).scale(1, 1, 1.5), up = new V(0.38, 0.9, 0.12).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new V(0, 0, 1), up), at = [XC + 0.28, 2.13, 0.09]; T.applyQuaternion(q); T.userData.n = 1; h.add(T, '#d01228', { ...pb('neck'), r: 0.28, e: 0.1, at });
  for (let i = 0; i < 14; i++) { const p = new V(Math.cos(i / 14 * 6.2832) * 0.455, Math.sin(i / 14 * 6.2832) * 0.455, 0).applyQuaternion(q); h.add(S2, '#ffc83a', { ...pb('neck'), m: 1, r: 0.18, e: 0.12, s: 0.036, at: [at[0] + p.x, at[1] + p.y, at[2] + p.z] }); }
  return h.done(true);
}

export const TAG_AT = [0.62, 1.78, 0.5];                                                // where the tag hangs, from the chest bone's x
export async function dogOf(renderer, U) {
  const bones = {}, list = B.map(([n, p, at]) => { const b = new THREE.Bone(), q = p ? AT[p] : [0, 0, 0]; b.name = n; b.position.set(at[0] - q[0], at[1] - q[1], at[2] - q[2]); bones[n] = b; if (p) bones[p].add(b); return b; }), home = Object.fromEntries(B.map(([n]) => [n, bones[n].position.clone()]));
  const g = await flesh(), mesh = new THREE.SkinnedMesh(g, shiny(renderer, U, { wobble: true })), root = new THREE.Group(); for (const [n, p] of B) if (!p) root.add(bones[n]); root.updateMatrixWorld(true); mesh.add(root); mesh.bind(new THREE.Skeleton(list), new THREE.Matrix4()); mesh.frustumCulled = false; mesh.bindMode = 'attached';
  // what he does, in numbers. yaw: where he looks, 0 at the player, 1.57 along the wall to the right, minus back along himself; pitch down plus; roll; jaw, shut (eyes), brow 0..1 (worried minus); wag how much; ears lifted; lie 0..1; walk: phase of the front feet, step how high; hind the same
  const now = { len: LEN0, yaw: 0.85, pitch: 0, roll: 0, jaw: 0.1, shut: 0, brow: 0, wag: 0.5, ears: 0, lie: 0, neck: 0, nod: 0, step: 0, butt: 0, shake: 0 }, to = { ...now }, spd = { yaw: 5, pitch: 6, roll: 6, jaw: 9, shut: 14, brow: 6, wag: 4, ears: 6, lie: 1.6, neck: 5, nod: 8, step: 10, butt: 8, shake: 9 };
  const ear = { a: 0, v: 0, b: 0, w: 0 }, tail = [0, 0, 0, 0]; let T = 0, wagT = 0, blink = 2, bl = 0, lx = now.yaw, lv = 0, ll = now.len, ph = 0, lp = 0;
  return {
    mesh, bones, now, to, get step() { return ph; },
    frame(dt, rnd) {
      if (dt <= 0) return; T += dt; for (const k in spd) now[k] += (to[k] - now[k]) * (1 - Math.exp(-dt * spd[k]));
      blink -= dt; if (blink < 0) { blink = 1.8 + rnd() * 3.4; bl = 1; } bl = Math.max(0, bl - dt * 6); const shut = Math.max(now.shut, Math.sin(Math.min(1, bl) * Math.PI));
      const b = bones, n = now, stretchV = (n.len - ll) / dt; ll = n.len; ph += stretchV * dt / 0.3 * Math.PI; const br = Math.sin(T * (n.lie > 0.5 ? 1.3 : 2.2)), dy = -0.36 * n.lie; const tw = Math.sin(T * 31) * n.shake;
      mesh.position.y = dy + br * 0.008 + Math.abs(Math.sin(wagT)) * 0.02 * clamp(n.wag - 0.7) + n.nod * 0.08; mesh.rotation.x = tw * 0.075;
      b.chest.position.x = home.chest.x + n.len - LEN0; b.hips.position.x = Math.sin(wagT) * 0.02 * n.wag;
      // head: most of the turn in the head, some in the neck; he bends his neck to look along himself
      const yN = n.yaw * 0.28, yH = n.yaw - yN; b.neck.rotation.set(n.neck * 0.8 + n.lie * 0.42, yN, n.lie * -0.55 + tw * 0.12, 'YXZ'); b.head.rotation.set(n.pitch - n.neck * 0.3 + br * 0.015, yH, n.roll + tw * 0.5, 'YXZ'); b.jaw.rotation.x = n.jaw * 0.62 + (n.jaw > 0.45 && n.jaw < 0.75 ? Math.sin(T * 15) * 0.05 : 0);
      for (const l of ['lidL', 'lidR']) b[l].rotation.x = mix(0, 1.85, shut); b.browL.position.y = home.browL.y + n.brow * 0.035; b.browR.position.y = home.browR.y + n.brow * 0.035; b.browL.rotation.z = -Math.min(0, n.brow) * -0.5; b.browR.rotation.z = Math.min(0, n.brow) * -0.5;
      // ears hang, lag behind what the head does and flap
      const v = (n.yaw - lx) / dt, p = (n.pitch - lp) / dt; lx = n.yaw; lp = n.pitch; const push = clamp((v - lv) * 0.5, -30, 30); lv = v; ear.v += (-ear.a * 70 - ear.v * 7 - push + tw * 30) * dt; ear.a += ear.v * dt; ear.a = clamp(ear.a, -1.1, 1.1); ear.w += (-(ear.b - clamp(-stretchV * 0.12 + p * 0.1, -0.9, 0.9)) * 60 - ear.w * 7) * dt; ear.b += ear.w * dt; ear.b = clamp(ear.b, -1, 1);
      const up = n.ears; b.earL.rotation.set(-ear.b * 0.7, 0, Math.max(-0.12, ear.a * 0.8 + up * 0.75 + tw * 0.9)); b.earR.rotation.set(-ear.b * 0.7, 0, Math.min(0.12, ear.a * 0.8 - up * 0.75 + tw * 0.9)); b.ear2L.rotation.set(-ear.b * 0.6, 0, ear.a * 0.6 - up * 0.3 + tw * 0.7); b.ear2R.rotation.set(-ear.b * 0.6, 0, ear.a * 0.6 + up * 0.3 + tw * 0.7);
      // the tail: towards the player and back, a good swing a second when he is glad, the tip after the root (his 1 Jan: "twitches a bit too fast so it looks laggy"). Its own clock: with sin(time × speed) every change of mood threw it somewhere else
      const w = n.wag; wagT += dt * (2.2 + w * 4.6); for (let i = 0; i < 4; i++) { const t = b['tail' + i]; t.rotation.x = Math.sin(wagT - i * 0.55) * (0.05 + 0.27 * w) * (0.8 + i * 0.13); t.rotation.z = (1 - Math.min(1, w * 1.6)) * 0.42 + n.lie * 0.3; }
      // feet: the front pair walks as far as he has grown; lying they fold
      const leg = (k, pf, phase, fr, amp) => { const s = Math.sin(phase), l = Math.max(0, Math.cos(phase)); b['leg' + k].rotation.z = fr * s * 0.5 * amp + n.lie * (fr > 0 ? 1.35 : 1.2); b['leg' + k].position.y = home['leg' + k].y + l * 0.16 * amp - n.lie * (fr > 0 ? 0.06 : 0.08) - dy * 0; b['paw' + k].rotation.z = -fr * s * 0.35 * amp - n.lie * 1.3; };
      const go = clamp(Math.abs(stretchV) * 1.2 + n.step); leg('FF', 0, ph, 1, go); leg('FB', 0, ph + Math.PI, 1, go); leg('HF', 0, T * 13, 1, n.butt * 0.45); leg('HB', 0, T * 13 + Math.PI, 1, n.butt * 0.45);
      mesh.updateMatrixWorld(true);
    },
  };
}
