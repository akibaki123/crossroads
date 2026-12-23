// C / cloth: a heavy hand-woven WOOL TARTAN in the flat's own colours (the forest green of the lower wall, mustard and brick, near-black navy), a twill you can see up close (threads
// 7.5 mm, a diagonal rib) that fades to the blended plaid far away, with a long fringe all round, knotted by hand, where the others have a scallop. The middle is a calm dark green.
import { makePiece, lin, glslVec, mixLin } from '../cloth-kit.js';

export function cloth(THREE, kit) {
  const FOREST = lin(THREE, 0x24533d), MUST = lin(THREE, 0xd9a23a), BRICK = lin(THREE, 0xa3321f), NAVY = lin(THREE, 0x1a1c2c);
  const AVG = mixLin(FOREST, NAVY, 0.5);
  const glsl = /* glsl */`
float mmBand(float u, float a, float b, float e) { return smoothstep(a - e, a + e, u) - smoothstep(b - e, b + e, u); }
vec3 mmSett(float u, float e) {                              // one repeat of the sett, 20 cm
  vec3 c = ${glslVec(FOREST)};
  c = mix(c, ${glslVec(MUST)}, mmBand(u, 0.34, 0.40, e));
  c = mix(c, ${glslVec(NAVY)}, mmBand(u, 0.52, 0.66, e));
  c = mix(c, ${glslVec(BRICK)}, mmBand(u, 0.66, 0.72, e));
  c = mix(c, ${glslVec(NAVY)}, mmBand(u, 0.72, 0.84, e));
  return c;
}
vec3 mmGingham(vec2 g, vec2 w, float wear) {
  vec2 u = fract(g * 0.5);
  vec2 e = max(w * 0.5, vec2(0.004));
  vec3 warp = mmSett(u.x, e.x), weft = mmSett(u.y, e.y);
  vec2 tp = g / 0.075;                                         // threads, 7.5 mm
  float fw = max(w.x, w.y) / 0.075;                            // threads per pixel
  float fa = 1.0 - smoothstep(0.28, 0.6, fw);
  float over = step(mod(floor(tp.x) + floor(tp.y), 4.0), 1.5);  // a 2/2 twill: warp over, weft over
  vec3 col = mix(vec3(0.0), mix(weft, warp, over), fa) + (1.0 - fa) * 0.5 * (warp + weft);
  float rib = 0.5 + 0.5 * sin((tp.x + tp.y) * 1.5707963);      // the diagonal rib
  col *= mix(1.0, 0.86 + 0.22 * rib, fa);
  col *= 1.0 + (mmVN(g * 70.0) - 0.5) * 0.08 * fa;
  return mix(MM_AVG, col, 1.0 - wear * 0.5);
}
vec3 mmTrim(vec3 base, vec2 cp, float t) { return mix(base, ${glslVec(NAVY)} * 1.25, t); }   // the hem's selvedge
`;
  const style = {
    key: 'tartan-c', cell: 0.1, avg: AVG, calm: 0.9, rim0: 0.62, glsl, trimDefine: true, trimRows: 1,
    emissive: 0x0c1a12, skirtEmissive: 0x0a140e, sheen: [0.9, 1.0, 0.85], cord: 0x1c3a2c, fold: 0.02,
    hem: () => 0.003,
    // the fringe: 112 tassels of 7 cm hung from the hem, in the green, the mustard and the brick, each a little different, a little splayed
    fringe: (root, keep, { rr0, y0, drop, WAVE }) => {
      const N = 112, rnd = kit.rnd(7), pos = [], col = [], idx = [], cols = [FOREST, FOREST, MUST, FOREST, BRICK, NAVY];
      for (let i = 0; i < N; i++) {
        const a0 = i / N * Math.PI * 2, a1 = (i + 0.9) / N * Math.PI * 2, am = (a0 + a1) / 2, wave = WAVE(am);
        const Rr = rr0 + 0.03 + wave * 0.02, yTop = y0 - drop - 0.003, len = 0.065 + rnd() * 0.02, splay = 0.012 + rnd() * 0.014, c = cols[(i * 7 + (rnd() * 3 | 0)) % cols.length], k = 0.85 + rnd() * 0.3;
        const b = pos.length / 3, tilt = (rnd() - 0.5) * 0.01;
        for (const [aa, rr, y] of [[a0, Rr, yTop + 0.004], [a1, Rr, yTop + 0.004], [am + tilt, Rr + splay, yTop - len]]) { pos.push(Math.sin(aa) * rr, y, Math.cos(aa) * rr); col.push(c[0] * k, c[1] * k, c[2] * k); }
        idx.push(b, b + 1, b + 2);
      }
      const g = keep(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      root.add(new THREE.Mesh(g, keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x0a140e }))));
    },
  };
  return makePiece(style, { legs: 0x34200f, tris: 11536 });
}
