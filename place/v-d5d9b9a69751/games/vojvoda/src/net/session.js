// A TABLE OF VOJVODA AND THE LINE TO IT. One page runs it (the host: the engine, the clock, the bots); a friend's page sends what he wants and draws what it is told. The line itself is Mau Mau's
// (../../../mau-mau/src/net/transports.js: WebRTC, or tabs of one browser). Pure code: the check runs it in Node over the loopback.
//   host -> friend  state { snap, events }   what his seat may see (snapshotFor), or the lobby { lobby }      seat { you }      closed { why: 'version' | 'over' }      full {}      ping      gone: the host's page closes, maybe only to open again
//   friend -> host  hello { v, name, tok, chair }   tok: his own secret; whoever comes back with it has his seat again (chair: where he sits in the house)      want { m } an intent      lobby { m }      bye      pong
import { createGame, act, step, setSeat, snapshotFor, eventsFor } from '../engine.js';
import { think } from '../bots.js';
import { FEEL } from '../feel.js';
export const PROTO = 1, QUIET = 9;           // QUIET: s without a word and a bot plays for him
export const BOTS = ['Regrut Laza', 'Kaplar Mile', 'Vodnik Sava', 'Kapetan Neša', 'Major Gvozden', 'Vojvoda Rade'];
const clean = (s) => String(s ?? '').replace(/[\u0000-\u001f<>&]/g, '').trim().slice(0, 14) || 'Gost', rand = () => Math.random();

