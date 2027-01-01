// Cloth, hair and gloss for the people (the polish round, 17 Dec): what a body is MADE of, drawn in the
// pixel shader so it costs no triangles and no draw calls. Every vertex of a body carries a material code
// (the body's `uv.x`; an arm's `aFab.z`), and the shader lays a fine pattern on it (jersey dimples, denim twill,
// knit rib, suit wool, hair strands), a sheen on hair and shiny things, and a thin cool rim of light that lifts
// a figure off the busy stands. Patterns are drawn in metres on the body's own (bind-pose) surface, so they
// stick to the cloth as it moves, and they fade out by themselves where a cell gets smaller than a pixel.
//
//   code 0 plain (skin, plastic)   1 jersey / piqué   2 denim twill   3 knit rib   4 suit wool
//   5 hair (strands + sheen)       6 gloss (shoes, chain, buttons, frames)   7 satin (tracksuit)   8 plastic   9 gold, chrome

import * as THREE from 'three';
import { bindKit, kitKey, MAT } from './mats.js';

export const FAB = { none: 0, jersey: 1, denim: 2, rib: 3, wool: 4, hair: 5, gloss: 6, satin: 7 };
// what each outfit is made of (bodies.js collar names)
export const FAB_OF = { polo: 1, blouse: 3, zip: 7, crew: 1, blazer: 4, suit: 4, hood: 1, vest: 4, denim: 2, cardigan: 3, band: 1, chef: 1, tank: 3, tee: 1, turtle: 3, vneck: 1, shirt: 1, puffer: 7, biker: 6 };

