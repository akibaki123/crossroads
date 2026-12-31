// THE CLOCK KIT: how much time is left to bet, the same sign at every table, on the thing itself (his 29 Dec). How to use it: ../HOW-TO.md "The clock of a betting round".
//   a band of light along the near edge of HIS part of the cloth that shrinks from both ends: green, amber, red for the last 5 s, when it beats once a second and ticks (only for him who sits there);
//   one plate beside his chips: the seconds (PLACE BETS while it is open and no time runs: at = 0 with open, blackjack sitting a round out); closed: the band goes out in one sweep, the cloth there dims, the plate says NO MORE BETS; a chip he tries to lay then bounces back (tap).
// It has no clock of its own: at (machine().at, when bets close) and ctx.now(). A round that opens with more than `full` left (its show was shorter than the keeper allowed) has the band that long. Four draws at the most.
//   const clk = makeClock(ctx, { group, full, place(seat) -> { band: [[x, y, z], ...], cloth: [[p, p, p, p], ...], num: [x, y, z], home: [x, y, z] }, h, w, hold, fade, after })
//     group: the frame of the points (metres); full: s the bets are open (number or function); band: a line, left to right as he sees it; cloth: flat quads that dim and take a tap; num: the foot of the plate; home: where a bounced chip flies back to
//     at: () -> where its ticks come from, when the table sails (left out: ctx.at); h: the plate's height; w: the band's bright width; hold: s the words stand bright; fade: then they go (a table where they would be in the way); after: [sr, en] what the plate says then instead
//   clk.frame(dt, { at, open, seat, mine })  every picture · clk.tap(ray) -> true: bets are closed and that was on the cloth, the chip bounces · clk.tell() (what is shown, for test/bay-clocks.mjs) · clk.dispose()
import * as THREE from 'three';

