// What just happened, drawn on the cloth without a word (the big improvement round, 22 Dec, the game sector): a newcomer has to see, with every text off,
// that he was hit and by what, that he may still answer, why his card came back, who got to the pile first, who is skipped and which way it goes now.
//   doors    a running outline round the pile and round the deck when it is up to him: the two places his hand can go. Hit by a 7 or the 2 of diamonds both
//            burn (he may answer or draw); by the 2 of clubs or the 10 of diamonds only the deck does. From the rules alone, never from what he holds
//   comets   a play that jumps in draws a line in its player's colour from his seat to the pile WHILE his card flies, so in a race you see who is
//            ahead; a penalty sends a red one from the card into whoever it hits; a catch goes from the accuser to the one caught
//   rings    a card landing: a breath for a plain one, his colour for a jump-in, red and one more ring for every 7 of the stack
//   sign     the road's "no entry" in front of the one an 8 skipped, for as long as he is skipped
//   arrows   a queen: two arrows chase each other round the pile the way it goes from now on
//   cross    where his card was refused, and a light on the reason: the top card (it did not fit), the one whose turn it is, the plate he owes, or the winner's line
//   heat     the cloth glows under a standing stack of 7s and under the deck in a long 2 of diamonds hunt, more with every card
// One instanced quad, one material, one draw call, nothing drawn (and nothing allocated) while nothing happens. Lies on the cloth: it never covers a card.
import * as THREE from 'three';
import { CLOTH_TOP, CARD_W, CARD_H, DECK } from './rig.js';
import { TABLE_SCALE } from './cards.js';

const PI = Math.PI, N = 40, KIND = { outline: 0, ring: 1, comet: 2, sign: 3, arrows: 4, heat: 5, cross: 6 };
const GOLD = [1.0, 0.78, 0.2], RED = [1.0, 0.4, 0.1], WHITE = [1.0, 0.95, 0.85], TELE = [0.35, 0.86, 1.0];
export const FX = { R_SEAT: 0.52, R_PILE: 0.2, DOOR_AGAIN: 9 };   // where a comet starts and ends (m from the middle); he sits on his turn this long: the doors show again (s)

