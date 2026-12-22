// A / cloth: grandma's two-colour KNITTED checks, cream and rust. The check is 5 cm; every stitch is drawn (a V, 12 x 9 mm) so the check's edges step by a stitch, the way a knitted
// colour block does, and the wool has a faint fuzz. Bound with a rust roll at the edge, a short skirt that ends in a crocheted scallop with a dark rust band, dark walnut legs.
// The stitches fade to plain wool where one is smaller than about 2.5 px (far across the table), and the middle (the pile and the deck) is a calm dark rust.
import { makePiece, lin, glslVec, mixLin } from '../cloth-kit.js';

export function cloth(THREE) {
  const CREAM = lin(THREE, 0xd8c498), RUST = lin(THREE, 0x6a2412), DARK = lin(THREE, 0x38120a);
  const AVG = mixLin(RUST, CREAM, 0.08);
  const glsl = /* glsl */`
vec3 mmGingham(vec2 g, vec2 w, float wear) {
  const vec3 CREAM = ${glslVec(CREAM)}, RUST = ${glslVec(RUST)};
  vec2 sz = vec2(0.012, 0.009) / 0.05;                       // a stitch, in checks (a chunky one)
  vec2 p = g / sz;
  float fw = max(w.x / sz.x, w.y / sz.y);                    // stitches per pixel
  float fa = 1.0 - smoothstep(0.38, 0.75, fw);               // how much of the stitch shows
  vec2 gq = mix(g, (floor(p) + 0.5) * sz, fa);               // the check's edge steps by a stitch
  vec2 tri = abs(fract(gq * 0.5) - 0.5) * 2.0;
  vec2 e = max(w, vec2(0.03));
  vec2 b = smoothstep(vec2(0.5) - e, vec2(0.5) + e, tri);
  float xr = b.x + b.y - 2.0 * b.x * b.y;                    // 1 where the two bands differ: a checkerboard
  vec3 col = mix(CREAM, RUST, xr);
  vec2 f = fract(p);
  float ridge = 1.0 - smoothstep(0.0, 0.30, abs(f.y - (0.06 + 1.88 * abs(f.x - 0.5))));   // the stitch: a V of two legs
  float st = 0.72 + 0.40 * ridge - 0.10 * mmH21(floor(p));
  col *= mix(1.0, st, fa);
  col *= 1.0 + (mmVN(g * 90.0) - 0.5) * 0.10 * fa;           // the fuzz of the wool
  return mix(MM_AVG, col, 1.0 - wear * 0.5);
}
vec3 mmTrim(vec3 base, vec2 cp, float t) {                   // the hem's band: dark rust, a row of stitches
  vec3 band = ${glslVec(DARK)} * (0.85 + 0.3 * step(0.5, fract(cp.x * 110.0)));
  return mix(base, band, t);
}
`;
  const style = {
    key: 'knit-a', cell: 0.05, avg: AVG, calm: 0.78, rim0: 0.62, glsl, trimDefine: true, trimRows: 2,
    emissive: 0x160804, skirtEmissive: 0x120804, sheen: [1.0, 0.86, 0.7], cord: 0x7a3018, fold: 0.022,
    hem: (a) => 0.02 * Math.abs(Math.sin(a * 22)) + 0.004,    // a crocheted scallop: 44 of them round the hem
  };
  return makePiece(style, { legs: 0x3a2214 });
}
