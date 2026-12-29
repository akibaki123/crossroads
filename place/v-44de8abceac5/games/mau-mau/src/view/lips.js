// WHERE A PERSON'S MOUTH IS (round 3, 22 Dec), in his head's frame: { y, z } the middle of his lips on his own sculpted face, z the skin just in front of them.
// The moves that bring a glass, a bottle, a joint, a chip or a hand to the lips used a share of the head's ellipsoid from before the faces were sculpted: 3 to 5 cm
// too high (the joint sat beside the nose) and, on a jaw that stands out, up to 3 cm inside.
import { faceOf } from './faces.js';
import { headShape } from './heads.js';
import { kept } from './custom.js';
const M = kept(new Map(), null, true);
export function lipsOf(B) {
  const key = B.id + '|' + (B.k || 1).toFixed(4); let L = M.get(key); if (L) return L;
  const k = B.k || 1, B1 = { ...B, k: 1, headC: B.headC.clone().divideScalar(k), headR3: B.headR3.clone().divideScalar(k), headR: B.headR / k, neck: B.neck / k };
  const y = B1.headC.y + faceOf(B.id).mY * B1.headR3.y, z = headShape(B.id, B1, 1).front.at(0, y) + 0.007;
  L = { y: y * k, z: z * k }; M.set(key, L); return L;
}
