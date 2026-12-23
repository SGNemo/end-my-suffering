/** Anzeige über der Bühne: Leisten, Kettenzeile, Karten und Auswahlbildschirme. Alles HTML, große Flächen, nur Klicks. */
import type { Step } from '../core/combat.ts';
import type { Glied } from '../core/fusion.ts';
import { CARDS, STUFEN, TROOPS } from '../core/data.ts';
import type { CardId, TroopId } from '../core/data.ts';
import type { Fight, Label } from './fight.ts';
import { BILD } from './assets.ts';
import { CARD_ICONS, COL, TROOP_ICON, icon } from './icons.ts';

const $ = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!;
const el = (cls: string, html = '', tag = 'div'): HTMLElement => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
export const bild = (n: string, cls = ''): string => `<img class="${cls}" src="${BILD['p_' + n] ?? ''}" alt="" draggable="false">`;
const sigIcon = (k: string, badge?: string): string => `<span class="sig">${icon(k)}${badge ? `<b>${badge}</b>` : ''}</span>`;
export const chip = (id: CardId | TroopId): string => id in TROOPS ? `<span class="chip">${icon(TROOP_ICON[id as TroopId])}${TROOPS[id as TroopId].name}</span>` : `<span class="chip ${stufeCls(id as CardId)}">${icon(CARD_ICONS[id as CardId][1])}${CARDS[id as CardId].name}</span>`;

export function cardHtml(id: CardId, syn?: { cards: CardId[]; troops: TroopId[] } | null, first = false): string {
  const c = CARDS[id], [a, b, na, nb] = CARD_ICONS[id], s = syn ? [...syn.troops, ...syn.cards] : [];
  return `<span class="glow"></span><span class="stufe">${STUFEN[c.stufe].name}</span><span class="flow">${a ? `${sigIcon(a, na ? `${na}.` : '')}<i class="arrow"></i>` : ''}${sigIcon(b, nb)}</span><h3>${c.name}</h3><p>${c.wenn ? `<em>Wenn</em> ${c.wenn},<br><em>dann</em> ${c.dann}.` : `<em>Immer</em> ${c.dann}.`}</p>${c.staerkt ? `<span class="staerkt">Entfesselt: ${c.staerkt}</span>` : ''}`
    + (syn ? `<span class="syn">${s.length ? `<small>Spielt zusammen mit</small>${s.slice(0, 3).map(chip).join('')}${s.length > 3 ? `<small>und ${s.length - 3} weiteren</small>` : ''}` : `<small>${first ? 'Damit beginnt deine Kette' : c.wenn || c.makes.length ? 'Eröffnet einen neuen Weg' : 'Hilft jedem Build'}</small>`}</span>` : '');
}
export function troopHtml(id: TroopId, syn?: CardId[]): string {
  const t = TROOPS[id];
  return `<span class="glow"></span><span class="por">${bild(id)}</span><h3>${t.name}</h3><p>${t.selbst}</p><p class="ket">${icon(TROOP_ICON[id])}<span><em>Kette:</em> ${t.kette}</span></p>${syn?.length ? `<span class="syn"><small>Spielt zusammen mit</small>${syn.slice(0, 3).map(chip).join('')}</span>` : ''}`;
}
/** Farbe des Rahmens und Klasse für die Seltenheit. */
export const stufeCls = (id: CardId): string => `st-${CARDS[id].stufe}`;
export interface Opt { html: string; col?: string; cls?: string; off?: boolean; }

export class UI {
  root = $('#ui'); private bars = $('#bars'); private pops = $('#pops'); private chain = $('#chain'); private barEls = new Map<string, HTMLElement>(); private last: { by: string; el: HTMLElement; n: number } | null = null; private nChips = 0;
  auto: () => boolean = () => false; delay = 60;
  show(k: 'hud', on: boolean): void { $('#' + k).hidden = !on; if (!on) { this.barEls.clear(); this.bars.replaceChildren(); this.chain.replaceChildren(); this.pops.replaceChildren(); } }

