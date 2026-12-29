// THE PASSAGE behind Mammoth (arcade.tajna; opened by the code: rooms/arcade/kod.js): straight, narrow, four steps of rock with a crack of light far ahead. DARK.IN metres in it shuts behind whoever walks on, and from there on he is in a cave of his
// own (src/wayin/), out of which he comes into the casino town, which is no room of the house (src/town.js). Nobody gets to the end wall; a door `dalje` with nothing on it is that wall.
export const LONG = 3.2;
export default {
  shape: {
    height: 2.2, floor: [{ r: [-0.5, -LONG, 0.5, 0] }], dark: [-0.5, -LONG, 0.5, -0.3],
    doors: { in: { at: [0, 0], face: 's', w: 0.86, h: 2.02, kind: 'door', leaf: false, thick: true }, dalje: { at: [0, -LONG], face: 'n', w: 0.94, h: 2.06, kind: 'door', leaf: false, thick: true, bricked: true, spill: false } },
    solids: [],
  },
  uses: {}, ambient: { lo: [0, 0, 0], hi: [0, 0, 0] }, tint: 0x0a0808, lights: [],
  build: () => import('./build.js'),
};
