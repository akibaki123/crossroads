// HOW ONE PICTURE GOES AND THE NEXT COMES, by which one comes (uM, its number in list.js). front(g): over 0 where the old one still is; bend: how the old one is pulled out of shape before it goes; seam: what shines
// where they meet; fallen: how dark the old one gets. uK 0..1 how far it is; g: metres along the glass (-3.7..3.7) and up (-0.33..2.76). None of them brightens the whole wall at once.
export const FRONT = `
float front(vec2 g) {
  float k = uK;
  if (uM == 0) { float d = 1.1 * ns(vec2(g.x * 2.1, 3.0)) + 0.7 * ns(vec2(g.x * 7.3, 9.0)); return 2.9 + d - k * 5.3 - g.y; }                                         // the rain washes it off, from above, in runs
  if (uM == 1) { vec2 i = floor(g * 6.0); float l = length((i + 0.5) / 6.0 - vec2(0.4, 1.2)) / 4.4, w = l * 0.62 + 0.3 * h2(i), a = (k * 1.12 - w) * 6.0; vec2 f = fract(g * 6.0) - 0.5; return 0.72 * (1.0 - clamp(a, 0.0, 1.0)) - max(abs(f.x), abs(f.y)) - (a > 1.0 ? 1.0 : 0.0) + (a < 0.0 ? 1.0 : 0.0); }   // it falls to pieces, the pieces to stars
  if (uM == 2) { float e = k * k * (3.0 - 2.0 * k); return g.y - (-0.7 + e * 4.0 + 0.16 * sin(g.x * 1.3 + uT * 2.1) * (1.0 - k * 0.6) + 0.07 * sin(g.x * 4.1 - uT * 3.4) + 0.05 * ns(vec2(g.x * 5.0, uT * 2.0))); }      // the water comes up
  if (uM == 3) { float e = k * k; return (4.4 - e * 9.6) - g.x + 0.35 * sin(g.y * 1.7) + 0.5 * ns(vec2(g.y * 14.0, 2.0)); }                                             // it is run over, from the right
  if (uM == 4) { float e = k * k * (3.0 - 2.0 * k); vec2 q = g - vec2(-0.4, -2.2 + 3.4 * e); return length(q) - e * 5.4 * (0.35 + 0.65 * e); }                                          // the moon comes up over it
  if (uM == 5) { float e = smoothstep(0.0, 0.8, k), s = mix(1.0, 0.07, e * e * (3.0 - 2.0 * e)), a = 0.5 * e * e; vec2 c = vec2(0.55 * e, 1.2 - 2.4 * k * k * k), q = g - c; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; return s - max(abs(q.x) / 3.75, abs(q.y) / 1.62) - step(0.97, k); }   // it was a small picture all along, and is let fall
  { float e = k * k * (3.0 - 2.0 * k); vec2 q = abs(g - vec2(0.0, 1.45)) / vec2(4.0, 2.3); return (1.0 - e) * 1.25 - max(q.x, q.y) - 0.15 * length(q); }                             // somebody's screen: the dark closes from the sides
}
vec2 bend(vec2 g, float f) {
  if (uM == 0) return vec2(0.10 * sin(g.y * 14.0 + g.x * 5.0), 0.5) * exp(-f * 3.2) * 0.6;
  if (uM == 1) return (g - vec2(0.4, 1.2)) * uK * uK * 0.35;
  if (uM == 2) return vec2(0.10 * sin(g.y * 11.0 - uT * 5.0), -0.08) * exp(-f * 4.0);
  if (uM == 3) return vec2(1.4 * exp(-f * 0.9) * (0.4 + h2(vec2(floor(g.y * 60.0), 1.0))), 0.0) * smoothstep(0.0, 0.3, uK);
  if (uM == 4) { vec2 q = g - vec2(-0.4, -2.2); return normalize(q) * 0.5 * exp(-f * 2.2); }
  if (uM == 5) { float e = smoothstep(0.0, 0.8, uK), s = mix(1.0, 0.07, e * e * (3.0 - 2.0 * e)), a = 0.5 * e * e; vec2 c = vec2(0.55 * e, 1.2 - 2.4 * uK * uK * uK), q = g - c; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q / s; return q + vec2(0.0, 1.2) - g; }
  return vec2(0.0);
}
float fallen(vec2 g, float f) { return uM == 3 ? 0.75 * exp(-f * 0.8) : uM == 4 ? 0.8 * exp(-f * 1.6) : uM == 5 ? 0.15 * uK : uM == 1 ? 0.0 : uM == 0 ? 0.3 * exp(-f * 2.0) : 0.4 * uK; }
vec3 seam(vec2 g, float f) {
  float a = abs(f);
  if (uM == 0) return vec3(0.35, 0.45, 0.7) * exp(-a * 16.0) * 0.55;
  if (uM == 1) return vec3(0.6, 0.75, 1.0) * exp(-a * 20.0) * 0.5 * step(0.001, uK) * step(a, 0.5);
  if (uM == 2) { float b = smoothstep(0.42, 0.2, length(fract(g * vec2(7.0, 9.0) + vec2(0.0, -uT * 1.4)) - 0.5)) * step(0.72, h2(floor(g * vec2(7.0, 9.0) + vec2(0.0, -uT * 1.4)))); return vec3(0.5, 1.0, 1.0) * (exp(-a * 24.0) * 0.8 + (f < 0.0 ? b * exp(f * 2.2) * 0.35 : 0.0)); }
  if (uM == 3) return vec3(1.0, 0.72, 0.36) * exp(-a * 5.0) * (0.35 + 0.65 * step(0.5, fract(g.y * 2.1))) * 0.8 * step(-0.3, g.y);
  if (uM == 4) return vec3(1.0, 0.92, 0.75) * exp(-a * 7.0) * 0.55;
  if (uM == 5) return vec3(1.0, 0.95, 0.85) * step(a, 0.025) * 0.5 * step(0.02, uK) * step(uK, 0.97);
  return vec3(0.0);
}`;