  /** Tempo der Einblendungen, passend zum Tempo des Kampfs. */
  private v = 1;
  speed(v: number): void { this.v = v; $('#spiel').style.setProperty('--v', String(v)); for (const b of document.querySelectorAll<HTMLElement>('#tempo [data-v]')) { b.classList.toggle('an', b.dataset.v === String(v)); b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); } }

  // ---------- Kampf ----------
  frame(f: Fight, ready: boolean): void {
    const seen = new Set<string>();
    for (const b of f.bars()) {
      seen.add(b.key); let e = this.barEls.get(b.key);
      if (!e) { e = el(`bar ${b.left ? 'l' : 'r'} ${b.key === 'main' ? 'm' : ''}`, `<i class="sh"></i><i class="lag"></i><i class="hp"></i><span class="zst"><span class="bl">${icon('tropfen')}<b></b></span><span class="bl gi">${icon('gift')}<b></b></span><span class="bl fe">${icon('feuer')}<b></b></span></span>${b.key === 'main' ? '<span class="num"></span>' : ''}`); e.style.width = b.w + 'px'; this.bars.append(e); this.barEls.set(b.key, e); }
      e.style.transform = `translate(${Math.round(b.x - b.w / 2)}px,${Math.round(b.y)}px)`; const p = `${Math.max(0, b.p) * 100}%`; (e.children[2] as HTMLElement).style.width = p; (e.children[1] as HTMLElement).style.width = p; (e.children[0] as HTMLElement).style.width = `${b.sh * 100}%`;
      [b.bleed, b.gift, b.brand].forEach((v, k) => { const q = e.children[3]!.children[k] as HTMLElement, t = q.lastChild as HTMLElement; q.style.display = v ? '' : 'none'; if (t.textContent !== String(v)) t.textContent = String(v); if (k === 2) q.classList.toggle('bald', b.zunder === 1); });
      if (b.key === 'main') { const n = e.children[4] as HTMLElement, t = `${Math.max(0, f.mainHp)}${f.mainShield ? ` + ${f.mainShield}` : ''}`; if (n.textContent !== t) n.textContent = t; }
    }
    for (const [k, e] of this.barEls) if (!seen.has(k)) { e.remove(); this.barEls.delete(k); }
    $('#strike').classList.toggle('ready', ready);
  }
  pop(at: [number, number], text: string, l: Label, big: boolean): void {
    const e = el(`pop${big ? ' big' : ''}`, `${l.icon ? icon(l.icon) : ''}<b></b>`); e.lastElementChild!.textContent = text; e.style.color = big ? '#fff' : l.col; e.style.left = `${at[0] + (Math.random() - .5) * 36}px`; e.style.top = `${Math.max(70, at[1] + (Math.random() - .5) * 20)}px`; this.pops.append(e); setTimeout(() => e.remove(), 950 / this.v);
  }
  bleedPulse(key: string, k: 'blut' | 'gift' | 'feuer' = 'blut'): void { const e = this.barEls.get(key)?.children[3]?.children[k === 'feuer' ? 2 : k === 'gift' ? 1 : 0]; e?.animate([{ transform: 'scale(1.7)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); }
  chainStart(isNew: boolean): void { this.chain.replaceChildren(); this.last = null; this.nChips = 0; $('#chainbox').classList.toggle('neu', isNew); }
  chainStep(l: Label, s: Glied): void {
    const n = s.fusion ? s.fusion === 'blitzsturm' || s.fusion === 'hiebserie' ? s.parts!.length : 1 : Math.max(1, s.hits.length), key = l.name; for (const c of this.chain.querySelectorAll('.link.on')) c.classList.remove('on');
    if (this.last?.by === key) { this.last.n += n; const b = this.last.el.querySelector('b')!; b.textContent = `×${this.last.n}`; this.last.el.classList.add('on'); return; }
    if (this.nChips) this.chain.append(el('arr')); const e = el(`link on${l.zwei ? ' fusion' : ''}`, `${icon(l.icon)}${l.zwei ? icon(l.zwei) : ''}<span>${l.name}</span><b>${n > 1 && s.kind !== 'angriff' ? `×${n}` : ''}</b>`); e.style.setProperty('--c', l.col); this.chain.append(e); this.last = { by: key, el: e, n }; this.nChips++;
    this.chain.classList.toggle('eng', this.nChips > 5); this.chain.scrollLeft = 1e5;
  }
  mods(ls: Label[]): void { for (const l of ls) { if (this.nChips) this.last?.el.insertAdjacentHTML('beforeend', `<i class="mod" title="${l.name}">${icon(l.icon)}</i>`); } }
  chainSum(n: number, links: number): void { const e = $('#sum'); e.innerHTML = `<b>${n}</b><span>Schaden in einer Kette aus ${links} Gliedern</span>`; e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'scale(1)', offset: .14 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 1500 / this.v ** .5, easing: 'ease-out' }); }
  banner(a: string, b: string): void { const e = $('#banner'); e.innerHTML = `<b>${a}</b><span>${b}</span>`; e.getAnimations().forEach(x => x.cancel()); e.animate([{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 2800 / this.v ** .5 }); }
  hurt(p: number): void { const e = $('#hurt'); e.animate([{ opacity: Math.min(.9, .25 + p * 2.5) }, { opacity: 0 }], { duration: 500, easing: 'ease-out' }); }
  hint(t: string): void { const e = $('#hint'); e.textContent = t; e.hidden = !t; }
  route(stage: number, n: number): void { $('#route').innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < stage ? 'done' : i === stage ? 'now' : ''} ${i === n - 1 ? 'boss' : i === n - 2 ? 'fire' : ''}"></i>`).join(''); }

  // ---------- Auswahl ----------
  /** Zeigt große Flächen und wartet auf einen Klick. Liefert die Nummer. */
  choose(o: { title: string; sub?: string; cls: string; opts: Opt[]; foot?: string; extra?: string }): Promise<number> {
    return new Promise(res => {
      const s = el(`screen ${o.cls}`, `<header><h2>${o.title}</h2>${o.sub ? `<p>${o.sub}</p>` : ''}</header>${o.extra ?? ''}<div class="opts"></div>${o.foot ? `<footer>${o.foot}</footer>` : ''}`), box = s.querySelector('.opts')!; let done = false;
      const pick = (i: number) => { if (done) return; done = true; s.classList.add('weg'); box.children[i]?.classList.add('gewaehlt'); setTimeout(() => s.remove(), 260); setTimeout(() => res(i), 200); };
      o.opts.forEach((x, i) => { const b = el(`opt ${x.cls ?? ''}`, x.html, 'button') as HTMLButtonElement; b.style.setProperty('--c', x.col ?? '#ffb45a'); b.style.setProperty('--i', String(i)); b.disabled = !!x.off; b.onclick = () => pick(i); box.append(b); });
      $('#screens').append(s); if (this.auto()) { const ok = o.opts.map((x, i) => x.off ? -1 : i).filter(i => i >= 0); setTimeout(() => pick(ok[Math.floor(Math.random() * ok.length)] ?? 0), this.delay); }
    });
  }
  pickCard(title: string, sub: string, ids: CardId[], syn: (c: CardId) => { cards: CardId[]; troops: TroopId[] }, first = false): Promise<number> {
    return this.choose({ title, sub, cls: 'cards', opts: ids.map(c => ({ html: cardHtml(c, syn(c), first), col: COL[CARDS[c].farbe], cls: `card ${stufeCls(c)}` })) });
  }
  pickTroop(title: string, sub: string, ids: TroopId[], syn: (t: TroopId) => CardId[]): Promise<number> {
    return this.choose({ title, sub, cls: 'cards', opts: ids.map(t => ({ html: troopHtml(t, syn(t)), col: COL[TROOPS[t].farbe], cls: 'card troop' })) });
  }
  async say(title: string, text: string, btn = 'Weiter', cls = ''): Promise<void> { await this.choose({ title, sub: text, cls: 'say ' + cls, opts: [{ html: btn, cls: 'btn' }] }); }
  /** Fenster über dem laufenden Spiel (Karten, Pause). */
  sheet(html: string, onClose: () => void): HTMLElement { const s = el('sheet', `<div class="blatt">${html}<button class="opt btn zu">Weiterspielen</button></div>`); const close = () => { s.remove(); onClose(); }; s.querySelector<HTMLButtonElement>('.zu')!.onclick = close; s.onclick = e => { if (e.target === s) close(); }; $('#screens').append(s); return s; }
}
