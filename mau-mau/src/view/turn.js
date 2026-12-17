// Whose turn, and which way (the owner: "make it more obvious whos playing and in which side its going the
// yellow chip is especially annoying going around and clipping through shit"). Nothing physical slides
// across the cloth any more:
//  - the player on turn stands in a warm pool of light (an additive glow on the cloth at his edge and a halo
//    behind him), everyone else drops about 15%; his name tag grows 40%, turns the old chip's yellow and gets
//    a bar that empties with his turn clock. On your own turn the pool is at your edge.
//  - a ring of chevrons printed on the cloth near the rim flows the way play goes (pale); the stretch from the
//    player on turn to the next one is bright yellow and flows faster. A queen: the ring flashes white, stops
//    and runs the other way. An 8: the bright stretch hops over the blocked player (his tag gets a cross).
//  - the next player's tag carries a small "SLEDEĆI" mark; a player drawing a penalty shows the +N on his tag.
// buildTurn(view, scene) -> { update(dt), event(ev), dispose() }
import * as THREE from 'three';
import { TABLE_Y, TABLE_R, CLOTH_TOP } from './rig.js';

const PI = Math.PI, TAU = PI * 2;
const wrap = (a) => ((a + PI) % TAU + TAU) % TAU - PI;

// '#rrggbb' lightened (k > 0) or darkened (k < 0)
function shadeHex(h, k) {
  const v = parseInt(h.slice(1), 16), f = (c) => Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k))));
  return `rgb(${f(v >> 16)},${f((v >> 8) & 255)},${f(v & 255)})`;
}
// a lit plastic pill: a vertical gradient, a gloss on the top half, a dark rim and a soft drop shadow
function pill(x, w, bg, y0, y1, r) {
  const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, shadeHex(bg, 0.38)); g.addColorStop(0.5, bg); g.addColorStop(1, shadeHex(bg, -0.28));
  x.beginPath(); x.roundRect ? x.roundRect(3, y0, w - 6, y1 - y0, r) : x.rect(3, y0, w - 6, y1 - y0);
  x.save(); x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = 4; x.shadowOffsetY = 2; x.fillStyle = g; x.fill(); x.restore();
  x.save(); x.clip(); x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(0, y0, w, (y1 - y0) * 0.45); x.restore();
}
function tagTex(text, bg, fg, sub) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const font = '900 44px "Trebuchet MS", "Arial Black", system-ui, sans-serif';
  x.font = font; const w = Math.min(640, Math.ceil((x.measureText(text).width || 100) + 48)); c.width = w; c.height = 64;
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  pill(x, w, bg, 5, 59, 27);
  x.lineWidth = 5; x.strokeStyle = '#1a1206'; x.stroke();
  x.fillStyle = fg === '#ffffff' ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.35)'; x.fillText(text, w / 2, 36);
  x.fillStyle = fg; x.fillText(text, w / 2, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.aspect = w / 64; return t;
}
function smallTex(text, bg, fg) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const font = '900 34px "Trebuchet MS", system-ui, sans-serif';
  x.font = font; const w = Math.ceil((x.measureText(text).width || 80) + 30); c.width = w; c.height = 48;
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  pill(x, w, bg, 3, 45, 14); x.lineWidth = 3; x.strokeStyle = '#1a1206'; x.stroke();
  x.fillStyle = fg; x.fillText(text, w / 2, 26);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.aspect = w / 48; return t;
}
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,220,140,1)'); g.addColorStop(0.45, 'rgba(255,190,90,0.55)'); g.addColorStop(1, 'rgba(255,170,60,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildTurn(view, scene) {
  const R0 = TABLE_R - 0.17, R1 = TABLE_R - 0.035;
  // ---- the chevron ring, printed on the cloth
  const U = { uT: { value: 0 }, uSign: { value: 1 }, uA0: { value: 0 }, uLen: { value: 0 }, uFlash: { value: 0 }, uOn: { value: 0 }, uR0: { value: R0 }, uR1: { value: R1 } };
  const ringMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec3 vP; uniform float uT, uSign, uA0, uLen, uFlash, uOn, uR0, uR1;
      float wrapA(float a){ return mod(a + 3.14159265, 6.2831853) - 3.14159265; }
      void main(){
        float r = length(vP.xz), th = atan(vP.x, vP.z);
        float v = (r - (uR0 + uR1) * 0.5) / ((uR1 - uR0) * 0.5);
        float d = wrapA(th - uA0) * uSign; if (d < 0.0) d += 6.2831853;
        float bright = (uLen > 0.0 && d <= uLen) ? 1.0 : 0.0;
        float len = 0.12; // a chevron's length along the rim (m)
        float sp = mix(0.12, 0.32, bright);
        float u = th * r / len * uSign - uT * sp / len;
        // the tip leads: a chevron points the way it flows (u grows the way the pattern moves)
        float f = fract(u + abs(v) * 0.55);
        float chev = smoothstep(0.0, 0.06, f) * (1.0 - smoothstep(0.32, 0.4, f)) * (1.0 - smoothstep(0.82, 1.0, abs(v)));
        vec3 pale = vec3(1.0, 0.93, 0.85), hot = vec3(1.0, 0.84, 0.16);
        vec3 col = mix(pale, hot, bright); col = mix(col, vec3(1.0), uFlash);
        float band = bright * 0.38 * mix(1.0, 0.35, clamp(d / max(uLen, 0.001), 0.0, 1.0)) * (1.0 - smoothstep(0.85, 1.0, abs(v)));
        float a = max(chev * mix(0.30, 1.0, bright), band) * uOn; col = mix(col, hot * 1.1, band * (1.0 - chev)); a = max(a, uFlash * 0.6 * (1.0 - smoothstep(0.8, 1.0, abs(v))));
        // the player on turn: a solid hot arc on the rim right at his place, so the light is ON him, not beside him
        float mark = (uLen > 0.0) ? (1.0 - smoothstep(0.16, 0.22, abs(wrapA(th - uA0)))) * (1.0 - smoothstep(0.85, 1.0, abs(v))) : 0.0;
        a = max(a, mark * 0.95 * uOn); col = mix(col, hot * 1.15, mark);
        if (a < 0.01) discard;
        gl_FragColor = vec4(col, a);
      }`,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(R0, R1, 160, 1).rotateX(-PI / 2), ringMat);
  ring.position.y = CLOTH_TOP + 0.001; ring.renderOrder = -5; ring.frustumCulled = false; scene.add(ring);
  // ---- the pool of light: a glow on the cloth at his edge and a halo behind him (additive, no light, no shadow)
  const gt = glowTex();
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.3, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: gt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.32, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  pool.position.y = CLOTH_TOP + 0.0015; pool.renderOrder = -4; scene.add(pool);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 })); // (0.85 blew the grass out behind him)
  halo.scale.set(1.25, 1.35, 1); scene.add(halo);
  // ---- tag marks: the clock bar, NEXT, the cross
  const barBg = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x1a1206, depthTest: false, transparent: true })); barBg.renderOrder = 7;
  const bar = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffd23a, depthTest: false, transparent: true })); bar.renderOrder = 8;
  scene.add(barBg, bar);
  const next = new THREE.Sprite(new THREE.SpriteMaterial({ map: smallTex('SLEDEĆI ▸', '#ffd23a', '#1a1206'), depthTest: false, transparent: true })); next.renderOrder = 7; scene.add(next);
  const cross = new THREE.Sprite(new THREE.SpriteMaterial({ map: smallTex('✕ PRESKAČE', '#c8141e', '#ffffff'), depthTest: false, transparent: true })); cross.renderOrder = 7; scene.add(cross);

  const st = { a0: 0, len: 0, sign: 1, signGoal: 1, flash: 0, stop: 0, turn: -2, total: 45, tags: {}, dim: {} };
  const angleOf = (seat) => { const a = view.actors[seat]; return seat === view.you || !a ? view.camYaw : a.angle; };
  // the next player after seat in the play direction, skipping a blocked one
  function nextOf(s, seat) {
    const n = s.seats.length, dir = s.dir || 1;
    let k = (seat + dir + n) % n, blocked = -1;
    if (s.seats[k] && s.seats[k].blocked) { blocked = k; k = (k + dir + n) % n; }
    return { k, blocked };
  }
  // a person's materials, dimmed or not (vertex-coloured materials: their colour multiplies)
  function dimPerson(seat, k) {
    const p = view.persons[seat]; if (!p) return;
    if (st.dim[seat] === k) return; st.dim[seat] = k;
    for (const o of p.all) o && o.traverse && o.traverse((m) => { const mt = m.material; if (mt && mt.vertexColors && mt.color && !m.isSprite) mt.color.setScalar(k); });
  }
  function setTag(seat, mode, text) {
    const p = view.persons[seat], a = view.actors[seat]; if (!p || !p.tag) return;
    const key = mode + '|' + text;
    if (st.tags[seat] && st.tags[seat].key === key) return;
    if (!st.tags[seat]) st.tags[seat] = { orig: p.tag.material.map, s0: p.tag.scale.clone() };
    const T = st.tags[seat]; T.key = key;
    if (mode === 'plain') { if (p.tag.material.map !== T.orig) p.tag.material.map.dispose(); p.tag.material.map = T.orig; p.tag.scale.copy(T.s0); }
    else {
      const name = a ? a.name : '';
      const tex = mode === 'turn' ? tagTex(name + text, '#ffd23a', '#1a1206') : tagTex(name + text, '#c8141e', '#ffffff');
      if (p.tag.material.map !== T.orig) p.tag.material.map.dispose();
      p.tag.material.map = tex; const h = T.s0.y * (mode === 'turn' ? 1.4 : 1.15); p.tag.scale.set(h * tex.userData.aspect, h, 1);
    }
    p.tag.material.needsUpdate = true;
  }
  const _v = new THREE.Vector3(), _c = new THREE.Vector3();
  function tagPos(seat, out) { const p = view.persons[seat], a = view.actors[seat]; if (!p || !a) return null; return out.copy(a.k.hc).setY(a.k.hc.y + p.tagUp); }

  function update(dt) {
    const s = view.snap; U.uT.value += dt * (st.stop > 0 ? 0 : 1); st.stop = Math.max(0, st.stop - dt);
    st.flash = Math.max(0, st.flash - dt * 2.2); U.uFlash.value = st.flash;
    const play = s && s.seats && (s.phase === 'play') && s.turn >= 0;
    U.uOn.value += ((s && s.seats && s.phase !== 'lobby' ? 1 : 0) - U.uOn.value) * Math.min(1, dt * 4);
    let nx = null;
    if (play) {
      const t = s.turn; nx = nextOf(s, t);
      const a0 = angleOf(t), a1 = angleOf(nx.k), d = wrap(a1 - a0), n = s.seats.length;
      // which way round: from him to the next one (with 2 players: by the play direction)
      const sign = n === 2 ? (s.dir || 1) : Math.sign(d) || 1;
      if (sign !== st.signGoal) { st.signGoal = sign; }
      st.sign = st.signGoal;
      const len = n === 2 ? PI : Math.abs(d) || 0.0001;
      // ease the bright stretch's start and length (it slides from player to player, the short way)
      st.a0 += wrap(a0 - st.a0) * Math.min(1, dt * 7); st.len += (len - st.len) * Math.min(1, dt * 7);
      U.uA0.value = st.a0; U.uLen.value = st.len; U.uSign.value = st.sign;
      // a new turn: the clock bar starts full
      if (t !== st.turn) { st.turn = t; st.total = s.turnDeadline && s.now != null ? Math.max(5, s.turnDeadline - s.now) : 45; }
      // the pool at his edge, the halo behind him
      const at = angleOf(t), r = TABLE_R - 0.02; // centred on the rim: a glow at his edge, never reaching the pile
      _v.set(Math.sin(at) * r, 0, Math.cos(at) * r); pool.position.x += (_v.x - pool.position.x) * Math.min(1, dt * 8); pool.position.z += (_v.z - pool.position.z) * Math.min(1, dt * 8);
      pool.visible = true;
      const ta = view.actors[t];
      if (ta && t !== view.you) { halo.visible = true; _c.setFromMatrixPosition(ta.k.chest); halo.position.copy(_c).addScaledVector(_v.set(Math.sin(at), 0, Math.cos(at)), 0.25); halo.position.y = _c.y + 0.05; } else halo.visible = false;
    } else { pool.visible = false; halo.visible = false; U.uLen.value = 0; st.turn = -2; }
    // people: the one on turn bright, the rest about 15% down; tags
    for (const st2 of (s && s.seats) || []) {
      const seat = st2.seat; if (seat === view.you || !view.persons[seat]) continue;
      const on = play && seat === s.turn, owes = st2.owes && st2.owes.left > 0;
      dimPerson(seat, play && !on ? 0.85 : 1);
      if (on && !owes) setTag(seat, 'turn', '');
      else if (owes) setTag(seat, 'owes', ' +' + st2.owes.left);
      else setTag(seat, 'plain', '');
    }
    // the clock bar under the tag of the one on turn
    const tp = play && s.turn !== view.you ? tagPos(s.turn, _v) : null;
    barBg.visible = bar.visible = !!tp && s.turnDeadline != null;
    if (barBg.visible) {
      const p = view.persons[s.turn], w = p.tag.scale.x * 0.9, h = p.tag.scale.y * 0.16, frac = Math.max(0, Math.min(1, (s.turnDeadline - (s.now ?? 0) - (s.pause ? 0 : view.T - (st.nowAt ?? view.T))) / st.total));
      barBg.position.copy(tp); barBg.position.y -= p.tag.scale.y * 0.62; barBg.scale.set(w, h, 1);
      bar.position.copy(barBg.position); bar.scale.set(w * frac, h * 0.7, 1);
      // keep it left-anchored: shift by half the lost width along the camera's right
      _c.setFromMatrixColumn(view.camera.matrixWorld, 0); bar.position.addScaledVector(_c, -(w - w * frac) / 2);
    }
    // NEXT and the cross
    const np = nx && nx.k !== view.you ? tagPos(nx.k, _c) : null;
    next.visible = !!np; if (np) { const p = view.persons[nx.k], h = p.tag.scale.y * 0.75; next.scale.set(h * next.material.map.userData.aspect, h, 1); next.position.copy(np); next.position.y += p.tag.scale.y * 0.85; }
    const bp = nx && nx.blocked >= 0 && nx.blocked !== view.you ? tagPos(nx.blocked, _v) : null;
    cross.visible = !!bp; if (bp) { const p = view.persons[nx.blocked], h = p.tag.scale.y * 0.75; cross.scale.set(h * cross.material.map.userData.aspect, h, 1); cross.position.copy(bp); cross.position.y += p.tag.scale.y * 0.85; }
  }
  function event(ev) {
    if (ev.type === 'reverse') { st.flash = 1; st.stop = 0.35; }
  }
  function dispose() { for (const o of [ring, pool, halo, barBg, bar, next, cross]) scene.remove(o); }
  // the snapshot's clock: remember when it arrived (the bar runs down between snapshots)
  const apply0 = view.apply;
  return { update, event, dispose, applied() { st.nowAt = view.T; } };
}
