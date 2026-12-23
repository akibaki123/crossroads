// Version B of the old Yugoslav living room: the Balkan flat pushed goofy. One entry per slot, each build(THREE, kit, opts); pure.
import { buildShell } from './shell.js';
import { buildWallunit } from './wallunit.js';
import { buildTV } from './tv.js';
import { buildLamps } from './lamps.js';
import { buildFrame } from './frame.js';
import { buildClock } from './clock.js';
import { buildMood } from './mood.js';
import { buildCat } from './cat.js';
import { buildSofa } from './sofa.js';
import { buildKitchen, buildStool, buildArmchair, buildGarden } from './seats.js';
import { buildDoor } from './door.js';
import { buildPC } from './pc.js';
import { buildStove } from './stove.js';
import { buildFree1, buildFree2 } from './free.js';
import { buildPhone, buildSlippers, buildSocks, buildDoily } from './small.js';
import { buildPlates, buildAntlers, buildScarves, buildCalendar } from './wall.js';
import { cloth } from './cloth.js';
export const slots = {
  shell: buildShell,
  wallunit: buildWallunit,
  tv: buildTV,
  lamps: buildLamps,
  sofa: buildSofa,
  kitchen: buildKitchen, stool: buildStool, armchair: buildArmchair, garden: buildGarden,
  frame: buildFrame,
  clock: buildClock,
  cat: buildCat,
  mood: buildMood,
  door: buildDoor,
  pc: buildPC,
  stove: buildStove,
  phone: buildPhone, slippers: buildSlippers, socks: buildSocks, doily: buildDoily,
  plates: buildPlates, antlers: buildAntlers, scarves: buildScarves, calendar: buildCalendar,
  cloth,
};

// his two own things: read by the foundation from these exports (not from `slots`); each group carries userData.proposal
export const free1 = buildFree1;
export const free2 = buildFree2;
