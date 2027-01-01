// THE WHEEL as he sees it: flat, paper and ink like the house's other writing, about 60% of the picture's height; the fan stands outside it. Only what changed is touched; nothing of it is there while Q is up.
import { WHEEL, angleOf, fanAngle } from './wheel.js';
const PI = Math.PI, R0 = 40, R1 = 98, F0 = 103, F1 = 143, at = (r, a) => `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
const plate = (r0, r1, a, w, gap) => { const g0 = gap / r0, g1 = gap / r1; return `M${at(r0, a - w + g0)}L${at(r1, a - w + g1)}A${r1} ${r1} 0 0 1 ${at(r1, a + w - g1)}L${at(r0, a + w - g0)}A${r0} ${r0} 0 0 0 ${at(r0, a - w + g0)}Z`; };
const CSS = `#wheel{position:fixed;inset:0;z-index:9;pointer-events:none;display:none;background:rgba(12,7,6,.34)}#wheel.on{display:block}#wheel svg{position:absolute;left:50%;top:50%;width:90vh;height:90vh;margin:-45vh}
#wheel .p{fill:#f6e7c4;stroke:#1c0f0a;stroke-width:2.6}#wheel .p.no{fill:#3a241a;fill-opacity:.86}#wheel .p.on{fill:#b8322a}#wheel .i{fill:#1c0f0a}#wheel .o{fill:#f6e7c4}#wheel .on+g .i{fill:#fff3d8}#wheel .on+g .o{fill:#b8322a}
#wheel .mid{fill:#1c0f0a;stroke:#f6e7c4;stroke-width:1.6}#wheel text{fill:#ffeed2;font:900 10.5px "Trebuchet MS","Segoe UI",system-ui,sans-serif;text-anchor:middle}#wheel .now{fill:#ffc35a;stroke:#1c0f0a;stroke-width:1.4}#wheel .to{fill:#ffc35a}`;
export class WheelLook {
  // word(thing or place) -> its name
  constructor(word) { this.word = word; this.el = null; this.k = ''; }
  make() { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); this.el = document.createElement('div'); this.el.id = 'wheel'; document.body.append(this.el); }
  // P: the places (list.js); last(group): the weapon used last; now: what is in his hand
  open(P, last, now) {
    if (!this.el) this.make(); this.P = P; this.k = ''; const icon = (t, r, a, s) => `<g transform="translate(${at(r, a)}) scale(${s}) translate(-32 -32)">${t.icon}</g>`; let h = '';
    P.forEach((p, i) => { const a = angleOf(i), t = p && (p.group ? last(p.group) || p.list[0] : p.list[0]); h += `<path class="p${p ? '' : ' no'}" data-p="${i}" d="${plate(R0, R1, a, PI / 8, 1.6)}"/>${t ? icon(t, 71, a, 0.55) : '<g></g>'}`; if (p && p.list.some((q) => q.id === now)) h += `<circle class="now" r="3.6" cx="${(Math.sin(a) * 91).toFixed(1)}" cy="${(-Math.cos(a) * 91).toFixed(1)}"/>`; });
    P.forEach((p, i) => { if (!p || p.list.length < 2) return; h += `<g data-fan="${i}" style="display:none">`; p.list.forEach((t, k) => { const a = fanAngle(i, k, p.list.length); h += `<path class="p" data-f="${k}" d="${plate(F0, F1, a, WHEEL.STEP / 2, 1.4)}"/>${icon(t, 123, a, 0.44)}`; }); h += '</g>'; });
    this.el.innerHTML = `<svg viewBox="-150 -150 300 300">${h}<circle class="mid" r="36"/><path class="to" d="M0 -34.5 5 -27h-10z" style="display:none"/><text y="-1"></text><text y="11"></text></svg>`; this.el.classList.add('on');
  }
  step(q) {
    if (!this.P) return; const p = q.place >= 0 ? this.P[q.place] : null, many = !!p && p.list.length > 1, fan = many && q.since > WHEEL.FAN || q.item >= 0, k = [q.place, q.item, fan].join(); const to = this.el.querySelector('.to'); to.style.display = q.far < WHEEL.DEAD ? 'none' : ''; to.setAttribute('transform', `rotate(${(Math.atan2(q.x, -q.y) * 180 / PI).toFixed(1)})`); if (k === this.k) return; this.k = k;
    for (const e of this.el.querySelectorAll('[data-p]')) e.classList.toggle('on', !!p && +e.dataset.p === q.place && q.item < 0); for (const e of this.el.querySelectorAll('[data-fan]')) { const on = fan && +e.dataset.fan === q.place; e.style.display = on ? '' : 'none'; if (on) for (const f of e.querySelectorAll('[data-f]')) f.classList.toggle('on', +f.dataset.f === q.item); }
    const w = p ? this.word(q.item >= 0 ? p.list[q.item] : p) : '', i = w.length > 9 ? w.indexOf(' ') : -1, T = this.el.querySelectorAll('text'); T[0].textContent = i > 0 ? w.slice(0, i) : w; T[1].textContent = i > 0 ? w.slice(i + 1) : ''; T[0].setAttribute('y', i > 0 ? -1 : 3.5);
  }
  close() { if (!this.P) return; this.P = null; this.el.classList.remove('on'); this.el.innerHTML = ''; }
}
