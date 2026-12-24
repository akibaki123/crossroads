// The stadium: everything AROUND the table. A packed, floodlit bowl at night, a football match that
// nobody at the table cares about, a big screen, flares, fireworks and a crowd that answers the cards.
// DIRECTION.md section 5 is the brief; section 6 the cost.
//
//   buildStadium(scene) -> { root, orient(a), ball(out), update(dt, view), event(ev, view) }
//   (optional extras: hold(x) pins the excitement, excite() reads it, cost() the last update's ms)
//
// One number drives the crowd: excitement 0..1. At rest about 0.15 (a murmur, swaying); +0.12 for each
// 7 stacked while a seven-debt builds (getting to their feet, arms going up); 1 when a stack of 6 or
// more lands or someone has eaten 9 or more (a roar: everyone up and jumping, flares, flashes, the
// nearest players stop and stare, the referee may come over with a red card); a slow climb through a
// diamond hunt with a clap on every card shown, and a groan when the diamond comes; a wave round the
// bowl after a huge one; 1 for the whole ~12 s round-end show (fireworks, flame cannons, confetti,
// flares, the winner on the screen). It eases back down over a few seconds.
//
// Files: stadium-bowl.js (pitch, stands, roofs, towers, beams, sky), stadium-crowd.js (the people),
// stadium-match.js (players, keepers, referee, ball), stadium-screen.js, stadium-boards.js (LED
// boards, banners, flags), stadium-fx.js (particles: flares, smoke, fireworks, confetti, flashes).

import * as THREE from 'three';
import { clamp } from './gfx.js';
import { bowlSteps, P } from './stadium-bowl.js';
import { buildCrowd } from './stadium-crowd.js';
import { buildMatch } from './stadium-match.js';
import { buildScreen } from './stadium-screen.js';
import { buildBoards } from './stadium-boards.js';
import { buildFx } from './stadium-fx.js';
import { buildReplay } from './stadium-replay.js';
import { FALL } from './stadium-light.js';
import { Q } from './mats.js';
import { viewAngle, arcOffsets, CAM } from './rig.js';

const REST = 0.15;
const DIAMOND = '{D}';

