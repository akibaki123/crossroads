// The passage: black.
import { shell } from '../../kit/things.js';
export function build(kit) { const m = ['concrete', 0x141212]; shell(kit.pile, kit.room, { floor: m, wall: m, ceil: m, cheek: m }); return {}; }
