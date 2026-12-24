// The plain table (?plain): a bare 2D stand-in for the 3D picture, with the same face as
// src/view/index.js (CONTRACT.md "The view's face"), enough to play a whole game by mouse and to test
// online play. It is the fallback when the 3D picture does not load. No hints: it never marks which
// card fits.
//
// Mouse: click a card in your hand to pick it (1 2 3 show the order), click the pile to put the
// picked cards down (a double click on a card puts that card down alone); click the deck to draw,
// or to cut when you are the cutter.

const SUIT = { S: '♠', H: '♥', D: '♦', C: '♣', X: '★' };
const RED = { H: 1, D: 1 };
const FALLBACK_CAST = [
  ['zoki', 'Gary', '#26447e'], ['mica', 'Doris', '#e48ab0'], ['gaga', 'Chad', '#d8282b'], ['baja', 'Tiny', '#3e9a3a'],
  ['cica', 'Karen', '#d9a51c'], ['laki', 'Kevin', '#5ab8ee'], ['profa', 'Nigel', '#8c929c'], ['kum', 'Tony', '#6c2d80'],
  ['seka', 'Jade', '#f08a24'], ['deda', 'Gramps', '#8a5a34'], ['zile', 'Damien', '#2b2b2b'], ['sef', 'Chef', '#f4f1ea'],
].map(([id, name, color]) => ({ id, name, color }));
let CAST = FALLBACK_CAST;
try { const m = await import('./view/cast.js'); if (Array.isArray(m.CAST) && m.CAST.length === 12) CAST = m.CAST.map((c) => ({ id: c.id, name: c.name, color: c.color })); } catch { /* the 3D picture's file is not there yet */ }
export const cast = CAST;

const CSS = `
  #plain { position: fixed; inset: 0; background: radial-gradient(circle at 50% 46%, #2c6b3a 0, #1d4a28 45%, #0e2414 100%); font: 14px/1.3 "Trebuchet MS", system-ui, sans-serif; color: #f2efe6; user-select: none; overflow: hidden; }
  #plain .seat { position: absolute; transform: translate(-50%, -50%); min-width: 120px; padding: 6px 10px; border-radius: 10px; background: rgba(0,0,0,.45); border: 2px solid transparent; text-align: center; }
  #plain .seat.turn { border-color: #ffd35a; }
  #plain .seat.sel { cursor: crosshair; }
  #plain .seat .nm { font-weight: 800; font-size: 15px; }
  #plain .seat .ct { font-size: 13px; opacity: .9; }
  #plain .seat .ow { color: #ffb08a; font-weight: 700; }
  #plain .backs { display: flex; justify-content: center; margin-top: 4px; height: 22px; }
  #plain .backs i { width: 10px; height: 20px; margin-left: -4px; border-radius: 2px; background: #7a2230; border: 1px solid #f2d6b0; }
  #plain .centre { position: absolute; left: 50%; top: 44%; transform: translate(-50%, -50%); display: flex; gap: 26px; align-items: center; }
  #plain .card { width: 62px; height: 88px; border-radius: 7px; background: #fbf6ea; color: #1c1c1c; box-shadow: 0 2px 6px rgba(0,0,0,.5); position: relative; font-weight: 900; font-size: 20px; display: inline-flex; align-items: flex-start; justify-content: flex-start; padding: 4px 6px; box-sizing: border-box; }
  #plain .card.red { color: #c4161c; }
  #plain .card .big { position: absolute; right: 7px; bottom: 4px; font-size: 30px; }
  #plain .card .num { position: absolute; left: 50%; top: -10px; transform: translateX(-50%); background: #ffd35a; color: #000; border-radius: 50%; width: 20px; height: 20px; font-size: 13px; display: flex; align-items: center; justify-content: center; }
  #plain .card.lock { opacity: .55; }
  #plain .pile { position: relative; width: 110px; height: 120px; cursor: pointer; }
  #plain .pile .card { position: absolute; left: 24px; top: 16px; }
  #plain .deck { width: 62px; height: 88px; border-radius: 7px; background: repeating-linear-gradient(45deg, #7a2230 0 6px, #8e2a3a 6px 12px); border: 2px solid #f2d6b0; cursor: pointer; display: flex; align-items: center; justify-content: center; font-weight: 800; color: #fff; text-shadow: 0 1px 2px #000; }
  #plain .want { position: absolute; left: 50%; top: -22px; transform: translateX(-50%); font-size: 13px; white-space: nowrap; }
  #plain .seen { font-size: 12px; margin-top: 4px; text-align: center; }
  #plain .hand { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; max-width: 74vw; }
  #plain .hand .card { cursor: pointer; transition: transform 80ms; }
  #plain .hand .card.shown { outline: 3px dashed #7ab8ff; outline-offset: -3px; opacity: .75; }
  #plain .hand .card.pick { transform: translateY(-16px); }
  #plain .log { position: absolute; left: 10px; top: 46px; width: 300px; max-height: 46vh; overflow: hidden; font-size: 12px; color: #d8e8d6; display: flex; flex-direction: column-reverse; }
  #plain .log div { padding: 1px 0; }
  #plain .info { position: absolute; left: 50%; top: 9vh; transform: translateX(-50%); font-size: 13px; color: #e6f2e0; }
`;

