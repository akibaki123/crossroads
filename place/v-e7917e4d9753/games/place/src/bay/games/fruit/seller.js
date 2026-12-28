// THE SELLER at the market: the house's man with measured hands (cards-kit/dealer.js) in a blue shirt and an apron: Mića with his cap and moustache, Rada with her violet hair; and what he makes of it all. He hands the board over, weighs, grumbles, and is glad when one loses.
// S.offer() S.nudge() S.grab() S.weigh() S.count() S.lose(big) S.win(k) S.refuse() S.call(): each at once, nobody waits for him; what he says goes over his head (S.says, S.sayK).
import * as THREE from 'three';
import { createDealer } from '../cards-kit/dealer.js';
import { HIM, SHELF, PAN, TRAY, PLATE, BOWL } from './stall.js';
// his words, plain ones of a market [sr, en]: what is asked for in a voice is in core/sounds.js under the same names
export const WORDS = {
  call: [['Ajde, sveže, sveže!', 'Fresh, all fresh!'], ['Navali, narode!', 'Come on, people!'], ['Paradajz, paprika, lubenice!', 'Tomatoes, peppers, melons!'], ['Probaj, komšija, ne košta gledanje!', 'Looking costs nothing, neighbour!']],
  open: [['Izvoli.', 'Here you go.'], ['Biraj, komšija.', 'Take your pick, neighbour.'], ['Jutros brano.', 'Picked this morning.']],
  swap: [['Šta fali ovome?', 'What\'s wrong with that?'], ['Dobro, dobro. Evo drugo.', 'Fine, fine. Here\'s another.'], ['Nemoj da mi pipaš robu!', 'Stop squeezing my fruit!']],
  paid: [['E, sad plaćaš.', 'Now you pay for it.'], ['Izbirljiv si ti.', 'Picky one, you are.']],
  none: [['Nema više. Uzmi to.', 'No more. Take that one.']],
  lose: [['Eh, komšija. Biće bolje.', 'Ah well, neighbour. Next time.'], ['Ha! Hvala, dođi opet.', 'Ha! Thanks, come again.'], ['Svašta si ti tu složio.', 'What have you made here?']],
  near: [['Uh, za malo!', 'Ooh, that close!'], ['Još malo, pa ništa.', 'Nearly, and so nothing.']],
  won: [['Hm. Ima tu nešto.', 'Hm. There is something here.'], ['Dobro si to složio.', 'You laid that well.'], ['Da izmerimo?', 'Shall we weigh it?']],
  big: [['Čekaj, čekaj, polako!', 'Wait, wait, slow down!'], ['Ko te je to naučio?', 'Who taught you that?']],
  up: [['Dobro, de.', 'All right then.'], ['Vaga ne laže.', 'Scales don\'t lie.'], ['Opet ti!', 'You again!'], ['Ma kako znaš?', 'How do you know?']],
  fell: [['Ode voz!', 'There goes the train!'], ['Haha! Vaga je vaga.', 'Haha! A scale is a scale.'], ['Što nisi stao, čoveče?', 'Why didn\'t you stop, man?']],
  take: [['Evo, broj.', 'Here, count it.'], ['Pametno.', 'Clever.'], ['Žena će me ubiti.', 'My wife will kill me.']],
  top: [['Zatvaram radnju!', 'I\'m closing the shop!']], broke: [['Nema na veresku!', 'No credit here!']],
};
export const PEOPLE = {
  fruit: { body: 9, name: ['VOĆE · MIĆA', 'FRUIT · MIĆA'], cloth: '#2f8f4a', shirt: 0x8fa6c4, vest: 0x2e6b3c, seed: 1 },
  fruit2: { body: 1, name: ['VOĆE · RADA', 'FRUIT · RADA'], cloth: '#c5392f', shirt: 0xe6a8bc, vest: 0x9a2c44, seed: 2 },
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function wearOf() {   // the bib of an apron and its straps
  return (add, b, nz) => {
    const neck = b.hc[1] - b.R * 1.12;
    const P = b.sizes[0].pos; let z = nz; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 0.11 && P[i + 1] < neck - 0.1 && P[i + 1] > neck - 0.31) z = Math.max(z, P[i + 2]);   // (in front of all of his belly)
    const bib = new THREE.BoxGeometry(0.21, 0.22, 0.012); bib.translate(b.J[1][0], neck - 0.2, z + 0.008); add(bib, 0xfff3d6, 1); for (const s of [-1, 1]) { const a = new THREE.Vector3(b.J[1][0] + s * 0.095, neck - 0.1, z + 0.008), c = new THREE.Vector3(b.J[1][0] + s * 0.075, neck + 0.005, nz - 0.01), g = new THREE.BoxGeometry(0.02, a.distanceTo(c), 0.01); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize())); g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2); add(g, 0xfff3d6, 1); }
  };
}
export async function createSeller(group, { who, lamp, rng, w }) {
  const o = PEOPLE[who], base = new THREE.Group(); base.position.set(0, HIM.y, HIM.z); group.add(base); const top = SHELF - HIM.y, L = (v) => [v.x, v.y - HIM.y, v.z - HIM.z];
  const D = await createDealer(base, { staff: [o.body], lamp, vest: o.vest, shirt: o.shirt, top, wear: wearOf(), rests: { 1: [0.3, top + 0.012, -0.2], [-1]: [-0.3, top + 0.012, -0.2] } });
  const go = (side, v, s, arc = 0.05) => { const p = L(v), q = D.reach(side, p[0], p[2]); return D.go(side, q[0], p[1], q[1], s, arc); }, head = D.body.hc[1] + HIM.y + D.group.position.y, last = {};
  const S = { D, base, says: '', sayK: 0, left: 0, mood: 0, laugh: 0, head: V(0, head, HIM.z + D.group.position.z) };
  S.say = (k, secs = 1.9) => { const Q = WORDS[k]; let i = rng.int(Q.length); if (Q.length > 1 && i === last[k]) i = (i + 1) % Q.length; last[k] = i; S.says = w(Q[i]); S.line = k; S.left = secs; };
  const LK = (x, y, z) => D.look(x, y - HIM.y, z - HIM.z), eyes = (v) => LK(v.x, v.y, v.z);
  Object.assign(S, {
    look: LK, player: () => LK(0, 1.75, 1.7),
    async offer() { eyes(TRAY.at); await Promise.all([go(-1, V(-0.1, 1.7, -0.39), 0.16), go(1, V(0.1, 1.7, -0.39), 0.16)]); },   // (his hands on the board's far edge)
    grab() { LK(-1, 1.3, 0); go(-1, V(-0.55, SHELF + 0.05, -0.12), 0.3, 0.12); },
    async weigh() { eyes(PAN); await go(1, V(PAN.x - 0.12, PAN.y + 0.2, PAN.z - 0.1), 0.22, 0.08); },
    async count() { eyes(PLATE); await go(1, V(PLATE.x, SHELF + 0.07, PLATE.z - 0.06), 0.28, 0.12); },
    async sweep() { eyes(PLATE); await go(1, V(PLATE.x, SHELF + 0.05, PLATE.z - 0.04), 0.2, 0.1); await go(1, V(0.24, SHELF + 0.03, -0.42), 0.3, 0.03); },
    lose(k) { S.player(); S.laugh = 1.5; D.nod(); S.say(k); }, fell() { S.player(); S.laugh = 2.2; S.say('fell', 2.4); },
    win(k) { S.player(); if (k > 1) { D.shake(); S.say('top', 3); S.woe = 2.6; } else if (k > 0) { S.woe = 1.6; D.shake(); S.say('big', 2.4); } else { D.nod(); S.say('won'); } },
    refuse(k = 'broke') { S.player(); D.shake(); S.say(k, 1.8); }, grumble(k) { S.player(); D.shake(); S.say(k); }, shrug() { D.shrug(); },
    frame(dt) {
      if (S.left > 0) S.left -= dt; else S.says = S.sayK > 0.05 ? S.says : ''; S.sayK += ((S.left > 0 ? 1 : 0) - S.sayK) * (1 - Math.exp(-dt * 14));
      if (S.laugh > 0) { S.laugh -= dt; base.position.y = HIM.y + Math.abs(Math.sin(S.laugh * 13)) * 0.022 * Math.min(1, S.laugh * 2); } else base.position.y = HIM.y;
      if (S.woe > 0) { S.woe -= dt; for (const s of [1, -1]) { const h = D.H[s]; h.idle = 0; if (!h.to) h.at.lerp(V(s * 0.17, S.head.y - HIM.y + D.body.R * 0.75, D.group.position.z + 0.1), 1 - Math.exp(-dt * 9)); } }   // (both hands at his head)
      D.frame(dt);
    },
    dispose() { D.dispose(); base.removeFromParent(); },
  });
  return S;
}
