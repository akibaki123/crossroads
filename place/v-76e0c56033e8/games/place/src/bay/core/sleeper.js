// The one in the hammock on the island's beach: asleep with his mask on (somebody has painted eyes on it), one arm over the side, a shirt with the sign for pause. Nothing ever worries him; he has noticed what he lives in and finds it comfortable (what he says: locals-lines.js). Ours, out of round parts.
// A frame of his own: x along the hammock from his head's rope to his feet's, y up, 0 the hammock's lowest point; metres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, ball, box, cyl, rod } from '../games/flats/people.js';
import { Many } from './many.js';
import { S } from '../spots.js';
const A = [-16.15, 63.4], B = [-13.9, 66.35], LOW = 0.84, SAND = -0.45;   // (the hammock as island.js hangs it: its two ends, how high it hangs in the middle; the place's units)
export const HAMMOCK = { at: [(A[0] + B[0]) / 2 * S, LOW * S, (A[1] + B[1]) / 2 * S], yaw: -Math.atan2(B[1] - A[1], B[0] - A[0]), long: Math.hypot(B[0] - A[0], B[1] - A[1]) * S };
const SKIN = '#c98a62', HAIR = '#5a3a26', SHIRT = '#2c3f8a', ROBE = '#d8a13a', SHORTS = '#e2553c', DARK = '#1c1420';
const foot = (x, y, z) => ball(SKIN, x + 0.03, y + 0.07, z, 0.045, 0.12, 0.05, 8, 7, { rz: -0.35 });
const MAKE = [
  () => [ // what lies still: hips, legs crossed at the ankles, the robe under him, his arm behind his head, the cushion; the coconut and a slipper in the sand
    ball(ROBE, -0.28, 0.1, 0, 0.5, 0.075, 0.34, 14, 7), ball(ROBE, 0.22, 0.07, 0.02, 0.34, 0.06, 0.3, 12, 6), ball(SHORTS, 0.04, 0.15, 0, 0.19, 0.125, 0.2, 12, 8),
    rod(SHORTS, [0.05, 0.16, 0.1], [0.34, 0.27, 0.08], 0.095, 9, 0.085), rod(SHORTS, [0.05, 0.16, -0.1], [0.34, 0.24, -0.1], 0.095, 9, 0.085), ...[[0.2, 0.3, 0.1], [0.13, 0.27, -0.13], [0.28, 0.33, -0.1]].map((p) => ball('#ffe28a', ...p, 0.03, 0.02, 0.03, 6, 4)),
    rod(SKIN, [0.32, 0.265, 0.08], [0.5, 0.32, 0.06], 0.07, 8, 0.065), rod(SKIN, [0.5, 0.32, 0.06], [0.9, 0.4, -0.07], 0.062, 8, 0.042), foot(0.9, 0.4, -0.08), rod(SKIN, [0.32, 0.235, -0.1], [0.5, 0.33, -0.1], 0.07, 8, 0.065), rod(SKIN, [0.5, 0.33, -0.1], [0.88, 0.5, 0.05], 0.062, 8, 0.042),
    rod(ROBE, [-0.52, 0.27, 0.19], [-0.72, 0.32, 0.43], 0.075, 8, 0.085), rod(SKIN, [-0.72, 0.32, 0.43], [-0.9, 0.3, 0.16], 0.048, 8, 0.04), ball(SKIN, -0.9, 0.29, 0.12, 0.06, 0.04, 0.07, 8, 6),
    ball('#f4ead2', -0.92, 0.25, 0.0, 0.15, 0.085, 0.27, 12, 8), box('#3aa0a0', -0.92, 0.255, -0.1, 0.31, 0.15, 0.03), box('#3aa0a0', -0.92, 0.255, 0.1, 0.31, 0.15, 0.03),
    ball('#6a4a30', -0.3, SAND + 0.1, -0.62, 0.11, 0.11, 0.11, 12, 9), cyl('#f8f4ea', -0.3, SAND + 0.195, -0.62, 0.07, 0.075, 0.02, 12), rod('#ff5a7a', [-0.31, SAND + 0.19, -0.62], [-0.37, SAND + 0.36, -0.58], 0.009, 5), box('#ffce3a', 0.75, SAND + 0.03, -0.55, 0.26, 0.025, 0.1, { ry: 0.5 }), rod('#e2553c', [0.79, SAND + 0.07, -0.6], [0.84, SAND + 0.04, -0.63], 0.01, 4), rod('#e2553c', [0.79, SAND + 0.07, -0.6], [0.8, SAND + 0.04, -0.52], 0.01, 4)],
  () => [ // his chest and belly: they breathe; on the shirt the sign for pause
    ball(SHIRT, -0.4, 0.2, 0, 0.24, 0.135, 0.205, 14, 9), ball(SHIRT, -0.17, 0.2, 0, 0.21, 0.155, 0.195, 14, 9), ...[-1, 1].map((k) => box('#ffffff', -0.2, 0.347, k * 0.045, 0.15, 0.018, 0.045, { rz: -0.02 })), rod(ROBE, [-0.58, 0.29, 0.13], [-0.1, 0.27, 0.19], 0.05, 7), rod(ROBE, [-0.58, 0.29, -0.13], [-0.1, 0.27, -0.19], 0.05, 7)],
  () => [ // his head: y its crown, z his face
    ball(SKIN, 0, 0.14, 0, 0.125, 0.15, 0.125, 14, 10), cyl(SKIN, 0, -0.02, -0.01, 0.06, 0.07, 0.12), ...[-1, 1].map((k) => ball(SKIN, k * 0.125, 0.13, 0, 0.025, 0.04, 0.028, 7, 5)), ball('#d9785c', 0, 0.12, 0.13, 0.032, 0.034, 0.038, 8, 6),
    ball(HAIR, 0, 0.19, -0.035, 0.14, 0.125, 0.12, 12, 8), ball(HAIR, 0, 0.325, -0.05, 0.062, 0.06, 0.062, 9, 7), cyl('#e2553c', 0, 0.285, -0.045, 0.045, 0.045, 0.025, 10), ball(HAIR, 0, 0.03, 0.055, 0.115, 0.08, 0.085, 11, 8), ball(HAIR, 0, -0.05, 0.075, 0.075, 0.08, 0.06, 9, 7), ...[-1, 1].map((k) => ball(HAIR, k * 0.042, 0.083, 0.122, 0.05, 0.02, 0.025, 8, 5, { rz: -k * 0.2 })), ball('#c8604a', 0, 0.056, 0.132, 0.026, 0.009, 0.012, 7, 4),
    ...[-1, 1].flatMap((k) => [ball('#ffffff', k * 0.05, 0.16, 0.108, 0.028, 0.02, 0.016, 8, 5), ball(DARK, k * 0.05, 0.157, 0.12, 0.012, 0.013, 0.007, 6, 5), ball(SKIN, k * 0.05, 0.172, 0.11, 0.031, 0.016, 0.02, 8, 5)])],
  () => [ // the mask with the eyes painted on it, wide awake
    ball('#3a2a5a', 0, 0.16, 0.045, 0.13, 0.052, 0.098, 14, 8), cyl('#3a2a5a', 0, 0.17, -0.02, 0.137, 0.137, 0.024, 16, { rx: -0.1 }), ...[-1, 1].flatMap((k) => [ball('#ffffff', k * 0.052, 0.162, 0.122, 0.038, 0.036, 0.018, 10, 7), ball(DARK, k * 0.046, 0.168, 0.137, 0.017, 0.018, 0.008, 8, 6), ball('#ffffff', k * 0.046 - 0.006, 0.176, 0.144, 0.005, 0.005, 0.003, 5, 4)])],
  () => [rod(SHIRT, [0, 0, 0], [0, -0.13, 0], 0.07, 8, 0.062), rod(SKIN, [0, -0.1, 0], [0, -0.28, 0], 0.05, 8, 0.045)],   // the arm over the side, to its elbow
  () => [rod(SKIN, [0, 0, 0], [0, -0.25, 0], 0.046, 8, 0.036), ball(SKIN, 0, -0.31, 0, 0.042, 0.07, 0.03, 8, 6), ...[-1, 0, 1].map((k) => rod(SKIN, [k * 0.022, -0.34, 0], [k * 0.026, -0.42, 0.01], 0.012, 5)), rod('#e8e0d0', [-0.042, -0.24, 0], [0.042, -0.24, 0], 0.044, 8)],
  () => [ball(SKIN, 0.03, 0.07, 0, 0.045, 0.12, 0.05, 8, 7, { rz: -0.35 }), box('#ffce3a', 0.078, 0.06, 0, 0.022, 0.25, 0.1, { rz: -0.35 }), rod('#e2553c', [0.05, 0.13, -0.04], [0.0, 0.09, 0], 0.01, 4), rod('#e2553c', [0.05, 0.13, 0.04], [0.0, 0.09, 0], 0.01, 4)],   // the foot that swings, its slipper
];
export function createSleeper(home, light = null) {
  const G = MAKE.map((f) => mergeGeometries(f())), mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.3;'); }; mat.customProgramCacheKey = () => 'sleeper'; void light;
  const m = new Many(G.length, G.reduce((a, g) => a + g.attributes.position.count, 0), 0, mat), id = G.map((g) => { const q = m.addInstance(m.addGeometry(g)); g.dispose(); return q; }); m.frustumCulled = false; m.sortObjects = false; m.position.set(...HAMMOCK.at); m.rotation.y = HAMMOCK.yaw; home.add(m);
  const M = new THREE.Matrix4(), R = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1), HEAD = new THREE.Vector3(-0.66, 0.3, 0), mouth = new THREE.Vector3(); let T = 0, up = 0, side = -1, want = 0;
  M.identity(); m.setMatrixAt(id[0], M);
  return { mesh: m, get up() { return up; },
    wake(secs, at) { want = secs; if (at) { P.set(...at); m.worldToLocal(P); side = Math.max(-1, Math.min(1, P.z / 0.9)); } },   // (he lifts his mask for so long and turns to who has asked)
    mouth: () => m.localToWorld(mouth.set(-0.78, 0.66, 0)).toArray(),
    frame(dt, cam) {
      T += dt; want = Math.max(0, want - dt); up += ((want > 0 ? 1 : 0) - up) * (1 - Math.exp(-dt * (want > 0 ? 6 : 2.4))); m.visible = !cam || P.setFromMatrixPosition(cam.matrixWorld).distanceToSquared(m.position) < 60 * 60; if (!m.visible) return;
      const br = Math.sin(T * 1.25), u = up * up * (3 - 2 * up); M.compose(P.set(0, 0.012 * br, 0), Q.identity(), X.set(1, 1 + 0.045 * br, 1 + 0.015 * br)); m.setMatrixAt(id[1], M);
      const b = 0.42 + 0.5 * u + 0.015 * br, f = -side * -1 * 0.75 * u + 0.16 * Math.sin(T * 0.21) * (1 - u); Y.set(-Math.cos(b), Math.sin(b), 0); Z.set(Math.sin(b), Math.cos(b), 0); X.crossVectors(Y, Z); R.makeBasis(X, Y, Z); M.copy(R).multiply(R.makeRotationY(-f)); M.setPosition(HEAD.x, HEAD.y + 0.02 * u, 0); m.setMatrixAt(id[2], M);
      R.compose(P.set(0, 0.07 * u, 0.012 * u), Q.setFromEuler(E.set(-0.42 * u, 0, -0.1 * u)), ONE); M.multiply(R); m.setMatrixAt(id[3], M);
      // the arm over the side: it swings a little; awake he raises two fingers of it
      const sw = Math.sin(T * 0.9) * 0.1; M.compose(P.set(-0.5, 0.27, -0.2), Q.setFromEuler(E.set(1.05 + 0.5 * u, 0, 0.25)), ONE); m.setMatrixAt(id[4], M); R.compose(P.set(0, -0.28, 0), Q.setFromEuler(E.set(-0.95 + sw + u * 1.9, 0, -0.1 + sw * 0.6)), ONE); M.multiply(R); m.setMatrixAt(id[5], M);
      M.compose(P.set(0.88, 0.5, 0.05), Q.setFromEuler(E.set(0, 0, 0.18 * Math.sin(T * 1.7) * (0.5 + 0.5 * Math.sin(T * 0.13)))), ONE); m.setMatrixAt(id[6], M);
    } };
}
