// WHO IS HERE, AND WHO ISN'T THOUGH HE SHOULD BE (31 Dec: "its very fuzzy whos playing on what version and everything about friends connecting ... i just dont have a way of checking whos who or whats going on").
//   under "Esc · MENI" in the corner, small: how many are in the house. When something is wrong between friends a card grows there: who, what, and who has to do what. It stays until it is solved and goes by itself.
//   Tab held (on his feet, in the house or in the town): the board. The house's name and version, everybody inside with his line, and below them those who are not with him, by name.
//   O held: to the new version now, alone (door/update.js takes everybody over together).
// Everything it says comes from door.roll(); `tell` and `rows` are pure (check.mjs "door told").
import { versionName } from './door/names.js';
export const TELL = { COMING: 45, SLOW: 5, OFF: 8, LOST: 2, HOLD: 0.8, OK: 7 };   // SLOW: s the introducing server may take for one answer before it is called slow; COMING: s a knock may take before it counts as one that doesn't get through; s without a line till it is said; s O is held; s good news stands
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const list = (L, en) => { const N = [...new Set(L)]; return N.length < 2 ? N[0] || (en ? 'Somebody' : 'Neko') : N.slice(0, -1).join(', ') + (en ? ' and ' : ' i ') + N[N.length - 1]; };
// what is wrong or about to happen: [{ c: 'bad' | 'new' | 'wait', s: the text, short: for over a game }]
export function tell(r, en = false) {
  const out = [], w = (sr, e) => (en ? e : sr), V = (b) => versionName(b, en), add = (c, s, short = s) => out.push({ c, s, short }); if (!r || r.blocked) return out;
  if (r.err === 'browser' && r.via !== 'server') add('bad', w('Ovaj pregledač ne dozvoljava veze sa drugarima, pa si sam. Otvori isti link u Chrome-u, ili ugasi dodatak ili VPN koji blokira WebRTC.', 'This browser does not allow connections to friends, so you are alone. Open the same link in Chrome, or turn off the extension or VPN that blocks WebRTC.'), w('Ovaj pregledač ne dozvoljava veze.', 'This browser does not allow connections.'));
  if (r.line === 'lost' && r.since > TELL.LOST) add('wait', w('Veza je pukla. Tražim ostale.', 'The line broke. Looking for the others.'));
  else if (r.line === 'off' && r.err !== 'signal' && r.since > TELL.LOST) add('wait', w('Tražim drugare…', 'Looking for friends…'));
  else if (r.line === 'off' && r.since > TELL.OFF) add('wait', w('Čekam server koji spaja igrače. Igraj slobodno, drugari ulaze čim se javi.', 'Waiting for the server that brings players together. Play on, friends come in as soon as it answers.'), w('Čekam server koji spaja igrače.', 'Waiting for the server that brings players together.'));
  if (r.solo) add('bad', w(`Kuća je puna (${r.max}), pa si u praznoj kopiji. Ulaziš čim neko izađe.`, `The house is full (${r.max}), so you are in an empty copy. You go in when somebody leaves.`), w('Kuća je puna.', 'The house is full.'));
  const U = r.up; if (U) {
    const o = U.waits.filter((q) => !q.me && q.y && q.y.k !== 'late'), me = U.waits.find((q) => q.me && q.y), hold = w(' Drži O da pređeš odmah.', ' Hold O to go now.'), alone = w(' Drži O da pređeš odmah, bez ostalih.', ' Hold O to go now, without the others.');
    if (U.left != null) add('new', w(`Nova verzija. ${U.alone ? 'Prelaziš' : 'Svi zajedno prelazite'} za ${U.left} s i ostaješ na istom mestu.`, `New version. ${U.alone ? 'You go' : 'You all go together'} in ${U.left} s and stay where you stand.`));
    else if (me) add('new', me.y.k === 'late' ? w('Nova verzija još stiže. Probam ponovo za koji minut.', 'The new version is still on its way. Trying again in a minute.') : me.y.k === 'casino' ? w('Izašla je nova verzija. Prelaziš kad izađeš iz kazina.', 'A new version is out. You go when you leave the casino.') : w('Izašla je nova verzija. Prelaziš kad završiš igru.', 'A new version is out. You go when your game is over.'), w('Nova verzija čeka da završiš.', 'A new version waits till you finish.'));
    else if (o.length) add('new', w(`Izašla je nova verzija. Svi čekate: ${o.map((q) => q.name + (q.y.k === 'casino' ? ' (kazino)' : q.y.n ? ` (${q.y.n})` : '')).join(', ')}.`, `A new version is out. You all wait for: ${o.map((q) => q.name + (q.y.k === 'casino' ? ' (casino)' : q.y.n ? ` (${q.y.n})` : '')).join(', ')}.`) + alone);
    else add('new', (U.alone ? w('Izašla je nova verzija. Prelaziš za koji trenutak.', 'A new version is out. You go in a moment.') : w('Izašla je nova verzija. Prelazite svi zajedno čim niko ne igra.', 'A new version is out. You all go together as soon as nobody is playing.')) + (U.alone ? hold : alone));
  }
  for (const x of r.apart) {
    const n = list(x.names, en), many = new Set(x.names).size > 1;
    if (x.why === 'build') {
      if (r.ver && x.b > r.ver) add('bad', w(`${n} ${many ? 'su' : 'je'} već na novoj verziji (${V(x.b)}), a ti na staroj, zato niste zajedno.${U ? '' : ' Pritisni F5.'}`, `${n} ${many ? 'are' : 'is'} on the new version (${V(x.b)}) already and you are on the old one, so you are not together.${U ? '' : ' Press F5.'}`), w(`${n}: na novoj verziji, nisi tamo.`, `${n}: on the new version, without you.`));
      else if (x.u) add('wait', w(`${n} ${many ? 'su' : 'je'} još na staroj verziji (${V(x.b)}), zato niste zajedno. Prelazak ide sam, čim tamo niko ne igra.`, `${n} ${many ? 'are' : 'is'} still on the old version (${V(x.b)}), so you are not together. It goes over by itself as soon as nobody there is playing.`), w(`${n}: još na staroj verziji.`, `${n}: still on the old version.`));
      else add('bad', w(`${n} ${many ? 'su' : 'je'} na staroj verziji (${V(x.b)}), zato niste zajedno. Neka ${n} ${many ? 'pritisnu' : 'pritisne'} F5.`, `${n} ${many ? 'are' : 'is'} on an old version (${V(x.b)}), so you are not together. ${n} should press F5.`), w(`${n}: stara verzija, treba F5.`, `${n}: old version, needs F5.`));
    } else if (x.why === 'full') add('wait', w(`${n} hoće unutra, ali je kuća puna (${r.max}).`, `${n} wants in, but the house is full (${r.max}).`));
    else if (x.t < TELL.COMING) add('wait', w(`${n}: povezujem vas…`, `${n}: connecting you…`));
    else if (Math.max(r.wait || 0, x.d ? x.d[1] : 0) > TELL.SLOW && x.t < 240) add('wait', w(`${n} je tu. Server koji vas spaja danas kasni, pa može da potraje koji minut. Igraj slobodno i ne osvežavaj stranicu.`, `${n} is there. The server that brings you together is slow today, so it may take a few minutes. Play on and do not refresh the page.`), w(`${n}: server kasni, spajam vas.`, `${n}: slow server, connecting you.`));
    else add('bad', w(`${n} je tu, ali veza između vas ne prolazi. ${r.relay === false ? 'Relej za teške veze ne odgovara. ' : r.relay ? 'Relej radi, probam dalje. ' : ''}Neka jedan od vas ugasi VPN ili proba internet sa telefona, pa F5.`, `${n} is there, but the line between you does not get through. ${r.relay === false ? 'The relay for difficult lines does not answer. ' : r.relay ? 'The relay works, trying on. ' : ''}One of you: VPN off, or the phone's internet, then F5.`), w(`${n}: veza ne prolazi.`, `${n}: the line does not get through.`));
  }
  return out;
}
// why a line doesn't open, in one look (so one picture of the board says it): the server's seconds, whose relay works, how far the last try got
export function why(r, x, en = false) {
  const w = (sr, e) => (en ? e : sr), d = x.d || [2, 0, 0], yn = (v) => (v === 1 || v === true ? w('da', 'yes') : v === 0 || v === false ? w('ne', 'no') : '?'), s = Math.max(d[1], r.wait || 0), how = d[2] || r.how || 0;
  return [s ? `server ${s} s` : '', `${w('relej', 'relay')} ${yn(r.relay)}/${yn(d[0])}`, ['', w('bez odgovora', 'no answer'), w('odgovor da, linija ne', 'answer yes, line no'), w('linija pala', 'line failed')][how] || ''].filter(Boolean).join(' · ');
}
// the board's lines: those inside [{ name, what, line, c }], those not with him
export function rows(r, en = false) {
  const w = (sr, e) => (en ? e : sr), P = r.people.map((p) => ({ name: p.name + (p.me ? w(' (ti)', ' (you)') : ''), what: p.lost ? w('linija pukla', 'line broke') : p.bay ? w('u kazinu', 'in the casino') : p.game === '…' ? w('igra nešto', 'at a game') : p.game ? w('igra ', 'plays ') + p.game : p.away ? w('drugi prozor', 'another window') : w('u kući', 'in the house'),
    line: p.lost ? '✕' : p.host ? w('drži kuću', 'host') : p.ms ? p.ms + ' ms' : p.me ? '' : '…', c: p.lost ? 'bad' : p.ms > 250 ? 'wait' : 'ok' }));
  const A = r.apart.flatMap((x) => (x.names.length ? x.names : ['?']).map((n) => ({ name: n, what: x.why === 'build' ? (r.ver && x.b > r.ver ? w('nova verzija ', 'new version ') : w('stara verzija ', 'old version ')) + versionName(x.b, en) : x.why === 'full' ? w('nema mesta', 'no place left') : x.t < TELL.COMING ? w('povezuje se', 'connecting') : w('veza ne prolazi: ', 'no line gets through: ') + why(r, x, en), line: x.why === 'build' && !(r.ver && x.b > r.ver) ? (x.u ? w('prelazi', 'coming over') : 'F5') : '', c: 'bad' })));
  return { in: P, out: A };
}
export const CSS = `.wh { position: fixed; right: 1.6vh; top: 4.6vh; z-index: 13; pointer-events: none; font: 800 max(12px, 1.5vh) "Trebuchet MS", "Segoe UI", system-ui, sans-serif; color: #ffeed2; text-align: right; } .wh.hide { display: none; }
.wh .n { opacity: .7; text-shadow: 0 1px 3px #000, 0 0 2px #000; padding: 0 .3em; }
.wh .c { width: max-content; max-width: min(42vh, 60vw); box-sizing: border-box; margin: .8vh 0 0 auto; text-align: left; background: #f6e7c4; color: #1c0f0a; border-radius: .9vh; border-left: .7vh solid #b8322a; padding: .95vh 1.4vh 1.05vh 1.2vh; line-height: 1.3; font-size: max(13px, 1.75vh); box-shadow: 0 .5vh 0 #7a4a26, 0 1vh 2.4vh rgba(0,0,0,.45); } .wh .c.new { border-color: #2a6a5e; } .wh .c.wait { border-color: #c98a1a; } .wh .c.ok { border-color: #3d9a4a; }
.wh .c i { display: block; height: .6vh; margin-top: .7vh; background: #2a6a5e; border-radius: 1vh; transform-origin: left; }
.wh.slim .n { display: none; } .wh.slim .c { opacity: .72; font-size: max(11px, 1.35vh); padding: .4vh 1vh .45vh .9vh; border-left-width: .5vh; box-shadow: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.wb { position: fixed; left: 50%; top: 14vh; transform: translateX(-50%); z-index: 13; pointer-events: none; display: none; width: min(88vh, 92vw); box-sizing: border-box; background: #f6e7c4; color: #1c0f0a; border-radius: 1.4vh; padding: 2.2vh 2.8vh 2.4vh; box-shadow: 0 1.2vh 0 #7a4a26, 0 2.4vh 6vh rgba(0,0,0,.6); font: 800 max(14px, 2vh) "Trebuchet MS", "Segoe UI", system-ui, sans-serif; } .wb.on { display: block; }
.wb table { width: 100%; border-collapse: collapse; } .wb td { padding: .62vh 0; border-top: .2vh solid #dcc693; } .wb td:first-child { width: 36%; font-weight: 900; } .wb td:last-child { text-align: right; width: 22%; } .wb tr.bad td { color: #b8322a; } .wb tr.wait td:last-child { color: #a86d08; } .wb tr.ok td:last-child { color: #2a6a5e; }
.wb h3 { margin: 0; font-size: 1.5em; font-weight: 900; } .wb p { margin: .2vh 0 1.3vh; font-weight: 700; } .wb h4 { margin: 1.8vh 0 .5vh; font-size: .84em; letter-spacing: .06em; color: #b8322a; } .wb p b.bad { color: #b8322a; } .wb p b.ok { color: #2a6a5e; }`;
export function boardHTML(r, en = false) {
  const w = (sr, e) => (en ? e : sr), { in: P, out: A } = rows(r, en), tr = (q) => `<tr class="${q.c}"><td>${esc(q.name)}</td><td>${esc(q.what)}</td><td>${esc(q.line)}</td></tr>`, U = r.up;
  return `<h3>${esc(r.house)}</h3><p>${w('verzija', 'version')} <b class="${U ? 'bad' : 'ok'}">${esc(versionName(r.ver, en))}</b>${U ? w(', izašla je novija: ', ', a newer one is out: ') + esc(versionName(U.to, en)) : r.ver ? w(', najnovija', ', the newest') : ''}${P.length > 1 ? w('. Svi unutra imaju istu.', '. Everybody inside has the same.') : ''}</p><table>${P.map(tr).join('')}</table>${A.length ? `<h4>${w('NISU SA TOBOM', 'NOT WITH YOU')}</h4><table>${A.map(tr).join('')}</table>` : P.length < 2 ? `<h4>${w('SAM SI. DRUGOVI MORAJU U KUĆU SA ISTIM IMENOM: LINK JE U MENIJU (ESC)', 'YOU ARE ALONE. FRIENDS MUST BE IN THE HOUSE OF THE SAME NAME: THE LINK IS IN THE MENU (ESC)')}</h4>` : ''}`;
}
export function cornerHTML(r, en = false, ok = '') {
  const w = (sr, e) => (en ? e : sr), T = tell(r, en), slim = r.mode === 'game', n = r.people.length;
  return `<div class="n">Tab · ${n < 2 ? w('sam si', 'you are alone') : w('u kući: ', 'in the house: ') + n}</div>${ok ? `<div class="c ok">${esc(ok)}</div>` : ''}${(slim ? T.slice(0, 1) : T).map((q) => `<div class="c ${q.c}">${esc(slim ? q.short : q.s)}</div>`).join('')}`;
}
// o: { door, lang(): 'sr' | 'en', free(): may he hold Tab or O now, hidden(): nothing of it now (the start screen, the menu) }
export function createWho({ door, lang, free, hidden }) {
  const mk = (c) => { const e = document.createElement('div'); e.className = c; document.body.append(e); return e; }, st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const corner = mk('wh hide'), board = mk('wb'); let shown = false, was = '', wasB = '', ok = '', okTill = 0, hold = 0;
  const now = () => performance.now() / 1000, draw = () => {
    const r = door.roll(), en = lang() === 'en'; if (!r || hidden()) { corner.classList.add('hide'); board.classList.remove('on'); return; }
    if (!okTill) { const v = door.cameOver(); okTill = v ? now() + TELL.OK : -1; if (v) ok = en ? `New version (${versionName(v, true)}). You stand where you stood.` : `Nova verzija (${versionName(v)}). Stojiš gde si i stajao.`; } if (ok && now() > okTill) ok = '';
    let h = cornerHTML(r, en, ok); if (hold) h += `<div class="c new">${en ? 'Hold…' : 'Drži…'}<i style="transform:scaleX(${Math.min(1, (now() - hold) / TELL.HOLD).toFixed(2)})"></i></div>`;
    if (h !== was) { was = h; corner.innerHTML = h; } corner.className = 'wh' + (r.mode === 'game' ? ' slim' : ''); if (hold && now() - hold > TELL.HOLD) { hold = 0; door.over(); }
    board.classList.toggle('on', shown); if (shown) { const b = boardHTML(r, en) + (r.apart.length || r.people.length < 2 ? `<p style="margin:1.2vh 0 0;opacity:.7">${took && now() - took < 4 ? (en ? 'Copied.' : 'Kopirano.') : en ? 'C: copy the details about the line' : 'C: kopiraj podatke o vezi'}</p>` : ''); if (b !== wasB) { wasB = b; board.innerHTML = b; } }
  };
  let took = 0; addEventListener('keydown', (e) => { if (!shown || e.code !== 'KeyC' || e.repeat) return; e.preventDefault(); e.stopImmediatePropagation(); try { navigator.clipboard.writeText(door.diag()).then(() => { took = now(); draw(); }, () => {}); } catch { /* no clipboard here */ } }, true);   // (Tab and C: what the last tries to connect did, to send to whoever mends it)
  setInterval(draw, 200);
  return { draw, get shown() { return shown; }, tab(on) { on = on && free(); if (on !== shown) { shown = on; draw(); } }, o(on) { const r = on && !hold && free() && door.roll(); hold = r && r.up ? now() : on ? hold : 0; draw(); }, off() { shown = false; hold = 0; draw(); } };
}