const _inv = new THREE.Matrix4(), _e0 = new THREE.Vector3(), _e1 = new THREE.Vector3();
export function buildStadium(scene) { const g = stadiumSteps(scene); let q; while (!(q = g.next()).done); return q.value; }
export function* stadiumSteps(scene) { // (a step at a time inside the place: shared/seat.js)
  const root = new THREE.Group(); root.name = 'stadium'; scene.add(root);
  // a light haze: the far stands sink into it, the table stays crisp
  if (!scene.fog) scene.fog = new THREE.Fog(0x0b1020, 70, 340);
  const bowl = yield* bowlSteps(root); yield 30;
  const crowd = buildCrowd(root, scene.fog, Q.low); yield 45;
  const params = typeof location !== 'undefined' && location.search ? new URLSearchParams(location.search) : null;
  // every evening another match; a film or a test always the same one
  const seed = !params || params.has('film') || params.has('match') ? Number(params && params.get('match')) || 99 : (Date.now() >>> 4) & 0xfffffff;
  const match = buildMatch(root, scene.fog, P.towers, { seed, low: Q.low });
  yield 15; const screen = buildScreen(root);
  yield 15; const boards = buildBoards(root);
  yield 15; const fx = buildFx(root, crowd);
  yield 15;
  const replay = buildReplay({ root, scene, match, bowl, crowd, boards, screen });

  // the football's own events go to whoever listens (sound, the people's glances): see onMatch below
  // KVALITET: NIZAK thins the stands, takes lighter bodies and no blades of grass
  const offQ = Q.onChange((q) => { crowd.setLow(q.low); match.setLow(q.low); bowl.blades.visible = !q.low; });
  // debug switches: ?goal=5 a goal about five seconds in (&how=bicycle &cele=kolo), ?gag=robe the man in the bathrobe
  if (params && params.has('goal')) match.forceGoal(Math.max(0, Number(params.get('goal')) || 0), params.get('how'), params.get('cele'));
  if (params && params.has('gag')) match.forceGag(params.get('gag'), 1);
  // The far goal must be somewhere the people at the table do not cover. The heads sit at fixed angles round the table, so for each
  // number of seats the whole bowl is turned a little (about the table) until the far goal mouth falls in the widest clear gap
  // between two heads; the card game's own picture does not care which way the stands face.
  function goalYawFor(n) {
    const r = 1.05, heads = [];
    const offs = n >= 2 ? arcOffsets(n - 1) : [];
    for (const th of offs) { const dx = r * Math.sin(th), fz = r * Math.cos(th) + CAM.back; heads.push([Math.atan2(dx, fz), Math.atan(0.27 / Math.hypot(dx, fz))]); }
    let best = 0, bs = 1e9;
    for (let off = 0; off <= 0.46; off += 0.01) {
      let cover = 0;
      for (const [a, h] of heads) { const lo = Math.max(a - h, off - 0.11), hi = Math.min(a + h, off + 0.11); if (hi > lo) cover += hi - lo; }
      const sc = cover * 10 + off * 0.6;
      if (sc < bs) { bs = sc; best = off; }
    }
    return best;
  }
  const S = {
    camA: 0, n: 0, off: 0, gside: null, ooh: 0, side: [0, 0, 0, 0], t: 0, ex: REST, held: null,
    stack: 0, stackTotal: 0, stackTarget: -1,       // a seven-debt building
    pen: {},                                        // seat -> { kind, landed, spiked, eaten }
    hunt: 0, huntSeat: -1, beat: -99, clapK: 0,     // a diamond hunt
    spikeT: 0, spikeHold: 0, groanT: 0, bumpT: 0, bump: 0,
    wave: null,                                     // { t, dur, a0 }
    celeb: null,                                    // { t, dur, seat, steps }
    chance: null, chanceK: 0, replayAt: 0,
    hypeT: 0, cost: 0, lastDebt: null, fadeT: 0,
  };
  const U = crowd.uniforms;
  const snapOf = (view) => (view && (view.snapshot || view.snap)) || null;
  const nameOf = (view, seat) => screen.nameOf(view, seat);
  const colorOf = (view, seat) => screen.colorOf(view, seat);
  const sound = (view, name, o) => { try { if (view && view.audio && view.audio.play) view.audio.play(name, o); } catch (e) { /* sound is optional */ } };
  // where a seat sits round the table, in the stadium's own frame (for the referee's walk)
  function seatAngleLocal(view, seat) {
    const snap = snapOf(view), n = snap && snap.seats ? snap.seats.length : 6;
    const you = view && view.you != null ? view.you : snap && snap.you ? snap.you.seat : 0;
    return viewAngle(seat, n, you) - root.rotation.y;
  }

  // ---------------------------------------------------------------- the football
  const TEAMS = ['CRVENA ZVEZDA', 'PARTIZAN'], TCOL = ['#ff6a6a', '#e8e8ee'];
  let lastView = null;
  // the card game is holding its breath: a stack of sevens, a diamond hunt, somebody about to eat, the winner's show, a roar. The football keeps out of it
  const tense = () => !!S.celeb || S.spikeHold > 0 || S.ex > 0.7 || S.stack > 0 || S.hunt > 0 || Object.keys(S.pen).length > 0;
  // what the card game puts on the screen: it takes it from a goal and its replay at once
  const say = (view, text, o) => { replay.stop(); S.replayAt = 0; screen.show(view, text, o); };
  match.onMatch((ev) => {
    const view = lastView;
    // (round 3) a chance: the stands get to their feet and the light gathers round the ball, so he looks up before the strike and not after it
    if (ev.type === 'chance' && !tense()) S.chance = { team: ev.team, t: 0, far: ev.far };
    else if ((ev.type === 'goal' || ev.type === 'save' || ev.type === 'nearmiss' || ev.type === 'kickoff') && S.chance) S.chance.over = true;
    // the card table has the stronger moment while it is shouting: the goal still shows on the pitch and the screen
    const busy = !!S.celeb || S.spikeHold > 0 || S.ex > 0.7;
    if (ev.type === 'goal') {
      screen.setMatch(ev.score, ev.minute, true);
      screen.show(view, ev.own ? 'AUTOGOL!' : 'GOOOL!', { color: TCOL[ev.team], hold: 5, prio: 1.5, sub: `${ev.scorer ? `${ev.num} ${ev.scorer}   ` : ''}${ev.score[0]}:${ev.score[1]}` });
      replay.goal(ev); S.replayAt = S.t + 4.4;   // (and once more, slowly: stadium-replay.js)
      if (!S.celeb) crowd.write(ev.team === 0 ? 'GOOOL' : 'JADNO', ev.team === 0 ? '#ffffff' : '#f2f2f2', ev.team === 0 ? '#c4101c' : '#15151b', 4.6);
      if (!busy) {
        S.gside = { team: ev.team, t: 0, dur: 6.5 };
        for (let k = 0; k < (ev.team === 0 ? 4 : 2); k++) fx.lightFlare(); fx.flashes(1.6); fx.confetti(2.6, true); fx.volley(3, 0.8); fx.mines(3); fx.goalLight(ev.team);
        boards.setHype(`GOOOL! ${TEAMS[ev.team]}`, TCOL[ev.team]); S.hypeT = 6;
      }
    } else if ((ev.type === 'nearmiss' || ev.type === 'save') && !busy) S.ooh = 1.7;
    else if (ev.type === 'kickoff' && !busy) { S.koN = (S.koN || 0) + 1; crowd.write(['MAU MAU', 'DERBI', 'IDEMO', 'JADNICI', '7 7 7 7'][S.koN % 5], '#ffffff', '#c4101c', 7); }
    else if (ev.type === 'end') { screen.show(view, ev.team < 0 ? 'NEREŠENO' : `${TEAMS[ev.team]}!`, { color: ev.team < 0 ? '#c8d6ff' : TCOL[ev.team], hold: 5, prio: 2, sub: `KRAJ DERBIJA  ${ev.score[0]}:${ev.score[1]}` }); if (!busy) crowd.write(ev.team === 1 ? 'SRAMOTA' : 'KRAJ', '#ffffff', '#c4101c', 8); }
    for (const f of S.listeners) { try { f(ev); } catch (e) { /* a listener's fault is not the stadium's */ } }
  });
  S.listeners = [];

  // ---------------------------------------------------------------- the big moments
  function spike(view, m, seat, label) {
    S.spikeT = 0; S.spikeHold = 2.2 + Math.min(m, 20) * 0.12;
    const nfl = clamp(Math.round((m - 3) / 2), 1, 7);
    let lit = 0; for (let i = 0; i < nfl; i++) if (fx.lightFlare()) lit++;
    if (lit) sound(view, 'flare', { gain: 0.35 + 0.05 * lit });
    fx.flashes(1.5 + m * 0.08);
    match.stare(m >= 9 ? 5 : 3, 2.2 + Math.min(m, 15) * 0.05);
    if (m >= 9 && seat >= 0) { match.redCard(seatAngleLocal(view, seat)); S.whistleAt = S.t + 1.8; }
    if (m >= 15) S.waveAt = S.t + 3.2;
    if (label) boards.setHype(label, '#ff5040'), S.hypeT = 6;
    crowd.write(`+${Math.round(m)}`, '#ffd23a', '#7a0a12', 5);
  }
  function startWave(dur = 9) { S.wave = { t: 0, dur, a0: Math.PI }; }  // it starts behind the far goal's right and runs round
  function celebrate(view, seat, big) {
    const name = nameOf(view, seat);
    S.celeb = { t: 0, dur: big ? 14 : 12, seat, done: new Set() };
    say(view, `${big ? 'ŠAMPION' : 'POBEDNIK'}: ${name}`, { color: colorOf(view, seat), hold: 11.5, prio: 9, sub: big ? 'KRAJ MEČA' : 'KRAJ KOLA', bg: '#2a1a04', cam: true });
    boards.setHype(`${name} ★ ${big ? 'ŠAMPION' : 'POBEDNIK'} ★`, '#ffd23a', '#1a0e30'); S.hypeT = 12;
    match.stare(7, 2.6); crowd.write(name, '#1a0e30', '#ffd23a', big ? 13 : 11);
    fx.fade(1); S.fadeT = 0;
  }
  // the show's shape: a burst at the start, a peak in the middle, a wind-down
  const SHOW = [
    [0.15, (v) => { fx.cannons(6); fx.flashes(3); }],
    [0.35, () => fx.mines(5)],
    [0.5, () => fx.confetti(8.5)],
    [0.6, (v) => { fx.volley(5); for (let i = 0; i < 4; i++) fx.lightFlare(); sound(v, 'flare', { gain: 0.5 }); }],
    [1.2, () => fx.fountains(6, 5.5)],
    [2.3, () => { fx.cannons(8); fx.mines(4); }],
    [2.8, () => fx.volley(6, 1.2)],
    [4.0, () => { fx.volley(5); startWave(8); }],
    [5.0, () => { fx.cannons(6); fx.mines(6); for (let i = 0; i < 3; i++) fx.lightFlare(); }],
    [6.2, () => { fx.volley(8, 1.3); fx.fountains(4, 3.5); }],
    [7.4, () => fx.cannons(10)],
    [8.6, () => { fx.volley(4); fx.mines(3); }],
    [10.0, () => fx.volley(2)],
  ];

  // ---------------------------------------------------------------- events
  function event(ev, view) {
    if (!ev || !ev.type) return;
    const snap = snapOf(view);
    switch (ev.type) {
      case 'debt': {
        S.lastDebt = ev;
        if (ev.kind === 'seven') {
          S.stack = ev.stack || 0; S.stackTotal = ev.total || S.stack * 2; S.stackTarget = ev.targets ? ev.targets[0] : -1;
          for (const s of ev.targets || []) S.pen[s] = { kind: 'seven', landed: false, spiked: false, total: S.stackTotal };
          const who = S.stackTarget >= 0 ? nameOf(view, S.stackTarget) : '';
          say(view, `SEDMICE ×${S.stack}`, { sub: who ? `+${S.stackTotal} → ${who}` : `+${S.stackTotal}`, color: '#ff7040', hold: 30, prio: 3 });
          if (S.stack >= 2) { boards.setHype(`SEDMICE ×${S.stack}!!!`, '#ff7040'); S.hypeT = 30; }
          if (S.stack >= 3) fx.flashes(0.8 + S.stack * 0.2);
        } else if (ev.kind === 'diamonds') {
          for (const s of ev.targets || []) { S.pen[s] = { kind: 'diamonds', landed: true, spiked: false }; S.huntSeat = s; S.hunt = 0; }
        } else {
          for (const s of ev.targets || []) S.pen[s] = { kind: ev.kind, landed: false, spiked: false, total: ev.total };
        }
        break;
      }
      case 'draw': {
        const seat = ev.seat, eaten = ev.eaten || (ev.cards ? ev.cards.length : 1);
        const why = ev.kind || ev.why;
        const pen = S.pen[seat] || (S.pen[seat] = { kind: why, landed: false, spiked: false });
        if (why === 'diamonds') {
          // the hunt: a clap on every card shown, a slow climb, the stands start losing it
          S.hunt = eaten; S.huntSeat = seat; S.beat = S.t; S.clapK = 1;
          if (eaten >= 2) say(view, `${nameOf(view, seat)} ${DIAMOND} ×${eaten}`, { color: '#ff4040', hold: 30, prio: 4, sub: eaten >= 12 ? 'GDE JE KARO?!' : eaten >= 6 ? 'TRAŽI KARO...' : '', cam: eaten >= 6 });
          if (eaten === 6) crowd.write('KARO?', '#ff3b3b', '#f4f4f6', 9);
          if (eaten === 6 || eaten === 10) { boards.setHype('KARO? KARO? KARO?', '#ff4040'); S.hypeT = 40; }
          if (eaten >= 9 && eaten % 3 === 0) { fx.lightFlare(); fx.flashes(1); }
          if (eaten >= 9 && !pen.stared) { pen.stared = true; match.stare(4, 4); }
          if (eaten >= 12 && !pen.carded) { pen.carded = true; match.redCard(seatAngleLocal(view, seat)); S.whistleAt = S.t + 1.8; }
          break;
        }
        if (!pen.landed && (why === 'seven' || pen.kind === 'seven')) {
          // the stack lands on him
          pen.landed = true;
          const total = Math.max(pen.total || 0, S.stackTotal || 0, eaten);
          S.stack = 0; S.stackTotal = 0; S.stackTarget = -1;
          say(view, `${nameOf(view, seat)} +${total}`, { color: '#ff3b3b', hold: 5, prio: 5, sub: total >= 10 ? 'JEDE KARTE' : total >= 6 ? 'VUČE!' : '', cam: total >= 6 });
          if (total >= 6) { pen.spiked = true; spike(view, total, seat, `${nameOf(view, seat)} +${total}  VUCI! VUCI!`); }
          else { S.bump = 0.25; S.bumpT = 2; boards.setHype(''); }
        }
        if (!pen.spiked && eaten >= 9 && ev.why !== 'turn') { pen.spiked = true; spike(view, eaten, seat, `${nameOf(view, seat)} +${eaten}`); say(view, `${nameOf(view, seat)} +${eaten}`, { color: '#ff3b3b', hold: 5, prio: 5, cam: true }); }
        break;
      }
      case 'paid': {
        const pen = S.pen[ev.seat]; delete S.pen[ev.seat];
        const eaten = ev.eaten || 0;
        if (ev.kind === 'diamonds' || (pen && pen.kind === 'diamonds')) {
          S.clapK = 0; S.hunt = 0;
          if (eaten >= 3) S.groanT = 1.8;
          say(view, `KARO! ${DIAMOND}`, { color: '#ff4040', hold: 4, prio: 6, sub: eaten >= 2 ? `${nameOf(view, ev.seat)} POSLE ${eaten} KARATA` : '', cam: eaten >= 6 });
          boards.setHype('');
          if (eaten >= 12) S.waveAt = S.t + 2.4;
          if (eaten >= 9) { S.afterHuntAt = S.t + 1.9; S.afterHunt = eaten; }
        } else if (eaten >= 12) S.waveAt = Math.max(S.waveAt || 0, S.t + 2.5);
        if (S.hypeT > 6) S.hypeT = 3;
        break;
      }
      case 'win': {
        const big = snap && snap.phase === 'matchEnd';
        celebrate(view, ev.seat, big);
        if (ev.how === 'acesteal') fx.flashes(3);
        break;
      }
      case 'matchend': { const s = ev.order ? ev.order[0] : -1; if (s >= 0 && (!S.celeb || S.celeb.seat !== s)) celebrate(view, s, true); break; }
      case 'newround': {
        // back to a new game quickly: the show winds down, confetti fades off the table
        if (S.celeb) S.celeb.t = Math.max(S.celeb.t, S.celeb.dur - 1.2);
        S.fadeT = 1.2; screen.clear(); boards.setHype(''); S.pen = {}; S.hunt = 0; S.clapK = 0; S.stack = 0;
        break;
      }
      case 'lastcard': say(view, `${nameOf(view, ev.seat)}: POSLEDNJA KARTA`, { color: colorOf(view, ev.seat), hold: 3.5, prio: 2 }); S.bump = 0.14; S.bumpT = 2; break;
      case 'accuse':
        if (ev.right) { say(view, `NISI REKAO! ${nameOf(view, ev.target)}`, { color: '#ffd040', hold: 3.5, prio: 4 }); S.bump = 0.3; S.bumpT = 2.5; fx.flashes(0.6); }
        else { say(view, 'LAŽNA UZBUNA', { color: '#9fb6ff', hold: 2.5, prio: 2, sub: nameOf(view, ev.by) }); S.bump = 0.12; S.bumpT = 1.6; }
        break;
      case 'acesteal':
        if (ev.wins) { say(view, `${nameOf(view, ev.by)} KRADE AS!`, { color: '#ffd040', hold: 4, prio: 7, cam: true }); spike(view, 15, ev.from, `${nameOf(view, ev.by)} KRADE!`); }
        break;
      case 'play': if (ev.jump) { S.bump = 0.18; S.bumpT = 1.8; fx.flashes(0.5); } break;
      case 'taunt': S.bump = Math.max(S.bump, 0.08); S.bumpT = 1.2; break;
      case 'score': break;
      default: break;
    }
  }

  // ---------------------------------------------------------------- every frame
  const _v = new THREE.Vector3();
  function update(dt, view) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    if (!(dt >= 0)) dt = 1 / 60; dt = Math.min(dt, 0.1);
    S.t += dt; bowl.turf.uTime.value = S.t;
    // what the crowd wants now
    let target = REST;
    if (S.stack > 0) target = Math.max(target, REST + 0.12 * S.stack);
    if (S.hunt > 0) target = Math.max(target, Math.min(1, 0.22 + 0.055 * S.hunt));
    if (S.bumpT > 0) { S.bumpT -= dt; target = Math.max(target, REST + S.bump); }
    if (S.spikeHold > 0) { S.spikeT += dt; if (S.spikeT < S.spikeHold) target = 1; else S.spikeHold = 0; }
    if (S.afterHuntAt && S.t >= S.afterHuntAt) { S.afterHuntAt = 0; spike(view, S.afterHunt, -1, ''); }
    if (S.waveAt && S.t >= S.waveAt) { S.waveAt = 0; startWave(9); }
    if (S.whistleAt && S.t >= S.whistleAt) { S.whistleAt = 0; sound(view, 'whistle', { gain: 0.5 }); }
    if (S.groanT > 0) { S.groanT -= dt; target = Math.min(target, 0.1); }
    // the round-end show
    if (S.celeb) {
      const c = S.celeb; c.t += dt;
      for (let i = 0; i < SHOW.length; i++) if (c.t >= SHOW[i][0] && !c.done.has(i) && c.t < c.dur - 1) { c.done.add(i); SHOW[i][1](view); }
      if (c.t < c.dur - 2.5) target = 1; else target = Math.max(target, 1 - (c.t - (c.dur - 2.5)) / 2.5 * 0.7);
      if (c.t >= c.dur) { S.celeb = null; boards.setHype(''); }
    }
    if (S.held !== null) target = S.held;
    // ease: up fast, down over a few seconds
    const rate = target > S.ex ? 5 : (S.groanT > 0 ? 3.5 : 0.55);
    S.ex += (target - S.ex) * (1 - Math.exp(-rate * dt));
    const ex = S.ex;
    // a chance on the pitch: up in half a second, gone a second after it is decided
    if (S.chance) { const c = S.chance; c.t += dt; if (tense() || c.t > 9) c.over = true; S.chanceK += ((c.over ? 0 : 1) - S.chanceK) * (1 - Math.exp(-dt * (c.over ? 2.6 : 4))); if (c.over && S.chanceK < 0.01) { S.chance = null; S.chanceK = 0; } }
    if (S.replayAt && S.t >= S.replayAt) { S.replayAt = 0; if (!tense()) replay.start(); }
    if (replay.on && tense()) replay.stop();
    // the crowd
    U.uTime.value = S.t; U.uEx.value = ex;
    U.uEnds.value.set(ex > 0.5 ? (ex - 0.5) * 0.25 : 0, 0);
    U.uGroan.value += ((S.groanT > 0 ? 1 : 0) - U.uGroan.value) * (1 - Math.exp(-6 * dt));
    S.clapK = S.hunt > 1 ? 1 : Math.max(0, S.clapK - dt * 0.7);
    U.uClap.value.set(S.clapK * (S.hunt > 1 ? 1 : 0.0), S.beat);
    if (S.wave) {
      const w = S.wave; w.t += dt;
      const k = clamp(w.t / 0.8, 0, 1) * clamp((w.dur - w.t) / 1.2, 0, 1);
      U.uWave.value.set(w.a0 + w.t * (Math.PI * 2 / 6.5), k);
      if (w.t >= w.dur) { S.wave = null; U.uWave.value.y = 0; }
    }
    // the hype line on the boards runs out
    if (S.hypeT > 0) { S.hypeT -= dt; if (S.hypeT <= 0 && !S.celeb) boards.setHype(''); }
    // the light: beams a little stronger with the noise; a strobe in the first seconds of the show
    let beam = 0.85 + 0.25 * ex + 0.35 * S.chanceK;
    if (S.celeb && S.celeb.t < 3.2) beam *= Math.sin(S.celeb.t * 20) > -0.2 ? 1.35 : 0.35;
    bowl.beamMat.uniforms.uI.value = beam; bowl.beamMat.uniforms.uT.value = S.t;
    // the crowd's and the players' shaders copy the fog by hand: keep them in step with whatever the look sets on the scene
    const fg = scene.fog;
    if (fg) for (const u of [crowd.uniforms, match.uniforms]) { if (!u.fogColor) continue; u.fogColor.value = fg.color; u.fogNear.value = fg.near; u.fogFar.value = fg.far; }
    const fl = fx.S.flash;
    bowl.stands.material.emissive.setRGB(fx.S.flashCol.r * fl * 0.045, fx.S.flashCol.g * fl * 0.045, fx.S.flashCol.b * fl * 0.045);
    // confetti and smoke fade off after a new round starts
    if (S.fadeT > 0) { S.fadeT -= dt; fx.fade(clamp(S.fadeT / 1.2, 0, 1)); if (S.fadeT <= 0) { fx.kill(); fx.fade(1); } }
    lastView = view;
    { const sn = snapOf(view), n = sn && sn.seats ? sn.seats.length : 0; if (n && n !== S.n) { S.n = n; S.off = goalYawFor(n); root.rotation.y = S.camA + S.off; root.updateMatrixWorld(true); match.setView(-S.off); } }
    // (the fixes round, 21 Dec) the heads at the table as the viewer sees them, in the match's frame, for the referee (stadium-match.js EYE)
    if (view && view.camera && view.actors) {
      root.updateMatrixWorld(); _inv.copy(root.matrixWorld).invert();
      const cam = view.camera, E0 = _e0.copy(cam.position).applyMatrix4(_inv), heads = S.heads || (S.heads = []); heads.length = 0;
      for (let i = 0; i < view.actors.length; i++) { const a = view.actors[i]; if (i === view.you || !a || !a.k || !a.k.hc) continue; const H = _e1.copy(a.k.hc).applyMatrix4(_inv), dx = H.x - E0.x, dz = H.z - E0.z, d = Math.hypot(dx, dz); if (d > 0.3) heads.push({ az: Math.atan2(dx, dz), half: Math.atan(0.22 / d) }); }
      cam.getWorldDirection(_e1); _e1.transformDirection(_inv);
      match.setEye(E0.x, E0.z, Math.atan2(_e1.x, _e1.z), heads);
    }
    match.update(dt); crowd.update(dt);
    // the stands follow the football: the scoring end up and waving, the other slumped; a near miss is an "ooh"; heads follow the ball
    {
      const g = S.gside; let up0 = 0, up1 = 0, dn0 = 0, dn1 = 0;
      if (g) {
        g.t += dt; const k = clamp(g.t / 0.5, 0, 1) * clamp((g.dur - g.t) / 1.5, 0, 1);
        if (g.team === 0) { up0 = k; dn1 = k; } else { up1 = k; dn0 = k; }
        if (g.t >= g.dur) S.gside = null;
      }
      if (S.ooh > 0) { S.ooh -= dt; const o = clamp(S.ooh / 0.6, 0, 1) * 0.65; dn0 = Math.max(dn0, o); dn1 = Math.max(dn1, o); }
      if (S.chanceK > 0) { const c = S.chance, w = 0.62 * S.chanceK; if (c && c.team === 1) { up1 = Math.max(up1, w); up0 = Math.max(up0, w * 0.55); } else { up0 = Math.max(up0, w); up1 = Math.max(up1, w * 0.55); } }
      U.uSide.value.set(up0, up1, dn0, dn1);
      const b = match.ball, nearGoal = clamp((Math.abs(b.z) - (P.L - 30)) / 24, 0, 1);
      U.uBall.value.set(b.x, b.z, Math.max(0.3 + 0.55 * nearGoal, S.chanceK));
      const A = FALL.uAct.value, gz = Math.sign(b.z || -1) * (P.L - 9), k3 = Math.min(1, dt * 5); A.x += (b.x * 0.3 - A.x) * k3; A.y += (b.z * 0.3 + gz * 0.7 - A.y) * k3; A.w = 10;   // (the box is lit, leaning toward the ball)
       A.z = S.chanceK; const c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y); FALL.uActW.value.set(c * A.x + s * A.y, -s * A.x + c * A.y, A.z, A.w);
    }
    { const nt = match.S.net; for (let i = 0; i < 2; i++) bowl.netHit(i, i === nt.i ? nt.x : 0, i === nt.i ? nt.y : 1, i === nt.i ? match.S.t - nt.t : -1); }
    replay.update(dt, view);
    screen.setMatch(match.S.score, match.minute(), false);
    if (match.ball.hot > 0.05 && match.ball.mode !== 'lead' && match.ball.mode !== 'own') fx.trail(match.ball.x, match.ball.y, match.ball.z, match.ball.hot, dt);
    fx.update(dt, ex);
    screen.update(dt, view, ex);
    boards.update(dt, ex, S.t);
    if (t0) S.cost = performance.now() - t0;
  }

  return {
    root,
    orient(a) { S.camA = a; root.rotation.y = a + S.off; root.updateMatrixWorld(true); match.setView(-S.off); },
    ball(out) { const b = match.ball; out.set(b.x, b.y, b.z); return root.localToWorld(out); },
    update, event,
    // onMatch(fn) -> off(): fn({ type: 'chance'|'goal'|'nearmiss'|'save'|'whistle'|'kickoff', team, score: [home, away], minute, t, how?, why? })
    onMatch(fn) { S.listeners.push(fn); return () => { const i = S.listeners.indexOf(fn); if (i >= 0) S.listeners.splice(i, 1); }; },
    matchScore: () => match.S.score.slice(),
    hold(x) { S.held = x == null || isNaN(x) ? null : clamp(x, 0, 1); },
    excite: () => S.ex,
    cost: () => S.cost,
    parts: { bowl, crowd, match, screen, boards, fx, replay, S }, off() { offQ(); FALL.uAct.value.z = FALL.uActW.value.z = 0; replay.dispose(); },
  };
}
