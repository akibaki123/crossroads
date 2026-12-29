// The passage: black, and in it the first metres of the cave that leads to the casino town, the same for everybody who looks in: rock, ice, far ahead a crack of blue light (src/wayin/cave.js). What comes after that is his own (src/wayin/tunnel.js).
import { shell } from '../../kit/things.js';
import { into } from '../../plan.js';
import { houseCave } from '../../wayin/cave.js';
import { DARK } from '../../wayin/tunnel.js';
export function build(kit) {
  const m = ['concrete', 0x141212], { THREE, room: r } = kit; shell(kit.pile, kit.room, { floor: m, wall: m, ceil: m, cheek: m }); const cave = houseCave(new THREE.Matrix4().makeRotationY(r.yaw).setPosition(r.x, r.y, r.z)); kit.group.add(cave.g); cave.frame(0, 1.58, 2, -DARK.IN);
  return { frame() { const e = kit.eye(); if (!e) return; const p = into(r, e.x, e.z); cave.frame(p[0], (e.y ?? r.y + 1.58) - r.y, p[1], -DARK.IN); } };
}
