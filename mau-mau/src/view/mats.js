// THE MATERIALS (the looks round, 22 Dec): what every lit thing in the game is made of. How to use it: media/review/LOOK-KIT.md.
//
// There is one lit shader: three's Lambert plus the block below (highlights, a small drawn reflection, a rim of light, light through thin
// things, the cloth's red bounce, the shade under the table). What makes wood wood and glass glass is eight numbers (KINDS), so a new kind
// is a line, not a new program to compile. Every THREE.MeshLambertMaterial in the game gets it by itself (its prototype is patched here); a
// material nobody named is `matte`.
//
//   M.wood({ color, map, side, ... })    a new material of that kind (all of MeshLambertMaterial's options)
//   kind(mat, 'wood')                    makes an existing Lambert that kind (any time: only numbers change)
//   mesher.box(w, h, d, { mat: 'metal' })   one part of a merged mesh of another kind (gfx.js Mesher writes the aMat attribute; no extra draw)
//   M.glass({ color, opacity })          see-through glass: clear face on, solid and shiny at its edges
//   a material with its own onBeforeCompile calls bindKit(sh, mat) first and puts kitKey('its name') in customProgramCacheKey
//
// Q.low (KVALITET: NIZAK) compiles the short version: Lambert and one highlight, as before this round.

import * as THREE from 'three';
import { TABLE_Y, TABLE_R } from './rig.js';

//            spec: highlight strength   gloss: its tightness   env: how much it mirrors   rim: light at the edge
//            wrap: light creeping round the form   thru: light coming through from behind   metal: 1 = metal, -1 = coloured glass drawn solid
//            blur: how blurred the mirror picture is (0 sharp .. 6)
// KVALITET, for whoever draws a lighter version of something: Q.level 0 NIZAK, 1 SREDNJI, 2 VISOK; Q.low is true on NIZAK. Read it when you build; it
// can change while the game runs (his click in MENI, or the automatic step down), so a thing already standing asks to be told:
//   const off = Q.onChange((q) => { body.geometry = q.low ? lightGeo : fullGeo; });   // off() when the thing is thrown away
export const Q = { level: 2, low: false, subs: new Set(), onChange(fn) { Q.subs.add(fn); return () => Q.subs.delete(fn); } };
export function setQ(level) { level = Math.max(0, Math.min(2, level | 0)); if (level === Q.level) return false; Q.level = level; Q.low = level === 0; for (const fn of [...Q.subs]) { try { fn(Q); } catch (e) { console.warn('quality:', e); } } return true; }

