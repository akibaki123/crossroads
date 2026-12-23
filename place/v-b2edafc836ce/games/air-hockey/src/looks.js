// The look of the things on the table: the table's surface and markings, the pucks, the mallets,
// his hand and sleeve. The room, its lights and the people are in room.js and characters.js.
// A look only changes materials, never the physics or the camera.
//
// The pucks are near-black on a light table: nothing else on or next to the playfield may be as
// dark or as high-contrast as a puck (except the rails, mallets and lines that were always there).

export const look = {
  name: 'plain',
  surface: '#f2f4f7',
  holes: 'rgba(60, 70, 90, 0.22)',
  pocket: 0x050506,
  xray: 0xfff27a,
  scoreAlpha: 0.32,
  puckMaterial: (T) => new T.MeshStandardMaterial({ color: 0x111214, roughness: 0.4, metalness: 0.05 }),
  puckRingMaterial: (T) => new T.MeshBasicMaterial({ color: 0xf6f6f0 }),
  malletMaterial: (T, color) => new T.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.05 }),
  skinMaterial: (T) => new T.MeshStandardMaterial({ color: 0xe0ac8a, roughness: 0.75 }),
  // his sleeve: a hoodie in his own colour (blue), fading out toward the shoulder
  sleeveMaterial: (T, color) => new T.MeshStandardMaterial({ color: color.clone().multiplyScalar(0.62), roughness: 0.92 }),
};