export function createView(canvas, { onIntent } = {}) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const root = document.createElement('div'); root.id = 'plain'; document.body.insertBefore(root, document.body.firstChild);
  if (canvas) canvas.style.display = 'none';
  let table = [], you = 0, snap = null, picked = [], selecting = null;
  const logLines = [];
  const name = (s) => (table[s] ? table[s].name : 'Seat ' + s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  function cardEl(c) {
    const e = el('div', 'card' + (RED[c.suit] ? ' red' : ''));
    if (!c.rank) { e.style.background = '#7a2230'; return e; }
    const r = c.rank === 'JK' ? 'JKR' : c.rank;
    e.appendChild(document.createTextNode(r + (c.suit === 'X' ? '' : SUIT[c.suit])));
    e.appendChild(el('span', 'big', SUIT[c.suit]));
    e.dataset.id = c.id;
    return e;
  }
  const cardText = (c) => (c.rank ? (c.rank === 'JK' ? 'joker' : c.rank + SUIT[c.suit]) : 'a card');
  function log(text) { logLines.unshift(text); if (logLines.length > 40) logLines.length = 40; }
  function seatPos(s) {
    // you at the bottom; the next seat (dir 1) on your left, so play runs clockwise on screen
    const n = table.length || 4, k = (s - you + n) % n, a = (k / n) * Math.PI * 2;
    return { x: 50 - Math.sin(a) * 40, y: 46 + Math.cos(a) * 34 };
  }
  function render() {
    root.innerHTML = '';
    if (!snap) return;
    const info = el('div', 'info');
    const phaseText = { lobby: 'waiting to start', cut: `${name(snap.cutter)} cuts`, deal: `${name(snap.dealer)} deals`, play: snap.winner >= 0 ? `${name(snap.winner)} wins the round` : snap.turn >= 0 ? `${name(snap.turn)} to play · ${snap.dir === 1 ? '↻' : '↺'}` : '', roundEnd: `${name(snap.winner)} won the round`, matchEnd: 'the match is over' }[snap.phase] || snap.phase;
    info.textContent = `round ${snap.round} · ${phaseText}`;
    void info; // whose turn and the round are in the page's players table and feed now
    for (const S of snap.seats) {
      if (S.seat === you) continue;
      const p = seatPos(S.seat), e = el('div', 'seat' + (snap.turn === S.seat ? ' turn' : '') + (selecting ? ' sel' : ''));
      e.dataset.seat = S.seat;
      e.style.left = p.x + '%'; e.style.top = p.y + '%';
      e.appendChild(el('div', 'nm', `${S.name}${S.human ? '' : ' (bot)'}`)).style.color = (CAST.find((c) => c.id === S.cast) || {}).color || '#fff';
      e.appendChild(el('div', 'ct', `${S.count} cards${S.blocked ? ' · blocked' : ''}${snap.scoring === 'points' || snap.mode.scoring === 'points' ? ` · ${S.points} pts` : ` · ${S.wins} wins`}`));
      if (S.owes) e.appendChild(el('div', 'ow', S.owes.kind === 'diamonds' ? `hunting ${S.owes.left} ♦ (${S.owes.drawn} drawn)` : `drawing ${S.owes.left} more`));
      const b = el('div', 'backs'); for (let i = 0; i < Math.min(S.count, 24); i++) b.appendChild(el('i')); e.appendChild(b);
      if (S.shown && S.shown.length) e.appendChild(el('div', 'ow', 'shows ' + S.shown.map(cardText).join(' '))); // turned round to the table
      root.appendChild(e);
    }
    const centre = el('div', 'centre');
    const pile = el('div', 'pile'); pile.dataset.pile = '1';
    snap.pile.slice(-4).forEach((c, i, a) => { const ce = cardEl(c); delete ce.dataset.id; ce.style.transform = `translate(${(c.x || 0) * 150}px, ${(c.z || 0) * 150}px) rotate(${(c.rot || 0) * 30}deg)`; if (i < a.length - 1) ce.style.filter = 'brightness(.8)'; pile.appendChild(ce); });
    if (snap.wantSuit) { const w = el('div', 'want', `wanted: ${SUIT[snap.wantSuit]}`); pile.appendChild(w); }
    if (snap.openAce) pile.appendChild(el('div', 'want', `${name(snap.openAce.seat)}'s ace is open`));
    centre.appendChild(pile);
    const deckBox = el('div');
    const deck = el('div', 'deck', String(snap.deckCount)); deck.dataset.deck = '1';
    deckBox.appendChild(deck);
    if (snap.deckSeen.length) deckBox.appendChild(el('div', 'seen', 'on top: ' + snap.deckSeen.map(cardText).join(' ')));
    centre.appendChild(deckBox);
    root.appendChild(centre);
    const me = snap.you;
    if (me) {
      const h = el('div', 'hand');
      for (const c of me.hand) {
        const ce = cardEl(c);
        if (c.locked) ce.classList.add('lock');
        if (c.shown) { ce.classList.add('shown'); ce.title = 'turned round: the others see it'; }
        const k = picked.indexOf(c.id);
        if (k >= 0) { ce.classList.add('pick'); ce.appendChild(el('span', 'num', String(k + 1))); }
        h.appendChild(ce);
      }
      root.appendChild(h);
    }
    // (the page's feed, top left, says what just happened; this log is kept for tests: view.log)
  }
  let dirty = true, lastClick = { id: -1, t: 0 };
  // on press, not click: the table is redrawn whenever something happens, and a click whose press
  // and release land on two different drawings would be lost
  root.addEventListener('pointerdown', (e) => {
    if (selecting || e.button !== 0) return; // the page takes this click (an accusation)
    const t = e.target.closest('[data-id],[data-pile],[data-deck]');
    if (!t || !snap) return;
    if (t.dataset.deck) { onIntent(snap.phase === 'cut' ? { type: 'cut', at: 0.3 + 0.4 * Math.random() } : { type: 'draw' }); return; }
    if (t.dataset.pile) { if (picked.length) { onIntent({ type: 'play', cards: picked.slice(), drop: { x: (Math.random() - 0.5) * 0.06, z: (Math.random() - 0.5) * 0.06, rot: (Math.random() - 0.5) * 0.5 } }); picked = []; dirty = true; } return; }
    const id = Number(t.dataset.id);
    if (!snap.you || !snap.you.hand.some((c) => c.id === id)) return;
    const now = performance.now();
    if (lastClick.id === id && now - lastClick.t < 350) { picked = []; onIntent({ type: 'play', cards: [id], drop: { x: 0, z: 0, rot: (Math.random() - 0.5) * 0.5 } }); dirty = true; lastClick = { id: -1, t: 0 }; return; }
    lastClick = { id, t: now };
    const k = picked.indexOf(id); if (k >= 0) picked.splice(k, 1); else picked.push(id);
    // cards taken out of the fan are a hold (seen by everyone after 2 s); none left out: put back
    if (picked.length) onIntent({ type: 'hold', cards: picked.slice() }); else onIntent({ type: 'unhold' });
    dirty = true;
  });
  return {
    renderer: null,
    log: logLines,
    cast: CAST,
    setTable({ seats, you: me }) { table = seats.slice(); you = me; dirty = true; },
    apply(s) { snap = s; if (s.you) picked = picked.filter((id) => s.you.hand.some((c) => c.id === id)); else picked = []; dirty = true; },
    event(ev) {
      const n = (s) => name(s);
      switch (ev.type) {
        case 'cut': log(`${n(ev.seat)} cuts: ${cardText(ev.card)}`); break;
        case 'play': log(`${n(ev.seat)}${ev.jump ? ' jumps in with' : ' plays'} ${ev.cards.map(cardText).join(' ')}`); break;
        case 'bounce': log(`${n(ev.seat)}'s ${ev.cards.map(cardText).join(' ')} bounces (${ev.why})`); break;
        case 'suit': log(`${n(ev.seat)} wants ${SUIT[ev.suit]}`); break;
        case 'draw': log(`${n(ev.seat)} draws ${ev.cards.length}${ev.shown ? ': ' + ev.cards.map(cardText).join(' ') : ''}${ev.why === 'turn' ? '' : ` (${ev.why})`}`); break;
        case 'putback': log(`back on the deck: ${ev.cards.map(cardText).join(' ')}`); break;
        case 'paid': log(`${n(ev.seat)} ate ${ev.eaten}${ev.dropped ? ` (${ev.dropped} dropped: no cards left)` : ''}`); break;
        case 'debt': log(`${ev.targets.map(n).join(', ')} ${ev.kind === 'diamonds' ? `hunt ${ev.total} ♦` : `owe ${ev.total}`}`); break;
        case 'block': log(`${n(ev.seat)} is blocked`); break;
        case 'reverse': log('the direction flips'); break;
        case 'pass': log(`${n(ev.seat)} passes${ev.forced ? ' (time)' : ''}`); break;
        case 'lastcard': log(`${n(ev.seat)}: "POSLEDNJA KARTA!"`); break;
        case 'accuse': log(`${n(ev.by)} accuses ${n(ev.target)}: ${ev.right ? 'caught!' : 'wrong'}`); break;
        case 'acesteal': log(`${n(ev.by)} steals ${n(ev.from)}'s ace${ev.wins ? ' and wins' : ''}`); break;
        case 'aceback': log(`${n(ev.seat)}'s ace goes back`); break;
        case 'taunt': log(`${n(ev.by)} ${ev.kind === 'gesture' ? 'signs ' + ev.g : ev.kind + 's'} at ${n(ev.target)}`); break;
        case 'win': log(`${n(ev.seat)} WINS the round`); break;
        case 'newround': log(`round ${ev.round}`); break;
        case 'join': log(`${ev.name} joins`); break;
        case 'leave': log(`${ev.name} left; a bot plays on`); break;
        case 'flip': log(`${n(ev.seat)} ${ev.on ? 'shows ' + cardText(ev.card) : 'turns a card back'}`); break;
        case 'reshuffle': log('the pile is shuffled into a new deck'); break;
        default: break;
      }
      dirty = true;
    },
    frame() { if (dirty) { dirty = false; render(); } },
    resize() {},
    handBox() { const h = root.querySelector('.hand'); if (!h) return null; const r = h.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; },
    cardAt(x, y) { const e = document.elementFromPoint(x, y); const c = e && e.closest && e.closest('#plain .hand [data-id]'); return c ? Number(c.dataset.id) : -1; },
    seatAt(x, y) { const e = document.elementFromPoint(x, y); const s = e && e.closest && e.closest('[data-seat]'); return s ? Number(s.dataset.seat) : -1; },
    setSelecting(kind) { selecting = kind; dirty = true; },
    dispose() { root.remove(); st.remove(); if (canvas) canvas.style.display = ''; },
  };
}