export const KINDS = {
  matte: { spec: 0.03, gloss: 12, env: 0, rim: 0.03, wrap: 0.05, thru: 0, metal: 0, blur: 5 },          // plaster, wallpaper, anything unnamed
  skin: { spec: 0.10, gloss: 22, env: 0.015, rim: 0.16, wrap: 0.22, thru: 0.22, metal: 0, blur: 5 },
  cloth: { spec: 0, gloss: 8, env: 0, rim: 0.14, wrap: 0.16, thru: 0.06, metal: 0, blur: 5 },           // cotton, jersey, denim
  wool: { spec: 0, gloss: 6, env: 0, rim: 0.5, wrap: 0.30, thru: 0.10, metal: 0, blur: 5 },            // knits, felt: a fuzzy bright edge
  satin: { spec: 0.24, gloss: 14, env: 0.05, rim: 0.22, wrap: 0.10, thru: 0, metal: 0, blur: 4 },       // a tracksuit, silk, a kitchen oilcloth
  hair: { spec: 0.085, gloss: 13, env: 0, rim: 0.24, wrap: 0.14, thru: 0.10, metal: 0, blur: 5 },
  wood: { spec: 0.16, gloss: 34, env: 0.10, rim: 0.05, wrap: 0, thru: 0, metal: 0, blur: 3.6 },         // varnished
  ceramic: { spec: 0.95, gloss: 190, env: 0.48, rim: 0.06, wrap: 0.10, thru: 0.04, metal: 0, blur: 1.2 },   // glaze, enamel
  bottle: { spec: 1.1, gloss: 260, env: 0.62, rim: 0.05, wrap: 0.10, thru: 0.55, metal: -1, blur: 1.5 },    // coloured glass, drawn solid (a beer bottle)
  glass: { spec: 1.2, gloss: 300, env: 0.80, rim: 0, wrap: 0, thru: 0, metal: 0, blur: 1.2 },
  liquid: { spec: 0.45, gloss: 160, env: 0.10, rim: 0, wrap: 0.3, thru: 0.8, metal: 0, blur: 1 },
  metal: { spec: 0.75, gloss: 46, env: 1.0, rim: 0, wrap: 0, thru: 0, metal: 1, blur: 2.2 },            // brushed: hinges, a lighter's hood
  chrome: { spec: 1.2, gloss: 220, env: 1.25, rim: 0, wrap: 0, thru: 0, metal: 1, blur: 0.6 },          // polished: gold teeth, a tap
  plastic: { spec: 0.34, gloss: 60, env: 0.10, rim: 0.05, wrap: 0.08, thru: 0.03, metal: 0, blur: 2.6 },
  paper: { spec: 0.02, gloss: 10, env: 0, rim: 0.02, wrap: 0.12, thru: 0.18, metal: 0, blur: 5 },
  card: { spec: 0.10, gloss: 40, env: 0.05, rim: 0, wrap: 0.05, thru: 0, metal: 0, blur: 3.4 },         // a coated playing card
  rubber: { spec: 0.06, gloss: 9, env: 0, rim: 0.10, wrap: 0.05, thru: 0, metal: 0, blur: 5 },
  leaf: { spec: 0.14, gloss: 24, env: 0.03, rim: 0.10, wrap: 0.12, thru: 0.6, metal: 0, blur: 4 },
  leather: { spec: 0.22, gloss: 24, env: 0.07, rim: 0.08, wrap: 0.04, thru: 0, metal: 0, blur: 4 },     // shoes, belts
  nylon: { spec: 0.13, gloss: 9, env: 0.02, rim: 0.2, wrap: 0.14, thru: 0.04, metal: 0, blur: 5 },         // a tracksuit: a soft broad shine, not a balloon's bar
};
export const KIND_NAMES = Object.keys(KINDS);
// the number a merged mesh's vertices carry (aMat): 0 = the material's own kind
export const MAT = Object.fromEntries(KIND_NAMES.map((k, i) => [k, i + 1]));
const A = (k) => new THREE.Vector4(k.spec, k.gloss, k.env, k.rim), B = (k) => new THREE.Vector4(k.wrap, k.thru, k.metal, k.blur);

export const KIT = { env: { value: null }, yaw: { value: new THREE.Vector2(1, 0) }, rim: { value: new THREE.Color(0.5, 0.58, 0.86) }, bounce: { value: new THREE.Color(0, 0, 0) },
  table: { value: new THREE.Vector3(TABLE_Y, TABLE_R, 1) } }; // (table: its height, its radius, how lit a thing 3.2 m from it still is)
const NUM = new WeakMap(); // material -> { A, B } (the uniforms: numbers of its kind)
export function kind(mat, name, over = null) {
  const k = { ...(KINDS[name] || KINDS.matte), ...(over || {}) }; mat.userData.kind = name;
  let n = NUM.get(mat); if (!n) NUM.set(mat, n = { A: { value: null }, B: { value: null } });
  n.A.value = A(k); n.B.value = B(k); return mat;
}
const numOf = (mat) => { if (!NUM.has(mat)) kind(mat, mat.userData.kind || 'matte'); return NUM.get(mat); };

