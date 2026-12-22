// C / mood: an evening in the flat: the lamps on and the TV glowing, a dim warm room with a cool light coming in at the window.
// Returns { look, lights }; look is the shape look.js setPlace takes. The three extra point lights (room coordinates, x east, z south):
// the floor lamp's warm pool in the corner, the TV's cool flicker on the south wall, and the street lamp blue-grey through the window.
// `lights.userData.update(dt)` makes the TV's light flicker (called if the room calls its pieces' update).
import { PI } from './util.js';

export function build(THREE, kit) {
  const look = {
    bg: 0x140c08, fog: [0x2a1a10, 10, 40],
    hemi: [0xffe6c8, 0x8a5a3a, 0.68], key: [0xffdcac, 4.3], rim: [0x9ab4e8, 0.6], side: [0xffbc84, 0.25],
    fill: [0xffe2c8, 2.1], pool: [0xffcf98, 0.7, 1.7],
    motes: true, vig: [92, 58, 46], exposure: 1.0, far: 0.9,
  };
  const lights = new THREE.Group(); lights.name = 'mood_lights';
  const lamp = new THREE.PointLight(0xffc27a, 6, 4.5, 1.2); lamp.position.set(2.45, 1.45, 2.45); lamp.name = 'floorlamp'; lights.add(lamp);
  const tv = new THREE.PointLight(0x9ab8ff, 3.2, 3.2, 1.4); tv.position.set(-0.3, 1.2, 2.35); tv.name = 'tv'; lights.add(tv);
  const win = new THREE.PointLight(0x7a98d0, 2.2, 3.5, 1.3); win.position.set(2.7, 1.6, 0.0); win.name = 'window'; lights.add(win);
  let t = 0;
  lights.userData.update = (dt) => { t += dt; tv.intensity = 3.2 * (0.9 + 0.1 * Math.sin(t * 19) * Math.sin(t * 2.3) + (Math.sin(t * 7.3) > 0.9 ? 0.08 : 0)); };
  void PI;
  return { look, lights };
}