export function createHost({ now, name = 'Ti', saved = null, onState = null, onSave = null, speed = 1 }) {
  // S.seats: who sits where, in the lobby and in the game: { name, human, level, tok, here }. gt: the game's own clock; it stands still while no person sits at the table
  const H = { g: null, me: 0, friends: [], seats: [], gt: 0, was: now(), botAt: 0, up: false, overAt: 0, closed: false, speed };
  const bot = (i, level = 1) => ({ name: BOTS[i], human: false, level, tok: null });
  if (saved) { H.g = saved.g; H.seats = saved.seats; H.gt = saved.g ? saved.g.now : 0; H.me = saved.me; for (const s of H.seats) s.here = false; H.seats.forEach((s, i) => { if (H.g && i !== H.me) setSeat(H.g, i, { human: false }); }); H.seats[H.me].here = true; }
  else { H.seats = [{ name: clean(name), human: true, level: 1, tok: 'host', here: true }, ...[1, 2, 3].map((i) => bot(i, i === 3 ? 2 : 1))]; }
  const present = () => H.watch || H.seats.some((s) => s.here);   // (watch: a game of bots to look at)
  const lobby = () => ({ lobby: H.seats.map((s) => ({ name: s.name, human: !!s.human, here: !!s.here, level: s.level })), map: 'world' });
  const view = (i) => (H.g ? { ...snapshotFor(H.g, i), here: H.seats.map((s) => !!s.here), again: H.overAt ? Math.max(0, Math.ceil(H.overAt - H.was)) : 0 } : { ...lobby(), you: i });
  function tell(events = []) {
    for (const f of H.friends) if (f.seat >= 0) f.link.sendCtl({ t: 'state', snap: view(f.seat), events: eventsFor(events, f.seat) });
    if (onState) onState(view(H.me), eventsFor(events, H.me)); if (onSave) onSave({ g: H.g, seats: H.seats, me: H.me });
  }
  H.view = () => view(H.me); H.tell = tell;
  H.start = () => { if (H.g && H.g.phase !== 'over') return; H.gt = 0; H.overAt = 0; H.g = createGame({ seats: H.seats.map((s) => ({ name: s.name, human: s.here, level: s.level })), seed: H.seed ?? (crypto.getRandomValues(new Uint32Array(1))[0] | 0), now: 0 }); H.botAt = H.gt + 1.6; tell([{ e: 'begin' }, { e: 'turn', seat: H.g.turn, round: 1, n: H.g.pool }]); };
  // the lobby is everybody's who sits there: how many play, how strong the bots are, off we go
  H.lobby = (m) => {
    if (!m || (H.g && H.g.phase !== 'over')) return; if (m.k === 'start') { H.start(); return; } if (H.g && m.k === 'open') { H.g = null; H.overAt = 0; tell(); return; } if (H.g) return;
    if (m.k === 'count') { const n = Math.max(2, Math.min(6, m.n | 0)); while (H.seats.length < n) H.seats.push(bot(H.seats.length)); for (let i = H.seats.length - 1; i > 0 && H.seats.length > n; i--) if (!H.seats[i].human) { H.seats.splice(i, 1); for (const f of H.friends) if (f.seat > i) { f.seat--; f.link.sendCtl({ t: 'seat', you: f.seat }); } } H.seats.forEach((s, i) => { if (!s.human) s.name = BOTS[i]; }); }
    if (m.k === 'level') { const s = H.seats[m.i | 0]; if (s && !s.human) s.level = (s.level + 1) % 3; } tell();
  };
  function did(r) { if (r.events.length) { tell(r.events); if (H.g.phase === 'over' && !H.overAt) H.overAt = H.was + 60; } return r; }
  H.want = (seat, m) => { if (!H.g || !H.seats[seat] || !H.seats[seat].here) return { ok: false, why: 'seat' }; const r = act(H.g, seat, m, H.gt); did(r); const f = r.events.filter((e) => e.e === 'fight').length; H.botAt = Math.max(H.botAt, H.gt + (f ? FEEL.BATTLE + 0.3 : 0.9) / H.speed); return r; };
  // ---- people come and go
  function leaves(i, gone) { const s = H.seats[i]; if (!s) return; s.here = false; if (H.g) { setSeat(H.g, i, { human: false }); H.botAt = Math.max(H.botAt, H.gt + 1.5); tell([{ e: 'left', seat: i }]); } else { if (gone && i !== H.me) H.seats[i] = bot(i, s.level); tell(); } }
  function comes(i, name) { const s = H.seats[i]; s.here = true; s.human = true; if (name) s.name = name; if (H.g) { setSeat(H.g, i, { name: s.name, human: true }); tell([{ e: 'back', seat: i }]); } else tell(); }
  H.getUp = (on) => { if (on === H.up) return; H.up = on; if (on) leaves(H.me, false); else comes(H.me, null); };
  H.rename = (n) => { H.seats[H.me].name = clean(n); };
  H.addLink = (link) => {
    const f = { link, seat: -1, seen: now() }; H.friends.push(f);
    const drop = () => { const k = H.friends.indexOf(f); if (k < 0) return; H.friends.splice(k, 1); if (f.seat >= 0) leaves(f.seat, true); f.seat = -1; }; f.drop = drop;
    link.onClose = drop; link.onCtl = (m) => {
      f.seen = now(); if (!m || typeof m !== 'object' || H.closed) return;
      if (m.t === 'hello' && f.seat < 0) {
        if (m.v !== PROTO) { link.sendCtl({ t: 'closed', why: 'version' }); link.close(); return; }
        const tok = typeof m.tok === 'string' && m.tok.length >= 8 ? m.tok.slice(0, 40) : null, name = clean(m.name), old = tok && H.friends.find((o) => o !== f && o.tok === tok); if (old) { old.seat = -1; H.friends.splice(H.friends.indexOf(old), 1); old.link.close(); }
        let i = tok ? H.seats.findIndex((s) => s.tok === tok) : -1; const can = (s, k) => k !== H.me && !s.here && !(H.g && H.g.phase !== 'over' && H.g.seats[k].state === 'out');
        if (i < 0) i = H.seats.findIndex((s, k) => can(s, k) && !s.tok); if (i < 0) i = H.seats.findIndex(can); if (i < 0 && !H.g && H.seats.length < 6) { H.seats.push(bot(H.seats.length)); i = H.seats.length - 1; }
        if (i < 0) { link.sendCtl({ t: 'full' }); return; } f.seat = i; f.tok = tok; H.seats[i].tok = tok; H.seats[i].chair = Number.isInteger(m.chair) && m.chair >= 0 && m.chair < 6 ? m.chair : -1; link.sendCtl({ t: 'seat', you: i }); comes(i, name);
      } else if (m.t === 'want' && f.seat >= 0) { const r = H.want(f.seat, m.m); if (!r.ok) link.sendCtl({ t: 'no', why: r.why }); }
      else if (m.t === 'lobby' && f.seat >= 0) H.lobby(m.m); else if (m.t === 'bye') { link.close(); drop(); }
    };
  };
  // called by the page's clock, some twenty times a second (once a second behind another window is enough)
  let pingAt = 0;
  H.tick = () => {
    const t = now(), dt = Math.min(5, Math.max(0, t - H.was)); H.was = t; if (H.closed) return;
    if (t - pingAt > 2) { pingAt = t; for (const f of [...H.friends]) { if (t - f.seen > QUIET && dt < 3) { f.link.close(); f.drop(); } else f.link.sendCtl({ t: 'ping' }); } }
    if (!H.g || !present()) return; if (H.g.phase === 'over') { if (H.overAt && t > H.overAt && H.up) H.start(); return; }
    H.gt += dt; const ev = step(H.g, H.gt); if (ev.length) did({ events: ev });
    for (let k = 0; k < 4 && H.g.phase !== 'over' && !H.seats[H.g.turn].here && H.gt >= H.botAt; k++) {
      const s = H.g.turn, m = think(snapshotFor(H.g, s), H.seats[s].level, rand), r = did(act(H.g, s, m, H.gt)), F = r.events.find((e) => e.e === 'fight'); if (!r.ok && !did(act(H.g, s, { type: 'next' }, H.gt)).ok) step(H.g, H.g.endAt);
      H.botAt = Math.max(H.botAt, H.gt - 0.5) + (F ? Math.max(FEEL.BOT, Math.min(1.9, 0.62 + 0.12 * F.rolls.length)) : m.type === 'next' ? 0.25 : FEEL.BOT * 0.8) / H.speed;
    }
  };
  H.gone = () => { for (const f of H.friends) f.link.sendCtl({ t: 'gone' }); };   // (this page is being closed, maybe only refreshed)
  H.close = () => { H.closed = true; for (const f of H.friends) { f.link.sendCtl({ t: 'closed', why: 'over' }); f.link.close(); } H.friends = []; };
  return H;
}