const f = (x) => { const s = String(+x.toFixed(4)); return /[.e]/.test(s) ? s : s + '.0'; }, v4 = (v) => 'vec4(' + [v.x, v.y, v.z, v.w].map(f).join(',') + ')';
const N = KIND_NAMES.length + 1;
const VERT_PARS = () => `
attribute float aMat; uniform vec4 uKA, uKB; flat varying vec4 vKA, vKB;
#ifndef KIT_LOW
  varying vec3 vKW;
#endif
const vec4 KA[${N}] = vec4[${N}](vec4(0.0),${KIND_NAMES.map((k) => v4(A(KINDS[k]))).join(',')});
const vec4 KB[${N}] = vec4[${N}](vec4(0.0),${KIND_NAMES.map((k) => v4(B(KINDS[k]))).join(',')});
#ifndef KIT_CODE
#define KIT_CODE aMat
#endif
`;
const VERT = `
{
  int kc = int(KIT_CODE + 0.5); vKA = kc < 1 ? uKA : KA[min(kc, ${N - 1})]; vKB = kc < 1 ? uKB : KB[min(kc, ${N - 1})];
  #ifndef KIT_LOW
  vec4 kw = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    kw = instanceMatrix * kw;
  #endif
  vKW = (modelMatrix * kw).xyz;
  #endif
}
`;
const FRAG_PARS = `
flat varying vec4 vKA, vKB; vec4 kA, kB; float kSh = 1.0, kNoSh = 0.0, kKey = 0.0;   // (kSh: the key's shadow here; kNoSh: 1 = this pixel takes none)  // (kA, kB: this pixel's numbers; a hook may change them)
#ifndef KIT_LOW
varying vec3 vKW; uniform samplerCube uKEnv; uniform vec2 uKYaw; uniform vec3 uKRim, uKBounce; uniform vec3 uKTable;
vec3 kitEnv(vec3 d, float lod) { return textureLod(uKEnv, vec3(d.x * uKYaw.x - d.z * uKYaw.y, d.y, d.x * uKYaw.y + d.z * uKYaw.x), lod).rgb; }
#endif
// one light on the surface: the diffuse part may creep round the form (skin, wool), some of it may come through from behind (an ear, a leaf), and a highlight
void RE_Direct_Kit(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight) {
  float nl = dot(geometryNormal, directLight.direction);
  #ifdef KIT_LOW
    reflectedLight.directDiffuse += saturate(nl) * directLight.color * BRDF_Lambert(material.diffuseColor);
    if (kA.x > 0.2) reflectedLight.directSpecular += directLight.color * (kA.x * 0.3 * pow(saturate(dot(geometryNormal, normalize(directLight.direction + geometryViewDir))), min(kA.y, 90.0)) * step(0.0, nl));
  #else
    vec3 dif = BRDF_Lambert(material.diffuseColor);
    #ifdef KIT_MID   // (SREDNJI: only the key light has a highlight and comes through things)
      if (kKey < 0.5) { reflectedLight.directDiffuse += (saturate((nl + kB.x) / (1.0 + kB.x)) * directLight.color) * dif; return; }
      kKey = 0.0;
    #endif
    reflectedLight.directDiffuse += (saturate((nl + kB.x) / (1.0 + kB.x)) * directLight.color) * dif;
    // through: the light takes the thing's own colour twice (skin goes red, a leaf goes yellow green)
    float back = pow(saturate(dot(geometryViewDir, -normalize(directLight.direction + geometryNormal * 0.35))), 3.0) + 0.35 * saturate(-nl);
    reflectedLight.directDiffuse += directLight.color * dif * sqrt(material.diffuseColor) * (kB.y * back);
    if (kA.x > 0.0) {
      float nh = saturate(dot(geometryNormal, normalize(directLight.direction + geometryViewDir)));
      vec3 tint = mix(vec3(1.0), material.diffuseColor * 1.6, max(kB.z, 0.0));
      reflectedLight.directSpecular += directLight.color * tint * (kA.x * 0.5 * pow(nh, kA.y) * saturate(nl * 5.0 + 0.2));
    }
  #endif
}
#undef RE_Direct
#define RE_Direct RE_Direct_Kit
`;
const FRAG_OUT = `
#ifdef KIT_LOW
  vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + totalEmissiveRadiance;
#else
  vec3 kV = normalize(vViewPosition), kN = normal; float kNV = saturate(dot(kN, kV)), kF = pow(1.0 - kNV, 4.0);
  vec3 kNw = inverseTransformDirection(kN, viewMatrix), kDif = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
  // the table: its cloth throws its colour up on chins, hands and bottles; under it, less light arrives
  {
    vec3 toC = vec3(vKW.xz * min(1.0, uKTable.y * 0.8 / max(length(vKW.xz), 0.001)) - vKW.xz, uKTable.x - vKW.y).xzy;
    float d = length(toC), up = saturate(dot(kNw, toC / max(d, 0.001)) * 0.8 + 0.2) * smoothstep(0.0, 0.05, vKW.y - uKTable.x);
    kDif += diffuseColor.rgb * uKBounce * (up / (1.0 + d * d * 9.0));
    float r = length(vKW.xz) * 1.55 / max(2.3 - vKW.y, 0.3);
    kDif *= mix(1.0, uKTable.z, smoothstep(1.5, 3.2, length(vKW.xz)));   // (the lamp hangs over the table: the walls get less of it)
    kDif *= 1.0 - 0.55 * (1.0 - smoothstep(uKTable.y * 0.72, uKTable.y * 1.12, r)) * smoothstep(0.02, 0.16, uKTable.x - vKW.y);
  }
  #if NUM_DIR_LIGHT_SHADOWS > 0
    // a thing's shadow takes some of the other lights too (a drawn shadow, darker than a real room's), only on what faces the key: the far side of a face keeps its fill
    kDif *= 1.0 - 0.42 * (1.0 - kSh) * saturate(dot(kN, directionalLights[0].direction) * 4.0);
  #endif
  float kLight = dot(kDif / max(diffuseColor.rgb, vec3(0.03)), vec3(0.33));     // how lit this spot is: edges and mirrors go down with it
  kDif *= 1.0 - 0.82 * max(kB.z, 0.0);
  vec3 kSpec = reflectedLight.directSpecular;
  if (kA.z > 0.0) {
    vec3 R = inverseTransformDirection(reflect(-kV, kN), viewMatrix), e = kitEnv(R, kB.w);
    kSpec += kB.z > 0.5 ? e * diffuseColor.rgb * kA.z * (0.85 + 0.8 * kF) : e * kA.z * (0.16 + 0.84 * kF);
    if (kB.z < -0.5) kDif = kDif * 0.55 + kitEnv(-inverseTransformDirection(normalize(kV + kN * 0.55), viewMatrix), 3.5) * diffuseColor.rgb * (1.3 * (0.35 + 0.65 * kNV));   // what shows through coloured glass, bent
  }
  kSpec += uKRim * (kA.w * pow(1.0 - kNV, 3.0) * (0.35 + 0.65 * saturate(kNw.y + 0.5)) * min(kLight * 1.6 + 0.15, 1.4)) * (0.35 + diffuseColor.rgb);
  #ifdef KIT_GLASS
    // clear glass: thin face on, a tinted solid edge, and its reflections never thinner than themselves
    float kEdge = pow(1.0 - kNV, 2.2);
    kDif = mix(kDif, kitEnv(-inverseTransformDirection(normalize(kV + kN * 0.4), viewMatrix), 2.5) * diffuseColor.rgb, 0.5);
    diffuseColor.a = saturate(diffuseColor.a * (0.45 + 1.9 * kEdge) + dot(kSpec, vec3(0.30)));
    kDif *= diffuseColor.a > 0.0 ? 1.0 : 0.0;
  #endif
  vec3 outgoingLight = kDif + kSpec + totalEmissiveRadiance;
#endif
`;

