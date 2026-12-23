// The kit every slot's build() gets (CONTRACT.md "Places"): the game's own drawing helpers from src/view/gfx.js, so a version needs nothing else.
//   Mesher     piles of primitives with a colour each, merged into ONE geometry (vertex colours): `new Mesher().box(w, h, d, { x, y, z, color })...build()`
//   lambert / basic   the game's vertex-colour materials (lit / unlit)
//   canvasTex(w, h, draw(ctx, w, h), { repeat: [x, y] })   a texture from a 2D canvas (freed with the piece)
//   rnd(seed)  a seeded random: `const r = rnd(7); r()` gives 0..1, the same every visit
import { Mesher, lambert, basic, canvasTex, rng } from '../gfx.js';

export const kit = { Mesher, lambert, basic, canvasTex, rnd: rng };

// his room's own (fine.js): eased edges, rounder rounds, grain along the boards, metal that is metal. loader.js gives it to his picks and the free things
import { FineMesher, SoftMesher, withGrain } from './fine.js';
kit.grain = withGrain;   // (the grain on a material whose geometry carries its coordinates already)
export const fineKit = { ...kit, Mesher: FineMesher, fine: true };
export const softKit = { ...kit, Mesher: SoftMesher, fine: true };
