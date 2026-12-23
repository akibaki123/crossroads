// ROOM VERSION A (the closest to his concept picture): one entry per slot, each build(THREE, kit, opts) -> the piece. Builds are pure.
import { buildShell } from './shell.js';
import { buildWallunit } from './wallunit.js';
import { buildTv } from './tv.js';
import { buildSofa } from './sofa.js';
import { buildLamps } from './lamps.js';
import { buildMood } from './mood.js';
import { buildFrame } from './frame.js';
import { buildClock } from './clock.js';
import { buildCat } from './cat.js';
import { buildDoor } from './door.js';
import { buildPc } from './pc.js';
import { buildStove } from './stove.js';
import { buildPlates } from './plates.js';
import { buildAntlers } from './antlers.js';
import { buildScarves } from './scarves.js';
import { buildCalendar } from './calendar.js';
import { buildPhone } from './phone.js';
import { buildSlippers } from './slippers.js';
import { buildSocks } from './socks.js';
import { buildDoily } from './doily.js';
import { buildFree2 } from './free2.js';
import { buildKitchen, buildStool, buildArmchair, buildGarden } from './seats.js';

import { cloth } from './cloth.js';
export const slots = {
  shell: buildShell,
  wallunit: buildWallunit,
  tv: buildTv,
  kitchen: buildKitchen,
  stool: buildStool,
  armchair: buildArmchair,
  garden: buildGarden,
  sofa: buildSofa,
  lamps: buildLamps,
  mood: buildMood,
  frame: buildFrame,
  clock: buildClock,
  cat: buildCat,
  door: buildDoor,
  pc: buildPc,
  stove: buildStove,
  plates: buildPlates,
  antlers: buildAntlers,
  scarves: buildScarves,
  calendar: buildCalendar,
  phone: buildPhone,
  slippers: buildSlippers,
  socks: buildSocks,
  doily: buildDoily,
  cloth,
};

// the two free things (the walls round), outside the slots: each carries userData.proposal
// (free1, the paprika and garlic on a pine board, removed at his word, 21 Dec 00:43; git keeps it)
export const free2 = buildFree2;