// three's light loop, with the key's shadow kept in kSh
const LOOP = THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*);/, 'kSh = mix($1, 1.0, kNoSh); directLight.color *= kSh; kKey = 1.0;');
const LINE = 'vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;';
// put the kit into a Lambert's shader. code: a GLSL expression for the kind's number of a vertex, in place of the aMat attribute
// hook: GLSL run before the light, where a shader of its own may change this pixel's numbers (kA = spec, gloss, env, rim; kB = wrap, thru, metal, blur)
export function bindKit(sh, mat, { code = null, hook = '' } = {}) {
  const n = numOf(mat), d = { ...(sh.defines || {}) };
  if (Q.low || !KIT.env.value) d.KIT_LOW = ''; else if (Q.level === 1) d.KIT_MID = ''; if (mat.userData.glass) d.KIT_GLASS = ''; if (code) d.KIT_CODE = code;
  sh.defines = d;
  sh.uniforms.uKA = n.A; sh.uniforms.uKB = n.B; sh.uniforms.uKEnv = KIT.env; sh.uniforms.uKYaw = KIT.yaw; sh.uniforms.uKRim = KIT.rim; sh.uniforms.uKBounce = KIT.bounce; sh.uniforms.uKTable = KIT.table;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + VERT_PARS()).replace('#include <project_vertex>', '#include <project_vertex>' + VERT);
  sh.fragmentShader = sh.fragmentShader.replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>' + FRAG_PARS).replace('#include <lights_lambert_fragment>', 'kA = vKA; kB = vKB; ' + hook + '\n#include <lights_lambert_fragment>').replace('#include <lights_fragment_begin>', LOOP).replace(LINE, FRAG_OUT);
}
export const kitKey = (name = '') => 'kit' + (Q.low || !KIT.env.value ? 'L|' : Q.level === 1 ? 'M|' : 'H|') + name;
{ // every Lambert in the game, whoever makes it
  const P = THREE.MeshLambertMaterial.prototype;
  P.onBeforeCompile = function (sh) { bindKit(sh, this); };
  P.customProgramCacheKey = function () { return kitKey(this.userData.glass ? 'glass' : '') + (Object.prototype.hasOwnProperty.call(this, 'onBeforeCompile') ? this.onBeforeCompile.toString() : ''); };   // (one with code of its own and no name of its own goes by its code: else all of those had one program, the first one's)
}
// what keeps three's plain Lambert (the far stadium: nothing there is close enough to show it)
export function plain(mat) { mat.onBeforeCompile = () => {}; mat.customProgramCacheKey = () => 'plain'; return mat; }

