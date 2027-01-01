// THE BONUS, told the same way at every machine (his 29 Dec: "someone who doesnt know how slots work would fail to even realise he hit a bonus game"). Each look dresses it in its own colours; the shape is:
//   1 the break: hush(): all stops, the world behind the machine goes dark, about a second of quiet
//   2 what won it lights up one by one: mark(), each with its own hit, each higher; then the machine says it on itself, huge: slam()
//   3 the bonus: on(): a beacon over the machine (seen from across the hall), a coloured light on whoever stands near, and a board with the ONE thing that matters: plate(). grow() when it grows, fly() for a win that goes into it
//   4 last(): the last one is slow; total(): counted up big with a rising tick, held; off()
// Nothing is rolled or paid here: it only shows. All of it on the machine, no bars on the screen. Words may be covered: what is left is pips, what is won stands by a coin, what matters is the biggest.
// Draws, only while a bonus shows: the dark, the beacon, the rays, the board, the marks, the flying number (six at most). Sounds: sound/hype.js.
import * as THREE from 'three';

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), F = '"Arial Black", "Trebuchet MS", sans-serif';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return [c.getContext('2d'), t]; };
function text(x, s, cx, cy, size, fill, wide, edge) { let f = size; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; for (;;) { x.font = `900 ${f}px ${F}`; if (f < 24 || x.measureText(s).width <= wide) break; f -= 6; } x.lineWidth = f * 0.16; x.strokeStyle = edge; x.strokeText(s, cx, cy + f * 0.04); x.fillStyle = fill; x.fillText(s, cx, cy + f * 0.04); return x.measureText(s).width; }
function coin(x, cx, cy, r) { x.fillStyle = '#7a3c00'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = '#ffc21a'; x.beginPath(); x.arc(cx, cy, r * 0.86, 0, 7); x.fill(); x.strokeStyle = '#fff1a0'; x.lineWidth = r * 0.14; x.beginPath(); x.arc(cx, cy, r * 0.56, 0, 7); x.stroke(); }
const soft = (() => { let t = null; return () => { if (t) return t; const [x, q] = canvas(128, 128); x.lineJoin = 'round'; for (const [w, c] of [[30, 'rgba(255,255,255,.12)'], [18, 'rgba(255,255,255,.3)'], [9, '#fff']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.roundRect(20, 20, 88, 88, 24); x.stroke(); } return (t = q); }; })();

// opts: { board: [x, y, z] its middle, w: how wide (half as high), center, cw: where the slam and the total stand instead, and how wide (left out: on the board), tilt, top: [x, y, z] where the beacon stands, tall: how high its column, behind: how far behind the board's distance the dark begins (m), face: the board turns to whoever looks (a table people sit round), front: the board is drawn over what stands before it,
//         bg, hot (css, the board), lamp: [r, g, b] the light on people, rays: css colour, note: semitones added to the hits }
export function makeHype(ctx, G, opts) {
  const o = { w: 2, tilt: 0, tall: 4, behind: 1.3, raysZ: -0.03, bg: '#1c0a1c', hot: '#c21a06', lamp: [1, 0.35, 0.15], rays: '#ffb030', ink: '#ffe14a', dim: 0.74, modeDim: 0.55, markFront: false, ...opts };
  const S = ctx.stage, root = new THREE.Group(); G.add(root); const own = [], keep = (m, order) => { m.frustumCulled = false; m.renderOrder = order; m.visible = false; own.push(m); root.add(m); return m; };
  const mid = new THREE.Vector3(...o.board), add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false };
  // ---- the dark behind: a shell round whoever looks, a little farther than the machine; only near it (from across the hall the world stays as it is)
  const uC = { value: new THREE.Vector3() }, uK = { value: 0 }, veil = keep(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { uC, uK, uB: { value: o.behind } }, vertexShader: 'uniform vec3 uC; uniform float uB, uK; varying float vK; void main() { float d = distance(cameraPosition, uC); vK = uK * smoothstep(19., 12., d); vec3 w = cameraPosition + position * (d + uB); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }', fragmentShader: 'varying float vK; void main() { gl_FragColor = vec4(.035, .008, .045, vK); }' })), 8);
  // ---- the beacon: two beams that go round and a column of light, over the machine
  const bg = (() => { const P = [], C = [], v = (x, y, z, a) => { P.push(x, y, z); C.push(a, a, a); }; for (const s of [0, Math.PI]) { const c = Math.cos(s), n = Math.sin(s); v(0, 0, 0, 1); v(c * 3.2 - n * 0.55, 0.5, n * 3.2 + c * 0.55, 0); v(c * 3.2 + n * 0.55, 0.5, n * 3.2 - c * 0.55, 0); } for (const s of [0, 1, 2]) { const c = Math.cos(s * 1.047) * 0.28, n = Math.sin(s * 1.047) * 0.28; v(-c, 0, -n, 0.55); v(c, 0, n, 0.55); v(c, o.tall, n, 0); v(-c, 0, -n, 0.55); v(c, o.tall, n, 0); v(-c, o.tall, -n, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; })();
  const beacon = keep(new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ ...add, vertexColors: true, color: o.rays })), 11); beacon.position.set(...(o.top || [o.board[0], o.board[1] + o.w / 3, o.board[2] - 0.3]));
  // ---- rays behind the board
  const rg = (() => { const P = [], C = [], n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = a + 0.2; P.push(0, 0, 0, Math.cos(a), Math.sin(a), 0, Math.cos(b), Math.sin(b), 0); C.push(1, 1, 1, 0, 0, 0, 0, 0, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; })();
  const rays = keep(new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ ...add, vertexColors: true, color: o.rays })), 12);
  // ---- the board
  const [x, tex] = canvas(1024, 512), board = keep(new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.w / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: !o.front, fog: false, toneMapped: false })), 13); board.position.set(...o.board); board.rotation.x = o.tilt;
  // ---- the marks on what has won, the number that flies
  const NM = 24, marks = keep(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ ...add, map: soft(), depthTest: !o.markFront }), NM), 12.5), M = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), K = new THREE.Color(); marks.count = 0; marks.setColorAt(0, K.set(0xffffff));
  const [fx, ftex] = canvas(512, 192), flyer = keep(new THREE.Mesh(new THREE.PlaneGeometry(1, 0.375), new THREE.MeshBasicMaterial({ map: ftex, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })), 16);

  let T = 0, on = false, dim = 0, dimTo = 0, pop = 0, shake = 0, heat = 0, grown = 1, slow = false, shown = null, rayK = 0, rayTo = 0, state = {};
  const sound = (n, p) => ctx.sound(n, ctx.at, p), lampOn = (k) => ctx.shineOn && ctx.shineOn(k ? o.lamp.map((c) => c * k) : null, 5);

  function frameBox(hotK) { x.clearRect(0, 0, 1024, 512); const g = x.createRadialGradient(512, 230, 40, 512, 230, 620); g.addColorStop(0, hotK > 0.05 ? mix(o.bg, o.hot, hotK) : mix(o.bg, '#6a3050', 0.5)); g.addColorStop(1, mix(o.bg, '#000000', 0.25)); x.fillStyle = g; x.beginPath(); x.roundRect(12, 12, 1000, 488, 56); x.fill(); x.lineWidth = 20; x.strokeStyle = '#ffc93a'; x.stroke(); x.lineWidth = 6; x.strokeStyle = '#7a3a00'; x.beginPath(); x.roundRect(34, 34, 956, 444, 38); x.stroke(); for (let i = 0; i < 26; i++) { const u = i / 26 * 2 * (1000 + 488), p = u < 1000 ? [12 + u, 12] : u < 1488 ? [1012, 12 + u - 1000] : u < 2488 ? [1012 - (u - 1488), 500] : [12, 500 - (u - 2488)]; x.fillStyle = i % 2 ? '#fff6c0' : '#ff8a1a'; x.beginPath(); x.arc(p[0], p[1], 11, 0, 7); x.fill(); } }
  const mix = (a, b, k) => { const h = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((n, i) => Math.round(n + (B[i] - n) * cl(k)).toString(16).padStart(2, '0')).join(''); };
  // { hero, coin, label, left, of, won, track: { have, of, next }, heat }: the one that matters is the hero; what is left is pips and a number; what is won stands by a coin
  function drawPlate(s) {
    frameBox(s.heat || 0); const two = s.left !== undefined || s.won !== undefined || !!s.track, cy = two ? 196 : s.labelBig ? 300 : 270, white = (s.heat || 0) > 0.45;
    if (s.label) text(x, s.label, 512, s.labelBig ? 82 : 72, s.labelBig || 56, '#ffd8a0', 880, '#2a0810'); const hx = s.coin ? 580 : 512, hw = text(x, String(s.hero), hx, two ? cy + 14 : cy, two ? 310 : s.labelBig ? 330 : 370, white ? '#ffffff' : o.ink, s.coin ? 740 : 920, white ? '#8a1000' : '#4a1400'); if (s.coin) coin(x, hx - hw / 2 - 92, (two ? cy + 14 : cy) + 8, 74);
    if (!two) return; x.fillStyle = '#00000066'; x.beginPath(); x.roundRect(44, 362, 936, 112, 30); x.fill(); const won = s.won !== undefined, wide = won || s.track ? 500 : 900;
    if (s.track) { for (let i = 0; i < s.track.of; i++) { const px = 600 + i * 62, lit = i < s.track.have; x.fillStyle = lit ? '#ffce1f' : '#3a2a40'; x.strokeStyle = lit ? '#5a2a00' : '#806880'; x.lineWidth = 6; x.beginPath(); x.arc(px, 418, 26, 0, 7); x.fill(); x.stroke(); } if (s.track.next) text(x, s.track.next, 910, 418, 96, o.ink, 150, '#4a1400'); }
    if (s.left !== undefined) { const n = Math.max(s.of || s.left, s.left), shownN = Math.min(n, 12), step = Math.min(44, (wide - 190) / shownN), x0 = 64; for (let i = 0; i < shownN; i++) { const lit = i < s.left; x.fillStyle = lit ? '#7ff4ff' : '#3a2a40'; x.strokeStyle = lit ? '#04303c' : '#1a1020'; x.lineWidth = 5; const px = x0 + i * step + step / 2; x.beginPath(); x.moveTo(px, 378); x.lineTo(px + step * 0.4, 402); x.lineTo(px + step * 0.26, 458); x.lineTo(px - step * 0.26, 458); x.lineTo(px - step * 0.4, 402); x.closePath(); x.fill(); x.stroke(); } text(x, String(s.left), x0 + shownN * step + 70, 418, 104, '#9af4ff', 130, '#04303c'); }
    if (won) { const w = text(x, String(s.won), 800, 418, 100, o.ink, 280, '#4a1400'); coin(x, 800 - w / 2 - 52, 420, 40); }
  }
  function drawSlam(s) { frameBox(0.85); const side = s.side !== undefined; text(x, String(s.big), side ? 300 : 512, 196, side ? 300 : 320, '#ffffff', side ? 440 : 900, '#7a1000'); if (side) text(x, String(s.side), 750, 196, 270, o.ink, 420, '#4a1400'); if (s.under) text(x, s.under, 512, 408, 128, o.ink, 900, '#4a1400'); }
  function drawTotal(v2, label) { frameBox(0.6); if (label) text(x, label, 512, 96, 80, '#ffd8a0', 880, '#2a0810'); const s = String(v2); x.font = `900 290px ${F}`; const w = Math.min(700, x.measureText(s).width); text(x, s, 512 + 70, 300, 290, '#ffffff', 700, '#8a1000'); coin(x, 512 + 70 - w / 2 - 90, 300, 72); }
  const draw = (f, ...a) => { f(...a); tex.needsUpdate = true; board.visible = true; };

  const H = {
    get on() { return on; }, board, get heat() { return heat; }, get left() { return state.left; }, get hero() { return state.hero; }, get of() { return state.of; },
    // 1: everything stops and it is quiet. The look dips its own lamps itself
    async hush(s = 1.05) { sound('hype_break'); dimTo = o.dim; veil.visible = true; await S.go(s, () => {}); },
    // 2: the i-th thing that won it lights up (metres in G) and stays lit; size: how wide, or [wide, high]
    mark(at, size, i, colour = '#ffe880', quiet) { M.push({ at, size, t: 0, c: colour }); if (M.length > NM) M.shift(); if (!quiet) sound('hype_hit', { note: i }); marks.visible = true; },
    unmark() { M.length = 0; marks.count = 0; marks.visible = false; },
    // then the machine says it, huge: { big, under, side }
    async slam(s, hold = 1.7) { draw(drawSlam, s); shown = 'slam'; pop = 1.6; shake = 1; rayTo = 1; sound('hype_slam'); ctx.cheer(0.6); ctx.look(0.8); if (ctx.gather) ctx.gather(0.7); await S.go(hold, () => {}); rayTo = 0; },
    // 3: from now on the machine is another
    mode(k) { on = k; beacon.visible = k; dimTo = k ? o.dim * o.modeDim : 0; if (k) { veil.visible = true; } else { board.visible = false; shown = null; rayTo = 0; slow = false; H.unmark(); lampOn(0); } },
    plate(s) { state = { ...s }; heat = s.heat || 0; grown = 1 + 0.2 * heat; draw(drawPlate, state); shown = 'plate'; },
    set(s) { H.plate({ ...state, ...s }); },
    // the thing that matters has grown: it hits, higher every time
    grow(s, i) { H.set(s); pop = 0.5 + 0.5 * heat; shake = 0.4 + heat; sound('hype_grow', { note: i }); },
    // a number from one place to another (metres in G), s long
    async fly(str, from, to, s = 0.5, colour, size = 0.9) { fx.clearRect(0, 0, 512, 192); fx.font = `900 130px ${F}`; const wd = Math.min(496, fx.measureText(str).width + 90); fx.fillStyle = '#2a0814'; fx.beginPath(); fx.roundRect(256 - wd / 2, 12, wd, 168, 80); fx.fill(); fx.lineWidth = 12; fx.strokeStyle = '#ffc93a'; fx.stroke(); text(fx, str, 256, 96, 130, colour || o.ink, wd - 50, '#3a0c00'); ftex.needsUpdate = true; flyer.visible = true; await S.go(s, (u) => { const e = u * u * (3 - 2 * u); flyer.position.set(from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e + Math.sin(u * Math.PI) * 0.22, from[2] + (to[2] - from[2]) * e + 0.04); flyer.scale.setScalar(size * (0.7 + 0.6 * Math.sin(u * Math.PI * 0.85))); }); flyer.visible = false; },
    // the last one: slower, darker, a beating
    last() { slow = true; dimTo = o.dim * 0.85; sound('hype_last'); },
    // 4: the sum counted up big, held. value(u 0..1) -> the number
    async total(to, label, { from = 0, secs = 2.2, hold = 1.6, big = false } = {}) {
      slow = false; dimTo = o.dim; veil.visible = true; rayTo = 1; shown = 'total'; grown = 1.2; let last = null, tick = -1; draw(drawTotal, from, label); pop = 0.8;
      await S.go(secs, (u) => { const k = 1 - (1 - u) ** 2, n = Math.round(from + (to - from) * k); if (n !== last) { last = n; draw(drawTotal, n, label); } const i = Math.floor(u * Math.min(24, secs * 10)); if (i !== tick) { tick = i; sound('hype_count', { note: i }); } });
      draw(drawTotal, to, label); pop = 1; shake = 0.8; sound('hype_total'); ctx.cheer(big ? 1 : 0.5); if (big && ctx.gather) ctx.gather(0.8); await S.go(hold, () => {}); rayTo = 0;
    },
    off() { H.mode(false); },
    // a big win that is no bonus gets a share: the rays and a hit
    async share(s = 0.9) { rayTo = 0.7; sound('hype_slam', { vol: 0.6 }); await S.wait(s); rayTo = 0; },
    frame(dt, t) {
      T = t; dim += (dimTo - dim) * (1 - Math.exp(-dt * 7)); pop *= Math.exp(-dt * 6); shake *= Math.exp(-dt * 3); rayK += (rayTo - rayK) * (1 - Math.exp(-dt * 8));
      if (veil.visible) { G.updateWorldMatrix(true, false); uC.value.copy(mid).applyMatrix4(G.matrixWorld); uK.value = dim; if (dim < 0.01 && !dimTo) veil.visible = false; }
      const beat = slow ? Math.pow(Math.abs(Math.sin(t * 3.2)), 6) : 0.5 + 0.5 * Math.sin(t * (5 + 5 * heat));
      if (on) { beacon.rotation.y = t * (slow ? 0.9 : 2.6 + 3 * heat); beacon.material.color.set(o.rays).multiplyScalar(0.3 + 0.18 * beat + 0.2 * heat); lampOn(0.35 + 0.45 * beat); }
      rays.visible = rayK > 0.02; if (rays.visible) { const rc = o.center || o.board; rays.position.set(rc[0], rc[1], rc[2] + o.raysZ); rays.rotation.set(o.tilt, 0, t * 0.7); rays.scale.setScalar((o.cw || o.w) * 0.95 * (0.6 + 0.4 * rayK)); rays.material.color.set(o.rays).multiplyScalar(0.34 * rayK); }
      if (o.face && ctx.camera) { G.getWorldQuaternion(q).invert().multiply(ctx.camera.quaternion); board.quaternion.copy(q); q.identity(); }
      if (board.visible) { const j = shake * 0.02 + (shown === 'plate' ? Math.max(0, heat - 0.45) * 0.022 : 0); const big = o.center && shown !== 'plate', at = big ? o.center : o.board, wide = big ? o.cw : o.w, s = grown * (1 + 0.16 * pop * pop) * wide / o.w; board.scale.setScalar(s); board.position.set(at[0] + Math.sin(t * 61) * j, at[1] + o.w / 4 * (s - wide / o.w) + Math.sin(t * 47) * j, at[2]); if (!o.face) board.rotation.z = Math.sin(t * 39) * j * 0.7; board.material.color.setScalar(slow ? 0.75 + 0.35 * beat : 1); }
      if (marks.visible) { let i = 0; for (const m of M) { m.t += dt; const k = 1 + 1.3 * Math.max(0, 1 - m.t * 4) ** 2 + 0.05 * Math.sin(T * 9 + i); m4.compose(v.set(...m.at), q, Array.isArray(m.size) ? sc.set(m.size[0] * 1.3 * k, m.size[1] * 1.3 * k, 1) : sc.setScalar(m.size * 1.3 * k)); marks.setMatrixAt(i, m4); marks.setColorAt(i, K.set(m.c).multiplyScalar(1 + Math.max(0, 0.8 - m.t * 2))); i++; } marks.count = i; marks.instanceMatrix.needsUpdate = marks.instanceColor.needsUpdate = true; }
    },
    dispose() { lampOn(0); root.removeFromParent(); for (const m of own) { m.geometry.dispose(); m.material.dispose(); if (m.isInstancedMesh) m.dispose(); } tex.dispose(); ftex.dispose(); },
  };
  return H;
}
