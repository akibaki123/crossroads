// B / mood: the evening in the flat, lamps on and the derby glowing: warm cream light from above and from the lamps, an amber rim,
// a dusky blue from the window on one side, a bright cosy pool over the table. `look` has the shape look.js setPlace takes
// ({ bg, fog: [color, near, far], hemi: [sky, ground, k], key: [color, k], rim, side, fill, pool: [color, k], motes, vig: [r, g, b] (0..255, the
// vignette's cool edge, here a warm brown), exposure }); `lights` is a group of two extra point lights in ROOM coordinates: the TV's glow and
// the window's dusk. (The foundation's own lights at the lamp markers do the lamps.)
export function buildMood(THREE) {
  const look = {
    bg: 0x1c120e,
    fog: [0x2a1a12, 9, 26],
    hemi: [0xffe2bc, 0x8a5a3c, 0.95],
    key: [0xffd49c, 1.15],
    rim: [0xffb870, 0.5],
    side: [0x9aa8e8, 0.35],
    fill: [0xffe0b8, 7],
    pool: [0xffd8a0, 6.5],
    motes: true,
    vig: [92, 62, 48],
    exposure: 1.08,
  };
  const lights = new THREE.Group(); lights.name = 'moodLights';
  const tv = new THREE.PointLight(0x9ad0ff, 3.2, 4.2, 1.3); tv.name = 'tvGlow'; tv.position.set(-0.3, 1.05, 2.3); lights.add(tv);
  const win = new THREE.PointLight(0x8a98e8, 2.4, 5, 1.3); win.name = 'windowDusk'; win.position.set(2.5, 1.5, 0.0); lights.add(win);
  return { look, lights };
}