// the shortest road for a piece built before the kit: every plain Lambert in it takes a kind, from its mesh's name, else the piece's own (the room's
// slots, place-soba.js). A mesh whose builder chose a kind keeps it; one that mixes things carries aMat instead (Mesher `mat:`)
const BY_NAME = [[/floor(?!.?rug)|parquet|door|leaf/i, 'wood'], [/rug|fringe|kilim/i, 'wool'], [/drape|curtain|lace/i, 'cloth'], [/wall/i, 'matte'], [/glass|pane/i, 'glass'], [/shade/i, 'paper'], [/plate/i, 'ceramic']];
const BY_SLOT = { wallunit: 'wood', clock: 'wood', frame: 'wood', door: 'wood', kitchen: 'wood', stool: 'wood', antlers: 'wood', tv: 'plastic', pc: 'plastic', phone: 'plastic', garden: 'plastic', stove: 'ceramic', plates: 'ceramic',
  sofa: 'cloth', armchair: 'wood', doily: 'cloth', cat: 'wool', slippers: 'wool', scarves: 'wool', socks: 'wool', calendar: 'paper' };
export function kindsOf(piece, slot) {
  if (!piece || !piece.traverse) return;
  piece.traverse((o) => { const m = o.material; if (!m || !m.isMeshLambertMaterial || m.userData.kind) return; const r = BY_NAME.find(([re]) => re.test(o.name)); const k = r ? r[1] : BY_SLOT[slot]; if (k) { if (k === 'glass') m.userData.glass = m.transparent; kind(m, k); } });
}

export const M = {};
for (const k of KIND_NAMES) M[k] = (o = {}) => { const { over, ...rest } = o; return kind(new THREE.MeshLambertMaterial(rest), k, over); };
M.glass = (o = {}) => { const { over, ...rest } = o, m = new THREE.MeshLambertMaterial({ color: 0xe8f4fa, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, ...rest }); m.userData.glass = true; return kind(m, 'glass', over); };

