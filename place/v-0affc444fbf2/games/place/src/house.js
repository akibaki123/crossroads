// The house in the picture: builds a room when you come near it, draws only what can be seen through open doors, swings the doors, hands each room its light.
// The numbers (walls, doors, what is in the way) are plan.js; a room's own look is rooms/<name>/build.js, called with the kit below.
import * as THREE from 'three';
import { Pile, lightOf } from './kit/mesh.js';
import { roomMat, glowMat, LAMPS } from './kit/mat.js';
import { leaf, doorFrame } from './kit/things.js';
import { hops, seen, wrap, WALL, closed, roomAt } from './plan.js';
import { through } from './sound/radio.js';
import { createArt } from './kit/art.js';

const lampC = (l) => { const c = new THREE.Color(l.color ?? 0xffc880); return [c.r, c.g, c.b]; };
// one frame of the room goes by (or a moment, where no frames come: a hidden tab)
const breath = () => new Promise((go) => { let t = 0, q = 0; const f = () => { clearTimeout(t); cancelAnimationFrame(q); go(); }; t = setTimeout(f, 80); q = requestAnimationFrame(() => { clearTimeout(t); t = setTimeout(f, 0); }); });
// is a round thing (its middle in the house's metres) between the two edges he sees a room between ([lo, hi], plan.js `seen`: off the middle of his look)?
export const inView = (cam, [lo, hi], x, z, r) => { if (cam.all) return true; const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz); if (d < r + 0.3 || hi - lo > 6) return true; const e = Math.asin(Math.min(1, r / d)) + 0.03, a = wrap(Math.atan2(dx, dz) - cam.yaw); return (a + e >= lo && a - e <= hi) || a - e + 2 * Math.PI <= hi || a + e - 2 * Math.PI >= lo; };
// of a room's one mesh only the fields he looks at (mesh.js fields); two with little between them are drawn as one (a room may ask for more between them in the rooms seen from it, def.gapOut: where it is full of people, draws count)
const part = (m, cam, w, gap = 900) => { if (!m.fields) return; const g = m.main.geometry; g.clearGroups(); if (cam.all || m.r.def.whole) { g.addGroup(0, g.index.count, 0); return; } let a = -1, b = 0; for (const f of m.fields) { if (!inView(cam, w, f.x, f.z, f.r)) continue; if (a >= 0 && f.a - b > gap) { g.addGroup(a, b - a, 0); a = -1; } if (a < 0) a = f.a; b = f.a + f.n; } if (a >= 0) g.addGroup(a, b - a, 0); };
const atDoor = (r, c) => { for (const n in r.doors) { const d = r.doors[n]; if (d.to && Math.hypot(d.x - c.x, d.z - c.z) < 1.7) return true; } return false; };
export class House {
  // H: planHouse(...), art: createArt(), scene
  constructor(H, art, scene, o = {}) { this.H = H; this.art = art; this.scene = scene; this.o = o; this.live = new Map(); this.busy = null; this.doors = []; this.shared = []; this.T = 0; for (const r of H.rooms.values()) for (const l of r.lights) l.c = lampC(l); this.state = o.state || {}; }
  // the lamps that reach a room: its own, and those next door whose light comes in through an open doorway
  lampsFor(r) { const L = [...r.lights]; for (const n in r.doors) { const d = r.doors[n]; if (!d.to || d.spill === false || (d.kind === 'door' && !d.spill)) continue; for (const l of this.H.rooms.get(d.to).lights) if (Math.hypot(l.x - d.x, l.z - d.z) < 4.5) L.push(l); } return L; }
  async build(id) {
    if (this.live.has(id)) return this.live.get(id); const r = this.H.rooms.get(id), G = new THREE.Group(), me = { r, group: G, movers: [], ready: false, frame: null, tris: 0 }; this.live.set(id, me); G.visible = false; this.scene.add(G);
    const art = r.def.sheet ? createArt(r.def.sheet) : this.art;   // (sheet: [w, h], a sheet of pictures of its own: the house's one hasn't the space)
    const mod = await r.def.build(), lamps = this.lampsFor(r), amb = r.def.ambient || { lo: [0.05, 0.035, 0.025], hi: [0.07, 0.06, 0.06] }, light = lightOf(this.H, r, lamps, amb), mat = roomMat(art.tex, r.def.tint), glow = glowMat(mat); me.mat = mat; me.light = light;
    const o = this.o; let scr = null; const mesh = (pile, lit) => { const g = pile.geometry(lit, scr), m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; me.tris += g.userData.tris; const a = pile.glow(); if (a) { const q = new THREE.Mesh(a, glow); q.renderOrder = 4; q.matrixAutoUpdate = false; m.add(q); me.tris += a.userData.tris; } return m; };
    const kit = {
      art, room: r, H: this.H, group: G, pile: new Pile(), near: new Pile(), inside: () => !!me.inside, sees: (x, z, r) => !this.vis || !this.vis.sees || this.vis.sees(id, x, z, r), screen: (f) => { scr = f; },   // (screen: before anything is made, how much of a big screen's light gets to a spot: mesh.js bake)
      pulse: mat.uniforms.uPulse.value, light, THREE, state: () => this.state[id], all: () => this.state, live: (id) => this.live.get(id), P: () => (this.o.vault && this.o.vault() ? this.o.vault().P : null), muffle: (...a) => this.muffle(...a), both: (m, ids) => { this.scene.add(m); m.visible = false; this.shared.push([m, ids]); },   // (both: a mover that belongs to two rooms, drawn when either is)
      get mouse() { return o.mouse && o.mouse(); }, gl: this.o.gl, alone: () => !!this.alone, eye: () => this.cam, heard: () => this.heard(id), breath, door: this.o.door, snd: this.o.snd, charm: this.o.charm, radio: this.o.radio, body: this.o.body, fly: () => (this.o.fly ? this.o.fly() : null), mat, uses: this.H.uses.filter((u) => u.room === id), heave: (id, y) => { if (this.o.heave) this.o.heave(id, r.y + y); }, drunk: this.o.drunk || (() => ({ c: 0, show: 0 })), sound: (n, x, z, ...a) => { if (this.o.sound) { const c = Math.cos(r.yaw), s = Math.sin(r.yaw); this.o.sound(n, r.x + x * c + z * s, r.z - x * s + z * c, ...a); } },
      // a thing that moves by itself: draw(pile) in its own frame, standing at x y z ry of the room; returns a mesh to move (kit.moved(m) after)
      mover: (x, y, z, ry, draw, o = {}) => { const p = new Pile(); draw(p); const c = Math.cos(r.yaw), s = Math.sin(r.yaw), X = r.x + x * c + z * s, Z = r.z - x * s + z * c, Y = r.y + y, a = ry + r.yaw, ca = Math.cos(a), sa = Math.sin(a), O = [0, 0, 0]; const m = mesh(p, (px, py, pz, nx, ny, nz, q) => { if (o.light) return o.light(X + px * ca + pz * sa, Y + py, Z - px * sa + pz * ca, nx * ca + nz * sa, ny, -nx * sa + nz * ca, q); if (o.flat) { light(X, Y + (o.up || 0), Z, 0, 1, 0, O); q[0] = O[0]; q[1] = O[1]; q[2] = O[2]; return q; } return light(X + px * ca + pz * sa, Y + py, Z - px * sa + pz * ca, nx * ca + nz * sa, ny, -nx * sa + nz * ca, q); }); m.matrixAutoUpdate = true; m.position.set(X, Y, Z); m.rotation.set(0, a, 0, 'YXZ'); m.userData.base = { x: X, y: Y, z: Z, ry: a }; for (const q of [m, ...m.children]) q.geometry.boundingSphere.radius += 0.2; G.add(m); me.movers.push(m); return m; },
    };
    kit.pile.at(r.x, r.y, r.z, r.yaw); kit.near.at(r.x, r.y, r.z, r.yaw); const api = (await mod.build(kit)) || {}; Object.assign(me, api); await new Promise((q) => setTimeout(q, 0)); // (a breath between the building and the light)
    await kit.pile.bake(light, breath, scr); await breath(); me.fields = kit.pile.fields(); { const m = mesh(kit.pile, null); m.material = [mat]; m.frustumCulled = false; m.geometry.addGroup(0, m.geometry.index.count, 0); me.main = m; G.add(m); } await breath(); if (kit.near.n) { await kit.near.bake(light, breath, scr); await breath(); me.near = mesh(kit.near, null); G.add(me.near); await breath(); }   // (near: small things, drawn only for who is in the room or at its door)
    for (const n in r.doors) this.leafOf(r, r.doors[n], mesh, light, G);
    // the lamps that show in what is polished
    const uL = mat.uniforms.uL.value, uC = mat.uniforms.uLc.value, sh = lamps.filter((l) => l.shine !== 0).slice(0, LAMPS); sh.forEach((l, i) => { uL[i].set(l.x, l.y, l.z, l.size || 0.08); const k = (l.shine ?? 1) * l.power * 1.6; uC[i].set(l.c[0] * k, l.c[1] * k, l.c[2] * k); }); me.shine = sh.map((l) => ({ l, base: uC[sh.indexOf(l)].clone() }));
    me.ready = true; return me;
  }
  leafOf(r, d, mesh, light, G) {
    if (d.kind !== 'door' || (d.leaf === false) || closed(d)) return; const mine = !d.to || r.id < d.to || !this.H.rooms.get(d.to); if (!mine) return; const c = Math.cos(d.yaw), s = Math.sin(d.yaw), W = d.double ? d.w / 2 : d.w, ms = []; const glass = d.glass && [this.art.pic('staklo', 150, 260, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6a6460'); g.addColorStop(0.3, '#cfc6ba'); g.addColorStop(0.62, '#8a8078'); g.addColorStop(1, '#3a3430'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (const [X, Y, R0, c] of [[0.3, 0.3, 0.55, '255,250,238'], [0.85, 0.42, 0.4, '255,244,224'], [0.5, 0.86, 0.5, '120,150,190']]) { const q = x.createRadialGradient(w * X, h * Y, 2, w * X, h * Y, w * R0); q.addColorStop(0, `rgba(${c},.95)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(0, 0, w, h); } const n = 15; for (let i = 0; i < n; i++) { const X = i * w / n, q = x.createLinearGradient(X, 0, X + w / n, 0); q.addColorStop(0, 'rgba(20,10,4,.5)'); q.addColorStop(0.22, 'rgba(255,250,240,.1)'); q.addColorStop(0.45, 'rgba(255,252,244,.42)'); q.addColorStop(0.7, 'rgba(255,250,240,.05)'); q.addColorStop(1, 'rgba(20,10,4,.42)'); x.fillStyle = q; x.fillRect(X, 0, w / n + 0.5, h); } }), ...d.glass];
    for (const side of d.double ? [1, -1] : [d.hinge || 1]) { const p = new Pile(); leaf(p, W, d.h, d.color || 0x5a3a22, { mat: d.mat, panels: d.panels, glass: glass && (side > 0 ? glass : [glass[0], glass[2], glass[1]]) });
    // the hinge: on the door's left cheek, in the middle of the wall; the leaf runs across
    const off = d.to ? WALL / 2 : 0.05, X = d.x + s * off - c * d.w / 2 * side, Z = d.z + c * off + s * d.w / 2 * side, ry = side > 0 ? d.yaw : d.yaw + Math.PI, ca = Math.cos(ry), sa = Math.sin(ry), O = [0, 0, 0], O2 = [0, 0, 0];
    // lit from both rooms: each face by the room it looks into
    const other = d.to && this.H.rooms.get(d.to), L2 = other && lightOf(this.H, other, this.lampsFor(other), other.def.ambient || { lo: [0.05, 0.035, 0.025], hi: [0.07, 0.06, 0.06] });
    const m = mesh(p, (px, py, pz, nx, ny, nz, q) => { const wx = nx * ca + nz * sa, wz = -nx * sa + nz * ca, outw = wx * s + wz * c, x = X + px * ca, z = Z - px * sa, k = outw > 0 ? 0.32 : -0.32; const f = outw > 0 && L2 ? L2 : light; f(x + s * (outw > 0 && L2 ? 0.25 : -0.25), d.y + py, z + c * (outw > 0 && L2 ? 0.25 : -0.25), wx, ny, wz, q); return q; });
    m.matrixAutoUpdate = true; m.position.set(X, d.y, Z); m.rotation.y = ry; m.frustumCulled = false; this.scene.add(m); ms.push({ m, ry, side }); }
    const D = { d, ms, open: 0, v: 0, rooms: [r.id, d.to] }; this.doors.push(D); d.D = D;
  }
  // (veil: a curtain that says itself how far it is open, rooms/ulaz: hanging shut it hides what is behind it, and that isn't drawn)
  open(d) { const o = this.H.rooms.get(d.to); if (d.kind !== 'door') return d.veil ?? (o && o.doors[d.toDoor] && o.doors[d.toDoor].veil) ?? 1; const D = d.D || (o && o.doors[d.toDoor] && o.doors[d.toDoor].D); return D ? D.open : 0; }
  // where the sounds of room `id` come from for who stands outside it: null = he is in it, else its doorway toward him and how much of them is left
  heard(id) { const a = this.at; if (!a || a === id) return null; const r = this.H.rooms.get(id), open = (d) => this.open(d); let b = { x: r.x, z: r.z, k: 0 }; for (const n in r.doors) { const d = r.doors[n]; if (!d.to) continue; const k = (d.to === a ? 1 : through(this.H, d.to, a, open)) * (d.kind === 'open' ? 0.9 : d.thick ? 0.05 + 0.85 * Math.min(1, open(d)) : 0.35 + 0.55 * Math.min(1, open(d))); if (k > b.k) b = { x: d.x, z: d.z, k }; } return b; }
  // how much of a sound at x z is left for ears at ex ez: 1, unless a thick door (the bookcase) stands between them
  muffle(x, z, ex, ez) { if (this.thick === undefined) { this.thick = null; for (const r of this.H.rooms.values()) for (const n in r.doors) if (r.doors[n].thick && r.doors[n].to && r.id < r.doors[n].to) (this.thick = this.thick || []).push(r.doors[n]); } if (!this.thick) return 1; let k = 1; for (const d of this.thick) { const i = (X, Z) => { const r = roomAt(this.H, X, Z); return !!r && r.id === d.to; }; if (i(x, z) !== i(ex, ez)) k *= 0.07 + 0.88 * Math.min(1, this.open(d)); } return k; }
  shut(d) { return !d.to || (d.kind === 'door' && this.open(d) < 0.55); }
  // WHAT IS DRAWN (README "What is drawn"): the rooms seen through open doors, each with the two edges he sees it between; `vis.sees` says it of one thing
  look(cam, room) {
    const vis = seen(this.H, cam.x, cam.z, cam.yaw, cam.half, (d) => this.open(d), room); if (cam.only) for (const id of [...vis.keys()]) if (id !== cam.only) vis.delete(id); this.alone = !!cam.only; this.vis = vis; vis.sees = (id, x, z, r) => { const q = vis.get(id); return !!q && inView(cam, q, x, z, r); };   // (only: he sits at the table and the walls are gone; what hangs on them, and the other rooms' lit screens and people, go with them: his 23 Dec 01:26)
    return vis;
  }
  // near rooms get built, one at a time; pos: where everybody is (doors open for whoever stands at them)
  update(dt, cam, room, pos) {
    this.T += dt; this.cam = cam; const H = this.H; this.at = room && room.id;
    if (room && !this.busy) { const h = hops(H, room.id); let next = this.want && !this.live.has(this.want) && H.rooms.has(this.want) ? [this.want, 0] : null;   /* (want: a room somebody is on his way to by another way than a door: atom/flight.js) */ for (const [id, n] of h) if (n <= 2 && !this.live.has(id) && (!next || n < next[1])) next = [id, n]; if (this.wants && !this.live.has(this.wants) && H.rooms.has(this.wants) && (!next || next[1] > 0)) next = [this.wants, 0];   /* (wants: the room of somebody he looks at through his watch: watch/) */ if (next) { this.busy = this.build(next[0]).catch((e) => console.error('room', next[0], e)).then(() => { this.busy = null; }); } }
    for (const D of this.doors) { // it swings away from whoever comes
      if (!D.d.to) { for (const q of D.ms) q.m.rotation.y = q.ry - (D.rattle ? Math.sin(D.rattle * 40) * 0.012 * D.rattle : 0); D.rattle = Math.max(0, (D.rattle || 0) - dt * 1.6); continue; }
      const d = D.d, s = Math.sin(d.yaw), c = Math.cos(d.yaw); let want = 0, near = 9; for (const p of pos) { const u = (p.x - d.x) * s + (p.z - d.z) * c - WALL / 2, v = (p.x - d.x) * c - (p.z - d.z) * s, q = Math.hypot(u, Math.max(0, Math.abs(v) - d.w / 2)); if (q < 1.15 && Math.abs(p.y - d.y) < 1.5) { want = 1; if (q < near) { near = q; if (D.open < 0.05) D.dir = u < 0 ? 1 : -1; } } }
      D.v += ((want - D.open) * (want ? 60 : 26) - D.v * (want ? 13 : 9)) * Math.min(dt, 0.03); D.open = Math.min(1.06, Math.max(0, D.open + D.v * Math.min(dt, 0.03))); if (!D.open && D.v < 0) { if (D.v < -0.5 && this.o.onDoor) this.o.onDoor('shut', D); D.v = 0; } if (want && !D.was && this.o.onDoor) this.o.onDoor('open', D); D.was = want;
      for (const q of D.ms) q.m.rotation.y = q.ry - (D.dir || 1) * q.side * D.open * 1.62;
    }
    const vis = this.wide = this.look({ ...cam, half: Math.min(Math.PI, cam.half + 0.35) }, room);   // (a little more than he sees: his head may turn before this picture is taken)
    for (const L of [this.peek, this.tv]) if (L) for (const id of L) vis.set(id, [-9, 9]);   // (what is seen in the hologram of his watch, or on the doorman's screen, rooms/ulaz/cams.js, goes on living too: its rooms and who is in them)
    for (const [id, m] of this.live) { const v = m.ready && vis.has(id); m.group.visible = v; if (v) { m.inside = !room || id === room.id || atDoor(m.r, cam); if (m.near) m.near.visible = m.inside; } if (v || id === (room && room.id)) { if (m.frame && m.ready) m.frame(dt, this.T); if (m.ready) for (const q of m.shine) if (q.l.pulse) m.mat.uniforms.uLc.value[m.shine.indexOf(q)].copy(q.base).multiplyScalar(m.mat.uniforms.uPulse.value[q.l.pulse]); } }
    for (const [id, m] of this.live) if (m.ready && m.hear && !vis.has(id)) m.hear(dt, this.T);   // (a room he doesn't see: only what comes through the doors)
  }
  // the last thing before a picture, with the eyes where they are now: which rooms, which part of each, whose bodies
  draw(cam, room) {
    const vis = this.look(cam, room); for (const [id, m] of this.live) { const v = m.group.visible = m.ready && (vis.has(id) || this.also === id); if (v) { part(m, cam, vis.get(id) || [-9, 9], room && m.r !== room && room.def.gapOut || 900); if (m.see) m.see(); } }
    for (const D of this.doors) { const v = D.rooms.some((id) => id && vis.has(id)); for (const q of D.ms) q.m.visible = v; } for (const [m, ids] of this.shared) m.visible = !m.userData.off && ids.some((id) => vis.has(id)); return vis;
  }
  set dim(k) { for (const m of this.live.values()) if (m.mat) m.mat.uniforms.uDim.value = k; }
  near(id) { const m = this.live.get(id); return m && m.ready; }
}
export { doorFrame, wrap };