const VERT = `attribute vec4 aA; attribute vec4 aC; attribute vec2 aH; varying vec4 vA; varying vec4 vC; varying vec2 vP; varying vec2 vH;
void main(){ vA = aA; vC = aC; vH = aH; vP = position.xz * aH; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(vP.x, 0.0, vP.y, 1.0); }`;
// vA: kind, strength, p (progress), q (its own number). vC: colour, how solid (0 adds light, 1 paints)
const FRAG = `varying vec4 vA; varying vec4 vC; varying vec2 vP; varying vec2 vH; uniform float uT;
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  float k = vA.x, a = 0.0; vec3 col = vC.rgb; float op = vC.a;
  if (k < 0.5) {                                                  // outline: a card's shape, bright runners going round it
    float d = box(vP, vH - 0.045, 0.016), an = atan(vP.x, vP.y);
    float run = 0.5 + 0.5 * sin(an * 2.0 - vA.z * 6.2831853);
    a = exp(-pow(d / 0.0055, 2.0)) * (0.6 + 0.4 * run) + 0.5 * exp(-abs(d) / 0.016) * (0.3 + 0.7 * run); col = mix(col, vec3(1.0, 0.98, 0.85), 0.6 * exp(-pow(d / 0.003, 2.0)) * run);
    a *= smoothstep(0.0, 0.02, min(vH.x - abs(vP.x), vH.y - abs(vP.y)));
  } else if (k < 1.5) {                                           // ring: out from q (its first radius, a share of the size) to the edge, thinning
    float r = length(vP) / vH.x, R = mix(vA.w, 0.93, 1.0 - (1.0 - vA.z) * (1.0 - vA.z)), w = mix(0.09, 0.025, vA.z);
    a = (exp(-pow((r - R) / w, 2.0)) + 0.3 * smoothstep(R - 0.35, R, r) * step(r, R)) * (1.0 - vA.z) * (1.0 - smoothstep(0.94, 1.0, r));
  } else if (k < 2.5) {                                           // comet: along +y of the quad, its head at p, its tail q long (shares of the length)
    float y = vP.y / vH.y * 0.5 + 0.5, b = (vA.z - y) / max(vA.w, 0.01);
    float tail = b < 0.0 ? 0.0 : pow(max(0.0, 1.0 - b), 1.4), w = mix(0.25, 1.0, tail), x = abs(vP.x) / vH.x;
    float head = exp(-(pow((y - vA.z + 0.03) * vH.y * 2.0 / 0.022, 2.0) + pow(vP.x / 0.022, 2.0)));
    a = tail * (1.0 - smoothstep(0.35 * w, 0.62 * w, x)) + head; col = mix(col, vec3(1.0), 0.55 * head + 0.25 * tail * (1.0 - smoothstep(0.0, 0.25, x)));
  } else if (k < 3.5) {                                           // the road sign: no entry
    vec2 q = vP / vH; float r = length(q), aa = 0.03;
    a = 1.0 - smoothstep(0.93 - aa, 0.93, r);
    float bar = (1.0 - smoothstep(0.58, 0.61, abs(q.x))) * (1.0 - smoothstep(0.155, 0.185, abs(q.y))), rim = smoothstep(0.80, 0.83, r);
    col = mix(col, vec3(1.0, 0.98, 0.94), max(bar, rim));
  } else if (k < 4.5) {                                           // two arrows round the pile, turned by p (turns), the way q
    float r = length(vP) / vH.x, an = atan(vP.x, vP.y) * vA.w - vA.z * 6.2831853, f = fract(an / 3.14159265);   // f runs the way it goes, twice round
    float w = f < 0.72 ? 0.055 * smoothstep(0.0, 0.5, f) : 0.15 * (1.0 - (f - 0.72) / 0.2);
    a = (1.0 - smoothstep(w - 0.014, w + 0.008, abs(r - 0.78))) * step(f, 0.92) * step(0.002, w);
  } else if (k < 5.5) {                                           // heat: a soft disc that breathes
    float r = length(vP / vH), an = atan(vP.x, vP.y);
    float fl = 0.82 + 0.10 * sin(uT * 7.0 + an * 3.0) + 0.08 * sin(uT * 11.0 - an * 5.0);
    a = pow(max(0.0, 1.0 - r), 1.3) * fl;
  } else {                                                        // the refused card: its outline and a cross
    float d = box(vP, vH - 0.02, 0.012); vec2 q = vP / (vH - 0.02);
    float x = min(abs(q.x - q.y), abs(q.x + q.y)) * vH.x * 0.6, in1 = 1.0 - smoothstep(0.60, 0.66, max(abs(q.x), abs(q.y)));
    a = max(1.0 - smoothstep(0.0025, 0.005, abs(d)), in1 * (1.0 - smoothstep(0.006, 0.009, x)));
  }
  a *= vA.y; if (a < 0.004) discard;
  a = min(a, 1.4); gl_FragColor = vec4(min(col * a, vec3(1.0)), min(1.0, a) * op);
}`;

