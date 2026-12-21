// THE TABLE CLOTH'S SHARED PARTS (the cloth round, 20 Dec): what the room's Cloth versions (a|b|c/cloth.js) have in common. A version is
// `cloth(THREE, kit) -> { dress(group, ctx), tris }`; `dress` draws the table's top, edge, skirt, legs and the shadow on the floor into the table's group, in the table's own sizes
// (table-cloth.js: the top at TABLE_Y + 0.002, the radius, the drop, the stains, the creases at the rim and where elbows lean, the sheen), and brings its own pixel pattern, its
// own edge and its own legs. The pattern is drawn in the pixel shader, never in yarn geometry, and fades to plain wool where a stitch is smaller than about 2.5 pixels
// (so nothing shimmers as the camera breathes) and in the middle, where the pile and the deck lie (they must read on it).
import { buildCloth, buildWoodLegs, buildGroundShadow } from '../table-cloth.js';

// an sRGB hex as a GLSL vec3 in the shader's linear colour space
export const lin = (THREE, hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
export const glslVec = (a) => 'vec3(' + a.map((x) => x.toFixed(5)).join(', ') + ')';
export const mixLin = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export const luma = (a) => 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];

// the shared tail of a cloth version: style in, the piece out
export function makePiece(style, { legs = 0x3a2214, shadow = [0.03, 0.02, 0.012], tris = 11424 } = {}) {
  return {
    tris,
    style,
    dress(g, ctx) { buildCloth(g, { ...ctx, style }); buildWoodLegs(g, ctx.keep, legs); buildGroundShadow(g, ctx.keep, shadow); },
  };
}