// what the kit (mats.js) makes of each code: its highlights, its rim, the light creeping round it
const KIND_OF = ['skin', 'cloth', 'cloth', 'wool', 'wool', 'hair', 'leather', 'nylon', 'plastic', 'chrome'];
const FAB_KIND = `float fabKind(float c) { const float K[10] = float[10](${KIND_OF.map((k) => MAT[k] + '.0').join(',')}); return K[clamp(int(c + 0.5), 0, 9)]; }\n`;
const COMMON = /* glsl */`
varying vec3 vFP; varying vec3 vFN; varying float vFC; varying float vFS;
`;
const FRAG_FN = /* glsl */`
float fabHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// the pattern's brightness offset (-1..1) for one surface plane: q in metres, d = how far q moves per pixel
float fabPlane(vec2 q, vec2 d, float code) {
  float px = max(d.x, d.y), s = 0.0, cell = 0.01;
  if (code < 0.5) return 0.0;
  else if (code < 1.5) { cell = 0.0062; vec2 c = q / cell; s = (sin((c.x + c.y) * 6.2832) * sin((c.x - c.y) * 6.2832)) * 0.07; }
  else if (code < 2.5) { cell = 0.0085; vec2 c = q / cell; s = (sin((c.x + c.y) * 6.2832) * 0.6 + (fabHash(floor(c * 1.5)) - 0.5) * 0.6) * 0.09; }
  else if (code < 3.5) { cell = 0.0105; vec2 c = q / cell; float v = abs(fract(c.x) - 0.5) * 2.0; s = (0.75 * sin((c.y * 1.25 + v * 0.62) * 6.2832) - 0.7 * smoothstep(0.72, 1.0, v)) * 0.13; }   // knitted: columns of little Vs (22 Dec; it was a wave that read as a corrugated pipe)
  else if (code < 4.5) { cell = 0.0125; vec2 c = q / cell; float st = sin(c.x * 6.2832 + sin(c.y * 3.1416) * 0.8); s = (st > 0.35 ? 0.55 : -0.35) * 0.06 + (fabHash(floor(c * 2.0)) - 0.5) * 0.06; }
  else if (code < 5.5) { cell = 0.0055; vec2 c = q / vec2(cell, 0.04); s = ((fabHash(vec2(floor(c.x), floor(c.y * 0.5))) - 0.5) * 1.5 + sin(c.x * 6.2832) * 0.25) * 0.14; }
  else if (code > 6.5 && code < 7.5) { cell = 0.011; vec2 c = q / cell; s = sin(c.x * 6.2832) * 0.05 + sin((c.x + c.y * 0.3) * 3.14) * 0.02; }
  float fade = 1.0 - smoothstep(0.3, 0.8, px / cell);
  return s * fade;
}
`;
const FRAG_COLOR = /* glsl */`
{
  float fabS = 0.0;
  #ifdef FAB_ARM
    fabS = fabPlane(vFP.xy, fwidth(vFP.xy), vFC);
  #else
    vec3 an = abs(normalize(vFN)); vec3 w3 = pow(an, vec3(5.0)); w3 /= (w3.x + w3.y + w3.z);
    vec3 fp = vFP;
    if (w3.x > 0.12) fabS += w3.x * fabPlane(vec2(fp.z, fp.y), fwidth(vec2(fp.z, fp.y)), vFC);
    if (w3.y > 0.12) fabS += w3.y * fabPlane(vec2(fp.x, fp.z), fwidth(vec2(fp.x, fp.z)), vFC);
    if (w3.z > 0.12) fabS += w3.z * fabPlane(vec2(fp.x, fp.y), fwidth(vec2(fp.x, fp.y)), vFC);
  #endif
  diffuseColor.rgb *= 1.0 + fabS;
  // code 8, the garden chair's white plastic (17 Dec, the table round): dirt at the feet, the seat worn greyer, a few scratches and
  // scuffs, a trace of yellow that is a little different on every chair (vFS: a number from where the chair stands)
  #ifdef FAB_FIX
  if (vFC > 7.5) {
    vec3 fq = vFP;
    float low = 1.0 - smoothstep(0.0, 0.2, fq.y);
    float seatTop = step(0.6, normalize(vFN).y) * step(0.42, fq.y) * (1.0 - step(0.5, fq.y));
    float gn = fabHash(floor(fq.xz * 38.0 + fq.y * 11.0));
    float fl = fabHash(floor(vec2(fq.x * 160.0 + fq.z * 40.0, fq.z * 160.0 + fq.y * 70.0)));
    float fadeS = 1.0 - smoothstep(0.003, 0.009, length(fwidth(fq)));
    diffuseColor.rgb *= 1.0 - (low * (0.16 + 0.16 * gn) + seatTop * (0.05 + 0.05 * gn)) * (0.7 + 0.6 * vFS);
    diffuseColor.rgb *= 1.0 - fadeS * (fl > 0.962 ? 0.15 : 0.0) + fadeS * (fl < 0.02 ? 0.05 : 0.0);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(1.0, 0.975, 0.89), 0.3 + 0.7 * vFS);
  }
  #endif
}
`;
const FRAG_OUT = /* glsl */`
#ifdef KIT_LOW   // (NIZAK: the rim and the sheen the kit draws on the other levels)
{
  vec3 fV = normalize(vViewPosition);
  float fNV = clamp(dot(normal, fV), 0.0, 1.0);
  float fRim = pow(1.0 - fNV, 3.2);
  outgoingLight += vec3(0.50, 0.58, 0.86) * fRim * 0.085 * (vFC < 0.5 ? 0.6 : 1.0);
  float fSh = 0.0;
  vec3 fL = normalize(vec3(0.32, 0.78, 0.55));
  float fd = max(dot(normal, fL), 0.0);
  if (vFC > 4.5 && vFC < 5.5) fSh = pow(fd, 9.0) * 0.30 + pow(fd, 40.0) * 0.18;
  else if (vFC > 5.5 && vFC < 6.5) fSh = pow(fd, 28.0) * 0.55 + pow(fd, 6.0) * 0.05;
  else if (vFC > 6.5 && vFC < 7.5) fSh = pow(fd, 10.0) * 0.20;
  else if (vFC > 7.5) fSh = pow(fd, 14.0) * 0.12 + pow(fd, 3.0) * 0.015;
  outgoingLight += diffuseColor.rgb * fSh * 1.6 + vec3(1.0, 0.95, 0.85) * fSh * 0.25;
}
#endif
`;

// patch a Lambert material. arm: the arm's own coordinates (aFab: metres across, metres along, code) instead of a body's.
export function dress(mat, { arm = false, key = '', code = null, attr = 'uv.x' } = {}) {
  mat.onBeforeCompile = (sh) => {
    bindKit(sh, mat, { code: code != null ? `fabKind(${code}.0)` : arm ? 'fabKind(aFab.z)' : `fabKind(${attr})` });
    if (arm) sh.defines = { ...(sh.defines || {}), FAB_ARM: '' };
    if (code != null) sh.defines = { ...(sh.defines || {}), FAB_FIX: String(code) + '.0' };
    sh.vertexShader = (arm && code == null ? 'attribute vec3 aFab;\n' : attr !== 'uv.x' ? `attribute float ${attr};\n` : '') + FAB_KIND + COMMON + sh.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (arm ? 'vFN = objectNormal;' : 'vFN = objectNormal;'))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFS = fract(sin(dot(modelMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);\n' + (code != null ? 'vFP = position; vFC = float(FAB_FIX);' : arm ? 'vFP = vec3(aFab.xy, 0.0); vFC = aFab.z;' : `vFP = position; vFC = ${attr};`));
    sh.fragmentShader = COMMON + FRAG_FN + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + FRAG_COLOR)
      .replace('#include <opaque_fragment>', FRAG_OUT + '\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => kitKey('mm-fabric-') + (code != null ? 'fix' + code : arm ? 'arm' : 'body' + attr) + key;
  return mat;
}