const RED = 5, GREEN = [0.2, 0.93, 0.45], AMBER = [1.0, 0.68, 0.1], HOT = [1.0, 0.22, 0.14];
const HEX = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`, clamp = (v) => Math.max(0, Math.min(1, v));

export function makeClock(ctx, { group, full, place, h = 0.2, w = 0.052, hold = 3, fade = false, after = null, at = null }) {
  const own = [], add = (g, m, order) => { const q = new THREE.Mesh(g, m); q.renderOrder = order; q.frustumCulled = false; q.visible = false; group.add(q); own.push(q); return q; };
  // the band: s 0..1 along it, side -1..1 across (core and the light round it)
  const U = { uF: { value: 0 }, uC: { value: new THREE.Vector3(...GREEN) }, uBeat: { value: 0 }, uFlash: { value: 0 }, uSweep: { value: 2 } };
  const bandM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: U,
    vertexShader: 'attribute vec2 aB; varying vec2 b; void main() { b = aB; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uF, uBeat, uFlash, uSweep; uniform vec3 uC; varying vec2 b;
      void main() {
        float d = abs(b.x - 0.5) * 2.0, side = abs(b.y), core = 1.0 - smoothstep(0.42 + 0.25 * uBeat, 0.52 + 0.25 * uBeat, side);
        float lit = (1.0 - smoothstep(uF - 0.006, uF + 0.006, d)) * step(0.0005, uF), halo = (1.0 - side) * (1.0 - side) * lit * (0.55 + 0.45 * uBeat);
        float head = exp(-abs(d - uF) * 28.0) * step(0.0005, uF) * core;                 // (the two ends that come towards each other)
        float wipe = exp(-abs(d - uSweep) * 9.0) * (1.0 - side * side);                  // (the closing: one white sweep from the middle out, the light gone behind it)
        vec3 col = mix(vec3(0.05, 0.03, 0.03), mix(uC * (1.0 + 0.3 * uBeat), vec3(1.0, 0.95, 0.85), 0.3 * (1.0 - smoothstep(0.0, 0.25, side))), lit); col = mix(col, vec3(1.0, 0.97, 0.88), clamp(head * 0.8 + wipe + uFlash * core, 0.0, 1.0));
        float a = max(max(core * mix(0.8, 1.0, lit), halo), clamp(wipe + uFlash * (1.0 - side), 0.0, 1.0));
        gl_FragColor = vec4(col, a);
      }` });
  const bandG = new THREE.BufferGeometry(), band = add(bandG, bandM, 2);
  const dimM = new THREE.MeshBasicMaterial({ color: 0x05030a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const dimG = new THREE.BufferGeometry(), dim = add(dimG, dimM, -1);
  // the plate: painted only when what it says changes
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 224; const x = cv.getContext('2d'), map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const PW = h * cv.width / cv.height, plate = add(new THREE.PlaneGeometry(PW, h).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }), 4);
  const chip = add(new THREE.CylinderGeometry(0.043, 0.043, 0.016, 18), new THREE.MeshBasicMaterial({ color: 0xffffff, map: chipFace(), toneMapped: false }), 1);

  let P = null, seatWas, said = '', phase = '', age = 9, shownF = 0, long = 0, num = null, pop = 9, hop = 9, from = new THREE.Vector3(), tris = [], T = 0;
  function build(seat) {
    P = place(seat); const L = P.band.map((p) => new THREE.Vector3(...p)), len = [0]; for (let i = 1; i < L.length; i++) len.push(len[i - 1] + L[i].distanceTo(L[i - 1]));
    const pos = [], ab = [], ix = [], up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), n = new THREE.Vector3(), half = w;   // (the light reaches as far again as the core)
    L.forEach((p, i) => { d.subVectors(L[Math.min(L.length - 1, i + 1)], L[Math.max(0, i - 1)]).normalize(); n.crossVectors(d, up).normalize(); for (const s of [-1, 1]) { pos.push(p.x + n.x * half * s, p.y, p.z + n.z * half * s); ab.push(len[i] / len[len.length - 1], s); } if (i) { const b = i * 2; ix.push(b - 2, b - 1, b, b - 1, b + 1, b); } });
    bandG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bandG.setAttribute('aB', new THREE.Float32BufferAttribute(ab, 2)); bandG.setIndex(ix);
    const q = []; tris = []; for (const C of P.cloth) { const V = C.map((p) => new THREE.Vector3(...p)); for (const t of [[0, 1, 2], [0, 2, 3]]) { tris.push(t.map((i) => V[i])); for (const i of t) q.push(V[i].x, V[i].y, V[i].z); } }
    dimG.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); dimG.computeBoundingSphere(); plate.position.set(...P.num);
  }
  function paint(kind, text, col) {
    const key = kind + text + col; if (key === said) return; said = key; x.clearRect(0, 0, 320, 224); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    const box = (fill, edge) => { x.fillStyle = fill; x.beginPath(); x.roundRect(10, 10, 300, 204, 40); x.fill(); x.strokeStyle = edge; x.lineWidth = 16; x.stroke(); };
    if (kind === 'num') { box('#140c12', col); x.font = '900 168px "Trebuchet MS", system-ui, sans-serif'; x.fillStyle = col; x.fillText(text, 160, 122); }
    else { box(kind === 'shut' ? '#8c1016' : kind === 'idle' ? '#0f3a26' : '#241a30', kind === 'shut' ? '#ffdfb0' : col || '#9a86b8'); const L = text.split('\n'); let px = 92; x.font = `900 ${px}px "Trebuchet MS", system-ui, sans-serif`; const wide = Math.max(...L.map((s) => x.measureText(s).width)); if (wide > 266) px = Math.floor(px * 266 / wide); x.font = `900 ${px}px "Trebuchet MS", system-ui, sans-serif`; x.fillStyle = '#fff4e2'; L.forEach((s, i) => x.fillText(s, 160, 114 + (i - (L.length - 1) / 2) * px * 1.02)); }
    map.needsUpdate = true;
  }
  const lines = (s) => { const i = s.lastIndexOf(' '); return i < 0 ? s : s.slice(0, i) + '\n' + s.slice(i + 1); };
  const Q = new THREE.Quaternion(), GQ = new THREE.Quaternion(), ray_ = new THREE.Ray(), inv = new THREE.Matrix4(), hit = new THREE.Vector3(), to = new THREE.Vector3();
  const sound = (n) => { if (!ctx.stage.fast) ctx.sound(n, at ? at() : ctx.at); };

  const K = {
    frame(dt, o) {
      if (o.seat !== seatWas || !P) { seatWas = o.seat; build(o.seat); }
      T += dt; const now = ctx.now(), F = typeof full === 'function' ? full() : full, left = o.at ? o.at - now : 0;
      const next = o.open && o.at && left > 0 ? 'open' : o.open && !o.at ? 'idle' : 'shut';
      const woke = dt > 0.5 || !phase;   // (asleep or just built: no sweeps, it is simply as it is)
      if (next !== phase) { const was = phase; if (next === 'shut') { age = woke ? 9 : 0; if (was === 'open' && !woke && o.mine) sound('clock_shut'); } else if (next === 'open') { age = woke || was === 'idle' ? 9 : 0; long = Math.max(F, left); shownF = was === 'idle' ? 1 : clamp(left / long); num = null; hop = 9; } else { age = woke ? 9 : 0; hop = 9; } phase = next; }
      else age += dt;
      pop += dt; hop += dt; band.visible = true; dim.visible = false; plate.visible = false; U.uBeat.value = 0; U.uFlash.value = 0; U.uSweep.value = 2;
      let scale = 1, alpha = 1;
      if (phase === 'open') {
        long = Math.max(long, left); const goal = clamp(left / long); shownF += (goal - shownF) * (Math.abs(goal - shownF) < 0.03 ? 1 : 1 - Math.exp(-dt * 10));   // (blackjack: everybody has bet, the time drops: it is seen running there)
        const n = Math.ceil(left - 1e-4), red = left <= RED, col = red ? HOT : left <= Math.max(RED + 2, F / 2) ? AMBER : GREEN;
        if (num !== n) { if (num !== null && (red || num - n > 1)) pop = 0; if (red && num !== null && o.mine && n > 0) sound('clock_tick'); num = n; }
        U.uF.value = shownF * (age < 0.35 ? 1 - (1 - age / 0.35) ** 2 : 1); U.uC.value.set(...col); U.uFlash.value = age < 0.6 ? 0.9 * (1 - age / 0.6) : 0; U.uBeat.value = red ? Math.exp(-(n - left) * 5) : 0;
        paint('num', String(n), HEX(col)); plate.visible = true; scale = 1 + (pop < 0.3 ? 0.3 * (1 - pop / 0.3) : 0) + (age < 0.4 ? 0.45 * (1 - age / 0.4) : 0);
      } else if (phase === 'idle') { // open, and no time runs: nobody's chip lies there yet (blackjack)
        num = null; U.uF.value = age < 0.35 ? 1 - (1 - age / 0.35) ** 2 : 1; U.uC.value.set(...GREEN); U.uFlash.value = age < 0.6 ? 0.9 * (1 - age / 0.6) : 0;
        paint('idle', lines(ctx.w(['ULOŽITE', 'PLACE BETS'])), HEX(GREEN)); plate.visible = true; scale = 0.8 + (age < 0.4 ? 0.45 * (1 - age / 0.4) : 0);
      } else {
        U.uF.value = 0; num = null;
        {
          if (age < 0.5) { U.uF.value = age < 0.45 ? 1 : 0; U.uC.value.set(...HOT); U.uSweep.value = age / 0.42; U.uF.value = Math.max(0, 1 - age / 0.42); }
          dim.visible = true; dimM.opacity = 0.34 * clamp(age / 0.25);
          const late = age > hold; if (!(late && fade)) { plate.visible = true; if (late && after) paint('after', lines(ctx.w(after)), ''); else paint('shut', lines(ctx.w(['NEMA VIŠE', 'NO MORE BETS'])), ''); scale = late ? 0.95 : 1.18 + (age < 0.3 ? 0.45 * (1 - age / 0.3) : 0); alpha = late ? 0.75 : 1; }
        }
      }
      // the chip that was tried too late: down to the cloth, and back where it came from
      const b = hop < 0.65; chip.visible = b; if (b) { const u = hop / 0.65; if (u < 0.25) { chip.position.copy(from); chip.position.y += 0.12 * (1 - (u / 0.25) ** 2); } else { const v = (u - 0.25) / 0.75; to.set(...P.home); chip.position.lerpVectors(from, to, v); chip.position.y += Math.abs(Math.sin(v * Math.PI * 2)) * 0.2 * (1 - v * 0.6); } chip.position.y += 0.012; chip.rotation.set(u > 0.25 ? u * 9 : 0, 0, 0); }
      if (plate.visible) { group.getWorldQuaternion(GQ).invert(); ctx.camera.getWorldQuaternion(Q); plate.quaternion.copy(GQ.multiply(Q)); plate.scale.setScalar(scale); plate.material.opacity = alpha; if (b && hop > 0.15) plate.position.x = P.num[0] + Math.sin(hop * 55) * 0.02 * (1 - hop / 0.65); else plate.position.x = P.num[0]; }
    },
    tap(ray) {
      if (phase !== 'shut' || !P || !ctx.mine()) return false;
      ray_.copy(ray.ray).applyMatrix4(inv.copy(group.matrixWorld).invert()); for (const t of tris) if (ray_.intersectTriangle(t[0], t[1], t[2], false, hit)) { if (hop > 0.4) { from.copy(hit); hop = 0; age = Math.min(age, 0.3) < 0.3 ? age : 0.3; sound('clock_shut'); } return true; }
      return false;
    },
    // (for the tests: what is shown just now: the number on the plate, the band as seconds)
    tell: () => ({ phase, age, num: phase === 'open' && plate.visible ? num : null, secs: phase === 'open' ? shownF * long : 0, full: typeof full === 'function' ? full() : full, lit: U.uF.value, hop, spot: P && group.localToWorld(P.cloth[0].reduce((s, p) => s.add(new THREE.Vector3(...p)), new THREE.Vector3()).multiplyScalar(0.25)).toArray() }),
    dispose() { for (const m of own) { m.removeFromParent(); m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); m.material.dispose(); } },
  };
  return K;
}
function chipFace() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#c8202c'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(32, 32); x.arc(32, 32, 32, i * 1.047, i * 1.047 + 0.4); x.fill(); } x.beginPath(); x.arc(32, 32, 20, 0, 7); x.fill(); x.strokeStyle = '#c8202c'; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 13, 0, 7); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// a straight band along x, and a flat quad, for the places
export const lineX = (x0, x1, y, z) => [[x0, y, z], [x1, y, z]];
export const quadXZ = (x0, z0, x1, z1, y) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
