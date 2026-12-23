// B / cloth: CROCHETED granny squares in mixed wool, each round its own colour (they come from a flat's leftover wool: mustard, teal, tomato, olive, pink, cream) and a dark border
// round every square, as grandma joins them. A square is 12 cm; the rounds are cluster stitches you can count up close and fade to plain wool far away. The middle (the pile and
// the deck) is the dark join colour. A short skirt with a deep dark scallop, dark brown wool roll, walnut legs.
import { makePiece, lin, glslVec, mixLin } from '../cloth-kit.js';

export function cloth(THREE) {
  const PAL = [0xe0a22a, 0x2f8a78, 0xd6452c, 0x7a8a2c, 0xe88aa0, 0xf0e2c0].map((h) => lin(THREE, h));
  const DARK = lin(THREE, 0x2b1a14);
  const AVG = mixLin(DARK, lin(THREE, 0x7a4a2c), 0.25);
  const glsl = /* glsl */`
vec3 mmPal(float k) {
  int i = int(mod(floor(k), 6.0));
  ${PAL.map((c, i) => (i ? 'else ' : '') + `if (i == ${i}) return ${glslVec(c)};`).join('\n  ')}
  return ${glslVec(PAL[5])};
}
vec3 mmGingham(vec2 g, vec2 w, float wear) {
  const vec3 DARK = ${glslVec(DARK)};
  vec2 i = floor(g), f = fract(g) - 0.5;
  float h1 = mmH21(i), h2 = mmH21(i + 7.3), h3 = mmH21(i + 13.1), h4 = mmH21(i + 3.7);
  vec3 c0 = mmPal(h1 * 6.0), c1 = mmPal(h2 * 6.0 + 1.0), c2 = mmPal(h3 * 6.0 + 2.0), c3 = mmPal(h4 * 6.0 + 4.0);
  float d = max(abs(f.x), abs(f.y)) * 2.0;                     // 0 in the middle, 1 at the edge of the square
  float e = max(max(w.x, w.y) * 1.6, 0.012);
  vec3 col = c0;
  col = mix(col, c1, smoothstep(0.20 - e, 0.20 + e, d));
  col = mix(col, c2, smoothstep(0.42 - e, 0.42 + e, d));
  col = mix(col, c3, smoothstep(0.64 - e, 0.64 + e, d));
  col = mix(col, DARK, smoothstep(0.86 - e, 0.86 + e, d));     // the dark border that joins the squares
  float fa = 1.0 - smoothstep(0.045, 0.09, max(w.x, w.y));     // how much of the stitches shows
  float a = atan(f.y, f.x);
  float cluster = 0.5 + 0.5 * cos(a * 24.0 + d * 30.0);        // clusters of stitches along each round
  col *= mix(1.0, 0.80 + 0.30 * cluster, fa * (1.0 - smoothstep(0.80, 0.90, d)));
  col *= 1.0 + (mmVN(g * 60.0) - 0.5) * 0.10 * fa;
  return mix(MM_AVG, col, 1.0 - wear * 0.5);
}
vec3 mmTrim(vec3 base, vec2 cp, float t) {                    // the hem: a dark band with a bead of mixed wool every 4 cm
  float k = floor(cp.x * 26.0);
  vec3 bead = mmPal(mmH21(vec2(k, 1.0)) * 6.0);
  float dot_ = 1.0 - smoothstep(0.28, 0.34, length(vec2(fract(cp.x * 26.0) - 0.5, 0.0)));
  return mix(base, mix(${glslVec(DARK)}, bead, dot_ * 0.8), t);
}
`;
  const style = {
    key: 'granny-b', cell: 0.12, avg: AVG, calm: 0.92, rim0: 0.62, glsl, trimDefine: true, trimRows: 2,
    emissive: 0x201410, skirtEmissive: 0x1a100c, sheen: [1.0, 0.9, 0.78], cord: 0x2b1a12, fold: 0.018,
    hem: (a) => 0.034 * Math.abs(Math.sin(a * 16)) + 0.004,   // a deep shell scallop: 32 round the hem
  };
  return makePiece(style, { legs: 0x2c1a10 });
}
