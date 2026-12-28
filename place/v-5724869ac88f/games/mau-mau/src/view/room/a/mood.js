// ROOM VERSION A, slot `mood`: the evening lighting. { look, lights }.
// look (the shape look.js setPlace takes): a warm evening with the ceiling lamp and the floor lamp on and the TV glowing: a warm hemisphere light, a
// soft warm key, weak warm rim and side, a fill on the camera side, a warm pool under the ceiling lamp, dust motes in the lamplight, a warm brown vignette.
// k is an intensity the way look.js uses it (stadium: hemi 0.7, key 2.3, fill 10, pool 6); vig is [r, g, b] in 0..255 (the screen edge's colour).
// lights (3 point lights, in ROOM coordinates as in the wall plan: x east, z south, y up): the TV's cool green glow in front of the wall unit's niche, the
// dusk blue from the window, and the warm inside of the glass cabinet.
export function buildMood(THREE) {
  const look = {
    bg: 0x140e0b,
    fog: [0x1b130e, 9, 20],
    hemi: [0xffe3bf, 0x6e4a32, 0.55],
    key: [0xffdeb0, 3.2],
    rim: [0xffb77a, 0.4],
    side: [0xffc590, 0.35],
    fill: [0xffe0c4, 2.4],
    pool: [0xffd9a0, 2, 1.9],
    motes: true,
    vig: [92, 66, 50],
    exposure: 1.0,
  };
  const lights = new THREE.Group(); lights.name = 'moodLights';
  const pl = (name, color, k, dist, decay, x, y, z) => { const l = new THREE.PointLight(color, k, dist, decay); l.name = name; l.position.set(x, y, z); lights.add(l); return l; };
  pl('tvGlow', 0xb7f2c8, 4.5, 4.5, 1.3, 0.3, 1.15, 2.35);
  pl('windowDusk', 0x84a0e6, 3.5, 5.5, 1.2, 2.55, 1.55, 0.0);
  pl('cabinetGlow', 0xffc98a, 2.5, 3.2, 1.3, 1.25, 1.3, 2.45);
  return { look, lights };
}