export function createGuest({ link, name, tok, chair = -1, onState, onEnd }) {
  const G = { you: -1, snap: null, seen: 0, ended: false }, end = (why) => { if (G.ended) return; G.ended = true; if (onEnd) onEnd(why); };
  link.onCtl = (m) => { if (!m || G.ended) return; G.seen = 0; if (m.t === 'state') { G.snap = m.snap; onState(m.snap, m.events || []); } else if (m.t === 'seat') G.you = m.you; else if (m.t === 'ping') link.sendCtl({ t: 'pong' }); else if (m.t === 'no') { if (G.onNo) G.onNo(m.why); } else if (m.t === 'full') end('full'); else if (m.t === 'gone') { end('line'); link.close(); } else if (m.t === 'closed') end(m.why); };
  link.onClose = () => end('line'); link.sendCtl({ t: 'hello', v: PROTO, name, tok, chair });
  G.tick = (dt) => { G.seen += Math.min(dt, 0.5); if (G.seen > QUIET && !G.ended) { end('line'); link.close(); } };   // (nothing heard for long: the line is made again)
  G.want = (m) => link.sendCtl({ t: 'want', m }); G.lobby = (m) => link.sendCtl({ t: 'lobby', m }); G.leave = () => { G.ended = true; link.sendCtl({ t: 'bye' }); link.close(); };
  return G;
}