// ------------------------------------------------------------------------------------------------
// The reflection picture: a tiny room of flat bright shapes drawn once per place into a small cube (its blurred versions are its mipmaps).
// Its frame is the viewer's: +z toward him, +x his right, so a highlight sits where the key light is from every seat.
const box = (sc, w, h, d, x, y, z, c, k = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide, fog: false, toneMapped: false })); m.position.set(x, y, z); m.lookAt(0, y > 3 ? 0 : y, 0); sc.add(m); return m; };
const sky = (sc, top, mid, low) => { // a ball: the sky's colour, the horizon's, the ground's
  const g = new THREE.SphereGeometry(20, 24, 16), p = g.attributes.position, col = [], a = new THREE.Color(top), b = new THREE.Color(mid), c = new THREE.Color(low), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20; t.copy(b).lerp(y > 0 ? a : c, Math.min(1, Math.abs(y) * 2.2)); col.push(t.r, t.g, t.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  sc.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, toneMapped: false })));
};
export const ENV = {
  // night, four banks of floodlights, the dark red stands, the pitch
  stadion(sc) {
    sky(sc, 0x24305c, 0x4a3038, 0x5a4030);   // (the ground is the cloth's warm dark, not the pitch: gold went olive in the green)
    // two tall soft panels: the bright bar down the side of a bottle or a glass, the way cartoons draw it
    box(sc, 5.5, 14, 0.1, 7, 0.5, 6, 0xfff2e0, 2.6); box(sc, 2.6, 14, 0.1, -9, 0.5, 3, 0xa8c0ff, 1.1);
    for (const [x, z, k] of [[7, 5, 16], [-9, 4, 7], [-6, -10, 8], [8, -9, 6]]) box(sc, 4.2, 1.7, 0.1, x, 7.5, z, 0xfff0d8, k);
    box(sc, 16, 1.2, 0.1, 0, 1.6, -13, 0x86a4ff, 0.9);
  },
  // the lamp over the table, the window, the warm walls, the TV
  soba(sc) {
    sky(sc, 0xe8c090, 0xa06a34, 0x4a2614);
    const l = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe2b0).multiplyScalar(14), side: THREE.DoubleSide, fog: false, toneMapped: false })); l.position.set(1.6, 6, 0.6); l.rotation.x = Math.PI / 2; sc.add(l);
    for (const x of [-1.4, 1.4]) box(sc, 2.4, 9, 0.1, 7 - x * 0.7, 0.6, 6 + x * 0.8, 0xffeccc, 2.8);   // (the window, two panes: tall, so it runs down a bottle's side)
    box(sc, 2.4, 9, 0.1, -9, 0.6, 3, 0xffb060, 1.1);
    box(sc, 1.8, 1.4, 0.1, 1, 2.4, -9, 0xa8d8ff, 2.2); box(sc, 4, 0.7, 0.1, -9, 2.6, 0, 0xffc070, 3);
  },
};
const CUBES = new WeakMap(), NONE = new THREE.Color(0, 0, 0); // renderer -> { place: its cube }
// before a picture is drawn: this renderer's reflections, turned to the viewer, and the kit's light (look.js calls it every frame; the menu's turntable
// too, with no table). o: { place, yaw, rim (Color), bounce (Color), table: [height, radius, far] or null }
export function useKit(renderer, { place = 'stadion', yaw = 0, rim = null, bounce = null, table = null } = {}) {
  KIT.yaw.value.set(Math.cos(yaw), Math.sin(yaw)); if (rim) KIT.rim.value.copy(rim); KIT.bounce.value.copy(table && bounce ? bounce : NONE);
  if (table) KIT.table.value.set(table[0], table[1], table[2]); else KIT.table.value.set(-9, 0.001, 1);
  if (!renderer) return;
  const id = ENV[place] ? place : 'stadion'; let C = CUBES.get(renderer); if (!C) CUBES.set(renderer, C = {});
  if (!C[id]) {
    const sc = new THREE.Scene(); ENV[id](sc);
    const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const cam = new THREE.CubeCamera(0.1, 50, rt), ac = renderer.autoClear; renderer.autoClear = true; cam.update(renderer, sc); renderer.autoClear = ac;
    sc.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    C[id] = rt;
  }
  KIT.env.value = C[id].texture;
}
export function freeKit(renderer) { const C = renderer && CUBES.get(renderer); if (!C) return; for (const k in C) { if (KIT.env.value === C[k].texture) KIT.env.value = null; C[k].dispose(); } CUBES.delete(renderer); }
