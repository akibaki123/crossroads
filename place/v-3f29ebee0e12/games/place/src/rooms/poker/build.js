import { shell, litSign, doorFrame } from '../../kit/things.js';
import { TABLES, LAY } from './index.js';
import { poker } from './play.js';
const PI = Math.PI;
export async function build(kit) {
  const p = kit.pile, r = kit.room;
  shell(p, r, { floor: ['carpet', 0x3a1020], wall: ['plaster', 0x5a1e30], dado: ['boards', 0x3a1a14, 1.0], ceil: ['plaster', 0x1c0d14], rail: 0xb08a48, skirt: 0x1a0c0c, cheek: ['wood', 0x3a1a14], fine: 0.3 }); await kit.breath();
  for (const [x, z] of TABLES) { p.at(x, 0.004, z); p.box(4.4, 0.008, 3.4, { color: 0x24303a, mat: 'carpet', gloss: 0 }); p.end(); }
  for (const s of [-1, 1]) { p.box(0.09, 2.2, 0.5, { x: s * 0.62, y: 1.08, z: 2.8, color: 0x2a120e, mat: 'wood' }); } p.at(0, 2.42, 2.57, PI); litSign(p, kit.art, 'poker-izlaz', 'EXIT', 0.5, 0.16, '#7affa0'); p.end(); for (const [x, name] of [[-3.05, 'KNOCKOUT'], [3.05, 'OPEN TABLE']]) { p.at(x, 2.35, -2.57, 0); litSign(p, kit.art, 'poker-' + name, name, 1.5, 0.3, '#ffc35a'); p.end(); }
  doorFrame(p, r.doors.in, 0x2a120e);
  return poker(kit, LAY);
}