export function buildCardFx(view, scene) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); geo.setIndex([0, 2, 1, 0, 3, 2]);
  const at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const A = at(4), C = at(4), H = at(2); geo.setAttribute('aA', A); geo.setAttribute('aC', C); geo.setAttribute('aH', H);
  const mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const mesh = new THREE.InstancedMesh(geo, mat, N); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.name = 'card-fx'; mesh.count = 0; mesh.visible = false; scene.add(mesh);
  const M = new THREE.Matrix4();
  let n = 0, T = 0;
  function put(kind, x, y, z, rot, hx, hz, col, solid, k, p = 0, q = 0) {
    if (n >= N || k < 0.004) return;
    mesh.setMatrixAt(n, M.makeRotationY(rot).setPosition(x, y, z));
    A.setXYZW(n, kind, k, p, q); C.setXYZW(n, col[0], col[1], col[2], solid); H.setXY(n, hx, hz); n++;
  }
  // the things that play once: a pool, so nothing is made while the game runs
  const pool = Array.from({ length: 28 }, () => ({ on: false, kind: 0, t: 0, life: 1, x: 0, z: 0, x1: 0, z1: 0, rot: 0, h: 0.1, col: WHITE, k: 1, q: 0, high: false }));
  function once(kind, life, o) { let e = pool.find((x) => !x.on); if (!e) e = pool.reduce((a, b) => (a.t / a.life > b.t / b.life ? a : b)); Object.assign(e, { on: true, kind, t: -(o.wait || 0), life, x: 0, z: 0, x1: 0, z1: 0, rot: 0, h: 0.1, col: WHITE, k: 1, q: 0, high: false }, o); return e; }
  const ring = (x, z, h, col, k, o = {}) => once(KIND.ring, o.life || 0.55, { x, z, h, col, k, q: 0.3, ...o });
  // ---- seats
  const angleOf = (s) => { const a = view.actors[s]; return s === view.you || !a ? view.camYaw : a.angle; };
  const cols = {}, tmp = new THREE.Color();
  function colOf(seat) {                                                 // his own is gold; the others their shirt's colour, lifted till it reads on red cloth and on white lace
    if (seat === view.you) return GOLD; const a = view.actors[seat], id = a ? a.id : 'x'; if (cols[id]) return cols[id];
    const c = (view.cast || []).find((x) => x.id === id); tmp.set(c ? c.color : '#ffffff'); const L = {}; tmp.getHSL(L); tmp.setHSL(L.h, Math.min(1, L.s * 1.25), Math.max(0.56, Math.min(0.7, L.l + 0.12)));
    tmp.convertLinearToSRGB(); return (cols[id] = [tmp.r, tmp.g, tmp.b]);
  }
  const spot = (seat, r, out) => { const a = angleOf(seat); out[0] = Math.sin(a) * r; out[1] = Math.cos(a) * r; return out; };
  const _a = [0, 0], _b = [0, 0];
  function comet(x0, z0, x1, z1, y, col, k, p, q, w) { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1e-3; put(KIND.comet, (x0 + x1) / 2, y, (z0 + z1) / 2, Math.atan2(dx, dz), w, L / 2 + 0.02, col, 0.75, k, p, q); }
  const fly = (x0, z0, x1, z1, col, o = {}) => once(KIND.comet, o.life || 0.6, { x: x0, z: z0, x1, z1, col, h: 0.045, q: 0.7, ...o });
  const top = { x: 0, y: 0, z: 0, rot: 0 }, sp = { x: 0, y: 0, z: 0, rot: 0 }, heap = { x: 0, z: 0, hx: 0.1, hz: 0.14 };
  function topAt() { const f = view.flow, s = view.snap, k = f && s && s.pile ? s.pile.length - 1 : -1; if (k < 0) return false; f.pileSpot(s.pile[k], k, top); return true; }
  // the heap's own size round its top card (its last cards lie crooked past it), so the outline runs round the heap and not under it
  function heapAt() {
    if (!topAt()) return false; const f = view.flow, P = view.snap.pile, c = Math.cos(top.rot), n = Math.sin(top.rot); let x0 = 0, x1 = 0, z0 = 0, z1 = 0;
    for (let k = Math.max(0, P.length - 9); k < P.length - 1; k++) { f.pileSpot(P[k], k, sp); const dx = sp.x - top.x, dz = sp.z - top.z, u = dx * c - dz * n, w = dx * n + dz * c, t = Math.abs(Math.sin(sp.rot - top.rot)) * 0.05; x0 = Math.min(x0, u - t); x1 = Math.max(x1, u + t); z0 = Math.min(z0, w - t * 0.5); z1 = Math.max(z1, w + t * 0.5); }
    x0 = Math.max(x0, -0.1); x1 = Math.min(x1, 0.1); z0 = Math.max(z0, -0.09); z1 = Math.min(z1, 0.09); const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    heap.x = top.x + mx * c + mz * n; heap.z = top.z - mx * n + mz * c; heap.hx = CARD_W * TABLE_SCALE * 0.5 + (x1 - x0) / 2 + 0.056; heap.hz = CARD_H * TABLE_SCALE * 0.5 + (z1 - z0) / 2 + 0.056; return true;
  }

  const race = [], fl = { door: 0, plate: 0, cause: 0, causeKind: '', causeSeat: -1, turnAt: -1, wasTurn: false, stack: 0, heat: 0, deck: 0, owes: false, sign: -1, signT: 0 };
  const heavy = (c) => c && (c.rank === '7' || c.rank === 'JK' || (c.rank === '2' && (c.suit === 'D' || c.suit === 'C')) || (c.rank === '10' && c.suit === 'D'));
  function event(ev) {
    const you = view.you, f = view.flow;
    switch (ev.type) {
      case 'reach': { if (!view.snap || view.snap.turn === ev.seat) break; const late = f && f.lateBy ? f.lateBy(ev) : 0; race.push({ seat: ev.seat, t0: T, dur: Math.max(0.15, (ev.lands ?? ev.t + 0.5) - (ev.from ?? ev.t ?? 0) - late), wait: Math.max(0, (ev.from ?? ev.t) - ev.t) }); break; }
      case 'play': {
        for (let i = race.length - 1; i >= 0; i--) if (race[i].seat === ev.seat) race.splice(i, 1);
        const mine = ev.seat === you, c = ev.cards[ev.cards.length - 1], d = ev.drop || { x: 0, z: 0 }, wait = mine ? 0.1 : 0;
        if (ev.jump) { ring(d.x, d.z, 0.42, colOf(ev.seat), 1.1, { wait, life: 0.7 }); ring(d.x, d.z, 0.34, WHITE, 0.6, { wait: wait + 0.07 }); spot(ev.seat, FX.R_SEAT, _a); fly(_a[0], _a[1], d.x, d.z, colOf(ev.seat), { life: 0.75, q: 1.1, held: true }); if (f) f.jolt(1.6); if (mine) view.kick(0.45); }
        else if (!heavy(c)) { ring(d.x, d.z, 0.24, WHITE, 0.28, { wait, life: 0.35, q: 0.45 }); if (f) f.jolt(0.7 + 0.3 * (ev.cards.length - 1)); }
        if (ev.left === 0) for (let i = 0; i < 3; i++) ring(d.x, d.z, 0.5, GOLD, 1, { wait: wait + i * 0.16, life: 0.9 });   // out: the last card
        if (ev.left === 0) view.kick(1.1);
        break;
      }
      case 'debt': {
        const d = topAt() ? top : { x: 0, z: 0 }, st = ev.stack || 1, col = RED;
        // every 7 of the stack lands harder than the one before
        const m = ev.kind === 'seven' ? Math.min(6, st) : 1; for (let i = 0; i < m; i++) ring(d.x, d.z, 0.34 + 0.035 * i, col, 0.95, { wait: 0.06 + i * 0.09, life: 0.6 });
        if (f) f.jolt(1.1 + 0.5 * m); view.kick(0.22 + 0.2 * m);
        // into whoever it hits
        for (const t of ev.targets || []) { spot(t, FX.R_SEAT + (t === you ? 0.02 : 0), _b); fly(d.x, d.z, _b[0], _b[1], col, { wait: 0.12, life: 0.55, k: 1.15, h: 0.045 + 0.005 * Math.min(6, (ev.left && ev.left[t]) || 3) }); ring(_b[0], _b[1], 0.13, col, 0.9, { wait: 0.5, life: 0.5, q: 0.1 }); }
        break;
      }
      case 'block': { fl.sign = ev.seat; fl.signT = T; if (ev.seat === you) view.kick(0.5); break; }
      case 'reverse': once(KIND.arrows, 1.7, { h: 0.37, col: GOLD, k: 1, dir: ev.dir }); break;
      case 'acesteal': { spot(ev.from, FX.R_SEAT, _a); ring(_a[0], _a[1], 0.2, RED, 1, { life: 0.8 }); view.kick(0.7); break; }
      case 'accuse': if (ev.right) { spot(ev.by, FX.R_SEAT, _a); spot(ev.target, FX.R_SEAT, _b); fly(_a[0], _a[1], _b[0], _b[1], RED, { life: 0.6 }); ring(_b[0], _b[1], 0.2, RED, 1, { wait: 0.45, life: 0.6 }); if (ev.target === you) { spot(you, FX.R_SEAT, _a); view.kick(0.8); } } break;
      case 'draw': if (ev.cheat != null || ev.finger != null) { const k = ev.cheat != null ? 1 : 0.6; spot(ev.seat, FX.R_SEAT, _b); for (let i = 0; i < (ev.cheat != null ? 4 : 1); i++) { ring(DECK.x, DECK.z, 0.24, TELE, k, { wait: i * 0.1, life: 0.45, q: 0.9 - 0.2 * i }); ring(_b[0], _b[1], 0.3, TELE, k, { wait: 0.12 + i * 0.1, life: 0.6, q: 0.1 }); } if (ev.seat === you) view.kick(0.9 * k); break; }   // (teleported: blue light where they were, blue light where they are)
        if (ev.shown && ev.kind === 'diamonds') { const e = Math.min(16, ev.eaten || 1); fl.deck = Math.min(1, e / 14); ring(DECK.x, DECK.z, 0.16 + 0.007 * e, e > 5 ? RED : WHITE, 0.35 + 0.045 * e, { life: 0.4, q: 0.45 }); if (ev.seat === you && e > 3) view.kick(0.05 + 0.02 * e); } break;
      case 'paid': if (ev.kind === 'diamonds') { ring(DECK.x, DECK.z, 0.34, RED, 1, { life: 0.8 }); ring(DECK.x, DECK.z, 0.26, WHITE, 0.8, { wait: 0.1, life: 0.6 }); fl.deck = 0; } break;
      case 'bounce': {
        for (let i = race.length - 1; i >= 0; i--) if (race[i].seat === ev.seat) race.splice(i, 1);
        if (ev.seat !== you && ev.why !== 'fit') break;
        if (ev.seat === you) { const d = f && f.lastDrop; if (d) once(KIND.cross, 0.95, { x: d.x, z: d.z, rot: d.rot, h: 1, col: RED, k: 1, high: true }); view.kick(0.18); }
        fl.cause = 1.25; fl.causeKind = ev.why; fl.causeSeat = -1;
        if (ev.why === 'turn') fl.causeSeat = view.snap ? view.snap.turn : -1;
        if (ev.why === 'beaten') { const L = view.snap && view.snap.pile; fl.causeSeat = L && L.length ? L[L.length - 1].by ?? -1 : -1; }
        if (fl.causeSeat >= 0 && fl.causeSeat !== you) { spot(fl.causeSeat, FX.R_SEAT, _a); if (ev.why === 'beaten') fly(_a[0], _a[1], 0, 0, colOf(fl.causeSeat), { life: 0.9, q: 1.2, held: true }); else { ring(_a[0], _a[1], 0.18, GOLD, 1, { life: 0.7, q: 0.1 }); ring(_a[0], _a[1], 0.18, GOLD, 1, { wait: 0.25, life: 0.7, q: 0.1 }); } }
        break;
      }
      case 'newround': race.length = 0; fl.stack = 0; fl.deck = 0; fl.sign = -1; for (const e of pool) e.on = false; break;
      default: break;
    }
  }
  function doors(dt, s, y0) {
    const you = view.you, me = s.seats[you], live = s.phase === 'play' && !(s.winner >= 0) && !s.pause, o = me && me.owes && me.owes.active ? me.owes : null, turn = live && s.turn === you;
    const mine = live && (o || turn);
    if (!mine) { fl.turnAt = -1; fl.door = Math.max(0, fl.door - dt * 6); fl.owes = false; }
    else if (fl.turnAt < 0 || fl.owes !== !!o) { fl.turnAt = T; fl.owes = !!o; }
    if (mine) {
      const t = T - fl.turnAt, again = Math.max(0, (t - FX.DOOR_AGAIN) % 5);
      const w = o ? 0.72 + 0.28 * Math.sin(t * 6) : t < 1.7 ? Math.sin(PI * Math.min(1, t / 1.7)) : t > FX.DOOR_AGAIN && again < 1.7 ? 0.7 * Math.sin(PI * again / 1.7) : 0;
      fl.door += (w - fl.door) * Math.min(1, dt * 12);
    }
    if (fl.door < 0.01) return;
    // the pile: a card may go there now by the rules (his turn; the answer to a 7, a joker, the 2 of diamonds). The deck: he may draw
    const ace = s.openAce && s.openAce.seat === you ? s.openAce : null, answer = !o || (turn && (o.kind === 'seven' || o.kind === 'diamonds') && s.debt && s.debt.kind === o.kind);
    const pile = answer && !(ace && ace.mustDraw), deck = o || (ace ? ace.mustDraw : !(s.you && s.you.drawn)), col = o ? [1.0, 0.7, 0.14] : GOLD, run = T * (o ? 1.1 : 0.7);
    if (pile && heapAt()) put(KIND.outline, heap.x, y0, heap.z, top.rot, heap.hx, heap.hz, col, 0.75, fl.door * 1.3, run);
    if (deck) put(KIND.outline, DECK.x, y0, DECK.z, PI / 2, CARD_W * 1.45 * 0.5 + 0.058, CARD_H * 1.45 * 0.5 + 0.058, col, 0.75, fl.door * 1.3, run + 0.5);
  }
  function update(dt) {
    T += dt; mat.uniforms.uT.value = T; n = 0;
    const s = view.snap, f = view.flow; if (!s || !s.seats || !f) { mesh.visible = false; return; }
    const y = CLOTH_TOP + 0.0002, you = view.you;
    // heat: a standing stack of 7s, a long hunt
    const sv = s.debt && s.debt.kind === 'seven' && s.phase === 'play' ? Math.min(1, (s.debt.stack - 1) / 4) : 0; fl.heat += (sv - fl.heat) * Math.min(1, dt * 4);
    if (!(s.seats.some((q) => q.owes && q.owes.kind === 'diamonds'))) fl.deck = 0; fl.dk = (fl.dk || 0) + (fl.deck - (fl.dk || 0)) * Math.min(1, dt * 4);
    if (fl.heat > 0.02) put(KIND.heat, 0, y, 0, 0, 0.34 + 0.1 * fl.heat, 0.34 + 0.1 * fl.heat, [1, 0.42, 0.08], 0.55, 0.35 + 0.65 * fl.heat);
    if (fl.dk > 0.12) put(KIND.heat, DECK.x, y, DECK.z, 0, 0.17 + 0.1 * fl.dk, 0.17 + 0.1 * fl.dk, [1, 0.42, 0.08], 0.55, fl.dk);
    // the one skipped: the sign in front of him, slapped down, there while he is skipped
    const b = s.phase === 'play' ? s.seats.findIndex((q) => q.blocked) : -1;
    if (b >= 0) {
      if (fl.sign !== b) { fl.sign = b; fl.signT = T; }
      const t = T - fl.signT, pop = 1 + 0.9 * Math.exp(-9 * t) * Math.cos(12 * t), h = (b === you ? 0.08 : 0.095) * pop; spot(b, b === you ? 0.46 : 0.45, _a);
      put(KIND.sign, _a[0], y + 0.0004, _a[1], view.camYaw, h, h, [0.86, 0.07, 0.07], 1, Math.min(1, t * 12));
    } else fl.sign = -1;
    doors(dt, s, y);
    // the reason a card was refused
    if (fl.cause > 0) {
      fl.cause -= dt; const k = Math.min(1, fl.cause * 3) * (0.6 + 0.4 * Math.sin(T * 16));
      if ((fl.causeKind === 'fit' || fl.causeKind === 'ace' || fl.causeKind === 'joker') && heapAt()) put(KIND.outline, heap.x, y, heap.z, top.rot, heap.hx, heap.hz, WHITE, 0.7, 1.2 * k, 0.25);
      else if (fl.causeKind === 'locked') put(KIND.outline, DECK.x, y, DECK.z, PI / 2, CARD_W * 1.45 * 0.5 + 0.058, CARD_H * 1.45 * 0.5 + 0.058, [1, 0.45, 0.1], 0.7, 1.2 * k, 0.25);
    }
    // the race: every jump-in on its way, its line growing from the seat toward the pile at its card's own pace
    for (let i = race.length - 1; i >= 0; i--) {
      const r = race[i], u = (T - r.t0 - r.wait) / r.dur; if (u > 1.4) { race.splice(i, 1); continue; } if (u <= 0) continue;
      spot(r.seat, FX.R_SEAT, _a); spot(r.seat, 0.1, _b); const e = Math.min(1, u); comet(_a[0], _a[1], _b[0], _b[1], y, colOf(r.seat), 1.0, e * e * (3 - 2 * e), 1.4, 0.055);
    }
    for (const e of pool) {
      if (!e.on) continue; e.t += dt; if (e.t < 0) continue; const u = e.t / e.life; if (u >= 1) { e.on = false; e.held = false; continue; }
      if (e.kind === KIND.comet) comet(e.x, e.z, e.x1, e.z1, y, e.col, e.k * Math.min(1, (1 - u) * 2.2), e.held ? 1 : Math.min(1, u * 1.7), e.held ? e.q * (1 - 0.7 * u) : e.q, e.h);
      else if (e.kind === KIND.arrows) { const g = Math.min(1, u * 6) * Math.min(1, (1 - u) * 4), a = angleOf((view.you + 1) % s.seats.length), way = turnWay(s, e.dir, a); put(KIND.arrows, 0, y, 0, 0, e.h * (0.86 + 0.14 * Math.min(1, u * 5)), e.h * (0.86 + 0.14 * Math.min(1, u * 5)), e.col, 0.8, g, u * 1.05, way); }
      else if (e.kind === KIND.cross) put(KIND.cross, e.x, f.pileTop() + 0.002, e.z, e.rot, CARD_W * TABLE_SCALE * 0.5 + 0.02, CARD_H * TABLE_SCALE * 0.5 + 0.02, e.col, 0.95, Math.min(1, (1 - u) * 2.5) * (0.75 + 0.25 * Math.sin(e.t * 22)));
      else put(e.kind, e.x, y, e.z, e.rot, e.h, e.h, e.col, 0.6, e.k, u, e.q);
    }
    mesh.count = n; mesh.visible = n > 0;
    if (n) { mesh.instanceMatrix.needsUpdate = true; A.needsUpdate = C.needsUpdate = H.needsUpdate = true; }
  }
  // which way round the table a direction goes on this screen: +1 when the angle grows from a seat to the next one (turn.js's own rule)
  function turnWay(s, dir) { const m = s.seats.length, you = view.you, a0 = angleOf(you), a1 = angleOf(((you + dir) % m + m) % m), d = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); return m === 2 ? dir : Math.sign(d) || 1; }
  function dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); mesh.dispose(); }
  return { event, update, dispose, mesh, state: fl, race, pool, colOf };
}
